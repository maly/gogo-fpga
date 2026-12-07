const STORAGE_KEY = "gogo-fpga.ui-language";
const SUPPORTED = ["ja", "en", "cs"];
const STATE_KEY = "__gogoFpgaI18nState";
// Bundled copies of this module (editor, AI chat, project zip/store) must share
// one state, otherwise a bundle gets its own empty dictionaries.
const state = (globalThis[STATE_KEY] ??= { dictionaries: { ja: {}, en: {} }, language: "en" });

const TEXT_ATTRIBUTES = [
  ["data-i18n", "i18n", null],
  ["data-i18n-placeholder", "i18nPlaceholder", "placeholder"],
  ["data-i18n-title", "i18nTitle", "title"],
  ["data-i18n-aria-label", "i18nAriaLabel", "aria-label"],
  ["data-i18n-empty-text", "i18nEmptyText", "data-empty"],
  ["data-i18n-content", "i18nContent", "content"],
];

function storage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function detectLanguage({
  stored = storage()?.getItem(STORAGE_KEY),
  navigatorLanguage = globalThis.navigator?.language,
} = {}) {
  if (SUPPORTED.includes(stored)) return stored;
  const tag = String(navigatorLanguage ?? "").toLowerCase();
  if (tag.startsWith("ja")) return "ja";
  if (tag.startsWith("cs")) return "cs";
  return "en";
}

export function setDictionaries(next) {
  for (const lang of SUPPORTED) {
    const dictionary = next?.[lang];
    if (!dictionary || typeof dictionary !== "object" || Array.isArray(dictionary)) {
      throw new TypeError(`dictionary for ${lang} must be an object`);
    }
    state.dictionaries[lang] = dictionary;
  }
}

export async function loadDictionaries(baseUrl = "./i18n/") {
  const load = async (lang) => {
    const url = new URL(`${lang}.json`, new URL(baseUrl, document.baseURI));
    const response = await fetch(url, {
      mode: "same-origin",
      credentials: "omit",
      cache: "no-cache",
    });
    if (!response.ok) throw new Error(`failed to load ${lang}.json: ${response.status}`);
    return response.json();
  };
  const [ja, en, cs] = await Promise.all(SUPPORTED.map(load));
  setDictionaries({ ja, en, cs });
  state.language = detectLanguage();
  document.documentElement.lang = state.language;
}

export function getLanguage() {
  return state.language;
}

export function setLanguage(next) {
  if (!SUPPORTED.includes(next)) return state.language;
  state.language = next;
  storage()?.setItem(STORAGE_KEY, next);
  if (typeof document !== "undefined") document.documentElement.lang = next;
  return state.language;
}

export function t(key, params = {}) {
  const template = state.dictionaries[state.language]?.[key] ?? state.dictionaries.en[key] ?? key;
  return String(template).replace(/\{(\w+)\}/g, (match, name) =>
    Object.hasOwn(params, name) ? String(params[name]) : match);
}

export function applyTranslations(root = globalThis.document) {
  if (!root) return;
  for (const [selector, datasetKey, attribute] of TEXT_ATTRIBUTES) {
    for (const element of root.querySelectorAll(`[${selector}]`)) {
      const value = t(element.dataset[datasetKey]);
      if (attribute === null) element.textContent = value;
      else element.setAttribute(attribute, value);
    }
  }
}

export { STORAGE_KEY, SUPPORTED };
