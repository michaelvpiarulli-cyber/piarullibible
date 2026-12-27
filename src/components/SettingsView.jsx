import { useRef, useState } from 'react';
import { useTheme } from '../hooks/useTheme';
import { useReaderPrefs, READER_TRANSLATIONS } from '../hooks/useReaderPrefs';
import { backupSummary, createBackup, importBackup, parseBackup } from '../lib/backup';

export default function SettingsView() {
  const { pref, setPref } = useTheme();
  const { fontSize, canGrow, canShrink, bumpFont, translationId, setTranslationId } = useReaderPrefs();
  const [pending, setPending] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const summary = pending ? backupSummary(pending) : null;
  const exportData = () => {
    try {
      const backup = createBackup(localStorage);
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url; link.download = `piarulli-bible-${new Date().toISOString().slice(0, 10)}.json`; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Backup prepared. Keep the downloaded file somewhere you can find it.'); setError('');
    } catch { setError('Could not export. Please check whether device storage is available.'); }
  };
  const chooseFile = async e => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
    setError(''); setMessage(''); setPending(null);
    if (file.size > 20 * 1024 * 1024) { setError('Choose a backup smaller than 20 MB.'); return; }
    try { setPending(parseBackup(await file.text())); } catch (err) { setError(err.message); }
  };
  return <div className="settings-view">
    <div className="feature-intro"><span className="eyebrow">Make yourself at home</span><h2>A little more personal.</h2><p>Make reading comfortable. Keep your progress close.</p></div>
    <h3 className="section-title">Appearance</h3>
    <section className="settings-group" aria-label="Appearance">
      <div className="settings-row"><div><strong>Color appearance</strong><p>Follow your device, or choose your own.</p></div><div className="settings-segment" aria-label="Color appearance">{['system','light','dark'].map(value => <button type="button" key={value} aria-pressed={pref === value} onClick={() => setPref(value)}>{value[0].toUpperCase() + value.slice(1)}</button>)}</div></div>
      <div className="settings-row"><div><strong>Scripture text size</strong><p>Applies throughout the reader.</p></div><div className="font-stepper"><button type="button" aria-label="Smaller Scripture text" disabled={!canShrink} onClick={() => bumpFont(-1)}>A−</button><output aria-live="polite">{Math.round(fontSize * 16)} pt</output><button type="button" aria-label="Larger Scripture text" disabled={!canGrow} onClick={() => bumpFont(1)}>A+</button></div></div>
      <div className="settings-reading-preview"><span className="verse-number">1</span>In the beginning, God created the heavens and the earth.<small>Genesis 1:1 · World English Bible</small></div>
      <label className="settings-row"><div><strong>Default translation</strong><p>Your choice follows you through the reader.</p></div><select value={translationId} onChange={e => setTranslationId(e.target.value)}>{READER_TRANSLATIONS.map(t => <option key={t.id} value={t.id}>{t.label} — {t.name}</option>)}</select></label>
    </section>
    <h3 className="section-title">Your data</h3>
    <section className="settings-group" aria-label="Backups">
      <div className="settings-row"><div><strong>Saved on this device</strong><p>No account needed. Progress, notes, prayers, and drawings are stored in this browser. Export a backup before clearing browser data.</p></div><span className="local-badge"><span />Local</span></div>
      <div className="settings-row"><div><strong>Take it with you</strong><p>Export your progress, verse marks, journals, study notes, prayers, and drawings. Open the file in Settings on another device to import it.</p></div><div className="settings-backup-actions"><button type="button" className="btn-primary" onClick={exportData}>Export backup</button><button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>Import backup</button><input hidden ref={fileRef} type="file" accept=".json,application/json" aria-label="Choose Piarulli Bible backup" onChange={chooseFile} /></div></div>
      {pending && <div className="backup-review"><h4>Ready to bring your reading home?</h4><p>{summary.readings} completed readings · {summary.notes} notes · {summary.journal} journal entries · {summary.sermons} sermon notes</p><p>New entries will be added. Existing entries and plan dates on this device are kept when they conflict. The app reloads after importing.</p><div className="settings-backup-actions"><button type="button" className="btn-primary" onClick={() => { try { importBackup(localStorage, pending); window.location.reload(); } catch (err) { setError(err.message); } }}>Merge backup</button><button type="button" className="btn-secondary" onClick={() => setPending(null)}>Cancel</button></div></div>}
    </section>
    {message && <p className="settings-message" role="status">{message}</p>}{error && <p className="settings-error" role="alert">{error}</p>}
    <footer className="settings-footer"><strong>Piarulli Bible</strong><p>A daily practice of Scripture, reflection, and growth.</p></footer>
  </div>;
}
