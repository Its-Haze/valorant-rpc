"use client";

import Image from "next/image";
import { useState } from "react";
import { Reveal } from "@/components/reveal";

function Card({ tint, wide, title, text, children, delay = 0 }: { tint: string; wide?: boolean; title: string; text: string; children: React.ReactNode; delay?: number }) {
  return (
    <Reveal variant="tilt" delay={delay} className={wide ? "bento-wide" : "bento-narrow"}>
      <article className="bento-card" data-tint={tint}>
        <div className="bento-live">{children}</div>
        <h3>{title}</h3>
        <p>{text}</p>
      </article>
    </Reveal>
  );
}

// Two real screenshots of one match, from the README.
function Compare() {
  const [on, setOn] = useState(true);
  return (
    <div className="compare">
      <div className="compare-shots">
        <Image src="/suite/before.png" alt="Valorant's own status, with the game's logo" width={478} height={165} unoptimized data-on={!on} aria-hidden={on} />
        <Image src="/suite/after.png" alt="The same match with Valorant RPC, showing Phoenix and a rank emblem" width={470} height={163} unoptimized data-on={on} aria-hidden={!on} />
      </div>
      <label className="switch">
        <input type="checkbox" role="switch" checked={on} onChange={(e) => setOn(e.target.checked)} />
        <span aria-hidden />
        Valorant RPC
      </label>
    </div>
  );
}

function Updates() {
  return (
    <div className="toast panel">
      <Image src="/art/mark.png" alt="" width={52} height={52} />
      <span>
        <b>A new version is ready</b>
        It gets checked before it installs.
      </span>
    </div>
  );
}

export function Features() {
  return (
    <div className="bento">
      <Card tint="red" wide title="Your agent instead of a logo" text="The same match, with and without the app.">
        <Compare />
      </Card>
      <Card tint="teal" delay={90} title="Updates itself" text="You get a notification and install it from the app.">
        <Updates />
      </Card>
    </div>
  );
}
