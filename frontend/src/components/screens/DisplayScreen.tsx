import { Eye, LayoutTemplate } from "lucide-react";
import { useDefaultConfig } from "../../hooks/useDefaultConfig";
import { useSettings } from "../../hooks/useSettings";
import { withShowInClient, withShowKills, withShowRank, withShowStats } from "../../lib/displayPatch";
import { PRESENCE_CONTEXT_LABELS, PRESENCE_CONTEXTS } from "../../lib/presenceContexts";
import { StatusEditor } from "../StatusEditor";
import { Field, SettingsCard, Tabs, Toggle } from "../ui";

// The Display section: the status itself, clickable, with one tab per
// presence context, and the toggles that apply to all of them.
export function DisplayScreen() {
  const { cfg, error, applyPatch } = useSettings();
  const defaults = useDefaultConfig();

  if (!cfg) {
    return <p className="text-muted text-sm">Loading settings…</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Display</h1>
      {error && <p className="text-danger text-sm">{error}</p>}

      <SettingsCard
        icon={LayoutTemplate}
        title="Your status"
        description="Click an image or a line to change it. Each situation has its own text."
      >
        <Tabs
          defaultValue="in-match"
          items={PRESENCE_CONTEXTS.map((ctx) => ({
            value: ctx,
            label: PRESENCE_CONTEXT_LABELS[ctx],
            content: <StatusEditor cfg={cfg} ctx={ctx} applyPatch={applyPatch} />,
          }))}
        />
      </SettingsCard>

      <SettingsCard
        icon={Eye}
        title="What your status shows"
        description="The extras Valorant RPC adds on top of your agent and map."
      >
        <Field
          id="show-rank"
          label="Show rank"
          hint="Rank emblem and tier name"
          onReset={defaults ? () => void applyPatch(withShowRank(cfg, defaults.display.default.show_rank)) : undefined}
          isDefault={!defaults || cfg.display.default.show_rank === defaults.display.default.show_rank}
        >
          <Toggle
            id="show-rank"
            checked={cfg.display.default.show_rank}
            onCheckedChange={(v) => void applyPatch(withShowRank(cfg, v))}
            label="Show rank"
          />
        </Field>
        <Field
          id="show-stats"
          label="Show match detail"
          hint="The round score while you're in a match"
          onReset={defaults ? () => void applyPatch(withShowStats(cfg, defaults.display.default.show_stats)) : undefined}
          isDefault={!defaults || cfg.display.default.show_stats === defaults.display.default.show_stats}
        >
          <Toggle
            id="show-stats"
            checked={cfg.display.default.show_stats}
            onCheckedChange={(v) => void applyPatch(withShowStats(cfg, v))}
            label="Show match detail"
          />
        </Field>
        <Field
          id="show-kills"
          label="Show kills in deathmatch"
          hint="Riot only refreshes the count every minute or so, so it runs behind the scoreboard"
          onReset={defaults ? () => void applyPatch(withShowKills(cfg, defaults.display.default.show_kills)) : undefined}
          isDefault={!defaults || cfg.display.default.show_kills === defaults.display.default.show_kills}
        >
          <Toggle
            id="show-kills"
            checked={cfg.display.default.show_kills}
            onCheckedChange={(v) => void applyPatch(withShowKills(cfg, v))}
            label="Show kills in deathmatch"
          />
        </Field>
        <Field
          id="show-in-client"
          label="Show presence while in client"
          hint="Keeps your status up between matches, not only during one"
          onReset={defaults ? () => void applyPatch(withShowInClient(cfg, defaults.presence.show_in_client)) : undefined}
          isDefault={!defaults || cfg.presence.show_in_client === defaults.presence.show_in_client}
        >
          <Toggle
            id="show-in-client"
            checked={cfg.presence.show_in_client}
            onCheckedChange={(v) => void applyPatch(withShowInClient(cfg, v))}
            label="Show presence while in client"
          />
        </Field>
      </SettingsCard>
    </div>
  );
}
