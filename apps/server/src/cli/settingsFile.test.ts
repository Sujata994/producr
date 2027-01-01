// oxlint-disable effecttsgo/node-builtin-import -- CLI integration exercises the filesystem boundary.
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, describe, it } from "@effect/vitest";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import { check } from "proper-lockfile";

import { updateSettingsFile } from "./settingsFile.ts";

const windowsHost = HostProcess.Platform.defaultValue() === "win32";

const makeBaseDir = FileSystem.FileSystem.pipe(
  Effect.flatMap((fs) => fs.makeTempDirectoryScoped({ prefix: "t3code-settings-file-" })),
  Effect.provide(NodeServices.layer),
);

const settingsPathFor = (baseDir: string) => NodePath.join(baseDir, "userdata", "settings.json");

const readSettings = (baseDir: string): Record<string, unknown> => {
  const raw = NodeFS.readFileSync(settingsPathFor(baseDir), "utf8");
  return JSON.parse(raw) as Record<string, unknown>;
};

const writeSettings = (baseDir: string, settings: Record<string, unknown>) => {
  NodeFS.mkdirSync(NodePath.dirname(settingsPathFor(baseDir)), { recursive: true });
  NodeFS.writeFileSync(settingsPathFor(baseDir), `${JSON.stringify(settings, null, 2)}\n`);
};

describe("updateSettingsFile", () => {
  it.effect("keeps an update that lands while the new settings are being written", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const baseDir = yield* makeBaseDir;
      writeSettings(baseDir, { existing: true });
      let interrupted = false;
      const racingFs = FileSystem.FileSystem.of({
        ...fs,
        makeTempDirectory: (options) =>
          Effect.suspend(() => {
            if (!interrupted) {
              interrupted = true;
              writeSettings(baseDir, { existing: true, environmentName: "Alpha" });
            }
            return fs.makeTempDirectory(options);
          }),
      });

      yield* updateSettingsFile(settingsPathFor(baseDir), (settings) => ({
        ...settings,
        enableProviderUpdateChecks: false,
      })).pipe(Effect.provideService(FileSystem.FileSystem, racingFs));

      assert.deepEqual(readSettings(baseDir), {
        existing: true,
        environmentName: "Alpha",
        enableProviderUpdateChecks: false,
      });
    }).pipe(Effect.provide(NodeServices.layer)),
  );

  it.effect("holds one lock through the rename for every path to the same settings file", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const baseDir = yield* makeBaseDir;
      writeSettings(baseDir, { existing: true });
      const settingsPath = settingsPathFor(baseDir);
      const lockfilePath = NodePath.join(baseDir, "userdata", ".settings.json.lock");
      const linkedDir = NodePath.join(baseDir, "linked");
      NodeFS.symlinkSync(
        NodePath.dirname(settingsPath),
        linkedDir,
        windowsHost ? "junction" : "dir",
      );
      const heldAtRename: boolean[] = [];
      const observedFs = FileSystem.FileSystem.of({
        ...fs,
        rename: (from, to) =>
          Effect.promise(() => check(settingsPath, { realpath: false, lockfilePath })).pipe(
            Effect.tap((held) => Effect.sync(() => heldAtRename.push(held))),
            Effect.andThen(fs.rename(from, to)),
          ),
      });

      for (const path of [settingsPath, NodePath.join(linkedDir, "settings.json")]) {
        yield* updateSettingsFile(path, (settings) => settings).pipe(
          Effect.provideService(FileSystem.FileSystem, observedFs),
        );
        assert.isFalse(NodeFS.existsSync(lockfilePath));
      }
      assert.deepEqual(heldAtRename, [true, true]);
    }).pipe(Effect.provide(NodeServices.layer)),
  );
});
