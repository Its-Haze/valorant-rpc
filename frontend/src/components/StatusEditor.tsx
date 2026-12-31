import { useRef, useState } from "react";
import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { useCardPreview } from "../hooks/useCardPreview";
import { useCardStep } from "../hooks/useCardStep";
import { useDiscordAppName } from "../hooks/useDiscordAppName";
import { useDisplayPreviews } from "../hooks/useDisplayPreviews";
import { usePreloadedImages } from "../hooks/usePreloadedImages";
import type { ConfigPatch } from "../hooks/useSettings";
import { lineText, withLine, type Line } from "../lib/displayPatch";
import type { PresenceContext, Scope } from "../lib/presenceContexts";
import { artSrc } from "../lib/presenceArt";
import { imageSlot, tileConfig } from "../lib/presenceImages";
import { EditableCard, type CardPart } from "./EditableCard";
import { ImageOptions } from "./ImageOptions";
import { LineOptions } from "./LineOptions";

const LINES: Line[] = ["details", "state"];

export interface StatusEditorProps {
  cfg: Config;
  /** The situation the card gives an example of. */
  ctx: PresenceContext;
  /** What a change applies to. */
  scope: Scope;
  applyPatch: (patch: ConfigPatch) => Promise<void>;
}

// The status in one situation. The card is the menu: click a part of it and its
// options drop down from it.
export function StatusEditor({ cfg, ctx, scope, applyPatch }: StatusEditorProps) {
  // Everywhere is drawn without the changes made for single situations.
  const shown = scope === "everywhere" ? { ...cfg, per_situation: false } : cfg;
  const card = useCardPreview(ctx, scope, cfg, shown);
  const [open, setOpen] = useState<CardPart | null>(null);
  // An open editor saves what was typed as it closes, which can come after a
  // reset on the card and would undo it.
  const wasReset = useRef<Line | null>(null);
  const { box, step } = useCardStep(card, open !== null);
  // The menus show the same agent and rank as the card.
  const look = card?.previews[step % card.previews.length].look ?? 0;
  const appName = useDiscordAppName(cfg.discord_app_id) ?? "Valorant";

  // Drawn before a menu opens, so its pictures are there from the start.
  const large = useTiles(shown, "large_image", scope, ctx, look);
  // A match is ranked in the sample, so that is where the rank tile shows an
  // emblem and not the logo it becomes outside of ranked.
  const small = useTiles(shown, "small_image", scope, "in-match", look);
  usePreloadedImages([...large, ...small]);

  return (
    <EditableCard
      card={card}
      step={step}
      box={box}
      open={open}
      onOpenChange={(part) => {
        if (part) wasReset.current = null;
        setOpen(part);
      }}
      appName={appName}
      ownLines={LINES.filter((line) => lineText(cfg, scope, line) !== "")}
      onResetLine={(line) => {
        wasReset.current = line;
        void applyPatch((c) => withLine(c, scope, line, ""));
      }}
      menu={(part, close) => {
        if (part === "large_image" || part === "small_image") {
          const slot = imageSlot(part, scope);
          return (
            <ImageOptions
              cfg={shown}
              part={part}
              slot={slot}
              images={part === "large_image" ? large : small}
              onSave={(choice) => void applyPatch((c) => slot.set(c, choice))}
              onDone={close}
            />
          );
        }
        return (
          <LineOptions
            cfg={shown}
            ctx={ctx}
            scope={scope}
            line={part}
            live={card?.source === "live"}
            look={look}
            onPick={(text) => {
              if (wasReset.current !== part) void applyPatch((c) => withLine(c, scope, part, text));
            }}
            onDone={close}
          />
        );
      }}
    />
  );
}

// The image each choice for part comes to.
function useTiles(cfg: Config, part: "large_image" | "small_image", scope: Scope, ctx: PresenceContext, look: number): string[] {
  const slot = imageSlot(part, scope);
  return useDisplayPreviews(
    ctx,
    slot.options.map((option) => tileConfig(cfg, slot, option.source)),
    look,
  ).map((preview) => artSrc(preview[part]));
}
