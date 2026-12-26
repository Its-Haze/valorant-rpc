"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef } from "react";
import { matches } from "@/lib/presence";

const MOVE = { duration: 640, easing: "cubic-bezier(0.5, 0, 0.2, 1)" };
const LEAVE = { duration: 240, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" as const };
const ARRIVE = { duration: 340, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)", fill: "backwards" as const };

// Pairs letters both names share and keeps their order, so moving letters never cross.
function match(from: string[], to: string[]) {
  const best = Array.from({ length: from.length + 1 }, () => new Array<number>(to.length + 1).fill(0));
  for (let i = from.length - 1; i >= 0; i--)
    for (let j = to.length - 1; j >= 0; j--) best[i][j] = from[i] === to[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const pairs = new Array<number>(to.length).fill(-1);
  for (let i = 0, j = 0; i < from.length && j < to.length; ) {
    if (from[i] === to[j]) pairs[j++] = i++;
    else if (best[i + 1][j] >= best[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

// The agent in the headline. Letters both names share glide to their new spot, the rest fade around them.
export function AgentChip({ index, onNext }: { index: number; onNext: () => void }) {
  const chip = useRef<HTMLButtonElement>(null);
  const item = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);

  // Measuring also follows the late web-font swap.
  useLayoutEffect(() => {
    const c = chip.current;
    const inner = item.current;
    if (!c || !inner || !text.current) return;
    const fit = () => {
      const cs = getComputedStyle(c);
      c.style.width = `${inner.offsetWidth + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(text.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = chip.current;
    const inner = item.current;
    const t = text.current;
    if (!c || !inner || !t || shown.current === index) return;
    shown.current = index;

    const name = [...matches[index].agent];
    const old = ([...t.children] as HTMLElement[])
      .filter((el) => !el.classList.contains("chip-ghost"))
      .map((el) => ({ el, ch: el.textContent ?? "", x: el.offsetLeft }));
    const before = c.offsetWidth;
    const fresh = name.map((ch) => {
      const s = document.createElement("span");
      s.textContent = ch;
      return s;
    });
    const pairs = match(
      old.map((o) => o.ch),
      name,
    );
    t.replaceChildren(...fresh);
    const cs = getComputedStyle(c);
    const after = inner.offsetWidth + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    c.style.width = `${after}px`;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    c.animate([{ width: `${before}px` }, { width: `${after}px` }], MOVE);
    old.forEach((o, j) => {
      if (pairs.includes(j) || o.ch === " ") return;
      o.el.className = "chip-ghost";
      o.el.style.left = `${o.x}px`;
      t.append(o.el);
      const gone = () => o.el.remove();
      o.el.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(0.85)" }], LEAVE).finished.then(gone, gone);
    });
    fresh.forEach((s, i) => {
      const j = pairs[i];
      if (j >= 0) s.animate([{ transform: `translateX(${old[j].x - s.offsetLeft}px)` }, { transform: "none" }], MOVE);
      else if (s.textContent !== " ")
        s.animate([{ opacity: 0, transform: "scale(0.85)" }, { opacity: 1, transform: "none" }], { ...ARRIVE, delay: 300 + i * 14 });
    });
  }, [index]);

  return (
    <button ref={chip} type="button" className="chip" onClick={onNext} aria-label="Show the next agent">
      <span ref={item} className="chip-item" aria-hidden>
        <span className="chip-pictures">
          {matches.map((m, i) => (
            <Image key={m.agent} src={m.icon} alt="" width={96} height={96} loading="eager" data-on={i === index} />
          ))}
        </span>
        <span ref={text} className="chip-text">
          {/* Script owns these letters after the first render. */}
          {[...matches[0].agent].map((ch, k) => (
            <span key={k}>{ch}</span>
          ))}
        </span>
      </span>
    </button>
  );
}
