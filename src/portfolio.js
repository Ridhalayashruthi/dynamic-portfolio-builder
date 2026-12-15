const KEY = 'portfolio-builder-draft-v1';
const LEGACY_KEY = 'portfolioData';
export const THEMES = {
  editorial: { label: 'Editorial', description: 'Warm paper and ink', background: '#f5efe3', panel: '#fffaf0', text: '#271e19', muted: '#645448', accent: '#9a4027', line: '#ded0bd' },
  studio: { label: 'Studio', description: 'Midnight and mint', background: '#111b24', panel: '#192732', text: '#f0f5f6', muted: '#b0c4ca', accent: '#78e1bc', line: '#344854' },
  minimal: { label: 'Minimal', description: 'White and cobalt', background: '#edf0f6', panel: '#ffffff', text: '#172440', muted: '#4e5d78', accent: '#254bb9', line: '#d5deee' },
};
export const blankPortfolio = {
  name: '', role: '', about: '', location: '', email: '', github: '', linkedin: '', website: '', skills: '',
  profileImage: '', theme: 'editorial', projects: [], experience: [],
};
// The pre-Maya example was saved as a regular draft, without a sample ID.
const retiredSample = {
  ...blankPortfolio,
  name: 'Alex Rivera',
  role: 'Frontend Engineer & Creative Technologist',
  about: 'I build fast, accessible interfaces that make complex information easier to use. My work brings design, code, and a curiosity for how people actually use the web together.',
  location: 'Lisbon, Portugal',
  skills: 'React, TypeScript, CSS, Accessibility, Testing',
  projects: [
    { title: 'Kite Studio', description: 'A design-system playground with accessible components, copyable examples, and clear documentation.', link: '' },
    { title: 'Fieldnotes', description: 'An offline-first notebook for organizing research and sharing well-structured project notes.', link: '' },
  ],
  experience: [{ title: 'Frontend Engineer', company: 'Signal Studio', dates: '2022 – Present', description: 'Built reusable features for a customer dashboard and introduced screen-reader checks into the release workflow.' }],
};
export const samplePortfolio = {
  ...blankPortfolio,
  name: 'Maya Raman',
  role: 'Frontend Engineer',
  about: 'I build React dashboards and self-service tools for teams that work with large amounts of data. I like turning long, repetitive tasks into clear flows that work on a phone and with a keyboard. I work with designers to test the tricky states early: slow loading, empty results, and errors.',
  location: 'Chennai, India',
  email: 'maya.raman@example.com',
  skills: 'React, TypeScript, CSS, REST APIs, Accessibility, Cypress',
  projects: [
    { title: 'Inventory Console', description: 'Built a searchable stock table with filters saved in the URL, so warehouse staff could share the exact view they were troubleshooting. Added keyboard navigation and tests for loading, empty, and error states.', link: '' },
    { title: 'Shift Planner', description: 'Built a mobile-friendly weekly schedule for a fictional cafe. Staff can filter by role, spot overlapping shifts, and export a CSV. The demo keeps edits in the browser so it can be tried without an account.', link: '' },
  ],
  experience: [
    { title: 'Frontend Engineer', company: 'Willow Finch Studio', dates: 'Jan 2023 – Present', description: 'Owned the frontend for an operations dashboard. Worked with design and QA to turn rough workflows into reusable React components and added Cypress checks for filtering and CSV exports.' },
    { title: 'Junior Web Developer', company: 'Harbor Finch Labs', dates: 'Jul 2021 – Dec 2022', description: 'Built responsive account pages, integrated REST APIs for status updates, and fixed form and keyboard issues found in QA.' },
  ],
};
export function getPortfolioPreview(data, sampleOnly = false) {
  const draft = cleanPortfolio(data);
  const hasContent = [...Object.keys(PORTFOLIO_FIELD_LIMITS), 'profileImage'].some(key => draft[key].trim())
    || [...draft.projects, ...draft.experience].some(entry => Object.values(entry).some(value => value.trim()));
  if (sampleOnly) return { data: samplePortfolio, isSample: true };
  if (!hasContent) return { data: { ...samplePortfolio, theme: draft.theme }, isSample: true };
  return { data: draft, isSample: false };
}
function string(value, length) {
  return typeof value === 'string' ? value.slice(0, length) : '';
}
function boundedDescription(value, limit) {
  if (typeof value !== 'string') return '';
  if (value.length <= limit) return value;
  const prefix = value.slice(0, limit);
  // Only truncate exceptional inputs; avoid showing a partial word when possible.
  const boundary = Math.max(prefix.lastIndexOf(' '), prefix.lastIndexOf('\n'), prefix.lastIndexOf('\t'));
  return (boundary > limit - 120 ? prefix.slice(0, boundary) : prefix).trimEnd();
}
export const PORTFOLIO_FIELD_LIMITS = { name: 80, role: 110, about: 5_000, location: 80, email: 120, github: 500, linkedin: 500, website: 500, skills: 2_000 };
export const PROJECT_DESCRIPTION_LIMIT = 8_000;
export const EXPERIENCE_DESCRIPTION_LIMIT = 16_000;
export const MAX_IMAGE_SIZE = 1_000_000;
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const MAX_ENTRIES = 12;
export function safePhoto(value) {
  return typeof value === 'string' && value.length <= Math.ceil(MAX_IMAGE_SIZE / 3) * 4 + 30 && /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i.test(value) ? value : '';
}
export function cleanPortfolio(value) {
  const source = value && typeof value === 'object' ? value : {};
  const data = { ...blankPortfolio };
  for (const [key, max] of Object.entries(PORTFOLIO_FIELD_LIMITS)) data[key] = string(source[key], max);
  data.theme = Object.hasOwn(THEMES, source.theme) ? source.theme : 'editorial';
  data.profileImage = safePhoto(source.profileImage);
  if (Array.isArray(source.projects)) data.projects = source.projects.slice(0, MAX_ENTRIES).map(item => ({
    title: string(item?.title, 100), description: boundedDescription(item?.description, PROJECT_DESCRIPTION_LIMIT), link: string(item?.link, 500), repoLink: string(item?.repoLink, 500),
  }));
  if (Array.isArray(source.experience)) data.experience = source.experience.slice(0, MAX_ENTRIES).map(item => ({
    title: string(item?.title, 100), company: string(item?.company, 100), dates: string(item?.dates, 70), description: boundedDescription(item?.description, EXPERIENCE_DESCRIPTION_LIMIT),
  }));
  return data;
}
export function loadDraft() {
  try {
    const raw = window.localStorage.getItem(KEY) ?? window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return { ...blankPortfolio };
    const draft = cleanPortfolio(JSON.parse(raw));
    // Compare every content field, not just the name. A changed draft belongs to the user.
    const original = cleanPortfolio({ ...retiredSample, theme: draft.theme });
    return JSON.stringify(draft) === JSON.stringify(original)
      ? cleanPortfolio({ ...samplePortfolio, theme: draft.theme })
      : draft;
  } catch {
    return { ...blankPortfolio };
  }
}
export function saveDraft(value) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
    return true;
  } catch { return false; }
}
export function clearDraft() {
  try {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(LEGACY_KEY);
    return true;
  } catch { return false; }
}
export function publicUrl(value) {
  if (typeof value !== 'string' || !value.trim() || value.includes('\\') || Array.from(value).some(char => char <= '\x1f' || char === '\x7f')) return '';
  const input = value.trim();
  // Bare hosts are convenient; arbitrary schemes, relative URLs, and embedded credentials are not.
  if (!/^https?:\/\//i.test(input) && !/^(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}(?:[/?#]|$)/i.test(input)) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(input) ? input : 'https://' + input);
    return !url.username && !url.password && url.hostname && /^(?:https?):$/.test(url.protocol) ? url.href : '';
  } catch { return ''; }
}
export function contactUrl(value) {
  const email = typeof value === 'string' ? value.trim() : '';
  if (!/^[A-Za-z0-9.!'*+_\x60~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(email)) return '';
  const [name, host] = email.split('@');
  return 'mailto:' + encodeURIComponent(name) + '@' + host;
}
export function canExport(value) {
  return Boolean(value.name.trim() && value.role.trim());
}
export function getFilename(name) {
  const slug = name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 65).replace(/-$/, '');
  return (slug || 'my') + '-portfolio.html';
}
const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
function external(label, href) {
  return href ? `<a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${escape(label)} <span aria-hidden="true">↗</span></a>` : '';
}
function section(id, title, content) {
  return content ? `<section aria-labelledby="${id}"><h2 id="${id}">${title}</h2>${content}</section>` : '';
}
export function formatAboutText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/).map(paragraph =>
    paragraph.replace(/([\p{L}\p{N}])-[ \t]*\n[ \t]*(?=[\p{L}\p{N}])/gu, '$1-')
      .replace(/\s+/g, ' ').trim(),
  ).filter(Boolean).join('\n\n');
}

