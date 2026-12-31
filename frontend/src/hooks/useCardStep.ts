import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { samePreview } from "../lib/cardSource";
import type { CardPreview } from "./useCardPreview";

/** How long an example stays on one status. */
const STEP_MS = 4000;

// Which of card's previews is up. An example moves on by itself, but only while
// someone can see it, and never under the pointer or while hold is set. box is
// the element the card is drawn in.
export function useCardStep(card: CardPreview | undefined, hold: boolean) {
  const box = useRef<HTMLDivElement>(null);
  // Not the same agent first on every visit.
  const [step, setStep] = useState(() => Math.floor(Math.random() * 1000));
  // Minimized and hidden to the tray both count as hidden.
  const visible = useSyncExternalStore(watchVisibility, () => document.visibilityState === "visible");
  const moves = card?.previews.some((p) => !samePreview(p, card.previews[0])) ?? false;
  const running = moves && visible && !hold;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const el = box.current;
      if (!el || el.matches(":hover")) return;
      // The next pictures are in the card already, so wait until they're in.
      if ([...el.querySelectorAll("img")].every((img) => img.complete)) setStep((s) => s + 1);
    }, STEP_MS);
    return () => clearInterval(id);
  }, [running]);

  return { box, step };
}

function watchVisibility(onChange: () => void): () => void {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}
