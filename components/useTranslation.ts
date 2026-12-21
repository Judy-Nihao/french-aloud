"use client";

import { useEffect, useState } from "react";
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
  const active = Boolean(clean) && !disabled;

  useEffect(() => {
    if (active) loader.load(clean, accessToken, source);
    else loader.cancel();
  }, [loader, active, clean, accessToken, source]);
  useEffect(() => () => loader.cancel(), [loader]);

  return { state, active, retry: loader.retry };
};
