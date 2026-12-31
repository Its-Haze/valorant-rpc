import { Plus } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import type { CardPreview } from "../hooks/useCardPreview";
import { useElapsedTime } from "../hooks/useElapsedTime";
import { hideBroken } from "../lib/brokenImage";
import { CARD_CAPTIONS } from "../lib/cardSource";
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
  appName: string;
  /** What drops down from a part when it is clicked. */
  menu: (part: CardPart, close: () => void) => ReactNode;
}

// The Discord card with its images and lines clickable. A part that shows
// nothing keeps a dashed spot, so it can be brought back.
export function EditableCard({ card, appName, menu }: EditableCardProps) {
  const [open, setOpen] = useState<CardPart | null>(null);
  // Both lines open their menu below the text, so neither one covers the other.
  const text = useRef<HTMLDivElement>(null);

  const spot = (part: CardPart, shape: string, children: ReactNode) => (
    <Popover
      open={open === part}
      onOpenChange={(next) => setOpen(next ? part : null)}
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
      {menu(part, () => setOpen(null))}
    </Popover>
  );
  const line = (part: CardPart, text: string, className: string) =>
    spot(
      part,
      "block max-w-full rounded-sm px-1.5 py-0.5",
      text ? (
        <span className={`line-clamp-2 block break-words ${className}`}>{text}</span>
      ) : (
        <span className="text-muted border-border flex items-center gap-1 rounded-sm border border-dashed px-1.5 text-xs">
          <Plus className="size-3" />
          {PART_LABELS[part]}
        </span>
      ),
    );

  if (!card) return <div className="bg-surface-raised h-44 rounded-md" aria-hidden />;
  const { preview, source } = card;
  const caption = CARD_CAPTIONS[source];
  const warnings = preview.warnings ?? [];
  return (
    <>
      <div className="bg-surface-raised flex flex-col gap-4 rounded-md p-5">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-semibold">{caption.title}</span>
          <span className="text-muted text-xs">{caption.note}</span>
        </p>
        <div className="flex items-center gap-5">
          <div className="relative size-24 shrink-0">
            {spot(
              "large_image",
              "block size-24 overflow-hidden rounded-md",
              <img
                key={preview.large_image}
                src={artSrc(preview.large_image)}
                onError={hideBroken}
                alt=""
                className="size-full object-cover"
              />,
            )}
            <span className="absolute -right-2.5 -bottom-2.5">
              {spot(
                "small_image",
                "bg-surface-raised grid size-10 place-items-center rounded-full p-0.5",
                preview.small_image ? (
                  <img
                    key={preview.small_image}
                    src={artSrc(preview.small_image)}
                    onError={hideBroken}
                    alt=""
                    className="size-full rounded-full object-cover"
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
            {line("details", preview.details, "text-sm")}
            {line("state", preview.state, "text-muted text-sm")}
            <span className="text-muted flex items-center gap-1 px-1.5 text-xs">
              <GameControllerIcon className="size-3" />
              <Elapsed start={preview.start} />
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

// Its own component, so the open menu isn't drawn again every second.
function Elapsed({ start }: { start: number }) {
  const elapsed = useElapsedTime(start);
  return <>{elapsed ?? "14:32"} elapsed</>;
}
