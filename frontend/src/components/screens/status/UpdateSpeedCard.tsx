import { Gauge, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { useConfigBounds } from "../../../hooks/useConfigBounds";
import { useDefaultConfig } from "../../../hooks/useDefaultConfig";
import { useSettings } from "../../../hooks/useSettings";
import { formatIntervalSeconds, type Bounds } from "../../../lib/advancedBounds";
import { SettingsCard } from "../../ui";

// How often Discord is refreshed, clamped to the config package's bounds.
export function UpdateSpeedCard() {
  const { cfg, applyPatch } = useSettings();
  const defaults = useDefaultConfig();
  const bounds = useConfigBounds();

  if (!cfg) return null;

  return (
    <SettingsCard
      icon={Gauge}
      title="Refresh speed"
      description="How often Valorant RPC refreshes what Discord shows. Faster feels more live, slower is lighter on your PC."
    >
      <div className="flex flex-col gap-4 pt-1">
        <IntervalSlider
          id="update-interval"
          label="Discord status"
          description="How quickly your status updates when your queue, agent, or match changes."
          bounds={bounds.updateInterval}
          value={cfg.advanced.update_interval}
          defaultValue={defaults?.advanced.update_interval}
          onCommit={(v) => void applyPatch({ advanced: { ...cfg.advanced, update_interval: v } })}
        />
      </div>
    </SettingsCard>
  );
}

interface IntervalSliderProps {
  id: string;
  label: string;
  description: string;
  bounds: Bounds;
  value: number;
  /** The built-in default in ms, for the reset button. Undefined while
   * defaults haven't loaded yet, which just hides the button. */
  defaultValue?: number;
  onCommit: (ms: number) => void;
}

// A plain-language slider for a millisecond interval: shows seconds instead
// of raw milliseconds, and only persists once the drag or keypress ends.
function IntervalSlider({ id, label, description, bounds, value, defaultValue, onCommit }: IntervalSliderProps) {
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  function commit() {
    if (draft !== value) onCommit(draft);
  }

  function reset() {
    if (defaultValue === undefined) return;
    setDraft(defaultValue);
    if (defaultValue !== value) onCommit(defaultValue);
  }

  const isDefault = defaultValue === undefined || draft === defaultValue;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="text-sm">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <span className="text-accent text-sm font-medium">{formatIntervalSeconds(draft)}</span>
          <button
            type="button"
            onClick={reset}
            title="Reset to default"
            aria-label={`Reset ${label} to default`}
            disabled={isDefault}
            className="text-muted hover:text-text shrink-0 rounded-sm p-1 disabled:pointer-events-none disabled:opacity-0"
          >
            <RotateCcw className="size-3.5" />
          </button>
        </div>
      </div>
      <p className="text-muted text-xs">{description}</p>
      <input
        id={id}
        type="range"
        min={bounds.min}
        max={bounds.max}
        step={100}
        value={draft}
        onChange={(e) => setDraft(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        className="accent-accent w-full"
      />
      <div className="text-muted flex justify-between text-[11px]">
        <span>Faster</span>
        <span>Slower</span>
      </div>
    </div>
  );
}
