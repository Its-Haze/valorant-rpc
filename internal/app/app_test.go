package app

import (
	"context"
	"errors"
	"reflect"
	"strings"
	"testing"

	"github.com/its-haze/valorant-rpc/internal/config"
	"github.com/its-haze/valorant-rpc/internal/discord"
	"github.com/its-haze/valorant-rpc/internal/state"
	"github.com/its-haze/valorant-rpc/internal/version"
	"github.com/its-haze/valorant-rpc/pkg/types"
)

// fakePauser records the last SetPaused value and reports it from IsPaused.
type fakePauser struct{ paused bool }

func (f *fakePauser) SetPaused(p bool) { f.paused = p }
func (f *fakePauser) IsPaused() bool   { return f.paused }

// fakeUpdater is a scripted AppUpdater.
type fakeUpdater struct {
	current     UpdateStatus
	checkErr    error
	downloadErr error
	restartErr  error
	changelog   string
	ran         bool
	onChange    func(UpdateStatus)
}

func (f *fakeUpdater) Run(ctx context.Context) {
	f.ran = true
	<-ctx.Done()
}
func (f *fakeUpdater) OnChange(fn func(UpdateStatus)) { f.onChange = fn }
func (f *fakeUpdater) Current() UpdateStatus          { return f.current }
func (f *fakeUpdater) Check(context.Context) (UpdateStatus, error) {
	return f.current, f.checkErr
}
func (f *fakeUpdater) Download(context.Context) error   { return f.downloadErr }
func (f *fakeUpdater) Restart(context.Context) error    { return f.restartErr }
func (f *fakeUpdater) Changelog(context.Context) string { return f.changelog }

func TestApp_GetVersion_DevPlaceholderWithoutInjection(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})
	if got := a.GetVersion(); got != version.DevPlaceholder {
		t.Fatalf("GetVersion() = %q, want %q", got, version.DevPlaceholder)
	}
}

func TestApp_UpdateMethods_NilUpdaterDegradeGracefully(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	if got := a.GetUpdateStatus(); got.Available {
		t.Fatalf("GetUpdateStatus() = %+v, want empty", got)
	}
	if _, err := a.CheckForUpdates(context.Background()); err != nil {
		t.Fatalf("CheckForUpdates without an updater errored: %v", err)
	}
	if err := a.RetryUpdate(context.Background()); err == nil {
		t.Fatal("RetryUpdate without an updater should error")
	}
	if err := a.RestartForUpdate(context.Background()); err == nil {
		t.Fatal("RestartForUpdate without an updater should error")
	}
	if got := a.GetChangelog(context.Background()); got != "changelog unavailable" {
		t.Fatalf("GetChangelog() = %q, want the fallback", got)
	}
}

func TestApp_UpdateMethods_DelegateToUpdater(t *testing.T) {
	u := &fakeUpdater{
		current:   UpdateStatus{Available: true, Version: "2.0.0"},
		changelog: "## notes",
	}
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{}, WithUpdater(u))

	if got := a.GetUpdateStatus(); got != u.current {
		t.Fatalf("GetUpdateStatus() = %+v, want %+v", got, u.current)
	}
	if got, err := a.CheckForUpdates(context.Background()); err != nil || got != u.current {
		t.Fatalf("CheckForUpdates() = (%+v, %v), want (%+v, nil)", got, err, u.current)
	}
	if got := a.GetChangelog(context.Background()); got != "## notes" {
		t.Fatalf("GetChangelog() = %q, want %q", got, "## notes")
	}

	u.downloadErr = errors.New("boom")
	if err := a.RetryUpdate(context.Background()); err == nil {
		t.Fatal("RetryUpdate did not propagate the updater's error")
	}
	u.downloadErr = nil
	if err := a.RetryUpdate(context.Background()); err != nil {
		t.Fatalf("RetryUpdate: %v", err)
	}
	if err := a.RestartForUpdate(context.Background()); err != nil {
		t.Fatalf("RestartForUpdate: %v", err)
	}

	var seen UpdateStatus
	a.OnUpdateChange(func(s UpdateStatus) { seen = s })
	u.onChange(UpdateStatus{Available: true, Version: "3.0.0"})
	if seen.Version != "3.0.0" {
		t.Fatalf("OnUpdateChange did not wire through to the updater: %+v", seen)
	}

	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan struct{})
	go func() { a.RunUpdates(ctx); close(done) }()
	cancel()
	<-done
	if !u.ran {
		t.Fatal("RunUpdates did not call the updater's Run")
	}
}

