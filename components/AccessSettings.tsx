"use client";

import { Button } from "@/components/ui/Button";
import type { useAccessToken } from "@/components/useAccessToken";

type Props = { access: ReturnType<typeof useAccessToken> };

export const AccessSettings = ({ access }: Props) => (
  <section
    id="access-settings-panel"
    className="mt-5"
    aria-labelledby="access-settings-heading"
    hidden={!access.open}
  >
    <h2 id="access-settings-heading" className="text-xl font-semibold text-ink">
      Settings
    </h2>
    <p className="mt-2 text-sm text-secondary">
      {!access.loaded
        ? "Loading access settings…"
        : access.allowed
          ? "Access token ready"
          : "Add an access token to read aloud."}
    </p>
    <form
      className="mt-6 grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void access.testAndSave();
      }}
    >
      <label htmlFor="access-token" className="text-sm font-medium text-ink">
        Access token
      </label>
      <input
        id="access-token"
        type="password"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        className="min-h-12 w-full rounded-control border border-border bg-surface px-4 py-3 text-ink outline-none focus:ring-2 focus:ring-focus"
        value={access.draft}
        disabled={!access.loaded || access.busy}
        onChange={(event) => access.setDraft(event.target.value)}
        aria-describedby="access-storage-note"
      />
      <p
        id="access-storage-note"
        className="max-w-prose text-sm text-secondary"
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
    <div role="status" className="text-sm text-secondary">
      {access.message ? <p className="mt-4">{access.message}</p> : null}
    </div>
  </section>
);
