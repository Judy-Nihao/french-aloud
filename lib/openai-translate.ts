import "server-only";

/** Only this module reads the OpenAI key; it must never be imported by client code. */
export const translationModel = "gpt-5.4-mini";

export type TranslationSource = "fr" | "ja";
/** One piece of the Japanese sentence; reading is hiragana for kanji, null otherwise. */
export type FuriganaSegment = { text: string; reading: string | null };
export type Translation = {
  zh: string;
  en: string;
  segments?: FuriganaSegment[];
};
export type TranslationFailureKind = "failed" | "timeout" | "quota" | "refused";
export type TranslationFailure = Error & {
  kind: TranslationFailureKind;
  retryable: boolean;
  retryAfterMs?: number;
};

type Options = {
  text: string;
  source: TranslationSource;
  apiKey: string;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  retryDelayMs?: number;
};

type ResponsesPayload = {
  status?: unknown;
  output?: unknown;
  error?: { type?: unknown; code?: unknown } | null;
};

const endpoint = "https://api.openai.com/v1/responses";
const maxAttempts = 2;
// Waiting longer than this for Retry-After would outlast the client's patience.
const maxRetryAfterMs = 5_000;

const instructions: Record<TranslationSource, string> = {
  fr:
    "Translate the French text into Traditional Chinese as used in Taiwan (zh) " +
    "and into natural English (en). Keep the meaning and register; do not " +
    "explain or add notes. Keep proper names as written.",
  ja:
    "Translate the Japanese text into Traditional Chinese as used in Taiwan (zh) " +
    "and into natural English (en). Keep the meaning and register; do not " +
    "explain or add notes. Keep proper names as written. Also split the " +
    "original Japanese text into segments for furigana: give every word that " +
    "contains kanji its reading in hiragana, as read in this context; keep " +
    "okurigana and other kana in their own segments, so 狙いました is 狙 (ねら) " +
    "then いました (null). Set " +
    "reading to null for kana, punctuation, numbers and Latin letters. Joining " +
    "every segment's text in order must rebuild the original text exactly, " +
    "including spaces and punctuation.",
};

const translationProperties = {
  zh: {
    type: "string",
    description: "Traditional Chinese (Taiwan) translation",
  },
  en: { type: "string", description: "English translation" },
};

const schemas: Record<TranslationSource, object> = {
  fr: {
    type: "object",
    properties: translationProperties,
    required: ["zh", "en"],
    additionalProperties: false,
  },
  ja: {
    type: "object",
    properties: {
      ...translationProperties,
      segments: {
        type: "array",
        description: "The original text split for furigana, in order",
        items: {
          type: "object",
          properties: {
            text: { type: "string", description: "Original characters" },
            reading: {
              type: ["string", "null"],
              description: "Hiragana reading when text has kanji, else null",
            },
          },
          required: ["text", "reading"],
          additionalProperties: false,
        },
      },
    },
    required: ["zh", "en", "segments"],
    additionalProperties: false,
  },
};

const failure = (
  kind: TranslationFailureKind,
  message: string,
  retryable = false,
  retryAfterMs?: number,
): TranslationFailure =>
  Object.assign(new Error(message), { kind, retryable, retryAfterMs });

export const isTranslationFailure = (
  error: unknown,
): error is TranslationFailure =>
  error instanceof Error &&
  "kind" in error &&
  typeof (error as { kind: unknown }).kind === "string";

const abortError = () =>
  new DOMException("The translation was cancelled.", "AbortError");

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });

const parseRetryAfter = (value: string | null) => {
  const seconds = Number(value);
  return value !== null && Number.isFinite(seconds) && seconds >= 0
    ? seconds * 1000
    : undefined;
};

const httpFailure = (response: Response, payload: ResponsesPayload | null) => {
  const type = String(payload?.error?.type ?? "");
  const code = String(payload?.error?.code ?? "");
  const detail = `OpenAI returned ${response.status}${code ? ` (${code})` : ""}.`;
  // Billing, spend-limit and credit errors do not recover by retrying.
  if (
    response.status === 429 &&
    (type === "insufficient_quota" || /quota|spend|credit|billing/.test(code))
  )
    return failure("quota", detail);
  const retryAfterMs = parseRetryAfter(response.headers.get("Retry-After"));
  const retryable =
    (response.status === 429 || response.status >= 500) &&
    (retryAfterMs === undefined || retryAfterMs <= maxRetryAfterMs);
  return failure("failed", detail, retryable, retryAfterMs);
};

const kana = /^[\u3041-\u309f\u30a0-\u30ff]$/;

/**
 * Splits a kanji word at the kana inside it: 思い出／おもいだ becomes
 * 思(おも) + い + 出(だ). Each kana run anchors the reading; each kanji run
 * needs at least one sound. Returns null when the reading cannot be matched,
 * and the caller keeps the word whole.
 */
const splitInnerKana = (
  text: string,
  reading: string,
): FuriganaSegment[] | null => {
  const runs =
    text.match(
      /[\u3041-\u309f\u30a0-\u30ff]+|[^\u3041-\u309f\u30a0-\u30ff]+/g,
    ) ?? [];
  if (runs.length < 3) return null;
  const isKana = (run: string) => kana.test(run[0]);
  const escape = (run: string) => run.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `^${runs.map((run) => (isKana(run) ? escape(run) : "(.+?)")).join("")}$`,
    "u",
  );
  const match = reading.match(pattern);
  if (!match) return null;
  let group = 1;
  return runs.map((run) =>
    isKana(run)
      ? { text: run, reading: null }
      : { text: run, reading: match[group++] },
  );
};

