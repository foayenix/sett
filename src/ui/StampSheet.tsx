import { useState } from 'react';
import { useStore } from '../state/store';
import { STAMP_PRESETS } from '../data/seed';

interface Props {
  hasActive: boolean;
  onClose: () => void;
  onStamped: (inSession: boolean) => void;
}

// The long tail — "did this, this long." Two taps: open, then tap a preset.
export function StampSheet({ hasActive, onClose, onStamped }: Props) {
  const { addStamp, quickStamp } = useStore();
  const dark = hasActive;
  const [name, setName] = useState('');
  const [duration, setDuration] = useState(30);
  const [note, setNote] = useState('');

  const commit = (stampName: string, mins: number, stampNote?: string) => {
    const stamp = { name: stampName.trim(), durationMin: mins, note: stampNote?.trim() || undefined };
    if (hasActive) {
      addStamp(stamp);
      onStamped(true);
    } else {
      quickStamp(stamp);
      onStamped(false);
    }
  };

  const ink = dark ? 'var(--on-dark-2)' : 'var(--ink)';
  const label = dark ? 'var(--on-dark-faint)' : 'var(--label)';
  const line = dark ? 'var(--dark-line)' : 'var(--paper-rule-strong)';

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className={dark ? 'sheet surface--instrument' : 'sheet surface--paper'}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: dark ? 'var(--dark-surface)' : 'var(--paper)',
          padding: '22px 24px calc(24px + var(--safe-bottom))',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span className="mono" style={{ fontSize: 10.5, letterSpacing: '0.24em', color: label }}>
            STAMP SOMETHING
          </span>
          <button className="mono" onClick={onClose} style={{ fontSize: 11, letterSpacing: '0.08em', color: label, background: 'none' }}>
            CLOSE ×
          </button>
        </div>

        <h2 className="serif" style={{ margin: '10px 0 0', fontWeight: 500, fontSize: 24, color: ink, lineHeight: 1.1 }}>
          Did this, this long.
        </h2>

        {/* one-tap presets */}
        <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
          {STAMP_PRESETS.map((p) => (
            <button
              key={p.name}
              onClick={() => commit(p.name, p.durationMin)}
              className="mono"
              style={{
                flex: 1,
                padding: '14px 0',
                textAlign: 'center',
                border: `1px solid ${line}`,
                borderRadius: 11,
                color: dark ? 'var(--on-dark-2)' : 'var(--ink)',
                fontSize: 11,
                letterSpacing: '0.06em',
                background: 'none',
              }}
            >
              {p.name.toUpperCase()}
              <br />
              <span style={{ color: label }}>{p.durationMin}:00</span>
            </button>
          ))}
        </div>

        {/* custom */}
        <div style={{ marginTop: 22 }}>
          <div className="mono" style={{ fontSize: 10, letterSpacing: '0.16em', color: label }}>
            OR NAME YOUR OWN
          </div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Hike, Swim, Stretch"
            aria-label="Activity name"
            style={{ marginTop: 8, width: '100%', fontFamily: 'var(--serif)', fontSize: 18, color: ink, borderBottom: `1px solid ${line}`, paddingBottom: 8 }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 }}>
          <span className="mono" style={{ fontSize: 11, letterSpacing: '0.16em', color: label }}>
            DURATION
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Round dark={dark} onClick={() => setDuration((d) => Math.max(5, d - 5))}>
              −
            </Round>
            <span className="mono" style={{ fontSize: 16, color: ink, minWidth: 74, textAlign: 'center' }}>
              {duration} min
            </span>
            <Round dark={dark} onClick={() => setDuration((d) => d + 5)}>
              +
            </Round>
          </div>
        </div>

        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note…"
          aria-label="Optional note"
          style={{ marginTop: 18, width: '100%', fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 15, color: ink, borderBottom: `1px solid ${line}`, paddingBottom: 8 }}
        />

        <button
          className="btn-primary"
          style={{ marginTop: 24, width: '100%', textAlign: 'center', justifyContent: 'center', opacity: name.trim() ? 1 : 0.5 }}
          disabled={!name.trim()}
          onClick={() => commit(name, duration, note)}
        >
          STAMP IT
        </button>
      </div>
    </div>
  );
}

function Round({ dark, onClick, children }: { dark: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="mono"
      style={{
        width: 44,
        height: 44,
        borderRadius: 12,
        border: `1px solid ${dark ? 'var(--dark-border)' : 'var(--paper-rule-strong)'}`,
        color: dark ? 'var(--on-dark-2)' : 'var(--ink)',
        fontSize: 20,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'none',
      }}
    >
      {children}
    </button>
  );
}
