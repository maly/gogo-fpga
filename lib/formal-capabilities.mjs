import { t } from "./i18n.mjs";

function capability(entry) {
  const { reasonKey, ...rest } = entry;
  return Object.freeze({
    ...rest,
    modes: Object.freeze(entry.modes),
    blockers: Object.freeze(entry.blockers),
    get reason() { return t(reasonKey); },
  });
}

export const FORMAL_SOLVERS = Object.freeze([
  capability({ id: "yices2", label: "Yices2", smtbmc: "yices", command: "yices-smt2", source: "vendor/yices2",
    status: "probe-verified", modes: ["bmc", "prove", "cover"], blockers: [], deprecated: false,
    reasonKey: "formal.capability.verified" }),
  capability({ id: "z3", label: "Z3", smtbmc: "z3", command: "z3", source: "vendor/z3",
    status: "probe-verified", modes: ["bmc", "prove", "cover"], blockers: [], deprecated: false,
    reasonKey: "formal.capability.verified" }),
  capability({ id: "bitwuzla", label: "Bitwuzla", smtbmc: "bitwuzla", command: "bitwuzla", source: "vendor/bitwuzla",
    status: "product-unqualified", modes: [], blockers: ["product-qualification-missing", "dependency-distribution-unreviewed"], deprecated: false,
    reasonKey: "formal.capability.productUnqualified" }),
  capability({ id: "boolector", label: "Boolector", smtbmc: "boolector", command: "boolector", source: "vendor/boolector",
    status: "product-unqualified", modes: [], blockers: ["product-qualification-missing", "dependency-distribution-unreviewed", "maintenance-ended"], deprecated: true,
    reasonKey: "formal.capability.maintenanceEnded" }),
  capability({ id: "cvc4", label: "CVC4", smtbmc: "cvc4", command: "cvc4", source: null,
    status: "distribution-unreviewed", modes: [], blockers: ["source-unpinned", "build-unverified", "adapter-unverified", "distribution-unreviewed"], deprecated: false,
    reasonKey: "formal.capability.upstreamOption" }),
  capability({ id: "cvc5", label: "cvc5", smtbmc: "cvc5", command: "cvc5", source: null,
    status: "distribution-unreviewed", modes: [], blockers: ["source-unpinned", "build-unverified", "adapter-unverified", "distribution-unreviewed"], deprecated: false,
    reasonKey: "formal.capability.upstreamOption" }),
  capability({ id: "mathsat", label: "MathSAT", smtbmc: "mathsat", command: "mathsat", source: null,
    status: "distribution-unreviewed", modes: [], blockers: ["source-unpinned", "build-unverified", "adapter-unverified", "distribution-unreviewed"], deprecated: false,
    reasonKey: "formal.capability.upstreamOption" }),
  capability({ id: "abc", label: "ABC (SMTBMC)", smtbmc: "abc", command: "yosys-abc", source: "vendor/yosys/abc",
    status: "adapter-missing", modes: [], blockers: ["adapter-missing", "formal-execution-unverified"], deprecated: false,
    reasonKey: "formal.capability.abcSolverAdapterMissing" }),
  capability({ id: "dummy", label: "dummy", smtbmc: "dummy", command: null, source: "vendor/yosys",
    status: "diagnostic-only", modes: [], blockers: ["diagnostic-only"], deprecated: false,
    reasonKey: "formal.capability.diagnosticOnly" }),
]);

export const FORMAL_ENGINES = Object.freeze([
  capability({ id: "smtbmc", label: "SBY / SMTBMC", kind: "sby", status: "probe-verified",
    modes: ["bmc", "prove", "cover"], blockers: [],
    reasonKey: "formal.capability.smtbmcSingleSlot" }),
  capability({ id: "abc", label: "SBY / ABC", kind: "sby", status: "adapter-missing",
    modes: ["bmc", "prove"], blockers: ["adapter-missing", "formal-execution-unverified"],
    reasonKey: "formal.capability.abcEngineNotImplemented" }),
  capability({ id: "aiger", label: "SBY / AIGER", kind: "sby", status: "adapter-missing",
    modes: ["bmc", "prove", "live"], blockers: ["adapter-missing", "formal-execution-unverified"],
    reasonKey: "formal.capability.aigerEngineNotConnected" }),
  capability({ id: "btor", label: "SBY / BTOR", kind: "sby", status: "adapter-missing",
    modes: ["bmc", "prove", "cover"], blockers: ["adapter-missing", "formal-execution-unverified"],
    reasonKey: "formal.capability.btorEngineNotConnected" }),
  capability({ id: "itp", label: "SBY / ITP", kind: "sby", status: "adapter-missing",
    modes: ["bmc", "prove"], blockers: ["adapter-missing", "formal-execution-unverified"],
    reasonKey: "formal.capability.itpNotImplemented" }),
  capability({ id: "none", label: "SBY / none", kind: "sby", status: "model-only",
    modes: ["bmc", "prove", "cover", "live"], blockers: ["model-only"],
    reasonKey: "formal.capability.noneModelOnly" }),
  capability({ id: "yosys-sat", label: "Yosys SAT", kind: "builtin", status: "probe-verified",
    modes: ["bmc", "prove"], blockers: [],
    reasonKey: "formal.capability.yosysSatLimited" }),
]);

function availableIds(value, catalog) {
  if (!Array.isArray(value) || value.length > catalog.length || new Set(value).size !== value.length ||
      ![...value].every(id => typeof id === "string" && catalog.some(entry => entry.id === id))) {
    throw new TypeError("Invalid formal available capabilities");
  }
  return new Set(value);
}

export function formalCapabilities({ mode = "bmc", availableSolvers = [], availableEngines = [] } = {}) {
  if (!["bmc", "prove", "cover", "live"].includes(mode)) throw new Error("Unsupported formal mode");
  const solverIds = availableIds(availableSolvers, FORMAL_SOLVERS);
  const engineIds = availableIds(availableEngines, FORMAL_ENGINES);
  function option(entry, available, dependencyReady = true) {
    if (entry.status !== "probe-verified") return { ...entry, disabled: true };
    if (!entry.modes.includes(mode)) return { ...entry, disabled: true, reason: t("formal.capability.modeUnsupported") };
    if (!available.has(entry.id)) return { ...entry, disabled: true, reason: t("formal.capability.distributionMissing") };
    if (!dependencyReady) return { ...entry, disabled: true, reason: t("formal.capability.noVerifiedSolver") };
    return { ...entry, disabled: false };
  }
  const solvers = FORMAL_SOLVERS.map(entry => option(entry, solverIds));
  const solverReady = solvers.some(entry => !entry.disabled);
  const engines = FORMAL_ENGINES.map(entry => option(entry, engineIds, entry.id !== "smtbmc" || solverReady));
  return { mode, solvers, engines };
}
