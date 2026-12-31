import type { DisplayPreview, StatusSnapshot } from "../../bindings/github.com/its-haze/valorant-rpc/internal/app/models";
import type { Scope } from "./presenceContexts";

/**
 * Where the status card gets what it shows. Only "live" is the user's own
 * status; the rest are reasons for showing an example.
 */
export type CardSource = "live" | "closed" | "offline" | "elsewhere";

export function cardSource(status: StatusSnapshot | null, scope: Scope): CardSource {
  if (!status?.game_running) return "closed";
  if (!status.live) return "offline";
  return scope === "everywhere" || scope === status.context ? "live" : "elsewhere";
}

/** The line above the card, so nobody takes an example for their own status. */
export const CARD_CAPTIONS: Record<CardSource, { title: string; note: string }> = {
  live: { title: "Your status right now", note: "This is what friends see on Discord." },
  closed: { title: "Example", note: "Open Valorant to see your real status here." },
  offline: { title: "Example", note: "Your own status isn't on Discord right now." },
  elsewhere: { title: "Example", note: "This isn't what friends see right now." },
};

export function samePreview(a: DisplayPreview, b: DisplayPreview): boolean {
  return (["details", "state", "large_image", "small_image"] as const).every((part) => a[part] === b[part]);
}
