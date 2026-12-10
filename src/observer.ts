// Runs every monitor for every configured table and feeds the alerts. Every rule is in the README.
import type { Alert, AlertEvent, CheckResult } from "./alerts.ts";
import type { TableSnapshot } from "./snapshots.ts";
import type { VolumeOptions } from "./volume.ts";

export type TableConfig = {
  table: string;
  freshnessSlaMinutes: number;
  /** Overrides for this table; the rest come from DEFAULT_VOLUME. */
  volume?: Partial<VolumeOptions>;
};

export type ObserverConfig = {
  tables: TableConfig[];
  /** How many healthy checks in a row close an alert. */
  closeAfter: number;
};

export class Observer {
  /** `clock` is the only source of time. */
  constructor(config: ObserverConfig, clock: () => Date) {
    throw new Error("Observer isn't built yet");
  }

  /**
   * Checks every configured table at clock() using the snapshots taken at or before that moment,
   * and returns the results (sorted by table, then monitor) and the alert events.
   */
  check(snapshots: TableSnapshot[]): { results: CheckResult[]; events: AlertEvent[] } {
    throw new Error("check isn't built yet");
  }

  /** The open alerts, as AlertManager.openAlerts gives them. */
  openAlerts(): Alert[] {
    throw new Error("openAlerts isn't built yet");
  }
}
