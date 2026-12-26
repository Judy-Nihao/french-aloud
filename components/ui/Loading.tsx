/**
 * One full-width Master UI skeleton bar as tall as the 16 px text it stands
 * for. With 5 px above and below it fills 26 px, one 16/26 line.
 */
export const SkeletonLines = () => (
  <div aria-hidden="true" className="py-1.25">
    <div className="skeleton h-4 w-full rounded-sm" />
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
