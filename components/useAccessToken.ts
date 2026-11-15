"use client";

import { useEffect, useRef, useState } from "react";
import {
  ACCESS_TOKEN_KEY,
  AccessRequestError,
  accessError,
  testAccessToken,
} from "@/lib/access-client";

export const useAccessToken = (onTokenChange: () => void) => {
  const [token, setToken] = useState("");
  const [draft, setDraft] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [blocked, setBlocked] = useState(false);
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
      setMessage(
        "Browser storage is unavailable. Test a token to use it for this page only.",
      );
    }
    setLoaded(true);
    return () => pending.current?.abort();
  }, []);

  const onAccessError = (status: number) => {
    if (status === 401) setBlocked(true);
    setOpen(true);
    setMessage(accessError(status));
  };

  const test = async (save: boolean) => {
    const candidate = (save ? draft : token).trim();
    if (!candidate) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setMessage("");
    try {
      await testAccessToken(candidate, controller.signal);
      if (controller.signal.aborted) return;
      if (save) {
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
          saved
            ? "Connection successful. Access token saved in this browser."
            : "Connection successful, but the token could not be saved. It works for this page only; enter it again after reloading.",
        );
      } else {
        setMessage("Connection successful. No speech was generated.");
      }
      setBlocked(false);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (
        error instanceof AccessRequestError &&
        error.status === 401 &&
        candidate === token
      )
        setBlocked(true);
      setMessage(
        error instanceof Error && !(error instanceof TypeError)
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
    setRevision((value) => value + 1);
    setOpen(true);
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      setMessage(
        "Saved token cleared. Enter an access token to use the service.",
      );
    } catch {
      setMessage(
        "Access stopped for this page, but the saved token could not be removed. Clear this site's data in your browser settings before reloading.",
      );
    }
  };

  return {
    token,
    draft,
    setDraft,
    loaded,
    open,
    setOpen,
    busy,
    message,
    revision,
    allowed: loaded && Boolean(token) && !blocked,
    test,
    clear,
    onAccessError,
  };
};
