import type { LiftEntry, SetRecord } from './types';

// The one piece of "smart". Kept deliberately simple and inspectable so the
// "why?" explanation is always literally true — never a paraphrase of a black box.
//
// Rule: linear progression.
//   If every working set last time hit its rep target, add one step.
//   Otherwise, repeat last time's top load.
// The user can always override; this only ever offers.

export interface Suggestion {
  weight: number;
  reps: number;
  /** True when we added a step; false when repeating. */
  advanced: boolean;
  /** A short line for the ghosted prefill. */
  line: string;
  /** The full, plain-language reasoning shown on "why?". */
  reason: string;
}

/** The heaviest set performed last time — the anchor for a suggestion. */
function topSet(sets: SetRecord[]): SetRecord | null {
  const done = sets.filter((s) => s.reps > 0);
  if (done.length === 0) return null;
  return done.reduce((best, s) => (s.weight > best.weight ? s : best), done[0]);
}

function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

/**
 * Suggest the next set for an exercise the user has already chosen to do,
 * given how they did it last time. Returns null when there is no history yet.
 */
export function suggestNext(last: LiftEntry | null, step: number): Suggestion | null {
  if (!last) return null;
  const top = topSet(last.sets);
  if (!top) return null;

  const target = last.targetReps || top.reps;
  // "All reps hit" means every working set reached the target.
  const working = last.sets.filter((s) => s.reps > 0);
  const allHit = working.length > 0 && working.every((s) => s.reps >= target);

  if (allHit) {
    const weight = Math.round((top.weight + step) * 100) / 100;
    return {
      weight,
      reps: target,
      advanced: true,
      line: `try ${fmt(weight)} — +${fmt(step)} from last time`,
      reason: `+${fmt(step)} kg because you hit all ${target} reps on every set last time (${fmt(
        top.weight,
      )} kg × ${top.reps}). Wave it away to set your own.`,
    };
  }

  return {
    weight: top.weight,
    reps: target,
    advanced: false,
    line: `try ${fmt(top.weight)} — same as last time`,
    reason: `Repeating ${fmt(top.weight)} kg because you didn't hit all ${target} reps last time. Clear it once the reps are there. Wave it away to set your own.`,
  };
}
