import { compareIds } from "../domain/ids.js";

export function stableSortById<T extends { readonly id: string }>(
  values: readonly T[],
): T[] {
  return [...values].sort((left, right) => compareIds(left.id, right.id));
}

export function stableSortStrings<T extends string>(values: readonly T[]): T[] {
  return [...values].sort(compareIds);
}
