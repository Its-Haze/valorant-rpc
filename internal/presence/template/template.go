// Package template renders a Discord presence details/state line by plain
// {token} substitution: no logic, no conditionals, deliberately not text/template.
package template

import (
	"maps"
	"regexp"
	"strings"
)

// Context names a presence phase with its own token vocabulary and defaults.
type Context string

// emptyMark stands in for a known token that resolved to empty, so cleanup can
// tell "author typed nothing here" from "token collapsed to nothing".
const emptyMark = "\x00"

// separators are trimmed when they dangle at an end or pile up after a token
// collapses. U+00B7 is the middot this app's own stat lines use; U+2022 the bullet.
const separators = "-|\u2022\u00b7"

var (
	tokenRe = regexp.MustCompile(`\{([a-zA-Z][a-zA-Z0-9_]*)\}`)
	seamRe  = regexp.MustCompile(`\s*` + emptyMark + `\s*`)
	sepRun  = regexp.MustCompile(`([` + separators + `])(?:\s*[` + separators + `])+`)
	endTrim = regexp.MustCompile(`^[\s` + separators + `]+|[\s` + separators + `]+$`)
)

// The four tables below are filled in alongside the presence builders. Until
// then this package is the rendering engine and nothing more.
var (
	knownTokens = map[Context][]string{}
	defaults    = map[Context][2]string{}
	sampleData  = map[Context]map[string]string{}
	// order carries the phase chronology the maps above cannot express.
	order = []Context{}
)

// Contexts returns every context in a stable, phase-chronological order.
func Contexts() []Context {
	out := make([]Context, len(order))
	copy(out, order)
	return out
}

// KnownTokens returns the token names valid for ctx, or nil for an unknown ctx.
func KnownTokens(ctx Context) []string {
	src := knownTokens[ctx]
	if src == nil {
		return nil
	}
	out := make([]string, len(src))
	copy(out, src)
	return out
}

// IsContext reports whether ctx is one this package knows.
func IsContext(ctx Context) bool {
	_, ok := knownTokens[ctx]
	return ok
}

// Default returns the built-in details and state templates for ctx.
func Default(ctx Context) (details, state string) {
	d := defaults[ctx]
	return d[0], d[1]
}

// SampleData returns a representative token map for ctx, for previews.
func SampleData(ctx Context) map[string]string {
	return maps.Clone(sampleData[ctx])
}

// RenderPair resolves each template for ctx (the override when non-empty, else
// the default), renders both against data, returns deduped unknown-token names.
func RenderPair(ctx Context, overrideDetails, overrideState string, data map[string]string) (details, state string, warnings []string) {
	detailsTmpl, stateTmpl := Default(ctx)
	if overrideDetails != "" {
		detailsTmpl = overrideDetails
	}
	if overrideState != "" {
		stateTmpl = overrideState
	}

	var dw, sw []string
	details, dw = Render(ctx, detailsTmpl, data)
	state, sw = Render(ctx, stateTmpl, data)

	seen := map[string]bool{}
	for _, name := range append(dw, sw...) {
		if !seen[name] {
			seen[name] = true
			warnings = append(warnings, name)
		}
	}
	return details, state, warnings
}

// Render substitutes each {token} in tmpl from data. Unknown tokens stay literal
// and come back by name; a missing or empty known token collapses with its seam.
func Render(ctx Context, tmpl string, data map[string]string) (string, []string) {
	return render(tokenSet(ctx), tmpl, data)
}

// RenderShared renders text written for every context at once. It is empty
// where the text names a token only other contexts carry, because "on {map}"
// without a map is no use in a lobby.
func RenderShared(ctx Context, tmpl string, data map[string]string) (string, []string) {
	here, anywhere := tokenSet(ctx), tokenSet(order...)
	for _, m := range tokenRe.FindAllStringSubmatch(tmpl, -1) {
		if name := m[1]; anywhere[name] && !here[name] {
			return "", nil
		}
	}
	return render(here, tmpl, data)
}

// tokenSet is every token at least one of ctxs carries.
func tokenSet(ctxs ...Context) map[string]bool {
	known := map[string]bool{}
	for _, ctx := range ctxs {
		for _, t := range knownTokens[ctx] {
			known[t] = true
		}
	}
	return known
}

func render(known map[string]bool, tmpl string, data map[string]string) (string, []string) {
	var unknown []string
	seen := map[string]bool{}

	out := tokenRe.ReplaceAllStringFunc(tmpl, func(m string) string {
		name := m[1 : len(m)-1]
		if !known[name] {
			if !seen[name] {
				seen[name] = true
				unknown = append(unknown, name)
			}
			return m
		}
		if v := data[name]; v != "" {
			return v
		}
		return emptyMark
	})

	return cleanup(out), unknown
}

// cleanup removes empty-token seams, folds runs of separators left behind, and
// trims whitespace or a dangling separator at either end.
func cleanup(s string) string {
	s = collapseSeams(s)
	s = sepRun.ReplaceAllString(s, "$1")
	s = endTrim.ReplaceAllString(s, "")
	return s
}

// collapseSeams replaces each emptyMark and the whitespace around it with a
// single space, or with nothing when the seam sits at the start or end.
func collapseSeams(s string) string {
	locs := seamRe.FindAllStringIndex(s, -1)
	if locs == nil {
		return s
	}
	var b strings.Builder
	prev := 0
	for _, loc := range locs {
		b.WriteString(s[prev:loc[0]])
		if loc[0] != 0 && loc[1] != len(s) {
			b.WriteByte(' ')
		}
		prev = loc[1]
	}
	b.WriteString(s[prev:])
	return b.String()
}
