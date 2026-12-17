// Duck pond rewards. A pixel duck lives at the bottom of the app. Correct answers earn coins and XP.
// Everything is saved on this phone in localStorage. No accounts and no shared leaderboard.
'use strict';
(function () {
  const KEY = 'btt-duck-v1';
  const W = 45, H = 45;
  // Base sprite. K outline, H head, F face, e eye shine, k eye, Y bill, B body, b body shade, W wing, L feet.
  const SPRITE = [
    '.............................................',
    '.............................................',
    '.............................................',
    '.............................................',
    '.............................................',
    '.............................................',
    '.................KKKKKK......................',
    '...............KKHHHHHHKK....................',
    '..............KHHhHHHHHHHK...................',
    '.............KHHhHHHHHHHHHK..................',
    '............KHHHHHHHHHHHHHHK.................',
    '............KHHHFFFFFFFFHHK..................',
    '...........KHHFFwwwwwFFFFHK..................',
    '...........KHFFFwweeewFFFKKKK................',
    '...........KHFFFwekkeFFFFKYYYYKK.............',
    '...........KHFFFFekkeFFFFKYYYYYYK............',
    '...........KHFFFFFkkFFFFFKYYYyYYYYK..........',
    '...........KHFFFfFFFFFfffKYYkYYYYYYK.........',
    '...........KHFFfFFffFFFfFKYYYYYyYYYK.........',
    '............KHFFFFFFFFFFK.KKYYYYYKK..........',
    '............KHHFFFFFFFHK...KKYYKK............',
    '.............KHHFFFFFHK......KKK.............',
    '..............KHHHHHHK.......................',
    '..............KHHHHHHK.......................',
    '.............KBBnnnBBBK......................',
    '............KBBBBBBBBBBK.....................',
    '...........KBBcBBBBBBBBBK....................',
    '....KKK...KBBBBBBBBBBBBBBK...................',
    '...KBBBK.KBBBBcBBBBBBBBBBBBK.................',
    '..KBBBBBKKBBBBBBBBBBBBBBBBBK.................',
    '..KBBBBBBBBBBBBBBBBBBBBBBBBK.................',
    '...KBBBWWWWWWWWBBBBBcBBBBBBBK................',
    '...KBBWWWWWWWWWWBBBBBBBBBBBBK................',
    '...KBBWWsWWsWWWWBBBBBBBBBBBK.................',
    '....KBWWWWWWWWWWBBBBBcBBBBK..................',
    '....KBBWWssWWsWWBBBBBBBBBK...................',
    '.....KBBWWWWWWWBBBBBBBBBK....................',
    '.....KBBBWWWWBBBBBBBBBBK.....................',
    '......KBBBBBBBBBBBBBBBK......................',
    '.......KbBBBBBBBBBBBbK.......................',
    '........KbbbbbbbbbbbbK.......................',
    '.........KKKKKKKKKKKK........................',
    '...........LLL....LLL........................',
    '..........LLLLL..LLLLL.......................',
    '..........lLlLl..lLlLl.......................'
  ];
  const DUCKS = [
    { id: 'muscovy', name: 'Muscovy', price: 0, c: { H: '#2a2530', F: '#d8383c', B: '#2a2530', W: '#f2f0ea', Y: '#f0a7a0', L: '#e08a3a' } },
    { id: 'mallard', name: 'Mallard', price: 150, c: { H: '#1f8a4c', F: '#2bb365', B: '#9a7b5c', W: '#c9c4bc', Y: '#e8c23a', L: '#f08a24' } },
    { id: 'rubber', name: 'Rubber duck', price: 200, c: { H: '#ffd23f', F: '#ffd23f', B: '#ffd23f', W: '#ffe680', Y: '#ff7a1a', L: '#ff7a1a' } },
    { id: 'snow', name: 'Snow duck', price: 150, c: { H: '#f4f6fb', F: '#f4f6fb', B: '#f4f6fb', W: '#cfd8e8', Y: '#ff9a2e', L: '#ff9a2e' } },
    { id: 'galaxy', name: 'Galaxy duck', price: 350, c: { H: '#3b2a8f', F: '#7a4de0', B: '#2b1f6b', W: '#58e0ff', Y: '#ff6ad5', L: '#ff6ad5' } },
    { id: 'golden', name: 'Golden duck', price: 500, c: { H: '#f2b51d', F: '#ffd85a', B: '#e0a010', W: '#fff1a8', Y: '#c0571a', L: '#c0571a' } }
  ];
  // Accessories. Each is a shaded pixel-art PNG in acc/ drawn at [x, y] in duck source pixels (198 wide, PAD_TOP added on top).
  // Positions come from the art build (art/build.py) so hats sit on the head, glasses on the eye and scarves on the neck.
  const ITEMS = [
    { id: 'tophat', slot: 'hat', name: 'Top hat', price: 60 },
    { id: 'party', slot: 'hat', name: 'Party hat', price: 40 },
    { id: 'crown', slot: 'hat', name: 'Crown', price: 120 },
    { id: 'beanie', slot: 'hat', name: 'Beanie', price: 50 },
    { id: 'headbow', slot: 'hat', name: 'Pink bow', price: 35 },
    { id: 'glasses', slot: 'eyes', name: 'Round glasses', price: 40 },
    { id: 'shades', slot: 'eyes', name: 'Sunglasses', price: 60 },
    { id: 'scarf', slot: 'neck', name: 'Scarf', price: 45 },
    { id: 'bowtie', slot: 'neck', name: 'Bow tie', price: 35 },
    { id: 'tricorn', slot: 'hat', name: 'Tricorn hat', special: true },
    { id: 'redscarf', slot: 'neck', name: 'Red Scarf', special: true }
  ];
  const ACC_POS = {"tophat": [32, 35, 52, 45], "tricorn": [23, 49, 66, 33], "party": [44, 27, 32, 48], "crown": [37, 38, 42, 38], "beanie": [31, 27, 56, 65], "headbow": [59, 58, 30, 30], "glasses": [17, 72, 54, 26], "shades": [15, 76, 50, 23], "scarf": [39, 120, 50, 59], "bowtie": [41, 132, 26, 17], "redscarf": [38, 121, 50, 53]};
  // Special edition items. One row per study sheet: mastering every question on that sheet unlocks its items.
  // To add one for a new sheet: add the art to acc/, a row in ITEMS with special: true, its spot in ACC_POS and a row here.
  const SPECIALS = [
    { item: 'tricorn', sheet: 'chapter-7-confederation-and-constitution', sheetName: 'History Chapter 7' },
    { item: 'redscarf', sheet: 'literature-unit-4-study-guide', sheetName: 'Literature Unit 4' }
  ];
  const accImg = {};
  ITEMS.forEach(it => { const im = new Image(); im.onload = () => { refreshBar(); if (panel) render(); }; im.src = 'acc/' + it.id + '.png?v=46'; accImg[it.id] = im; });
  const TREATS = [
    { id: 'bread', name: 'Bread', price: 10, xp: 15, boost: 0, info: '+15 XP' },
    { id: 'corn', name: 'Corn', price: 20, xp: 5, boost: 10, info: '2x XP for 10 min' },
    { id: 'berries', name: 'Berries', price: 25, xp: 40, boost: 0, info: '+40 XP' },
    { id: 'worm', name: 'Golden worm', price: 60, xp: 50, boost: 30, info: '+50 XP and 2x XP for 30 min' }
  ];
  const treatImg = (t, cls) => { const im = new Image(); im.className = 'px treat-img' + (cls ? ' ' + cls : ''); im.alt = ''; im.src = 'acc/treat-' + t.id + '.png?v=46'; return im; };
  const COLORS = ['#2a2530', '#f4f6fb', '#ffd23f', '#9a7b5c', '#1f8a4c', '#3a7bff', '#7a4de0', '#ff6fb5', '#d8383c', '#ff7a1a', '#58e0ff', '#e0a010'];
  const PARTS = [['B', 'Body'], ['H', 'Head'], ['F', 'Face'], ['W', 'Wing'], ['Y', 'Bill']];
  const SIZES = [['s', 'Small', 1], ['m', 'Medium', 2], ['l', 'Large', 3]];
  const MIN_MS = 3000, QUIZ_CAP = 60, START_COINS = 20;

  // ---------- saved state ----------
  function fresh() { return { v: 1, coins: START_COINS, active: 'muscovy', ducks: { muscovy: { xp: 0, name: 'Quackers', colors: {}, size: 'm' } }, items: [], wear: {}, treats: {}, boostUntil: 0, stats: {} }; }
  let S;
  function load() {
    let reset = false;
    try { reset = /(?:[?&])resetducks=1(?:&|$)/.test(location.search || ''); } catch (e) {}
    if (reset) {
      S = fresh();
      save();
      try {
        const u = new URL(location.href);
        u.searchParams.delete('resetducks');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      } catch (e) {}
      return;
    }
    try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
    if (!S || !S.ducks) S = fresh();
    if (!S.ducks[S.active]) S.active = Object.keys(S.ducks)[0];
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  const cur = () => S.ducks[S.active];
  const typeOf = id => DUCKS.find(d => d.id === id) || DUCKS[0];
  const need = L => 20 * L * (L - 1); // total XP needed to reach level L
  function levelOf(xp) { let L = 1; while (xp >= need(L + 1)) L++; return L; }
  const boosted = () => S.boostUntil > Date.now();

  // ---------- pixel drawing ----------
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    r = Math.round(r * f); g = Math.round(g * f); b = Math.round(b * f);
    return '#' + ((1 << 24) + (Math.min(255, r) << 16) + (Math.min(255, g) << 8) + Math.min(255, b)).toString(16).slice(1);
  }
  function paletteFor(d, id) {
    const base = Object.assign({}, typeOf(id).c, d.colors || {});
    const dark = (parseInt(base.B.slice(1), 16) >> 16) < 70 && ((parseInt(base.B.slice(1), 16) >> 8) & 255) < 70;
    return { K: dark ? '#0b0910' : shade(base.B, 0.35), H: base.H, h: shade(base.H, 1.35), n: shade(base.H, 0.72), F: base.F, f: shade(base.F, 0.72), B: base.B, c: shade(base.B, 1.28), b: dark ? '#17131c' : shade(base.B, 0.72), W: base.W, s: shade(base.W, 0.78), w: '#ffffff', Y: base.Y, y: shade(base.Y, 0.78), L: base.L || '#e08a3a', l: shade(base.L || '#e08a3a', 0.72), e: '#ffffff', k: '#0b0910' };
  }
  function paint(ctx, rows, pal, ox, oy, s, m) {
    m = m || 1;
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = row[x]; if (c === '.' || c === ' ' || !pal[c]) continue; ctx.fillStyle = pal[c]; ctx.fillRect((ox + x * m) * s, (oy + y * m) * s, s * m, s * m); } });
  }
  // Detailed muscovy cut from the Mixed quiz button. Source pixels, with room above for hats.
  const ART_W = 198, ART_H = 206, PAD_TOP = 60;
  const art = new Image();
  let artReady = false, artPixels = null;
  const tintCache = {};
  // Part mask: duck-mask.png has one red value per part (id * 20). 1 outline, 2 bill, 3 face, 4 head, 5 white neck,
  // 6 wing, 7 tail, 8 body, 9 feet, 10 eye whites.
  const mask = new Image();
  let maskIds = null, distHead = null, distBody = null;
  const pixelsOf = img => { const off = document.createElement('canvas'); off.width = ART_W; off.height = ART_H; const o = off.getContext('2d'); o.drawImage(img, 0, 0); return o.getImageData(0, 0, ART_W, ART_H); };
  // Distance (in pixels) from every pixel to the nearest pixel of one part. Used to blend head and body colors.
  function distTo(ids, part) {
    const N = ART_W * ART_H, d = new Float32Array(N).fill(1e9), q = new Int32Array(N); let h = 0, t = 0;
    for (let p = 0; p < N; p++) if (ids[p] === part) { d[p] = 0; q[t++] = p; }
    while (h < t) { const p = q[h++], x = p % ART_W, y = (p / ART_W) | 0, nd = d[p] + 1;
      if (x > 0 && d[p - 1] > nd) { d[p - 1] = nd; q[t++] = p - 1; }
      if (x < ART_W - 1 && d[p + 1] > nd) { d[p + 1] = nd; q[t++] = p + 1; }
      if (y > 0 && d[p - ART_W] > nd) { d[p - ART_W] = nd; q[t++] = p - ART_W; }
      if (y < ART_H - 1 && d[p + ART_W] > nd) { d[p + ART_W] = nd; q[t++] = p + ART_W; } }
    return d;
  }
  let artLoaded = false, maskLoaded = false;
  function bothReady() {
    if (!artLoaded || !maskLoaded) return;
    artPixels = pixelsOf(art);
    const m = pixelsOf(mask).data; maskIds = new Uint8Array(ART_W * ART_H);
    for (let p = 0; p < ART_W * ART_H; p++) maskIds[p] = m[p * 4 + 3] > 127 ? Math.round(m[p * 4] / 20) : 0;
    distHead = distTo(maskIds, 4); distBody = distTo(maskIds, 8);
    artReady = true; refreshBar(); if (panel) render();
  }
  art.onload = () => { artLoaded = true; bothReady(); };
  mask.onload = () => { maskLoaded = true; bothReady(); };
  art.src = 'duck-muscovy.png?v=46';
  mask.src = 'duck-mask.png?v=46';
  function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  const BLEND = 7; // head and body colors fade into each other over this many pixels
  function tintedArt(id, d) {
    const pal = paletteFor(d, id);
    const base = typeOf('muscovy').c;
    const shop = id !== 'muscovy';
    const key = [id, pal.H, pal.B, pal.F, pal.W, pal.Y].join('|');
    if (tintCache[key]) return tintCache[key];
    const src = artPixels.data;
    const out = new ImageData(ART_W, ART_H);
    const dst = out.data;
    // Which palette color each mask part takes. Shop ducks also recolor the white neck (wing color) and feet (body color).
    const PART = { 2: 'Y', 3: 'F', 4: 'H', 6: 'W', 7: 'W', 8: 'B' };
    if (shop) { PART[5] = 'W'; PART[9] = 'B'; }
    const changed = {};
    ['H', 'B', 'F', 'W', 'Y'].forEach(k => { changed[k] = pal[k].toLowerCase() !== base[k].toLowerCase(); });
    const sums = {}, counts = {};
    for (let p = 0; p < ART_W * ART_H; p++) { const id2 = maskIds[p]; if (!PART[id2]) continue; const i = p * 4; sums[id2] = (sums[id2] || 0) + (src[i] + src[i + 1] + src[i + 2]) / 3; counts[id2] = (counts[id2] || 0) + 1; }
    const tint = (p, part, idp) => {
      const i = p * 4, k = PART[idp] ? idp : part;
      if (!(shop && (idp === 5 || idp === 9)) && !changed[PART[k]]) return [src[i], src[i + 1], src[i + 2]];
      const lum = (src[i] + src[i + 1] + src[i + 2]) / 3, avg = counts[k] ? sums[k] / counts[k] : 40;
      const f = Math.max(0.25, Math.min(1.55, lum / Math.max(8, avg)));
      const t = hexRgb(pal[PART[k]]);
      return [Math.min(255, Math.round(t[0] * f)), Math.min(255, Math.round(t[1] * f)), Math.min(255, Math.round(t[2] * f))];
    };
    const blend = changed.H || changed.B;
    for (let p = 0; p < ART_W * ART_H; p++) {
      const i = p * 4;
      dst[i] = src[i]; dst[i + 1] = src[i + 1]; dst[i + 2] = src[i + 2]; dst[i + 3] = src[i + 3];
      const idp = maskIds[p];
      if (src[i + 3] < 20 || !PART[idp]) continue;
      let c = tint(p, idp, idp);
      if (blend && (idp === 4 || idp === 8) && pal.H.toLowerCase() !== pal.B.toLowerCase()) {
        // Near the head/body seam mix in the other part's color so there is no hard line.
        const other = idp === 4 ? 8 : 4, dOther = idp === 4 ? distBody[p] : distHead[p];
        if (dOther < BLEND) {
          const w = 0.5 * (1 - dOther / BLEND);
          const o = tint(p, other, other);
          c = [0, 1, 2].map(j => Math.round(c[j] * (1 - w) + o[j] * w));
        }
      }
      dst[i] = c[0]; dst[i + 1] = c[1]; dst[i + 2] = c[2];
    }
    const c = document.createElement('canvas');
    c.width = ART_W; c.height = ART_H;
    c.getContext('2d').putImageData(out, 0, 0);
    tintCache[key] = c;
    return c;
  }
  function paintCell(ctx, rows, pal, ox, oy, cell) {
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const ch = row[x]; if (ch === '.' || ch === ' ' || !pal[ch]) continue; ctx.fillStyle = pal[ch]; ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell); } });
  }
  function drawDuck(cv, opt) {
    opt = opt || {};
    const id = opt.id || S.active, d = opt.duck || S.ducks[id] || { colors: {} }, s = opt.scale || 3;
    const wear = opt.wear || S.wear;
    const factor = ({ 1: 1 / 3, 2: 0.5, 3: 2 / 3, 4: 1 })[s] || 0.5;
    const srcW = ART_W, srcH = ART_H + PAD_TOP;
    cv.width = Math.round(srcW * factor); cv.height = Math.round(srcH * factor);
    const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cv.width, cv.height);
    if (!artReady) return cv;
    const src = document.createElement('canvas');
    src.width = srcW; src.height = srcH;
    const sctx = src.getContext('2d'); sctx.imageSmoothingEnabled = false;
    sctx.drawImage(tintedArt(id, d), 0, PAD_TOP);
    ['neck', 'eyes', 'hat'].forEach(slot => {
      const it = ITEMS.find(i => i.id === wear[slot]);
      const im = it && accImg[it.id], pos = it && ACC_POS[it.id];
      if (!im || !pos || !im.complete || !im.naturalWidth) return;
      sctx.drawImage(im, pos[0], pos[1], pos[2], pos[3]);
    });
    ctx.drawImage(src, 0, 0, srcW, srcH, 0, 0, cv.width, cv.height);
    return cv;
  }
  function drawGrid(cv, g, p, s) {
    const w = Math.max(...g.map(r => r.length)); cv.width = w * s; cv.height = g.length * s;
    const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; paint(ctx, g, p, 0, 0, s); return cv;
  }
  const coinGrid = ['.KKKK.', 'KGGGGK', 'KGDGGK', 'KGDGGK', 'KGGGGK', '.KKKK.'], coinPal = { K: '#8a5a00', G: '#ffd23f', D: '#fff2a8' };
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const coinCanvas = s => { const c = drawGrid(document.createElement('canvas'), coinGrid, coinPal, s || 2); c.className = 'px coin'; return c; };
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- sounds ----------
  let ac;
  function beep(seq) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const t0 = ac.currentTime;
      seq.forEach(([f, at, dur, type, gain, slide]) => {
        const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'square';
        o.frequency.setValueAtTime(f, t0 + at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + at + dur);
        g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(gain || 0.06, t0 + at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
        o.connect(g); g.connect(ac.destination); o.start(t0 + at); o.stop(t0 + at + dur + 0.02);
      });
    } catch (e) {}
  }
  const quack = () => beep([[520, 0, 0.12, 'sawtooth', 0.07, 300], [480, 0.16, 0.14, 'sawtooth', 0.07, 260]]);
  const coinSfx = () => beep([[988, 0, 0.07, 'square', 0.04], [1319, 0.07, 0.14, 'square', 0.04]]);
  const levelSfx = () => beep([[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.25]]);
  const buySfx = () => beep([[660, 0, 0.06], [880, 0.06, 0.1]]);

  // ---------- bottom bar ----------
  let bar;
  function buildBar() {
    bar = mk('button', 'duckbar'); bar.id = 'duckbar'; bar.type = 'button'; bar.setAttribute('aria-label', 'Open my duck');
    bar.innerHTML = '<span class="db-duck"><canvas class="px" id="db-cv"></canvas></span><span class="db-info"><b id="db-name"></b><span class="db-lv"><span id="db-lv"></span><span class="db-xp"><i id="db-xpfill"></i></span></span></span><span class="db-coins" id="db-coins"></span>';
    bar.onclick = () => openPanel('duck');
    document.body.append(bar); document.body.classList.add('has-duck');
    refreshBar();
  }
  function refreshBar() {
    if (!bar) return;
    const d = cur(), sz = SIZES.find(z => z[0] === d.size) || SIZES[1];
    drawDuck(bar.querySelector('#db-cv'), { scale: sz[2] });
    bar.dataset.size = sz[0];
    const L = levelOf(d.xp), lo = need(L), hi = need(L + 1);
    bar.querySelector('#db-name').textContent = d.name || typeOf(S.active).name;
    bar.querySelector('#db-lv').textContent = 'LV ' + L + (boosted() ? ' 2x' : '');
    bar.querySelector('#db-xpfill').style.width = Math.round((d.xp - lo) / (hi - lo) * 100) + '%';
    const c = bar.querySelector('#db-coins'); c.innerHTML = ''; c.append(coinCanvas(3), document.createTextNode(' ' + S.coins));
  }
  function anim(el, cls, ms) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms || 700); }
  function floatText(txt, cls) {
    if (!bar) return; const f = mk('div', 'duck-float ' + (cls || ''), esc(txt)); bar.append(f); setTimeout(() => f.remove(), 1300);
  }

  // ---------- earning ----------
  function addXp(n) {
    const d = cur(), before = levelOf(d.xp); d.xp += n; const after = levelOf(d.xp);
    if (after > before) { setTimeout(() => { levelSfx(); floatText('LEVEL ' + after + '!', 'lvl'); anim(bar && bar.querySelector('.db-duck'), 'hop', 900); }, 450); }
    return after > before;
  }
  function session() { return { seen: new Set(), earned: 0 }; }
  // Called after every graded answer. ok = right, ms = how long the answer took.
  // level = mastery level before this answer (0 Unknown ... 4 Mastered), when the question has one.
  // Mastered questions pay 2 coins, Needs Review pays 8 and the rest pay 5.
  function answer(sess, key, ok, ms, level) {
    const st = S.stats[key] || (S.stats[key] = { r: 0, w: 0, streak: 0 });
    const hasLevel = typeof level === 'number';
    const mastered = hasLevel ? level === 4 : st.streak >= 3, missedBefore = hasLevel ? level === 1 : st.w > 0 && !mastered;
    if (!ok) { st.w++; st.streak = 0; save(); return { coins: 0, why: 'wrong' }; }
    st.r++; st.streak++;
    let coins = 0, why = '';
    if (!sess || sess.seen.has(key)) why = 'repeat';
    else if (ms < MIN_MS) why = 'fast';
    else if (sess.earned >= QUIZ_CAP) why = 'cap';
    else { coins = mastered ? 2 : missedBefore ? 8 : 5; coins = Math.min(coins, QUIZ_CAP - sess.earned); sess.seen.add(key); sess.earned += coins; }
    if (coins) {
      S.coins += coins; const xp = coins * 2 * (boosted() ? 2 : 1); addXp(xp); save(); refreshBar();
      setTimeout(coinSfx, 380); floatText('+' + coins + ' coins  +' + xp + ' XP'); anim(bar && bar.querySelector('.db-duck'), 'hop');
    } else {
      save();
      if (why === 'fast') floatText('Too fast for coins', 'meh');
      else if (why === 'cap') floatText('Coin limit for this quiz', 'meh');
    }
    return { coins, why };
  }

  // ---------- panel (my duck, shop, ducks, style) ----------
  let panel, tab = 'duck';
  function openPanel(t) {
    tab = t || tab; if (panel) panel.remove();
    panel = mk('div', 'duckpanel'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'My duck');
    panel.innerHTML = '<div class="dp-box"><div class="dp-top"><b>DUCK POND</b><span class="dp-coins" id="dp-coins"></span><button class="dp-x" id="dp-x" aria-label="Close">X</button></div>' +
      '<div class="dp-tabs">' + [['duck', 'My duck'], ['shop', 'Shop'], ['ducks', 'Ducks'], ['style', 'Style']].map(([k, n]) => '<button data-tab="' + k + '" class="' + (k === tab ? 'on' : '') + '">' + n + '</button>').join('') + '</div><div class="dp-body" id="dp-body"></div><div class="dp-backbar"><button class="dp-back" id="dp-back" type="button">Back</button></div></div>';
    document.body.append(panel);
    panel.onclick = e => { if (e.target === panel) closePanel(); };
    panel.querySelector('#dp-x').onclick = closePanel;
    panel.querySelector('#dp-back').onclick = closePanel;
    panel.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; panel.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b)); render(); const body = panel.querySelector('#dp-body'); if (body) body.scrollTop = 0; });
    render();
  }
  function closePanel() { if (panel) panel.remove(); panel = null; refreshBar(); }
  function coinsTop() { const c = panel && panel.querySelector('#dp-coins'); if (!c) return; c.innerHTML = ''; c.append(coinCanvas(3), document.createTextNode(' ' + S.coins)); }
  function render() {
    if (!panel) return; coinsTop();
    const body = panel.querySelector('#dp-body'); body.innerHTML = '';
    ({ duck: renderDuck, shop: renderShop, ducks: renderDucks, style: renderStyle })[tab](body);
  }
  // The pond stage shows the duck at its chosen size: Small, Medium or Large.
  function stage(body) {
    const sz = ({ s: 2, m: 3, l: 4 })[cur().size || 'm'] || 3;
    const st = mk('div', 'dp-stage'); st.dataset.size = cur().size || 'm'; const cv = mk('canvas', 'px dp-big'); drawDuck(cv, { scale: sz }); st.append(cv); body.append(st); return st;
  }
  function renderDuck(body) {
    const d = cur(), L = levelOf(d.xp), lo = need(L), hi = need(L + 1);
    stage(body);
    body.append(mk('div', 'dp-name', esc(d.name || typeOf(S.active).name) + ' <small>' + esc(typeOf(S.active).name) + '</small>'));
    body.append(mk('div', 'dp-lvl', 'LV ' + L + ' <span class="dp-xp"><i style="width:' + Math.round((d.xp - lo) / (hi - lo) * 100) + '%"></i></span> ' + (d.xp - lo) + '/' + (hi - lo) + ' XP'));
    if (boosted()) body.append(mk('p', 'dp-note', '2x XP for ' + Math.ceil((S.boostUntil - Date.now()) / 60000) + ' more min'));
    body.append(mk('h4', '', 'Feed treats'));
    const have = TREATS.filter(t => S.treats[t.id] > 0);
    if (!have.length) body.append(mk('p', 'dp-note', 'No treats yet. Buy some in the Shop.'));
    const g = mk('div', 'dp-grid'); body.append(g);
    have.forEach(t => {
      const b = mk('button', 'dp-item'); b.dataset.feed = t.id; b.append(treatImg(t));
      b.append(mk('span', '', esc(t.name) + '<small>x' + S.treats[t.id] + ' · ' + esc(t.info) + '</small>'));
      b.onclick = () => feed(t.id); g.append(b);
    });
    body.append(mk('p', 'dp-note', 'Earn coins by getting quiz answers right. Take your time: answers faster than 3 seconds and repeats in the same quiz earn nothing.'));
  }
  function feed(id) {
    const t = TREATS.find(x => x.id === id); if (!t || !(S.treats[id] > 0)) return;
    S.treats[id]--; if (t.boost) S.boostUntil = Math.max(Date.now(), S.boostUntil) + t.boost * 60000;
    addXp(t.xp); save();
    const st = panel && panel.querySelector('.dp-stage');
    if (st) {
      const tc = treatImg(t, 'dp-treat'); st.append(tc);
      setTimeout(() => { quack(); const big = st.querySelector('.dp-big'); anim(big, 'wiggle', 900); for (let i = 0; i < 3; i++) { const h = mk('i', 'dp-heart'); h.style.left = (40 + i * 12) + '%'; h.style.animationDelay = (i * 0.12) + 's'; st.append(h); setTimeout(() => h.remove(), 1400); } }, 650);
      setTimeout(() => tc.remove(), 900);
    } else quack();
    setTimeout(() => { if (panel && tab === 'duck') { const keep = panel.querySelector('.dp-stage'); render(); const ns = panel.querySelector('.dp-stage'); if (keep && ns) { ns.replaceWith(keep); } } refreshBar(); }, 1500);
  }
  function buy(price, fn) {
    if (S.coins < price) { floatPanel('Need ' + (price - S.coins) + ' more coins'); return; }
    S.coins -= price; fn(); save(); buySfx(); render(); refreshBar();
  }
  function floatPanel(txt) { const box = panel && panel.querySelector('.dp-box'); if (!box) return; const f = mk('div', 'dp-msg', esc(txt)); box.append(f); setTimeout(() => f.remove(), 1600); }
  function renderShop(body) {
    body.append(mk('h4', '', 'Treats'));
    let g = mk('div', 'dp-grid'); body.append(g);
    TREATS.forEach(t => {
      const b = mk('button', 'dp-item'); b.dataset.buyTreat = t.id; b.append(treatImg(t));
      b.append(mk('span', '', esc(t.name) + '<small>' + esc(t.info) + (S.treats[t.id] ? ' · have ' + S.treats[t.id] : '') + '</small><em>' + t.price + ' coins</em>'));
      b.onclick = () => buy(t.price, () => { S.treats[t.id] = (S.treats[t.id] || 0) + 1; floatPanel(t.name + ' added. Feed it in My duck.'); });
      g.append(b);
    });
    [['hat', 'Hats and bows'], ['eyes', 'Glasses'], ['neck', 'Scarves and ties']].forEach(([slot, title]) => {
      body.append(mk('h4', '', title)); g = mk('div', 'dp-grid'); body.append(g);
      ITEMS.filter(i => i.slot === slot && !i.special).forEach(it => {
        const own = S.items.includes(it.id), on = S.wear[slot] === it.id;
        const b = mk('button', 'dp-item' + (on ? ' on' : '')); b.dataset.item = it.id;
        b.append(drawDuck(mk('canvas', 'px'), { scale: 2, wear: { [slot]: it.id } }));
        b.append(mk('span', '', esc(it.name) + '<em>' + (on ? 'Wearing' : own ? 'Put on' : it.price + ' coins') + '</em>'));
        b.onclick = () => {
          if (on) { delete S.wear[slot]; save(); render(); refreshBar(); return; }
          if (own) { S.wear[slot] = it.id; save(); quack(); render(); refreshBar(); return; }
          buy(it.price, () => { S.items.push(it.id); S.wear[slot] = it.id; });
        };
        g.append(b);
      });
    });
    body.append(mk('h4', 'dp-special-h', 'Special edition'));
    g = mk('div', 'dp-grid'); body.append(g);
    SPECIALS.forEach(sp => {
      const it = ITEMS.find(i => i.id === sp.item); if (!it) return;
      const slot = it.slot, own = S.items.includes(it.id), on = S.wear[slot] === it.id;
      const b = mk('button', 'dp-item special' + (on ? ' on' : '') + (own ? '' : ' locked')); b.dataset.item = it.id;
      b.append(drawDuck(mk('canvas', 'px'), { scale: 2, wear: { [slot]: it.id } }));
      let txt = esc(it.name) + '<small>Special edition · ' + esc(sp.sheetName) + '</small>';
      if (own) txt += '<em>' + (on ? 'Wearing' : 'Put on') + '</em>';
      else {
        const st = window.Mastery ? window.Mastery.stats(sp.sheet) : { mastered: 0, total: 0 };
        txt += '<small class="dp-lock">Master ' + esc(sp.sheetName) + ' to unlock</small><span class="dp-mprog"><i style="width:' + (st.total ? Math.round(st.mastered / st.total * 100) : 0) + '%"></i></span><small>' + st.mastered + ' / ' + st.total + ' mastered</small>';
      }
      b.append(mk('span', '', txt));
      b.onclick = () => {
        if (!own) { floatPanel('Master ' + sp.sheetName + ' to unlock'); return; }
        if (on) delete S.wear[slot]; else { S.wear[slot] = it.id; quack(); }
        save(); render(); refreshBar();
      };
      g.append(b);
    });
    body.append(mk('p', 'dp-note', 'Tap something you are wearing to take it off.'));
  }
  function renderDucks(body) {
    const g = mk('div', 'dp-grid'); body.append(g);
    DUCKS.forEach(t => {
      const own = !!S.ducks[t.id], on = S.active === t.id;
      const b = mk('button', 'dp-item' + (on ? ' on' : '')); b.dataset.duck = t.id;
      b.append(drawDuck(mk('canvas', 'px'), { id: t.id, duck: S.ducks[t.id] || { colors: {} }, scale: 2 }));
      b.append(mk('span', '', esc(own ? (S.ducks[t.id].name || t.name) : t.name) + (own ? '<small>LV ' + levelOf(S.ducks[t.id].xp) + '</small>' : '') + '<em>' + (on ? 'Active' : own ? 'Use' : t.price + ' coins') + '</em>'));
      b.onclick = () => {
        if (on) return;
        if (own) { S.active = t.id; save(); quack(); render(); refreshBar(); return; }
        buy(t.price, () => { S.ducks[t.id] = { xp: 0, name: t.name, colors: {}, size: cur().size || 'm' }; S.active = t.id; });
      };
      g.append(b);
    });
    body.append(mk('p', 'dp-note', 'Each duck keeps its own level, name and colors.'));
  }
  function renderStyle(body) {
    const d = cur();
    stage(body);
    const nm = mk('label', 'dp-field', 'Name <input id="dp-nameinp" maxlength="14" autocomplete="off" value="' + esc(d.name || '') + '">');
    body.append(nm);
    const inp = nm.querySelector('input');
    inp.oninput = () => { d.name = inp.value.replace(/[<>]/g, '').slice(0, 14); save(); refreshBar(); };
    body.append(mk('h4', '', 'Size'));
    const sr = mk('div', 'dp-row'); body.append(sr);
    SIZES.forEach(([k, n]) => { const b = mk('button', 'dp-chip' + ((d.size || 'm') === k ? ' on' : ''), n); b.dataset.size = k; b.onclick = () => { d.size = k; save(); render(); refreshBar(); }; sr.append(b); });
    PARTS.forEach(([part, label]) => {
      body.append(mk('h4', '', label));
      const r = mk('div', 'dp-row dp-swatches'); body.append(r);
      const now = paletteFor(d, S.active)[part];
      COLORS.forEach(c => { const b = mk('button', 'dp-sw' + (now === c ? ' on' : '')); b.style.background = c; b.dataset.part = part; b.dataset.color = c; b.setAttribute('aria-label', label + ' color'); b.onclick = () => { d.colors = d.colors || {}; d.colors[part] = c; save(); render(); refreshBar(); }; r.append(b); });
    });
    const rs = mk('button', 'dp-chip wide', 'Reset colors'); rs.onclick = () => { d.colors = {}; save(); render(); refreshBar(); }; body.append(rs);
  }


  // Unlock a sheet's special edition items once every question on that sheet is Mastered. Kept even if mastery is reset later.
  function checkSpecials(sheetId) {
    if (!window.Mastery) return [];
    const got = [];
    SPECIALS.forEach(sp => {
      if (sheetId && sp.sheet !== sheetId) return;
      if (S.items.includes(sp.item)) return;
      const st = window.Mastery.stats(sp.sheet);
      if (!st.all) return;
      S.items.push(sp.item); S.unlocked = S.unlocked || {}; S.unlocked[sp.item] = Date.now(); got.push(sp);
    });
    if (got.length) {
      save(); refreshBar();
      got.forEach((sp, n) => setTimeout(() => {
        const it = ITEMS.find(i => i.id === sp.item);
        levelSfx(); floatText('Unlocked: ' + it.name + '!', 'lvl'); anim(bar && bar.querySelector('.db-duck'), 'hop', 900);
        celebrate(it, sp);
      }, 600 + n * 1800));
    }
    return got;
  }
  function celebrate(it, sp) {
    const c = mk('div', 'unlock-pop', '<b>Special edition unlocked!</b><span>' + esc(it.name) + '</span><small>You mastered ' + esc(sp.sheetName) + '. Find it in the Shop.</small>');
    const cv = drawDuck(mk('canvas', 'px'), { scale: 2, wear: { [it.slot]: it.id } }); c.insertBefore(cv, c.firstChild);
    c.onclick = () => c.remove(); document.body.append(c); setTimeout(() => c.remove(), 4200);
  }

  function init() { load(); buildBar(); setInterval(() => { if (bar) refreshBar(); }, 60000); setTimeout(() => checkSpecials(), 1500); }
  window.Duck = { init, session, answer, checkSpecials, open: openPanel, close: closePanel, refresh: refreshBar, _state: () => S, _reset: () => { S = fresh(); save(); refreshBar(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
