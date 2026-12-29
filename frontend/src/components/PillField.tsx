import { useEffect, useRef, type MutableRefObject } from "react";
import { pillLabel, splitText } from "../lib/textPills";

const PILL_CLASS =
  "bg-accent-bg-strong text-accent mx-px inline-block rounded-sm px-1.5 text-xs leading-5 font-medium select-none";

/** The look of a pill, for showing one outside the field. */
export function Pill({ name }: { name: string }) {
  return <span className={PILL_CLASS}>{pillLabel(name)}</span>;
}

export interface PillFieldHandle {
  /** Adds a pill where the cursor is. */
  insert: (name: string) => void;
}

export interface PillFieldProps {
  /** The text to start from. Later changes are ignored: the field owns it. */
  initial: string;
  /** Called on every edit. */
  onChange: (text: string) => void;
  /** Called once typing pauses, and with anything unsaved as it closes. */
  onCommit: (text: string) => void;
  handle: MutableRefObject<PillFieldHandle | null>;
  label: string;
  placeholder: string;
}

const COMMIT_DELAY_MS = 400;

// A one-line text field where a {token} shows as a pill with a readable name.
// An <input> can't hold one, so this is an editable element whose content React
// leaves alone.
export function PillField({ initial, onChange, onCommit, handle, label, placeholder }: PillFieldProps) {
  const field = useRef<HTMLDivElement>(null);
  const saved = useRef(initial);
  const timer = useRef(0);
  const commit = useRef(onCommit);
  commit.current = onCommit;

  function save(text: string) {
    window.clearTimeout(timer.current);
    if (text === saved.current) return;
    saved.current = text;
    commit.current(text);
  }

  useEffect(() => {
    const el = field.current!;
    el.replaceChildren(...toNodes(initial));
    placeCaretAtEnd(el);
    return () => save(readText(el));
    // Only the first text is taken.
  }, []);

  function changed() {
    const el = field.current!;
    pillTypedTokens(el);
    const text = readText(el);
    // Clearing the field leaves a line break behind, which hides the placeholder.
    if (text === "") el.replaceChildren();
    onChange(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => save(text), COMMIT_DELAY_MS);
  }

  handle.current = {
    insert(name) {
      const el = field.current!;
      const selection = window.getSelection()!;
      if (!el.contains(selection.anchorNode)) placeCaretAtEnd(el);
      const at = selection.getRangeAt(0);
      const before = document.createRange();
      before.setStart(el, 0);
      before.setEnd(at.startContainer, at.startOffset);
      const after = document.createRange();
      after.selectNodeContents(el);
      after.setStart(at.endContainer, at.endOffset);
      insertPill(name, /\S$/.test(readText(before.cloneContents())), /^\w/.test(readText(after.cloneContents())));
    },
  };

  return (
    <div
      ref={field}
      role="textbox"
      aria-label={label}
      aria-placeholder={placeholder}
      data-placeholder={placeholder}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onInput={changed}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.preventDefault();
      }}
      onPaste={(e) => {
        e.preventDefault();
        document.execCommand("insertText", false, e.clipboardData.getData("text/plain").replace(/\s+/g, " "));
      }}
      onDrop={(e) => e.preventDefault()}
      className="border-border bg-surface-raised text-text empty:before:text-muted w-full cursor-text rounded-sm border px-3 py-1.5 text-sm leading-6 break-words whitespace-pre-wrap empty:before:content-[attr(data-placeholder)]"
    />
  );
}

function pillElement(name: string): HTMLElement {
  const pill = document.createElement("span");
  pill.contentEditable = "false";
  pill.dataset.pill = name;
  pill.className = PILL_CLASS;
  pill.textContent = pillLabel(name);
  return pill;
}

function toNodes(text: string): Node[] {
  return splitText(text).map((piece) =>
    "pill" in piece ? pillElement(piece.pill) : document.createTextNode(piece.text),
  );
}

function readText(node: Node): string {
  if (node instanceof HTMLElement && node.dataset.pill) return `{${node.dataset.pill}}`;
  if (node.nodeType === Node.TEXT_NODE) return (node.nodeValue ?? "").replace(/\u00a0/g, " ");
  return Array.from(node.childNodes, readText).join("");
}

function placeCaretAtEnd(el: HTMLElement) {
  el.focus();
  window.getSelection()!.selectAllChildren(el);
  window.getSelection()!.collapseToEnd();
}

// Goes through the browser's own editing command, so Ctrl+Z still works.
function insertPill(name: string, spaceBefore = false, spaceAfter = false) {
  const pill = pillElement(name);
  pill.dataset.added = "";
  document.execCommand("insertHTML", false, (spaceBefore ? " " : "") + pill.outerHTML + (spaceAfter ? " " : ""));
  // The browser leaves the cursor in front of what it can't edit.
  const added = document.querySelector<HTMLElement>("[data-added]");
  if (!added) return;
  delete added.dataset.added;
  const after = document.createRange();
  after.setStartAfter(added);
  window.getSelection()!.removeAllRanges();
  window.getSelection()!.addRange(after);
}

// Turns a {token} typed by hand into its pill.
function pillTypedTokens(el: HTMLElement) {
  for (const node of el.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    let offset = 0;
    for (const piece of splitText(node.nodeValue ?? "")) {
      if ("text" in piece) {
        offset += piece.text.length;
        continue;
      }
      const range = document.createRange();
      range.setStart(node, offset);
      range.setEnd(node, offset + piece.pill.length + 2);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      // Editing fires another input event, which picks up the next one.
      insertPill(piece.pill);
      return;
    }
  }
}
