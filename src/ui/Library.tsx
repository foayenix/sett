import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import type { BodyweightEntry, MuscleGroup, Session } from '../data/types';
import { MUSCLE_GROUPS } from '../data/seed';
import { ProtectRecord } from './ProtectRecord';
import {
  loadLabel,
  num,
  schemeLabel,
  sessionHeadline,
  sessionMinutes,
  sessionSetCount,
  stampDate,
  todayISO,
} from '../data/format';

interface Props {
  onOpenSession: (s: Session) => void;
  onStartSet: () => void;
  onStamp: () => void;
}

// The ledger interleaves two strands: sessions, and the thin bodyweight log.
type Strand =
  | { kind: 'session'; key: string; date: string; ts: number; session: Session }
  | { kind: 'bodyweight'; key: string; date: string; ts: number; entry: BodyweightEntry };

export function Library({ onOpenSession, onStartSet, onStamp }: Props) {
  const { sessions, bodyweight, exercises, prs, loadSample } = useStore();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [weighing, setWeighing] = useState(false);

  const muscleOf = useMemo(() => {
    const m = new Map<string, MuscleGroup | undefined>();
    for (const e of exercises) m.set(e.id, e.muscle);
    return m;
  }, [exercises]);

  const q = query.trim().toLowerCase();
  const filterCount = (muscle ? 1 : 0) + (from ? 1 : 0) + (to ? 1 : 0);
  const filtering = Boolean(q) || filterCount > 0;

  // All filters narrow together — text AND muscle AND date range.
  const hits = useMemo(() => {
    if (!filtering) return sessions;
    return sessions.filter((s) => {
      if (from && s.date < from) return false;
      if (to && s.date > to) return false;
      if (muscle && !s.lifts.some((l) => muscleOf.get(l.exerciseId) === muscle)) return false;
      if (!q) return true;
      if (s.focus.toLowerCase().includes(q)) return true;
      if (s.date.includes(q) || stampDate(s.date).toLowerCase().includes(q)) return true;
      if (s.lifts.some((l) => l.name.toLowerCase().includes(q))) return true;
      if (s.lifts.some((l) => muscleOf.get(l.exerciseId)?.includes(q))) return true;
      if (s.stamps.some((st) => st.name.toLowerCase().includes(q))) return true;
      if (s.note?.toLowerCase().includes(q)) return true;
      return false;
    });
  }, [sessions, q, muscle, from, to, filtering, muscleOf]);

  // The unfiltered ledger, both strands in date order (newest first).
  const strands = useMemo<Strand[]>(() => {
    const rows: Strand[] = [
      ...sessions.map((s) => ({ kind: 'session' as const, key: s.id, date: s.date, ts: s.startedAt, session: s })),
      ...bodyweight.map((b) => ({ kind: 'bodyweight' as const, key: b.id, date: b.date, ts: b.loggedAt, entry: b })),
    ];
    return rows.sort((a, b) => (a.date === b.date ? b.ts - a.ts : b.date.localeCompare(a.date)));
  }, [sessions, bodyweight]);

  if (sessions.length === 0 && bodyweight.length === 0) {
    return <EmptyState onStartSet={onStartSet} onStamp={onStamp} onSample={loadSample} />;
  }

  return (
    <div className="surface surface--paper">
      {/* header */}
      <div className="pad" style={{ paddingTop: 'calc(26px + var(--safe-top))' }}>
        <div className="brand">
          <span className="brand__mark">SETT</span>
          <span className="brand__meta">
            {sessions.length} {sessions.length === 1 ? 'SESSION' : 'SESSIONS'} · LOCAL
          </span>
        </div>
        {!filtering && (
          <h1
            className="serif"
            style={{
              margin: '9px 0 0',
              fontWeight: 500,
              fontSize: 29,
              letterSpacing: '-0.01em',
              color: 'var(--ink)',
              lineHeight: 1,
            }}
          >
            Everything, in order.
          </h1>
        )}

        <div className={`searchbar ${filtering ? 'searchbar--active' : ''}`}>
          <span className="searchbar__icon">⌕</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a lift, a date, a session…"
            aria-label="Search the record"
          />
          {filtering ? (
            <button
              className="searchbar__action"
              onClick={() => {
                setQuery('');
                setMuscle(null);
                setFrom('');
                setTo('');
              }}
            >
              CLEAR ×
            </button>
          ) : (
            <button className="searchbar__action" onClick={onStartSet}>
              START A SET ›
            </button>
          )}
        </div>

        {/* quiet second line: narrow the pages / log a bodyweight */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
          <button
            className="mono"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            style={{
              fontSize: 10.5,
              letterSpacing: '0.12em',
              color: filterCount > 0 ? 'var(--signal)' : 'var(--label-faint)',
              background: 'none',
            }}
          >
            {filtersOpen ? 'FILTERS −' : filterCount > 0 ? `FILTERS · ${filterCount}` : 'FILTERS +'}
          </button>
          <button
            className="mono"
            onClick={() => setWeighing(true)}
            style={{ fontSize: 10.5, letterSpacing: '0.12em', color: 'var(--label-faint)', background: 'none' }}
          >
            + BODYWEIGHT
          </button>
        </div>

        {filtersOpen && (
          <div style={{ marginTop: 10, paddingBottom: 2 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {MUSCLE_GROUPS.map((m) => (
                <button
                  key={m}
                  onClick={() => setMuscle((cur) => (cur === m ? null : m))}
                  className="mono"
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    fontSize: 10,
                    letterSpacing: '0.08em',
                    border: '1px solid',
                    borderColor: muscle === m ? 'var(--signal)' : 'var(--paper-rule-strong)',
                    color: muscle === m ? 'var(--signal)' : 'var(--label)',
                    background: muscle === m ? 'rgba(31,107,116,0.07)' : 'none',
                  }}
                >
                  {m.toUpperCase()}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <label className="mono" style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--label-faint)', display: 'flex', alignItems: 'center', gap: 6 }}>
                FROM
                <input
                  type="date"
                  value={from}
                  max={to || undefined}
                  onChange={(e) => setFrom(e.target.value)}
                  aria-label="From date"
                  className="mono"
                  style={{ fontSize: 11, color: from ? 'var(--ink)' : 'var(--label-faint)', borderBottom: '1px solid var(--paper-rule-strong)', paddingBottom: 2 }}
                />
              </label>
              <label className="mono" style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--label-faint)', display: 'flex', alignItems: 'center', gap: 6 }}>
                TO
                <input
                  type="date"
                  value={to}
                  min={from || undefined}
                  onChange={(e) => setTo(e.target.value)}
                  aria-label="To date"
                  className="mono"
                  style={{ fontSize: 11, color: to ? 'var(--ink)' : 'var(--label-faint)', borderBottom: '1px solid var(--paper-rule-strong)', paddingBottom: 2 }}
                />
              </label>
            </div>
          </div>
        )}

        {filtering && (
          <div
            className="mono"
            style={{ marginTop: 12, fontSize: 10.5, letterSpacing: '0.1em', color: 'var(--label-faint)' }}
          >
            {hits.length} {hits.length === 1 ? 'SESSION' : 'SESSIONS'} MATCH
            {q ? ` “${query.trim().toUpperCase()}”` : ''}
            {muscle ? ` · ${muscle.toUpperCase()}` : ''}
            {from || to ? ` · ${from || '…'} → ${to || '…'}` : ''}
          </div>
        )}
      </div>

      {/* archive scroll */}
      <div className="scroll pad no-scrollbar" style={{ paddingTop: 6, paddingBottom: 34 }}>
        {hits.length === 0 && filtering && (
          <div
            className="serif"
            style={{ padding: '40px 0', fontStyle: 'italic', fontSize: 16, color: 'var(--label)' }}
          >
            Nothing in the record matches that. The search only reads what's here — no guesses.
          </div>
        )}
        {filtering
          ? hits.map((s) => (
              <SearchHit key={s.id} session={s} prSet={prs.bySession.get(s.id)} onOpen={() => onOpenSession(s)} />
            ))
          : strands.map((row) =>
              row.kind === 'session' ? (
                <LedgerEntry
                  key={row.key}
                  session={row.session}
                  prSet={prs.bySession.get(row.session.id)}
                  onOpen={() => onOpenSession(row.session)}
                />
              ) : (
                <BodyweightRow key={row.key} entry={row.entry} />
              ),
            )}
        {!filtering && <ProtectRecord variant="footer" />}
      </div>

      {weighing && <BodyweightSheet onClose={() => setWeighing(false)} />}
    </div>
  );
}

// One reading on the bodyweight strand — a thin, factual line. No arrows,
// no direction, no commentary.
function BodyweightRow({ entry }: { entry: BodyweightEntry }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        gap: 11,
        padding: '13px 0',
        borderBottom: '1px solid var(--paper-rule)',
      }}
    >
      <span className="entry-date">{stampDate(entry.date)}</span>
      <span className="serif" style={{ flex: 1, fontStyle: 'italic', fontSize: 14, color: 'var(--label)' }}>
        bodyweight
      </span>
      <span className="mono" style={{ fontSize: 13, color: 'var(--ink)' }}>
        {num(entry.weightKg)} kg
      </span>
    </div>
  );
}

