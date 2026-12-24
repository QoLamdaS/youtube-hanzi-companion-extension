// src/settings/defaults.js
var SCHEMA_VERSION = 1;
var DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  showPinyin: true,
  showZhuyin: false,
  showToneColors: true,
  autoTranslate: false,
  translationProvider: "libretranslate",
  translationEndpoint: "",
  translationTargetScript: "simplified",
  toneColors: Object.freeze({ 1: "#E53935", 2: "#43A047", 3: "#1976D2", 4: "#8E24AA", 5: "#808080" }),
  // Additions to the specified defaults; see docs/DECISIONS.md.
  translationConsentEndpoint: "",
  translationApiKey: "",
  useTranscript: true
});

// src/translation/translation-provider.js
function normalizeEndpoint(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) return null;
  if (url.username || url.password || url.search || url.hash) return null;
  return url.href.replace(/\/+$/, "");
}
function originPattern(endpoint2) {
  const url = new URL(endpoint2);
  return `${url.protocol}//${url.hostname}/*`;
}

// src/settings/settings-manager.js
var BOOLEANS = ["enabled", "showPinyin", "showZhuyin", "showToneColors", "autoTranslate", "useTranscript"];
function validateSettings(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const out = { ...DEFAULT_SETTINGS, toneColors: { ...DEFAULT_SETTINGS.toneColors } };
  for (const key of BOOLEANS) if (typeof src[key] === "boolean") out[key] = src[key];
  for (const key of ["translationEndpoint", "translationConsentEndpoint"]) {
    out[key] = normalizeEndpoint(src[key]) ?? "";
  }
  if (["simplified", "traditional"].includes(src.translationTargetScript)) {
    out.translationTargetScript = src.translationTargetScript;
  }
  if (typeof src.translationApiKey === "string" && src.translationApiKey.length <= 200) {
    out.translationApiKey = src.translationApiKey.trim();
  }
  for (const tone of [1, 2, 3, 4, 5]) {
    const color = src.toneColors?.[tone];
    if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) out.toneColors[tone] = color;
  }
  return out;
}
var isTranslationConfigured = (s) => s.translationEndpoint !== "" && s.translationConsentEndpoint === s.translationEndpoint;
async function loadSettings(storage = chrome.storage.local) {
  try {
    return validateSettings(await storage.get(null));
  } catch {
    return validateSettings({});
  }
}
async function saveSettings(patch, storage = chrome.storage.local) {
  const next = validateSettings({ ...await loadSettings(storage), ...patch });
  const write = { schemaVersion: SCHEMA_VERSION };
  for (const key of Object.keys(patch)) if (key in DEFAULT_SETTINGS) write[key] = next[key];
  await storage.set(write);
  return next;
}
function onSettingsChanged(callback, chromeApi = chrome) {
  chromeApi.storage.onChanged.addListener(async (_changes, area) => {
    if (area === "local") callback(await loadSettings(chromeApi.storage.local));
  });
}

// src/core/settings-form.js
function bindSettingsForm(root, { onNeedsSetup, onPaint = () => {
} }) {
  const inputs = [...root.querySelectorAll("[data-setting]")];
  const paint = (settings) => {
    for (const input of inputs) {
      const value = settings[input.dataset.setting];
      input.checked = input.type === "radio" ? value === input.value : value;
    }
    onPaint(settings);
  };
  for (const input of inputs) {
    input.addEventListener("change", async () => {
      const key = input.dataset.setting;
      const value = input.type === "radio" ? input.value : input.checked;
      if (key === "autoTranslate" && value && !isTranslationConfigured(await loadSettings())) {
        input.checked = false;
        return onNeedsSetup();
      }
      await saveSettings({ [key]: value });
    });
  }
  onSettingsChanged(paint);
  return loadSettings().then(paint);
}

// src/chinese/tone-mapper.js
function toneColor(tone, palette) {
  return Number.isInteger(tone) && tone >= 1 && tone <= 5 ? palette[tone] : null;
}

