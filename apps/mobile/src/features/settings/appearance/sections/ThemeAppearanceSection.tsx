import type { ReactNode } from "react";
import { msg, useGT, useMessages, type Msg } from "gt-react-native";
import { Platform, Pressable, View } from "react-native";
import { ScopedTheme, ScopedVariables } from "uniwind";

import { CardboardBuddy } from "../../../../components/CardboardBuddy";
import { AppText as Text } from "../../../../components/ui/AppText";
import { cn } from "../../../../lib/cn";
import {
  DEFAULT_MOBILE_THEME_ID,
  type MobileThemeAppearance,
  type MobileThemeId,
  type MobileThemeMode,
} from "../../../../lib/mobileTheme";
import { getMobileUniwindThemeName } from "../../../../lib/mobileThemeRuntime";
import { getMobileThemeRuntimeVariables } from "../../../../lib/mobileThemeVariables";
import { useAppearancePreferences } from "../AppearancePreferencesProvider";
import { ThemePreviewPane } from "../components/ThemePreviewPane";

const PLAIN_MODES = [
  {
    id: "system",
    label: msg({ context: "appearance follows the system" })`System`,
    panes: ["light", "dark"],
  },
  { id: "light", label: msg({ context: "light appearance" })`Light`, panes: ["light"] },
  { id: "dark", label: msg({ context: "dark appearance" })`Dark`, panes: ["dark"] },
] as const satisfies ReadonlyArray<{
  readonly id: MobileThemeMode;
  readonly label: string | Msg;
  readonly panes: ReadonlyArray<MobileThemeAppearance>;
}>;

/** Draws its children in a theme other than the one on screen. */
function InTheme(props: {
  readonly themeId: MobileThemeId;
  readonly appearance: MobileThemeAppearance;
  readonly children: ReactNode;
}) {
  return (
    <ScopedTheme theme={getMobileUniwindThemeName(props.themeId, props.appearance)}>
      <ScopedVariables
        variables={getMobileThemeRuntimeVariables(props.themeId, props.appearance, Platform.OS)}
      >
        {props.children}
      </ScopedVariables>
    </ScopedTheme>
  );
}

function PhoneFrame(props: { readonly children: ReactNode }) {
  return (
    <View className="h-24 w-14 self-center rounded-[16px] border-[1.5px] border-border bg-drawer p-[3px]">
      <View className="flex-1 flex-row overflow-hidden rounded-[11px]">{props.children}</View>
      <View className="absolute bottom-[6px] left-1/2 h-1 w-4 -translate-x-1/2 rounded-full bg-foreground-muted" />
    </View>
  );
}

function ThemeCard(props: {
  readonly children: ReactNode;
  readonly className?: string;
  readonly label: string;
  readonly mode: MobileThemeMode;
}) {
  const gt = useGT();
  const { isReady, setThemeMode, themeMode } = useAppearancePreferences();
  const selected = themeMode === props.mode;
  return (
    <Pressable
      accessibilityLabel={gt`${{ theme: props.label }} theme`}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled: !isReady }}
      className={cn(
        "gap-2 rounded-[24px] p-2 active:scale-[0.97]",
        selected ? "border-2 border-primary bg-subtle" : "border border-border bg-grouped-card",
        props.className,
      )}
      disabled={!isReady}
      onPress={() => setThemeMode(props.mode)}
    >
      {props.children}
      <Text
        className={cn(
          "text-center text-base",
          selected ? "font-t3-bold text-foreground" : "text-foreground-muted",
        )}
      >
        {props.label}
      </Text>
    </Pressable>
  );
}

export function ThemeAppearanceSection() {
  const gt = useGT();
  const m = useMessages();

  return (
    <View className="gap-2">
      <Text className="px-2 text-sm font-t3-medium text-foreground-muted">{gt`Theme`}</Text>
      <View accessibilityRole="radiogroup" className="gap-2">
        <View className="flex-row gap-2">
          {PLAIN_MODES.map((mode) => (
            <ThemeCard
              className="min-w-0 flex-1"
              key={mode.id}
              label={m(mode.label)}
              mode={mode.id}
            >
              <PhoneFrame>
                {mode.panes.map((appearance) => (
                  <InTheme
                    appearance={appearance}
                    key={appearance}
                    themeId={DEFAULT_MOBILE_THEME_ID}
                  >
                    <ThemePreviewPane compact={mode.panes.length > 1} />
                  </InTheme>
                ))}
              </PhoneFrame>
            </ThemeCard>
          ))}
        </View>
        <ThemeCard
          label={gt({ context: "color theme name: Pax, the cardboard box mascot" })`Pax`}
          mode="cardboard"
        >
          <InTheme appearance="light" themeId="cardboard">
            <View className="h-24 items-center justify-center rounded-[16px] bg-drawer">
              <CardboardBuddy width={88} />
            </View>
          </InTheme>
        </ThemeCard>
      </View>
    </View>
  );
}
