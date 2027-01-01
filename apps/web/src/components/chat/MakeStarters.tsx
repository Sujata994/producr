import {
  MAKE_STARTERS,
  readMakeStarter,
  type MakeStarterId,
} from "@t3tools/client-runtime/state/make-starters";
import { useGT, useMessages } from "gt-react";
import {
  AppWindowIcon,
  ChartColumnIcon,
  ClapperboardIcon,
  FileTextIcon,
  ImageIcon,
  PresentationIcon,
  SplitIcon,
  type LucideIcon,
} from "lucide-react";

import { useComposerDraftStore, type DraftId } from "~/composerDraftStore";
import { cn } from "~/lib/utils";

const ICONS: Readonly<Record<MakeStarterId, LucideIcon>> = {
  decision: SplitIcon,
  presentation: PresentationIcon,
  document: FileTextIcon,
  image: ImageIcon,
  app: AppWindowIcon,
  video: ClapperboardIcon,
  report: ChartColumnIcon,
};

/** Common things to make. Picking one starts the prompt; anything typed by hand puts them away. */
export function MakeStarters({
  draftId,
  onPicked,
}: {
  readonly draftId: DraftId;
  readonly onPicked: () => void;
}) {
  const gt = useGT();
  const m = useMessages();
  const active = useComposerDraftStore((store) =>
    readMakeStarter(store.getComposerDraft(draftId)?.prompt ?? "", m),
  );
  const written = active === undefined;
  return (
    <div
      role="group"
      aria-label={gt`Start with`}
      inert={written}
      // Keeps its room while typing, so the heading above does not jump.
      className={cn(
        "pointer-events-auto mt-5 flex w-full gap-2 overflow-x-auto px-px pb-px transition-opacity [scrollbar-width:none] motion-reduce:transition-none [@media(max-height:34rem)]:hidden",
        written && "opacity-0",
      )}
    >
      {MAKE_STARTERS.map((starter) => {
        const Icon = ICONS[starter.id];
        return (
          <button
            key={starter.id}
            type="button"
            aria-pressed={active === starter.id}
            onClick={() => {
              const store = useComposerDraftStore.getState();
              // Read again: a keystroke can land between the last render and this click.
              const current = readMakeStarter(store.getComposerDraft(draftId)?.prompt ?? "", m);
              if (current === undefined) return;
              store.setPrompt(draftId, current === starter.id ? "" : `${m(starter.prompt)} `);
              onPicked();
            }}
            className="flex h-16 min-w-22 flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-1 text-xs font-medium text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-pressed:border-foreground/70 aria-pressed:bg-accent"
          >
            <Icon aria-hidden className="size-4 text-icon-muted" />
            {m(starter.label)}
          </button>
        );
      })}
    </div>
  );
}
