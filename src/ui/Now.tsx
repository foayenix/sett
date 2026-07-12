import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../state/store';
import type { LiftEntry } from '../data/types';
import { clock, num, stampDate, topSet } from '../data/format';
import { suggestNext, type Suggestion } from '../data/progression';
import { fireRestAlert, primeRestAlert } from './restAlert';
import { Sealed } from './Sealed';

interface Props {
  onExit: () => void;
  onAddExercise: () => void;
  onStamp: () => void;
  onDiscard: () => void;
}

const REST_SECONDS = 120;

export function Now({ onExit, onAddExercise, onStamp, onDiscard }: Props) {
  const store = useStore();
  const { active, exercises, lastEntryFor, logSet, sealSession, setRestSeconds } = store;

  const [currentLiftId, setCurrentLiftId] = useState<string | null>(null);
  const [sealed, setSealedSession] = useState<ReturnType<typeof sealSession>>(null);

  // Keep the current lift pointed at the most recently added one.
  const lifts = active?.lifts ?? [];
  useEffect(() => {
    if (lifts.length === 0) {
      setCurrentLiftId(null);
    } else if (!currentLiftId || !lifts.some((l) => l.id === currentLiftId)) {
      setCurrentLiftId(lifts[lifts.length - 1].id);
    }
  }, [lifts, currentLiftId]);

  if (sealed) {
    return <Sealed session={sealed} onDone={onExit} />;
  }

  if (!active) {
    return <NoSession onStart={onAddExercise} onBack={onExit} />;
  }

  const currentLift = lifts.find((l) => l.id === currentLiftId) ?? null;

  return (
    <div className="surface surface--instrument">
      {/* top bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'calc(22px + var(--safe-top)) 22px 8px' }}>
        <button
          className="mono"
          onClick={onExit}
          style={{ fontSize: 11, letterSpacing: '0.14em', color: 'var(--on-dark-faint)', background: 'none' }}
        >
          ‹ RECORD
        </button>
        <span className="mono" style={{ fontSize: 11, letterSpacing: '0.1em', color: 'var(--on-dark-faint)' }}>
          {(active.focus || 'SESSION').toUpperCase()} · {stampDate(active.date).split(' ').slice(1).join(' ')}
        </span>
      </div>

      {/* exercise switcher */}
      {lifts.length > 0 && (
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '4px 22px 0' }} className="no-scrollbar">
          {lifts.map((l) => (
            <button
              key={l.id}
              className="mono"
              onClick={() => setCurrentLiftId(l.id)}
              style={{
                whiteSpace: 'nowrap',
                fontSize: 10.5,
                letterSpacing: '0.06em',
                padding: '6px 11px',
                borderRadius: 9,
                border: '1px solid',
                borderColor: l.id === currentLiftId ? 'var(--signal)' : 'var(--dark-line)',
                color: l.id === currentLiftId ? 'var(--on-dark)' : 'var(--on-dark-faint)',
                background: l.id === currentLiftId ? 'rgba(31,107,116,0.14)' : 'none',
              }}
            >
              {l.name} · {l.sets.filter((s) => s.reps > 0).length}
            </button>
          ))}
          <button
            className="mono"
            onClick={onAddExercise}
            style={{
              whiteSpace: 'nowrap',
              fontSize: 10.5,
              letterSpacing: '0.06em',
              padding: '6px 11px',
              borderRadius: 9,
              border: '1px solid var(--dark-line)',
              color: 'var(--on-dark-faint)',
              background: 'none',
            }}
          >
            + EXERCISE
          </button>
        </div>
      )}

      {currentLift ? (
        <SetEntry
          key={currentLift.id}
          lift={currentLift}
          last={lastEntryFor(currentLift.exerciseId)}
          step={exercises.find((e) => e.id === currentLift.exerciseId)?.step ?? 2.5}
          restDefault={exercises.find((e) => e.id === currentLift.exerciseId)?.restSeconds ?? REST_SECONDS}
          onRestDefault={(s) => setRestSeconds(currentLift.exerciseId, s)}
          onLog={(weight, reps) => logSet(currentLift.id, { weight, reps })}
        />
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 30px' }}>
          <div className="serif" style={{ fontSize: 24, color: 'var(--on-dark-2)' }}>
            A set is running.
          </div>
          <div className="mono" style={{ marginTop: 10, fontSize: 12, color: 'var(--on-dark-faint)', letterSpacing: '0.04em' }}>
            Add the first exercise to begin logging.
          </div>
          <button className="btn-primary" style={{ marginTop: 24, alignSelf: 'flex-start' }} onClick={onAddExercise}>
            ADD AN EXERCISE
          </button>
        </div>
      )}

      {/* footer actions */}
      <div style={{ padding: '10px 22px calc(24px + var(--safe-bottom))' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, marginBottom: 6 }}>
          <button className="link-quiet" onClick={onStamp} style={{ color: 'var(--on-dark-faint)' }}>
            or stamp something else
          </button>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="mono"
            onClick={onDiscard}
            style={{
              flex: '0 0 auto',
              padding: '14px 16px',
              borderRadius: 13,
              border: '1px solid var(--dark-line)',
              color: 'var(--on-dark-faint)',
              fontSize: 10.5,
              letterSpacing: '0.12em',
              background: 'none',
            }}
          >
            DISCARD
          </button>
          <button
            className="mono"
            onClick={() => setSealedSession(sealSession())}
            style={{
              flex: 1,
              padding: '14px 0',
              borderRadius: 13,
              border: '1px solid var(--dark-border)',
              color: 'var(--on-dark)',
              fontSize: 12,
              letterSpacing: '0.16em',
              background: 'none',
            }}
          >
            SEAL SESSION ›
          </button>
        </div>
      </div>
    </div>
  );
}

