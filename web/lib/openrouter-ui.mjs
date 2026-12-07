import {
  beginOpenRouterLogin, callbackParams, completeOpenRouterLogin,
  createKeyStore, PKCE_STORAGE_KEY, scrubCallbackUrl,
} from "./openrouter-auth.mjs";
import { t } from "./i18n.mjs";

const ERROR_KEYS = {
  no_pending: "openrouter.ui.error.noPending",
  state_mismatch: "openrouter.ui.error.stateMismatch",
  expired: "openrouter.ui.error.expired",
  denied: "openrouter.ui.error.denied",
  http_error: "openrouter.ui.error.httpError",
  network_error: "openrouter.ui.error.networkError",
  bad_response: "openrouter.ui.error.badResponse",
  storage_error: "openrouter.ui.error.storageError",
  login_unavailable: "openrouter.ui.error.loginUnavailable",
  project_save_failed: "openrouter.ui.error.projectSaveFailed",
};

export function initializeOpenRouterUI({ panel, showPanel, flushPendingSave }) {
  panel.innerHTML = `<h3>${t("openrouter.ui.heading")}</h3>
    <p>${t("openrouter.ui.intro")}</p>
    <p>${t("openrouter.ui.introSend")}</p>
    <p id="ai-auth-status" role="status" aria-live="polite"></p>
    <p id="ai-auth-error" role="alert" hidden></p>
    <button id="ai-connect" type="button">${t("openrouter.ui.connect")}</button>
    <label id="ai-persist-label" class="ai-persist" hidden><input id="ai-persist" type="checkbox" aria-describedby="ai-persist-note">${t("openrouter.ui.persist")}</label>
    <p id="ai-persist-note" hidden>${t("openrouter.ui.persistNote")}</p>
    <button id="ai-disconnect" type="button" class="secondary" aria-describedby="ai-disconnect-note" hidden>${t("openrouter.ui.disconnect")}</button>
    <p id="ai-disconnect-note" hidden>${t("openrouter.ui.disconnectNote")}</p>`;
  const status = panel.querySelector("#ai-auth-status");
  const error = panel.querySelector("#ai-auth-error");
  const connect = panel.querySelector("#ai-connect");
  const disconnect = panel.querySelector("#ai-disconnect");
  const persist = panel.querySelector("#ai-persist");
  const persistLabel = panel.querySelector("#ai-persist-label");
  const persistNote = panel.querySelector("#ai-persist-note");
  const disconnectNote = panel.querySelector("#ai-disconnect-note");
  const keys = createKeyStore();
  let busy = false;
  function render() {
    const connected = Boolean(keys.key);
    status.textContent = busy ? t("openrouter.ui.status.connecting") : connected
      ? keys.persisted ? t("openrouter.ui.status.connectedPersisted") : t("openrouter.ui.status.connectedMemory")
      : t("openrouter.ui.status.disconnected");
    connect.hidden = connected;
    disconnect.hidden = !connected && !keys.persisted;
    persistLabel.hidden = !connected;
    persistNote.hidden = persistLabel.hidden;
    disconnectNote.hidden = !connected;
    if (!busy) persist.checked = keys.persisted;
    for (const control of [connect, disconnect, persist]) control.disabled = busy;
    panel.dispatchEvent(new Event("toolchain:ai-auth-change"));
  }
  async function run(operation) {
    busy = true;
    error.hidden = true;
    render();
    try { await operation(); }
    catch (failure) {
      const errorKey = ERROR_KEYS[failure?.code] ?? ERROR_KEYS[failure?.message];
      error.textContent = errorKey ? t(errorKey) : t("openrouter.ui.error.generic");
      error.hidden = false;
    } finally { busy = false; render(); }
  }
  connect.addEventListener("click", () => void run(async () => {
    await flushPendingSave();
    await keys.forget();
    const url = await beginOpenRouterLogin();
    try { location.assign(url); }
    catch {
      sessionStorage.removeItem(PKCE_STORAGE_KEY);
      throw new Error("login_unavailable");
    }
  }));
  disconnect.addEventListener("click", () => void run(() => keys.forget()));
  persist.addEventListener("change", () => {
    const selected = persist.checked;
    void run(() => selected ? keys.persist() : keys.useMemoryOnly());
  });
  render();
  void run(async () => {
    const href = location.href;
    if (callbackParams(href)) {
      showPanel();
      try { scrubCallbackUrl(history, location); }
      catch {
        sessionStorage.removeItem(PKCE_STORAGE_KEY);
        throw new Error("login_unavailable");
      }
      const result = await completeOpenRouterLogin({ href });
      keys.set(result.key);
    } else {
      const pending = sessionStorage.getItem(PKCE_STORAGE_KEY);
      sessionStorage.removeItem(PKCE_STORAGE_KEY);
      if (pending) { showPanel(); throw new Error("denied"); }
      await keys.restore();
    }
  });
  return { getKey: () => keys.key };
}
