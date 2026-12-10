// What the warehouse reports about each table, and small helpers. You don't need to change this
// file.

export type Column = { name: string; type: string };

/**
 * One look at a table. The tables are partitioned by day: rowCount is the number of rows in the
 * newest daily partition, so a later snapshot on the same day replaces an earlier one (late rows).
 */
export type TableSnapshot = {
  table: string;
  /** When the snapshot was taken (ISO 8601). */
  takenAt: string;
  rowCount: number;
  /** When the last load finished (ISO 8601), or null when the table has never been loaded. */
  lastLoadedAt: string | null;
  columns: Column[];
};

export type Monitor = "freshness" | "volume" | "schema";

/** The order monitors are listed in, everywhere. */
export const MONITORS: Monitor[] = ["freshness", "volume", "schema"];

/** The UTC calendar day of an ISO 8601 time, as "YYYY-MM-DD". */
export function utcDay(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) throw new Error(`bad time ${iso}`);
  return new Date(ms).toISOString().slice(0, 10);
}

/** The UTC day `days` after (or before, if negative) a "YYYY-MM-DD" day. */
export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Code-unit order for sort(). */
export function byCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
