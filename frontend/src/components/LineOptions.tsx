import { useEffect, useRef, useState } from "react";
import { GetTextParts } from "../../bindings/github.com/its-haze/valorant-rpc/cmd/valorant-rpc-gui/guiservice";
import type { TextPart } from "../../bindings/github.com/its-haze/valorant-rpc/internal/app/models";
import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { lineText, type Line } from "../lib/displayPatch";
import type { PresenceContext, Scope } from "../lib/presenceContexts";
import { OFFERED_PILLS, situationalPills } from "../lib/textPills";
import { PART_LABELS } from "./EditableCard";
import { PartMenu } from "./PartMenu";
import { Pill, PillField, type PillFieldHandle } from "./PillField";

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
    <PartMenu label={PART_LABELS[line]} width="w-[26rem]">
      <div
        role="radiogroup"
        aria-label={PART_LABELS[line]}
        className="bg-surface-raised grid grid-cols-2 gap-1 rounded-md p-1"
      >
        <Choice label={follows.label} active={!own} onPick={() => choose(false)} />
        <Choice label="Your own text" active={own} onPick={() => choose(true)} />
      </div>
      {own ? (
        <OwnText
          cfg={cfg}
          ctx={ctx}
          draft={draft}
          fallback={scope === "everywhere" ? "the automatic text" : ""}
          placeholder={`Blank is ${follows.label.toLowerCase()}`}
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
        "rounded-sm px-3 py-1 text-sm font-medium " +
        (active ? "bg-accent-bg-strong text-accent" : "text-muted hover:text-text")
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
  const missing = fallback ? situationalPills(draft) : [];

  return (
    <div className="flex flex-col gap-2">
      <PillField
        initial={draft}
        onChange={onChange}
        onCommit={onCommit}
        handle={field}
        label="Your own text"
        placeholder={placeholder}
      />
      <div role="group" aria-label="Add to your text" className="grid grid-cols-3 gap-x-1">
        {parts.map((part) => (
          <button
            key={part.name}
            type="button"
            title={`Add ${part.example}`}
            // Keeps the cursor where it is in the field.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => field.current?.insert(part.name)}
            className="hover:bg-surface-raised flex min-w-0 items-center gap-1.5 rounded-sm px-1.5 py-1 text-left"
          >
            <Pill name={part.name} />
            <span className="text-muted min-w-0 truncate text-xs">{part.example}</span>
          </button>
        ))}
      </div>
      {missing.length > 0 && (
        <p className="text-muted text-xs">
          Where there's no {missing.join(" or ").toLowerCase()}, {fallback} shows instead.
        </p>
      )}
    </div>
  );
}

function useTextParts(ctx: PresenceContext, cfg: Config): TextPart[] {
  const [parts, setParts] = useState<TextPart[]>([]);
  const { show_rank, show_stats } = cfg.display.default;
  useEffect(() => {
    let cancelled = false;
    GetTextParts(ctx, cfg)
      .then((all) => {
        if (cancelled) return;
        setParts(OFFERED_PILLS.flatMap((name) => all?.find((p) => p.name === name) ?? []));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // Only these two settings change which parts there are.
  }, [ctx, show_rank, show_stats]);
  return parts;
}
