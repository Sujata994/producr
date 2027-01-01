import {
  PAX_LINES,
  paxDrawing,
  resolvePaxState,
  selectPaxActivity,
  selectPaxOutcome,
  type PaxDrawing,
  type PaxState,
} from "@t3tools/client-runtime/state/pax";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useMessages } from "gt-react-native";
import { Image } from "expo-image";
import { View } from "react-native";

import { useAppearancePreferences } from "../features/settings/appearance/AppearancePreferencesProvider";
import { useThreadStructureValue } from "../state/use-thread-detail";
import { AppText as Text } from "./ui/AppText";

// Metro bundles only literal paths.
const DRAWINGS: Readonly<Record<"light" | "dark", Readonly<Record<PaxDrawing, number>>>> = {
  light: {
    ready: require("../../assets/pax/light/ready.png"),
    listening: require("../../assets/pax/light/listening.png"),
    planning: require("../../assets/pax/light/planning.png"),
    building: require("../../assets/pax/light/building.png"),
    parallel: require("../../assets/pax/light/parallel.png"),
    checking: require("../../assets/pax/light/checking.png"),
    "needs-you": require("../../assets/pax/light/needs-you.png"),
    done: require("../../assets/pax/light/done.png"),
    stuck: require("../../assets/pax/light/stuck.png"),
    paused: require("../../assets/pax/light/paused.png"),
    app: require("../../assets/pax/light/app.png"),
    document: require("../../assets/pax/light/document.png"),
    report: require("../../assets/pax/light/report.png"),
    presentation: require("../../assets/pax/light/presentation.png"),
    image: require("../../assets/pax/light/image.png"),
    video: require("../../assets/pax/light/video.png"),
    answer: require("../../assets/pax/light/answer.png"),
  },
  dark: {
    ready: require("../../assets/pax/dark/ready.png"),
    listening: require("../../assets/pax/dark/listening.png"),
    planning: require("../../assets/pax/dark/planning.png"),
    building: require("../../assets/pax/dark/building.png"),
    parallel: require("../../assets/pax/dark/parallel.png"),
    checking: require("../../assets/pax/dark/checking.png"),
    "needs-you": require("../../assets/pax/dark/needs-you.png"),
    done: require("../../assets/pax/dark/done.png"),
    stuck: require("../../assets/pax/dark/stuck.png"),
    paused: require("../../assets/pax/dark/paused.png"),
    app: require("../../assets/pax/dark/app.png"),
    document: require("../../assets/pax/dark/document.png"),
    report: require("../../assets/pax/dark/report.png"),
    presentation: require("../../assets/pax/dark/presentation.png"),
    image: require("../../assets/pax/dark/image.png"),
    video: require("../../assets/pax/dark/video.png"),
    answer: require("../../assets/pax/dark/answer.png"),
  },
};

/** Pax, the mascot. Decorative: whatever Pax stands beside says the same in words. */
function Pax(props: { readonly state: PaxState; readonly size: number }) {
  const { themeAppearance } = useAppearancePreferences();
  return (
    <Image
      accessible={false}
      source={DRAWINGS[themeAppearance][paxDrawing(props.state)]}
      style={{ width: props.size, height: props.size }}
      contentFit="contain"
    />
  );
}

/** Pax above a blank page, introducing the question under it. */
export function PaxGreeting(props: { readonly state: "ready" | "listening" }) {
  const m = useMessages();
  return (
    <View className="items-center">
      <Pax state={props.state} size={96} />
      <Text className="text-center text-sm text-foreground-muted">{m(PAX_LINES[props.state])}</Text>
    </View>
  );
}

/** Pax at the end of a conversation: what is going on, and what the person can do next. */
export function PaxThreadLine(props: {
  readonly threadRef: ScopedThreadRef | null;
  readonly awaiting: "approval" | "input" | null;
  readonly working: boolean;
}) {
  const m = useMessages();
  const activity = useThreadStructureValue(props.threadRef, selectPaxActivity);
  const outcome = useThreadStructureValue(props.threadRef, selectPaxOutcome);
  const state = resolvePaxState({
    awaiting: props.awaiting,
    working: props.working,
    activity,
    outcome,
  });
  if (state === null) return null;
  return (
    <View className="flex-row items-center gap-2 pb-2">
      <Pax state={state} size={52} />
      <Text className="min-w-0 flex-1 text-sm text-foreground-muted">{m(PAX_LINES[state])}</Text>
    </View>
  );
}
