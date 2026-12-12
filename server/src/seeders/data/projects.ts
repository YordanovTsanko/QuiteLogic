/**
 * ПРИМЕРНИ (placeholder) проекти. Те НЕ са реални клиенти — маркирани са с isPlaceholder: true
 * и на сайта се показват с етикет „Примерен проект“. Заменете ги с реалните си проекти от администрацията.
 */
export const projectCategoriesSeed = [
  { name: 'Онлайн магазини', slug: 'onlayn-magazini', type: 'project', order: 1 },
  { name: 'Бизнес системи', slug: 'biznes-sistemi', type: 'project', order: 2 },
  { name: 'Мобилни приложения', slug: 'mobilni-prilozheniya', type: 'project', order: 3 },
  { name: 'Уебсайтове', slug: 'uebsayti', type: 'project', order: 4 },
] as const;

export const blogCategoriesSeed = [
  { name: 'Уебсайтове', slug: 'uebsayti', type: 'blog', order: 1 },
  { name: 'Бизнес софтуер', slug: 'biznes-softuer', type: 'blog', order: 2 },
  { name: 'SEO и маркетинг', slug: 'seo-i-marketing', type: 'blog', order: 3 },
] as const;

const note =
  '\n\n> Това е примерен проект, който показва типа решения, които изграждаме. Мястото е подготвено за реален проект от портфолиото.';

export const projectsSeed = [
  {
    slug: 'primeren-onlayn-magazin',
    title: 'Онлайн магазин със складова интеграция',
    categorySlug: 'onlayn-magazini',
    summary:
      'Концепция за онлайн магазин с бърз каталог, филтри, плащане с карта и автоматична синхронизация на наличностите.',
    description: `Примерът показва магазин, при който каталогът, наличностите и поръчките се синхронизират със складовата система, а клиентът завършва поръчка в три стъпки.${note}`,
    challenge: 'Ръчно обновяване на наличности, бавен сайт на мобилни устройства и сложен процес на поръчка.',
    solution:
      'Бърз каталог с филтри, синхронизация на наличностите по API, поръчка в три стъпки и административен панел за обработка.',
    technologies: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'REST API'],
    image: '/images/projects/ecommerce-store.svg',
    gallery: ['/images/projects/ecommerce-store.svg', '/images/placeholders/project-detail.svg'],
    featured: true,
    order: 1,
  },
  {
    slug: 'primerna-sistema-za-avtoservis',
    title: 'Система за управление на автосервиз',
    categorySlug: 'biznes-sistemi',
    summary:
      'Концепция за система с работни карти, график на механиците, история на автомобилите и известия към клиентите.',
    description: `Примерът показва как сервизът може да проследява всяка поръчка от приемането на автомобила до издаването му, с история на ремонтите и автоматични известия.${note}`,
    challenge: 'Хартиени работни карти, трудно проследяване на статуса и липса на история за автомобилите.',
    solution:
      'Дигитални работни карти, табло с натоварването на механиците, история по регистрационен номер и SMS/имейл известия.',
    technologies: ['React', 'TypeScript', 'Node.js', 'MongoDB'],
    image: '/images/projects/auto-service-system.svg',
    gallery: ['/images/projects/auto-service-system.svg'],
    featured: true,
    order: 2,
  },
  {
    slug: 'primerna-platforma-za-rezervatsii',
    title: 'Платформа за онлайн резервации',
    categorySlug: 'biznes-sistemi',
    summary:
      'Концепция за календар за резервации с няколко служители, онлайн потвърждение и автоматични напомняния.',
    description: `Примерът показва система, в която клиентите избират услуга, служител и свободен час, а бизнесът управлява графика от един панел.${note}`,
    challenge: 'Резервации по телефона, двойно записани часове и много неявявания.',
    solution:
      'Онлайн календар в реално време, правила за работно време и почивки, напомняния и отчет за натовареността.',
    technologies: ['React', 'TypeScript', 'Node.js', 'MongoDB'],
    image: '/images/projects/booking-platform.svg',
    gallery: ['/images/projects/booking-platform.svg'],
    featured: true,
    order: 3,
  },
  {
    slug: 'primerna-crm-sistema',
    title: 'CRM система за търговски екип',
    categorySlug: 'biznes-sistemi',
    summary: 'Концепция за CRM с етапи на сделките, задачи, напомняния и табло с ключови показатели.',
    description: `Примерът показва CRM, изградена около реалния търговски процес: от първия контакт до подписания договор.${note}`,
    challenge:
      'Клиентската информация е разпръсната в таблици и имейли; няма видимост върху етапа на сделките.',
    solution: 'Единна база с клиенти, kanban изглед на сделките, задачи с напомняния и табло с конверсии.',
    technologies: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Mongoose'],
    image: '/images/projects/crm-dashboard.svg',
    gallery: ['/images/projects/crm-dashboard.svg'],
    featured: true,
    order: 4,
  },
  {
    slug: 'primerno-mobilno-prilozhenie',
    title: 'Мобилно приложение за лоялна програма',
    categorySlug: 'mobilni-prilozheniya',
    summary: 'Концепция за мобилно приложение с дигитална карта за лоялност, промоции и push известия.',
    description: `Примерът показва приложение, което замества пластмасовата карта за лоялност и позволява персонални оферти.${note}`,
    challenge: 'Ниска ангажираност на клиентите и липса на данни за повторните покупки.',
    solution:
      'Дигитална карта, точки и награди, персонализирани промоции и известия, свързани с касовата система.',
    technologies: ['React Native', 'TypeScript', 'Node.js', 'REST API'],
    image: '/images/projects/mobile-app.svg',
    gallery: ['/images/projects/mobile-app.svg'],
    featured: true,
    order: 5,
  },
  {
    slug: 'primeren-korporativen-uebsayt',
    title: 'Корпоративен уебсайт с блог',
    categorySlug: 'uebsayti',
    summary: 'Концепция за корпоративен сайт с ясна структура на услугите, блог и формуляр за запитване.',
    description: `Примерът показва сайт, проектиран около целта на посетителя — да разбере какво предлага фирмата и да изпрати запитване.${note}`,
    challenge: 'Остарял сайт, бавно зареждане и почти никакви запитвания от него.',
    solution:
      'Нова структура на съдържанието, бърза техническа основа, техническо SEO и проследяване на запитванията.',
    technologies: ['React', 'TypeScript', 'Node.js', 'MongoDB'],
    image: '/images/projects/corporate-website.svg',
    gallery: ['/images/projects/corporate-website.svg'],
    featured: true,
    order: 6,
  },
];
