export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  /** Spoken name when the visible label is an abbreviation. */
  name?: string;
  lang?: string;
};

type SegmentedControlProps<T extends string> = {
  /** Radio group name; unique on the page. */
  name: string;
  label: string;
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
};

/**
 * Master UI segmented control: native radios inside labels, so arrow keys
 * and screen readers treat it as one radio group. 32 px tall: two 56 px
 * items in a tray with 3 px padding and a 2 px gap.
 */
export const SegmentedControl = <T extends string>({
  name,
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) => (
  <div
    role="radiogroup"
    aria-label={label}
    // Items are 8 px (design note); the tray is concentric: 8 px + 3 px inset
    // = 11 px, which no built-in radius gives.
    className="inline-flex h-8 shrink-0 gap-0.5 rounded-[11px] bg-tray p-0.75"
  >
    {options.map((option) => (
      <label
        key={option.value}
        lang={option.lang}
        className="inline-flex w-14 cursor-pointer items-center justify-center rounded-lg px-3 text-xs font-control text-muted transition-[color,background-color,box-shadow] duration-150 select-none hover:text-strong has-checked:raised has-checked:text-strong has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus motion-reduce:transition-none"
      >
        <input
          type="radio"
          className="sr-only"
          name={name}
          value={option.value}
          checked={option.value === value}
          aria-label={option.name}
          onChange={() => onChange(option.value)}
        />
        {option.label}
      </label>
    ))}
  </div>
);
