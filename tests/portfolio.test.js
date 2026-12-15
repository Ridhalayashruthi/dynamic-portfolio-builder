import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { blankPortfolio, samplePortfolio, getPortfolioPreview, cleanPortfolio, loadDraft, safePhoto, publicUrl, contactUrl, renderPortfolio, canExport, getFilename } from '../src/portfolio.js';

test('builds an independent document with no external assets', () => {
  const html = renderPortfolio(samplePortfolio);
  assert.match(html, /^<!doctype html>/);
  for (const section of ['Maya Raman', 'About', 'Skills', 'Selected projects', 'Experience', 'Inventory Console', 'Shift Planner', 'Willow Finch Studio', 'Harbor Finch Labs']) assert.ok(html.includes(section));
  assert.match(html, /mailto:maya\.raman@example\.com/);
  assert.doesNotMatch(html, /<script|<link|https?:\/\//);
  assert.match(html, /default-src 'none'/);
});

test('escapes untrusted text and uses only valid link and photo types', () => {
  const html = renderPortfolio({ ...blankPortfolio, name: '<b>Hi & bye</b>', role: '"test"',
    github: 'java' + 'script:invalid', linkedin: 'https://example.org?a=one&b=two',
    email: 'a+b@example.org', profileImage: 'data:image/svg+xml;base64,YQ==',
    projects: [{ title: 'Hi', description: '<b>plain text</b>' }]});
  assert.match(html, /&lt;b&gt;Hi &amp; bye&lt;\/b&gt;/);
  assert.match(html, /&lt;b&gt;plain text&lt;\/b&gt;/);
  assert.match(html, /mailto:a%2Bb@example.org/);
  assert.match(html, /a=one&amp;b=two/);
  assert.doesNotMatch(html, /<b>|invalid|<img/);
  assert.equal(safePhoto('data:image/webp;base64,YQ=='), 'data:image/webp;base64,YQ==');
});

test('normalizes safe links and rejects unsupported URLs', () => {
  assert.equal(publicUrl('github.com/alex'), 'https://github.com/alex');
  for (const url of ['//example.com/path', 'ftp://example.com', 'https://user@example.com', '#link', 'https://']) assert.equal(publicUrl(url), '');
  assert.equal(contactUrl('alex@example.org?subject=test'), '');
});

test('handles blank and old drafts, validates export, and names files', () => {
  assert.equal(cleanPortfolio(null).theme, 'editorial');
  const draft = cleanPortfolio({ name: 'Renée', role: 'Engineer', projects: [{title:'Prototype'}], theme: 'missing' });
  assert.deepEqual(draft.projects, [{title:'Prototype', description:'', link:'', repoLink:''}]);
  assert.deepEqual(draft.experience, []);
  assert.equal(canExport(draft), true);
  assert.equal(canExport(blankPortfolio), false);
  assert.equal(getFilename(draft.name), 'renee-portfolio.html');
  assert.equal(getFilename('தமிழ்'), 'my-portfolio.html');
  assert.doesNotMatch(renderPortfolio(blankPortfolio), /Selected projects|<section/);
});

test('uses the same sample on a blank editor and its full preview without creating a draft', () => {
  const blank = cleanPortfolio({});
  const preview = getPortfolioPreview(blank);
  assert.equal(preview.isSample, true);
  assert.equal(renderPortfolio(preview.data), renderPortfolio(samplePortfolio));
  assert.equal(blank.name, '');
  assert.equal(canExport(blank), false);
  const restyled = getPortfolioPreview({ ...blank, theme: 'minimal' });
  assert.equal(restyled.data.name, samplePortfolio.name);
  assert.equal(restyled.data.theme, 'minimal');
  assert.equal(samplePortfolio.theme, 'editorial');
});

test('shows any real draft content and lets users visit the example without modifying it', () => {
  const draft = cleanPortfolio({ name: 'Existing draft', theme: 'studio', projects: [{ title: 'My project' }] });
  assert.deepEqual(getPortfolioPreview(draft), { data: draft, isSample: false });
  assert.equal(getPortfolioPreview(draft, true).data, samplePortfolio);
  assert.equal(draft.name, 'Existing draft');
  assert.equal(draft.theme, 'studio');
  assert.equal(getPortfolioPreview({ projects: [{ description: 'Work in progress' }] }).isSample, false);
});

test('upgrades only the untouched original sample, preserving theme and leaving storage alone', () => {
  const raw = readFileSync(new URL('./fixtures/retired-sample.json', import.meta.url), 'utf8');
  const old = JSON.parse(raw);
  const previousWindow = globalThis.window;
  const persisted = new Map();
  globalThis.window = { localStorage: {
    getItem: key => persisted.get(key) ?? null,
    setItem: () => assert.fail('Reading the draft must not write to storage'),
    removeItem: () => assert.fail('Reading the draft must not remove storage'),
  } };
  try {
    for (const key of ['portfolio-builder-draft-v1', 'portfolioData']) {
      persisted.clear();
      persisted.set(key, raw);
      assert.deepEqual(loadDraft(), cleanPortfolio({ ...samplePortfolio, theme: 'minimal' }));
      assert.equal(persisted.get(key), raw);
    }
    for (const draft of [
      { ...old, name: 'My name' },
      { ...old, about: 'My own summary' },
      { ...old, website: 'https://example.org' },
      { ...old, projects: [{ ...old.projects[0], repoLink: 'https://example.org' }, old.projects[1]] },
      { ...old, experience: [{ ...old.experience[0], description: 'My own experience' }] },
      { ...old, profileImage: 'data:image/png;base64,YQ==' },
      { ...blankPortfolio, name: 'Alex Rivera', role: 'Developer' },
    ]) {
      persisted.clear();
      persisted.set('portfolio-builder-draft-v1', JSON.stringify(draft));
      assert.deepEqual(loadDraft(), cleanPortfolio(draft));
    }
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
