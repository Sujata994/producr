import { expect, it } from "vite-plus/test";

import { MAKE_STARTERS, readMakeStarter } from "./makeStarters.ts";

it("never mistakes a prompt someone wrote for a starter it may replace", () => {
  const resolve = (message: string) => `«${message}»`;
  const [decision] = MAKE_STARTERS;
  expect(readMakeStarter("  \n", resolve)).toBeNull();
  expect(readMakeStarter(`${resolve(decision.prompt)} `, resolve)).toBe("decision");
  expect(readMakeStarter(`${resolve(decision.prompt)} where to open`, resolve)).toBeUndefined();
});
