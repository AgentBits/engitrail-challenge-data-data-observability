import { expect, it } from "vitest";
import { checkFreshness } from "../../../src/freshness";
import { Observer } from "../../../src/observer";
import { sampleSnapshots } from "../../../src/sample";
import { checkVolume } from "../../../src/volume";

it("checkFreshness compares the lag with the SLA", () => {
  const now = new Date("2026-12-09T07:00:00Z");
  expect(checkFreshness("2026-12-09T05:50:00Z", 120, now)).toEqual({
    status: "ok",
    lagMinutes: 70,
  });
  expect(checkFreshness("2026-12-09T02:10:00Z", 120, now)).toEqual({
    status: "breach",
    lagMinutes: 290,
  });
  expect(checkFreshness(null, 120, now)).toEqual({ status: "breach", lagMinutes: null });
});

it("checkVolume flags the partial orders load against the last fourteen days", () => {
  const orders = sampleSnapshots.filter((s) => s.table === "orders");
  const today = orders.find((s) => s.takenAt === "2026-12-09T06:00:00Z")!;
  const result = checkVolume(orders, today);
  expect(result).toMatchObject({ status: "breach", observed: 310, history: 14, expected: 1209 });
  expect(result.lower).toBeCloseTo(1027.65, 6);
  expect(result.upper).toBeCloseTo(1390.35, 6);
});

it("the observer opens, de-duplicates and resolves alerts over twenty mornings", () => {
  let now = new Date(0);
  const observer = new Observer(
    {
      closeAfter: 2,
      tables: [
        { table: "orders", freshnessSlaMinutes: 120 },
        { table: "customers", freshnessSlaMinutes: 1440 },
      ],
    },
    () => now,
  );
  const events = [];
  for (let day = 0; day < 20; day++) {
    now = new Date(Date.parse("2026-11-20T07:00:00Z") + day * 86_400_000);
    events.push(...observer.check(sampleSnapshots).events);
  }
  expect(events.map((e) => [e.type, e.alertId, e.table, e.monitor, e.at.slice(0, 10)])).toEqual([
    ["opened", 1, "customers", "schema", "2026-12-06"],
    ["resolved", 1, "customers", "schema", "2026-12-08"],
    ["opened", 2, "orders", "freshness", "2026-12-09"],
    ["opened", 3, "orders", "volume", "2026-12-09"],
  ]);
  expect(observer.openAlerts().map((a) => a.id)).toEqual([2, 3]);
});
