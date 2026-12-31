/** Дата на последната редакция — сменете я при промяна на текстовете. */
export const UPDATED = '31.12.2026';

export const list = (...items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
export const p = (...items) => items.map((i) => `<p>${i}</p>`).join('');
export const table = (head, rows, widths = []) =>
  `<table><thead><tr>${head
    .map((h, i) => `<th scope="col"${widths[i] ? ` style="width:${widths[i]}"` : ''}>${h}</th>`)
    .join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;

/** „на имейл … или на телефон …“; без данни насочва към формата на сайта. */
export function contact(c) {
  const ways = [c.email && `на имейл ${c.email}`, c.phone && `на телефон ${c.phone}`].filter(Boolean);
  return ways.length ? ways.join(' или ') : 'чрез формата за контакт на сайта';
}

/** Данните на фирмата; празните полета не се показват. */
export const companyList = (c) =>
  list(
    ...[
      ['Наименование', c.name],
      ['ЕИК', c.eik],
      ['ДДС номер', c.vat],
      ['Седалище и адрес на управление', c.address],
      ['Имейл', c.email],
      ['Телефон', c.phone],
      ['Уебсайт', c.site],
    ]
      .filter(([, v]) => v)
      .map(([k, v]) => `<strong>${k}:</strong> ${v}`),
  );