// Logging a bodyweight: a date and one number. Not part of a session.
function BodyweightSheet({ onClose }: { onClose: () => void }) {
  const { bodyweight, logBodyweight } = useStore();
  const [date, setDate] = useState(todayISO());
  const [value, setValue] = useState('');

  const parsed = parseFloat(value.replace(',', '.'));
  const valid = Number.isFinite(parsed) && parsed > 0;
  const last = bodyweight[0];

  const commit = () => {
    if (!valid) return;
    logBodyweight(date, parsed);
    onClose();
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet surface--paper"
        onClick={(e) => e.stopPropagation()}
        style={{ background: 'var(--paper)', padding: '22px 24px calc(24px + var(--safe-bottom))' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span className="mono" style={{ fontSize: 10.5, letterSpacing: '0.24em', color: 'var(--label)' }}>
            BODYWEIGHT
          </span>
          <button className="mono" onClick={onClose} style={{ fontSize: 11, letterSpacing: '0.08em', color: 'var(--label)', background: 'none' }}>
            CLOSE ×
          </button>
        </div>

        <h2 className="serif" style={{ margin: '10px 0 0', fontWeight: 500, fontSize: 24, color: 'var(--ink)', lineHeight: 1.1 }}>
          One number, dated.
        </h2>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 22 }}>
          <input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            inputMode="decimal"
            placeholder={last ? num(last.weightKg) : '80'}
            aria-label="Bodyweight in kilograms"
            className="numeral"
            style={{
              width: 150,
              fontSize: 54,
              color: 'var(--ink)',
              borderBottom: '1px solid var(--paper-rule-strong)',
              paddingBottom: 6,
            }}
          />
          <span className="mono" style={{ fontSize: 15, color: 'var(--label)' }}>
            kg
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 20 }}>
          <span className="mono" style={{ fontSize: 10, letterSpacing: '0.16em', color: 'var(--label)' }}>
            DATE
          </span>
          <input
            type="date"
            value={date}
            max={todayISO()}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Date of the reading"
            className="mono"
            style={{ fontSize: 12, color: 'var(--ink)', borderBottom: '1px solid var(--paper-rule-strong)', paddingBottom: 2 }}
          />
        </div>

        <button
          className="btn-primary"
          style={{ marginTop: 24, width: '100%', textAlign: 'center', justifyContent: 'center', opacity: valid ? 1 : 0.5 }}
          disabled={!valid}
          onClick={commit}
        >
          LOG IT
        </button>
      </div>
    </div>
  );
}

