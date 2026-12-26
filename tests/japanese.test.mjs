import { loadTs } from "./load-ts.mjs";
import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// ---- OpenAI: Japanese translation with furigana segments -----------------

const { translateText } = loadTs("../lib/openai-translate.ts");
const okBody = (payload) => ({
  status: "completed",
  output: [
    {
      type: "message",
      role: "assistant",
      content: [{ type: "output_text", text: JSON.stringify(payload) }],
    },
  ],
});
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const queueFetch = (queue) => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push(JSON.parse(init.body));
    return queue.shift();
  };
  return { calls, fetchImpl };
};
const sentence = "今日は雨です。";
const segments = [
  { text: "今日", reading: "きょう" },
  { text: "は", reading: null },
  { text: "雨", reading: "あめ" },
  { text: "です。", reading: null },
];
const jaBase = { text: sentence, source: "ja", apiKey: "test-only-key" };

test("Japanese asks for zh, en and furigana segments in one strict request", async () => {
  const { calls, fetchImpl } = queueFetch([
    json(okBody({ zh: "今天下雨。", en: "It is raining today.", segments })),
  ]);
  const result = await translateText({ ...jaBase, fetchImpl });
  assert.deepEqual(result, {
    zh: "今天下雨。",
    en: "It is raining today.",
    segments,
  });
  assert.equal(calls.length, 1);
  const [developer, user] = calls[0].input;
  assert.match(developer.content, /Japanese/);
  assert.match(developer.content, /hiragana/);
  assert.equal(user.content, sentence);
  const { schema, strict } = calls[0].text.format;
  assert.equal(strict, true);
  assert.deepEqual(schema.required, ["zh", "en", "segments"]);
  const item = schema.properties.segments.items;
  assert.deepEqual(item.required, ["text", "reading"]);
  assert.deepEqual(item.properties.reading.type, ["string", "null"]);
  assert.equal(item.additionalProperties, false);
  assert.doesNotMatch(JSON.stringify(calls[0]), /\$\{|undefined|\[object/);
});

test("French requests stay without segments", async () => {
  const { calls, fetchImpl } = queueFetch([
    json(okBody({ zh: "你好", en: "Hello" })),
  ]);
  const result = await translateText({
    text: "Bonjour",
    source: "fr",
    apiKey: "k",
    fetchImpl,
  });
  assert.deepEqual(result, { zh: "你好", en: "Hello" });
  assert.equal(calls[0].text.format.schema.properties.segments, undefined);
});

test("readings equal to the text, or empty, become null", async () => {
  const { fetchImpl } = queueFetch([
    json(
      okBody({
        zh: "今天下雨。",
        en: "It is raining today.",
        segments: [
          { text: "今日", reading: " きょう " },
          { text: "は", reading: "は" },
          { text: "雨", reading: "あめ" },
          { text: "です。", reading: "" },
        ],
      }),
    ),
  ]);
  const result = await translateText({ ...jaBase, fetchImpl });
  assert.deepEqual(result.segments, segments);
});

test("segments that do not rebuild the sentence are retried once, then fail", async () => {
  const wrong = okBody({
    zh: "今天下雨。",
    en: "It is raining today.",
    segments: [{ text: "今日は雨", reading: "きょうはあめ" }],
  });
  const { calls, fetchImpl } = queueFetch([json(wrong), json(wrong)]);
  await assert.rejects(
    translateText({ ...jaBase, fetchImpl, retryDelayMs: 0 }),
    (error) => error.kind === "failed",
  );
  assert.equal(calls.length, 2);

  const good = okBody({
    zh: "今天下雨。",
    en: "It is raining today.",
    segments,
  });
  const second = queueFetch([json(wrong), json(good)]);
  const result = await translateText({
    ...jaBase,
    fetchImpl: second.fetchImpl,
    retryDelayMs: 0,
  });
  assert.deepEqual(result.segments, segments);
});

test("malformed segments fail without a misaligned reading", async () => {
  for (const bad of [
    undefined,
    "今日",
    [{ text: 1, reading: null }],
    [{ text: "今日は雨です。", reading: 3 }],
  ]) {
    const body = okBody({ zh: "今天", en: "Today", segments: bad });
    const { fetchImpl } = queueFetch([json(body), json(body)]);
    await assert.rejects(
      translateText({ ...jaBase, fetchImpl, retryDelayMs: 0 }),
      (error) => error.kind === "failed",
    );
  }
});

// ---- /api/translate accepts ja ------------------------------------------

const routeCalls = [];
const route = loadTs("../app/api/translate/route.ts", {
  "@/lib/access-token": loadTs("../lib/access-token.ts"),
  "@/lib/openai-translate": {
    translationModel: "gpt-5.4-mini",
    isTranslationFailure: () => false,
    translateText: async (options) => {
      routeCalls.push(options);
      return options.source === "ja"
        ? { zh: "今天下雨。", en: "It is raining today.", segments }
        : { zh: "你好", en: "Hello" };
    },
  },
});
const routeRequest = (body) =>
  new Request("http://localhost/api/translate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer test-access-token",
    },
    body: JSON.stringify(body),
  });

