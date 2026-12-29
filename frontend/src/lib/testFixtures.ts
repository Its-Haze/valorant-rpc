import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";

// A representative Config tree for pure-logic tests; not the source of truth
// for defaults (internal/config.DefaultConfig() is), just a fixture shape.
export function DefaultConfig(): Config {
  return {
    schema_version: 3,
    discord_app_id: "1194034071588851783",
    theme: "system",
    onboarding_complete: false,
    per_situation: false,
    everywhere: { image: { source: "auto", url: "" }, details: "", state: "" },
    display: {
      default: { show_rank: true, show_stats: true, show_kills: false },
      main_image: { source: "same", url: "" },
      match_image: { source: "same", url: "" },
      badge: { source: "auto", url: "" },
    },
    presence: {
      show_in_client: true,
      templates: {
        "in-client": { details: "", state: "" },
        "in-lobby": { details: "", state: "" },
        "in-queue": { details: "", state: "" },
        "custom-game": { details: "", state: "" },
        "agent-select": { details: "", state: "" },
        "in-match": { details: "", state: "" },
      },
    },
    behavior: {
      launch_at_startup: false,
      close_action: "ask",
      notify_updates: true,
    },
    advanced: {
      update_interval: 1500,
      debug_mode: false,
    },
  };
}
