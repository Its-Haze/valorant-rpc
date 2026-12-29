package daemon

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"sync/atomic"

	"github.com/rs/zerolog"

	"github.com/its-haze/valorant-rpc/internal/riotchat"
	"github.com/its-haze/valorant-rpc/internal/riotclient"
)

const (
	discordLinkPath  = "/platform-ui/v1/discord-link"
	discordLinkEvent = "OnJsonApiEvent_platform-ui_v1_discord-link"

	maxDiscordLinkBody = 64 << 10
)

// DiscordLink tracks whether the Riot account is linked to Discord. Riot then
// publishes its own presence, which competes with ours. See ADR-0001.
type DiscordLink struct {
	transport  riotchat.Transport
	logger     zerolog.Logger
	linked     atomic.Bool
	subscribed bool // only touched by Start, which the supervisor never overlaps
}

// NewDiscordLink builds a DiscordLink. Nothing is read until Start.
func NewDiscordLink(transport riotchat.Transport, logger zerolog.Logger) *DiscordLink {
	return &DiscordLink{transport: transport, logger: logger}
}

// Linked reports the last known link state, false while disconnected.
func (l *DiscordLink) Linked() bool { return l.linked.Load() }

// Start follows the link state for one connection. It only feeds a hint, so a
// failure is logged and never stops the connection. The subscription survives
// reconnects.
func (l *DiscordLink) Start(ctx context.Context) {
	if !l.subscribed {
		err := l.transport.Subscribe(discordLinkEvent, func(e riotclient.Event) { l.set(e.Data) })
		if err != nil {
			l.logger.Debug().Err(err).Msg("Could not follow the Discord link state")
		}
		l.subscribed = err == nil
	}

	body, err := l.read(ctx)
	if err != nil {
		l.logger.Debug().Err(err).Msg("Could not read the Discord link state")
		return
	}
	l.set(body)
}

// Clear forgets the link state when the connection closes.
func (l *DiscordLink) Clear() { l.linked.Store(false) }

func (l *DiscordLink) set(data []byte) {
	var link struct {
		Linked bool `json:"linked"`
	}
	if err := json.Unmarshal(data, &link); err != nil {
		return
	}
	l.linked.Store(link.Linked)
}

func (l *DiscordLink) read(ctx context.Context) ([]byte, error) {
	resp, err := l.transport.Get(ctx, discordLinkPath)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("%s answered %d", discordLinkPath, resp.StatusCode)
	}
	return io.ReadAll(io.LimitReader(resp.Body, maxDiscordLinkBody))
}
