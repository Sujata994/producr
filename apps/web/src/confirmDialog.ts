import type { ConfirmDialogOptions, ConfirmDialogVariant } from "@t3tools/contracts/ipc";
import type { ReactNode } from "react";

type ConfirmDialogRequestOptions = ConfirmDialogOptions & {
  /** Scrolls between the question and the buttons. */
  readonly details?: ReactNode;
};

type Confirmation = {
  readonly message: string;
  readonly variant: ConfirmDialogVariant;
  readonly initialFocus: ConfirmDialogOptions["initialFocus"];
  readonly details: ReactNode;
};

type ConfirmDialogState =
  | { readonly status: "idle" }
  | (Confirmation & { readonly status: "confirming" | "closing" });

const idleState: ConfirmDialogState = { status: "idle" };

function createConfirmDialogQueue() {
  let state: ConfirmDialogState = idleState;
  const pending: Array<Confirmation & { resolve: (confirmed: boolean) => void }> = [];
  const listeners = new Set<() => void>();

  function publish(next: ConfirmDialogState) {
    state = next;
    for (const listener of listeners) listener();
  }

  function showNext() {
    const next = pending[0];
    if (!next) return publish(idleState);
    const { message, variant, initialFocus, details } = next;
    publish({ status: "confirming", message, variant, initialFocus, details });
  }

  function reset() {
    listeners.clear();
    for (const confirmation of pending.splice(0)) confirmation.resolve(false);
    state = idleState;
  }

  return {
    read: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        if (listeners.delete(listener) && listeners.size === 0) reset();
      };
    },
    request(message: string, options?: ConfirmDialogRequestOptions) {
      if (listeners.size === 0) return undefined;
      return new Promise<boolean>((resolve) => {
        pending.push({
          message,
          variant: options?.variant ?? "default",
          initialFocus: options?.initialFocus,
          details: options?.details,
          resolve,
        });
        if (state.status === "idle") showNext();
      });
    },
    // A late click or animation callback must never answer the next question.
    respond(shown: ConfirmDialogState, confirmed: boolean) {
      if (state !== shown || state.status !== "confirming") return;
      pending.shift()?.resolve(confirmed);
      publish({ ...state, status: "closing" });
    },
    completeClose(shown: ConfirmDialogState) {
      if (state === shown && state.status === "closing") showNext();
    },
    reset,
  };
}

/** Unmounting its host cancels its active and queued questions. */
export const confirmDialogs = createConfirmDialogQueue();

/** Undefined means no themed host is available. */
export function requestConfirmDialog(
  message: string,
  options?: ConfirmDialogRequestOptions,
): Promise<boolean> | undefined {
  return confirmDialogs.request(message, options);
}

export function isConfirmDialogActive(): boolean {
  return confirmDialogs.read().status !== "idle";
}

export const resetConfirmDialogForTests = confirmDialogs.reset;
