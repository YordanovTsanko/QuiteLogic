import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { adminApi, type AdminUser } from '@/services/admin';
import { ApiError, setCsrfToken, setUnauthorizedHandler } from '@/services/api';

interface AuthValue {
  admin: AdminUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

const SESSION_KEY = ['admin', 'session'];

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: SESSION_KEY,
    queryFn: async () => {
      try {
        const s = await adminApi.session();
        setCsrfToken(s.csrfToken);
        return s.admin;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
    staleTime: 5 * 60_000,
    retry: 0,
  });

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setCsrfToken(undefined);
      qc.setQueryData(SESSION_KEY, null);
      navigate('/admin/login', { replace: true });
    });
    return () => setUnauthorizedHandler(undefined);
  }, [qc, navigate]);

  const login = useCallback(
    async (email: string, password: string) => {
      const s = await adminApi.login(email, password);
      setCsrfToken(s.csrfToken);
      qc.setQueryData(SESSION_KEY, s.admin);
    },
    [qc],
  );

  const logout = useCallback(async () => {
    try {
      await adminApi.logout();
    } finally {
      setCsrfToken(undefined);
      qc.removeQueries({ queryKey: ['admin'] });
      qc.setQueryData(SESSION_KEY, null);
      navigate('/admin/login', { replace: true });
    }
  }, [qc, navigate]);

  const value = useMemo(
    () => ({ admin: data ?? null, loading: isLoading, login, logout }),
    [data, isLoading, login, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAdminAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAdminAuth трябва да е в AdminAuthProvider');
  return ctx;
}
