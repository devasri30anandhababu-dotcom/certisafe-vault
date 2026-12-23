import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { createWorker } from 'tesseract.js';
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** Reads text on this device. The document is never sent anywhere. */
export async function readText(file, onProgress) {
  let sources = [file];
  if (file.type === 'application/pdf') {
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages = [];
    for (let n = 1; n <= Math.min(pdf.numPages, 3); n++) pages.push(await pdf.getPage(n));
    let text = '';
    for (const page of pages) {
      const { items } = await page.getTextContent();
      text += items.map((i) => i.str + (i.hasEOL ? '\n' : ' ')).join('') + '\n';
    }
    if (text.trim().length > 40) return text;
    sources = [];
    for (const page of pages) {
      const viewport = page.getViewport({ scale: 2 });
      const canvas = Object.assign(document.createElement('canvas'), { width: viewport.width, height: viewport.height });
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      sources.push(canvas);
    }
  }
  const worker = await createWorker('eng', 1, { logger: (m) => m.status === 'recognizing text' && onProgress(Math.round(m.progress * 100)) });
  try {
    let text = '';
    for (const src of sources) text += (await worker.recognize(src)).data.text + '\n';
    return text;
  } finally {
    await worker.terminate();
  }
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DATE = String.raw`(\d{4}[\/.-]\d{1,2}[\/.-]\d{1,2}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}|\d{1,2}(?:st|nd|rd|th)?[\s-]+[A-Za-z]{3,9},?[\s-]+\d{4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4})`;

function iso(raw = '') {
  const s = raw.trim();
  let d, m, y;
  const isoMatch = s.match(/^(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})$/);
  const dmyMatch = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (isoMatch) {
    [, y, m, d] = isoMatch.map(Number);
  } else if (dmyMatch) {
    [, d, m, y] = dmyMatch.map(Number);
    // If middle number > 12, assume MM/DD/YYYY
    if (m > 12 && d <= 12) [d, m] = [m, d];
  } else {
    const word = s.match(/[A-Za-z]{3,}(?=[\s,-])/g)?.find((w) => !/^(st|nd|rd|th)$/i.test(w));
    m = MONTHS.indexOf((word || '').slice(0, 3).toLowerCase()) + 1;
    y = Number(s.match(/\d{4}/)?.[0]);
    d = Number(s.match(/\d{1,2}(?!\d)/)?.[0]);
  }
  return y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31
    ? `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    : '';
}

const find = (text, re) => text.match(re)?.[1]?.trim() || '';
const dated = (text, label) => iso(find(text, new RegExp(`(?:${label})[^\\n\\d]{0,24}?${DATE}`, 'i')));

function inferCategory(text, gov) {
  if (gov) return 'Government ID';
  if (/\b(degree|b\.?tech|b\.?e|m\.?tech|b\.?sc|m\.?sc|diploma|semester|university|mark ?sheet|transcript|cgpa|gpa|academic|provisional|transfer certificate)\b/i.test(text)) {
    return 'Academic';
  }
  if (/\b(award|achievement|excellence|merit|winner|first place|second place|third place|hackathon|competition|appreciation|recognition|honou?r)\b/i.test(text)) {
    return 'Achievement';
  }
  if (/\b(aws|azure|google cloud|cisco|oracle|comptia|pmp|scrum|professional|licen[cs]e|certified engineer|architect|associate)\b/i.test(text)) {
    return 'Professional';
  }
  if (/\b(course|completion|training|workshop|bootcamp|webinar|seminar|internship|coursera|udemy|nptel|swayam|edx|udacity|successfully completed)\b/i.test(text)) {
    return 'Course';
  }
  return 'Other';
}

export function extract(text) {
  const safeText = text || '';
  const lines = safeText.split('\n').map((l) => l.trim()).filter((l) => l.length > 2);
  const base = { name: '', holder: '', issuer: '', category: 'Other', issueDate: '', expiryDate: '', certificateId: '', description: '', noExpiry: false };

  if (/\b(resume|curriculum vitae|work experience|objective)\b/i.test(safeText) || (/\bskills\b/i.test(safeText) && /\beducation\b/i.test(safeText))) {
    const details = [
      ['Name', lines[0]],
      ['Email', find(safeText, /([\w.+-]+@[\w-]+\.[\w.]+)/)],
      ['Phone', find(safeText, /(\+?\d[\d\s-]{8,13}\d)/)],
      ['Skills', find(safeText, /skills\s*:?\s*\n?([^\n]+)/i)],
      ['Education', find(safeText, /education\s*:?\s*\n?([^\n]+)/i)],
    ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
    return { type: 'Resume', values: { ...base, name: `Resume – ${lines[0] || ''}`.slice(0, 80), description: details, noExpiry: true } };
  }

  const gov = /revenue department|tahsildar|income certificate|aadhaar|government of|income tax|permanent account|passport|driving licen[cs]e|election commission|community certificate/i.test(safeText);
  const certLike = /certif|awarded|presented|completion|completed|diploma|degree|credential|badge|transcript|mark ?sheet|participation|achievement|appreciation|recognition|excellence|merit|internship|workshop|bootcamp|training|licen[cs]e|accredited/i.test(safeText);
  const type = gov ? 'Government document' : certLike ? 'Certificate' : lines.length > 0 ? 'Document' : 'Uploaded file';

  let id = find(safeText, /(?:certificate|credential|verification|reference|ref\.?|registration|reg\.?|licen[cs]e|passport|serial|sl\.?|roll|enrol+ment|cert\.?)\s*(?:no\.?|number|id|code|#)\s*[:#-]?\s*([A-Z0-9][A-Z0-9\/_-]{3,})/i);
  const sensitive = find(safeText, /\b(\d{4}\s?\d{4}\s?\d{4}|[A-Z]{5}\d{4}[A-Z])\b/);
  if (gov && (id || sensitive)) id = `XXXX-${(id || sensitive).replace(/\s/g, '').slice(-4)}`;

  const courseSkill = find(safeText, /(?:successfully completed|completed the course|completed|in recognition of completing|for completing)\s+(?:the\s+)?(?:course|program|training|workshop|internship|module)?\s*[:–-]?\s*\n?\s*([^\n]{3,80})/i);
  const labeledLines = lines
    .filter((l) => /^[A-Za-z][A-Za-z .'\/]{2,30}\s*[:–-]\s*\S/.test(l))
    .map((l) => l.replace(/\b\d{4}\s?\d{4}\s?(\d{4})\b/g, 'XXXX-$1').replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, 'XXXXXXXXXX'));
  const extraParts = [];
  if (courseSkill && !labeledLines.some((l) => l.toLowerCase().includes(courseSkill.toLowerCase()))) {
    extraParts.push(`Course / Skill: ${courseSkill}`);
  }
  extraParts.push(...labeledLines);
  const extra = extraParts.join('\n').slice(0, 1900);

  const expiry = dated(safeText, 'expir\\w*|valid (?:until|till|up ?to|thru|through)');
  let issueDate = dated(safeText, 'issued?(?: on| date)?|date of issue|awarded(?: on)?|completed(?: on)?|dated?(?! of birth)');
  if (!issueDate && !expiry) {
    // Fallback: only use a standalone date if clearly present in the document
    const anyDate = iso(find(safeText, new RegExp(DATE, 'i')));
    if (anyDate && new Date(anyDate) <= new Date()) issueDate = anyDate;
  }

  const holder = find(
    safeText,
    /(?:this is to certify that|certify that|awarded to|presented to|conferred upon|granted to|issued to|participant(?: name)?|recipient(?: name)?|candidate(?: name)?|student(?: name)?|name)\s*:?\s*(?:(?:Mr|Ms|Mrs|Dr)\.?\s+|Selvi?\.?\s+)?\n?\s*([A-Z][A-Za-z. ]{2,45}?)(?=\s+(?:has|is|of|for|in|who|son|daughter|bearing)\b|[,\n]|$)/i,
  );

  const title =
    lines.find((l) => /certificate of|certificate in|diploma in|completion|achievement|participation|licen[cs]e|aadhaar|passport|mark ?sheet|degree|certified/i.test(l))?.slice(0, 80) ||
    lines.find((l) => /certificate|diploma/i.test(l))?.slice(0, 80) ||
    lines[0]?.slice(0, 80) ||
    '';

  const issuer =
    lines.find((l) => /university|institute|college|board|government|authority|academy|department|commission|foundation|council|association|society|ministry|school|coursera|udemy|google|microsoft|amazon|aws|meta|ibm|cisco|oracle|nptel|swayam|infosys|tcs|edx|linkedin|udacity|harvard|stanford|inc\.|ltd\.|corp/i.test(l))?.slice(0, 80) ||
    '';

  return {
    type,
    values: {
      ...base,
      holder,
      name: title,
      issuer,
      category: inferCategory(safeText, gov),
      issueDate,
      expiryDate: expiry,
      noExpiry: !expiry,
      description: extra,
      certificateId: id,
    },
  };
}
