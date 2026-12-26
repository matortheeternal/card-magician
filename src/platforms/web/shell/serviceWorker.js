const BUILD_ID = '__CARD_MAGICIAN_BUILD__';
const CACHE_NAME = `card-magician-shell-${BUILD_ID}`;
const SHELL_URLS = [
    '/', '/index.html', '/js/shell.js', '/js/main.js', '/css/main.css',
    '/manifest.webmanifest', '/favicon.ico', '/icons/icon-192.png', '/icons/icon-512.png'
];
const SHELL_PREFIXES = ['/assets/icons/', '/icons/'];

function isShellRequest(request) {
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== self.location.origin) return false;
    if (url.search) return false;
    return SHELL_URLS.includes(url.pathname)
        || SHELL_PREFIXES.some(prefix => url.pathname.startsWith(prefix));
}

async function precache() {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(SHELL_URLS);
}

async function removeOldCaches() {
    const names = await caches.keys();
    const stale = names.filter(name => name !== CACHE_NAME);
    await Promise.all(stale.map(name => caches.delete(name)));
}

async function networkFirst(request) {
    const cache = await caches.open(CACHE_NAME);
    try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
    } catch (error) {
        const cached = await cache.match(request);
        if (cached) return cached;
        throw error;
    }
}

self.addEventListener('install', event => {
    event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(removeOldCaches().then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
    if (!isShellRequest(event.request)) return;
    event.respondWith(networkFirst(event.request));
});
