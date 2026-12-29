import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/misc';
import { SERVICE_ICON_OPTIONS } from '@/components/ui/Icon';
import { formatDateShort } from '@/utils/format';

export type FieldType =
  | 'text'
  | 'textarea'
  | 'markdown'
  | 'slug'
  | 'list'
  | 'image'
  | 'images'
  | 'select'
  | 'category'
  | 'boolean'
  | 'number'
  | 'faq'
  | 'url';

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  hint?: string;
  max?: number;
  options?: { value: string; label: string }[];
  categoryType?: 'project' | 'blog';
  /** Поле, от което се генерира slug автоматично. */
  source?: string;
  full?: boolean;
  /** Превключвател до поле с надпис отгоре — изравнява се със самото поле. */
  besideField?: boolean;
  group?: string;
}

type Doc = Record<string, unknown>;

export interface ResourceConfig {
  key: string;
  title: string;
  singular: string;
  description: string;
  fields: FieldDef[];
  defaults: Doc;
  columns: { label: string; render: (d: Doc) => ReactNode; className?: string }[];
  primary: (d: Doc) => string;
  publicUrl?: (d: Doc) => string | undefined;
}

const seoFields: FieldDef[] = [
  {
    name: 'seo.title',
    label: 'SEO заглавие',
    type: 'text',
    max: 70,
    hint: 'До 70 символа. Ако е празно — използва се заглавието.',
    group: 'SEO',
  },
  {
    name: 'seo.description',
    label: 'SEO описание',
    type: 'textarea',
    max: 170,
    hint: 'До 170 символа.',
    group: 'SEO',
    full: true,
  },
  {
    name: 'seo.ogImage',
    label: 'Open Graph изображение',
    type: 'image',
    hint: 'Локален път, напр. /images/og/moe-izobrazhenie.png',
    group: 'SEO',
  },
  { name: 'seo.noindex', label: 'Скрий от търсачките (noindex)', type: 'boolean', group: 'SEO' },
];

const published = (d: Doc) =>
  d.isPublished ? <Badge tone="green">Публикувано</Badge> : <Badge tone="gray">Чернова</Badge>;
const catName = (d: Doc) => (d.category as { name?: string } | null)?.name ?? '—';

