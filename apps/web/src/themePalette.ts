import {
  formatThemeColorNumber,
  getStandardThemeColors,
  mixThemeRgbColors,
  parseThemeColor,
  solveOklchLightness,
  themeContrastRatio,
  themeOklchToRgb,
  themeRelativeLuminance,
  themeRgbToHexColor,
  THEME_BLACK_FOREGROUND,
  THEME_WHITE_FOREGROUND,
  type ThemeRgbColor,
} from "@t3tools/shared/themeColors";
import {
  APP_THEME_VARIABLES,
  CARDBOARD_THEME,
  THEME_CHOICES,
  type ThemeAppearance,
  type ThemeChoice,
  type ThemeColorRole,
  type ThemeColors,
  type ThemeDefinition,
} from "@t3tools/shared/themePalettes";
import {
  CONTEXT_CHIP_ACCENTS,
  contextChipColorVariable,
  type ContextChipAccentKind,
} from "./lib/contextChipAccents";

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return THEME_CHOICES.some((choice) => choice === value);
}

/** The palette a choice paints over the standard look, or null when it is the standard look. */
function getThemeDefinition(theme: ThemeChoice): ThemeDefinition | null {
  return theme === CARDBOARD_THEME.id ? CARDBOARD_THEME : null;
}

export function resolveThemeAppearance(theme: ThemeChoice, systemDark: boolean): ThemeAppearance {
  if (theme === "system") return systemDark ? "dark" : "light";
  return theme === "cardboard" ? CARDBOARD_THEME.appearance : theme;
}

/** The colors painted for a choice, for surfaces that cannot read the page's CSS variables. */
export function getThemeChoiceColors(theme: ThemeChoice, appearance: ThemeAppearance): ThemeColors {
  return getThemeDefinition(theme)?.colors ?? getStandardThemeColors(appearance);
}

const STANDARD_WEB_PAINTED_COLORS: Record<ThemeAppearance, Partial<ThemeColors>> = {
  light: { messageSurface: "#ebebed" },
  dark: {
    canvas: "#000000",
    chrome: "#000000",
    toolbar: "#000000",
    terminalBackground: "#000000",
    messageSurface: "#1e1e1e",
  },
};

/** Close to what index.css paints with no theme selected; other roles, like muted text, differ. */
function getStandardPaintedThemeColors(appearance: ThemeAppearance): ThemeColors {
  return { ...getStandardThemeColors(appearance), ...STANDARD_WEB_PAINTED_COLORS[appearance] };
}

/** A chip kind's per-theme contrast-solved lightness with `color`'s hue and chroma. */
export function contextChipAccentWithHueOf(
  kind: ContextChipAccentKind,
  color: string,
): string | null {
  const parsed = parseThemeColor(color);
  if (!parsed) return null;
  const { C, h } = parsed.color;
  return `oklch(from var(${contextChipColorVariable(kind)}) l ${formatThemeColorNumber(C, 4)} ${formatThemeColorNumber(h, 2)})`;
}

const CONTEXT_CHIP_CONTRAST = 5;
const CONTEXT_CHIP_MESSAGE_VARIABLE = "--context-chip-message";
const CONTEXT_CHIP_INVALID_VARIABLE = "--context-chip-invalid";

function contextChipVariables(colors: ThemeColors): Readonly<Record<string, string>> {
  // CSS paints surfaces from their unrounded OKLCH, so measure them unrounded.
  const parsedCanvas = parseThemeColor(colors.canvas);
  const canvas = parsedCanvas ? themeOklchToRgb(parsedCanvas.color, false) : THEME_WHITE_FOREGROUND;
  const onCanvas = (value: string) => {
    const parsed = parseThemeColor(value);
    return parsed
      ? mixThemeRgbColors(canvas, themeOklchToRgb(parsed.color, false), parsed.alpha)
      : canvas;
  };
  const isDark = (color: ThemeRgbColor) => themeRelativeLuminance(color) < 0.179;
  const messageMatchesCanvas = isDark(onCanvas(colors.messageSurface)) === isDark(canvas);
  const surfaces = [canvas, onCanvas(colors.surface), onCanvas(colors.surfaceRaised)];
  if (messageMatchesCanvas) surfaces.push(onCanvas(colors.messageSurface));
  const contrastOnSurfaces = (color: ThemeRgbColor) =>
    Math.min(...surfaces.map((surface) => themeContrastRatio(color, surface)));
  const blackContrast = contrastOnSurfaces(THEME_BLACK_FOREGROUND);
  const whiteContrast = contrastOnSurfaces(THEME_WHITE_FOREGROUND);
  const direction = blackContrast >= whiteContrast ? "darker" : "lighter";
  const minContrast = Math.min(CONTEXT_CHIP_CONTRAST, Math.max(blackContrast, whiteContrast));
  const accents: Array<[string, string]> = [
    ...(Object.entries(CONTEXT_CHIP_ACCENTS) as Array<[ContextChipAccentKind, string]>).map(
      ([kind, accent]): [string, string] => [contextChipColorVariable(kind), accent],
    ),
    [CONTEXT_CHIP_INVALID_VARIABLE, colors.errorForeground],
  ];
  const variables: Record<string, string> = Object.fromEntries(
    accents.flatMap(([variable, accent]) => {
      const parsed = parseThemeColor(accent);
      if (!parsed) return [];
      const solved = solveOklchLightness(parsed.color, surfaces, minContrast, direction);
      return [[variable, themeRgbToHexColor(themeOklchToRgb(solved))]];
    }),
  );
  if (!messageMatchesCanvas) variables[CONTEXT_CHIP_MESSAGE_VARIABLE] = colors.messageForeground;
  return variables;
}

function applyContextChipVariables(root: HTMLElement, colors: ThemeColors): void {
  const variables = contextChipVariables(colors);
  root.style.removeProperty(CONTEXT_CHIP_MESSAGE_VARIABLE);
  root.style.removeProperty(CONTEXT_CHIP_INVALID_VARIABLE);
  for (const [variable, value] of Object.entries(variables)) {
    root.style.setProperty(variable, value);
  }
}

export function applyThemePalette(theme: ThemeChoice, appearance: ThemeAppearance): void {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  if (!root?.style) return;

  const palette = getThemeDefinition(theme);
  if (palette) {
    root.dataset.themeId = palette.id;
    for (const [role, value] of Object.entries(palette.colors) as Array<[ThemeColorRole, string]>) {
      root.style.setProperty(APP_THEME_VARIABLES[role], value);
    }
    applyContextChipVariables(root, palette.colors);
    return;
  }

  delete root.dataset.themeId;
  for (const variable of Object.values(APP_THEME_VARIABLES)) {
    root.style.removeProperty(variable);
  }
  applyContextChipVariables(root, getStandardPaintedThemeColors(appearance));
}
