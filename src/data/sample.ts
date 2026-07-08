import type { Exercise, LiftEntry, Session, SetRecord } from './types';
import { deriveFocus, todayISO } from './format';
import { uid } from './uid';

// An optional, honestly-labeled sample record so the Library can be seen full.
// Not fabricated metrics — just a plausible past the user can clear at any time.

function sets(weight: number, reps: number[]): SetRecord[] {
  return reps.map((r) => ({ weight, reps: r }));
}

function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return todayISO(d);
}

interface LiftSpec {
  name: string;
  target: number;
  sets: SetRecord[];
}

interface SessionSpec {
  daysAgo: number;
  minutes: number;
  lifts: LiftSpec[];
  note?: string;
  stamp?: { name: string; durationMin: number; note?: string };
  focus?: string;
}

// A ~4-week record: a push/pull/lower split with the bench and deadlift trending up.
const SPECS: SessionSpec[] = [
  {
    daysAgo: 0,
    minutes: 58,
    note: '+2.5 kg on the bench since last week.',
    lifts: [
      { name: 'Bench press', target: 5, sets: sets(102.5, [5, 5, 5, 5, 5]) },
      { name: 'Overhead press', target: 6, sets: sets(60, [6, 6, 6, 6]) },
      { name: 'Incline DB press', target: 10, sets: sets(34, [10, 10, 9]) },
      { name: 'Cable fly', target: 15, sets: sets(22, [15, 15, 14]) },
    ],
  },
  {
    daysAgo: 2,
    minutes: 61,
    note: 'All-time deadlift. Bar speed still honest.',
    lifts: [
      { name: 'Deadlift', target: 3, sets: sets(180, [3, 3, 3]) },
      { name: 'Weighted pull-up', target: 6, sets: sets(15, [6, 6, 6, 5]) },
      { name: 'Barbell row', target: 8, sets: sets(90, [8, 8, 8, 8]) },
      { name: 'Face pull', target: 15, sets: sets(25, [15, 15, 15]) },
    ],
  },
  {
    daysAgo: 3,
    minutes: 43,
    focus: 'Zone 2',
    lifts: [],
    stamp: { name: 'Easy run', durationMin: 43, note: '7.1 km · 5:59 /km' },
  },
  {
    daysAgo: 5,
    minutes: 66,
    lifts: [
      { name: 'Back squat', target: 5, sets: sets(142.5, [5, 5, 5, 5]) },
      { name: 'Romanian deadlift', target: 8, sets: sets(120, [8, 8, 8]) },
      { name: 'Leg press', target: 12, sets: sets(220, [12, 12, 11]) },
      { name: 'Hanging leg raise', target: 12, sets: sets(0, [12, 12, 10]) },
    ],
  },
  {
    daysAgo: 7,
    minutes: 56,
    lifts: [
      { name: 'Bench press', target: 5, sets: sets(100, [5, 5, 5, 5, 5]) },
      { name: 'Overhead press', target: 6, sets: sets(57.5, [6, 6, 6, 5]) },
      { name: 'Weighted dip', target: 8, sets: sets(10, [8, 8, 8]) },
    ],
  },
  {
    daysAgo: 9,
    minutes: 34,
    focus: 'Mobility',
    lifts: [],
    stamp: { name: 'Mobility', durationMin: 20, note: 'Hips and t-spine.' },
  },
  {
    daysAgo: 10,
    minutes: 59,
    lifts: [
      { name: 'Deadlift', target: 3, sets: sets(175, [3, 3, 3]) },
      { name: 'Barbell row', target: 8, sets: sets(87.5, [8, 8, 8, 7]) },
      { name: 'Weighted pull-up', target: 6, sets: sets(12.5, [6, 6, 6, 6]) },
    ],
  },
  {
    daysAgo: 14,
    minutes: 62,
    lifts: [
      { name: 'Back squat', target: 5, sets: sets(140, [5, 5, 5, 5]) },
      { name: 'Romanian deadlift', target: 8, sets: sets(117.5, [8, 8, 8]) },
      { name: 'Walking lunge', target: 12, sets: sets(24, [12, 12, 12]) },
    ],
  },
  {
    daysAgo: 16,
    minutes: 54,
    lifts: [
      { name: 'Bench press', target: 5, sets: sets(97.5, [5, 5, 5, 4]) },
      { name: 'Incline DB press', target: 10, sets: sets(32, [10, 10, 10]) },
      { name: 'Cable fly', target: 15, sets: sets(20, [15, 15, 15]) },
    ],
  },
  {
    daysAgo: 21,
    minutes: 60,
    lifts: [
      { name: 'Bench press', target: 5, sets: sets(97.5, [5, 5, 5, 5]) },
      { name: 'Overhead press', target: 6, sets: sets(57.5, [6, 6, 6, 6]) },
    ],
  },
];

export function buildSampleSessions(exercises: Exercise[]): Session[] {
  const byName = new Map(exercises.map((e) => [e.name, e]));

  return SPECS.map((spec) => {
    const startBase = new Date();
    startBase.setDate(startBase.getDate() - spec.daysAgo);
    startBase.setHours(18, 0, 0, 0);
    const startedAt = startBase.getTime();
    const endedAt = startedAt + spec.minutes * 60000;

    const lifts: LiftEntry[] = spec.lifts.map((ls) => {
      const ex = byName.get(ls.name);
      return {
        id: uid(),
        exerciseId: ex?.id ?? `unknown-${ls.name}`,
        name: ls.name,
        loadType: ex?.loadType ?? 'barbell',
        targetReps: ls.target,
        sets: ls.sets,
      };
    });

    const focus =
      spec.focus ?? deriveFocus(spec.lifts.map((l) => byName.get(l.name)?.category ?? 'Session'));

    return {
      id: uid(),
      date: isoDaysAgo(spec.daysAgo),
      startedAt,
      endedAt,
      focus,
      lifts,
      stamps: spec.stamp
        ? [{ id: uid(), name: spec.stamp.name, durationMin: spec.stamp.durationMin, note: spec.stamp.note }]
        : [],
      note: spec.note,
      sealed: true,
    };
  });
}
