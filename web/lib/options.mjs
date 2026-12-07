import { getBoard } from "./boards.mjs";
import { t } from "./i18n.mjs";

const FREQUENCIES = new Set([
  "default",
  "1000000",
  "2500000",
  "3000000",
  "10000000",
]);
const VERBOSITY = new Set(["default", "verbose", "debug"]);

export function defaultOptions() {
  return {
    operation: "write",
    target: "sram",
    flashType: "internal",
    verify: "default",
    offset: "0",
    unprotectFlash: false,
    frequency: "default",
    reset: false,
    verbosity: "default",
    mcufw: false,
    userFlash: false,
    protectFlash: false,
    dumpSize: "all",
    dumpSizeBytes: "",
  };
}

function option(enabled, reason = "") {
  return { enabled, reason };
}

function parseByteValue(value) {
  const text = String(value ?? "").trim();
  if (!/^(?:0[xX][0-9a-fA-F]+|[0-9]+)$/.test(text)) {
    return null;
  }
  const number = Number(text.startsWith("0x") || text.startsWith("0X")
    ? BigInt(text)
    : text);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

function currentOperation(options) {
  return options?.operation;
}

export function getApplicability(boardId, options) {
  const board = getBoard(boardId);
  const operation = currentOperation(options);
  const isWrite = operation === "write";
  const isFlashWrite = isWrite && options.target === "flash";
  const isInternalWrite = isFlashWrite && options.flashType === "internal";
  const hasExternalFlash = board !== null && board.id !== "tangnano1k";
  const isExternalWrite = isFlashWrite && options.flashType === "external" && hasExternalFlash;
  const canDump = hasExternalFlash;
  const canErase = board?.id === "tangnano20k";

  const noExternalFlash = t("options.noExternalFlash");
  const noInternalFlash = t("options.noInternalFlash20k");
  const unsupportedErase = t("options.unsupportedErase");

  return {
    operation: {
      write: option(true),
      dump: option(canDump, canDump ? "" : noExternalFlash),
      erase: option(canErase, canErase ? "" : unsupportedErase),
    },
    target: option(isWrite),
    flashType: option(isFlashWrite || operation === "dump" || operation === "erase"),
    internalFlash: option(
      isFlashWrite && board?.id !== "tangnano20k",
      board?.id === "tangnano20k" ? noInternalFlash : "",
    ),
    externalFlash: option(
      (isFlashWrite && hasExternalFlash) ||
        ((operation === "dump" || operation === "erase") && hasExternalFlash),
      hasExternalFlash ? "" : noExternalFlash,
    ),
    verify: option(
      isExternalWrite,
      isExternalWrite
        ? ""
        : t("options.verifyUnsupported"),
    ),
    offset: option(
      isExternalWrite || (operation === "dump" && canDump),
      t("options.offsetHint"),
    ),
    unprotectFlash: option(
      isExternalWrite,
      operation === "erase"
        ? t("options.unprotectErase")
        : t("options.unprotectOnlyExternal"),
    ),
    frequency: option(true),
    reset: option(isWrite, t("options.resetOnlyWrite")),
    verbosity: option(true),
    mcufw: option(
      isInternalWrite && board?.id === "tangnano4k",
      t("options.mcufwOnly4k"),
    ),
    userFlash: option(
      isInternalWrite && board?.id === "tangnano9k",
      t("options.userFlashOnly9k"),
    ),
    protectFlash: option(
      false,
      t("options.protectUnsupported"),
    ),
    dumpSize: option(operation === "dump" && canDump),
  };
}

export function validateOptions(boardId, options, { fileSizes } = {}) {
  const errors = [];
  const board = getBoard(boardId);
  if (!board) {
    return [t("options.unsupportedBoard", { board: boardId })];
  }
  if (!options || typeof options !== "object") {
    return [t("options.unreadable")];
  }

  const applicability = getApplicability(boardId, options);
  const operation = options.operation;
  if (!["write", "dump", "erase"].includes(operation)) {
    errors.push(t("options.selectOperation"));
    return errors;
  }
  if (!applicability.operation[operation].enabled) {
    errors.push(applicability.operation[operation].reason);
  }

  if (operation === "write") {
    if (!["sram", "flash"].includes(options.target)) {
      errors.push(t("options.selectTarget"));
    } else if (options.target === "flash") {
      if (!["internal", "external"].includes(options.flashType)) {
        errors.push(t("options.selectFlashType"));
      } else if (
        options.flashType === "internal" &&
        !applicability.internalFlash.enabled
      ) {
        errors.push(applicability.internalFlash.reason || t("options.internalUnavailable"));
      } else if (
        options.flashType === "external" &&
        !applicability.externalFlash.enabled
      ) {
        errors.push(applicability.externalFlash.reason || t("options.externalUnavailable"));
      }
    } else if (options.flashType === "external") {
      errors.push(t("options.noExternalForSram"));
    }
  } else if (options.flashType !== "external") {
    errors.push(t("options.externalRequired"));
  }

  if (options.verify !== "default" && typeof options.verify !== "boolean") {
    errors.push(t("options.invalidVerify"));
  } else if (options.verify !== "default" && !applicability.verify.enabled) {
    errors.push(applicability.verify.reason);
  }

  const offset = parseByteValue(options.offset);
  if (offset === null || offset > 0xffffffff) {
    errors.push(t("options.invalidOffset"));
  } else {
    const offsetApplies = applicability.offset.enabled;
    if (!offsetApplies && offset !== 0) {
      errors.push(t("options.offsetNotAllowed"));
    } else if (
      offsetApplies &&
      (offset > board.flashBytes ||
        (operation === "write" && options.target === "flash" && offset >= board.flashBytes))
    ) {
      errors.push(t("options.offsetTooLarge"));
    }
  }

  if (options.unprotectFlash && !applicability.unprotectFlash.enabled) {
    errors.push(applicability.unprotectFlash.reason);
  }
  if (!FREQUENCIES.has(options.frequency)) {
    errors.push(t("options.invalidFrequency"));
  }
  if (options.reset && !applicability.reset.enabled) {
    errors.push(applicability.reset.reason);
  }
  if (!VERBOSITY.has(options.verbosity)) {
    errors.push(t("options.invalidVerbosity"));
  }
  if (options.mcufw && !applicability.mcufw.enabled) {
    errors.push(applicability.mcufw.reason);
  }
  if (options.userFlash && !applicability.userFlash.enabled) {
    errors.push(applicability.userFlash.reason);
  }
  if (options.protectFlash) {
    errors.push(applicability.protectFlash.reason);
  }

  let dumpSize;
  if (!["all", "custom"].includes(options.dumpSize)) {
    errors.push(t("options.invalidDumpSize"));
  } else if (operation === "dump") {
    dumpSize = options.dumpSize === "all"
      ? board.flashBytes
      : parseByteValue(options.dumpSizeBytes);
    if (!Number.isSafeInteger(dumpSize) || dumpSize <= 0 || dumpSize > 0xffffffff) {
      errors.push(t("options.invalidDumpBytes"));
    }
  } else if (options.dumpSize !== "all") {
    errors.push(t("options.dumpSizeOnlyDump"));
  }

  if (fileSizes !== undefined) {
    if (
      operation === "write" &&
      (!Number.isSafeInteger(fileSizes.fs) || fileSizes.fs <= 0)
    ) {
      errors.push(t("options.selectBitstream"));
    }
    if (options.mcufw && (
      !Number.isSafeInteger(fileSizes.mcufw) || fileSizes.mcufw <= 0
    )) {
      errors.push(t("options.selectMcufw"));
    }
    if (options.userFlash && (
      !Number.isSafeInteger(fileSizes.userFlash) || fileSizes.userFlash <= 0
    )) {
      errors.push(t("options.selectUserFlash"));
    }
  }

  if (offset !== null && offset !== undefined && offset <= 0xffffffff) {
    let length;
    if (operation === "dump") {
      length = dumpSize;
    } else if (
      operation === "write" &&
      options.target === "flash" &&
      options.flashType === "external"
    ) {
      length = fileSizes?.fs;
    }
    if (Number.isSafeInteger(length) && offset + length > board.flashBytes) {
      errors.push(t("options.offsetDataTooLarge"));
    }
  }

  return errors;
}