// src/content/caption-renderer.js
function element(doc, tag, className, text) {
  const node = doc.createElement(tag);
  node.className = className;
  if (text !== void 0) node.textContent = text;
  return node;
}
function buildLine(doc, groups, settings) {
  const line = element(doc, "div", "yhc-line");
  for (const units of groups) {
    const word = element(doc, "span", "yhc-word");
    for (const unit of units) {
      const char = element(doc, "span", "yhc-char");
      const color = settings.showToneColors && unit.isHan ? toneColor(unit.tone, settings.toneColors) : null;
      if (color) {
        char.style.color = color;
        char.dataset.tone = unit.tone;
      }
      if (settings.showPinyin) char.append(element(doc, "span", "yhc-py", unit.pinyin ?? ""));
      char.append(element(doc, "span", "yhc-hz", unit.text));
      if (settings.showZhuyin) char.append(element(doc, "span", "yhc-zy", unit.zhuyin ?? ""));
      word.append(char);
    }
    line.append(word);
  }
  return line;
}

// src/chinese/zhuyin-engine.js
var INITIALS = {
  zh: "ㄓ",
  ch: "ㄔ",
  sh: "ㄕ",
  b: "ㄅ",
  p: "ㄆ",
  m: "ㄇ",
  f: "ㄈ",
  d: "ㄉ",
  t: "ㄊ",
  n: "ㄋ",
  l: "ㄌ",
  g: "ㄍ",
  k: "ㄎ",
  h: "ㄏ",
  j: "ㄐ",
  q: "ㄑ",
  x: "ㄒ",
  r: "ㄖ",
  z: "ㄗ",
  c: "ㄘ",
  s: "ㄙ"
};
var FINALS = {
  a: "ㄚ",
  o: "ㄛ",
  e: "ㄜ",
  ê: "ㄝ",
  ai: "ㄞ",
  ei: "ㄟ",
  ao: "ㄠ",
  ou: "ㄡ",
  an: "ㄢ",
  en: "ㄣ",
  ang: "ㄤ",
  eng: "ㄥ",
  er: "ㄦ",
  i: "ㄧ",
  ia: "ㄧㄚ",
  io: "ㄧㄛ",
  ie: "ㄧㄝ",
  iao: "ㄧㄠ",
  iu: "ㄧㄡ",
  ian: "ㄧㄢ",
  in: "ㄧㄣ",
  iang: "ㄧㄤ",
  ing: "ㄧㄥ",
  iong: "ㄩㄥ",
  u: "ㄨ",
  ua: "ㄨㄚ",
  uo: "ㄨㄛ",
  uai: "ㄨㄞ",
  ui: "ㄨㄟ",
  uan: "ㄨㄢ",
  un: "ㄨㄣ",
  uang: "ㄨㄤ",
  ueng: "ㄨㄥ",
  ong: "ㄨㄥ",
  ü: "ㄩ",
  üe: "ㄩㄝ",
  üan: "ㄩㄢ",
  ün: "ㄩㄣ"
};
var SPELLINGS = {
  yi: "i",
  ya: "ia",
  yo: "io",
  ye: "ie",
  yao: "iao",
  you: "iu",
  yan: "ian",
  yin: "in",
  yang: "iang",
  ying: "ing",
  yong: "iong",
  yu: "ü",
  yue: "üe",
  yuan: "üan",
  yun: "ün",
  wu: "u",
  wa: "ua",
  wo: "uo",
  wai: "uai",
  wei: "ui",
  wan: "uan",
  wen: "un",
  wang: "uang",
  weng: "ueng"
};
var SYLLABIC = { m: "ㄇ", n: "ㄣ", ng: "ㄫ", hm: "ㄏㄇ", hng: "ㄏㄫ" };
var TONE_MARKS = { "̄": 1, "́": 2, "̌": 3, "̀": 4 };
var SUFFIX = { 1: "", 2: "ˊ", 3: "ˇ", 4: "ˋ" };
function splitTone(syllable) {
  let tone = 5;
  const base = String(syllable ?? "").toLowerCase().normalize("NFD").replace(/[\u0304\u0301\u030C\u0300]/g, (mark) => (tone = TONE_MARKS[mark], "")).normalize("NFC");
  return { base, tone };
}
function pinyinToZhuyin(syllable) {
  const { base, tone } = splitTone(syllable);
  let body = SYLLABIC[base];
  if (!body) {
    const spelled = SPELLINGS[base] ?? base;
    const initial = ["zh", "ch", "sh"].find((i) => spelled.startsWith(i)) ?? (INITIALS[spelled[0]] ? spelled[0] : "");
    let final = spelled.slice(initial.length);
    if (["j", "q", "x"].includes(initial)) final = final.replace(/^u/, "ü");
    const emptyFinal = final === "i" && /^(zh|ch|sh|r|z|c|s)$/.test(initial);
    const finalSymbols = emptyFinal ? "" : FINALS[final];
    if (finalSymbols === void 0) return null;
    body = (INITIALS[initial] ?? "") + finalSymbols;
  }
  return tone === 5 ? `˙${body}` : body + SUFFIX[tone];
}

