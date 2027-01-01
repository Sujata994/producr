/**
 * Off until Producr publishes builds of its own: every release, store, OTA and install address in
 * this repo still serves T3 Code. Point those at Producr (cliRelease.ts, the client runtime's
 * appStore.ts, apps/mobile/app.config.ts, scripts/install.*) before turning this on.
 * Only tests of the update code set it at run time.
 */
export const releases = { available: false };

export const RELEASES_UNAVAILABLE_MESSAGE =
  "Producr has no downloads of its own yet, so updates are turned off.";
