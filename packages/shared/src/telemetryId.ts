import { sha256 } from "@noble/hashes/sha2";
import * as Hex from "effect/encoding/Hex";

/**
 * Hashes an identifier before it reaches the relay's own diagnostics.
 */
export const hashTelemetryId = (value: string): string =>
  Hex.encode(sha256(new TextEncoder().encode(value)));
