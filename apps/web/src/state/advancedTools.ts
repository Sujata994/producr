import { useAtomValue } from "@effect/atom-react";
import * as Atom from "effect/reactivity/Atom";

/** The client setting, mirrored so atoms can read it. Only `useSettings` writes it. */
export const advancedToolsAtom = Atom.make(false).pipe(
  Atom.keepAlive,
  Atom.withLabel("web-advanced-tools"),
);

export function useAdvancedTools(): boolean {
  return useAtomValue(advancedToolsAtom);
}
