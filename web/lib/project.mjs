import { getBoard } from "./boards.mjs";
import { t } from "./i18n.mjs";
import { FORMAL_ENGINES, FORMAL_SOLVERS } from "./formal-capabilities.mjs";
import { inspectInstalledLibraries, isLibraryPath, validateLibrarySelections } from "./libraries.mjs";

const PROJECT_KEYS = new Set([
  "version",
  "name",
  "board",
  "top",
  "files",
  "vhdlStandard",
  "simulation",
  "libraries",
  "formal",
]);
const FILE_KEYS = new Set(["path"]);
const SIMULATION_KEYS = new Set(["top", "files", "timeLimitSeconds"]);
const FORMAL_KEYS = new Set([
  "engine",
  "solver",
  "mode",
  "depth",
  "timeoutSeconds",
  "memoryMiB",
  "top",
  "clock",
  "edge",
  "files",
  "sby",
]);
const FORMAL_EDGES = new Set(["posedge", "negedge"]);
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_$]*$/;
export const PROJECT_VERSION = 4;
export const DEFAULT_FORMAL_SETTINGS = Object.freeze({
  engine: "smtbmc",
  solver: "yices2",
  mode: "bmc",
  depth: 20,
  timeoutSeconds: 30,
  memoryMiB: 512,
  top: "",
  clock: null,
  edge: "posedge",
  files: null,
  sby: null,
});
export const DEFAULT_SIMULATION_SETTINGS = Object.freeze({
  top: "top_tb",
  files: null,
  timeLimitSeconds: 10,
});
const ALLOWED_EXTENSIONS = new Set([
  ".v",
  ".vh",
  ".vhd",
  ".vhdl",
  ".fs",
  ".json",
  ".cst",
  ".md",
  ".txt",
  ".hex",
  ".mem",
  ".bin",
  ".dat",
  ".sby",
  ".smtc",
]);

function isObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null)
  );
}

export function validateProjectName(name) {
  const errors = [];
  if (typeof name !== "string" || name.trim().length === 0) {
    errors.push(t("project.nameRequired"));
  } else if (
    name.length > 128 ||
    name === "." ||
    name === ".." ||
    /[/\\\u0000-\u001f\u007f]/.test(name)
  ) {
    errors.push(t("project.nameInvalid"));
  }
  return { ok: errors.length === 0, errors };
}

export function validatePath(path) {
  const errors = [];
  if (typeof path !== "string" || path.length === 0) {
    errors.push(t("project.pathRequired"));
    return { ok: false, errors };
  }

  if (
    path.length > (isLibraryPath(path) ? 512 : 128) ||
    path.startsWith("/") ||
    path.includes("\\") ||
    path.includes("\u0000")
  ) {
    errors.push(t("project.pathTooLong", { limit: isLibraryPath(path) ? 512 : 128 }));
  }

  const segments = path.split("/");
  if (
    segments.some(
      (segment) =>
        segment.length === 0 ||
        segment === "." ||
        segment === ".." ||
        !/^[A-Za-z0-9._-]+$/.test(segment),
    )
  ) {
    errors.push(t("project.pathInvalid"));
  }

  const fileName = segments.at(-1) ?? "";
  const extensionIndex = fileName.lastIndexOf(".");
  const extension = extensionIndex < 0 ? "" : fileName.slice(extensionIndex);
  if (isLibraryPath(path)) {
    if (!/^libraries\/[a-z0-9]+(?:-[a-z0-9]+)*\/(?:sources\/.+|snapshots\/[a-z0-9]+(?:-[a-z0-9]+)*\.json)$/.test(path)) {
      errors.push(t("project.libraryReservedInvalid"));
    }
  } else if (!ALLOWED_EXTENSIONS.has(extension)) {
    errors.push(t("project.extensionUnsupported"));
  }
  if (path === "project.json") errors.push(t("project.reservedName"));

  return { ok: errors.length === 0, errors };
}

export function findConstraintBoardMismatch(project) {
  for (const file of project?.files ?? []) {
    const path = file?.path;
    const match = typeof path === "string"
      ? path.match(/^constraints\/([A-Za-z0-9_-]+)\.cst$/)
      : null;
    if (!match || match[1] === project.board) continue;
    return {
      path,
      boardId: match[1],
      boardName: getBoard(match[1])?.label ?? match[1],
    };
  }
  return null;
}

