/** Публични настройки от build-time env (VITE_*). Тук НЕ се поставят тайни. */
export const env = {
  apiBase: (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '',
  siteName: (import.meta.env.VITE_SITE_NAME as string | undefined) ?? 'Quiet Logic',
  showAdPlaceholders: import.meta.env.DEV && import.meta.env.VITE_SHOW_AD_PLACEHOLDERS !== 'false',
};

export interface NavItem {
  label: string;
  to: string;
  description?: string;
  children?: NavItem[];
}

export const mainNav: NavItem[] = [
  { label: 'Начало', to: '/' },
  {
    label: 'Услуги',
    to: '/services',
    children: [
      {
        label: 'Уебсайтове',
        to: '/services/izrabotka-na-uebsayt',
        description: 'Корпоративни и представителни сайтове',
      },
      {
        label: 'Онлайн магазини',
        to: '/services/izrabotka-na-onlayn-magazin',
        description: 'E-commerce с плащания и интеграции',
      },
      {
        label: 'Персонализиран софтуер',
        to: '/services/personaliziran-softuer',
        description: 'Решения точно по вашите процеси',
      },
      { label: 'Уеб приложения', to: '/services/ueb-prilozheniya', description: 'Портали и SaaS платформи' },
      {
        label: 'CRM и бизнес системи',
        to: '/services/crm-i-biznes-sistemi',
        description: 'Клиенти, сделки, административни панели',
      },
      {
        label: 'Системи за резервации',
        to: '/services/sistemi-za-rezervatsii',
        description: 'Онлайн календар и напомняния',
      },
      { label: 'Мобилни приложения', to: '/services/mobilni-prilozheniya', description: 'iOS и Android' },
      {
        label: 'Автоматизации',
        to: '/services/avtomatizatsii-i-integratsii',
        description: 'API интеграции и процеси',
      },
      {
        label: 'Поддръжка',
        to: '/services/tehnicheska-poddrazhka',
        description: 'Развитие на съществуващи проекти',
      },
    ],
  },
  { label: 'Проекти', to: '/projects' },
  { label: 'За нас', to: '/about' },
  { label: 'Процес', to: '/process' },
  { label: 'Блог', to: '/blog' },
  { label: 'Контакти', to: '/contact' },
];

/** Правните документи се изтеглят като PDF. Файловете се правят с `npm run legal`. */
export const legalDocs = {
  privacy: { label: 'Политика за поверителност', file: '/documents/politika-za-poveritelnost.pdf' },
  cookies: { label: 'Политика за бисквитки', file: '/documents/politika-za-biskvitki.pdf' },
  terms: { label: 'Общи условия', file: '/documents/obshti-usloviya.pdf' },
} as const;
export type LegalDocKey = keyof typeof legalDocs;

export const processSteps = [
  {
    title: 'Запознаване с идеята',
    text: 'Кратък разговор за целите, потребителите и очакванията. Без технически жаргон.',
  },
  {
    title: 'Анализ и планиране',
    text: 'Описваме функциите, приоритетите и етапите. Получавате ясна оферта и график.',
  },
  {
    title: 'Дизайн и прототип',
    text: 'Интерактивен прототип, с който виждате решението, преди да започне разработката.',
  },
  {
    title: 'Разработка',
    text: 'Изграждаме на кратки етапи с демонстрации, за да давате обратна връзка навреме.',
  },
  {
    title: 'Тестване',
    text: 'Автоматизирани и ръчни тестове на функционалност, сигурност, скорост и устройства.',
  },
  { title: 'Публикуване', text: 'Настройваме домейн, HTTPS, анализи и наблюдение. Обучаваме екипа ви.' },
  {
    title: 'Поддръжка и развитие',
    text: 'Обновления, резервни копия и нови функции, докато бизнесът ви расте.',
  },
];

export const whyUs = [
  {
    title: 'Индивидуален подход',
    text: 'Всеки проект започва от вашите цели, а не от шаблон.',
    icon: 'fingerprint',
  },
  {
    title: 'Решения според реалните нужди',
    text: 'Изграждаме това, което носи стойност, без излишни функции.',
    icon: 'target',
  },
  { title: 'Модерни технологии', text: 'Стабилни и поддържани инструменти с дълъг живот.', icon: 'cpu' },
  {
    title: 'Чист и поддържаем код',
    text: 'Типизиран, тестван и документиран код, който може да се развива.',
    icon: 'code-xml',
  },
  { title: 'Сигурност', text: 'Защита на данните и системите е стандарт, а не опция.', icon: 'shield-check' },
  { title: 'Мащабируемост', text: 'Архитектура, която расте заедно с бизнеса ви.', icon: 'trending-up' },
  { title: 'Дългосрочна поддръжка', text: 'Оставаме до вас и след публикуването.', icon: 'life-buoy' },
] as const;

export const PROJECT_TYPES = [
  { value: 'website', label: 'Корпоративен уебсайт' },
  { value: 'ecommerce', label: 'Онлайн магазин' },
  { value: 'custom_software', label: 'Персонализиран софтуер' },
  { value: 'web_app', label: 'Уеб приложение' },
  { value: 'crm', label: 'CRM / бизнес система' },
  { value: 'booking', label: 'Система за резервации' },
  { value: 'mobile_app', label: 'Мобилно приложение' },
  { value: 'automation', label: 'Автоматизации и интеграции' },
  { value: 'support', label: 'Поддръжка на съществуващ проект' },
  { value: 'other', label: 'Друго' },
] as const;

export const BUDGETS = [
  { value: 'unknown', label: 'Все още не знам' },
  { value: 'under_2500', label: 'До 2 500 €' },
  { value: '2500_5000', label: '2 500 – 5 000 €' },
  { value: '5000_10000', label: '5 000 – 10 000 €' },
  { value: '10000_25000', label: '10 000 – 25 000 €' },
  { value: 'over_25000', label: 'Над 25 000 €' },
] as const;

export const TIMELINES = [
  { value: 'asap', label: 'Възможно най-скоро' },
  { value: '1_month', label: 'До 1 месец' },
  { value: '1_3_months', label: '1 – 3 месеца' },
  { value: '3_6_months', label: '3 – 6 месеца' },
  { value: 'flexible', label: 'Гъвкав срок' },
] as const;

export const QUOTE_STATUSES = [
  { value: 'new', label: 'Ново', tone: 'magenta' },
  { value: 'reviewed', label: 'Прегледано', tone: 'blue' },
  { value: 'in_communication', label: 'В процес на комуникация', tone: 'amber' },
  { value: 'offer_sent', label: 'Изпратена оферта', tone: 'violet' },
  { value: 'won', label: 'Спечелен проект', tone: 'green' },
  { value: 'lost', label: 'Отказан проект', tone: 'red' },
  { value: 'archived', label: 'Архивирано', tone: 'gray' },
] as const;

export type QuoteStatus = (typeof QUOTE_STATUSES)[number]['value'];

export const labelOf = <T extends readonly { value: string; label: string }[]>(
  list: T,
  value?: string | null,
) => list.find((i) => i.value === value)?.label ?? value ?? '—';
