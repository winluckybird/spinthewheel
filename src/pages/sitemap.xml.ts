import type { APIRoute } from 'astro';
import { toolPaths } from '../lib/presets';

export const GET: APIRoute = () => {
  const paths = ['/en/', ...toolPaths];
  const urls = paths
    .map((path) => `<url><loc>${new URL(path, import.meta.env.SITE).toString()}</loc></url>`)
    .join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;

  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
