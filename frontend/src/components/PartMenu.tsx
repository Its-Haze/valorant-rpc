import { RotateCcw } from "lucide-react";
import type { ReactNode } from "react";

export interface PartMenuProps {
  label: string;
  width: string;
  /** Omit when one of the options already is the default. */
  onReset?: () => void;
  isDefault?: boolean;
  /** Sits beside the name, for a choice that covers the whole part. */
  aside?: ReactNode;
  children: ReactNode;
}

// The frame around the options of one card part: its name and a way back to
// the default.
export function PartMenu({ label, width, onReset, isDefault, aside, children }: PartMenuProps) {
  return (
    <section aria-label={label} className={`flex max-w-full flex-col gap-2 ${width}`}>
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold">{label}</h3>
        {onReset && (
          <button
            type="button"
            title="Reset to default"
            aria-label={`Reset ${label.toLowerCase()} to default`}
            disabled={isDefault}
            onClick={onReset}
            className="text-muted hover:text-text rounded-sm p-0.5 disabled:pointer-events-none disabled:opacity-0"
          >
            <RotateCcw className="size-3.5" />
          </button>
        )}
        {aside && <div className="ml-auto">{aside}</div>}
      </div>
      {children}
    </section>
  );
}
