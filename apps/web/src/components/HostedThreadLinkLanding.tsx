import { releases } from "@t3tools/shared/releasesAvailable";
import { threadLinkAppPath, threadLinkDeepLink } from "@t3tools/shared/threadLinks";
import { useLocation, useRouter } from "@tanstack/react-router";
import * as Schema from "effect/Schema";
import { T, useGT } from "gt-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { DESKTOP_DOWNLOAD_URL } from "~/branding";
import { useLocalStorage } from "~/hooks/useLocalStorage";
import { isHostedStaticApp } from "~/hostedPairing";
import { useEnvironments } from "~/state/environments";

import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { StandalonePage, StandalonePageHeader } from "./ui/standalone-page";

const OPENER_STORAGE_KEY = "t3code:prompt-link-opener";
const Opener = Schema.NullOr(Schema.Literals(["app", "browser"]));
type Opener = typeof Opener.Type;

// A reload, a tab the browser discarded, and Back all return to the same history entry, while
// following the link again creates a new one. Only the new visit should launch the app.
const launchedStorageKey = (historyEntryKey: string) =>
  `t3code:prompt-link-launched:${historyEntryKey}`;

function wasLaunched(historyEntryKey: string | undefined): boolean {
  if (!historyEntryKey) return false;
  try {
    return sessionStorage.getItem(launchedStorageKey(historyEntryKey)) !== null;
  } catch {
    return false;
  }
}

function markLaunched(historyEntryKey: string | undefined) {
  if (!historyEntryKey) return;
  try {
    sessionStorage.setItem(launchedStorageKey(historyEntryKey), "1");
  } catch {}
}

export function useHostedThreadLinkLanding(enabled: boolean): ReactNode | null {
  const href = useLocation({ select: (location) => location.href });
  const { environments, isReady } = useEnvironments();
  const [opener, setOpener] = useLocalStorage(OPENER_STORAGE_KEY, null, Opener);
  const [continued, setContinued] = useState(false);
  const appPath =
    enabled && isHostedStaticApp()
      ? threadLinkAppPath(new URL(href, window.location.origin).href, window.location.origin)
      : null;
  // Continue here holds until the link leaves the URL: the /threads/ redirect re-encodes it.
  if (appPath === null && continued) setContinued(false);
  if (appPath === null || continued) return null;
  const canContinue = isReady && environments.length > 0;
  if (opener === "browser") {
    if (canContinue) return null;
    if (!isReady) return <></>;
  }
  return (
    <HostedThreadLinkLanding
      appPath={appPath}
      canContinue={canContinue}
      opener={opener}
      onOpenerChange={setOpener}
      onContinue={() => setContinued(true)}
    />
  );
}

function HostedThreadLinkLanding({
  appPath,
  canContinue,
  opener,
  onOpenerChange,
  onContinue,
}: {
  readonly appPath: string;
  readonly canContinue: boolean;
  readonly opener: Opener;
  readonly onOpenerChange: (opener: Opener) => void;
  readonly onContinue: () => void;
}) {
  const gt = useGT();
  const historyEntryKey = useRouter().history.location.state.__TSR_key;
  // Only a choice remembered before this page opened launches the app; remembering it here must not.
  const [openOnLoad] = useState(() => opener === "app" && !wasLaunched(historyEntryKey));
  const [lastChoice, setLastChoice] = useState(opener);
  const [rememberNextChoice, setRememberNextChoice] = useState(false);
  const remember = opener !== null || rememberNextChoice;
  const deepLink = threadLinkDeepLink(appPath);
  const onPhone = /android|iphone|ipad/i.test(navigator.userAgent);
  const autoOpenedRef = useRef(false);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- redirects window.location to the app deep link once when the user chose to always open in the app
  useEffect(() => {
    if (!openOnLoad || autoOpenedRef.current) return;
    autoOpenedRef.current = true;
    markLaunched(historyEntryKey);
    window.location.href = deepLink;
  }, [deepLink, historyEntryKey, openOnLoad]);

  const choose = (choice: "app" | "browser") => {
    setLastChoice(choice);
    if (choice === "app") markLaunched(historyEntryKey);
    if (remember) onOpenerChange(choice);
  };

  return (
    <StandalonePage>
      <StandalonePageHeader
        title={gt`Open this thread`}
        description={gt`It opens in Producr if you're connected to the machine it runs on.`}
      />
      <div className="mt-6 flex flex-wrap gap-2">
        <Button render={<a href={deepLink} />} onClick={() => choose("app")}>
          {onPhone ? gt`Open in app` : gt`Open in desktop app`}
        </Button>
        {canContinue ? (
          <Button
            variant="outline"
            onClick={() => {
              choose("browser");
              onContinue();
            }}
          >
            <T>Continue here</T>
          </Button>
        ) : null}
        {releases.available ? (
          <Button variant="ghost" render={<a href={DESKTOP_DOWNLOAD_URL} />}>
            <T>Get Producr</T>
          </Button>
        ) : null}
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Checkbox
          checked={remember}
          onCheckedChange={(checked) => {
            setRememberNextChoice(checked);
            onOpenerChange(checked ? lastChoice : null);
          }}
        />
        <T>Remember my choice</T>
      </label>
    </StandalonePage>
  );
}
