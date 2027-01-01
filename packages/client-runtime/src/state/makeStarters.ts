import { msg } from "gt-i18n";

/** What people make here, in the order the home screen offers it. Each one starts the prompt. */
export const MAKE_STARTERS = [
  {
    id: "decision",
    label: msg({ context: "a thing to make" })`Decision`,
    prompt: msg("Help me decide"),
  },
  {
    id: "presentation",
    label: msg({ context: "a thing to make" })`Presentation`,
    prompt: msg("Make a presentation about"),
  },
  {
    id: "document",
    label: msg({ context: "a thing to make" })`Document`,
    prompt: msg("Write a document about"),
  },
  {
    id: "image",
    label: msg({ context: "a thing to make" })`Image`,
    prompt: msg("Make an image of"),
  },
  {
    id: "app",
    label: msg({ context: "a thing to make" })`App`,
    prompt: msg("Build an app that"),
  },
  {
    id: "video",
    label: msg({ context: "a thing to make" })`Video`,
    prompt: msg("Make a video about"),
  },
  {
    id: "report",
    label: msg({ context: "a thing to make" })`Report`,
    prompt: msg("Make a report on"),
  },
] as const;

export type MakeStarterId = (typeof MAKE_STARTERS)[number]["id"];

/**
 * Which starter the prompt still is, `null` for a blank prompt, or `undefined` once the person has
 * written something of their own, which a starter must never replace.
 */
export function readMakeStarter(
  prompt: string,
  resolve: (message: string) => string,
): MakeStarterId | null | undefined {
  const text = prompt.trim();
  if (text === "") return null;
  return MAKE_STARTERS.find((starter) => resolve(starter.prompt) === text)?.id;
}
