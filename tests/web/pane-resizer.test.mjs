import assert from "node:assert/strict";
import test from "node:test";
import {
  PANE_LIMITS,
  PANE_WIDTH_STORAGE_KEY,
  clampPaneWidth,
  defaultPaneWidths,
  initializePaneResizers,
  loadPaneWidths,
  parsePaneWidths,
  savePaneWidths,
} from "../../web/lib/pane-resizer.mjs";

function fakeHandle() {
  const listeners = new Map();
  return {
    dataset: {},
    attributes: {},
    addEventListener(type, listener) { listeners.set(type, listener); },
    setAttribute(name, value) { this.attributes[name] = value; },
    fire(type, event = {}) {
      listeners.get(type)?.({ preventDefault() {}, pointerId: 1, ...event });
    },
  };
}

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
  };
}

function setup({ clientWidth = 1200, stored } = {}) {
  const handles = { files: fakeHandle(), board: fakeHandle() };
  const layout = {
    clientWidth,
    style: { values: {}, setProperty(name, value) { this.values[name] = value; } },
  };
  const document = {
    querySelector: (selector) => handles[selector.match(/data-resize="(\w+)"/)[1]] ?? null,
  };
  const storage = fakeStorage(stored);
  const resizers = initializePaneResizers(layout, { storage, document });
  return { handles, layout, storage, resizers };
}

test("widths are clamped to the pane limits", () => {
  assert.equal(clampPaneWidth("files", 10), PANE_LIMITS.files.min);
  assert.equal(clampPaneWidth("files", 9999), PANE_LIMITS.files.max);
  assert.equal(clampPaneWidth("board", 300), 300);
  assert.equal(clampPaneWidth("board", "abc"), PANE_LIMITS.board.initial);
  assert.equal(clampPaneWidth("files", 300, 220), 220);
  assert.throws(() => clampPaneWidth("unknown", 100), TypeError);
});

test("stored widths are parsed defensively", () => {
  assert.deepEqual(parsePaneWidths(undefined), defaultPaneWidths());
  assert.deepEqual(parsePaneWidths("not json"), defaultPaneWidths());
  assert.deepEqual(parsePaneWidths("[]"), defaultPaneWidths());
  assert.deepEqual(parsePaneWidths('{"files":300,"board":"bad"}'), { files: 300, board: PANE_LIMITS.board.initial });
  assert.deepEqual(parsePaneWidths({ files: -5, board: 9999 }), { files: PANE_LIMITS.files.min, board: PANE_LIMITS.board.max });
  assert.deepEqual(loadPaneWidths(fakeStorage({ [PANE_WIDTH_STORAGE_KEY]: '{"files":210}' })), { files: 210, board: PANE_LIMITS.board.initial });
  assert.deepEqual(loadPaneWidths({ getItem() { throw new Error("denied"); } }), defaultPaneWidths());
  assert.equal(savePaneWidths({ setItem() { throw new Error("denied"); } }, defaultPaneWidths()), false);
});

test("initialization applies defaults and exposes the separator values", () => {
  const { handles, layout } = setup();
  assert.equal(layout.style.values["--files-pane-width"], "192px");
  assert.equal(layout.style.values["--board-pane-width"], "320px");
  assert.equal(handles.files.attributes["aria-valuemin"], "160");
  assert.equal(handles.files.attributes["aria-valuemax"], "420");
  assert.equal(handles.files.attributes["aria-valuenow"], "192");
  assert.equal(handles.board.attributes["aria-valuenow"], "320");
});

test("stored widths are loaded and clamped to the available space", () => {
  const { layout } = setup({ clientWidth: 900, stored: { [PANE_WIDTH_STORAGE_KEY]: '{"files":400,"board":500}' } });
  // 900 - 500 - 272 - 28 - 72 = 28, so the files pane falls back to its minimum,
  // and the board pane is then clamped to what is left: 900 - 160 - 272 - 28 - 72 = 368.
  assert.equal(layout.style.values["--files-pane-width"], "160px");
  assert.equal(layout.style.values["--board-pane-width"], "368px");
});

test("dragging the handles resizes the panes and persists on release", () => {
  const { handles, layout, storage } = setup();
  handles.files.fire("pointerdown", { clientX: 200 });
  handles.files.fire("pointermove", { clientX: 260 });
  assert.equal(layout.style.values["--files-pane-width"], "252px");
  handles.files.fire("pointerup");
  assert.equal(JSON.parse(storage.data.get(PANE_WIDTH_STORAGE_KEY)).files, 252);

  handles.board.fire("pointerdown", { clientX: 600 });
  handles.board.fire("pointermove", { clientX: 540 });
  assert.equal(layout.style.values["--board-pane-width"], "380px");
  handles.board.fire("pointercancel");
  assert.equal(JSON.parse(storage.data.get(PANE_WIDTH_STORAGE_KEY)).board, 380);
});

test("keyboard and double-click adjust and reset the widths", () => {
  const { handles, layout } = setup();
  handles.files.fire("keydown", { key: "ArrowRight" });
  assert.equal(layout.style.values["--files-pane-width"], "208px");
  handles.files.fire("keydown", { key: "ArrowLeft", shiftKey: true });
  assert.equal(layout.style.values["--files-pane-width"], "160px");
  handles.board.fire("keydown", { key: "Home" });
  assert.equal(layout.style.values["--board-pane-width"], "240px");
  handles.board.fire("keydown", { key: "End" });
  assert.equal(layout.style.values["--board-pane-width"], "560px");
  handles.board.fire("keydown", { key: "Enter" });
  assert.equal(layout.style.values["--board-pane-width"], "560px");
  handles.files.fire("dblclick");
  assert.equal(layout.style.values["--files-pane-width"], "192px");
});
