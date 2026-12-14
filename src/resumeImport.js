import { cleanPortfolio, contactUrl, formatAboutText, publicUrl } from './portfolio.js';

export const MAX_RESUME_TEXT = 80_000;
const FIELD_NAMES = ['name', 'role', 'email', 'location', 'about', 'skills', 'website', 'github', 'linkedin', 'projects', 'experience'];
const HEADINGS = {
  about: /^(?:about(?: me)?|profile|(?:(?:professional |career |executive |profile )?summary|summary of qualifications)|(?:career )?objective|professional profile)$/i,
  skills: /^(?:technical |core |professional )?(?:skills(?: and tools)?|competencies|technologies|tech stack|expertise)$/i,
  projects: /^(?:(?:selected|personal|professional|academic|featured|key|technical) )?projects(?: and portfolio)?$/i,
  experience: /^(?:(?:professional|work|relevant|industry|career|employment|technical) experience|experience|work history|employment(?: history)?|internships)$/i,
  skip: /^(?:education(?: and certifications)?|academic background|certifications?|licenses(?: and certifications)?|awards(?: and honours)?|honou?rs|references|interests|hobbies|languages|publications|volunteering|training|achievements|additional information|cover letter|curriculum vitae|resume|résumé|contact(?: information)?|declaration)$/i,
};
const EMAIL = /[A-Z0-9.!'*+_%~-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)+/i;
const LINK = /https?:\/\/[^\s<>[\]()|,;]+|(?:www\.|github\.com\/|linkedin\.com\/)[a-z\d./_?%#=&+~-]+/gi;
const JOB = /\b(?:engineer|developer|architect|designer|technologist|analyst|scientist|manager|consultant|specialist|intern|lead|director|coordinator|writer|researcher|student|tester|recruiter|administrator|accountant|teacher|associate|strategist|officer|executive|technician|founder)\b/i;
const MONTH = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
const DATE = new RegExp('(?:(?:' + MONTH + '\\.?\\s+|\\d{1,2}[/.-])?(?:19|20)\\d{2})\\s*(?:[-–—]|\\bto\\b)\\s*(?:(?:' + MONTH + '\\.?\\s+|\\d{1,2}[/.-])?(?:19|20)\\d{2}|present|current|now|ongoing)', 'i');
const BULLET = /^(?:[•●▪◦‣*–—-]\s+|\d{1,2}[.)]\s+)/;
const SEPARATOR = /\s+[|–—]\s+|\s+-\s+/;
const LABEL = /^(name|full name|location|city|based in|role|headline|title|website|portfolio|github|linkedin|email|e-mail|address|phone|mobile)\s*:\s*(.*)$/i;
const PLACE = /^[\p{Lu}][\p{L} .'-]{1,28},\s*[\p{Lu}][\p{L} .'-]{1,26}(?:,\s*[\p{Lu}][\p{L} .'-]{1,26})?$/u;

function compact(value) {
  return value.replace(/[ \t\u00a0]+/g, ' ').trim();
}
function safeLinks(line) {
  return [...line.matchAll(LINK)].map(match => publicUrl(match[0].replace(/[.!?]+$/, ''))).filter(Boolean);
}
function isPhone(line) {
  return /^[+\d\s().-]{8,40}$/.test(line) && (line.match(/\d/g)?.length ?? 0) >= 8;
}
function splitSections(lines) {
  const sections = { header: [], about: [], skills: [], projects: [], experience: [] };
  let current = 'header';
  for (const line of lines) {
    const [prefix, ...tail] = line.split(':');
    const inline = compact(tail.join(':'));
    const heading = Object.entries(HEADINGS).find(([, matcher]) => matcher.test(prefix.trim()));
    if (heading && !(current === 'skills' && inline && /^languages$/i.test(prefix))) {
      // A resume heading, or Contact above the first name, is not a content section.
      if (current !== 'header' || !/^(?:curriculum vitae|résumé|resume|contact(?: information)?)$/i.test(prefix)) current = heading[0];
      if (inline) sections[current]?.push(inline);
    } else sections[current]?.push(line);
  }
  return sections;
}
function contactAndName(header, all) {
  const data = {};
  const email = all.join('\n').match(EMAIL)?.[0] ?? '';
  if (contactUrl(email)) data.email = email;
  const candidates = [];
  const urls = [];
  for (const line of header.slice(0, 25).filter(Boolean)) {
    const match = line.match(LABEL);
    if (match) {
      const [, label, value] = match;
      const lower = label.toLowerCase();
      if (['name', 'full name'].includes(lower)) data.name ||= nameValue(value);
      if (['location', 'city', 'based in'].includes(lower) && value && !EMAIL.test(value)) data.location ||= value;
      if (['role', 'headline', 'title'].includes(lower)) data.role ||= value;
      if (['website', 'portfolio', 'github', 'linkedin'].includes(lower)) {
        const link = publicUrl(value);
        if (link) urls.push(link);
      }
      continue;
    }
    urls.push(...safeLinks(line));
    for (const part of line.split(/\s*[|•·]\s*/).filter(Boolean)) {
      if (EMAIL.test(part) || safeLinks(part).length || isPhone(part)) continue;
      if (PLACE.test(part)) data.location ||= part;
      else candidates.push(part);
    }
  }
  for (const raw of urls) {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'github.com' && url.pathname !== '/') data.github ||= raw;
    else if (host === 'linkedin.com' && url.pathname !== '/') data.linkedin ||= raw;
    else if (!['github.com', 'linkedin.com'].includes(host)) data.website ||= raw;
  }
  for (const line of candidates.slice(0, 4)) {
    if (!data.name) {
      const [name, ...role] = line.split(SEPARATOR);
      if (nameValue(name)) {
        data.name = name;
        if (role.length && JOB.test(role.join(' '))) data.role ||= role.join(' ');
        continue;
      }
    }
    if (!data.role && line.length <= 100 && JOB.test(line) && !/[.!?]$/.test(line)) data.role = line;
  }
  return data;
}
function nameValue(line) {
  const value = line.trim();
  if (JOB.test(value) || PLACE.test(value) || value.length > 75 || !/^[\p{L}\p{M} .’'-]+$/u.test(value)) return '';
  const parts = value.split(/\s+/).filter(Boolean);
  return parts.length >= 2 && parts.length <= 6 && parts.every(part => /^[\p{Lu}\p{Lo}]/u.test(part)) ? value : '';
}
function parseSkills(lines) {
  const seen = new Set();
  return lines.flatMap(line => line.replace(BULLET, '').replace(/^[\p{L} /&()-]{2,36}:\s*/u, '').split(/[,;|•·]/)).map(compact).filter(part => {
    const label = part.toLowerCase();
    if (!part || part.length > 65 || seen.has(label)) return false;
    seen.add(label);
    return true;
  }).join(', ');
}
function attachProjectLinks(row, links) {
  for (const link of links) {
    const url = new URL(link);
    const repo = url.hostname.replace(/^www\./i, '').toLowerCase() === 'github.com'
      && url.pathname.split('/').filter(Boolean).length >= 2;
    if (repo) row.repoLink ||= link;
    else row.link ||= link;
  }
}

function readProjects(lines) {
  const entries = [];
  let row;
  let previousBlank = true;
  let previousBullet = false;
  for (const line of lines) {
    if (!line) { previousBlank = true; continue; }
    const bullet = BULLET.test(line);
    const isLabel = /^project(?:\s+\d+)?\s*:/i.test(line);
    const stripped = line.replace(BULLET, '').replace(/^project(?:\s+\d+)?\s*:\s*/i, '');
    const links = safeLinks(stripped);
    const body = compact(stripped
      .replace(LINK, '')
      .replace(/\b(?:live demo|demo|github(?: repo(?:sitory)?)?|source code)\s*[⇗↗]\s*/gi, ' ')
      .replace(/\s*[|–—]\s*$/, ''));
    // Blank lines and explicit labels separate projects. A link-only line belongs to the current project.
    if ((!row || previousBlank || isLabel || (previousBullet && body.length <= 72 && !/[.!?]$/.test(body))) && !bullet && body && body.length <= 120) {
      const [title, ...description] = body.split(/\s+[-–—|]\s+|:\s+/);
      row = { title: title.trim(), description: description.join(' ').trim(), link: '', repoLink: '' };
      entries.push(row);
    } else {
      if (!row) { row = { title: '', description: '', link: '', repoLink: '' }; entries.push(row); }
      if (body) row.description = [row.description, bullet ? '• ' + body : body].filter(Boolean).join('\n');
    }
    attachProjectLinks(row, links);
    previousBlank = false;
    previousBullet = bullet;
  }
  return entries.filter(row => row.title || row.description || row.link || row.repoLink);
}
function roleLike(value) {
  return value.length <= 100 && JOB.test(value) && !/[.!?]$/.test(value)
    && !/^(?:developed|built|led|managed|designed|implemented|worked|collaborated|supported|created|delivered|improved|responsible)\b/i.test(value);
}

function readPipedRole(line, dates) {
  const parts = line.split(/\s*[|¦]\s*/).map(part => compact(dates ? part.replace(dates, '') : part)).filter(Boolean);
  if (parts.length < 2) return null;
  const [first, second] = parts;
  const isOrganization = value => /\b(?:pvt|ltd|limited|llc|inc|corp|plc|gmbh|llp)\.?(?:\s|$)/i.test(value);
  // Pipes delimit fields; a dash inside a job title is part of that title.
  const firstIsRole = roleLike(first) && !isOrganization(first);
  const secondIsRole = roleLike(second) && !isOrganization(second);
  const roleAt = !firstIsRole && secondIsRole ? 1 : firstIsRole ? 0 : -1;
  if (roleAt < 0) return null;
  return { title: parts[roleAt], company: parts.filter((_, index) => index !== roleAt).join(' | '), dates, description: '' };
}

function readExperience(lines) {
  const entries = [];
  let row;
  let previousBlank = true;
  for (const line of lines) {
    if (!line) { previousBlank = true; continue; }
    const bullet = BULLET.test(line);
    const item = line.replace(BULLET, '');
    // Client/account headings belong to the current job even if they name a job title.
    if (!bullet && /^(?:clients?|accounts?|engagements?|customer|assignment|project)(?:\s*[:|–—-]|\s+for\b)/i.test(item)) {
      if (!row) { row = { title: '', company: '', dates: '', description: '' }; entries.push(row); }
      row.description = [row.description, item].filter(Boolean).join('\n');
      previousBlank = false;
      continue;
    }
    const dates = !bullet ? (item.match(DATE)?.[0] ?? '') : '';
    const pipedRole = !bullet && readPipedRole(item, dates);
    if (pipedRole) {
      row = pipedRole;
      entries.push(row);
      previousBlank = false;
      continue;
    }
    const titleLine = compact((dates ? item.replace(dates, '') : item).trim().replace(/^[|,;–—-]+|[|,;–—-]+$/g, ''));
    const [first, ...rest] = titleLine.split(/\s+at\s+|\s+[|–—]\s+|\s+-\s+/i);
    const canStart = !bullet && roleLike(first);
    if (canStart && (!row || previousBlank || dates || rest.length || /^\p{Lu}[^.!?]+$/u.test(first) && first.split(/\s+/).length <= 7)) {
      row = { title: first, company: rest.join(' | '), dates, description: '' };
      entries.push(row);
    } else if (row && !bullet && dates) {
      if (row.dates) row.description = [row.description, item].filter(Boolean).join('\n');
      else {
        row.dates = dates;
        if (titleLine && !row.company) row.company = titleLine;
        else if (titleLine) row.description = [row.description, titleLine].filter(Boolean).join('\n');
      }
    } else if (row && row.title && !row.company && !row.description && !row.dates && !bullet && !previousBlank && titleLine.length <= 70 && !/[.!?]$/.test(titleLine)) {
      row.company = titleLine;
    } else {
      if (!row) { row = { title: '', company: '', dates: '', description: '' }; entries.push(row); }
      row.description = [row.description, bullet ? '• ' + item : item].filter(Boolean).join('\n');
    }
    previousBlank = false;
  }
  return entries.filter(row => row.title || row.description || row.dates);
}

function normalizedImportedName(name) {
  // Title-case plain all-capital names from resumes, not mixed-case names or initials.
  if (!name || !/^[A-Z][A-Z .'-]+$/.test(name) || !/[A-Z]{3}/.test(name)) return name;
  return name.replace(/[A-Z]+/g, word => word.length <= 1 ? word : word[0] + word.slice(1).toLowerCase());
}

function readAbout(sections) {
  const explicit = formatAboutText(sections.about.map(line => line.replace(BULLET, '')).join('\n'));
  if (explicit) return explicit;
  // Some resumes open with prose instead of an About or Summary heading.
  const start = sections.header.findIndex(line => line.length >= 60 && /^(?:i(?:['’]m|\s+(?:am|build|develop|design|work))\b|[^.!?]{1,65}\b(?:with|bringing)\s+(?:(?:over|more than|nearly|around|approximately)\s+)?(?:\d|experience\b|a strong\b))/i.test(line)
    && !EMAIL.test(line) && safeLinks(line).length === 0);
  if (start < 0) return '';
  const paragraph = [];
  for (const line of sections.header.slice(start)) {
    if (!line || EMAIL.test(line) || safeLinks(line).length || isPhone(line)) break;
    paragraph.push(line);
  }
  return formatAboutText(paragraph.join('\n'));
}

export const RESUME_TEXT_LIMIT_MESSAGE = 'Choose a shorter resume. This file exceeds the 80,000-character text limit; nothing was imported.';

export function parseResumeReview(raw) {
  if (String(raw).length > MAX_RESUME_TEXT) throw new Error(RESUME_TEXT_LIMIT_MESSAGE);
  const text = String(raw).replace(/\r\n?/g, '\n').replace(/[\u00ad\u200b\ufeff]/g, '');
  const lines = text.split('\n').map(compact).filter((line, index, all) => line || (index > 0 && all[index - 1].trim()));
  const split = splitSections(lines);
  const profile = contactAndName(split.header, [...split.header, ...split.about]);
  const extracted = {
    ...profile,
    name: normalizedImportedName(profile.name),
    about: readAbout(split),
    skills: parseSkills(split.skills), projects: readProjects(split.projects), experience: readExperience(split.experience),
  };
  const data = cleanPortfolio(extracted);
  // Tell users only about limits that changed or dropped actual extracted values.
  const limitedFields = resumeFields(extracted).filter(key => JSON.stringify(data[key]) !== JSON.stringify(extracted[key]));
  return { data, limitedFields };
}

export function parseResume(raw) {
  return parseResumeReview(raw).data;
}

function occupied(value) {
  return Array.isArray(value) ? value.some(entry => Object.values(entry).some(field => typeof field === 'string' && field.trim())) : typeof value === 'string' && value.trim().length > 0;
}
export function resumeFields(data) {
  return FIELD_NAMES.filter(field => occupied(data[field]));
}
export function applyResume(draft, candidate, overwrite = false) {
  const next = { ...draft };
  const fields = resumeFields(candidate).filter(field => overwrite || !occupied(draft[field]));
  for (const field of fields) next[field] = candidate[field];
  return { next: cleanPortfolio(next), fields };
}
