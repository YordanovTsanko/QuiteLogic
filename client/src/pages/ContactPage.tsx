import { Building2, Clock, Mail, MapPin, Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { useSiteSettings } from '@/app/providers';
import { QuoteForm } from '@/components/contact/QuoteForm';
import { PageHero } from '@/components/content/PageHero';
import { Reveal } from '@/components/ui/misc';
import { sendEvent } from '@/services/analytics';

function InfoItem({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-4 rounded-2xl border border-white/[0.07] bg-ink-800/60 p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-bold tracking-wider text-fg-dim uppercase">{label}</p>
        <div className="mt-1 font-semibold break-words text-fg">{children}</div>
      </div>
    </li>
  );
}

const SOCIAL_NAMES: Record<string, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
};

export default function ContactPage() {
  const s = useSiteSettings();
  const c = s?.company;
  const [params] = useSearchParams();
  const socials = Object.entries(s?.social ?? {}).filter(([, v]) => Boolean(v)) as [string, string][];

  const hasContacts = Boolean(c?.email || c?.phone || c?.workingHours || c?.address || c?.city);
  const hasCompany = Boolean(c?.legalName || c?.eik || c?.vatNumber);

  return (
    <>
      <PageHero
        eyebrow="Контакти"
        crumbs={[{ label: 'Контакти' }]}
        title={
          <>
            Да обсъдим <span className="text-gradient">вашия проект</span>
          </>
        }
        lead="Попълнете формата и ще се свържем с вас в рамките на работния ден. Не е нужна регистрация или техническо задание."
      />
      <section className="section">
        <div className="container-page space-y-(--section-gap)">
          <Reveal className="rounded-[2rem] border border-white/[0.08] bg-ink-800/70 p-5 shadow-card sm:p-9 lg:p-12">
            <h2 className="text-2xl font-extrabold sm:text-3xl">Изпратете запитване</h2>
            <p className="mt-2 mb-8 text-fg-muted">Полетата със * са задължителни.</p>
            <QuoteForm defaultProjectType={params.get('type') ?? undefined} />
          </Reveal>

          {(hasContacts || hasCompany || socials.length > 0) && (
            <Reveal delay={0.05}>
              <h2 className="text-xl font-extrabold">Други начини за връзка</h2>
              {hasContacts && (
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {c?.email && (
                    <InfoItem icon={<Mail className="size-5" aria-hidden />} label="Имейл">
                      <a
                        href={`mailto:${c.email}`}
                        className="hover:text-magenta"
                        onClick={() => sendEvent('email_click', 'contact')}
                      >
                        {c.email}
                      </a>
                    </InfoItem>
                  )}
                  {c?.phone && (
                    <InfoItem icon={<Phone className="size-5" aria-hidden />} label="Телефон">
                      <a
                        href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}
                        className="hover:text-magenta"
                        onClick={() => sendEvent('phone_click', 'contact')}
                      >
                        {c.phone}
                      </a>
                    </InfoItem>
                  )}
                  {c?.workingHours && (
                    <InfoItem icon={<Clock className="size-5" aria-hidden />} label="Работно време">
                      {c.workingHours}
                    </InfoItem>
                  )}
                  {(c?.address || c?.city) && (
                    <InfoItem icon={<MapPin className="size-5" aria-hidden />} label="Адрес">
                      {[c.address, c.city, c.country].filter(Boolean).join(', ')}
                    </InfoItem>
                  )}
                </ul>
              )}

              {(hasCompany || socials.length > 0) && (
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  {hasCompany && (
                    <div className="rounded-2xl border border-white/[0.07] bg-ink-800/60 p-6">
                      <h3 className="flex items-center gap-2 text-lg font-extrabold">
                        <Building2 className="size-5 text-brand" aria-hidden /> Фирмени данни
                      </h3>
                      <dl className="mt-4 space-y-3 text-sm">
                        {c?.legalName && (
                          <div className="flex justify-between gap-4">
                            <dt className="text-fg-dim">Фирма</dt>
                            <dd className="text-right font-semibold">{c.legalName}</dd>
                          </div>
                        )}
                        {c?.eik && (
                          <div className="flex justify-between gap-4">
                            <dt className="text-fg-dim">ЕИК</dt>
                            <dd className="font-semibold">{c.eik}</dd>
                          </div>
                        )}
                        {c?.vatNumber && (
                          <div className="flex justify-between gap-4">
                            <dt className="text-fg-dim">ДДС №</dt>
                            <dd className="font-semibold">{c.vatNumber}</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  )}
                  {socials.length > 0 && (
                    <div className="rounded-2xl border border-white/[0.07] bg-ink-800/60 p-6">
                      <h3 className="text-lg font-extrabold">Социални мрежи</h3>
                      <ul className="mt-4 flex flex-wrap gap-2">
                        {socials.map(([k, url]) => (
                          <li key={k}>
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block rounded-full border border-white/10 px-4 py-2 text-sm font-bold text-fg-muted hover:border-brand/50 hover:text-fg"
                            >
                              {SOCIAL_NAMES[k] ?? k}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </Reveal>
          )}
        </div>
      </section>
    </>
  );
}
