import { lazy, type ComponentType } from 'react';
import { createBrowserRouter, Navigate, useParams, type RouteObject } from 'react-router';
import { AdminLayout, AdminRoot } from '@/layouts/AdminLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import HomePage from '@/pages/HomePage';
import NotFoundPage from '@/pages/NotFoundPage';

// Code splitting: всяка страница е отделен chunk; админ панелът не се зарежда за посетителите.
// На сървъра (SSR) се подават директно импортирани страници — вж. entry-server.tsx.
const lazyPages = {
  ServicesPage: lazy(() => import('@/pages/ServicesPage')),
  ServiceDetailPage: lazy(() => import('@/pages/ServiceDetailPage')),
  ProjectsPage: lazy(() => import('@/pages/ProjectsPage')),
  ProjectDetailPage: lazy(() => import('@/pages/ProjectDetailPage')),
  AboutPage: lazy(() => import('@/pages/AboutPage')),
  ProcessPage: lazy(() => import('@/pages/ProcessPage')),
  BlogPage: lazy(() => import('@/pages/BlogPage')),
  BlogPostPage: lazy(() => import('@/pages/BlogPostPage')),
  ContactPage: lazy(() => import('@/pages/ContactPage')),
  RequestSuccessPage: lazy(() => import('@/pages/RequestSuccessPage')),
  PrivacyPolicyPage: lazy(() => import('@/pages/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage }))),
  CookiePolicyPage: lazy(() => import('@/pages/LegalPages').then((m) => ({ default: m.CookiePolicyPage }))),
  TermsPage: lazy(() => import('@/pages/LegalPages').then((m) => ({ default: m.TermsPage }))),
};

export type PublicPages = { [K in keyof typeof lazyPages]: ComponentType };

const LoginPage = lazy(() => import('@/pages/admin/LoginPage'));
const DashboardPage = lazy(() => import('@/pages/admin/DashboardPage'));
const QuotesPage = lazy(() => import('@/pages/admin/QuotesPage'));
const QuoteDetailPage = lazy(() => import('@/pages/admin/QuoteDetailPage'));
const ContentListPage = lazy(() => import('@/pages/admin/ContentListPage'));
const ContentEditPage = lazy(() => import('@/pages/admin/ContentEditPage'));
const SettingsPage = lazy(() => import('@/pages/admin/SettingsPage'));
const AccountPage = lazy(() => import('@/pages/admin/AccountPage'));
const AuditLogPage = lazy(() => import('@/pages/admin/AuditLogPage'));

/** Ключ по ресурс+id, за да се нулира формата при смяна на записа. */
function ContentEditRoute() {
  const { resource, id } = useParams();
  return <ContentEditPage key={`${resource}-${id}`} />;
}

export function buildRoutes(P: PublicPages): RouteObject[] {
  return [
    {
      element: <PublicLayout />,
      children: [
        { index: true, element: <HomePage /> },
        { path: 'services', element: <P.ServicesPage /> },
        { path: 'services/:slug', element: <P.ServiceDetailPage /> },
        { path: 'projects', element: <P.ProjectsPage /> },
        { path: 'projects/:slug', element: <P.ProjectDetailPage /> },
        { path: 'about', element: <P.AboutPage /> },
        { path: 'process', element: <P.ProcessPage /> },
        { path: 'blog', element: <P.BlogPage /> },
        { path: 'blog/:slug', element: <P.BlogPostPage /> },
        { path: 'contact', element: <P.ContactPage /> },
        { path: 'privacy-policy', element: <P.PrivacyPolicyPage /> },
        { path: 'cookie-policy', element: <P.CookiePolicyPage /> },
        { path: 'terms', element: <P.TermsPage /> },
        { path: 'request-success', element: <P.RequestSuccessPage /> },
        { path: '404', element: <NotFoundPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
    {
      path: 'admin',
      element: <AdminRoot />,
      children: [
        { path: 'login', element: <LoginPage /> },
        {
          element: <AdminLayout />,
          children: [
            { index: true, element: <DashboardPage /> },
            { path: 'quotes', element: <QuotesPage /> },
            { path: 'quotes/:id', element: <QuoteDetailPage /> },
            { path: 'settings', element: <SettingsPage /> },
            { path: 'account', element: <AccountPage /> },
            { path: 'audit', element: <AuditLogPage /> },
            { path: ':resource', element: <ContentListPage /> },
            { path: ':resource/:id', element: <ContentEditRoute /> },
            { path: '*', element: <Navigate to="/admin" replace /> },
          ],
        },
      ],
    },
  ];
}

export const routes = buildRoutes(lazyPages);
export const createRouter = () => createBrowserRouter(routes);
