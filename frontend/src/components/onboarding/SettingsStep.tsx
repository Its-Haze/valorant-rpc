import type { Config } from "../../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import type { ConfigPatch } from "../../hooks/useSettings";
import { withShowKills, withShowRank, withShowStats } from "../../lib/displayPatch";
import { StatusEditor } from "../StatusEditor";
import { Field, Toggle } from "../ui";

export interface SettingsStepProps {
  cfg: Config;
  applyPatch: (patch: ConfigPatch) => Promise<void>;
}

// Onboarding's settings screen. Two preview cards, not one: the art and the
// match detail read differently in a match than they do in the client. Both
// edit the one status that applies everywhere.
export function SettingsStep({ cfg, applyPatch }: SettingsStepProps) {
  const showRank = cfg.display.default.show_rank;
  const showStats = cfg.display.default.show_stats;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Pick what shows up</h1>
      <p className="text-muted text-base">
        Click an image or a line on the previews to change it. All of this is under Display
        later, where you can always change it again.
      </p>

      <section className="border-border bg-surface flex flex-col gap-1 rounded-lg border p-6">
        <Field id="onboarding-show-rank" label="Show rank" hint="Rank emblem and tier name">
          <Toggle
            id="onboarding-show-rank"
            checked={showRank}
            onCheckedChange={(v) => void applyPatch(withShowRank(cfg, v))}
            label="Show rank"
          />
        </Field>
        <Field
          id="onboarding-show-stats"
          label="Show match detail"
          hint="The round score while you're in a match"
        >
          <Toggle
            id="onboarding-show-stats"
            checked={showStats}
            onCheckedChange={(v) => void applyPatch(withShowStats(cfg, v))}
            label="Show match detail"
          />
        </Field>
        <Field
          id="onboarding-show-kills"
          label="Show kills in deathmatch"
          hint="Riot only refreshes the count every minute or so, so it runs behind the scoreboard"
        >
          <Toggle
            id="onboarding-show-kills"
            checked={cfg.display.default.show_kills}
            onCheckedChange={(v) => void applyPatch(withShowKills(cfg, v))}
            label="Show kills in deathmatch"
          />
        </Field>
      </section>

      <div className="border-border flex flex-col gap-3 border-t pt-4">
        <div className="flex flex-col gap-2">
          <span className="text-muted text-xs font-semibold tracking-wide uppercase">In a match</span>
          <StatusEditor cfg={cfg} ctx="in-match" scope="everywhere" applyPatch={applyPatch} />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-muted text-xs font-semibold tracking-wide uppercase">In client</span>
          <StatusEditor cfg={cfg} ctx="in-client" scope="everywhere" applyPatch={applyPatch} />
        </div>
      </div>
    </div>
  );
}
