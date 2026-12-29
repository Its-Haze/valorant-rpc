import { useEffect, useRef, type MutableRefObject } from "react";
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

  // Half a pill can't be edited, so a selection that ends inside one takes all
  // of it.
  useEffect(() => {
    const snap = () => snapToPills(field.current!);
    document.addEventListener("mouseup", snap);
    return () => document.removeEventListener("mouseup", snap);
  }, []);

  // A pill has a fill of its own, so it has to be told when it is selected.
  useEffect(() => {
    const mark = () => {
      const selection = window.getSelection();
      for (const pill of field.current!.querySelectorAll<HTMLElement>("[data-pill]")) {
        pill.toggleAttribute("data-selected", !!selection && !selection.isCollapsed && selection.containsNode(pill, true));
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
      onMouseDown={(e) => {
        const pill = pillOf(e.target as Node);
        if (!pill || e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.focus();
        if (e.detail > 1) window.getSelection()!.selectAllChildren(pill);
        else dragFromPill(e.currentTarget, pill, e.clientX);
      }}
      onCopy={(e) => {
        e.preventDefault();
        e.clipboardData.setData("text/plain", selectedText());
      }}
      onCut={(e) => {
        e.preventDefault();
        e.clipboardData.setData("text/plain", selectedText());
        document.execCommand("delete");
      }}
      onPaste={(e) => {
        e.preventDefault();
        const box = document.createElement("div");
        box.append(...toNodes(e.clipboardData.getData("text/plain").replace(/\s+/g, " "), values));
        document.execCommand("insertHTML", false, box.innerHTML);
      }}
      onDrop={(e) => e.preventDefault()}
      className="border-border bg-surface-raised text-text empty:before:text-muted focus:border-transparent w-full cursor-text rounded-sm border px-3 py-1.5 text-sm leading-6 break-words whitespace-pre-wrap empty:before:content-[attr(data-placeholder)]"
    />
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
  pill.textContent = values[name] ?? pillLabel(name);
}

function pillOf(node: Node | null) {
  return (node instanceof Element ? node : node?.parentElement)?.closest<HTMLElement>("[data-pill]");
}

// The browser won't start a selection on something it can't edit, so one that
// starts on a pill is drawn here: the whole pill, on to where the mouse is.
function dragFromPill(el: HTMLElement, pill: HTMLElement, startX: number) {
  const selection = window.getSelection()!;
  const box = pill.getBoundingClientRect();
  const index = Array.from(el.childNodes).indexOf(pill);
  selection.collapse(el, startX < box.left + box.width / 2 ? index : index + 1);

  const move = (e: MouseEvent) => {
    if (Math.abs(e.clientX - startX) < 3) return;
    const at = document.caretRangeFromPoint(e.clientX, e.clientY);
    if (!at || !el.contains(at.startContainer) || pill.contains(at.startContainer)) {
      selection.setBaseAndExtent(el, index, el, index + 1);
      return;
    }
    const isBefore = at.comparePoint(el, index) >= 0;
    selection.setBaseAndExtent(el, isBefore ? index + 1 : index, at.startContainer, at.startOffset);
  };
  document.addEventListener("mousemove", move);
  document.addEventListener("mouseup", () => document.removeEventListener("mousemove", move), { once: true });
}

function snapToPills(el: HTMLElement) {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !el.contains(selection.anchorNode)) return;
  const range = selection.getRangeAt(0);
  const [first, last] = [pillOf(range.startContainer), pillOf(range.endContainer)];
  if (!first && !last) return;
  if (first) range.setStartBefore(first);
  if (last) range.setEndAfter(last);
  selection.removeAllRanges();
  selection.addRange(range);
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
