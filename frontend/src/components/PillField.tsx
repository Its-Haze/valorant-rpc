import { useEffect, useRef, type MutableRefObject } from "react";
import { X } from "lucide-react";
import { moveWithKey, select, selectWithMouse, selectedSpan, stepsOf, tidyRemoval } from "../lib/fieldSelection";
import { pillLabel, splitText } from "../lib/textPills";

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
  /** What each pill stands for right now, by token name. */
  values: Record<string, string>;
  handle: MutableRefObject<PillFieldHandle | null>;
  label: string;
  placeholder: string;
}

const COMMIT_DELAY_MS = 400;

// A one-line text field where a {token} shows as what it stands for right now.
// An <input> can't hold one, so this is an editable element whose content React
// leaves alone.
export function PillField({ initial, onChange, onCommit, values, handle, label, placeholder }: PillFieldProps) {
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
    el.replaceChildren(...toNodes(initial, values));
    placeCaretAtEnd(el);
    return () => save(readText(el));
    // Only the first text is taken.
  }, []);

  // The values load after the text is drawn.
  useEffect(() => {
    for (const pill of field.current!.querySelectorAll<HTMLElement>("[data-pill]")) fill(pill, values);
  }, [values]);

  // A pill has a fill of its own, so it has to be told when it is selected.
  useEffect(() => {
    const mark = () => {
      const selection = window.getSelection();
      for (const pill of field.current!.querySelectorAll<HTMLElement>("[data-pill]")) {
        pill.toggleAttribute("data-selected", !!selection && !selection.isCollapsed && selection.containsNode(pill));
      }
    };
    document.addEventListener("selectionchange", mark);
    return () => document.removeEventListener("selectionchange", mark);
  }, []);

  function changed() {
    const el = field.current!;
    pillTypedTokens(el, values);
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
      const lead = readText(before.cloneContents());
      // Two values in a row need more than a space to be told apart.
      const gap = /\}\s*$/.test(lead) ? " · " : " ";
      insertPill(
        name,
        values,
        lead.trim() === "" ? "" : /\s$/.test(lead) ? gap.trimStart() : gap,
        /^\w/.test(readText(after.cloneContents())) ? " " : "",
      );
    },
  };

  return (
    <div className="relative">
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
          if (e.key === "Enter" || moveWithKey(e.currentTarget, e)) e.preventDefault();
          if ((e.key !== "Backspace" && e.key !== "Delete") || e.ctrlKey || e.altKey || e.metaKey) return;
          const span = selectedSpan(e.currentTarget);
          if (!span) return;
          if (span.from === span.to) {
            // One character is the browser's to delete, a pill is not.
            const next = e.key === "Backspace" ? span.from - 1 : span.from;
            if (!stepsOf(e.currentTarget)[next]?.pill) return;
            select(e.currentTarget, next, next + 1);
          }
          e.preventDefault();
          removeSelected(e.currentTarget);
        }}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          const el = e.currentTarget;
          el.focus();
          // A pill's x works on release, so a drag can still start there.
          const x = (e.target as Element).closest("[data-remove]");
          const down = { clientX: e.clientX, clientY: e.clientY, shiftKey: e.shiftKey && !x, detail: x ? 1 : e.detail };
          selectWithMouse(el, down, (up) => {
            if (!x || !el.contains(x) || !x.contains(up.target as Node)) return;
            const index = stepsOf(el).findIndex((step) => step.pill?.contains(x));
            select(el, index, index + 1);
            removeSelected(el);
          });
        }}
        onCopy={(e) => {
          e.preventDefault();
          e.clipboardData.setData("text/plain", selectedText());
        }}
        onCut={(e) => {
          e.preventDefault();
          e.clipboardData.setData("text/plain", selectedText());
          removeSelected(e.currentTarget);
        }}
        onPaste={(e) => {
          e.preventDefault();
          const box = document.createElement("div");
          box.append(...toNodes(e.clipboardData.getData("text/plain").replace(/\s+/g, " "), values));
          document.execCommand("insertHTML", false, box.innerHTML);
        }}
        onDrop={(e) => e.preventDefault()}
        className="peer border-border bg-surface-raised text-text empty:before:text-muted focus:border-transparent w-full cursor-text rounded-sm border py-1.5 pr-9 pl-3 text-sm leading-6 break-words whitespace-pre-wrap empty:before:content-[attr(data-placeholder)]"
      />
      <button
        type="button"
        title="Clear"
        aria-label="Clear the text"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          const el = field.current!;
          el.focus();
          select(el, 0, stepsOf(el).length);
          document.execCommand("delete");
        }}
        className="text-muted hover:bg-border hover:text-text absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-sm peer-empty:hidden"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}

type Values = Record<string, string>;

function pillElement(name: string, values: Values): HTMLElement {
  const pill = document.createElement("span");
  pill.contentEditable = "false";
  pill.dataset.pill = name;
  pill.className = "live-value"; // styles.css
  fill(pill, values);
  return pill;
}

function fill(pill: HTMLElement, values: Values) {
  const name = pill.dataset.pill!;
  pill.title = pillLabel(name);
  const remove = document.createElement("span");
  remove.dataset.remove = "";
  remove.title = `Remove the ${pillLabel(name).toLowerCase()}`;
  pill.replaceChildren(values[name] ?? pillLabel(name), remove);
}

// Deletes what is selected, along with a dot it would leave dangling.
function removeSelected(el: HTMLElement) {
  const span = selectedSpan(el);
  if (!span) return;
  const tidy = tidyRemoval(stepsOf(el).map((step) => step.char), span);
  if (tidy) select(el, tidy.from, tidy.to);
  if (tidy?.join) document.execCommand("insertText", false, tidy.join);
  else document.execCommand("delete");
}

// The selected text with its pills as {token}s, so pasting brings them back.
function selectedText(): string {
  const selection = window.getSelection();
  return selection?.rangeCount ? readText(selection.getRangeAt(0).cloneContents()) : "";
}

function toNodes(text: string, values: Values): Node[] {
  return splitText(text).map((piece) =>
    "pill" in piece ? pillElement(piece.pill, values) : document.createTextNode(piece.text),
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
function insertPill(name: string, values: Values, before = "", after = "") {
  const pill = pillElement(name, values);
  pill.dataset.added = "";
  document.execCommand("insertHTML", false, before + pill.outerHTML + after);
  // The browser leaves the cursor in front of what it can't edit.
  const added = document.querySelector<HTMLElement>("[data-added]");
  if (!added) return;
  delete added.dataset.added;
  const caret = document.createRange();
  caret.setStartAfter(added);
  window.getSelection()!.removeAllRanges();
  window.getSelection()!.addRange(caret);
}

// Turns a {token} typed by hand into its pill.
function pillTypedTokens(el: HTMLElement, values: Values) {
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
      insertPill(piece.pill, values);
      return;
    }
  }
}
