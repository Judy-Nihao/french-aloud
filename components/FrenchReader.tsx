"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ArrowLeft, Eraser, Settings } from "lucide-react";
import { AccessSettings } from "@/components/AccessSettings";
import { useAccessToken } from "@/components/useAccessToken";
import { PlayAudioButton } from "@/components/PlayAudioButton";
import { StatusToast, type StatusToastMessage } from "@/components/StatusToast";
import { SpeechSpeedControl } from "@/components/SpeechSpeedControl";
import { Button } from "@/components/ui/Button";
import { CopyTextButton } from "@/components/CopyTextButton";
import { PasteTextButton } from "@/components/PasteTextButton";
import { RecentReadings } from "@/components/RecentReadings";
import { TranslationPreview } from "@/components/TranslationPreview";
import { FuriganaCard } from "@/components/FuriganaCard";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useTranslation } from "@/components/useTranslation";
import {
  LANGUAGE_KEY,
  parseReadingLanguage,
  samples,
  textAfterSwitch,
  readingLanguages,
  type ReadingLanguage,
} from "@/lib/reading-language";
import {
  addReading,
  parseReadings,
  HISTORY_KEY,
  type Reading,
} from "@/lib/reading-history";

import type { TranslationLanguage } from "@/lib/translation-client";
import { listenedKey, translationTarget } from "@/lib/translation-target";
import { voices, defaultVoiceId } from "@/lib/voices";
import { VoiceCard } from "@/components/VoiceCard";

