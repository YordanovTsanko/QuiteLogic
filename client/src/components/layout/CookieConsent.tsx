import { AnimatePresence, m } from 'motion/react';
import { Cookie } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useConsent } from '@/app/providers';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { onOpenCookieSettings } from '@/services/consent';

/**
 * Банер за съгласие с реален избор: „Приеми всички“, „Откажи незадължителните“, „Настройки“.
 * Бутоните са с еднаква визуална тежест (без dark patterns).
 */
export function CookieConsent() {
  const { consent, decided, save } = useConsent();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const { pathname } = useLocation();
  const hidden = pathname.startsWith('/admin') || pathname === '/cookie-policy';

  useEffect(
    () =>
      onOpenCookieSettings(() => {
        setAnalytics(Boolean(consent?.analytics));
        setMarketing(Boolean(consent?.marketing));
        setSettingsOpen(true);
      }),
    [consent],
  );

  const openSettings = () => {
    setAnalytics(Boolean(consent?.analytics));
    setMarketing(Boolean(consent?.marketing));
    setSettingsOpen(true);
  };

  return (
    <>
      <AnimatePresence>
        {!decided && !hidden && !settingsOpen && (
          <m.section
            role="region"
            aria-label="Съгласие за бисквитки"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40, transition: { duration: 0.25 } }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.6 }}
            className="fixed inset-x-3 bottom-3 z-[70] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-w-md"
            data-testid="cookie-banner"
          >
            <div className="rounded-3xl border border-white/10 bg-ink-800 p-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)] sm:p-6">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
                  <Cookie className="size-5" aria-hidden />
                </span>
                <div>
                  <h2 className="text-base font-extrabold">Бисквитки и поверителност</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">
                    Използваме необходими бисквитки за работата на сайта. С ваше съгласие ще използваме и
                    аналитични и маркетингови бисквитки. Можете да промените избора си по всяко време.{' '}
                    <Link to="/cookie-policy" className="font-semibold text-fg underline underline-offset-4">
                      Научете повече
                    </Link>
                  </p>
                </div>
              </div>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => save({ analytics: false, marketing: false })}
                >
                  Откажи незадължителните
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => save({ analytics: true, marketing: true })}
                >
                  Приеми всички
                </Button>
                <Button variant="ghost" size="sm" className="sm:col-span-2" onClick={openSettings}>
                  Настройки
                </Button>
              </div>
            </div>
          </m.section>
        )}
      </AnimatePresence>

      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Настройки на бисквитките"
        description="Изберете кои категории бисквитки разрешавате. Необходимите не могат да бъдат изключени."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                save({ analytics: false, marketing: false });
                setSettingsOpen(false);
              }}
            >
              Откажи незадължителните
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                save({ analytics: true, marketing: true });
                setSettingsOpen(false);
              }}
            >
              Приеми всички
            </Button>
            <Button
              data-autofocus
              onClick={() => {
                save({ analytics, marketing });
                setSettingsOpen(false);
              }}
            >
              Запази избора
            </Button>
          </>
        }
      >
        <div className="space-y-6">
          <Switch
            checked
            disabled
            onChange={() => undefined}
            label="Необходими"
            description="Осигуряват основната работа на сайта: запомняне на избора ви за бисквитки, защита на формите и сигурност на административния вход."
          />
          <Switch
            checked={analytics}
            onChange={setAnalytics}
            label="Аналитични"
            description="Помагат ни да разберем как се използва сайтът (напр. Google Analytics) и да броим уникалните посетители анонимно."
          />
          <Switch
            checked={marketing}
            onChange={setMarketing}
            label="Маркетингови"
            description="Използват се за измерване на рекламни кампании и показване на релевантни реклами (Google Ads, Meta Pixel, AdSense)."
          />
          <p className="text-xs text-fg-dim">
            Подробности ще намерите в{' '}
            <Link to="/cookie-policy" className="underline">
              Политиката за бисквитки
            </Link>{' '}
            и{' '}
            <Link to="/privacy-policy" className="underline">
              Политиката за поверителност
            </Link>
            .
          </p>
        </div>
      </Modal>
    </>
  );
}
