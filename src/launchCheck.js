import { cleanPortfolio, contactUrl, publicUrl, canExport } from './portfolio.js';

const BACKUP_FORMAT = 'portfolio-builder-draft';
export const MAX_BACKUP_BYTES = 3_000_000;

export function makeBackup(value) {
  return JSON.stringify({ format: BACKUP_FORMAT, version: 1, data: cleanPortfolio(value) }, null, 2);
}

export function readBackup(value) {
  if (typeof value !== 'string' || new TextEncoder().encode(value).length > MAX_BACKUP_BYTES)
    throw new Error('Choose a backup under 3 MB.');
  const parsed = JSON.parse(value);
  if (parsed?.format !== BACKUP_FORMAT || parsed.version !== 1 || !parsed.data || typeof parsed.data !== 'object' || Array.isArray(parsed.data))
    throw new Error('Choose a Portfolio Builder backup file.');
  const data = cleanPortfolio(parsed.data);
  // Never silently restore a different draft due to missing or mistyped fields.
  if (Object.keys(data).some(key => !Object.hasOwn(parsed.data, key) || JSON.stringify(parsed.data[key]) !== JSON.stringify(data[key])))
    throw new Error('This backup contains unsupported or incomplete details.');
  return data;
}

export function reviewPortfolio(value) {
  const data = cleanPortfolio(value);
  const invalid = [data.website, data.github, data.linkedin, ...data.projects.flatMap(item => [item.link, item.repoLink])]
    .filter(link => link.trim() && !publicUrl(link)).length + Number(Boolean(data.email.trim() && !contactUrl(data.email)));
  const projects = data.projects.filter(p => p.title.trim() || p.description.trim());
  const experience = data.experience.filter(p => p.title.trim() || p.company.trim() || p.description.trim());
  const incompleteProjects = projects.filter(p => !p.title.trim() || !p.description.trim()).length;
  const checks = [
    { title: 'Name and professional headline', status: canExport(data) ? 'ready' : 'required', detail: canExport(data) ? 'Visitors can identify you and your work.' : 'Add both to enable export.', target: 'profile' },
    { title: 'About your work', status: data.about.trim() ? 'ready' : 'suggestion', detail: data.about.trim() ? 'You have an introduction.' : 'Tell visitors what you do in your own words.', target: 'profile' },
    { title: 'Work examples', status: projects.length && !incompleteProjects ? 'ready' : 'suggestion', detail: incompleteProjects ? 'Complete project titles and descriptions.' : projects.length ? 'Your projects have titles and descriptions.' : 'Add one real project, even a small personal one.', target: 'projects' },
    { title: 'Skills or experience', status: data.skills.trim() || experience.length ? 'ready' : 'suggestion', detail: data.skills.trim() || experience.length ? 'Visitors can see your skills or background.' : 'Add skills or relevant experience, if you have them.', target: 'skills' },
    { title: 'Valid contact and project links', status: invalid ? 'required' : 'ready', detail: invalid ? invalid + ' invalid link(s) or email will be omitted. Review the marked fields and project links.' : 'Entered links use supported web or email addresses. Open them yourself to check they work.', target: 'skills' },
    { title: 'Personal information', status: data.email.trim() || data.location.trim() || data.profileImage ? 'suggestion' : 'ready', detail: data.email.trim() || data.location.trim() || data.profileImage ? 'Check that you are happy to share your email, location or photo before exporting.' : 'No email, location or photo is included.', target: 'profile' },
  ];
  return checks;
}

export function privateVariant(value, { includePhoto = true, includeEmail = true, includeLocation = true } = {}) {
  const data = cleanPortfolio(value);
  if (!includePhoto) data.profileImage = '';
  if (!includeEmail) data.email = '';
  if (!includeLocation) data.location = '';
  return data;
}
