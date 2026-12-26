/**
 * One full-width Master UI skeleton bar. A 12 px bar with 7 px above and
 * below fills 26 px, the height of one 16/26 line of translation or hint.
 */
export const SkeletonLines = () => (
  <div aria-hidden="true" className="py-1.75">
    <div className="skeleton h-3 w-full rounded-sm" />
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
