import { hydrate } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { AppProviders, createQueryClient } from '@/app/providers';
import { createRouter } from '@/app/router';
import '@/styles/index.css';

const container = document.getElementById('root') as HTMLElement;
const router = createRouter();
const queryClient = createQueryClient();

// Данните, заредени от сървъра при SSR (JSON блок, не се изпълнява като скрипт).
const stateEl = document.getElementById('__RQ_STATE');
if (stateEl?.textContent) {
  try {
    hydrate(queryClient, JSON.parse(stateEl.textContent));
  } catch {
    /* повредени данни → клиентът ги зарежда сам */
  }
}

const app = (
  <StrictMode>
    <AppProviders client={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>
);

// Публичните страници идват рендерирани от сървъра (data-ssr) → hydration; иначе клиентски рендер.
if (container.dataset.ssr === '1') {
  hydrateRoot(container, app, {
    onRecoverableError: (error) => console.warn('Hydration:', error),
  });
} else {
  createRoot(container).render(app);
}
