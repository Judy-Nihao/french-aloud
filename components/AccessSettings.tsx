"use client";

import { CircleCheck, CircleX, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { useAccessToken } from "@/components/useAccessToken";

type Props = { access: ReturnType<typeof useAccessToken> };

// Only a settled result gets a visible mark; an empty or unchecked field has
// none, since a lone grey circle before the label read as a checkbox.
const statusBadges = {
  ready: { Icon: CircleCheck, text: "Verified", tone: "text-success" },
  invalid: { Icon: CircleX, text: "Not accepted", tone: "text-error" },
} as const;

export const AccessSettings = ({ access }: Props) => {
  const badge =
    access.tokenStatus === "ready" || access.tokenStatus === "invalid"
      ? statusBadges[access.tokenStatus]
      : null;
  const statusText = !access.loaded
    ? "Loading"
    : access.busy
      ? "Checking"
      : (badge?.text ?? "Not verified");
  return (
    <section
      id="access-settings-panel"
      className="max-w-xl sheet p-4.5"
      aria-labelledby="access-settings-heading"
      hidden={!access.open}
    >
      <h2
        id="access-settings-heading"
        className="text-lg font-medium text-strong"
      >
        Settings
      </h2>
      <form
        className="mt-4 grid gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void access.testAndSave();
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="access-token"
            className="text-sm font-medium text-strong"
          >
            Access token
          </label>
          {badge ? (
            <span
              aria-hidden="true"
              className={`inline-flex items-center gap-1 text-meta ${badge.tone}`}
            >
              <badge.Icon className="size-3.5 shrink-0" />
              {badge.text}
            </span>
          ) : null}
        </div>
        <span id="access-token-status" role="status" className="sr-only">
          {statusText}
        </span>
        <div className="relative">
          <KeyRound
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-muted"
          />
          <input
            id="access-token"
            type="password"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Paste your access token"
            className="h-11 w-full rounded-md bg-tray pr-3 pl-9 text-sm text-strong transition-[background-color,box-shadow] duration-150 outline-none placeholder:text-muted focus:bg-white focus:shadow-field-focus disabled:text-disabled aria-invalid:bg-error-surface motion-reduce:transition-none"
            value={access.draft}
            disabled={!access.loaded || access.busy}
            onChange={(event) => access.setDraft(event.target.value)}
            aria-describedby="access-token-status access-storage-note"
            aria-invalid={access.tokenStatus === "invalid"}
          />
        </div>
        <p
          id="access-storage-note"
          className="max-w-prose text-meta text-muted"
        >
          Saved only in this browser.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            type="submit"
            disabled={!access.loaded || access.busy || !access.draft.trim()}
          >
            {access.busy ? "Checking…" : "Confirm"}
          </Button>
          <Button disabled={!access.loaded} onClick={access.clear}>
            Clear
          </Button>
        </div>
      </form>
      <div role="status" className="text-meta text-muted">
        {access.message ? <p className="mt-4">{access.message}</p> : null}
      </div>
    </section>
  );
};