/**
 * Moves kana that the text and its reading share at either end out of the
 * reading: 狙いました／ねらいました becomes 狙(ねら) + いました, then splits
 * at kana inside the word (see splitInnerKana). Ruby then covers only the
 * kanji, which also keeps WebKit from shifting long readings.
 */
const splitOkurigana = (text: string, reading: string): FuriganaSegment[] => {
  const chars = [...text];
  const sounds = [...reading];
  let start = 0;
  let end = 0;
  const isShared = (a?: string, b?: string) =>
    a !== undefined && a === b && kana.test(a);
  while (
    chars.length - start - end > 1 &&
    sounds.length - start - end > 1 &&
    isShared(chars[start], sounds[start])
  )
    start++;
  while (
    chars.length - start - end > 1 &&
    sounds.length - start - end > 1 &&
    isShared(chars.at(-1 - end), sounds.at(-1 - end))
  )
    end++;
  const core = {
    text: chars.slice(start, chars.length - end).join(""),
    reading: sounds.slice(start, sounds.length - end).join(""),
  };
  return [
    ...(start ? [{ text: chars.slice(0, start).join(""), reading: null }] : []),
    ...(splitInnerKana(core.text, core.reading) ?? [core]),
    ...(end
      ? [{ text: chars.slice(chars.length - end).join(""), reading: null }]
      : []),
  ];
};

/**
 * Readings must line up with the text, so segments that do not rebuild it
 * are rejected (and retried once) instead of showing misplaced furigana.
 */
const parseSegments = (value: unknown, text: string): FuriganaSegment[] => {
  const valid =
    Array.isArray(value) &&
    value.every(
      (segment) =>
        typeof segment?.text === "string" &&
        (segment.reading === null || typeof segment.reading === "string"),
    );
  if (!valid)
    throw failure("failed", "OpenAI returned unusable furigana.", true);
  const segments = (value as FuriganaSegment[]).flatMap(({ text, reading }) => {
    const clean = reading?.trim();
    return clean && clean !== text
      ? splitOkurigana(text, clean)
      : [{ text, reading: null }];
  });
  if (segments.map((segment) => segment.text).join("") !== text)
    throw failure(
      "failed",
      "OpenAI returned furigana that does not match the text.",
      true,
    );
  return segments;
};

const parseTranslation = (
  payload: ResponsesPayload | null,
  source: TranslationSource,
  text: string,
): Translation => {
  if (payload?.status !== "completed")
    throw failure("failed", `OpenAI response was ${String(payload?.status)}.`);
  const content = (Array.isArray(payload.output) ? payload.output : [])
    .filter((item) => item?.type === "message" && Array.isArray(item.content))
    .flatMap(
      (item) => item.content as Array<{ type?: unknown; text?: unknown }>,
    );
  if (content.some((part) => part?.type === "refusal"))
    throw failure("refused", "OpenAI refused to translate this text.");
  const output = content.find((part) => part?.type === "output_text")?.text;
  let parsed: unknown;
  try {
    parsed = typeof output === "string" ? JSON.parse(output) : null;
  } catch {
    parsed = null;
  }
  const {
    zh,
    en,
    segments: rawSegments,
  } = (parsed ?? {}) as { zh?: unknown; en?: unknown; segments?: unknown };
  if (
    typeof zh !== "string" ||
    typeof en !== "string" ||
    !zh.trim() ||
    !en.trim()
  )
    throw failure("failed", "OpenAI returned an unusable translation.");
  const translation = { zh: zh.trim(), en: en.trim() };
  return source === "ja"
    ? { ...translation, segments: parseSegments(rawSegments, text) }
    : translation;
};

const requestOnce = async ({
  text,
  source,
  apiKey,
  signal,
  fetchImpl,
  timeoutMs,
}: Required<Omit<Options, "signal" | "retryDelayMs">> & {
  signal?: AbortSignal;
}) => {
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
    let payload: ResponsesPayload | null;
    try {
      response = await fetchImpl(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: translationModel,
          store: false,
          input: [
            { role: "developer", content: instructions[source] },
            { role: "user", content: text },
          ],
          text: {
            format: {
              type: "json_schema",
              name: "translation",
              strict: true,
              schema: schemas[source],
            },
          },
        }),
        signal: controller.signal,
      });
      // The timer also covers a body that stops arriving mid-stream.
      const raw = await response.text();
      try {
        payload = JSON.parse(raw) as ResponsesPayload;
      } catch {
        payload = null;
      }
    } catch {
      if (signal?.aborted) throw abortError();
      if (timedOut)
        throw failure("timeout", "OpenAI did not respond in time.", true);
      throw failure("failed", "Could not reach OpenAI.", true);
    }
    if (!response.ok) throw httpFailure(response, payload);
    return parseTranslation(payload, source, text);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
};

/**
 * Translates with one Structured Outputs request. Each attempt has its own
 * timeout; transient failures get one bounded retry; cancellation is never
 * retried and surfaces as an AbortError.
 */
export const translateText = async ({
  text,
  source,
  apiKey,
  signal,
  fetchImpl = fetch,
  timeoutMs = 15_000,
  retryDelayMs = 500,
}: Options): Promise<Translation> => {
  for (let attempt = 1; ; attempt++) {
    if (signal?.aborted) throw abortError();
    try {
      return await requestOnce({
        text,
        source,
        apiKey,
        signal,
        fetchImpl,
        timeoutMs,
      });
    } catch (error) {
      if (
        !isTranslationFailure(error) ||
        !error.retryable ||
        attempt >= maxAttempts
      )
        throw error;
      await wait(Math.max(retryDelayMs, error.retryAfterMs ?? 0), signal);
    }
  }
};
