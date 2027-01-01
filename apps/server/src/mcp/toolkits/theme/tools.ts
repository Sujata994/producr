import { OrchestratorMcpFailure } from "@t3tools/contracts/orchestratorMcp";
import { THEME_CHOICES } from "@t3tools/shared/themePalettes";
import * as Schema from "effect/Schema";
import * as Tool from "effect/ai/Tool";
import * as Toolkit from "effect/ai/Toolkit";
import * as McpInvocationContext from "../../McpInvocationContext.ts";
import * as ThreadCommandExecutor from "../../../orchestration-v2/ThreadCommandExecutor.ts";
import * as ThreadManagementService from "../../../orchestration-v2/ThreadManagementService.ts";
import * as ServerSettings from "../../../serverSettings.ts";

const Theme = Schema.Literals(THEME_CHOICES);
const SidebarRowLayout = Schema.Record(Schema.String, Schema.Array(Schema.String));

const shared = {
  failure: OrchestratorMcpFailure,
  failureMode: "return" as const,
  dependencies: [
    McpInvocationContext.McpInvocationContext,
    ThreadManagementService.ThreadManagementService,
    ServerSettings.ServerSettingsService,
    ThreadCommandExecutor.ThreadCommandExecutor,
  ],
};

const ThemeReadTool = Tool.make("t3_theme_read", {
  ...shared,
  description:
    "Read the theme and sidebar row layout last set here for Producr itself, and the guide to row items. Call before setting `sidebarRowLayout` with `t3_theme_set`.",
  parameters: Tool.EmptyParams,
  success: Schema.Struct({
    theme: Schema.NullOr(Theme).annotate({
      description: "null when none was set here; each device then uses its own choice.",
    }),
    sidebarRowLayout: SidebarRowLayout,
    guide: Schema.String,
  }),
})
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Destructive, false);

const ThemeSetTool = Tool.make("t3_theme_set", {
  ...shared,
  description:
    "Change how Producr itself looks, only when the user asks. `theme` is system, light, dark, or cardboard (a warm cardboard box look, shown as Pax); there are no other themes or custom colors. It switches this server's web app and this machine's desktop app, not phones or remote desktop apps. `sidebarRowLayout` arranges thread rows in the sidebar and mobile list; see `t3_theme_read`'s guide. Live full-access or default caller thread only.",
  parameters: Schema.Struct({
    theme: Schema.optionalKey(Theme),
    sidebarRowLayout: Schema.optionalKey(SidebarRowLayout),
  }),
  success: Schema.Struct({
    theme: Schema.optionalKey(Theme),
    sidebarRowLayout: Schema.optionalKey(SidebarRowLayout),
  }),
}).annotate(Tool.Destructive, true);

export const ThemeToolkit = Toolkit.make(ThemeReadTool, ThemeSetTool);
