import { queryOptions } from '@tanstack/react-query';
import type {
  BlogPost,
  BlogSummary,
  CategoryRef,
  FaqItem,
  PageMeta,
  Paginated,
  Project,
  ProjectSummary,
  PublicSettings,
  Service,
  ServiceSummary,
} from '@/types/api';
import { api } from './api';

const MIN = 60_000;

export const publicQueries = {
  settings: () =>
    queryOptions({
      queryKey: ['settings', 'public'],
      queryFn: () => api<PublicSettings>('/settings/public'),
      staleTime: 5 * MIN,
    }),
  services: () =>
    queryOptions({
      queryKey: ['services'],
      queryFn: () => api<ServiceSummary[]>('/services'),
      staleTime: 5 * MIN,
    }),
  service: (slug: string) =>
    queryOptions({
      queryKey: ['services', slug],
      queryFn: () => api<Service>(`/services/${slug}`),
      staleTime: 5 * MIN,
    }),
  projects: (params: { category?: string; featured?: boolean; limit?: number } = {}) =>
    queryOptions({
      queryKey: ['projects', params],
      queryFn: () => api<ProjectSummary[]>('/projects', { query: params }),
      staleTime: 5 * MIN,
    }),
  project: (slug: string) =>
    queryOptions({
      queryKey: ['projects', 'one', slug],
      queryFn: () => api<Project>(`/projects/${slug}`),
      staleTime: 5 * MIN,
    }),
  posts: (params: { page?: number; category?: string } = {}) =>
    queryOptions({
      queryKey: ['blog', params],
      queryFn: () => api<Paginated<BlogSummary>>('/blog', { query: { ...params, limit: 9 } }),
      staleTime: 5 * MIN,
    }),
  post: (slug: string) =>
    queryOptions({
      queryKey: ['blog', 'one', slug],
      queryFn: () => api<BlogPost>(`/blog/${slug}`),
      staleTime: 5 * MIN,
    }),
  faq: () => queryOptions({ queryKey: ['faq'], queryFn: () => api<FaqItem[]>('/faq'), staleTime: 5 * MIN }),
  categories: (type: 'project' | 'blog') =>
    queryOptions({
      queryKey: ['categories', type],
      queryFn: () => api<CategoryRef[]>('/categories', { query: { type } }),
      staleTime: 10 * MIN,
    }),
  meta: (path: string) =>
    queryOptions({
      queryKey: ['seo', path],
      queryFn: () => api<PageMeta>('/seo/meta', { query: { path } }),
      staleTime: 5 * MIN,
      retry: 0,
    }),
};

export interface QuotePayload {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  projectType: string;
  budget?: string;
  timeline?: string;
  message: string;
  consent: true;
  website?: string;
  captchaToken?: string;
  elapsedMs?: number;
  source?: {
    landingPath?: string;
    referrer?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
  };
}

export const submitQuote = (payload: QuotePayload) =>
  api<{ ok: true; id?: string }>('/quotes', { method: 'POST', body: payload });
