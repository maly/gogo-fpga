import { t } from "./i18n.mjs";

const IDCODE_MISMATCH =
  /mismatch between target['’]s idcode and bitstream idcode|idcode.{0,30}(?:mismatch|does not match)|(?:mismatch|does not match).{0,30}idcode/i;
const DEVICE_MISSING =
  /unable to open ftdi device|device not found|no device found|jtag init failed|notfounderror|device disconnected/i;
const UNSUPPORTED_BOARD = /cannot find board/i;
const INVALID_FILE = /fsparser|can't parse file|cannot parse file/i;
const TIMEOUT = /etimedout|timed?\s*out|timeout/i;
const RUNTIME_FAILURE =
  /suspenderror|trying to suspend without webassembly\.promising|shared typed array|atomics\.waitasync/i;

export function classifyResult({
  exitCode,
  log = "",
  timedOut = false,
  operation = "write",
}) {
  const failureReason = operation === "dump"
    ? t("result.dumpFailed")
    : operation === "erase"
      ? t("result.eraseFailed")
      : t("result.writeFailed");
  if (timedOut || TIMEOUT.test(log)) {
    return { ok: false, reason: t("result.timeout") };
  }
  if (IDCODE_MISMATCH.test(log)) {
    return { ok: false, reason: t("result.idcodeMismatch") };
  }
  if (DEVICE_MISSING.test(log)) {
    return { ok: false, reason: t("result.noDevice") };
  }
  if (UNSUPPORTED_BOARD.test(log)) {
    return { ok: false, reason: t("result.unsupportedBoard") };
  }
  if (INVALID_FILE.test(log)) {
    return { ok: false, reason: t("result.fileLoadFailed") };
  }
  if (RUNTIME_FAILURE.test(log)) {
    return { ok: false, reason: t("result.runtimeError") };
  }
  if (exitCode !== 0 || /\bFAIL\b/i.test(log)) {
    return { ok: false, reason: failureReason };
  }
  return { ok: true, reason: t("result.success") };
}