// src/core/preview.js
var SAMPLE = [["妈", "mā", 1], ["麻", "má", 2], ["马", "mǎ", 3], ["骂", "mà", 4], ["吗", "ma", 5]].map(([text, pinyin, tone]) => [{ text, pinyin, tone, zhuyin: pinyinToZhuyin(pinyin), isHan: true }]);
function renderPreview(container, settings) {
  container.replaceChildren(buildLine(document, SAMPLE, settings));
  container.classList.toggle("off", !settings.enabled);
}

// src/options/options.js
var byId = (id) => document.getElementById(id);
var [endpoint, apiKey, consent] = ["endpoint", "apikey", "consent"].map(byId);
var savedEndpoint = "";
function say(message, isError = false) {
  byId("server-status").textContent = message;
  byId("server-status").className = isError ? "status error" : "status";
}
byId("version").textContent = `Version ${chrome.runtime.getManifest().version}`;
loadSettings().then((s) => {
  savedEndpoint = s.translationEndpoint;
  endpoint.value = s.translationEndpoint;
  apiKey.value = s.translationApiKey;
  consent.checked = Boolean(s.translationEndpoint) && s.translationConsentEndpoint === s.translationEndpoint;
});
endpoint.addEventListener("input", () => {
  consent.checked = false;
});
byId("save").addEventListener("click", async () => {
  const address = normalizeEndpoint(endpoint.value);
  if (!address) return say("Enter a full https:// address. http:// works only for localhost.", true);
  if (!consent.checked) return say("Tick the box to confirm where subtitle text will go.", true);
  const granted = await chrome.permissions.request({ origins: [originPattern(address)] });
  if (!granted) return say("Chrome did not grant access, so nothing was saved.", true);
  const previous = savedEndpoint;
  await saveSettings({ translationEndpoint: address, translationConsentEndpoint: address, translationApiKey: apiKey.value });
  if (previous && originPattern(previous) !== originPattern(address)) {
    await chrome.permissions.remove({ origins: [originPattern(previous)] });
  }
  savedEndpoint = address;
  endpoint.value = address;
  say("Saved. You can now turn on “Translate to Chinese”.");
});
byId("test").addEventListener("click", async () => {
  if (!savedEndpoint || normalizeEndpoint(endpoint.value) !== savedEndpoint) return say("Save the server first.", true);
  say("Testing…");
  const reply = await chrome.runtime.sendMessage({ type: "yhc:test" });
  if (reply?.ok) say(`Connected. “hello” came back as “${reply.text}”.`);
  else say(reply?.error || "The test failed.", true);
});
byId("remove").addEventListener("click", async () => {
  const previous = savedEndpoint;
  await saveSettings({ autoTranslate: false, translationEndpoint: "", translationConsentEndpoint: "", translationApiKey: "" });
  if (previous) await chrome.permissions.remove({ origins: [originPattern(previous)] });
  savedEndpoint = endpoint.value = apiKey.value = "";
  consent.checked = false;
  say("Server removed. Translation is off.");
});
bindSettingsForm(document, {
  onNeedsSetup: () => {
    say("Save a server here before turning translation on.", true);
    endpoint.focus();
  },
  onPaint: (settings) => renderPreview(byId("preview"), settings)
});
