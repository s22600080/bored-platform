/* BORED? 서비스 워커: 한 번 열어 두면 오프라인에서도 실행된다.
 * - 페이지(HTML): 네트워크 우선, 실패하면 저장본
 * - 그 외 정적 파일: 저장본을 먼저 보여 주고 뒤에서 갱신
 * 배포할 때마다 VERSION을 올리면 이전 저장본이 정리된다. */
const VERSION = 'bored-v10';

const SHELL = [
  '/', '/explore/', '/mission/', '/space/', '/history/', '/move/', '/privacy/',
  '/play/bubble-wrap/', '/play/useless-button-100/', '/play/extreme-balance/',
  '/play/one-minute-mystery/', '/play/deep-sea-space-underground/',
  '/play/reaction-test/', '/play/random-question/', '/play/zone-out/',
  '/play/useless-calculator/',
  '/manifest.webmanifest', '/icon-192.png',
];

async function precache() {
  const cache = await caches.open(VERSION);
  const assets = new Set();
  await Promise.all(
    SHELL.map(async (url) => {
      try {
        const res = await fetch(url, { cache: 'reload' });
        if (!res.ok) return;
        await cache.put(url, res.clone());
        if ((res.headers.get('content-type') || '').includes('text/html')) {
          const html = await res.text();
          for (const m of html.matchAll(/\/_next\/static\/[^"'\\\s)]+/g)) assets.add(m[0]);
        }
      } catch { /* 오프라인 설치 실패는 다음 방문에 다시 시도 */ }
    })
  );
  await Promise.all(
    [...assets].map(async (u) => {
      try {
        const res = await fetch(u);
        if (!res.ok) return;
        await cache.put(u, res.clone());
        // CSS 안에서 부르는 글꼴 파일도 함께 저장 (오프라인에서 제목 글꼴 유지)
        if (u.endsWith('.css')) {
          const css = await res.text();
          const fonts = new Set(
            [...css.matchAll(/url\((["']?)(\/_next\/static\/[^)"']+)\1\)/g)].map((m) => m[2])
          );
          await Promise.all([...fonts].map((f) => cache.add(f).catch(() => undefined)));
        }
      } catch { /* 다음 방문에 다시 시도 */ }
    })
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match('/')) || Response.error())
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
