// 습관 기록장 오프라인 캐시
// 저장된 화면을 먼저 보여 주고, 인터넷이 되면 뒤에서 새 버전을 받아 둠 → 다음에 열 때 반영
// 이 파일은 화면 파일(캐시)만 다룸. 기록이 저장된 localStorage는 건드리지 않음
const CACHE = 'habit-ledger-v2';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
// 이 앱이 만든 이전 버전 캐시만 지움 (같은 주소의 다른 앱 캐시는 건드리지 않음)
const cleanup = () => caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('habit-ledger-') && k !== CACHE).map(k => caches.delete(k))));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(cleanup().then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return; // 구글 폰트 등 외부 요청은 그대로 통과
  // 버전이 바뀌는 순간 이전 버전이 캐시를 다시 만들 수 있어, 앱을 열 때마다 한 번 더 정리
  if (req.mode === 'navigate') e.waitUntil(cleanup());
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || c.match('./index.html');
  }));
});
