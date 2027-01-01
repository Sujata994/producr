import { ProjectIconColor } from "@t3tools/contracts/project";
import { PROJECT_ICON_COLORS } from "@t3tools/shared/mobileTheme";

import { msg } from "gt-i18n";

export { canBecomeHexColor, shortHexColor, typedHexColor } from "./hexColor.ts";

const COLOR_LABELS = {
  gray: msg({ context: "colour name, project icon colour" })`Gray`,
  red: msg({ context: "colour name, project icon colour" })`Red`,
  orange: msg({ context: "colour name, project icon colour" })`Orange`,
  amber: msg({ context: "colour name, project icon colour" })`Amber`,
  yellow: msg({ context: "colour name, project icon colour" })`Yellow`,
  lime: msg({ context: "colour name, project icon colour" })`Lime`,
  green: msg({ context: "colour name, project icon colour" })`Green`,
  emerald: msg({ context: "colour name, project icon colour" })`Emerald`,
  teal: msg({ context: "colour name, project icon colour" })`Teal`,
  cyan: msg({ context: "colour name, project icon colour" })`Cyan`,
  sky: msg({ context: "colour name, project icon colour" })`Sky`,
  blue: msg({ context: "colour name, project icon colour" })`Blue`,
  indigo: msg({ context: "colour name, project icon colour" })`Indigo`,
  violet: msg({ context: "colour name, project icon colour" })`Violet`,
  purple: msg({ context: "colour name, project icon colour" })`Purple`,
  fuchsia: msg({ context: "colour name, project icon colour" })`Fuchsia`,
  pink: msg({ context: "colour name, project icon colour" })`Pink`,
  rose: msg({ context: "colour name, project icon colour" })`Rose`,
} as const;

const PER_ROW = 6;
const SWATCHES = ProjectIconColor.literals.map((name) => ({
  color: PROJECT_ICON_COLORS[name],
  label: COLOR_LABELS[name],
}));

/** The colors to offer where the system has no color picker. */
export const COLOR_SWATCH_ROWS = Array.from(
  { length: Math.ceil(SWATCHES.length / PER_ROW) },
  (_, row) => SWATCHES.slice(row * PER_ROW, (row + 1) * PER_ROW),
);
