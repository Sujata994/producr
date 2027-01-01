import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import {
  ProducrProjectFile,
  T3_PROJECT_FILE_SCHEMA_URL,
} from "@t3tools/contracts/producrProjectFile";

import { fromLenientJson } from "./schemaJson.ts";

export const ProducrProjectFileFromJson = fromLenientJson(ProducrProjectFile);

const decodeProducrProjectFile = Schema.decodeExit(ProducrProjectFileFromJson);

export function parseProducrProjectFile(contents: string): ProducrProjectFile | null {
  const decoded = decodeProducrProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}

export function buildProducrProjectFileJsonSchema(): Record<string, unknown> {
  const document = Schema.toJsonSchemaDocument(ProducrProjectFile, { onExcessProperty: "error" });
  const jsonSchema: Record<string, unknown> = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: T3_PROJECT_FILE_SCHEMA_URL,
    ...document.schema,
  };
  if (document.definitions && Object.keys(document.definitions).length > 0) {
    jsonSchema.$defs = document.definitions;
  }
  return jsonSchema;
}
