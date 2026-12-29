import { useEffect, useRef, useState } from "react";
import { GetTemplateTokens } from "../../bindings/github.com/its-haze/valorant-rpc/cmd/valorant-rpc-gui/guiservice";
import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { useDisplayPreviews } from "../hooks/useDisplayPreviews";
import { withLine, type Line } from "../lib/displayPatch";
import { LINE_IDEAS } from "../lib/lineIdeas";
import type { PresenceContext } from "../lib/presenceContexts";
import { PART_LABELS } from "./EditableCard";
import { PartMenu } from "./PartMenu";
import { DebouncedTextField } from "./ui";

export interface LineOptionsProps {
  cfg: Config;
  ctx: PresenceContext;
  line: Line;
  defaultValue?: string;
  onPick: (text: string) => void;
  /** Called once a choice is made. Typing your own text keeps it open. */
  onDone: () => void;
}

// The choices for one of the card's lines, each shown as Discord would show it.
export function LineOptions({ cfg, ctx, line, defaultValue, onPick, onDone }: LineOptionsProps) {
  // A blank line shows its default, so that is what it counts as.
  const value = cfg.presence.templates?.[ctx]?.[line] || defaultValue || "";
  const ideas = LINE_IDEAS[ctx];
  const [writing, setWriting] = useState(false);
  const own = writing || (value !== "" && !ideas.includes(value));

  const previews = useDisplayPreviews(
    ctx,
    ideas.map((idea) => ({ ...cfg, ...withLine(cfg, ctx, line, idea) })),
  );
  // With the rank or score turned off two of these can read the same, so each
  // text is offered once. The one in use wins.
  const options = ideas
    .map((idea, i) => ({ idea, text: previews[i]?.[line] ?? "" }))
    .filter(
      (o, _, all) => o.text !== "" && o === (all.find((x) => x.text === o.text && x.idea === value) ?? all.find((x) => x.text === o.text)),
    );

  // The text field saves unsaved typing as it closes, which would undo a pick.
  const picked = useRef(false);
  function pick(text: string) {
    picked.current = true;
    onPick(text);
    onDone();
  }

  return (
    <PartMenu
      label={PART_LABELS[line]}
      width="w-[30rem]"
      onReset={defaultValue === undefined ? undefined : () => pick(defaultValue)}
      isDefault={value === defaultValue}
    >
      <div role="radiogroup" aria-label={PART_LABELS[line]} className="grid grid-cols-2 gap-2">
        {options.map((o) => (
          <TextOption key={o.idea} text={o.text} active={!own && o.idea === value} onPick={() => pick(o.idea)} />
        ))}
        <TextOption text="Your own text" wide active={own} onPick={() => setWriting(true)} />
      </div>
      {own && (
        <OwnText
          ctx={ctx}
          line={line}
          value={value}
          autoFocus={writing}
          onCommit={(text) => picked.current || onPick(text)}
        />
      )}
    </PartMenu>
  );
}

interface TextOptionProps {
  text: string;
  active: boolean;
  wide?: boolean;
  onPick: () => void;
}

function TextOption({ text, active, wide, onPick }: TextOptionProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onPick}
      className={
        "press min-w-0 truncate rounded-md border px-3 py-1.5 text-left text-sm font-medium " +
        (wide ? "col-span-2 " : "") +
        (active ? "border-accent bg-accent-bg text-accent" : "border-border hover:border-accent-border")
      }
    >
      {text}
    </button>
  );
}

interface OwnTextProps {
  ctx: PresenceContext;
  line: Line;
  value: string;
  autoFocus: boolean;
  onCommit: (text: string) => void;
}

function OwnText({ ctx, line, value, autoFocus, onCommit }: OwnTextProps) {
  const [tokens, setTokens] = useState<string[]>([]);
  useEffect(() => {
    let cancelled = false;
    GetTemplateTokens(ctx)
      .then((t) => {
        if (!cancelled) setTokens(t ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ctx]);

  return (
    <div className="flex flex-col gap-2">
      <DebouncedTextField
        id={`${ctx}-${line}-own`}
        aria-label="Your own text"
        autoFocus={autoFocus}
        value={value}
        onCommit={onCommit}
        insertable={tokens.map((t) => `{${t}}`)}
        placeholder="Blank goes back to the default"
        className="border-border bg-surface-raised text-text w-full rounded-sm border px-3 py-1.5 text-sm"
      />
      <p className="text-muted text-xs">Click one to add it. Discord shows the real value, and leaves out an empty one.</p>
    </div>
  );
}
