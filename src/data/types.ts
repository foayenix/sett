// SETT data model. Named by what the user controls — a set, a session, last time —
// never by how it's stored.

/** How an exercise carries load, so the Now surface knows what to show. */
export type LoadType = 'barbell' | 'dumbbell' | 'bodyweight' | 'machine';

/** An optional muscle-group tag, used only to narrow the Library's search. */
export type MuscleGroup = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core';

export interface Exercise {
  id: string;
  name: string;
  /** A calm grouping — Push / Pull / Lower / Core. User-editable. */
  category: string;
  loadType: LoadType;
  /** Increment used by the +/- steppers and the progression rule, in kg. */
  step: number;
  /** True once the user has renamed a seed or added their own. */
  isCustom: boolean;
  /** Remembered rest length between sets of this exercise, in seconds.
   *  Updated whenever the user adjusts the timer mid-rest. */
  restSeconds?: number;
  /** Optional muscle-group tag. Seeds come pre-tagged; user exercises may
   *  carry one or stay untagged. */
  muscle?: MuscleGroup;
  archived?: boolean;
  createdAt: number;
}

/** One set as it was actually performed. */
export interface SetRecord {
  weight: number;
  reps: number;
}

/** A structured lift inside a session. Name is snapshotted so history never
 *  rewrites itself if the exercise is later renamed. */
export interface LiftEntry {
  id: string;
  exerciseId: string;
  name: string;
  loadType: LoadType;
  /** The reps the user was aiming for, used by the progression rule. */
  targetReps: number;
  sets: SetRecord[];
}

/** The long tail — "did this, this long." A run, a walk, ten minutes of mobility. */
export interface StampEntry {
  id: string;
  name: string;
  durationMin: number;
  note?: string;
}

export interface Session {
  id: string;
  /** ISO date (YYYY-MM-DD) the session belongs to. */
  date: string;
  startedAt: number;
  endedAt: number | null;
  /** A plain focus name — "Push", "Pull", "Zone 2". Derived, user can override. */
  focus: string;
  lifts: LiftEntry[];
  stamps: StampEntry[];
  note?: string;
  /** True once the session is finished ("sealed"). */
  sealed: boolean;
}

/** One bodyweight reading — a date and a single number, nothing else. */
export interface BodyweightEntry {
  id: string;
  /** ISO date (YYYY-MM-DD) the reading belongs to. */
  date: string;
  /** In kg — the app's one unit convention. */
  weightKg: number;
  loggedAt: number;
}

export interface Meta {
  key: string;
  value: unknown;
}
