import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus, Save, Trash2, XCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { Input, Switch, Textarea } from '@/components/ui/Field';
import { ErrorState } from '@/components/ui/misc';
import { PageSpinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { AdminPageHeader } from '@/layouts/AdminLayout';
import { adminApi, type AdminSettingsResponse } from '@/services/admin';
import { ApiError } from '@/services/api';
import { cn } from '@/utils/cn';

type Obj = Record<string, unknown>;
interface AdSlotForm {
  key: string;
  placement: string;
  provider: string;
  enabled: boolean;
  adsenseSlotId?: string;
  imageUrl?: string;
  linkUrl?: string;
  alt?: string;
  label?: string;
}

const TABS = [
  { id: 'company', label: 'Фирма и контакти' },
  { id: 'social', label: 'Социални мрежи' },
  { id: 'seo', label: 'SEO' },
  { id: 'integrations', label: 'Интеграции' },
  { id: 'ads', label: 'Реклами' },
  { id: 'system', label: 'Система' },
] as const;
type Tab = (typeof TABS)[number]['id'];

const PLACEMENTS = [
  { value: 'blog_post_top', label: 'Статия — горе' },
  { value: 'blog_post_middle', label: 'Статия — среда' },
  { value: 'blog_post_bottom', label: 'Статия — долу' },
  { value: 'blog_list', label: 'Списък със статии' },
  { value: 'info_sidebar', label: 'Информационни страници' },
];
const PROVIDERS = [
  { value: 'adsense', label: 'Google AdSense' },
  { value: 'custom', label: 'Собствен банер' },
  { value: 'partner', label: 'Партньорски банер' },
];

const SEO_PAGES = ['/', '/services', '/projects', '/about', '/process', '/blog', '/contact'];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-ink-800/60 p-5 sm:p-6">
      <h2 className="text-lg font-extrabold">{title}</h2>
      {description && <p className="mt-1 text-sm text-fg-muted">{description}</p>}
      <div className="mt-5 grid gap-5 md:grid-cols-2">{children}</div>
    </section>
  );
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');

function initialForm(data: AdminSettingsResponse): Obj {
  const s = data.stored as Obj;
  return {
    company: { ...((s.company as Obj) ?? {}) },
    social: { ...((s.social as Obj) ?? {}) },
    seo: { ...((s.seo as Obj) ?? {}), pages: { ...(((s.seo as Obj)?.pages as Obj) ?? {}) } },
    integrations: { ...((s.integrations as Obj) ?? {}) },
    ads: {
      enabled: data.effective.ads.enabled,
      adsenseClientId: str((s.ads as Obj)?.adsenseClientId),
      slots: ((s.ads as Obj)?.slots as AdSlotForm[]) ?? [],
    },
  };
}

export default function SettingsPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: adminApi.settings,
  });
  if (isLoading) return <PageSpinner />;
  if (error || !data) return <ErrorState onRetry={() => void refetch()} />;
  return <SettingsForm data={data} />;
}

