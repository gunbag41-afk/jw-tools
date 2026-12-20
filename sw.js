// 지Woon's 현장 도구 — 오프라인 모드
// 인터넷이 될 때 앱 파일을 휴대폰에 저장해 두고, 신호가 없으면 저장본으로 열어요.
const VER = 'jw-v42';
const SHELL = ['./', 'index.html', 'cad.html', 'share.html', 'pc.html', 'maker.html',
  'cad.webmanifest', 'share.webmanifest', 'pc.webmanifest',
  'icon-cad-192.png', 'icon-cad-512.png', 'icon-share-192.png', 'icon-share-512.png'];
const RUNTIME_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('jw-') && k !== VER && k !== 'jw-img').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 1) 앱 화면: 인터넷이 되면 새 버전, 안 되면 저장본
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VER).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
    return;
  }
  // 2) 글꼴·변환기: 한 번 받으면 저장본 사용
  if (RUNTIME_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VER).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  // 3) 공유함 사진(jpg)만 저장해서 신호 없을 때도 보이게
  if (url.pathname.includes('/storage/v1/object/public/files/') && url.pathname.endsWith('.jpg')) {
    e.respondWith(caches.open('jw-img').then(c => c.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) c.put(req, res.clone());
      return res;
    }))));
  }
});
