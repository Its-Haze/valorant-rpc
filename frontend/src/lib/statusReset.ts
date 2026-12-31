import type { Config, ImageChoice } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { CUSTOM_IMAGE } from "./presenceImages";

/** Everything the status card sets, back to how the app ships. */
export function withStatusReset(cfg: Config, defaults: Config): Partial<Config> {
  const { main_image, match_image, badge } = defaults.display;
  const { show_rank } = defaults.display.default;
  return {
    per_situation: defaults.per_situation,
    everywhere: defaults.everywhere,
    display: { ...cfg.display, main_image, match_image, badge, default: { ...cfg.display.default, show_rank } },
    presence: { ...cfg.presence, templates: defaults.presence.templates },
  };
}

export function isStatusDefault(cfg: Config, defaults: Config): boolean {
  return JSON.stringify(picked(cfg)) === JSON.stringify(picked(defaults));
}

// What the user can see of their choices. A link kept for later doesn't count.
function picked(cfg: Config) {
  const image = ({ source, url }: ImageChoice) => (source === CUSTOM_IMAGE ? url : source);
  const { main_image, match_image, badge } = cfg.display;
  const own = Object.entries(cfg.presence.templates ?? {}).filter(([, text]) => text?.details || text?.state);
  return {
    per_situation: cfg.per_situation,
    images: [cfg.everywhere.image, main_image, match_image, badge].map(image),
    show_rank: cfg.display.default.show_rank,
    text: [cfg.everywhere.details, cfg.everywhere.state],
    own,
  };
}
