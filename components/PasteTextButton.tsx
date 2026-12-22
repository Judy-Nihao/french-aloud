"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ClipboardPaste } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  pasteLabel,
  readPastedText,
  type PasteLabelState,
} from "@/lib/clipboard-paste";

const noSubscribe = () => () => {};
const canReadClipboard = () =>
  typeof navigator.clipboard?.readText === "function";

/**
 * Pastes the clipboard text in place of the editor text. Hidden where the
 * browser cannot read the clipboard; rendered after hydration only.
 */
export const PasteTextButton = ({
  onPaste,
}: {
  onPaste: (text: string) => void;
}) => {
  const supported = useSyncExternalStore(
    noSubscribe,
    canReadClipboard,
    () => false,
  );
  const [state, setState] = useState<PasteLabelState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // One read at a time: a second tap while Safari's callout is open is ignored.
  const reading = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  if (!supported) return null;
  return (
    <Button
      onClick={async () => {
        if (reading.current) return;
        reading.current = true;
        if (timer.current) clearTimeout(timer.current);
        setState("idle");
        const result = await readPastedText(navigator.clipboard);
        reading.current = false;
        if (!mounted.current) return;
        if (result.status === "text") {
          onPaste(result.text);
          return;
        }
        setState(result.status);
        timer.current = setTimeout(() => setState("idle"), 2000);
      }}
    >
      <ClipboardPaste className="size-3.5" aria-hidden="true" />
      <span aria-live="polite">{pasteLabel(state)}</span>
    </Button>
  );
};
