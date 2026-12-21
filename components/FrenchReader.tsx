"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ArrowLeft, ChevronDown, Eraser, Settings } from "lucide-react";
import { AccessSettings } from "@/components/AccessSettings";
import { useAccessToken } from "@/components/useAccessToken";
import { PlayAudioButton } from "@/components/PlayAudioButton";
import { StatusToast, type StatusToastMessage } from "@/components/StatusToast";
import { SpeechSpeedControl } from "@/components/SpeechSpeedControl";
import { Button } from "@/components/ui/Button";
import { CopyTextButton } from "@/components/CopyTextButton";
import { RecentReadings } from "@/components/RecentReadings";
import { TranslationPreview } from "@/components/TranslationPreview";
import {
  addReading,
  parseReadings,
  HISTORY_KEY,
  type Reading,
} from "@/lib/reading-history";

import { voices, defaultVoiceId, type VoiceGender } from "@/lib/voices";

const voiceGroups: Array<{
  gender: VoiceGender;
  label: string;
  labelClassName: string;
  selectedClassName: string;
  selectedLabelClassName: string;
  selectedControlClassName: string;
  placeholder: string;
}> = [
  {
    selectedControlClassName:
      "border-female-border focus:border-female-selected focus:ring-female-label",
    gender: "female",
    label: "Female voices",
    labelClassName: "bg-female-label text-female-ink",
    selectedClassName: "border-female-border bg-surface",
    selectedLabelClassName: "text-female-selected",
    placeholder: "Choose a female voice",
  },
  {
    selectedControlClassName:
      "border-male-border focus:border-male-selected focus:ring-male-label",
    gender: "male",
    label: "Male voices",
    labelClassName: "bg-male-label text-male-ink",
    selectedClassName: "border-male-border bg-surface",
    selectedLabelClassName: "text-male-selected",
    placeholder: "Choose a male voice",
  },
];

