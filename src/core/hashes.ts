import { createHash } from "node:crypto";
import { canonicalUtf8 } from "./canonical-json.js";

export function sha256Hex(bytes: Uint8Array | string): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function canonicalSha256(value: unknown): string {
  return sha256Hex(canonicalUtf8(value));
}
