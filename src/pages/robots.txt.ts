import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  const sitemap = new URL('/sitemap.xml', import.meta.env.SITE).toString();
  const body = `User-agent: *\nAllow: /\nSitemap: ${sitemap}\n`;

  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
