package config

import (
	"strings"
	"testing"
)

func TestLoad_V1MatchImageBecomesAnImageChoice(t *testing.T) {
	for old, want := range map[string]string{
		`"agent"`: ImageAgent, `"card"`: ImagePlayerCard,
		`""`: ImageAgent, `"splash"`: ImageAgent,
	} {
		writeConfigFile(t, `{"schema_version": 1, "discord_app_id": "999", "display": {"default": {"show_rank": false, "match_image": `+old+`}}}`)
		got, err := Load()
		if err != nil {
			t.Fatalf("Load: %v", err)
		}
		if got.Display.MatchImage.Source != want {
			t.Errorf("match_image %s: source = %q, want %q", old, got.Display.MatchImage.Source, want)
		}
		if got.Display.Default.ShowRank {
			t.Error("the upgrade lost a setting beside match_image")
		}
		def := DefaultConfig()
		if got.Display.MainImage != def.Display.MainImage || got.Display.Badge != def.Display.Badge {
			t.Errorf("new image settings are not at their defaults: %+v", got.Display)
		}
		if err := got.Validate(); err != nil {
			t.Errorf("upgraded config is invalid: %v", err)
		}
	}
}

func TestLoad_BrokenImageChoiceFallsBackAndKeepsTheLink(t *testing.T) {
	writeConfigFile(t, `{"schema_version": 2, "discord_app_id": "999",
		"display": {"main_image": {"source": "custom", "url": "http://old"}, "badge": {"source": "agent"}}}`)
	got, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if got.Display.MainImage != (ImageChoice{Source: ImagePlayerCard, URL: "http://old"}) {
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
