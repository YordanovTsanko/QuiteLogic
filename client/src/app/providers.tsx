import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { LazyMotion, MotionConfig } from 'motion/react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { CustomScrollbar } from '@/components/ui/CustomScrollbar';
import { ToastProvider } from '@/components/ui/Toast';
import { ApiError } from '@/services/api';
import {
  parseConsent,
  readConsentRaw,
  saveConsent,
  subscribeConsent,
  type ConsentState,
} from '@/services/consent';
import { applyIntegrations } from '@/services/integrations';
import { publicQueries } from '@/services/public';
import type { PublicSettings } from '@/types/api';

const loadMotionFeatures = () => import('./motion-features').then((r) => r.default);

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (count, err) =>
          !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
        refetchOnWindowFocus: false,
        staleTime: 30_000,
      },
    },
  });
}

/* ----------------------------- Настройки ----------------------------- */
const SettingsContext = createContext<PublicSettings | undefined>(undefined);
export const useSiteSettings = () => useContext(SettingsContext);

function SettingsProvider({ children }: { children: ReactNode }) {
  const { data } = useQuery(publicQueries.settings());
  return <SettingsContext.Provider value={data}>{children}</SettingsContext.Provider>;
}

/* ------------------------------ Съгласие ------------------------------ */
interface ConsentContextValue {
  consent: ConsentState | null;
  decided: boolean;
  save: (c: { analytics: boolean; marketing: boolean }) => void;
}
const ConsentContext = createContext<ConsentContextValue>({
  consent: null,
  decided: false,
  save: () => undefined,
});
export const useConsent = () => useContext(ConsentContext);

function ConsentProvider({ children }: { children: ReactNode }) {
  const settings = useSiteSettings();
  const version = settings?.cookieConsentVersion ?? 1;
  // useSyncExternalStore: на сървъра и при hydration съгласието е null (без разминаване),
  // след това се чете от localStorage; промени от други табове също се отразяват.
  const raw = useSyncExternalStore(subscribeConsent, readConsentRaw, () => null);
  const consent = useMemo(() => parseConsent(raw, version), [raw, version]);

  // Интеграциите (GA4, GTM, Google Ads, Meta Pixel) се активират само при съгласие.
  useEffect(() => {
    if (settings) applyIntegrations(settings, consent);
  }, [settings, consent]);

  const save = useCallback(
    (c: { analytics: boolean; marketing: boolean }) => void saveConsent(c, version),
    [version],
  );
  const value = useMemo(() => ({ consent, decided: consent !== null, save }), [consent, save]);
  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

export function AppProviders({ children, client }: { children: ReactNode; client?: QueryClient }) {
  const [qc] = useState(() => client ?? createQueryClient());
  return (
    <QueryClientProvider client={qc}>
      <LazyMotion features={loadMotionFeatures} strict>
        <MotionConfig reducedMotion="user">
          <ToastProvider>
            <SettingsProvider>
              <ConsentProvider>{children}</ConsentProvider>
              <CustomScrollbar />
            </SettingsProvider>
          </ToastProvider>
        </MotionConfig>
      </LazyMotion>
    </QueryClientProvider>
  );
}
