/**
 * Two Master UI skeleton bars, 100% and about 62% wide (60% is the nearest
 * built-in). 11 px bars 16 px apart with 5 px above and below fill the same
 * 48 px the design gives two loading lines.
 */
export const SkeletonLines = () => (
  <div aria-hidden="true" className="flex flex-col gap-4 py-1.25">
    <div className="skeleton h-2.75 w-full rounded-sm" />
    <div className="skeleton h-2.75 w-3/5 rounded-sm" />
  </div>
);

/** 14 px ring spinner (Master UI spinner-sm) beside a card heading. */
export const HeadingSpinner = ({ label }: { label: string }) => (
  <span
    role="status"
    aria-label={label}
    className="spinner size-3.5 rounded-full"
  />
);
