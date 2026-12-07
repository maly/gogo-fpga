import assert from "node:assert/strict";
import test from "node:test";

import { classifyResult } from "../../web/lib/classify-result.mjs";
import { useLanguage } from "./i18n-fixtures.mjs";

useLanguage("en");

test("classifyResult succeeds only for a clean zero exit", () => {
  assert.deepEqual(classifyResult({ exitCode: 0, log: "Done" }), {
    ok: true,
    reason: "Success",
  });
  assert.deepEqual(classifyResult({ exitCode: 0, log: "FAIL" }), {
    ok: false,
    reason: "Write failed",
  });
  assert.deepEqual(classifyResult({ exitCode: 1, log: "Done" }), {
    ok: false,
    reason: "Write failed",
  });
});

test("classifyResult recognizes timeout, IDCODE, USB, board, and file errors", () => {
  assert.equal(
    classifyResult({ exitCode: 1, timedOut: true }).reason,
    "Timed out",
  );
  assert.equal(
    classifyResult({ exitCode: 1, log: "ETIMEDOUT" }).reason,
    "Timed out",
  );
  assert.equal(
    classifyResult({
      exitCode: 1,
      log: "mismatch between target's idcode and bitstream idcode",
    }).reason,
    "IDCODE mismatch",
  );
  assert.equal(
    classifyResult({
      exitCode: 1,
      log: "unable to open ftdi device: -3 (device not found)",
    }).reason,
    "No device",
  );
  assert.equal(
    classifyResult({ exitCode: 1, log: "NotFoundError: Device disconnected" })
      .reason,
    "No device",
  );
  assert.equal(
    classifyResult({ exitCode: 1, log: "Error: cannot find board" }).reason,
    "Unsupported board",
  );
  assert.equal(
    classifyResult({ exitCode: 1, log: "FsParser: Potential corrupted file" })
      .reason,
    "File load failed",
  );
  assert.equal(
    classifyResult({
      exitCode: 1,
      log: "TypeError: [object Int32Array] is not a shared typed array",
    }).reason,
    "Runtime error",
  );
});
