/** Two Master UI skeleton bars, 100% and about 62% wide. */
export const SkeletonLines = () => (
  <div aria-hidden="true" className="flex flex-col gap-1.5 py-0.5">
    <div className="skeleton h-2.5 w-full rounded-md" />
    <div className="skeleton h-2.5 w-3/5 rounded-md" />
  </div>
);

/** 12 px ring spinner beside a card heading while it loads. */
export const HeadingSpinner = ({ label }: { label: string }) => (
  <span
    role="status"
    aria-label={label}
    className="spinner size-3 rounded-full"
  />
);
