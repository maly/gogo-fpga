# English translation of root docs, agent skills and the web UI

Date: 2026-12-07
Status: approved for planning

## Goal

Add English versions of the four root documents, translate the repository agent
skills to English, and make the web application UI bilingual (English and
Japanese) with a small hand-written i18n layer.

## Scope

In scope:

- `AGENTS.md`, `README.md`, `RESEARCH.md`, `SECURITY.md`: new English twins.
- `.agents/skills/*`: `SKILL.md` and their referenced Markdown translated in place.
- `web/`: every string a user can see, in both languages.

Out of scope:

- `docs/` (stays Japanese), `NOTICE`, `THIRD_PARTY_NOTICES.md` (legal notices stay
  Japanese), `CLAUDE.md` (`@AGENTS.md`).
- `vendor/` and `third_party/` (external code; `yomiyasu` is a symlink into
  `vendor/` and stays untouched).
- `public_html/index.html` (the tracked guidance page, not the app).
- Code comments, unless a file is touched anyway and the comment is part of the
  translated block.

## Decisions

1. English documentation is additive: `AGENTS-EN.md`, `README-EN.md`,
   `RESEARCH-EN.md`, `SECURITY-EN.md`. The Japanese original stays authoritative.
2. Skills are translated in place. `.claude/skills/*` are symlinks to
   `.agents/skills/*`, so they need no separate change.
3. The UI uses a hand-written i18n layer (`ja.json`, `en.json`, `data-i18n`
   attributes, a `t()` function), language from `navigator.language` with a
   switcher persisted in `localStorage`.

## Part 1: documentation twins

- Each Japanese original gets one line at the top:
  `English: [AGENTS-EN.md](AGENTS-EN.md)`; each English twin gets
  `Japanese: [AGENTS.md](AGENTS.md)`.
- `AGENTS-EN.md` translates the whole document faithfully, including the skill
  table and the verification commands, with one deliberate change: the language
  rule states the real state of the repository:
  "Documentation is written in Japanese. English versions (-EN) exist for
  AGENTS, README, RESEARCH and SECURITY; the Japanese original is
  authoritative."
- Section 8 (`yomiyasu`) keeps its content and adds that Japanese proofreading
  applies to the Japanese documents, not to the English twins.
- Commands, paths and code blocks are copied verbatim.
- Checks: `check-links`, `check-jisx0213`, `git diff --check`, and
  `check-document-size`. If an English twin exceeds 40,000 bytes, split it or add
  an exact-path entry with kind, limit and reason to
  `.github/document-size-allowlist.tsv`.

## Part 2: skills

Translate in place, keeping frontmatter structure, file paths and command lines:

- `ai-assist`, `document-structure`, `experiment-record` (including
  `references/record-template.md` and `references/pitfalls.md`), `fake-usb`,
  `jisx0213-text`, `vendor-update`.

Japanese text that is data stays as data: JIS X 0213 example characters,
quoted Japanese passages, and Japanese document excerpts used as examples.
`yomiyasu` is not touched because it is a symlink into `vendor/`.

## Part 3: UI i18n

### Core module

New `web/lib/i18n.mjs`:

- `t(key, params = {})`: looks the key up in the active dictionary, substitutes
  `{name}` placeholders, falls back to English, then to the key itself.
- `getLanguage()`, `setLanguage(language)`: read and write
  `localStorage["gogo-fpga.ui-language"]`.
- `detectLanguage()`: stored value, else `navigator.language` (`ja*` maps to
  `ja`, everything else to `en`), else `en`.
- `applyTranslations(root = document)`: walks `[data-i18n]`,
  `[data-i18n-placeholder]`, `[data-i18n-title]`, `[data-i18n-aria-label]` and
  sets text content or the matching attribute.
- Sets `document.documentElement.lang` and dispatches a `languagechange` event.

Dictionaries live in `web/i18n/ja.json` and `web/i18n/en.json` as flat objects
with dot-separated keys (for example `toolbar.build`). The browser loads them
with `fetch`; unit tests read the same JSON from disk.

### Detection, switcher, persistence

- Initial language: `detectLanguage()`.
- A JA/EN switcher in the header persists the choice and reloads the page in v1.
  Reloading is deliberate: it guarantees every dynamic view picks up the new
  language, and project state is already persisted in OPFS.
- `<html lang>` follows the active language.

### Strings to translate

Everything visible in `web/`: `index.html`, `app.js`, `ide.mjs`,
`editor/editor.mjs`, and the UI, dialog and error strings in `web/lib/*.mjs`.
Tool output from Yosys, nextpnr, GHDL and Icarus stays untouched because it is
upstream English output.

AI assistant:

- Translate the system prompts and static chat strings to English.
- Add an instruction to answer in the UI language (Japanese for `ja`, English
  for `en`).
- Translate the knowledge snippets that are sent to the model.

Generated HDL templates (`web/lib/templates.mjs`): translate the generated
comments to English.

### Tests

- Unit tests: set the language explicitly and assert English strings; add
  dictionary tests for key parity, identical `{param}` sets, and no duplicate
  keys.
- E2E and browser-acceptance: set the language with `addInitScript` before
  navigation (English by default, one Japanese smoke test) and update Japanese
  assertions.
- Guard test: no Japanese text in `web/` outside the dictionaries. Until the
  migration is complete the guard has an explicit, shrinking allowlist of
  not-yet-migrated files; comments are excluded by a documented heuristic and
  any remaining hit must be listed with a reason.
- Site distribution test: include the new `web/i18n/` assets if the test
  enumerates shipped files.

### Verification

- `node --test tests/web/*.test.mjs`
- `npx playwright test`
- `scripts/build-web.sh`
- Screenshots of the four board views, checked by eye and reported in the PR.

## Delivery

Separate PRs, each green on its own:

1. Documentation twins.
2. Skills.
3. UI i18n core (module, dictionaries for the app shell, switcher, guard test
   with allowlist, E2E language setup).
4. UI modules (workspace, libraries, formal views, AI chat, templates) until the
   guard allowlist is empty.

No PR is merged by the agent; `main` stays protected.
