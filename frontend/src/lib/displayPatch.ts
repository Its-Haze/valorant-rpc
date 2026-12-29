import type { Config, TemplatePair } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";

// Pure patch builders for the global display defaults, shared by the Display
// screen and the onboarding walkthrough's "display" step.

export function withShowRank(cfg: Config, enabled: boolean): Partial<Config> {
  return { display: { ...cfg.display, default: { ...cfg.display.default, show_rank: enabled } } };
}

export function withShowStats(cfg: Config, enabled: boolean): Partial<Config> {
  return { display: { ...cfg.display, default: { ...cfg.display.default, show_stats: enabled } } };
}

export function withShowKills(cfg: Config, enabled: boolean): Partial<Config> {
  return { display: { ...cfg.display, default: { ...cfg.display.default, show_kills: enabled } } };
}

/** One of the two lines Discord shows under the app name. */
export type Line = keyof TemplatePair;

export function withLine(cfg: Config, context: string, line: Line, text: string): Partial<Config> {
  const before = cfg.presence.templates?.[context] ?? { details: "", state: "" };
  return {
    presence: {
      ...cfg.presence,
      templates: { ...cfg.presence.templates, [context]: { ...before, [line]: text } },
    },
  };
}

export function withShowInClient(cfg: Config, enabled: boolean): Partial<Config> {
  return { presence: { ...cfg.presence, show_in_client: enabled } };
}
