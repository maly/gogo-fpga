import { createChatPreview, selectableFiles, sendChatPreview, toolResultPreview } from "./openrouter-chat.mjs";
import { proposalDiff, proposalSnapshot } from "./ai-proposals.mjs";
import { AI_CHAT_INITIAL_STATE, transitionAiChat } from "./ai-chat-flow.mjs";
import { AI_SKILLS } from "./ai-skills.mjs";
import { formatUsage } from "./ai-usage.mjs";
import { compactUserTurn, compactToolResult } from "./ai-history.mjs";
import { READ_TOOL_LIMITS, TOOL_REFUSAL, isReadTool, readToolResult, captureToolWorkspace, sameToolWorkspace } from "./ai-read-tools.mjs";
import { parseAiAnswer } from "./ai-structured.mjs";
import { parseAiReferences } from "./ai-references.mjs";
import { loadRubric, scoreRubric } from "./ai-grading.mjs";
import { fetchModels, formatModelPrice, estimatePreviewTokens } from "./openrouter-models.mjs";
import { t } from "./i18n.mjs";
export { createProposalEditor } from "./ai-proposals.mjs";
export { selectableFiles } from "./openrouter-chat.mjs";

const ERROR_KEYS = {
  empty: "ai.chat.error.empty",
  size: "ai.chat.error.size",
  preview: "ai.chat.error.preview",
  unauthorized: "ai.chat.error.unauthorized",
  credit: "ai.chat.error.credit",
  rate: "ai.chat.error.rate",
  server: "ai.chat.error.server",
  stopped: "ai.chat.error.stopped",
  incomplete: "ai.chat.error.incomplete",
  truncated: "ai.chat.error.truncated",
  refusal: "ai.chat.error.refusal",
  busy: "ai.chat.error.busy",
  changed: "ai.chat.error.changed",
  invalid: "ai.chat.error.invalid",
  rubric: "ai.chat.error.rubric",
};
const errorText = (error) => ERROR_KEYS[error?.code] ? t(ERROR_KEYS[error.code]) : t("ai.chat.error.generic");
const STAGE_KEYS = { edit: "ai.chat.stage.edit", diagnostics: "ai.chat.stage.diagnostics", synthesis: "ai.chat.stage.synthesis",
  placement: "ai.chat.stage.placement", review: "ai.chat.stage.review", simulation: "ai.chat.stage.simulation",
  formal: "ai.chat.stage.formal", verification: "ai.chat.stage.verification" };
const stageName = (stage) => STAGE_KEYS[stage] && t(STAGE_KEYS[stage]);

