package config

import (
	"strings"
	"testing"
)

func TestLoad_V1MatchImageCarriesOver(t *testing.T) {
	for old, want := range map[string]string{
		`"agent"`: ImageAuto, `"card"`: ImagePlayerCard, `""`: ImageAuto, `"splash"`: ImageAuto,
	} {
		writeConfigFile(t, `{"schema_version": 1, "discord_app_id": "999", "display": {"default": {"show_rank": false, "match_image": `+old+`}}}`)
		got, err := Load()
		if err != nil {
			t.Fatalf("Load: %v", err)
		}
		if got.Everywhere.Image.Source != want {
			t.Errorf("match_image %s: everywhere = %q, want %q", old, got.Everywhere.Image.Source, want)
		}
		if got.Display.Default.ShowRank {
			t.Error("the upgrade lost a setting beside match_image")
		}
		if err := got.Validate(); err != nil {
			t.Errorf("upgraded config is invalid: %v", err)
		}
	}
}

func TestLoad_V2KeepsWhatWasChangedPerSituation(t *testing.T) {
	writeConfigFile(t, `{"schema_version": 2, "discord_app_id": "999",
		"display": {"main_image": {"source": "player_card"}, "match_image": {"source": "custom", "url": "https://example.com/a.gif"}},
		"presence": {"templates": {"in-client": {"details": "{availability}", "state": "hi"}}}}`)
	got, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if !got.PerSituation {
		t.Error("the overrides are off, so the user's changes are gone")
	}
	if pair := got.Presence.Templates["in-client"]; pair != (TemplatePair{State: "hi"}) {
		t.Errorf("in-client = %+v, want only the changed line kept", pair)
	}
	if got.LargeImage(true).URL != "https://example.com/a.gif" || got.LargeImage(false).Source != ImagePlayerCard {
		t.Errorf("images = %+v / %+v", got.LargeImage(true), got.LargeImage(false))
	}
}

func TestLoad_V2DefaultsBecomeOneStatus(t *testing.T) {
	writeConfigFile(t, `{"schema_version": 2, "discord_app_id": "999",
		"display": {"main_image": {"source": "player_card", "url": ""}, "match_image": {"source": "agent", "url": ""}},
		"presence": {"templates": {"in-match": {"details": "{mode}", "state": "In a match · {score}"}}}}`)
	got, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	want := DefaultConfig()
	if got.PerSituation || got.Everywhere != want.Everywhere || got.Presence.Templates["in-match"] != (TemplatePair{}) {
		t.Errorf("per situation = %v, everywhere = %+v, in-match = %+v", got.PerSituation, got.Everywhere, got.Presence.Templates["in-match"])
	}
}

func TestLoad_BrokenImageChoiceFallsBackAndKeepsTheLink(t *testing.T) {
	writeConfigFile(t, `{"schema_version": 2, "discord_app_id": "999",
		"display": {"main_image": {"source": "custom", "url": "http://old"}, "badge": {"source": "agent"}}}`)
	got, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if got.Display.MainImage != (ImageChoice{Source: ImageSame, URL: "http://old"}) {
		t.Errorf("main image = %+v", got.Display.MainImage)
	}
	if got.Display.Badge.Source != ImageAuto {
		t.Errorf("badge = %+v", got.Display.Badge)
	}
}

func TestValidate_CustomImageNeedsAUsableLink(t *testing.T) {
	for link, ok := range map[string]bool{
		"https://example.com/cat.gif": true,
		"":                            false,
		"http://example.com/cat.gif":  false,
		"C:\\cat.gif":                 false,
		"https://example.com/" + strings.Repeat("a", 256): false,
	} {
		c := DefaultConfig()
		c.Display.Badge = ImageChoice{Source: ImageCustom, URL: link}
		if err := c.Validate(); (err == nil) != ok {
			t.Errorf("%q: Validate = %v, want ok=%v", link, err, ok)
		}
		// A link that isn't in use must never block saving.
		c.Display.Badge.Source = ImageHidden
		if err := c.Validate(); err != nil {
			t.Errorf("%q while hidden: %v", link, err)
		}
	}
}
