"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef } from "react";
import { register } from "@/lib/object-motion";
import { rankEmblems } from "@/lib/presence";

const sources = rankEmblems.map((src) => getImageProps({ src, alt: "", width: 64, height: 64 }).props.src);

// A rank emblem with darker copies behind it, so it shows thickness when it turns.
export function Emblem({ index, className = "" }: { index: number; className?: string }) {
  const root = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  useEffect(() => (root.current && inner.current ? register(root.current, inner.current) : undefined), []);
  const src = sources[index % sources.length];
  return (
    <span ref={root} className={`spin-obj ${className}`} aria-hidden>
      <span ref={inner} className="spin-inner">
        {/* eslint-disable @next/next/no-img-element -- already the optimized address, and one is enough for every copy */}
        {[4, 3, 2, 1].map((i) => (
          <img key={i} src={src} alt="" fetchPriority="low" className="spin-edge" style={{ "--i": i } as React.CSSProperties} />
        ))}
        <img src={src} alt="" fetchPriority="low" />
        {/* eslint-enable @next/next/no-img-element */}
      </span>
    </span>
  );
}