export function defaultSimulationSettings() {
  return {
    top: DEFAULT_SIMULATION_SETTINGS.top,
    files: DEFAULT_SIMULATION_SETTINGS.files,
    timeLimitSeconds: DEFAULT_SIMULATION_SETTINGS.timeLimitSeconds,
  };
}

export function migrateProject(project) {
  if (!isObject(project)) return project;
  const migrated = { ...project };
  if (!Object.hasOwn(migrated, "vhdlStandard")) {
    migrated.vhdlStandard = "2008";
  }
  if (migrated.version === 1) {
    migrated.version = 2;
    migrated.simulation ??= defaultSimulationSettings();
  }
  if (migrated.version === 2) {
    migrated.version = 3;
    if (!Object.hasOwn(migrated, "libraries")) migrated.libraries = [];
  }
  if (migrated.version === 3) {
    migrated.version = PROJECT_VERSION;
    if (!Object.hasOwn(migrated, "formal")) migrated.formal = null;
  }
  return migrated;
}

function validateFormalSettings(formal, projectPaths) {
  const errors = [];
  if (!isObject(formal)) {
    return [t("project.formal.invalid")];
  }
  for (const key of Object.keys(formal)) {
    if (!FORMAL_KEYS.has(key)) {
      errors.push(t("project.formal.unknownField", { key }));
    }
  }
  const engine = FORMAL_ENGINES.find((entry) => entry.id === formal.engine);
  if (!engine) {
    errors.push(t("project.formal.invalidEngine"));
  }
  if (typeof formal.top !== "string" || !IDENTIFIER.test(formal.top)) {
    errors.push(t("project.formal.topRequired"));
  }
  if (formal.clock !== null && formal.clock !== undefined) {
    if (typeof formal.clock !== "string" || !IDENTIFIER.test(formal.clock)) {
      errors.push(t("project.formal.clockRequired"));
    }
  }
  if (!FORMAL_EDGES.has(formal.edge)) {
    errors.push(t("project.formal.clockEdge"));
  }
  if (!Number.isInteger(formal.depth) || formal.depth < 1 || formal.depth > 1000) {
    errors.push(t("project.formal.depth"));
  }
  if (!Number.isInteger(formal.timeoutSeconds) || formal.timeoutSeconds < 1 || formal.timeoutSeconds > 300) {
    errors.push(t("project.formal.timeout"));
  }
  if (!Number.isInteger(formal.memoryMiB) || formal.memoryMiB < 64 || formal.memoryMiB > 1024) {
    errors.push(t("project.formal.memory"));
  }
  if (engine) {
    if (!engine.modes.includes(formal.mode)) {
      errors.push(t("project.formal.modeUnsupported", { mode: String(formal.mode), engine: engine.id }));
    }
    if (engine.id === "smtbmc") {
      const solver = FORMAL_SOLVERS.find((entry) => entry.id === formal.solver);
      if (!solver) errors.push(t("project.formal.invalidSolver"));
    } else if (formal.solver !== null && formal.solver !== undefined) {
      errors.push(t("project.formal.solverOnlySmtbmc"));
    }
  }
  if (formal.files !== null && formal.files !== undefined) {
    if (!Array.isArray(formal.files)) {
      errors.push(t("project.formal.filesInvalid"));
    } else {
      const seen = new Set();
      for (const path of formal.files) {
        if (typeof path !== "string" || !projectPaths.has(path)) {
          errors.push(t("project.formal.fileMissing", { path: String(path) }));
          continue;
        }
        if (seen.has(path)) {
          errors.push(t("project.formal.fileMultiple", { path }));
        }
        seen.add(path);
        if (isLibraryPath(path) || !/\.(?:v|vh|vhd|vhdl)$/i.test(path)) {
          errors.push(t("project.formal.fileNotHdl", { path }));
        }
      }
    }
  }
  if (formal.sby !== null && formal.sby !== undefined) {
    if (typeof formal.sby !== "string" || !projectPaths.has(formal.sby)) {
      errors.push(t("project.formal.sbyMissing", { sby: String(formal.sby) }));
    } else if (!/\.sby$/i.test(formal.sby)) {
      errors.push(t("project.formal.sbyExtension", { sby: formal.sby }));
    }
  }
  return errors;
}

