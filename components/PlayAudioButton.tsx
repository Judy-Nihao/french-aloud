"use client";

import type { StatusToastState } from "@/components/StatusToast";

import { Volume2, X } from "lucide-react";
import { AudioLinesIcon } from "@/components/AudioLinesIcon";
import { useSpeechPlayback } from "@/components/useSpeechPlayback";
import { listenDisabled, listenLabel } from "@/lib/listen-label";

type PlayAudioButtonProps = {
  accessToken: string;
  language: "fr" | "ja";
  onAccessError: (status: number) => void;
  onPlaybackStart?: (text: string) => void;
  /** Pressed to read: also asks for the translation, whatever the speech does. */
  onListen?: (text: string) => void;
  text: string;
  voiceId: string | null;
  voiceName: string | null;
  speed: number;
  disabled?: boolean;
  onStatusChange?: (state: StatusToastState, message: string) => void;
  onCacheStatusChange?: (status: "hit" | "miss" | null) => void;
};

export const PlayAudioButton = ({
  accessToken,
  language,
  onAccessError,
  text,
  voiceId,
  voiceName,
  speed,
  disabled = false,
  onStatusChange,
  onCacheStatusChange,
  onPlaybackStart,
  onListen,
}: PlayAudioButtonProps) => {
  const { state, play, stop } = useSpeechPlayback({
    accessToken,
    onAccessError,
    speed,
    onStatusChange,
    onCacheStatusChange,
    onPlaybackStart,
  });
  const busy = state !== "idle";
  const ActionIcon = state === "loading" ? X : Volume2;
  const handleClick = () => {
    if (busy) {
      stop();
      return;
    }
    if (!text.trim()) return;
    onListen?.(text.trim());
    if (!voiceId || !voiceName) {
      onStatusChange?.("error", "Choose a voice first.");
      return;
    }
    void play({ text: text.trim(), voiceId, language }, voiceName);
  };
  const playing = state === "playing";
  const label = listenLabel(state);
  return (
    // pl-4.5 / pr-5.5 nudge the content 2 px left: the speaker icon is heavy on
    // the left and light on the right, so geometric centring read as right of
    // centre. Measured ink: 43 px left, 46 px right.
    <button
      type="button"
      aria-busy={busy || undefined}
      aria-pressed={playing || undefined}
      aria-label={label.ariaLabel}
      className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary-end bg-linear-to-b from-primary to-primary-end pr-5.5 pl-4.5 text-title font-control text-on-primary shadow-primary focus-ring transition-[color,background-color,box-shadow,translate] duration-150 enabled:hover:bg-accent enabled:hover:bg-none enabled:hover:text-on-accent enabled:hover:shadow-accent enabled:active:translate-y-px enabled:active:bg-accent-active enabled:active:bg-none disabled:cursor-not-allowed disabled:bg-tray disabled:bg-none disabled:text-disabled disabled:shadow-none aria-busy:bg-accent aria-busy:bg-none aria-busy:text-on-accent aria-busy:shadow-accent motion-reduce:transition-none motion-reduce:enabled:active:translate-y-0"
      onClick={handleClick}
      disabled={listenDisabled({ text, blocked: disabled, busy })}
    >
      {playing ? (
        <AudioLinesIcon />
      ) : (
        <ActionIcon className="size-4.5 shrink-0" aria-hidden="true" />
      )}
      {label.text}
    </button>
  );
};
