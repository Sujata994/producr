import { describe, expect, it } from "@effect/vitest";

import { settingsNavGroups } from "./settingsSearch";
import { isSimpleSettingsSearchItem, simpleSettingsChildren } from "./simpleSettings";

describe("settings with Advanced tools off", () => {
  const nav = settingsNavGroups(true, false).flatMap(({ paths }) => paths);
  const reachable = (hasOtherComputers: boolean) =>
    new Set([...nav, ...nav.flatMap((path) => simpleSettingsChildren(path, hasOtherComputers))]);

  it("lists seven pages and links the rest of the simple ones from them", () => {
    expect(nav).toHaveLength(7);
    expect(reachable(false)).toContain("/settings/voice");
    expect(reachable(false)).not.toContain("/settings/diagnostics");
  });

  it("keeps the computers page for someone who already connected another computer", () => {
    expect(reachable(false)).not.toContain("/settings/connections");
    expect(reachable(true)).toContain("/settings/connections");
  });

  it("finds the switch by search, but not what it hides", () => {
    const found = (id: string, to: Parameters<typeof isSimpleSettingsSearchItem>[0]["to"]) =>
      isSimpleSettingsSearchItem({ id, title: id, to }, false);
    expect(found("advanced-tools", "/settings/general")).toBe(true);
    expect(found("terminal-close-confirmation", "/settings/general")).toBe(false);
    expect(found("diagnostics", "/settings/maintenance")).toBe(false);
  });
});
