import { parseScopedThreadKey } from "@t3tools/client-runtime/environment";

import { useRightPanelStore } from "../../rightPanelStore";
import { retainChatOverlays } from "./threadOverlayRetention";

/**
 * For an action that moves the cursor to the message box, behind any open overlay.
 * Apart from `threadOverlayRetention`, which many modules load and must not pull in the panel store.
 */
export function dismissChatOverlaysForComposer() {
  retainChatOverlays((key) => {
    const threadRef = parseScopedThreadKey(key);
    if (threadRef === null) return false;
    // A link clicked in the overlay may still be looking up its file; it must not reopen this.
    useRightPanelStore.getState().markUserAction(threadRef);
    return false;
  });
}
