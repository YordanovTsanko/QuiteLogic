/**
 * ЦЕНТРАЛИЗИРАНА КОНФИГУРАЦИЯ НА ИЗОБРАЖЕНИЯТА
 *
 * Всички статични изображения се зареждат локално от client/public/images/.
 * За да замените placeholder с реална снимка:
 *   1. Копирайте файла в съответната папка (напр. client/public/images/projects/moy-proekt.webp).
 *   2. Обновете пътя тук ИЛИ в администрацията (за проекти, услуги и статии).
 * Ако файлът липсва, компонентът <SmartImage> автоматично показва fallback.
 */

export const IMAGE_ROOT = '/images';

export const media = {
  logo: {
    mark: `${IMAGE_ROOT}/logo/logo-mark.svg`,
    full: `${IMAGE_ROOT}/logo/logo.svg`,
  },
  hero: {
    dashboard: `${IMAGE_ROOT}/hero/hero-dashboard.svg`,
  },
  backgrounds: {
    noise: `${IMAGE_ROOT}/backgrounds/noise.svg`,
    grid: `${IMAGE_ROOT}/backgrounds/grid.svg`,
    aurora: `${IMAGE_ROOT}/backgrounds/aurora.svg`,
  },
  services: {
    'izrabotka-na-uebsayt': `${IMAGE_ROOT}/services/website.svg`,
    'izrabotka-na-onlayn-magazin': `${IMAGE_ROOT}/services/ecommerce.svg`,
    'personaliziran-softuer': `${IMAGE_ROOT}/services/custom-software.svg`,
    'ueb-prilozheniya': `${IMAGE_ROOT}/services/web-app.svg`,
    'crm-i-biznes-sistemi': `${IMAGE_ROOT}/services/crm.svg`,
    'mobilni-prilozheniya': `${IMAGE_ROOT}/services/mobile.svg`,
    'avtomatizatsii-i-integratsii': `${IMAGE_ROOT}/services/automation.svg`,
    'tehnicheska-poddrazhka': `${IMAGE_ROOT}/services/support.svg`,
    'sistemi-za-rezervatsii': `${IMAGE_ROOT}/services/booking.svg`,
  } as Record<string, string>,
  projects: {
    ecommerce: `${IMAGE_ROOT}/projects/ecommerce-store.svg`,
    autoService: `${IMAGE_ROOT}/projects/auto-service-system.svg`,
    booking: `${IMAGE_ROOT}/projects/booking-platform.svg`,
    crm: `${IMAGE_ROOT}/projects/crm-dashboard.svg`,
    mobile: `${IMAGE_ROOT}/projects/mobile-app.svg`,
    corporate: `${IMAGE_ROOT}/projects/corporate-website.svg`,
  },
  team: {
    placeholder: `${IMAGE_ROOT}/team/team-placeholder.svg`,
  },
  blog: {
    default: `${IMAGE_ROOT}/blog/blog-default.svg`,
  },
  og: {
    default: `${IMAGE_ROOT}/og/og-default.png`,
  },
  placeholders: {
    fallback: `${IMAGE_ROOT}/placeholders/fallback.svg`,
    project: `${IMAGE_ROOT}/placeholders/project-detail.svg`,
    ad: `${IMAGE_ROOT}/icons/ad-placeholder.svg`,
  },
} as const;

export interface TechItem {
  name: string;
  icon: string;
  description: string;
}

/** Технологии, показвани в секция „Технологии“. Иконите са собствени, не са официални лога. */
export const technologies: TechItem[] = [
  { name: 'React', icon: `${IMAGE_ROOT}/technologies/react.svg`, description: 'Интерактивни интерфейси' },
  {
    name: 'TypeScript',
    icon: `${IMAGE_ROOT}/technologies/typescript.svg`,
    description: 'Типова сигурност в целия код',
  },
  {
    name: 'Node.js',
    icon: `${IMAGE_ROOT}/technologies/nodejs.svg`,
    description: 'Бърз и мащабируем backend',
  },
  { name: 'Express', icon: `${IMAGE_ROOT}/technologies/express.svg`, description: 'REST API архитектура' },
  { name: 'MongoDB', icon: `${IMAGE_ROOT}/technologies/mongodb.svg`, description: 'Гъвкава база данни' },
  {
    name: 'Mongoose',
    icon: `${IMAGE_ROOT}/technologies/mongoose.svg`,
    description: 'Модели и валидация на данните',
  },
  {
    name: 'Docker',
    icon: `${IMAGE_ROOT}/technologies/docker.svg`,
    description: 'Предвидими среди и deployment',
  },
  {
    name: 'REST API',
    icon: `${IMAGE_ROOT}/technologies/rest-api.svg`,
    description: 'Интеграции с външни услуги',
  },
  {
    name: 'React Native',
    icon: `${IMAGE_ROOT}/technologies/react-native.svg`,
    description: 'Мобилни приложения',
  },
  { name: 'Vite', icon: `${IMAGE_ROOT}/technologies/vite.svg`, description: 'Бърза разработка и build' },
  {
    name: 'Tailwind CSS',
    icon: `${IMAGE_ROOT}/technologies/tailwind.svg`,
    description: 'Последователна дизайн система',
  },
  { name: 'Nginx', icon: `${IMAGE_ROOT}/technologies/nginx.svg`, description: 'Reverse proxy и HTTPS' },
];

/** Връща изображение за услуга: първо от базата, после от конфигурацията, накрая fallback. */
export function serviceImage(slug: string, fromDb?: string | null): string {
  return fromDb || media.services[slug] || media.placeholders.fallback;
}

export function projectImage(fromDb?: string | null): string {
  return fromDb || media.placeholders.project;
}

export function blogImage(fromDb?: string | null): string {
  return fromDb || media.blog.default;
}
