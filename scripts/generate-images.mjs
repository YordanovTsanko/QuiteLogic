#!/usr/bin/env node
/**
 * Генерира всички placeholder изображения (SVG mockup-и, иконки, фонове, favicon, OG).
 * Изпълнение: npm run images
 * PNG файловете се рендерират с Playwright (Chromium): npx playwright install chromium
 *
 * Изображенията са собствени композиции — без чужди лога и без външни ресурси.
 * Заменете ги с реални снимки, като запазите пътищата или обновите client/src/config/media.ts.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACCENT_STOPS, ICON, LOGIC_STOPS, WORDMARK } from '../client/src/components/layout/logo-shapes.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'client/public/images');
const favDir = path.join(root, 'client/public/favicon');

const C = {
  bg: '#0B0A1A',
  bg2: '#110E26',
  panel: '#17133A',
  panel2: '#1E1948',
  border: '#2E2766',
  purple: '#8B5CF6',
  violet: '#7C3AED',
  blue: '#3B82F6',
  cyan: '#22D3EE',
  magenta: '#E879F9',
  pink: '#F472B6',
  green: '#34D399',
  amber: '#FBBF24',
  text: '#EDEBFA',
  muted: '#9A95B8',
  dim: '#5E5893',
};
const FONT = "Manrope, 'Segoe UI', Roboto, Arial, sans-serif";

/* ------------------------------ Помощни ------------------------------ */
const defs = (id = '') => `
  <defs>
    <linearGradient id="gPB${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.violet}"/><stop offset="1" stop-color="${C.blue}"/></linearGradient>
    <linearGradient id="gVM${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.purple}"/><stop offset="1" stop-color="${C.magenta}"/></linearGradient>
    <linearGradient id="gBC${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.blue}"/><stop offset="1" stop-color="${C.cyan}"/></linearGradient>
    <linearGradient id="gArea${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.purple}" stop-opacity=".45"/><stop offset="1" stop-color="${C.purple}" stop-opacity="0"/></linearGradient>
    <linearGradient id="gAreaB${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.cyan}" stop-opacity=".35"/><stop offset="1" stop-color="${C.cyan}" stop-opacity="0"/></linearGradient>
    <radialGradient id="glow${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${C.purple}" stop-opacity=".55"/><stop offset="1" stop-color="${C.purple}" stop-opacity="0"/></radialGradient>
    <radialGradient id="glowB${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${C.blue}" stop-opacity=".5"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0"/></radialGradient>
    <radialGradient id="glowM${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${C.magenta}" stop-opacity=".4"/><stop offset="1" stop-color="${C.magenta}" stop-opacity="0"/></radialGradient>
    <linearGradient id="bgGrad${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#140F33"/><stop offset=".55" stop-color="${C.bg2}"/><stop offset="1" stop-color="#0A0918"/></linearGradient>
    <pattern id="grid${id}" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#ffffff" stroke-opacity=".04"/></pattern>
    <filter id="shadow${id}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#000" flood-opacity=".45"/></filter>
  </defs>`;

