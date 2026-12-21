import { Fragment } from "react";
import { readingLanguages, type ReadingLanguage } from "@/lib/reading-language";

type LanguageTabsProps = {
  value: ReadingLanguage;
  onChange: (language: ReadingLanguage) => void;
};

const order: ReadingLanguage[] = ["fr", "ja"];

/** Flag buttons beside the Recent tab: the selected flag is in full color. */
export const LanguageTabs = ({ value, onChange }: LanguageTabsProps) => (
  <div
    role="group"
    aria-label="Reading language"
    className="flex h-11 items-center gap-3.5"
  >
    {order.map((language, index) => {
      const { name, flag } = readingLanguages[language];
      const selected = language === value;
      return (
        <Fragment key={language}>
          {index > 0 ? (
            <span className="h-4.5 w-px bg-border-control" aria-hidden="true" />
          ) : null}
          <button
            type="button"
            lang={language}
            aria-label={name}
            aria-pressed={selected}
            className="group inline-flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-2 focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none"
            onClick={() => onChange(language)}
          >
            <span
              aria-hidden="true"
              className={`text-xl leading-none transition-[opacity,filter] duration-150 motion-reduce:transition-none ${
                selected
                  ? "drop-shadow-sm"
                  : "opacity-40 grayscale-60 group-hover:opacity-70"
              }`}
            >
              {flag}
            </span>
          </button>
        </Fragment>
      );
    })}
  </div>
);
