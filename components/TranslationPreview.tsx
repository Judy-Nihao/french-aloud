"use client";

import { useEffect, useState } from "react";
import { Languages, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  createTranslationLoader,
  type TranslationLanguage,
  type TranslationState,
} from "@/lib/translation-client";

const targetLanguages: Array<{ value: TranslationLanguage; label: string }> = [
  { value: "zh", label: "中" },
  { value: "en", label: "EN" },
];

type ResultProps = {
  state: TranslationState;
  language: TranslationLanguage;
  onRetry: () => void;
};

export const TranslationResult = ({
  state,
  language,
  onRetry,
}: ResultProps) => {
  if (state.status === "error") {
    return (
      <div>
        <p role="alert" className="text-lg/7.5 wrap-break-word text-error">
          {state.message}
        </p>
        <Button className="mt-1 -ml-3" onClick={onRetry}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      </div>
    );
  }
  // Idle only shows for the first frame, before the loader starts.
  if (state.status !== "success") {
    return (
      <div>
        <span className="sr-only">Translating…</span>
        {/* Two bars sit where two 30 px text lines would, so the result replaces them in place. */}
        <div
          aria-hidden="true"
          className="flex animate-pulse flex-col gap-3.5 py-2 motion-reduce:animate-none"
        >
          <div className="h-4 w-11/12 rounded-full bg-ink/10" />
          <div className="h-4 w-3/5 rounded-full bg-ink/10" />
        </div>
      </div>
    );
  }
  return (
    <p
      lang={language === "zh" ? "zh-Hant-TW" : "en"}
      className="text-lg/7.5 wrap-break-word text-body"
    >
      {state.translation[language]}
    </p>
  );
};

const placeholders: Record<
  TranslationLanguage,
  { lang: string; text: string }
> = {
  zh: { lang: "zh-Hant-TW", text: "翻譯會顯示在這裡。" },
  en: { lang: "en", text: "The translation will appear here." },
};

export const TranslationPlaceholder = ({
  language,
}: {
  language: TranslationLanguage;
}) => {
  const { lang, text } = placeholders[language];
  return (
    <p lang={lang} className="text-lg/7.5 text-placeholder">
      {text}
    </p>
  );
};

type PreviewProps = {
  text: string;
  accessToken: string;
  disabled: boolean;
};

/**
 * Translation card below Read aloud. It is always shown; it translates only
 * when there is French text and access is allowed, and otherwise shows a
 * placeholder. One request returns both languages, so switching
 * 中／EN never refetches. Keep it mounted across text changes; do not key it
 * by `text`.
 */
export const TranslationPreview = ({
  text,
  accessToken,
  disabled,
}: PreviewProps) => {
  const [language, setLanguage] = useState<TranslationLanguage>("zh");
  const [state, setState] = useState<TranslationState>({ status: "idle" });
  const [loader] = useState(() =>
    createTranslationLoader({ onChange: setState }),
  );
  const french = text.trim();
  const active = Boolean(french) && !disabled;

  useEffect(() => {
    if (active) loader.load(french, accessToken);
    else loader.cancel();
  }, [loader, active, french, accessToken]);
  useEffect(() => () => loader.cancel(), [loader]);

  return (
    <section
      aria-labelledby="translation-heading"
      className="mt-6 rounded-control border border-translate-border bg-translate-surface"
    >
      <div className="flex items-center justify-between gap-3 pt-2 pr-2 pl-4">
        <h2
          id="translation-heading"
          className="inline-flex items-center gap-2 text-sm font-medium text-secondary"
        >
          <Languages className="h-4 w-4" aria-hidden="true" />
          Translate
        </h2>
        {/* 32 px tall: buttons stretch to 26 px inside the 1 px border and 2 px padding.
            12 px outer radius minus 3 px inset is 9 px; 8 px is the nearest built-in. */}
        <div
          role="group"
          aria-label="Translation language"
          className="inline-flex h-8 gap-0.5 rounded-control border border-border-control bg-surface p-0.5"
        >
          {targetLanguages.map((option) => {
            const selected = option.value === language;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                className={`min-w-10 cursor-pointer rounded-lg px-2.5 text-sm transition-[color,background-color] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-1 motion-reduce:transition-none ${
                  selected
                    ? "bg-ink font-semibold text-surface"
                    : "font-medium text-secondary hover:bg-hover hover:text-ink"
                }`}
                onClick={() => setLanguage(option.value)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="px-4 pt-2 pb-5" aria-live="polite">
        {active ? (
          <TranslationResult
            state={state}
            language={language}
            onRetry={loader.retry}
          />
        ) : (
          <TranslationPlaceholder language={language} />
        )}
      </div>
    </section>
  );
};
