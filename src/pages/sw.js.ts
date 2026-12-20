import type { APIRoute } from 'astro';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { toolPaths } from '../lib/presets';

async function collectFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const absolute = path.join(root, entry.name);
      if (entry.isDirectory()) return collectFiles(absolute);
      return [absolute];
    }),
  );
  return files.flat();
}

async function buildId(): Promise<string> {
  const root = process.cwd();
  const sourceFiles = await collectFiles(path.join(root, 'src'));
  const fixedFiles = [
    'package.json',
    'package-lock.json',
    'astro.config.mjs',
    'public/manifest.webmanifest',
    'public/icons/icon-192.png',
    'public/icons/icon-512.png',
  ].map((file) => path.join(root, file));

  const hash = createHash('sha256');
  for (const file of [...sourceFiles, ...fixedFiles].sort()) {
    hash.update(path.relative(root, file));
    hash.update(await readFile(file));
  }
  return hash.digest('hex').slice(0, 12);
}

export const GET: APIRoute = async () => {
  const cacheName = `spin-the-wheel-${await buildId()}`;
  const precacheUrls = ['/en/', ...toolPaths, '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

  const body = `const CACHE_PREFIX = 'spin-the-wheel-';
const CACHE_NAME = '${cacheName}';
const PRECACHE_URLS = ${JSON.stringify(precacheUrls)};
const NAVIGATION_FALLBACK = '/en/';
const EXCLUDED_PATHS = ['/sitemap.xml', '/robots.txt', '/sw.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(async () => {
        const clients = await self.clients.matchAll({ type: 'window' });
        for (const client of clients) client.postMessage({ type: 'UPDATE_AVAILABLE' });
        await self.skipWaiting();
      }),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || EXCLUDED_PATHS.includes(url.pathname)) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'PRECACHE_ASSETS' && Array.isArray(data.urls)) {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) => cache.addAll(
        data.urls.filter((url) => {
          try {
            return new URL(url, self.location.origin).origin === self.location.origin;
          } catch {
            return false;
          }
        }),
      )),
    );
  }

  if (data.type === 'SKIP_WAITING') self.skipWaiting();
});
`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Service-Worker-Allowed': '/',
    },
  });
};
