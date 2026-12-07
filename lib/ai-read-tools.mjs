import { validatePath } from "./project.mjs";
import { PROPOSAL_LIMITS } from "./ai-proposals.mjs";
import { t } from "./i18n.mjs";

export const READ_TOOL_LIMITS = Object.freeze({ calls: 4, rounds: 3, get bytes() { return PROPOSAL_LIMITS.perFile; } });
// i18n key for the refusal text; translate with t(TOOL_REFUSAL) when rendering.
export const TOOL_REFUSAL = "ai.tool.refusal";
export const READ_TOOLS = Object.freeze([
  { name: "list_files", description: "List only the paths and byte sizes of the project files. Contents are not included.", properties: {} },
  { name: "read_file", description: "Read text from the project. The result is returned only after the user reviews it and allows it to be sent.", properties: { path: { type: "string" } } },
]);
export const isReadTool = (name) => READ_TOOLS.some(tool => tool.name === name);
const exactKeys = (value, keys) => value !== null && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));

export function capToolResult(text) {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length <= READ_TOOL_LIMITS.bytes) return text;
  const note = t("ai.tool.truncatedNote");
  let end = READ_TOOL_LIMITS.bytes - new TextEncoder().encode(note).length;
  while ((bytes[end] & 0xc0) === 0x80) end--;
  return new TextDecoder().decode(bytes.slice(0, end)) + note;
}

export function readToolFile(argumentText, files, textFiles) {
  let args;
  try { args = JSON.parse(argumentText); } catch { return null; }
  if (!exactKeys(args, ["path"]) || !validatePath(args.path).ok || !files.has(args.path)) return null;
  return { path: args.path, content: textFiles.get(args.path) };
}

export function readToolResult(name, argumentText, files, textFiles) {
  let args;
  try { args = JSON.parse(argumentText); } catch { return t("ai.tool.invalidJson"); }
  if (name === "list_files") {
    if (!exactKeys(args, [])) return t("ai.tool.invalidListArgs");
    return capToolResult(JSON.stringify([...files].map(([path, value]) => ({ path, bytes: typeof value === "string" ? new TextEncoder().encode(value).length : value.byteLength })), null, 2));
  }
  if (!isReadTool(name)) return t("ai.tool.unknown");
  const file = readToolFile(argumentText, files, textFiles);
  if (!file) return t("ai.tool.badPath");
  const { content } = file;
  return content === undefined ? t("ai.tool.binary") : capToolResult(content);
}

export function captureToolWorkspace({ projectId, files }) {
  return { projectId, files: new Map([...files].map(([path, value]) => [path, typeof value === "string" ? value : value.slice()])) };
}
export function sameToolWorkspace(captured, current) {
  return Boolean(captured && current) && captured.projectId === current.projectId && captured.files.size === current.files.size && [...captured.files].every(([path, value]) => {
    const next = current.files.get(path);
    return typeof value === "string" ? next === value : next instanceof Uint8Array && value.length === next.length && value.every((byte, i) => byte === next[i]);
  });
}
