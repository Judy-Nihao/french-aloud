export type PlaybackState = "idle" | "loading" | "playing";

/** Visible text and spoken name of the main Listen button per state. */
export const listenLabel = (state: PlaybackState) => {
  if (state === "loading") return { text: "Cancel", ariaLabel: undefined };
  if (state === "playing")
    return { text: "Listening…", ariaLabel: "Listening, press to stop" };
  return { text: "Listen", ariaLabel: undefined };
};

/**
 * Listen needs text and access. While loading or playing the same button
 * cancels or stops, so it stays usable then.
 */
export const listenDisabled = ({
  text,
  blocked,
  busy,
}: {
  text: string;
  blocked: boolean;
  busy: boolean;
}) => !busy && (blocked || !text.trim());