const svg = (w, h, body, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${FONT}" ${extra}>${body}</svg>\n`;

const t = (x, y, s, size = 14, fill = C.text, weight = 600, anchor = 'start') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;

const line = (x, y, w, h = 8, fill = C.dim, op = 0.6, r = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" opacity="${op}"/>`;

const rect = (x, y, w, h, r = 14, fill = C.panel, stroke = C.border, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" ${extra}/>`;

const background = (w, h, id = '') => `
  <rect width="${w}" height="${h}" fill="url(#bgGrad${id})"/>
  <rect width="${w}" height="${h}" fill="url(#grid${id})"/>
  <circle cx="${w * 0.15}" cy="${h * 0.1}" r="${Math.max(w, h) * 0.38}" fill="url(#glow${id})"/>
  <circle cx="${w * 0.95}" cy="${h * 0.95}" r="${Math.max(w, h) * 0.34}" fill="url(#glowB${id})"/>
  <circle cx="${w * 0.8}" cy="${h * 0.05}" r="${Math.max(w, h) * 0.2}" fill="url(#glowM${id})"/>`;

const windowFrame = (x, y, w, h, url = 'studio.bg') => `
  <g filter="url(#shadow)">
    ${rect(x, y, w, h, 18, C.bg2, C.border)}
  </g>
  <path d="M${x} ${y + 18}a18 18 0 0 1 18-18h${w - 36}a18 18 0 0 1 18 18v26H${x}z" fill="${C.panel}"/>
  <circle cx="${x + 22}" cy="${y + 22}" r="5" fill="#F87171"/><circle cx="${x + 40}" cy="${y + 22}" r="5" fill="${C.amber}"/><circle cx="${x + 58}" cy="${y + 22}" r="5" fill="${C.green}"/>
  ${rect(x + w / 2 - 150, y + 11, 300, 22, 11, C.bg2, C.border)}
  ${t(x + w / 2, y + 26, url, 11, C.muted, 500, 'middle')}`;

function linePath(points, x, y, w, h) {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const step = w / (points.length - 1);
  const pts = points.map((p, i) => [x + i * step, y + h - ((p - min) / (max - min || 1)) * h]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1];
    const [cx, cy] = pts[i];
    const mx = (px + cx) / 2;
    d += ` C${mx} ${py} ${mx} ${cy} ${cx} ${cy}`;
  }
  return { d, area: `${d} L${x + w} ${y + h} L${x} ${y + h}Z`, pts };
}

const chart = (x, y, w, h, points, color = 'gVM', area = 'gArea') => {
  const p = linePath(points, x, y, w, h);
  return `<path d="${p.area}" fill="url(#${area})"/><path d="${p.d}" fill="none" stroke="url(#${color})" stroke-width="3" stroke-linecap="round"/>
  <circle cx="${p.pts.at(-1)[0]}" cy="${p.pts.at(-1)[1]}" r="6" fill="${C.magenta}" stroke="${C.bg}" stroke-width="3"/>`;
};

const bars = (x, y, w, h, values, fill = 'gPB') => {
  const max = Math.max(...values);
  const bw = w / values.length;
  return values
    .map((v, i) => {
      const bh = (v / max) * h;
      return `<rect x="${x + i * bw + bw * 0.2}" y="${y + h - bh}" width="${bw * 0.6}" height="${bh}" rx="5" fill="url(#${fill})" opacity="${0.55 + (i / values.length) * 0.45}"/>`;
    })
    .join('');
};

const kpi = (x, y, w, label, value, delta, color = C.green) => `
  ${rect(x, y, w, 96, 14)}
  ${t(x + 18, y + 30, label, 12, C.muted, 500)}
  ${t(x + 18, y + 64, value, 26, C.text, 800)}
  ${rect(x + w - 74, y + 44, 56, 24, 12, color + '22', 'none')}
  ${t(x + w - 46, y + 61, delta, 11, color, 700, 'middle')}`;

const avatar = (cx, cy, r, fill = 'gPB') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${fill})"/>
  <circle cx="${cx}" cy="${cy - r * 0.22}" r="${r * 0.34}" fill="#fff" opacity=".85"/><path d="M${cx - r * 0.58} ${cy + r * 0.62}a${r * 0.58} ${r * 0.48} 0 0 1 ${r * 1.16} 0" fill="#fff" opacity=".85"/>`;

const sidebar = (x, y, h, items, active = 0) => {
  let s = `<rect x="${x}" y="${y}" width="210" height="${h}" fill="${C.panel}" opacity=".7"/>`;
  s += `<rect x="${x + 22}" y="${y + 24}" width="30" height="30" rx="9" fill="url(#gPB)"/>${line(x + 62, y + 34, 90, 10, C.text, 0.85)}`;
  items.forEach((label, i) => {
    const iy = y + 86 + i * 46;
    if (i === active) s += rect(x + 12, iy - 8, 186, 38, 10, C.purple + '26', C.purple + '55');
    s += `<rect x="${x + 26}" y="${iy + 3}" width="16" height="16" rx="5" fill="${i === active ? C.purple : C.dim}"/>`;
    s += t(x + 54, iy + 16, label, 13, i === active ? C.text : C.muted, i === active ? 700 : 500);
  });
  return s;
};

const tableRows = (x, y, w, rows, cols) => {
  let s = '';
  rows.forEach((r, i) => {
    const ry = y + i * 46;
    s += `<rect x="${x}" y="${ry}" width="${w}" height="46" fill="${i % 2 ? 'transparent' : '#ffffff05'}"/>`;
    let cx = x + 18;
    r.forEach((cell, ci) => {
      const cw = cols[ci];
      if (typeof cell === 'object' && cell.badge) {
        s += rect(cx, ry + 12, cell.w ?? 96, 22, 11, cell.color + '24', 'none');
        s += t(cx + (cell.w ?? 96) / 2, ry + 27, cell.badge, 11, cell.color, 700, 'middle');
      } else if (typeof cell === 'object' && cell.avatar) {
        s += avatar(cx + 12, ry + 23, 12, cell.avatar);
        s += t(cx + 32, ry + 28, cell.text, 13, C.text, 600);
      } else {
        s += t(cx, ry + 28, cell, 13, ci === 0 ? C.text : C.muted, ci === 0 ? 600 : 500);
      }
      cx += cw;
    });
  });
  return s;
};

/* ------------------------------ Mockup-и ------------------------------ */

function heroDashboard() {
  const W = 1400,
    H = 980;
  let b = defs() + `<rect width="${W}" height="${H}" fill="none"/>`;
  b += `<circle cx="700" cy="480" r="520" fill="url(#glow)"/>`;
  // Основен прозорец
  b += windowFrame(120, 90, 1160, 760, 'app.studio.bg/dashboard');
  b += sidebar(120, 134, 716, ['Табло', 'Проекти', 'Клиенти', 'Задачи', 'Отчети', 'Настройки']);
  b += t(366, 192, 'Добре дошли отново', 24, C.text, 800);
  b += t(366, 218, 'Ето какво се случва в бизнеса ви днес', 13, C.muted, 500);
  b +=
    rect(1076, 170, 176, 42, 21, 'url(#gPB)', 'none') +
    t(1164, 196, '+ Нов проект', 14, '#fff', 700, 'middle');
  b += kpi(366, 246, 210, 'Приходи', '48 260', '+12%');
  b += kpi(594, 246, 210, 'Нови клиенти', '126', '+8%');
  b += kpi(822, 246, 210, 'Активни проекти', '18', '+3');
  b += kpi(1050, 246, 202, 'Конверсия', '4,8%', '+0,6');
  b +=
    rect(366, 362, 560, 300, 16) +
    t(390, 396, 'Растеж', 15, C.text, 700) +
    t(390, 418, 'Последните 12 месеца', 12, C.muted, 500);
  b += chart(392, 450, 508, 180, [12, 18, 15, 24, 22, 30, 28, 36, 34, 44, 41, 52]);
  b += rect(944, 362, 308, 300, 16) + t(968, 396, 'Източници', 15, C.text, 700);
  // Donut
  const cx = 1098,
    cy = 520,
    r = 78;
  const seg = (start, len, color) => {
    const a0 = (start / 100) * Math.PI * 2 - Math.PI / 2,
      a1 = ((start + len) / 100) * Math.PI * 2 - Math.PI / 2;
    const large = len > 50 ? 1 : 0;
    return `<path d="M${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}" fill="none" stroke="${color}" stroke-width="22" stroke-linecap="round"/>`;
  };
  b += seg(0, 44, C.purple) + seg(47, 28, C.blue) + seg(78, 19, C.magenta);
  b += t(cx, cy + 6, '100%', 20, C.text, 800, 'middle');
  b += `<circle cx="972" cy="632" r="5" fill="${C.purple}"/>` + t(984, 636, 'Търсене', 11, C.muted, 500);
  b += `<circle cx="1056" cy="632" r="5" fill="${C.blue}"/>` + t(1068, 636, 'Директно', 11, C.muted, 500);
  b += `<circle cx="1146" cy="632" r="5" fill="${C.magenta}"/>` + t(1158, 636, 'Социални', 11, C.muted, 500);
  b += rect(366, 680, 886, 150, 16) + t(390, 714, 'Последни заявки', 15, C.text, 700);
  b += tableRows(
    380,
    728,
    858,
    [
      [
        { avatar: 'gPB', text: 'Онлайн магазин' },
        'Уеб приложение',
        '12.03',
        { badge: 'В процес', color: C.amber },
      ],
      [
        { avatar: 'gVM', text: 'CRM система' },
        'Бизнес софтуер',
        '10.03',
        { badge: 'Спечелен', color: C.green },
      ],
    ],
    [300, 240, 180, 120],
  );
  // Плаващи карти
  b += `<g filter="url(#shadow)">${rect(20, 560, 250, 150, 18, C.panel2, C.purple + '66')}</g>`;
  b += t(42, 596, 'Нова поръчка', 13, C.muted, 600) + t(42, 630, '2 480 €', 28, C.text, 800);
  b += bars(42, 646, 200, 46, [4, 7, 5, 9, 6, 11, 8, 12]);
  b += `<g filter="url(#shadow)">${rect(1110, 40, 280, 110, 18, C.panel2, C.blue + '66')}</g>`;
  b +=
    avatar(1150, 95, 20, 'gBC') +
    t(1182, 88, 'Задача завършена', 13, C.text, 700) +
    t(1182, 108, 'Публикуване в продукция', 11, C.muted, 500);
  b += `<circle cx="1362" cy="95" r="12" fill="${C.green}"/><path d="M1356 95l4 4 8-8" stroke="#0B0A1A" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return svg(W, H, b);
}

