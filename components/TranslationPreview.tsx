"use client";

import { useState } from "react";
import { Languages, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import type {
  TranslationLanguage,
  TranslationState,
} from "@/lib/translation-client";

const targetLanguages: ReadonlyArray<SegmentedOption<TranslationLanguage>> = [
  { value: "zh", label: "中", name: "中文", lang: "zh-Hant-TW" },
  { value: "en", label: "EN", name: "English", lang: "en" },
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
  /** True when there is text and translation is allowed. */
  active: boolean;
  state: TranslationState;
  onRetry: () => void;
};

/**
 * Translation card below Read aloud. It is always shown; while inactive it
 * shows a placeholder. One request returns both languages (see
 * useTranslation), so switching 中／EN never refetches.
 */
export const TranslationPreview = ({
  active,
  state,
  onRetry,
}: PreviewProps) => {
  const [language, setLanguage] = useState<TranslationLanguage>("zh");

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
        <SegmentedControl
          name="translation-language"
          label="Translation language"
          options={targetLanguages}
          value={language}
          onChange={setLanguage}
        />
      </div>
      <div className="px-4 pt-2 pb-5" aria-live="polite">
        {active ? (
          <TranslationResult
            state={state}
            language={language}
            onRetry={onRetry}
          />
        ) : (
          <TranslationPlaceholder language={language} />
        )}
      </div>
    </section>
  );
};
