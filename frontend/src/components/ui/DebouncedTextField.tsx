import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";

export interface DebouncedTextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "onCommit"
> {
  value: string;
  onCommit: (value: string) => void;
  delayMs?: number;
  /** Snippets offered as buttons under the field, added where the cursor is. */
  insertable?: string[];
}

// A text input that only calls onCommit after typing pauses for delayMs, so
// a disk-writing/IPC-calling commit doesn't fire on every keystroke.
export function DebouncedTextField({
  value,
  onCommit,
  delayMs = 400,
  insertable,
  ...inputProps
}: DebouncedTextFieldProps) {
  const [draft, setDraft] = useState(value);
  // Tracks the last value that is saved, so the round-tripped echo of our
  // own write doesn't clobber whatever the user has typed since.
  const lastSent = useRef(value);
  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value;
      setDraft(value);
    }
  }, [value]);

  const debounced = useDebouncedValue(draft, delayMs);
  useEffect(() => {
    // A value that came from outside is already saved.
    if (debounced === lastSent.current) return;
    lastSent.current = debounced;
    onCommit(debounced);
    // onCommit is expected to be stable enough per render; only the debounced
  }, [debounced]);

  // Read from the unmount cleanup, which runs once and would otherwise close
  // over the first render's values.
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;

  // Navigating away unmounts this field and clears the pending debounce with
  // it, so an edit made in the last delayMs would vanish unsaved.
  useEffect(() => {
    return () => {
      if (draftRef.current !== lastSent.current) {
        lastSent.current = draftRef.current;
        onCommitRef.current(draftRef.current);
      }
    };
  }, []);

  const input = useRef<HTMLInputElement>(null);
  function insert(snippet: string) {
    const el = input.current;
    const from = el?.selectionStart ?? draft.length;
    const to = el?.selectionEnd ?? from;
    setDraft(draft.slice(0, from) + snippet + draft.slice(to));
    // React moves the cursor to the end once the new value is drawn.
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(from + snippet.length, from + snippet.length);
    });
  }

  const field = (
    <input
      ref={input}
      {...inputProps}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
    />
  );
  if (!insertable) return field;
  return (
    <>
      {field}
      <div className="flex flex-wrap gap-1.5">
        {insertable.map((snippet) => (
          <button
            key={snippet}
            type="button"
            onClick={() => insert(snippet)}
            className="press border-border text-muted hover:border-accent-border hover:text-text rounded-sm border px-1.5 py-0.5 font-mono text-xs"
          >
            {snippet}
          </button>
        ))}
      </div>
    </>
  );
}
