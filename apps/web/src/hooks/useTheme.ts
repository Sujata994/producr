import type { DesktopBridge } from "@t3tools/contracts/ipc";
import { safeErrorLogAttributes } from "@t3tools/client-runtime/errors";
import {
  THEME_CHOICES,
  type ThemeAppearance,
  type ThemeChoice,
} from "@t3tools/shared/themePalettes";
import * as Schema from "effect/Schema";
import { useSyncExternalStore } from "react";
import { applyThemePalette, isThemeChoice, resolveThemeAppearance } from "../themePalette";

type ThemeSnapshot = {
  theme: ThemeChoice;
  resolvedTheme: ThemeAppearance;
};

type DesktopThemeBridge = Pick<DesktopBridge, "setTheme">;

const STORAGE_KEY = "t3code:theme";
// Earlier versions kept the mode apart from the theme. It still says which mode to fall back to
// when the saved theme no longer exists, so it is read, and written to keep the two in step.
const MODE_STORAGE_KEY = "t3code:theme-appearance-mode";
const FOLLOW_SYSTEM_STORAGE_KEY = "t3code:theme-follow-system";
const MEDIA_QUERY = "(prefers-color-scheme: dark)";
const DEFAULT_THEME_SNAPSHOT: ThemeSnapshot = { theme: "system", resolvedTheme: "light" };

const THEME_COLOR_META_NAME = "theme-color";
const DYNAMIC_THEME_COLOR_SELECTOR = `meta[name="${THEME_COLOR_META_NAME}"][data-dynamic-theme-color="true"]`;

export class ThemeStorageError extends Schema.TaggedError<ThemeStorageError>()(
  "ThemeStorageError",
  {
    operation: Schema.Literals(["read", "write"]),
    storageKey: Schema.String,
    theme: Schema.optional(Schema.Literals(THEME_CHOICES)),
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Failed to ${this.operation} theme preference for ${this.storageKey}.`;
  }
}

const isThemeStorageError = Schema.is(ThemeStorageError);

export class DesktopThemeSyncError extends Schema.TaggedError<DesktopThemeSyncError>()(
  "DesktopThemeSyncError",
  {
    theme: Schema.Literals(THEME_CHOICES),
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Failed to sync the ${this.theme} theme to the desktop shell.`;
  }
}

const isDesktopThemeSyncError = Schema.is(DesktopThemeSyncError);

let listeners: Array<() => void> = [];
let lastSnapshot: ThemeSnapshot | null = null;
let lastDesktopTheme: "light" | "dark" | "system" | null = null;
let lastAppliedTheme: ThemeSnapshot | null = null;
let loggedThemeReadFailure = false;

function emitChange() {
  for (const listener of listeners) listener();
}

function getSystemDark() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(MEDIA_QUERY).matches
  );
}

/** Index.html's boot script reads the choice the same way; keep the two in step. */
export function parseStoredTheme(read: (key: string) => string | null): ThemeChoice {
  const theme = read(STORAGE_KEY);
  if (theme === "cardboard") return theme;
  const mode = read(MODE_STORAGE_KEY);
  if (mode === "system" || mode === "light" || mode === "dark") return mode;
  const followSystem = read(FOLLOW_SYSTEM_STORAGE_KEY);
  if (followSystem === "true") return "system";
  return isThemeChoice(theme) ? theme : "system";
}

export function readThemePreference(): ThemeChoice {
  if (typeof window === "undefined") return DEFAULT_THEME_SNAPSHOT.theme;
  try {
    return parseStoredTheme((key) => window.localStorage.getItem(key));
  } catch (cause) {
    throw new ThemeStorageError({
      operation: "read",
      storageKey: STORAGE_KEY,
      cause,
    });
  }
}

