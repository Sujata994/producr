import { useAtomValue } from "@effect/atom-react";
import {
  HTML_RENDER_DEFAULT_FONTS,
  htmlRenderTheme,
  type HtmlRenderTheme,
} from "@t3tools/shared/htmlRender";
import {
  getMobileThemeColors,
  type MobileThemeAppearance,
  type MobileThemeId,
  mobileThemeIdFor,
  nativeColors,
} from "@t3tools/shared/mobileTheme";
import { preferencesAtom } from "../../state/preferences.ts";
import { themeModeOf } from "../../state/preferences.logic.ts";
import { useTheme } from "../../ui/theme.ts";

const cache = new Map<string, HtmlRenderTheme>();

/**
 * apps/mobile's mobileHtmlRenderTheme: the app theme as CSS variables for HTML renders and MCP
 * apps. WebViews cannot load bundled fonts, so it uses system stacks.
 * One object per theme, so a changed identity means a changed theme.
 */
function themeFor(themeId: MobileThemeId, appearance: MobileThemeAppearance): HtmlRenderTheme {
  const key = `${themeId}:${appearance}`;
  let theme = cache.get(key);
  if (theme === undefined) {
    theme = htmlRenderTheme(
      nativeColors(getMobileThemeColors(themeId, appearance)),
      appearance,
      HTML_RENDER_DEFAULT_FONTS,
    );
    cache.set(key, theme);
  }
  return theme;
}

export function useHtmlRenderTheme(): HtmlRenderTheme {
  const appearance = useTheme().appearance;
  const themeId = useAtomValue(preferencesAtom, (preferences) =>
    mobileThemeIdFor(themeModeOf(preferences.theme)),
  );
  return themeFor(themeId, appearance);
}
