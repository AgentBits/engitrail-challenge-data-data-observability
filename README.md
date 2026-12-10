# EngiTrail data challenge: Data observability

A practice challenge from the [EngiTrail](https://engitrail.com) data track. Level: **Advanced**.
Interview type: **coding**.

## The problem

A shop's warehouse feeds the finance dashboard every morning. Last week the orders load stopped
halfway and nobody noticed for two days; the week before, an upstream team changed a column's type
and a report silently showed zeros. The first alerting script the team wrote made it worse: it paged
on every check while a problem lasted, and it opened and closed the same alert all day when a number
hovered near its limit, so people muted it.

Build monitors that watch each table, and alerts people can trust. The warehouse reports
**snapshots** of each table (`src/snapshots.ts`): when it was taken, the rows in its newest daily
partition, when its last load finished, and its columns. Twenty days of sample snapshots are in
`src/sample.ts`. Build:

| Module                | What you build                                           |
| --------------------- | -------------------------------------------------------- |
| `src/freshness.ts`    | `checkFreshness(lastLoadedAt, slaMinutes, now)`          |
| `src/volume.ts`       | `median`, `mad`, `dailyCounts` and `checkVolume`         |
| `src/schema-drift.ts` | `diffSchema(before, after)`                              |
| `src/alerts.ts`       | `AlertManager`: `record(results, at)` and `openAlerts()` |
| `src/observer.ts`     | `Observer`: `check(snapshots)` and `openAlerts()`        |

Never read the real clock: time comes in as `now`, `at` or the observer's injected `clock`. All
times are ISO 8601; compare them as instants (`Date.parse`), not as text.

### Freshness

`checkFreshness(lastLoadedAt, slaMinutes, now)`:

- `slaMinutes` that isn't a positive finite number throws `slaMinutes must be a positive number`.
- No load time (`null`) or one that doesn't parse: `{ status: "breach", lagMinutes: null }`.
- Otherwise the lag is `now - lastLoadedAt`, and a load time in the future (clock skew) counts as a
  lag of 0. It's a **breach** when the lag is **more than** the SLA; exactly the SLA is fine.
  `lagMinutes` is the lag in whole minutes, rounded down.

### Volume: a rolling baseline

The method is the **median and the median absolute deviation (MAD)**, because a mean and standard
deviation are dragged around by the very outliers you're trying to catch: one bad day in the
history would widen the band for two weeks.

- `median(values)`: the middle value, or the mean of the two middle values for an even count. It
  doesn't change its input. Empty: throws `median of no values`.
- `mad(values)`: the median of `|value - median(values)|`. Empty: throws `median of no values`.
- `dailyCounts(snapshots)`: one `{ day, rowCount }` per UTC day (`utcDay(takenAt)`), using the
  **latest** snapshot of that day (a later snapshot the same day has the late rows), days in
  ascending order.
- `checkVolume(snapshots, current, options)`, where `options` defaults to `DEFAULT_VOLUME`
  (`windowDays` 14, `minHistory` 7, `k` 3, `minRelativeSpread` 0.05):
  1. The **baseline** is the daily counts of the `windowDays` calendar days **before** the current
     snapshot's UTC day (for 2026-12-09 and 14 days: 2026-11-25 to 2026-12-08). The current day
     never counts, nor does anything after it. Missing days are simply missing, not zero.
  2. Fewer than `minHistory` counts (or none at all): `status: "insufficient_history"` with
     `expected`, `lower` and `upper` null. A new table doesn't page anyone in its first week.
  3. Otherwise `expected = median`, `scale = max(1.4826 × MAD, minRelativeSpread × |median|, 1)`,
     `lower = expected - k × scale` and `upper = expected + k × scale`. The 1.4826 makes the MAD
     comparable to a standard deviation; the floors stop a perfectly steady history (MAD 0) from
     flagging a change of one row.
  4. It's a **breach** when `current.rowCount` is below `lower` or above `upper` (the bounds
     themselves are fine).
  5. `observed` is `current.rowCount`; `history` is how many counts the baseline used.

### Schema drift

`diffSchema(before, after)` returns `{ added, removed, typeChanged }`:

- Column names compare case-insensitively and are reported lower-cased.
- Types are normalised before comparing and reporting: trimmed, runs of whitespace become one
  space, upper-cased (`integer` and `INTEGER` are the same type).
- `typeChanged` entries are `{ column, from, to }`. A renamed column shows up as one removed and one
  added: a snapshot can't tell a rename from a drop. A change of column order isn't drift.
- Every list is sorted by column name in code-unit order. A list that names a column twice throws
  `duplicate column <name>` (lower-cased).

