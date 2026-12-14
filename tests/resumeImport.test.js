import test from 'node:test';
import assert from 'node:assert/strict';
import { blankPortfolio, cleanPortfolio, EXPERIENCE_DESCRIPTION_LIMIT, renderPortfolio } from '../src/portfolio.js';
import { applyResume, parseResume, parseResumeReview, resumeFields } from '../src/resumeImport.js';

const resume = 'Maya Raman | Frontend Engineer\nChennai, India | maya@example.com | github.com/maya-example | linkedin.com/in/maya-example\n\nSUMMARY\nBuilds accessible frontends and reusable UI.\n\nTECHNICAL SKILLS: React, TypeScript; Cypress | React\n\nWORK EXPERIENCE\nFrontend Engineer | Willow Finch Studio | Jan 2023 – Present\n• Added accessibility checks.\n• Built the inventory dashboard.\nJunior Developer | Harbor Finch Labs\n2021 - 2022\n• Integrated REST APIs.\n\nPROJECTS\nInventory Console\n• Built a searchable table.\nShift Planner\n• Added CSV export.\n\nEDUCATION\nCollege of Example\n2016–2019';

test('extracts resume sections and does not mix in education', () => {
  const result = parseResume(resume);
  assert.equal(result.name, 'Maya Raman');
  assert.equal(result.role, 'Frontend Engineer');
  assert.equal(result.location, 'Chennai, India');
  assert.equal(result.email, 'maya@example.com');
  assert.equal(result.github, 'https://github.com/maya-example');
  assert.equal(result.linkedin, 'https://linkedin.com/in/maya-example');
  assert.equal(result.about, 'Builds accessible frontends and reusable UI.');
  assert.equal(result.skills, 'React, TypeScript, Cypress');
  assert.deepEqual(result.projects.map(row => row.title), ['Inventory Console', 'Shift Planner']);
  assert.equal(result.experience.length, 2);
  assert.equal(result.experience[0].dates, 'Jan 2023 – Present');
  assert.equal(result.experience[1].company, 'Harbor Finch Labs');
  assert.match(result.experience[1].description, /Integrated REST APIs/);
  assert.doesNotMatch(JSON.stringify(result), /College of Example/);
});

test('keeps existing fields by default and only replaces matching fields when selected', () => {
  const imported = parseResume(resume);
  const draft = { ...blankPortfolio, name: 'Keep This', theme: 'studio', website: 'https://example.org', projects: [{ title: 'Keep project' }] };
  const fill = applyResume(draft, imported);
  assert.equal(fill.next.name, draft.name);
  assert.equal(fill.next.projects[0].title, 'Keep project');
  assert.ok(!fill.fields.includes('name'));
  const replace = applyResume(draft, imported, true);
  assert.equal(replace.next.name, 'Maya Raman');
  assert.equal(replace.next.projects[0].title, 'Inventory Console');
  assert.equal(replace.next.website, draft.website);
  assert.equal(replace.next.theme, draft.theme);
  assert.equal(draft.name, 'Keep This');
});

test('handles plain headings, relative dates, partial resumes and unsupported material', () => {
  assert.deepEqual(resumeFields(parseResume('42\nhttps://[broken\n\nEDUCATION\nExample University')), []);
  assert.deepEqual(resumeFields(parseResume('SKILLS\nC++, C#, SQL')), ['skills']);
  const parsed = parseResume('RÉSUMÉ\nName: María José\nHeadline: Software Engineer\nLocation: Thiruvananthapuram, India\nSkills\n\nLanguages: JavaScript, SQL\n\nExperience\nSoftware Engineer at Solace Works\nFebruary 2020 to May 2024\n- Added metrics dashboard.');
  assert.equal(parsed.name, 'María José');
  assert.equal(parsed.skills, 'JavaScript, SQL');
  assert.equal(parsed.experience[0].dates, 'February 2020 to May 2024');
});

test('keeps long multi-client experience through review, draft reload, and HTML export', () => {
  const bullets = Array.from({ length: 15 }, (_, index) => '- Release ' + (index + 1) + ': coordinated accessibility testing, reviewed the dashboard changes, and documented results with stakeholders.');
  const resume = ['Maya Raman', 'Frontend Engineer', '', 'EXPERIENCE',
    'Frontend Engineer | Cedar Orbit Studio | 2020 – 2024', 'Client: Research Engineer Console',
    ...bullets.slice(0, 9), '', 'Client: Northwind Retail', ...bullets.slice(9), '',
    'Senior Frontend Engineer | Cedar Orbit Studio | 2024 – Present', '- Led the next engagement and archived the handover notes.',
    '', 'Junior Developer | Rose Oak Labs | 2018 – 2020', '- Maintained the onboarding dashboard.'].join('\n');
  const { data, limitedFields } = parseResumeReview(resume);
  assert.deepEqual(limitedFields, []);
  assert.deepEqual(data.experience.map(({ title }) => title), ['Frontend Engineer', 'Senior Frontend Engineer', 'Junior Developer']);
  assert.equal(data.experience[0].company, 'Cedar Orbit Studio');
  assert.equal(data.experience[0].dates, '2020 – 2024');
  assert.ok(data.experience[0].description.length > 900);
  assert.equal(data.experience[0].description.split('\n').filter(line => line.startsWith('• ')).length, 15);
  const { next } = applyResume(blankPortfolio, data);
  const reloaded = cleanPortfolio(JSON.parse(JSON.stringify(next)));
  assert.equal(reloaded.experience[0].description, data.experience[0].description);
  const html = renderPortfolio(reloaded);
  const ordered = ['Client: Research Engineer Console', 'Release 9:', 'Client: Northwind Retail', 'Release 15:', 'archived the handover notes', 'Maintained the onboarding dashboard'];
  assert.ok(ordered.every((text, i) => html.indexOf(text) > (i ? html.indexOf(ordered[i - 1]) : -1)));
  assert.match(html, /documented results with stakeholders\./);
});

