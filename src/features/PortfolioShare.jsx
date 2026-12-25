import { useRef, useState } from 'react';
import { Copy, Link2 } from 'lucide-react';
import { createShareUrl } from '../sharePortfolio.js';

export default function PortfolioShare({ data, disabled = false }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const [includePhoto, setIncludePhoto] = useState(true);
  const [includeEmail, setIncludeEmail] = useState(true);
  const [includeLocation, setIncludeLocation] = useState(true);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  function open() {
    setIncludePhoto(true);
    setIncludeEmail(true);
    setIncludeLocation(true);
    setUrl('');
    setError('');
    setCopied(false);
    dialog.current.showModal();
  }
  function generate() {
    setError('');
    setCopied(false);
    setUrl('');
    try {
      setUrl(createShareUrl(data, window.location.origin, { includePhoto, includeEmail, includeLocation }));
    } catch {
      setError('This portfolio is too large for a reliable share link, or the browser cannot create one. Try excluding the photo, or publish the downloaded HTML using the steps below.');
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      input.current?.select();
      setError('Copy the selected link manually.');
    }
  }

  return <>
    <button className="button button-secondary" type="button" aria-haspopup="dialog" disabled={disabled} onClick={open}><Link2 size={17} aria-hidden="true" /> Share portfolio</button>
    <dialog ref={dialog} aria-labelledby="share-title" className="share-dialog">
      <h2 id="share-title">Share your portfolio</h2>
      <p>Create a read-only snapshot anyone with the link can open. Your draft stays in this browser; the portfolio details are encoded in the link itself, not uploaded to our server.</p>
      <p className="share-warning"><strong>Review what you share.</strong> Recipients can forward the link. Editing your draft won’t change or revoke a previously shared snapshot.</p>
      {data.profileImage && <label className="share-photo"><input type="checkbox" checked={includePhoto} onChange={event => { setIncludePhoto(event.target.checked); setUrl(''); setError(''); setCopied(false); }} /> Include profile photo in shared link</label>}
      {data.email.trim() && <label className="share-photo"><input type="checkbox" checked={includeEmail} onChange={event => { setIncludeEmail(event.target.checked); setUrl(''); setError(''); setCopied(false); }} /> Include email in shared link</label>}
      {data.location.trim() && <label className="share-photo"><input type="checkbox" checked={includeLocation} onChange={event => { setIncludeLocation(event.target.checked); setUrl(''); setError(''); setCopied(false); }} /> Include location in shared link</label>}
      <p className="field-help">These switches remove the corresponding profile fields only. Check other text and project descriptions for personal details.</p>
      {!url && <button className="button button-primary" type="button" onClick={generate}>Generate share link</button>}
      {url && <>
        <label className="field"><span>Shareable URL</span><input ref={input} value={url} readOnly onFocus={event => event.target.select()} /></label>
        <div className="actions share-link-actions">
          <button className="button button-primary" type="button" onClick={copy}><Copy size={16} aria-hidden="true" /> {copied ? 'Copied!' : 'Copy link'}</button>
          <a className="button button-secondary" href={url} target="_blank" rel="noopener noreferrer">Open shared portfolio ↗</a>
        </div>
        <p role="status" className="field-help">{copied ? 'Link copied. Share it with your intended recipients.' : 'This link contains the snapshot and may be long. Test it after sharing.'}</p>
      </>}
      {error && <p className="field-error" role="alert">{error}</p>}
      <details className="share-help">
        <summary>Want a short, permanent website link?</summary>
        <ol>
          <li>Download your HTML and rename it to <code>index.html</code>.</li>
          <li>Place it in a folder and upload that folder to <a href="https://app.netlify.com/drop" target="_blank" rel="noopener noreferrer">Netlify Drop ↗</a>.</li>
          <li>Copy the published website URL. Only publish information you want publicly visible.</li>
        </ol>
        <p>Or attach the original HTML file in an email so the recipient can download and open it offline.</p>
      </details>
      <form method="dialog" className="actions"><button type="submit" className="button button-quiet" autoFocus>Close</button></form>
    </dialog>
  </>;
}