func TestApp_ApplySettingsPersistsAndGetReflects(t *testing.T) {
	t.Setenv("APPDATA", t.TempDir())
	store := config.NewStore(config.DefaultConfig())
	a := New(store, &fakePauser{})

	cfg := a.GetSettings()
	cfg.Display.Default.ShowStats = false
	cfg.Advanced.UpdateInterval = 2500

	if err := a.ApplySettings(cfg); err != nil {
		t.Fatalf("ApplySettings failed: %v", err)
	}

	got := a.GetSettings()
	if got.Display.Default.ShowStats || got.Advanced.UpdateInterval != 2500 {
		t.Fatalf("GetSettings did not reflect the change: %+v", got)
	}
}

func TestApp_ApplySettingsRejectsInvalid(t *testing.T) {
	t.Setenv("APPDATA", t.TempDir())
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	cfg := a.GetSettings()
	cfg.DiscordAppID = ""

	if err := a.ApplySettings(cfg); err == nil {
		t.Fatal("ApplySettings accepted an empty DiscordAppID")
	}
	if a.GetSettings().DiscordAppID == "" {
		t.Fatal("rejected ApplySettings still mutated live settings")
	}
}

func TestApp_RenderTemplatePreview_UsesSampleDataAndDefaults(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	dt, st := config.DefaultConfig().Presence.Templates["in-match"].Details, config.DefaultConfig().Presence.Templates["in-match"].State
	got, err := a.RenderTemplatePreview("in-match", config.TemplatePair{Details: dt, State: st}, nil)
	if err != nil {
		t.Fatalf("RenderTemplatePreview: %v", err)
	}
	if got.Details != "Competitive" || got.State != "In a match · 7-5" {
		t.Fatalf("preview = %+v, want the sample-data render", got)
	}
	if len(got.Warnings) != 0 {
		t.Fatalf("warnings = %v, want none", got.Warnings)
	}
}

func TestApp_RenderTemplatePreview_ReportsUnknownTokens(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	got, err := a.RenderTemplatePreview("in-client",
		config.TemplatePair{Details: "{riot_id} {foo}", State: "{bar}"},
		map[string]string{"riot_id": "Haze"})
	if err != nil {
		t.Fatalf("RenderTemplatePreview: %v", err)
	}
	if got.Details != "Haze {foo}" || got.State != "{bar}" {
		t.Fatalf("preview = %+v, want unknown tokens left literal", got)
	}
	if want := []string{"unknown token {bar}", "unknown token {foo}"}; !reflect.DeepEqual(got.Warnings, want) {
		t.Fatalf("warnings = %v, want %v", got.Warnings, want)
	}
}

func TestApp_RenderTemplatePreview_RejectsUnknownContext(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})
	if _, err := a.RenderTemplatePreview("bogus", config.TemplatePair{}, nil); err == nil {
		t.Fatal("accepted an unknown presence context")
	}
}

// A blank line in the preview must resolve to the same default the daemon uses,
// so the settings screen can't show something Discord won't.
func TestApp_RenderTemplatePreview_BlankLineMatchesRuntimeDefault(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	got, err := a.RenderTemplatePreview("in-match", config.TemplatePair{Details: "", State: "custom state"}, nil)
	if err != nil {
		t.Fatalf("RenderTemplatePreview: %v", err)
	}
	if got.Details != "Competitive" {
		t.Fatalf("blank Details previewed as %q, want the built-in default", got.Details)
	}
	if got.State != "custom state" {
		t.Fatalf("State = %q, want the override", got.State)
	}
}

// A non-nil but empty sample map (what the JS boundary produces from {}) must
// still fall back to representative data, not render every token empty.
func TestApp_RenderTemplatePreview_EmptyMapUsesSampleData(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	got, err := a.RenderTemplatePreview("agent-select", config.TemplatePair{}, map[string]string{})
	if err != nil {
		t.Fatalf("RenderTemplatePreview: %v", err)
	}
	if got.Details == "" {
		t.Fatal("empty sample map produced a blank preview")
	}
}

// displayConfig is the default settings with what a display preview depends on.
func displayConfig(showRank, showStats bool, matchImage string) config.Config {
	cfg := *config.DefaultConfig()
	cfg.PerSituation = true
	cfg.Display.Default.ShowRank, cfg.Display.Default.ShowStats = showRank, showStats
	cfg.Display.MatchImage.Source = matchImage
	return cfg
}

