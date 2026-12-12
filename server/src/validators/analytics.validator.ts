import { z } from 'zod';
import { ANALYTICS_EVENTS } from '../models/AnalyticsEvent.js';

const path = z
  .string()
  .max(300)
  .regex(/^\/[A-Za-z0-9\-._~/%]*$/, 'Невалиден път.')
  .refine((p) => !p.startsWith('/admin') && !p.startsWith('/api'), 'Пътят не се проследява.');

const visitorId = z
  .string()
  .regex(/^[a-zA-Z0-9-]{16,64}$/)
  .optional();
const utm = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .regex(/^[\p{L}\p{N}_\-.+ ]*$/u)
    .optional();

export const pageViewSchema = z.object({
  path,
  pageType: z
    .enum(['home', 'service', 'project', 'blog', 'page', 'contact', 'legal', 'other'])
    .default('page'),
  refSlug: z
    .string()
    .max(120)
    .regex(/^[a-z0-9-]*$/)
    .optional(),
  isEntry: z.boolean().default(false),
  referrer: z.string().max(500).optional(),
  utmSource: utm(100),
  utmMedium: utm(100),
  utmCampaign: utm(150),
  visitorId,
});

export const eventSchema = z.object({
  name: z.enum(ANALYTICS_EVENTS),
  label: z.string().trim().max(120).optional(),
  path: path.optional(),
  visitorId,
});

export const reportQuery = z.object({
  days: z.coerce
    .number()
    .int()
    .refine((d) => [7, 30, 90, 365].includes(d), 'Невалиден период.')
    .default(30),
});
