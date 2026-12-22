export type PlaybackState = "idle" | "loading" | "playing";

/** Visible text and spoken name of the main Listen button per state. */
export const listenLabel = (state: PlaybackState) => {
  if (state === "loading") return { text: "Cancel", ariaLabel: undefined };
  if (state === "playing")
    return { text: "Listening…", ariaLabel: "Listening, press to stop" };
  return { text: "Listen", ariaLabel: undefined };
};
