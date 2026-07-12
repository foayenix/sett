import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import type { Exercise, LoadType, MuscleGroup } from '../data/types';
import { MUSCLE_GROUPS } from '../data/seed';
import { num, stampDate, topSet } from '../data/format';

interface Props {
  mode: 'paper' | 'instrument';
  onPick: (exercise: Exercise) => void;
  onClose: () => void;
}

export function Picker({ mode, onPick, onClose }: Props) {
  const { exercises, lastEntryFor } = useStore();
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () => exercises.filter((e) => e.name.toLowerCase().includes(q)),
    [exercises, q],
  );

  const dark = mode === 'instrument';

  const lastLabel = (ex: Exercise): string => {
    const last = lastEntryFor(ex.id);
    const t = last ? topSet(last.sets) : null;
    if (!t) return 'first time';
    const w = ex.loadType === 'bodyweight' ? (t.weight > 0 ? `+${num(t.weight)}` : 'bw') : num(t.weight);
    return `last · ${w} × ${t.reps}`;
  };

  const body = (
    <>
      <div className="entry-head">
        <button
          className="mono"
          onClick={onClose}
          style={{ fontSize: 11, letterSpacing: '0.1em', color: dark ? 'var(--on-dark-faint)' : 'var(--label)', background: 'none' }}
        >
          {dark ? '‹ BACK' : '‹ RECORD'}
        </button>
        <span className="mono" style={{ fontSize: 10.5, letterSpacing: '0.06em', color: dark ? 'var(--on-dark-faint)' : 'var(--label-faint)' }}>
          {stampDate(new Date().toISOString().slice(0, 10))}
        </span>
      </div>

      <h1
        className="serif"
        style={{ margin: '16px 0 0', fontWeight: 500, fontSize: 30, letterSpacing: '-0.01em', color: dark ? 'var(--on-dark-2)' : 'var(--ink)', lineHeight: 1 }}
      >
        What are you lifting?
      </h1>

      <div
        style={{
          marginTop: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          borderBottom: `1px solid ${dark ? 'var(--dark-line)' : 'var(--paper-rule-strong)'}`,
          paddingBottom: 9,
        }}
      >
        <span className="mono" style={{ fontSize: 13, color: dark ? 'var(--on-dark-faint)' : 'var(--label-faint)' }}>
          ⌕
        </span>
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search exercises…"
          aria-label="Search exercises"
          style={{ flex: 1, fontFamily: 'var(--serif)', fontSize: 15, color: dark ? 'var(--on-dark-2)' : 'var(--ink)' }}
        />
      </div>

      {creating ? (
        <NewExercise
          dark={dark}
          initialName={query}
          onCancel={() => setCreating(false)}
          onCreated={(ex) => onPick(ex)}
        />
      ) : (
        <>
          <div
            style={{ marginTop: 20, overflowY: 'auto', flex: 1, minHeight: 0 }}
            className="no-scrollbar"
          >
            {filtered.map((ex) => (
              <button
                key={ex.id}
                onClick={() => onPick(ex)}
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 12,
                  padding: '16px 0',
                  width: '100%',
                  textAlign: 'left',
                  borderBottom: `1px solid ${dark ? 'var(--dark-line)' : 'var(--paper-rule)'}`,
                  background: 'none',
                }}
              >
                <span className="serif" style={{ flex: 1, fontSize: 17, color: dark ? 'var(--on-dark-2)' : 'var(--ink)' }}>
                  {ex.name}
                </span>
                <span className="mono" style={{ fontSize: 11, letterSpacing: '0.02em', color: dark ? 'var(--on-dark-faint)' : 'var(--label-faint)' }}>
                  {lastLabel(ex)}
                </span>
                <span className="mono" style={{ fontSize: 14, color: 'var(--signal-mid)' }}>
                  ›
                </span>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="serif" style={{ padding: '24px 0', fontStyle: 'italic', fontSize: 15, color: dark ? 'var(--on-dark-faint)' : 'var(--label)' }}>
                No exercise by that name yet.
              </div>
            )}
          </div>

          <button
            onClick={() => setCreating(true)}
            className="mono"
            style={{
              marginTop: 16,
              width: '100%',
              padding: '15px 0',
              borderRadius: 14,
              border: `1px solid ${dark ? 'var(--dark-border)' : 'var(--paper-rule-strong)'}`,
              color: dark ? 'var(--on-dark-2)' : 'var(--ink)',
              fontSize: 11.5,
              letterSpacing: '0.14em',
              background: 'none',
            }}
          >
            + NEW EXERCISE
          </button>
        </>
      )}
    </>
  );

  if (dark) {
    return (
      <div className="sheet-backdrop" onClick={onClose}>
        <div
          className="sheet surface--instrument"
          onClick={(e) => e.stopPropagation()}
          style={{ background: 'var(--dark-surface)', padding: '22px 24px calc(24px + var(--safe-bottom))', height: '86%' }}
        >
          {body}
        </div>
      </div>
    );
  }

  return (
    <div className="surface surface--paper surface--overlay" style={{ animation: 'fade-in 0.2s ease', padding: 'calc(26px + var(--safe-top)) 24px calc(24px + var(--safe-bottom))' }}>
      {body}
    </div>
  );
}

