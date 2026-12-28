import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dateKey,
  lastDays,
  goalProgress,
  habitStreak,
  mergeRecords,
  validateLifeBackup,
} from "./model.js";
test("calendar helpers stay on local calendar dates", () => {
  const dates = lastDays(4, new Date(2027, 0, 2, 12));
  assert.deepEqual(dates.map(dateKey), [
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
  ]);
});
test("goal progress handles milestones, numeric targets, and bounds", () => {
  assert.equal(goalProgress({ data: { current: 3, target: 12 } }), 25);
  assert.equal(goalProgress({ data: { current: 20, target: 10 } }), 100);
  assert.equal(goalProgress({ data: { current: -2, target: 10 } }), 0);
  assert.equal(
    goalProgress({ data: { milestones: [{ done: true }, { done: false }] } }),
    50,
  );
});
test("habit streak allows today to be unfinished without erasing the current run", () => {
  const today = new Date(2027, 0, 3, 12);
  assert.equal(
    habitStreak(
      { data: { completions: { "2027-01-02": true, "2027-01-01": true } } },
      today,
    ),
    2,
  );
  assert.equal(
    habitStreak(
      {
        data: {
          completions: {
            "2027-01-03": true,
            "2027-01-02": true,
            "2026-12-31": true,
          },
        },
      },
      today,
    ),
    2,
  );
});
test("pending offline changes win while newer remote changes update synced items", () => {
  const remote = [
    { id: "pending", updated_at: "2027-01-03T00:00:00Z", title: "Remote" },
    { id: "synced", updated_at: "2027-01-03T00:00:00Z", title: "New remote" },
  ];
  const local = [
    {
      id: "pending",
      updated_at: "2027-01-01T00:00:00Z",
      title: "Pending local",
    },
    { id: "synced", updated_at: "2027-01-01T00:00:00Z", title: "Old local" },
  ];
  const result = mergeRecords(remote, local, new Set(["pending"]));
  assert.equal(result.find((i) => i.id === "pending").title, "Pending local");
  assert.equal(result.find((i) => i.id === "synced").title, "New remote");
});

test("backup validation rejects malformed habit and milestone shapes before import", () => {
  const base = {
    id: "123e4567-e89b-42d3-a456-426614174000",
    kind: "goal",
    title: "Read",
    body: "",
    created_at: "2027-01-01T00:00:00Z",
    updated_at: "2027-01-01T00:00:00Z",
    data: { target: 12, current: 0, milestones: "not a list" },
  };
  assert.throws(
    () =>
      validateLifeBackup({ app: "piarulli-life", version: 1, entries: [base] }),
    /invalid goal/,
  );
  base.data.milestones = [];
  assert.equal(
    validateLifeBackup({ app: "piarulli-life", version: 1, entries: [base] })[0]
      .id,
    base.id,
  );
  base.kind = "habit";
  base.data = { schedule: [8], completions: {} };
  assert.throws(
    () =>
      validateLifeBackup({ app: "piarulli-life", version: 1, entries: [base] }),
    /invalid habit/,
  );
});
