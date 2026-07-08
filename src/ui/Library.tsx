import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import type { Session } from '../data/types';
import {
  loadLabel,
  schemeLabel,
  sessionHeadline,
  sessionMinutes,
  sessionSetCount,
  stampDate,
} from '../data/format';

interface Props {
  onOpenSession: (s: Session) => void;
  onStartSet: () => void;
  onStamp: () => void;
}

export function Library({ onOpenSession, onStartSet, onStamp }: Props) {
  const { sessions, prs, loadSample } = useStore();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const hits = useMemo(() => {
    if (!q) return sessions;
    return sessions.filter((s) => {
      if (s.focus.toLowerCase().includes(q)) return true;
      if (s.date.includes(q) || stampDate(s.date).toLowerCase().includes(q)) return true;
      if (s.lifts.some((l) => l.name.toLowerCase().includes(q))) return true;
      if (s.stamps.some((st) => st.name.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [sessions, q]);

  if (sessions.length === 0) {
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
        {!q && (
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

        <div className={`searchbar ${q ? 'searchbar--active' : ''}`}>
          <span className="searchbar__icon">⌕</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a lift, a date, a session…"
            aria-label="Search the record"
          />
          {q ? (
            <button className="searchbar__action" onClick={() => setQuery('')}>
              CLEAR ×
            </button>
          ) : (
            <button className="searchbar__action" onClick={onStartSet}>
              START A SET ›
            </button>
          )}
        </div>
        {q && (
          <div
            className="mono"
            style={{ marginTop: 12, fontSize: 10.5, letterSpacing: '0.1em', color: 'var(--label-faint)' }}
          >
            {hits.length} {hits.length === 1 ? 'SESSION' : 'SESSIONS'} MATCH “{query.trim().toUpperCase()}”
          </div>
        )}
      </div>

      {/* archive scroll */}
      <div className="scroll pad no-scrollbar" style={{ paddingTop: 6, paddingBottom: 34 }}>
        {hits.length === 0 && q && (
          <div
            className="serif"
            style={{ padding: '40px 0', fontStyle: 'italic', fontSize: 16, color: 'var(--label)' }}
          >
            Nothing in the record matches that. The search only reads what's here — no guesses.
          </div>
        )}
        {hits.map((s) =>
          q ? (
            <SearchHit key={s.id} session={s} prSet={prs.bySession.get(s.id)} onOpen={() => onOpenSession(s)} />
          ) : (
            <LedgerEntry
              key={s.id}
              session={s}
              prSet={prs.bySession.get(s.id)}
              onOpen={() => onOpenSession(s)}
            />
          ),
        )}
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
