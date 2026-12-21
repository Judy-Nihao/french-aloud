"use client";

import type { StatusToastState } from "@/components/StatusToast";

import { useEffect, useRef, useState } from "react";
import { AccessRequestError } from "@/lib/access-client";
import { StreamingAudioPlayer } from "@/lib/streaming-audio";

let activePlayer: { player: StreamingAudioPlayer; stop: () => void } | null =
  null;

type Options = {
  accessToken: string;
  onAccessError: (status: number) => void;
  onPlaybackStart?: (text: string) => void;
  speed?: number;
  onStatusChange?: (state: StatusToastState, message: string) => void;
  onCacheStatusChange?: (status: "hit" | "miss" | null) => void;
};

export const useSpeechPlayback = ({
  accessToken,
  onAccessError,
  speed = 1,
  onStatusChange,
  onCacheStatusChange,
  onPlaybackStart,
}: Options) => {
  const playerRef = useRef<StreamingAudioPlayer | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const callbacks = useRef({
    onStatusChange,
    onCacheStatusChange,
    onPlaybackStart,
    onAccessError,
  });
  useEffect(() => {
    callbacks.current = {
      onStatusChange,
      onCacheStatusChange,
      onPlaybackStart,
      onAccessError,
    };
  });
  useEffect(() => {
    playerRef.current?.setSpeed(speed);
  }, [speed]);
  useEffect(
    () => () => {
      if (activePlayer?.player === playerRef.current) activePlayer = null;
      const player = playerRef.current;
      playerRef.current = null;
      player?.stop();
    },
    [],
  );

  const stop = () => {
    if (activePlayer?.player === playerRef.current) activePlayer = null;
    const player = playerRef.current;
    playerRef.current = null;
    player?.stop();
    setState("idle");
    callbacks.current.onStatusChange?.("success", "");
  };

  const play = async (
    payload: {
      text: string;
      voiceId?: string;
      voice?: "female" | "male";
      language?: "fr" | "ja";
    },
    name: string,
  ) => {
    activePlayer?.stop();
    const player = new StreamingAudioPlayer(speed, () => {
      if (playerRef.current !== player) return;
      setState("playing");
      callbacks.current.onPlaybackStart?.(payload.text);
      callbacks.current.onStatusChange?.("success", "");
    });
    playerRef.current = player;
    activePlayer = { player, stop };
    setState("loading");
    callbacks.current.onStatusChange?.("loading", `Preparing ${name}...`);
    try {
      await player.play(
        payload,
        (cache) => {
          if (playerRef.current === player)
            callbacks.current.onCacheStatusChange?.(cache);
        },
        accessToken,
      );
      if (playerRef.current !== player) return;
      setState("idle");
      callbacks.current.onStatusChange?.("success", "");
    } catch (error) {
      if (playerRef.current !== player) return;
      player.stop();
      if (
        error instanceof AccessRequestError &&
        (error.status === 401 || error.status === 503)
      )
        callbacks.current.onAccessError(error.status);
      setState("idle");
      callbacks.current.onCacheStatusChange?.(null);
      callbacks.current.onStatusChange?.(
        "error",
        error instanceof Error ? error.message : "Unable to play speech.",
      );
    } finally {
      if (playerRef.current === player) playerRef.current = null;
      if (activePlayer?.player === player) activePlayer = null;
    }
  };
  return { state, play, stop };
};
