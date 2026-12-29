import { Pencil } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { GetTextParts } from "../../bindings/github.com/its-haze/valorant-rpc/cmd/valorant-rpc-gui/guiservice";
import type { TextPart } from "../../bindings/github.com/its-haze/valorant-rpc/internal/app/models";
import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { useDisplayPreviews } from "../hooks/useDisplayPreviews";
import { lineText, withLine, type Line } from "../lib/displayPatch";
import { lineIdeas } from "../lib/lineIdeas";
import type { PresenceContext, Scope } from "../lib/presenceContexts";
import { OFFERED_PILLS, pillLabel, situationalPills } from "../lib/textPills";
import { PART_LABELS } from "./EditableCard";
import { PartMenu } from "./PartMenu";
import { PillField, type PillFieldHandle } from "./PillField";

export interface LineOptionsProps {
  cfg: Config;
  ctx: PresenceContext;
  scope: Scope;
  line: Line;
  onPick: (text: string) => void;
}

// One of the card's lines: it follows the game, says one of a few ready-made
// lines, or is the user's own text. A pen opens any of those to change it, and
// the card above shows the result while they type.
export function LineOptions({ cfg, ctx, scope, line, onPick }: LineOptionsProps) {
  // Kept here too, since saving takes a moment.
  const [value, setValue] = useState(() => lineText(cfg, scope, line));
  const parts = useTextParts(ctx, cfg);
  const ideas = lineIdeas(scope, line, parts.map((p) => p.name));
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  // Stays on the list while the menu is open, so trying another line loses nothing.
  const [own, setOwn] = useState("");
  const isOwn = value !== "" && !ideas.includes(value);
  const shownOwn = isOwn ? value : own;
  const texts = ["", ...ideas, ...(shownOwn ? [shownOwn] : [])];
  const previews = useDisplayPreviews(ctx, texts.map((text) => ({ ...cfg, ...withLine(cfg, scope, line, text) })));
  const fallback = scope === "everywhere" ? "the automatic text" : "";

  function pick(text: string) {
    if (text === value) return;
    setOwn(shownOwn);
    setValue(text);
    onPick(text);
  }

  function edit(text: string) {
    pick(text);
    setDraft(text);
    setEditing(true);
  }

  // The field saves what was typed as it closes.
  function back() {
    setEditing(false);
    setValue(draft);
    if (draft === "") setOwn("");
  }

  if (editing) {
    return (
      <PartMenu label={PART_LABELS[line]} width="w-[30rem]" onBack={back}>
        <OwnText parts={parts} draft={draft} fallback={fallback} onChange={setDraft} onCommit={onPick} />
      </PartMenu>
    );
  }

  return (
    <PartMenu label={PART_LABELS[line]} width="w-88">
      {previews.length > 0 && parts.length > 0 && (
        <div role="radiogroup" aria-label={PART_LABELS[line]} className="-mx-2 -mb-1 flex flex-col gap-0.5">
          {texts.map((text, i) => (
            <Row
              key={text}
              text={previews[i]?.[line] ?? ""}
              note={text === "" ? (scope === "everywhere" ? "Automatic" : "Same as everywhere") : undefined}
              active={text === value}
              onPick={() => pick(text)}
              onEdit={text === "" ? undefined : () => edit(text)}
            />
          ))}
          {!shownOwn && (
            <button
              type="button"
              onClick={() => edit("")}
              className="text-muted hover:bg-surface-raised hover:text-text flex items-center rounded-sm py-1 pr-1 pl-2 text-left text-sm font-medium"
            >
              <span className="flex-1">Write your own</span>
              <span className="grid size-7 place-items-center">
                <Pencil className="size-3.5" aria-hidden />
              </span>
            </button>
          )}
        </div>
      )}
      <FallbackNote text={value} fallback={fallback} />
    </PartMenu>
  );
}

interface RowProps {
  text: string;
  note?: string;
  active: boolean;
  onPick: () => void;
  /** Omit for a line that has no text of its own to change. */
  onEdit?: () => void;
}

function Row({ text, note, active, onPick, onEdit }: RowProps) {
  return (
    <div className={"flex items-center rounded-sm pr-1 " + (active ? "bg-accent-bg-strong" : "hover:bg-surface-raised")}>
      <button
        type="button"
        role="radio"
        aria-checked={active}
        onClick={onPick}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-sm py-2 pl-2 text-left text-sm font-medium"
      >
        <span className="min-w-0 flex-1 truncate">{text || "\u00a0"}</span>
        {note && <span className="text-muted pr-1.5 text-xs font-normal">{note}</span>}
      </button>
      {onEdit && (
        <button
          type="button"
          title="Change this text"
          aria-label={`Change "${text}"`}
          onClick={onEdit}
          className="text-muted hover:bg-border hover:text-text grid size-7 shrink-0 place-items-center rounded-sm"
        >
          <Pencil className="size-3.5" aria-hidden />
        </button>
      )}
    </div>
  );
}

function FallbackNote({ text, fallback }: { text: string; fallback: string }) {
  const missing = fallback ? situationalPills(text) : [];
  if (missing.length === 0) return null;
  return (
    <p className="text-muted text-xs">
      Where there's no {listNames(missing)}, {fallback} shows instead.
    </p>
  );
}

interface OwnTextProps {
  parts: TextPart[];
  draft: string;
  /** What shows where the text can't. Empty when it always can. */
  fallback: string;
  onChange: (text: string) => void;
  onCommit: (text: string) => void;
}

function OwnText({ parts, draft, fallback, onChange, onCommit }: OwnTextProps) {
  const field = useRef<PillFieldHandle>(null);
  const values = useMemo(() => Object.fromEntries(parts.map((p) => [p.name, p.example])), [parts]);
  const offered = OFFERED_PILLS.flatMap((name) => parts.find((p) => p.name === name) ?? []);

  return (
    <div className="flex flex-col gap-3">
      <PillField
        initial={draft}
        onChange={onChange}
        onCommit={onCommit}
        values={values}
        handle={field}
        label="Your own text"
        placeholder="Type something, or click a value to add it"
      />
      <div role="group" aria-label="Add to your text" className="grid grid-cols-3 gap-1">
        {offered.map((part) => (
          <button
            key={part.name}
            type="button"
            title={`Add the ${pillLabel(part.name).toLowerCase()}`}
            // Keeps the cursor where it is in the field.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => field.current?.insert(part.name)}
            className="press bg-surface-raised hover:bg-border flex min-w-0 items-baseline justify-between gap-2 rounded-sm px-2.5 py-1.5 text-left text-sm"
          >
            <span className="text-muted">{pillLabel(part.name)}</span>
            <span className="text-text min-w-0 truncate">{part.example}</span>
          </button>
        ))}
      </div>
      <FallbackNote text={draft} fallback={fallback} />
    </div>
  );
}

function listNames(names: string[]): string {
  return names.join(", ").replace(/, ([^,]*)$/, " or $1").toLowerCase();
}

function useTextParts(ctx: PresenceContext, cfg: Config): TextPart[] {
  const [parts, setParts] = useState<TextPart[]>([]);
  const { show_rank, show_stats } = cfg.display.default;
  useEffect(() => {
    let cancelled = false;
    GetTextParts(ctx, cfg)
      .then((all) => {
        if (!cancelled) setParts(all ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // Only these two settings change which parts there are.
  }, [ctx, show_rank, show_stats]);
  return parts;
}
