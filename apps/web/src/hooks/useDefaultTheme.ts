import { environmentThemeChoice } from "@t3tools/shared/themePalettes";
import {
  newestAgentSidebarRowLayout,
  sidebarRowLayoutEditedAt,
} from "@t3tools/client-runtime/thread-row-layout";

import { appAtomRegistry } from "../rpc/atomRegistry";
import { localEnvironmentIdAtom } from "../state/primaryEnvironment";
import { environmentServerConfigsAtom, themeServerSettingsAtom } from "../state/server";
import { getClientSettings, persistClientSettingsUpdate } from "./useSettings";
import { setTheme } from "./useTheme";

const APPLIED_DEFAULT_THEME_STORAGE_PREFIX = "t3code:default-theme-applied:v2:";
const APPLIED_DEFAULT_APPEARANCE_STORAGE_PREFIX = "t3code:default-appearance-applied:v1:";

/** Applies the environment's default once per set; after that, local choices win. */
function adoptDefaultTheme(): void {
  if (typeof window === "undefined") return;
  const environmentId = appAtomRegistry.get(localEnvironmentIdAtom);
  if (environmentId === null) return;
  const next = environmentThemeChoice(appAtomRegistry.get(themeServerSettingsAtom));
  if (next === null) return;
  const storageKey = `${
    next.theme === "cardboard"
      ? APPLIED_DEFAULT_THEME_STORAGE_PREFIX
      : APPLIED_DEFAULT_APPEARANCE_STORAGE_PREFIX
  }${environmentId}`;
  // Includes the set time, so setting the same choice again applies again.
  const generation = next.setAt.length > 0 ? `${next.theme}@${next.setAt}` : next.theme;
  try {
    if (window.localStorage.getItem(storageKey) === generation) return;
    if (setTheme(next.theme)) window.localStorage.setItem(storageKey, generation);
  } catch {
    // Retried on the next config change or launch.
  }
}

// The newest set queued, so repeated config pushes do not queue it again while it saves.
let pendingSidebarRowLayoutSetAt = "";

/**
 * Like the theme, an agent's sidebar row layout applies once per set, then local edits win. Read
 * from every connected server, so hosted web, which has no local environment, adopts it too.
 */
function adoptAgentSidebarRowLayout(): void {
  const newest = newestAgentSidebarRowLayout(
    appAtomRegistry.get(environmentServerConfigsAtom).values(),
    getClientSettings().sidebarRowLayoutSetAt,
  );
  if (newest === null || newest.setAt <= pendingSidebarRowLayoutSetAt) return;
  pendingSidebarRowLayoutSetAt = newest.setAt;
  // Compared again once queued, so a local edit saved meanwhile still wins.
  void persistClientSettingsUpdate((settings) =>
    settings.sidebarRowLayoutSetAt >= newest.setAt
      ? settings
      : { ...settings, sidebarRowLayout: newest.layout, sidebarRowLayoutSetAt: newest.setAt },
  ).catch(() => {
    // Retried on the next config change or launch.
    if (pendingSidebarRowLayoutSetAt === newest.setAt) pendingSidebarRowLayoutSetAt = "";
  });
}

/** The time to store with a layout edited or reset in this client's Settings. */
export function localSidebarRowLayoutSetAt(): string {
  return sidebarRowLayoutEditedAt(
    getClientSettings().sidebarRowLayoutSetAt,
    new Date().toISOString(),
  );
}

export function startDefaultThemeAdoption(): () => void {
  const unsubscribes = [
    appAtomRegistry.subscribe(localEnvironmentIdAtom, adoptDefaultTheme),
    appAtomRegistry.subscribe(themeServerSettingsAtom, adoptDefaultTheme),
    appAtomRegistry.subscribe(environmentServerConfigsAtom, adoptAgentSidebarRowLayout),
  ];
  adoptDefaultTheme();
  adoptAgentSidebarRowLayout();
  return () => {
    for (const unsubscribe of unsubscribes) unsubscribe();
  };
}
