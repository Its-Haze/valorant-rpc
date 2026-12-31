import { describe, expect, it } from "vitest";
import { isAutomatic, type CardPart } from "./automatic";
import { withLine } from "./displayPatch";
import { imageSlot } from "./presenceImages";
import { DefaultConfig } from "./testFixtures";

const PARTS: CardPart[] = ["large_image", "small_image", "details", "state"];

describe("isAutomatic", () => {
  it("is true for every part until something is picked", () => {
    for (const scope of ["everywhere", "in-lobby", "in-match"] as const) {
      expect(PARTS.filter((part) => isAutomatic(DefaultConfig(), scope, part))).toEqual(PARTS);
    }
  });

  it("is false for what the user picked, and where that carries over", () => {
    const start = DefaultConfig();
    const text = { ...start, ...withLine(start, "everywhere", "details", "hi") };
    const cfg = { ...text, ...imageSlot("large_image", "everywhere").set(text, { source: "player_card", url: "" }) };
    for (const scope of ["everywhere", "in-lobby", "in-match"] as const) {
      expect(PARTS.filter((part) => isAutomatic(cfg, scope, part))).toEqual(["small_image", "state"]);
    }
  });

  it("only covers the situation a change was made for", () => {
    const start = DefaultConfig();
    const cfg = { ...start, ...withLine(start, "in-queue", "state", "hi") };
    expect(isAutomatic(cfg, "in-queue", "state")).toBe(false);
    expect(isAutomatic(cfg, "in-match", "state")).toBe(true);
  });
});
