import { Fragment } from "react";
import { HeadingSpinner, SkeletonLines } from "@/components/ui/Loading";
import type {
  TranslationLanguage,
  TranslationState,
} from "@/lib/translation-client";

type FuriganaCardProps = {
  /** True when there is Japanese text and translation is allowed. */
  active: boolean;
  /** Shared with the Translate card: one request returns both. */
  state: TranslationState;
  /** The Translate card's 中／EN choice; the hint follows it. */
  language: TranslationLanguage;
};

const hint = "text-sm/5.25 text-muted";
// 16 px at every width, the same as the Translate hint (2026-12-27: the
// 20 px desktop size read too loud for a hint).
// From lg, -mt-0.5 and -mb-1 tighten its line box; with the card padding it
// sits 23.5 px under the heading and 34.5 px above the divider.
const playHint = "text-base/relaxed text-muted lg:-mt-0.5 lg:-mb-1";

const playHints: Record<TranslationLanguage, { lang: string; text: string }> = {
  zh: { lang: "zh-Hant-TW", text: "按下 Play 顯示假名讀音。" },
  en: { lang: "en", text: "Press Play to see furigana." },
};

const unavailable: Record<TranslationLanguage, { lang: string; text: string }> =
  {
    zh: { lang: "zh-Hant-TW", text: "無法顯示假名讀音。" },
    en: { lang: "en", text: "Furigana is unavailable." },
  };

const isLoading = ({ active, state }: FuriganaCardProps) =>
  active &&
  (state.status === "loading" ||
    (state.status === "success" && !state.translation.segments));

const FuriganaBody = (props: FuriganaCardProps) => {
  const { active, state, language } = props;
  if (!active || state.status === "idle") {
    const { lang, text } = playHints[language];
    return (
      <p lang={lang} className={playHint}>
        {text}
      </p>
    );
  }
  // The Translate card below shows the error and its Try again button.
  if (state.status === "error") {
    const { lang, text } = unavailable[language];
    return (
      <p lang={lang} className={hint}>
        {text}
      </p>
    );
  }
  if (isLoading(props) || state.status !== "success")
    return (
      // Same desktop trim as the hint, so the card keeps its height.
      <div className="lg:-mt-0.5 lg:-mb-1">
        <span className="sr-only">Loading furigana…</span>
        <SkeletonLines />
      </div>
    );
  return (
    // 20 px with a 2.3 line height (46 px). Design tracking is 0.02em;
    // tracking-wide (0.025em) is the nearest built-in.
    // The readings fill the line's top half-leading but nothing fills the
    // bottom one, so -mb-3.5 trims it: measured ink gaps are then 16 px
    // above the heading and 16 px below the text (30 px without it).
    // pt-3.5 (padding: a margin would collapse into the wrapper's mt-3)
    // matches the Translate card: 27 px of ink gap from heading to
    // text in both (13.5 px here without it).
    // From lg: 24 px on a 56 px line (2.3, as on phones); pt-0 and -mb-4 give
    // with the card padding, ink gaps of 24 px under the heading and 33.5 px
    // above the divider (35 px above the heading: top and bottom match).
    <p
      lang="ja"
      className="furigana-text -mb-3.5 pt-3.5 font-japanese text-xl/11.5 font-book tracking-wide wrap-break-word whitespace-pre-wrap text-strong lg:-mb-4 lg:pt-0 lg:text-2xl/14"
    >
      {state.translation.segments?.map((segment, index) =>
        segment.reading ? (
          <ruby key={index}>
            {segment.text}
            <rt className="pb-0.5 text-xs/3.5">{segment.reading}</rt>
          </ruby>
        ) : (
          <Fragment key={index}>{segment.text}</Fragment>
        ),
      )}
    </p>
  );
};

/** Japanese only: the input sentence with readings over its kanji. */
export const FuriganaCard = (props: FuriganaCardProps) => {
  const loading = isLoading(props);
  return (
    <section
      aria-labelledby="furigana-heading"
      aria-busy={loading || undefined}
      className="px-3.5 py-6.5 lg:px-7 lg:pt-7 lg:pb-8.5"
    >
      {/* From lg the heading row is 32 px tall like the Translate row beside
          its 中／EN switch, so both cards open with the same space (measured
          35 / 34.5 px from the divider to the heading). */}
      <div className="flex items-center gap-2 lg:h-8">
        <h2
          id="furigana-heading"
          className="inline-flex items-center gap-1.5 text-meta text-muted"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-4.5 min-w-5 items-center justify-center rounded-md bg-strong px-1.25 text-xs/3.5 font-control text-white"
          >
            あ
          </span>
          Furigana
        </h2>
        {loading ? <HeadingSpinner label="Loading furigana" /> : null}
      </div>
      <div className="mt-3 lg:mt-3.5" aria-live="polite">
        <FuriganaBody {...props} />
      </div>
    </section>
  );
};
