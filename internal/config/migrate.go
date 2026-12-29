package config

import (
	"encoding/json"
	"fmt"
)

// migrationStep rewrites a raw config file from one schema version to the next.
// Steps chain, so each one only has to know about the version it upgrades from.
type migrationStep func(raw []byte) ([]byte, error)

// migrations[v] upgrades a file written at schema version v to v+1. v1 is the
// first released schema, so no file predates it.
var migrations = map[int]migrationStep{
	1: matchImageToChoice,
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
