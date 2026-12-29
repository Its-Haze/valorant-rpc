import { Palette, PanelTopClose, Power } from "lucide-react";
import { useDefaultConfig } from "../../hooks/useDefaultConfig";
import { useSettings } from "../../hooks/useSettings";
import {
  withCloseAction,
  withLaunchAtStartup,
  type CloseAction,
} from "../../lib/behaviorPatch";
import { Select, SettingsCard, ThemePicker, Toggle, type SelectOption } from "../ui";

const CLOSE_ACTIONS: SelectOption[] = [
  { value: "ask", label: "Ask me every time" },
  { value: "tray", label: "Hide to tray" },
  { value: "quit", label: "Quit Valorant RPC" },
];

// The App settings section: the app itself on this PC, not the status it
// sends. Appearance, startup, close handling.
export function AppSettingsScreen() {
  const { cfg, error, applyPatch } = useSettings();
  const defaults = useDefaultConfig();

  if (!cfg) {
    return <p className="text-muted text-sm">Loading settings…</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">App settings</h1>
      {error && <p className="text-danger text-sm">{error}</p>}

      <SettingsCard
        icon={Palette}
        title="Appearance"
        description="System follows whatever Windows is set to. The sidebar has the same switch, for when you just want it dark right now."
        onReset={defaults ? () => void applyPatch({ theme: defaults.theme }) : undefined}
        isDefault={!defaults || cfg.theme === defaults.theme}
        action={
          <ThemePicker
            value={cfg.theme}
            onChange={(t) => void applyPatch({ theme: t })}
          />
        }
      />

      <SettingsCard
        icon={Power}
        title="Start with Windows"
        description="Launches minimized to the tray when you sign in, so your status is live before your first game."
        badge="Recommended"
        highlighted
        onReset={defaults ? () => void applyPatch(withLaunchAtStartup(cfg, defaults.behavior.launch_at_startup)) : undefined}
        isDefault={!defaults || cfg.behavior.launch_at_startup === defaults.behavior.launch_at_startup}
        action={
          <Toggle
            id="launch-at-startup"
            checked={cfg.behavior.launch_at_startup}
            onCheckedChange={(v) => void applyPatch(withLaunchAtStartup(cfg, v))}
            label="Start with Windows"
          />
        }
      />

      <SettingsCard
        icon={PanelTopClose}
        title="When I close the window"
        description="Hiding keeps your presence running in the background. Reopen it from the tray icon."
        onReset={defaults ? () => void applyPatch(withCloseAction(cfg, defaults.behavior.close_action as CloseAction)) : undefined}
        isDefault={!defaults || cfg.behavior.close_action === defaults.behavior.close_action}
        action={
          <Select
            aria-label="When I close the window"
            value={cfg.behavior.close_action}
            onValueChange={(v) => void applyPatch(withCloseAction(cfg, v as CloseAction))}
            options={CLOSE_ACTIONS}
          />
        }
      />
    </div>
  );
}
