import { describe, expect, it } from "vite-plus/test";

import indexHtml from "../index.html?raw";
import { CARDBOARD_THEME } from "@t3tools/shared/themePalettes";
import { parseStoredTheme } from "./hooks/useTheme";
import { resolveThemeAppearance } from "./themePalette";

const THEME = "t3code:theme";
const MODE = "t3code:theme-appearance-mode";
const FOLLOW = "t3code:theme-follow-system";

const bootScript = (() => {
  const match = indexHtml.match(/<script>([\s\S]*?)<\/script>/);
  if (!match?.[1]) throw new Error("Could not find the inline boot script in index.html");
  return match[1];
})();

type BootResult = {
  isDark: boolean;
  themeId: string | undefined;
  backgroundColor: string;
  bootVariables: Record<string, string>;
  metaContent: string | null;
};

function runBootScript(options: {
  storage?: Record<string, string>;
  storageThrows?: boolean;
  prefersDark: boolean;
}): BootResult {
  const classes = new Set<string>();
  const bootVariables: Record<string, string> = {};
  const meta = {
    content: null as string | null,
    setAttribute(_name: string, value: string) {
      this.content = value;
    },
  };
  const documentElement = {
    dataset: {} as Record<string, string | undefined>,
    classList: {
      add: (name: string) => void classes.add(name),
      remove: (name: string) => void classes.delete(name),
      toggle: (name: string, force?: boolean) => {
        const next = force ?? !classes.has(name);
        if (next) classes.add(name);
        else classes.delete(name);
        return next;
      },
    },
    style: {
      backgroundColor: "",
      setProperty: (name: string, value: string) => {
        bootVariables[name] = value;
      },
    },
  };
  const fakeDocument = {
    documentElement,
    querySelectorAll: (selector: string) => (selector === 'meta[name="theme-color"]' ? [meta] : []),
  };
  const fakeWindow = {
    localStorage: {
      getItem: (key: string): string | null => {
        if (options.storageThrows) throw new Error("storage blocked");
        return options.storage?.[key] ?? null;
      },
    },
    matchMedia: () => ({ matches: options.prefersDark }),
  };

  new Function("window", "document", bootScript)(fakeWindow, fakeDocument);

  return {
    isDark: classes.has("dark"),
    themeId: documentElement.dataset.themeId,
    backgroundColor: documentElement.style.backgroundColor,
    bootVariables,
    metaContent: meta.content,
  };
}

describe("index.html boot script", () => {
  it.each([
    { name: "nothing saved", storage: {}, theme: "system" },
    { name: "a saved mode", storage: { [THEME]: "dark" }, theme: "dark" },
    {
      name: "Cardboard on top of a mode",
      storage: { [THEME]: "cardboard", [MODE]: "dark" },
      theme: "cardboard",
    },
    {
      name: "a removed theme and its mode",
      storage: { [THEME]: "grove", [MODE]: "dark" },
      theme: "dark",
    },
    {
      name: "a removed theme without a mode",
      storage: { [THEME]: "grove", [FOLLOW]: "false" },
      theme: "system",
    },
    {
      name: "an older follow-system setting",
      storage: { [THEME]: "light", [FOLLOW]: "true" },
      theme: "system",
    },
  ])("paints $name as the app does", ({ storage, theme }) => {
    const stored: Record<string, string> = storage;
    const choice = parseStoredTheme((key) => stored[key] ?? null);
    expect(choice).toBe(theme);
    for (const prefersDark of [true, false]) {
      const boot = runBootScript({ storage, prefersDark });
      expect(boot.isDark).toBe(resolveThemeAppearance(choice, prefersDark) === "dark");
      expect(boot.themeId).toBe(choice === "cardboard" ? "cardboard" : undefined);
    }
  });

  it("keeps the Cardboard splash in sync with its palette", () => {
    const { colors } = CARDBOARD_THEME;
    const boot = runBootScript({ storage: { [THEME]: "cardboard" }, prefersDark: true });
    expect(boot.bootVariables).toEqual({
      "--boot-background": colors.canvas,
      "--boot-foreground": colors.text,
    });
    expect(boot.backgroundColor).toBe(colors.chrome);
    expect(boot.metaContent).toBe(colors.chrome);
  });
});
