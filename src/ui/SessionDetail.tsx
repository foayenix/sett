import { useState } from 'react';
import { useStore } from '../state/store';
import type { Session } from '../data/types';
import {
  grouped,
  schemeLabel,
  sessionHeadline,
  sessionMinutes,
  sessionSetCount,
  sessionVolume,
  setChip,
  stampDate,
  topSet,
} from '../data/format';

interface Props {
  session: Session;
  onClose: () => void;
}

export function SessionDetail({ session, onClose }: Props) {
  const { prs } = useStore();
  const prSet = prs.bySession.get(session.id);
  const head = sessionHeadline(session, prSet);
  const volume = sessionVolume(session);
  const setCount = sessionSetCount(session);
  const minutes = sessionMinutes(session);

  const metaBits =
    session.lifts.length > 0
      ? [`${minutes} min`, `${setCount} ${setCount === 1 ? 'set' : 'sets'}`, `${grouped(volume)} kg moved`]
      : [`${minutes} min`];

  return (
    <div className="surface surface--paper surface--overlay" style={{ animation: 'fade-in 0.2s ease' }}>
      <div className="scroll pad no-scrollbar" style={{ paddingTop: 'calc(26px + var(--safe-top))', paddingBottom: 40 }}>
        <div className="entry-head">
          <button
            className="mono"
            onClick={onClose}
            style={{ fontSize: 11, letterSpacing: '0.1em', color: 'var(--label)', background: 'none' }}
          >
            ‹ RECORD
          </button>
          <span className="mono" style={{ fontSize: 10.5, letterSpacing: '0.06em', color: 'var(--label-faint)' }}>
            {stampDate(session.date)}
          </span>
        </div>

        <h1
          className="serif"
          style={{ margin: '16px 0 0', fontWeight: 500, fontSize: 34, letterSpacing: '-0.01em', color: 'var(--ink)', lineHeight: 1 }}
        >
          {session.focus}
        </h1>
        <div className="mono" style={{ marginTop: 6, fontSize: 11, letterSpacing: '0.04em', color: 'var(--label-faint)' }}>
          {metaBits.join(' · ')}
        </div>

        {/* headline top set */}
        {head.caption && (
          <div
            style={{
              marginTop: 22,
              padding: '18px 0 20px',
              borderTop: '1px solid var(--paper-rule-strong)',
              borderBottom: '1px solid var(--paper-rule-strong)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 9 }}>
              <span className="numeral" style={{ fontSize: 56, color: 'var(--ink)' }}>
                {head.num}
              </span>
              <span className="mono" style={{ fontSize: 14, color: 'var(--label)' }}>
                {head.unit}
              </span>
              {head.isPR && <span className="pr-badge">PR</span>}
            </div>
            <div className="serif" style={{ marginTop: 6, fontStyle: 'italic', fontSize: 14.5, color: 'var(--label)' }}>
              {head.isPR ? `${signatureName(session, prSet)} · all-time top set` : head.caption}
            </div>
          </div>
        )}

        {/* every lift, set by set */}
        {session.lifts.map((l) => (
          <div key={l.id} style={{ padding: '16px 0', borderBottom: '1px solid var(--paper-rule)' }}>
            <div className="entry-head">
              <span className="serif" style={{ fontSize: 16, color: 'var(--ink)' }}>
                {l.name}
              </span>
              <span className="lift-row__scheme">{schemeLabel(l)}</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 11 }}>
              {l.sets
                .filter((s) => s.reps > 0)
                .map((s, i) => (
                  <span
                    key={i}
                    className="mono"
                    style={{
                      fontSize: 11.5,
                      color: 'var(--ink)',
                      background: 'var(--paper-fill)',
                      border: '1px solid var(--paper-rule)',
                      borderRadius: 6,
                      padding: '5px 9px',
                    }}
                  >
                    {setChip(l, s)}
                  </span>
                ))}
            </div>
          </div>
        ))}

        {/* stamps */}
        {session.stamps.map((st) => (
          <div key={st.id} style={{ padding: '16px 0', borderBottom: '1px solid var(--paper-rule)' }}>
            <div className="entry-head">
              <span className="serif" style={{ fontSize: 16, color: 'var(--ink)' }}>
                {st.name}
              </span>
              <span className="lift-row__scheme">{st.durationMin} min</span>
            </div>
            {st.note && (
              <div className="serif" style={{ marginTop: 8, fontStyle: 'italic', fontSize: 14.5, color: 'var(--label)' }}>
                {st.note}
              </div>
            )}
          </div>
        ))}

        <SessionNote session={session} />
      </div>
    </div>
  );
}

// The session's note — one line of context for the future self. Editable
// after the fact; styled exactly like the rest of the entry.
function SessionNote({ session }: { session: Session }) {
  const { updateSessionNote } = useStore();
  const [note, setNote] = useState(session.note ?? '');
  const [editing, setEditing] = useState(false);

  const save = () => {
    setEditing(false);
    setNote(note.trim());
    updateSessionNote(session.id, note);
  };

  const noteBlock: React.CSSProperties = {
    marginTop: 18,
    padding: '13px 15px',
    borderLeft: '2px solid var(--signal)',
    background: 'rgba(31,107,116,0.06)',
    fontStyle: 'italic',
    fontSize: 14.5,
    lineHeight: 1.45,
    color: 'var(--ink-soft)',
  };

  if (editing) {
    return (
      <textarea
        autoFocus
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={save}
        aria-label="Session note"
        placeholder="A note for later…"
        rows={2}
        className="serif"
        style={{
          ...noteBlock,
          display: 'block',
          width: '100%',
          border: 'none',
          borderLeft: '2px solid var(--signal)',
          outline: 'none',
          resize: 'none',
          fontFamily: 'var(--serif)',
        }}
      />
    );
  }

  if (note) {
    return (
      <button
        className="serif"
        onClick={() => setEditing(true)}
        aria-label="Edit session note"
        style={{ ...noteBlock, display: 'block', width: '100%', textAlign: 'left' }}
      >
        {note}
      </button>
    );
  }

  return (
    <button className="link-quiet" style={{ marginTop: 18, alignSelf: 'flex-start' }} onClick={() => setEditing(true)}>
      add a note
    </button>
  );
}

function signatureName(session: Session, prSet?: Set<string>): string {
  const loaded = session.lifts.filter((l) => topSet(l.sets));
  const pr = loaded.find((l) => prSet?.has(l.exerciseId));
  return (pr ?? loaded[0])?.name ?? session.focus;
}
