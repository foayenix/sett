import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { BodyweightEntry, Exercise, LiftEntry, Meta, Session } from './types';
import { seedExercises, seedMuscleById } from './seed';

// Local-first: everything the record contains lives here in IndexedDB. No login,
// no account, no backend calls for core data. The record survives reloads and is
// genuinely the user's own.

interface SettDB extends DBSchema {
  exercises: {
    key: string;
    value: Exercise;
  };
  sessions: {
    key: string;
    value: Session;
    indexes: { 'by-date': string };
  };
  bodyweight: {
    key: string;
    value: BodyweightEntry;
  };
  meta: {
    key: string;
    value: Meta;
  };
}

const DB_NAME = 'sett';
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<SettDB>> | null = null;

function getDB(): Promise<IDBPDatabase<SettDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SettDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          db.createObjectStore('exercises', { keyPath: 'id' });
          const sessions = db.createObjectStore('sessions', { keyPath: 'id' });
          sessions.createIndex('by-date', 'date');
          db.createObjectStore('meta', { keyPath: 'key' });
        }
        if (oldVersion < 2) {
          db.createObjectStore('bodyweight', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

// ---- meta ------------------------------------------------------------------

export async function getMeta<T>(key: string): Promise<T | undefined> {
  const db = await getDB();
  const row = await db.get('meta', key);
  return row?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  const db = await getDB();
  await db.put('meta', { key, value });
}

// ---- one-time seeding ------------------------------------------------------

/** Seed the curated exercise list once, on first ever run. */
export async function ensureSeeded(): Promise<void> {
  const seeded = await getMeta<boolean>('seeded');
  if (seeded) return;
  const db = await getDB();
  const tx = db.transaction('exercises', 'readwrite');
  for (const ex of seedExercises()) {
    await tx.store.put(ex);
  }
  await tx.done;
  await setMeta('seeded', true);
}

/**
 * Back-fill muscle tags onto seed exercises created before tags existed.
 * Renamed seeds (isCustom) are left alone — the user may have made them
 * something else entirely; they can stay untagged.
 */
export async function ensureMuscleTags(): Promise<void> {
  const tagged = await getMeta<boolean>('muscleTagged');
  if (tagged) return;
  const byId = seedMuscleById();
  const db = await getDB();
  const tx = db.transaction('exercises', 'readwrite');
  for (const ex of await tx.store.getAll()) {
    const muscle = byId.get(ex.id);
    if (muscle && !ex.isCustom && !ex.muscle) {
      await tx.store.put({ ...ex, muscle });
    }
  }
  await tx.done;
  await setMeta('muscleTagged', true);
}

// ---- exercises -------------------------------------------------------------

export async function allExercises(): Promise<Exercise[]> {
  const db = await getDB();
  const list = await db.getAll('exercises');
  return list
    .filter((e) => !e.archived)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function putExercise(ex: Exercise): Promise<void> {
  const db = await getDB();
  await db.put('exercises', ex);
}

// ---- sessions --------------------------------------------------------------

export async function allSessions(): Promise<Session[]> {
  const db = await getDB();
  const list = await db.getAll('sessions');
  // Newest first — the archive reads from now, backwards.
  return list.sort((a, b) => b.startedAt - a.startedAt);
}

export async function sealedSessions(): Promise<Session[]> {
  return (await allSessions()).filter((s) => s.sealed);
}

export async function putSession(s: Session): Promise<void> {
  const db = await getDB();
  await db.put('sessions', s);
}

export async function deleteSession(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('sessions', id);
}

/**
 * The most recent sealed set of a given exercise — "last time." Drives both the
 * ghosted previous value and the progression nudge.
 */
export async function lastEntryFor(exerciseId: string): Promise<LiftEntry | null> {
  const sessions = await sealedSessions(); // newest first
  for (const s of sessions) {
    // A session's lifts are in the order performed; take the last matching entry.
    const match = [...s.lifts].reverse().find((l) => l.exerciseId === exerciseId);
    if (match && match.sets.some((set) => set.reps > 0)) return match;
  }
  return null;
}

// ---- bodyweight -------------------------------------------------------------

export async function allBodyweight(): Promise<BodyweightEntry[]> {
  const db = await getDB();
  const list = await db.getAll('bodyweight');
  // Newest first, like the sessions strand.
  return list.sort((a, b) => (a.date === b.date ? b.loggedAt - a.loggedAt : b.date.localeCompare(a.date)));
}

export async function putBodyweight(entry: BodyweightEntry): Promise<void> {
  const db = await getDB();
  await db.put('bodyweight', entry);
}

export async function deleteBodyweight(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('bodyweight', id);
}

// ---- wipe (settings / testing) --------------------------------------------

export async function clearRecord(): Promise<void> {
  const db = await getDB();
  await db.clear('sessions');
}

// ---- export / import --------------------------------------------------------

/** Everything the record contains, unfiltered — for the export file. */
export async function exportRecord(): Promise<{
  exercises: Exercise[];
  sessions: Session[];
  bodyweight: BodyweightEntry[];
}> {
  const db = await getDB();
  const [exercises, sessions, bodyweight] = await Promise.all([
    db.getAll('exercises'),
    db.getAll('sessions'),
    db.getAll('bodyweight'),
  ]);
  return {
    exercises,
    sessions: sessions.sort((a, b) => b.startedAt - a.startedAt),
    bodyweight: bodyweight.sort((a, b) => b.date.localeCompare(a.date)),
  };
}

/**
 * Write a validated export back in. One transaction over all three stores:
 * either the whole file lands, or none of it does.
 * - replace: clears this device's record first and restores the file exactly.
 * - merge: keeps what's here; file entries with the same id overwrite.
 */
export async function importRecord(
  data: { exercises: Exercise[]; sessions: Session[]; bodyweight: BodyweightEntry[] },
  mode: 'replace' | 'merge',
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['exercises', 'sessions', 'bodyweight'], 'readwrite');
  const exercises = tx.objectStore('exercises');
  const sessions = tx.objectStore('sessions');
  const bodyweight = tx.objectStore('bodyweight');
  if (mode === 'replace') {
    await Promise.all([exercises.clear(), sessions.clear(), bodyweight.clear()]);
  }
  for (const e of data.exercises) await exercises.put(e);
  for (const s of data.sessions) await sessions.put(s);
  for (const b of data.bodyweight) await bodyweight.put(b);
  await tx.done;
  // The imported file brings its own exercises — never re-seed over them.
  await setMeta('seeded', true);
  await setMeta('muscleTagged', true);
}
