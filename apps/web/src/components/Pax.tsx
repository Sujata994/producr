import {
  PAX_LINES,
  paxDrawing,
  resolvePaxState,
  selectPaxActivity,
  selectPaxOutcome,
  type PaxState,
} from "@t3tools/client-runtime/state/pax";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useMessages } from "gt-react";

import { useTheme } from "~/hooks/useTheme";
import { cn } from "~/lib/utils";
import { useThreadStructureValue } from "~/state/entities";

// Each drawing moves for about 12 seconds and then rests, so a long turn costs no repaints.
const drawings = import.meta.glob<string>("../assets/pax/*/*.svg", {
  eager: true,
  import: "default",
  query: "?url&no-inline",
});

/** Pax, the mascot. Decorative: whatever Pax stands beside says the same in words. */
function Pax({ state, className }: { readonly state: PaxState; readonly className?: string }) {
  const { resolvedTheme } = useTheme();
  const src = drawings[`../assets/pax/${resolvedTheme}/${paxDrawing(state)}.svg`];
  // A new element per drawing, or the last one stays up while the next loads.
  return (
    <img
      key={src}
      src={src}
      alt=""
      draggable={false}
      data-pax={state}
      className={cn("pointer-events-none shrink-0 select-none", className)}
    />
  );
}

/** Pax above a blank page. `spoken` adds the greeting where no heading asks the question. */
export function PaxGreeting({
  state,
  spoken = false,
}: {
  readonly state: "ready" | "listening";
  readonly spoken?: boolean;
}) {
  const m = useMessages();
  return (
    <div className="mb-1 flex flex-col items-center text-center [@media(max-height:40rem)]:hidden">
      <Pax state={state} className="size-16" />
      {spoken ? <p className="text-sm text-muted-foreground">{m(PAX_LINES[state])}</p> : null}
    </div>
  );
}

/** Pax at the end of a conversation: what is going on, and what the person can do next. */
export function PaxThreadLine({
  threadRef,
  awaiting,
  working,
}: {
  readonly threadRef: ScopedThreadRef | null;
  readonly awaiting: "approval" | "input" | null;
  readonly working: boolean;
}) {
  const m = useMessages();
  const activity = useThreadStructureValue(threadRef, selectPaxActivity);
  const outcome = useThreadStructureValue(threadRef, selectPaxOutcome);
  const state = resolvePaxState({ awaiting, working, activity, outcome });
  if (state === null) return null;
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-(--chat-content-max-width) items-center gap-2 pb-2 text-sm text-muted-foreground">
      <Pax state={state} className="size-9" />
      <span className="min-w-0">{m(PAX_LINES[state])}</span>
    </div>
  );
}
