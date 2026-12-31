import { EyeOff, ImagePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CheckImageLink } from "../../bindings/github.com/its-haze/valorant-rpc/cmd/valorant-rpc-gui/guiservice";
import type { Config, ImageChoice } from "../../bindings/github.com/its-haze/valorant-rpc/internal/config/models";
import { hideBroken } from "../lib/brokenImage";
import { artSrc } from "../lib/presenceArt";
import { CUSTOM_IMAGE, HIDDEN_IMAGE, type ImageOption, type ImageSlot } from "../lib/presenceImages";
import { AutoDisc } from "./AutoMark";
import { PART_LABELS } from "./EditableCard";
import { PartMenu } from "./PartMenu";
import { DebouncedTextField } from "./ui";

export interface ImageOptionsProps {
  cfg: Config;
  part: "large_image" | "small_image";
  slot: ImageSlot;
  /** The image each option comes to, in the same order. */
  images: string[];
  /** Whether an option leaves the image to the app. */
  isAuto: (source: string) => boolean;
  onSave: (choice: ImageChoice) => void;
  /** Called once a choice is made. Pasting a link keeps the menu open. */
  onDone: () => void;
}

// The choices for one of the card's images, each drawn as it would look.
export function ImageOptions({ cfg, part, slot, images, isAuto, onSave, onDone }: ImageOptionsProps) {
  const choice = slot.get(cfg);
  const defaultSource = slot.options[0].source;
  // True from picking "Your own" until a link has been accepted.
  const [enteringLink, setEnteringLink] = useState(false);
  const selected = enteringLink ? CUSTOM_IMAGE : choice.source;

  function pick(source: string) {
    if (source === CUSTOM_IMAGE) {
      setEnteringLink(choice.url === "");
      if (choice.url !== "" && choice.source !== CUSTOM_IMAGE) onSave({ ...choice, source });
      return;
    }
    onSave({ ...choice, source });
    onDone();
  }

  return (
    <PartMenu
      label={PART_LABELS[part]}
      width={slot.options.length > 4 ? "w-[33.5rem]" : "w-108"}
      onReset={() => pick(defaultSource)}
      isDefault={selected === defaultSource}
    >
      <div role="radiogroup" aria-label={PART_LABELS[part]} className="flex flex-wrap gap-2">
        {slot.options.map((option, i) => (
          <Tile
            key={option.source}
            option={option}
            image={option.source === CUSTOM_IMAGE ? choice.url : images[i]}
            round={part === "small_image"}
            active={selected === option.source}
            auto={isAuto(option.source)}
            onPick={() => pick(option.source)}
          />
        ))}
      </div>
      {selected === CUSTOM_IMAGE ? (
        <ImageLink
          id={`${part}-link`}
          value={choice.url}
          autoFocus={enteringLink}
          onAccept={(url) => {
            setEnteringLink(false);
            onSave({ source: CUSTOM_IMAGE, url });
          }}
        />
      ) : (
        <p className="text-muted text-xs">{slot.hint}</p>
      )}
    </PartMenu>
  );
}

interface TileProps {
  option: ImageOption;
  image?: string;
  round: boolean;
  active: boolean;
  auto: boolean;
  onPick: () => void;
}

function Tile({ option, image, round, active, auto, onPick }: TileProps) {
  const Icon = option.source === HIDDEN_IMAGE ? EyeOff : ImagePlus;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onPick}
      className="press group flex w-25 flex-col items-center gap-1.5 pt-1"
    >
      <span className="relative">
        <span
          className={
            "grid size-20 place-items-center bg-surface-raised overflow-hidden ring-2 ring-offset-2 ring-offset-[var(--color-surface)] " +
            (round ? "rounded-full " : "rounded-md ") +
            (active ? "ring-accent" : "group-hover:ring-accent-border ring-transparent")
          }
        >
          {image ? (
            <img key={image} src={artSrc(image)} onError={hideBroken} alt="" className="size-full object-cover" />
          ) : (
            <span className="border-border text-muted grid size-full place-items-center rounded-[inherit] border border-dashed">
              <Icon className="size-5" />
            </span>
          )}
        </span>
        {auto && <AutoDisc className={round ? "-right-1 -bottom-1" : "-top-2 -left-2"} />}
      </span>
      <span className={"text-center text-xs leading-tight " + (active ? "text-accent font-medium" : "text-muted")}>
        {option.label}
      </span>
    </button>
  );
}

interface ImageLinkProps {
  id: string;
  value: string;
  autoFocus: boolean;
  onAccept: (url: string) => void;
}

// The link field. A link is only handed on once it's known to be an image, so
// the image already in use stays up until then.
function ImageLink({ id, value, autoFocus, onAccept }: ImageLinkProps) {
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState("");
  const [warning, setWarning] = useState("");
  // Bumped per check, and on unmount, so a slow answer can't beat a newer one.
  const latest = useRef(0);
  useEffect(() => () => void latest.current++, []);
  // The check outlives a render, and settings may change while it runs.
  const accept = useRef(onAccept);
  accept.current = onAccept;

  async function check(text: string) {
    const link = text.trim();
    const run = ++latest.current;
    setProblem("");
    setWarning("");
    setChecking(link !== "");
    if (link === "") return;

    const result = await CheckImageLink(link).catch(() => ({
      problem: "Couldn't check that link, so try again.",
      warning: "",
    }));
    if (run !== latest.current) return;
    setChecking(false);
    setProblem(result.problem);
    setWarning(result.warning);
    if (!result.problem) accept.current(link);
  }

  return (
    <div className="flex flex-col gap-1 pt-1">
      <DebouncedTextField
        id={id}
        value={value}
        autoFocus={autoFocus}
        onCommit={(text) => void check(text)}
        placeholder="https://example.com/my-cat.gif"
        aria-label="Image link"
        aria-invalid={problem !== ""}
        className="border-border bg-surface-raised text-text w-full rounded-sm border px-3 py-1.5 text-sm"
      />
      <span aria-live="polite" className={`text-xs ${problem ? "text-danger" : "text-muted"}`}>
        {checking
          ? "Checking the link…"
          : problem
            ? `${problem} Your current image stays until a link works.`
            : warning || "Paste a link to an image or GIF. Anyone who sees your profile sees it."}
      </span>
    </div>
  );
}
