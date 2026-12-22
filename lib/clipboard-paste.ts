export type PasteResult =
  { status: "text"; text: string } | { status: "empty" } | { status: "failed" };

export type PasteLabelState = "idle" | "empty" | "failed";

/**
 * Reads the clipboard for the Paste button. Call it from the click itself:
 * browsers only allow reading during a user gesture. Safari shows its own
 * Paste callout for text copied elsewhere and rejects if it is dismissed;
 * Chrome asks for the clipboard-read permission. Never throws.
 */
export const readPastedText = async (
  clipboard: Partial<Pick<Clipboard, "readText">> | undefined,
): Promise<PasteResult> => {
  if (typeof clipboard?.readText !== "function") return { status: "failed" };
  try {
    const text = (await clipboard.readText()).trim();
    return text ? { status: "text", text } : { status: "empty" };
  } catch {
    return { status: "failed" };
  }
};

/** Button text; the two notices return to Paste after a moment. */
export const pasteLabel = (state: PasteLabelState) =>
  state === "empty"
    ? "Nothing to paste"
    : state === "failed"
      ? "Paste failed"
      : "Paste";
