import { describe, expect, it } from "vitest";
import go from "../../../internal/presence/template/contexts.go?raw";
import { LINE_IDEAS } from "./lineIdeas";
import { PRESENCE_CONTEXTS } from "./presenceContexts";

// Reads `"a" + mid + "b"` as Go would.
const line = (expr: string) =>
  expr
    .split(" + ")
    .map((part) => (part === "mid" ? " · " : (JSON.parse(part) as string)))
    .join("");

describe("LINE_IDEAS", () => {
  it("offers both defaults of every situation", () => {
    for (const ctx of PRESENCE_CONTEXTS) {
      const name = go.match(new RegExp(`(Context\\w+)\\s+Context = "${ctx}"`))?.[1];
      const pair = go.match(new RegExp(`defaults\\[${name}\\] = \\[2\\]string\\{(.+)\\}`))?.[1];
      expect(pair, ctx).toBeDefined();
      expect(LINE_IDEAS[ctx], ctx).toEqual(expect.arrayContaining(pair!.split(", ").map(line)));
    }
  });
});
