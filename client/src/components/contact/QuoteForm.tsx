import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { PhoneCall, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { useSiteSettings } from '@/app/providers';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { Checkbox, Input, Textarea } from '@/components/ui/Field';
import { BUDGETS, PROJECT_TYPES, TIMELINES } from '@/config/site';
import { landing } from '@/services/analytics';
import { ApiError } from '@/services/api';
import { trackConversion } from '@/services/integrations';
import { submitQuote } from '@/services/public';
import { MESSAGE_MAX, quoteFormSchema, type QuoteFormValues } from '@/utils/validation';
import { Captcha } from './Captcha';

const defaults: QuoteFormValues = {
  name: '',
  email: '',
  phone: '',
  company: '',
  projectType: '',
  budget: '',
  timeline: '',
  message: '',
  consent: false,
  website: '',
};

const NEXT_STEPS = [
  {
    title: 'Получаваме запитването',
    text: 'Преглеждаме описанието, вида на проекта, бюджета и сроковете.',
  },
  {
    title: 'Свързваме се с вас',
    text: 'По телефон или имейл в рамките на работния ден, за да уточним детайлите.',
  },
  {
    title: 'Предлагаме решение',
    text: 'Получавате конкретни следващи стъпки и оферта с ясно описани етапи.',
  },
];

/**
 * Форма за запитване: frontend валидация (Zod), custom dropdown-и, honeypot, мярка за време
 * за попълване, CAPTCHA по избор, loading/success/error състояния. Бекендът валидира отново.
 */
export function QuoteForm({ defaultProjectType }: { defaultProjectType?: string }) {
  const settings = useSiteSettings();
  const navigate = useNavigate();
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  const [captchaToken, setCaptchaToken] = useState<string>();
  const [captchaReset, setCaptchaReset] = useState(0);
  const onToken = useCallback((t: string | undefined) => setCaptchaToken(t), []);
  const captcha = settings?.captcha;
  const captchaOn = Boolean(captcha?.enabled && captcha.siteKey);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<QuoteFormValues>({
    resolver: zodResolver(quoteFormSchema),
    defaultValues: {
      ...defaults,
      projectType: PROJECT_TYPES.some((p) => p.value === defaultProjectType)
        ? (defaultProjectType ?? '')
        : '',
    },
    mode: 'onTouched',
  });

  const message = useWatch({ control, name: 'message' });

  const mutation = useMutation({
    mutationFn: (v: QuoteFormValues) =>
      submitQuote({
        name: v.name,
        email: v.email,
        phone: v.phone || undefined,
        company: v.company || undefined,
        projectType: v.projectType,
        budget: v.budget || undefined,
        timeline: v.timeline || undefined,
        message: v.message,
        consent: true,
        website: v.website,
        captchaToken,
        elapsedMs: Date.now() - startedAt.current,
        source: {
          landingPath: landing.path,
          referrer: landing.referrer || undefined,
          utmSource: landing.utmSource,
          utmMedium: landing.utmMedium,
          utmCampaign: landing.utmCampaign,
        },
      }),
    onSuccess: () => {
      trackConversion(settings);
      navigate('/request-success', { state: { submitted: true } });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.fields) {
        for (const [field, msg] of Object.entries(err.fields)) {
          if (field in defaults) setError(field as keyof QuoteFormValues, { message: msg });
        }
      }
      if (captchaOn) setCaptchaReset((n) => n + 1);
    },
  });

  const onSubmit = handleSubmit((v) => {
    if (captchaOn && !captchaToken) {
      setError('root', { message: 'Моля, потвърдете, че не сте робот.' });
      return;
    }
    mutation.mutate(v);
  });

  const serverError = mutation.error instanceof Error ? mutation.error.message : undefined;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-5"
      aria-describedby="form-status"
      data-testid="quote-form"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Име" required autoComplete="name" error={errors.name?.message} {...register('name')} />
        <Input
          label="Имейл"
          required
          type="email"
          autoComplete="email"
          inputMode="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Телефон"
          optional
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <Input
          label="Фирма"
          optional
          autoComplete="organization"
          error={errors.company?.message}
          {...register('company')}
        />
      </div>

      <Controller
        control={control}
        name="projectType"
        render={({ field }) => (
          <div>
            <Dropdown
              id="projectType"
              label="Вид проект *"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              options={PROJECT_TYPES}
              placeholder="Изберете вид проект"
              invalid={Boolean(errors.projectType)}
              describedBy={errors.projectType ? 'projectType-error' : undefined}
            />
            {errors.projectType && (
              <p id="projectType-error" role="alert" className="mt-1.5 text-sm font-medium text-danger">
                {errors.projectType.message}
              </p>
            )}
          </div>
        )}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Controller
          control={control}
          name="budget"
          render={({ field }) => (
            <Dropdown
              id="budget"
              label="Приблизителен бюджет (незадължително)"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              options={BUDGETS}
              placeholder="Изберете диапазон"
            />
          )}
        />
        <Controller
          control={control}
          name="timeline"
          render={({ field }) => (
            <Dropdown
              id="timeline"
              label="Предпочитан срок (незадължително)"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              options={TIMELINES}
              placeholder="Изберете срок"
            />
          )}
        />
      </div>

      <Textarea
        label="Описание на проекта"
        required
        rows={6}
        maxLength={MESSAGE_MAX}
        count={message.length}
        resizable={false}
        placeholder="Разкажете накратко за идеята, целите и основните функции, които са ви необходими."
        hint="Поне 20 символа. Не е нужно техническо задание."
        error={errors.message?.message}
        {...register('message')}
      />

      {/* Honeypot — скрито за хората, видимо за ботовете. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden" tabIndex={-1}>
        <label htmlFor="website">Уебсайт (не попълвайте)</label>
        <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>

      <Checkbox
        error={errors.consent?.message}
        {...register('consent')}
        label={
          <>
            Съгласен/на съм личните ми данни да бъдат обработени с цел отговор на запитването, съгласно{' '}
            <Link
              to="/privacy-policy"
              target="_blank"
              className="font-semibold text-fg underline underline-offset-4"
            >
              Политиката за поверителност
            </Link>
            . <span className="text-magenta">*</span>
          </>
        }
      />

      {captchaOn && captcha?.siteKey && (
        <Captcha
          provider={captcha.provider}
          siteKey={captcha.siteKey}
          onToken={onToken}
          resetKey={captchaReset}
        />
      )}

      <div id="form-status" aria-live="polite">
        {(serverError || errors.root?.message) && (
          <p
            role="alert"
            className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm font-medium text-fg"
          >
            {errors.root?.message ?? serverError}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-white/[0.07] bg-ink-900/60 p-5 sm:p-6">
        <h3 className="text-sm font-extrabold tracking-wider text-fg-dim uppercase">Какво следва</h3>
        <ol className="mt-4 grid gap-4 md:grid-cols-3">
          {NEXT_STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/15 text-sm font-extrabold text-brand">
                {i + 1}
              </span>
              <div>
                <p className="font-bold text-fg">{step.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-fg-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2.5 text-sm text-fg-muted sm:max-w-xl">
          <PhoneCall className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          След изпращане ще се свържем с вас по телефон или имейл в рамките на работния ден.
        </p>
        <Button
          type="submit"
          size="lg"
          loading={mutation.isPending}
          iconRight={<Send className="size-4" />}
          className="w-full sm:w-auto"
        >
          {mutation.isPending ? 'Изпращане…' : 'Изпрати запитване'}
        </Button>
      </div>
    </form>
  );
}
