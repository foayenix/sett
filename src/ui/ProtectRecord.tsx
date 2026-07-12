import { useRef, useState } from 'react';
import { useStore } from '../state/store';
import { validateBackup, type BackupFile } from '../data/backup';
import { todayISO } from '../data/format';

// Export / import — the record lives only in this browser, so a manual,
// user-controlled backup is how it survives cleared site data or a new
// device. No cloud, no account: one JSON file the user can read.

interface Props {
  /** 'footer' renders the quiet block at the end of the ledger;
   *  'empty' renders a single import link for a blank device. */
  variant: 'footer' | 'empty';
}

export function ProtectRecord({ variant }: Props) {
  const { exportRecord, importRecord } = useStore();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const doExport = async () => {
    const file = await exportRecord();
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sett-record-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFilePicked = async (f: File | undefined) => {
    setError(null);
    if (!f) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(await f.text());
    } catch {
      setError('That file is not readable JSON. Nothing was imported.');
      return;
    }
    const result = validateBackup(parsed);
    if (!result.ok) {
      setError(`That file doesn't match a SETT export (${result.error}). Nothing was imported.`);
      return;
    }
    setPending(result.file);
  };

  const commit = async (mode: 'replace' | 'merge') => {
    if (!pending || busy) return;
    setBusy(true);
    try {
      await importRecord(pending, mode);
      setPending(null);
    } catch {
      setError('The import failed while writing. Your existing record was not replaced.');
      setPending(null);
    } finally {
      setBusy(false);
    }
  };

  const input = (
    <input
      ref={fileInput}
      type="file"
      accept="application/json,.json"
      style={{ display: 'none' }}
      aria-label="Import a SETT export file"
      onChange={(e) => {
        void onFilePicked(e.target.files?.[0]);
        e.target.value = '';
      }}
    />
  );

  const errorLine = error && (
    <div className="serif" style={{ marginTop: 10, fontStyle: 'italic', fontSize: 13.5, lineHeight: 1.45, color: 'var(--brass)' }} role="alert">
      {error}
    </div>
  );

  const sheet = pending && (
    <ImportSheet
      file={pending}
      busy={busy}
      onReplace={() => void commit('replace')}
      onMerge={() => void commit('merge')}
      onClose={() => setPending(null)}
    />
  );

  if (variant === 'empty') {
    return (
      <>
        <button className="link-quiet" style={{ marginTop: 12, alignSelf: 'flex-start' }} onClick={() => fileInput.current?.click()}>
          or restore from an exported file.
        </button>
        {errorLine}
        {input}
        {sheet}
      </>
    );
  }

  return (
    <div style={{ marginTop: 30, paddingTop: 18, borderTop: '1px solid var(--paper-rule-strong)' }}>
      <span className="mono" style={{ fontSize: 10, letterSpacing: '0.2em', color: 'var(--label-faint)' }}>
        PROTECT THE RECORD
      </span>
      <div className="serif" style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.5, color: 'var(--label)' }}>
        Everything here lives only in this browser. Export a copy before clearing site data or moving devices; import it to restore.
      </div>
      <div style={{ display: 'flex', gap: 18, marginTop: 12 }}>
        <button
          className="mono"
          onClick={() => void doExport()}
          style={{ fontSize: 10.5, letterSpacing: '0.12em', color: 'var(--signal)', background: 'none' }}
        >
          EXPORT JSON ↓
        </button>
        <button
          className="mono"
          onClick={() => fileInput.current?.click()}
          style={{ fontSize: 10.5, letterSpacing: '0.12em', color: 'var(--signal)', background: 'none' }}
        >
          IMPORT ↑
        </button>
      </div>
      {errorLine}
      {input}
      {sheet}
    </div>
  );
}

// The explicit moment: what the file holds, and exactly what each choice
// does to what's already on this device.
function ImportSheet({
  file,
  busy,
  onReplace,
  onMerge,
  onClose,
}: {
  file: BackupFile;
  busy: boolean;
  onReplace: () => void;
  onMerge: () => void;
  onClose: () => void;
}) {
  const n = (c: number, word: string) => `${c} ${word}${c === 1 ? '' : 's'}`;
  const savedOn = file.exportedAt.slice(0, 10);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet surface--paper"
        onClick={(e) => e.stopPropagation()}
        style={{ background: 'var(--paper)', padding: '22px 24px calc(24px + var(--safe-bottom))' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span className="mono" style={{ fontSize: 10.5, letterSpacing: '0.24em', color: 'var(--label)' }}>
            IMPORT
          </span>
          <button className="mono" onClick={onClose} style={{ fontSize: 11, letterSpacing: '0.08em', color: 'var(--label)', background: 'none' }}>
            CANCEL ×
          </button>
        </div>

        <h2 className="serif" style={{ margin: '10px 0 0', fontWeight: 500, fontSize: 24, color: 'var(--ink)', lineHeight: 1.1 }}>
          Restore from a file.
        </h2>
        <div className="mono" style={{ marginTop: 8, fontSize: 11, letterSpacing: '0.04em', color: 'var(--label)' }}>
          SETT export · saved {savedOn} · {n(file.sessions.length, 'session')} · {n(file.exercises.length, 'exercise')} ·{' '}
          {n(file.bodyweight.length, 'bodyweight entry').replace('entrys', 'entries')}
        </div>

        <button
          className="btn-primary"
          disabled={busy}
          onClick={onReplace}
          style={{ marginTop: 22, width: '100%', textAlign: 'center', justifyContent: 'center', opacity: busy ? 0.5 : 1 }}
        >
          REPLACE WHAT'S ON THIS DEVICE
        </button>
        <div className="serif" style={{ marginTop: 8, fontStyle: 'italic', fontSize: 13, lineHeight: 1.45, color: 'var(--label)' }}>
          Clears this device's record first, then restores the file exactly as it was exported.
        </div>

        <button
          className="btn-ghost"
          disabled={busy}
          onClick={onMerge}
          style={{ marginTop: 18, width: '100%', textAlign: 'center', opacity: busy ? 0.5 : 1 }}
        >
          ADD TO WHAT'S HERE
        </button>
        <div className="serif" style={{ marginTop: 8, fontStyle: 'italic', fontSize: 13, lineHeight: 1.45, color: 'var(--label)' }}>
          Keeps everything already on this device and adds the file's entries; an entry present in both is taken from the file.
        </div>
      </div>
    </div>
  );
}
