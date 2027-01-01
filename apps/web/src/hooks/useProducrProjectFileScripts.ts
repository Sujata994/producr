import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import {
  T3_PROJECT_FILE_NAME,
  type ProducrProjectFile,
  type ProducrProjectFileScript,
} from "@t3tools/contracts/producrProjectFile";
import { parseProducrProjectFile } from "@t3tools/shared/producrProjectFile";

import { useProjectFileQuery } from "~/components/files/projectFilesQueryState";

const NO_SCRIPTS: ReadonlyArray<ProducrProjectFileScript> = [];

export interface ProducrProjectFileState {
  status: "loading" | "missing" | "invalid" | "valid";
  file: ProducrProjectFile | null;
  scripts: ReadonlyArray<ProducrProjectFileScript>;
  refresh: () => void;
}

export function useProducrProjectFileState(
  environmentId: EnvironmentId,
  cwd: string | null,
): ProducrProjectFileState {
  const query = useProjectFileQuery(environmentId, cwd ?? "", T3_PROJECT_FILE_NAME, cwd !== null);
  const contents = query.data && !query.data.truncated ? query.data.contents : null;
  const isPending = query.isPending;
  const refresh = query.refresh;
  if (contents === null) {
    return {
      status: isPending ? "loading" : "missing",
      file: null,
      scripts: NO_SCRIPTS,
      refresh,
    } as const;
  }
  const file = parseProducrProjectFile(contents);
  if (file === null) {
    return { status: "invalid", file: null, scripts: NO_SCRIPTS, refresh } as const;
  }
  return { status: "valid", file, scripts: file.scripts ?? NO_SCRIPTS, refresh } as const;
}
