import { DESIGN_FLOW_INITIAL_STATE, transitionDesignFlow } from "./design-flow.mjs";
import { t } from "./i18n.mjs";

const STATUS_KEYS = {
  "未実行": "workflow.notRun",
  "実行中": "workflow.running",
  "成功": "workflow.success",
  "警告": "workflow.warning",
  "失敗": "workflow.failed",
};

function statusText(value) {
  return STATUS_KEYS[value] ? t(STATUS_KEYS[value]) : value;
}

export function workflowView(state, { stale = false, warnings = false, verification = "未実行", lastEvent = null } = {}) {
  const busy = ["loading_tools", "building"].includes(state);
  const built = ["built", "writing", "written", "write_failed"].includes(state);
  const synthesis = busy ? t("workflow.running") : state === "build_failed" ? t("workflow.failed")
    : stale || state === "stale" ? t("workflow.stale") : built ? warnings ? t("workflow.warning") : t("workflow.success") : t("workflow.notRun");
  return {
    stage: busy ? null : stale || state === "stale" ? t("workflow.rebuildNeeded")
      : state === "editing" && lastEvent === "build_cancelled" ? t("workflow.cancelled")
      : ({ built: t("workflow.built"), written: t("workflow.written"), writing: t("workflow.writing"), write_failed: t("workflow.writeFailed"), build_failed: t("workflow.buildFailed") }[state] ?? ""),
    primary: busy ? t("workflow.stop") : stale || state === "stale" ? t("workflow.rebuildAction") : built ? t("action.program") : t("action.synthesize"),
    steps: [["editing", "stale", "build_failed"].includes(state) ? t("workflow.current") : t("workflow.success"), synthesis,
      statusText(verification), stale ? t("workflow.stale") : state === "writing" ? t("workflow.running") : state === "written" ? t("workflow.success") : state === "write_failed" ? t("workflow.failed") : t("workflow.notRun")],
  };
}

export function createDesignWorkflow(onChange = () => {}) {
  let state = DESIGN_FLOW_INITIAL_STATE;
  let revision = 0;
  let artifact = false;
  let stale = false;
  let warnings = false;
  let verification = "未実行";
  let lastEvent = null;
  const notify = () => onChange({ state, stale, revision, ...workflowView(state, { stale, warnings, verification, lastEvent }) });
  return {
    get state() { return state; },
    get revision() { return revision; },
    get stale() { return stale; },
    get view() { return { state, stale, ...workflowView(state, { stale, warnings, verification, lastEvent }) }; },
    send(event, guards = {}) {
      if (event === "write_requested" && !this.canWrite()) return state;
      state = transitionDesignFlow(state, event, guards);
      lastEvent = event;
      if (event === "write_requested" && state === "writing") artifact = true;
      if (event === "build_succeeded" && state === "built") { artifact = true; stale = false; }
      notify();
      return state;
    },
    edit() {
      lastEvent = null;
      revision += 1;
      stale ||= artifact;
      state = transitionDesignFlow(state, "source_edited");
      if (state === "write_failed") state = DESIGN_FLOW_INITIAL_STATE;
      verification = "未実行";
      notify();
    },
    reset() {
      lastEvent = null;
      revision += 1;
      state = DESIGN_FLOW_INITIAL_STATE;
      artifact = false;
      stale = false;
      warnings = false;
      verification = "未実行";
      notify();
    },
    restoreArtifact() {
      lastEvent = null;
      artifact = true;
      stale = true;
      state = transitionDesignFlow("built", "source_edited");
      notify();
    },
    rebuild(cached) {
      if (!["editing", "stale", "build_failed"].includes(state)) state = DESIGN_FLOW_INITIAL_STATE;
      stale ||= artifact;
      verification = "未実行";
      return this.send("build_requested", { tools_cached: cached, tools_not_cached: !cached });
    },
    verify(status) { verification = status; notify(); },
    warnings(value) { warnings = value; notify(); },
    canWrite() { return !stale && !["stale", "loading_tools", "building", "writing", "build_failed"].includes(state); },
  };
}
