import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, m } from 'motion/react';
import {
  BookOpen,
  ExternalLink,
  FolderKanban,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  ListTree,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  Sparkles,
  UserCog,
  X,
} from 'lucide-react';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { LogoMark } from '@/components/layout/Logo';
import { CustomScrollbar } from '@/components/ui/CustomScrollbar';
import { PageSpinner } from '@/components/ui/Spinner';
import { AdminAuthProvider, useAdminAuth } from '@/hooks/useAdminAuth';
import { useLockBodyScroll } from '@/hooks/useMisc';
import { adminApi } from '@/services/admin';
import { cn } from '@/utils/cn';

const NAV = [
  { to: '/admin', label: 'Табло', icon: LayoutDashboard, end: true },
  { to: '/admin/quotes', label: 'Запитвания', icon: Inbox, badge: true },
  { to: '/admin/services', label: 'Услуги', icon: Sparkles },
  { to: '/admin/projects', label: 'Проекти', icon: FolderKanban },
  { to: '/admin/categories', label: 'Категории', icon: ListTree },
  { to: '/admin/blog', label: 'Блог', icon: BookOpen },
  { to: '/admin/faq', label: 'Въпроси (FAQ)', icon: HelpCircle },
  { to: '/admin/settings', label: 'Настройки', icon: Settings },
  { to: '/admin/audit', label: 'Журнал', icon: ScrollText },
  { to: '/admin/account', label: 'Профил', icon: UserCog },
];

function useNoIndex() {
  useEffect(() => {
    let m = document.head.querySelector('meta[name="robots"]');
    if (!m) {
      m = document.createElement('meta');
      m.setAttribute('name', 'robots');
      document.head.appendChild(m);
    }
    m.setAttribute('content', 'noindex, nofollow');
    document.title = 'Администрация';
  }, []);
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const navRef = useRef<HTMLElement>(null);
  const { admin, logout } = useAdminAuth();
  const { data } = useQuery({
    queryKey: ['admin', 'quotes', 'unread-count'],
    queryFn: () => adminApi.quotes({ page: 1, limit: 1, unread: 'true', status: 'active' }),
    refetchInterval: 60_000,
  });
  const unread = data?.total ?? 0;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <LogoMark className="size-9" />
        <div>
          <p className="text-sm font-extrabold">Администрация</p>
          <p className="max-w-[10rem] truncate text-xs text-fg-dim">{admin?.email}</p>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        <nav
          ref={navRef}
          aria-label="Администрация"
          className="h-full overflow-y-auto px-3 data-has-bar:pr-5"
        >
          <ul className="space-y-1">
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  end={n.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors',
                      isActive
                        ? 'bg-brand/20 text-fg shadow-[inset_0_0_0_1px_rgba(139,92,246,.35)]'
                        : 'text-fg-muted hover:bg-white/[0.05] hover:text-fg',
                    )
                  }
                >
                  <n.icon className="size-4.5 shrink-0" aria-hidden />
                  <span className="flex-1">{n.label}</span>
                  {n.badge && unread > 0 && (
                    <span
                      className="rounded-full bg-magenta px-2 py-0.5 text-xs font-extrabold text-ink-900"
                      aria-label={`${unread} непрочетени`}
                    >
                      {unread}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <CustomScrollbar target={navRef} />
      </div>
      <div className="space-y-1 border-t border-white/[0.06] p-3">
        <a
          href="/"
          target="_blank"
          rel="noopener"
          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-fg-muted hover:bg-white/[0.05] hover:text-fg"
        >
          <ExternalLink className="size-4.5" aria-hidden /> Към сайта
        </a>
        <button
          type="button"
          onClick={() => void logout()}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-fg-muted hover:bg-danger/10 hover:text-danger"
        >
          <LogOut className="size-4.5" aria-hidden /> Изход
        </button>
      </div>
    </div>
  );
}

function Shell() {
  const { admin, loading } = useAdminAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useLockBodyScroll(open);
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }
  useNoIndex();

  if (loading) return <PageSpinner />;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: pathname }} />;

  return (
    <div className="min-h-dvh bg-ink-950 lg:grid lg:grid-cols-[16.5rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh border-r border-white/[0.06] bg-ink-900 lg:block">
        <Sidebar />
      </aside>

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.06] bg-ink-900/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-8" />
          <span className="font-extrabold">Администрация</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid size-11 place-items-center rounded-xl border border-white/10"
          aria-label="Отвори менюто"
          aria-expanded={open}
        >
          <Menu className="size-5" />
        </button>
      </header>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <m.div
              className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <m.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-y-0 left-0 w-[min(18rem,85vw)] border-r border-white/[0.06] bg-ink-900"
              role="dialog"
              aria-modal="true"
              aria-label="Меню на администрацията"
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute top-4 right-3 grid size-10 place-items-center rounded-xl text-fg-muted hover:bg-white/10"
                aria-label="Затвори менюто"
              >
                <X className="size-5" />
              </button>
              <Sidebar onNavigate={() => setOpen(false)} />
            </m.aside>
          </div>
        )}
      </AnimatePresence>

      <main id="main" className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <ErrorBoundary>
          <Suspense fallback={<PageSpinner />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  );
}

/** Защитената обвивка на администрацията (изисква вход). */
export const AdminLayout = Shell;

/** Корен на /admin: auth контекст + noindex за всички административни страници (вкл. вход). */
export function AdminRoot() {
  useNoIndex();
  return (
    <AdminAuthProvider>
      <Outlet />
    </AdminAuthProvider>
  );
}

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
