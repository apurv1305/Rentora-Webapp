const CACHE_NAME = 'rentora-shell-v9'; // Bumped to force a clean update

// Make sure these paths exactly match your folder structure! (Case-sensitive)
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/Property_Dashboard/Property_Dashboard.html',
    '/Settings_Page/Settings_Page.html',
    '/Offline_Page.html',
    '/Logo_Files/Logo_image.png',
    '/Logo_Files/Logo_name.png',
    '/Logo_Files/Pro_Logo_name_green.png',
    '/Logo_Files/buffer_animation.gif',
    
    // EXTERNAL CDNS TO CACHE
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css',
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js',
    'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap'
];

// Install Event: Tolerant Caching
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('Opened cache, starting tolerant caching...');
            return Promise.allSettled(
                STATIC_ASSETS.map(url => {
                    return cache.add(url).catch(err => {
                        console.warn(`[PWA] Failed to cache: ${url}`, err);
                    });
                })
            );
        })
    );
    self.skipWaiting();
});

// Activate Event: Clean old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((name) => {
                    if (name !== CACHE_NAME) {
                        console.log('[PWA] Deleting old cache:', name);
                        return caches.delete(name);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Fetch Event: Offline Routing
self.addEventListener('fetch', (event) => {
    // Ignore POST requests (Google Apps Script)
    if (event.request.method === 'POST') return;

    // INTERCEPT 1: Page Navigations
    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request).catch(() => {
                // Network failed! First, check if the requested page is in the cache
                return caches.match(event.request).then((cachedResponse) => {
                    if (cachedResponse) {
                        return cachedResponse; // Success! Serve the cached page
                    }
                    // If the specific page isn't cached, THEN show the offline screen
                    return caches.match('/Offline_Page.html');
                });
            })
        );
        return; 
    }

    // INTERCEPT 2: Assets (Images, CSS, JS)
    event.respondWith(
        fetch(event.request).catch(() => {
            return caches.match(event.request);
        })
    );
});
