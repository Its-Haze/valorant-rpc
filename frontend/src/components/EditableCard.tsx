import { Plus } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import type { DisplayPreview } from "../../bindings/github.com/its-haze/valorant-rpc/internal/app/models";
import type { CardPart } from "../lib/automatic";
import { hideBroken } from "../lib/brokenImage";
import { artSrc } from "../lib/presenceArt";
import { GameControllerIcon } from "./icons";
import { Popover } from "./ui";

export const PART_LABELS: Record<CardPart, string> = {
  large_image: "Large image",
  small_image: "Small image",
  details: "First line",
  state: "Second line",
};

export interface EditableCardProps {
  preview: DisplayPreview | undefined;
  appName: string;
  /** Whether the app fills a part in by itself. */
  isAuto: (part: CardPart) => boolean;
  /** What drops down from a part when it is clicked. */
  menu: (part: CardPart, close: () => void) => ReactNode;
}

// The Discord card with its images and lines clickable. A part that shows
// nothing keeps a dashed spot, so it can be brought back.
export function EditableCard({ preview, appName, isAuto, menu }: EditableCardProps) {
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
          aria-label={`Change the ${PART_LABELS[part].toLowerCase()}` + (isAuto(part) ? ", now automatic" : "")}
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
  // Says which parts the app fills in. Only here, not on Discord.
  const mark = (part: CardPart, className: string) =>
    isAuto(part) && (
      <span
        aria-hidden
        className={
          "bg-surface text-accent border-accent-border pointer-events-none rounded-full border px-1.5 text-[10px] leading-4 font-medium " +
          className
        }
      >
        Auto
      </span>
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

  if (!preview) return <div className="bg-surface-raised h-34 rounded-md" aria-hidden />;
  const warnings = preview.warnings ?? [];
  return (
    <>
      <div className="bg-surface-raised flex items-center gap-5 rounded-md p-5">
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
          {mark("large_image", "absolute -top-2 -left-2")}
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
            {mark("small_image", "absolute -bottom-2.5 left-1/2 -translate-x-1/2")}
          </span>
        </div>
        <div ref={text} className="flex min-w-0 flex-col items-start gap-1.5">
          <div className="px-1.5 text-sm font-semibold">{appName}</div>
          <div className="flex max-w-full items-center gap-2">
            {line("details", preview.details, "text-sm")}
            {mark("details", "shrink-0")}
          </div>
          <div className="flex max-w-full items-center gap-2">
            {line("state", preview.state, "text-muted text-sm")}
            {mark("state", "shrink-0")}
          </div>
          <span className="text-muted flex items-center gap-1 px-1.5 text-xs">
            <GameControllerIcon className="size-3" />
            14:32 elapsed
          </span>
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
