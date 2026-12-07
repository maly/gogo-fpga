import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const webRoot = join(import.meta.dirname, "../../web");
const CJK = /[\u3040-\u30ff\u4e00-\u9fff]/;

// Every entry must match at least one line, so stale entries fail too.
const ALLOWED = [
  { file: "ide.mjs", pattern: /(\/\/|\/\*)/, reason: "Japanese code comments" },
  { file: "lib/ai-chat-ui.mjs", pattern: /午後のFPGA/, reason: "product name in the OpenRouter header preview" },
  { file: "lib/libraries.mjs", pattern: /.*/, reason: "internal assert() invariant messages; not a normal UI path" },
  { file: "lib/library-selector.mjs", pattern: /依存:/, reason: "dependency prefix in the library details" },
  { file: "lib/openrouter-auth.mjs", pattern: /午後のFPGA/, reason: "product name" },
  { file: "lib/openrouter-chat.mjs", pattern: /午後のFPGA/, reason: "product name" },
  { file: "lib/openrouter-models.mjs", pattern: /(\/\/|\/\*)/, reason: "Japanese code comments" },
  { file: "lib/workflow-ui.mjs", pattern: /(workflow\.|未実行)/, reason: "Japanese status sentinels received from callers and mapped to dictionary keys" },
];

function sourceFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...sourceFiles(path));
    else if (/\.(?:mjs|js)$/.test(entry.name)) files.push(path);
  }
  return files;
}

test("Japanese text in web/ stays inside the dictionaries or a justified exception", () => {
  const used = new Set();
  const violations = [];
  for (const path of sourceFiles(webRoot)) {
    const file = relative(webRoot, path).split(sep).join("/");
    readFileSync(path, "utf8").split(/\r?\n/).forEach((line, index) => {
      if (!CJK.test(line)) return;
      const entry = ALLOWED.find((candidate) => candidate.file === file && candidate.pattern.test(line));
      if (!entry) violations.push(`${file}:${index + 1}: ${line.trim()}`);
      else used.add(entry);
    });
  }
  assert.deepEqual(violations, [], "untranslated Japanese text outside web/i18n");
  for (const entry of ALLOWED) {
    assert.ok(used.has(entry), `unused exception for ${entry.file}: ${entry.reason}`);
  }
});
