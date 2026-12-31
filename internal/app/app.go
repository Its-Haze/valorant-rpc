// Package app is the seam the GUI binds to. Its methods are plain Go so they
// can be exposed as Wails bindings without this package importing Wails.
package app

import (
	"context"
	"fmt"
	"sort"
	"strings"

	"github.com/its-haze/valorant-rpc/internal/config"
	"github.com/its-haze/valorant-rpc/internal/content"
	"github.com/its-haze/valorant-rpc/internal/discord"
	"github.com/its-haze/valorant-rpc/internal/logging"
	"github.com/its-haze/valorant-rpc/internal/presence/template"
	"github.com/its-haze/valorant-rpc/internal/state"
	"github.com/its-haze/valorant-rpc/internal/version"
	"github.com/its-haze/valorant-rpc/pkg/types"
)

// Pauser is the runtime pause control the daemon exposes. Kept as a local
// interface so this package stays free of a daemon import.
type Pauser interface {
	SetPaused(bool)
	IsPaused() bool
}

// UpdateStatus is the App Update state the GUI renders. Distinct from Updater
// (internal/discord), which only concerns Discord presence sends.
type UpdateStatus struct {
	Available   bool   `json:"available"`
	Version     string `json:"version"`
	Notes       string `json:"notes"`
	LastError   string `json:"last_error,omitempty"`
	Downloading bool   `json:"downloading"`
	Ready       bool   `json:"ready"`
}

// AppUpdater is the in-app self-update surface the GUI drives, over app-local
// types so this package need not import the Wails updater it wraps.
type AppUpdater interface {
	// Run drives the launch check and the periodic re-check until ctx is
	// canceled. A dev build returns immediately and never checks.
	Run(ctx context.Context)
	// OnChange registers the callback fired whenever the status changes.
	OnChange(func(UpdateStatus))
	// Current returns the last known status without checking again.
	Current() UpdateStatus
	// Check runs a check now, for the manual "Check for updates" action.
	Check(ctx context.Context) (UpdateStatus, error)
	// Download re-checks, then downloads, verifies, and swaps the binary.
	// Used only for the manual "Retry" action; it otherwise runs on its own.
	Download(ctx context.Context) error
	// Restart relaunches into the swapped binary. Only valid after Download.
	Restart(ctx context.Context) error
	// Changelog returns the latest release's notes as Markdown, or a fixed
	// placeholder when GitHub can't be reached.
	Changelog(ctx context.Context) string
}

// AppNameLookup resolves a Discord Application ID to its public display
type AppNameLookup interface {
	Name(ctx context.Context, appID string) (string, error)
}

// CatalogueSource hands out the current content snapshot, the same seam
// internal/discord uses. *content.Cache satisfies it.
type CatalogueSource interface {
	Snapshot() *content.Catalogue
}

// ImageChecker checks a custom image link before it is saved. Its error and
// warning are both shown to the user.
type ImageChecker interface {
	Check(ctx context.Context, link string) (warning string, err error)
}

// App exposes the settings surface to the frontend. Everything runtime-visible
// goes through the config.Store it holds; the daemon reads the same store.
type App struct {
	store  *config.Store
	pauser Pauser

	status    *statusBridge
	updater   AppUpdater
	appLookup AppNameLookup
	catalogue CatalogueSource
	images    ImageChecker

	logs       *logging.Ring
	logDir     string
	openFolder func(string) error
}

// Option configures optional App wiring the settings surface does not need.
type Option func(*App)

// WithStatus wires the status bridge over conns, probe, and state changes.
func WithStatus(conns Connections, probe PresenceProbe, states <-chan *state.State) Option {
	return func(a *App) {
		a.status = newStatusBridge(conns, probe, a.pauser, states)
	}
}

// WithUpdater wires the App Update surface. Omitted entirely in a headless build.
func WithUpdater(u AppUpdater) Option {
	return func(a *App) { a.updater = u }
}

// WithAppNameLookup wires the Discord Application ID name lookup.
func WithAppNameLookup(l AppNameLookup) Option {
	return func(a *App) { a.appLookup = l }
}

// WithCatalogue wires the content catalogue the settings preview reads art
// from. Without it the preview falls back to the app's own icon.
func WithCatalogue(c CatalogueSource) Option {
	return func(a *App) { a.catalogue = c }
}

