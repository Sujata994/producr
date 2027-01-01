import type { KeybindingCommand } from "@t3tools/contracts/keybindings";
import type { ProviderDriverKind } from "@t3tools/contracts/providerInstance";
import type { RuntimeMode } from "@t3tools/contracts/providerPolicy";

/** What every client hides until someone turns Advanced tools on. Nothing hidden stops working. */

const ADVANCED_COMMAND_PREFIXES = ["terminal.", "diff.", "editor.", "script."];
const ADVANCED_COMMANDS: ReadonlySet<string> = new Set([
  "composer.workspace",
  "composer.previousWorktree",
  "composer.branch",
]);

export function isAdvancedCommand(command: KeybindingCommand): boolean {
  return (
    ADVANCED_COMMANDS.has(command) ||
    ADVANCED_COMMAND_PREFIXES.some((prefix) => command.startsWith(prefix))
  );
}

/** Agents a new maker is offered by name. The rest wait under Advanced tools until one is set up. */
const ADVANCED_PROVIDER_DRIVERS: ReadonlySet<string> = new Set([
  "cursor",
  "opencode",
  "antigravity",
  "grok",
  "acpRegistry",
]);

export function isAdvancedProviderDriver(driver: ProviderDriverKind): boolean {
  return ADVANCED_PROVIDER_DRIVERS.has(driver);
}

const SIMPLE_RUNTIME_MODES: ReadonlySet<RuntimeMode> = new Set([
  "approval-required",
  "full-access",
]);

/** Ask first or go ahead, plus the mode already in use when it is neither. */
export function offeredRuntimeModes(
  modes: ReadonlyArray<RuntimeMode>,
  current: RuntimeMode,
  advancedTools: boolean,
): ReadonlyArray<RuntimeMode> {
  if (advancedTools) return modes;
  return modes.filter((mode) => SIMPLE_RUNTIME_MODES.has(mode) || mode === current);
}
