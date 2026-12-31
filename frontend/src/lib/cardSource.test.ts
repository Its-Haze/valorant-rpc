import { describe, expect, it } from "vitest";
import type { StatusSnapshot } from "../../bindings/github.com/its-haze/valorant-rpc/internal/app/models";
import { CARD_CAPTIONS, cardSource } from "./cardSource";

const status = (over: Partial<StatusSnapshot>) =>
  ({ game_running: true, live: true, context: "in-lobby", ...over }) as StatusSnapshot;

describe("cardSource", () => {
  it("shows the real status for the whole game and for the situation the player is in", () => {
    expect(cardSource(status({}), "everywhere")).toBe("live");
    expect(cardSource(status({}), "in-lobby")).toBe("live");
  });

  it("shows an example for any other situation", () => {
    expect(cardSource(status({}), "in-match")).toBe("elsewhere");
  });

  it("shows an example while there is no real status", () => {
    expect(cardSource(null, "everywhere")).toBe("closed");
    expect(cardSource(status({ game_running: false, live: false }), "everywhere")).toBe("closed");
    expect(cardSource(status({ live: false }), "everywhere")).toBe("offline");
  });

  it("calls everything but the real status an example", () => {
    const { live, ...examples } = CARD_CAPTIONS;
    expect(live.title).not.toContain("Example");
    expect(Object.values(examples).map((c) => c.title)).toEqual(["Example", "Example", "Example"]);
  });
});