export const RESOURCES: Record<string, ResourceConfig> = {
  services: {
    key: 'services',
    title: 'Услуги',
    singular: 'услуга',
    description: 'Услугите се показват на началната страница, в менюто и като отделни landing страници.',
    primary: (d) => String(d.title ?? ''),
    publicUrl: (d) => (d.isPublished ? `/services/${String(d.slug)}` : undefined),
    defaults: {
      title: '',
      slug: '',
      shortDescription: '',
      description: '',
      icon: 'code',
      image: '',
      features: [],
      deliverables: [],
      technologies: [],
      faq: [],
      seo: {},
      order: 0,
      isPublished: true,
    },
    columns: [
      { label: 'Ред', render: (d) => String(d.order ?? 0), className: 'w-16 tabular-nums' },
      { label: 'Статус', render: published },
      { label: 'Обновено', render: (d) => formatDateShort(d.updatedAt as string) },
    ],
    fields: [
      { name: 'title', label: 'Заглавие', type: 'text', required: true, max: 120 },
      {
        name: 'slug',
        label: 'Адрес (slug)',
        type: 'slug',
        required: true,
        source: 'title',
        hint: 'Използва се в URL: /services/адрес',
      },
      {
        name: 'shortDescription',
        label: 'Кратко описание',
        type: 'textarea',
        required: true,
        max: 300,
        full: true,
      },
      {
        name: 'description',
        label: 'Пълно описание (Markdown)',
        type: 'markdown',
        full: true,
        hint: 'Поддържа ## заглавия, списъци, **удебелен текст** и връзки.',
      },
      { name: 'icon', label: 'Икона', type: 'select', options: SERVICE_ICON_OPTIONS },
      { name: 'image', label: 'Изображение', type: 'image', hint: '/images/services/...' },
      { name: 'features', label: 'Какво включва', type: 'list', full: true },
      { name: 'deliverables', label: 'Какво получава клиентът', type: 'list', full: true },
      { name: 'technologies', label: 'Технологии', type: 'list', full: true },
      { name: 'faq', label: 'Въпроси за услугата', type: 'faq', full: true },
      { name: 'order', label: 'Подредба', type: 'number' },
      { name: 'isPublished', label: 'Публикувана', type: 'boolean', besideField: true },
      ...seoFields,
    ],
  },
  projects: {
    key: 'projects',
    title: 'Проекти',
    singular: 'проект',
    description: 'Портфолио. Маркирайте примерните проекти като „Примерен“, докато ги замените с реални.',
    primary: (d) => String(d.title ?? ''),
    publicUrl: (d) => (d.isPublished ? `/projects/${String(d.slug)}` : undefined),
    defaults: {
      title: '',
      slug: '',
      category: '',
      summary: '',
      description: '',
      challenge: '',
      solution: '',
      technologies: [],
      image: '',
      gallery: [],
      liveUrl: '',
      isPlaceholder: false,
      featured: false,
      seo: {},
      order: 0,
      isPublished: true,
    },
    columns: [
      { label: 'Категория', render: catName },
      {
        label: 'Тип',
        render: (d) =>
          d.isPlaceholder ? <Badge tone="gray">Примерен</Badge> : <Badge tone="violet">Реален</Badge>,
      },
      { label: 'Статус', render: published },
    ],
    fields: [
      { name: 'title', label: 'Заглавие', type: 'text', required: true, max: 140 },
      { name: 'slug', label: 'Адрес (slug)', type: 'slug', required: true, source: 'title' },
      { name: 'category', label: 'Категория', type: 'category', categoryType: 'project' },
      { name: 'image', label: 'Основно изображение', type: 'image', hint: '/images/projects/...' },
      { name: 'summary', label: 'Кратко описание', type: 'textarea', required: true, max: 400, full: true },
      { name: 'challenge', label: 'Предизвикателство', type: 'textarea', full: true },
      { name: 'solution', label: 'Решение', type: 'textarea', full: true },
      { name: 'description', label: 'Подробно описание (Markdown)', type: 'markdown', full: true },
      { name: 'technologies', label: 'Технологии', type: 'list', full: true },
      { name: 'gallery', label: 'Галерия', type: 'images', full: true },
      { name: 'liveUrl', label: 'Линк към проекта', type: 'url' },
      { name: 'order', label: 'Подредба', type: 'number' },
      { name: 'isPlaceholder', label: 'Примерен проект (показва етикет)', type: 'boolean' },
      { name: 'featured', label: 'Показвай на началната страница', type: 'boolean' },
      { name: 'isPublished', label: 'Публикуван', type: 'boolean' },
      ...seoFields,
    ],
  },
  blog: {
    key: 'blog',
    title: 'Блог',
    singular: 'статия',
    description:
      'Статиите са важна част от SEO стратегията. Пишете полезно съдържание за реалните въпроси на клиентите.',
    primary: (d) => String(d.title ?? ''),
    publicUrl: (d) => (d.isPublished ? `/blog/${String(d.slug)}` : undefined),
    defaults: {
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      coverImage: '',
      category: '',
      tags: [],
      authorName: '',
      isPublished: false,
      seo: {},
    },
    columns: [
      { label: 'Категория', render: catName },
      { label: 'Статус', render: published },
      { label: 'Публикувана', render: (d) => formatDateShort(d.publishedAt as string) },
    ],
    fields: [
      { name: 'title', label: 'Заглавие', type: 'text', required: true, max: 160, full: true },
      { name: 'slug', label: 'Адрес (slug)', type: 'slug', required: true, source: 'title' },
      { name: 'category', label: 'Категория', type: 'category', categoryType: 'blog' },
      { name: 'excerpt', label: 'Кратко резюме', type: 'textarea', required: true, max: 400, full: true },
      { name: 'content', label: 'Съдържание (Markdown)', type: 'markdown', required: true, full: true },
      { name: 'coverImage', label: 'Корица', type: 'image', hint: '/images/blog/...' },
      { name: 'authorName', label: 'Автор', type: 'text' },
      { name: 'tags', label: 'Етикети', type: 'list', full: true },
      { name: 'isPublished', label: 'Публикувана', type: 'boolean' },
      ...seoFields,
    ],
  },
  categories: {
    key: 'categories',
    title: 'Категории',
    singular: 'категория',
    description: 'Категории за проекти и за блог статии.',
    primary: (d) => String(d.name ?? ''),
    defaults: { name: '', slug: '', type: 'project', description: '', order: 0 },
    columns: [
      {
        label: 'Тип',
        render: (d) =>
          d.type === 'blog' ? <Badge tone="blue">Блог</Badge> : <Badge tone="violet">Проекти</Badge>,
      },
      { label: 'Ред', render: (d) => String(d.order ?? 0) },
    ],
    fields: [
      { name: 'name', label: 'Име', type: 'text', required: true, max: 80 },
      { name: 'slug', label: 'Адрес (slug)', type: 'slug', required: true, source: 'name' },
      {
        name: 'type',
        label: 'Тип',
        type: 'select',
        options: [
          { value: 'project', label: 'Проекти' },
          { value: 'blog', label: 'Блог' },
        ],
      },
      { name: 'order', label: 'Подредба', type: 'number' },
      { name: 'description', label: 'Описание', type: 'textarea', max: 300, full: true },
    ],
  },
  faq: {
    key: 'faq',
    title: 'Често задавани въпроси',
    singular: 'въпрос',
    description: 'Показват се на началната страница и в страницата „Процес“.',
    primary: (d) => String(d.question ?? ''),
    defaults: { question: '', answer: '', order: 0, isPublished: true },
    columns: [
      { label: 'Ред', render: (d) => String(d.order ?? 0), className: 'w-16 tabular-nums' },
      { label: 'Статус', render: published },
    ],
    fields: [
      { name: 'question', label: 'Въпрос', type: 'text', required: true, max: 300, full: true },
      { name: 'answer', label: 'Отговор', type: 'textarea', required: true, max: 3000, full: true },
      { name: 'order', label: 'Подредба', type: 'number' },
      { name: 'isPublished', label: 'Публикуван', type: 'boolean', besideField: true },
    ],
  },
};

