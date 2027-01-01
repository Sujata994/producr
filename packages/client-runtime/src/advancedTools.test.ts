import { describe, expect, it } from "@effect/vitest";
import { DEFAULT_KEYBINDINGS } from "@t3tools/shared/keybindings";

import { isAdvancedCommand, offeredRuntimeModes } from "./advancedTools.ts";

describe("Advanced tools off", () => {
  it("offers two permission modes and keeps one already in use", () => {
    const modes = ["approval-required", "auto-accept-edits", "auto", "full-access"] as const;
    expect(offeredRuntimeModes(modes, "full-access", false)).toEqual([
      "approval-required",
      "full-access",
    ]);
    // A thread set up before keeps showing the mode it really runs in.
    expect(offeredRuntimeModes(modes, "auto", false)).toEqual([
      "approval-required",
      "auto",
      "full-access",
    ]);
    expect(offeredRuntimeModes(modes, "auto", true)).toEqual(modes);
  });

  it("turns off the shortcuts of hidden tools and no others", () => {
    const hidden = DEFAULT_KEYBINDINGS.map(({ command }) => command).filter(isAdvancedCommand);
    expect(hidden).toContain("terminal.toggle");
    expect(hidden).toContain("diff.toggle");
    for (const command of ["chat.new", "commandPalette.toggle", "preview.toggle", "thread.stop"]) {
      expect(hidden).not.toContain(command);
    }
  });
});
