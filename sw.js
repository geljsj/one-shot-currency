// 인터넷 없이도 앱이 열리도록 화면을 폰에 저장해 두는 파일. index.html과 같은 폴더에 두세요.
// 저장된 화면을 바로 보여주고, 뒤에서 새 버전을 받아 다음에 열 때 적용합니다.
const CACHE = 'oneshot-currency-v3';
const PAGE = new URL('./', self.location).href;
const EXTRAS = ['logo.png', 'manifest.webmanifest'].map(file => new URL(file, PAGE).href);
const FILES = [PAGE, ...EXTRAS];

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        await cache.add(new Request(PAGE, { cache: 'no-cache' }));
        await Promise.allSettled(EXTRAS.map(url => cache.add(url))); // 이 파일들이 없어도 앱은 동작
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => event.waitUntil((async () => {
    // 이전 버전이 저장해 둔 파일 정리
    for (const name of await caches.keys()) {
        if (name.startsWith('oneshot-currency-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    let url = event.request.url.split(/[?#]/)[0];
    if (url === PAGE + 'index.html') url = PAGE;
    if (!FILES.includes(url)) return; // 환율 요청 등은 그대로 통과

    const update = (async () => {
        const response = await fetch(url, { cache: 'no-cache' });
        if (response.ok) await (await caches.open(CACHE)).put(url, response.clone());
        return response;
    })();
    event.waitUntil(update.catch(() => {}));
    event.respondWith(caches.open(CACHE).then(cache => cache.match(url)).then(saved => saved || update));
});
