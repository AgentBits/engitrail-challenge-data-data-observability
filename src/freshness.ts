// The freshness monitor. Every rule is in the README.

export type FreshnessResult = {
  status: "ok" | "breach";
  /** Whole minutes since the last load (never negative), or null when there's no valid load time. */
  lagMinutes: number | null;
};

/**
 * Compares the time since the last load with the table's SLA. Throws
 * "slaMinutes must be a positive number" for a bad SLA.
 */
export function checkFreshness(
  lastLoadedAt: string | null,
  slaMinutes: number,
  now: Date,
): FreshnessResult {
  throw new Error("checkFreshness isn't built yet");
}
