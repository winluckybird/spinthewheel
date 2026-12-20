import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://spin-the-wheel-web-mvp.pages.dev',
  vite: {
    plugins: [tailwindcss()],
  },
  redirects: {
    '/': '/en/',
  },
});
