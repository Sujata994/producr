import { useAtomValue } from "@effect/atom-react";
import { MAKE_STARTERS, readMakeStarter } from "@t3tools/client-runtime/state/make-starters";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { Text, View } from "nitro-ui-renderer";

import { useMessages } from "../../i18n/messages.ts";
import { composerDraftsAtom, readComposerDraft } from "../../state/composerDrafts.ts";
import { Pressable } from "../../ui/Pressable.tsx";
import { useTheme } from "../../ui/theme.ts";
import { queueComposerDraft } from "../thread/Composer.tsx";

/** Common things to make. Picking one starts the prompt; anything typed by hand puts them away. */
export function MakeStarters(props: { readonly threadRef: ScopedThreadRef }) {
  const { threadRef } = props;
  const theme = useTheme();
  const m = useMessages();
  const draftKey = `${threadRef.environmentId}:${threadRef.threadId}`;
  const active = useAtomValue(composerDraftsAtom, (drafts) =>
    readMakeStarter(drafts[draftKey]?.text ?? "", m),
  );
  if (active === undefined) return null;
  return (
    <View layout={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
      {MAKE_STARTERS.map((starter) => {
        const selected = active === starter.id;
        return (
          <Pressable
            key={starter.id}
            onPress={() => {
              if (readMakeStarter(readComposerDraft(draftKey).text, m) === undefined) return;
              queueComposerDraft(threadRef, selected ? "" : `${m(starter.prompt)} `);
            }}
            layout={{
              height: 36,
              justifyContent: "center",
              paddingLeft: 14,
              paddingRight: 14,
              borderWidth: 1,
            }}
            style={{
              background: theme.glassFallback,
              borderColor: selected ? theme.foreground : theme.inputBorder,
              cornerRadius: 10,
            }}
          >
            <Text fontSize={14} fontWeight="medium" color={theme.foreground} numberOfLines={1}>
              {m(starter.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
