// What each {token} is called on screen. The names come from
// internal/presence/template/contexts.go.
const LABELS: Record<string, string> = {
  mode: "Mode",
  map: "Map",
  agent: "Agent",
  score: "Score",
  rank: "Rank",
  party: "Party",
  riot_id: "Name",
  account_level: "Level",
  availability: "Status",
  // These still work in text written earlier, but aren't offered: the ones
  // above already say the same.
  score_ally: "Your score",
  score_enemy: "Enemy score",
  kills: "Kills",
  party_size: "Party size",
  max_party_size: "Party limit",
  idle: "Idle",
};

/** The pills on offer, in the order they are shown. */
export const OFFERED_PILLS = Object.keys(LABELS).slice(0, 9);

// Missing in some situations, where text using them can't be shown.
const NOT_EVERYWHERE = ["map", "agent", "score", "score_ally", "score_enemy", "kills", "rank"];

export function pillLabel(name: string): string {
  return LABELS[name] ?? name;
}

export type TextPiece = { text: string } | { pill: string };

/** Splits a line into plain text and pills. An unknown {token} stays text. */
export function splitText(line: string): TextPiece[] {
  return line
    .split(/(\{[a-zA-Z][a-zA-Z0-9_]*\})/)
    .filter((piece) => piece !== "")
    .map((piece) => {
      const name = piece.slice(1, -1);
      return piece.startsWith("{") && piece.endsWith("}") && name in LABELS ? { pill: name } : { text: piece };
    });
}

/** line with each pill as what it stands for. */
export function fillText(line: string, values: Record<string, string>): string {
  return splitText(line)
    .map((piece) => ("text" in piece ? piece.text : (values[piece.pill] ?? "")))
    .join("");
}

/** The pills in line that some situations don't have, by name. */
export function situationalPills(line: string): string[] {
  const names = splitText(line).flatMap((piece) => ("pill" in piece ? [piece.pill] : []));
  return [...new Set(names)].filter((name) => NOT_EVERYWHERE.includes(name));
}
