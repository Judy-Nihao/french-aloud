import type { Translation } from "./translation-client";

/** The language the user reads aloud; translation always targets 中文 and English. */
export type ReadingLanguage = "fr" | "ja";
export const LANGUAGE_KEY = "french-aloud:language:v1";

export const readingLanguages = {
  fr: {
    name: "Français",
    flag: "🇫🇷",
    textLabel: "French text",
    emptyMessage: "Enter a French word or sentence first.",
  },
  ja: {
    name: "日本語",
    flag: "🇯🇵",
    textLabel: "Japanese text",
    emptyMessage: "Enter a Japanese word or sentence first.",
  },
} as const satisfies Record<ReadingLanguage, object>;

/**
 * The sample sentence for each language. The editor opens with it as real,
 * editable text and also uses it as the placeholder; while the editor is
 * empty the cards and Listen use it. Its translation
 * and furigana are fixed here, so opening the page sends no translation
 * request.
 */
export const samples = {
  fr: {
    text: "Je voudrais une baguette, s’il vous plaît.",
    translation: {
      zh: "我想要一根法棍麵包，麻煩您了。",
      en: "I'd like a baguette, please.",
    },
  },
  ja: {
    text: "今日はいい天気ですね",
    translation: {
      zh: "今天天氣真好呢。",
      en: "Nice weather today, isn't it?",
      segments: [
        { text: "今日", reading: "きょう" },
        { text: "はいい", reading: null },
        { text: "天気", reading: "てんき" },
        { text: "ですね", reading: null },
      ],
    },
  },
} as const satisfies Record<
  ReadingLanguage,
  { text: string; translation: Translation }
>;

/** What the cards and Listen use: the typed text, or the sample. */
export const effectiveText = (text: string, language: ReadingLanguage) =>
  text.trim() || samples[language].text;

/** Switching language: an untouched sample becomes the new language's sample. */
export const textAfterSwitch = (
  text: string,
  from: ReadingLanguage,
  to: ReadingLanguage,
) =>
  from !== to && text.trim() === samples[from].text ? samples[to].text : text;

/** The fixed translation when the text is the sample, else null. */
export const sampleTranslation = (
  text: string,
  language: ReadingLanguage,
): Translation | null =>
  text.trim() === samples[language].text
    ? {
        ...samples[language].translation,
        ...("segments" in samples[language].translation
          ? {
              segments: samples[language].translation.segments.map(
                (segment) => ({ ...segment }),
              ),
            }
          : {}),
      }
    : null;

export const parseReadingLanguage = (value: string | null): ReadingLanguage =>
  value === "ja" ? "ja" : "fr";
