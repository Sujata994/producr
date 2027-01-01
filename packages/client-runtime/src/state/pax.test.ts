import { RunId } from "@t3tools/contracts/baseSchemas";
import type {
  OrchestrationV2Checkpoint,
  OrchestrationV2Run,
  OrchestrationV2TurnItem,
} from "@t3tools/contracts/orchestrationV2";
import { describe, expect, it } from "vite-plus/test";

import type { ThreadStructure } from "./models.ts";
import { v2Projection } from "./orchestrationV2TestFixtures.ts";
import { resolvePaxState, selectPaxActivity, selectPaxOutcome } from "./pax.ts";

const runId = RunId.make("run-1");

function thread(input: {
  readonly status?: OrchestrationV2Run["status"];
  readonly items?: ReadonlyArray<Partial<OrchestrationV2TurnItem>>;
  readonly files?: ReadonlyArray<readonly [path: string, additions: number, deletions: number]>;
}): ThreadStructure {
  const run = { id: runId, ordinal: 1, status: input.status ?? "completed", completedAt: null };
  const checkpoint = {
    runId,
    status: "ready",
    files: (input.files ?? []).map(([path, additions, deletions]) => ({
      path,
      kind: "modified",
      additions,
      deletions,
    })),
  };
  return {
    ...v2Projection,
    runs: [run as OrchestrationV2Run],
    checkpoints: [checkpoint as unknown as OrchestrationV2Checkpoint],
    turnItems: (input.items ?? []).map(
      (item) => ({ runId, status: "completed", ...item }) as OrchestrationV2TurnItem,
    ),
  };
}

const outcomeOf = (...files: ReadonlyArray<readonly [string, number, number]>) =>
  selectPaxOutcome(thread({ files }));

describe("selectPaxOutcome", () => {
  it("names a result only when the turn made that one thing", () => {
    expect(outcomeOf(["pitch.pptx", 0, 0], ["make_deck.py", 80, 0])).toBe("presentation");
    expect(outcomeOf(["index.html", 40, 0], ["style.css", 20, 0])).toBe("app");
    expect(outcomeOf(["notes/plan.md", 12, 0])).toBe("document");
    expect(outcomeOf(["src/math.ts", 4, 1], ["README.md", 2, 0])).toBe("done");
    expect(outcomeOf(["certs/server.key", 1, 0])).toBe("done");
  });

  it("shows a generated picture, which changes no project file", () => {
    const items = [{ type: "dynamic_tool", toolName: "imagegen" } as const];
    expect(selectPaxOutcome(thread({ items }))).toBe("image");
    expect(selectPaxOutcome(thread({ items, files: [["src/hero.tsx", 9, 1]] }))).toBe("done");
  });

  it("does not present a deleted file as ready", () => {
    expect(outcomeOf(["old.html", 0, 40])).toBe("done");
  });

  it("reads edits off tool calls where there are no checkpoints", () => {
    const items = [{ type: "file_change", fileName: "report.docx" } as const];
    expect(selectPaxOutcome(thread({ items }))).toBe("document");
  });

  it("follows how the turn ended", () => {
    expect(selectPaxOutcome(thread({}))).toBe("answer");
    expect(selectPaxOutcome(thread({ status: "failed" }))).toBe("stuck");
    expect(selectPaxOutcome(thread({ status: "interrupted" }))).toBe("paused");
    expect(selectPaxOutcome(v2Projection)).toBeNull();
  });
});

describe("selectPaxActivity", () => {
  it("follows the latest work of this turn and ignores text", () => {
    const edit = { type: "file_change", fileName: "a.ts" } as const;
    const text = { type: "assistant_message" } as const;
    const read = { type: "dynamic_tool", toolName: "mcp__github__get_issue" } as const;
    const tests = { type: "command_execution", input: "pnpm test" } as const;
    expect(selectPaxActivity(thread({ items: [edit, text] }))).toBe("building");
    expect(selectPaxActivity(thread({ items: [edit, read] }))).toBe("checking");
    expect(selectPaxActivity(thread({ items: [edit, tests] }))).toBe("checking");
    expect(selectPaxActivity(thread({ items: [edit, { type: "user_message" }] }))).toBe("planning");
  });
});

describe("resolvePaxState", () => {
  it("puts what needs the person ahead of the work", () => {
    const turn = { working: true, activity: "building", outcome: "done" } as const;
    expect(resolvePaxState({ ...turn, awaiting: "approval" })).toBe("needs-approval");
    expect(resolvePaxState({ ...turn, awaiting: null })).toBe("building");
    expect(resolvePaxState({ ...turn, working: false, awaiting: null })).toBe("done");
  });
});
