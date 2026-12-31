/**
 * Прави PDF файловете на правните документи: npm run legal
 *
 * Текстовете са в scripts/legal/*.mjs, данните за фирмата — в scripts/legal/company.json.
 * Празно поле просто не се появява в документа. При промяна обновете и датата в shared.mjs.
 * Резултат: client/public/documents/*.pdf
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { ACCENT_STOPS, LOGIC_STOPS, WORDMARK } from '../client/src/components/layout/logo-shapes.ts';
import { cookies } from './legal/cookies.mjs';
import { privacy } from './legal/privacy.mjs';
import { UPDATED } from './legal/shared.mjs';
import { terms } from './legal/terms.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'client/public/documents');
const company = JSON.parse(await readFile(path.join(root, 'scripts/legal/company.json'), 'utf8'));
/** Адресите трябва да съвпадат с legalDocs в client/src/config/site.ts. */
const documents = [
  { label: 'Политика за поверителност', file: 'politika-za-poveritelnost.pdf', render: privacy },
  { label: 'Политика за бисквитки', file: 'politika-za-biskvitki.pdf', render: cookies },
  { label: 'Общи условия', file: 'obshti-usloviya.pdf', render: terms },
];

/** Номерира заглавията с id и прави съдържание с връзки към тях. */
function withContents(html) {
  const titles = [];
  const body = html.replace(/<h2>(.*?)<\/h2>/g, (_, t) => {
    titles.push(t);
    return `<h2 id="s${titles.length}">${t}</h2>`;
  });
  const toc = titles.map((t, k) => `<li><a href="#s${k + 1}">${t}</a></li>`).join('');
  return `<nav><p class="toc">Съдържание</p><ul>${toc}</ul></nav>${body}`;
}

const fontDir = path.join(root, 'node_modules/@fontsource-variable/manrope/files');
const fontFace = async (subset, range) => {
  const data = await readFile(path.join(fontDir, `manrope-${subset}-wght-normal.woff2`));
  return `@font-face{font-family:Manrope;font-weight:200 800;src:url(data:font/woff2;base64,${data.toString('base64')}) format('woff2');unicode-range:${range}}`;
};
const fonts = [
  await fontFace('cyrillic', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'),
  await fontFace('latin', 'U+0000-00FF,U+2000-206F,U+20AC,U+2122'),
].join('');

const gradient = (id, [x1, y1, x2, y2], stops) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;
/** Логото за бял лист: „Quiet“ е тъмно. */
const logo = `<svg viewBox="0 0 ${WORDMARK.width} 62" role="img" aria-label="Quiet Logic"><defs>${gradient('t', WORDMARK.tailBox, ACCENT_STOPS)}${gradient('l', WORDMARK.logicBox, LOGIC_STOPS)}${gradient('d', WORDMARK.dotBox, ACCENT_STOPS)}</defs><path fill="#0B0A1A" d="${WORDMARK.quiet}"/><path fill="url(#t)" d="${WORDMARK.tail}"/><path fill="url(#l)" d="${WORDMARK.logic}"/><path fill="url(#d)" d="${WORDMARK.dot}"/></svg>`;

const css = `${fonts}
*{box-sizing:border-box}
body{margin:0;font:400 10.8pt/1.62 Manrope,sans-serif;color:#2B2840}
header{border-bottom:1px solid #DEDAEC;padding-bottom:14pt;margin-bottom:20pt}
header svg{display:block;height:25pt}
h1{font-size:23pt;line-height:1.2;font-weight:800;letter-spacing:-.02em;color:#0B0A1A;margin:0 0 4pt}
.date{margin:0 0 18pt;color:#6A6680;font-size:9.5pt}
h2{font-size:13pt;line-height:1.3;font-weight:800;color:#0B0A1A;margin:17pt 0 5pt;break-after:avoid}
p{margin:0 0 7pt;orphans:3;widows:3}
ul{margin:0 0 7pt;padding-left:15pt}
li{margin-bottom:4pt;break-inside:avoid}
li::marker{color:#7C5CFA}
h3{font-size:11pt;line-height:1.35;font-weight:700;color:#0B0A1A;margin:11pt 0 3pt;break-after:avoid}
strong{font-weight:700;color:#0B0A1A}
nav{background:#F6F4FC;border-radius:8pt;padding:12pt 16pt;margin-bottom:8pt}
nav .toc{font-weight:800;color:#0B0A1A;margin:0 0 5pt}
nav ul{list-style:none;margin:0;padding:0;columns:2;column-gap:20pt;font-size:9.4pt;line-height:1.45}
nav a{color:inherit;text-decoration:none}
table{width:calc(100% - 2px);margin-left:1px!important;border-collapse:collapse;margin:4pt 0 10pt;font-size:9.4pt;line-height:1.48}
thead{display:table-header-group}
tr{break-inside:avoid}
th{text-align:left;font-weight:700;color:#0B0A1A;background:#F1EEFB}
th,td{border:1px solid #DEDAEC;padding:5pt 7pt;vertical-align:top;overflow-wrap:break-word}`;

const systemChrome = '/usr/bin/google-chrome';
const browser = await chromium.launch(existsSync(systemChrome) ? { executablePath: systemChrome } : {});
try {
  await mkdir(outDir, { recursive: true });
  for (const { label, file, render } of documents) {
    const html = withContents(render(company));
    const page = await browser.newPage();
    await page.setContent(
      `<!doctype html><html lang="bg"><head><meta charset="utf-8"><title>${label} — Quiet Logic</title><style>${css}</style></head><body><header>${logo}</header><h1>${label}</h1><p class="date">Последна актуализация: ${UPDATED}</p>${html}</body></html>`,
    );
    await page.evaluate('document.fonts.ready.then(() => undefined)');
    await page.pdf({
      path: path.join(outDir, file),
      format: 'A4',
      margin: { top: '20mm', bottom: '20mm', left: '21mm', right: '21mm' },
      tagged: true,
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate:
        '<div style="width:100%;padding:0 21mm;font:8px sans-serif;color:#6A6680;text-align:right"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    });
    await page.close();
    console.log(`${label}: client/public/documents/${file}`);
  }
} finally {
  await browser.close();
}