function ecommerce() {
  const W = 1600,
    H = 1000;
  let b = defs() + background(W, H);
  b += windowFrame(110, 70, 1380, 860, 'shop.primer.bg');
  // Навигация
  b += `<rect x="110" y="114" width="1380" height="64" fill="${C.panel}" opacity=".6"/>`;
  b +=
    `<rect x="140" y="132" width="28" height="28" rx="8" fill="url(#gVM)"/>` +
    t(180, 152, 'Магазин', 16, C.text, 800);
  ['Ново', 'Категории', 'Промоции', 'Марки'].forEach(
    (s, i) => (b += t(420 + i * 120, 152, s, 13, i === 0 ? C.text : C.muted, 600)),
  );
  b += rect(1080, 128, 260, 36, 18, C.bg2, C.border) + line(1104, 142, 120, 8, C.dim, 0.7);
  b +=
    rect(1360, 128, 100, 36, 18, 'url(#gPB)', 'none') + t(1410, 151, 'Количка 3', 12, '#fff', 700, 'middle');
  // Банер
  b += rect(150, 206, 1300, 210, 22, 'url(#gPB)', 'none');
  b += `<clipPath id="bannerClip"><rect x="150" y="206" width="1300" height="210" rx="22"/></clipPath><g clip-path="url(#bannerClip)"><circle cx="1260" cy="300" r="180" fill="#fff" opacity=".08"/><circle cx="1340" cy="230" r="90" fill="#fff" opacity=".08"/></g>`;
  b +=
    t(200, 286, 'Сезонна колекция', 40, '#fff', 800) +
    t(200, 326, 'До −30% на избрани продукти', 18, '#E9E3FF', 500);
  b += rect(200, 352, 170, 44, 22, '#fff', 'none') + t(285, 380, 'Разгледай', 15, C.violet, 800, 'middle');
  // Филтри
  b += rect(150, 444, 250, 456, 18) + t(174, 478, 'Филтри', 15, C.text, 700);
  ['Категория', 'Цена', 'Размер', 'Цвят'].forEach((s, i) => {
    b += t(174, 520 + i * 92, s, 12, C.muted, 600);
    b += line(174, 534 + i * 92, 200, 26, C.bg2, 1, 8) + line(186, 543 + i * 92, 100, 8, C.dim, 0.7);
  });
  // Продукти
  const products = [
    ['Слушалки Pro', '189 €', 'gPB'],
    ['Смарт часовник', '249 €', 'gVM'],
    ['Раница Urban', '79 €', 'gBC'],
    ['Лампа Aura', '64 €', 'gVM'],
    ['Колонка Mini', '99 €', 'gBC'],
    ['Клавиатура K2', '129 €', 'gPB'],
  ];
  products.forEach(([name, price, g], i) => {
    const x = 424 + (i % 3) * 346,
      y = 444 + Math.floor(i / 3) * 232;
    b += rect(x, y, 326, 216, 18);
    b += `<rect x="${x + 12}" y="${y + 12}" width="302" height="118" rx="12" fill="url(#${g})" opacity=".85"/>`;
    b += `<circle cx="${x + 163}" cy="${y + 71}" r="34" fill="#fff" opacity=".22"/><rect x="${x + 143}" y="${y + 51}" width="40" height="40" rx="12" fill="#fff" opacity=".5"/>`;
    b += t(x + 16, y + 160, name, 15, C.text, 700) + t(x + 16, y + 190, price, 17, C.magenta, 800);
    b +=
      rect(x + 224, y + 168, 86, 32, 16, C.purple + '30', C.purple + '80') +
      t(x + 267, y + 189, 'Купи', 12, C.text, 700, 'middle');
  });
  return svg(W, H, b);
}

function autoService() {
  const W = 1600,
    H = 1000;
  let b = defs() + background(W, H);
  b += windowFrame(110, 70, 1380, 860, 'servis.primer.bg/rabotni-karti');
  b += sidebar(110, 114, 816, ['Табло', 'Работни карти', 'Автомобили', 'Клиенти', 'Склад', 'Отчети'], 1);
  b +=
    t(356, 172, 'Работни карти', 26, C.text, 800) +
    t(356, 198, 'Днес: 14 автомобила в сервиза', 13, C.muted, 500);
  b +=
    rect(1250, 148, 210, 44, 22, 'url(#gPB)', 'none') +
    t(1355, 176, '+ Нова карта', 14, '#fff', 700, 'middle');
  const cols = [
    [
      'Приети',
      C.blue,
      [
        ['СВ 1234 АВ', 'Смяна на масло'],
        ['В 5678 КН', 'Диагностика'],
        ['СА 9012 МР', 'Спирачки'],
      ],
    ],
    [
      'В ремонт',
      C.amber,
      [
        ['РВ 3456 ТТ', 'Съединител'],
        ['А 7890 ВС', 'Ходова част'],
      ],
    ],
    ['Чакат части', C.magenta, [['Х 2468 АК', 'Турбо компресор']]],
    [
      'Готови',
      C.green,
      [
        ['ВТ 1357 СМ', 'Годишен преглед'],
        ['ЕН 8642 РА', 'Климатик'],
      ],
    ],
  ];
  cols.forEach(([title, color, cards], i) => {
    const x = 356 + i * 280;
    b += rect(x, 226, 262, 680, 18, C.panel + 'aa', C.border);
    b +=
      `<circle cx="${x + 24}" cy="${258}" r="6" fill="${color}"/>` + t(x + 40, 263, title, 14, C.text, 700);
    b +=
      rect(x + 200, 246, 44, 24, 12, color + '22', 'none') +
      t(x + 222, 263, String(cards.length), 12, color, 800, 'middle');
    cards.forEach(([plate, job], j) => {
      const y = 290 + j * 150;
      b += rect(x + 14, y, 234, 134, 14, C.bg2, C.border);
      b +=
        rect(x + 28, y + 16, 110, 28, 6, '#ffffff', 'none', 'opacity=".92"') +
        t(x + 83, y + 36, plate, 13, '#111', 800, 'middle');
      b += t(x + 28, y + 70, job, 14, C.text, 700);
      b += line(x + 28, y + 84, 150, 7, C.dim, 0.6);
      b +=
        avatar(x + 42, y + 112, 12, i % 2 ? 'gBC' : 'gVM') + t(x + 62, y + 117, 'Механик', 12, C.muted, 500);
      b +=
        rect(x + 170, y + 102, 64, 22, 11, color + '24', 'none') +
        t(x + 202, y + 117, `${2 + j}ч`, 11, color, 700, 'middle');
    });
  });
  return svg(W, H, b);
}

