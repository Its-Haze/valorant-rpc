import { useEffect, useState } from "react";
import {
  GetDisplayPreview,
  GetLivePreview,
} from "../../bindings/github.com/its-haze/valorant-rpc/cmd/valorant-rpc-gui/guiservice";
import type { DisplayPreview } from "../../bindings/github.com/its-haze/valorant-rpc/internal/app/models";
import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { cardSource, samePreview, type CardSource } from "../lib/cardSource";
import type { PresenceContext, Scope } from "../lib/presenceContexts";
import { useStatus } from "./useStatus";

export interface CardPreview {
  preview: DisplayPreview;
  source: CardSource;
}

// What the status card shows for scope: the user's own status when that is what
// is on Discord now, or else an example of ctx. The two arrive together, so an
// example is never up without saying that it is one.
export function useCardPreview(ctx: PresenceContext, scope: Scope, cfg: Config, shown: Config): CardPreview | undefined {
  const status = useStatus();
  const [card, setCard] = useState<CardPreview>();
  const source = cardSource(status, scope);
  const seq = status?.state_seq ?? 0;
  const key = JSON.stringify([shown, cfg]);

  useEffect(() => {
    let cancelled = false;
    const [shown, cfg] = JSON.parse(key) as [Config, Config];

    async function render(): Promise<CardPreview> {
      if (source !== "live") return { preview: await GetDisplayPreview(ctx, shown), source };
      try {
        const [preview, real] = await Promise.all([GetLivePreview(shown), GetLivePreview(cfg)]);
        if (samePreview(preview, real)) return { preview, source };
        // A single situation has its own setup, and that is what friends see.
        return { preview: await GetDisplayPreview(ctx, shown), source: "elsewhere" };
      } catch {
        // The status went away in the meantime.
        return { preview: await GetDisplayPreview(ctx, shown), source: "offline" };
      }
    }

    render()
      .then((next) => {
        if (!cancelled) setCard(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ctx, source, seq, key]);

  return card;
}
