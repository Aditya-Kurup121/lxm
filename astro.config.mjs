import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Set SITE_URL to the real web address when it is known (used by the sitemap and link previews).
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://example.com',
  integrations: [react(), sitemap()],
  devToolbar: { enabled: false },
  vite: {
    // Separate cache for builds, so building never breaks a running dev server.
    cacheDir: process.argv.includes('build') ? 'node_modules/.vite-build' : 'node_modules/.vite',
    plugins: [tailwindcss()],
    build: { chunkSizeWarningLimit: 1200 },
  },
});