function booking() {
  const W = 1600,
    H = 1000;
  let b = defs() + background(W, H);
  b += windowFrame(110, 70, 1380, 860, 'rezervacii.primer.bg');
  b += t(160, 172, 'Резервации', 26, C.text, 800) + t(160, 198, 'Седмица 12 — 18 май', 13, C.muted, 500);
  ['Ден', 'Седмица', 'Месец'].forEach((s, i) => {
    b +=
      rect(980 + i * 110, 150, 100, 38, 19, i === 1 ? 'url(#gPB)' : C.panel, i === 1 ? 'none' : C.border) +
      t(1030 + i * 110, 174, s, 13, i === 1 ? '#fff' : C.muted, 700, 'middle');
  });
  b +=
    rect(1320, 150, 140, 38, 19, C.magenta + '30', C.magenta + '80') +
    t(1390, 174, '+ Резервация', 13, C.text, 700, 'middle');
  const days = ['Пон', 'Вт', 'Ср', 'Чет', 'Пет', 'Съб', 'Нед'];
  const gx = 230,
    gy = 230,
    cw = 176,
    rh = 76;
  b += rect(150, 216, 1300, 680, 18, C.panel + 'aa', C.border);
  days.forEach((d, i) => {
    b +=
      t(gx + i * cw + cw / 2, gy + 26, d, 13, C.muted, 700, 'middle') +
      t(gx + i * cw + cw / 2, gy + 50, String(12 + i), 18, i === 2 ? C.magenta : C.text, 800, 'middle');
  });
  for (let r = 0; r < 8; r++) {
    const y = gy + 70 + r * rh;
    b += t(196, y + 18, `${9 + r}:00`, 12, C.dim, 600, 'middle');
    b += `<line x1="${gx}" y1="${y}" x2="${gx + 7 * cw}" y2="${y}" stroke="#fff" stroke-opacity=".05"/>`;
  }
  for (let i = 0; i <= 7; i++)
    b += `<line x1="${gx + i * cw}" y1="${gy + 70}" x2="${gx + i * cw}" y2="${gy + 70 + 8 * rh}" stroke="#fff" stroke-opacity=".04"/>`;
  const ev = [
    [0, 0, 1, 'Подстригване', 'gPB'],
    [0, 2, 2, 'Боядисване', 'gVM'],
    [1, 1, 1, 'Маникюр', 'gBC'],
    [2, 0, 2, 'Консултация', 'gPB'],
    [2, 3, 1, 'Масаж', 'gVM'],
    [3, 2, 1, 'Подстригване', 'gBC'],
    [4, 0, 1, 'Педикюр', 'gVM'],
    [4, 4, 2, 'Терапия', 'gPB'],
    [5, 1, 2, 'Кичури', 'gVM'],
    [3, 5, 1, 'Маникюр', 'gPB'],
    [6, 2, 1, 'Консултация', 'gBC'],
    [1, 4, 2, 'Боядисване', 'gPB'],
  ];
  ev.forEach(([d, s, len, label, g]) => {
    const x = gx + d * cw + 8,
      y = gy + 74 + s * rh;
    b += `<rect x="${x}" y="${y}" width="${cw - 16}" height="${len * rh - 8}" rx="12" fill="url(#${g})" opacity=".9"/>`;
    b +=
      t(x + 12, y + 24, label, 13, '#fff', 700) +
      t(x + 12, y + 44, `${9 + s}:00 — ${9 + s + len}:00`, 11, '#F1ECFF', 500);
  });
  return svg(W, H, b);
}

function crm() {
  const W = 1600,
    H = 1000;
  let b = defs() + background(W, H);
  b += windowFrame(110, 70, 1380, 860, 'crm.primer.bg');
  b += sidebar(110, 114, 816, ['Табло', 'Сделки', 'Клиенти', 'Задачи', 'Имейли', 'Отчети']);
  b += t(356, 172, 'Търговско табло', 26, C.text, 800) + t(356, 198, 'Текущо тримесечие', 13, C.muted, 500);
  b += kpi(356, 222, 262, 'Отворени сделки', '64', '+9');
  b += kpi(636, 222, 262, 'Стойност', '312 400 €', '+14%');
  b += kpi(916, 222, 262, 'Спечелени', '23', '+5');
  b += kpi(1196, 222, 264, 'Средно време', '18 дни', '−2', C.cyan);
  b += rect(356, 338, 700, 300, 16) + t(380, 372, 'Сделки по месеци', 15, C.text, 700);
  b += bars(386, 400, 640, 210, [22, 28, 25, 34, 30, 41, 38, 46, 44, 52, 49, 58], 'gPB');
  b += rect(1074, 338, 386, 300, 16) + t(1098, 372, 'Фуния на продажбите', 15, C.text, 700);
  [
    ['Контакт', 100, C.purple],
    ['Квалифициран', 74, C.violet],
    ['Оферта', 51, C.blue],
    ['Преговори', 33, C.cyan],
    ['Спечелени', 22, C.green],
  ].forEach(([l, v, col], i) => {
    const w = (v / 100) * 330;
    b += `<rect x="${1098 + (330 - w) / 2}" y="${396 + i * 46}" width="${w}" height="34" rx="9" fill="${col}" opacity=".85"/>`;
    b += t(1098 + 165, 418 + i * 46, `${l} · ${v}`, 12, '#fff', 700, 'middle');
  });
  b += rect(356, 656, 1104, 250, 16) + t(380, 690, 'Последни сделки', 15, C.text, 700);
  b += tableRows(
    370,
    706,
    1076,
    [
      [
        { avatar: 'gPB', text: 'Фирма „Алфа“' },
        'Уеб приложение',
        '24 000 €',
        { badge: 'Оферта', color: C.blue },
      ],
      [
        { avatar: 'gVM', text: 'Фирма „Бета“' },
        'CRM внедряване',
        '18 500 €',
        { badge: 'Преговори', color: C.amber },
      ],
      [
        { avatar: 'gBC', text: 'Фирма „Гама“' },
        'Онлайн магазин',
        '9 800 €',
        { badge: 'Спечелена', color: C.green },
      ],
      [
        { avatar: 'gPB', text: 'Фирма „Делта“' },
        'Мобилно приложение',
        '31 000 €',
        { badge: 'Контакт', color: C.magenta },
      ],
    ],
    [340, 300, 220, 160],
  );
  return svg(W, H, b);
}

function phone(x, y, scale = 1, content = '') {
  const w = 360 * scale,
    h = 740 * scale;
  return (
    `<g transform="translate(${x} ${y}) scale(${scale})">
    <g filter="url(#shadow)"><rect x="0" y="0" width="360" height="740" rx="54" fill="#08071A" stroke="#3A327A" stroke-width="3"/></g>
    <rect x="14" y="14" width="332" height="712" rx="42" fill="${C.bg2}"/>
    <rect x="130" y="26" width="100" height="26" rx="13" fill="#08071A"/>
    ${content}
  </g>`.replace(/\n\s+/g, '\n') + `<!-- ${w}x${h} -->`
  );
}

