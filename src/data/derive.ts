import type { Session } from './types';
import { topSet } from './format';

// Cross-session reads. Honest recall over analytics: these numbers serve
// reassurance ("it's all here, in order"), never hype.

export interface PRInfo {
  /** exerciseId -> the session id where its all-time heaviest top set was first reached. */
  bySession: Map<string, Set<string>>;
}

/**
 * For each exercise, find the session that holds its all-time heaviest set.
 * Ties go to the earliest — a record is set the first time it's reached.
 */
export function computePRs(sessions: Session[]): PRInfo {
  // Walk oldest → newest so the first time a weight is reached wins the PR.
  const chronological = [...sessions].sort((a, b) => a.startedAt - b.startedAt);
  const best = new Map<string, { weight: number; sessionId: string }>();

  for (const s of chronological) {
    for (const l of s.lifts) {
      if (l.loadType === 'bodyweight') continue; // PRs read as "real weight moved"
      const t = topSet(l.sets);
      if (!t) continue;
      const prev = best.get(l.exerciseId);
      if (!prev || t.weight > prev.weight) {
        best.set(l.exerciseId, { weight: t.weight, sessionId: s.id });
      }
    }
  }

  const bySession = new Map<string, Set<string>>();
  for (const [exerciseId, { sessionId }] of best) {
    if (!bySession.has(sessionId)) bySession.set(sessionId, new Set());
    bySession.get(sessionId)!.add(exerciseId);
  }
  return { bySession };
}

export interface HeadLine {
  num: string;
  unit: string;
  caption: string;
  isPR: boolean;
}

export interface DayDot {
  wd: string;
  dn: string;
  active: boolean;
  label: string;
  iso: string;
}

/** The last `count` calendar days, marked with what (if anything) was recorded. */
export function lastDays(sessions: Session[], count: number, now = new Date()): DayDot[] {
  const WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const byDate = new Map<string, Session[]>();
  for (const s of sessions) {
    if (!byDate.has(s.date)) byDate.set(s.date, []);
    byDate.get(s.date)!.push(s);
  }

  const out: DayDot[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${day}`;
    const daySessions = byDate.get(iso) ?? [];
    out.push({
      wd: WD[d.getDay()],
      dn: day,
      active: daySessions.length > 0,
      label: daySessions.length > 0 ? daySessions[0].focus : '',
      iso,
    });
  }
  return out;
}