func TestApp_GetDisplayPreview_ShowsScoreWhenStatsEnabled(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	got, err := a.GetDisplayPreview("in-match", displayConfig(true, true, config.ImageAgent), 0)
	if err != nil {
		t.Fatalf("GetDisplayPreview: %v", err)
	}
	if !strings.Contains(got.State, "7-5") {
		t.Fatalf("State = %q, want the sample score included", got.State)
	}
}

func TestApp_GetDisplayPreview_HidesScoreWhenStatsDisabled(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	got, err := a.GetDisplayPreview("in-match", displayConfig(true, false, config.ImageAgent), 0)
	if err != nil {
		t.Fatalf("GetDisplayPreview: %v", err)
	}
	if strings.Contains(got.State, "7-5") {
		t.Fatalf("State = %q, the score should be hidden", got.State)
	}
}

func TestApp_GetDisplayPreview_HidesRankWhenDisabled(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	got, err := a.GetDisplayPreview("in-client", displayConfig(false, true, config.ImageAgent), 0)
	if err != nil {
		t.Fatalf("GetDisplayPreview: %v", err)
	}
	if strings.Contains(got.State, "Immortal 2") {
		t.Fatalf("State = %q, the rank should be hidden", got.State)
	}
}

func TestApp_GetDisplayPreview_RejectsUnknownContext(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})
	if _, err := a.GetDisplayPreview("bogus", displayConfig(true, true, config.ImageAgent), 0); err == nil {
		t.Fatal("accepted an unknown presence context")
	}
}

// Without a catalogue the preview still has to show something, and the app's
// own icon is what a real send falls back to as well.
func TestApp_GetDisplayPreview_FallsBackToTheAppIcon(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	got, err := a.GetDisplayPreview("in-match", displayConfig(true, true, config.ImageAgent), 0)
	if err != nil {
		t.Fatalf("GetDisplayPreview: %v", err)
	}
	if got.LargeImage != discord.ValorantLogoURL() || got.SmallImage != discord.ValorantLogoSmallURL() {
		t.Fatalf("preview images = %q / %q, want the app icon large and the borderless mark small", got.LargeImage, got.SmallImage)
	}
}

// The emblem only replaces the small icon where a real ranked send would
// swap it in, which is the contexts whose sample sits in Competitive.
func TestApp_GetDisplayPreview_UsesTheRankEmblemWhereRankedSendsWould(t *testing.T) {
	cat := fakeCatalogue{testCatalogue(t)}
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{}, WithCatalogue(cat))

	emblem, ok := cat.Snapshot().Tier(previewSampleTier, types.DefaultLocale)
	if !ok {
		t.Fatalf("tier %d did not resolve in the test catalogue", previewSampleTier)
	}

	for ctx, wantEmblem := range map[string]bool{
		"in-client": false, "in-lobby": true, "in-queue": true, "custom-game": false,
		"agent-select": true, "in-match": true,
	} {
		got, err := a.GetDisplayPreview(ctx, displayConfig(true, true, config.ImageAgent), 0)
		if err != nil {
			t.Fatalf("GetDisplayPreview(%s): %v", ctx, err)
		}
		want := discord.ValorantLogoSmallURL()
		if wantEmblem {
			want = emblem.LargeIcon
		}
		if got.SmallImage != want {
			t.Errorf("%s small image = %q, want %q", ctx, got.SmallImage, want)
		}
	}
}

// Turning the rank off has to drop the emblem too, not just the text.
func TestApp_GetDisplayPreview_DropsTheEmblemWithTheRank(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{}, WithCatalogue(fakeCatalogue{testCatalogue(t)}))

	got, err := a.GetDisplayPreview("in-match", displayConfig(false, true, config.ImageAgent), 0)
	if err != nil {
		t.Fatalf("GetDisplayPreview: %v", err)
	}
	if got.SmallImage != discord.ValorantLogoSmallURL() {
		t.Fatalf("small image = %q, want the borderless mark with the rank off", got.SmallImage)
	}
}

func TestApp_GetTextParts(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})
	examples := func(ctx string, cfg config.Config) map[string]string {
		out := map[string]string{}
		for _, p := range a.GetTextParts(ctx, cfg, false, 0) {
			out[p.Name] = p.Example
		}
		return out
	}

	all := examples("in-match", displayConfig(true, true, config.ImageAgent))
	if all["map"] != "Ascent" || all["score"] != "7-5" || all["rank"] != "Immortal 2" {
		t.Errorf("in-match parts = %v", all)
	}
	off := examples("in-match", displayConfig(false, false, config.ImageAgent))
	if off["rank"] != "" || off["score"] != "" || off["map"] != "Ascent" {
		t.Errorf("parts with the rank and score off = %v", off)
	}
	if got := examples("in-client", displayConfig(true, true, config.ImageAgent)); got["map"] != "" || got["rank"] != "" {
		t.Errorf("in-client offers what it can't show: %v", got)
	}
	if got := a.GetTextParts("bogus", *config.DefaultConfig(), true, 0); got != nil {
		t.Errorf("unknown context = %v, want nil", got)
	}
}

