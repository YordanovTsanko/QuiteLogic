import { z } from 'zod';
import { SLUG_PATTERN } from '../utils/slugify.js';

export const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Невалиден идентификатор.');
export const idParams = z.object({ id: objectId });
export const slugParams = z.object({ slug: z.string().max(90).regex(SLUG_PATTERN, 'Невалиден адрес.') });

export const slug = z
  .string()
  .trim()
  .min(2, 'Адресът (slug) е твърде кратък.')
  .max(90)
  .regex(SLUG_PATTERN, 'Slug може да съдържа само малки латински букви, цифри и тирета.');

/** Път към локално изображение (/images/...) или празно. Външни URL адреси не се допускат. */
export const localImagePath = z
  .string()
  .trim()
  .max(300)
  .regex(
    /^\/images\/[A-Za-z0-9/_\-.]+\.(svg|png|jpe?g|webp|avif)$/,
    'Използвайте локален път, напр. /images/projects/proekt.webp',
  )
  .refine((p) => !p.includes('..'), 'Невалиден път.');

export const optionalLocalImage = z.union([localImagePath, z.literal('')]).optional();

export const httpsUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Невалиден URL адрес.');

export const optionalUrl = z.union([httpsUrl, z.literal('')]).optional();

/** Обикновен текст без HTML тагове (React escape-ва при визуализация; това е допълнителна защита). */
export const plain = (max: number, min = 0, minMessage?: string) =>
  z
    .string()
    .trim()
    .min(min, minMessage ?? (min > 0 ? `Минимум ${min} символа.` : undefined))
    .max(max, `Максимум ${max} символа.`)
    .refine(
      (v) => !/<\s*\/?\s*(script|iframe|object|embed|style|svg|img|link|meta)\b/i.test(v),
      'Текстът съдържа непозволени HTML тагове.',
    );

export const stringList = (maxItems: number, maxLen: number) =>
  z
    .array(plain(maxLen).pipe(z.string().min(1)))
    .max(maxItems)
    .default([]);

export const seoInput = z
  .object({
    title: plain(70).optional(),
    description: plain(170).optional(),
    ogImage: optionalLocalImage,
    noindex: z.boolean().optional(),
  })
  .default({});

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
