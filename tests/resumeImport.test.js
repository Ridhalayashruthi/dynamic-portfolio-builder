import test from 'node:test';
import assert from 'node:assert/strict';
import { blankPortfolio } from '../src/portfolio.js';
import { applyResume, parseResume, resumeFields } from '../src/resumeImport.js';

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
