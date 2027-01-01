import { msg, T, useGT, useMessages } from "gt-react";
import { MonitorIcon, MoonIcon, PackageIcon, PaletteIcon, SunIcon } from "lucide-react";

import type { MessageResolver } from "../i18n/messages";
import { useTheme } from "../hooks/useTheme";
import {
  ADDON_ICON_CLASS,
  ITEM_ICON_CLASS,
  type CommandPaletteSubmenuItem,
} from "./CommandPalette.logic";
import { stackedThreadToast, toastManager } from "./ui/toast";

export const THEME_OPTIONS = [
  { theme: "system", label: msg("System"), icon: MonitorIcon },
  { theme: "light", label: msg("Light"), icon: SunIcon },
  { theme: "dark", label: msg("Dark"), icon: MoonIcon },
  { theme: "cardboard", label: msg("Cardboard"), icon: PackageIcon },
] as const;

export function notifyThemeSaveFailure(m: MessageResolver): void {
  toastManager.add(
    stackedThreadToast({
      type: "error",
      title: m(msg("Couldn't save theme selection")),
      description: m(msg("Try again.")),
    }),
  );
}

export function useChangeThemeItem(): CommandPaletteSubmenuItem {
  const { theme: currentTheme, setTheme } = useTheme();
  const gt = useGT();
  const messages = useMessages();

  return {
    kind: "submenu",
    value: "action:change-theme",
    searchTerms: ["change theme", "change appearance", "light", "dark", "system", "cardboard"],
    title: gt`Change theme`,
    icon: <PaletteIcon className={ITEM_ICON_CLASS} />,
    addonIcon: <PaletteIcon className={ADDON_ICON_CLASS} />,
    shortcutCommand: "theme.select",
    groups: [
      {
        value: "themes",
        label: gt`Change theme`,
        items: THEME_OPTIONS.map(({ theme, label, icon: Icon }) => ({
          kind: "action",
          value: `theme:${theme}`,
          title: messages(label),
          searchTerms: [messages(label), label, "theme", "appearance", "mode"],
          icon: <Icon className={ITEM_ICON_CLASS} />,
          titleTrailingContent:
            currentTheme === theme ? (
              <span className="text-xs text-muted-foreground/70">
                <T context="the theme or mode in use now">Current</T>
              </span>
            ) : undefined,
          run: async () => {
            if (!setTheme(theme)) notifyThemeSaveFailure(messages);
          },
        })),
      },
    ],
  };
}
