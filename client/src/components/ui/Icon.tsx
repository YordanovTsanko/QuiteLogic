import {
  AppWindow,
  CalendarCheck,
  Code,
  CodeXml,
  Cpu,
  Fingerprint,
  Globe,
  LayoutDashboard,
  LifeBuoy,
  Plug,
  Server,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Target,
  TrendingUp,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

/** Имената съвпадат с SERVICE_ICONS в server/src/validators/content.validator.ts. */
const ICONS: Record<string, LucideIcon> = {
  globe: Globe,
  'shopping-cart': ShoppingCart,
  code: Code,
  'app-window': AppWindow,
  'layout-dashboard': LayoutDashboard,
  'calendar-check': CalendarCheck,
  smartphone: Smartphone,
  workflow: Workflow,
  'life-buoy': LifeBuoy,
  plug: Plug,
  server: Server,
  'shield-check': ShieldCheck,
  fingerprint: Fingerprint,
  target: Target,
  cpu: Cpu,
  'code-xml': CodeXml,
  'trending-up': TrendingUp,
};

export const SERVICE_ICON_OPTIONS = [
  { value: 'globe', label: 'Глобус (уебсайт)' },
  { value: 'shopping-cart', label: 'Количка (магазин)' },
  { value: 'code', label: 'Код' },
  { value: 'app-window', label: 'Прозорец (приложение)' },
  { value: 'layout-dashboard', label: 'Табло (CRM)' },
  { value: 'calendar-check', label: 'Календар (резервации)' },
  { value: 'smartphone', label: 'Телефон (мобилно)' },
  { value: 'workflow', label: 'Процес (автоматизация)' },
  { value: 'life-buoy', label: 'Спасителен пояс (поддръжка)' },
  { value: 'plug', label: 'Щепсел (интеграции)' },
  { value: 'server', label: 'Сървър' },
  { value: 'shield-check', label: 'Щит (сигурност)' },
];

export function Icon({ name, className }: { name: string; className?: string }) {
  const Cmp = ICONS[name] ?? Code;
  return <Cmp className={className} aria-hidden />;
}