function LedgerEntry({
  session,
  prSet,
  onOpen,
}: {
  session: Session;
  prSet?: Set<string>;
  onOpen: () => void;
}) {
  const head = sessionHeadline(session, prSet);
  const minutes = sessionMinutes(session);
  const setCount = sessionSetCount(session);
  const meta =
    session.lifts.length > 0
      ? `${minutes} min · ${setCount} ${setCount === 1 ? 'set' : 'sets'}`
      : session.stamps[0]?.note
        ? 'stamped'
        : `${minutes} min`;

  return (
    <button className="ledger-entry" onClick={onOpen} aria-label={`Open ${session.focus}, ${stampDate(session.date)}`}>
      <div className="entry-head">
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 11, minWidth: 0 }}>
          <span className="entry-date">{stampDate(session.date)}</span>
          <span className="entry-focus">{session.focus}</span>
        </div>
        <span className="entry-meta">{meta}</span>
      </div>

      <div className="entry-hero">
        <span className="numeral">{head.num}</span>
        <span className="entry-hero__unit">{head.unit}</span>
        {head.isPR && <span className="pr-badge">PR</span>}
      </div>
      {head.caption && <div className="entry-caption">{head.caption}</div>}

      {session.lifts.length > 0 && (
        <div className="lift-rows">
          {session.lifts.map((l) => (
            <div className="lift-row" key={l.id}>
              <span className="lift-row__name">{l.name}</span>
              <span className="lift-row__scheme">{schemeLabel(l)}</span>
              <span className="lift-row__load">{loadLabel(l)}</span>
            </div>
          ))}
        </div>
      )}

      {session.note && <div className="entry-note">↑ {session.note}</div>}
    </button>
  );
}

