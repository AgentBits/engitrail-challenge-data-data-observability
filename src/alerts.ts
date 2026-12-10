// Alerts: de-duplicated while open, closed only after enough healthy checks. Every rule is in the
// README.
import type { Monitor } from "./snapshots.ts";

export type CheckResult = {
  table: string;
  monitor: Monitor;
  /** skipped: the monitor couldn't decide (for example, too little history). */
  status: "ok" | "breach" | "skipped";
};

export type Alert = {
  /** 1, 2, 3, ... in the order alerts open. */
  id: number;
  table: string;
  monitor: Monitor;
  openedAt: string;
  lastBreachAt: string;
  /** Breaching checks while this alert has been open, including the one that opened it. */
  breaches: number;
  /** Healthy checks in a row since the last breach. */
  healthyStreak: number;
};

export type AlertEvent = {
  type: "opened" | "resolved";
  alertId: number;
  table: string;
  monitor: Monitor;
  at: string;
};

export class AlertManager {
  /** closeAfter: how many healthy checks in a row close an alert. Throws when it isn't 1 or more. */
  constructor(options: { closeAfter: number }) {
    throw new Error("AlertManager isn't built yet");
  }

  /**
   * Applies one round of check results taken at `at` (ISO 8601) and returns the alerts that opened
   * or resolved, sorted by table and then monitor.
   */
  record(results: CheckResult[], at: string): AlertEvent[] {
    throw new Error("record isn't built yet");
  }

  /** The open alerts, sorted by table and then monitor. Changing them doesn't change the manager. */
  openAlerts(): Alert[] {
    throw new Error("openAlerts isn't built yet");
  }
}
