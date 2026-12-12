import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { useToast } from '@/components/ui/Toast';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { AdminPageHeader } from '@/layouts/AdminLayout';
import { adminApi } from '@/services/admin';
import { ApiError } from '@/services/api';
import { passwordSchema } from '@/utils/validation';

type Values = z.infer<typeof passwordSchema>;

export default function AccountPage() {
  const { admin } = useAdminAuth();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirm: '' },
  });

  const onSubmit = handleSubmit(async (v) => {
    try {
      const r = await adminApi.changePassword(v.currentPassword, v.newPassword);
      reset();
      toast.success(
        'Паролата е сменена',
        r.revokedSessions ? `Прекратени други сесии: ${r.revokedSessions}` : undefined,
      );
    } catch (e) {
      if (e instanceof ApiError && e.fields) {
        for (const [k, m] of Object.entries(e.fields))
          if (k === 'currentPassword' || k === 'newPassword') setError(k, { message: m });
      }
      toast.error('Паролата не е сменена', e instanceof ApiError ? e.message : undefined);
    }
  });

  return (
    <>
      <AdminPageHeader title="Профил" description={`${admin?.name ?? ''} · ${admin?.email ?? ''}`} />
      <form
        onSubmit={onSubmit}
        noValidate
        className="max-w-lg space-y-5 rounded-2xl border border-white/[0.07] bg-ink-800/60 p-5 sm:p-7"
      >
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <KeyRound className="size-5 text-brand" aria-hidden /> Смяна на парола
        </h2>
        <Input
          label="Текуща парола"
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
        <Input
          label="Нова парола"
          type="password"
          autoComplete="new-password"
          hint="Поне 12 символа, малки и главни букви и цифра."
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <Input
          label="Повторете новата парола"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <Button type="submit" loading={isSubmitting}>
          Смени паролата
        </Button>
        <p className="text-xs text-fg-dim">
          След смяната всички други активни сесии се прекратяват автоматично.
        </p>
      </form>
    </>
  );
}