export const FrenchReader = () => {
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [selectedVoiceId, setSelectedVoiceId] = useState(defaultVoiceId);
  const [status, setStatus] = useState<StatusToastMessage | null>(null);
  const [cacheStatus, setCacheStatus] = useState<"hit" | "miss" | null>(null);
  const [speed, setSpeed] = useState(1);
  const [readings, setReadings] = useState<Reading[]>([]);
  const readingsRef = useRef<Reading[]>([]);
  const [storageError, setStorageError] = useState(false);
  const access = useAccessToken(() => {
    setStatus(null);
    setCacheStatus(null);
  });

  useEffect(() => {
    try {
      const saved = parseReadings(localStorage.getItem(HISTORY_KEY));
      readingsRef.current = saved;
      // Restore browser-only storage after hydration, keeping server markup deterministic.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setReadings(saved);
    } catch {
      setStorageError(true);
    }
  }, []);

  const saveReadings = (next: Reading[]) => {
    readingsRef.current = next;
    setReadings(next);
    try {
      if (next.length) localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      else localStorage.removeItem(HISTORY_KEY);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  };

  const selectedVoice =
    voices.find((voice) => voice.id === selectedVoiceId) ?? null;

  // Keys ignore surrounding whitespace, so trimming on blur does not remount
  // the buttons between mousedown and click and swallow that click.
  const editorContentKey = text.trim();

  return (
    <>
      <header>
        <div>
          <h1 className="relative isolate inline-block max-w-full py-3 pr-7 pl-4 text-left font-heading text-4xl leading-tight font-bold tracking-tight text-ink italic md:py-4 md:pr-10 md:pl-5 md:text-[2.75rem]">
            <svg
              className="pointer-events-none absolute inset-0 -z-10 h-full w-full mask-[linear-gradient(to_right,black_60%,rgb(0_0_0/0.85)_73%,rgb(0_0_0/0.35)_90%,transparent_100%)] fill-heading-accent"
              viewBox="0 0 400 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M30 25 C95 22 260 2 340 2 C374 2 398 22 398 50 C398 78 374 98 340 98 C260 98 95 78 30 75 C13 74 2 64 2 50 C2 36 13 26 30 25 Z" />
            </svg>
            French Aloud
          </h1>
          <div className="absolute -top-11 right-[-0.5px] left-0 flex translate-y-[-0.5px] items-center justify-end gap-1 md:gap-3">
            <button
              type="button"
              className="group inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-secondary transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none active:text-ink motion-reduce:transition-none"
              aria-label={access.open ? "Back to reading" : "Settings"}
              aria-expanded={access.open}
              aria-controls="access-settings-panel"
              onClick={() => {
                setStatus(null);
                access.setOpen(!access.open);
              }}
            >
              {access.open ? (
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Settings className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="inline-block transition-transform duration-150 motion-safe:group-hover:scale-105 motion-reduce:transition-none">
                {access.open ? (
                  <>
                    <span className="md:hidden">Back</span>
                    <span className="hidden md:inline">Back to reading</span>
                  </>
                ) : (
                  "Settings"
                )}
              </span>
            </button>
            <RecentReadings
              readings={readings}
              storageError={storageError}
              selectedText={text}
              onRemove={(removedText) =>
                saveReadings(
                  readingsRef.current.filter(
                    (reading) => reading.text !== removedText,
                  ),
                )
              }
              onRestore={(savedText) => {
                access.setOpen(false);
                setText(savedText);
                setStatus(null);
                setCacheStatus(null);
              }}
            />
          </div>
        </div>
      </header>
      <AccessSettings access={access} />
      <section
        id="reading-panel"
        aria-label="Reading"
        hidden={access.open}
        className="mt-5"
      >
        {/* Desktop: text and translation on the left, voice and speed on the right.
            Flex lives on this wrapper so it never overrides the section's `hidden`. */}
        <div className="lg:flex lg:items-start lg:gap-10">
          <div className="lg:min-w-0 lg:flex-1">
            <div className="rounded-control border border-border bg-surface shadow-control focus-within:border-muted focus-within:ring-4 focus-within:ring-soft">
              <textarea
                ref={editorRef}
                aria-label="French text"
                id="french-text"
                className="block field-sizing-content min-h-32 w-full resize-none overflow-y-auto rounded-t-control bg-transparent px-4 pt-4 pb-2 leading-8 text-ink outline-none placeholder:text-placeholder md:text-lg lg:min-h-50"
                placeholder="Type or paste a French phrase…"
                rows={4}
                value={text}
                onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
                  setText(event.target.value);
                  setStatus(null);
                  setCacheStatus(null);
                }}
                onPaste={(event) => {
                  // Drop whitespace around pasted text; inner blank lines stay.
                  const pastedText = event.clipboardData.getData("text/plain");
                  const cleanText = pastedText.trim();
                  if (cleanText === pastedText) return;

                  event.preventDefault();
                  const editor = event.currentTarget;
                  editor.setRangeText(
                    cleanText,
                    editor.selectionStart,
                    editor.selectionEnd,
                    "end",
                  );
                  setText(editor.value);
                  setStatus(null);
                  setCacheStatus(null);
                }}
                onBlur={(event) => {
                  // Trailing spaces stay while typing and go when the editor loses focus.
                  setText(event.currentTarget.value.trim());
                }}
              />
              <div className="flex flex-wrap items-center justify-end gap-1 px-2 pb-2">
                <CopyTextButton key={editorContentKey} text={text} />
                <Button
                  disabled={!text}
                  onClick={() => {
                    setText("");
                    setStatus(null);
                    setCacheStatus(null);
                    editorRef.current?.focus();
                  }}
                >
                  <Eraser className="h-4 w-4" aria-hidden="true" />
                  Clear
                </Button>
              </div>
            </div>
            {access.loaded && !access.allowed ? (
              <p className="mt-3 text-sm text-secondary">
                Add an access token in Settings to read aloud and translate.
              </p>
            ) : null}

            <PlayAudioButton
              key={`${selectedVoiceId}:${editorContentKey}:${access.revision}:${access.open}`}
              accessToken={access.token}
              disabled={!access.allowed}
              onAccessError={access.onAccessError}
              text={text}
              voiceId={selectedVoice?.id ?? null}
              voiceName={selectedVoice?.name ?? null}
              speed={speed}
              onStatusChange={(state, message) => {
                setStatus(message ? { state, message } : null);
              }}
              onCacheStatusChange={setCacheStatus}
              onPlaybackStart={(playedText) =>
                saveReadings(addReading(readingsRef.current, playedText))
              }
            />

            <TranslationPreview
              text={text}
              accessToken={access.token}
              disabled={!access.allowed}
            />
          </div>

          <div className="lg:w-90 lg:shrink-0">
            <div className="mt-5 lg:mt-0">
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-1 lg:gap-3">
                {voiceGroups.map((group) => {
                  const groupVoices = voices.filter(
                    (voice) => voice.gender === group.gender,
                  );
                  const selectId = `${group.gender}-voice`;
                  const selectedGroupVoice = groupVoices.some(
                    (voice) => voice.id === selectedVoiceId,
                  )
                    ? selectedVoiceId
                    : "";
                  const isSelected = Boolean(selectedGroupVoice);

                  return (
                    <div
                      key={group.gender}
                      className={`rounded-control border p-3 transition-colors duration-200 motion-reduce:transition-none ${
                        isSelected
                          ? group.selectedClassName
                          : "border-border bg-surface"
                      }`}
                      aria-current={isSelected ? "true" : undefined}
                    >
                      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
                        <label
                          className={`inline-flex min-h-8 items-center rounded-md px-3 py-1.5 font-medium md:text-sm ${group.labelClassName}`}
                          htmlFor={selectId}
                        >
                          {group.label}
                        </label>

                        {isSelected ? (
                          <span
                            className={`font-semibold md:text-xs ${group.selectedLabelClassName}`}
                          >
                            Selected
                          </span>
                        ) : null}
                      </div>

                      <div className="relative">
                        <select
                          id={selectId}
                          className={`min-h-12 w-full cursor-pointer appearance-none rounded-lg border bg-control-surface px-4 py-3 pr-11 font-medium text-control-ink transition-colors duration-150 outline-none hover:bg-control-hover focus:ring-2 md:text-sm ${
                            isSelected
                              ? group.selectedControlClassName
                              : "border-control-outline focus:border-control-focus focus:ring-control-soft"
                          }`}
                          value={selectedGroupVoice ?? ""}
                          onChange={(event) => {
                            setSelectedVoiceId(event.target.value);
                            setStatus(null);
                            setCacheStatus(null);
                          }}
                        >
                          <option value="" disabled>
                            {group.placeholder}
                          </option>
                          {groupVoices.map((voice) => (
                            <option key={voice.id} value={voice.id}>
                              {voice.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-control-muted"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <SpeechSpeedControl value={speed} onChange={setSpeed} />

            <div aria-live="polite">
              {cacheStatus ? (
                <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1 font-medium text-control-muted md:text-xs">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-control-dot"
                    aria-hidden="true"
                  />
                  API ·{" "}
                  {cacheStatus === "hit"
                    ? "Cached audio"
                    : "New audio generated"}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </section>
      <StatusToast status={status} />
    </>
  );
};
