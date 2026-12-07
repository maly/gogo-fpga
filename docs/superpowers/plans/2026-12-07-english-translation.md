# English translation implementation plan

> **For agentic workers:** This plan is executed on branch `opencode/english-translation`.
> Steps use `- [ ]` checkboxes.

**Goal:** English twins of four root documents, English agent skills, and a bilingual (ja/en) web UI.

**Architecture:** Additive English documents, in-place skill translation, and a hand-written i18n layer in `web/lib/i18n.mjs` backed by `web/i18n/ja.json` and `web/i18n/en.json`.

**Tech Stack:** Markdown, ESM JavaScript, JSON dictionaries, Node test runner, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-07-english-translation-design.md`

---

## Part 1: documentation twins

### Task 1: AGENTS-EN.md

**Files:**
- Create: `AGENTS-EN.md`
- Modify: `AGENTS.md` (one link line at the top)

- [ ] Translate all sections 1-10 faithfully; keep commands, paths, table rows and code blocks verbatim.
- [ ] Language rule (section 2) reads: "Documentation is written in Japanese. English versions (-EN) exist for AGENTS, README, RESEARCH and SECURITY; the Japanese original is authoritative."
- [ ] Section 8 notes that yomiyasu applies to the Japanese documents, not the English twins.
- [ ] Add `English: [AGENTS-EN.md](AGENTS-EN.md)` at the top of `AGENTS.md` and `Japanese: [AGENTS.md](AGENTS.md)` at the top of `AGENTS-EN.md`.
- [ ] Verify: `python3 .github/scripts/check-links.py` (or `sh tests/check-links/run.sh`), `python3 .github/scripts/check-jisx0213.py`, `git diff --check`.

### Task 2: README-EN.md

**Files:**
- Create: `README-EN.md`
- Modify: `README.md` (link line)

- [ ] Translate the full README; keep the product name, links, commands and badge markup.
- [ ] Add cross links in both directions.
- [ ] Verify: link check and size check.

### Task 3: SECURITY-EN.md

**Files:**
- Create: `SECURITY-EN.md`
- Modify: `SECURITY.md` (link line)

- [ ] Translate the policy; keep the advisory URL unchanged.
- [ ] Add cross links.
- [ ] Verify: link check.

### Task 4: RESEARCH-EN.md

**Files:**
- Create: `RESEARCH-EN.md`
- Modify: `RESEARCH.md` (link line)

- [ ] Translate the full research summary; keep links, IDs and numbers exact.
- [ ] Add cross links.
- [ ] Verify: `python3 .github/scripts/check-document-size.py`. If the twin exceeds 40,000 bytes, either split it into `docs/`-style topic files or add an exact-path exception to `.github/document-size-allowlist.tsv` with kind, limit and reason.
- [ ] Verify: `python3 .github/scripts/check-links.py`, `python3 .github/scripts/check-jisx0213.py`.

## Part 2: skills

### Task 5: `ai-assist`

- [ ] Translate `.agents/skills/ai-assist/SKILL.md` in place; keep paths, commands and Japanese examples used as data.

### Task 6: `document-structure`

- [ ] Translate `.agents/skills/document-structure/SKILL.md` in place.

### Task 7: `experiment-record`

- [ ] Translate `.agents/skills/experiment-record/SKILL.md`, `references/record-template.md`, `references/pitfalls.md` in place.

### Task 8: `fake-usb`

- [ ] Translate `.agents/skills/fake-usb/SKILL.md` in place.

### Task 9: `jisx0213-text`

- [ ] Translate `.agents/skills/jisx0213-text/SKILL.md` in place; keep out-of-range character examples as data.

### Task 10: `vendor-update`

- [ ] Translate `.agents/skills/vendor-update/SKILL.md` in place.

### Task 11: skill verification

- [ ] `git diff --check` and the `agent-docs` link check (`sh tests/check-links/run.sh`).
- [ ] Confirm `.claude/skills/*` still resolve and `yomiyasu` is untouched.

## Part 3: UI i18n

### Task 12: i18n core module and dictionaries

**Files:**
- Create: `web/lib/i18n.mjs`
- Create: `web/i18n/ja.json`, `web/i18n/en.json`
- Test: `tests/web/i18n.test.mjs`

API:

```js
export function t(key, params = {}) // {name} interpolation, en fallback, then key
export function getLanguage()      // "ja" | "en"
export function setLanguage(lang)  // persists to localStorage["gogo-fpga.ui-language"]
export function detectLanguage()   // stored -> navigator.language -> "en"
export function applyTranslations(root = document)
export async function loadDictionaries()
```

- [ ] Test: `detectLanguage` maps `ja-JP` to `ja`, `cs-CZ` to `en`, stored value wins.
- [ ] Test: `t("a.b", {n: 2})` substitutes `{n}`; missing key falls back to English, then to the key.
- [ ] Test: `applyTranslations` fills `[data-i18n]`, `[data-i18n-placeholder]`, `[data-i18n-title]`, `[data-i18n-aria-label]`.
- [ ] Run: `node --test tests/web/i18n.test.mjs`.

### Task 13: HTML shell and switcher

**Files:**
- Modify: `web/index.html`
- Modify: `web/app.js` (bootstrap)

- [ ] Replace visible Japanese text with `data-i18n` keys (placeholder, title, aria-label variants where needed).
- [ ] Add the JA/EN switcher; on change, `setLanguage()` then `location.reload()`.
- [ ] Set `<html lang>` from the active language at startup.
- [ ] Add the initial keys to both dictionaries.

### Task 14: main application modules

**Files:** `web/ide.mjs`, `web/app.js`, `web/editor/editor.mjs`, `web/lib/workspace-ui.mjs`, `web/lib/workflow-ui.mjs`, `web/lib/options.mjs`, `web/lib/project.mjs`, `web/lib/project-store.mjs`, `web/lib/project-zip.mjs`, `web/lib/boards.mjs`, `web/lib/browser-support.mjs`, `web/lib/classify-result.mjs`, `web/lib/publication-info.mjs`, `web/lib/local-completion.mjs`, `web/lib/terminal-output.mjs`, `web/lib/tool-diagnostics.mjs`, `web/lib/parse-progress.mjs`.

- [ ] Move every user-visible string into `t("key")` and both dictionaries.
- [ ] Keep log output from external tools untouched.
- [ ] Update `tests/web/*.test.mjs` assertions for these modules to English.

### Task 15: libraries and formal views

**Files:** `web/lib/libraries.mjs`, `library-selector.mjs`, `formal-capabilities.mjs`, `formal-runner.mjs`, `formal-properties.mjs`, `formal-assets.mjs`, `sim-runner.mjs`, `decompress.mjs`, `build-runner.mjs`, `build-args.mjs`, `build-summary.mjs`, `design-flow.mjs`, `hdl-keywords.mjs`.

- [ ] Extract and translate the strings; update the matching unit tests.

### Task 16: AI assistant

**Files:** `web/lib/ai-chat-ui.mjs`, `ai-skills.mjs`, `ai-knowledge.mjs`, `ai-grading.mjs`, `ai-proposals.mjs`, `ai-read-tools.mjs`, `ai-references.mjs`, `ai-structured.mjs`, `ai-usage.mjs`, `ai-history.mjs`, `ai-project-summary.mjs`, `openrouter-ui.mjs`, `openrouter-auth.mjs`, `openrouter-chat.mjs`, `openrouter-models.mjs`.

- [ ] Translate static chat strings and system prompts to English.
- [ ] Add the instruction: "Answer in the language of the UI: Japanese for ja, English for en."
- [ ] Translate model knowledge snippets.
- [ ] Update `tests/web/ai-*.test.mjs` and `tests/e2e/ai-chat.spec.mjs` assertions.

### Task 17: generated templates

**Files:** `web/lib/templates.mjs`, `tests/web/templates.test.mjs`.

- [ ] Translate generated HDL comments to English; update the test.

### Task 18: E2E and browser-acceptance language setup

**Files:** `tests/e2e/*.spec.mjs`, `tests/e2e/*-helpers.mjs`, `tests/browser-acceptance/*.mjs`.

- [ ] Add a helper that calls `page.addInitScript` to set `localStorage["gogo-fpga.ui-language"]`.
- [ ] Run E2E in English by default; keep one Japanese smoke test (`ide.spec.mjs`).
- [ ] Update Japanese assertions in `ai-chat.spec.mjs`, `web-flasher.spec.mjs`, `workflow.spec.mjs`, `synthesis.spec.mjs`, `vhdl.spec.mjs`, `simulation.spec.mjs`, `openrouter-auth.spec.mjs`, `project-deletion.spec.mjs`, `surfer-dpr.spec.mjs`, `s5-synthesis.spec.mjs`, `formal-no-targets.spec.mjs`, `boards-flash.spec.mjs`, `browser-guidance.spec.mjs`, `publication-info.spec.mjs`, `local-completion.spec.mjs`, `ide.spec.mjs`.

### Task 19: guard test

**Files:** `tests/web/no-japanese-ui.test.mjs`.

- [ ] Scan `web/**/*.{mjs,js,html,json}` for CJK characters.
- [ ] Allow `web/i18n/*.json`.
- [ ] Ignore comments with a documented heuristic (lines whose first non-space token is `//`, `*`, `/*`), and keep an explicit allowlist of remaining hits with a reason that shrinks to empty.
- [ ] Fail when a new unlisted Japanese string appears.

### Task 20: final verification

- [ ] `node --test tests/web/*.test.mjs`
- [ ] `npx playwright test`
- [ ] `scripts/build-web.sh`
- [ ] Screenshots of the four board views, checked by eye.
- [ ] `git diff --check`, `python3 .github/scripts/check-links.py`, `python3 .github/scripts/check-jisx0213.py`, `python3 .github/scripts/check-document-size.py`.