export function validateProject(project) {
  const errors = [];
  if (!isObject(project)) {
    return { ok: false, errors: [t("project.invalid")] };
  }

  for (const key of Object.keys(project)) {
    if (!PROJECT_KEYS.has(key)) {
      errors.push(t("project.unknownField", { key }));
    }
  }

  if (project.version !== PROJECT_VERSION) {
    errors.push(t("project.versionMismatch", { version: PROJECT_VERSION }));
  }

  errors.push(...validateProjectName(project.name).errors);
  errors.push(...validateLibrarySelections(project.libraries));

  if (typeof project.board !== "string" || !getBoard(project.board)) {
    errors.push(t("project.unsupportedBoard"));
  }

  if (typeof project.top !== "string" || project.top.trim().length === 0) {
    errors.push(t("project.topRequired"));
  }

  if (
    project.vhdlStandard !== undefined &&
    !["2008", "2019"].includes(project.vhdlStandard)
  ) {
    errors.push(t("project.vhdlStandard"));
  }

  if (!isObject(project.simulation)) {
    errors.push(t("project.sim.invalid"));
  } else {
    for (const key of Object.keys(project.simulation)) {
      if (!SIMULATION_KEYS.has(key)) {
        errors.push(t("project.sim.unknownField", { key }));
      }
    }
    if (
      typeof project.simulation.top !== "string" ||
      project.simulation.top.trim().length === 0
    ) {
      errors.push(t("project.sim.topRequired"));
    }
    if (
      project.simulation.files !== null &&
      !Array.isArray(project.simulation.files)
    ) {
      errors.push(t("project.sim.filesInvalid"));
    }
    if (
      !Number.isInteger(project.simulation.timeLimitSeconds) ||
      project.simulation.timeLimitSeconds < 1 ||
      project.simulation.timeLimitSeconds > 120
    ) {
      errors.push(t("project.sim.timeLimit"));
    }
  }

  if (!Array.isArray(project.files)) {
    errors.push(t("project.filesInvalid"));
  } else {
    const paths = new Set();
    project.files.forEach((file, index) => {
      if (!isObject(file)) {
        errors.push(t("project.fileEntryInvalid", { index: index + 1 }));
        return;
      }
      for (const key of Object.keys(file)) {
        if (!FILE_KEYS.has(key)) {
          errors.push(t("project.fileUnknownField", { key }));
        }
      }
      const pathResult = validatePath(file.path);
      errors.push(
        ...pathResult.errors.map(
          (message) => t("project.fileEntryMessage", { index: index + 1, message }),
        ),
      );
      if (typeof file.path === "string") {
        if (paths.has(file.path)) {
          errors.push(t("project.duplicateFile", { path: file.path }));
        }
        paths.add(file.path);
      }
    });
    for (const path of paths) {
      const segments = path.split("/");
      for (let index = 1; index < segments.length; index += 1) {
        if (paths.has(segments.slice(0, index).join("/"))) {
          errors.push(t("project.pathCollision", { path }));
        }
      }
    }
  }

  if (isObject(project.simulation) && Array.isArray(project.simulation.files)) {
    const projectPaths = new Set(
      Array.isArray(project.files)
        ? project.files
          .filter((file) => isObject(file))
          .map(({ path }) => path)
        : [],
    );
    const selectedPaths = new Set();
    for (const path of project.simulation.files) {
      if (typeof path !== "string") {
        errors.push(t("project.sim.filePathString"));
        continue;
      }
      if (selectedPaths.has(path)) {
        errors.push(t("project.sim.fileMultiple", { path }));
      }
      selectedPaths.add(path);
      if (!projectPaths.has(path)) {
        errors.push(t("project.sim.fileMissing", { path }));
        continue;
      }
      const extension = path.slice(path.lastIndexOf(".")).toLowerCase();
      if (isLibraryPath(path) || ![".v", ".vh"].includes(extension)) {
        errors.push(t("project.sim.notVerilog", { path }));
      }
    }
  }

  if (project.formal !== null && project.formal !== undefined) {
    const projectPaths = new Set(
      Array.isArray(project.files)
        ? project.files
          .filter((file) => isObject(file))
          .map(({ path }) => path)
        : [],
    );
    errors.push(...validateFormalSettings(project.formal, projectPaths));
  }

  return { ok: errors.length === 0, errors };
}

