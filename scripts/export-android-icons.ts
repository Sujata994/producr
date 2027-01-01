#!/usr/bin/env node

// Android masks a 72dp safe area inside 108dp; solid backgrounds and a separate foreground avoid double silhouettes/cropping.

import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import sharp from "sharp";

const ADAPTIVE_CANVAS = 432;
const NOTIFICATION_CANVAS = 96;
const SVG_DENSITY = 600;
const OUTPUT_DIRECTORY = "apps/mobile/assets";
// The box inside the 128-unit app icon canvas.
const BOX_VIEW_BOX = "23.5 23.5 81 81";

const ICONS = [
  {
    name: "android-icon-foreground.png",
    source: "app-icon.icon/Assets/box.svg",
    canvas: ADAPTIVE_CANVAS,
    art: 184,
  },
  { name: "android-icon-mark.png", source: "mark.svg", canvas: ADAPTIVE_CANVAS, art: 184 },
  {
    name: "android-notification-icon.png",
    source: "mark.svg",
    canvas: NOTIFICATION_CANVAS,
    art: 72,
  },
] as const;

export class AndroidIconRenderError extends Schema.TaggedError<AndroidIconRenderError>()(
  "AndroidIconRenderError",
  { layer: Schema.String, cause: Schema.Defect() },
) {}

const exportAndroidIcons = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const repositoryRoot = path.resolve(import.meta.dirname, "..");
  for (const { name, source, canvas, art } of ICONS) {
    const svg = yield* fs.readFileString(path.join(repositoryRoot, "assets/prod", source));
    const inset = (canvas - art) / 2;
    const contents = yield* Effect.tryPromise({
      try: () =>
        sharp(Buffer.from(svg.replace('viewBox="0 0 128 128"', `viewBox="${BOX_VIEW_BOX}"`)), {
          density: SVG_DENSITY,
        })
          .resize(art, art)
          .extend({ top: inset, bottom: inset, left: inset, right: inset, background: "#0000" })
          .png()
          .toBuffer(),
      catch: (cause) => new AndroidIconRenderError({ layer: name, cause }),
    });
    yield* fs.writeFile(path.join(repositoryRoot, OUTPUT_DIRECTORY, name), contents);
    yield* Console.log(`wrote ${OUTPUT_DIRECTORY}/${name}`);
  }
});

if (import.meta.main) {
  exportAndroidIcons.pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain);
}
