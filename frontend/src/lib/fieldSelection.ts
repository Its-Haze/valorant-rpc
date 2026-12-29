// Selecting inside a text field that holds pills. The browser won't start,
// extend or end a selection on something it can't edit, so the field works out
// each position itself: it is a row of steps, each a character or a whole pill.

export interface Point {
  node: Node;
  offset: number;
}

interface Step {
  start: Point;
  end: Point;
  /** The character, or "" for a pill. */
  char: string;
  pill?: HTMLElement;
}

/** A stretch of steps, from the first up to but not including the last. */
export interface Span {
  from: number;
  to: number;
}

export function stepsOf(field: HTMLElement): Step[] {
  const steps: Step[] = [];
  const visit = (node: Node) => {
    if (node instanceof HTMLElement && node.dataset.pill) {
      const parent = node.parentNode!;
      const offset = Array.prototype.indexOf.call(parent.childNodes, node);
      steps.push({ start: { node: parent, offset }, end: { node: parent, offset: offset + 1 }, char: "", pill: node });
    } else if (node.nodeType === Node.TEXT_NODE) {
      let offset = 0;
      // By code point, so an emoji is never cut in half.
      for (const char of node.nodeValue ?? "") {
        steps.push({ start: { node, offset }, end: { node, offset: offset + char.length }, char });
        offset += char.length;
      }
    } else {
      node.childNodes.forEach(visit);
    }
  };
  visit(field);
  return steps;
}

function indexOf(steps: Step[], point: Point): number {
  const range = document.createRange();
  range.setStart(point.node, point.offset);
  const index = steps.findIndex((step) => range.comparePoint(step.end.node, step.end.offset) > 0);
  return index < 0 ? steps.length : index;
}

/** Where the selection starts and ends, or null when it is somewhere else. */
export function selectedSpan(field: HTMLElement): (Span & { anchor: number; focus: number }) | null {
  const selection = window.getSelection();
  if (!selection?.anchorNode || !field.contains(selection.anchorNode) || !field.contains(selection.focusNode)) return null;
  const steps = stepsOf(field);
  const anchor = indexOf(steps, { node: selection.anchorNode, offset: selection.anchorOffset });
  const focus = indexOf(steps, { node: selection.focusNode!, offset: selection.focusOffset });
  return { anchor, focus, from: Math.min(anchor, focus), to: Math.max(anchor, focus) };
}

/** Selects from anchor to focus, or puts the cursor there when they match. */
export function select(field: HTMLElement, anchor: number, focus = anchor) {
  const steps = stepsOf(field);
  const at = (index: number): Point =>
    index > 0 ? steps[index - 1].end : (steps[0]?.start ?? { node: field, offset: 0 });
  const [a, f] = [at(anchor), at(focus)];
  window.getSelection()!.setBaseAndExtent(a.node, a.offset, f.node, f.offset);
}

// What the mouse is on: a whole pill, or a spot between two characters. Past an
// edge of the field it is the nearest one on the nearest line.
function spanAt(steps: Step[], x: number, y: number): Span {
  let best: Span = { from: 0, to: 0 };
  let [bestDown, bestAcross] = [Infinity, Infinity];
  const range = document.createRange();
  steps.forEach((step, i) => {
    let rects: DOMRectList;
    if (step.pill) {
      rects = step.pill.getClientRects();
    } else {
      range.setStart(step.start.node, step.start.offset);
      range.setEnd(step.end.node, step.end.offset);
      rects = range.getClientRects();
    }
    for (const box of rects) {
      // Pills are a little taller than the text, so lines go by their middle.
      const down = Math.round(Math.abs(y - (box.top + box.height / 2)) / 8);
      const across = Math.max(box.left - x, x - box.right, 0);
      if (down > bestDown || (down === bestDown && across >= bestAcross)) continue;
      [bestDown, bestAcross] = [down, across];
      const edge = x < box.left + box.width / 2 ? i : i + 1;
      best = step.pill && across === 0 ? { from: i, to: i + 1 } : { from: edge, to: edge };
    }
  });
  return best;
}

