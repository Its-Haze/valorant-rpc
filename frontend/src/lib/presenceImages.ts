import type { Config, ImageChoice } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import type { PresenceContext } from "./presenceContexts";

// The image sources, pinned on the Go side by internal/config/images.go.
export const AUTO_IMAGE = "auto";
export const LOGO_IMAGE = "valorant_logo";
export const CUSTOM_IMAGE = "custom";
export const HIDDEN_IMAGE = "hidden";

export interface ImageOption {
  source: string;
  label: string;
}

/** One image setting: its choices, default first, and how to read and write it. */
export interface ImageSlot {
  /** Where the setting applies, since the card shows one situation at a time. */
  hint: string;
  options: ImageOption[];
  get: (cfg: Config) => ImageChoice;
  set: (cfg: Config, choice: ImageChoice) => Partial<Config>;
}

const CARD: ImageOption = { source: "player_card", label: "Your player card" };
const LOGO: ImageOption = { source: LOGO_IMAGE, label: "Valorant logo" };
const OWN: ImageOption = { source: CUSTOM_IMAGE, label: "Your own" };

const MAIN: ImageSlot = {
  hint: "Used everywhere except during a match.",
  options: [CARD, LOGO, OWN],
  get: (cfg) => cfg.display.main_image,
  set: (cfg, main_image) => ({ display: { ...cfg.display, main_image } }),
};

const MATCH: ImageSlot = {
  hint: "Used during a match. If your agent can't be read, your card shows instead.",
  options: [{ source: "agent", label: "Agent you're playing" }, CARD, LOGO, OWN],
  get: (cfg) => cfg.display.match_image,
  set: (cfg, match_image) => ({ display: { ...cfg.display, match_image } }),
};

const BADGE: ImageSlot = {
  hint: "Used everywhere. Your rank shows in ranked, and the Valorant logo outside of it.",
  options: [{ source: AUTO_IMAGE, label: "Your rank" }, LOGO, OWN, { source: HIDDEN_IMAGE, label: "Nothing" }],
  // With the rank turned off the automatic badge is only ever the logo.
  get: (cfg) => {
    const { badge } = cfg.display;
    return badge.source === AUTO_IMAGE && !cfg.display.default.show_rank ? { ...badge, source: LOGO_IMAGE } : badge;
  },
  // Picking the rank has to show it, even if it was turned off before.
  set: (cfg, badge) => ({
    display: {
      ...cfg.display,
      badge,
      default: { ...cfg.display.default, show_rank: cfg.display.default.show_rank || badge.source === AUTO_IMAGE },
    },
  }),
};

export function imageSlot(part: "large_image" | "small_image", ctx: PresenceContext): ImageSlot {
  if (part === "small_image") return BADGE;
  return ctx === "in-match" ? MATCH : MAIN;
}

// cfg as it would be with source picked, for drawing that choice's tile.
export function tileConfig(cfg: Config, slot: ImageSlot, source: string): Config {
  return { ...cfg, ...slot.set(cfg, { ...slot.get(cfg), source }) };
}