function SetEntry({
  lift,
  last,
  step,
  restDefault,
  onRestDefault,
  onLog,
}: {
  lift: LiftEntry;
  last: LiftEntry | null;
  step: number;
  restDefault: number;
  onRestDefault: (seconds: number) => void;
  onLog: (weight: number, reps: number) => void;
}) {
  const loggedSets = lift.sets.filter((s) => s.reps > 0);
  const loggedCount = loggedSets.length;

  // The suggestion only appears for the first set — from the user's own history.
  const suggestion: Suggestion | null = useMemo(
    () => (loggedCount === 0 ? suggestNext(last, step) : null),
    [last, step, loggedCount],
  );

  // What to ghost in place: within a session, the set you just did; on the first
  // set, the suggestion (or, failing that, last time's top set).
  const ghostFrom = loggedCount > 0 ? loggedSets[loggedCount - 1] : suggestion ?? (last ? topSet(last.sets) : null);

  const [weight, setWeight] = useState<number>(ghostFrom?.weight ?? 20);
  const [reps, setReps] = useState<number>(ghostFrom?.reps ?? 5);
  const [touched, setTouched] = useState(false);
  const [showWhy, setShowWhy] = useState(false);

  // Reset the input each time the ghost source changes (new set, new suggestion).
  useEffect(() => {
    setWeight(ghostFrom?.weight ?? 20);
    setReps(ghostFrom?.reps ?? 5);
    setTouched(false);
    setShowWhy(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lift.id, loggedCount]);

  const plannedSets = Math.max(loggedCount + 1, last ? last.sets.filter((s) => s.reps > 0).length : 0, suggestion ? 3 : 0);
  const lastTop = last ? topSet(last.sets) : null;

  const heroGhosted = !touched;
  const accent = touched;

  const accept = () => setTouched(true);
  const bump = (delta: number) => {
    setWeight((w) => Math.max(0, Math.round((w + delta) * 100) / 100));
    setTouched(true);
  };
  const bumpReps = (delta: number) => {
    setReps((r) => Math.max(0, r + delta));
    setTouched(true);
  };

  const lb = Math.round(weight * 2.20462);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 30px', minHeight: 0 }}>
      <div className="serif" style={{ fontSize: 25, color: 'var(--on-dark-2)' }}>
        {lift.name}
      </div>
      <div className="mono" style={{ fontSize: 11, letterSpacing: '0.22em', color: 'var(--on-dark-fainter)', marginTop: 5 }}>
        SET {loggedCount + 1}{plannedSets ? ` OF ${plannedSets}` : ''}
      </div>

      {lastTop && (
        <div className="mono" style={{ fontSize: 12, letterSpacing: '0.03em', color: 'var(--on-dark-fainter)', marginTop: 20 }}>
          last time · {num(lastTop.weight)} kg × {lastTop.reps}
        </div>
      )}

      {/* hero — the weight */}
      <button
        onClick={accept}
        aria-label="Accept the suggested weight"
        className={touched ? 'settle' : ''}
        style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: lastTop ? 2 : 20, background: 'none', textAlign: 'left', cursor: heroGhosted ? 'pointer' : 'default' }}
      >
        <span
          className="numeral"
          style={{
            fontSize: 88,
            lineHeight: 0.9,
            letterSpacing: '-0.04em',
            color: accent ? 'var(--signal-deep)' : 'var(--on-dark)',
            opacity: heroGhosted ? 0.6 : 1,
          }}
        >
          {num(weight)}
        </span>
        <span className="mono" style={{ fontSize: 19, color: 'var(--on-dark-faint)' }}>
          kg
        </span>
      </button>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 8 }}>
        <span className="mono" style={{ fontSize: 18, color: heroGhosted ? 'rgba(238,242,241,0.6)' : 'var(--on-dark)' }}>
          × {reps} reps
        </span>
        <span className="mono" style={{ fontSize: 12, color: 'var(--on-dark-fainter)' }}>
          {lb} lb
        </span>
      </div>

      {/* the nudge */}
      {suggestion && !touched && (
        <div className="mono" style={{ marginTop: 18, fontSize: 12, letterSpacing: '0.02em', color: 'var(--signal-mid)' }}>
          {suggestion.line} ·{' '}
          <button
            onClick={() => setShowWhy((v) => !v)}
            className="mono"
            style={{ color: 'var(--on-dark-faint)', textDecoration: 'underline', textUnderlineOffset: 3, background: 'none', fontSize: 12 }}
          >
            {showWhy ? 'hide why' : 'why?'}
          </button>
        </div>
      )}
      {suggestion && !touched && showWhy && (
        <div
          className="mono"
          style={{
            marginTop: 12,
            padding: '11px 14px',
            borderLeft: '2px solid var(--signal-deep)',
            background: 'rgba(46,154,163,0.07)',
            fontSize: 12,
            lineHeight: 1.5,
            color: 'var(--on-dark-mute)',
          }}
        >
          {suggestion.reason}
        </div>
      )}

      {/* steppers */}
      <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Stepper label="WEIGHT" value={`${num(weight)} kg`} onMinus={() => bump(-step || -2.5)} onPlus={() => bump(step || 2.5)} />
        <Stepper label="REPS" value={String(reps)} onMinus={() => bumpReps(-1)} onPlus={() => bumpReps(1)} />
      </div>

      <RestAndLog
        reps={reps}
        weight={weight}
        onLog={onLog}
        loggedCount={loggedCount}
        restDefault={restDefault}
        onRestDefault={onRestDefault}
      />
    </div>
  );
}

