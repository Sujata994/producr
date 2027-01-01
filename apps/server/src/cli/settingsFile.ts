import { writeFileStringAtomically } from "@t3tools/shared/atomicWrite";
import { fromJsonStringPretty, fromLenientJson } from "@t3tools/shared/schemaJson";
import { resolveSymlinkTarget } from "@t3tools/shared/symlink";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import { lock } from "proper-lockfile";

import * as ServerConfig from "../config.ts";
import { resolveBaseDir } from "../os-jank.ts";
import { isProcessAlive, readPersistedServerRuntimeState } from "../serverRuntimeState.ts";

const SparseSettings = Schema.Record(Schema.String, Schema.Unknown);
const decodeSettingsJson = Schema.decodeUnknownEffect(fromLenientJson(SparseSettings));
const encodeSettingsJson = Schema.encodeEffect(fromJsonStringPretty(SparseSettings));

export class SettingsFileUnreadableError extends Schema.TaggedError<SettingsFileUnreadableError>()(
  "SettingsFileUnreadableError",
  { settingsPath: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `Could not read ${this.settingsPath}. Fix its permissions, then run this again.`;
  }
}

export class SettingsFileMalformedError extends Schema.TaggedError<SettingsFileMalformedError>()(
  "SettingsFileMalformedError",
  { settingsPath: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `${this.settingsPath} is not a JSON object. Fix or remove it, then run this again.`;
  }
}

export class SettingsFileBusyError extends Schema.TaggedError<SettingsFileBusyError>()(
  "SettingsFileBusyError",
  { settingsPath: Schema.String, attempts: Schema.Number },
) {
  override get message(): string {
    return `${this.settingsPath} kept changing while writing (gave up after ${this.attempts} attempts). Try again.`;
  }
}

export class SettingsFileWriteError extends Schema.TaggedError<SettingsFileWriteError>()(
  "SettingsFileWriteError",
  { settingsPath: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `Could not write ${this.settingsPath}.`;
  }
}

const envT3Home = Config.String("T3CODE_HOME").pipe(Config.option);
const DEV_STATE_PLACEHOLDER_URL = new URL("http://localhost");

const hasLiveServer = (statePath: string) =>
  readPersistedServerRuntimeState(statePath).pipe(
    Effect.map((state) => Option.isSome(state) && isProcessAlive(state.value.pid)),
    Effect.orElseSucceed(() => false),
  );

export const resolveSettingsPaths = Effect.fn(function* (explicitBaseDir: Option.Option<string>) {
  const envHome = Option.filter(yield* envT3Home, (value) => value.trim().length > 0);
  const configuredBaseDir = Option.orElse(explicitBaseDir, () => envHome);
  const baseDir = yield* resolveBaseDir(Option.getOrUndefined(configuredBaseDir));
  const userdataPaths = yield* ServerConfig.deriveServerPaths(baseDir, undefined, {
    baseDirIsExplicit: Option.isSome(configuredBaseDir),
  });
  // A dev server with an implicit home keeps its state in `dev`; follow it unless a
  // `userdata` server is running too, the same order `t3 pair` checks.
  let derivedPaths = userdataPaths;
  if (
    Option.isNone(configuredBaseDir) &&
    !(yield* hasLiveServer(userdataPaths.serverRuntimeStatePath))
  ) {
    const devPaths = yield* ServerConfig.deriveServerPaths(baseDir, DEV_STATE_PLACEHOLDER_URL);
    if (yield* hasLiveServer(devPaths.serverRuntimeStatePath)) derivedPaths = devPaths;
  }
  return { settingsPath: derivedPaths.settingsPath };
});

/** Propagate read errors to avoid overwriting unread settings with a sparse file. */
export const readSettingsObject = Effect.fn(function* (settingsPath: string) {
  const fs = yield* FileSystem.FileSystem;
  const exists = yield* fs
    .exists(settingsPath)
    .pipe(Effect.mapError((cause) => new SettingsFileUnreadableError({ settingsPath, cause })));
  if (!exists) return { raw: "", settings: {} };

  const raw = yield* fs
    .readFileString(settingsPath)
    .pipe(Effect.mapError((cause) => new SettingsFileUnreadableError({ settingsPath, cause })));
  if (raw.trim().length === 0) return { raw, settings: {} };

  const settings = yield* decodeSettingsJson(raw).pipe(
    Effect.mapError((cause) => new SettingsFileMalformedError({ settingsPath, cause })),
  );
  return { raw, settings };
});

