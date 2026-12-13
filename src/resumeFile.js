import { MAX_RESUME_TEXT, RESUME_TEXT_LIMIT_MESSAGE } from './resumeImport.js';

import { publicUrl } from './portfolio.js';

export const MAX_RESUME_BYTES = 8 * 1024 * 1024;
const DOCX_XML_LIMIT = 2 * 1024 * 1024;
const MAX_PDF_PAGES = 15;

function pdfLines(items) {
  const lines = [];
  let line = '';
  let lastY;
  for (const item of items) {
    if (!('str' in item)) continue;
    const y = item.transform?.[5];
    const size = item.height || 11;
    if (y != null && lastY != null && Math.abs(y - lastY) > Math.max(3, size * 0.6)) {
      if (line.trim()) lines.push(line.trim());
      if (Math.abs(y - lastY) > size * 1.8) lines.push('');
      line = '';
    }
    line += (line && !line.endsWith(' ') && !item.str.startsWith(' ') && item.str ? ' ' : '') + item.str;
    lastY = y ?? lastY;
    if (item.hasEOL && line.trim()) { lines.push(line.trim()); line = ''; }
  }
  if (line.trim()) lines.push(line.trim());
  return lines.join('\n');
}
async function readPdf(file) {
  const [{ getDocument, GlobalWorkerOptions }, { default: worker }] = await Promise.all([
    import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  GlobalWorkerOptions.workerSrc = worker;
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    disableFontFace: true, useSystemFonts: false, useWasm: false,
    useWorkerFetch: false, enableXfa: false, disableWorkerRendering: true,
  });
  const timer = setTimeout(() => { void task.destroy().catch(() => {}); }, 20_000);
  try {
    const document = await task.promise;
    if (document.numPages > MAX_PDF_PAGES) throw new Error('Choose a resume PDF of 15 pages or fewer.');
    const pages = [];
    let size = 0;
    for (let index = 1; index <= document.numPages; index++) {
      const page = await document.getPage(index);
      const { items } = await page.getTextContent();
      const text = pdfLines(items);
      size += text.length + (pages.length ? 2 : 0);
      page.cleanup();
      if (size > MAX_RESUME_TEXT) throw new Error(RESUME_TEXT_LIMIT_MESSAGE);
      pages.push(text);
    }
    return pages.join('\n\n');
  } catch (error) {
    if (error?.name === 'PasswordException') throw new Error('This PDF is password protected. Choose an unlocked copy.', { cause: error });
    if (error?.message === 'Choose a resume PDF of 15 pages or fewer.' || error?.message === RESUME_TEXT_LIMIT_MESSAGE) throw error;
    throw new Error('Could not read this PDF. Try a text-based PDF, a DOCX, or a TXT file.', { cause: error });
  } finally {
    clearTimeout(timer);
    if (!task.destroyed) await task.destroy().catch(() => {});
  }
}
const DOCX_RELATIONS_LIMIT = 256 * 1024;
const DOCX_RELATIONS = 'word/_rels/document.xml.rels';
const LINK_NAMESPACES = ['http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'http://purl.oclc.org/ooxml/officeDocument/relationships'];

function parseDocumentXml(xml) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('Unsupported XML declaration');
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.getElementsByTagNameNS('*', 'parsererror').length) throw new Error('Malformed document XML');
  return document;
}

