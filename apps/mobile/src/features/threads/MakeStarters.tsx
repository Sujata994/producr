import { MAKE_STARTERS, readMakeStarter } from "@t3tools/client-runtime/state/make-starters";
import { useMessages } from "gt-react-native";
import { Pressable, View } from "react-native";

import { AppText as Text } from "../../components/ui/AppText";
import { cn } from "../../lib/cn";

/** Common things to make. Picking one starts the prompt; anything typed by hand puts them away. */
export function MakeStarters(props: {
  readonly prompt: string;
  readonly disabled: boolean;
  readonly onPick: (prompt: string) => void;
}) {
  const m = useMessages();
  const active = readMakeStarter(props.prompt, m);
  if (active === undefined) return null;
  return (
    <View className="flex-row flex-wrap justify-center gap-2" testID="make-starters">
      {MAKE_STARTERS.map((starter) => {
        const selected = active === starter.id;
        return (
          <Pressable
            key={starter.id}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled: props.disabled }}
            disabled={props.disabled}
            hitSlop={4}
            onPress={() => props.onPick(selected ? "" : `${m(starter.prompt)} `)}
            className={cn(
              "min-h-9 justify-center rounded-lg border px-3.5 active:opacity-70",
              selected ? "border-foreground bg-subtle" : "border-border bg-card",
            )}
          >
            <Text textRole="footnote" className="font-t3-medium text-foreground">
              {m(starter.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
