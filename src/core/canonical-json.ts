function isPlainObject(value: object): value is Record<string, unknown> {
  const prototype = Object.getPrototypeOf(value) as object | null;
  return prototype === Object.prototype || prototype === null;
}

function canonicalize(value: unknown, ancestors: Set<object>): string {
  if (value === null) {
    return "null";
  }
  switch (typeof value) {
    case "boolean":
    case "string":
      return JSON.stringify(value);
    case "number":
      if (!Number.isFinite(value)) {
        throw new Error("Canonical JSON rejects non-finite numbers");
      }
      return JSON.stringify(Object.is(value, -0) ? 0 : value);
    case "undefined":
    case "bigint":
    case "function":
    case "symbol":
      throw new Error(`Canonical JSON rejects ${typeof value} values`);
    case "object":
      break;
  }

  if (ancestors.has(value)) {
    throw new Error("Canonical JSON rejects circular structures");
  }
  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      const elements = value.map((item, index) => {
        if (!(index in value)) {
          throw new Error("Canonical JSON rejects sparse arrays");
        }
        return canonicalize(item, ancestors);
      });
      return `[${elements.join(",")}]`;
    }
    if (!isPlainObject(value)) {
      throw new Error("Canonical JSON accepts only arrays and plain objects");
    }
    const entries = Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalize(value[key], ancestors)}`);
    return `{${entries.join(",")}}`;
  } finally {
    ancestors.delete(value);
  }
}

export function canonicalJson(value: unknown): string {
  return canonicalize(value, new Set<object>());
}

export function canonicalUtf8(value: unknown): Buffer {
  return Buffer.from(canonicalJson(value), "utf8");
}
