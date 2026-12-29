import type { Scope } from "./presenceContexts";

// The ready-made lines for each situation. Both of its defaults from
// internal/presence/template/contexts.go have to be here; the test checks.
export const LINE_IDEAS: Record<Scope, string[]> = {
  // Has to read well in every situation. One that has nothing to show, like a
  // rank in unrated, leaves the automatic text in place there.
  everywhere: ["{riot_id} · Level {account_level}", "{rank}", "{mode}", "Come play with me"],
  "in-client": ["{availability}", "In client", "{riot_id} · Level {account_level}", "Taking it easy"],
  "in-lobby": ["{mode}", "In lobby · {party} · {idle}", "{rank} · Level {account_level}", "Looking for more {party}"],
  "in-queue": ["{mode}", "In queue · {party} · {idle}", "{rank} · {mode}", "Queueing as {riot_id}"],
  "custom-game": ["{mode}", "In lobby · {party} · {idle}", "Playing with friends {party}", "{riot_id} · Level {account_level}"],
  "agent-select": ["{mode} · {map}", "Agent select · {party}", "{rank} · {map}", "Locking in on {map}"],
  "in-match": ["{mode}", "In a match · {score}", "{agent} on {map}", "{rank} · {score}"],
};
