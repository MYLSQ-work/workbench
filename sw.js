// Service Worker - 我的工作台 PWA 离线缓存
const CACHE_NAME = 'workbench-v1';
const ASSETS = [
  './',
  './workbench.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js',
  'https://unpkg.com/chart.js@4.4.0/dist/chart.umd.min.js',
  'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;700&display=swap'
];

// 安装：预缓存核心资源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // 逐个缓存，某个失败不影响其他
      return Promise.allSettled(
        ASSETS.map(url => cache.add(url).catch(() => {}))
      );
    }).then(() => self.skipWaiting())
  );
});

// 激活：清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      );
    }).then(() => self.clients.claim())
  );
});

// 请求拦截：缓存优先，网络兜底
self.addEventListener('fetch', (event) => {
  // 只处理 GET
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      // 网络请求
      return fetch(event.request).then((response) => {
        // 缓存成功的同源响应和 CDN 资源
        if (response && response.status === 200) {
          const url = new URL(event.request.url);
          const isCacheable = url.origin === self.location.origin 
            || url.hostname.includes('jsdelivr.net')
            || url.hostname.includes('unpkg.com')
            || url.hostname.includes('fonts.googleapis.com')
            || url.hostname.includes('fonts.gstatic.com')
            || url.hostname.includes('gstatic.com');
          if (isCacheable) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
        }
        return response;
      }).catch(() => {
        // 离线且无缓存：返回基础离线页
        if (event.request.headers.get('accept')?.includes('text/html')) {
          return caches.match('./workbench.html');
        }
      });
    })
  );
});

// 接收消息：支持手动更新
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});