/** Selects with the mouse, from where it was pressed until it is let go. */
export function selectWithMouse(
  field: HTMLElement,
  down: { clientX: number; clientY: number; shiftKey: boolean; detail: number },
  onRelease: (e: MouseEvent) => void,
) {
  const steps = stepsOf(field);
  const pressed = spanAt(steps, down.clientX, down.clientY);
  const before = down.shiftKey ? selectedSpan(field) : null;
  const start = before ? { from: before.anchor, to: before.anchor } : pressed;

  const extend = (to: Span) => {
    if (to.from < start.from) select(field, start.to, to.from);
    else select(field, start.from, Math.max(start.to, to.to));
  };

  if (down.detail > 2) return select(field, 0, steps.length);
  if (down.detail === 2) {
    const word = pressed.from < pressed.to ? pressed : wordAround(steps, pressed.from);
    return select(field, word.from, word.to);
  }
  if (before) extend(pressed);
  else if (pressed.from < pressed.to) {
    // A click on a pill puts the cursor on the side it is nearer to.
    const box = steps[pressed.from].pill!.getBoundingClientRect();
    select(field, down.clientX < box.left + box.width / 2 ? pressed.from : pressed.to);
  } else select(field, pressed.from);

  let dragging = false;
  const stop = () => {
    document.removeEventListener("mousemove", move);
    document.removeEventListener("mouseup", release);
  };
  const release = (e: MouseEvent) => {
    stop();
    onRelease(e);
  };
  const move = (e: MouseEvent) => {
    if (!(e.buttons & 1) || !field.isConnected) return stop();
    dragging ||= Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 3;
    if (dragging) extend(spanAt(stepsOf(field), e.clientX, e.clientY));
  };
  document.addEventListener("mousemove", move);
  document.addEventListener("mouseup", release);
}

const isSpace = (step: Step) => /\s/.test(step.char);

function wordAround(steps: Step[], index: number): Span {
  const inWord = (i: number) => !!steps[i] && !steps[i].pill && !isSpace(steps[i]);
  let [from, to] = [index, index];
  while (inWord(from - 1)) from--;
  while (inWord(to)) to++;
  return { from, to };
}

/** Handles the keys that move the cursor along the line. False when it isn't one. */
export function moveWithKey(field: HTMLElement, key: { key: string; shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean }): boolean {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key.key) || key.altKey || key.metaKey) return false;
  const span = selectedSpan(field);
  if (!span) return false;
  const steps = stepsOf(field);
  let to = span.focus;
  if (key.key === "Home") to = 0;
  else if (key.key === "End") to = steps.length;
  else {
    const way = key.key === "ArrowLeft" ? -1 : 1;
    const next = () => steps[way < 0 ? to - 1 : to];
    if (!key.shiftKey && !key.ctrlKey && span.from < span.to) to = way < 0 ? span.from : span.to;
    else if (key.ctrlKey) {
      while (next() && isSpace(next())) to += way;
      if (next()?.pill) to += way;
      else while (next() && !next().pill && !isSpace(next())) to += way;
    } else if (next()) to += way;
  }
  select(field, key.shiftKey ? span.anchor : to, to);
  return true;
}

/**
 * What to take out along with span so no dot is left dangling, and what goes in
 * its place. Null when there is no dot to tidy up.
 */
export function tidyRemoval(chars: string[], span: Span): (Span & { join: string }) | null {
  const isGap = (char: string | undefined) => char !== undefined && /^[\s·]$/.test(char);
  let { from, to } = span;
  // Removing just a dot is on purpose.
  if (chars.slice(from, to).every(isGap)) return null;
  while (isGap(chars[from - 1])) from--;
  while (isGap(chars[to])) to++;
  let [head, tail] = [from, to];
  while (isGap(chars[head])) head++;
  while (isGap(chars[tail - 1])) tail--;
  const dotBefore = chars.slice(from, head).includes("·");
  const dotAfter = chars.slice(tail, to).includes("·");
  if (!dotBefore && !dotAfter) return null;
  if (from === 0 || to === chars.length) return { from, to, join: "" };
  return dotBefore && dotAfter ? { from, to, join: " · " } : null;
}