export function initializeAiChatUI({ panel, getKey, workspace, revisions, showPanel }) {
  const root = document.createElement("section");
  root.id = "ai-chat";
  root.innerHTML = `<h3>${t("ai.chat.heading")}</h3>
    <p id="ai-chat-intro">${t("ai.chat.intro")}</p>
    <p id="ai-chat-status" role="status" aria-live="polite"></p>
    <p id="ai-chat-error" role="alert" hidden></p>
    <section id="ai-grading"><h4>${t("ai.chat.gradingHeading")}</h4>
      <p>${t("ai.chat.gradingIntro")}</p>
      <p id="ai-grading-source"></p><p id="ai-grading-error" role="alert" hidden></p>
      <p id="ai-grading-total"></p><div id="ai-grading-criteria"></div>
      <p id="ai-grade-note" role="status" hidden></p>
    </section>
    <fieldset id="ai-compose"><legend>${t("ai.chat.composeLegend")}</legend>
      <label for="ai-model">${t("ai.chat.modelLabel")}</label><input id="ai-model" type="text" value="openrouter/auto" maxlength="200" autocomplete="off" list="ai-model-options">
      <datalist id="ai-model-options"></datalist>
      <button id="ai-models-fetch" type="button" class="secondary">${t("ai.chat.fetchModels")}</button>
      <details id="ai-context-picker"><summary>${t("ai.chat.contextSummary")}</summary>
        <p>${t("ai.chat.contextIntro")}</p>
        <label class="ai-context-option"><input id="ai-include-file-list" type="checkbox">${t("ai.chat.includeFileList")}</label>
        <label class="ai-context-option"><input id="ai-include-settings" type="checkbox">${t("ai.chat.includeSettings")}</label>
        <fieldset><legend>${t("ai.chat.projectFiles")}</legend><div id="ai-context-files"></div></fieldset>
        <fieldset><legend>${t("ai.chat.recentLogs")}</legend><div id="ai-context-logs"></div></fieldset>
        <fieldset><legend>${t("ai.chat.problems")}</legend><div id="ai-context-problems"></div></fieldset>
      </details><p id="ai-context-selection"></p>
      <label for="ai-skill">${t("ai.chat.skillLabel")}</label><select id="ai-skill"></select>
      <div id="ai-hint-option" hidden><label for="ai-hint-level">${t("ai.chat.hintLevel")}</label><select id="ai-hint-level">
        <option value="1">${t("ai.chat.hint1")}</option><option value="2">${t("ai.chat.hint2")}</option><option value="3">${t("ai.chat.hint3")}</option>
      </select></div>
      <label for="ai-prompt">${t("ai.chat.promptLabel")}</label><textarea id="ai-prompt" rows="4" placeholder="${t("ai.chat.promptPlaceholder")}"></textarea>
      <label id="ai-include-history-option" hidden><input id="ai-include-history" type="checkbox">${t("ai.chat.includeHistory")}</label>
      <label id="ai-resend-history-option" hidden><input id="ai-resend-history" type="checkbox">${t("ai.chat.resendHistory")}</label>
      <label><input id="ai-allow-tools" type="checkbox">${t("ai.chat.allowTools")}</label>
      <p id="ai-tools-availability"></p>
      <button id="ai-preview-button" type="button">${t("ai.chat.preview")}</button>
    </fieldset>
    <p id="ai-models-status" role="status"></p>
    <p id="ai-model-details" hidden></p>
    <section id="ai-preview" hidden><h4>${t("ai.chat.previewHeading")}</h4>
      <p id="ai-output-mode"></p>
      <p id="ai-preview-context"></p>
      <p id="ai-token-estimate"></p><p id="ai-context-warning" role="status" hidden>${t("ai.chat.contextWarning")}</p>
      <p id="ai-preview-target"></p><pre id="ai-preview-headers" tabindex="0"></pre>
      <p>${t("ai.chat.authNote")}</p>
      <label for="ai-preview-body">${t("ai.chat.bodyLabel")}</label>
      <textarea id="ai-preview-body" readonly rows="12" spellcheck="false"></textarea>
      <button id="ai-send" type="button">${t("ai.chat.send")}</button>
      <button id="ai-preview-cancel" type="button" class="secondary">${t("ai.chat.editAgain")}</button>
    </section>
    <button id="ai-stop" type="button" class="secondary" hidden>${t("ai.chat.stop")}</button>
    <section id="ai-tool-review" hidden><h4>${t("ai.chat.toolReviewHeading")}</h4>
      <p id="ai-tool-note" role="status"></p><div id="ai-tool-cards"></div>
      <button id="ai-tools-reconfirm" type="button" hidden>${t("ai.chat.toolReconfirm")}</button>
    </section>
    <section id="ai-answer" hidden><h4>${t("ai.chat.answerHeading")}</h4><p id="ai-incomplete-response" role="status" hidden>${t("ai.chat.incompleteNote")}</p><pre id="ai-chat-response" role="log" aria-live="polite" tabindex="0"></pre><p id="ai-usage" role="status"></p></section>
    <button id="ai-dismiss-annotations" type="button" class="secondary" hidden>${t("ai.chat.dismissAnnotations")}</button>
    <section id="ai-proposals" hidden><h4>${t("ai.chat.proposalsHeading")}</h4>
      <p>${t("ai.chat.proposalsIntro")}</p>
      <div id="ai-proposal-files"></div><p id="ai-apply-reason" role="status"></p>
      <button id="ai-apply-selected" type="button">${t("ai.chat.applySelected")}</button>
    </section>
    <div id="ai-rejected-paths" role="status" hidden></div>
    <button id="ai-undo" type="button" class="secondary" hidden>${t("ai.chat.undo")}</button>
    <section id="ai-local-verify" hidden><h4>${t("ai.chat.localVerifyHeading")}</h4>
      <p>${t("ai.chat.localVerifyIntro")}</p>
      <button id="ai-verify-build" type="button">${t("ai.chat.verifyBuild")}</button>
      <button id="ai-verify-simulation" type="button">${t("ai.chat.verifySimulation")}</button>
      <button id="ai-verify-formal" type="button">${t("ai.chat.verifyFormal")}</button>
    </section>
    <details id="ai-history"><summary>${t("ai.chat.historySummary")}</summary><div id="ai-history-messages"></div></details>
    <button id="ai-clear" type="button" class="secondary">${t("ai.chat.clear")}</button>`;
  panel.append(root);
  const q = (id) => root.querySelector(`#${id}`);
  for (const { id, label } of AI_SKILLS) {
    const option = document.createElement("option");
    option.value = id; option.textContent = label; q("ai-skill").append(option);
  }
  const choices = { files: new Set(), logs: new Set(), problems: new Set() };
  let history = [], preview = null, proposals = [], snapshot = null, context;
  let state = AI_CHAT_INITIAL_STATE, controller = null, generation = 0, version = 0, applying = false;
  let accepted = new Set(), lastKey = getKey();
  let models = null, loadingModels = false;
  let verificationProject = null;
  let annotationContext = null;
  let gradingKey = null, gradeComments = null;
  let pendingTools = null;
  function clearToolCards() { pendingTools = null; q("ai-tool-review").hidden = true; }
  function prepareToolCards() {
    const current = workspace.getContext();
    if (!current || !pendingTools) return;
    pendingTools.captured = captureToolWorkspace(current);
    const files = pendingTools.captured.files, textFiles = new Map(selectableFiles(files));
    pendingTools.results = pendingTools.calls.map(({ function: { name, arguments: args } }, index) =>
      index >= READ_TOOL_LIMITS.calls ? t(TOOL_REFUSAL) : readToolResult(name, args, files, textFiles));
    pendingTools.decisions = pendingTools.calls.map((call, index) => index >= READ_TOOL_LIMITS.calls || !isReadTool(call.function.name) ? pendingTools.results[index] : null);
    renderToolCards();
  }
  function renderToolCards() {
    if (!pendingTools) return;
    const stale = !sameToolWorkspace(pendingTools.captured, workspace.getContext());
    if (stale) pendingTools.decisions.fill(null);
    q("ai-tool-review").hidden = false;
    q("ai-tools-reconfirm").hidden = !stale;
    q("ai-tool-note").textContent = stale ? t("ai.chat.toolNoteStale") : t("ai.chat.toolNote", { calls: READ_TOOL_LIMITS.calls });
    q("ai-tool-cards").replaceChildren();
    pendingTools.calls.forEach((call, index) => {
      const card = document.createElement("article"), title = document.createElement("h5"), args = document.createElement("pre"), result = document.createElement("pre"), decision = document.createElement("p");
      card.className = "ai-tool-card";
      title.textContent = call.function.name; args.textContent = call.function.arguments;
      result.textContent = stale ? t("ai.chat.toolResultStale") : pendingTools.results[index];
      decision.textContent = pendingTools.decisions[index] === null ? t("ai.chat.toolUnreviewed") : t("ai.chat.toolReviewed");
      card.append(title, args, result, decision);
      if (index < READ_TOOL_LIMITS.calls && isReadTool(call.function.name)) {
        for (const [label, accept] of [[t("ai.chat.toolAccept"), true], [t("ai.chat.toolReject"), false]]) {
          const button = document.createElement("button"); button.type = "button"; button.textContent = label;
          button.disabled = stale || busy();
          button.addEventListener("click", () => {
            if (!sameToolWorkspace(pendingTools.captured, workspace.getContext()) || busy()) { renderToolCards(); return; }
            pendingTools.decisions[index] = accept ? pendingTools.results[index] : t(TOOL_REFUSAL);
            renderToolCards(); previewToolResults();
          });
          card.append(button);
        }
      }
      q("ai-tool-cards").append(card);
    });
  }
  function previewToolResults() {
    if (busy() || !pendingTools || pendingTools.decisions.some(result => result === null) || !sameToolWorkspace(pendingTools.captured, workspace.getContext())) return;
    try { showPreview(toolResultPreview(pendingTools.selected, pendingTools.calls, pendingTools.decisions, pendingTools.answer, pendingTools.captured.files)); }
    catch (error) { showError(error); }
  }
  function showPreview(selected) {
    preview = selected;
    q("ai-preview-body").value = preview.body;
    q("ai-output-mode").textContent = preview.mode;
    const { facts, project, stage, files, logs, problems } = JSON.parse(preview.user);
    const historyCount = JSON.parse(preview.body).messages.length - 2 - (preview.turnMessages?.length ? preview.turnMessages.length - 1 : 0);
    q("ai-preview-context").textContent = t("ai.chat.previewContext", {
      board: project?.board?.label ?? t("ai.chat.noBoard"),
      languages: project?.languages.join(t("ai.chat.listSeparator")) || t("ai.chat.noLanguages"),
      stage: stageName(stage), facts: facts.length, files: files.length, logs: logs.length,
      problems: problems.length, history: historyCount,
    });
    renderModelDetails();
    q("ai-preview-target").textContent = t("ai.chat.previewTarget", { url: preview.url, bytes: preview.bytes });
    q("ai-preview-headers").textContent = JSON.stringify({ ...preview.headers, "X-OpenRouter-Title": t("app.title") }, null, 2);
    send("preview_requested", { context_valid: true }); controls(); q("ai-preview-body").focus();
    q("ai-preview-body").setSelectionRange(0, 0); q("ai-preview-body").scrollTop = 0;
  }
  function currentGrading(current) {
    const loaded = loadRubric(current?.files ?? new Map());
    return loaded.error ? loaded : { ...loaded, score: scoreRubric(loaded.rubric, current?.verificationResults, current?.verificationState) };
  }
  function gradeKey(current, grading) { return JSON.stringify([current?.projectId, current?.verificationState, grading]); }
  function renderGrading(current) {
    const grading = currentGrading(current), key = gradeKey(current, grading);
    q("ai-grading").hidden = !current;
    if (key === gradingKey) return;
    gradingKey = key;
    if (gradeComments?.key !== key) gradeComments = null;
    q("ai-grading-error").hidden = !grading.error;
    q("ai-grading-error").textContent = grading.error ?? "";
    q("ai-grading-source").textContent = grading.error ? "" : grading.isDefault ? t("ai.chat.gradingDefault") : t("ai.chat.gradingCustom");
    q("ai-grading-total").textContent = grading.error ? "" : t("ai.chat.gradingTotal", { total: grading.score.total, maximum: grading.score.maximum });
    q("ai-grading-criteria").replaceChildren();
    q("ai-grade-note").hidden = !gradeComments?.error;
    q("ai-grade-note").textContent = gradeComments?.error ?? "";
    for (const criterion of grading.score?.criteria ?? []) {
      const card = document.createElement("article"), title = document.createElement("h5"), status = document.createElement("p"), reason = document.createElement("p");
      card.className = "ai-grade-criterion"; card.dataset.id = criterion.id;
      title.textContent = criterion.title; status.textContent = t("ai.chat.criterionScore", { status: criterion.status, score: criterion.score, points: criterion.points }); reason.textContent = criterion.reason;
      card.append(title, status, reason);
      const comment = gradeComments?.comments.find(item => item.id === criterion.id);
      if (comment) { const p = document.createElement("p"); p.className = "ai-grade-comment"; p.textContent = comment.comment; card.append(p); }
      q("ai-grading-criteria").append(card);
    }
  }
  function dismissAnnotations() {
    annotationContext = null;
    q("ai-dismiss-annotations").hidden = true;
    q("ai-chat-response").textContent = q("ai-chat-response").textContent;
    document.dispatchEvent(new CustomEvent("toolchain:ai-annotations", { detail: { references: [] } }));
  }
  function renderAnswer(text, selected, files) {
    const response = q("ai-chat-response"); response.textContent = "";
    const references = selected.skill === "teach" ? parseAiReferences(text, files) : [];
    let from = 0;
    for (const reference of references) {
      const before = document.createElement("span"); before.textContent = text.slice(from, reference.from);
      const link = document.createElement("a"); link.href = "#editor-mount";
      link.textContent = text.slice(reference.from, reference.to); link.className = "ai-source-reference";
      link.addEventListener("click", event => {
        event.preventDefault();
        if (!annotationContext) return;
        document.dispatchEvent(new CustomEvent("toolchain:ai-reference", { detail: { ...reference, projectId: annotationContext.projectId } }));
      });
      response.append(before, link); from = reference.to;
    }
    const after = document.createElement("span"); after.textContent = text.slice(from); response.append(after);
    if (references.length) {
      annotationContext = { projectId: snapshot.projectId, files };
      q("ai-dismiss-annotations").hidden = false;
      document.dispatchEvent(new CustomEvent("toolchain:ai-annotations", { detail: { ...annotationContext, references } }));
    }
  }
  function send(event, guards) { state = transitionAiChat(state, event, guards); root.dataset.state = state; }
  function busy() { return Boolean(controller); }
  function controls() {
    const current = workspace.getContext();
    renderGrading(current);
    const toolsAvailable = Boolean(models?.find(item => item.id === q("ai-model").value.trim())?.supported_parameters?.includes("tools"));
    q("ai-allow-tools").disabled = !toolsAvailable;
    q("ai-tools-availability").textContent = toolsAvailable ? t("ai.chat.toolsAvailable") : t("ai.chat.toolsUnavailable");
    q("ai-hint-option").hidden = q("ai-skill").value !== "teach";
    q("ai-local-verify").hidden = verificationProject === null || verificationProject !== current?.projectId;
    for (const kind of ["build", "simulation", "formal"]) {
      const button = q(`ai-verify-${kind}`);
      button.hidden = kind !== "build" && !current?.project?.[kind]?.top?.trim();
      button.disabled = busy() || loadingModels || applying || workspace.isBusy() || current?.verificationReady?.[kind] === false;
    }
    document.dispatchEvent(new CustomEvent("toolchain:ai-request-busy", { detail: { busy: busy() || loadingModels || applying } }));
    q("ai-models-fetch").disabled = loadingModels;
    q("ai-compose").disabled = busy() || applying;
    q("ai-resend-history-option").hidden = history.length === 0;
    q("ai-resend-history").disabled = !q("ai-include-history").checked;
    q("ai-include-history-option").hidden = history.length === 0;
    q("ai-compose").hidden = !getKey() || state === "previewing";
    q("ai-chat-intro").hidden = !getKey();
    q("ai-history").hidden = q("ai-clear").hidden = !getKey();
    q("ai-preview").hidden = state !== "previewing";
    q("ai-send").disabled = !getKey() || !preview || busy();
    q("ai-stop").hidden = !busy();
    q("ai-clear").disabled = applying;
    q("ai-undo").hidden = !revisions.canUndo;
    q("ai-undo").disabled = busy() || applying || workspace.isBusy();
    q("ai-apply-selected").disabled = !accepted.size || busy() || applying || workspace.isBusy();
    q("ai-apply-reason").textContent = workspace.isBusy() ? t(ERROR_KEYS.busy) : "";
    for (const button of q("ai-proposal-files").querySelectorAll("button")) button.disabled = busy() || applying || workspace.isBusy();
    q("ai-chat-status").textContent = applying ? t("ai.chat.statusSaving") : ({
      composing: getKey() ? t("ai.chat.statusComposingConnected") : t("ai.chat.statusComposingDisconnected"),
      previewing: t("ai.chat.statusPreviewing"), sending: t("ai.chat.statusSending"), streaming: t("ai.chat.statusStreaming"),
      proposal_review: t("ai.chat.statusProposalReview"), failed: t("ai.chat.statusFailed") })[state];
  }
  function invalidate() {
    clearToolCards();
    version++;
    if (preview) { preview = null; q("ai-preview-body").value = ""; }
    send("inputs_changed"); controls();
  }
  function showError(error) { q("ai-chat-error").textContent = errorText(error); q("ai-chat-error").hidden = false; }
  function renderModelDetails() {
    const model = models?.find(item => item.id === q("ai-model").value.trim());
    q("ai-model-details").hidden = models === null;
    const unknown = t("ai.chat.unknown");
    q("ai-model-details").textContent = model ? t("ai.chat.modelDetails", {
      length: model.context_length ?? unknown,
      prompt: formatModelPrice(model.pricing.prompt),
      completion: formatModelPrice(model.pricing.completion),
      parameters: [["structured_outputs", "ai.chat.param.structured"], ["tools", "ai.chat.param.tools"], ["reasoning", "ai.chat.param.reasoning"]]
        .map(([parameter, labelKey]) => t("ai.chat.param", { label: t(labelKey), value: model.supported_parameters === null ? unknown : model.supported_parameters.includes(parameter) ? t("ai.chat.paramSupported") : t("ai.chat.paramUnsupported") }))
        .join(t("ai.chat.paramSeparator")),
    }) : t("ai.chat.modelNotListed");
    const estimate = preview ? estimatePreviewTokens(preview.body) : null;
    q("ai-token-estimate").textContent = estimate === null ? "" : t("ai.chat.tokenEstimate", { estimate });
    q("ai-context-warning").hidden = estimate === null || !model?.context_length || estimate <= model.context_length;
  }
  q("ai-models-fetch").addEventListener("click", async () => {
    if (loadingModels) return;
    loadingModels = true; models = null; invalidate(); q("ai-model-options").replaceChildren();
    q("ai-models-status").textContent = t("ai.chat.fetchingModels"); renderModelDetails(); controls();
    try {
      models = await fetchModels();
      for (const model of models) {
        const option = document.createElement("option"); option.value = model.id; q("ai-model-options").append(option);
      }
      q("ai-models-status").textContent = t("ai.chat.modelsFetched", { count: models.length });
    } catch (error) {
      q("ai-models-status").textContent = error.code === "size" ? t("ai.chat.modelsTooLarge") : t("ai.chat.modelsFailed");
    } finally { loadingModels = false; invalidate(); renderModelDetails(); controls(); }
  });
  function selectedSummary() {
    q("ai-context-selection").textContent = t("ai.chat.selection", { items: [...choices.files, ...choices.logs].join(t("ai.chat.listSeparator")) || t("ai.chat.noItems"), problems: choices.problems.size });
  }
  function checkboxes(id, values, selected) {
    const container = q(id); container.replaceChildren();
    if (!values.length) { container.textContent = t("ai.chat.noOptions"); return; }
    for (const [value, title] of values) {
      const label = document.createElement("label"), input = document.createElement("input");
      label.className = "ai-context-option"; input.type = "checkbox"; input.value = value; input.checked = selected.has(value);
      input.addEventListener("change", () => { if (input.checked) selected.add(value); else selected.delete(value); selectedSummary(); invalidate(); });
      label.append(input, document.createTextNode(title)); container.append(label);
    }
  }
  function refresh() {
    const next = workspace.getContext();
    if (!next) { controls(); return; }
    const previousTools = next.projectId === context?.projectId ? pendingTools : null;
    if (annotationContext && (next.projectId !== annotationContext.projectId ||
        [...annotationContext.files].some(([path, content]) => next.files.get(path) !== content))) dismissAnnotations();
    if (next.projectId !== context?.projectId) {
      verificationProject = null;
      for (const selected of Object.values(choices)) selected.clear();
      for (const id of ["ai-include-file-list", "ai-include-settings", "ai-include-history", "ai-resend-history"]) q(id).checked = false;
    }
    context = next;
    const files = selectableFiles(context.files).map(([p]) => [p, p]);
    const logs = [...context.logs.keys()].map((tool) => [tool, tool]);
    const problems = context.problems.map((p) => [JSON.stringify(p), `${p.file ?? t("ai.chat.unknownLocation")}:${p.line ?? "-"} ${p.message}`]);
    for (const [name, values] of Object.entries({ files, logs, problems })) {
      for (const value of choices[name]) if (!values.some(([key]) => value === key)) choices[name].delete(value);
      checkboxes(`ai-context-${name}`, values, choices[name]);
    }
    selectedSummary(); invalidate();
    if (previousTools) { pendingTools = previousTools; renderToolCards(); }
  }
  function renderHistory() {
    q("ai-history-messages").replaceChildren();
    for (const message of history) {
      const heading = document.createElement("h4"), text = document.createElement("pre");
      heading.textContent = message.role === "user" ? t("ai.chat.historyUser") : "AI"; text.textContent = message.content;
      q("ai-history-messages").append(heading, text);
    }
  }
  function renderProposals(result, files) {
    const diffs = new Map();
    const rejected = [...result.rejected];
    proposals = result.valid.filter((change) => {
      const diff = proposalDiff(change, files);
      if (diff === undefined) { rejected.push({ path: change.path, reason: t("ai.chat.diffTooLarge") }); return false; }
      diffs.set(change.path, diff); return true;
    });
    accepted.clear();
    q("ai-proposals").hidden = !proposals.length;
    q("ai-proposal-files").replaceChildren();
    q("ai-rejected-paths").replaceChildren(); q("ai-rejected-paths").hidden = !rejected.length;
    for (const { path, reason } of rejected) {
      const card = document.createElement("article"), heading = document.createElement("h4"), p = document.createElement("p");
      card.className = "ai-rejected-proposal";
      heading.textContent = t("ai.chat.rejectedPath", { path: path.slice(0, 200) }); p.textContent = reason;
      card.append(heading, p); q("ai-rejected-paths").append(card);
    }
    for (const change of proposals) {
      const card = document.createElement("article"), heading = document.createElement("h4"), reason = document.createElement("p"), diff = document.createElement("pre");
      const accept = document.createElement("button"), reject = document.createElement("button");
      card.className = "ai-proposal"; card.dataset.path = change.path;
      heading.textContent = change.path; reason.textContent = change.reason; diff.className = "ai-diff"; diff.tabIndex = 0;
      for (const line of diffs.get(change.path).match(/[^\n]*\n|[^\n]+$/g) ?? []) {
        const row = document.createElement("span");
        row.className = line.startsWith("@@") ? "ai-diff-hunk"
          : line.startsWith("+") && !line.startsWith("+++") ? "ai-diff-added"
          : line.startsWith("-") && !line.startsWith("---") ? "ai-diff-removed" : "ai-diff-context";
        row.textContent = line; diff.append(row);
      }
      accept.type = reject.type = "button"; accept.textContent = t("ai.chat.acceptChange"); accept.setAttribute("aria-pressed", "false");
      reject.textContent = t("ai.chat.rejectChange"); reject.className = "secondary";
      accept.addEventListener("click", () => { accepted.add(change.path); card.dataset.decision = "accepted"; accept.setAttribute("aria-pressed", "true"); accept.textContent = t("ai.chat.acceptedChange"); controls(); });
      reject.addEventListener("click", () => { accepted.delete(change.path); card.dataset.decision = "rejected"; accept.setAttribute("aria-pressed", "false"); accept.textContent = t("ai.chat.acceptChange"); reason.textContent = t("ai.chat.rejectedReason"); controls(); });
      card.append(heading, reason, diff, accept, reject); q("ai-proposal-files").append(card);
    }
    controls();
  }
  q("ai-model").addEventListener("input", () => { invalidate(); renderModelDetails(); }); q("ai-prompt").addEventListener("input", invalidate);
  q("ai-skill").addEventListener("change", invalidate);
  q("ai-hint-level").addEventListener("change", invalidate);
  for (const id of ["ai-include-file-list", "ai-include-settings", "ai-include-history", "ai-resend-history"]) q(id).addEventListener("change", invalidate);
  q("ai-allow-tools").addEventListener("change", invalidate);
  q("ai-tools-reconfirm").addEventListener("click", prepareToolCards);
  q("ai-preview-button").addEventListener("click", () => {
    q("ai-chat-error").hidden = true;
    try {
      if (busy()) return;
      clearToolCards();
      verificationProject = null;
      controls();
      context = workspace.getContext();
      if (!context) throw new Error();
      const grading = currentGrading(context);
      if (q("ai-skill").value === "grade" && grading.error) throw { code: "rubric" };
      preview = createChatPreview({ model: q("ai-model").value, prompt: q("ai-prompt").value, history, models,
        allowTools: q("ai-allow-tools").checked,
        grading: grading.score,
        skill: q("ai-skill").value, hintLevel: Number(q("ai-hint-level").value), includeHistory: q("ai-include-history").checked,
        resendHistory: q("ai-resend-history").checked, includeFileList: q("ai-include-file-list").checked,
        includeSettings: q("ai-include-settings").checked, project: { ...context.project, files: context.files },
        files: [...context.files].filter(([p]) => choices.files.has(p)), logs: [...context.logs].filter(([p]) => choices.logs.has(p)).map(([tool, text]) => ({ tool, text })),
        problems: context.problems.filter((p) => choices.problems.has(JSON.stringify(p))), origin: location.origin });
      showPreview(preview);
    } catch (error) { showError(error); }
  });
  q("ai-preview-cancel").addEventListener("click", invalidate);
  q("ai-send").addEventListener("click", async () => {
    if (busy() || !preview || !getKey()) return;
    if (pendingTools && !sameToolWorkspace(pendingTools.captured, workspace.getContext())) {
      preview = null; send("inputs_changed"); renderToolCards(); controls(); return;
    }
    verificationProject = null;
    const selected = preview, key = getKey(), selectedVersion = version, run = ++generation;
    const priorAnswer = (selected.turnMessages ?? []).filter(message => message.role === "assistant" && message.content).map(message => message.content).join("\n\n");
    clearToolCards();
    const selectedGradingState = workspace.getContext()?.verificationState;
    send("send_requested", { connected: true, preview_current: true });
    if (state !== "sending") return;
    dismissAnnotations();
    gradeComments = null; gradingKey = null;
    const abort = new AbortController(); controller = abort;
    q("ai-chat-error").hidden = true; q("ai-chat-response").textContent = priorAnswer; q("ai-answer").hidden = false;
    q("ai-incomplete-response").hidden = true;
    q("ai-usage").textContent = "";
    renderProposals({ valid: [], rejected: [] }, new Map()); controls();
    try {
      snapshot = selected.proposalSnapshot ?? await proposalSnapshot(workspace.getContext());
      if (version !== selectedVersion || preview !== selected || getKey() !== key || abort.signal.aborted) throw { code: "preview" };
      let toolCalls = null, incomplete = false;
      const answer = await sendChatPreview(selected, { key, signal: abort.signal, onIncomplete: () => { incomplete = true; }, onToolCalls: calls => { toolCalls = calls; }, onUsage: (usage) => {
        if (run === generation) q("ai-usage").textContent = formatUsage(usage);
      }, onDelta: (_delta, text) => {
        if (run !== generation) return;
        send("chunk_received"); q("ai-chat-response").textContent = [priorAnswer, selected.structured ? t("ai.chat.receivingStructured") : text].filter(Boolean).join("\n\n"); controls();
      } });
      if (run !== generation) return;
      if (incomplete) {
        q("ai-chat-response").textContent = [priorAnswer, answer].filter(Boolean).join("\n\n");
        q("ai-incomplete-response").hidden = false;
        send("response_completed");
        return;
      }
      if (toolCalls) {
        if (workspace.getContext()?.projectId !== snapshot.projectId) throw { code: "changed" };
        send("response_completed");
        pendingTools = { calls: toolCalls, answer, selected: { ...selected, proposalSnapshot: snapshot } };
        prepareToolCards();
        return;
      }
      const turns = await Promise.all((selected.turnMessages ?? [{ role: "user", content: selected.user }]).map(async message => ({ ...message,
        ...(message.role === "user" ? { compact: await compactUserTurn(message.content) } : message.role === "tool" ? { compact: await compactToolResult(message.content) } : {}) })));
      if (run !== generation) return;
      abort.signal.throwIfAborted();
      history.push(...turns, { role: "assistant", content: answer }); renderHistory();
      const result = parseAiAnswer(answer, selected, snapshot.files);
      const sentFiles = selected.sentFiles ?? new Map(JSON.parse(selected.user).files.map(({ path, content }) => [path, content]));
      const current = workspace.getContext();
      if (result.grade) {
        const grading = currentGrading(current);
        const sentGrading = JSON.parse(selected.user).grading;
        const matches = current?.projectId === snapshot.projectId && current?.verificationState === selectedGradingState && JSON.stringify(grading.score) === JSON.stringify(sentGrading);
        if (matches) gradeComments = { ...result.grade, key: gradeKey(current, grading) };
        gradingKey = null;
      }
      const visibleAnswer = [priorAnswer, result.answer].filter(Boolean).join("\n\n");
      if (current?.projectId === snapshot.projectId && [...sentFiles].every(([path, content]) => current.files.get(path) === content)) renderAnswer(visibleAnswer, selected, sentFiles);
      else q("ai-chat-response").textContent = visibleAnswer;
      send("response_completed"); renderProposals(result.proposals, snapshot.files);
    } catch (error) {
      if (run !== generation) return;
      send(error.code === "stopped" ? "stop_requested" : "send_failed"); showError(error);
    } finally {
      if (run === generation) { controller = null; preview = null; controls(); if (pendingTools) { renderToolCards(); previewToolResults(); } }
    }
  });
  q("ai-stop").addEventListener("click", () => controller?.abort());
  q("ai-apply-selected").addEventListener("click", async () => {
    if (applying || busy()) return;
    applying = true; controls(); q("ai-chat-error").hidden = true;
    try { await revisions.apply(proposals.filter((p) => accepted.has(p.path)), snapshot); verificationProject = workspace.getContext()?.projectId ?? null; renderProposals({ valid: [], rejected: [] }, new Map()); q("ai-chat-status").textContent = t("ai.chat.saved"); }
    catch (error) { showError(error); }
    finally { applying = false; controls(); }
  });
  q("ai-undo").addEventListener("click", async () => {
    if (applying || busy()) return;
    verificationProject = null;
    applying = true; controls(); q("ai-chat-error").hidden = true;
    try { await revisions.undo(); } catch (error) { showError(error); }
    finally { applying = false; controls(); }
  });
  function clear(event = "clear_requested") {
    clearToolCards();
    gradeComments = null; gradingKey = null;
    dismissAnnotations();
    verificationProject = null;
    generation++; controller?.abort(); controller = null; history = []; preview = null; snapshot = null;
    q("ai-resend-history").checked = false;
    q("ai-include-history").checked = false;
    q("ai-preview-body").value = ""; q("ai-prompt").value = ""; q("ai-chat-response").textContent = ""; q("ai-answer").hidden = true; q("ai-chat-error").hidden = true;
    q("ai-usage").textContent = "";
    send(event); renderHistory(); renderProposals({ valid: [], rejected: [] }, new Map()); controls();
  }
  q("ai-clear").addEventListener("click", () => clear());
  q("ai-dismiss-annotations").addEventListener("click", dismissAnnotations);
  for (const kind of ["build", "simulation", "formal"]) {
    q(`ai-verify-${kind}`).addEventListener("click", () => {
      const current = workspace.getContext();
      if (verificationProject === null || verificationProject !== current?.projectId || busy() || loadingModels || applying || workspace.isBusy() ||
          current?.verificationReady?.[kind] === false ||
          kind !== "build" && !current.project?.[kind]?.top?.trim()) return;
      document.dispatchEvent(new CustomEvent("toolchain:ai-verify", { detail: { kind } }));
    });
  }
  panel.addEventListener("toolchain:ai-auth-change", () => { const key = getKey(); if (lastKey && key !== lastKey) clear("disconnected"); lastKey = key; controls(); });
  document.addEventListener("toolchain:ai-context-changed", refresh);
  document.addEventListener("toolchain:flow-change", controls);
  document.addEventListener("toolchain:ai-busy-change", controls);
  document.addEventListener("toolchain:ai-explain", ({ detail }) => {
    if (busy()) return;
    refresh();
    const problem = detail?.problem;
    if (problem) choices.problems.add(JSON.stringify(problem));
    const file = problem?.file ?? context?.activeFile;
    if (file && selectableFiles(context.files).some(([p]) => p === file)) choices.files.add(file);
    const tool = detail?.tool ?? problem?.tool ?? (/\.vhdl?$/.test(file ?? "") ? "ghdl" : /\.cst$/.test(file ?? "") ? "nextpnr" : "yosys");
    if (context.logs.has(tool)) choices.logs.add(tool); else for (const name of context.logs.keys()) choices.logs.add(name);
    q("ai-skill").value = "explain";
    q("ai-prompt").value = t("ai.chat.explainPrompt", { message: detail?.message ?? problem?.message ?? t("ai.chat.lastBuildFailed") });
    refresh(); showPanel(); q("ai-prompt").focus();
  });
  refresh(); send("clear_requested"); controls();
}
