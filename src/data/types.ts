// SETT data model. Named by what the user controls — a set, a session, last time —
// never by how it's stored.

/** How an exercise carries load, so the Now surface knows what to show. */
export type LoadType = 'barbell' | 'dumbbell' | 'bodyweight' | 'machine';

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

export interface Meta {
  key: string;
  value: unknown;
}
