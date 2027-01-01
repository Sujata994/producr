import { useGT } from "gt-react-native";

import { useAdvancedTools } from "../../state/advancedTools";

/** Clearing a finished thread is "Done" until Advanced tools is on, and "Settle" after. */
export function useSettleLabels() {
  const gt = useGT();
  return useAdvancedTools()
    ? {
        settle: gt({ context: "verb, thread action" })`Settle`,
        unsettle: gt({ context: "verb, thread action" })`Un-settle`,
      }
    : {
        settle: gt({ context: "verb, clear a finished thread" })`Done`,
        unsettle: gt`Not done`,
      };
}
