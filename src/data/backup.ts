import type { BodyweightEntry, Exercise, Session } from './types';

// Manual, user-controlled backup. The record lives only in this browser's
// IndexedDB; exporting writes all of it to one human-readable JSON file, and
// importing reads such a file back. Validation is strict and up-front: a file
// either matches this shape entirely, or nothing at all is written.

export interface BackupFile {
  app: 'sett';
  format: 1;
  exportedAt: string;
  exercises: Exercise[];
  sessions: Session[];
  bodyweight: BodyweightEntry[];
}

export function buildBackup(
  exercises: Exercise[],
  sessions: Session[],
  bodyweight: BodyweightEntry[],
): BackupFile {
  return {
    app: 'sett',
    format: 1,
    exportedAt: new Date().toISOString(),
    exercises,
    sessions,
    bodyweight,
  };
}

// ---- structural validation --------------------------------------------------

const LOAD_TYPES = new Set(['barbell', 'dumbbell', 'bodyweight', 'machine']);
const MUSCLES = new Set(['chest', 'back', 'legs', 'shoulders', 'arms', 'core']);

const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';
const isRec = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isISODate = (v: unknown): v is string => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);

function isExercise(v: unknown): boolean {
  if (!isRec(v)) return false;
  return (
    isStr(v.id) &&
    isStr(v.name) &&
    isStr(v.category) &&
    isStr(v.loadType) &&
    LOAD_TYPES.has(v.loadType) &&
    isNum(v.step) &&
    isBool(v.isCustom) &&
    isNum(v.createdAt) &&
    (v.restSeconds === undefined || isNum(v.restSeconds)) &&
    (v.muscle === undefined || (isStr(v.muscle) && MUSCLES.has(v.muscle))) &&
    (v.archived === undefined || isBool(v.archived))
  );
}

function isSet(v: unknown): boolean {
  return isRec(v) && isNum(v.weight) && isNum(v.reps);
}

function isLift(v: unknown): boolean {
  if (!isRec(v)) return false;
  return (
    isStr(v.id) &&
    isStr(v.exerciseId) &&
    isStr(v.name) &&
    isStr(v.loadType) &&
    LOAD_TYPES.has(v.loadType) &&
    isNum(v.targetReps) &&
    Array.isArray(v.sets) &&
    v.sets.every(isSet)
  );
}

function isStamp(v: unknown): boolean {
  if (!isRec(v)) return false;
  return isStr(v.id) && isStr(v.name) && isNum(v.durationMin) && (v.note === undefined || isStr(v.note));
}

function isSession(v: unknown): boolean {
  if (!isRec(v)) return false;
  return (
    isStr(v.id) &&
    isISODate(v.date) &&
    isNum(v.startedAt) &&
    (v.endedAt === null || isNum(v.endedAt)) &&
    isStr(v.focus) &&
    Array.isArray(v.lifts) &&
    v.lifts.every(isLift) &&
    Array.isArray(v.stamps) &&
    v.stamps.every(isStamp) &&
    (v.note === undefined || isStr(v.note)) &&
    isBool(v.sealed)
  );
}

function isBodyweight(v: unknown): boolean {
  if (!isRec(v)) return false;
  return isStr(v.id) && isISODate(v.date) && isNum(v.weightKg) && isNum(v.loggedAt);
}

export type ValidationResult = { ok: true; file: BackupFile } | { ok: false; error: string };

/** Check an unknown parsed JSON value against the export shape, entirely,
 *  before a single record is written. */
export function validateBackup(data: unknown): ValidationResult {
  if (!isRec(data)) return { ok: false, error: 'not a JSON object' };
  if (data.app !== 'sett') return { ok: false, error: 'not a SETT export' };
  if (data.format !== 1) return { ok: false, error: `unknown format ${String(data.format)}` };
  if (!Array.isArray(data.exercises)) return { ok: false, error: 'exercises is not a list' };
  if (!Array.isArray(data.sessions)) return { ok: false, error: 'sessions is not a list' };
  if (!Array.isArray(data.bodyweight)) return { ok: false, error: 'bodyweight is not a list' };

  const badEx = data.exercises.findIndex((e) => !isExercise(e));
  if (badEx >= 0) return { ok: false, error: `exercise ${badEx + 1} is not shaped like an exercise` };
  const badSe = data.sessions.findIndex((s) => !isSession(s));
  if (badSe >= 0) return { ok: false, error: `session ${badSe + 1} is not shaped like a session` };
  const badBw = data.bodyweight.findIndex((b) => !isBodyweight(b));
  if (badBw >= 0) return { ok: false, error: `bodyweight entry ${badBw + 1} is not shaped like one` };

  return { ok: true, file: data as unknown as BackupFile };
}