function SearchHit({
  session,
  prSet,
  onOpen,
}: {
  session: Session;
  prSet?: Set<string>;
  onOpen: () => void;
}) {
  const head = sessionHeadline(session, prSet);
  return (
    <button
      className="ledger-entry"
      onClick={onOpen}
      style={{ padding: '18px 0' }}
      aria-label={`Open ${session.focus}, ${stampDate(session.date)}`}
    >
      <div className="entry-head">
        <span className="entry-date">{stampDate(session.date)}</span>
        <span className="entry-focus" style={{ fontSize: 15 }}>
          {session.focus}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 10 }}>
        <span className="numeral" style={{ fontSize: 34, color: 'var(--ink)' }}>
          {head.num}
        </span>
        <span className="mono" style={{ fontSize: 12, color: 'var(--label)' }}>
          {head.unit}
          {head.caption ? ` · ${head.caption.split(' · ').slice(-1)[0]}` : ''}
        </span>
        {head.isPR && <span className="pr-badge" style={{ marginLeft: 'auto' }}>PR</span>}
      </div>
    </button>
  );
}

function EmptyState({
  onStartSet,
  onStamp,
  onSample,
}: {
  onStartSet: () => void;
  onStamp: () => void;
  onSample: () => void;
}) {
  return (
    <div className="surface surface--paper">
      <div className="pad" style={{ paddingTop: 'calc(26px + var(--safe-top))' }}>
        <span className="brand__mark">SETT</span>
      </div>
      <div
        className="pad"
        style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingBottom: 40 }}
      >
        <div className="numeral" style={{ fontSize: 88, lineHeight: 0.9, letterSpacing: '-0.04em', color: 'var(--hair-fainter)' }}>
          000
        </div>
        <h1
          className="serif"
          style={{ margin: '14px 0 0', fontWeight: 500, fontSize: 30, letterSpacing: '-0.01em', color: 'var(--ink)', lineHeight: 1.1 }}
        >
          Nothing recorded
          <br />
          yet.
        </h1>
        <p
          className="serif"
          style={{ margin: '14px 0 0', maxWidth: 300, fontSize: 16, lineHeight: 1.5, color: 'var(--label)' }}
        >
          This is your logbook. Every set, run, and stretch lands here — in order, on this device, kept.
        </p>
        <button className="btn-primary" style={{ marginTop: 26, alignSelf: 'flex-start' }} onClick={onStartSet}>
          LOG YOUR FIRST SET
        </button>
        <button
          className="link-quiet"
          style={{ marginTop: 16, alignSelf: 'flex-start' }}
          onClick={onStamp}
        >
          or stamp a run, walk, or stretch.
        </button>
        <ProtectRecord variant="empty" />
        <button
          className="mono"
          onClick={onSample}
          style={{
            marginTop: 28,
            alignSelf: 'flex-start',
            fontSize: 10.5,
            letterSpacing: '0.14em',
            color: 'var(--label-faint)',
            background: 'none',
            textDecoration: 'underline',
            textUnderlineOffset: 3,
          }}
        >
          OR EXPLORE WITH A SAMPLE RECORD
        </button>
      </div>
    </div>
  );
}
