import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";

import {
  T3_PROJECT_FILE_NAME,
  type ProducrProjectFile,
} from "@t3tools/contracts/producrProjectFile";
import { ProducrProjectFileFromJson } from "@t3tools/shared/producrProjectFile";

import { projectFileProbe } from "../workspace/WorkspacePaths.ts";

const decodeProducrProjectFileJson = Schema.decodeEffect(ProducrProjectFileFromJson);

export class ProducrProjectFileLoadError extends Schema.TaggedError<ProducrProjectFileLoadError>()(
  "ProducrProjectFileLoadError",
  {
    operation: Schema.Literals(["read", "decode"]),
    workspaceRoot: Schema.String,
    filePath: Schema.String,
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Failed to ${this.operation} ${T3_PROJECT_FILE_NAME} at ${this.filePath}.`;
  }
}

export class ProducrProjectFileLoader extends Context.Service<
  ProducrProjectFileLoader,
  {
    /**
     * Missing/unreadable/invalid files return none, with warnings for invalid files. Fails only when
     * the read timed out, because then the file may exist and callers must not cache its absence.
     */
    readonly load: (
      workspaceRoot: string,
    ) => Effect.Effect<Option.Option<ProducrProjectFile>, ProducrProjectFileLoadError>;
  }
>()("t3/project/ProducrProjectFileLoader") {}

const logProducrProjectFileLoadError = (error: ProducrProjectFileLoadError) =>
  Effect.logWarning(error).pipe(
    Effect.annotateLogs({
      operation: error.operation,
      workspaceRoot: error.workspaceRoot,
      filePath: error.filePath,
      errorTag: error._tag,
    }),
  );

/** @public */
export const make = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  const load: ProducrProjectFileLoader["Service"]["load"] = Effect.fn(
    "ProducrProjectFileLoader.load",
  )(function* (workspaceRoot) {
    const filePath = path.join(workspaceRoot, T3_PROJECT_FILE_NAME);
    const raw = yield* projectFileProbe(fileSystem.readFileString(filePath)).pipe(
      Effect.asSome,
      Effect.catchTags({
        PlatformError: (error) => {
          if (error.reason._tag === "NotFound") return Effect.succeed(Option.none<string>());
          const failure = new ProducrProjectFileLoadError({
            operation: "read",
            workspaceRoot,
            filePath,
            cause: error,
          });
          return error.reason._tag === "TimedOut"
            ? Effect.fail(failure)
            : logProducrProjectFileLoadError(failure).pipe(Effect.as(Option.none<string>()));
        },
      }),
    );
    if (Option.isNone(raw)) {
      return Option.none<ProducrProjectFile>();
    }
    return yield* decodeProducrProjectFileJson(raw.value).pipe(
      Effect.asSome,
      Effect.catchTags({
        SchemaError: (error) =>
          logProducrProjectFileLoadError(
            new ProducrProjectFileLoadError({
              operation: "decode",
              workspaceRoot,
              filePath,
              cause: error,
            }),
          ).pipe(Effect.as(Option.none<ProducrProjectFile>())),
      }),
    );
  });

  return ProducrProjectFileLoader.of({ load });
});

export const layer = Layer.effect(ProducrProjectFileLoader, make);