test("the route translates Japanese and caches it apart from French", async () => {
  const saved = [process.env.APP_ACCESS_TOKEN, process.env.OPENAI_API_KEY];
  process.env.APP_ACCESS_TOKEN = "test-access-token";
  process.env.OPENAI_API_KEY = "test-only-key";
  try {
    const text = `今日は雨です。${Date.now()}`;
    const ja = await route.POST(routeRequest({ text, source: "ja" }));
    assert.equal(ja.status, 200);
    assert.deepEqual(await ja.json(), {
      source: "ja",
      zh: "今天下雨。",
      en: "It is raining today.",
      segments,
    });
    const fr = await route.POST(routeRequest({ text, source: "fr" }));
    assert.equal(fr.headers.get("X-Translation-Cache"), "MISS");
    assert.deepEqual(await fr.json(), {
      source: "fr",
      zh: "你好",
      en: "Hello",
    });
    const again = await route.POST(routeRequest({ text, source: "ja" }));
    assert.equal(again.headers.get("X-Translation-Cache"), "HIT");
    assert.deepEqual(
      routeCalls.map((call) => call.source),
      ["ja", "fr"],
    );
    const other = await route.POST(routeRequest({ text, source: "de" }));
    assert.equal(other.status, 400);
  } finally {
    process.env.APP_ACCESS_TOKEN = saved[0];
    process.env.OPENAI_API_KEY = saved[1];
    if (saved[0] === undefined) delete process.env.APP_ACCESS_TOKEN;
    if (saved[1] === undefined) delete process.env.OPENAI_API_KEY;
  }
});

// ---- browser client --------------------------------------------------------

const { requestTranslation, createTranslationLoader } = loadTs(
  "../lib/translation-client.ts",
  { "@/lib/access-client": loadTs("../lib/access-client.ts") },
);

test("the client sends the source language and requires segments for Japanese", async () => {
  const bodies = [];
  const fetchWith = (payload) => async (url, init) => {
    bodies.push(JSON.parse(init.body));
    return json(payload);
  };
  const result = await requestTranslation({
    text: sentence,
    source: "ja",
    accessToken: "token",
    fetchImpl: fetchWith({ zh: "今天下雨。", en: "It is raining.", segments }),
  });
  assert.deepEqual(bodies[0], { text: sentence, source: "ja" });
  assert.deepEqual(result.segments, segments);
  await assert.rejects(
    requestTranslation({
      text: sentence,
      source: "ja",
      accessToken: "token",
      fetchImpl: fetchWith({ zh: "今天下雨。", en: "It is raining." }),
    }),
    /Unable to translate/,
  );
});

test("the loader keeps French and Japanese results apart", async (t) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => mock.timers.reset());
  const calls = [];
  const states = [];
  const loader = createTranslationLoader({
    onChange: (state) => states.push(state),
    request: (call) =>
      new Promise((resolve) => calls.push({ ...call, resolve })),
  });
  loader.load("漢字", "token", "ja");
  assert.equal(calls[0].source, "ja");
  calls[0].resolve({ zh: "漢字", en: "Kanji", segments: [] });
  await new Promise((resolve) => setImmediate(resolve));
  // Same text in French is a new request, not the Japanese result.
  loader.load("漢字", "token", "fr");
  assert.equal(states.at(-1).status, "loading");
  assert.equal(calls.length, 2);
  assert.equal(calls[1].source, "fr");
  // Switching back reuses the Japanese answer.
  loader.load("漢字", "token", "ja");
  assert.equal(states.at(-1).status, "success");
  assert.equal(states.at(-1).translation.en, "Kanji");
});

