"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { ChevronDown, Languages, RotateCcw } from "lucide-react";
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
      <div className="min-w-0 flex-1">
        <p
          role="alert"
          className="py-2 text-base leading-7 wrap-break-word text-error"
        >
          {state.message}
        </p>
        <Button className="mt-1 -ml-3" onClick={onRetry}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      </div>
    );
  }
  if (state.status === "loading") {
    return (
      <div className="min-w-0 flex-1 py-2">
        <span className="sr-only">Translating…</span>
        {/* Two bars sit where two 28 px text lines would, so the result replaces them in place. */}
        <div
          aria-hidden="true"
          className="flex animate-pulse flex-col gap-3 py-1.5 motion-reduce:animate-none"
        >
          <div className="h-4 w-11/12 rounded-full bg-soft" />
          <div className="h-4 w-2/3 rounded-full bg-soft" />
        </div>
      </div>
    );
  }
  return (
    <p className="min-w-0 flex-1 py-2 text-base leading-7 wrap-break-word text-body">
      {state.status === "success" ? state.translation[language] : null}
    </p>
  );
};

type PreviewProps = {
  text: string;
  accessToken: string;
  disabled: boolean;
};

/**
 * Translate disclosure below Read aloud, matching the extension's layout.
 * One request returns both languages, so switching 中／EN never refetches.
 * Keep it mounted across text changes; do not key it by `text`.
 */
export const TranslationPreview = ({
  text,
  accessToken,
  disabled,
}: PreviewProps) => {
  const [open, setOpen] = useState(true);
  const [language, setLanguage] = useState<TranslationLanguage>("zh");
  const [state, setState] = useState<TranslationState>({ status: "idle" });
  const [loader] = useState(() =>
    createTranslationLoader({ onChange: setState }),
  );
  const french = text.trim();
  const expanded = open && Boolean(french) && !disabled;

  useEffect(() => {
    if (expanded) loader.load(french, accessToken);
    else loader.cancel();
  }, [loader, expanded, french, accessToken]);
  useEffect(() => () => loader.cancel(), [loader]);

  return (
    <div className="mt-3 border-b border-border">
      <button
        type="button"
        className="mb-1 flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-control px-3 py-3 text-left text-sm font-medium text-secondary transition-[color,background-color,transform] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-panel enabled:hover:bg-hover enabled:hover:text-ink enabled:active:translate-y-px enabled:active:bg-soft enabled:active:text-ink disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none motion-reduce:active:translate-y-0"
        disabled={!french || disabled}
        aria-expanded={expanded}
        aria-controls="translation-result"
        onClick={() => setOpen((current) => !current)}
      >
        <Languages className="h-4 w-4" aria-hidden="true" />
        <span>Translate</span>
        <span className="ml-auto flex size-6 shrink-0 items-center justify-center">
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </span>
      </button>

      {expanded ? (
        <div id="translation-result" className="px-3 pb-4" aria-live="polite">
          <div className="flex items-start gap-4 pt-3">
            <TranslationResult
              state={state}
              language={language}
              onRetry={loader.retry}
            />
            <label className="relative flex shrink-0 items-center">
              <span className="sr-only">Translation language</span>
              <select
                className="min-h-11 min-w-16 cursor-pointer appearance-none rounded-control border border-border bg-surface py-2 pr-7 pl-3 text-sm font-medium text-secondary transition-[color,background-color,border-color] outline-none hover:border-border-control hover:bg-hover hover:text-ink focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-panel active:bg-soft motion-reduce:transition-none"
                value={language}
                onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                  setLanguage(event.target.value as TranslationLanguage)
                }
              >
                {targetLanguages.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-muted"
                aria-hidden="true"
              />
            </label>
          </div>
        </div>
      ) : null}
    </div>
  );
};
