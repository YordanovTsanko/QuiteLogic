export interface CategoryRef {
  _id: string;
  name: string;
  slug: string;
}

export interface Seo {
  title?: string;
  description?: string;
  ogImage?: string;
  noindex?: boolean;
}

export interface ServiceSummary {
  _id: string;
  slug: string;
  title: string;
  shortDescription: string;
  icon: string;
  image?: string;
  features?: string[];
  technologies?: string[];
  order?: number;
}

export interface Service extends ServiceSummary {
  features: string[];
  technologies: string[];
  description: string;
  deliverables: string[];
  faq: { question: string; answer: string }[];
  seo?: Seo;
  related?: ServiceSummary[];
}

export interface ProjectSummary {
  _id: string;
  slug: string;
  title: string;
  summary: string;
  technologies: string[];
  image?: string;
  isPlaceholder?: boolean;
  featured?: boolean;
  category?: CategoryRef | null;
}

export interface Project extends ProjectSummary {
  description: string;
  challenge: string;
  solution: string;
  gallery: string[];
  liveUrl?: string;
  seo?: Seo;
  related?: ProjectSummary[];
}

export interface BlogSummary {
  _id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage?: string;
  category?: CategoryRef | null;
  tags?: string[];
  readingMinutes: number;
  publishedAt?: string;
  authorName?: string;
}

export interface BlogPost extends BlogSummary {
  content: string;
  seo?: Seo;
  related?: BlogSummary[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface FaqItem {
  _id: string;
  question: string;
  answer: string;
}

export interface AdSlot {
  key: string;
  placement: string;
  provider: 'adsense' | 'custom' | 'partner';
  enabled: boolean;
  adsenseSlotId?: string;
  imageUrl?: string;
  linkUrl?: string;
  alt?: string;
  label?: string;
}

export interface PublicSettings {
  appUrl: string;
  company: {
    name: string;
    legalName?: string;
    eik?: string;
    vatNumber?: string;
    address?: string;
    city?: string;
    country: string;
    email?: string;
    phone?: string;
    workingHours?: string;
    description: string;
  };
  social: { facebook?: string; instagram?: string; linkedin?: string; youtube?: string };
  seo: { titleSuffix: string; defaultDescription: string; defaultOgImage: string };
  integrations: {
    googleAnalyticsId?: string;
    googleTagManagerId?: string;
    googleAdsId?: string;
    googleAdsConversionLabel?: string;
    metaPixelId?: string;
  };
  ads: { enabled: boolean; adsenseClientId?: string; slots: AdSlot[] };
  captcha: { enabled: boolean; provider: 'turnstile' | 'hcaptcha' | 'recaptcha'; siteKey?: string };
  cookieConsentVersion: number;
}

export interface PageMeta {
  status: number;
  title: string;
  description: string;
  canonical: string;
  ogImage: string;
  ogType: 'website' | 'article';
  noindex: boolean;
  jsonLd: Record<string, unknown>[];
  publishedTime?: string;
  modifiedTime?: string;
}

export interface ApiErrorBody {
  error?: { code?: string; message?: string; details?: { fields?: Record<string, string> } };
}