/* ------------------------- Помощни за пътища ------------------------- */
export function getPath(obj: Doc, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Doc)[k] : undefined), obj);
}

export function setPath(obj: Doc, path: string, value: unknown): Doc {
  const [head, ...rest] = path.split('.') as [string, ...string[]];
  if (!rest.length) return { ...obj, [head]: value };
  const child = (obj[head] && typeof obj[head] === 'object' ? obj[head] : {}) as Doc;
  return { ...obj, [head]: setPath(child, rest.join('.'), value) };
}

/** Подготвя документ от сървъра за формата (категория → id, празни полета). */
export function toFormValues(cfg: ResourceConfig, doc: Doc | undefined): Doc {
  let v: Doc = structuredClone(cfg.defaults);
  if (!doc) return v;
  for (const f of cfg.fields) {
    let val = getPath(doc, f.name);
    if (f.type === 'category')
      val = (val as { _id?: string } | null)?._id ?? (typeof val === 'string' ? val : '');
    if (val !== undefined && val !== null) v = setPath(v, f.name, val);
  }
  return v;
}

/** Само полетата от конфигурацията се изпращат към API (без _id, timestamps и др.). */
export function toPayload(cfg: ResourceConfig, values: Doc): Doc {
  let out: Doc = {};
  for (const f of cfg.fields) {
    let val = getPath(values, f.name);
    if (f.type === 'number') val = Number(val) || 0;
    if (f.type === 'list' || f.type === 'images')
      val = ((val as string[]) ?? []).map((s) => s.trim()).filter(Boolean);
    if (f.type === 'faq')
      val = ((val as { question: string; answer: string }[]) ?? []).filter(
        (x) => x.question.trim() && x.answer.trim(),
      );
    if (f.type === 'boolean') val = Boolean(val);
    if (typeof val === 'string') val = val.trim();
    if (f.name.startsWith('seo.') && val === '') continue;
    out = setPath(out, f.name, val ?? (f.type === 'boolean' ? false : ''));
  }
  return out;
}
