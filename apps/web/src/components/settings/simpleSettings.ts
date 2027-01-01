import { msg, type Msg } from "gt-react";
import { useAdvancedTools } from "../../state/advancedTools";
import { useEnvironments, usePrimaryEnvironmentId } from "../../state/environments";
import type { SettingsPath, SettingsSearchItem } from "./settingsSearch";

/** The settings a maker sees while Advanced tools is off. Saved values of hidden rows still apply. */

export const SIMPLE_SETTINGS_PATHS: ReadonlyArray<SettingsPath> = [
  "/settings/general",
  "/settings/appearance",
  "/settings/providers",
  "/settings/tools",
  "/settings/scheduled-tasks",
  "/settings/projects",
  "/settings/about",
];

/** Pages reached from a link at the end of another page instead of from the sidebar. */
const SIMPLE_SETTINGS_PARENTS: Partial<Record<SettingsPath, SettingsPath>> = {
  "/settings/chat": "/settings/general",
  "/settings/voice": "/settings/general",
  "/settings/snap-shot": "/settings/general",
  "/settings/keybindings": "/settings/general",
  "/settings/threads": "/settings/providers",
  "/settings/source-control": "/settings/tools",
  "/settings/connections": "/settings/tools",
  "/settings/archived": "/settings/projects",
};

export const SIMPLE_SETTINGS_LABELS: Partial<Record<SettingsPath, string | Msg>> = {
  "/settings/providers": msg("Agents"),
  "/settings/tools": msg("Connections"),
  "/settings/scheduled-tasks": msg("Schedules"),
  "/settings/threads": msg("New threads"),
  "/settings/source-control": msg("Code hosts & issues"),
  "/settings/keybindings": msg("Shortcuts"),
};

const ADVANCED_SETTING_IDS: ReadonlySet<string> = new Set([
  // General
  "project-grouping",
  "working-shelf",
  "boring-sidebar",
  "boring-sidebar-multiline",
  "host-request-notifications",
  "unpin-confirmation",
  "terminal-close-confirmation",
  // Appearance
  "html-preview-width",
  "sidebar-row-layout",
  "effort-display",
  "math-rendering",
  "environment-identification",
  "terminal-font",
  "separate-fonts",
  "font-smoothing",
  "composer-context",
  "shared-panel-width",
  // Chat
  "skills-in-slash-menu",
  "side-thread-open-target",
  "file-link-open-target",
  // Agents
  "provider-health-check-interval",
  "compact-idle-threads",
  "provider-launch",
  "text-generators",
  "ghq-clone-layout",
  "new-threads",
  "snooze",
  "snooze-options",
  "snooze-limited-threads",
  "auto-settle",
  "auto-settle-merged-threads",
  "auto-settle-inactive-threads",
  "days-before-auto-settle",
  "keep-threads-with-pull-requests",
  "text-generation",
  "text-generation-model",
  "prompt-suggestions",
  "thread-title-instructions",
  "response-streaming",
  // Code hosts
  "source-control-writing-style",
  "source-control-writer-model",
  "follow-change-request-templates",
  "review-guide-model",
  "review-guide-instructions",
  // Voice
  "read-aloud",
  "dictation-shortcut-mode",
  "speech-translate-to-english",
  "speech-dictionary",
  "speech-project-dictionary",
  "speech-cleanup-instructions",
  "speech-post-processing",
  "speech-post-processing-model",
  "speech-correction-word",
  "speech-silence-filtering",
  "remove-filler-words",
  "voice-raw-audio",
  "speech-models",
  "speech-hardware",
  "speech-streaming",
  "transcription-test",
  // SnapShots
  "snap-shot-accessibility",
  "snap-shot-sound",
  "snap-shot-flash",
  "snap-shot-animations",
  // About and projects
  "cli-command",
  "project-actions",
]);

/** Whether a settings row or section shows. One without an id always does. */
export function useSettingVisible(id: string | undefined): boolean {
  const advancedTools = useAdvancedTools();
  return advancedTools || id === undefined || !ADVANCED_SETTING_IDS.has(id);
}

/** The pages to link at the end of `pathname`. */
export function simpleSettingsChildren(
  pathname: string,
  hasOtherComputers: boolean,
): ReadonlyArray<SettingsPath> {
  return (Object.keys(SIMPLE_SETTINGS_PARENTS) as SettingsPath[]).filter(
    (path) =>
      SIMPLE_SETTINGS_PARENTS[path] === pathname &&
      (path !== "/settings/connections" || hasOtherComputers),
  );
}

export function simpleSettingsParent(pathname: string): SettingsPath | undefined {
  return SIMPLE_SETTINGS_PARENTS[pathname as SettingsPath];
}

/** A connected computer keeps its page. The hosted app has no other way to manage one. */
export function useHasOtherComputers(): boolean {
  const { environments } = useEnvironments();
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  return environments.some((environment) => environment.environmentId !== primaryEnvironmentId);
}

export function isSimpleSettingsSearchItem(
  item: SettingsSearchItem,
  hasOtherComputers: boolean,
): boolean {
  if (item.keybindingCommand !== undefined || ADVANCED_SETTING_IDS.has(item.id)) return false;
  return (
    SIMPLE_SETTINGS_PATHS.includes(item.to) ||
    (SIMPLE_SETTINGS_PARENTS[item.to] !== undefined &&
      (item.to !== "/settings/connections" || hasOtherComputers))
  );
}
