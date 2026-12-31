import { ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { GetTextParts } from "../../bindings/github.com/its-haze/valorant-rpc/cmd/valorant-rpc-gui/guiservice";
import type { TextPart } from "../../bindings/github.com/its-haze/valorant-rpc/internal/app/models";
import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { useDisplayPreviews } from "../hooks/useDisplayPreviews";
import { useStatus } from "../hooks/useStatus";
import { lineText, withLine, type Line } from "../lib/displayPatch";
import type { PresenceContext, Scope } from "../lib/presenceContexts";
import { fillText, OFFERED_PILLS, pillLabel, situationalPills } from "../lib/textPills";
import { PART_LABELS } from "./EditableCard";
import { PartMenu } from "./PartMenu";
import { PillField, type PillFieldHandle } from "./PillField";
import { Button } from "./ui";

export interface LineOptionsProps {
  cfg: Config;
  ctx: PresenceContext;
  scope: Scope;
  line: Line;
  /** The card shows the user's own status now, not an example. */
  live: boolean;
  /** The agent and rank of the example. */
  look: number;
  onPick: (text: string) => void;
  /** Called when the user says they are done writing. */
  onDone: () => void;
}

// One of the card's lines: the app fills it in, or it is the user's own text.
// The card above shows the result while they type.
export function LineOptions({ cfg, ctx, scope, line, live, look, onPick, onDone }: LineOptionsProps) {
  // Kept here too, since saving takes a moment.
  const [value, setValue] = useState(() => lineText(cfg, scope, line));
  // Stays while the menu is open, so a look at the other option loses nothing.
  const [own, setOwn] = useState(value);
  const [editing, setEditing] = useState(false);
  // The field saves what is left as it closes, which would undo a reset.
  const wasReset = useRef(false);
  const parts = useTextParts(ctx, cfg, live, look);
  const withText = (text: string) => ({ ...cfg, ...withLine(cfg, scope, line, text) });
  const [unset] = useDisplayPreviews(ctx, [withText("")], look);
  const values = useMemo(() => Object.fromEntries(parts.map((p) => [p.name, p.example])), [parts]);
  const missing = parts.filter((p) => p.missing).map((p) => p.name);
  const fallback = scope === "everywhere" ? "the automatic text" : "";

  function pick(text: string) {
    setValue(text);
    if (text !== value) onPick(text);
  }

  function edit() {
    wasReset.current = false;
    pick(own);
    setEditing(true);
  }

  function back() {
    setEditing(false);
    setValue(own);
  }

  function reset() {
    wasReset.current = true;
    setEditing(false);
    pick("");
    // Typing is saved after a pause, so there may be more than value knows.
    if (editing) onPick("");
  }

  const menu = { label: PART_LABELS[line], onReset: reset, isDefault: (editing ? own : value) === "" };

  if (editing) {
    return (
      <PartMenu
        {...menu}
        width="w-[30rem]"
        onBack={back}
        action={
          <Button variant="primary" className="py-1" onClick={onDone}>
            Done
          </Button>
        }
      >
        <OwnText
          parts={parts}
          values={values}
          missing={missing}
          draft={own}
          fallback={fallback}
          onChange={setOwn}
          onCommit={(text) => wasReset.current || onPick(text)}
        />
      </PartMenu>
    );
  }

  const changes = "Changes with what you're doing in the game";
  const follows =
    scope === "everywhere"
      ? { label: "Automatic", hint: changes }
      : {
          label: "Same as whole game",
          hint: lineText(cfg, "everywhere", line) === "" ? `Automatic. ${changes}` : (unset?.[line] ?? ""),
        };
  return (
    <PartMenu {...menu} width="w-88">
      <div role="radiogroup" aria-label={menu.label} className="-mx-1 -mb-1 flex flex-col gap-1">
        <Choice
          {...follows}
          active={value === ""}
          onPick={() => pick("")}
        />
        <Choice
          label={own ? "Your own text" : "Write your own"}
          hint={own ? fillText(own, values) : "Any text, plus live info like your map or rank"}
          active={value !== ""}
          onPick={edit}
          opens
        />
      </div>
      <FallbackNote text={value} fallback={fallback} missing={missing} />
    </PartMenu>
  );
}

interface ChoiceProps {
  label: string;
  hint: string;
  active: boolean;
  onPick: () => void;
  /** Picking it leads to a second step. */
  opens?: boolean;
}

function Choice({ label, hint, active, onPick, opens }: ChoiceProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onPick}
      className={
        "flex items-center gap-2.5 rounded-sm px-2 py-2 text-left " +
        (active ? "bg-accent-bg-strong" : "hover:bg-surface-raised")
      }
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="text-muted block truncate text-xs">{hint || "\u00a0"}</span>
      </span>
      {opens && <ChevronRight className="text-muted size-4 shrink-0" aria-hidden />}
    </button>
  );
}

interface FallbackNoteProps {
  text: string;
  fallback: string;
  /** The pills with no value at this moment. */
  missing: string[];
}

function FallbackNote({ text, fallback, missing }: FallbackNoteProps) {
  const some = fallback ? situationalPills(text) : [];
  if (some.length === 0) return null;
  // The card doesn't show what was just written, so say why.
  const now = some.filter((name) => missing.includes(name)).map(pillLabel);
  if (now.length > 0) {
    return (
      <p className="text-muted text-xs">
        There's no {listNames(now)} right now, so {fallback} shows until there is.
      </p>
    );
  }
  return (
    <p className="text-muted text-xs">
      Where there's no {listNames(some.map(pillLabel))}, {fallback} shows instead.
    </p>
  );
}

interface OwnTextProps {
  parts: TextPart[];
  values: Record<string, string>;
  missing: string[];
  draft: string;
  /** What shows where the text can't. Empty when it always can. */
  fallback: string;
  onChange: (text: string) => void;
  onCommit: (text: string) => void;
}

function OwnText({ parts, values, missing, draft, fallback, onChange, onCommit }: OwnTextProps) {
  const field = useRef<PillFieldHandle>(null);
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
        placeholder="Type anything here"
      />
      <div className="flex flex-col gap-1.5">
        <p id="live-info" className="text-muted text-xs">
          Click one to add live info that updates as you play.
        </p>
        <div role="group" aria-labelledby="live-info" className="grid grid-cols-3 gap-1">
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
      </div>
      <FallbackNote text={draft} fallback={fallback} missing={missing} />
    </div>
  );
}

function listNames(names: string[]): string {
  return names.join(", ").replace(/, ([^,]*)$/, " or $1").toLowerCase();
}

function useTextParts(ctx: PresenceContext, cfg: Config, live: boolean, look: number): TextPart[] {
  const seq = useStatus()?.state_seq;
  const [parts, setParts] = useState<TextPart[]>([]);
  const { show_rank, show_stats } = cfg.display.default;
  useEffect(() => {
    let cancelled = false;
    GetTextParts(ctx, cfg, live, look)
      .then((all) => {
        if (!cancelled) setParts(all ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // Of the settings, only these two change which parts there are.
  }, [ctx, show_rank, show_stats, live, look, seq]);
  return parts;
}