function SettingsForm({ data }: { data: AdminSettingsResponse }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('company');
  const [form, setForm] = useState<Obj>(() => initialForm(data));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const get = (group: string, key: string) => str((form[group] as Obj | undefined)?.[key]);
  const set = (group: string, key: string, value: unknown) =>
    setForm((f) => ({ ...f, [group]: { ...((f[group] as Obj) ?? {}), [key]: value } }));
  const ph = (group: 'company' | 'social' | 'integrations', key: string) =>
    str((data?.effective[group] as Obj | undefined)?.[key]);

  const save = useMutation({
    mutationFn: () => {
      const clean = (o: Obj) =>
        Object.fromEntries(Object.entries(o).filter(([k]) => !['_id', '__v'].includes(k)));
      const seo = form.seo as Obj;
      const pages = Object.fromEntries(
        Object.entries((seo?.pages as Record<string, Obj>) ?? {}).map(([k, v]) => [
          k,
          { title: str(v.title), description: str(v.description), ogImage: str(v.ogImage) },
        ]),
      );
      return adminApi.saveSettings({
        company: clean((form.company as Obj) ?? {}),
        social: clean((form.social as Obj) ?? {}),
        seo: {
          defaultTitle: str(seo?.defaultTitle),
          titleSuffix: str(seo?.titleSuffix),
          defaultDescription: str(seo?.defaultDescription),
          defaultOgImage: str(seo?.defaultOgImage),
          pages,
        },
        integrations: clean((form.integrations as Obj) ?? {}),
        ads: {
          enabled: Boolean((form.ads as Obj)?.enabled),
          adsenseClientId: str((form.ads as Obj)?.adsenseClientId),
          slots: (((form.ads as Obj)?.slots as AdSlotForm[]) ?? []).map((s) => ({
            key: s.key,
            placement: s.placement,
            provider: s.provider,
            enabled: Boolean(s.enabled),
            adsenseSlotId: s.adsenseSlotId ?? '',
            imageUrl: s.imageUrl ?? '',
            linkUrl: s.linkUrl ?? '',
            alt: s.alt ?? '',
            label: s.label ?? '',
          })),
        },
      });
    },
    onSuccess: (res) => {
      qc.setQueryData(['admin', 'settings'], res);
      void qc.invalidateQueries({ queryKey: ['settings', 'public'] });
      void qc.invalidateQueries({ queryKey: ['seo'] });
      setErrors({});
      toast.success('Настройките са запазени');
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) setErrors(e.fields);
      toast.error('Настройките не са запазени', e instanceof ApiError ? e.message : undefined);
    },
  });

  const smtp = useMutation({
    mutationFn: adminApi.testSmtp,
    onSuccess: (r) =>
      r.ok
        ? toast.success('SMTP връзката работи')
        : toast.error(r.configured ? 'SMTP връзката е неуспешна' : 'SMTP не е конфигуриран'),
  });

  const slots = (((form.ads as Obj)?.slots as AdSlotForm[]) ?? []) as AdSlotForm[];
  const setSlots = (next: AdSlotForm[]) => set('ads', 'slots', next);
  const env = data.environment;
  const err = (path: string) => errors[path];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      noValidate
    >
      <AdminPageHeader
        title="Настройки"
        description="Празните полета използват стойностите от environment конфигурацията (показани като подсказка)."
        actions={
          <Button type="submit" size="sm" loading={save.isPending} iconLeft={<Save className="size-4" />}>
            Запази
          </Button>
        }
      />

      <div
        role="tablist"
        aria-label="Раздели"
        className="no-scrollbar -mx-4 mb-6 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              'shrink-0 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors',
              tab === t.id ? 'bg-brand/20 text-fg' : 'text-fg-muted hover:bg-white/[0.05] hover:text-fg',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="space-y-6">
        {tab === 'company' && (
          <Section
            title="Фирмени данни"
            description="Използват се във footer, контактната страница, правните документи и structured data."
          >
            <Input
              label="Име (марка)"
              value={get('company', 'name')}
              placeholder={ph('company', 'name')}
              onChange={(e) => set('company', 'name', e.target.value)}
              error={err('company.name')}
            />
            <Input
              label="Юридическо наименование"
              value={get('company', 'legalName')}
              placeholder={ph('company', 'legalName')}
              onChange={(e) => set('company', 'legalName', e.target.value)}
            />
            <Input
              label="ЕИК"
              value={get('company', 'eik')}
              placeholder={ph('company', 'eik')}
              onChange={(e) => set('company', 'eik', e.target.value)}
              error={err('company.eik')}
            />
            <Input
              label="ДДС номер"
              value={get('company', 'vatNumber')}
              placeholder={ph('company', 'vatNumber') || 'BG123456789'}
              onChange={(e) => set('company', 'vatNumber', e.target.value)}
              error={err('company.vatNumber')}
            />
            <Input
              label="Имейл"
              type="email"
              value={get('company', 'email')}
              placeholder={ph('company', 'email')}
              onChange={(e) => set('company', 'email', e.target.value)}
              error={err('company.email')}
            />
            <Input
              label="Телефон"
              value={get('company', 'phone')}
              placeholder={ph('company', 'phone')}
              onChange={(e) => set('company', 'phone', e.target.value)}
            />
            <Input
              label="Адрес"
              value={get('company', 'address')}
              placeholder={ph('company', 'address')}
              onChange={(e) => set('company', 'address', e.target.value)}
            />
            <Input
              label="Град"
              value={get('company', 'city')}
              placeholder={ph('company', 'city')}
              onChange={(e) => set('company', 'city', e.target.value)}
            />
            <Input
              label="Работно време"
              value={get('company', 'workingHours')}
              placeholder={ph('company', 'workingHours') || 'Пон – Пет, 9:00 – 18:00'}
              onChange={(e) => set('company', 'workingHours', e.target.value)}
            />
            <Input
              label="Държава"
              value={get('company', 'country')}
              placeholder={ph('company', 'country')}
              onChange={(e) => set('company', 'country', e.target.value)}
            />
            <Textarea
              wrapperClassName="md:col-span-2"
              label="Кратко описание"
              rows={3}
              maxLength={400}
              value={get('company', 'description')}
              placeholder={ph('company', 'description')}
              onChange={(e) => set('company', 'description', e.target.value)}
            />
          </Section>
        )}

        {tab === 'social' && (
          <Section title="Социални мрежи" description="Пълни адреси (https://…). Празните не се показват.">
            {(['facebook', 'instagram', 'linkedin', 'youtube'] as const).map((k) => (
              <Input
                key={k}
                label={k[0]?.toUpperCase() + k.slice(1)}
                type="url"
                value={get('social', k)}
                placeholder={ph('social', k) || 'https://'}
                onChange={(e) => set('social', k, e.target.value)}
                error={err(`social.${k}`)}
              />
            ))}
          </Section>
        )}

        {tab === 'seo' && (
          <>
            <Section title="SEO по подразбиране">
              <Input
                label="Заглавие на началната страница"
                maxLength={70}
                value={get('seo', 'defaultTitle')}
                placeholder={data.effective.seo.defaultTitle}
                onChange={(e) => set('seo', 'defaultTitle', e.target.value)}
              />
              <Input
                label="Суфикс на заглавията"
                maxLength={40}
                value={get('seo', 'titleSuffix')}
                placeholder={data.effective.seo.titleSuffix}
                onChange={(e) => set('seo', 'titleSuffix', e.target.value)}
              />
              <Textarea
                wrapperClassName="md:col-span-2"
                label="Описание по подразбиране"
                rows={2}
                maxLength={170}
                value={get('seo', 'defaultDescription')}
                placeholder={data.effective.seo.defaultDescription}
                onChange={(e) => set('seo', 'defaultDescription', e.target.value)}
              />
              <Input
                label="Open Graph изображение"
                value={get('seo', 'defaultOgImage')}
                placeholder={data.effective.seo.defaultOgImage}
                onChange={(e) => set('seo', 'defaultOgImage', e.target.value)}
                error={err('seo.defaultOgImage')}
              />
            </Section>
            <section className="rounded-2xl border border-white/[0.07] bg-ink-800/60 p-5 sm:p-6">
              <h2 className="text-lg font-extrabold">Метаданни по страници</h2>
              <p className="mt-1 text-sm text-fg-muted">
                Презаписват стандартните заглавия и описания на статичните страници.
              </p>
              <div className="mt-5 space-y-4">
                {SEO_PAGES.map((p) => {
                  const pages = ((form.seo as Obj)?.pages as Record<string, Obj>) ?? {};
                  const v = pages[p] ?? {};
                  const upd = (k: string, val: string) =>
                    set('seo', 'pages', { ...pages, [p]: { ...v, [k]: val } });
                  return (
                    <div
                      key={p}
                      className="grid gap-3 rounded-xl border border-white/[0.06] p-4 md:grid-cols-[8rem_1fr_1.4fr]"
                    >
                      <span className="self-center font-mono text-sm font-bold text-fg">{p}</span>
                      <Input
                        aria-label={`Заглавие за ${p}`}
                        placeholder="Заглавие"
                        maxLength={70}
                        value={str(v.title)}
                        onChange={(e) => upd('title', e.target.value)}
                      />
                      <Input
                        aria-label={`Описание за ${p}`}
                        placeholder="Описание"
                        maxLength={170}
                        value={str(v.description)}
                        onChange={(e) => upd('description', e.target.value)}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {tab === 'integrations' && (
          <Section
            title="Интеграции"
            description="Публични идентификатори. Скриптовете се зареждат само след съгласие на посетителя. Тайни ключове не се въвеждат тук."
          >
            <Input
              label="Google Analytics 4 (Measurement ID)"
              placeholder={ph('integrations', 'googleAnalyticsId') || 'G-XXXXXXX'}
              value={get('integrations', 'googleAnalyticsId')}
              onChange={(e) => set('integrations', 'googleAnalyticsId', e.target.value)}
              error={err('integrations.googleAnalyticsId')}
            />
            <Input
              label="Google Tag Manager"
              placeholder={ph('integrations', 'googleTagManagerId') || 'GTM-XXXXXX'}
              value={get('integrations', 'googleTagManagerId')}
              onChange={(e) => set('integrations', 'googleTagManagerId', e.target.value)}
              error={err('integrations.googleTagManagerId')}
            />
            <Input
              label="Google Ads ID"
              placeholder={ph('integrations', 'googleAdsId') || 'AW-123456789'}
              value={get('integrations', 'googleAdsId')}
              onChange={(e) => set('integrations', 'googleAdsId', e.target.value)}
              error={err('integrations.googleAdsId')}
            />
            <Input
              label="Google Ads conversion label"
              placeholder={ph('integrations', 'googleAdsConversionLabel')}
              value={get('integrations', 'googleAdsConversionLabel')}
              onChange={(e) => set('integrations', 'googleAdsConversionLabel', e.target.value)}
              error={err('integrations.googleAdsConversionLabel')}
            />
            <Input
              label="Meta Pixel ID"
              placeholder={ph('integrations', 'metaPixelId')}
              value={get('integrations', 'metaPixelId')}
              onChange={(e) => set('integrations', 'metaPixelId', e.target.value)}
              error={err('integrations.metaPixelId')}
            />
            <Input
              label="Google Search Console (verification)"
              placeholder={ph('integrations', 'googleSiteVerification')}
              value={get('integrations', 'googleSiteVerification')}
              onChange={(e) => set('integrations', 'googleSiteVerification', e.target.value)}
              error={err('integrations.googleSiteVerification')}
            />
            <Input
              label="Bing Webmaster Tools (verification)"
              placeholder={ph('integrations', 'bingSiteVerification')}
              value={get('integrations', 'bingSiteVerification')}
              onChange={(e) => set('integrations', 'bingSiteVerification', e.target.value)}
              error={err('integrations.bingSiteVerification')}
            />
          </Section>
        )}

        {tab === 'ads' && (
          <>
            <section className="rounded-2xl border border-white/[0.07] bg-ink-800/60 p-5 sm:p-6">
              <Switch
                checked={Boolean((form.ads as Obj)?.enabled)}
                onChange={(v) => set('ads', 'enabled', v)}
                label="Рекламите са включени"
                description="По подразбиране са изключени. Показват се само в блога и информационните страници — никога в hero, формите или администрацията."
              />
              <div className="mt-5 max-w-md">
                <Input
                  label="AdSense Client ID"
                  placeholder="ca-pub-1234567890123456"
                  value={str((form.ads as Obj)?.adsenseClientId)}
                  onChange={(e) => set('ads', 'adsenseClientId', e.target.value)}
                  error={err('ads.adsenseClientId')}
                />
              </div>
            </section>
            {slots.map((s, i) => {
              const upd = (patch: Partial<AdSlotForm>) =>
                setSlots(slots.map((x, j) => (j === i ? { ...x, ...patch } : x)));
              return (
                <section key={i} className="rounded-2xl border border-white/[0.07] bg-ink-800/60 p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-extrabold">Рекламен слот {i + 1}</h3>
                    <button
                      type="button"
                      onClick={() => setSlots(slots.filter((_, j) => j !== i))}
                      className="grid size-9 place-items-center rounded-lg text-fg-dim hover:bg-danger/10 hover:text-danger"
                      aria-label="Премахни слота"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    <Input
                      label="Ключ"
                      value={s.key}
                      onChange={(e) => upd({ key: e.target.value })}
                      error={err(`ads.slots.${i}.key`)}
                    />
                    <Dropdown
                      label="Позиция"
                      value={s.placement}
                      onChange={(v) => upd({ placement: v })}
                      options={PLACEMENTS}
                    />
                    <Dropdown
                      label="Източник"
                      value={s.provider}
                      onChange={(v) => upd({ provider: v })}
                      options={PROVIDERS}
                    />
                    {s.provider === 'adsense' ? (
                      <Input
                        label="AdSense slot ID"
                        value={s.adsenseSlotId ?? ''}
                        onChange={(e) => upd({ adsenseSlotId: e.target.value })}
                        error={err(`ads.slots.${i}.adsenseSlotId`)}
                      />
                    ) : (
                      <>
                        <Input
                          label="Изображение (/images/...)"
                          value={s.imageUrl ?? ''}
                          onChange={(e) => upd({ imageUrl: e.target.value })}
                          error={err(`ads.slots.${i}.imageUrl`)}
                        />
                        <Input
                          label="Линк"
                          type="url"
                          value={s.linkUrl ?? ''}
                          onChange={(e) => upd({ linkUrl: e.target.value })}
                          error={err(`ads.slots.${i}.linkUrl`)}
                        />
                        <Input
                          label="Alt текст"
                          value={s.alt ?? ''}
                          onChange={(e) => upd({ alt: e.target.value })}
                        />
                      </>
                    )}
                    <Input
                      label="Етикет"
                      placeholder="Реклама"
                      value={s.label ?? ''}
                      onChange={(e) => upd({ label: e.target.value })}
                    />
                    <div className="flex min-h-12 flex-col justify-center self-end rounded-xl border border-white/[0.07] px-4 py-2">
                      <Switch checked={s.enabled} onChange={(v) => upd({ enabled: v })} label="Активен" />
                    </div>
                  </div>
                </section>
              );
            })}
            <Button
              variant="secondary"
              size="sm"
              iconLeft={<Plus className="size-4" />}
              onClick={() =>
                setSlots([
                  ...slots,
                  {
                    key: `slot-${slots.length + 1}`,
                    placement: 'blog_post_bottom',
                    provider: 'adsense',
                    enabled: false,
                  },
                ])
              }
            >
              Добави рекламен слот
            </Button>
          </>
        )}

        {tab === 'system' && (
          <section className="rounded-2xl border border-white/[0.07] bg-ink-800/60 p-5 sm:p-6">
            <h2 className="text-lg font-extrabold">Състояние на системата</h2>
            <p className="mt-1 text-sm text-fg-muted">
              Тези настройки се управляват от environment конфигурацията на сървъра (server/.env).
            </p>
            <dl className="mt-5 divide-y divide-white/[0.05] text-sm">
              {[
                ['Среда', env.nodeEnv, true],
                [
                  'SMTP (имейл известия)',
                  env.smtpConfigured ? 'Конфигуриран' : 'Не е конфигуриран',
                  env.smtpConfigured,
                ],
                ['Адрес за известия', env.notificationEmail ?? 'COMPANY_EMAIL / SMTP_FROM_EMAIL', true],
                [
                  'Потвърждение до клиента',
                  env.clientConfirmation ? 'Включено' : 'Изключено',
                  env.clientConfirmation,
                ],
                [
                  'CAPTCHA',
                  env.captchaEnabled ? `Включена (${env.captchaProvider})` : 'Изключена',
                  env.captchaEnabled,
                ],
                [
                  'Автоматичен backup',
                  env.backupEnabled ? 'Включен' : 'Изключен (MongoDB Atlas backup)',
                  env.backupEnabled,
                ],
                ['Съхранение на аналитика', `${env.analyticsRetentionDays} дни`, true],
              ].map(([l, v, ok]) => (
                <div key={String(l)} className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-fg-muted">{l}</dt>
                  <dd className="flex items-center gap-2 text-right font-semibold">
                    {ok ? (
                      <CheckCircle2 className="size-4 text-success" aria-hidden />
                    ) : (
                      <XCircle className="size-4 text-fg-dim" aria-hidden />
                    )}
                    {String(v)}
                  </dd>
                </div>
              ))}
            </dl>
            <Button
              variant="secondary"
              size="sm"
              className="mt-5"
              onClick={() => smtp.mutate()}
              loading={smtp.isPending}
            >
              Провери SMTP връзката
            </Button>
          </section>
        )}
      </div>
    </form>
  );
}
