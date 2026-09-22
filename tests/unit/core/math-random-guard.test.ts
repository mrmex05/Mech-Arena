import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory()
      ? sourceFiles(path)
      : entry.isFile() && entry.name.endsWith(".ts")
        ? [path]
        : [];
  });
}

test("authoritative source contains no Math.random calls", () => {
  const offenders = sourceFiles(join(process.cwd(), "src")).filter((path) =>
    /Math\s*\.\s*random\s*\(/u.test(readFileSync(path, "utf8")),
  );
  assert.deepEqual(offenders, []);
});
