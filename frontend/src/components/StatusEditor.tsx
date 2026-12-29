import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { useDefaultConfig } from "../hooks/useDefaultConfig";
import { useDiscordAppName } from "../hooks/useDiscordAppName";
import { useDisplayPreviews } from "../hooks/useDisplayPreviews";
import type { ConfigPatch } from "../hooks/useSettings";
import { withLine } from "../lib/displayPatch";
import type { PresenceContext } from "../lib/presenceContexts";
import { imageSlot } from "../lib/presenceImages";
import { EditableCard } from "./EditableCard";
import { ImageOptions } from "./ImageOptions";
import { LineOptions } from "./LineOptions";

export interface StatusEditorProps {
  cfg: Config;
  ctx: PresenceContext;
  applyPatch: (patch: ConfigPatch) => Promise<void>;
}

// One situation's status. The card is the menu: click a part of it and its
// options drop down from it.
export function StatusEditor({ cfg, ctx, applyPatch }: StatusEditorProps) {
  const [preview] = useDisplayPreviews(ctx, [cfg]);
  const defaults = useDefaultConfig();
  const appName = useDiscordAppName(cfg.discord_app_id) ?? "Valorant";

  return (
    <EditableCard
      preview={preview}
      appName={appName}
      menu={(part, close) => {
        if (part === "large_image" || part === "small_image") {
          const slot = imageSlot(part, ctx);
          return (
            <ImageOptions
              cfg={cfg}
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
            cfg={cfg}
            ctx={ctx}
            line={part}
            defaultValue={defaults?.presence.templates?.[ctx]?.[part]}
            onPick={(text) => void applyPatch((c) => withLine(c, ctx, part, text))}
            onDone={close}
          />
        );
      }}
    />
  );
}
