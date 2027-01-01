import { expect } from "e2e";

import { test, WEB } from "./producr.ts";

test(
  "Device settings are read-only while a project is selected",
  WEB,
  async ({ t3, app, browser, screen }) => {
    await t3.project("demo");
    await t3.open("/settings/appearance");
    await expect(screen.getByRole("switch", "Word wrap")).toBeVisible();

    await screen.getByRole("button", "Project scope: All projects").tap();
    await screen.getByRole("menuitemradio").filter({ hasText: "demo" }).tap();
    await expect(screen.getByRole("button", "Project scope: demo")).toBeVisible();
    await app.screenshot("project-selected");

    // A project cannot override a device preference, so the switch may not offer an edit.
    await expect(browser.locator('[inert] [aria-label="Word wrap"]')).toBeVisible();
  },
);
