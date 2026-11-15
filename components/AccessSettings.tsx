"use client";

import { Button } from "@/components/ui/Button";
import type { useAccessToken } from "@/components/useAccessToken";

type Props = { access: ReturnType<typeof useAccessToken> };

export const AccessSettings = ({ access }: Props) => (
  <section
    className="mt-4 border-b border-border/40 pb-4"
    aria-label="Access settings"
  >
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm text-secondary">
        {!access.loaded
          ? "Loading access settings…"
          : access.allowed
            ? "Access token ready"
            : "Set an access token in Settings to read aloud."}
      </p>
      <Button
        aria-expanded={access.open}
        aria-controls="access-settings"
        onClick={() => access.setOpen(!access.open)}
      >
        Settings
      </Button>
    </div>
    {access.open ? (
      <form
        id="access-settings"
        className="mt-3 grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void access.test(true);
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
          Saved only for this site in this browser. Use your access token, not
          an ElevenLabs API key. Other devices or clearing site data require
          entering it again.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            type="submit"
            disabled={!access.loaded || access.busy || !access.draft.trim()}
          >
            {access.busy ? "Testing…" : "Test & save"}
          </Button>
          <Button
            disabled={!access.loaded || access.busy || !access.token}
            onClick={() => void access.test(false)}
          >
            Test connection
          </Button>
          <Button disabled={!access.loaded} onClick={access.clear}>
            Clear saved token
          </Button>
        </div>
        <p className="text-sm text-secondary">
          Testing checks access without generating speech. Clearing this browser
          does not revoke access on other devices.
        </p>
      </form>
    ) : null}
    <div role="status" className="text-sm text-secondary">
      {access.message ? <p className="mt-3">{access.message}</p> : null}
    </div>
  </section>
);
