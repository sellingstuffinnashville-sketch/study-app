// Study App service worker. App files are precached so the app opens offline. Same-origin files are
// network-first with a short timeout (same pattern as Pull List). CDN libraries (OCR and PDF reader) are cached
// once they are first used. Sync calls to Apps Script are never cached.
const V = 'study-app-v48';
const SHELL = ['./', 'index.html', 'style.css', 'fuzzy.js', 'generator.js', 'reader.js', 'sheets-data.js', 'app.js', 'duck.js', 'duck-muscovy.png', 'mastery.js', 'duck-mask.png', 'acc/tophat.png', 'acc/party.png', 'acc/crown.png', 'acc/beanie.png', 'acc/headbow.png', 'acc/glasses.png', 'acc/shades.png', 'acc/scarf.png', 'acc/bowtie.png', 'acc/tricorn.png', 'acc/redscarf.png', 'acc/treat-bread.png', 'acc/treat-corn.png', 'acc/treat-berries.png', 'acc/treat-worm.png', 'fonts/PressStart2P-Regular.ttf', 'fonts/PixelifySans.ttf',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'sheets/index.json', 'sheets/chapter-7-confederation-and-constitution.json', 'sheets/literature-unit-4-study-guide.json', 'bg-lake.jpg', 'bg-lake-wide.jpg', 'title-music.gif', 'songs/constitutions-song.json', 'songs/two-houses-one-voice.json', 'songs/walk-in-the-spirit.json', 'songs/mango-smoothie.json', 'icons/history.svg', 'icons/karaoke-duck.png', 'icons/literature.svg', 'fonts/LilitaOne-Regular.ttf', 'buttons/multiple_choice.gif', 'buttons/flashcards.gif', 'buttons/true_or_false.gif', 'buttons/fill_in_the_blank.gif', 'buttons/matching.gif', 'buttons/mixed_quiz.gif', 'buttons/study_karaoke.gif', 'sounds/correct.mp3', 'sounds/wrong.mp3', 'sounds/wrong2.mp3'];
const CDN = ['cdn.jsdelivr.net', 'tessdata.projectnaptha.com'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('study-app-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (CDN.includes(u.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(V);
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) { try { await c.put(e.request, r.clone()); } catch (err) {} }
      return r;
    })());
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(V);
    const cached = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await c.match('index.html') : null);
    const net = fetch(e.request, { cache: 'no-store' }).then(r => { if (r.ok) c.put(e.request, r.clone()).catch(() => {}); return r; });
    if (!cached) return net.catch(() => c.match('index.html'));
    const timeout = new Promise(ok => setTimeout(() => ok(null), 3500));
    try { return (await Promise.race([net, timeout])) || cached; } catch (err) { return cached; }
  })());
});
