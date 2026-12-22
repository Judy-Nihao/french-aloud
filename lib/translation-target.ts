import { sampleTranslation, type ReadingLanguage } from "./reading-language";

/** Identifies a text the user pressed Listen for, in one language. */
export const listenedKey = (text: string, language: ReadingLanguage) =>
  `${language}:${text.trim()}`;

/**
 * The text the cards should translate right now, or "" for none. Translation
 * waits for Listen: typing sends nothing, editing after Listen empties the
 * cards, and a text listened before comes back from the cache. The sample
 * has a fixed translation, so it shows without Listen.
 */
export const translationTarget = (
  text: string,
  language: ReadingLanguage,
  listened: ReadonlySet<string>,
) => {
  const clean = text.trim();
  if (!clean) return "";
  if (sampleTranslation(clean, language)) return clean;
  return listened.has(listenedKey(clean, language)) ? clean : "";
};
