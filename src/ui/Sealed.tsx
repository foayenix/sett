import { useState } from 'react';
import { useStore } from '../state/store';
import type { Session } from '../data/types';
import { grouped, sessionMinutes, sessionSetCount, sessionVolume, stampDate } from '../data/format';

// A calm close, not a celebration. States what was recorded, plainly.
// One optional line of context for the future self can be left here too.
export function Sealed({ session, onDone }: { session: Session; onDone: () => void }) {
  const { updateSessionNote } = useStore();
  const [note, setNote] = useState(session.note ?? '');

  const volume = sessionVolume(session);
  const sets = sessionSetCount(session);
  const minutes = sessionMinutes(session);
  const isStampOnly = session.lifts.length === 0;

  const saveNote = () => {
    if ((session.note ?? '') !== note.trim()) updateSessionNote(session.id, note);
  };

  return (
    <div
      className="surface surface--instrument"
      style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 30, background: 'var(--ground-sealed)' }}
    >
      <div className="mono" style={{ fontSize: 11, letterSpacing: '0.28em', color: 'var(--on-dark-fainter)' }}>
        SESSION SEALED
      </div>
      <div className="serif" style={{ fontSize: 26, color: 'var(--on-dark-2)', marginTop: 4 }}>
        {session.focus} · {stampDate(session.date).split(' ').slice(1).join(' ')}
      </div>

      <div className="numeral" style={{ fontSize: 60, color: 'var(--signal-deep)', marginTop: 20 }}>
        {isStampOnly ? session.stamps[0]?.durationMin ?? minutes : grouped(volume)}
      </div>
      <div className="mono" style={{ fontSize: 12, color: 'var(--on-dark-faint)', marginTop: 6 }}>
        {isStampOnly
          ? `min stamped · ${session.stamps.length} ${session.stamps.length === 1 ? 'entry' : 'entries'}`
          : `kg moved · ${sets} ${sets === 1 ? 'set' : 'sets'} · ${minutes} min`}
      </div>

      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={saveNote}
        placeholder="A note for later — optional"
        aria-label="Session note"
        style={{
          marginTop: 30,
          width: '100%',
          maxWidth: 300,
          fontFamily: 'var(--serif)',
          fontStyle: 'italic',
          fontSize: 15,
          textAlign: 'center',
          color: 'var(--on-dark-2)',
          borderBottom: '1px solid var(--dark-border)',
          paddingBottom: 8,
        }}
      />

      <button
        className="mono"
        onClick={() => {
          saveNote();
          onDone();
        }}
        style={{
          marginTop: 30,
          padding: '14px 26px',
          border: '1px solid var(--dark-border)',
          borderRadius: 13,
          color: 'var(--on-dark-2)',
          fontSize: 12,
          letterSpacing: '0.14em',
          background: 'none',
        }}
      >
        RETURN TO THE RECORD
      </button>
    </div>
  );
}
