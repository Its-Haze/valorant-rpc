import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { useDiscordAppName } from "../hooks/useDiscordAppName";
import { useDisplayPreviews } from "../hooks/useDisplayPreviews";
import type { ConfigPatch } from "../hooks/useSettings";
import { withLine } from "../lib/displayPatch";
import type { PresenceContext, Scope } from "../lib/presenceContexts";
import { imageSlot } from "../lib/presenceImages";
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

  return (
    <EditableCard
      preview={preview}
      appName={appName}
      menu={(part, close) => {
        if (part === "large_image" || part === "small_image") {
          const slot = imageSlot(part, scope);
          return (
            <ImageOptions
              cfg={shown}
              part={part}
              slot={slot}
              ctx={ctx}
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
