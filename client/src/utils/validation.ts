import { z } from 'zod';
import { BUDGETS, PROJECT_TYPES, TIMELINES } from '@/config/site';

z.config(z.locales.bg());

const oneOf = (list: readonly { value: string }[], allowEmpty: boolean, message: string) =>
  z.string().refine((v) => (allowEmpty && v === '') || list.some((i) => i.value === v), message);

/** Frontend валидация на формата за запитване — огледална на сървърната (server/src/validators/quote.validator.ts). */
/** Лимит на описанието в запитването — същият като в сървъра (quote.validator.ts). */
export const MESSAGE_MAX = 5000;

export const quoteFormSchema = z.object({
  name: z.string().trim().min(2, 'Моля, въведете име (поне 2 символа).').max(120, 'Името е твърде дълго.'),
  email: z
    .string()
    .trim()
    .min(1, 'Моля, въведете имейл.')
    .pipe(z.email('Невалиден имейл адрес.'))
    .pipe(z.string().max(254)),
  phone: z
    .string()
    .trim()
    .max(40, 'Номерът е твърде дълъг.')
    .refine((v) => v === '' || /^[+\d][\d\s()./-]{5,}$/.test(v), 'Невалиден телефонен номер.'),
  company: z.string().trim().max(160, 'Максимум 160 символа.'),
  projectType: oneOf(PROJECT_TYPES, false, 'Изберете вид проект.'),
  budget: oneOf(BUDGETS, true, 'Невалиден бюджет.'),
  timeline: oneOf(TIMELINES, true, 'Невалиден срок.'),
  message: z
    .string()
    .trim()
    .min(20, 'Описанието трябва да е поне 20 символа.')
    .max(MESSAGE_MAX, `Максимум ${MESSAGE_MAX} символа.`),
  consent: z.boolean().refine((v) => v, 'Необходимо е съгласие с политиката за поверителност.'),
  website: z.string().max(200),
});

export type QuoteFormValues = z.infer<typeof quoteFormSchema>;

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Въведете имейл.').pipe(z.email('Невалиден имейл.')),
  password: z.string().min(1, 'Въведете парола.'),
});

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Въведете текущата парола.'),
    newPassword: z
      .string()
      .min(12, 'Поне 12 символа.')
      .refine(
        (p) => /[a-zа-я]/.test(p) && /[A-ZА-Я]/.test(p) && /\d/.test(p),
        'Нужни са малки и главни букви и цифра.',
      ),
    confirm: z.string(),
  })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'Паролите не съвпадат.' });
