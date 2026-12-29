import { describe, expect, it } from "vitest";
import { DefaultConfig } from "./testFixtures";
import { lineText, withLine, withShowInClient, withShowRank, withShowStats } from "./displayPatch";

describe("withShowRank", () => {
  it("sets show_rank and keeps sibling display fields", () => {
    const cfg = DefaultConfig();
    const patch = withShowRank(cfg, false);
    expect(patch.display).toEqual({
      ...cfg.display,
      default: { ...cfg.display.default, show_rank: false },
    });
  });
});

describe("withShowStats", () => {
  it("sets show_stats and keeps sibling display fields", () => {
    const cfg = DefaultConfig();
    const patch = withShowStats(cfg, false);
    expect(patch.display).toEqual({
      ...cfg.display,
      default: { ...cfg.display.default, show_stats: false },
    });
  });
});

describe("withShowInClient", () => {
  it("sets show_in_client and keeps sibling presence fields", () => {
    const cfg = DefaultConfig();
    const patch = withShowInClient(cfg, false);
    expect(patch.presence).toEqual({ ...cfg.presence, show_in_client: false });
  });
});

describe("withLine", () => {
  it("sets the text for everywhere without touching a situation", () => {
    const cfg = DefaultConfig();
    const patch = withLine(cfg, "everywhere", "state", "hello");
    expect(patch).toEqual({ everywhere: { ...cfg.everywhere, state: "hello" } });
    expect(lineText({ ...cfg, ...patch }, "everywhere", "state")).toBe("hello");
    expect(lineText({ ...cfg, ...patch }, "in-match", "state")).toBe("");
  });

  it("changes one line and keeps the other line and situations", () => {
    const cfg = DefaultConfig();
    const patch = withLine(cfg, "in-match", "details", "hello");
    expect(patch.presence).toEqual({
      ...cfg.presence,
      templates: {
        ...cfg.presence.templates,
        "in-match": { ...cfg.presence.templates!["in-match"], details: "hello" },
      },
    });
  });
});
