"use client";

import { useEffect, useRef, useState } from "react";
import {
  ACCESS_TOKEN_KEY,
  AccessRequestError,
  accessError,
  settingsAccessError,
  testAccessToken,
} from "@/lib/access-client";

export const useAccessToken = (onTokenChange: () => void) => {
  const [token, setToken] = useState("");
  const [draft, setDraft] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [rejectedToken, setRejectedToken] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [revision, setRevision] = useState(0);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ACCESS_TOKEN_KEY)?.trim() ?? "";
      // Browser-only initialization after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setToken(saved);
      setDraft(saved);
      setOpen(!saved);
    } catch {
      setOpen(true);
      setMessage("Storage unavailable. Use a token for this visit.");
    }
    setLoaded(true);
    return () => pending.current?.abort();
  }, []);

  const onAccessError = (status: number) => {
    if (status === 401) {
      setBlocked(true);
      setRejectedToken(token);
    }
    setOpen(true);
    setMessage(accessError(status));
  };

  const testAndSave = async () => {
    const candidate = draft.trim();
    if (!candidate) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setRejectedToken(null);
    setMessage("");
    try {
      await testAccessToken(candidate, controller.signal);
      if (controller.signal.aborted) return;
      // Failed validation never reaches storage or replaces the active token.
      let saved = true;
      try {
        localStorage.setItem(ACCESS_TOKEN_KEY, candidate);
      } catch {
        saved = false;
      }
      onTokenChange();
      setToken(candidate);
      setDraft(candidate);
      setRevision((value) => value + 1);
      setMessage(
        saved ? "Saved." : "Storage unavailable. Token works until you reload.",
      );
      setBlocked(false);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof AccessRequestError && error.status === 401) {
        setRejectedToken(candidate);
        if (candidate === token) setBlocked(true);
      }
      setMessage(
        error instanceof AccessRequestError
          ? settingsAccessError(error.status)
          : error instanceof Error && !(error instanceof TypeError)
            ? error.message
            : accessError(0),
      );
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  };

  const clear = () => {
    onTokenChange();
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    setToken("");
    setDraft("");
    setBlocked(false);
    setRejectedToken(null);
    setRevision((value) => value + 1);
    setOpen(true);
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      setMessage("Cleared.");
    } catch {
      setMessage(
        "Access stopped. Clear this site's data in browser settings to remove the saved token.",
      );
    }
  };

  const allowed = loaded && Boolean(token) && !blocked;
  const candidate = draft.trim();
  const tokenStatus =
    !loaded || busy || !candidate
      ? "empty"
      : candidate === rejectedToken
        ? "invalid"
        : allowed && candidate === token
          ? "ready"
          : "empty";

  return {
    tokenStatus,
    token,
    draft,
    setDraft: (value: string) => {
      setDraft(value);
      setMessage("");
    },
    loaded,
    open,
    setOpen,
    busy,
    message,
    revision,
    allowed,
    testAndSave,
    clear,
    onAccessError,
  };
};