// WithImageChecker wires the custom image link check.
func WithImageChecker(c ImageChecker) Option {
	return func(a *App) { a.images = c }
}

// New builds an App over store and the daemon's pause control.
func New(store *config.Store, pauser Pauser, opts ...Option) *App {
	a := &App{store: store, pauser: pauser, openFolder: defaultOpenFolder}
	for _, opt := range opts {
		opt(a)
	}
	return a
}

// GetStatus returns the current status snapshot. Zero value until WithStatus
// is wired.
func (a *App) GetStatus() StatusSnapshot {
	if a.status == nil {
		return StatusSnapshot{}
	}
	return a.status.snapshot()
}

// OnStatusChange registers the callback fired whenever the status snapshot
// changes. The GUI adapter forwards it to a frontend event.
func (a *App) OnStatusChange(fn func(StatusSnapshot)) {
	if a.status == nil {
		return
	}
	a.status.setOnChange(fn)
}

// RunStatus drives the status bridge until ctx is canceled. Without WithStatus
// it just blocks until then. The GUI adapter runs this in a goroutine.
func (a *App) RunStatus(ctx context.Context) {
	if a.status == nil {
		<-ctx.Done()
		return
	}
	a.status.run(ctx)
}

// GetVersion returns the running build's version: the release tag injected at
// build time, or a clear placeholder for a dev build.
func (a *App) GetVersion() string {
	return version.Version()
}

// OnUpdateChange registers the callback fired whenever the App Update status
// changes. No-op if the updater was never wired (headless build).
func (a *App) OnUpdateChange(fn func(UpdateStatus)) {
	if a.updater == nil {
		return
	}
	a.updater.OnChange(fn)
}

// RunUpdates drives the App Update launch and periodic checks until ctx is
// canceled. Without WithUpdater it just blocks until then.
func (a *App) RunUpdates(ctx context.Context) {
	if a.updater == nil {
		<-ctx.Done()
		return
	}
	a.updater.Run(ctx)
}

// GetUpdateStatus returns the last known App Update status without checking
// again. Zero value until WithUpdater is wired.
func (a *App) GetUpdateStatus() UpdateStatus {
	if a.updater == nil {
		return UpdateStatus{}
	}
	return a.updater.Current()
}

// CheckForUpdates runs the manual "Check for updates" action.
func (a *App) CheckForUpdates(ctx context.Context) (UpdateStatus, error) {
	if a.updater == nil {
		return UpdateStatus{}, nil
	}
	return a.updater.Check(ctx)
}

// RetryUpdate downloads, verifies, and swaps the pending release by hand.
func (a *App) RetryUpdate(ctx context.Context) error {
	if a.updater == nil {
		return fmt.Errorf("no update available")
	}
	return a.updater.Download(ctx)
}

// RestartForUpdate relaunches into the freshly swapped binary. Only valid
// once the release is downloaded, verified, and staged (UpdateStatus.Ready).
func (a *App) RestartForUpdate(ctx context.Context) error {
	if a.updater == nil {
		return fmt.Errorf("no update staged")
	}
	return a.updater.Restart(ctx)
}

// GetChangelog returns the latest release's notes as Markdown, or a fixed
// placeholder when GitHub can't be reached.
func (a *App) GetChangelog(ctx context.Context) string {
	if a.updater == nil {
		return "changelog unavailable"
	}
	return a.updater.Changelog(ctx)
}

// GetSettings returns the current settings as a value copy for the frontend.
func (a *App) GetSettings() config.Config {
	return *a.store.Load()
}

// GetDefaultConfig returns the built-in default settings tree, so the GUI can
// offer a "reset to default" action next to each setting.
func (a *App) GetDefaultConfig() config.Config {
	return *config.DefaultConfig()
}

// ApplySettings validates cfg, persists it, and swaps it in live. A returned
// error means nothing changed and the message is meant for the user.
func (a *App) ApplySettings(cfg config.Config) error {
	return a.store.Apply(cfg)
}

// GetApplicationName resolves appID to its public Discord Application name,
// so a custom ID can be shown by name instead of just its digits.
func (a *App) GetApplicationName(ctx context.Context, appID string) (string, error) {
	if a.appLookup == nil {
		return "", fmt.Errorf("application name lookup unavailable")
	}
	return a.appLookup.Name(ctx, appID)
}

