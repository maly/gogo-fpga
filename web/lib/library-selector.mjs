import { inspectInstalledLibraries, prepareLibrarySelection, resolveLibraryClosure } from "./libraries.mjs";
import { changeProjectLibraries } from "./project.mjs";
import { BOARDS } from "./boards.mjs";
import { t } from "./i18n.mjs";

const BOARD_STATE_KEYS = {
  confirmed: "library.state.confirmed",
  "capacity-exceeded": "library.state.capacityExceeded",
  "frontend-unsupported": "library.state.frontendUnsupported",
  unverified: "library.state.unverified",
};

function boardState(value) {
  return t(BOARD_STATE_KEYS[value] ?? "library.status.unsupported");
}

export function createLibrarySelector(container, { getWorkspace, getBoard, canChange, beforeChange, onChange, onBusy }) {
  const status = container.querySelector("[data-library-status]");
  const list = container.querySelector("[data-library-list]");
  const base = new URL("./libraries/", document.baseURI);
  let catalogPromise;
  let version = 0;
  let busy = false;

  async function load(path) {
    const url = new URL(path, base);
    if (url.origin !== location.origin || !url.href.startsWith(base.href)) throw new Error(t("library.sameOrigin"));
    const response = await fetch(url, { redirect: "error" });
    if (!response.ok) throw new Error(t("library.fetchFailed", { status: response.status }));
    return new Uint8Array(await response.arrayBuffer());
  }

  function getCatalog() {
    catalogPromise ??= load("catalog.json").then((content) => {
      const catalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(content));
      resolveLibraryClosure(catalog, [], { requireConfirmed: false });
      return catalog;
    }).catch((error) => { catalogPromise = null; throw error; });
    return catalogPromise;
  }

  function text(parent, tag, content) {
    const element = document.createElement(tag);
    element.textContent = content;
    parent.append(element);
    return element;
  }

  async function change(selection, remove = false) {
    if (busy || !canChange()) return;
    const original = getWorkspace();
    if (!original.project) return;
    busy = true;
    try {
      onBusy(true);
      beforeChange();
      const catalog = remove ? null : await getCatalog();
      const entry = catalog?.entries.find(({ id }) => id === selection.id);
      if (!remove && entry.deprecated && !window.confirm(t("library.deprecatedConfirm", { label: entry.label }))) return;
      const add = remove ? null : await prepareLibrarySelection(catalog, selection, ({ asset }) => load(asset), {
        board: getBoard(), explicitSelections: [...original.project.libraries, selection],
      });
      const next = await changeProjectLibraries(original.project, original.files, { add, remove: remove ? selection : null });
      if (original.project !== getWorkspace().project) throw new Error(t("library.projectSwitched"));
      await onChange(next, original.project);
      status.textContent = t("library.saved");
    } catch (error) {
      status.textContent = error.message;
    } finally {
      busy = false;
      onBusy(false);
      void refresh(false);
    }
  }

  async function refresh(updateStatus = true) {
    const current = ++version;
    const workspace = getWorkspace();
    if (!workspace.project) {
      list.replaceChildren();
      status.textContent = t("library.noProject");
      return;
    }
    try {
      let catalog = null;
      let catalogError = null;
      try { catalog = await getCatalog(); }
      catch (error) { catalogError = error; }
      const inspection = await inspectInstalledLibraries(workspace.project, workspace.files, catalog);
      if (current !== version || workspace.project !== getWorkspace().project) return;
      list.replaceChildren();
      if (updateStatus) status.textContent = catalog
        ? t("library.catalogCount", { count: catalog.entries.length })
        : t("library.catalogUnavailable", { error: catalogError.message });
      for (const record of inspection.records) {
        const item = document.createElement("li");
        item.className = "installed-library";
        text(item, "strong", `${record.id}/${record.component}`);
        text(item, "p", `${record.revision} / ${record.matched ? t("library.matched") : catalog ? t("library.localSource") : t("library.bundledSource")}`);
        const remove = text(item, "button", t("library.deselect"));
        remove.type = "button";
        remove.disabled = busy;
        remove.addEventListener("click", () => void change(record, true));
        list.append(item);
      }
      for (const entry of catalog?.entries ?? []) {
        const item = document.createElement("li");
        item.className = "library-candidate";
        item.dataset.library = entry.id;
        const details = document.createElement("details");
        const state = entry.status === "available" ? t("library.status.available") : entry.status === "unsupported" ? t("library.status.unsupported") : entry.status === "frontend-unsupported" ? t("library.state.frontendUnsupported") : t("library.state.unverified");
        text(details, "summary", `${entry.label} / ${entry.kind === "cpu" ? "CPU" : entry.kind === "verification" ? t("library.kind.verification") : t("library.kind.library")} / ${state}${entry.deprecated ? " / " + t("library.deprecated") : ""}`);
        text(details, "p", t("library.hdlAndLicense", { language: entry.language, license: entry.license.expression }));
        text(details, "p", t("library.pinnedVersion", { revision: entry.source.revision }));
        const source = text(details, "a", t("library.upstreamSource"));
        source.href = entry.source.url;
        source.target = "_blank";
        source.rel = "noopener";
        for (const notice of entry.license.files) {
          const link = text(details, "a", t("library.licenseText", { path: notice.path }));
          link.href = new URL(notice.asset, base).href;
          link.target = "_blank";
          link.rel = "noopener";
        }
        if (entry.license.note) text(details, "p", entry.license.note);
        if (entry.reason) text(details, "p", entry.reason);
        for (const component of entry.components.length ? entry.components : [null]) {
          if (component) text(details, "h4", component.label);
          text(details, "p", BOARDS.map(({ id, label }) => `${label}: ${boardState(component?.boards[id])}`).join(" / "));
          const button = text(details, "button", component ? t("library.add") : t("library.cannotSelect"));
          button.type = "button";
          let reason = entry.reason;
          try {
            if (!component) throw new Error(reason);
            if (workspace.project.libraries.some(({ id, component: selected }) => id === entry.id && selected === component.id)) throw new Error(t("library.alreadySelected"));
            resolveLibraryClosure(catalog, [{ id: entry.id, component: component.id }], {
              board: getBoard(), explicitSelections: [...workspace.project.libraries, { id: entry.id }],
            });
            reason = "";
          } catch (error) { reason = error.message; }
          button.disabled = busy || Boolean(reason);
          button.title = reason;
          if (reason) text(details, "p", reason);
          if (component) {
            text(details, "p", t("library.parametersHint"));
            for (const [name, value] of Object.entries(component.parameters ?? {})) {
              text(details, "p", t("library.parameterValue", { name, value }));
            }
            text(details, "p", `依存: ${component.dependencies.join(", ") || t("library.none")} / define: ${JSON.stringify(component.defines)}`);
            button.addEventListener("click", () => void change({ id: entry.id, component: component.id }));
          }
        }
        item.append(details);
        list.append(item);
      }
      if (!catalog) {
        const retry = text(list, "li", "");
        const button = text(retry, "button", t("library.retry"));
        button.type = "button";
        button.disabled = busy;
        button.addEventListener("click", () => void refresh());
      }
    } catch (error) {
      if (current === version) status.textContent = t("library.catalogUnavailable", { error: error.message });
    }
  }
  return { refresh };
}