function mobileApp() {
  const W = 1600,
    H = 1000;
  let b = defs() + background(W, H);
  const screen1 = `
    ${t(40, 100, 'Здравей, Мария', 20, C.text, 800)}${t(40, 124, 'Имаш 1 240 точки', 13, C.muted, 500)}
    <rect x="34" y="150" width="292" height="170" rx="24" fill="url(#gPB)"/>
    <circle cx="290" cy="170" r="70" fill="#fff" opacity=".1"/>
    ${t(56, 190, 'Карта за лоялност', 14, '#EDE7FF', 600)}${t(56, 236, '1 240', 38, '#fff', 800)}${t(56, 262, 'точки', 13, '#EDE7FF', 500)}
    <rect x="56" y="282" width="120" height="8" rx="4" fill="#fff" opacity=".35"/><rect x="56" y="282" width="82" height="8" rx="4" fill="#fff"/>
    ${t(40, 360, 'Оферти за теб', 16, C.text, 800)}
    ${[0, 1, 2]
      .map(
        (
          i,
        ) => `<rect x="34" y="${380 + i * 96}" width="292" height="82" rx="18" fill="${C.panel}" stroke="${C.border}"/>
      <rect x="48" y="${394 + i * 96}" width="54" height="54" rx="14" fill="url(#${['gVM', 'gBC', 'gPB'][i]})"/>
      ${t(116, 418 + i * 96, ['−20% на кафе', '2 за 1 десерт', 'Двойни точки'][i], 14, C.text, 700)}
      ${t(116, 440 + i * 96, 'Валидно до неделя', 11, C.muted, 500)}`,
      )
      .join('')}
    <rect x="34" y="660" width="292" height="50" rx="25" fill="${C.panel}" stroke="${C.border}"/>
    ${[0, 1, 2, 3].map((i) => `<circle cx="${80 + i * 66}" cy="685" r="${i === 0 ? 12 : 8}" fill="${i === 0 ? C.purple : C.dim}"/>`).join('')}`;
  const screen2 = `
    ${t(40, 100, 'Сканирай', 20, C.text, 800)}${t(40, 124, 'Покажи кода на касата', 13, C.muted, 500)}
    <rect x="60" y="170" width="240" height="240" rx="24" fill="#fff"/>
    ${Array.from({ length: 64 }, (_, i) => ((i * 37) % 7 < 4 ? `<rect x="${80 + (i % 8) * 25}" y="${190 + Math.floor(i / 8) * 25}" width="20" height="20" rx="3" fill="#120F2E"/>` : '')).join('')}
    ${t(180, 450, '4829 1120 5532', 18, C.text, 800, 'middle')}
    <rect x="34" y="490" width="292" height="120" rx="20" fill="${C.panel}" stroke="${C.border}"/>
    ${t(56, 530, 'Последна покупка', 13, C.muted, 600)}${t(56, 566, '+48 точки', 24, C.green, 800)}
    <rect x="34" y="640" width="292" height="54" rx="27" fill="url(#gVM)"/>${t(180, 673, 'Моите награди', 15, '#fff', 800, 'middle')}`;
  b += `<circle cx="800" cy="500" r="420" fill="url(#glow)"/>`;
  b += phone(430, 120, 1.02, screen1);
  b += phone(830, 150, 0.95, screen2);
  b += `<g filter="url(#shadow)">${rect(1170, 220, 260, 120, 20, C.panel2, C.magenta + '66')}</g>`;
  b +=
    avatar(1210, 280, 20, 'gVM') +
    t(1242, 272, 'Нова награда!', 14, C.text, 800) +
    t(1242, 294, 'Безплатно кафе', 12, C.muted, 500);
  b += `<g filter="url(#shadow)">${rect(150, 620, 250, 140, 20, C.panel2, C.blue + '66')}</g>`;
  b +=
    t(176, 656, 'Активни потребители', 12, C.muted, 600) +
    t(176, 692, '+28%', 28, C.text, 800) +
    bars(176, 708, 200, 36, [3, 5, 4, 7, 6, 9, 8], 'gBC');
  return svg(W, H, b);
}

function corporate() {
  const W = 1600,
    H = 1000;
  let b = defs() + background(W, H);
  b += windowFrame(110, 70, 1380, 860, 'firma.primer.bg');
  b += `<rect x="110" y="114" width="1380" height="70" fill="${C.panel}" opacity=".5"/>`;
  b +=
    `<rect x="150" y="134" width="30" height="30" rx="9" fill="url(#gPB)"/>` +
    t(192, 155, 'Компания', 16, C.text, 800);
  ['Услуги', 'Решения', 'За нас', 'Блог', 'Контакти'].forEach(
    (s, i) => (b += t(700 + i * 110, 155, s, 13, C.muted, 600)),
  );
  b +=
    rect(1300, 132, 150, 36, 18, 'url(#gPB)', 'none') + t(1375, 155, 'Запитване', 13, '#fff', 700, 'middle');
  b += `<circle cx="1180" cy="430" r="260" fill="url(#glow)"/>`;
  b +=
    rect(160, 250, 180, 30, 15, C.purple + '24', C.purple + '66') +
    t(250, 270, 'Нов подход', 12, C.text, 700, 'middle');
  b +=
    t(160, 340, 'Решения, които', 52, C.text, 800) +
    `<text x="160" y="404" font-size="52" font-weight="800" fill="url(#gVM)">движат бизнеса</text>`;
  b += line(160, 440, 520, 12, C.muted, 0.5) + line(160, 464, 440, 12, C.muted, 0.4);
  b += rect(160, 508, 200, 54, 27, 'url(#gPB)', 'none') + t(260, 541, 'Започнете', 15, '#fff', 800, 'middle');
  b +=
    rect(376, 508, 200, 54, 27, 'transparent', C.border) +
    t(476, 541, 'Научете повече', 15, C.text, 700, 'middle');
  // Карта вдясно
  b += `<g filter="url(#shadow)">${rect(900, 240, 520, 360, 24, C.panel2, C.border)}</g>`;
  b += chart(940, 330, 440, 200, [5, 9, 7, 14, 12, 19, 17, 25]);
  b += t(940, 290, 'Ръст на запитванията', 15, C.text, 700);
  // Карти с услуги
  ['Консултация', 'Разработка', 'Поддръжка', 'Анализи'].forEach((s, i) => {
    const x = 160 + i * 322;
    b += rect(x, 660, 300, 220, 20);
    b += `<rect x="${x + 24}" y="${684}" width="52" height="52" rx="14" fill="url(#${['gPB', 'gVM', 'gBC', 'gPB'][i]})"/>`;
    b +=
      t(x + 24, 776, s, 18, C.text, 800) +
      line(x + 24, 796, 230, 9, C.muted, 0.45) +
      line(x + 24, 816, 190, 9, C.muted, 0.35) +
      line(x + 24, 836, 210, 9, C.muted, 0.3);
  });
  return svg(W, H, b);
}

function projectDetail() {
  const W = 1600,
    H = 1000;
  let b = defs() + background(W, H);
  b += windowFrame(160, 110, 1280, 780, 'proekt.primer.bg');
  b += rect(200, 190, 760, 650, 18) + chart(240, 360, 680, 300, [10, 14, 12, 20, 18, 26, 24, 33, 30, 38]);
  b +=
    t(240, 240, 'Мястото е подготвено', 28, C.text, 800) +
    t(240, 276, 'за реални снимки на проекта', 18, C.muted, 500);
  b += rect(990, 190, 410, 310, 18) + bars(1020, 240, 350, 220, [5, 8, 6, 10, 9, 12, 11], 'gVM');
  b += rect(990, 530, 410, 310, 18);
  for (let i = 0; i < 5; i++)
    b +=
      avatar(1030, 580 + i * 52, 16, ['gPB', 'gVM', 'gBC'][i % 3]) +
      line(1060, 574 + i * 52, 200 - i * 18, 10, C.muted, 0.5);
  return svg(W, H, b);
}

/* ---------------------------- Илюстрации ---------------------------- */

