import { describe, expect, it } from "vitest";
import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { withLine } from "./displayPatch";
import { imageSlot } from "./presenceImages";
import { isStatusDefault, withStatusReset } from "./statusReset";
import { DefaultConfig } from "./testFixtures";

const defaults = DefaultConfig();
const own = { source: "custom", url: "https://example.com/a.png" };

const CHANGES: [string, (cfg: Config) => Partial<Config>][] = [
  ["a line", (cfg) => withLine(cfg, "everywhere", "details", "hi")],
  ["a line in one situation", (cfg) => withLine(cfg, "in-queue", "state", "hi")],
  ["the large image", (cfg) => imageSlot("large_image", "everywhere").set(cfg, own)],
  ["the image during a match", (cfg) => imageSlot("large_image", "in-match").set(cfg, own)],
  ["the small image", (cfg) => imageSlot("small_image", "everywhere").set(cfg, own)],
  ["the switch", () => ({ per_situation: true })],
];

describe("status reset", () => {
  it.each(CHANGES)("notices and undoes a change to %s", (_, change) => {
    const cfg = { ...DefaultConfig(), theme: "light", ...change(DefaultConfig()) };
    expect(isStatusDefault(cfg, defaults)).toBe(false);
    const after = { ...cfg, ...withStatusReset(cfg, defaults) };
    expect(isStatusDefault(after, defaults)).toBe(true);
    expect(after.theme).toBe("light");
  });

  it("leaves the settings of other cards alone", () => {
    const cfg = DefaultConfig();
    cfg.display.default.show_kills = true;
    cfg.presence.show_in_client = false;
    expect(isStatusDefault(cfg, defaults)).toBe(true);
    const after = { ...cfg, ...withStatusReset(cfg, defaults) };
    expect(after.display.default.show_kills).toBe(true);
    expect(after.presence.show_in_client).toBe(false);
  });

  it("ignores a link that is kept but not used", () => {
    const cfg = DefaultConfig();
    cfg.everywhere.image.url = own.url;
    expect(isStatusDefault(cfg, defaults)).toBe(true);
  });
});
