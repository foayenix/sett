import { useMemo } from 'react';
import { useStore } from '../state/store';
import type { Session } from '../data/types';
import { lastDays } from '../data/derive';
import { sessionHeadline, stampDate } from '../data/format';

interface Props {
  onOpenSession: (s: Session) => void;
}

export function Glance({ onOpenSession }: Props) {
  const { sessions, prs } = useStore();
  const days = useMemo(() => lastDays(sessions, 10), [sessions]);
  const trained = days.filter((d) => d.active).length;
  const recent = sessions.slice(0, 6);

  return (
    <div className="surface surface--paper">
      <div className="scroll pad no-scrollbar" style={{ paddingTop: 'calc(26px + var(--safe-top))', paddingBottom: 34 }}>
        <span className="eyebrow">A QUIET GLANCE</span>
        <h1
          className="serif"
          style={{ margin: '8px 0 0', fontWeight: 500, fontSize: 30, letterSpacing: '-0.01em', color: 'var(--ink)', lineHeight: 1 }}
        >
          The last ten days.
        </h1>

        {/* day dots */}
        <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px 0' }}>
          {days.map((d) => (
            <div key={d.iso} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '12px 0' }}>
              <span className="mono" style={{ fontSize: 9.5, letterSpacing: '0.08em', color: 'var(--label-faint)' }}>
                {d.wd}
              </span>
              <span className="mono" style={{ fontSize: 15, color: 'var(--ink)' }}>
                {d.dn}
              </span>
              <div
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 2,
                  background: d.active ? 'var(--ink)' : 'transparent',
                  border: `1px solid ${d.active ? 'var(--ink)' : '#b4bbbb'}`,
                }}
              />
              <span className="serif" style={{ fontSize: 10.5, color: 'var(--label-faint)', height: 14, overflow: 'hidden', maxWidth: 56, textAlign: 'center', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                {d.label}
              </span>
            </div>
          ))}
        </div>

        {/* honest summary — no goals, no shaming */}
        <div style={{ marginTop: 22, paddingTop: 22, borderTop: '1px solid var(--paper-rule-strong)' }}>
          <div className="serif" style={{ fontSize: 19, color: 'var(--ink)', lineHeight: 1.35 }}>
            {trained === 0
              ? 'Nothing in the last ten days.'
              : `Trained ${trained} of the last 10 days.`}
          </div>
          <div className="mono" style={{ fontSize: 12, letterSpacing: '0.02em', color: 'var(--label)', marginTop: 6 }}>
            It's all here, in order. Nothing lost.
          </div>
        </div>

        {/* recent list */}
        <div style={{ marginTop: 8 }}>
          {recent.map((s) => {
            const head = sessionHeadline(s, prs.bySession.get(s.id));
            return (
              <button
                key={s.id}
                onClick={() => onOpenSession(s)}
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 12,
                  padding: '15px 0',
                  width: '100%',
                  textAlign: 'left',
                  borderBottom: '1px solid var(--paper-rule)',
                  background: 'none',
                }}
              >
                <span className="mono" style={{ fontSize: 11, letterSpacing: '0.1em', color: 'var(--label)', whiteSpace: 'nowrap', width: 78 }}>
                  {stampDate(s.date)}
                </span>
                <span className="serif" style={{ flex: 1, minWidth: 0, fontSize: 15.5, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {s.focus}
                </span>
                <span className="mono" style={{ fontSize: 12.5, color: 'var(--ink)', whiteSpace: 'nowrap' }}>
                  {head.num} {head.unit}
                </span>
              </button>
            );
          })}
          {recent.length === 0 && (
            <div className="serif" style={{ padding: '28px 0', fontStyle: 'italic', fontSize: 15, color: 'var(--label)' }}>
              Once you log a set or stamp an activity, it shows here.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
