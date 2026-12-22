"use client";

import { useEffect, useMemo, useState } from "react";
import { sampleTranslation } from "@/lib/reading-language";
import {
  createTranslationLoader,
  type TranslationSource,
  type TranslationState,
} from "@/lib/translation-client";

type Options = {
  text: string;
  source: TranslationSource;
  accessToken: string;
  disabled: boolean;
};

/**
 * One translation request per text and language. The Translate card and, for
 * Japanese, the Furigana card both read this state. Keep the caller mounted
 * across text changes so the loader can cancel stale requests.
 */
const noop = () => {};

export const useTranslation = ({
  text,
  source,
  accessToken,
  disabled,
}: Options) => {
  const [state, setState] = useState<TranslationState>({ status: "idle" });
  const [loader] = useState(() =>
    createTranslationLoader({ onChange: setState }),
  );
  const clean = text.trim();
  // The sample sentence has a fixed translation: no request, no token needed.
  const sample = useMemo(
    () => sampleTranslation(clean, source),
    [clean, source],
  );
  const fetching = Boolean(clean) && !disabled && !sample;

  useEffect(() => {
    if (fetching) loader.load(clean, accessToken, source);
    else loader.cancel();
  }, [loader, fetching, clean, accessToken, source]);
  useEffect(() => () => loader.cancel(), [loader]);

  if (sample)
    return {
      state: { status: "success", text: clean, translation: sample } as const,
      active: true,
      retry: noop,
    };
  return { state, active: fetching, retry: loader.retry };
};
