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
  // Accessories. Each is a pixel overlay at x,y on the same 24x28 grid as the duck.
  const ITEMS = [
    { id: 'tophat', slot: 'hat', name: 'Top hat', price: 60, x: 14, y: 0, p: { K: '#141018', T: '#26202e', R: '#d23b3b' },
      g: ['..KKKKK..', '..KTTTK..', '..KTTTK..', '..KRRRK..', 'KKKKKKKKK'] },
    { id: 'party', slot: 'hat', name: 'Party hat', price: 40, x: 17, y: 0, p: { K: '#141018', P: '#ff4fa3', Q: '#4fd1ff', S: '#ffe14f' },
      g: ['..S..', '.KPK.', '.KQK.', 'KPPPK', 'KQQQK'] },
    { id: 'crown', slot: 'hat', name: 'Crown', price: 120, x: 15, y: 0, p: { G: '#ffcc22', D: '#b8860b', R: '#e0303a', B: '#3a7bff' },
      g: ['G..G..G', 'GG.G.GG', 'GGGGGGG', 'DRDBDRD'] },
    { id: 'beanie', slot: 'hat', name: 'Beanie', price: 50, x: 15, y: 0, p: { K: '#141018', N: '#3a7bff', M: '#ffffff', P: '#ffffff' },
      g: ['...P...', '..KKK..', '.KNNNK.', 'KNNNNNK', 'KMMMMMK'] },
    { id: 'headbow', slot: 'hat', name: 'Pink bow', price: 35, x: 15, y: 1, p: { K: '#7a1f4a', P: '#ff6fb5', L: '#ffb3d9' },
      g: ['PP.PP', 'PLKLP', 'PPKPP', 'P...P'] },
    { id: 'glasses', slot: 'eyes', name: 'Round glasses', price: 40, x: 13, y: 12, p: { G: '#fff4c2', D: '#c8962e' },
      g: ['.GGGGG....GGGGG..', 'GG...GG..GG...GG.', 'G.....GGGG.....G.', 'G.....G..G.....G.', 'G.....GGGG.....G.', 'GG...GG..GG...GG.', '.GGGGG....GGGGG..'] },
    { id: 'shades', slot: 'eyes', name: 'Sunglasses', price: 60, x: 13, y: 12, p: { S: '#101014', w: '#9fe7ff', K: '#050508' },
      g: ['KKKKKKK..KKKKKKK.', 'KSwSSSSKKKSSSSSSK', 'KSSSSSSKKKSSSSSSK', 'KSSSSSS..KSSSSSSK', '.KSSSSK...KSSSSK.', '..KKKK.....KKKK..'] },
    { id: 'scarf', slot: 'neck', name: 'Scarf', price: 45, x: 12, y: 20, p: { R: '#e0303a', w: '#ffffff' },
      g: ['.RRRRRR', 'RRwRRwR', '.RRRRRRR', '..RR', '..Rw'] },
    { id: 'bowtie', slot: 'neck', name: 'Bow tie', price: 35, x: 13, y: 21, p: { R: '#e0303a', K: '#6a0f14' },
      g: ['RR.RR', 'RRKRR', 'RR.RR'] }
  ];
  const TREATS = [
    { id: 'bread', name: 'Bread', price: 10, xp: 15, boost: 0, info: '+15 XP', p: { K: '#5a3510', C: '#e0a05a', D: '#f6d39a' },
      g: ['.KKKK.', 'KCCCCK', 'KDDDDK', 'KDDDDK', 'KDDDDK', '.KKKK.'] },
    { id: 'corn', name: 'Corn', price: 20, xp: 5, boost: 10, info: '2x XP for 10 min', p: { K: '#3d5a10', Y: '#ffd23f', G: '#58b830' },
      g: ['..YY..', '.YYYY.', '.YYYY.', '.YYYY.', 'G.YY.G', '.GGGG.'] },
    { id: 'berries', name: 'Berries', price: 25, xp: 40, boost: 0, info: '+40 XP', p: { R: '#d6204a', w: '#ff9ab5', G: '#3a9a30' },
      g: ['..GG..', '.RR.RR', 'RwRRwR', 'RRRRRR', '.RRRR.', '..RR..'] },
    { id: 'worm', name: 'Golden worm', price: 60, xp: 50, boost: 30, info: '+50 XP and 2x XP for 30 min', p: { G: '#ffcc22', D: '#b8860b', k: '#141018' },
      g: ['....GG', '...GkG', '..GGD.', '.GDG..', 'GDG...', 'GG....'] }
  ];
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
  art.onload = () => {
    const off = document.createElement('canvas');
    off.width = ART_W; off.height = ART_H;
    const octx = off.getContext('2d');
    octx.drawImage(art, 0, 0);
    artPixels = octx.getImageData(0, 0, ART_W, ART_H);
    artReady = true;
    refreshBar();
    if (panel) render();
  };
  art.src = 'duck-muscovy.png?v=38';
  function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function isEdge(data, x, y) {
    const a = (xx, yy) => xx < 0 || yy < 0 || xx >= ART_W || yy >= ART_H || data[(yy * ART_W + xx) * 4 + 3] < 20;
    return a(x + 1, y) || a(x - 1, y) || a(x, y + 1) || a(x, y - 1);
  }
  function regionOf(data, x, y) {
    const i = (y * ART_W + x) * 4, r = data[i], g = data[i + 1], b = data[i + 2];
    const mx = Math.max(r, g, b);
    if (isEdge(data, x, y) && mx < 70) return 'K';
    if (x >= 112 && y >= 64 && y <= 106 && r > 90 && r > g + 10) return 'Y';
    if (r > 140 && g > 70 && g < 215 && b < 145 && r > b + 40 && g > b + 15 && !(r > 205 && g > 155 && b > 140)) return 'G';
    if (r > 185 && g > 175 && b > 160) return 'W';
    if (r > 135 && g > 125 && b > 115 && Math.abs(r - g) < 45 && Math.abs(g - b) < 45) return 'W';
    if (r > 75 && r > g + 28 && r > b + 22 && g < 155) return 'F';
    if (r > 145 && g > 75 && b > 75 && r > g + 12) return 'Y';
    return y < ART_H * 0.50 ? 'H' : 'B';
  }
  function tintedArt(id, d) {
    const pal = paletteFor(d, id);
    const base = typeOf('muscovy').c;
    const key = [id, pal.H, pal.B, pal.F, pal.W, pal.Y].join('|');
    if (tintCache[key]) return tintCache[key];
    const src = artPixels.data;
    const out = new ImageData(ART_W, ART_H);
    const dst = out.data;
    const want = { H: pal.H, B: pal.B, F: pal.F, W: pal.W, Y: pal.Y };
    const orig = { H: base.H, B: base.B, F: base.F, W: base.W, Y: base.Y };
    const changed = {};
    ['H', 'B', 'F', 'W', 'Y'].forEach(k => { changed[k] = want[k].toLowerCase() !== orig[k].toLowerCase(); });
    const sums = { H: 0, B: 0, F: 0, W: 0, Y: 0 }, counts = { H: 0, B: 0, F: 0, W: 0, Y: 0 };
    const regions = new Array(ART_W * ART_H);
    for (let y = 0; y < ART_H; y++) for (let x = 0; x < ART_W; x++) {
      const p = y * ART_W + x, i = p * 4;
      if (src[i + 3] < 20) continue;
      const reg = regionOf(src, x, y);
      regions[p] = reg;
      if (sums[reg] != null) {
        sums[reg] += (src[i] + src[i + 1] + src[i + 2]) / 3;
        counts[reg]++;
      }
    }
    const avg = {};
    ['H', 'B', 'F', 'W', 'Y'].forEach(k => { avg[k] = counts[k] ? sums[k] / counts[k] : 40; });
    for (let p = 0; p < ART_W * ART_H; p++) {
      const i = p * 4;
      dst[i] = src[i]; dst[i + 1] = src[i + 1]; dst[i + 2] = src[i + 2]; dst[i + 3] = src[i + 3];
      const reg = regions[p];
      if (!reg || reg === 'K' || reg === 'G' || !changed[reg]) continue;
      const lum = (src[i] + src[i + 1] + src[i + 2]) / 3;
      const f = Math.max(0.25, Math.min(1.55, lum / Math.max(8, avg[reg])));
      const t = hexRgb(want[reg]);
      dst[i] = Math.min(255, Math.round(t[0] * f));
      dst[i + 1] = Math.min(255, Math.round(t[1] * f));
      dst[i + 2] = Math.min(255, Math.round(t[2] * f));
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
  // Accessory anchors in source pixels of the button duck. Hat cell is 8, glasses 6, neck 8.
  const ACC_POS = {
    tophat: [58, 22, 8], party: [72, 18, 8], crown: [64, 30, 8], beanie: [62, 24, 8], headbow: [68, 30, 8],
    glasses: [54, 88, 6], shades: [54, 90, 6],
    scarf: [52, 150, 8], bowtie: [64, 154, 8]
  };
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
    ['hat', 'neck', 'eyes'].forEach(slot => {
      const it = ITEMS.find(i => i.id === wear[slot]);
      if (!it) return;
      const pos = ACC_POS[it.id] || [70, 8, 8];
      paintCell(sctx, it.g, it.p, pos[0], pos[1], pos[2]);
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
  function answer(sess, key, ok, ms) {
    const st = S.stats[key] || (S.stats[key] = { r: 0, w: 0, streak: 0 });
    const mastered = st.streak >= 3, missedBefore = st.w > 0 && !mastered;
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
  function stage(body, scale) {
    const st = mk('div', 'dp-stage'); const cv = mk('canvas', 'px dp-big'); drawDuck(cv, { scale: scale || 4 }); st.append(cv); body.append(st); return st;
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
      const b = mk('button', 'dp-item'); b.dataset.feed = t.id; b.append(drawGrid(mk('canvas', 'px'), t.g, t.p, 6));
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
      const tc = drawGrid(mk('canvas', 'px dp-treat'), t.g, t.p, 6); st.append(tc);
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
      const b = mk('button', 'dp-item'); b.dataset.buyTreat = t.id; b.append(drawGrid(mk('canvas', 'px'), t.g, t.p, 6));
      b.append(mk('span', '', esc(t.name) + '<small>' + esc(t.info) + (S.treats[t.id] ? ' · have ' + S.treats[t.id] : '') + '</small><em>' + t.price + ' coins</em>'));
      b.onclick = () => buy(t.price, () => { S.treats[t.id] = (S.treats[t.id] || 0) + 1; floatPanel(t.name + ' added. Feed it in My duck.'); });
      g.append(b);
    });
    [['hat', 'Hats and bows'], ['eyes', 'Glasses'], ['neck', 'Scarves and ties']].forEach(([slot, title]) => {
      body.append(mk('h4', '', title)); g = mk('div', 'dp-grid'); body.append(g);
      ITEMS.filter(i => i.slot === slot).forEach(it => {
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
    stage(body, 4);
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


  function init() { load(); buildBar(); setInterval(() => { if (bar) refreshBar(); }, 60000); }
  window.Duck = { init, session, answer, open: openPanel, close: closePanel, refresh: refreshBar, _state: () => S, _reset: () => { S = fresh(); save(); refreshBar(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
