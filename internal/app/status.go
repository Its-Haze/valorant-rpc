package app

import (
	"context"
	"sync"
	"time"

	"github.com/its-haze/valorant-rpc/internal/discord"
	"github.com/its-haze/valorant-rpc/internal/state"
)

// defaultStatusPollInterval is how often the bridge re-checks the connection
// accessors, which change without a state.Manager update.
const defaultStatusPollInterval = time.Second

// Connections reports the live connection state shown in the status view.
type Connections interface {
	DiscordConnected() bool
	RiotConnected() bool
	GameRunning() bool
	PresenceStalled() bool
	DiscordLinked() bool
}

// PresenceProbe exposes the presence the Updater last transmitted, so the
// status view shows what Discord has rather than a recomputation.
type PresenceProbe interface {
	LastSent() discord.LastSent
}

// StatusSnapshot is the status read model the GUI renders. It is assembled in
// one place and pushed on change so screens never poll the daemon.
type StatusSnapshot struct {
	GameRunning      bool `json:"game_running"`
	RiotConnected    bool `json:"riot_connected"`
	DiscordConnected bool `json:"discord_connected"`
	PresenceStalled  bool `json:"presence_stalled"`
	DiscordLinked    bool `json:"discord_linked"`
	Paused           bool `json:"paused"`
	// Context is one of the five presence contexts, empty until the first
	// state arrives. It is what the phase row on the Home screen reads.
	Context         string           `json:"context"`
	Presence        *discord.RPCData `json:"presence"`
	PresenceCleared bool             `json:"presence_cleared"`
	// Live is true while the player's own status is up on Discord, which is
	// when the settings screen can show it in place of an example.
	Live bool `json:"live"`
	// StateSeq moves on with every state change, so a screen that renders the
	// live state knows when to ask again.
	StateSeq int `json:"state_seq"`
}

// equal reports whether two snapshots would render identically.
func (s StatusSnapshot) equal(o StatusSnapshot) bool {
	if s.GameRunning != o.GameRunning ||
		s.RiotConnected != o.RiotConnected ||
		s.PresenceStalled != o.PresenceStalled ||
		s.DiscordLinked != o.DiscordLinked ||
		s.DiscordConnected != o.DiscordConnected ||
		s.Paused != o.Paused ||
		s.Context != o.Context ||
		s.PresenceCleared != o.PresenceCleared ||
		s.Live != o.Live ||
		s.StateSeq != o.StateSeq {
		return false
	}
	if (s.Presence == nil) != (o.Presence == nil) {
		return false
	}
	if s.Presence != nil && !s.Presence.Equals(o.Presence) {
		return false
	}
	return true
}

// statusBridge assembles StatusSnapshot from the state manager, the supervisor
// accessors, and the pause flag, and calls onChange when it differs.
type statusBridge struct {
	conns  Connections
	probe  PresenceProbe
	pauser Pauser
	states <-chan *state.State

	pollInterval time.Duration

	mu       sync.Mutex
	context  string
	state    *state.State
	seq      int
	last     StatusSnapshot
	haveLast bool
	onChange func(StatusSnapshot)
}

func newStatusBridge(conns Connections, probe PresenceProbe, pauser Pauser, states <-chan *state.State) *statusBridge {
	return &statusBridge{
		conns:        conns,
		probe:        probe,
		pauser:       pauser,
		states:       states,
		pollInterval: defaultStatusPollInterval,
	}
}

// setOnChange registers the callback run whenever the snapshot changes.
func (b *statusBridge) setOnChange(fn func(StatusSnapshot)) {
	b.mu.Lock()
	b.onChange = fn
	b.mu.Unlock()
}

// snapshot assembles the current status from all sources.
func (b *statusBridge) snapshot() StatusSnapshot {
	b.mu.Lock()
	ctx, seq, known := b.context, b.seq, b.state != nil
	b.mu.Unlock()

	ls := b.probe.LastSent()
	s := StatusSnapshot{
		GameRunning:      b.conns.GameRunning(),
		RiotConnected:    b.conns.RiotConnected(),
		PresenceStalled:  b.conns.PresenceStalled(),
		DiscordLinked:    b.conns.DiscordLinked(),
		DiscordConnected: b.conns.DiscordConnected(),
		Paused:           b.pauser.IsPaused(),
		Context:          ctx,
		Presence:         ls.Data,
		PresenceCleared:  ls.Cleared,
		StateSeq:         seq,
	}
	s.Live = known && s.GameRunning && s.RiotConnected && s.DiscordConnected &&
		!s.Paused && !s.PresenceCleared && s.Presence != nil
	return s
}

// liveState is the state behind the status that is on Discord now, or nil
// while there is none.
func (b *statusBridge) liveState() *state.State {
	if !b.snapshot().Live {
		return nil
	}
	b.mu.Lock()
	defer b.mu.Unlock()
	return b.state.Copy()
}

// run watches state changes and polls the connection accessors until ctx is
// canceled, emitting on every change.
func (b *statusBridge) run(ctx context.Context) {
	ticker := time.NewTicker(b.pollInterval)
	defer ticker.Stop()

	b.emitIfChanged()
	for {
		select {
		case <-ctx.Done():
			return
		case st, ok := <-b.states:
			if !ok {
				return
			}
			b.mu.Lock()
			b.context = string(st.PhaseContext())
			b.state = st
			b.seq++
			b.mu.Unlock()
			b.emitIfChanged()
		case <-ticker.C:
			b.emitIfChanged()
		}
	}
}

// emitIfChanged assembles a fresh snapshot and calls onChange only if it
// differs from the last one emitted.
func (b *statusBridge) emitIfChanged() {
	next := b.snapshot()

	b.mu.Lock()
	if b.haveLast && b.last.equal(next) {
		b.mu.Unlock()
		return
	}
	b.last = next
	b.haveLast = true
	cb := b.onChange
	b.mu.Unlock()

	if cb != nil {
		cb(next)
	}
}
