import * as PopoverPrimitive from "@radix-ui/react-popover";
import type { ReactNode, RefObject } from "react";

export interface PopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The button it opens from. Has to take a ref, so a plain element. */
  trigger: ReactNode;
  label: string;
  /** What the panel lines up with, when that isn't the trigger. */
  anchor?: RefObject<HTMLElement | null>;
  children: ReactNode;
}

// A panel that drops down from the thing that was clicked. It scrolls inside
// itself when the window is too small for it.
export function Popover({ open, onOpenChange, trigger, label, anchor, children }: PopoverProps) {
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
      {anchor && <PopoverPrimitive.Anchor virtualRef={anchor as RefObject<HTMLElement>} />}
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          aria-label={label}
          align="start"
          sideOffset={8}
          collisionPadding={12}
          onOpenAutoFocus={(e) => {
            const current = (e.currentTarget as HTMLElement).querySelector<HTMLElement>('[aria-checked="true"]');
            if (!current) return;
            e.preventDefault();
            current.focus({ preventScroll: true });
          }}
          // Closing hands focus back to the trigger. When another popover was
          // opened instead, that would pull focus out of it and close it.
          onCloseAutoFocus={(e) => {
            if (document.activeElement !== document.body) e.preventDefault();
          }}
          className="popover-enter border-border bg-surface text-text z-50 max-h-[var(--radix-popover-content-available-height)] max-w-[var(--radix-popover-content-available-width)] overflow-y-auto rounded-lg border p-3 shadow-xl outline-none"
        >
          {children}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
