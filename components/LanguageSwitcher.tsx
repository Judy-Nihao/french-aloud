"use client";

import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { readingLanguages, type ReadingLanguage } from "@/lib/reading-language";

const order: ReadingLanguage[] = ["fr", "ja"];
const items = order.map((value) => ({
  value,
  label: readingLanguages[value].name,
}));

type LanguageSwitcherProps = {
  value: ReadingLanguage;
  onChange: (language: ReadingLanguage) => void;
};

/**
 * The page title is the language switch: one button reading "Read aloud in"
 * over the language name, its flag and a chevron. It opens a two-option
 * listbox. Switching swaps the whole tool (Japanese adds Furigana), so it
 * is not a segmented control like 中｜EN.
 */
export const LanguageSwitcher = ({
  value,
  onChange,
}: LanguageSwitcherProps) => {
  const current = readingLanguages[value];
  return (
    <Select.Root
      items={items}
      value={value}
      onValueChange={(next) => {
        if (next === "fr" || next === "ja") onChange(next);
      }}
    >
      <h1 className="font-heading text-2xl/7.5 font-bold tracking-tight text-strong">
        <Select.Trigger
          aria-label={`Read aloud in: ${current.name}`}
          className="group pointer-events-auto inline-block cursor-pointer rounded-xl text-left focus-ring"
        >
          <span className="mb-0.5 block font-sans text-sm font-medium tracking-normal text-muted">
            Read aloud in
          </span>
          <span className="flex items-center gap-1.5">
            <span lang={value} className="highlight">
              {current.name}
            </span>
            <span aria-hidden="true" className="font-emoji text-[0.8em]/none">
              {current.flag}
            </span>
            <ChevronDown
              className="size-5.5 stroke-[2.25] transition-[rotate] duration-150 group-data-popup-open:rotate-x-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </span>
        </Select.Trigger>
      </h1>
      <Select.Portal>
        <Select.Positioner
          side="bottom"
          align="start"
          sideOffset={8}
          alignItemWithTrigger={false}
          className="z-30 outline-none"
        >
          <Select.Popup className="w-55 rounded-2xl bg-white p-1 shadow-floating outline-none">
            <Select.List>
              {items.map((item) => (
                <Select.Item
                  key={item.value}
                  value={item.value}
                  lang={item.value}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-2 py-1 text-sm text-strong outline-none select-none data-highlighted:bg-tray data-selected:bg-tray"
                >
                  <span aria-hidden="true" className="font-emoji text-lg/none">
                    {readingLanguages[item.value].flag}
                  </span>
                  <Select.ItemText>{item.label}</Select.ItemText>
                  <Select.ItemIndicator className="ml-auto shrink-0">
                    <Check className="size-3.5" aria-hidden="true" />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
};
