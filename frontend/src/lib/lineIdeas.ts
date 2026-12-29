import type { Line } from "./displayPatch";
import type { Scope } from "./presenceContexts";
import { splitText } from "./textPills";

// Ready-made lines, offered next to the automatic one. Keep it to three each:
// they are a starting point, and any of them can be changed.
const EVERYWHERE: Record<Line, string[]> = {
  details: ["{rank} · {mode}", "{agent} on {map}", "Playing as {riot_id}"],
  state: ["{map} · {score}", "{rank} · Level {account_level}", "Playing as {riot_id}"],
};

const IN: Record<Exclude<Scope, "everywhere">, string[]> = {
  "in-client": ["{riot_id} · Level {account_level}", "Ready for a game", "Taking a break"],
  "in-lobby": ["{rank} · {mode}", "{rank} · Level {account_level}", "Looking for more {party}"],
  "in-queue": ["{rank} · {mode}", "{rank} · Level {account_level}", "Queueing as {riot_id}"],
  "custom-game": ["Custom game {party}", "{rank} · Level {account_level}", "Playing as {riot_id}"],
  "agent-select": ["{rank} · {map}", "Locking in on {map}", "Playing as {riot_id}"],
  "in-match": ["{agent} on {map}", "{rank} · {score}", "{map} · {score}"],
};

/** The ready-made lines for scope, without those using a value that is off. */
export function lineIdeas(scope: Scope, line: Line, available: string[]): string[] {
  const ideas = scope === "everywhere" ? EVERYWHERE[line] : IN[scope];
  return ideas.filter((idea) => splitText(idea).every((piece) => !("pill" in piece) || available.includes(piece.pill)));
}