const LOAD_TYPES: { key: LoadType; label: string; step: number }[] = [
  { key: 'barbell', label: 'BARBELL', step: 2.5 },
  { key: 'dumbbell', label: 'DUMBBELL', step: 2 },
  { key: 'machine', label: 'MACHINE', step: 2.5 },
  { key: 'bodyweight', label: 'BODYWEIGHT', step: 2.5 },
];

function NewExercise({
  dark,
  initialName,
  onCancel,
  onCreated,
}: {
  dark: boolean;
  initialName: string;
  onCancel: () => void;
  onCreated: (ex: Exercise) => void;
}) {
  const { addExercise } = useStore();
  const [name, setName] = useState(initialName);
  const [category, setCategory] = useState('');
  const [loadType, setLoadType] = useState<LoadType>('barbell');
  const [muscle, setMuscle] = useState<MuscleGroup | undefined>(undefined);

  const ink = dark ? 'var(--on-dark-2)' : 'var(--ink)';
  const label = dark ? 'var(--on-dark-faint)' : 'var(--label)';
  const line = dark ? 'var(--dark-line)' : 'var(--paper-rule-strong)';

  const create = () => {
    if (!name.trim()) return;
    const step = LOAD_TYPES.find((l) => l.key === loadType)?.step ?? 2.5;
    const ex = addExercise(name, category || 'Other', loadType, step, muscle);
    onCreated(ex);
  };

  const field = (
    labelText: string,
    value: string,
    setValue: (v: string) => void,
    placeholder: string,
  ) => (
    <div style={{ marginTop: 18 }}>
      <div className="mono" style={{ fontSize: 10, letterSpacing: '0.16em', color: label }}>
        {labelText}
      </div>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        style={{ marginTop: 8, width: '100%', fontFamily: 'var(--serif)', fontSize: 18, color: ink, borderBottom: `1px solid ${line}`, paddingBottom: 8 }}
      />
    </div>
  );

  return (
    <div style={{ marginTop: 8, flex: 1, overflowY: 'auto' }} className="no-scrollbar">
      {field('NAME', name, setName, 'e.g. Front squat')}
      {field('GROUPING', category, setCategory, 'Push · Pull · Lower · Core')}

      <div style={{ marginTop: 18 }}>
        <div className="mono" style={{ fontSize: 10, letterSpacing: '0.16em', color: label }}>
          LOAD
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {LOAD_TYPES.map((lt) => (
            <button
              key={lt.key}
              onClick={() => setLoadType(lt.key)}
              className="mono"
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                fontSize: 10.5,
                letterSpacing: '0.08em',
                border: '1px solid',
                borderColor: loadType === lt.key ? 'var(--signal)' : line,
                color: loadType === lt.key ? (dark ? 'var(--on-dark)' : 'var(--ink)') : label,
                background: loadType === lt.key ? 'rgba(31,107,116,0.1)' : 'none',
              }}
            >
              {lt.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <div className="mono" style={{ fontSize: 10, letterSpacing: '0.16em', color: label }}>
          MUSCLE GROUP · OPTIONAL
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {MUSCLE_GROUPS.map((m) => (
            <button
              key={m}
              onClick={() => setMuscle((cur) => (cur === m ? undefined : m))}
              className="mono"
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                fontSize: 10.5,
                letterSpacing: '0.08em',
                border: '1px solid',
                borderColor: muscle === m ? 'var(--signal)' : line,
                color: muscle === m ? (dark ? 'var(--on-dark)' : 'var(--ink)') : label,
                background: muscle === m ? 'rgba(31,107,116,0.1)' : 'none',
              }}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 26 }}>
        <button
          onClick={onCancel}
          className="mono"
          style={{ padding: '14px 18px', borderRadius: 13, border: `1px solid ${line}`, color: label, fontSize: 11, letterSpacing: '0.12em', background: 'none' }}
        >
          CANCEL
        </button>
        <button className="btn-primary" style={{ flex: 1, textAlign: 'center', justifyContent: 'center' }} onClick={create}>
          ADD & START
        </button>
      </div>
    </div>
  );
}