export function renderPortfolio(value) {
  const p = cleanPortfolio(value);
  const theme = THEMES[p.theme];
  const visibleName = p.name.trim() || 'Your name';
  const name = escape(visibleName);
  const longestNamePart = Math.max(...visibleName.split(/\s+/).map(word => Array.from(word).length), 1);
  const nameFit = Math.min(12, Math.round(1000 / (longestNamePart * 1.03)) / 10);
  const about = formatAboutText(p.about).split('\n\n').filter(Boolean).map(paragraph => '<p>' + escape(paragraph) + '</p>').join('');
  const role = escape(p.role.trim() || 'Your professional headline');
  const skills = Array.from(new Set(p.skills.split(/[,\n]/).map(item => item.trim()).filter(Boolean)));
  const projects = p.projects.filter(i => i.title.trim() || i.description.trim()).map(item =>
    `<article><h3>${escape(item.title.trim() || 'Project')}</h3>${item.description.trim() ? `<p>${escape(item.description.trim())}</p>` : ''}${external('View project', publicUrl(item.link))}${publicUrl(item.repoLink) !== publicUrl(item.link) ? external('GitHub', publicUrl(item.repoLink)) : ''}</article>`).join('');
  const experience = p.experience.filter(i => i.title.trim() || i.company.trim() || i.description.trim()).map(item => {
    const detail = [item.company.trim(), item.dates.trim()].filter(Boolean).map(escape).join(' · ');
    return `<article><h3>${escape(item.title.trim() || 'Experience')}</h3>${detail ? `<p class="sub">${detail}</p>` : ''}${item.description.trim() ? `<p>${escape(item.description.trim())}</p>` : ''}</article>`;
  }).join('');
  const email = contactUrl(p.email);
  const links = [
    email ? `<a href="${escape(email)}">Email</a>` : '',
    external('GitHub', publicUrl(p.github)), external('LinkedIn', publicUrl(p.linkedin)), external('Website', publicUrl(p.website)),
  ].join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${name} · Portfolio</title>
<style>
:root{--ground:${theme.background};--panel:${theme.panel};--ink:${theme.text};--muted:${theme.muted};--accent:${theme.accent};--line:${theme.line};color-scheme:${p.theme === 'studio' ? 'dark' : 'light'}}
*{box-sizing:border-box} body{margin:0;background:var(--ground);color:var(--ink);font:16px/1.65 system-ui,sans-serif;overflow-wrap:anywhere} main{width:min(100%,940px);margin:auto;padding:clamp(22px,6vw,80px)}
.hero{border-block:1px solid var(--line);padding:clamp(26px,6vw,58px) 0;display:flex;gap:24px;align-items:flex-start;justify-content:space-between}.hero>div{min-width:0;flex:1;container-type:inline-size}.hero img{width:clamp(64px,16vw,128px);aspect-ratio:1;object-fit:cover;border:1px solid var(--line);border-radius:18px}
.eyebrow{font-size:.72rem;color:var(--accent);text-transform:uppercase;letter-spacing:.16em;font-weight:750;margin:0 0 10px}.location{color:var(--muted);margin:8px 0 0}.role{margin:12px 0 0;font-size:clamp(1rem,3.5vw,1.32rem);font-weight:650;color:var(--muted)}
h1,h2,h3{line-height:1.12;margin:0}h1{font-family:Georgia,serif;letter-spacing:-.04em;font-size:clamp(1rem,min(7vw,var(--name-fit)),4rem);text-wrap:balance;word-break:normal;overflow-wrap:break-word} h2{font-size:clamp(1.35rem,3vw,2rem);letter-spacing:-.025em;margin-bottom:15px} h3{font-size:1.1rem} section{margin-top:36px}
p{white-space:pre-wrap;margin:12px 0 0;max-width:72ch}.sub{font-size:.88rem;color:var(--muted);margin-top:7px} a{color:var(--accent);text-decoration-thickness:1px;text-underline-offset:4px;} a:focus-visible{outline:2px solid var(--accent);outline-offset:4px}
.tags,.links{list-style:none;padding:0;display:flex;gap:8px 12px;flex-wrap:wrap;margin:0}.tags li{background:var(--panel);border:1px solid var(--line);padding:3px 11px;border-radius:99px}.links a{padding:5px 0;display:inline-block}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}.stack{display:grid;gap:12px}article{background:var(--panel);border:1px solid var(--line);padding:18px;border-radius:13px;min-width:0}article a{display:inline-block;margin-top:12px;margin-inline-end:16px}
@media(max-width:440px){.hero{flex-direction:column;gap:16px}.hero>div{width:100%;flex:auto}.hero img{order:-1;width:64px}}
@media print{main{max-width:none;padding:0}body,article{background:white!important;color:black!important}article{break-inside:avoid}.hero{padding:16px 0}section{margin-top:24px}.role,.sub,.location,.eyebrow,a{color:#333!important}}
</style></head>
<body><main>
<header class="hero"><div><p class="eyebrow">Portfolio</p><h1 style="--name-fit:${nameFit}cqi">${name}</h1><p class="role">${role}</p>${p.location.trim() ? `<p class="location">${escape(p.location.trim())}</p>` : ''}</div>${p.profileImage ? `<img src="${escape(p.profileImage)}" alt="" width="128" height="128">` : ''}</header>
${section('about', 'About', about)}
${section('skills', 'Skills', skills.length ? `<ul class="tags">${skills.map(skill => `<li>${escape(skill)}</li>`).join('')}</ul>` : '')}
${section('projects', 'Selected projects', projects ? `<div class="grid">${projects}</div>` : '')}
${section('experience', 'Experience', experience ? `<div class="stack">${experience}</div>` : '')}
${section('contact', 'Contact', links ? `<div class="links">${links}</div>` : '')}
</main></body></html>`;
}
export function downloadPortfolio(data) {
  if (!canExport(data)) return;
  const url = URL.createObjectURL(new Blob([renderPortfolio(data)], { type: 'text/html;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = getFilename(data.name);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
