import { describe, expect, it } from "vitest";
import { lineIdeas } from "./lineIdeas";
import { PRESENCE_CONTEXTS } from "./presenceContexts";
import { OFFERED_PILLS, splitText } from "./textPills";

describe("lineIdeas", () => {
  it("offers a few lines wherever text can be set", () => {
    for (const scope of ["everywhere", ...PRESENCE_CONTEXTS] as const) {
      for (const line of ["details", "state"] as const) {
        const ideas = lineIdeas(scope, line, OFFERED_PILLS);
        expect(ideas).toHaveLength(3);
        // A misspelled value would stay in the text as typed.
        for (const piece of ideas.flatMap(splitText)) if ("text" in piece) expect(piece.text).not.toMatch(/[{}]/);
      }
    }
  });

  it("leaves out lines whose value is switched off", () => {
    const withoutRank = OFFERED_PILLS.filter((name) => name !== "rank");
    expect(lineIdeas("everywhere", "details", withoutRank)).toEqual(["{agent} on {map}", "Playing as {riot_id}"]);
  });
});
