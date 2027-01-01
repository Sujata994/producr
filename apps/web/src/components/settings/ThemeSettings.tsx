import { CARDBOARD_THEME, THEME_CHOICES, type ThemeChoice } from "@t3tools/shared/themePalettes";
import { useGT, useMessages } from "gt-react";

import { useTheme } from "../../hooks/useTheme";
import { cn } from "../../lib/utils";
import { CardboardBuddy } from "../CardboardBuddy";
import { notifyThemeSaveFailure, THEME_OPTIONS } from "../CommandPaletteThemeItems";
import { useSearchableSetting } from "./settingsSearch";
import { ThemeWireframe, type ThemeWireframeColors } from "./ThemeWireframe";

const LIGHT_PREVIEW: ThemeWireframeColors = {
  sidebar: "#fafafa",
  canvas: "#fcfcfc",
  surface: "#ffffff",
  accentSurface: "#f4f4f5",
  messageSurface: "#e4e4e7",
  messageAction: "#4f46e5",
};
const DARK_PREVIEW: ThemeWireframeColors = {
  sidebar: "#0f0f10",
  canvas: "#0a0a0a",
  surface: "#121212",
  accentSurface: "#27272a",
  messageSurface: "#27272a",
  messageAction: "#8b9cff",
};
const PREVIEW_PANES = {
  system: [
    { clip: "left", colors: LIGHT_PREVIEW },
    { clip: "right", colors: DARK_PREVIEW },
  ],
  light: [{ colors: LIGHT_PREVIEW }],
  dark: [{ colors: DARK_PREVIEW }],
  cardboard: [{ colors: CARDBOARD_THEME.colors }],
} as const satisfies Record<
  ThemeChoice,
  ReadonlyArray<{ colors: ThemeWireframeColors; clip?: "left" | "right" }>
>;

export function ThemePicker() {
  const setting = useSearchableSetting();
  const gt = useGT();
  const m = useMessages();
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-3">
      <h3 className="flex min-h-7 items-center px-3 text-base font-semibold text-foreground sm:px-4">
        {setting("theme").title}
      </h3>
      <div
        aria-label={gt`Theme`}
        className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4"
        role="group"
      >
        {THEME_CHOICES.map((choice) => {
          const isActive = theme === choice;
          const option = THEME_OPTIONS.find((candidate) => candidate.theme === choice)!;
          return (
            <button
              aria-pressed={isActive}
              className={cn(
                // The accent ring marks the picked tile; focus is a neutral ring set inside it with a gap.
                "flex cursor-pointer flex-col items-stretch gap-1.5 rounded-xl border p-2 outline-none transition-colors focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-7 focus-visible:outline-foreground/60",
                isActive
                  ? "border-transparent bg-accent/30 ring-2 ring-inset ring-ring forced-colors:bg-[Highlight]"
                  : "border-border/70 bg-card/60 hover:bg-accent/10",
              )}
              key={choice}
              onClick={() => {
                if (!setTheme(choice)) notifyThemeSaveFailure(m);
              }}
              type="button"
            >
              <span className="relative block">
                <ThemeWireframe className="h-28" panes={PREVIEW_PANES[choice]} />
                {choice === "cardboard" ? (
                  <CardboardBuddy className="absolute bottom-[21%] right-[30%] w-9" />
                ) : null}
              </span>
              <span className="text-center text-xs font-medium text-foreground">
                {m(option.label)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
