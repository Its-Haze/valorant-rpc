package app

import (
	"slices"
	"strconv"
	"strings"

	"github.com/its-haze/valorant-rpc/internal/config"
	"github.com/its-haze/valorant-rpc/internal/content"
	"github.com/its-haze/valorant-rpc/internal/discord"
	"github.com/its-haze/valorant-rpc/internal/presence/template"
	"github.com/its-haze/valorant-rpc/internal/state"
	"github.com/its-haze/valorant-rpc/pkg/types"
)

// previewSampleTier is the ladder rung matching the "Immortal 2" the sample
// data renders, so the emblem and the text agree.
const previewSampleTier = 25

// previewAgent is the agent of the first look, by Riot's internal codename.
const previewAgent = "Wushu"

// previewCard is "Agents on Leave: Seoul", Haze's pick. Falls back to the
// first card in the catalogue if Riot ever retires it.
const previewCard = "305a3cdf-43eb-ada2-f747-a080710c9605"

// firstRank is the lowest tier with an emblem of its own.
const firstRank = 3

// rankStep is how far apart the ranks of two looks are, so the next one is a
// clear change. It shares no factor with the 25 ranks, which reaches them all.
const rankStep = 7

// previewScores are the scores of the looks, in turn.
var previewScores = [][2]int{{7, 5}, {3, 1}, {11, 9}, {5, 8}, {12, 4}}

// previewLook is the agent and tier of a look. Look 0 is the standard sample.
func previewLook(cat *content.Catalogue, look int) (agentID string, tier int) {
	agentID, _ = cat.AgentUUIDByDeveloperName(previewAgent)
	tier = previewSampleTier
	if look <= 0 {
		return agentID, tier
	}
	if agents := cat.Agents(types.DefaultLocale); len(agents) > 0 {
		first := max(slices.IndexFunc(agents, func(a content.Agent) bool { return strings.EqualFold(a.UUID, agentID) }), 0)
		agentID = agents[(first+look)%len(agents)].UUID
	}
	ranks := slices.DeleteFunc(cat.Tiers(types.DefaultLocale), func(t content.Tier) bool { return t.Tier < firstRank })
	if len(ranks) > 0 {
		first := max(slices.IndexFunc(ranks, func(t content.Tier) bool { return t.Tier == previewSampleTier }), 0)
		tier = ranks[(first+look*rankStep)%len(ranks)].Tier
	}
	return agentID, tier
}

// previewState is a sample player doing what ctx describes, matching the
// sample data the text is rendered from. While the player's own status is known
// as now, the sample carries their card and rank.
func previewState(ctx template.Context, cat *content.Catalogue, now *state.State, look int) *state.State {
	st := state.NewState()
	agentID, tier := previewLook(cat, look)
	st.CompetitiveTier = tier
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

	if now != nil {
		if _, ok := cat.PlayerCard(now.PlayerCardID); ok {
			st.PlayerCardID = now.PlayerCardID
		}
		if now.CompetitiveTier > 0 {
			st.CompetitiveTier = now.CompetitiveTier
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
		st.AgentID = agentID
	}
	return st
}

// previewSample is the text data matching previewState, without what cfg
// switches off.
func previewSample(ctx template.Context, cfg *config.Config, cat *content.Catalogue, now *state.State, look int) map[string]string {
	sample := template.SampleData(ctx)
	st := previewState(ctx, cat, now, look)
	if now != nil {
		own := discord.Tokens(now, cfg, cat)
		for _, name := range []string{"riot_id", "account_level"} {
			if own[name] != "" {
				sample[name] = own[name]
			}
		}
	}
	// Not in client, where there is no rank to begin with.
	if tier, ok := cat.Tier(st.CompetitiveTier, types.DefaultLocale); ok && sample["rank"] != "" {
		sample["rank"] = tier.Name
	}
	if sample["score"] != "" {
		score := previewScores[max(look, 0)%len(previewScores)]
		sample["score_ally"], sample["score_enemy"] = strconv.Itoa(score[0]), strconv.Itoa(score[1])
		sample["score"] = sample["score_ally"] + "-" + sample["score_enemy"]
	}
	if !cfg.Display.Default.ShowRank {
		delete(sample, "rank")
	}
	if !cfg.Display.Default.ShowStats {
		for _, name := range []string{"score", "score_ally", "score_enemy"} {
			delete(sample, name)
		}
	}
	if agent, ok := cat.Agent(st.AgentID, types.DefaultLocale); ok {
		sample["agent"] = agent.Name
	}
	return sample
}
