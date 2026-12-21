/** The language the user reads aloud; translation always targets 中文 and English. */
export type ReadingLanguage = "fr" | "ja";
export const LANGUAGE_KEY = "french-aloud:language:v1";

export const readingLanguages = {
  fr: {
    title: "French Aloud",
    name: "Français",
    flag: "🇫🇷",
    textLabel: "French text",
    placeholder: "Type or paste a French phrase…",
    emptyMessage: "Enter a French word or sentence first.",
  },
  ja: {
    title: "Japanese Aloud",
    name: "日本語",
    flag: "🇯🇵",
    textLabel: "Japanese text",
    placeholder: "Type or paste a Japanese phrase…",
    emptyMessage: "Enter a Japanese word or sentence first.",
  },
} as const satisfies Record<ReadingLanguage, object>;

export const parseReadingLanguage = (value: string | null): ReadingLanguage =>
  value === "ja" ? "ja" : "fr";
