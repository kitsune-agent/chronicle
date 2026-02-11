import type { DevlogEntry } from "../ai/types.ts";

export function formatJSON(entry: DevlogEntry): string {
  return JSON.stringify(entry, null, 2);
}
