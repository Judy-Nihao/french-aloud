"use client";

import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { voices, type VoiceGender } from "@/lib/voices";

const groups = {
  female: {
    label: "Female voices",
    placeholder: "Choose a female voice",
    text: "text-female-text",
    filled: "bg-female-surface shadow-female-chip",
    outlined: "inset-ring inset-ring-female-text/40",
    field: "bg-female-surface",
  },
  male: {
    label: "Male voices",
    placeholder: "Choose a male voice",
    text: "text-male-text",
    filled: "bg-male-surface shadow-male-chip",
    outlined: "inset-ring inset-ring-male-text/40",
    field: "bg-male-surface",
  },
} as const;

type VoiceCardProps = {
  gender: VoiceGender;
  /** The one voice in use across both cards. */
  selectedVoiceId: string;
  onSelect: (voiceId: string) => void;
};

/**
 * One voice category: a colored chip that labels a Base UI Select. It is a
 * flat section of the reading panel. Until the group holds the voice in use
 * its chip is category text in a 1 px ring (the fill's 0.5 px hairline is too
 * faint alone); then the chip fills, "Selected" shows in the same colour and
 * the voice field takes the group's surface instead of grey.
 */
export const VoiceCard = ({
  gender,
  selectedVoiceId,
  onSelect,
}: VoiceCardProps) => {
  const group = groups[gender];
  const groupVoices = voices.filter((voice) => voice.gender === gender);
  const items = groupVoices.map((voice) => ({
    value: voice.id,
    label: voice.name,
  }));
  const value = groupVoices.some((voice) => voice.id === selectedVoiceId)
    ? selectedVoiceId
    : null;
  const selected = value !== null;

  return (
    <section
      aria-label={group.label}
      aria-current={selected || undefined}
      className="px-3.5 pt-6.5 pb-6"
    >
      <Select.Root
        items={items}
        value={value}
        onValueChange={(next) => {
          if (typeof next === "string") onSelect(next);
        }}
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <Select.Label
            className={`inline-flex h-6.5 items-center rounded-md px-2.25 text-xs font-control ${group.text} ${selected ? group.filled : group.outlined}`}
          >
            {group.label}
          </Select.Label>
          {selected ? (
            <span className={`text-meta ${group.text}`}>Selected</span>
          ) : null}
        </div>
        <Select.Trigger
          className={`flex h-9.5 w-full cursor-pointer items-center justify-between gap-2 rounded-md ${selected ? group.field : "bg-tray"} pr-2.5 pl-3 text-left text-sm text-strong transition-[background-color,box-shadow] duration-150 outline-none hover:bg-white hover:shadow-raised focus-visible:bg-white focus-visible:shadow-field-focus data-popup-open:bg-white data-popup-open:shadow-field-focus motion-reduce:transition-none`}
        >
          <Select.Value
            placeholder={group.placeholder}
            className="min-w-0 truncate data-placeholder:text-body"
          />
          <Select.Icon className="shrink-0 text-muted transition-[rotate] duration-150 data-popup-open:rotate-180 motion-reduce:transition-none">
            <ChevronDown className="size-3.5" aria-hidden="true" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            sideOffset={6}
            alignItemWithTrigger={false}
            className="z-30 outline-none"
          >
            {/* Match the trigger width; Base UI measures it into --anchor-width. */}
            <Select.Popup className="w-(--anchor-width) rounded-xl bg-white p-1 shadow-floating outline-none">
              <Select.List>
                {items.map((item) => (
                  <Select.Item
                    key={item.value}
                    value={item.value}
                    className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm text-strong outline-none select-none data-highlighted:bg-tray"
                  >
                    <Select.ItemText>{item.label}</Select.ItemText>
                    <Select.ItemIndicator className="shrink-0">
                      <Check className="size-3.5" aria-hidden="true" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </section>
  );
};
