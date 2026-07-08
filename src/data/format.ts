import type { LiftEntry, Session, SetRecord } from './types';

const WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export function todayISO(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** "TUE 07 JUL" — the ledger's date stamp. */
export function stampDate(iso: string): string {
  const d = parseISO(iso);
  return `${WD[d.getDay()]} ${String(d.getDate()).padStart(2, '0')} ${MON[d.getMonth()]}`;
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Trim trailing zeros: 102.50 -> "102.5", 60 -> "60". */
export function num(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

/** minutes -> "58 min". */
export function mins(m: number): string {
  return `${Math.max(0, Math.round(m))} min`;
}

/** seconds -> "01:38" */
export function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

/** Group a big number with thin spaces: 8940 -> "8 940". */
export function grouped(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** The heaviest set in an entry — the top set. */
export function topSet(sets: SetRecord[]): SetRecord | null {
  const done = sets.filter((s) => s.reps > 0);
  if (done.length === 0) return null;
  return done.reduce((best, s) => (s.weight > best.weight ? s : best), done[0]);
}

export function entryVolume(entry: LiftEntry): number {
  return entry.sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
}

export function sessionVolume(s: Session): number {
  return s.lifts.reduce((sum, l) => sum + entryVolume(l), 0);
}

export function sessionSetCount(s: Session): number {
  return s.lifts.reduce((n, l) => n + l.sets.filter((set) => set.reps > 0).length, 0);
}

export function sessionMinutes(s: Session): number {
  if (!s.endedAt) return 0;
  return Math.round((s.endedAt - s.startedAt) / 60000);
}

/** A compact "5 × 5" scheme label from an entry's sets. */
export function schemeLabel(entry: LiftEntry): string {
  const done = entry.sets.filter((s) => s.reps > 0);
  if (done.length === 0) return '—';
  const reps = done.map((s) => s.reps);
  const allSame = reps.every((r) => r === reps[0]);
  return allSame ? `${done.length} × ${reps[0]}` : `${done.length} sets`;
}

/** "+15 × 6" for bodyweight, "102.5 kg" load summary for the top set. */
export function loadLabel(entry: LiftEntry): string {
  const t = topSet(entry.sets);
  if (!t) return '—';
  if (entry.loadType === 'bodyweight') {
    return t.weight > 0 ? `+${num(t.weight)} kg` : 'bodyweight';
  }
  return `${num(t.weight)} kg`;
}

/** How a single set reads in the detail chips: "180×3" or "+15×6". */
export function setChip(entry: LiftEntry, s: SetRecord): string {
  if (entry.loadType === 'bodyweight') {
    return `${s.weight > 0 ? '+' + num(s.weight) : 'bw'}×${s.reps}`;
  }
  return `${num(s.weight)}×${s.reps}`;
}

export interface Headline {
  num: string;
  unit: string;
  caption: string;
  isPR: boolean;
}

/**
 * The one number that carries a ledger entry — the session's top set, or for a
 * stamp-only session, its duration. `prSet` holds the exercise ids that set an
 * all-time top in this session.
 */
export function sessionHeadline(s: Session, prSet?: Set<string>): Headline {
  const loaded = s.lifts.filter((l) => topSet(l.sets));
  if (loaded.length > 0) {
    // Signature lift: the heaviest top set in the session.
    const signature = loaded.reduce((best, l) => {
      const bt = topSet(best.sets)!;
      const lt = topSet(l.sets)!;
      return lt.weight > bt.weight ? l : best;
    });
    const t = topSet(signature.sets)!;
    const prefix = signature.loadType === 'bodyweight' && t.weight > 0 ? '+' : '';
    return {
      num: `${prefix}${num(t.weight)}`,
      unit: signature.loadType === 'bodyweight' && t.weight === 0 ? 'reps' : 'kg',
      caption: `${signature.name} · top set ${prefix}${num(t.weight)} × ${t.reps}`,
      isPR: prSet?.has(signature.exerciseId) ?? false,
    };
  }
  if (s.stamps.length > 0) {
    const st = s.stamps[0];
    return {
      num: String(Math.round(st.durationMin)),
      unit: 'min',
      caption: st.note ? `${st.name} · ${st.note}` : st.name,
      isPR: false,
    };
  }
  return { num: '0', unit: '', caption: '', isPR: false };
}

/**
 * Derive a plain focus name for a session from its exercises' categories,
 * unless the user has set one. "Push", "Pull", "Mixed", "Zone 2"…
 */
export function deriveFocus(categories: string[]): string {
  if (categories.length === 0) return 'Session';
  const counts = new Map<string, number>();
  for (const c of categories) counts.set(c, (counts.get(c) ?? 0) + 1);
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (sorted.length === 1) return sorted[0][0];
  // One category clearly dominant → name it, else "Mixed".
  if (sorted[0][1] >= categories.length * 0.6) return sorted[0][0];
  return 'Mixed';
}