test("switching to French stops the Japanese furigana request in flight", async (t) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => mock.timers.reset());
  const calls = [];
  const states = [];
  const loader = createTranslationLoader({
    onChange: (state) => states.push(state),
    request: (call) =>
      new Promise((resolve) => calls.push({ ...call, resolve })),
  });
  // In flight: the Japanese request is aborted and its late answer ignored.
  loader.load("Bonjour", "token", "ja");
  assert.equal(calls[0].source, "ja");
  loader.load("Bonjour", "token", "fr");
  assert.equal(calls[0].signal.aborted, true);
  calls[1].resolve({ zh: "你好", en: "Hello" });
  await new Promise((resolve) => setImmediate(resolve));
  calls[0].resolve({
    zh: "x",
    en: "x",
    segments: [{ text: "Bonjour", reading: "ぼんじゅーる" }],
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(states.at(-1).translation.en, "Hello");
  assert.equal(states.at(-1).translation.segments, undefined);
  assert.equal(calls.length, 2);
});

// ---- Furigana card ---------------------------------------------------------

const { FuriganaCard } = loadTs("../components/FuriganaCard.tsx", {
  "@/components/ui/Loading": loadTs("../components/ui/Loading.tsx"),
});
const renderCard = (props) =>
  renderToStaticMarkup(createElement(FuriganaCard, props));

test("the furigana card puts readings over kanji only, escaped", () => {
  const html = renderCard({
    active: true,
    state: {
      status: "success",
      text: sentence,
      translation: {
        zh: "",
        en: "",
        segments: [...segments, { text: "<b>", reading: null }],
      },
    },
  });
  assert.match(html, /<h2[^>]*>.*Furigana<\/h2>/s);
  assert.match(html, /<p lang="ja"/);
  assert.match(
    html,
    /<ruby>今日<rt[^>]*>きょう<\/rt><\/ruby>は<ruby>雨<rt[^>]*>あめ<\/rt><\/ruby>です。/,
  );
  assert.equal((html.match(/<ruby>/g) ?? []).length, 2);
  assert.match(html, /&lt;b&gt;/);
});

test("the furigana hint follows the 中／EN choice of the Translate card", () => {
  const hint = (language) =>
    renderCard({ active: false, state: { status: "idle" }, language });
  assert.match(hint("zh"), /lang="zh-Hant-TW"[^>]*>按下 Play 顯示假名讀音。</);
  assert.match(hint("en"), /lang="en"[^>]*>Press Play to see furigana\.</);
});

test("the furigana failure note follows the 中／EN choice too", () => {
  const note = (language) =>
    renderCard({
      active: true,
      state: { status: "error", text: sentence, message: "x" },
      language,
    });
  assert.match(note("zh"), /lang="zh-Hant-TW"[^>]*>無法顯示假名讀音。</);
  assert.match(note("en"), /lang="en"[^>]*>Furigana is unavailable\.</);
});

