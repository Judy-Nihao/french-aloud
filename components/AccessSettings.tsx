"use client";

import { Circle, CircleCheck, CircleX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { useAccessToken } from "@/components/useAccessToken";

type Props = { access: ReturnType<typeof useAccessToken> };

export const AccessSettings = ({ access }: Props) => {
  const StatusIcon =
    access.tokenStatus === "ready"
      ? CircleCheck
      : access.tokenStatus === "invalid"
        ? CircleX
        : Circle;
  const statusText = !access.loaded
    ? "Loading"
    : access.busy
      ? "Checking"
      : access.tokenStatus === "ready"
        ? "Ready"
        : access.tokenStatus === "invalid"
          ? "Invalid"
          : "Not verified";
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
        className="mt-4 grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void access.testAndSave();
        }}
      >
        <label
          htmlFor="access-token"
          className="inline-flex items-center gap-2 text-sm font-medium text-strong"
          data-token-status={access.tokenStatus}
        >
          <StatusIcon
            className={`size-4 shrink-0 ${access.tokenStatus === "ready" ? "text-success" : access.tokenStatus === "invalid" ? "text-error" : "text-muted"}`}
            aria-hidden="true"
          />
          Access token
        </label>
        <span id="access-token-status" role="status" className="sr-only">
          {statusText}
        </span>
        <input
          id="access-token"
          type="password"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="h-9.5 w-full rounded-control bg-tray px-3 text-sm text-strong transition-[background-color,box-shadow] duration-150 outline-none focus:bg-white focus:shadow-field-focus disabled:text-disabled aria-invalid:bg-error-surface motion-reduce:transition-none"
          value={access.draft}
          disabled={!access.loaded || access.busy}
          onChange={(event) => access.setDraft(event.target.value)}
          aria-describedby="access-token-status access-storage-note"
          aria-invalid={access.tokenStatus === "invalid"}
        />
        <p
          id="access-storage-note"
          className="max-w-prose text-meta text-muted"
        >
          Saved in this browser for this site.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            type="submit"
            disabled={!access.loaded || access.busy || !access.draft.trim()}
          >
            {access.busy ? "Testing…" : "Test & save"}
          </Button>
          <Button disabled={!access.loaded} onClick={access.clear}>
            Clear saved token
          </Button>
        </div>
      </form>
      <div role="status" className="text-meta text-muted">
        {access.message ? <p className="mt-4">{access.message}</p> : null}
      </div>
    </section>
  );
};
