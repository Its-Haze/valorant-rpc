import { describe, expect, it } from "vitest";
import { tidyRemoval } from "./fieldSelection";

// Capitals stand for pills, and [ ] for what is selected.
function remove(marked: string): string {
  const from = marked.indexOf("[");
  const to = marked.indexOf("]") - 1;
  const chars = [...marked.replace(/[[\]]/g, "")];
  const tidy = tidyRemoval(
    chars.map((c) => (/[A-Z]/.test(c) ? "" : c)),
    { from, to },
  ) ?? { from, to, join: "" };
  return chars.slice(0, tidy.from).join("") + tidy.join + chars.slice(tidy.to).join("");
}

describe("tidyRemoval", () => {
  it.each([
    ["A · [B] · C", "A · C"],
    ["A[ · B] · C", "A · C"],
    ["A · [B · ]C", "A · C"],
    ["A[ · B · ]C", "A · C"],
    ["A · [B · C]", "A"],
    ["[A · B] · C", "C"],
    ["[A · B]", ""],
  ])("takes the dots along: %s", (marked, want) => expect(remove(marked)).toBe(want));

  it.each([
    ["up [A] on B", "up  on B"],
    ["A[ ·] B", "A B"],
    ["A · [B] now", "A ·  now"],
  ])("leaves other text alone: %s", (marked, want) => expect(remove(marked)).toBe(want));
});
