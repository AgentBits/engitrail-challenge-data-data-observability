// Twenty days of snapshots from the shop's warehouse, 2026-11-20 to 2026-12-09. Made up. You
// don't need to change this file.
import { addDays, type Column, type TableSnapshot } from "./snapshots.ts";

const FIRST_DAY = "2026-11-20";

// Rows in each day's orders partition; the last day is a partial load.
const ORDERS = [
  1180, 1215, 1202, 1190, 1240, 1225, 1198, 1210, 1187, 1230, 1205, 1219, 1193, 1228, 1201, 1212,
  1196, 1222, 1208, 310,
];
const CUSTOMERS = [52, 48, 50, 55, 47, 51, 49, 53, 50, 46, 54, 49, 52, 50, 48, 51, 53, 49, 50, 52];

const ORDER_COLUMNS: Column[] = [
  { name: "order_id", type: "INTEGER" },
  { name: "customer_id", type: "INTEGER" },
  { name: "amount_cents", type: "INTEGER" },
  { name: "placed_at", type: "TEXT" },
];
const CUSTOMER_COLUMNS: Column[] = [
  { name: "customer_id", type: "INTEGER" },
  { name: "email", type: "TEXT" },
  { name: "phone", type: "TEXT" },
  { name: "created_at", type: "TEXT" },
];
// On 2026-12-06 an upstream team changed the customers table without telling anyone.
const CUSTOMER_COLUMNS_LATER: Column[] = [
  { name: "customer_id", type: "INTEGER" },
  { name: "email", type: "TEXT" },
  { name: "phone", type: "INTEGER" },
  { name: "created_at", type: "TEXT" },
  { name: "marketing_opt_in", type: "INTEGER" },
];

function build(): TableSnapshot[] {
  const out: TableSnapshot[] = [];
  ORDERS.forEach((rowCount, i) => {
    const day = addDays(FIRST_DAY, i);
    const last = i === ORDERS.length - 1;
    out.push({
      table: "orders",
      takenAt: `${day}T06:00:00Z`,
      rowCount,
      lastLoadedAt: last ? `${day}T02:10:00Z` : `${day}T05:50:00Z`,
      columns: ORDER_COLUMNS,
    });
    if (day === "2026-12-03")
      out.push({
        table: "orders",
        takenAt: `${day}T18:00:00Z`,
        rowCount: 1236,
        lastLoadedAt: `${day}T17:45:00Z`,
        columns: ORDER_COLUMNS,
      });
  });
  CUSTOMERS.forEach((rowCount, i) => {
    const day = addDays(FIRST_DAY, i);
    out.push({
      table: "customers",
      takenAt: `${day}T06:30:00Z`,
      rowCount,
      lastLoadedAt: `${day}T06:20:00Z`,
      columns: day >= "2026-12-06" ? CUSTOMER_COLUMNS_LATER : CUSTOMER_COLUMNS,
    });
  });
  return out;
}

export const sampleSnapshots: TableSnapshot[] = build();
