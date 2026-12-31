import { describe, expect, it } from "vitest";
import go from "../../../internal/presence/template/contexts.go?raw";
import { fillText, OFFERED_PILLS, pillLabel, situationalPills, splitText } from "./textPills";

describe("splitText", () => {
  it("finds the pills between the text", () => {
    expect(splitText("on {map}{score} gg")).toEqual([
      { text: "on " },
      { pill: "map" },
      { pill: "score" },
      { text: " gg" },
    ]);
  });

  it("leaves anything it doesn't know as text", () => {
    expect(splitText("{nope} {map")).toEqual([{ text: "{nope}" }, { text: " {map" }]);
    expect(splitText("")).toEqual([]);
  });
});

describe("fillText", () => {
  it("puts the values in and leaves the rest alone", () => {
    expect(fillText("on {map} {foo}", { map: "Ascent" })).toBe("on Ascent {foo}");
  });
});

describe("situationalPills", () => {
  it("names each one once", () => {
    expect(situationalPills("{map} {riot_id} {map} {agent}")).toEqual(["map", "agent"]);
  });
});

describe("the pills", () => {
  it("all exist on the Go side", () => {
    for (const name of OFFERED_PILLS) expect(go).toContain(`"${name}"`);
  });

  it("have a name for every token Go knows", () => {
    const lists = go.match(/(commonTokens|partyTokens) = \[\]string\{([^}]*)\}|"map", "mode", "agent"[^\n]*/g)!;
    const names = lists.join(" ").match(/"(\w+)"/g)!.map((n) => n.slice(1, -1));
    expect(names.length).toBeGreaterThan(12);
    for (const name of names) expect(pillLabel(name), name).not.toBe(name);
  });
});
