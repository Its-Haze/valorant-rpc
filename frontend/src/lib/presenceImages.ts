import type { Config, ImageChoice } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import type { Scope } from "./presenceContexts";

// The image sources, pinned on the Go side by internal/config/images.go.
export const AUTO_IMAGE = "auto";
export const SAME_IMAGE = "same";
export const LOGO_IMAGE = "valorant_logo";
export const CUSTOM_IMAGE = "custom";
export const HIDDEN_IMAGE = "hidden";

export interface ImageOption {
  source: string;
  label: string;
}

/** One image setting: its choices, default first, and how to read and write it. */
export interface ImageSlot {
  /** Where the setting applies, or what an automatic choice does. */
  hint: string;
  options: ImageOption[];
  get: (cfg: Config) => ImageChoice;
  set: (cfg: Config, choice: ImageChoice) => Partial<Config>;
}

const CARD: ImageOption = { source: "player_card", label: "Your player card" };
const LOGO: ImageOption = { source: LOGO_IMAGE, label: "Valorant logo" };
const OWN: ImageOption = { source: CUSTOM_IMAGE, label: "Your own" };

const SAME: ImageOption = { source: SAME_IMAGE, label: "Same as whole game" };

const EVERYWHERE: ImageSlot = {
  hint: "Automatic is your agent during a match, and your player card the rest of the time.",
  options: [{ source: AUTO_IMAGE, label: "Automatic" }, CARD, LOGO, OWN],
  get: (cfg) => cfg.everywhere.image,
  set: (cfg, image) => ({ everywhere: { ...cfg.everywhere, image } }),
};

const MAIN: ImageSlot = {
  hint: "Used whenever you're not in a match.",
  options: [SAME, CARD, LOGO, OWN],
  get: (cfg) => cfg.display.main_image,
  set: (cfg, main_image) => ({ display: { ...cfg.display, main_image } }),
};

const MATCH: ImageSlot = {
  hint: "Used during a match. If your agent can't be read, your card shows instead.",
  options: [SAME, { source: "agent", label: "Agent you're playing" }, CARD, LOGO, OWN],
  get: (cfg) => cfg.display.match_image,
  set: (cfg, match_image) => ({ display: { ...cfg.display, match_image } }),
};

const BADGE: ImageSlot = {
  hint: "Used the whole game. Your rank shows in ranked, and the Valorant logo outside of it.",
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

export function imageSlot(part: "large_image" | "small_image", scope: Scope): ImageSlot {
  if (part === "small_image") return BADGE;
  if (scope === "everywhere") return EVERYWHERE;
  return scope === "in-match" ? MATCH : MAIN;
}

// cfg as it would be with source picked, for drawing that choice's tile.
export function tileConfig(cfg: Config, slot: ImageSlot, source: string): Config {
  return { ...cfg, ...slot.set(cfg, { ...slot.get(cfg), source }) };
}
