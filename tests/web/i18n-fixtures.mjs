import { readFileSync } from "node:fs";
import { setDictionaries, setLanguage } from "../../web/lib/i18n.mjs";

export function useLanguage(language = "en") {
  const read = (lang) =>
    JSON.parse(readFileSync(new URL(`../../web/i18n/${lang}.json`, import.meta.url), "utf8"));
  setDictionaries({ ja: read("ja"), en: read("en"), cs: read("cs") });
  return setLanguage(language);
}