export const FrenchReader = () => {
  const editorRef = useRef<HTMLTextAreaElement>(null);
  // The page opens with the French sample as real, editable text.
  const [text, setText] = useState<string>(samples.fr.text);
  const [language, setLanguage] = useState<ReadingLanguage>("fr");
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
    try {
      const saved = parseReadingLanguage(localStorage.getItem(LANGUAGE_KEY));
      setLanguage(saved);
      setText((current) => textAfterSwitch(current, "fr", saved));
    } catch {
      // Without storage the page stays in French for this visit.
    }
  }, []);

  const changeLanguage = (next: ReadingLanguage) => {
    setText((current) => textAfterSwitch(current, language, next));
    setLanguage(next);
    setStatus(null);
    setCacheStatus(null);
    try {
      localStorage.setItem(LANGUAGE_KEY, next);
    } catch {
      // The choice still applies for this visit.
    }
  };
  const languageCopy = readingLanguages[language];
  // Empty editor: the cards and Play use the sample sentence.
  // 中／EN of the Translate card; the furigana hint follows it.
  const [translationLanguage, setTranslationLanguage] =
    useState<TranslationLanguage>("zh");
  // Texts the user pressed Play for; only these (and the sample) translate.
  const [listened, setListened] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const translation = useTranslation({
    text: translationTarget(text, language, listened),
    source: language,
    accessToken: access.token,
    disabled: !access.allowed,
  });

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
        <nav
          aria-label="App"
          className="flex h-9.5 items-center justify-between gap-3 px-1.5 md:px-0 lg:justify-end"
        >
          <button
            type="button"
            // 38 px square with a 10 px radius, as Master UI default buttons;
            // no built-in radius is 10 px.
            className="btn-sm size-9.5 btn-quiet rounded-[10px] px-0"
            aria-label={access.open ? "Back to reading" : "Settings"}
            aria-expanded={access.open}
            aria-controls="access-settings-panel"
            onClick={() => {
              setStatus(null);
              access.setOpen(!access.open);
            }}
          >
            {access.open ? (
              <ArrowLeft className="size-5" aria-hidden="true" />
            ) : (
              <Settings className="size-5" aria-hidden="true" />
            )}
          </button>
        </nav>
        {/* Stacked above the editor; only the switch itself takes clicks, so
            the Recent tab beside it stays reachable. lg:mb-1 keeps the larger
            desktop title centred on the Recent tab (1 px apart, as on phones). */}
        <div className="pointer-events-none relative z-10 mx-1.5 mt-4 mb-2 md:mx-0 lg:mb-1">
          <LanguageSwitcher value={language} onChange={changeLanguage} />
        </div>
      </header>
      <AccessSettings access={access} />
      <section id="reading-panel" aria-label="Reading" hidden={access.open}>
        {/* Phones: one floor panel; every block is a flat section of this one
            sheet, split by dividers, 16 px insets. From lg (2026-12-27 desktop
            design) the wrapper drops its sheet and holds two: reading on the
            left with the Recent tab on its square top-right corner, voice and
            speed in a 400 px panel on the right, 32 px apart. Desktop insets
            are 28 px left and right, 32 px at the top and bottom panel edges
            and 24 px beside each divider. Flex
            lives on this wrapper so it never overrides the section's `hidden`.
            Dividers use the full contour (0.12 alpha, Master UI line-divider). */}
        <div className="relative sheet rounded-tr-none lg:flex lg:items-start lg:gap-8 lg:rounded-none lg:bg-none lg:shadow-none">
          <div className="divide-y divide-contour lg:relative lg:min-w-0 lg:flex-1 lg:sheet lg:rounded-tr-none">
            {/* From lg the two inner blocks dissolve into one grid: Play on the
                left under the editor, Copy and Clear on the right (Paste is
                phone-only). A grid column list (Play-width column, fluid
                column) has no built-in class. Tab order stays editor, Copy,
                Clear, Play, the phone order. Play is 144 px (w-36): room for
                its widest label, Playing… (126.5 px measured), so the button
                never changes width.
                pb-7.25 (29 px) puts the divider below on the same line as the
                right panel's divider under Male voices. */}
            <div className="lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-4 lg:px-7 lg:pt-8 lg:pb-7.25">
              <div className="px-3.5 pt-3.5 pb-4 lg:contents">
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
                    // Restoring fills the editor only; the reading language
                    // stays the one the user chose.
                    access.setOpen(false);
                    setText(savedText);
                    setStatus(null);
                    setCacheStatus(null);
                  }}
                />
                <textarea
                  ref={editorRef}
                  aria-label={languageCopy.textLabel}
                  lang={language}
                  id="french-text"
                  className="block field-sizing-content min-h-26 w-full resize-none overflow-y-auto rounded-md bg-tray px-3 py-2.5 text-base/7 font-normal text-strong transition-[background-color,box-shadow] duration-150 outline-none placeholder:text-muted focus:bg-white focus:shadow-field-focus motion-reduce:transition-none lg:col-span-2 lg:min-h-32 lg:px-5 lg:py-4 lg:text-lg/8"
                  placeholder={languageCopy.placeholder}
                  rows={3}
                  value={text}
                  onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
                    setText(event.target.value);
                    setStatus(null);
                    setCacheStatus(null);
                  }}
                  onPaste={(event) => {
                    // Drop whitespace around pasted text; inner blank lines stay.
                    const pastedText =
                      event.clipboardData.getData("text/plain");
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
                <div className="mt-2 flex items-center justify-between gap-1 lg:col-start-2 lg:row-start-2 lg:mt-0 lg:justify-end">
                  <div className="flex items-center gap-1">
                    {/* Paste replaces the whole text and leaves the keyboard
                        closed. Phones only: desktops paste with the keyboard. */}
                    <span className="contents lg:hidden">
                      <PasteTextButton
                        onPaste={(pastedText) => {
                          setText(pastedText);
                          setStatus(null);
                          setCacheStatus(null);
                        }}
                      />
                    </span>
                    <CopyTextButton key={editorContentKey} text={text} />
                  </div>
                  <Button
                    disabled={!text}
                    onClick={() => {
                      setText("");
                      setStatus(null);
                      setCacheStatus(null);
                      editorRef.current?.focus();
                    }}
                  >
                    <Eraser className="size-3.5" aria-hidden="true" />
                    Clear
                  </Button>
                </div>
              </div>
              <div className="px-3.5 pb-6.5 lg:contents">
                {access.loaded && !access.allowed ? (
                  <p className="mb-2 text-meta text-muted lg:col-span-2 lg:mb-0">
                    Add an access token in Settings to read aloud and translate.
                  </p>
                ) : null}

                <div className="lg:col-start-1 lg:row-start-2 lg:w-36">
                  <PlayAudioButton
                    key={`${language}:${selectedVoiceId}:${editorContentKey}:${access.revision}:${access.open}`}
                    language={language}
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
                    onListen={(listenedText) =>
                      setListened((current) => {
                        const key = listenedKey(listenedText, language);
                        return current.has(key)
                          ? current
                          : new Set(current).add(key);
                      })
                    }
                    onPlaybackStart={(playedText) =>
                      saveReadings(
                        addReading(
                          readingsRef.current,
                          playedText,
                          Date.now(),
                          language,
                        ),
                      )
                    }
                  />
                </div>
              </div>
            </div>

            {language === "ja" ? (
              <FuriganaCard
                active={translation.active}
                state={translation.state}
                language={translationLanguage}
              />
            ) : null}

            <TranslationPreview
              active={translation.active}
              state={translation.state}
              onRetry={translation.retry}
              language={translationLanguage}
              onLanguageChange={setTranslationLanguage}
              className="lg:px-7 lg:pt-6 lg:pb-10.5"
            />
          </div>

          <div className="divide-y divide-contour border-t border-contour lg:w-100 lg:shrink-0 lg:sheet lg:border-t-0 lg:*:px-7 lg:*:py-6 lg:*:first:pt-8 lg:*:last:pt-4.5 lg:*:last:pb-8">
            {(["female", "male"] as const).map((gender) => (
              <VoiceCard
                key={gender}
                gender={gender}
                selectedVoiceId={selectedVoiceId}
                onSelect={(voiceId) => {
                  setSelectedVoiceId(voiceId);
                  setStatus(null);
                  setCacheStatus(null);
                }}
              />
            ))}

            <SpeechSpeedControl value={speed} onChange={setSpeed} />
          </div>
        </div>

        <div aria-live="polite">
          {cacheStatus ? (
            <p className="mx-1.5 my-4 text-meta text-muted">
              API ·{" "}
              {cacheStatus === "hit" ? "Cached audio" : "New audio generated"}
            </p>
          ) : null}
        </div>
      </section>
      <StatusToast status={status} />
    </>
  );
};
