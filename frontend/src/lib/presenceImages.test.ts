import { describe, expect, it } from "vitest";
import { withShowRank } from "./displayPatch";
import { AUTO_IMAGE, CUSTOM_IMAGE, HIDDEN_IMAGE, imageSlot, LOGO_IMAGE, tileConfig } from "./presenceImages";
import { DefaultConfig } from "./testFixtures";

describe("imageSlot", () => {
  it("edits the match image only during a match", () => {
    const cfg = DefaultConfig();
    const own = { source: CUSTOM_IMAGE, url: "https://example.com/a.gif" };

    const lobby = imageSlot("large_image", "in-lobby").set(cfg, own).display;
    expect(lobby).toEqual({ ...cfg.display, main_image: own });

    const match = imageSlot("large_image", "in-match").set(cfg, own).display;
    expect(match).toEqual({ ...cfg.display, match_image: own });
  });

  it("edits one image for the whole game when nothing is set per situation", () => {
    const cfg = DefaultConfig();
    const own = { source: CUSTOM_IMAGE, url: "https://example.com/a.gif" };
    expect(imageSlot("large_image", "everywhere").set(cfg, own)).toEqual({
      everywhere: { ...cfg.everywhere, image: own },
    });
  });

  it("starts every setting on its first option", () => {
    const cfg = DefaultConfig();
    for (const slot of [
      imageSlot("large_image", "everywhere"),
      imageSlot("large_image", "in-lobby"),
      imageSlot("large_image", "in-match"),
      imageSlot("small_image", "in-match"),
    ]) {
      expect(slot.get(cfg).source).toBe(slot.options[0].source);
    }
  });
});

describe("the small image", () => {
  const slot = imageSlot("small_image", "in-match");

  it("reads as the logo while the rank is off, and picking the rank turns it on", () => {
    const cfg = { ...DefaultConfig(), ...withShowRank(DefaultConfig(), false) };
    expect(slot.get(cfg).source).toBe(LOGO_IMAGE);
    expect(slot.set(cfg, { source: AUTO_IMAGE, url: "" }).display?.default.show_rank).toBe(true);
  });

  it("leaves the rank text alone when another image is picked", () => {
    const cfg = DefaultConfig();
    expect(slot.set(cfg, { source: HIDDEN_IMAGE, url: "" }).display?.default.show_rank).toBe(true);
  });
});

describe("tileConfig", () => {
  it("keeps the pasted link while trying another source", () => {
    const cfg = DefaultConfig();
    cfg.display.badge = { source: CUSTOM_IMAGE, url: "https://example.com/a.gif" };
    const next = tileConfig(cfg, imageSlot("small_image", "in-lobby"), HIDDEN_IMAGE);
    expect(next.display.badge).toEqual({ source: HIDDEN_IMAGE, url: "https://example.com/a.gif" });
  });
});
