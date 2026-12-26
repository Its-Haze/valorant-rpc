"use client";

import { useEffect, useRef } from "react";
import { Emblem } from "@/components/emblem";
import { spin } from "@/lib/object-motion";

// Letters turn into rank emblems under the pointer, and widen so neighbours never touch.
export function FlipText({ text, offset = 0, intro }: { text: string; offset?: number; intro?: string }) {
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
    const later = (c: HTMLElement, ms: number, run: () => void) => {
      clearTimeout(timers.get(c));
      timers.set(c, setTimeout(run, ms));
    };
    const on = (c: HTMLElement) => {
      clearTimeout(timers.get(c));
      if (c.classList.contains("on")) return;
      const width = c.dataset.w ? Number(c.dataset.w) : c.offsetWidth;
      c.dataset.w = String(width);
      c.style.width = `${c.offsetWidth}px`;
      void c.offsetWidth;
      const cs = getComputedStyle(c);
      c.style.width = `${Math.max(width, parseFloat(cs.getPropertyValue("--flip-room")) * parseFloat(cs.fontSize))}px`;
      c.classList.add("on");
      spin(c.querySelector(".spin-obj"));
    };
    const off = (c: HTMLElement, hold = 520) =>
      later(c, hold, () => {
        c.classList.remove("on");
        c.style.width = `${c.dataset.w}px`;
        later(c, 560, () => {
          c.style.width = "";
          delete c.dataset.w;
        });
      });
    const letter = (e: PointerEvent) => (e.target as Element).closest<HTMLElement>(".flip");
    const over = (e: PointerEvent) => {
      const c = letter(e);
      if (c) on(c);
    };
    const out = (e: PointerEvent) => {
      const c = letter(e);
      if (c) off(c);
    };
    el.addEventListener("pointerover", over);
    el.addEventListener("pointerout", out);
    const hints = [...el.querySelectorAll<HTMLElement>(".flip[data-intro]")].map((c, i) =>
      setTimeout(() => {
        on(c);
        off(c, 1000);
      }, 900 + 110 * i),
    );
    return () => {
      el.removeEventListener("pointerover", over);
      el.removeEventListener("pointerout", out);
      hints.forEach(clearTimeout);
      timers.forEach(clearTimeout);
    };
  }, []);

  const words = text.split(" ");
  const starts = words.map((_, w) => offset + words.slice(0, w).join("").length);
  return (
    <span ref={root} aria-hidden>
      {words.map((word, w) => (
        <span key={w}>
          {w > 0 && " "}
          <span className="flip-word">
            {[...word].map((ch, c) => {
              const i = starts[w] + c;
              return (
                <span key={c} className="flip" data-intro={word === intro || undefined} style={{ "--r": `${((i * 37) % 21) - 10}deg` } as React.CSSProperties}>
                  <span className="flip-ch">{ch}</span>
                  <span className="flip-obj">
                    <Emblem index={i * 4} />
                  </span>
                </span>
              );
            })}
          </span>
        </span>
      ))}
    </span>
  );
}
