package config

import (
	"fmt"
	"net/url"
	"slices"
)

// Where a presence image comes from. Each setting accepts its own subset.
const (
	ImageAuto         = "auto"        // follows the game: see LargeImage and the badge
	ImageAgent        = "agent"       // the agent being played, or the card if it can't be read
	ImagePlayerCard   = "player_card" // the equipped player card
	ImageValorantLogo = "valorant_logo"
	ImageCustom       = "custom" // the choice's URL
	ImageHidden       = "hidden"
	ImageSame         = "same" // whatever is set for everywhere
)

// MaxImageURLLength keeps a custom link within what Discord accepts. A longer
// one gets the whole presence rejected, not only the image.
const MaxImageURLLength = 256

// ImageChoice is one image setting. URL is kept while another source is
// selected, so going back to a custom image doesn't mean pasting it again.
type ImageChoice struct {
	Source string `json:"source"`
	URL    string `json:"url"`
}

// The sources each setting accepts, its default first.
var (
	sharedSources = []string{ImageAuto, ImagePlayerCard, ImageValorantLogo, ImageCustom}
	mainSources   = []string{ImageSame, ImagePlayerCard, ImageValorantLogo, ImageCustom}
	matchSources  = []string{ImageSame, ImageAgent, ImagePlayerCard, ImageValorantLogo, ImageCustom}
	badgeSources  = []string{ImageAuto, ImageValorantLogo, ImageCustom, ImageHidden}
)

type imageSetting struct {
	name    string
	choice  *ImageChoice
	sources []string
}

func (c *Config) imageSettings() []imageSetting {
	return []imageSetting{
		{"everywhere.image", &c.Everywhere.Image, sharedSources},
		{"display.main_image", &c.Display.MainImage, mainSources},
		{"display.match_image", &c.Display.MatchImage, matchSources},
		{"display.badge", &c.Display.Badge, badgeSources},
	}
}

// LargeImage is the large image in effect. Left on automatic it is the agent
// during a match and the player card the rest of the time.
func (c *Config) LargeImage(inMatch bool) ImageChoice {
	own, auto := c.Display.MainImage, ImagePlayerCard
	if inMatch {
		own, auto = c.Display.MatchImage, ImageAgent
	}
	switch {
	case c.PerSituation && own.Source != ImageSame:
		return own
	case c.Everywhere.Image.Source == ImageAuto:
		return ImageChoice{Source: auto}
	default:
		return c.Everywhere.Image
	}
}

func (s imageSetting) validate() error {
	if !slices.Contains(s.sources, s.choice.Source) {
		return fmt.Errorf("%s: unknown source %q", s.name, s.choice.Source)
	}
	if s.choice.Source == ImageCustom {
		if err := ValidateImageURL(s.choice.URL); err != nil {
			return fmt.Errorf("%s: %w", s.name, err)
		}
	}
	return nil
}

// ValidateImageURL checks the shape of a custom image link. The message is
// meant for the user.
func ValidateImageURL(raw string) error {
	if len(raw) > MaxImageURLLength {
		return fmt.Errorf("that link is too long for Discord, which takes up to %d characters", MaxImageURLLength)
	}
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "https" || u.Host == "" {
		return fmt.Errorf("enter a full link that starts with https://")
	}
	return nil
}
