package config

import (
	"encoding/json"
	"fmt"
	"slices"

	"github.com/its-haze/valorant-rpc/internal/presence/template"
)

// migrationStep rewrites a raw config file from one schema version to the next.
// Steps chain, so each one only has to know about the version it upgrades from.
type migrationStep func(raw []byte) ([]byte, error)

// migrations[v] upgrades a file written at schema version v to v+1. v1 is the
// first released schema, so no file predates it.
var migrations = map[int]migrationStep{
	1: matchImageToChoice,
	2: situationsToOverrides,
}

// matchImageToChoice moves the picture during a match from a plain value to an
// image choice. The other image settings start at their defaults.
func matchImageToChoice(raw []byte) ([]byte, error) {
	var tree map[string]any
	if err := json.Unmarshal(raw, &tree); err != nil {
		return nil, fmt.Errorf("reading the v1 config: %w", err)
	}

	display, _ := tree["display"].(map[string]any)
	defaults, _ := display["default"].(map[string]any)
	if old, ok := defaults["match_image"].(string); ok {
		if old == "card" {
			old = ImagePlayerCard
		}
		display["match_image"] = map[string]any{"source": old}
		delete(defaults, "match_image")
	}

	tree["schema_version"] = 2
	return json.Marshal(tree)
}

// situationsToOverrides splits the settings into one status for everywhere and
// overrides per situation. What was left at its default follows everywhere, and
// the overrides are only turned on if the user had changed something.
func situationsToOverrides(raw []byte) ([]byte, error) {
	var tree map[string]any
	if err := json.Unmarshal(raw, &tree); err != nil {
		return nil, fmt.Errorf("reading the v2 config: %w", err)
	}
	perSituation := false

	presence, _ := tree["presence"].(map[string]any)
	templates, _ := presence["templates"].(map[string]any)
	for ctx, v := range templates {
		pair, _ := v.(map[string]any)
		details, state := template.Default(template.Context(ctx))
		for line, builtin := range map[string]string{"details": details, "state": state} {
			text, _ := pair[line].(string)
			if text == builtin {
				pair[line] = ""
			} else if text != "" {
				perSituation = true
			}
		}
	}

	display, _ := tree["display"].(map[string]any)
	image := func(key, fallback string, sources []string) (map[string]any, string) {
		choice, _ := display[key].(map[string]any)
		source, _ := choice["source"].(string)
		if !slices.Contains(sources, source) {
			source = fallback
		}
		return choice, source
	}
	follow := func(choice map[string]any) {
		if choice != nil {
			choice["source"] = ImageSame
		}
	}
	main, mainSource := image("main_image", ImagePlayerCard, mainSources)
	match, matchSource := image("match_image", ImageAgent, matchSources)
	switch {
	case mainSource == matchSource && (mainSource != ImageCustom || main["url"] == match["url"]):
		// The same picture all the time is what everywhere is for.
		url, _ := main["url"].(string)
		tree["everywhere"] = map[string]any{"image": map[string]any{"source": mainSource, "url": url}}
		follow(main)
		follow(match)
	default:
		if mainSource == ImagePlayerCard {
			follow(main)
		} else {
			perSituation = true
		}
		if matchSource == ImageAgent {
			follow(match)
		} else {
			perSituation = true
		}
	}

	tree["per_situation"] = perSituation
	tree["schema_version"] = 3
	return json.Marshal(tree)
}

// schemaVersionOf reports the schema_version recorded in raw. A missing or
// unparseable field reads as 0.
func schemaVersionOf(raw []byte) int {
	var probe struct {
		SchemaVersion int `json:"schema_version"`
	}
	_ = json.Unmarshal(raw, &probe)
	return probe.SchemaVersion
}

// migrateToCurrent walks raw up to CurrentSchemaVersion a step at a time. A
// version with no registered step ends the walk instead of failing.
func migrateToCurrent(raw []byte) ([]byte, bool, error) {
	changed := false
	for version := schemaVersionOf(raw); version < CurrentSchemaVersion; version++ {
		step, ok := migrations[version]
		if !ok {
			break
		}
		next, err := step(raw)
		if err != nil {
			return nil, false, err
		}
		raw, changed = next, true
	}
	return raw, changed, nil
}
