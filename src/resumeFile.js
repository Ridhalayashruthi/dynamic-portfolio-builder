import { MAX_RESUME_TEXT, RESUME_TEXT_LIMIT_MESSAGE } from './resumeImport.js';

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
async function readDocx(file) {
  const { unzipSync, strFromU8 } = await import('fflate');
  try {
    const data = new Uint8Array(await file.arrayBuffer());
    if (data[0] !== 0x50 || data[1] !== 0x4b) throw Error();
    const parts = unzipSync(data, {
      filter: entry => entry.name === 'word/document.xml' && entry.originalSize <= DOCX_XML_LIMIT,
    });
    const document = parts['word/document.xml'];
    if (!document || document.length > DOCX_XML_LIMIT) throw Error();
    const xml = strFromU8(document);
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error();
    const documentXml = new DOMParser().parseFromString(xml, 'application/xml');
    if (documentXml.getElementsByTagNameNS('*', 'parsererror').length) throw Error();
    const result = [];
    let size = 0;
    // Text only. No attachments, XML relationships, macros, HTML, or external fetches.
    for (const paragraph of documentXml.getElementsByTagNameNS('*', 'p')) {
      if (!/wordprocessingml/.test(paragraph.namespaceURI ?? '')) continue;
      let line = '';
      for (const node of paragraph.getElementsByTagNameNS(paragraph.namespaceURI, '*')) {
        if (node.localName === 't') line += node.textContent;
        else if (node.localName === 'tab') line += ' ';
        else if (node.localName === 'br') line += '\n';
        if (size + line.length > MAX_RESUME_TEXT) throw new Error(RESUME_TEXT_LIMIT_MESSAGE);
      }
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
