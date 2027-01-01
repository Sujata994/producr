import type { RunId } from "@t3tools/contracts/baseSchemas";
import { isOrchestrationV2WorkActive } from "@t3tools/contracts/orchestrationV2";
import { latestExecutedRun } from "@t3tools/shared/orchestrationV2ThreadError";
import { msg } from "gt-i18n";

import type { ThreadStructure, ThreadStructureTurnItem } from "./models.ts";
import { turnItemIsWorkspacePreparation } from "./turnItemPresentation.ts";

/** Pax, the mascot: one drawing and one line for each thing that can be going on. */
export const PAX_LINES = {
  ready: msg("Hi, I'm Pax. Tell me what you'd like to make."),
  listening: msg("I'm listening. Say as much as you like."),
  planning: msg("Working out a plan."),
  building: msg("Building it now."),
  parallel: msg("I split this up, so a few helpers are on it."),
  checking: msg("Looking things over."),
  "needs-approval": msg("I need your OK before I go on."),
  "needs-answer": msg("I have a question for you."),
  stuck: msg("I got stuck. Check the error above, then tell me what to try."),
  paused: msg("Paused. Send a message when you want to carry on."),
  done: msg("All done. Look over the changes, or tell me what's next."),
  app: msg("Your page is ready. Try it out, then tell me what to change."),
  document: msg("Your document is ready. Tell me what to change."),
  report: msg("Your report is ready. Tell me what to change."),
  presentation: msg("Your presentation is ready. Tell me what to change."),
  image: msg("Your image is ready. Tell me what to change."),
  video: msg("Your video is ready. Tell me what to change."),
  answer: msg("That's my answer. Ask me anything else."),
} as const;

export type PaxState = keyof typeof PAX_LINES;
type PaxActivity = "planning" | "building" | "parallel" | "checking";
type PaxResult = "app" | "document" | "report" | "presentation" | "image" | "video";

const RESULT_BY_EXTENSION: Readonly<Record<string, PaxResult>> = {
  pptx: "presentation",
  ppt: "presentation",
  odp: "presentation",
  mp4: "video",
  mov: "video",
  webm: "video",
  xlsx: "report",
  xls: "report",
  ods: "report",
  pbix: "report",
  docx: "document",
  doc: "document",
  odt: "document",
  rtf: "document",
  pdf: "document",
  html: "app",
  md: "document",
  png: "image",
  jpg: "image",
  jpeg: "image",
  gif: "image",
  webp: "image",
  svg: "image",
};
/** Nobody edits these by hand in passing, so one is the result even beside the script that made it. */
const DELIVERABLE_EXTENSIONS =
  /^(?:pptx?|odp|mp4|mov|webm|xlsx?|ods|pbix|docx?|odt|rtf|pdf|html)$/u;
const CHECK_COMMAND =
  /\b(?:tests?|vitest|jest|pytest|playwright|lint|eslint|oxlint|clippy|typecheck|tsc|check|git (?:diff|status|log)|rg|grep|cat|ls)\b/u;
/** Tool names as providers write them: "Read", "mcp__github__get_issue", "Read src/index.ts". */
const READ_TOOL = /^(?:mcp__.+__)?(?:read|view|get|list|search|find|fetch|glob|grep|open)/iu;
const IMAGE_TOOL = /image_?gen|(?:generate|create)_?image/iu;

function paxResultOf(paths: ReadonlyArray<string>): PaxResult | null {
  const extensions = paths.map((path) => /\.([a-z\d]+)$/iu.exec(path)?.[1]?.toLowerCase() ?? "");
  const deliverable = extensions.find((extension) => DELIVERABLE_EXTENSIONS.test(extension));
  if (deliverable !== undefined) return RESULT_BY_EXTENSION[deliverable] ?? null;
  const [first, ...rest] = extensions.map((extension) => RESULT_BY_EXTENSION[extension] ?? null);
  return first !== undefined && rest.every((result) => result === first) ? first : null;
}

