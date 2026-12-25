import type { BurnProfile, ReclaimEvent } from "../../core/math/types.ts";
import { parseEvent, parseHabit, parseProfile, parseSettings, parseTaperLog } from "./SnapshotValidation.ts";
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type AppSnapshot,
  type HabitReplacement,
  type TaperLogEntry,
  type TattvaStore,
} from "./StoreTypes.ts";

export type SqlValue = string | number | null;

/** The few SQL operations the store needs. Implemented by expo-sqlite on device and node:sqlite in tests. */
export interface SqlDriver {
  exec(sql: string): Promise<void>;
  run(sql: string, params: readonly SqlValue[]): Promise<void>;
  all(sql: string, params: readonly SqlValue[]): Promise<readonly Record<string, unknown>[]>;
  transaction(work: () => Promise<void>): Promise<void>;
}

export const SCHEMA_VERSION = 1;

const MIGRATIONS: readonly string[] = [
  // v1
  `CREATE TABLE profile (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     json TEXT NOT NULL
   );
   CREATE TABLE settings (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     json TEXT NOT NULL
   );
   CREATE TABLE habits (
     id TEXT PRIMARY KEY NOT NULL,
     title TEXT NOT NULL,
     minutes INTEGER NOT NULL,
     sort_order INTEGER NOT NULL
   );
   CREATE TABLE reclaim_events (
     id TEXT PRIMARY KEY NOT NULL,
     timestamp_ms INTEGER NOT NULL,
     event_type TEXT NOT NULL,
     habit_title TEXT NOT NULL,
     cash_saved REAL NOT NULL,
     minutes_reclaimed INTEGER NOT NULL,
     against_annual_burn REAL NOT NULL,
     against_vice_label TEXT NOT NULL,
     daily_cap_hit INTEGER NOT NULL
   );
   CREATE INDEX reclaim_events_by_time ON reclaim_events (timestamp_ms);
   CREATE TABLE taper_logs (
     day_key TEXT PRIMARY KEY NOT NULL,
     units_used INTEGER NOT NULL
   );`,
];

async function readUserVersion(db: SqlDriver): Promise<number> {
  const rows = await db.all("PRAGMA user_version", []);
  const v = rows[0]?.user_version;
  if (typeof v !== "number") throw new Error("Could not read the database schema version");
  return v;
}

export async function migrate(db: SqlDriver): Promise<void> {
  const current = await readUserVersion(db);
  if (current > SCHEMA_VERSION) {
    throw new Error("Database schema is newer than this app supports");
  }
  for (let v = current; v < SCHEMA_VERSION; v += 1) {
    const sql = MIGRATIONS[v];
    if (sql === undefined) throw new Error(`Missing migration for schema version ${v + 1}`);
    // Schema change and version bump commit together, so a failure rolls both back.
    await db.transaction(async () => {
      await db.exec(sql);
      await db.exec(`PRAGMA user_version = ${v + 1}`);
    });
  }
}

const INSERT_EVENT = `INSERT OR IGNORE INTO reclaim_events
  (id, timestamp_ms, event_type, habit_title, cash_saved, minutes_reclaimed,
   against_annual_burn, against_vice_label, daily_cap_hit)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

function eventParams(e: ReclaimEvent): readonly SqlValue[] {
  return [
    e.id,
    e.timestampMs,
    e.eventType,
    e.habitTitle,
    e.cashSaved,
    e.minutesReclaimed,
    e.againstAnnualBurnSnapshot,
    e.againstViceLabelSnapshot,
    e.dailyCapHit ? 1 : 0,
  ];
}

/** Call migrate() on the driver before using the store. */
export function createSqlStore(db: SqlDriver): TattvaStore {
  const writeProfile = (profile: BurnProfile) =>
    db.run("INSERT OR REPLACE INTO profile (id, json) VALUES (1, ?)", [JSON.stringify(profile)]);
  const writeSettings = (settings: AppSettings) =>
    db.run("INSERT OR REPLACE INTO settings (id, json) VALUES (1, ?)", [JSON.stringify(settings)]);
  const writeHabits = async (habits: readonly HabitReplacement[]) => {
    await db.run("DELETE FROM habits", []);
    for (const [index, h] of habits.entries()) {
      await db.run("INSERT INTO habits (id, title, minutes, sort_order) VALUES (?, ?, ?, ?)", [
        h.id,
        h.title,
        h.minutes,
        index,
      ]);
    }
  };
  const writeTaperLog = (entry: TaperLogEntry) =>
    db.run("INSERT OR REPLACE INTO taper_logs (day_key, units_used) VALUES (?, ?)", [
      entry.dayKey,
      entry.unitsUsed,
    ]);
  const deleteEverything = () =>
    db.exec(
      "DELETE FROM profile; DELETE FROM settings; DELETE FROM habits; DELETE FROM reclaim_events; DELETE FROM taper_logs;",
    );

  return {
    async load(): Promise<AppSnapshot> {
      const profileRow = (await db.all("SELECT json FROM profile WHERE id = 1", []))[0];
      const settingsRow = (await db.all("SELECT json FROM settings WHERE id = 1", []))[0];
      const habitRows = await db.all("SELECT id, title, minutes FROM habits ORDER BY sort_order", []);
      const eventRows = await db.all(
        `SELECT id, timestamp_ms AS timestampMs, event_type AS eventType, habit_title AS habitTitle,
                cash_saved AS cashSaved, minutes_reclaimed AS minutesReclaimed,
                against_annual_burn AS againstAnnualBurnSnapshot,
                against_vice_label AS againstViceLabelSnapshot, daily_cap_hit AS dailyCapHit
         FROM reclaim_events ORDER BY timestamp_ms`,
        [],
      );
      const taperRows = await db.all(
        "SELECT day_key AS dayKey, units_used AS unitsUsed FROM taper_logs ORDER BY day_key",
        [],
      );
      return {
        profile: profileRow ? parseProfile(JSON.parse(String(profileRow.json))) : null,
        settings: settingsRow ? parseSettings(JSON.parse(String(settingsRow.json))) : DEFAULT_SETTINGS,
        habits: habitRows.map((r) => parseHabit(r)),
        events: eventRows.map((r) => parseEvent({ ...r, dailyCapHit: r.dailyCapHit === 1 })),
        taperLogs: taperRows.map((r) => parseTaperLog(r)),
      };
    },
    saveProfile: writeProfile,
    saveSettings: writeSettings,
    replaceHabits: (habits) => db.transaction(() => writeHabits(habits)),
    appendEvent: (event) => db.run(INSERT_EVENT, eventParams(event)),
    setTaperLog: writeTaperLog,
    removeTaperLog: (dayKey) => db.run("DELETE FROM taper_logs WHERE day_key = ?", [dayKey]),
    replaceAll: (snapshot) =>
      db.transaction(async () => {
        await deleteEverything();
        if (snapshot.profile) await writeProfile(snapshot.profile);
        await writeSettings(snapshot.settings);
        await writeHabits(snapshot.habits);
        for (const e of snapshot.events) await db.run(INSERT_EVENT, eventParams(e));
        for (const t of snapshot.taperLogs) await writeTaperLog(t);
      }),
    eraseAll: deleteEverything,
  };
}