function serviceIllustration(kind) {
  const W = 800,
    H = 600;
  let b = defs() + background(W, H);
  const card = (x, y, w, h) => `<g filter="url(#shadow)">${rect(x, y, w, h, 22, C.panel2, C.border)}</g>`;
  switch (kind) {
    case 'website':
      b +=
        card(120, 110, 560, 380) +
        `<rect x="120" y="110" width="560" height="44" rx="22" fill="${C.panel}"/>`;
      b += `<circle cx="150" cy="132" r="6" fill="#F87171"/><circle cx="170" cy="132" r="6" fill="${C.amber}"/><circle cx="190" cy="132" r="6" fill="${C.green}"/>`;
      b +=
        `<text x="160" y="232" font-size="34" font-weight="800" fill="url(#gVM)">Вашият сайт</text>` +
        line(160, 256, 300, 12, C.muted, 0.5) +
        line(160, 280, 240, 12, C.muted, 0.4);
      b +=
        rect(160, 312, 150, 44, 22, 'url(#gPB)', 'none') +
        `<circle cx="560" cy="290" r="80" fill="url(#gPB)" opacity=".8"/><circle cx="600" cy="250" r="40" fill="${C.magenta}" opacity=".6"/>`;
      b += [0, 1, 2].map((i) => rect(160 + i * 170, 390, 150, 70, 14, C.bg2, C.border)).join('');
      break;
    case 'ecommerce':
      b +=
        card(110, 120, 360, 360) +
        `<rect x="130" y="140" width="320" height="200" rx="16" fill="url(#gVM)" opacity=".85"/>`;
      b +=
        `<circle cx="290" cy="240" r="60" fill="#fff" opacity=".2"/>` +
        t(140, 384, 'Продукт', 22, C.text, 800) +
        t(140, 424, '149 €', 26, C.magenta, 800);
      b += rect(330, 400, 120, 44, 22, 'url(#gPB)', 'none') + t(390, 428, 'Купи', 15, '#fff', 800, 'middle');
      b += card(500, 180, 200, 240) + t(524, 220, 'Количка', 16, C.text, 800);
      for (let i = 0; i < 3; i++)
        b +=
          `<rect x="524" y="${244 + i * 50}" width="40" height="40" rx="10" fill="url(#${['gPB', 'gBC', 'gVM'][i]})"/>` +
          line(574, 256 + i * 50, 100, 9, C.muted, 0.5);
      b +=
        `<circle cx="680" cy="170" r="26" fill="${C.magenta}"/>` +
        t(680, 178, '3', 18, '#fff', 800, 'middle');
      break;
    case 'custom-software':
      b += card(110, 110, 580, 380);
      ['const', 'function', 'return', 'await', 'export', 'type'].forEach((k, i) => {
        b += t(150, 170 + i * 50, k, 18, [C.magenta, C.cyan, C.purple, C.blue, C.pink, C.amber][i], 700);
        b += line(250 + (i % 3) * 20, 158 + i * 50, 260 - (i % 2) * 80, 12, C.muted, 0.45);
      });
      b +=
        `<circle cx="600" cy="420" r="60" fill="url(#gPB)"/>` +
        `<path d="M575 420l18 18 34-36" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      break;
    case 'web-app':
      b +=
        card(100, 100, 600, 400) +
        sidebar(100, 100, 400, ['Табло', 'Заявки', 'Екип'], 0).replace(/width="210"/, 'width="160"');
      b += kpi(290, 130, 180, 'Активни', '1 284', '+9%') + kpi(490, 130, 180, 'Нови', '86', '+4%');
      b += rect(290, 246, 380, 220, 16) + chart(310, 290, 340, 150, [4, 7, 6, 10, 9, 13, 12, 16]);
      break;
    case 'crm':
      b += card(100, 110, 600, 380) + t(130, 160, 'Сделки', 20, C.text, 800);
      [
        ['Нови', C.blue],
        ['Оферта', C.amber],
        ['Спечелени', C.green],
      ].forEach(([l, col], i) => {
        const x = 130 + i * 186;
        b +=
          rect(x, 186, 170, 280, 14, C.bg2, C.border) +
          `<circle cx="${x + 20}" cy="210" r="6" fill="${col}"/>` +
          t(x + 34, 215, l, 13, C.text, 700);
        for (let j = 0; j < 3 - (i === 2 ? 1 : 0); j++)
          b +=
            rect(x + 12, 236 + j * 74, 146, 62, 10, C.panel, C.border) +
            avatar(x + 32, 267 + j * 74, 11, 'gPB') +
            line(x + 52, 262 + j * 74, 90, 8, C.muted, 0.5);
      });
      break;
    case 'mobile':
      b += phone(
        290,
        60,
        0.65,
        `${t(40, 110, 'Приложение', 22, C.text, 800)}<rect x="34" y="140" width="292" height="200" rx="24" fill="url(#gPB)"/>
        ${[0, 1, 2].map((i) => `<rect x="34" y="${370 + i * 96}" width="292" height="82" rx="18" fill="${C.panel}" stroke="${C.border}"/><rect x="48" y="${384 + i * 96}" width="54" height="54" rx="14" fill="url(#gVM)"/><rect x="116" y="${400 + i * 96}" width="150" height="10" rx="5" fill="${C.muted}" opacity=".5"/>`).join('')}`,
      );
      b += `<circle cx="180" cy="200" r="50" fill="url(#gVM)" opacity=".7"/><circle cx="640" cy="420" r="60" fill="url(#gBC)" opacity=".6"/>`;
      break;
    case 'automation': {
      const nodes = [
        [160, 300, 'gPB'],
        [400, 170, 'gVM'],
        [400, 430, 'gBC'],
        [640, 300, 'gPB'],
      ];
      b += `<path d="M200 300 C 300 300 300 170 360 170 M440 170 C 520 170 520 300 600 300 M200 300 C 300 300 300 430 360 430 M440 430 C 520 430 520 300 600 300" stroke="url(#gVM)" stroke-width="4" fill="none" stroke-dasharray="10 8"/>`;
      nodes.forEach(
        ([x, y, g]) =>
          (b += `<g filter="url(#shadow)"><circle cx="${x}" cy="${y}" r="48" fill="${C.panel2}" stroke="${C.border}" stroke-width="2"/></g><circle cx="${x}" cy="${y}" r="26" fill="url(#${g})"/>`),
      );
      b +=
        t(160, 380, 'Формуляр', 14, C.muted, 700, 'middle') +
        t(400, 250, 'CRM', 14, C.muted, 700, 'middle') +
        t(400, 510, 'Имейл', 14, C.muted, 700, 'middle') +
        t(640, 380, 'Отчет', 14, C.muted, 700, 'middle');
      break;
    }
    case 'support':
      b += card(150, 120, 500, 360) + t(190, 180, 'Състояние на системата', 18, C.text, 800);
      ['Сървър', 'База данни', 'Сигурност', 'Резервни копия'].forEach((l, i) => {
        b += rect(190, 206 + i * 62, 420, 48, 12, C.bg2, C.border) + t(212, 236 + i * 62, l, 14, C.text, 600);
        b += `<circle cx="586" cy="${230 + i * 62}" r="9" fill="${C.green}"/>`;
      });
      b +=
        `<circle cx="620" cy="140" r="44" fill="url(#gPB)"/>` +
        `<path d="M600 140l14 14 26-28" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      break;
    case 'booking':
      b += card(150, 100, 500, 400) + t(190, 156, 'Май', 22, C.text, 800);
      for (let i = 0; i < 35; i++) {
        const x = 190 + (i % 7) * 62,
          y = 186 + Math.floor(i / 7) * 58;
        const active = [9, 16, 17, 23].includes(i);
        b +=
          `<rect x="${x}" y="${y}" width="50" height="46" rx="10" fill="${active ? 'url(#gPB)' : C.bg2}" stroke="${active ? 'none' : C.border}"/>` +
          t(x + 25, y + 29, String((i % 31) + 1), 13, active ? '#fff' : C.muted, 700, 'middle');
      }
      break;
    default:
      break;
  }
  return svg(W, H, b);
}