export async function createProjectSnapshot(project, files) {
  const validation = validateProject(project);
  if (!validation.ok) {
    throw new Error(t("project.invalidWithErrors", { errors: validation.errors.join(" ") }));
  }
  if (!(files instanceof Map)) throw new Error(t("project.filesNotMap"));
  if (project.files.length !== files.size || project.files.some(({ path }) => !files.has(path))) {
    throw new Error(t("project.filesMismatch"));
  }
  const projectJson = JSON.stringify(project);
  const savedProject = JSON.parse(projectJson);
  const savedFiles = new Map();
  const encoder = new TextEncoder();
  let size = encoder.encode(projectJson).byteLength;
  if (files.size + 1 > 256) throw new Error(t("project.tooManyItems", { count: files.size + 1 }));
  for (const [path, content] of files) {
    if (typeof content !== "string" && !(content instanceof Uint8Array)) {
      throw new Error(t("project.saveFailed", { path }));
    }
    size += typeof content === "string" ? encoder.encode(content).byteLength : content.byteLength;
    savedFiles.set(path, typeof content === "string" ? content : new Uint8Array(content));
  }
  if (size > 16 * 1024 * 1024) throw new Error(t("project.tooLarge", { size }));
  const libraryState = await inspectInstalledLibraries(savedProject, savedFiles);
  return { project: savedProject, files: savedFiles, projectJson, libraryState };
}

export async function changeProjectLibraries(project, files, { add = null, remove = null } = {}) {
  const snapshot = await createProjectSnapshot(project, files);
  const next = snapshot.project;
  if (remove) next.libraries = next.libraries.filter(({ id, component }) => id !== remove.id || component !== remove.component);
  const retained = new Set(snapshot.libraryState.records.filter(({ id, component }) =>
    next.libraries.some((selection) => selection.id === id && selection.component === component),
  ).flatMap(({ paths }) => paths));
  const nextFiles = new Map([...snapshot.files].filter(([path]) =>
    !path.startsWith("build/") && (!isLibraryPath(path) || retained.has(path)),
  ));
  if (add) {
    next.libraries.push(add.selection);
    for (const [path, content] of add.files) {
      if (!isLibraryPath(path)) throw new Error(t("project.dependencyOutsideLibrary", { path }));
      nextFiles.set(path, content);
    }
  }
  next.files = [...nextFiles.keys()].map((path) => ({ path }));
  if (next.simulation.files !== null) next.simulation.files = next.simulation.files.filter((path) => nextFiles.has(path));
  return createProjectSnapshot(next, nextFiles);
}

export async function prepareProjectInputs(project, files, { simulation = false } = {}) {
  const snapshot = await createProjectSnapshot(project, files);
  const selected = snapshot.project.simulation.files;
  const userFiles = [...snapshot.files].filter(([path]) => {
    if (isLibraryPath(path) || path.startsWith("build/")) return false;
    if (/\.(?:hex|mem|bin|dat)$/.test(path)) return true;
    return simulation
      ? /\.(?:v|vh)$/.test(path) && (selected === null || selected.includes(path))
      : /\.(?:v|vh|vhd|vhdl|cst)$/.test(path) && !/(?:^|\/)top_tb\.v$/i.test(path);
  }).map(([path, content]) => ({ path, content }));
  const librarySources = snapshot.libraryState.sources.filter((source) => !simulation || source.language === "verilog");
  return {
    project: snapshot.project,
    files: [...librarySources, ...snapshot.libraryState.data, ...userFiles],
    includeDirectories: snapshot.libraryState.includeDirectories,
    defines: snapshot.libraryState.defines,
  };
}
