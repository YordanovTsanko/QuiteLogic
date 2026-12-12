/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/** Preload на кирилския шрифт (най-използваният) — по-ранно рендериране на текста без разместване. */
function preloadCyrillicFont(): Plugin {
  return {
    name: 'preload-cyrillic-font',
    apply: 'build',
    transformIndexHtml(html, ctx) {
      const font = Object.keys(ctx.bundle ?? {}).find((f) =>
        /manrope-cyrillic-wght-normal.*\.woff2$/.test(f),
      );
      if (!font) return html;
      return html.replace(
        '</title>',
        `</title>\n    <link rel="preload" href="/${font}" as="font" type="font/woff2" crossorigin>`,
      );
    },
  };
}

export default defineConfig(({ mode, isSsrBuild }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.VITE_DEV_API_PROXY ?? 'http://localhost:5000';

  return {
    plugins: [react(), tailwindcss(), preloadCyrillicFont()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': { target: apiTarget, changeOrigin: false },
        '/sitemap.xml': { target: apiTarget, changeOrigin: false },
      },
    },
    preview: {
      port: 4173,
      proxy: {
        '/api': { target: apiTarget, changeOrigin: false },
        '/sitemap.xml': { target: apiTarget, changeOrigin: false },
      },
    },
    // SSR bundle-ът е самостоятелен (всички зависимости вградени) — сървърният Docker образ
    // не се нуждае от клиентските npm пакети.
    ssr: { noExternal: true, target: 'node' },
    build: {
      target: 'es2022',
      copyPublicDir: !isSsrBuild,
      // Без modulepreload: HTML-ът (SSR) се показва веднага, а JS chunk-овете се зареждат след това.
      modulePreload: false,
      sourcemap: false,
      cssCodeSplit: true,
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          // Само React ядрото е в отделен дългоживеещ chunk; останалото се разделя автоматично
          // по маршрути (графиките и markdown не се зареждат на публичните страници).
          manualChunks(id: string) {
            if (/node_modules\/(react|react-dom|scheduler|react-router)\//.test(id)) return 'react';
            return undefined;
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      globals: false,
      setupFiles: ['./vitest.setup.ts'],
      css: false,
      include: ['src/**/*.test.{ts,tsx}'],
    },
  };
});
