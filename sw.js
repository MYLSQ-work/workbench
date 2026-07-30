// Service Worker - 我的工作台 PWA 离线缓存 v2
// 所有关键资源（HTML/JS/CSS/Chart.js）已内联到一个文件，离线 100% 可用
const CACHE_NAME = 'workbench-v2';
const CORE_ASSETS = [
  './',
  './workbench.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

// 安装：立即预缓存核心资源（全是本地文件，必定成功）
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => 
      cache.addAll(CORE_ASSETS)
    ).then(() => self.skipWaiting())
  );
});

// 激活：清理旧缓存，立即接管
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => 
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 请求拦截：缓存优先，离线时完全可用
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      
      return fetch(event.request).then(response => {
        // 缓存成功响应
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // 离线兜底：HTML 请求返回主页面
        if (event.request.headers.get('accept')?.includes('text/html')) {
          return caches.match('./workbench.html');
        }
      });
    })
  );
});
