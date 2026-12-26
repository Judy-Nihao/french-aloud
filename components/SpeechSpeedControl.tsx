type SpeechSpeedControlProps = {
  value: number;
  disabled?: boolean;
  onChange: (speed: number) => void;
};

const minSpeed = 0.7;
const maxSpeed = 1.2;
const speedStep = 0.05;

// One literal class per step so Tailwind can see them; 0.7× to 1.2× is 10 steps.
const fillWidths = [
  "w-0",
  "w-1/10",
  "w-1/5",
  "w-3/10",
  "w-2/5",
  "w-1/2",
  "w-3/5",
  "w-7/10",
  "w-4/5",
  "w-9/10",
  "w-full",
];

// Six evenly spaced ticks; 1× falls on the fourth (60%).
const marks = ["0.7×", "", "", "1×", "", "1.2×"];

export const speedFillClass = (speed: number) =>
  fillWidths[
    Math.min(
      fillWidths.length - 1,
      Math.max(0, Math.round((speed - minSpeed) / speedStep)),
    )
  ];

export const SpeechSpeedControl = ({
  value,
  disabled = false,
  onChange,
}: SpeechSpeedControlProps) => {
  return (
    // The last block sits on the panel edge and its small grey scale reads
    // lighter than the label above, so it gets more room below (28 px).
    <div className="px-3.5 pt-5 pb-7">
      <div className="flex items-baseline justify-between gap-4">
        <label
          className="text-sm font-medium text-strong"
          htmlFor="playback-speed"
        >
          Playback speed
        </label>
        <output
          className="text-2xl/7.5 font-normal tracking-tight text-strong tabular-nums"
          htmlFor="playback-speed"
        >
          {formatSpeed(value)}
        </output>
      </div>

      <div className="relative mt-4.25 h-4.5 lg:mt-3">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-tray shadow-pressed"
        >
          {/* The fill ends under the thumb center: steps of the track minus one
              thumb width, plus half a thumb (9 px) of right padding. */}
          <div className="absolute inset-y-0 right-4.5 left-0">
            <div
              className={`box-content h-full rounded-full bg-accent pr-2.25 ${speedFillClass(value)}`}
            />
          </div>
        </div>
        <input
          id="playback-speed"
          className="speed-slider absolute inset-x-0 top-1/2 h-8 w-full -translate-y-1/2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          type="range"
          min={minSpeed}
          max={maxSpeed}
          step={speedStep}
          value={value}
          disabled={disabled}
          aria-valuetext={formatSpeed(value)}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </div>

      <div
        className="mt-1 flex justify-between text-xs/3.5 text-muted tabular-nums"
        aria-hidden="true"
      >
        {marks.map((mark, index) => (
          <span
            key={index}
            className="flex w-4.5 flex-col items-center gap-0.5"
          >
            <span className="h-1 w-px bg-tick" />
            {mark || "\u00a0"}
          </span>
        ))}
      </div>
    </div>
  );
};

// 0.7×, 0.75×, 1×, 1.05×: two decimals at most, no trailing zeros.
const formatSpeed = (speed: number) => `${Number(speed.toFixed(2))}×`;
