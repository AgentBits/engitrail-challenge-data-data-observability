// The schema drift monitor. Every rule is in the README.
import type { Column } from "./snapshots.ts";

export type SchemaDrift = {
  added: string[];
  removed: string[];
  typeChanged: { column: string; from: string; to: string }[];
};

/**
 * What changed from `before` to `after`: names compared case-insensitively and reported
 * lower-cased, types normalised, everything sorted by name. Throws "duplicate column <name>" when a
 * list names a column twice.
 */
export function diffSchema(before: Column[], after: Column[]): SchemaDrift {
  throw new Error("diffSchema isn't built yet");
}