test("the furigana card shows a hint, a skeleton or a short failure note", () => {
  const idle = renderCard({
    active: false,
    state: { status: "idle" },
    language: "en",
  });
  assert.match(idle, /lang="en"[^>]*>Press Play to see furigana\.</);
  const loading = renderCard({
    active: true,
    state: { status: "loading", text: sentence },
  });
  assert.equal((loading.match(/class="skeleton /g) ?? []).length, 1);
  assert.match(loading, /aria-busy="true"/);
  assert.match(loading, /role="status" aria-label="Loading furigana"/);
  assert.match(loading, /sr-only">Loading furigana…/);
  const failed = renderCard({
    active: true,
    state: { status: "error", text: sentence, message: "x" },
    language: "en",
  });
  // The Translate card below owns the alert and Try again.
  assert.match(failed, /lang="en"[^>]*>Furigana is unavailable\.</);
  assert.doesNotMatch(failed, /role="alert"|<button/);
});

// ---- language choice and history -------------------------------------------

const { parseReadingLanguage, readingLanguages } = loadTs(
  "../lib/reading-language.ts",
);
const { addReading, parseReadings } = loadTs("../lib/reading-history.ts");

test("a saved language is restored, and anything else falls back to French", () => {
  assert.equal(parseReadingLanguage("ja"), "ja");
  for (const value of ["fr", null, "", "de", "JA"])
    assert.equal(parseReadingLanguage(value), "fr");
  assert.equal(readingLanguages.ja.name, "日本語");
  assert.equal(readingLanguages.fr.name, "Français");
});

test("history remembers Japanese readings and keeps old French entries as they are", () => {
  let history = addReading([], "Bonjour", 1);
  history = addReading(history, "今日は", 2, "ja");
  assert.deepEqual(history, [
    { text: "今日は", playedAt: 2, language: "ja" },
    { text: "Bonjour", playedAt: 1 },
  ]);
  assert.deepEqual(
    parseReadings(
      JSON.stringify([...history, { text: "x", playedAt: 0, language: "de" }]),
    ),
    [
      { text: "今日は", playedAt: 2, language: "ja" },
      { text: "Bonjour", playedAt: 1 },
      { text: "x", playedAt: 0 },
    ],
  );
});

// ---- useTranslation ---------------------------------------------------------

const { useTranslation } = loadTs("../components/useTranslation.ts", {
  "@/lib/translation-client": loadTs("../lib/translation-client.ts", {
    "@/lib/access-client": loadTs("../lib/access-client.ts"),
  }),
  "@/lib/reading-language": loadTs("../lib/reading-language.ts"),
});
const translationFor = (options) => {
  let result;
  const Probe = () => {
    result = useTranslation(options);
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return result;
};
const activeFor = (options) => translationFor(options).active;

test("translation is inactive for blank text or without access", () => {
  const base = {
    text: "今日",
    source: "ja",
    accessToken: "t",
    disabled: false,
  };
  assert.equal(activeFor(base), true);
  assert.equal(activeFor({ ...base, text: "  \n " }), false);
  assert.equal(activeFor({ ...base, disabled: true }), false);
});

// ---- sample sentences (Master UI entry, 2026-12-22) ------------------------

const { samples, sampleTranslation, textAfterSwitch } = loadTs(
  "../lib/reading-language.ts",
);

test("an untouched sample swaps to the other language's sample; anything else stays", () => {
  assert.equal(textAfterSwitch(samples.fr.text, "fr", "ja"), samples.ja.text);
  assert.equal(
    textAfterSwitch(` ${samples.ja.text}\n`, "ja", "fr"),
    samples.fr.text,
  );
  // Edited text, empty text and a switch to the same language are kept.
  assert.equal(textAfterSwitch("Merci", "fr", "ja"), "Merci");
  assert.equal(textAfterSwitch("", "fr", "ja"), "");
  assert.equal(textAfterSwitch(samples.fr.text, "fr", "fr"), samples.fr.text);
  // The other language's sample is not "untouched" in this language.
  assert.equal(textAfterSwitch(samples.ja.text, "fr", "ja"), samples.ja.text);
});

test("the placeholder is a plain prompt, not the sample sentence", () => {
  // Design note (2026-12-22): the sample is real text; an emptied editor shows
  // a different, ordinary prompt.
  assert.equal(
    readingLanguages.fr.placeholder,
    "Saisissez un texte en français",
  );
  assert.equal(readingLanguages.ja.placeholder, "日本語を入力してください");
  for (const language of ["fr", "ja"])
    assert.notEqual(
      readingLanguages[language].placeholder,
      samples[language].text,
    );
});

test("an emptied editor leaves the cards empty instead of falling back to the sample", () => {
  for (const source of ["fr", "ja"]) {
    const result = translationFor({
      text: "",
      source,
      accessToken: "token",
      disabled: false,
    });
    assert.equal(result.active, false);
    assert.equal(result.state.status, "idle");
  }
});

test("the sample translation is fixed, and its furigana rebuilds the sentence", () => {
  assert.equal(sampleTranslation("Merci", "fr"), null);
  // A sample only counts in its own language.
  assert.equal(sampleTranslation(samples.fr.text, "ja"), null);
  const fr = sampleTranslation(` ${samples.fr.text} `, "fr");
  assert.equal(fr.zh, "我想要一根法棍麵包，麻煩您了。");
  assert.equal(fr.en, "I'd like a baguette, please.");
  assert.equal(fr.segments, undefined);
  const ja = sampleTranslation(samples.ja.text, "ja");
  assert.equal(
    ja.segments.map((segment) => segment.text).join(""),
    samples.ja.text,
  );
  assert.deepEqual(
    ja.segments
      .filter((segment) => segment.reading)
      .map((segment) => segment.reading),
    ["きょう", "てんき"],
  );
  // Callers get a copy, so the shared sample cannot be changed.
  ja.segments[0].reading = "x";
  assert.equal(
    sampleTranslation(samples.ja.text, "ja").segments[0].reading,
    "きょう",
  );
});

test("the sample is a finished translation even without an access token", () => {
  for (const source of ["fr", "ja"]) {
    const result = translationFor({
      text: samples[source].text,
      source,
      accessToken: "",
      disabled: true,
    });
    assert.equal(result.active, true);
    assert.equal(result.state.status, "success");
    assert.equal(result.state.translation.zh, samples[source].translation.zh);
  }
  // Any other text still waits for access.
  assert.equal(
    activeFor({ text: "Merci", source: "fr", accessToken: "", disabled: true }),
    false,
  );
});

// ---- okurigana and line breaks (iPhone report, 2026-12-22) ------------------

test("kana around the kanji move out of the reading, so ruby covers kanji only", async () => {
  const text = "狙いました。お茶";
  const { fetchImpl } = queueFetch([
    json(
      okBody({
        zh: "z",
        en: "e",
        segments: [
          { text: "狙いました", reading: "ねらいました" },
          { text: "。", reading: null },
          { text: "お茶", reading: "おちゃ" },
        ],
      }),
    ),
  ]);
  const result = await translateText({ ...jaBase, text, fetchImpl });
  assert.deepEqual(result.segments, [
    { text: "狙", reading: "ねら" },
    { text: "いました", reading: null },
    { text: "。", reading: null },
    { text: "お", reading: null },
    { text: "茶", reading: "ちゃ" },
  ]);
});

test("kana inside a word split its reading, so each kanji gets its own ruby", async () => {
  // iPhone report (2026-12-22): おもいだ spread over 思い出す looked misplaced.
  const text = "トナカイを思い出す。見つけ出した";
  const { fetchImpl } = queueFetch([
    json(
      okBody({
        zh: "z",
        en: "e",
        segments: [
          { text: "トナカイを", reading: null },
          { text: "思い出す", reading: "おもいだす" },
          { text: "。", reading: null },
          { text: "見つけ出した", reading: "みつけだした" },
        ],
      }),
    ),
  ]);
  const result = await translateText({ ...jaBase, text, fetchImpl });
  assert.deepEqual(result.segments, [
    { text: "トナカイを", reading: null },
    { text: "思", reading: "おも" },
    { text: "い", reading: null },
    { text: "出", reading: "だ" },
    { text: "す", reading: null },
    { text: "。", reading: null },
    { text: "見", reading: "み" },
    { text: "つけ", reading: null },
    { text: "出", reading: "だ" },
    { text: "した", reading: null },
  ]);
});

test("a reading that the inner kana cannot split is left whole", async () => {
  // 何 is read なに, so no い sits between the kanji readings to anchor on.
  const text = "何い日";
  const { fetchImpl } = queueFetch([
    json(okBody({ zh: "z", en: "e", segments: [{ text, reading: "なにか" }] })),
  ]);
  const result = await translateText({ ...jaBase, text, fetchImpl });
  assert.deepEqual(result.segments, [{ text, reading: "なにか" }]);
});

test("a reading that does not end in the same kana is left whole", async () => {
  const text = "今日";
  const { fetchImpl } = queueFetch([
    json(okBody({ zh: "z", en: "e", segments: [{ text, reading: "きょう" }] })),
  ]);
  const result = await translateText({ ...jaBase, text, fetchImpl });
  assert.deepEqual(result.segments, [{ text, reading: "きょう" }]);
});

test("line breaks in the Japanese text stay line breaks in the furigana card", () => {
  const html = renderCard({
    active: true,
    state: {
      status: "success",
      text: "a",
      translation: {
        zh: "",
        en: "",
        segments: [{ text: "した\nまた", reading: null }],
      },
    },
  });
  assert.match(html, /<p lang="ja" class="[^"]*whitespace-pre-wrap/);
});