function blogCover(title, kind) {
  const W = 1200,
    H = 675;
  let b = defs() + background(W, H);
  b += `<circle cx="900" cy="340" r="220" fill="url(#glow)"/>`;
  if (kind === 'cost') {
    b += `<g filter="url(#shadow)">${rect(700, 160, 380, 360, 24, C.panel2, C.border)}</g>`;
    b +=
      bars(740, 220, 300, 220, [3, 5, 4, 7, 9, 12], 'gVM') +
      t(740, 490, 'Обхват · Функции · Качество', 14, C.muted, 600);
  } else if (kind === 'vs') {
    b += `<g filter="url(#shadow)">${rect(640, 170, 220, 300, 20, C.panel2, C.border)}${rect(880, 210, 240, 300, 20, C.panel2, C.purple + '88')}</g>`;
    b +=
      line(664, 210, 160, 14, C.text, 0.8) +
      line(664, 240, 120, 10, C.muted, 0.5) +
      rect(664, 270, 172, 120, 12, 'url(#gBC)', 'none', 'opacity=".7"');
    b += t(900, 250, 'Приложение', 16, C.text, 800) + chart(900, 300, 200, 150, [3, 6, 5, 9, 8, 12]);
  } else {
    b += `<g filter="url(#shadow)">${rect(700, 140, 360, 400, 24, C.panel2, C.border)}</g>`;
    for (let i = 0; i < 5; i++)
      b +=
        `<rect x="736" y="${190 + i * 64}" width="28" height="28" rx="8" fill="${i < 3 ? 'url(#gPB)' : C.bg2}" stroke="${C.border}"/>` +
        (i < 3
          ? `<path d="M742 ${204 + i * 64}l6 6 10-11" stroke="#fff" stroke-width="3" fill="none"/>`
          : '') +
        line(780, 198 + i * 64, 230 - i * 20, 12, C.muted, 0.5);
  }
  const words = title.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > 18) {
      lines.push(cur.trim());
      cur = w;
    } else cur += ` ${w}`;
  }
  lines.push(cur.trim());
  lines.forEach((l, i) => (b += t(90, 230 + i * 62, l, 50, C.text, 800)));
  b += `<rect x="90" y="${230 + lines.length * 62}" width="120" height="6" rx="3" fill="url(#gVM)"/>`;
  return svg(W, H, b);
}

/* ------------------------------ Марка ------------------------------ */
const gradient = (id, [x1, y1, x2, y2], stops) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;

/** Q върху тъмна плочка: favicon, икони и марката за Google (вижда се и на бял фон). */
const icon = () =>
  svg(
    64,
    64,
    `<defs>${gradient('qTail', ICON.tailBox, ACCENT_STOPS)}</defs><rect width="64" height="64" rx="16" fill="${ICON.background}"/><path fill="#fff" d="${ICON.ring}"/><path fill="url(#qTail)" d="${ICON.tail}"/>`,
  );
const wordmark = () =>
  `<defs>${gradient('wTail', WORDMARK.tailBox, ACCENT_STOPS)}${gradient('wLogic', WORDMARK.logicBox, LOGIC_STOPS)}${gradient('wDot', WORDMARK.dotBox, ACCENT_STOPS)}</defs><path fill="#fff" d="${WORDMARK.quiet}"/><path fill="url(#wTail)" d="${WORDMARK.tail}"/><path fill="url(#wLogic)" d="${WORDMARK.logic}"/><path fill="url(#wDot)" d="${WORDMARK.dot}"/>`;
const logoFull = () => svg(WORDMARK.width, 64, wordmark());

/* ------------------------- Технологии (собствени) ------------------------- */
const techs = [
  ['react', 'Re', 'gBC'],
  ['typescript', 'TS', 'gPB'],
  ['nodejs', 'No', 'gBC'],
  ['mongodb', 'Mo', 'gPB'],
  ['mongoose', 'Mg', 'gVM'],
  ['docker', 'Dk', 'gBC'],
  ['rest-api', 'API', 'gVM'],
  ['express', 'Ex', 'gPB'],
  ['vite', 'Vi', 'gVM'],
  ['tailwind', 'Tw', 'gBC'],
  ['react-native', 'RN', 'gPB'],
  ['nginx', 'Nx', 'gVM'],
];
const techIcon = (code, g) =>
  svg(
    96,
    96,
    `${defs()}<path d="M48 6 L84 27 L84 69 L48 90 L12 69 L12 27 Z" fill="${C.panel2}" stroke="url(#${g})" stroke-width="3"/>
  <path d="M48 16 L75 32 L75 64 L48 80 L21 64 L21 32 Z" fill="url(#${g})" opacity=".16"/>
  <text x="48" y="${code.length > 2 ? 56 : 58}" font-size="${code.length > 2 ? 20 : 26}" font-weight="800" fill="#fff" text-anchor="middle">${code}</text>`,
  );

/* ------------------------------ Фонове ------------------------------ */
const noise = () =>
  svg(
    240,
    240,
    `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/></filter><rect width="240" height="240" filter="url(#n)"/>`,
  );
const gridBg = () => svg(64, 64, `<path d="M64 0H0V64" fill="none" stroke="#fff" stroke-opacity=".06"/>`);
const auroraBg = () => {
  let b = defs();
  b += `<rect width="1920" height="1080" fill="${C.bg}"/><circle cx="300" cy="200" r="520" fill="url(#glow)"/><circle cx="1600" cy="300" r="480" fill="url(#glowB)"/><circle cx="1000" cy="1000" r="520" fill="url(#glowM)"/>`;
  return svg(1920, 1080, b);
};

const fallback = () => {
  let b = defs() + background(1200, 750);
  b += `<g filter="url(#shadow)">${rect(420, 205, 360, 300, 28, C.panel2, C.border)}</g>`;
  b += `<rect x="470" y="255" width="260" height="160" rx="18" fill="url(#gPB)" opacity=".75"/><circle cx="530" cy="305" r="22" fill="#fff" opacity=".8"/><path d="M480 405 L560 330 L620 380 L660 350 L720 405 Z" fill="#fff" opacity=".6"/>`;
  b += t(600, 465, 'Изображение', 18, C.muted, 700, 'middle');
  return svg(1200, 750, b);
};

const teamPlaceholder = () => {
  let b = defs() + background(600, 600);
  b += `<circle cx="300" cy="240" r="96" fill="url(#gPB)" opacity=".85"/><path d="M130 520 a170 150 0 0 1 340 0" fill="url(#gPB)" opacity=".85"/>`;
  b += t(300, 570, 'Мястото е за снимка', 18, C.muted, 700, 'middle');
  return svg(600, 600, b);
};