function writeThemePreference(theme: ThemeChoice): void {
  try {
    // The mode goes first: with Cardboard saved it changes nothing, so a failure in between is safe.
    if (theme !== "cardboard") window.localStorage.setItem(MODE_STORAGE_KEY, theme);
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch (cause) {
    throw new ThemeStorageError({
      operation: "write",
      storageKey: STORAGE_KEY,
      theme,
      cause,
    });
  }
}

function getStored(onReadFailure?: () => void): ThemeChoice {
  try {
    const theme = readThemePreference();
    loggedThemeReadFailure = false;
    return theme;
  } catch (cause) {
    onReadFailure?.();
    if (loggedThemeReadFailure) return DEFAULT_THEME_SNAPSHOT.theme;
    loggedThemeReadFailure = true;
    const error = isThemeStorageError(cause)
      ? cause
      : new ThemeStorageError({
          operation: "read",
          storageKey: STORAGE_KEY,
          cause,
        });
    console.error(error.message, {
      operation: error.operation,
      storageKey: error.storageKey,
      ...safeErrorLogAttributes(error),
    });
    return DEFAULT_THEME_SNAPSHOT.theme;
  }
}

function ensureThemeColorMetaTag(): HTMLMetaElement {
  let element = document.querySelector<HTMLMetaElement>(DYNAMIC_THEME_COLOR_SELECTOR);
  if (element) {
    return element;
  }

  element = document.createElement("meta");
  element.name = THEME_COLOR_META_NAME;
  element.setAttribute("data-dynamic-theme-color", "true");
  document.head.append(element);
  return element;
}

function normalizeThemeColor(value: string | null | undefined): string | null {
  const normalizedValue = value?.trim().toLowerCase();
  if (
    !normalizedValue ||
    normalizedValue === "transparent" ||
    normalizedValue === "rgba(0, 0, 0, 0)" ||
    normalizedValue === "rgba(0 0 0 / 0)"
  ) {
    return null;
  }

  return value?.trim() ?? null;
}

function resolveBrowserChromeSurface(): HTMLElement {
  return (
    document.querySelector<HTMLElement>("main[data-slot='sidebar-inset']") ??
    document.querySelector<HTMLElement>("[data-slot='sidebar-inner']") ??
    document.body
  );
}

export function syncBrowserChromeTheme() {
  if (typeof document === "undefined" || typeof getComputedStyle === "undefined") return;
  const rootStyles = getComputedStyle(document.documentElement);
  const themeChromeColor = document.documentElement.dataset.themeId
    ? normalizeThemeColor(rootStyles.getPropertyValue("--app-chrome-background"))
    : null;
  const surfaceColor = normalizeThemeColor(
    getComputedStyle(resolveBrowserChromeSurface()).backgroundColor,
  );
  const fallbackColor = normalizeThemeColor(getComputedStyle(document.body).backgroundColor);
  const backgroundColor = themeChromeColor ?? surfaceColor ?? fallbackColor;
  if (!backgroundColor) return;

  document.documentElement.style.backgroundColor = backgroundColor;
  document.body.style.backgroundColor = backgroundColor;
  const themeColorMetas = document.querySelectorAll<HTMLMetaElement>(
    `meta[name="${THEME_COLOR_META_NAME}"]`,
  );
  if (themeColorMetas.length === 0) {
    ensureThemeColorMetaTag().setAttribute("content", backgroundColor);
    return;
  }
  for (const element of themeColorMetas) {
    element.setAttribute("content", backgroundColor);
  }
}

function applyTheme(snapshot: ThemeSnapshot, { suppressTransitions = false } = {}) {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const { theme, resolvedTheme } = snapshot;
  if (lastAppliedTheme === snapshot) {
    syncDesktopTheme(theme);
    return;
  }

  if (suppressTransitions) {
    document.documentElement.classList.add("no-transitions");
  }
  applyThemePalette(theme, resolvedTheme);
  document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
  lastAppliedTheme = snapshot;
  syncBrowserChromeTheme();
  syncDesktopTheme(theme);
  if (suppressTransitions) {
    // Force a reflow so the no-transitions class takes effect before removal
    void document.documentElement.offsetHeight;
    requestAnimationFrame(() => {
      document.documentElement.classList.remove("no-transitions");
    });
  }
}

async function syncDesktopThemePreference(
  bridge: DesktopThemeBridge,
  theme: ThemeChoice,
): Promise<void> {
  try {
    await bridge.setTheme(desktopThemeOf(theme));
  } catch (cause) {
    throw new DesktopThemeSyncError({ theme, cause });
  }
}

function desktopThemeOf(theme: ThemeChoice): "light" | "dark" | "system" {
  return theme === "system" ? theme : resolveThemeAppearance(theme, false);
}

function syncDesktopTheme(theme: ThemeChoice) {
  const bridge = window.desktopBridge;
  const desktopTheme = desktopThemeOf(theme);
  if (!bridge || typeof bridge.setTheme !== "function" || lastDesktopTheme === desktopTheme) {
    return;
  }

  lastDesktopTheme = desktopTheme;
  void syncDesktopThemePreference(bridge, theme).catch((cause: unknown) => {
    const error = isDesktopThemeSyncError(cause)
      ? cause
      : new DesktopThemeSyncError({ theme, cause });
    console.error(error.message, {
      theme: error.theme,
      ...safeErrorLogAttributes(error),
    });
    if (lastDesktopTheme === desktopTheme) {
      lastDesktopTheme = null;
    }
  });
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  let failed = false;
  const initial = readSnapshot({
    onReadFailure: () => {
      failed = true;
    },
  });
  applyTheme(initial);
  // Missing preferences are valid. Only retry a failed startup read, once.
  if (failed) {
    requestAnimationFrame(() => {
      if (lastSnapshot !== initial) return;
      const recovered = readSnapshot();
      if (recovered === initial) return;
      applyTheme(recovered);
      emitChange();
    });
  }
}

function getSnapshot(): ThemeSnapshot {
  if (typeof window === "undefined") return DEFAULT_THEME_SNAPSHOT;
  return lastSnapshot ?? readSnapshot();
}

// Paint and notify subscribers from the same storage read.
function readSnapshot({
  onReadFailure,
  theme = getStored(onReadFailure),
}: { onReadFailure?: () => void; theme?: ThemeChoice } = {}): ThemeSnapshot {
  const resolvedTheme = resolveThemeAppearance(theme, getSystemDark());
  if (lastSnapshot?.theme !== theme || lastSnapshot.resolvedTheme !== resolvedTheme) {
    lastSnapshot = { theme, resolvedTheme };
  }
  return lastSnapshot;
}

function getServerSnapshot() {
  return DEFAULT_THEME_SNAPSHOT;
}

function handleSystemAppearanceChange() {
  applyTheme(readSnapshot(), { suppressTransitions: true });
  emitChange();
}

function handleStorageChange(e: StorageEvent) {
  if (e.key !== STORAGE_KEY && e.key !== MODE_STORAGE_KEY && e.key !== null) return;
  applyTheme(readSnapshot(), { suppressTransitions: true });
  emitChange();
}

let removeWindowListeners: (() => void) | null = null;

function subscribe(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  listeners.push(listener);

  if (!removeWindowListeners) {
    const mq = typeof window.matchMedia === "function" ? window.matchMedia(MEDIA_QUERY) : null;
    mq?.addEventListener("change", handleSystemAppearanceChange);
    window.addEventListener("storage", handleStorageChange);
    removeWindowListeners = () => {
      mq?.removeEventListener("change", handleSystemAppearanceChange);
      window.removeEventListener("storage", handleStorageChange);
    };
    // Changes made while nothing listened (e.g. since first paint) fired no event.
    const previous = lastSnapshot;
    const next = readSnapshot();
    applyTheme(next, { suppressTransitions: true });
    if (next !== previous) emitChange();
  }

  return () => {
    listeners = listeners.filter((l) => l !== listener);
    if (listeners.length === 0) {
      removeWindowListeners?.();
      removeWindowListeners = null;
    }
  };
}

/** For shortcuts and other handlers outside React that read the theme at event time. */
export function getThemeSnapshot(): ThemeSnapshot {
  return getSnapshot();
}

/** For code outside React (worker pools) that follows the rendered appearance. */
export function subscribeRenderedAppearance(listener: () => void): () => void {
  return subscribe(listener);
}

export function getRenderedAppearance(): ThemeAppearance {
  return getSnapshot().resolvedTheme;
}

export function useRenderedAppearance() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot).resolvedTheme;
}

export function setTheme(next: ThemeChoice): boolean {
  if (typeof window === "undefined") return false;
  try {
    writeThemePreference(next);
  } catch (cause) {
    const error = isThemeStorageError(cause)
      ? cause
      : new ThemeStorageError({
          operation: "write",
          storageKey: STORAGE_KEY,
          theme: next,
          cause,
        });
    console.error(error.message, {
      operation: error.operation,
      storageKey: error.storageKey,
      theme: next,
      ...safeErrorLogAttributes(error),
    });
    return false;
  }
  applyTheme(readSnapshot({ theme: next }), { suppressTransitions: true });
  emitChange();
  return true;
}

export function refreshTheme(): void {
  if (typeof window === "undefined") return;
  lastAppliedTheme = null;
  applyTheme(readSnapshot(), { suppressTransitions: true });
  emitChange();
}

export function useTheme() {
  const { theme, resolvedTheme } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { theme, setTheme, resolvedTheme } as const;
}
