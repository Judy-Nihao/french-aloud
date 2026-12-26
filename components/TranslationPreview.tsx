"use client";

import { Languages, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { HeadingSpinner, SkeletonLines } from "@/components/ui/Loading";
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
        <p role="alert" className="text-sm/5.25 wrap-break-word text-error">
          {state.message}
        </p>
        <Button className="mt-1 -ml-3" onClick={onRetry}>
          <RotateCcw className="size-3.5" aria-hidden="true" />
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
        <SkeletonLines />
      </div>
    );
  }
  return (
    <p
      lang={language === "zh" ? "zh-Hant-TW" : "en"}
      className="text-base/relaxed wrap-break-word text-strong lg:max-w-prose lg:text-xl/8.5"
      // 16 px at 1.6 (25.6 px); relaxed (1.625) is the nearest built-in.
    >
      {state.translation[language]}
    </p>
  );
};

const placeholders: Record<
  TranslationLanguage,
  { lang: string; text: string }
> = {
  zh: { lang: "zh-Hant-TW", text: "按下 Play 開始翻譯。" },
  en: { lang: "en", text: "Press Play to translate." },
};

export const TranslationPlaceholder = ({
  language,
}: {
  language: TranslationLanguage;
}) => {
  const { lang, text } = placeholders[language];
  return (
    <p lang={lang} className="text-base/relaxed text-muted lg:text-xl/8.5">
      {text}
    </p>
  );
};

type PreviewProps = {
  /** Layout from the caller, such as growing to fill the column. */
  className?: string;
  /** True when there is text and translation is allowed. */
  active: boolean;
  state: TranslationState;
  onRetry: () => void;
  /** 中／EN choice, kept by the reader so the furigana hint can follow it. */
  language: TranslationLanguage;
  onLanguageChange: (language: TranslationLanguage) => void;
};

/**
 * Translation card below Play. It is always shown; while inactive it
 * shows a placeholder. One request returns both languages (see
 * useTranslation), so switching 中／EN never refetches.
 */
export const TranslationPreview = ({
  className = "",
  active,
  state,
  onRetry,
  language,
  onLanguageChange,
}: PreviewProps) => {
  const loading =
    active && state.status !== "success" && state.status !== "error";

  return (
    <section
      aria-labelledby="translation-heading"
      aria-busy={loading || undefined}
      className={`p-4 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2
            id="translation-heading"
            className="inline-flex items-center gap-1.5 text-meta text-muted"
          >
            <Languages className="size-3.5" aria-hidden="true" />
            Translate
          </h2>
          {loading ? <HeadingSpinner label="Translating" /> : null}
        </div>
        <SegmentedControl
          name="translation-language"
          label="Translation language"
          options={targetLanguages}
          value={language}
          onChange={onLanguageChange}
        />
      </div>
      <div className="mt-3 lg:mt-2.5" aria-live="polite">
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
