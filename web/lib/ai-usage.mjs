import { t } from "./i18n.mjs";

export function parseUsage(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const usage = {};
  for (const [key, number] of Object.entries({
    prompt_tokens: value.prompt_tokens,
    completion_tokens: value.completion_tokens,
    cost: value.cost,
    cached_tokens: value.prompt_tokens_details?.cached_tokens,
    reasoning_tokens: value.completion_tokens_details?.reasoning_tokens,
  })) {
    if (typeof number === "number" && Number.isFinite(number) && number >= 0) usage[key] = number;
  }
  return Object.keys(usage).length ? Object.freeze(usage) : null;
}

export function formatUsage(usage) {
  if (!usage) return t("ai.usage.none");
  const parts = [];
  if (usage.prompt_tokens !== undefined) parts.push(t("ai.usage.prompt", { tokens: usage.prompt_tokens }) + (usage.cached_tokens !== undefined ? t("ai.usage.cachedHint", { tokens: usage.cached_tokens }) : ""));
  else if (usage.cached_tokens !== undefined) parts.push(t("ai.usage.cached", { tokens: usage.cached_tokens }));
  if (usage.completion_tokens !== undefined) parts.push(t("ai.usage.completion", { tokens: usage.completion_tokens }) + (usage.reasoning_tokens !== undefined ? t("ai.usage.reasoningHint", { tokens: usage.reasoning_tokens }) : ""));
  else if (usage.reasoning_tokens !== undefined) parts.push(t("ai.usage.reasoning", { tokens: usage.reasoning_tokens }));
  if (usage.cost !== undefined) parts.push(t("ai.usage.cost", { cost: usage.cost }));
  return parts.join(t("ai.usage.separator"));
}
