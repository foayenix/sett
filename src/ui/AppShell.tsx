import { useCallback, useEffect, useState } from 'react';
import { useStore } from '../state/store';
import type { Exercise, Session } from '../data/types';
import { Library } from './Library';
import { SessionDetail } from './SessionDetail';
import { Now } from './Now';
import { Glance } from './Glance';
import { Picker } from './Picker';
import { StampSheet } from './StampSheet';
import { prefersReducedMotion } from './motion';

type View = 'library' | 'glance' | 'now';
type Overlay =
  | { kind: 'none' }
  | { kind: 'picker'; from: 'paper' | 'instrument' }
  | { kind: 'stamp' }
  | { kind: 'detail'; session: Session };

export function AppShell() {
  const store = useStore();
  const { ready, active } = store;

  const [view, setView] = useState<View>('library');
  const [overlay, setOverlay] = useState<Overlay>({ kind: 'none' });
  const [transitioning, setTransitioning] = useState(false);

  // If a live session was resumed from a reload, land the user in it.
  useEffect(() => {
    if (ready && active && view === 'library' && overlay.kind === 'none') {
      // Only auto-jump once, on first ready; don't fight later navigation.
    }
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const goNow = useCallback(() => {
    setOverlay({ kind: 'none' });
    setView('now');
  }, []);

  // The signature moment: picking a lift from paper dims the room and brings a
  // single light up on the bar, then reveals the instrument.
  const enterInstrument = useCallback(
    (exercise: Exercise) => {
      if (!store.active) store.startSession();
      store.addLift(exercise);
      setOverlay({ kind: 'none' });
      if (prefersReducedMotion()) {
        goNow();
        return;
      }
      setTransitioning(true);
      setView('now');
      window.setTimeout(() => setTransitioning(false), 900);
    },
    [store, goNow],
  );

  // Adding another exercise while already in the instrument — no mode-shift.
  const addAnother = useCallback(
    (exercise: Exercise) => {
      store.addLift(exercise);
      setOverlay({ kind: 'none' });
    },
    [store],
  );

  const startSet = useCallback(() => setOverlay({ kind: 'picker', from: 'paper' }), []);
  const openStamp = useCallback(() => setOverlay({ kind: 'stamp' }), []);

  const onSealed = useCallback(() => {
    setView('library');
  }, []);

  if (!ready) {
    return (
      <div className="app-root">
        <div className="frame">
          <div className="surface surface--paper" style={{ alignItems: 'center', justifyContent: 'center' }}>
            <span className="eyebrow">SETT</span>
          </div>
        </div>
      </div>
    );
  }

  const paperVisible = view === 'library' || view === 'glance';

  return (
    <div className="app-root">
      <div className="frame">
        {view === 'library' && (
          <Library
            onOpenSession={(s) => setOverlay({ kind: 'detail', session: s })}
            onStartSet={startSet}
            onStamp={openStamp}
          />
        )}

        {view === 'glance' && <Glance onOpenSession={(s) => setOverlay({ kind: 'detail', session: s })} />}

        {view === 'now' && (
          <Now
            onExit={onSealed}
            onAddExercise={() => setOverlay({ kind: 'picker', from: 'instrument' })}
            onStamp={openStamp}
            onDiscard={() => {
              store.discardSession();
              setView('library');
            }}
          />
        )}

        {/* Bottom navigation — RECORD / NOW / GLANCE */}
        {paperVisible && (
          <nav className="tabbar" aria-label="Surfaces">
            <button
              className={`tab ${view === 'library' ? 'tab--active' : ''}`}
              onClick={() => setView('library')}
            >
              RECORD
            </button>
            <button
              className="tab"
              onClick={() => {
                if (active) setView('now');
                else startSet();
              }}
            >
              NOW
            </button>
            <button
              className={`tab ${view === 'glance' ? 'tab--active' : ''}`}
              onClick={() => setView('glance')}
            >
              GLANCE
            </button>
          </nav>
        )}

        {/* overlays */}
        {overlay.kind === 'detail' && (
          <SessionDetail session={overlay.session} onClose={() => setOverlay({ kind: 'none' })} />
        )}

        {overlay.kind === 'picker' && (
          <Picker
            mode={overlay.from}
            onPick={overlay.from === 'paper' ? enterInstrument : addAnother}
            onClose={() => setOverlay({ kind: 'none' })}
          />
        )}

        {overlay.kind === 'stamp' && (
          <StampSheet
            hasActive={!!active}
            onClose={() => setOverlay({ kind: 'none' })}
            onStamped={(inSession) => {
              setOverlay({ kind: 'none' });
              if (inSession) setView('now');
            }}
          />
        )}

        {/* the one orchestrated animated moment */}
        {transitioning && (
          <div className="transition" aria-hidden="true">
            <div className="transition__bar" />
          </div>
        )}
      </div>
    </div>
  );
}
