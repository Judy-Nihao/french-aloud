import { accessError } from "@/lib/access-client";

export type TranslationLanguage = "zh" | "en";
export type Translation = Record<TranslationLanguage, string>;
export type TranslationState =
  | { status: "idle" }
  | { status: "loading"; text: string }
  | { status: "success"; text: string; translation: Translation }
  | { status: "error"; text: string; message: string };

type RequestOptions = {
  text: string;
  accessToken: string;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

const genericError = "Unable to translate this text. Try again.";
const timeoutError = "Translation took too long. Try again.";
// The server may spend two 15-second attempts plus a retry wait.
const clientTimeoutMs = 35_000;
const maxCachedTexts = 50;

const abortError = () =>
  new DOMException("The translation was cancelled.", "AbortError");

/** POSTs to the same-origin translation route; the OpenAI key never reaches the browser. */
export const requestTranslation = async ({
  text,
  accessToken,
  signal,
  fetchImpl = fetch,
  timeoutMs = clientTimeoutMs,
}: RequestOptions): Promise<Translation> => {
  if (signal?.aborted) throw abortError();
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    let response: Response;
    let payload: unknown = null;
    try {
      response = await fetchImpl("/api/translate", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text, source: "fr" }),
        cache: "no-store",
        signal: controller.signal,
      });
      try {
        payload = await response.json();
      } catch {
        if (controller.signal.aborted) throw abortError();
        payload = null;
      }
    } catch {
      if (signal?.aborted) throw abortError();
      if (timedOut) throw new Error(timeoutError);
      throw new Error(accessError(0));
    }
    const body = (payload ?? {}) as {
      zh?: unknown;
      en?: unknown;
      error?: unknown;
    };
    if (response.status === 401) throw new Error(accessError(401));
    if (!response.ok)
      throw new Error(
        typeof body.error === "string" ? body.error : genericError,
      );
    if (
      typeof body.zh !== "string" ||
      typeof body.en !== "string" ||
      !body.zh ||
      !body.en
    )
      throw new Error(genericError);
    return { zh: body.zh, en: body.en };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
};

type LoaderOptions = {
  onChange: (state: TranslationState) => void;
  request?: typeof requestTranslation;
  debounceMs?: number;
};

/**
 * Owns the translation lifecycle for one editor: waits for a typing pause,
 * keeps a single active request, ignores late answers after a newer text or
 * cancel, caches successes, and retries only on demand.
 */
export const createTranslationLoader = ({
  onChange,
  request = requestTranslation,
  debounceMs = 600,
}: LoaderOptions) => {
  const cache = new Map<string, Translation>();
  let state: TranslationState = { status: "idle" };
  let timer: ReturnType<typeof setTimeout> | null = null;
  let controller: AbortController | null = null;
  let lastSentText = "";
  let token = "";

  const emit = (next: TranslationState) => {
    state = next;
    onChange(next);
  };

  const stop = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    // Invalidate first so the aborted request's callbacks see it is stale.
    const active = controller;
    controller = null;
    active?.abort();
  };

  const send = (text: string) => {
    timer = null;
    lastSentText = text;
    const own = new AbortController();
    controller = own;
    request({ text, accessToken: token, signal: own.signal }).then(
      (translation) => {
        if (controller !== own) return;
        controller = null;
        cache.delete(text);
        if (cache.size >= maxCachedTexts) {
          const oldest = cache.keys().next().value;
          if (oldest !== undefined) cache.delete(oldest);
        }
        cache.set(text, translation);
        emit({ status: "success", text, translation });
      },
      (error: unknown) => {
        if (controller !== own) return;
        controller = null;
        emit({
          status: "error",
          text,
          message: error instanceof Error ? error.message : genericError,
        });
      },
    );
  };

  const start = (text: string, immediate: boolean) => {
    stop();
    const cached = cache.get(text);
    if (cached) {
      emit({ status: "success", text, translation: cached });
      return;
    }
    emit({ status: "loading", text });
    // Reopening or retrying the same text needs no second typing pause.
    if (immediate || text === lastSentText) send(text);
    else timer = setTimeout(() => send(text), debounceMs);
  };

  return {
    load: (text: string, accessToken: string) => {
      token = accessToken;
      const french = text.trim();
      if (!french) {
        stop();
        emit({ status: "idle" });
        return;
      }
      start(french, false);
    },
    retry: () => {
      if (state.status === "error") start(state.text, true);
    },
    cancel: () => {
      stop();
      emit({ status: "idle" });
    },
  };
};