func TestApp_GetConfigBounds_MatchesConfigPackage(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	want := ConfigBounds{
		UpdateIntervalMin: config.MinUpdateInterval,
		UpdateIntervalMax: config.MaxUpdateInterval,
	}
	if got := a.GetConfigBounds(); got != want {
		t.Errorf("GetConfigBounds() = %+v, want %+v", got, want)
	}
}

func TestApp_GetDefaultConfig_MatchesConfigDefault(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})
	got := a.GetDefaultConfig()
	want := *config.DefaultConfig()
	if got.DiscordAppID != want.DiscordAppID || got.Display.Default != want.Display.Default {
		t.Fatalf("GetDefaultConfig() = %+v, want %+v", got, want)
	}
}

type fakeAppLookup struct {
	name string
	err  error
}

func (f *fakeAppLookup) Name(context.Context, string) (string, error) { return f.name, f.err }

func TestApp_GetApplicationName_NilLookupErrors(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})
	if _, err := a.GetApplicationName(context.Background(), "123"); err == nil {
		t.Fatal("GetApplicationName without WithAppNameLookup should error")
	}
}

func TestApp_GetApplicationName_DelegatesToLookup(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{},
		WithAppNameLookup(&fakeAppLookup{name: "Jungle diff"}))

	got, err := a.GetApplicationName(context.Background(), "123")
	if err != nil {
		t.Fatalf("GetApplicationName: %v", err)
	}
	if got != "Jungle diff" {
		t.Errorf("GetApplicationName() = %q, want %q", got, "Jungle diff")
	}
}

func TestApp_GetApplicationName_PropagatesLookupError(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{},
		WithAppNameLookup(&fakeAppLookup{err: errors.New("not found")}))

	if _, err := a.GetApplicationName(context.Background(), "bogus"); err == nil {
		t.Fatal("GetApplicationName did not propagate the lookup error")
	}
}

func TestApp_PauseDelegatesToPauser(t *testing.T) {
	p := &fakePauser{}
	a := New(config.NewStore(config.DefaultConfig()), p)

	if a.IsPaused() {
		t.Fatal("expected unpaused initially")
	}
	a.SetPaused(true)
	if !p.paused || !a.IsPaused() {
		t.Fatal("SetPaused(true) did not reach the pauser")
	}
	a.SetPaused(false)
	if p.paused || a.IsPaused() {
		t.Fatal("SetPaused(false) did not reach the pauser")
	}
}

// GetDisplayPreview blanks tokens in the sample map to honor the display
// toggles. template.SampleData hands back a clone for exactly this reason; if
// it ever stopped, one preview with a toggle off would blank every later one.
func TestApp_GetDisplayPreview_ToggleOffDoesNotLeakIntoTheNextCall(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{})

	if _, err := a.GetDisplayPreview("in-match", displayConfig(false, false, config.ImageAgent), 0); err != nil {
		t.Fatalf("GetDisplayPreview with the toggles off: %v", err)
	}

	got, err := a.GetDisplayPreview("in-match", displayConfig(true, true, config.ImageAgent), 0)
	if err != nil {
		t.Fatalf("GetDisplayPreview with the toggles on: %v", err)
	}
	if !strings.Contains(got.State, "7-5") {
		t.Fatalf("State = %q, want the score back once stats are on again", got.State)
	}
}

// The preview art is pinned rather than picked from whatever sorts first, so
// it cannot change under the user or land on whatever sorts first.
func TestPreviewArtIsPinned(t *testing.T) {
	if previewCard == "" || previewAgent == "" {
		t.Fatal("preview art is unpinned")
	}
	// "Agents on Leave: Seoul", chosen by Haze after two rounds of options.
	const chosen = "305a3cdf-43eb-ada2-f747-a080710c9605"
	if previewCard != chosen {
		t.Errorf("previewCard = %q, want the card that was picked", previewCard)
	}
}

