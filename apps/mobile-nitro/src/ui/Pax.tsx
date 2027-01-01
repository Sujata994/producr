import { useAtomValue } from "@effect/atom-react";
import {
  PAX_LINES,
  paxDrawing,
  resolvePaxState,
  selectPaxActivity,
  selectPaxOutcome,
  type PaxDrawing,
  type PaxState,
} from "@t3tools/client-runtime/state/pax";
import { resolveThreadRequest } from "@t3tools/client-runtime/state/thread-status";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { Image, Text, View } from "nitro-ui-renderer";

import darkAnswer from "../../../mobile/assets/pax/dark/answer.png";
import darkApp from "../../../mobile/assets/pax/dark/app.png";
import darkBuilding from "../../../mobile/assets/pax/dark/building.png";
import darkChecking from "../../../mobile/assets/pax/dark/checking.png";
import darkDocument from "../../../mobile/assets/pax/dark/document.png";
import darkDone from "../../../mobile/assets/pax/dark/done.png";
import darkImage from "../../../mobile/assets/pax/dark/image.png";
import darkListening from "../../../mobile/assets/pax/dark/listening.png";
import darkNeedsYou from "../../../mobile/assets/pax/dark/needs-you.png";
import darkParallel from "../../../mobile/assets/pax/dark/parallel.png";
import darkPaused from "../../../mobile/assets/pax/dark/paused.png";
import darkPlanning from "../../../mobile/assets/pax/dark/planning.png";
import darkPresentation from "../../../mobile/assets/pax/dark/presentation.png";
import darkReady from "../../../mobile/assets/pax/dark/ready.png";
import darkReport from "../../../mobile/assets/pax/dark/report.png";
import darkStuck from "../../../mobile/assets/pax/dark/stuck.png";
import darkVideo from "../../../mobile/assets/pax/dark/video.png";
import lightAnswer from "../../../mobile/assets/pax/light/answer.png";
import lightApp from "../../../mobile/assets/pax/light/app.png";
import lightBuilding from "../../../mobile/assets/pax/light/building.png";
import lightChecking from "../../../mobile/assets/pax/light/checking.png";
import lightDocument from "../../../mobile/assets/pax/light/document.png";
import lightDone from "../../../mobile/assets/pax/light/done.png";
import lightImage from "../../../mobile/assets/pax/light/image.png";
import lightListening from "../../../mobile/assets/pax/light/listening.png";
import lightNeedsYou from "../../../mobile/assets/pax/light/needs-you.png";
import lightParallel from "../../../mobile/assets/pax/light/parallel.png";
import lightPaused from "../../../mobile/assets/pax/light/paused.png";
import lightPlanning from "../../../mobile/assets/pax/light/planning.png";
import lightPresentation from "../../../mobile/assets/pax/light/presentation.png";
import lightReady from "../../../mobile/assets/pax/light/ready.png";
import lightReport from "../../../mobile/assets/pax/light/report.png";
import lightStuck from "../../../mobile/assets/pax/light/stuck.png";
import lightVideo from "../../../mobile/assets/pax/light/video.png";
import { useMessages } from "../i18n/messages.ts";
import { environmentThreadDetails, environmentThreadShells } from "../state/threads.ts";
import { useTheme } from "./theme.ts";

type Drawing = typeof lightReady;
const DRAWINGS: Readonly<Record<"light" | "dark", Readonly<Record<PaxDrawing, Drawing>>>> = {
  light: {
    ready: lightReady,
    listening: lightListening,
    planning: lightPlanning,
    building: lightBuilding,
    parallel: lightParallel,
    checking: lightChecking,
    "needs-you": lightNeedsYou,
    done: lightDone,
    stuck: lightStuck,
    paused: lightPaused,
    app: lightApp,
    document: lightDocument,
    report: lightReport,
    presentation: lightPresentation,
    image: lightImage,
    video: lightVideo,
    answer: lightAnswer,
  },
  dark: {
    ready: darkReady,
    listening: darkListening,
    planning: darkPlanning,
    building: darkBuilding,
    parallel: darkParallel,
    checking: darkChecking,
    "needs-you": darkNeedsYou,
    done: darkDone,
    stuck: darkStuck,
    paused: darkPaused,
    app: darkApp,
    document: darkDocument,
    report: darkReport,
    presentation: darkPresentation,
    image: darkImage,
    video: darkVideo,
    answer: darkAnswer,
  },
};

const ROW_LAYOUT = {
  flexDirection: "row",
  alignItems: "center",
  gap: 8,
  paddingLeft: 16,
  paddingRight: 16,
  paddingBottom: 8,
} as const;

/** Pax, the mascot. Decorative: whatever Pax stands beside says the same in words. */
function Pax(props: { readonly state: PaxState; readonly size: number }) {
  const theme = useTheme();
  return (
    <Image
      image={DRAWINGS[theme.appearance][paxDrawing(props.state)]}
      resizeMode="contain"
      layout={{ width: props.size, height: props.size }}
    />
  );
}

/** Pax above a blank page, introducing the question under it. */
export function PaxGreeting(props: { readonly state: "ready" | "listening" }) {
  const theme = useTheme();
  const m = useMessages();
  return (
    <View layout={{ alignItems: "center" }}>
      <Pax state={props.state} size={96} />
      <Text fontSize={14} color={theme.muted}>
        {m(PAX_LINES[props.state])}
      </Text>
    </View>
  );
}

/** Pax at the end of a conversation: what is going on, and what the person can do next. */
export function PaxThreadLine(props: {
  readonly threadRef: ScopedThreadRef;
  readonly working: boolean;
}) {
  const { threadRef, working } = props;
  const theme = useTheme();
  const m = useMessages();
  const request = useAtomValue(environmentThreadShells.threadShellAtom(threadRef), (shell) =>
    shell === null ? null : resolveThreadRequest(shell),
  );
  const activity = useAtomValue(
    environmentThreadDetails.structureValueAtom(threadRef, selectPaxActivity),
  );
  const outcome = useAtomValue(
    environmentThreadDetails.structureValueAtom(threadRef, selectPaxOutcome),
  );
  const awaiting =
    request === "approval"
      ? "approval"
      : request === "input" || request === "action"
        ? "input"
        : null;
  const state = resolvePaxState({ awaiting, working, activity, outcome });
  if (state === null) return null;
  return (
    <View layout={ROW_LAYOUT}>
      <Pax state={state} size={52} />
      <Text fontSize={14} color={theme.muted} numberOfLines={0} layout={{ flex: 1 }}>
        {m(PAX_LINES[state])}
      </Text>
    </View>
  );
}
