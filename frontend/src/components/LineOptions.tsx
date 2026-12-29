import { useEffect, useMemo, useRef, useState } from "react";
import { GetTextParts } from "../../bindings/github.com/its-haze/valorant-rpc/cmd/valorant-rpc-gui/guiservice";
import type { TextPart } from "../../bindings/github.com/its-haze/valorant-rpc/internal/app/models";
import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { lineText, type Line } from "../lib/displayPatch";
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

// One of the card's lines: either it follows the game, or it is the user's own
// text. The card above shows the result while they type.
export function LineOptions({ cfg, ctx, scope, line, onPick }: LineOptionsProps) {
  const value = lineText(cfg, scope, line);
  const [own, setOwn] = useState(value !== "");
  // Kept while the menu is open, so a look at the other option loses nothing.
  const [draft, setDraft] = useState(value);
  // The field saves what is left as it closes, which would undo the switch.
  const following = useRef(!own);

  function choose(next: boolean) {
    following.current = !next;
    setOwn(next);
    onPick(next ? draft : "");
  }

  const follows =
    scope === "everywhere"
      ? { label: "Automatic", hint: "Follows the game, so it always says what you're doing." }
      : { label: "Same as everywhere", hint: "Shows what you picked under Everywhere." };

  return (
    <PartMenu
      label={PART_LABELS[line]}
      width="w-[30rem]"
      aside={
        <div role="radiogroup" aria-label={PART_LABELS[line]} className="border-border bg-surface-raised flex gap-1 rounded-md border p-0.5">
          <Choice label={follows.label} active={!own} onPick={() => choose(false)} />
          <Choice label="Your own text" active={own} onPick={() => choose(true)} />
        </div>
      }
    >
      {own ? (
        <OwnText
          cfg={cfg}
          ctx={ctx}
          draft={draft}
          fallback={scope === "everywhere" ? "the automatic text" : ""}
          placeholder="Type something, or click a value to add it"
          onChange={setDraft}
          onCommit={(text) => following.current || onPick(text)}
        />
      ) : (
        <p className="text-muted text-xs">{follows.hint}</p>
      )}
    </PartMenu>
  );
}

function Choice({ label, active, onPick }: { label: string; active: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onPick}
      className={
        "rounded-sm px-2.5 py-1 text-sm font-medium transition-colors " +
        (active ? "bg-surface text-accent" : "text-muted hover:text-text")
      }
    >
      {label}
    </button>
  );
}

interface OwnTextProps {
  cfg: Config;
  ctx: PresenceContext;
  draft: string;
  /** What shows where the text can't. Empty when it always can. */
  fallback: string;
  placeholder: string;
  onChange: (text: string) => void;
  onCommit: (text: string) => void;
}

function OwnText({ cfg, ctx, draft, fallback, placeholder, onChange, onCommit }: OwnTextProps) {
  const parts = useTextParts(ctx, cfg);
  const field = useRef<PillFieldHandle>(null);
  const values = useMemo(() => Object.fromEntries(parts.map((p) => [p.name, p.example])), [parts]);
  const offered = OFFERED_PILLS.flatMap((name) => parts.find((p) => p.name === name) ?? []);
  const missing = fallback ? situationalPills(draft) : [];

  return (
    <div className="flex flex-col gap-3">
      <PillField
        initial={draft}
        onChange={onChange}
        onCommit={onCommit}
        values={values}
        handle={field}
        label="Your own text"
        placeholder={placeholder}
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
      {missing.length > 0 && (
        <p className="text-muted text-xs">
          Where there's no {listNames(missing)}, {fallback} shows instead.
        </p>
      )}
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
