import type { Config } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { lineText } from "./displayPatch";
import type { Scope } from "./presenceContexts";
import { AUTO_IMAGE, imageSlot, SAME_IMAGE } from "./presenceImages";

/** The parts of the card, in the names the preview uses. */
export type CardPart = "large_image" | "small_image" | "details" | "state";

/** Whether the app fills part in, rather than showing something the user picked. */
export function isAutomatic(cfg: Config, scope: Scope, part: CardPart): boolean {
  if (part === "details" || part === "state") {
    return (lineText(cfg, scope, part) || lineText(cfg, "everywhere", part)) === "";
  }
  const { source } = imageSlot(part, scope).get(cfg);
  return (source === SAME_IMAGE ? cfg.everywhere.image.source : source) === AUTO_IMAGE;
}
