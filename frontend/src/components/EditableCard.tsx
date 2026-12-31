import { Plus, RotateCcw } from "lucide-react";
import { useRef, type ReactNode, type RefObject } from "react";
import type { CardPreview } from "../hooks/useCardPreview";
import { useElapsedTime } from "../hooks/useElapsedTime";
import { hideBroken } from "../lib/brokenImage";
import { CARD_CAPTIONS } from "../lib/cardSource";
import type { Line } from "../lib/displayPatch";
import { artSrc } from "../lib/presenceArt";
import { GameControllerIcon } from "./icons";
import { Popover } from "./ui";

export type CardPart = "large_image" | "small_image" | "details" | "state";

export const PART_LABELS: Record<CardPart, string> = {
  large_image: "Large image",
  small_image: "Small image",
  details: "First line",
  state: "Second line",
};

export interface EditableCardProps {
  card: CardPreview | undefined;
  /** Which of the previews is up, counting on past the last one. */
  step: number;
  box: RefObject<HTMLDivElement>;
  /** The part with its menu open. */
  open: CardPart | null;
  onOpenChange: (part: CardPart | null) => void;
  appName: string;
  /** The lines with text of the user's own, which can be reset. */
  ownLines: Line[];
  onResetLine: (line: Line) => void;
  /** What drops down from a part when it is clicked. */
  menu: (part: CardPart, close: () => void) => ReactNode;
}

// The Discord card with its images and lines clickable. A part that shows
// nothing keeps a dashed spot, so it can be brought back.
export function EditableCard({ card, step, box, open, onOpenChange, appName, ownLines, onResetLine, menu }: EditableCardProps) {
  // Both lines open their menu below the text, so neither one covers the other.
  const text = useRef<HTMLDivElement>(null);
  if (!card) return <div className="bg-surface-raised h-44 rounded-md" aria-hidden />;
  const { previews } = card;
  const at = (n: number) => previews[n % previews.length];
  const preview = at(step);
  // The next picture is loaded by the time it is up, and the last one can fade.
  const around = [at(step + previews.length - 1), preview, at(step + 1)];
  const caption = CARD_CAPTIONS[card.source];

  const spot = (part: CardPart, shape: string, children: ReactNode) => (
    <Popover
      open={open === part}
      onOpenChange={(next) => onOpenChange(next ? part : null)}
      label={PART_LABELS[part]}
      anchor={part === "details" || part === "state" ? text : undefined}
      trigger={
        <button
          type="button"
          data-part={part}
          title={`Change the ${PART_LABELS[part].toLowerCase()}`}
          aria-label={`Change the ${PART_LABELS[part].toLowerCase()}`}
          className={
            `press text-left ${shape} ring-2 ` +
            (open === part ? "ring-accent" : "ring-border hover:ring-accent-border")
          }
        >
          {children}
        </button>
      }
    >
      {menu(part, () => onOpenChange(null))}
    </Popover>
  );
  const line = (part: Line) => {
    const button = spot(
      part,
      "col-start-1 block w-full rounded-sm px-1.5 py-0.5",
      preview[part] ? (
        <Fade
          values={previews.map((p) => p[part])}
          value={preview[part]}
          render={(text) => <span className="line-clamp-2 block text-sm break-words">{text}</span>}
        />
      ) : (
        <span className="text-muted border-border flex items-center gap-1 rounded-sm border border-dashed px-1.5 text-xs">
          <Plus className="size-3" />
          {PART_LABELS[part]}
        </span>
      ),
    );
    return (
      <div className="contents">
        {button}
        {ownLines.includes(part) && (
          <button
            type="button"
            title="Reset to default"
            aria-label={`Reset the ${PART_LABELS[part].toLowerCase()} to default`}
            // Pressing it closes an open editor, which saves the last of the
            // typing and can move this button out from under the pointer.
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onClick={() => onResetLine(part)}
            className="text-muted hover:text-text col-start-2 rounded-sm p-1"
          >
            <RotateCcw className="size-3.5" />
          </button>
        )}
      </div>
    );
  };

  const warnings = preview.warnings ?? [];
  return (
    <>
      <div ref={box} className="bg-surface-raised flex flex-col gap-4 rounded-md p-5">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-semibold">{caption.title}</span>
          <span className="text-muted text-xs">{caption.note}</span>
        </p>
        <div className="flex items-center gap-5">
          <div className="relative size-24 shrink-0">
            {spot(
              "large_image",
              "block size-24 overflow-hidden rounded-md",
              <Fade
                values={around.map((p) => p.large_image)}
                value={preview.large_image}
                render={(url) => (
                  <img src={artSrc(url)} onError={hideBroken} alt="" className="size-24 object-cover" />
                )}
              />,
            )}
            <span className="absolute -right-2.5 -bottom-2.5">
              {spot(
                "small_image",
                "bg-surface-raised grid size-10 place-items-center rounded-full p-0.5",
                preview.small_image ? (
                  <Fade
                    values={around.map((p) => p.small_image)}
                    value={preview.small_image}
                    render={(url) => (
                      <img src={artSrc(url)} onError={hideBroken} alt="" className="size-9 rounded-full object-cover" />
                    )}
                  />
                ) : (
                  <span className="text-muted border-border grid size-full place-items-center rounded-full border border-dashed">
                    <Plus className="size-3" />
                  </span>
                ),
              )}
            </span>
          </div>
          <div ref={text} className="flex min-w-0 flex-col items-start gap-1.5">
            <div className="px-1.5 text-sm font-semibold">{appName}</div>
            {/* Both as wide as the longer one, with room for a reset after each. */}
            <div className="grid max-w-full grid-cols-[minmax(0,auto)_auto] items-center gap-1.5">
              {line("details")}
              {line("state")}
            </div>
            <span className="text-muted flex items-center gap-1 px-1.5 text-xs">
              <GameControllerIcon className="size-3" />
              {preview.start ? <Elapsed start={preview.start} /> : "14:32"} elapsed
            </span>
          </div>
        </div>
      </div>
      {warnings.length > 0 && (
        <ul className="text-danger pt-1 text-xs">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
    </>
  );
}

interface FadeProps {
  /** Everything that can show here over time. */
  values: string[];
  value: string;
  render: (value: string) => ReactNode;
}

// One value at a time, fading from one to the next. They share a spot as large
// as the largest, so the card doesn't jump around.
function Fade({ values, value, render }: FadeProps) {
  return (
    <span className="grid">
      {[...new Set(values)].filter(Boolean).map((v) => (
        <span
          key={v}
          aria-hidden={v !== value}
          className={
            "col-start-1 row-start-1 min-w-0 transition-opacity motion-reduce:transition-none " +
            (v === value ? "delay-150 duration-300" : "opacity-0 duration-200")
          }
        >
          {render(v)}
        </span>
      ))}
    </span>
  );
}

// Its own component, so the open menu isn't drawn again every second.
function Elapsed({ start }: { start: number }) {
  const elapsed = useElapsedTime(start);
  return <>{elapsed}</>;
}