function activityOf(item: ThreadStructureTurnItem): PaxActivity | null {
  switch (item.type) {
    case "file_change":
      return "building";
    case "dynamic_tool":
      return READ_TOOL.test(item.toolName ?? "") ? "checking" : "building";
    case "command_execution":
      if (turnItemIsWorkspacePreparation(item)) return "planning";
      return CHECK_COMMAND.test(item.input) ? "checking" : "building";
    case "file_search":
    case "web_search":
      return "checking";
    case "reasoning":
    case "proposed_plan":
    case "todo_list":
    case "compaction":
      return "planning";
    default:
      // Text and bookkeeping say nothing about the work, so Pax keeps doing what came before.
      return null;
  }
}

/** What the work under way looks like. A string, so a reader renders only when it changes. */
export function selectPaxActivity(structure: ThreadStructure | null): PaxActivity {
  if (structure === null) return "planning";
  if (structure.subagents.some((subagent) => isOrchestrationV2WorkActive(subagent.status))) {
    return "parallel";
  }
  for (let index = structure.turnItems.length - 1; index >= 0; index -= 1) {
    const item = structure.turnItems[index]!;
    if (item.type === "user_message") break;
    const activity = activityOf(item);
    if (activity !== null) return activity;
  }
  return "planning";
}

function changedFiles(
  structure: ThreadStructure,
  runId: RunId,
): ReadonlyArray<{ readonly path: string; readonly removed: boolean }> {
  const files = structure.checkpoints
    .filter((checkpoint) => checkpoint.runId === runId && checkpoint.status !== "stale")
    .flatMap((checkpoint) =>
      // A binary file counts no lines at all, so only removed lines alone mean a removal.
      checkpoint.files.map((file) => ({
        path: file.path,
        removed: file.additions === 0 && file.deletions > 0,
      })),
    );
  // A folder outside git has no checkpoints, so its edits are read off the agent's own tool calls.
  for (const item of structure.turnItems) {
    if (item.runId !== runId || item.status !== "completed") continue;
    // A generated picture is saved outside the project and shown in the reply.
    if (item.type === "dynamic_tool" && IMAGE_TOOL.test(item.toolName ?? ""))
      files.push({ path: "generated.png", removed: false });
    if (item.type !== "file_change") continue;
    const changes = item.changes ?? [{ path: item.fileName, operation: item.operation ?? "edit" }];
    for (const { path, operation } of changes)
      files.push({ path, removed: operation === "delete" });
  }
  return files;
}

/** How the last turn ended, or null before any has. */
export function selectPaxOutcome(structure: ThreadStructure | null): PaxState | null {
  const run = latestExecutedRun(
    structure?.runs.filter((candidate) => candidate.status !== "rolled_back") ?? [],
  );
  if (structure === null || run === null) return null;
  switch (run.status) {
    case "failed":
      return "stuck";
    case "interrupted":
    case "cancelled":
      return "paused";
    case "completed": {
      const files = changedFiles(structure, run.id);
      if (files.length === 0) return "answer";
      const kept = files.filter((file) => !file.removed).map((file) => file.path);
      return paxResultOf(kept) ?? "done";
    }
    default:
      return null;
  }
}

export function resolvePaxState(input: {
  readonly awaiting: "approval" | "input" | null;
  readonly working: boolean;
  readonly activity: PaxActivity;
  readonly outcome: PaxState | null;
}): PaxState | null {
  if (input.awaiting !== null) {
    return input.awaiting === "approval" ? "needs-approval" : "needs-answer";
  }
  return input.working ? input.activity : input.outcome;
}

/** The drawing for a state; the two ways of needing the person share one. */
export function paxDrawing(state: PaxState) {
  return state === "needs-approval" || state === "needs-answer" ? "needs-you" : state;
}
export type PaxDrawing = ReturnType<typeof paxDrawing>;
