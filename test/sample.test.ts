import { expect, it } from "vitest";
import { sampleSnapshots } from "../src/sample";
import { addDays, byCodeUnit, utcDay } from "../src/snapshots";

it("holds twenty days of snapshots for two tables, with no two at the same moment", () => {
  const tables = [...new Set(sampleSnapshots.map((s) => s.table))].sort(byCodeUnit);
  expect(tables).toEqual(["customers", "orders"]);
  for (const table of tables) {
    const own = sampleSnapshots.filter((s) => s.table === table);
    expect(new Set(own.map((s) => utcDay(s.takenAt))).size).toBe(20);
    expect(new Set(own.map((s) => s.takenAt)).size).toBe(own.length);
  }
});

it("utcDay and addDays work in UTC", () => {
  expect(utcDay("2026-12-09T23:30:00-02:00")).toBe("2026-12-10");
  expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  expect(() => utcDay("yesterday")).toThrow("bad time yesterday");
});