### Alerts that don't flap

A check result is `{ table, monitor, status }` with status `ok`, `breach` or `skipped` (the monitor
couldn't decide). `new AlertManager({ closeAfter })` needs a whole number of 1 or more (else it
throws). `record(results, at)` applies one round of results:

1. `at` earlier than the previous round's `at` throws `checks must be recorded in time order`
   (the same moment is fine). Two results for the same table and monitor in one round throw
   `duplicate result <table> <monitor>`. Either way, nothing changes.
2. Alerts are **de-duplicated** by (table, monitor): at most one is open for each.
3. A **breach** with no open alert opens one (`id` 1, 2, 3, ... in the order alerts open;
   `openedAt` and `lastBreachAt` are `at`, `breaches` 1, `healthyStreak` 0) and emits an
   `opened` event. A breach while one is open emits nothing: `breaches` goes up by one,
   `lastBreachAt` becomes `at` and `healthyStreak` goes back to 0.
4. **Hysteresis:** an `ok` result for an open alert adds one to `healthyStreak`; when it reaches
   `closeAfter`, the alert closes and a `resolved` event is emitted. So a value that flips between
   healthy and breaching keeps one alert open instead of opening and closing it each time.
5. `skipped` changes nothing: it neither counts as healthy nor resets the streak. An `ok` with no
   open alert changes nothing.
6. After an alert closes, the next breach opens a **new** alert with a new id.
7. Events are `{ type, alertId, table, monitor, at }`, sorted by table (code-unit order) and then
   monitor in the order `freshness`, `volume`, `schema`, whatever the order of `results`.

`openAlerts()` returns copies of the open alerts in the same order.

### The observer

`new Observer({ tables, closeAfter }, clock)` throws `duplicate table <name>` if a table is
configured twice. `check(snapshots)`:

1. `now = clock()`. Two snapshots of the same table at the same instant throw
   `duplicate snapshot <table> at <takenAt>`. Snapshots of tables that aren't configured are
   ignored, and so are snapshots taken after `now`.
2. For each configured table, in code-unit order of names, the **current** snapshot is its latest
   one at or before `now`:
   - no snapshot at all: freshness `breach`, volume and schema `skipped`;
   - **freshness:** `checkFreshness(current.lastLoadedAt, freshnessSlaMinutes, now)`;
   - **volume:** `checkVolume` on the table's snapshots up to `now` with `DEFAULT_VOLUME` overridden
     by the table's `volume` settings; `insufficient_history` becomes `skipped`;
   - **schema:** `diffSchema` from the snapshot just before the current one to the current one;
     `breach` if anything changed, `ok` if not, `skipped` when there's no earlier snapshot.
3. The results (three per table, sorted by table then monitor) go to the alert manager with
   `at = now.toISOString()`. It returns `{ results, events }`.

## Constraints

- Work in `src/freshness.ts`, `src/volume.ts`, `src/schema-drift.ts`, `src/alerts.ts` and
  `src/observer.ts`. Don't change `src/snapshots.ts`, `src/sample.ts`, or the exported names and
  types.
- Never read the real clock or use randomness: time comes only from the arguments and the injected
  clock.
- Use the stated method (median and MAD with the stated floors, window and minimum history), so two
  people building this flag the same days.
- Alerts are de-duplicated by table and monitor while open and close only after `closeAfter`
  healthy checks in a row.
- Plain TypeScript and Node, no extra packages.
- Don't write answers in for particular tables or days: EngiTrail checks the rules with other data.

## Done means

- Freshness breaches only past the SLA, with the stated lag, null and clock-skew rules.
- The volume band follows the stated median and MAD method, window, latest-of-day counts, floors
  and minimum history.
- Schema drift reports added, removed and type-changed columns, case-insensitively and sorted.
- Alerts open once per breach episode, never flap, close after the stated number of healthy checks,
  and reject out-of-order or duplicate input.
- The observer runs every monitor at the injected time, ignoring later snapshots, and its results
  and events are deterministic.
- The starter tests and the template's own tests pass, and `npm run typecheck` is clean.

## Getting started

New to this? You need [Node.js](https://nodejs.org) 22.18 or newer. Then:

```sh
npm ci
npm test            # the starter tests fail until you build the monitors
npm run typecheck
```

1. On GitHub, click **Use this template** to make your own copy of this repository.
2. In EngiTrail, open the challenge and connect your copy.
3. Plan your approach on the challenge's Plan board, then build it on the branch EngiTrail
   creates and open a pull request.

When you submit, EngiTrail runs these tests plus extra checks of the same rules on the commit you
submit. Their code isn't shown, so build to the rules above rather than to the tests.
