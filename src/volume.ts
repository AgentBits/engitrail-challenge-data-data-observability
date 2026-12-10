// The volume monitor: a rolling baseline from the median and the median absolute deviation.
// Every rule is in the README.
import type { TableSnapshot } from "./snapshots.ts";

export type VolumeOptions = {
  /** How many calendar days before the current one make the baseline. */
  windowDays: number;
  /** Fewer daily counts than this in the window: no verdict. */
  minHistory: number;
  /** How many scales away from the median a count may be. */
  k: number;
  /** The smallest scale, as a share of the median. */
  minRelativeSpread: number;
};

export const DEFAULT_VOLUME: VolumeOptions = {
  windowDays: 14,
  minHistory: 7,
  k: 3,
  minRelativeSpread: 0.05,
};

export type VolumeResult = {
  status: "ok" | "breach" | "insufficient_history";
  observed: number;
  /** How many daily counts the baseline used. */
  history: number;
  /** The median, and the band around it; null when there's too little history. */
  expected: number | null;
  lower: number | null;
  upper: number | null;
};

/** The median. Throws "median of no values" for an empty list. Doesn't change its input. */
export function median(values: number[]): number {
  throw new Error("median isn't built yet");
}

/** The median absolute deviation from the median. Throws "median of no values" when empty. */
export function mad(values: number[]): number {
  throw new Error("mad isn't built yet");
}

/** One count per UTC day: the rowCount of that day's latest snapshot, days in ascending order. */
export function dailyCounts(snapshots: TableSnapshot[]): { day: string; rowCount: number }[] {
  throw new Error("dailyCounts isn't built yet");
}

/**
 * Checks the current snapshot's rowCount against the baseline built from the table's earlier
 * days. `snapshots` holds one table's snapshots in any order.
 */
export function checkVolume(
  snapshots: TableSnapshot[],
  current: TableSnapshot,
  options: VolumeOptions = DEFAULT_VOLUME,
): VolumeResult {
  throw new Error("checkVolume isn't built yet");
}
