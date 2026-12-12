import { z } from 'zod';
import { AD_PLACEMENTS } from '../models/SiteSettings.js';
import {
  localImagePath,
  objectId,
  optionalLocalImage,
  optionalUrl,
  plain,
  seoInput,
  slug,
  stringList,
} from './common.js';

/** Икони, които frontend може да визуализира (lucide). */
export const SERVICE_ICONS = [
  'globe',
  'shopping-cart',
  'code',
  'app-window',
  'layout-dashboard',
  'calendar-check',
  'smartphone',
  'workflow',
  'life-buoy',
  'plug',
  'server',
  'shield-check',
] as const;

const markdown = (max: number) => z.string().max(max).default('');

export const serviceInput = z.object({
  slug,
  title: plain(120, 2),
  shortDescription: plain(300, 10),
  description: markdown(20000),
  icon: z.enum(SERVICE_ICONS).default('code'),
  image: optionalLocalImage,
  features: stringList(20, 200),
  deliverables: stringList(20, 200),
  technologies: stringList(30, 60),
  faq: z
    .array(z.object({ question: plain(300, 3), answer: plain(2000, 3) }))
    .max(15)
    .default([]),
  seo: seoInput,
  order: z.coerce.number().int().min(0).max(9999).default(0),
  isPublished: z.boolean().default(true),
});

export const projectInput = z.object({
  slug,
  title: plain(140, 2),
  category: z.union([objectId, z.literal(''), z.null()]).optional(),
  summary: plain(400, 10),
  description: markdown(20000),
  challenge: markdown(5000),
  solution: markdown(5000),
  technologies: stringList(30, 60),
  image: optionalLocalImage,
  gallery: z.array(localImagePath).max(20).default([]),
  liveUrl: optionalUrl,
  isPlaceholder: z.boolean().default(false),
  featured: z.boolean().default(false),
  seo: seoInput,
  order: z.coerce.number().int().min(0).max(9999).default(0),
  isPublished: z.boolean().default(true),
});

export const blogPostInput = z.object({
  slug,
  title: plain(160, 3),
  excerpt: plain(400, 10),
  content: z.string().min(20, 'Съдържанието е твърде кратко.').max(100000),
  coverImage: optionalLocalImage,
  category: z.union([objectId, z.literal(''), z.null()]).optional(),
  tags: stringList(15, 40),
  authorName: z.union([plain(120), z.literal('')]).optional(),
  isPublished: z.boolean().default(false),
  seo: seoInput,
});

export const categoryInput = z.object({
  name: plain(80, 2),
  slug,
  type: z.enum(['project', 'blog']),
  description: z.union([plain(300), z.literal('')]).optional(),
  order: z.coerce.number().int().min(0).max(9999).default(0),
});

export const faqInput = z.object({
  question: plain(300, 5),
  answer: plain(3000, 5),
  order: z.coerce.number().int().min(0).max(9999).default(0),
  isPublished: z.boolean().default(true),
});

const optText = (max: number) => z.union([plain(max), z.literal('')]).optional();
const trackingId = (re: RegExp, msg: string) =>
  z.union([z.string().trim().regex(re, msg), z.literal('')]).optional();

export const settingsInput = z.object({
  company: z
    .object({
      name: optText(120),
      legalName: optText(160),
      eik: z
        .union([
          z
            .string()
            .trim()
            .regex(/^\d{9}(\d{4})?$/, 'ЕИК трябва да е 9 или 13 цифри.'),
          z.literal(''),
        ])
        .optional(),
      vatNumber: z
        .union([
          z
            .string()
            .trim()
            .regex(/^BG\d{9,10}$/i, 'ДДС номерът е във формат BG123456789.'),
          z.literal(''),
        ])
        .optional(),
      address: optText(200),
      city: optText(80),
      country: optText(80),
      email: z.union([z.email('Невалиден имейл.'), z.literal('')]).optional(),
      phone: optText(40),
      workingHours: optText(120),
      description: optText(400),
    })
    .partial()
    .optional(),
  social: z
    .object({ facebook: optionalUrl, instagram: optionalUrl, linkedin: optionalUrl, youtube: optionalUrl })
    .partial()
    .optional(),
  seo: z
    .object({
      defaultTitle: optText(70),
      titleSuffix: optText(40),
      defaultDescription: optText(170),
      defaultOgImage: optionalLocalImage,
      pages: z
        .record(
          z.string().regex(/^\/[a-z0-9\-/]*$/),
          z.object({ title: optText(70), description: optText(170), ogImage: optionalLocalImage }),
        )
        .optional(),
    })
    .partial()
    .optional(),
  integrations: z
    .object({
      googleAnalyticsId: trackingId(/^G-[A-Z0-9]{4,15}$/, 'Формат: G-XXXXXXX'),
      googleTagManagerId: trackingId(/^GTM-[A-Z0-9]{4,10}$/, 'Формат: GTM-XXXXXX'),
      googleAdsId: trackingId(/^AW-\d{6,14}$/, 'Формат: AW-123456789'),
      googleAdsConversionLabel: trackingId(/^[A-Za-z0-9_-]{4,40}$/, 'Невалиден conversion label.'),
      metaPixelId: trackingId(/^\d{8,20}$/, 'Meta Pixel ID съдържа само цифри.'),
      googleSiteVerification: trackingId(/^[A-Za-z0-9_-]{10,100}$/, 'Невалиден код.'),
      bingSiteVerification: trackingId(/^[A-Za-z0-9]{10,64}$/, 'Невалиден код.'),
    })
    .partial()
    .optional(),
  ads: z
    .object({
      enabled: z.boolean().optional(),
      adsenseClientId: trackingId(/^ca-pub-\d{10,20}$/, 'Формат: ca-pub-1234567890123456'),
      slots: z
        .array(
          z.object({
            key: z
              .string()
              .trim()
              .regex(/^[a-z0-9_-]{2,60}$/, 'Ключ: малки латински букви, цифри, _ и -'),
            placement: z.enum(AD_PLACEMENTS),
            provider: z.enum(['adsense', 'custom', 'partner']),
            enabled: z.boolean().default(false),
            adsenseSlotId: z.union([z.string().regex(/^\d{6,20}$/), z.literal('')]).optional(),
            imageUrl: z.union([localImagePath, z.literal('')]).optional(),
            linkUrl: optionalUrl,
            alt: optText(160),
            label: optText(60),
          }),
        )
        .max(20)
        .optional(),
    })
    .partial()
    .optional(),
});
export type SettingsInput = z.infer<typeof settingsInput>;
