import type { Signature } from "./api";

export type Verdict = "passed" | "reordered" | "different" | "unknown";

const tolerance = 1e-5; // LeetCode accepts this difference in decimal numbers

// Both answers are JSON. Some questions accept any order, which only their text says, so the same values in
// another order get their own verdict.
export function compareAnswers(answer: string, expected: string | null, signature: Signature): Verdict {
  if (expected === null) return "unknown";
  const answer_value = parse(answer);
  const expected_value = parse(expected);
  if (isEqual(answer_value, expected_value)) return "passed";
  const is_reordered = mayBeReordered(signature) && isEqual(sort(answer_value), sort(expected_value));
  return is_reordered ? "reordered" : "different";
}

// The order always matters for linked lists, trees, classes and arrays changed in place.
function mayBeReordered(signature: Signature) {
  if (signature.kind === "class") return false;
  return signature.output_param === null
    ? signature.return_type.endsWith("[]")
    : signature.returns_output_size;
}

function parse(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return undefined; // Such as Python's Infinity
  }
}

function isEqual(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") return a === b || Math.abs(a - b) <= tolerance;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => isEqual(item, b[index]));
  }
  return a === b && a !== undefined;
}

function sort(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  const items = value.map((item) => ({ item: sort(item), key: JSON.stringify(sort(item)) }));
  return items.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)).map(({ item }) => item);
}
