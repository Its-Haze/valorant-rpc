"use client";

import { useEffect, useRef } from "react";

type Variant = "up" | "tilt" | "pop" | "slide" | "scale";

// Content renders visible on the server; only items still below the fold get hidden and revealed.
function useReveal<T extends HTMLElement>(delay: number) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.state = "hidden";
    let timer: ReturnType<typeof setTimeout>;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        timer = setTimeout(() => (el.dataset.state = "shown"), delay);
        io.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, [delay]);
  return ref;
}

export function Reveal({
  children,
  className = "",
  delay = 0,
  variant = "up",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: Variant;
}) {
  const ref = useReveal<HTMLDivElement>(delay);
  return (
    <div ref={ref} className={`reveal ${className}`} data-reveal={variant}>
      {children}
    </div>
  );
}

// A heading whose words rise into place one after another.
export function RevealWords({ text, className = "" }: { text: string; className?: string }) {
  const ref = useReveal<HTMLHeadingElement>(0);
  const words = text.split(" ");
  return (
    <h2 ref={ref} className={`reveal-words ${className}`} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden>
          <span className="reveal-word" style={{ "--i": i } as React.CSSProperties}>
            {w}
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </h2>
  );
}