/** The server's in-process semaphore cannot serialize writes from this process. */
const CONCURRENT_WRITE_ATTEMPTS = 5;

const SETTINGS_LOCK_RETRIES = 20;
const SETTINGS_LOCK_STALE_MS = 30_000;

const isLockedError = (cause: unknown) =>
  (cause as { readonly code?: unknown } | null)?.code === "ELOCKED";

/**
 * Rewrites only the keys `update` changes; a running server picks the file up as it is saved.
 * The lock serializes separate CLI processes, whose read-check-rename would otherwise each
 * write back the keys they read and silently drop the other process's update.
 */
export const updateSettingsFile = Effect.fn(function* (
  settingsPath: string,
  update: (settings: Readonly<Record<string, unknown>>) => Record<string, unknown>,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const targetPath = yield* resolveSymlinkTarget(settingsPath).pipe(
    Effect.mapError((cause) => new SettingsFileWriteError({ settingsPath, cause })),
  );
  const targetDirectory = path.dirname(targetPath);
  yield* fs
    .makeDirectory(targetDirectory, { recursive: true })
    .pipe(Effect.mapError((cause) => new SettingsFileWriteError({ settingsPath, cause })));
  const canonicalDirectory = yield* fs
    .realPath(targetDirectory)
    .pipe(Effect.mapError((cause) => new SettingsFileWriteError({ settingsPath, cause })));
  const lockTargetPath = path.join(canonicalDirectory, path.basename(targetPath));
  const lockfilePath = path.join(canonicalDirectory, `.${path.basename(targetPath)}.lock`);

  const attemptUpdate = Effect.gen(function* () {
    const { raw, settings } = yield* readSettingsObject(settingsPath);
    const contents = yield* encodeSettingsJson(update(settings));
    yield* writeFileStringAtomically({
      filePath: lockTargetPath,
      contents: `${contents}\n`,
      // The server does not take the lock, and a process suspended past its lease loses it, so
      // the file can still change until the rename.
      beforeRename: fs.readFileString(lockTargetPath).pipe(
        Effect.orElseSucceed(() => ""),
        Effect.flatMap((current) =>
          current === raw
            ? Effect.void
            : Effect.fail(
                new SettingsFileBusyError({ settingsPath, attempts: CONCURRENT_WRITE_ATTEMPTS }),
              ),
        ),
      ),
    }).pipe(
      Effect.catchTags({
        PlatformError: (cause) => Effect.fail(new SettingsFileWriteError({ settingsPath, cause })),
      }),
    );
  });

  yield* Effect.scoped(
    Effect.acquireRelease(
      Effect.tryPromise({
        try: () =>
          lock(lockTargetPath, {
            realpath: false,
            lockfilePath,
            stale: SETTINGS_LOCK_STALE_MS,
            retries: {
              retries: SETTINGS_LOCK_RETRIES,
              factor: 1.5,
              minTimeout: 20,
              maxTimeout: 200,
            },
            // The check before the rename covers a lost lease; the default handler throws.
            onCompromised: () => {},
          }),
        catch: (cause) =>
          isLockedError(cause)
            ? new SettingsFileBusyError({ settingsPath, attempts: SETTINGS_LOCK_RETRIES })
            : new SettingsFileWriteError({ settingsPath, cause }),
      }),
      (release) => Effect.promise(() => release().catch(() => undefined)),
    ).pipe(
      Effect.andThen(
        attemptUpdate.pipe(
          Effect.retry({
            times: CONCURRENT_WRITE_ATTEMPTS - 1,
            while: (error) => error._tag === "SettingsFileBusyError",
          }),
        ),
      ),
    ),
  );
});