// ImageLinkCheck is the verdict on a custom image link, in text for the user.
// No problem means it can be used; a warning means it may not last.
type ImageLinkCheck struct {
	Problem string `json:"problem"`
	Warning string `json:"warning"`
}

// CheckImageLink reports whether link is an image Discord can show.
func (a *App) CheckImageLink(ctx context.Context, link string) ImageLinkCheck {
	if a.images == nil {
		return ImageLinkCheck{Problem: "Image links can't be checked right now."}
	}
	warning, err := a.images.Check(ctx, link)
	if err != nil {
		problem := err.Error()
		return ImageLinkCheck{Problem: strings.ToUpper(problem[:1]) + problem[1:] + "."}
	}
	return ImageLinkCheck{Warning: warning}
}

// ConfigBounds is the min/max the Advanced screen clamps its numeric fields
// to, read from config so the UI can't drift from what Validate() accepts.
type ConfigBounds struct {
	UpdateIntervalMin int `json:"update_interval_min"`
	UpdateIntervalMax int `json:"update_interval_max"`
}

// GetConfigBounds returns the numeric bounds the Advanced screen clamps to.
func (a *App) GetConfigBounds() ConfigBounds {
	return ConfigBounds{
		UpdateIntervalMin: config.MinUpdateInterval,
		UpdateIntervalMax: config.MaxUpdateInterval,
	}
}

// SetPaused toggles the runtime pause flag. Paused clears Discord presence
// immediately; it never persists to Config and resets to unpaused on restart.
func (a *App) SetPaused(paused bool) {
	a.pauser.SetPaused(paused)
}

// IsPaused reports the runtime pause flag.
func (a *App) IsPaused() bool {
	return a.pauser.IsPaused()
}

// SubscribeSettings returns a channel that receives the new settings on every
// successful ApplySettings. The GUI adapter forwards these to the frontend.
func (a *App) SubscribeSettings() <-chan *config.Config {
	return a.store.Subscribe()
}

// TextPart is one {token} a line can carry, with what it stands for in the
// sample the previews use.
type TextPart struct {
	Name    string `json:"name"`
	Example string `json:"example"`
	// Missing is true for a token with no value at this moment, like the map
	// while in the lobby. Only set when asking for live values.
	Missing bool `json:"missing"`
}

// GetTextParts returns the tokens that show something in ctx under cfg. One
// that is switched off, like the rank, is left out. With live set, what the
// player is doing now takes the place of the sample wherever it has a value.
func (a *App) GetTextParts(ctx string, cfg config.Config, live bool, look int) []TextPart {
	tctx := template.Context(ctx)
	cat, now := a.snapshot(), a.liveState()
	sample := previewSample(tctx, &cfg, cat, now, look)
	var tokens map[string]string
	if live && now != nil {
		tokens = discord.Tokens(now, &cfg, cat)
	}
	var parts []TextPart
	for _, name := range template.KnownTokens(tctx) {
		if sample[name] == "" {
			continue
		}
		part := TextPart{Name: name, Example: sample[name]}
		if value := tokens[name]; value != "" {
			part.Example = value
		} else {
			part.Missing = tokens != nil
		}
		parts = append(parts, part)
	}
	return parts
}

// liveState is the state behind the status now on Discord, or nil.
func (a *App) liveState() *state.State {
	if a.status == nil {
		return nil
	}
	return a.status.liveState()
}

// snapshot is the current catalogue. Nil is fine: every lookup misses and the
// app icon stands in.
func (a *App) snapshot() *content.Catalogue {
	if a.catalogue == nil {
		return nil
	}
	return a.catalogue.Snapshot()
}

// TemplatePreview is the rendered result of one presence template pair against
// sample data, plus any unknown-token warnings the engine reported.
type TemplatePreview struct {
	Details  string   `json:"details"`
	State    string   `json:"state"`
	Warnings []string `json:"warnings"`
}

// RenderTemplatePreview renders tmpl for ctx the same way the daemon will: a
// blank line falls back to the default, an empty sample to the built-in sample.
func (a *App) RenderTemplatePreview(ctx string, tmpl config.TemplatePair, sample map[string]string) (TemplatePreview, error) {
	tctx := template.Context(ctx)
	if !template.IsContext(tctx) {
		return TemplatePreview{}, fmt.Errorf("unknown presence context %q", ctx)
	}
	if len(sample) == 0 {
		sample = template.SampleData(tctx)
	}
	return textPreview(template.RenderPair(tctx, tmpl.Details, tmpl.State, sample)), nil
}

