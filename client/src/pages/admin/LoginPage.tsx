import { zodResolver } from '@hookform/resolvers/zod';
import { LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router';
import type { z } from 'zod';
import { Backdrop } from '@/components/effects/Backdrop';
import { LogoMark } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { PageSpinner } from '@/components/ui/Spinner';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { ApiError } from '@/services/api';
import { loginSchema } from '@/utils/validation';

type Values = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { admin, loading, login } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  if (loading) return <PageSpinner />;
  if (admin) return <Navigate to="/admin" replace />;

  const onSubmit = handleSubmit(async (v) => {
    setError(undefined);
    try {
      await login(v.email, v.password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith('/admin') && from !== '/admin/login' ? from : '/admin', {
        replace: true,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Входът не е успешен.');
    }
  });

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <Backdrop variant="hero" />
      <div className="relative w-full max-w-md">
        <div className="glass rounded-[2rem] bg-ink-800/80 p-7 shadow-[0_40px_120px_-30px_rgba(0,0,0,.9)] sm:p-10">
          <div className="flex items-center gap-3">
            <LogoMark className="size-11" />
            <div>
              <h1 className="text-2xl font-extrabold">Вход в администрацията</h1>
              <p className="text-sm text-fg-muted">Само за оторизирани потребители</p>
            </div>
          </div>
          <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5" data-testid="login-form">
            <Input
              label="Имейл"
              type="email"
              autoComplete="username"
              required
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Парола"
              type="password"
              autoComplete="current-password"
              required
              error={errors.password?.message}
              {...register('password')}
            />
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-fg"
              >
                {error}
              </p>
            )}
            <Button
              type="submit"
              size="lg"
              className="w-full"
              loading={isSubmitting}
              iconLeft={<LockKeyhole className="size-4" />}
            >
              Вход
            </Button>
          </form>
        </div>
        <p className="mt-6 text-center text-xs text-fg-dim">
          Защитено с ограничение на опитите и криптирани сесии.
        </p>
      </div>
    </main>
  );
}
