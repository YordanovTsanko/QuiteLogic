import { z } from 'zod';
import { BUDGETS, PROJECT_TYPES, QUOTE_STATUSES, TIMELINES } from '../models/Quote.js';
import { objectId, paginationQuery, plain } from './common.js';

const phone = z
  .string()
  .trim()
  .max(40)
  .regex(/^[+\d][\d\s()./-]{5,}$/, 'Невалиден телефонен номер.');

export const createQuoteSchema = z.object({
  name: plain(120, 2, 'Моля, въведете име (поне 2 символа).'),
  email: z.email('Невалиден имейл адрес.').trim().max(254),
  phone: z.union([phone, z.literal('')]).optional(),
  company: z.union([plain(160), z.literal('')]).optional(),
  projectType: z.enum(PROJECT_TYPES, 'Изберете вид проект.'),
  budget: z.union([z.enum(BUDGETS), z.literal('')]).optional(),
  timeline: z.union([z.enum(TIMELINES), z.literal('')]).optional(),
  message: plain(5000, 20, 'Описанието трябва да е поне 20 символа.'),
  consent: z.literal(true, 'Необходимо е съгласие с политиката за поверителност.'),
  // Honeypot — истинските потребители не виждат и не попълват това поле.
  website: z.string().max(200).optional(),
  captchaToken: z.string().max(4096).optional(),
  // Време за попълване в милисекунди — твърде бързите изпращания са ботове.
  elapsedMs: z.number().int().min(0).max(86_400_000).optional(),
  source: z
    .object({
      landingPath: z.string().max(300).optional(),
      referrer: z.string().max(500).optional(),
      utmSource: z.string().max(100).optional(),
      utmMedium: z.string().max(100).optional(),
      utmCampaign: z.string().max(150).optional(),
    })
    .optional(),
});
export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;

export const listQuotesQuery = paginationQuery.extend({
  status: z.union([z.enum(QUOTE_STATUSES), z.literal('all'), z.literal('active')]).default('active'),
  unread: z.enum(['true', 'false']).optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'oldest', 'name', 'status']).default('newest'),
  projectType: z.enum(PROJECT_TYPES).optional(),
});

export const updateQuoteSchema = z
  .object({
    status: z.enum(QUOTE_STATUSES).optional(),
    isRead: z.boolean().optional(),
  })
  .refine((v) => v.status !== undefined || v.isRead !== undefined, 'Няма промени.');

export const addNoteSchema = z.object({ text: plain(4000, 1) });

export const exportQuotesQuery = z.object({
  status: z.union([z.enum(QUOTE_STATUSES), z.literal('all'), z.literal('active')]).default('all'),
});

export const bulkIdsSchema = z.object({ ids: z.array(objectId).min(1).max(200) });
