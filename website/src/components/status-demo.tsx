"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AgentChip } from "@/components/agent-chip";
import { FlipText } from "@/components/flip-text";
import { GamepadIcon } from "@/components/icons";
import {
  buildPresence,
  defaults,
  ideas,
  largeChoices,
  largePicture,
  matches,
  partNames,
  playerCards,
  renderLine,
  situations,
  smallChoices,
  smallPicture,
  tokensFor,
  type Line,
  type Look,
  type Part,
  type Situation,
} from "@/lib/presence";

const HOLD_SECONDS = 5;

const clock = (total: number) => {
  const h = Math.floor(total / 3600);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${h ? `${h}:` : ""}${two(Math.floor(total / 60) % 60)}:${two(total % 60)}`;
};

// The headline, the art and the status always name the same agent.
export function StatusDemo({ children }: { children: React.ReactNode }) {
  const [index, setIndex] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [situation, setSituation] = useState<Situation>("in-match");
  const [templates, setTemplates] = useState(defaults);
  const [look, setLook] = useState<Look>({ matchImage: "agent", showRank: true });
  const [open, setOpen] = useState<Part | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const held = useRef(0);
  const hovering = useRef(false);

  // The agent only shows in a match, so asking for the next one goes back to it.
  const next = () => {
    held.current = 0;
    setCardIndex((i) => (i + 1) % playerCards.length);
    setSituation("in-match");
    setIndex((i) => (i + 1) % matches.length);
    setElapsed(0);
  };

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setInterval(() => {
      if (document.hidden) return;
      setElapsed((s) => s + 1);
      // Outside a match only the player card changes, so the pointer doesn't hold it.
      const inMatch = situation === "in-match";
      if (still || open || (inMatch && hovering.current)) return;
      held.current += 1;
      if (held.current < HOLD_SECONDS) return;
      held.current = 0;
      setCardIndex((i) => (i + 1) % playerCards.length);
      if (!inMatch) return;
      setIndex((i) => (i + 1) % matches.length);
      setElapsed(0);
    }, 1000);
    return () => clearInterval(t);
  }, [open, situation]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      card.current?.querySelector<HTMLElement>(`[data-part="${open}"]`)?.focus();
      setOpen(null);
    };
    const onPointer = (e: PointerEvent) => {
      if (!card.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const now = matches[index];
  const { details, state, large, small } = buildPresence(templates, situation, now, look, playerCards[cardIndex]);
  const since = (situation === "in-match" ? now.seconds : situations.find((s) => s.value === situation)!.seconds) + elapsed;

  const write = (line: Line, text: string) => setTemplates({ ...templates, [situation]: { ...templates[situation], [line]: text } });

  const part = (name: Part) => ({
    type: "button" as const,
    "data-part": name,
    "aria-expanded": open === name,
    "aria-controls": "part-menu",
    onClick: () => setOpen(open === name ? null : name),
  });

  return (
    <>
      <section className="hero" id="top">
        <h1 className="display">
          <span className="sr-only">Show your friends which agent you&apos;re playing in Valorant</span>
          <span className="rise">
            <FlipText text="Show your friends" intro="friends" />
          </span>
          <span className="rise rise-1">
            <FlipText text="you're playing" offset={15} /> <AgentChip index={index} onNext={next} />
          </span>
        </h1>
        {children}
      </section>

      <section className="stage rise rise-3" aria-label="Try your status" onPointerEnter={() => (hovering.current = true)} onPointerLeave={() => (hovering.current = false)}>
        <div className="stage-art" aria-hidden>
          {matches.map((m, i) => (
            <div key={m.agent} className="scene" data-on={i === index}>
              <Image src={m.splash} alt="" width={1920} height={1080} sizes="(min-width: 1160px) 1120px, 100vw" quality={92} loading={i < 2 ? "eager" : "lazy"} />
              <Image src={m.portrait} alt="" width={2048} height={1860} sizes="(min-width: 1160px) 1145px, 125vw" loading={i < 2 ? "eager" : "lazy"} className="scene-agent" />
            </div>
          ))}
        </div>

        <div className="status" ref={card}>
          <p className="status-head">Playing</p>
          <div className="status-body">
            <div className="status-images">
              <button {...part("large")} aria-label={`Large image: ${large.alt}`} className="part part-large">
                <Image src={large.src} alt="" width={224} height={224} />
              </button>
              <button {...part("small")} aria-label={`${partNames.small}: ${small.alt}`} className="part part-small">
                <Image src={small.src} alt="" width={96} height={96} />
              </button>
            </div>
            <div className="status-text">
              <strong>Valorant</strong>
              <button {...part("details")} aria-label={`${partNames.details}: ${details || "empty"}`} className="part part-line" data-empty={!details}>
                {details || "Empty line"}
              </button>
              <button {...part("state")} aria-label={`${partNames.state}: ${state || "empty"}`} className="part part-line" data-empty={!state}>
                {state || "Empty line"}
              </button>
              <span className="part-timer">
                <GamepadIcon /> {clock(since)}
              </span>
            </div>
          </div>

          <div id="part-menu">
            {open && (
              <div className="menu" data-kind={open === "large" || open === "small" ? "pictures" : "lines"} role="group" aria-label={partNames[open]} key={open}>
                <p>{partNames[open]}</p>
                {open === "large" && (
                  <div>
                    {largeChoices.map((c) => (
                      <button key={c.value} type="button" aria-pressed={look.matchImage === c.value} onClick={() => setLook({ ...look, matchImage: c.value })}>
                        <Image src={largePicture(c.value, now, playerCards[cardIndex]).src} alt="" width={160} height={160} />
                        <span>{c.label}</span>
                      </button>
                    ))}
                  </div>
                )}
                {open === "small" && (
                  <div>
                    {smallChoices.map((c) => (
                      <button key={c.label} type="button" aria-pressed={look.showRank === c.value} onClick={() => setLook({ ...look, showRank: c.value })}>
                        <Image src={smallPicture(c.value).src} alt="" width={160} height={160} />
                        <span>{c.label}</span>
                      </button>
                    ))}
                  </div>
                )}
                {(open === "details" || open === "state") && (
                  <div>
                    {ideas[situation].map((idea) => (
                      <button key={idea} type="button" aria-pressed={templates[situation][open] === idea} onClick={() => write(open, idea)}>
                        <b>{renderLine(idea, tokensFor(situation, now, look)) || "Empty line"}</b>
                        <span>{idea}</span>
                      </button>
                    ))}
                    <label className="menu-own">
                      Or write your own
                      <input
                        value={templates[situation][open]}
                        onChange={(e) => write(open, e.target.value)}
                        placeholder={defaults[situation][open]}
                        maxLength={128}
                        spellCheck={false}
                        autoComplete="off"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="stage-foot">
          <div className="segmented" role="radiogroup" aria-label="Where you are in the game">
            {situations.map((s) => (
              <label key={s.value}>
                <input
                  type="radio"
                  name="situation"
                  value={s.value}
                  checked={situation === s.value}
                  onChange={() => {
                    held.current = 0;
                    setSituation(s.value);
                    setCardIndex((i) => (i + 1) % playerCards.length);
                    setElapsed(0);
                  }}
                />
                <span>{s.label}</span>
              </label>
            ))}
          </div>
        </div>
      </section>
      <p className="stage-note">Click the pictures or the text to change them. The app has the same choices.</p>
    </>
  );
}
