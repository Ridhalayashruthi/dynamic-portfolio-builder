import test from 'node:test';
import assert from 'node:assert/strict';
import { createShareUrl, readShareHash, MAX_SHARE_URL_LENGTH } from '../src/sharePortfolio.js';
import { samplePortfolio, renderPortfolio } from '../src/portfolio.js';

const origin = 'https://example.com';
test('share link opens the complete snapshot independently of the draft', async () => {
  const sample = structuredClone(samplePortfolio);
  sample.name = 'Maya Raman – தமிழ்';
  sample.theme = 'studio';
  sample.website = 'https://example.org/portfolio';
  const url = new URL(createShareUrl(sample, origin));
  assert.equal(url.pathname, '/share');
  assert.equal(url.search, '');
  assert.ok(url.hash.startsWith('#p1.'));
  const decoded = await readShareHash(url.hash);
  const html = renderPortfolio(decoded);
  assert.equal(html, renderPortfolio(sample));
  assert.ok(html.includes('Maya Raman – தமிழ்'));
  assert.equal(sample.name, decoded.name);
});
test('photo exclusion affects shared snapshot only', async () => {
  const sample = { ...samplePortfolio, profileImage: 'data:image/png;base64,AAAA' };
  const decoded = await readShareHash(new URL(createShareUrl(sample, origin, {includePhoto:false})).hash);
  assert.equal(decoded.profileImage, '');
  assert.notEqual(sample.profileImage, '');
});
test('rejects incomplete or malicious links and retains safe rendering', async () => {
  await assert.rejects(readShareHash('#p1.invalid!'));
  await assert.rejects(readShareHash('#p1.AAAA'));
  await assert.rejects(readShareHash('#p1.' + 'a'.repeat(MAX_SHARE_URL_LENGTH)));
  assert.throws(() => createShareUrl({ name: 'Only a name' }, origin));
  const input = { ...samplePortfolio, about: '<script>alert(1)</script>', website: 'javascript:alert(1)', email: 'invalid', projects:[{title:'', description:'', link:'https://hidden.example'}] };
  const result = await readShareHash(new URL(createShareUrl(input, origin)).hash);
  assert.equal(result.website, '');
  assert.equal(result.email, '');
  assert.equal(result.projects.length, 0);
  assert.ok(!renderPortfolio(result).includes('<script>'));
});
