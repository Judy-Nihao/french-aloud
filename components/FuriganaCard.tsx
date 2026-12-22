import { Fragment } from "react";
import { HeadingSpinner, SkeletonLines } from "@/components/ui/Loading";
import type { TranslationState } from "@/lib/translation-client";

type FuriganaCardProps = {
  /** True when there is Japanese text and translation is allowed. */
  active: boolean;
  /** Shared with the Translate card: one request returns both. */
  state: TranslationState;
};

const hint = "text-sm/5.25 text-muted";

const isLoading = ({ active, state }: FuriganaCardProps) =>
  active &&
  (state.status === "loading" ||
    (state.status === "success" && !state.translation.segments));

const FuriganaBody = (props: FuriganaCardProps) => {
  const { active, state } = props;
  if (!active || state.status === "idle")
    return <p className={hint}>Press Listen to see furigana.</p>;
  // The Translate card below shows the error and its Try again button.
  if (state.status === "error")
    return <p className={hint}>Furigana is unavailable.</p>;
  if (isLoading(props) || state.status !== "success")
    return (
      <div>
        <span className="sr-only">Loading furigana…</span>
        <SkeletonLines />
      </div>
    );
  return (
    // 20 px with a 2.3 line height (46 px). Design tracking is 0.02em;
    // tracking-wide (0.025em) is the nearest built-in.
    <p
      lang="ja"
      className="furigana-text font-japanese text-xl/11.5 font-book tracking-wide wrap-break-word whitespace-pre-wrap text-strong"
    >
      {state.translation.segments?.map((segment, index) =>
        segment.reading ? (
          <ruby key={index}>
            {segment.text}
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
export const FuriganaCard = (props: FuriganaCardProps) => {
  const loading = isLoading(props);
  return (
    <section
      aria-labelledby="furigana-heading"
      aria-busy={loading || undefined}
      className="sheet p-4.5"
    >
      <div className="flex items-center gap-2">
        <h2
          id="furigana-heading"
          className="inline-flex items-center gap-1.5 text-meta text-muted"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-4.5 min-w-5 items-center justify-center rounded-md bg-strong px-1.25 text-badge font-control text-white"
          >
            あ
          </span>
          Furigana
        </h2>
        {loading ? <HeadingSpinner label="Loading furigana" /> : null}
      </div>
      <div className="mt-3" aria-live="polite">
        <FuriganaBody {...props} />
      </div>
    </section>
  );
};
