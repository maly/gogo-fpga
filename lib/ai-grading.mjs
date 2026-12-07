import { t } from "./i18n.mjs";

export const GRADING_LIMITS = Object.freeze({ criteria: 20, points: 1000, id: 64, title: 200, comment: 2000, rubricBytes: 16384 });

const exactKeys = (value, keys) => value !== null && typeof value === "object" && !Array.isArray(value) &&
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const textWithin = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max;

export function validateRubric(value) {
  if (!exactKeys(value, ["version", "criteria"]) || value.version !== 1 || !Array.isArray(value.criteria) ||
      value.criteria.length < 1 || value.criteria.length > GRADING_LIMITS.criteria) throw new Error("rubric");
  const ids = new Set();
  let total = 0;
  for (const criterion of value.criteria) {
    if (!exactKeys(criterion, ["id", "title", "points", "check"]) || !textWithin(criterion.id, GRADING_LIMITS.id) ||
        !textWithin(criterion.title, GRADING_LIMITS.title) || ids.has(criterion.id) ||
        !["simulation", "formal", "comment"].includes(criterion.check) || !Number.isInteger(criterion.points) ||
        (criterion.check === "comment" ? criterion.points !== 0 : criterion.points < 1)) throw new Error("rubric");
    ids.add(criterion.id); total += criterion.points;
  }
  if (total > GRADING_LIMITS.points) throw new Error("rubric");
  return { version: 1, criteria: value.criteria.map(criterion => ({ ...criterion })) };
}

export function defaultRubric() {
  return { version: 1, criteria: [
    { id: "simulation", title: t("ai.grading.rubric.simulation"), points: 50, check: "simulation" },
    { id: "formal", title: t("ai.grading.rubric.formal"), points: 50, check: "formal" },
    { id: "design", title: t("ai.grading.rubric.design"), points: 0, check: "comment" },
  ] };
}

export function loadRubric(files) {
  if (!files.has("rubric.json")) return { rubric: defaultRubric(), isDefault: true };
  try {
    const content = files.get("rubric.json");
    const bytes = typeof content === "string" ? new TextEncoder().encode(content) : content;
    if (!(bytes instanceof Uint8Array) || bytes.length > GRADING_LIMITS.rubricBytes) throw new Error("rubric");
    return { rubric: validateRubric(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes))), isDefault: false };
  } catch {
    return { error: t("ai.grading.rubricError") };
  }
}

export function scoreRubric(rubric, results = {}, state) {
  const checked = validateRubric(rubric);
  const criteria = checked.criteria.map(criterion => {
    const result = results[criterion.check];
    let statusKey, reason, passed = false;
    if (criterion.check === "comment") { statusKey = "ai.grading.status.commentOnly"; reason = t("ai.grading.reason.commentNotScored"); }
    else if (!result) { statusKey = "ai.grading.status.notRun"; reason = t("ai.grading.reason.notRun"); }
    else if (!state || result.state !== state) { statusKey = "ai.grading.status.notRun"; reason = t("ai.grading.reason.stale"); }
    else if (result.outcome === "not-run") { statusKey = "ai.grading.status.notRun"; reason = result.reason; }
    else { passed = result.outcome === "ok"; statusKey = passed ? "ai.grading.status.passed" : "ai.grading.status.failed"; reason = result.reason; }
    return { ...criterion, status: t(statusKey), reason, score: passed ? criterion.points : 0 };
  });
  return { rubric: checked, criteria, total: criteria.reduce((sum, item) => sum + item.score, 0), maximum: criteria.reduce((sum, item) => sum + item.points, 0) };
}

export function gradeCommentSchema(rubric) {
  const ids = validateRubric(rubric).criteria.map(({ id }) => id);
  return { type: "object", properties: { comments: { type: "array", maxItems: ids.length, items: {
    type: "object", properties: { id: { type: "string", enum: ids }, comment: { type: "string", minLength: 1, maxLength: GRADING_LIMITS.comment } },
    required: ["id", "comment"], additionalProperties: false,
  } } }, required: ["comments"], additionalProperties: false };
}

export function parseGradeComments(text, { structured = false, rubric } = {}) {
  try {
    const ids = new Set(validateRubric(rubric).criteria.map(({ id }) => id));
    const fences = structured ? null : [...text.matchAll(/^```gogo-fpga-grade\s*\r?\n([\s\S]*?)^```[ \t]*$/gm)];
    if (!structured && fences.length !== 1) throw new Error("comments");
    const body = JSON.parse(structured ? text : fences[0][1]);
    if (!exactKeys(body, ["comments"]) || !Array.isArray(body.comments) || body.comments.length > ids.size) throw new Error("comments");
    const seen = new Set();
    for (const item of body.comments) {
      if (!exactKeys(item, ["id", "comment"]) || !ids.has(item.id) || seen.has(item.id) || !textWithin(item.comment, GRADING_LIMITS.comment)) throw new Error("comments");
      seen.add(item.id);
    }
    return { comments: body.comments, error: null };
  } catch {
    return { comments: [], error: t("ai.grading.commentsUnbound") };
  }
}