// The preview has to follow the settings it is given, not the stored ones, or
// the picture does not change until the screen is reopened.
func TestGetDisplayPreview_FollowsTheGivenSettings(t *testing.T) {
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{}, WithCatalogue(fakeCatalogue{testCatalogue(t)}))

	agent, err := a.GetDisplayPreview("in-match", displayConfig(true, true, config.ImageAgent), 0)
	if err != nil {
		t.Fatalf("GetDisplayPreview: %v", err)
	}
	card, err := a.GetDisplayPreview("in-match", displayConfig(true, true, config.ImagePlayerCard), 0)
	if err != nil {
		t.Fatalf("GetDisplayPreview: %v", err)
	}

	if agent.LargeImage == card.LargeImage {
		t.Errorf("both settings previewed %q, want different art", agent.LargeImage)
	}
}

// While a status is on Discord, the card shows that one and not the sample.
func TestApp_LivePreview(t *testing.T) {
	cat := fakeCatalogue{testCatalogue(t)}
	conns := &fakeConns{}
	probe, pauser := &fakeProbe{}, &fakePauser{}
	a := New(config.NewStore(config.DefaultConfig()), pauser, WithCatalogue(cat), WithStatus(conns, probe, nil))
	cfg := *config.DefaultConfig()
	if _, err := a.GetLivePreview(cfg); err == nil {
		t.Fatal("previewed a live status before there was one")
	}

	st := state.NewState()
	st.RiotID, st.Tagline = "Own", "EUW"
	st.SessionLoopState, st.MenuScreen = types.SessionLoopMenus, types.ScreenLobby
	st.QueueID, st.PartySize, st.MaxPartySize = "unrated", 3, 5
	a.status.state = st
	conns.game.Store(true)
	conns.riot.Store(true)
	conns.discord.Store(true)
	probe.set(discord.LastSent{Data: &discord.RPCData{Details: "Unrated"}})

	got, err := a.GetLivePreview(cfg)
	if err != nil || got.Details != "Unrated" || got.State != "In lobby · (3/5)" || got.Start != st.ContextEnteredAt.Unix() {
		t.Fatalf("live preview = %+v, %v", got, err)
	}

	// Unsaved text shows too, and the map leaves the automatic text in the lobby.
	cfg.Everywhere.Details, cfg.Everywhere.State = "I'm {riot_id}", "on {map}"
	if got, _ = a.GetLivePreview(cfg); got.Details != "I'm Own#EUW" || got.State != "In lobby · (3/5)" {
		t.Fatalf("live preview of own text = %+v", got)
	}

	parts := map[string]TextPart{}
	for _, p := range a.GetTextParts("in-match", cfg, true, 0) {
		parts[p.Name] = p
	}
	if p := parts["mode"]; p.Example != "Unrated" || p.Missing {
		t.Errorf("mode = %+v, want the live one", p)
	}
	if p := parts["map"]; p.Example != "Ascent" || !p.Missing {
		t.Errorf("map = %+v, want the sample, marked missing", p)
	}

	pauser.paused = true
	if _, err := a.GetLivePreview(cfg); err == nil || a.GetStatus().Live {
		t.Fatal("still live while paused")
	}
}

// Each example has to hold together as one status.
func TestApp_GetExamples(t *testing.T) {
	cat := fakeCatalogue{testCatalogue(t)}
	a := New(config.NewStore(config.DefaultConfig()), &fakePauser{}, WithCatalogue(cat))
	agents := cat.Snapshot().Agents(types.DefaultLocale)
	cfg := *config.DefaultConfig()
	cfg.Everywhere.State = "{agent}, {rank}"

	got, err := a.GetExamples("", cfg)
	if err != nil || len(got) != 2*len(agents) {
		t.Fatalf("got %d examples, %v, want two for each of %d agents", len(got), err, len(agents))
	}
	seen := map[string]bool{}
	for i, p := range got {
		name, rank, _ := strings.Cut(p.State, ", ")
		for _, tier := range cat.Snapshot().Tiers(types.DefaultLocale) {
			if tier.Name == rank && p.SmallImage != tier.LargeIcon && i%8 != 0 {
				t.Errorf("example %d says %s over another badge", i, rank)
			}
		}
		if i%2 == 0 {
			continue
		}
		for _, agent := range agents {
			if agent.Name == name && p.LargeImage == agent.Icon {
				seen[name] = true
			}
		}
	}
	if len(seen) != len(agents) {
		t.Errorf("agents shown with their own name = %v, want all %d", seen, len(agents))
	}

	if got, _ = a.GetExamples("in-queue", cfg); len(got) == 0 || got[0].Details != "Competitive" {
		t.Errorf("examples of one situation = %+v", got)
	}
	if _, err := a.GetExamples("bogus", cfg); err == nil {
		t.Error("accepted an unknown presence context")
	}
}
