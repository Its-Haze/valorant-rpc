import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { useDiscordAppName } from "../hooks/useDiscordAppName";
import { useDisplayPreviews } from "../hooks/useDisplayPreviews";
import { usePreloadedImages } from "../hooks/usePreloadedImages";
import type { ConfigPatch } from "../hooks/useSettings";
import { isAutomatic } from "../lib/automatic";
import { withLine } from "../lib/displayPatch";
import type { PresenceContext, Scope } from "../lib/presenceContexts";
import { artSrc } from "../lib/presenceArt";
import { imageSlot, tileConfig } from "../lib/presenceImages";
import { EditableCard } from "./EditableCard";
import { ImageOptions } from "./ImageOptions";
import { LineOptions } from "./LineOptions";

export interface StatusEditorProps {
  cfg: Config;
  /** The situation the card shows. */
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
  const [preview] = useDisplayPreviews(ctx, [shown]);
  const appName = useDiscordAppName(cfg.discord_app_id) ?? "Valorant";

  // Drawn before a menu opens, so its pictures are there from the start.
  const large = useTiles(shown, "large_image", scope, ctx);
  // A match is ranked in the sample, so that is where the rank tile shows an
  // emblem and not the logo it becomes outside of ranked.
  const small = useTiles(shown, "small_image", scope, "in-match");
  usePreloadedImages([...large, ...small]);

  return (
    <EditableCard
      preview={preview}
      appName={appName}
      isAuto={(part) => isAutomatic(shown, scope, part)}
      menu={(part, close) => {
        if (part === "large_image" || part === "small_image") {
          const slot = imageSlot(part, scope);
          return (
            <ImageOptions
              cfg={shown}
              part={part}
              slot={slot}
              images={part === "large_image" ? large : small}
              isAuto={(source) => isAutomatic(tileConfig(shown, slot, source), scope, part)}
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
            onPick={(text) => void applyPatch((c) => withLine(c, scope, part, text))}
            onDone={close}
          />
        );
      }}
    />
  );
}

// The image each choice for part comes to.
function useTiles(cfg: Config, part: "large_image" | "small_image", scope: Scope, ctx: PresenceContext): string[] {
  const slot = imageSlot(part, scope);
  return useDisplayPreviews(
    ctx,
    slot.options.map((option) => tileConfig(cfg, slot, option.source)),
  ).map((preview) => artSrc(preview[part]));
}
