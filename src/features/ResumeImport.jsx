import { useRef, useState } from 'react';
import { FileUp } from 'lucide-react';
import { applyResume, parseResumeReview, resumeFields } from '../resumeImport.js';
import './ResumeImport.css';

const supported = '.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain';
const labels = {
  name: 'Full name', role: 'Headline', location: 'Location', email: 'Email', about: 'About',
  skills: 'Skills', projects: 'Projects', experience: 'Experience', github: 'GitHub', linkedin: 'LinkedIn', website: 'Website',
};

function ReviewValue({ value, field }) {
  if (!Array.isArray(value)) return value;
  return <ul>{value.map((item, index) => <li key={index}>
    <strong>{item.title || (field === 'projects' ? 'Project' : 'Experience')}</strong>
    {(item.company || item.dates) && <span>{[item.company, item.dates].filter(Boolean).join(' · ')}</span>}
    {item.description && <span>{item.description}</span>}
    {item.link && <span>Demo: {item.link}</span>}
    {item.repoLink && <span>GitHub: {item.repoLink}</span>}
  </li>)}</ul>;
}

export default function ResumeImport({ data, onApply }) {
  const fileInput = useRef(null);
  const dialog = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [review, setReview] = useState(null);
  const candidate = review?.data;
  const fields = candidate ? resumeFields(candidate) : [];
  const empty = candidate ? applyResume(data, candidate).fields : [];
  const overlaps = fields.length > empty.length;

  async function choose(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || loading) return;
    setError('');
    setLoading(true);
    try {
      const { extractResumeText } = await import('../resumeFile.js');
      const parsed = parseResumeReview(await extractResumeText(file));
      if (!resumeFields(parsed.data).length) {
        setError('No portfolio details were recognized. Try a simple resume with headings such as Skills, Projects, and Work Experience.');
        return;
      }
      setReview(parsed);
      dialog.current?.showModal();
    } catch (failure) {
      setError(failure?.message || 'Could not read this resume.');
    } finally {
      setLoading(false);
    }
  }
  function accept(overwrite) {
    onApply(candidate, overwrite);
    dialog.current.close();
  }
  return <section className="resume-import" aria-labelledby="resume-import-title">
    <div className="resume-import-copy">
      <h2 id="resume-import-title">Start with your resume</h2>
      <p>Fill in details from a text-based PDF, DOCX, or TXT file (up to 8 MB). The file stays in this browser.</p>
      {loading && <p role="status">Reading your resume…</p>}
      {error && <p role="alert" className="field-error">{error}</p>}
    </div>
    <input type="file" accept={supported} onChange={choose} ref={fileInput} aria-label="Choose resume file" hidden />
    <button className="button button-secondary" type="button" disabled={loading} onClick={() => fileInput.current?.click()}><FileUp size={17} aria-hidden="true" /> Upload resume</button>
    <dialog ref={dialog} className="resume-review" onClose={() => setReview(null)} aria-labelledby="resume-review-title">
      <h2 id="resume-review-title">Review imported details</h2>
      <p>Check what was found before adding it to your draft. Only include contact details you want others to see in your exported portfolio.</p>
      {review?.limitedFields.length > 0 && <p role="status"><strong>Import limit reached:</strong> {review.limitedFields.map(field => labels[field]).join(', ')} could not fit in full. Compare the details below with your resume before applying.</p>}
      <dl>{fields.map(field => <div key={field}><dt>{labels[field]}</dt><dd><ReviewValue value={candidate[field]} field={field} /></dd></div>)}</dl>
      {overlaps && <p>{empty.length ? 'Fill empty fields keeps your existing details. ' : 'Your draft already contains all of the matched fields. '}Replacing affects only the fields shown above, including any projects or experience listed here.</p>}
      <div className="actions">
        <form method="dialog"><button className="button button-quiet" autoFocus>Cancel</button></form>
        {empty.length > 0 && <button className="button button-primary" type="button" onClick={() => accept(false)}>{overlaps ? 'Fill empty fields' : 'Add to draft'}</button>}
        {overlaps && <button className="button button-secondary" type="button" onClick={() => accept(true)}>Replace matching fields</button>}
      </div>
    </dialog>
  </section>;
}
