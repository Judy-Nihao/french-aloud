"use client";

import { Drawer } from "@base-ui/react/drawer";
import { useEffect, useState } from "react";
import { History, X } from "lucide-react";
import type { Reading } from "@/lib/reading-history";
import type { ReadingLanguage } from "@/lib/reading-language";

export const RecentReadings = ({
  readings,
  onRestore,
  onRemove,
  storageError,
  selectedText,
}: {
  readings: Reading[];
  onRestore: (text: string, language: ReadingLanguage) => void;
  onRemove: (text: string) => void;
  selectedText: string;
  storageError: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return (
    <Drawer.Root
      open={open}
      onOpenChange={setOpen}
      swipeDirection={desktop ? "right" : "down"}
    >
      {/* Lime tab fixed to the editor card's top-right corner (the card squares
          that corner). 52 px left padding leaves room for the curved edge. */}
      <Drawer.Trigger
        className="group absolute -top-11 -right-px inline-flex min-h-11 cursor-pointer items-center justify-center py-2 pr-5 pl-13 text-sm font-medium whitespace-nowrap text-strong focus-ring"
        aria-label={`Recent readings (${readings.length})`}
      >
        <svg
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
          viewBox="0 0 167.1 44"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 44 C38 44 26 0 52 0 H143.1 Q167.1 0 167.1 24 V44 Z"
            className="fill-accent transition-colors duration-150 group-hover:fill-accent-active group-active:fill-accent-active motion-reduce:transition-none"
          />
        </svg>
        <span className="relative inline-flex items-center gap-1.5">
          <History className="size-4" aria-hidden="true" />
          Recent
          <span
            aria-hidden="true"
            className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-lg bg-tray px-1.25 text-caption font-control text-body tabular-nums shadow-badge"
          >
            {readings.length}
          </span>
        </span>
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className="reading-drawer-backdrop fixed inset-0 z-40 bg-strong/20" />
        <Drawer.Viewport
          className={`fixed inset-0 z-50 flex ${desktop ? "justify-end" : "items-end"}`}
        >
          <Drawer.Popup
            className={`reading-drawer-popup flex flex-col bg-white text-strong shadow-floating outline-none ${desktop ? "h-full w-96 max-w-full" : "max-h-[85dvh] w-full rounded-t-sheet"}`}
          >
            <Drawer.Content className="flex min-h-0 flex-1 flex-col">
              {!desktop && (
                <div
                  className="mx-auto mt-3 h-1 w-10 rounded-full bg-tray"
                  aria-hidden="true"
                />
              )}
              <div className="px-6 pt-5 pb-4">
                <div className="flex items-center justify-between gap-3">
                  <Drawer.Title className="text-lg font-medium text-strong">
                    Recent readings
                  </Drawer.Title>
                  <Drawer.Close
                    className="btn-sm size-8 raised px-0 text-muted hover:text-strong hover:shadow-raised-hover"
                    aria-label="Close recent readings"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </Drawer.Close>
                </div>
                <Drawer.Description className="mt-1 text-meta text-muted">
                  Your last 10 texts, saved in this browser.
                </Drawer.Description>
                {storageError && (
                  <p role="status" className="mt-2 text-meta text-muted">
                    Browser storage is unavailable. History lasts for this visit
                    only.
                  </p>
                )}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6">
                {!readings.length && (
                  <p className="py-8 text-meta text-muted">
                    Texts appear here when playback starts.
                  </p>
                )}
                <ol className="grid gap-2 px-0.5 pt-0.5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                  {readings.map((reading) => {
                    const selected = selectedText.trim() === reading.text;
                    return (
                      <li key={reading.text} className="relative">
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            onRestore(reading.text, reading.language ?? "fr");
                            setOpen(false);
                          }}
                          className="w-full cursor-pointer rounded-2xl raised p-4 pr-14 text-left text-body focus-ring transition-[background-color,box-shadow] duration-150 hover:shadow-raised-hover aria-pressed:bg-tray aria-pressed:bg-none aria-pressed:text-strong aria-pressed:shadow-pressed motion-reduce:transition-none"
                        >
                          <span
                            lang={reading.language ?? "fr"}
                            className="block leading-7 wrap-break-word whitespace-pre-wrap"
                          >
                            {reading.text}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="absolute top-1/2 right-2 btn-sm size-8 -translate-y-1/2 btn-quiet px-0"
                          aria-label={`Delete reading: ${reading.text}`}
                          onClick={() => onRemove(reading.text)}
                        >
                          <X className="size-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
};
