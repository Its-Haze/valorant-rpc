package app

import (
	"github.com/its-haze/valorant-rpc/internal/config"
	"github.com/its-haze/valorant-rpc/internal/content"
	"github.com/its-haze/valorant-rpc/internal/presence/template"
	"github.com/its-haze/valorant-rpc/internal/state"
	"github.com/its-haze/valorant-rpc/pkg/types"
)

// previewSampleTier is the ladder rung matching the "Immortal 2" the sample
// data renders, so the emblem and the text agree.
const previewSampleTier = 25

// previewAgent is the agent the in-match preview shows, by Riot's internal
// codename. Any agent would do; a fixed one keeps the preview from changing
// under the user as they type.
const previewAgent = "Wushu"

// previewCard is "Agents on Leave: Seoul", Haze's pick. Falls back to the
// first card in the catalogue if Riot ever retires it.
const previewCard = "305a3cdf-43eb-ada2-f747-a080710c9605"

// previewState is a sample player doing what ctx describes, matching the
// sample data the text is rendered from.
func previewState(ctx template.Context, cat *content.Catalogue) *state.State {
	st := state.NewState()
	st.CompetitiveTier = previewSampleTier
	st.SessionLoopState = types.SessionLoopMenus
	st.PartyState = types.PartyDefault
	st.QueueID = "competitive"

	st.PlayerCardID = previewCard
	if _, ok := cat.PlayerCard(previewCard); !ok {
		// Cards are ordered by UUID, so the first is stable across refreshes.
		if cards := cat.PlayerCards(); len(cards) > 0 {
			st.PlayerCardID = cards[0].UUID
		}
	}

	switch ctx {
	case template.ContextInLobby:
		st.MenuScreen = types.ScreenLobby
	case template.ContextInQueue:
		st.PartyState = types.PartyMatchmaking
	case template.ContextCustomGame:
		st.PartyState = types.PartyCustomGameSetup
	case template.ContextAgentSelect:
		st.SessionLoopState = types.SessionLoopPregame
	case template.ContextInMatch:
		st.SessionLoopState = types.SessionLoopInGame
		st.AgentID, _ = cat.AgentUUIDByDeveloperName(previewAgent)
	}
	return st
}

// previewSample is the text data matching previewState, without what cfg
// switches off.
func previewSample(ctx template.Context, cfg *config.Config, cat *content.Catalogue) map[string]string {
	sample := template.SampleData(ctx)
	if !cfg.Display.Default.ShowRank {
		delete(sample, "rank")
	}
	if !cfg.Display.Default.ShowStats {
		for _, name := range []string{"score", "score_ally", "score_enemy"} {
			delete(sample, name)
		}
	}
	if agent, ok := cat.Agent(previewState(ctx, cat).AgentID, types.DefaultLocale); ok {
		sample["agent"] = agent.Name
	}
	return sample
}