function Stepper({
  label,
  value,
  onMinus,
  onPlus,
}: {
  label: string;
  value: string;
  onMinus: () => void;
  onPlus: () => void;
}) {
  const box: React.CSSProperties = {
    width: 44,
    height: 44,
    borderRadius: 12,
    border: '1px solid var(--dark-border)',
    color: 'var(--on-dark-2)',
    fontFamily: 'var(--mono)',
    fontSize: 20,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'none',
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span className="mono" style={{ fontSize: 11, letterSpacing: '0.16em', color: 'var(--on-dark-fainter)' }}>
        {label}
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button style={box} onClick={onMinus} aria-label={`Decrease ${label.toLowerCase()}`}>
          −
        </button>
        <span className="mono" style={{ fontSize: 16, color: 'var(--on-dark-2)', minWidth: 74, textAlign: 'center' }}>
          {value}
        </span>
        <button style={box} onClick={onPlus} aria-label={`Increase ${label.toLowerCase()}`}>
          +
        </button>
      </div>
    </div>
  );
}

// The rest timer lives with the log button — present, quiet, glanceable.
// It starts on its own the moment a set is logged, counts down from this
// exercise's remembered rest length, and at zero vibrates and plays a quiet
// tone alongside the visual "done" state.
function RestAndLog({
  weight,
  reps,
  onLog,
  loggedCount,
  restDefault,
  onRestDefault,
}: {
  weight: number;
  reps: number;
  onLog: (weight: number, reps: number) => void;
  loggedCount: number;
  restDefault: number;
  onRestDefault: (seconds: number) => void;
}) {
  const [restLeft, setRestLeft] = useState<number | null>(null);
  const tick = useRef<number | null>(null);
  // Wall-clock deadline, so the countdown stays honest even if the tab is
  // throttled in the background mid-rest.
  const endsAt = useRef(0);
  const total = useRef(0);

  const stopTick = () => {
    if (tick.current) {
      window.clearInterval(tick.current);
      tick.current = null;
    }
  };

  useEffect(() => stopTick, []);

  const sync = () => {
    const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
    setRestLeft(left);
    if (left === 0) {
      stopTick();
      fireRestAlert();
    }
  };

  const startRest = () => {
    stopTick();
    total.current = restDefault;
    endsAt.current = Date.now() + restDefault * 1000;
    setRestLeft(restDefault);
    tick.current = window.setInterval(sync, 250);
  };

  // Mid-rest adjustment: shifts what's left now, and becomes this exercise's
  // remembered rest length from here on.
  const adjustRest = (delta: number) => {
    const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
    total.current = Math.max(15, total.current + delta);
    onRestDefault(total.current);
    const nextLeft = left + delta;
    if (nextLeft <= 0) {
      // Shortened past zero — rest is simply over, no alarm for a user action.
      stopTick();
      setRestLeft(null);
      return;
    }
    endsAt.current = Date.now() + nextLeft * 1000;
    setRestLeft(nextLeft);
  };

  const skipRest = () => {
    stopTick();
    setRestLeft(null);
  };

  const handleLog = () => {
    if (reps <= 0) return;
    // Prime audio inside the tap so the tone may play when rest ends on its own.
    primeRestAlert();
    onLog(weight, reps);
    startRest();
  };

  const done = restLeft === 0;
  const adjustBox: React.CSSProperties = {
    fontSize: 11,
    letterSpacing: '0.04em',
    padding: '4px 8px',
    borderRadius: 8,
    border: '1px solid var(--dark-line)',
    color: 'var(--on-dark-faint)',
    background: 'none',
  };

  return (
    <div style={{ marginTop: 22 }}>
      {restLeft !== null && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 14,
            padding: '11px 16px',
            border: `1px solid ${done ? 'var(--signal)' : 'var(--dark-line)'}`,
            borderRadius: 12,
            background: done ? 'rgba(46,154,163,0.08)' : 'none',
          }}
        >
          <span className="mono" style={{ fontSize: 12, letterSpacing: '0.1em', color: done ? 'var(--signal-mid)' : 'var(--on-dark-faint)' }}>
            {done ? 'REST · done' : `REST · ${clock(restLeft)}`}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {!done && (
              <>
                <button className="mono" style={adjustBox} onClick={() => adjustRest(-15)} aria-label="Shorten rest by 15 seconds">
                  −15
                </button>
                <button className="mono" style={adjustBox} onClick={() => adjustRest(15)} aria-label="Lengthen rest by 15 seconds">
                  +15
                </button>
              </>
            )}
            <button className="mono" onClick={skipRest} style={{ fontSize: 11, letterSpacing: '0.1em', color: done ? 'var(--on-dark-faint)' : 'var(--on-dark-fainter)', background: 'none' }}>
              {done ? 'CLEAR' : 'SKIP'}
            </button>
          </div>
        </div>
      )}
      <button
        onClick={handleLog}
        style={{
          width: '100%',
          height: 58,
          borderRadius: 15,
          background: 'var(--signal)',
          color: 'var(--paper-warm)',
          fontFamily: 'var(--mono)',
          fontSize: 13,
          letterSpacing: '0.18em',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        LOG SET{loggedCount > 0 ? ` · ${loggedCount + 1}` : ''}
      </button>
    </div>
  );
}

function NoSession({ onStart, onBack }: { onStart: () => void; onBack: () => void }) {
  return (
    <div className="surface surface--instrument">
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: 'calc(22px + var(--safe-top)) 22px 8px' }}>
        <button className="mono" onClick={onBack} style={{ fontSize: 11, letterSpacing: '0.14em', color: 'var(--on-dark-faint)', background: 'none' }}>
          ‹ RECORD
        </button>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 30px' }}>
        <div className="serif" style={{ fontSize: 25, color: 'var(--on-dark-2)' }}>
          No set running.
        </div>
        <div className="mono" style={{ marginTop: 10, fontSize: 12, color: 'var(--on-dark-faint)', letterSpacing: '0.03em' }}>
          Pick a lift and the room comes up around it.
        </div>
        <button className="btn-primary" style={{ marginTop: 24, alignSelf: 'flex-start' }} onClick={onStart}>
          START A SET
        </button>
      </div>
    </div>
  );
}
