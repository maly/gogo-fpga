import { t } from "./i18n.mjs";

export function checkBrowserSupport(environment = globalThis) {
  const missing = [];
  if (typeof environment.navigator?.usb?.requestDevice !== "function") missing.push("WebUSB");
  if (!environment.crossOriginIsolated) missing.push("Cross-Origin Isolation");
  const wasm = environment.WebAssembly;
  if (!wasm) missing.push("WebAssembly");
  else if (typeof wasm.Suspending !== "function" || typeof wasm.promising !== "function") {
    missing.push("WebAssembly JSPI");
  }
  return missing;
}

export function browserSupportMessage(missing) {
  if (missing.length === 0) return t("browser.ok");
  const guidance = [];
  if (missing.includes("WebAssembly")) {
    guidance.push(t("browser.enableWasm"));
  }
  if (missing.includes("WebAssembly JSPI") || missing.includes("WebUSB")) {
    guidance.push(t("browser.useChrome"));
  }
  if (missing.includes("Cross-Origin Isolation")) {
    guidance.push(t("browser.useCoop"));
  }
  return t("browser.unsupported", {
    missing: missing.join(t("list.separator")),
    guidance: guidance.join(t("sentence.separator")),
  });
}
