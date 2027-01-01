import { mSource } from "gt-react";
import { beforeEach, describe, expect, it } from "vite-plus/test";

import { resolveConfirmDialogCopy } from "./components/ConfirmDialogHost";
import {
  confirmDialogs as main,
  requestConfirmDialog,
  resetConfirmDialogForTests,
} from "./confirmDialog";

function requireConfirmation(confirmation: Promise<boolean> | undefined): Promise<boolean> {
  if (!confirmation) {
    throw new Error("Expected a registered confirmation host.");
  }
  return confirmation;
}

describe("confirm dialog coordinator", () => {
  beforeEach(() => {
    resetConfirmDialogForTests();
  });

  it("serializes concurrent confirmations", async () => {
    const unregister = main.subscribe(() => {});
    const first = requireConfirmation(
      requestConfirmDialog("Delete the project?", { initialFocus: "confirm" }),
    );
    const second = requireConfirmation(requestConfirmDialog("Delete the worktree too?"));

    const firstQuestion = main.read();
    main.respond(firstQuestion, false);
    await expect(first).resolves.toBe(false);
    expect(main.read()).toEqual({
      status: "closing",
      message: "Delete the project?",
      variant: "default",
      initialFocus: "confirm",
    });

    main.completeClose(main.read());
    main.respond(firstQuestion, true);
    expect(main.read()).toEqual({
      status: "confirming",
      message: "Delete the worktree too?",
      variant: "default",
    });

    main.respond(main.read(), true);
    await expect(second).resolves.toBe(true);
    main.completeClose(main.read());
    expect(main.read()).toEqual({ status: "idle" });
    unregister();
  });

  it("cancels every unanswered request when its host goes away", async () => {
    const closeHost = main.subscribe(() => {});
    const first = requireConfirmation(requestConfirmDialog("Close terminal?"));
    const second = requireConfirmation(requestConfirmDialog("Delete worktree?"));
    closeHost();
    await expect(Promise.all([first, second])).resolves.toEqual([false, false]);
  });
});

describe("resolveConfirmDialogCopy", () => {
  it("does not split mid-URL on query-string question marks", () => {
    expect(resolveConfirmDialogCopy("Open https://example.com?foo=bar", mSource)).toEqual({
      title: "Confirm action",
      description: "Open https://example.com?foo=bar",
    });

    expect(
      resolveConfirmDialogCopy(
        "Open https://example.com?foo=bar? This opens in your browser.",
        mSource,
      ),
    ).toEqual({
      title: "Open https://example.com?foo=bar?",
      description: "This opens in your browser.",
    });

    expect(resolveConfirmDialogCopy("削除しますか？この操作は取り消せません。", mSource)).toEqual({
      title: "削除しますか？",
      description: "この操作は取り消せません。",
    });
  });
});
