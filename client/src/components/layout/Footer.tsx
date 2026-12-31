import { ArrowRight, ArrowUpRight, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { useSiteSettings } from '@/app/providers';
import { ButtonLink } from '@/components/ui/Button';
import { LegalLink } from '@/components/content/LegalLink';
import { legalDocs, mainNav, type LegalDocKey } from '@/config/site';
import { sendEvent } from '@/services/analytics';
import { openCookieSettings } from '@/services/consent';
import { Logo } from './Logo';

const SOCIAL_LABELS = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
} as const;

export function Footer() {
  const s = useSiteSettings();
  const company = s?.company;
  const services = mainNav.find((n) => n.to === '/services')?.children ?? [];
  const socials = (
    Object.entries(s?.social ?? {}) as [keyof typeof SOCIAL_LABELS, string | undefined][]
  ).filter(([, url]) => Boolean(url));
  const year = new Date().getFullYear();

  return (
    <footer
      className="relative mt-(--section-half) overflow-hidden border-t border-white/[0.06] bg-ink-950"
      aria-labelledby="footer-heading"
    >
      <h2 id="footer-heading" className="sr-only">
        Информация за сайта
      </h2>
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-brand/15 blur-[120px]"
        aria-hidden
      />
      <div className="container-page relative grid gap-12 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-fg-muted">{company?.description}</p>
          {socials.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Социални мрежи">
              {socials.map(([key, url]) => (
                <li key={key}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-2 text-xs font-bold text-fg-muted transition-colors hover:border-brand/50 hover:text-fg"
                  >
                    {SOCIAL_LABELS[key]}
                    <ArrowUpRight className="size-3.5" aria-hidden />
                    <span className="sr-only">(отваря се в нов прозорец)</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Навигация в долната част">
          <h3 className="text-sm font-extrabold tracking-wider text-fg uppercase">Навигация</h3>
          <ul className="mt-5 space-y-3 text-sm">
            {mainNav.map((n) => (
              <li key={n.label}>
                <Link to={n.to} className="text-fg-muted transition-colors hover:text-fg">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Услуги">
          <h3 className="text-sm font-extrabold tracking-wider text-fg uppercase">Услуги</h3>
          <ul className="mt-5 space-y-3 text-sm">
            {services.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className="text-fg-muted transition-colors hover:text-fg">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h3 className="text-sm font-extrabold tracking-wider text-fg uppercase">Контакти</h3>
          <ul className="mt-5 space-y-4 text-sm text-fg-muted">
            {company?.email && (
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <a
                  href={`mailto:${company.email}`}
                  className="break-all hover:text-fg"
                  onClick={() => sendEvent('email_click', 'footer')}
                >
                  {company.email}
                </a>
              </li>
            )}
            {company?.phone && (
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <a
                  href={`tel:${company.phone.replace(/[^\d+]/g, '')}`}
                  className="hover:text-fg"
                  onClick={() => sendEvent('phone_click', 'footer')}
                >
                  {company.phone}
                </a>
              </li>
            )}
            {(company?.address || company?.city) && (
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <span>{[company.address, company.city, company.country].filter(Boolean).join(', ')}</span>
              </li>
            )}
            {company?.workingHours && (
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <span>{company.workingHours}</span>
              </li>
            )}
            {!company?.email && !company?.phone && (
              <li>
                <ButtonLink
                  to="/contact"
                  size="sm"
                  iconRight={
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  }
                  onClick={() => sendEvent('cta_click', 'footer')}
                >
                  Изпратете запитване
                </ButtonLink>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/[0.06]">
        <div className="container-page flex flex-col gap-4 py-6 text-xs text-fg-dim lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <p>
              © {year} {company?.legalName ?? company?.name}. Всички права запазени.
            </p>
            {(company?.eik || company?.vatNumber) && (
              <p>
                {company.eik && <>ЕИК: {company.eik}</>}
                {company.eik && company.vatNumber && ' · '}
                {company.vatNumber && <>ДДС №: {company.vatNumber}</>}
              </p>
            )}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {(Object.keys(legalDocs) as LegalDocKey[]).map((doc) => (
              <li key={doc}>
                <LegalLink doc={doc} className="hover:text-fg" />
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={openCookieSettings}
                className="underline decoration-dotted underline-offset-4 hover:text-fg"
              >
                Настройки на бисквитките
              </button>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
