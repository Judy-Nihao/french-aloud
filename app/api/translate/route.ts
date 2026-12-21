import { authorizeAccess } from "@/lib/access-token";
import {
  isTranslationFailure,
  translateText,
  translationModel,
  type Translation,
  type TranslationFailureKind,
  type TranslationSource,
} from "@/lib/openai-translate";

export const runtime = "nodejs";
// Two 15-second attempts plus a short retry wait fit well inside this limit.
export const maxDuration = 60;

const maxChars = 1_000;
const maxCacheEntries = 200;
// Best-effort per-instance cache; only successful translations are stored.
const cache = new Map<string, Translation>();

const json = (
  body: object,
  status: number,
  headers: Record<string, string> = {},
) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });

const sources: TranslationSource[] = ["fr", "ja"];

const cancelled = () =>
  new Response(null, { status: 499, headers: { "Cache-Control": "no-store" } });

const failures: Record<TranslationFailureKind, [number, string]> = {
  failed: [502, "Unable to translate this text. Try again."],
  refused: [502, "Unable to translate this text. Try again."],
  timeout: [504, "Translation took too long. Try again."],
  quota: [503, "Translation is temporarily unavailable. Try again later."],
};

export const POST = async (request: Request) => {
  const denied = authorizeAccess(request);
  if (denied) return denied;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Invalid request body." }, 400);
  }
  const { text, source = "fr" } = body as { text?: unknown; source?: unknown };
  if (typeof text !== "string" || !text.trim()) {
    return json({ error: "Enter text first." }, 400);
  }
  const normalizedText = text.trim();
  if (normalizedText.length > maxChars) {
    return json(
      { error: "Translation supports 1,000 characters or fewer." },
      400,
    );
  }
  if (!sources.includes(source as TranslationSource)) {
    return json({ error: "This language is not supported yet." }, 400);
  }
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return json({ error: "Translation is not configured." }, 503);
  }

  const key = JSON.stringify({
    source,
    model: translationModel,
    text: normalizedText,
  });
  const translationSource = source as TranslationSource;
  const cached = cache.get(key);
  if (cached) {
    return json({ source, ...cached }, 200, { "X-Translation-Cache": "HIT" });
  }
  try {
    const result = await translateText({
      text: normalizedText,
      source: translationSource,
      apiKey,
      signal: request.signal,
    });
    if (request.signal.aborted) return cancelled();
    cache.delete(key);
    while (cache.size >= maxCacheEntries) {
      const oldest = cache.keys().next().value;
      if (oldest === undefined) break;
      cache.delete(oldest);
    }
    cache.set(key, result);
    return json({ source, ...result }, 200, {
      "X-Translation-Cache": "MISS",
    });
  } catch (error) {
    if (request.signal.aborted) return cancelled();
    if (isTranslationFailure(error)) {
      // Status and provider error code only; never the text or the key.
      console.warn(`Translation failed (${error.kind}): ${error.message}`);
      const [status, message] = failures[error.kind] ?? failures.failed;
      return json({ error: message }, status);
    }
    console.error("Translation failed unexpectedly.");
    return json({ error: failures.failed[1] }, 502);
  }
};
