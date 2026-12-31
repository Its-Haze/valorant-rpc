import { Zap } from "lucide-react";

// The symbol for what the app fills in by itself, the same wherever it shows.
export function AutoIcon({ className = "size-3" }: { className?: string }) {
  return <Zap aria-hidden fill="currentColor" className={`text-accent shrink-0 ${className}`} />;
}

/** The symbol as it sits on a picture, on a disc so any picture can be under it. */
export function AutoDisc({ className }: { className: string }) {
  return (
    <span className={`bg-surface pointer-events-none absolute grid size-5 place-items-center rounded-full ${className}`}>
      <AutoIcon />
    </span>
  );
}