test('reports only text that reached a real import limit', () => {
  const atLimit = 'x'.repeat(EXPERIENCE_DESCRIPTION_LIMIT);
  const atLimitReview = parseResumeReview('EXPERIENCE\nFrontend Engineer\n' + atLimit);
  assert.equal(atLimitReview.data.experience[0].description.length, EXPERIENCE_DESCRIPTION_LIMIT);
  assert.deepEqual(atLimitReview.limitedFields, []);
  const clipped = parseResumeReview('EXPERIENCE\nFrontend Engineer\n' + atLimit + 'x');
  assert.deepEqual(clipped.limitedFields, ['experience']);
  assert.throws(() => parseResume('x'.repeat(80_001)), /80,000-character text limit/);
  const roles = Array.from({length: 13}, (_, index) => 'Frontend Engineer | Studio ' + index + ' | 2020 – Present');
  const tooMany = parseResumeReview('EXPERIENCE\n' + roles.join('\n'));
  assert.equal(tooMany.data.experience.length, 12);
  assert.deepEqual(tooMany.limitedFields, ['experience']);
  const manySkills = Array.from({length: 34}, (_, index) => 'Skill ' + (index + 1)).join(', ');
  assert.match(renderPortfolio(parseResume('SKILLS\n' + manySkills)), /<li>Skill 34<\/li>/);
});

test('puts company-first headings into the right fields without cutting role text or client work', () => {
  const long = Array.from({ length: 20 }, (_, i) => 'Delivered an accessible enterprise update and verified all edge cases in workflow ' + (i + 1) + '.');
  const parsed = parseResume([
    'Sample Person', 'Frontend Engineer', '', 'PROFESSIONAL EXPERIENCE',
    'Example Systems Pvt. Ltd. | Engineer – Product and Platform Engineering | Oct 2021 – Jan 2026',
    'Client: Example Retail', ...long, 'Client: Example Payments',
    'Investigated and resolved the final production issue.', '', 'EDUCATION', 'Some University',
  ].join('\n'));
  assert.equal(parsed.experience.length, 1);
  const [job] = parsed.experience;
  assert.equal(job.title, 'Engineer – Product and Platform Engineering');
  assert.equal(job.company, 'Example Systems Pvt. Ltd.');
  assert.equal(job.dates, 'Oct 2021 – Jan 2026');
  assert.ok(job.description.length > 900);
  assert.ok(job.description.endsWith('Investigated and resolved the final production issue.'));
  assert.ok(job.description.indexOf('Client: Example Retail') < job.description.indexOf('Client: Example Payments'));
  assert.ok(renderPortfolio(parsed).includes('Investigated and resolved the final production issue.'));
});

test('keeps both inline project destinations out of the description and includes them in export', () => {
  const source = 'Sample Person\nFrontend Engineer\n\nPROJECTS\nDeveloper Tools Demo\nPrivacy-first utilities and PDF signing. Live Demo ⇗ https://tools.example.com GitHub ⇗ https://github.com/example/tools\n\nEDUCATION\nExample College';
  const parsed = parseResume(source);
  assert.equal(parsed.projects.length, 1);
  const [project] = parsed.projects;
  assert.equal(project.title, 'Developer Tools Demo');
  assert.equal(project.description, 'Privacy-first utilities and PDF signing.');
  assert.equal(project.link, 'https://tools.example.com/');
  assert.equal(project.repoLink, 'https://github.com/example/tools');
  const html = renderPortfolio(parsed);
  assert.ok(html.includes('href="https://tools.example.com/"'));
  assert.ok(html.includes('href="https://github.com/example/tools"'));
  assert.ok(!parseResume('PROJECTS\nExample Tool\nLive Demo ⇗ GitHub ⇗').projects[0].repoLink);
});

test('reflows a wrapped profile summary without changing words or losing paragraphs', () => {
  const raw = 'ANJALI RAMASWAMY SUBRAMANIAM\nFrontend Engineer\n\nPROFILE SUMMARY\nI build accessible React dashboards for\nteams that need high-\nquality tools.\n\nI enjoy reducing repetitive tasks.\n\nSKILLS\nReact, JavaScript';
  const result = parseResume(raw);
  assert.equal(result.name, 'Anjali Ramaswamy Subramaniam');
  assert.equal(result.about, 'I build accessible React dashboards for teams that need high-quality tools.\n\nI enjoy reducing repetitive tasks.');
  const html = renderPortfolio(result);
  assert.ok(html.includes('<p>I build accessible React dashboards for teams that need high-quality tools.</p><p>I enjoy reducing repetitive tasks.</p>'));
  assert.match(html, /<h1 style="--name-fit:[\d.]+cqi">Anjali Ramaswamy Subramaniam<\/h1>/);
});

test('uses clear opening profile prose when there is no summary heading', () => {
  const result = parseResume('Anjali Ramaswamy\nFrontend Engineer\nChennai, India\nSoftware Engineer with 4 years of experience building accessible products\nand reusable React components.\n\nWORK EXPERIENCE\nFrontend Engineer | Example Studio');
  assert.equal(result.about, 'Software Engineer with 4 years of experience building accessible products and reusable React components.');
});
