import { Bug } from "lucide-react";
import { useDefaultConfig } from "../../../hooks/useDefaultConfig";
import { useSettings } from "../../../hooks/useSettings";
import { SettingsCard, Toggle } from "../../ui";

// Sits under the logs it makes more detailed.
export function DebugLoggingCard() {
  const { cfg, applyPatch } = useSettings();
  const defaults = useDefaultConfig();

  if (!cfg) return null;

  return (
    <SettingsCard
      icon={Bug}
      title="Debug logging"
      description="Writes far more detail to the log file, for when you're chasing a problem. Takes effect immediately."
      onReset={
        defaults ? () => void applyPatch({ advanced: { ...cfg.advanced, debug_mode: defaults.advanced.debug_mode } }) : undefined
      }
      isDefault={!defaults || cfg.advanced.debug_mode === defaults.advanced.debug_mode}
      action={
        <Toggle
          id="debug-mode"
          checked={cfg.advanced.debug_mode}
          onCheckedChange={(v) => void applyPatch({ advanced: { ...cfg.advanced, debug_mode: v } })}
          label="Debug logging"
        />
      }
    />
  );
}
