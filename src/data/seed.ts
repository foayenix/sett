import type { Exercise, MuscleGroup } from './types';

// A small curated seed of common lifts. Every one is fully renameable and
// editable by the user, and they can add their own — this is only a starting
// point so the first session isn't a blank slate.

type Seed = Omit<Exercise, 'id' | 'isCustom' | 'createdAt'>;

const SEEDS: Seed[] = [
  { name: 'Bench press', category: 'Push', loadType: 'barbell', step: 2.5, muscle: 'chest' },
  { name: 'Overhead press', category: 'Push', loadType: 'barbell', step: 2.5, muscle: 'shoulders' },
  { name: 'Incline DB press', category: 'Push', loadType: 'dumbbell', step: 2, muscle: 'chest' },
  { name: 'Weighted dip', category: 'Push', loadType: 'bodyweight', step: 2.5, muscle: 'chest' },
  { name: 'Cable fly', category: 'Push', loadType: 'machine', step: 2.5, muscle: 'chest' },

  { name: 'Deadlift', category: 'Pull', loadType: 'barbell', step: 5, muscle: 'back' },
  { name: 'Barbell row', category: 'Pull', loadType: 'barbell', step: 2.5, muscle: 'back' },
  { name: 'Weighted pull-up', category: 'Pull', loadType: 'bodyweight', step: 2.5, muscle: 'back' },
  { name: 'Face pull', category: 'Pull', loadType: 'machine', step: 2.5, muscle: 'shoulders' },

  { name: 'Back squat', category: 'Lower', loadType: 'barbell', step: 5, muscle: 'legs' },
  { name: 'Romanian deadlift', category: 'Lower', loadType: 'barbell', step: 2.5, muscle: 'legs' },
  { name: 'Leg press', category: 'Lower', loadType: 'machine', step: 5, muscle: 'legs' },
  { name: 'Walking lunge', category: 'Lower', loadType: 'dumbbell', step: 2, muscle: 'legs' },

  { name: 'Hanging leg raise', category: 'Core', loadType: 'bodyweight', step: 2.5, muscle: 'core' },
  { name: 'Ab wheel', category: 'Core', loadType: 'bodyweight', step: 0, muscle: 'core' },
];

export function seedExercises(now = Date.now()): Exercise[] {
  return SEEDS.map((s, i) => ({
    ...s,
    id: `seed-${i}`,
    isCustom: false,
    createdAt: now + i,
  }));
}

/** Muscle tags for the seed list, keyed by seed id — used to back-fill
 *  records seeded before tags existed. */
export function seedMuscleById(): Map<string, MuscleGroup> {
  return new Map(SEEDS.map((s, i) => [`seed-${i}`, s.muscle!]));
}

/** The full tag vocabulary, in display order. */
export const MUSCLE_GROUPS: MuscleGroup[] = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core'];

// Suggested quick stamps for the long tail. Also user-extensible in practice.
export const STAMP_PRESETS: { name: string; durationMin: number }[] = [
  { name: 'Run', durationMin: 30 },
  { name: 'Walk', durationMin: 20 },
  { name: 'Mobility', durationMin: 15 },
];