// DisplayPreview is one presence context as Discord would show it under a set
// of settings, against sample data or the live state.
type DisplayPreview struct {
	TemplatePreview
	LargeImage string `json:"large_image"`
	SmallImage string `json:"small_image"`
	// Start is when the elapsed timer began, in Unix seconds. Zero in a sample.
	Start int64 `json:"start"`
	// Look is the agent and rank a sample has, for asking for more like it.
	Look int `json:"look"`
}

// GetLivePreview renders the player's own status as it is now with cfg, which
// doesn't have to be saved yet. It fails while no status is on Discord.
func (a *App) GetLivePreview(cfg config.Config) (DisplayPreview, error) {
	st := a.liveState()
	if st == nil {
		return DisplayPreview{}, fmt.Errorf("no live status")
	}
	cat := a.snapshot()
	rpc := discord.MapStateToPresence(st, &cfg, cat)
	return DisplayPreview{
		TemplatePreview: textPreview(cfg.RenderText(template.Context(st.PhaseContext()), discord.Tokens(st, &cfg, cat))),
		LargeImage:      rpc.LargeImage,
		SmallImage:      rpc.SmallImage,
		Start:           rpc.Start,
	}, nil
}

// GetDisplayPreview renders ctx with the text, toggles and images in cfg,
// which doesn't have to be saved yet. look picks the sample's agent and rank.
func (a *App) GetDisplayPreview(ctx string, cfg config.Config, look int) (DisplayPreview, error) {
	tctx := template.Context(ctx)
	if !template.IsContext(tctx) {
		return DisplayPreview{}, fmt.Errorf("unknown presence context %q", ctx)
	}
	return renderSample(tctx, &cfg, a.snapshot(), a.liveState(), look), nil
}

// renderSample is a sample player's presence in ctx.
func renderSample(ctx template.Context, cfg *config.Config, cat *content.Catalogue, now *state.State, look int) DisplayPreview {
	// The images come from the code that builds real presences, so the preview
	// can't disagree with Discord.
	rpc := discord.MapStateToPresence(previewState(ctx, cat, now, look), cfg, cat)
	sample := previewSample(ctx, cfg, cat, now, look)
	// The sample player is at the keyboard.
	delete(sample, "idle")
	return DisplayPreview{
		TemplatePreview: textPreview(cfg.RenderText(ctx, sample)),
		LargeImage:      rpc.LargeImage,
		SmallImage:      rpc.SmallImage,
		Look:            look,
	}
}

// exampleStates are what the whole-game example goes through between matches.
var exampleStates = []template.Context{
	template.ContextInClient, template.ContextInLobby, template.ContextInQueue, template.ContextAgentSelect,
}

// GetExamples returns the statuses an example goes through while there is no
// real one: every agent once, with changing ranks. They all sit in ctx, or in
// every part of the game when ctx is empty.
func (a *App) GetExamples(ctx string, cfg config.Config) ([]DisplayPreview, error) {
	tctx := template.Context(ctx)
	if ctx != "" && !template.IsContext(tctx) {
		return nil, fmt.Errorf("unknown presence context %q", ctx)
	}
	cat := a.snapshot()
	looks := max(len(cat.Agents(types.DefaultLocale)), len(exampleStates))
	var out []DisplayPreview
	for look := range looks {
		if ctx != "" {
			out = append(out, renderSample(tctx, &cfg, cat, nil, look))
			continue
		}
		match := renderSample(template.ContextInMatch, &cfg, cat, nil, look)
		between := renderSample(exampleStates[look%len(exampleStates)], &cfg, cat, nil, look)
		// The user's own text stays put, also where some of it has no value.
		if cfg.Everywhere.Details != "" {
			between.Details = match.Details
		}
		if cfg.Everywhere.State != "" {
			between.State = match.State
		}
		out = append(out, between, match)
	}
	return out, nil
}

// textPreview turns the engine's result into a preview, with a warning for
// each unknown token.
func textPreview(details, state string, unknown []string) TemplatePreview {
	var warnings []string
	for _, name := range unknown {
		warnings = append(warnings, fmt.Sprintf("unknown token {%s}", name))
	}
	sort.Strings(warnings)

	return TemplatePreview{Details: details, State: state, Warnings: warnings}
}
