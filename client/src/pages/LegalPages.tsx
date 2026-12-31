import type { ReactNode } from 'react';
import { useSiteSettings } from '@/app/providers';
import { PageHero } from '@/components/content/PageHero';
import { Button } from '@/components/ui/Button';
import {
  CookiesContent,
  LEGAL_UPDATED,
  PrivacyContent,
  TermsContent,
  type LegalCompany,
} from '@/content/legal';
import { openCookieSettings } from '@/services/consent';

function LegalLayout({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <>
      <PageHero crumbs={[{ label: title }]} title={title} lead={lead} />
      <section className="section">
        <div className="container-page max-w-3xl">
          <div className="prose-studio [&>:first-child]:mt-0">{children}</div>
          <p className="mt-12 text-sm text-fg-dim">Последна актуализация: {LEGAL_UPDATED}</p>
        </div>
      </section>
    </>
  );
}

function useCompany(): LegalCompany {
  const s = useSiteSettings();
  const c = s?.company;
  return {
    name: c?.legalName ?? c?.name ?? 'Quiet Logic',
    eik: c?.eik,
    // Само държавата не е адрес.
    address: c?.address ? [c.address, c.city, c.country].filter(Boolean).join(', ') : undefined,
    email: c?.email,
    phone: c?.phone,
    site: s?.appUrl,
  };
}

export function PrivacyPolicyPage() {
  return (
    <LegalLayout
      title="Политика за поверителност"
      lead="Как събираме, използваме и защитаваме личните ви данни."
    >
      <PrivacyContent c={useCompany()} />
    </LegalLayout>
  );
}

export function CookiePolicyPage() {
  return (
    <LegalLayout
      title="Политика за бисквитки"
      lead="Какви бисквитки и подобни технологии използва сайтът и как да управлявате избора си."
    >
      <CookiesContent c={useCompany()} />
      <div className="not-prose mt-6">
        <Button onClick={openCookieSettings}>Настройки на бисквитките</Button>
      </div>
    </LegalLayout>
  );
}

export function TermsPage() {
  return (
    <LegalLayout title="Общи условия" lead="Условия за използване на уебсайта.">
      <TermsContent c={useCompany()} />
    </LegalLayout>
  );
}
