import { useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ResumeImport from '../features/ResumeImport.jsx';
import PortfolioShare from '../features/PortfolioShare.jsx';
import LaunchCheck from '../features/LaunchCheck.jsx';
import { applyResume } from '../resumeImport.js';
import { Download, Eye, Pencil, Plus, Shield, Trash2 } from 'lucide-react';
import { canExport, cleanPortfolio, contactUrl, downloadPortfolio, IMAGE_TYPES, EXPERIENCE_DESCRIPTION_LIMIT, PORTFOLIO_FIELD_LIMITS, PROJECT_DESCRIPTION_LIMIT, getPortfolioPreview, MAX_ENTRIES, MAX_IMAGE_SIZE, publicUrl, renderPortfolio, safePhoto, samplePortfolio, THEMES } from '../portfolio.js';

function Field({ label, value, onChange, placeholder, max, area = false, type = 'text', autoComplete }) {
  const errorId = useId();
  const [touched, setTouched] = useState(false);
  const validator = type === 'email' ? contactUrl : type === 'url' ? publicUrl : null;
  const invalid = Boolean(touched && value.trim() && validator && !validator(value));
  const props = { value, onChange: event => onChange(event.target.value), placeholder, maxLength: max, autoComplete,
    onBlur: validator ? () => setTouched(true) : undefined,
    'aria-invalid': invalid || undefined, 'aria-describedby': invalid ? errorId : undefined };
  return <label className="field"><span>{label}</span>{area ? <textarea {...props} rows={4} /> :
    <input {...props} type={type === 'url' ? 'text' : type} inputMode={type === 'url' ? 'url' : undefined} />}
    {invalid && <small id={errorId} className="field-error">{type === 'email' ? 'Enter an email like name@example.com.' : 'Enter a web address like https://example.com.'} This field won’t appear in the download until corrected.</small>}
  </label>;
}

function Section({ number, title, subtitle, children, id }) {
  return <section className="editor-section workspace-target" id={id} tabIndex={-1}>
    <div className="section-head"><span className="section-index" aria-hidden="true">{number}</span><div><h2>{title}</h2><p>{subtitle}</p></div></div>
    {children}
  </section>;
}

const emptyEntry = {
  projects: { title: '', description: '', link: '', repoLink: '' },
  experience: { title: '', company: '', dates: '', description: '' },
};

export default function CreatePortfolio({ data, update, reset, saved }) {
  const [notice, setNotice] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [photoLoading, setPhotoLoading] = useState(false);
  const [viewport, setViewport] = useState('wide');
  const dialog = useRef(null);
  const privacyDialog = useRef(null);
  const editorTarget = useRef(null);
  const previewTarget = useRef(null);
  const photoRead = useRef(0);
  const latest = useRef(data);
  const preview = useMemo(() => getPortfolioPreview(data), [data]);
  const output = useMemo(() => renderPortfolio(preview.data), [preview]);
  const ready = canExport(data);
  const links = [data.website, data.github, data.linkedin, ...data.projects.flatMap(project => [project.link, project.repoLink])];
  const invalidContacts = links.filter(value => value.trim() && !publicUrl(value)).length
    + Number(Boolean(data.email.trim() && !contactUrl(data.email)));
  function jumpTo(target) {
    target.current?.scrollIntoView({ block: 'start' });
    target.current?.focus({ preventScroll: true });
  }
  const set = (field, value) => {
    const next = { ...latest.current, [field]: value };
    latest.current = next;
    update(next);
  };
  const replace = (next) => { latest.current = next; update(next); };
  const updateEntry = (group, index, key, value) => set(group, latest.current[group].map((item, i) => i === index ? { ...item, [key]: value } : item));
  const removeEntry = (group, index) => set(group, latest.current[group].filter((_, i) => i !== index));
  const addEntry = group => {
    if (latest.current[group].length < MAX_ENTRIES) set(group, [...latest.current[group], { ...emptyEntry[group] }]);
  };

  function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const revision = ++photoRead.current;
    setPhotoLoading(false);
    if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_SIZE) {
      setPhotoError('Choose a PNG, JPEG, or WebP photo smaller than 1 MB.');
      return;
    }
    setPhotoError('');
    setPhotoLoading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      if (revision !== photoRead.current) return;
      const image = safePhoto(reader.result);
      try {
        if (!image) throw new Error('Invalid image');
        const probe = new Image();
        probe.src = image;
        await probe.decode();
        if (revision === photoRead.current) set('profileImage', image);
      } catch {
        if (revision === photoRead.current) setPhotoError('This image could not be opened. Choose another PNG, JPEG, or WebP photo.');
      } finally {
        if (revision === photoRead.current) setPhotoLoading(false);
      }
    };
    reader.onerror = () => {
      if (revision !== photoRead.current) return;
      setPhotoLoading(false);
      setPhotoError('The photo could not be read. Try another file.');
    };
    reader.readAsDataURL(file);
  }

  function applySample() {
    photoRead.current++;
    setPhotoLoading(false);
    setPhotoError('');
    replace(cleanPortfolio({ ...samplePortfolio, theme: latest.current.theme }));
    setNotice('Fictional sample loaded. Replace the example details with your own.');
  }

  function resetAll() {
    photoRead.current++;
    setPhotoLoading(false);
    setPhotoError('');
    latest.current = cleanPortfolio({});
    reset();
    setNotice('Draft cleared.');
  }

  const hasDraft = Boolean(data.name || data.role || data.about || data.profileImage || data.projects.length || data.experience.length || data.theme !== 'editorial' || data.location || data.email || data.github || data.linkedin || data.website || data.skills);

  return <div className="shell builder">
    <div className="builder-heading">
      <div><p className="eyebrow">YOUR WORKSPACE</p><h1>Build your portfolio</h1><p className="lede">Add what you want to share. The preview updates as you go.</p></div>
      <div className="actions">
        <button className="button button-quiet" type="button" onClick={() => hasDraft ? dialog.current.showModal() : applySample()}>Load sample</button>
        <PortfolioShare data={data} disabled={!ready || photoLoading} />
        <button className="button button-primary" type="button" disabled={!ready || photoLoading} onClick={() => { downloadPortfolio(data); setNotice('HTML download started. Open the file in any browser.'); }}><Download size={17} aria-hidden="true" /> Download HTML</button>
      </div>
    </div>

    <div className="draft-toolbar">
      <button type="button" className="privacy-button" aria-haspopup="dialog" onClick={() => privacyDialog.current.showModal()}>
        <Shield size={16} aria-hidden="true" /> Privacy &amp; autosave
      </button>
      <button type="button" className="text-button" disabled={!hasDraft} onClick={() => dialog.current.showModal()}>Draft options</button>
    </div>
    {saved === false && <p className="draft-save-warning" role="status"><strong>This browser couldn’t save your latest changes.</strong> Download your portfolio before leaving to keep a copy.</p>}
    <dialog ref={privacyDialog} className="privacy-dialog" aria-labelledby="privacy-title">
      <h2 id="privacy-title">Privacy &amp; autosave</h2>
      <p><strong>Your draft saves automatically in this browser when browser storage is available.</strong> It’ll be here when you return using the same browser.</p>
      <p>Your text and files are processed on your device. The Builder doesn’t upload them. Page visits may be logged separately.</p>
      <p>Anyone you share your downloaded portfolio or snapshot link with can see its included information. Snapshot links contain the portfolio details and can be forwarded.</p>
      <form method="dialog" className="actions">
        <button type="submit" className="button button-quiet" autoFocus>Close</button>
      </form>
    </dialog>
    <div className="builder-feedback">
      {!ready && <p className="field-help">Add your name and headline to enable sharing and Download HTML.</p>}
      {invalidContacts > 0 && <p className="field-error">{invalidContacts} {invalidContacts === 1 ? 'email or link will' : 'emails or links will'} be left out until corrected.</p>}
      <p className={notice ? 'builder-notice' : 'sr-only'} role="status">{notice}</p>
    </div>
    <dialog ref={dialog}>
      <h2>Replace or clear this draft?</h2>
      <p>Download your portfolio first if you want to keep the current version. These actions replace the draft in this browser.</p>
      <form method="dialog" className="actions">
        <button className="button button-quiet" autoFocus>Cancel</button>
        <button className="button button-secondary" onClick={applySample}>Replace with sample</button>
        <button className="button button-danger" onClick={resetAll}>Clear draft</button>
      </form>
    </dialog>

    <ResumeImport data={data} onApply={(candidate, overwrite) => {
      const result = applyResume(latest.current, candidate, overwrite);
      if (result.fields.length) replace(result.next);
      setNotice(result.fields.length ? 'Resume details added. Review and edit them before downloading.' : 'No new resume details were added.');
    }} />

    <LaunchCheck data={data} onRestore={next => { photoRead.current++; setPhotoLoading(false); setPhotoError(''); replace(next); }} jump={id => { const target = document.getElementById(id); target?.scrollIntoView({block:'start'}); target?.focus({preventScroll:true}); }} />
    <div className="workspace-grid">
      <div ref={editorTarget} className="editor workspace-target" tabIndex={-1} aria-label="Portfolio details">
        <Section id="profile" number="01" title="Profile" subtitle="Name and headline are needed to download. Everything else is optional.">
          <div className="field-row">
            <Field label="Full name (required)" value={data.name} onChange={value => set('name', value)} max={80} placeholder="Your name" autoComplete="name" />
            <Field label="Professional headline (required)" value={data.role} onChange={value => set('role', value)} max={110} placeholder="Your professional headline" autoComplete="organization-title" />
          </div>
          <Field label="About" value={data.about} onChange={value => set('about', value)} max={PORTFOLIO_FIELD_LIMITS.about} area placeholder="Tell visitors what you do and what you enjoy building." />
          <Field label="Location" value={data.location} onChange={value => set('location', value)} max={80} placeholder="City, country" />
          <div className="photo-row">
            <label className="field"><span>Profile photo</span><input type="file" accept={IMAGE_TYPES.join(',')} onChange={upload} aria-describedby="photo-help" /></label>
            {data.profileImage && <button type="button" className="button button-quiet" onClick={() => { photoRead.current++; setPhotoLoading(false); setPhotoError(''); set('profileImage', ''); }}>Remove photo</button>}
          </div>
          <p id="photo-help" className="field-help">Optional, up to 1 MB. PNG, JPEG, or WebP. Embedded in the downloaded file.</p>
          {photoLoading && <p role="status" className="field-help">Reading your photo…</p>}
          {photoError && <p role="alert" className="field-error">{photoError}</p>}
        </Section>

        <Section id="skills" number="02" title="Skills & links" subtitle="Only non-empty sections show on your portfolio.">
          <Field label="Skills" value={data.skills} onChange={value => set('skills', value)} max={PORTFOLIO_FIELD_LIMITS.skills} placeholder="React, Accessibility, Figma" />
          <p className="field-help">Separate skills with commas.</p>
          <div className="field-row">
            <Field label="Email" type="email" value={data.email} onChange={value => set('email', value)} max={120} placeholder="hello@example.com" autoComplete="email" />
            <Field label="Website URL" type="url" value={data.website} onChange={value => set('website', value)} max={500} placeholder="https://example.com" />
            <Field label="GitHub URL" type="url" value={data.github} onChange={value => set('github', value)} max={500} placeholder="https://github.com/your-name" />
            <Field label="LinkedIn URL" type="url" value={data.linkedin} onChange={value => set('linkedin', value)} max={500} placeholder="https://www.linkedin.com/in/your-name" />
          </div>
          <p className="field-help">Only valid email and web links are included in the export.</p>
        </Section>

        <Section id="projects" number="03" title="Projects" subtitle="Show what you built and why it mattered.">
          {data.projects.map((item, index) => <fieldset className="entry" key={index}>
            <legend>Project {index + 1}</legend>
            <Field label={'Project ' + (index + 1) + ' title'} value={item.title} onChange={value => updateEntry('projects', index, 'title', value)} max={100} placeholder="Project name" />
            <Field label={'Project ' + (index + 1) + ' description'} value={item.description} onChange={value => updateEntry('projects', index, 'description', value)} max={PROJECT_DESCRIPTION_LIMIT} area placeholder="What problem did it solve? What did you contribute?" />
            <Field type="url" label={'Project ' + (index + 1) + ' demo or website link'} value={item.link} onChange={value => updateEntry('projects', index, 'link', value)} max={500} placeholder="https://example.com" />
            <Field type="url" label={'Project ' + (index + 1) + ' GitHub link'} value={item.repoLink || ''} onChange={value => updateEntry('projects', index, 'repoLink', value)} max={500} placeholder="https://github.com/your-name/repository" />
            <button className="text-button entry-remove" type="button" onClick={() => removeEntry('projects', index)}><Trash2 size={15} aria-hidden="true" /> Remove project {index + 1}</button>
          </fieldset>)}
          <button className="button button-secondary add-button" type="button" onClick={() => addEntry('projects')} disabled={data.projects.length >= MAX_ENTRIES}><Plus size={17} aria-hidden="true" /> Add project</button>
        </Section>

        <Section id="experience" number="04" title="Experience" subtitle="Include roles, internships, or volunteer work.">
          {data.experience.map((item, index) => <fieldset className="entry" key={index}>
            <legend>Role {index + 1}</legend>
            <div className="field-row">
              <Field label={'Role ' + (index + 1) + ' title'} value={item.title} onChange={value => updateEntry('experience', index, 'title', value)} max={100} placeholder="Frontend Engineer" />
              <Field label={'Role ' + (index + 1) + ' organization'} value={item.company} onChange={value => updateEntry('experience', index, 'company', value)} max={100} placeholder="Organization name" />
            </div>
            <Field label={'Role ' + (index + 1) + ' dates'} value={item.dates} onChange={value => updateEntry('experience', index, 'dates', value)} max={70} placeholder="2022 – Present" />
            <Field label={'Role ' + (index + 1) + ' description'} value={item.description} onChange={value => updateEntry('experience', index, 'description', value)} max={EXPERIENCE_DESCRIPTION_LIMIT} area placeholder="Share a contribution or achievement." />
            <button className="text-button entry-remove" type="button" onClick={() => removeEntry('experience', index)}><Trash2 size={15} aria-hidden="true" /> Remove role {index + 1}</button>
          </fieldset>)}
          <button className="button button-secondary add-button" type="button" onClick={() => addEntry('experience')} disabled={data.experience.length >= MAX_ENTRIES}><Plus size={17} aria-hidden="true" /> Add role</button>
        </Section>
      </div>

      <aside ref={previewTarget} tabIndex={-1} id="live-portfolio" className="preview-pane workspace-target" aria-labelledby="preview-title">
        <div className="preview-head">
          <div><p className="eyebrow">{preview.isSample ? 'FICTIONAL EXAMPLE' : 'WHAT VISITORS WILL SEE'}</p><h2 id="preview-title">{preview.isSample ? 'Sample preview' : 'Your draft preview'}</h2></div>
          <Link to="/preview" className="button button-quiet"><Eye size={16} aria-hidden="true" /> Full preview</Link>
        </div>
        <fieldset className="theme-options"><legend>Theme</legend><div className="theme-grid">
          {Object.entries(THEMES).map(([key, theme]) => <label className="theme-option" key={key}>
            <input className="sr-only" type="radio" name="theme" checked={data.theme === key} onChange={() => set('theme', key)} />
            <span><i style={{ '--swatch': theme.accent, '--swatch-bg': theme.background }} aria-hidden="true" />{theme.label}</span>
          </label>)}
        </div></fieldset>
        <div className="viewport-tools" role="group" aria-label="Preview size">
          <button type="button" aria-pressed={viewport === 'wide'} onClick={() => setViewport('wide')}>Wide</button>
          <button type="button" aria-pressed={viewport === 'mobile'} onClick={() => setViewport('mobile')}>Phone</button>
        </div>
        <div className={'live-frame ' + viewport}><iframe sandbox="allow-popups allow-popups-to-escape-sandbox" title={preview.isSample ? 'Sample portfolio preview' : 'Your live portfolio preview'} srcDoc={output} /></div>
        <p className="field-help">{preview.isSample ? 'This example isn’t saved to your draft. Add your details to see your own portfolio, or choose Load sample to edit the example.' : ready ? 'Download one standalone HTML file. Opening it does not require this builder.' : 'Add your name and headline to enable download.'}</p>
        {!preview.isSample && <Link to="/sample" className="text-button">View the {samplePortfolio.name} sample (keeps your draft)</Link>}
      </aside>
    </div>
    <nav className="workspace-switch" aria-label="Builder shortcuts">
      <button className="button button-secondary" type="button" onClick={() => jumpTo(editorTarget)}><Pencil size={16} aria-hidden="true" /> Back to details</button>
      <button className="button button-primary" type="button" onClick={() => jumpTo(previewTarget)}><Eye size={16} aria-hidden="true" /> Jump to preview</button>
    </nav>
  </div>;
}
