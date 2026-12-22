import { Fragment } from "react";
import type { TranslationState } from "@/lib/translation-client";

type FuriganaCardProps = {
  /** True when there is Japanese text and translation is allowed. */
  active: boolean;
  /** Shared with the Translate card: one request returns both. */
  state: TranslationState;
};

const hint = "text-lg/7.5 text-placeholder";

const FuriganaBody = ({ active, state }: FuriganaCardProps) => {
  if (!active || state.status === "idle")
    return <p className={hint}>Furigana will appear here.</p>;
  // The Translate card below shows the error and its Try again button.
  if (state.status === "error")
    return <p className={hint}>Furigana is unavailable.</p>;
  if (state.status === "loading" || !state.translation.segments)
    return (
      <div>
        <span className="sr-only">Loading furigana…</span>
        <div
          aria-hidden="true"
          className="flex animate-pulse flex-col gap-3.5 py-3 motion-reduce:animate-none"
        >
          <div className="h-5 w-11/12 rounded-full bg-ink/10" />
          <div className="h-5 w-3/5 rounded-full bg-ink/10" />
        </div>
      </div>
    );
  return (
    <p
      lang="ja"
      className="furigana-text font-japanese text-xl/12 tracking-wide wrap-break-word whitespace-pre-wrap text-ink md:text-2xl/14"
    >
      {state.translation.segments.map((segment, index) =>
        segment.reading ? (
          <ruby key={index}>
            {segment.text}
            {/* 2 px between the reading and the kanji. */}
            <rt className="pb-0.5">{segment.reading}</rt>
          </ruby>
        ) : (
          <Fragment key={index}>{segment.text}</Fragment>
        ),
      )}
    </p>
  );
};

/** Japanese only: the input sentence with readings over its kanji. */
export const FuriganaCard = (props: FuriganaCardProps) => (
  <section
    aria-labelledby="furigana-heading"
    className="relative mt-6 overflow-hidden rounded-control border border-furigana-border bg-furigana-surface shadow-control"
  >
    <div className="absolute inset-y-0 left-0 w-1 bg-ink" aria-hidden="true" />
    <div className="pt-3.5 pr-5 pl-6">
      <h2
        id="furigana-heading"
        className="inline-flex items-center gap-2 text-sm font-medium text-secondary"
      >
        <span
          aria-hidden="true"
          className="inline-flex size-5 items-center justify-center rounded-md bg-ink text-xs font-bold text-surface"
        >
          あ
        </span>
        Furigana
      </h2>
    </div>
    <div className="pt-4 pr-5 pb-3 pl-6" aria-live="polite">
      <FuriganaBody {...props} />
    </div>
  </section>
);
