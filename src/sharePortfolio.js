import { gzipSync } from 'fflate';
import { canExport, cleanPortfolio, contactUrl, publicUrl } from './portfolio.js';

export const MAX_SHARE_URL_LENGTH = 8000;
const MAX_SNAPSHOT_BYTES = 2_500_000;
const PREFIX = '#p1.';

function snapshotForShare(value, includePhoto) {
  const data = cleanPortfolio(value);
  if (!includePhoto) data.profileImage = '';
  // Do not encode invalid or unused fields that the published portfolio hides.
  data.email = contactUrl(data.email) ? data.email.trim() : '';
  for (const key of ['github', 'linkedin', 'website']) data[key] = publicUrl(data[key]);
  data.projects = data.projects.filter(p => p.title.trim() || p.description.trim()).map(p => ({
    ...p, link: publicUrl(p.link), repoLink: publicUrl(p.repoLink),
  }));
  data.experience = data.experience.filter(e => e.title.trim() || e.company.trim() || e.description.trim());
  return data;
}

export function createShareUrl(value, origin, { includePhoto = true } = {}) {
  const data = snapshotForShare(value, includePhoto);
  if (!canExport(data)) throw new Error('Add your name and professional headline first.');
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  if (bytes.length > MAX_SNAPSHOT_BYTES) throw new Error('This portfolio is too large for a share link.');
  const compressed = gzipSync(bytes);
  if (compressed.length > MAX_SHARE_URL_LENGTH) throw new Error('This portfolio is too large for a reliable share link.');
  const encoded = btoa(String.fromCharCode(...compressed)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const url = new URL('/share', origin);
  url.hash = PREFIX.slice(1) + encoded;
  if (url.href.length > MAX_SHARE_URL_LENGTH) throw new Error('This portfolio is too large for a reliable share link.');
  return url.href;
}

export async function readShareHash(hash) {
  if (typeof hash !== 'string' || hash.length > MAX_SHARE_URL_LENGTH || !hash.startsWith(PREFIX)) throw new Error('Invalid or incomplete portfolio link.');
  const encoded = hash.slice(PREFIX.length);
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) throw new Error('Invalid or incomplete portfolio link.');
  const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let json = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_SNAPSHOT_BYTES) {
        await reader.cancel();
        throw new Error('Portfolio link exceeds the allowed size.');
      }
      json += decoder.decode(value, { stream: true });
    }
    json += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  const data = snapshotForShare(JSON.parse(json), true);
  if (!canExport(data)) throw new Error('Portfolio link is incomplete.');
  return data;
}
