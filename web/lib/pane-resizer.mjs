export const PANE_WIDTH_STORAGE_KEY = "gogo-fpga.pane-widths";
const KINDS = ["files", "board"];
const MIN_EDITOR_WIDTH = 272;
const HANDLE_WIDTH = 14;
const LAYOUT_CHROME_WIDTH = 72;
export const PANE_LIMITS = Object.freeze({
  files: Object.freeze({ min: 160, max: 420, initial: 192, variable: "--files-pane-width" }),
  board: Object.freeze({ min: 240, max: 560, initial: 320, variable: "--board-pane-width" }),
});

export function clampPaneWidth(kind, value, max = PANE_LIMITS[kind]?.max) {
  const limit = PANE_LIMITS[kind];
  if (!limit) throw new TypeError(`unknown pane: ${kind}`);
  const number = Number(value);
  if (!Number.isFinite(number)) return limit.initial;
  return Math.round(Math.min(max, Math.max(limit.min, number)));
}

export function defaultPaneWidths() {
  return Object.fromEntries(KINDS.map((kind) => [kind, PANE_LIMITS[kind].initial]));
}

export function parsePaneWidths(raw) {
  const widths = defaultPaneWidths();
  let parsed;
  try {
    parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return widths;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return widths;
  for (const kind of KINDS) {
    if (parsed[kind] !== undefined) widths[kind] = clampPaneWidth(kind, parsed[kind]);
  }
  return widths;
}

export function loadPaneWidths(storage) {
  try {
    return parsePaneWidths(storage?.getItem(PANE_WIDTH_STORAGE_KEY));
  } catch {
    return defaultPaneWidths();
  }
}

export function savePaneWidths(storage, widths) {
  try {
    storage?.setItem(PANE_WIDTH_STORAGE_KEY, JSON.stringify(widths));
    return true;
  } catch {
    return false;
  }
}

export function initializePaneResizers(layout, { storage = globalThis.localStorage, document = globalThis.document } = {}) {
  const widths = loadPaneWidths(storage);
  const handles = Object.fromEntries(KINDS.map((kind) => [kind, document.querySelector(`[data-resize="${kind}"]`)]));

  const availableMax = (kind) => {
    const limit = PANE_LIMITS[kind];
    const other = kind === "files" ? widths.board : widths.files;
    const layoutWidth = Number(layout.clientWidth);
    if (!Number.isFinite(layoutWidth) || layoutWidth <= 0) return limit.max;
    return Math.max(limit.min, Math.min(limit.max, layoutWidth - other - MIN_EDITOR_WIDTH - HANDLE_WIDTH * 2 - LAYOUT_CHROME_WIDTH));
  };

  const apply = () => {
    for (const kind of KINDS) {
      layout.style.setProperty(PANE_LIMITS[kind].variable, `${widths[kind]}px`);
      handles[kind]?.setAttribute("aria-valuenow", String(widths[kind]));
    }
  };

  const update = (kind, value) => {
    widths[kind] = clampPaneWidth(kind, value, availableMax(kind));
    apply();
  };

  for (const kind of KINDS) widths[kind] = clampPaneWidth(kind, widths[kind], availableMax(kind));
  apply();

  for (const kind of KINDS) {
    const handle = handles[kind];
    if (!handle) continue;
    const limit = PANE_LIMITS[kind];
    handle.setAttribute("aria-valuemin", String(limit.min));
    handle.setAttribute("aria-valuemax", String(limit.max));
    let startX = 0;
    let startWidth = 0;
    let dragging = false;
    handle.addEventListener("pointerdown", (event) => {
      dragging = true;
      startX = event.clientX;
      startWidth = widths[kind];
      handle.dataset.dragging = "true";
      try {
        handle.setPointerCapture?.(event.pointerId);
      } catch {
        // Synthetic events have no active pointer to capture.
      }
      event.preventDefault?.();
    });
    handle.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const delta = kind === "files" ? event.clientX - startX : startX - event.clientX;
      update(kind, startWidth + delta);
    });
    const stop = () => {
      if (!dragging) return;
      dragging = false;
      delete handle.dataset.dragging;
      savePaneWidths(storage, widths);
    };
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
    handle.addEventListener("dblclick", () => {
      update(kind, limit.initial);
      savePaneWidths(storage, widths);
    });
    handle.addEventListener("keydown", (event) => {
      const step = event.shiftKey ? 48 : 16;
      const next = event.key === "ArrowLeft" ? widths[kind] - step
        : event.key === "ArrowRight" ? widths[kind] + step
          : event.key === "Home" ? limit.min
            : event.key === "End" ? limit.max : null;
      if (next === null) return;
      event.preventDefault();
      update(kind, next);
      savePaneWidths(storage, widths);
    });
  }

  return { widths, apply, update };
}
