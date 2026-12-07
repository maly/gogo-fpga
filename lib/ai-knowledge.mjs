import { getBoard } from "./boards.mjs";

const HDL_SOURCE = "docs/research/browser-build-and-delivery.md";
const BOARD_SOURCE = "web/lib/boards.mjs";
const stageBySkill = { change: "edit", consult: "edit", explain: "synthesis", review: "review",
  testbench: "simulation", formal: "formal", teach: "review", grade: "verification" };
const stageByTool = { ghdl: "synthesis", yosys: "synthesis", nextpnr: "placement", pack: "placement",
  simulation: "simulation", formal: "formal" };

export function aiStage(skill, logs) {
  if (skill !== "explain") return stageBySkill[skill] ?? "edit";
  const stages = new Set(logs.map(({ tool }) => stageByTool[tool]).filter(Boolean));
  return stages.size === 1 ? [...stages][0] : "diagnostics";
}

export function aiKnowledge(project, stage) {
  const board = getBoard(project?.board?.id);
  const languages = project?.languages ?? [];
  const facts = [{ id: "pins", source: HDL_SOURCE,
    text: "Check pins and polarity in the target board documentation and set them on the IDE board screen. The .cst file is generated." }];
  if (board && ["edit", "diagnostics", "synthesis", "placement"].includes(stage)) {
    facts.push({ id: "gowin-devices", source: BOARD_SOURCE, family: board.nextpnrFamily,
      nextpnrDevice: board.nextpnrDevice, apiculaDevice: board.packDevice });
    if (board.synthNoLutram) facts.push({ id: "gowin-lutram", source: BOARD_SOURCE, yosysOption: "-nolutram" });
  }
  if (languages.includes("VHDL") && ["edit", "review", "diagnostics", "synthesis", "placement", "formal"].includes(stage)) {
    facts.push({ id: "vhdl-synthesis", source: HDL_SOURCE,
      text: "The VHDL standards used for synthesis are 2008 (default) and 2019. GHDL output is passed to Yosys. Check the selected standard in the project settings." });
  }
  if (["simulation", "verification"].includes(stage)) facts.push({ id: "simulation", source: "web/lib/iverilog-host.mjs",
    text: "Browser simulation uses Icarus Verilog and Verilog-2005. VHDL is not supported." });
  if (["formal", "verification"].includes(stage)) facts.push({ id: "formal", source: "docs/research/formal-capabilities.md",
    text: "bmc and prove handle assert, and cover handles reachability. assume is a precondition. A result that was not run cannot be asserted." });
  return facts;
}
