import type { QuoteStatus } from '@/config/site';
import type { Paginated } from '@/types/api';
import { api, downloadFile } from './api';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface SessionResponse {
  admin: AdminUser;
  csrfToken: string;
}

export const adminApi = {
  login: (email: string, password: string) =>
    api<SessionResponse>('/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => api<void>('/auth/logout', { method: 'POST' }),
  session: () => api<SessionResponse>('/auth/session'),
  changePassword: (currentPassword: string, newPassword: string) =>
    api<{ ok: true; revokedSessions: number }>('/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    }),

  dashboard: (days: number) => api<Dashboard>('/admin/dashboard', { query: { days } }),

  quotes: (q: QuoteListQuery) => api<Paginated<QuoteListItem>>('/admin/quotes', { query: { ...q } }),
  quote: (id: string) => api<QuoteDetail>(`/admin/quotes/${id}`),
  updateQuote: (id: string, body: { status?: QuoteStatus; isRead?: boolean }) =>
    api<QuoteDetail>(`/admin/quotes/${id}`, { method: 'PATCH', body }),
  addNote: (id: string, text: string) =>
    api<QuoteDetail>(`/admin/quotes/${id}/notes`, { method: 'POST', body: { text } }),
  deleteNote: (id: string, noteId: string) =>
    api<QuoteDetail>(`/admin/quotes/${id}/notes/${noteId}`, { method: 'DELETE' }),
  deleteQuote: (id: string) => api<void>(`/admin/quotes/${id}`, { method: 'DELETE' }),
  retryNotify: (id: string) => api<QuoteDetail>(`/admin/quotes/${id}/notify`, { method: 'POST' }),
  exportQuotes: (status: string) =>
    downloadFile(
      '/admin/quotes/export.csv',
      { status },
      `zapitvaniya-${new Date().toISOString().slice(0, 10)}.csv`,
    ),

  list: <T>(resource: string, q: Record<string, string | number | undefined>) =>
    api<Paginated<T>>(`/admin/${resource}`, { query: q }),
  get: <T>(resource: string, id: string) => api<T>(`/admin/${resource}/${id}`),
  create: <T>(resource: string, body: unknown) => api<T>(`/admin/${resource}`, { method: 'POST', body }),
  update: <T>(resource: string, id: string, body: unknown) =>
    api<T>(`/admin/${resource}/${id}`, { method: 'PUT', body }),
  remove: (resource: string, id: string) => api<void>(`/admin/${resource}/${id}`, { method: 'DELETE' }),

  settings: () => api<AdminSettingsResponse>('/admin/settings'),
  saveSettings: (body: unknown) => api<AdminSettingsResponse>('/admin/settings', { method: 'PUT', body }),
  testSmtp: () => api<{ ok: boolean; configured: boolean }>('/admin/settings/test-smtp', { method: 'POST' }),
  audit: (page: number) => api<Paginated<AuditEntry>>('/admin/audit-log', { query: { page, limit: 30 } }),
};

export interface QuoteListQuery {
  page: number;
  limit?: number;
  status?: string;
  unread?: string;
  q?: string;
  sort?: string;
  projectType?: string;
}

export interface QuoteListItem {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  projectType: string;
  budget?: string;
  timeline?: string;
  message: string;
  status: QuoteStatus;
  isRead: boolean;
  createdAt: string;
  notification?: { status: 'pending' | 'sent' | 'failed' | 'skipped'; attempts: number; lastError?: string };
}

export interface QuoteDetail extends QuoteListItem {
  notes: { _id: string; text: string; authorName?: string; createdAt: string }[];
  consent: { accepted: boolean; acceptedAt: string; policyVersion?: string };
  source?: {
    landingPath?: string;
    referrerHost?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
  };
  archivedAt?: string;
  updatedAt: string;
}

export interface Bucket {
  key: string;
  count: number;
  label?: string;
}

export interface Dashboard {
  periodDays: number;
  generatedAt: string;
  views: { total: number; today: number; last7: number; last30: number; period: number };
  visits: { period: number };
  uniqueVisitors: { period: number; note: string };
  quotes: { total: number; new: number; unread: number; period: number; conversionRate: number | null };
  topPages: Bucket[];
  topServices: Bucket[];
  topProjects: Bucket[];
  sources: Bucket[];
  referrers: Bucket[];
  devices: Bucket[];
  campaigns: Bucket[];
  events: Record<string, number>;
  series: { date: string; views: number; visits: number; quotes: number }[];
}

export interface AuditEntry {
  _id: string;
  adminEmail?: string;
  action: string;
  entity?: string;
  entityId?: string;
  summary?: string;
  success: boolean;
  ipAnon?: string;
  createdAt: string;
}

export interface AdminSettingsResponse {
  stored: Record<string, unknown>;
  effective: {
    company: Record<string, string | undefined>;
    social: Record<string, string | undefined>;
    seo: { defaultTitle: string; titleSuffix: string; defaultDescription: string; defaultOgImage: string };
    integrations: Record<string, string | undefined>;
    ads: { enabled: boolean; adsenseClientId?: string; slots: unknown[] };
  };
  environment: {
    smtpConfigured: boolean;
    captchaEnabled: boolean;
    captchaProvider: string;
    notificationEmail: string | null;
    clientConfirmation: boolean;
    backupEnabled: boolean;
    analyticsRetentionDays: number;
    nodeEnv: string;
  };
}
