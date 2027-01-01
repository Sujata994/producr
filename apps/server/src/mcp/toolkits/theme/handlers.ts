import { OrchestratorMcpFailure } from "@t3tools/contracts/orchestratorMcp";
import {
  DEFAULT_STORED_SIDEBAR_ROW_LAYOUT,
  SIDEBAR_ROW_LAYOUT_GUIDE,
  sidebarRowLayoutProblem,
} from "@t3tools/shared/sidebarRowLayout";
import { environmentThemeChoice } from "@t3tools/shared/themePalettes";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as ThreadCommandExecutor from "../../../orchestration-v2/ThreadCommandExecutor.ts";
import * as ServerSettings from "../../../serverSettings.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";
import * as McpToolAccess from "../../McpToolAccess.ts";
import { unavailable } from "../../threadAccess.ts";
import { ThemeToolkit } from "./tools.ts";

export const layer = McpToolAccess.toLayer(ThemeToolkit, {
  t3_theme_read: McpToolAccess.reads(() =>
    Effect.gen(function* () {
      const settingsService = yield* ServerSettings.ServerSettingsService;
      const settings = yield* settingsService.getSettings.pipe(Effect.mapError(unavailable));
      const sidebarRowLayout = settings.defaultSidebarRowLayout;
      return {
        theme: environmentThemeChoice(settings)?.theme ?? null,
        // Written out, so an agent moving one item knows where the others are.
        sidebarRowLayout:
          Object.keys(sidebarRowLayout).length > 0
            ? sidebarRowLayout
            : DEFAULT_STORED_SIDEBAR_ROW_LAYOUT,
        guide: SIDEBAR_ROW_LAYOUT_GUIDE,
      };
    }),
  ),
  t3_theme_set: McpToolAccess.writesEnvironment(({ theme, sidebarRowLayout }, check) =>
    Effect.gen(function* () {
      if (theme === undefined && sidebarRowLayout === undefined) {
        return yield* new OrchestratorMcpFailure({
          code: "invalid_request",
          message: "Give `theme`, `sidebarRowLayout`, or both.",
        });
      }
      const layoutProblem =
        sidebarRowLayout === undefined ? null : sidebarRowLayoutProblem(sidebarRowLayout);
      if (layoutProblem !== null) {
        return yield* new OrchestratorMcpFailure({
          code: "invalid_request",
          message: `\`sidebarRowLayout\` was not set: ${layoutProblem}`,
        });
      }
      const scope = yield* McpInvocationContext.McpInvocationContext;
      const executor = yield* ThreadCommandExecutor.ThreadCommandExecutor;
      const settings = yield* ServerSettings.ServerSettingsService;
      const set = Effect.gen(function* () {
        // The turn may have ended, or the thread's modes changed, while this waited for the lock.
        yield* check;
        // The set time makes clients apply a choice again when its value did not change.
        const setAt = DateTime.formatIso(yield* DateTime.now);
        yield* settings
          .updateSettings({
            ...(theme === undefined
              ? {}
              : theme === "cardboard"
                ? { defaultTheme: theme, defaultThemeSetAt: setAt }
                : { defaultAppearance: theme, defaultAppearanceSetAt: setAt }),
            ...(sidebarRowLayout === undefined
              ? {}
              : {
                  defaultSidebarRowLayout: sidebarRowLayout,
                  defaultSidebarRowLayoutSetAt: setAt,
                }),
          })
          .pipe(Effect.mapError(unavailable));
        return {
          ...(theme === undefined ? {} : { theme }),
          ...(sidebarRowLayout === undefined ? {} : { sidebarRowLayout }),
        };
      });
      return yield* scope.thread === undefined
        ? set
        : executor.withLock(scope.thread.threadId, set);
    }),
  ),
});
