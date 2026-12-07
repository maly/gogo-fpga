const STORAGE_KEY = "gogo-fpga.ui-language";
const SUPPORTED = ["ja", "en"];
const dictionaries = { ja: {}, en: {} };
let language = "en";

const TEXT_ATTRIBUTES = [
  ["data-i18n", "i18n", null],
  ["data-i18n-placeholder", "i18nPlaceholder", "placeholder"],
  ["data-i18n-title", "i18nTitle", "title"],
  ["data-i18n-aria-label", "i18nAriaLabel", "aria-label"],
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
  return String(navigatorLanguage ?? "").toLowerCase().startsWith("ja") ? "ja" : "en";
}

export function setDictionaries(next) {
  for (const lang of SUPPORTED) {
    const dictionary = next?.[lang];
    if (!dictionary || typeof dictionary !== "object" || Array.isArray(dictionary)) {
      throw new TypeError(`dictionary for ${lang} must be an object`);
    }
    dictionaries[lang] = dictionary;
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
  const [ja, en] = await Promise.all([load("ja"), load("en")]);
  setDictionaries({ ja, en });
  language = detectLanguage();
  document.documentElement.lang = language;
}

export function getLanguage() {
  return language;
}

export function setLanguage(next) {
  if (!SUPPORTED.includes(next)) return language;
  language = next;
  storage()?.setItem(STORAGE_KEY, next);
  if (typeof document !== "undefined") document.documentElement.lang = next;
  return language;
}

export function t(key, params = {}) {
  const template = dictionaries[language]?.[key] ?? dictionaries.en[key] ?? key;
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
