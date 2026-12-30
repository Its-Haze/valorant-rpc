import { ChevronLeft, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";

export interface PartMenuProps {
  label: string;
  width: string;
  /** Omit when one of the options already is the default. */
  onReset?: () => void;
  isDefault?: boolean;
  /** Set on a second step, for a way back to the first. */
  onBack?: () => void;
  /** Sits across from the name. */
  action?: ReactNode;
  children: ReactNode;
}

// The frame around the options of one card part: its name and a way back to
// the default.
export function PartMenu({ label, width, onReset, isDefault, onBack, action, children }: PartMenuProps) {
  return (
    <section aria-label={label} className={`flex max-w-full flex-col gap-3 ${width}`}>
      <div className="flex items-center gap-2">
        {onBack && (
          <button
            type="button"
            title="Back"
            aria-label="Back to the choices"
            onClick={onBack}
            className="text-muted hover:bg-surface-raised hover:text-text -my-1 -ml-1 grid size-7 place-items-center rounded-sm"
          >
            <ChevronLeft className="size-4" />
          </button>
        )}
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
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </section>
  );
}
