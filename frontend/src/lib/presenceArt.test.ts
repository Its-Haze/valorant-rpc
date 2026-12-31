import { describe, expect, it } from "vitest";
import source from "../../../internal/discord/assets.go?raw";
import { artSrc } from "./presenceArt";

describe("artSrc", () => {
  it("draws every logo the daemon links to from the app itself", () => {
    const links = source.match(/https:\/\/github\.com\/[^"]+/g) ?? [];
    expect(links).toHaveLength(3);
    for (const link of links) expect(artSrc(link)).not.toMatch(/^https:/);
  });

  it("leaves other images alone", () => {
    for (const url of ["https://media.valorant-api.com/agents/a/displayicon.png", "https://example.com/valorant-logo.png", ""]) {
      expect(artSrc(url)).toBe(url);
    }
  });
});
