import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  applyTranslations,
  detectLanguage,
  getLanguage,
  setDictionaries,
  setLanguage,
  t,
} from "../../web/lib/i18n.mjs";

const ja = JSON.parse(readFileSync(new URL("../../web/i18n/ja.json", import.meta.url), "utf8"));
const en = JSON.parse(readFileSync(new URL("../../web/i18n/en.json", import.meta.url), "utf8"));
const cs = JSON.parse(readFileSync(new URL("../../web/i18n/cs.json", import.meta.url), "utf8"));

test("language detection prefers the stored choice, then the browser language", () => {
  assert.equal(detectLanguage({ stored: "ja", navigatorLanguage: "en-US" }), "ja");
  assert.equal(detectLanguage({ stored: "en", navigatorLanguage: "ja-JP" }), "en");
  assert.equal(detectLanguage({ stored: null, navigatorLanguage: "ja-JP" }), "ja");
  assert.equal(detectLanguage({ stored: null, navigatorLanguage: "cs-CZ" }), "cs");
  assert.equal(detectLanguage({ stored: "cs", navigatorLanguage: "ja-JP" }), "cs");
  assert.equal(detectLanguage({ stored: "xx", navigatorLanguage: "en" }), "en");
  assert.equal(detectLanguage({ stored: null, navigatorLanguage: null }), "en");
});

test("dictionaries must be plain objects for both languages", () => {
  assert.throws(() => setDictionaries({ ja: {}, en: [] }), TypeError);
  assert.throws(() => setDictionaries({ ja: "x", en: {} }), TypeError);
  assert.throws(() => setDictionaries({ ja: {} }), TypeError);
  setDictionaries({ ja, en, cs });
});

test("t translates, interpolates and falls back to English then the key", () => {
  setDictionaries({
    ja: { "greeting": "こんにちは {name}", "onlyJa": "日本語だけ" },
    en: { "greeting": "Hello {name}", "onlyEn": "English only" },
    cs: { "greeting": "Dobrý den, {name}" },
  });
  setLanguage("ja");
  assert.equal(t("greeting", { name: "Ada" }), "こんにちは Ada");
  assert.equal(t("greeting"), "こんにちは {name}");
  assert.equal(t("onlyEn"), "English only");
  assert.equal(t("missing.key"), "missing.key");
  setLanguage("en");
  assert.equal(t("greeting", { name: "Ada" }), "Hello Ada");
  assert.equal(t("onlyJa"), "onlyJa");
  assert.equal(getLanguage(), "en");
});

test("setLanguage ignores unsupported values", () => {
  setLanguage("en");
  assert.equal(setLanguage("de"), "en");
  assert.equal(getLanguage(), "en");
});

test("applyTranslations fills text and attribute targets", () => {
  const text = { dataset: { i18n: "a" }, textContent: "" };
  const placeholder = { dataset: { i18nPlaceholder: "b" }, attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } };
  const title = { dataset: { i18nTitle: "a" }, attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } };
  const aria = { dataset: { i18nAriaLabel: "b" }, attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } };
  const empty = { dataset: { i18nEmptyText: "a" }, attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } };
  const root = {
    querySelectorAll(selector) {
      return {
        "[data-i18n]": [text],
        "[data-i18n-placeholder]": [placeholder],
        "[data-i18n-title]": [title],
        "[data-i18n-aria-label]": [aria],
        "[data-i18n-empty-text]": [empty],
      }[selector] ?? [];
    },
  };
  setDictionaries({ ja: {}, en: { a: "Alpha", b: "Beta" }, cs: {} });
  setLanguage("en");
  applyTranslations(root);
  assert.equal(text.textContent, "Alpha");
  assert.deepEqual(placeholder.attributes, { placeholder: "Beta" });
  assert.deepEqual(title.attributes, { title: "Alpha" });
  assert.deepEqual(aria.attributes, { "aria-label": "Beta" });
  assert.deepEqual(empty.attributes, { "data-empty": "Alpha" });
});

test("applyTranslations without a document is a no-op", () => {
  assert.doesNotThrow(() => applyTranslations());
});

test("Japanese, English and Czech dictionaries have the same keys and placeholders", () => {
  assert.deepEqual(Object.keys(ja).sort(), Object.keys(en).sort());
  assert.deepEqual(Object.keys(cs).sort(), Object.keys(en).sort());
  const placeholders = (value) => [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const key of Object.keys(en)) {
    assert.deepEqual(placeholders(ja[key]), placeholders(en[key]), key);
    assert.deepEqual(placeholders(cs[key]), placeholders(en[key]), key);
  }
});
