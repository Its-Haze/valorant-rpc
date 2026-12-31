import { useEffect, useState } from "react";
import { GetDisplayPreview } from "../../bindings/github.com/its-haze/valorant-rpc/cmd/valorant-rpc-gui/guiservice";
import type { DisplayPreview } from "../../bindings/github.com/its-haze/valorant-rpc/internal/app/models";
import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import type { PresenceContext } from "../lib/presenceContexts";

// What Discord would show for ctx under each of cfgs, in the same order,
// rendered by the code a real send uses. look picks the sample's agent and rank.
export function useDisplayPreviews(ctx: PresenceContext, cfgs: Config[], look = 0): DisplayPreview[] {
  const [previews, setPreviews] = useState<DisplayPreview[]>([]);
  // The callers build fresh drafts each render; comparing their content keeps
  // the effect from running forever.
  const key = JSON.stringify(cfgs);

  useEffect(() => {
    let cancelled = false;
    Promise.all((JSON.parse(key) as Config[]).map((cfg) => GetDisplayPreview(ctx, cfg, look)))
      .then((p) => {
        if (!cancelled) setPreviews(p);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ctx, key, look]);

  return previews;
}
