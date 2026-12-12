import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email('Невалиден имейл.').trim().toLowerCase().max(254),
  password: z.string().min(1, 'Въведете парола.').max(256),
});

/** Политика за пароли: поне 12 символа, малки и главни букви, цифра. */
export const strongPassword = z
  .string()
  .min(12, 'Паролата трябва да е поне 12 символа.')
  .max(256)
  .refine(
    (p) => /[a-zа-я]/.test(p) && /[A-ZА-Я]/.test(p) && /\d/.test(p),
    'Паролата трябва да съдържа малки и главни букви и цифра.',
  );

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(256),
    newPassword: strongPassword,
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: 'Новата парола трябва да е различна от текущата.',
    path: ['newPassword'],
  });
