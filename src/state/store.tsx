import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { BodyweightEntry, Exercise, LiftEntry, MuscleGroup, Session, SetRecord, StampEntry } from '../data/types';
import * as db from '../data/db';
import { computePRs, type PRInfo } from '../data/derive';
import { deriveFocus, todayISO } from '../data/format';
import { uid } from '../data/uid';
import { buildSampleSessions } from '../data/sample';
import { buildBackup, type BackupFile } from '../data/backup';

interface StoreValue {
  ready: boolean;
  exercises: Exercise[];
  sessions: Session[]; // sealed record, newest first
  bodyweight: BodyweightEntry[]; // its own quiet strand, newest first
  active: Session | null; // the live session, if one is running
  prs: PRInfo;

  // live session lifecycle
  startSession: () => void;
  addLift: (exercise: Exercise) => LiftEntry;
  logSet: (liftId: string, set: SetRecord) => void;
  removeLastSet: (liftId: string) => void;
  addStamp: (stamp: Omit<StampEntry, 'id'>) => void;
  quickStamp: (stamp: Omit<StampEntry, 'id'>) => void;
  setFocus: (focus: string) => void;
  setNote: (note: string) => void;
  sealSession: () => Session | null;
  discardSession: () => void;

  // the record, after the fact
  updateSessionNote: (sessionId: string, note: string) => void;
  logBodyweight: (date: string, weightKg: number) => void;

  // exercises
  addExercise: (name: string, category: string, loadType: Exercise['loadType'], step: number, muscle?: MuscleGroup) => Exercise;
  updateExercise: (id: string, patch: Partial<Exercise>) => void;
  /** Remember a rest length for an exercise — not a user edit, so it never
   *  flips the exercise to custom. */
  setRestSeconds: (id: string, seconds: number) => void;

  // reads
  lastEntryFor: (exerciseId: string) => LiftEntry | null;

  // record management
  loadSample: () => Promise<void>;
  clearRecord: () => Promise<void>;
  exportRecord: () => Promise<BackupFile>;
  importRecord: (file: BackupFile, mode: 'replace' | 'merge') => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [bodyweight, setBodyweight] = useState<BodyweightEntry[]>([]);
  const [active, setActive] = useState<Session | null>(null);

  // Keep a ref of the live session so persistence effects always see the latest.
  const activeRef = useRef<Session | null>(null);
  activeRef.current = active;

  // ---- boot ---------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await db.ensureSeeded();
      await db.ensureMuscleTags();
      const [ex, ss, bw, draft] = await Promise.all([
        db.allExercises(),
        db.sealedSessions(),
        db.allBodyweight(),
        db.getMeta<Session>('activeDraft'),
      ]);
      if (cancelled) return;
      setExercises(ex);
      setSessions(ss);
      setBodyweight(bw);
      if (draft && !draft.sealed) setActive(draft);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist the live draft so a reload mid-session resumes where it left off.
  useEffect(() => {
    if (!ready) return;
    db.setMeta('activeDraft', active ?? null);
  }, [active, ready]);

  const refreshExercises = useCallback(async () => {
    setExercises(await db.allExercises());
  }, []);

  // ---- live session -------------------------------------------------------

  const startSession = useCallback(() => {
    if (activeRef.current) return; // already running
    const now = Date.now();
    setActive({
      id: uid(),
      date: todayISO(),
      startedAt: now,
      endedAt: null,
      focus: '',
      lifts: [],
      stamps: [],
      note: '',
      sealed: false,
    });
  }, []);

  const addLift = useCallback((exercise: Exercise): LiftEntry => {
    const entry: LiftEntry = {
      id: uid(),
      exerciseId: exercise.id,
      name: exercise.name,
      loadType: exercise.loadType,
      targetReps: 0,
      sets: [],
    };
    setActive((prev) => {
      const base: Session =
        prev ?? {
          id: uid(),
          date: todayISO(),
          startedAt: Date.now(),
          endedAt: null,
          focus: '',
          lifts: [],
          stamps: [],
          note: '',
          sealed: false,
        };
      return { ...base, lifts: [...base.lifts, entry] };
    });
    return entry;
  }, []);

