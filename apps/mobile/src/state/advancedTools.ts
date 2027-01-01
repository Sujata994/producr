import { useAtomValue } from "@effect/atom-react";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";

import { mobilePreferencesAtom } from "./preferences";

/** Off until someone turns it on in Settings, and while preferences still load. */
export const advancedToolsAtom = Atom.make((get) => {
  const preferences = get(mobilePreferencesAtom);
  return AsyncResult.isSuccess(preferences) && preferences.value.advancedTools === true;
});

export function useAdvancedTools(): boolean {
  return useAtomValue(advancedToolsAtom);
}