function docxLinks(xml) {
  const links = new Map();
  if (!xml) return links;
  try {
    const document = parseDocumentXml(xml);
    for (const relation of Array.from(document.getElementsByTagNameNS('*', 'Relationship'))) {
      if (!/^https?:\/\/(?:schemas\.openxmlformats\.org\/package\/2006|purl\.oclc\.org\/ooxml\/package)\/relationships$/.test(relation.namespaceURI ?? '')) continue;
      const id = relation.getAttribute('Id');
      const type = relation.getAttribute('Type');
      const target = relation.getAttribute('Target') || '';
      if (!id || !LINK_NAMESPACES.some(ns => type === ns + '/hyperlink') || relation.getAttribute('TargetMode') !== 'External' || !/^https?:\/\//i.test(target.trim())) continue;
      const url = publicUrl(target);
      if (url) links.set(id, url);
    }
  } catch { /* Malformed optional relationships must not discard the resume text. */ }
  return links;
}

function docxParagraphText(paragraph, links, limit) {
  let line = '';
  let active = null;
  let start = 0;
  function appendTarget() {
    if (!active) return;
    const id = LINK_NAMESPACES.map(ns => active.getAttributeNS(ns, 'id')).find(Boolean);
    const target = links.get(id);
    const label = line.slice(start).trim();
    if (target && publicUrl(label) !== target) {
      const plainLinkLabel = /^(?:live demo|demo|github(?: repo(?:sitory)?)?|source code)$/i.test(label);
      line += (plainLinkLabel ? ' ⇗ ' : ' ') + target + ' ';
    }
    active = null;
  }
  for (const node of Array.from(paragraph.getElementsByTagNameNS(paragraph.namespaceURI, '*'))) {
    if (active && !active.contains(node)) appendTarget();
    if (node.localName === 'hyperlink' && !active) { active = node; start = line.length; }
    if (node.localName === 't') line += node.textContent;
    else if (node.localName === 'tab') line += ' ';
    else if (node.localName === 'br') line += '\n';
    if (line.length > limit) throw new Error(RESUME_TEXT_LIMIT_MESSAGE);
  }
  appendTarget();
  if (line.length > limit) throw new Error(RESUME_TEXT_LIMIT_MESSAGE);
  return line;
}

async function readDocx(file) {
  const { unzipSync, strFromU8 } = await import('fflate');
  try {
    const data = new Uint8Array(await file.arrayBuffer());
    if (data[0] !== 0x50 || data[1] !== 0x4b) throw Error();
    const parts = unzipSync(data, {
      filter: entry => (entry.name === 'word/document.xml' && entry.originalSize <= DOCX_XML_LIMIT)
        || (entry.name === DOCX_RELATIONS && entry.originalSize <= DOCX_RELATIONS_LIMIT),
    });
    const document = parts['word/document.xml'];
    if (!document || document.length > DOCX_XML_LIMIT) throw Error();
    const documentXml = parseDocumentXml(strFromU8(document));
    const relationships = parts[DOCX_RELATIONS];
    const links = docxLinks(relationships && relationships.length <= DOCX_RELATIONS_LIMIT ? strFromU8(relationships) : '');
    const result = [];
    let size = 0;
    // Text and safe hyperlink destinations only; never fetch or execute external content.
    for (const paragraph of Array.from(documentXml.getElementsByTagNameNS('*', 'p'))) {
      if (!/wordprocessingml/.test(paragraph.namespaceURI ?? '')) continue;
      const line = docxParagraphText(paragraph, links, MAX_RESUME_TEXT - size);
      size += line.length + (result.length ? 1 : 0);
      if (size > MAX_RESUME_TEXT) throw new Error(RESUME_TEXT_LIMIT_MESSAGE);
      result.push(line);
    }
    return result.join('\n');
  } catch (error) {
    if (error?.message === RESUME_TEXT_LIMIT_MESSAGE) throw error;
    throw new Error('Could not read this DOCX. Save it again as a standard Word document or try a TXT file.', { cause: error });
  }
}

export async function extractResumeText(file) {
  const type = file.name.toLowerCase().match(/\.([a-z]+)$/)?.[1];
  if (!['pdf', 'docx', 'txt'].includes(type)) throw new Error('Choose a PDF, DOCX, or TXT resume.');
  if (!file.size) throw new Error('This file is empty.');
  if (file.size > MAX_RESUME_BYTES) throw new Error('Choose a resume smaller than 8 MB.');
  let raw;
  try {
    raw = type === 'pdf' ? await readPdf(file) : type === 'docx' ? await readDocx(file) : await file.text();
    if (raw.length > MAX_RESUME_TEXT) throw new Error(RESUME_TEXT_LIMIT_MESSAGE);
  } catch (error) {
    if (/^(?:Choose|This|Could not read)/.test(error.message)) throw error;
    throw new Error('Could not read this file. Try another PDF, DOCX, or TXT resume.', { cause: error });
  }
  if (!/[\p{L}\p{N}]/u.test(raw) || raw.includes(String.fromCharCode(0))) {
    throw new Error(type === 'pdf' ? 'No selectable text found. If this is a scan, try a text-based PDF, DOCX, or TXT instead.' : 'No readable text found. Try a different resume.');
  }
  return raw;
}
