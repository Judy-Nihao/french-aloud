// Lucide Audio Lines; each bar pulses on its own delay (see .audio-lines in
// globals.css). Reduced motion keeps the static icon.
const bars = [
  "M2 10v3",
  "M6 6v11",
  "M10 3v18",
  "M14 8v7",
  "M18 5v13",
  "M22 10v3",
];

export const AudioLinesIcon = () => (
  <svg
    className="audio-lines size-4.5 shrink-0"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    viewBox="0 0 24 24"
  >
    {bars.map((d) => (
      <path key={d} d={d} />
    ))}
  </svg>
);
