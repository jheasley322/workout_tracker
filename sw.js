// Opens instantly from the phone's copy, online or not.
const CACHE = 'silverback-v1';
const ART = ['buddy_0', 'buddy_1', 'buddy_2', 'bg_gym', 'bg_jungle', 'bg_moon', 'icon-180',
  ...['sweatband', 'cap', 'beanie', 'viking', 'crown', 'ninja', 'astro', 'wizard', 'laurel'].map(n => 'hat_' + n),
  'eyes_shades', 'eyes_goggles', 'eyes_visor', 'neck_chain', 'neck_medal', 'neck_whistle', 'hand_dumbbell', 'hand_shaker', 'hand_trophy',
  ...['cat', 'dog', 'robot', 'dragon'].map(n => 'pet_' + n),
  ...['dumbbell', 'elephant', 'flame', 'plates', 'bolt', 'sneaker', 'oar', 'wheel', 'heart', 'compass', 'target', 'sun', 'boot', 'backpack', 'medal', 'stopwatch'].map(n => 'badge_' + n)];
const SHELL = ['./', 'css/app.css', 'manifest.webmanifest', ...['app', 'data', 'calc', 'store', 'hevy', 'buddy', 'charts'].map(n => `js/${n}.js`), ...ART.map(n => `assets/${n}.png`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('silverback-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Bump CACHE on every release: files are only replaced as one complete set, never mixed between versions.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