  const logSet = useCallback((liftId: string, set: SetRecord) => {
    setActive((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        lifts: prev.lifts.map((l) =>
          l.id === liftId
            ? { ...l, targetReps: l.targetReps || set.reps, sets: [...l.sets, set] }
            : l,
        ),
      };
    });
  }, []);

  const removeLastSet = useCallback((liftId: string) => {
    setActive((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        lifts: prev.lifts.map((l) =>
          l.id === liftId ? { ...l, sets: l.sets.slice(0, -1) } : l,
        ),
      };
    });
  }, []);

  const addStamp = useCallback((stamp: Omit<StampEntry, 'id'>) => {
    setActive((prev) => {
      if (!prev) return prev;
      return { ...prev, stamps: [...prev.stamps, { ...stamp, id: uid() }] };
    });
  }, []);

  const setFocus = useCallback((focus: string) => {
    setActive((prev) => (prev ? { ...prev, focus } : prev));
  }, []);

  const setNote = useCallback((note: string) => {
    setActive((prev) => (prev ? { ...prev, note } : prev));
  }, []);

  const finalizeFocus = (s: Session, exs: Exercise[]): string => {
    if (s.focus.trim()) return s.focus.trim();
    const cats = s.lifts.map((l) => exs.find((e) => e.id === l.exerciseId)?.category ?? 'Session');
    if (s.lifts.length === 0 && s.stamps.length > 0) return s.stamps[0].name;
    return deriveFocus(cats);
  };

  const sealSession = useCallback((): Session | null => {
    const cur = activeRef.current;
    if (!cur) return null;
    // Drop empty lifts (added but never logged) so the record stays honest.
    const lifts = cur.lifts.filter((l) => l.sets.some((s) => s.reps > 0));
    if (lifts.length === 0 && cur.stamps.length === 0) {
      // Nothing was recorded — discard rather than seal an empty page.
      setActive(null);
      return null;
    }
    const sealed: Session = {
      ...cur,
      lifts,
      endedAt: Date.now(),
      focus: finalizeFocus({ ...cur, lifts }, exercises),
      sealed: true,
    };
    setActive(null);
    (async () => {
      await db.putSession(sealed);
      setSessions(await db.sealedSessions());
    })();
    return sealed;
  }, [exercises]);

  const quickStamp = useCallback(
    (stamp: Omit<StampEntry, 'id'>) => {
      const now = Date.now();
      const sealed: Session = {
        id: uid(),
        date: todayISO(),
        startedAt: now - stamp.durationMin * 60000,
        endedAt: now,
        focus: stamp.name,
        lifts: [],
        stamps: [{ ...stamp, id: uid() }],
        note: '',
        sealed: true,
      };
      (async () => {
        await db.putSession(sealed);
        setSessions(await db.sealedSessions());
      })();
    },
    [],
  );

  const discardSession = useCallback(() => setActive(null), []);

  // ---- the record, after the fact ------------------------------------------

  // A note is pure context for the user's future self — settable at seal time
  // or edited later from the session's page. Never analyzed.
  const updateSessionNote = useCallback((sessionId: string, note: string) => {
    (async () => {
      const all = await db.allSessions();
      const cur = all.find((s) => s.id === sessionId);
      if (!cur) return;
      await db.putSession({ ...cur, note: note.trim() || undefined });
      setSessions(await db.sealedSessions());
    })();
  }, []);

  const logBodyweight = useCallback((date: string, weightKg: number) => {
    if (!(weightKg > 0)) return;
    const entry: BodyweightEntry = {
      id: uid(),
      date,
      weightKg: Math.round(weightKg * 10) / 10,
      loggedAt: Date.now(),
    };
    (async () => {
      await db.putBodyweight(entry);
      setBodyweight(await db.allBodyweight());
    })();
  }, []);

  // ---- exercises ----------------------------------------------------------

  const addExercise = useCallback(
    (name: string, category: string, loadType: Exercise['loadType'], step: number, muscle?: MuscleGroup): Exercise => {
      const ex: Exercise = {
        id: uid(),
        name: name.trim(),
        category: category.trim() || 'Other',
        loadType,
        step,
        muscle,
        isCustom: true,
        createdAt: Date.now(),
      };
      (async () => {
        await db.putExercise(ex);
        await refreshExercises();
      })();
      return ex;
    },
    [refreshExercises],
  );

  const updateExercise = useCallback(
    (id: string, patch: Partial<Exercise>) => {
      const cur = exercises.find((e) => e.id === id);
      if (!cur) return;
      const next = { ...cur, ...patch, isCustom: true };
      (async () => {
        await db.putExercise(next);
        await refreshExercises();
      })();
    },
    [exercises, refreshExercises],
  );

  const setRestSeconds = useCallback(
    (id: string, seconds: number) => {
      const cur = exercises.find((e) => e.id === id);
      if (!cur || cur.restSeconds === seconds) return;
      const next = { ...cur, restSeconds: seconds };
      (async () => {
        await db.putExercise(next);
        await refreshExercises();
      })();
    },
    [exercises, refreshExercises],
  );

  // ---- reads --------------------------------------------------------------

  const lastEntryFor = useCallback(
    (exerciseId: string): LiftEntry | null => {
      for (const s of sessions) {
        const match = [...s.lifts].reverse().find((l) => l.exerciseId === exerciseId);
        if (match && match.sets.some((set) => set.reps > 0)) return match;
      }
      return null;
    },
    [sessions],
  );

  // ---- record management --------------------------------------------------

  const loadSample = useCallback(async () => {
    const ex = await db.allExercises();
    const samples = buildSampleSessions(ex);
    for (const s of samples) await db.putSession(s);
    setSessions(await db.sealedSessions());
  }, []);

  const clearRecord = useCallback(async () => {
    await db.clearRecord();
    setSessions(await db.sealedSessions());
  }, []);

  const exportRecord = useCallback(async (): Promise<BackupFile> => {
    const all = await db.exportRecord();
    return buildBackup(all.exercises, all.sessions, all.bodyweight);
  }, []);

  const importRecord = useCallback(async (file: BackupFile, mode: 'replace' | 'merge') => {
    await db.importRecord(file, mode);
    setExercises(await db.allExercises());
    setSessions(await db.sealedSessions());
    setBodyweight(await db.allBodyweight());
  }, []);

  const prs = useMemo(() => computePRs(sessions), [sessions]);

  const value: StoreValue = {
    ready,
    exercises,
    sessions,
    bodyweight,
    active,
    prs,
    startSession,
    addLift,
    logSet,
    removeLastSet,
    addStamp,
    quickStamp,
    setFocus,
    setNote,
    sealSession,
    discardSession,
    updateSessionNote,
    logBodyweight,
    addExercise,
    updateExercise,
    setRestSeconds,
    lastEntryFor,
    loadSample,
    clearRecord,
    exportRecord,
    importRecord,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
