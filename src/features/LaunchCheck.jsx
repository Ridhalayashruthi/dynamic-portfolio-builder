import { useRef, useState } from 'react';
import { CheckCircle, Shield, Download, Upload } from 'lucide-react';
import { makeBackup, readBackup, reviewPortfolio, MAX_BACKUP_BYTES } from '../launchCheck.js';

export default function LaunchCheck({ data, onRestore, jump }) {
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState('');
  const input = useRef(null);
  const dialog = useRef(null);
  const revision = useRef(0);
  const checks = reviewPortfolio(data);
  const required = checks.filter(c => c.status === 'required').length;
  const optional = checks.filter(c => c.status === 'suggestion').length;

  function backup() {
    const url = URL.createObjectURL(new Blob([makeBackup(data)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.download = 'portfolio-editable-backup.json';
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice('Editable backup downloaded. Keep it somewhere private; it contains your draft details.');
  }

  async function restore(event) {
    const file = event.target.files?.[0];
    const read = ++revision.current;
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('Choose a backup under 3 MB.');
      const next = readBackup(await file.text());
      if (read !== revision.current) return;
      setPending(next);
      setNotice('');
      dialog.current.showModal();
    } catch {
      if (read === revision.current) setNotice('Could not read this backup. Choose a JSON file exported from this builder. Your draft is unchanged.');
    }
  }

  return <section className="launch-check" aria-labelledby="launch-check-title">
    <details>
      <summary><span><CheckCircle size={19} aria-hidden="true" /> <strong id="launch-check-title">Ready to share?</strong></span><span className="launch-badge">{required ? required + ' to check' : optional ? optional + (optional === 1 ? ' suggestion' : ' suggestions') : 'Checks passed'}</span></summary>
      <p>Review these before sending your portfolio. Optional details are not requirements.</p>
      <ul className="launch-list">{checks.map(c => <li key={c.title}>
        <span className={'launch-state ' + c.status}>{c.status === 'ready' ? '✓' : c.status === 'required' ? '!' : '○'}</span>
        <div><strong>{c.title}</strong><p>{c.detail}</p></div>
        {c.status !== 'ready' && <button type="button" className="text-button" onClick={() => jump(c.target)}>Review</button>}
      </li>)}</ul>
      <p className="field-help">This local checklist checks content and link format, not credentials, website availability or accuracy.</p>
    </details>
    <details className="backup-section">
      <summary><span><Shield size={19} aria-hidden="true" /> <strong>Keep an editable copy</strong></span></summary>
      <p>HTML is for sharing. A backup lets you edit your portfolio on another device or recover it after clearing browser data.</p>
      <div className="actions">
        <button type="button" className="button button-secondary" onClick={backup}><Download size={16} aria-hidden="true"/> Download backup</button>
        <button type="button" className="button button-quiet" onClick={() => input.current.click()}><Upload size={16} aria-hidden="true"/> Restore backup</button>
        <input ref={input} hidden type="file" accept=".json,application/json" onChange={restore}/>
      </div>
      <p className="field-help">Backup files are unencrypted. Keep them private; they include your complete draft and photo. Nothing is uploaded.</p>
    </details>
    <p role="status" className={notice ? 'builder-notice' : 'sr-only'}>{notice}</p>
    <dialog ref={dialog} aria-labelledby="restore-title">
      <h2 id="restore-title">Replace your current draft?</h2>
      {pending && <p>Backup: <strong>{pending.name || 'Unnamed draft'}</strong> — {pending.role || 'No headline'}<br/>{pending.projects.length} project(s), {pending.experience.length} role(s).<br/>The current local draft will be replaced.</p>}
      <form method="dialog" className="actions">
        <button className="button button-quiet" autoFocus onClick={() => setPending(null)}>Cancel</button>
        <button className="button button-primary" type="submit" onClick={() => { if (pending) onRestore(pending); setPending(null); setNotice('Backup restored. Review your portfolio before sharing.'); }}>Restore draft</button>
      </form>
    </dialog>
  </section>;
}