const ogImage = () => {
  let b = defs() + background(1200, 630);
  b += `<g transform="translate(80 170) scale(1.45)">${wordmark()}</g>`;
  b += t(80, 360, 'Дигитални решения,', 56, C.text, 800);
  b += `<text x="80" y="428" font-size="56" font-weight="800" fill="url(#gVM)">които движат</text>`;
  b += `<text x="80" y="496" font-size="56" font-weight="800" fill="url(#gVM)">бизнеса напред</text>`;
  b += t(80, 560, 'Уебсайтове · Онлайн магазини · Бизнес софтуер · Мобилни приложения', 22, C.muted, 600);
  b += `<g transform="translate(706 150) scale(.35)">${heroDashboard().replace(/^<svg[^>]*>|<\/svg>\s*$/g, '')}</g>`;
  return svg(1200, 630, b);
};

/* ------------------------------ Запис ------------------------------ */
const files = {
  'logo/logo-mark.svg': icon(),
  'logo/logo.svg': logoFull(),
  'hero/hero-dashboard.svg': heroDashboard(),
  'projects/ecommerce-store.svg': ecommerce(),
  'projects/auto-service-system.svg': autoService(),
  'projects/booking-platform.svg': booking(),
  'projects/crm-dashboard.svg': crm(),
  'projects/mobile-app.svg': mobileApp(),
  'projects/corporate-website.svg': corporate(),
  'placeholders/project-detail.svg': projectDetail(),
  'placeholders/fallback.svg': fallback(),
  'team/team-placeholder.svg': teamPlaceholder(),
  'backgrounds/noise.svg': noise(),
  'backgrounds/grid.svg': gridBg(),
  'backgrounds/aurora.svg': auroraBg(),
  'blog/website-cost.svg': blogCover('Колко струва изработката на уебсайт', 'cost'),
  'blog/website-vs-webapp.svg': blogCover('Уебсайт или уеб приложение', 'vs'),
  'blog/project-brief.svg': blogCover('Задание за софтуерен проект', 'brief'),
  'blog/blog-default.svg': blogCover('Блог на студиото', 'brief'),
  'og/og-default.svg': ogImage(),
};
for (const k of [
  'website',
  'ecommerce',
  'custom-software',
  'web-app',
  'crm',
  'mobile',
  'automation',
  'support',
  'booking',
]) {
  files[`services/${k}.svg`] = serviceIllustration(k);
}
for (const [slug, code, g] of techs) files[`technologies/${slug}.svg`] = techIcon(code, g);
files['icons/ad-placeholder.svg'] = svg(
  728,
  90,
  `${defs()}<rect width="728" height="90" rx="12" fill="${C.panel}" stroke="${C.border}" stroke-dasharray="6 6"/>${t(364, 52, 'Рекламно място (development)', 16, C.muted, 700, 'middle')}`,
);

for (const [rel, content] of Object.entries(files)) {
  const file = path.join(out, rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}
await mkdir(favDir, { recursive: true });
await writeFile(path.join(favDir, 'favicon.svg'), icon());
console.log(`SVG: ${Object.keys(files).length + 1} файла`);

/* ------------------------------ PNG рендер ------------------------------ */
/** favicon.ico от готовите PNG файлове (формат ICO с вградени PNG). */
async function ico(sizes) {
  const images = await Promise.all(sizes.map((s) => readFile(path.join(favDir, `favicon-${s}.png`))));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  images.forEach((img, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(sizes[i], at);
    head.writeUInt8(sizes[i], at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(img.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += img.length;
  });
  return Buffer.concat([head, ...images]);
}

const pngJobs = [
  { src: path.join(out, 'og/og-default.svg'), dest: path.join(out, 'og/og-default.png'), w: 1200, h: 630 },
  {
    src: path.join(out, 'logo/logo-mark.svg'),
    dest: path.join(out, 'logo/logo-mark.png'),
    w: 512,
    h: 512,
    transparent: true,
  },
  {
    src: path.join(favDir, 'favicon.svg'),
    dest: path.join(favDir, 'favicon-32.png'),
    w: 32,
    h: 32,
    transparent: true,
  },
  {
    src: path.join(favDir, 'favicon.svg'),
    dest: path.join(favDir, 'favicon-16.png'),
    w: 16,
    h: 16,
    transparent: true,
  },
  {
    src: path.join(favDir, 'favicon.svg'),
    dest: path.join(favDir, 'favicon-48.png'),
    w: 48,
    h: 48,
    transparent: true,
  },
  {
    src: path.join(favDir, 'favicon.svg'),
    dest: path.join(favDir, 'apple-touch-icon.png'),
    w: 180,
    h: 180,
    bg: ICON.background,
  },
  {
    src: path.join(favDir, 'favicon.svg'),
    dest: path.join(favDir, 'icon-192.png'),
    w: 192,
    h: 192,
    transparent: true,
  },
  {
    src: path.join(favDir, 'favicon.svg'),
    dest: path.join(favDir, 'icon-512.png'),
    w: 512,
    h: 512,
    transparent: true,
  },
  {
    src: path.join(favDir, 'favicon.svg'),
    dest: path.join(favDir, 'icon-maskable-512.png'),
    w: 512,
    h: 512,
    bg: ICON.background,
    pad: 0.12,
  },
];

try {
  const { chromium } = await import('@playwright/test');
  const executablePath =
    process.env.CHROME_PATH || (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const job of pngJobs) {
    const markup = await readFile(job.src, 'utf8');
    const pad = job.pad ? job.w * job.pad : 0;
    await page.setViewportSize({ width: job.w, height: job.h });
    await page.setContent(
      `<html><body style="margin:0;background:${job.transparent ? 'transparent' : (job.bg ?? C.bg)};width:${job.w}px;height:${job.h}px;display:grid;place-items:center">
       <img src="data:image/svg+xml;base64,${Buffer.from(markup).toString('base64')}" style="width:${job.w - pad * 2}px;height:${job.h - pad * 2}px"></body></html>`,
    );
    await page.waitForLoadState('load');
    await page.screenshot({
      path: job.dest,
      omitBackground: Boolean(job.transparent),
      clip: { x: 0, y: 0, width: job.w, height: job.h },
    });
  }
  await browser.close();
  await writeFile(path.join(root, 'client/public/favicon.ico'), await ico([16, 32, 48]));
  console.log(`PNG: ${pngJobs.length} файла`);
} catch (err) {
  console.warn(
    `PNG рендерът е пропуснат (${err.message}). Инсталирайте браузър: npx playwright install chromium`,
  );
}

await writeFile(
  path.join(favDir, 'site.webmanifest'),
  JSON.stringify(
    {
      name: 'Quiet Logic',
      short_name: 'Quiet Logic',
      lang: 'bg',
      start_url: '/',
      display: 'standalone',
      background_color: C.bg,
      theme_color: C.bg,
      icons: [
        { src: '/favicon/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/favicon/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/favicon/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  ) + '\n',
);
