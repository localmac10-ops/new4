import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

import {
  BackupDecryptError,
  base64ToBytes,
  bytesToBase64,
  decodeBackup,
  encodeBackup,
} from "../src/services/storage/BackupCodec.ts";
import { createMemoryStore } from "../src/services/storage/MemoryStore.ts";
import { parseProfile, parseSettings, parseSnapshot, SnapshotFormatError } from "../src/services/storage/SnapshotValidation.ts";
import { createSqlStore, migrate, SCHEMA_VERSION, type SqlDriver } from "../src/services/storage/SqlStore.ts";
import {
  DEFAULT_SETTINGS,
  type AppSnapshot,
  type TattvaStore,
} from "../src/services/storage/StoreTypes.ts";

/** Real SQLite via node:sqlite, so the schema and queries are exercised, not mocked. */
function nodeDriver(db: DatabaseSync): SqlDriver {
  return {
    exec: async (sql) => {
      db.exec(sql);
    },
    run: async (sql, params) => {
      db.prepare(sql).run(...params);
    },
    all: async (sql, params) => db.prepare(sql).all(...params) as Record<string, unknown>[],
    transaction: async (work) => {
      db.exec("BEGIN");
      try {
        await work();
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

const snapshot: AppSnapshot = {
  profile: {
    id: "p1",
    firstName: "Aarav",
    age: 24,
    forkType: "both",
    nicotineProduct: "vapes",
    primaryViceLabel: "vaping",
    currencyCode: "USD",
    dailyScrollHours: 4,
    weeklyCashSpend: 46.35,
    hourlyTimeValue: 15,
    baselineDailyUnits: 12,
    targetQuitWeeks: 8,
  },
  habits: [
    { id: "walk_15", title: "15-Min Walk", minutes: 15 },
    { id: "breathing_2", title: "2-Min Breathing", minutes: 2 },
  ],
  events: [
    {
      id: "e1",
      timestampMs: 1_700_000_000_000,
      eventType: "habit_swap",
      habitTitle: "15-Min Walk",
      cashSaved: 3.3,
      minutesReclaimed: 15,
      againstAnnualBurnSnapshot: 2410.2,
      againstViceLabelSnapshot: "vaping",
      dailyCapHit: false,
    },
    {
      id: "e2",
      timestampMs: 1_700_000_100_000,
      eventType: "urge_beat",
      habitTitle: "2-Min Breathing",
      cashSaved: 0.75,
      minutesReclaimed: 2,
      againstAnnualBurnSnapshot: 2410.2,
      againstViceLabelSnapshot: "vaping",
      dailyCapHit: true,
    },
  ],
  taperLogs: [{ dayKey: "2026-12-25", unitsUsed: 9 }],
  settings: {
    ...DEFAULT_SETTINGS,
    onboardingCompletedAtMs: 1_700_000_000_000,
    shieldEnabled: true,
    triggerWindows: ["waking_up", "before_bed"],
    taper: { baselineDailyUnits: 12, targetQuitWeeks: 8, startedAtMs: 1_700_000_000_000 },
    runningSwap: { habitTitle: "15-Min Walk", minutes: 15, startedAtMs: 1_700_000_200_000, eventType: "shield_completed" },
  },
};

async function exerciseStore(store: TattvaStore): Promise<void> {
  assert.deepEqual(await store.load(), {
    profile: null,
    habits: [],
    events: [],
    taperLogs: [],
    settings: DEFAULT_SETTINGS,
  });

  await store.saveProfile(snapshot.profile!);
  await store.replaceHabits(snapshot.habits);
  await store.appendEvent(snapshot.events[0]!);
  await store.appendEvent(snapshot.events[1]!);
  await store.appendEvent(snapshot.events[1]!); // duplicate id is ignored
  await store.setTaperLog({ dayKey: "2026-12-25", unitsUsed: 11 });
  await store.setTaperLog({ dayKey: "2026-12-25", unitsUsed: 9 }); // same day overwrites
  await store.saveSettings(snapshot.settings);
  assert.deepEqual(await store.load(), snapshot);
  await store.setTaperLog({ dayKey: "2026-12-26", unitsUsed: 1 });
  await store.removeTaperLog("2026-12-26"); // undoing the only use leaves the day unanswered, not at zero
  assert.deepEqual((await store.load()).taperLogs, snapshot.taperLogs);

  // Habit order is the order given, and replace removes the old set.
  await store.replaceHabits([snapshot.habits[1]!]);
  assert.deepEqual((await store.load()).habits, [snapshot.habits[1]]);

  await store.eraseAll();
  assert.equal((await store.load()).events.length, 0);
  assert.equal((await store.load()).profile, null);

  await store.replaceAll(snapshot);
  assert.deepEqual(await store.load(), snapshot);
}

test("SQL store round-trips every table on real SQLite", async () => {
  const db = new DatabaseSync(":memory:");
  const driver = nodeDriver(db);
  await migrate(driver);
  await migrate(driver); // idempotent
  assert.equal((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
  await exerciseStore(createSqlStore(driver));
});

test("memory store behaves the same as the SQL store", async () => {
  await exerciseStore(createMemoryStore());
});

test("migrate refuses a database from a newer app version", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(`PRAGMA user_version = ${SCHEMA_VERSION + 1}`);
  await assert.rejects(migrate(nodeDriver(db)), /newer than this app supports/);
});

test("backup encrypts, round-trips, and rejects a wrong passphrase or tampering", async () => {
  const blob = await encodeBackup(snapshot, "correct horse battery", (n) => randomBytes(n), 1_700_000_500_000);
  // Nothing readable leaks into the container.
  assert.equal(Buffer.from(blob).includes(Buffer.from("Aarav")), false);
  assert.equal(Buffer.from(blob.subarray(0, 4)).toString("latin1"), "TTV1");

  const restored = await decodeBackup(blob, "correct horse battery");
  assert.equal(restored.exportedAtMs, 1_700_000_500_000);
  assert.deepEqual(restored.snapshot, snapshot);

  await assert.rejects(decodeBackup(blob, "wrong passphrase!"), BackupDecryptError);
  const tampered = Uint8Array.from(blob);
  tampered[tampered.length - 1] = (tampered[tampered.length - 1] ?? 0) ^ 1;
  await assert.rejects(decodeBackup(tampered, "correct horse battery"), BackupDecryptError);
  await assert.rejects(decodeBackup(new Uint8Array([1, 2, 3]), "correct horse battery"), BackupDecryptError);
  await assert.rejects(encodeBackup(snapshot, "short", (n) => randomBytes(n), 0), /at least 8/);

  // Two exports of the same data never produce the same bytes.
  const again = await encodeBackup(snapshot, "correct horse battery", (n) => randomBytes(n), 1_700_000_500_000);
  assert.notDeepEqual(again, blob);
});

test("base64 helpers match the platform implementation", () => {
  for (const length of [0, 1, 2, 3, 4, 31, 32, 33, 1000]) {
    const bytes = randomBytes(length);
    assert.equal(bytesToBase64(bytes), bytes.toString("base64"));
    assert.deepEqual(Buffer.from(base64ToBytes(bytes.toString("base64"))), bytes);
  }
});

test("validation rejects malformed imports and fills defaults for older settings", () => {
  assert.throws(() => parseSnapshot({ ...snapshot, events: [{ id: 1 }] }), SnapshotFormatError);
  assert.throws(() => parseSnapshot({ ...snapshot, profile: { ...snapshot.profile, forkType: "x" } }), SnapshotFormatError);
  assert.throws(() => parseSnapshot("nope"), SnapshotFormatError);
  assert.deepEqual(parseSettings({}), DEFAULT_SETTINGS);
  // Settings saved before swaps had to be done have no running swap.
  const { runningSwap: _running, ...beforeSwapTimer } = snapshot.settings;
  assert.equal(parseSettings(beforeSwapTimer).runningSwap, null);
  assert.throws(
    () => parseSettings({ runningSwap: { ...snapshot.settings.runningSwap, eventType: "urge_beat" } }),
    SnapshotFormatError,
  );
  // The first test build stored a trigger count and a separate cost per use. Both are ignored now.
  // It knew no products and called all nicotine use vaping.
  const { nicotineProduct: _product, ...withoutProduct } = snapshot.profile ?? assert.fail();
  const fromFirstBuild = {
    ...snapshot,
    profile: { ...withoutProduct, baselineDailyTriggers: 2 },
    settings: { ...snapshot.settings, taper: { ...snapshot.settings.taper, costPerUnit: 0.6 } },
  };
  assert.deepEqual(parseSnapshot(fromFirstBuild), snapshot);
  assert.equal(parseProfile({ ...withoutProduct, forkType: "reels" }).nicotineProduct, null);
  assert.throws(() => parseProfile({ ...snapshot.profile, nicotineProduct: "cigars" }), SnapshotFormatError);
});
