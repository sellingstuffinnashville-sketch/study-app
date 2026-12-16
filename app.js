// Study App. Phone web app on GitHub Pages. Study sheets (photos or PDF scans) are read on the phone, checked by the
// user, turned into facts and studied six ways. Data lives in IndexedDB on the phone; Sheets are added from chat.
'use strict';
// App version shown under the title on the home screen. Small fixes bump the second number and big changes bump the first.
const APP_VERSION = '1.1';
const $ = s => document.querySelector(s);
const main = $('#main');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 2200); }

// ---------- IndexedDB (same pattern as Pull List) ----------
let dbp;
function db() {
  return dbp || (dbp = new Promise((ok, bad) => {
    const r = indexedDB.open('study-app', 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('sheets', { keyPath: 'id' }); d.createObjectStore('kv'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error);
  }));
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((ok, bad) => { const t = d.transaction(store, mode), s = t.objectStore(store); let out;
    Promise.resolve(fn(s)).then(v => out = v); t.oncomplete = () => ok(out); t.onerror = () => bad(t.error); });
}
const req = r => new Promise((ok, bad) => { r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); });
const allLocal = () => tx('sheets', 'readonly', s => req(s.getAll()));
const putLocal = sh => tx('sheets', 'readwrite', s => s.put(sh));

// Sheets bundled in the repo (sheets/index.json). They can be added from chat later without the phone.
let bundled = [];
function useEmbeddedSheets() {
  const emb = window.BUNDLED_SHEETS;
  if (Array.isArray(emb) && emb.length) bundled = emb.filter(Boolean).map(s => Object.assign({ source: 'bundled', updated: 0 }, s));
}
useEmbeddedSheets();
async function loadBundled() {
  try {
    const r = await fetch('sheets/index.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('sheets');
    const j = await r.json();
    const got = await Promise.all((j.sheets || []).map(f => fetch('sheets/' + f, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null)));
    const next = got.filter(Boolean).map(s => Object.assign({ source: 'bundled', updated: 0 }, s));
    if (next.length) bundled = next;
    else if (!bundled.length) useEmbeddedSheets();
  } catch (e) {
    if (!bundled.length) useEmbeddedSheets();
  }
}
async function allSheets() {
  return bundled.filter(s => !s.deleted && s.id !== 'sample-american-revolution');
}
function withBundledWrongs(sh) {
  const b = bundled.find(x => x.id === sh.id);
  if (!b || !sh.facts) return sh;
  const byDef = new Map((b.facts || []).map(f => [String(f.def || '').toLowerCase(), f]));
  sh = Object.assign({}, sh, { facts: sh.facts.map(f => {
    if (f.wrong && f.wrong.length >= 3) return f;
    const src = byDef.get(String(f.def || '').toLowerCase());
    return src && src.wrong ? Object.assign({}, f, { wrong: src.wrong, qa: f.qa || src.qa }) : f;
  }) });
  return sh;
}
async function getSheet(id) { const sh = bundled.find(s => s.id === id); return sh ? withBundledWrongs(sh) : sh; }
async function saveSheet(sh) { sh.updated = Date.now(); await putLocal(sh); }

// ---------- navigation ----------
const stack = [];
function go(fn, title) { stack.push({ fn, title }); try { history.pushState({ n: stack.length }, ''); } catch (e) {} show(); }
function show() { stopKaraoke(); const top = stack[stack.length - 1]; $('#title').textContent = top.title || 'Beat the Test'; $('#back').hidden = stack.length < 2; $('#top').classList.toggle('home', stack.length < 2); window.scrollTo(0, 0); main.classList.remove('swap'); void main.offsetWidth; top.fn(); main.classList.add('swap'); }
function back() { if (stack.length > 1) history.back(); }
window.addEventListener('popstate', () => { if (stack.length > 1) { stack.pop(); show(); } else history.pushState({ n: 1 }, ''); });
$('#back').onclick = back;
function home() { stack.length = 0; try { if (location.search) history.replaceState({ n: 0 }, '', location.pathname); } catch (e) {} go(renderHome, 'Beat the Test'); }

// ---------- home ----------
function sheetIcon(s) {
  if (s.thumb) return '<img alt="" src="' + esc(s.thumb) + '">';
  if (s.id === 'chapter-7-confederation-and-constitution') return '<img alt="" src="icons/history.svg">';
  if (s.id === 'literature-unit-4-study-guide') return '<img alt="" src="icons/literature.svg">';
  return '<div class="ph">📄</div>';
}
const HOME_SHEETS = [
  { id: 'chapter-7-confederation-and-constitution', label: 'History Chapter 7 Study Guide', facts: 47 },
  { id: 'literature-unit-4-study-guide', label: 'Literature Unit 4 Study Guide', facts: 41 }
];
async function renderHome() {
  let sheets = await allSheets();
  if (!sheets.length) sheets = HOME_SHEETS.map(s => ({ id: s.id, label: s.label, facts: new Array(s.facts), source: 'bundled' }));
  const M = window.Mastery;
  main.innerHTML = '<p class="ver" id="ver">Version ' + esc(APP_VERSION) + '</p><h2>My study sheets</h2>' +
    sheets.map(s => {
      let mh = '';
      if (M) {
        if (s.facts && s.facts.length && s.facts[0]) M.register(s);
        const st = M.stats(s.id);
        mh = st.total ? '<div class="sheet-m">' + M.bar(st, 'small') + '<span class="sheet-mrow"><em>' + st.pct + '% mastered</em>' + M.tierBadge(st) + '</span></div>' : '';
      }
      return '<a class="sheet" href="?sheet=' + encodeURIComponent(s.id) + '" data-id="' + esc(s.id) + '">' + sheetIcon(s) +
        '<div class="sheet-txt"><b>' + esc(s.label || 'Untitled sheet') + '</b><span>' + (s.facts || []).length + ' facts' + (s.source === 'bundled' ? ' · added from chat' : '') + '</span>' + mh + '</div></a>';
    }).join('');
}
async function onFiles(list) {
  const files = Array.from(list || []); if (!files.length) return;
  go(() => { main.innerHTML = '<div class="busy"><div class="spin"></div><p id="step">Getting ready...</p><p class="mut">This happens on your phone. The first time it downloads the reader so it can take a minute.</p></div>'; }, 'Reading sheet');
  try {
    const r = await window.Reader.readFiles(files, t => { const el = $('#step'); if (el) el.textContent = t; });
    const draft = { id: uid(), created: Date.now(), thumb: r.thumb, how: r.how, lines: r.lines, label: window.Gen.guessLabel(r.lines), source: files.some(f => /pdf/i.test(f.type) || /\.pdf$/i.test(f.name)) ? 'pdf' : 'photo' };
    stack.pop(); go(() => renderReview(draft), 'Check the text');
  } catch (e) {
    main.innerHTML = '<div class="card"><p>Sorry, I could not read that file.</p><p class="mut">' + esc(e.message || e) + '</p></div><button class="btn sec" id="b-man">Type the sheet in myself</button>';
    $('#b-man').onclick = () => { const d = { id: uid(), created: Date.now(), lines: [], label: '', source: 'typed' }; stack.pop(); go(() => renderReview(d), 'Check the text'); };
  }
}
$('#pick').onchange = e => { onFiles(e.target.files); e.target.value = ''; };
$('#cam').onchange = e => { onFiles(e.target.files); e.target.value = ''; };

// ---------- review step: unsure text is shown first and must be confirmed before questions are made ----------
function markUnsure(text, unsure) {
  let h = esc(text);
  for (const w of new Set(unsure || [])) { if (!w.trim()) continue; const e = esc(w).replace(/[.*+?^$()|[\]\\{}]/g, '\\$&'); h = h.replace(new RegExp('(^|\\s)(' + e + ')(?=\\s|$)'), '$1<mark>$2</mark>'); }
  return h;
}
function renderReview(d) {
  const lines = d.lines;
  const unsureIdx = lines.map((l, i) => (l.unsure && l.unsure.length) ? i : -1).filter(i => i >= 0);
  const okIdx = lines.map((l, i) => (l.unsure && l.unsure.length) ? -1 : i).filter(i => i >= 0);
  const lineHtml = i => '<div class="line' + (lines[i].unsure && lines[i].unsure.length ? ' unsure' : '') + '">' +
    (lines[i].unsure && lines[i].unsure.length ? '<div class="why">⚠ Not sure about: ' + markUnsure(lines[i].text, lines[i].unsure) + '</div>' : '') +
    '<input type="text" data-i="' + i + '" value="' + esc(lines[i].text) + '" autocapitalize="sentences"></div>';
  main.innerHTML =
    '<h3>Sheet name</h3><input type="text" id="lbl" value="' + esc(d.label) + '" placeholder="Example: Chapter 5 American Revolution">' +
    (d.how === 'pdf-text' ? '<p class="mut">Text came straight from the PDF so nothing needs a double-check.</p>' : '') +
    (unsureIdx.length ? '<div class="card" style="border:1px solid var(--warn)"><b>⚠ Please double-check ' + unsureIdx.length + ' line' + (unsureIdx.length > 1 ? 's' : '') + '</b><p class="mut">I could not read the highlighted words clearly (handwriting is hard). Fix anything that is wrong. Questions are made only after you confirm.</p></div>' + unsureIdx.map(lineHtml).join('')
      : (lines.length ? '<p class="mut">Everything was read clearly. Take a quick look anyway.</p>' : '<p class="mut">No text was found. Type the facts in below using lines like <b>Term - meaning</b>.</p>')) +
    (okIdx.length ? '<details' + (unsureIdx.length ? '' : ' open') + '><summary>' + (unsureIdx.length ? 'Lines I read clearly (' + okIdx.length + ')' : 'All lines (' + okIdx.length + ')') + '</summary>' + okIdx.map(lineHtml).join('') + '</details>' : '') +
    '<h3>Add more lines</h3><textarea id="extra" placeholder="Term - meaning&#10;Another term: its meaning"></textarea>' +
    '<button class="btn ok" id="b-ok">' + (unsureIdx.length ? 'I checked it. Find the facts' : 'Looks right. Find the facts') + '</button>' +
    (d.thumb ? '<details><summary>See the picture</summary><img alt="" src="' + esc(d.thumb) + '" style="width:100%;border-radius:10px"></details>' : '');
  $('#b-ok').onclick = () => {
    main.querySelectorAll('input[data-i]').forEach(inp => { const i = +inp.dataset.i; const v = inp.value.trim(); if (v !== lines[i].text) lines[i].text = v; lines[i].unsure = []; lines[i].checked = true; });
    const extra = $('#extra').value.split(/\n/).map(t => t.trim()).filter(Boolean).map(t => ({ text: t, conf: 100, unsure: [], checked: true }));
    d.lines = lines.filter(l => l.text).concat(extra);
    d.label = $('#lbl').value.trim() || window.Gen.guessLabel(d.lines) || 'Study sheet';
    d.text = d.lines.map(l => l.text).join('\n');
    d.facts = window.Gen.parseFacts(d.text);
    go(() => renderFacts(d, true), 'Check the facts');
  };
}

// ---------- facts editor (used after review and for editing later) ----------
function renderFacts(d, isNew) {
  const facts = d.facts || (d.facts = []);
  const draw = () => {
    main.innerHTML = '<h3>' + esc(d.label) + '</h3>' +
      '<p class="mut">' + (facts.length ? 'I found ' + facts.length + ' fact' + (facts.length > 1 ? 's' : '') + '. Each one becomes questions. Fix or remove any that look wrong.' : 'I could not find facts in that text. Add them below. Each needs a term and its meaning.') + '</p>' +
      facts.map((f, i) => '<div class="fact"><button class="x" data-del="' + i + '">Remove</button><input type="text" data-t="' + i + '" value="' + esc(f.term) + '" placeholder="Term or name"><input type="text" data-d="' + i + '" value="' + esc(f.def) + '" placeholder="Meaning or answer"></div>').join('') +
      '<button class="btn sec" id="b-add">+ Add a fact</button>' +
      (facts.length < 4 ? '<p class="mut">Tip: 4 or more facts make better multiple choice and matching.</p>' : '') +
      '<button class="btn ok" id="b-save">' + (isNew ? 'Save and make questions' : 'Save changes') + '</button>' +
      (isNew ? '' : '<details><summary>More</summary><button class="btn small sec" id="b-imp">Add my own multiple choice questions</button><button class="btn small bad" id="b-delsheet">Delete this sheet</button></details>');
    const sync = () => { main.querySelectorAll('[data-t]').forEach(i => facts[+i.dataset.t].term = i.value.trim()); main.querySelectorAll('[data-d]').forEach(i => facts[+i.dataset.d].def = i.value.trim()); };
    main.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { sync(); facts.splice(+b.dataset.del, 1); draw(); });
    $('#b-add').onclick = () => { sync(); facts.push({ term: '', def: '' }); draw(); const ins = main.querySelectorAll('[data-t]'); ins[ins.length - 1].focus(); };
    $('#b-save').onclick = async () => {
      sync(); d.facts = facts.filter(f => f.term && f.def);
      const sh = { id: d.id, label: d.label, created: d.created || Date.now(), thumb: d.thumb || '', text: d.text || '', lines: (d.lines || []).map(l => ({ text: l.text, conf: l.conf })), facts: d.facts, questions: d.questions || [], source: d.source === 'bundled' ? 'bundled-edited' : (d.source || 'photo') };
      await saveSheet(sh); toast('Saved'); home(); openSheet(sh.id);
    };
    if (!isNew) {
      $('#b-delsheet').onclick = async () => { if (!confirm('Delete "' + d.label + '"?')) return; d.deleted = true; await saveSheet(Object.assign({}, d, { deleted: true })); home(); };
      $('#b-imp').onclick = () => renderImport(d);
    }
  };
  draw();
}
function renderImport(d) {
  main.innerHTML = '<h3>Add multiple choice questions</h3><p class="mut">One per line: question | right answer | wrong 1 | wrong 2 | wrong 3. Wrong answers are optional.</p>' +
    '<textarea id="qs" style="min-height:180px">' + esc((d.questions || []).map(q => [q.q, q.a].concat(q.wrong || []).join(' | ')).join('\n')) + '</textarea><button class="btn ok" id="b-qs">Save questions</button>';
  $('#b-qs').onclick = async () => {
    d.questions = $('#qs').value.split(/\n/).map(l => l.split('|').map(x => x.trim())).filter(p => p[0] && p[1]).map(p => ({ q: p[0], a: p[1], wrong: p.slice(2).filter(Boolean) }));
    await saveSheet(Object.assign({}, d, { source: d.source === 'bundled' ? 'bundled-edited' : d.source })); toast('Saved'); renderFacts(d, false);
  };
}

// ---------- sheet screen: pick a study mode ----------
const MODES = [
  ['mc', '🔘', 'Multiple choice', 'Pick the right answer', 'multiple_choice.gif'],
  ['flash', '🃏', 'Flashcards', 'Tap to flip', 'flashcards.gif'],
  ['tf', '✅', 'True or false', 'Is it right?', 'true_or_false.gif'],
  ['fill', '⌨️', 'Fill in the blank', 'Type the answer', 'fill_in_the_blank.gif'],
  ['match', '🔗', 'Matching', 'Pair them up', 'matching.gif'],
  ['mixed', '🎲', 'Mixed quiz', 'A little of each', 'mixed_quiz.gif']
];
async function openSheet(id) {
  let sh = await getSheet(id);
  if (!sh) { await loadBundled(); sh = await getSheet(id); }
  if (!sh && id) {
    try {
      const r = await fetch('sheets/' + id + '.json', { cache: 'no-cache' });
      if (r.ok) { sh = Object.assign({ source: 'bundled', updated: 0 }, await r.json()); bundled.push(sh); }
    } catch (e) {}
  }
  if (!sh) return home();
  go(() => renderSheet(sh), sh.label || 'Study sheet');
}
function renderSheet(sh) {
  const n = (sh.facts || []).length + (sh.questions || []).length;
  main.innerHTML = (sh.thumb ? '<img alt="" src="' + esc(sh.thumb) + '" style="width:100%;max-height:160px;object-fit:cover;border-radius:12px">' : '') +
    '<p class="mut">' + (sh.facts || []).length + ' facts' + ((sh.questions || []).length ? ' and ' + sh.questions.length + ' extra questions' : '') + '</p>' +
    masteryPanel(sh) +
    (n ? '<div class="modes">' + MODES.map(m => '<button class="mode gifbtn" data-m="' + m[0] + '" aria-label="' + esc(m[2]) + '"><img alt="' + esc(m[2]) + '" src="buttons/' + m[4] + '"></button>').join('') + '</div>'
      : '<div class="card">This sheet has no facts yet. Add some to study it.</div>') +
    (KARAOKE_SONGS.some(song => song.sheet === sh.id) ? '<button class="btn karaoke-open gifbtn" id="b-karaoke" aria-label="Study karaoke"><img alt="Study karaoke" src="buttons/study_karaoke.gif?v=42"></button>' : '');
  main.querySelectorAll('[data-m]').forEach(b => b.onclick = () => startMode(sh, b.dataset.m));
  const mr = $('#b-mreset');
  if (mr) mr.onclick = () => { if (!confirm('Reset mastery for this sheet? Every question goes back to Unknown.')) return; window.Mastery.reset(sh.id); toast('Mastery reset'); renderSheet(sh); };
  const k = $('#b-karaoke'); if (k) k.onclick = () => { karaokeSheet = sh.id; go(() => renderKaraokeList(), 'Study karaoke'); };
}
// Mastery panel on the sheet screen: progress bar, count per level and a reset button.
function masteryPanel(sh) {
  const M = window.Mastery; if (!M) return '';
  M.register(sh);
  const st = M.stats(sh.id);
  if (!st.total) return '';
  return '<div class="mpanel" id="mpanel"><div class="mpanel-top"><b>Mastery</b><span>' + st.mastered + ' / ' + st.total + ' mastered</span>' + M.tierBadge(st) + '</div>' + M.bar(st) +
    '<div class="mlegend">' + [4, 3, 2, 1, 0].map(l => '<span><i style="background:' + M.COLORS[l] + '"></i>' + esc(M.LEVELS[l]) + ' ' + st.counts[l] + '</span>').join('') + '</div>' +
    '<button class="mreset" id="b-mreset" type="button">Reset mastery</button></div>';
}
const masteryOpts = sh => window.Mastery ? { order: facts => window.Mastery.order(sh.id, facts) } : undefined;
function factCount(sh) { return (sh.facts || []).filter(f => f.term && f.def).length; }
// Count choices for every mode: multiples of 10 below the sheet size, plus All.
function countOptions(total) { const out = []; for (let n = 10; n < total; n += 10) out.push(n); return out; }
function startMode(sh, mode) {
  const title = MODES.find(m => m[0] === mode)[2];
  if (mode === 'match' && factCount(sh) < 2) return toast('Matching needs at least 2 facts');
  go(() => renderCountPick(sh, mode), title);
}
function renderCountPick(sh, mode) {
  const title = MODES.find(m => m[0] === mode)[2];
  const total = mode === 'flash' ? (sh.facts || []).length : mode === 'mc' ? factCount(sh) + (sh.questions || []).length : factCount(sh);
  const unit = mode === 'flash' ? 'cards' : mode === 'match' ? 'facts' : 'questions';
  main.innerHTML = '<h2>' + esc(title) + '</h2><p class="mut">How many ' + (mode === 'flash' ? 'cards at a time' : unit) + '?</p>' +
    countOptions(total).map(n => '<button class="btn" data-n="' + n + '">' + n + ' ' + unit + '</button>').join('') +
    '<button class="btn sec" data-n="all">All ' + total + ' ' + unit + '</button>';
  main.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
    const all = b.dataset.n === 'all';
    const n = all ? total : +b.dataset.n;
    if (mode === 'flash') return go(() => renderFlash(sh, n), title);
    const count = n;
    const qs = window.Gen.build(sh, mode, count, masteryOpts(sh));
    if (!qs.length) return toast('Not enough facts for this yet');
    go(() => runQuiz(sh, qs, mode, count), title);
  });
}

// ---------- flashcards ----------
function renderFlash(sh, count) {
  const pool = (sh.facts || []).slice();
  const size = Math.min(count || pool.length, pool.length);
  const M = window.Mastery;
  const pickSet = () => window.Gen.shuffle((M ? M.order(sh.id, pool) : window.Gen.shuffle(pool.slice())).slice(0, size));
  let all = pickSet();
  let deck = window.Gen.shuffle(all.slice());
  const resetDeck = () => { deck = window.Gen.shuffle(all.slice()); draw(); };
  const anotherSet = () => { all = pickSet(); deck = window.Gen.shuffle(all.slice()); draw(); };
  const lvl = c => M ? M.get(sh.id, M.keyOf(c)) : 0;
  const mark = (c, ok) => { if (!M) return; const r = M.record(sh.id, M.keyOf(c), ok); if (r.before !== r.after) toast(M.LEVELS[r.after]); };
  const topBar = () => '<div class="flash-top"><p class="mut">' + deck.length + ' left</p><button class="btn small sec" id="b-reset">Reset deck</button></div>';
  const draw = () => {
    if (!deck.length) {
      main.innerHTML = topBar() + '<div class="score">Done!</div><p class="mut" style="text-align:center">You got them all.</p>' +
        (size < pool.length ? '<button class="btn" id="b-nextset">Another set</button>' : '') +
        '<button class="btn sec" id="b-change">Change amount</button>';
      $('#b-reset').onclick = resetDeck;
      const next = $('#b-nextset'); if (next) next.onclick = anotherSet;
      $('#b-change').onclick = () => go(() => renderCountPick(sh, 'flash'), 'Flashcards');
      return;
    }
    const c = deck[0];
    main.innerHTML = topBar() +
      (M ? '<div class="mline">' + M.badge(lvl(c), 'flash-badge') + '</div>' : '') + '<div class="flash" id="fc"><div class="in"><div class="f"><span class="flash-tag">Question</span><div class="flash-text">' + esc(c.qa ? c.def : c.term) + '</div><span class="flash-hint">Tap to flip</span></div><div class="b"><span class="flash-tag">Answer</span><div class="flash-text">' + esc(c.qa ? c.term : c.def) + '</div>' + (c.context ? '<p class="flash-context">' + esc(c.context) + '</p>' : '') + '</div></div></div>' +
      '<div class="row"><button class="btn flash-reshuffle" id="b-no">Reshuffle</button><button class="btn ok" id="b-yes">Got it</button></div>';
    $('#b-reset').onclick = resetDeck;
    $('#fc').onclick = () => { $('#fc').classList.toggle('flip'); flipSound(); };
    $('#b-yes').onclick = () => { mark(c, true); deck.shift(); draw(); };
    $('#b-no').onclick = () => {
      mark(c, false);
      const card = deck.shift();
      if (!deck.length) deck.push(card);
      else {
        const pos = 1 + Math.floor(Math.random() * deck.length);
        deck.splice(pos, 0, card);
      }
      draw();
    };
  };
  draw();
}

// ---------- answer sounds ----------
let actx;
let lastGoodSound = -1, lastBadSound = -1;
function pickSound(count, last) {
  let n = Math.floor(Math.random() * count);
  if (count > 1 && n === last) n = (n + 1) % count;
  return n;
}
function tone(freq, start, dur, type, gain) {
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = type || 'triangle';
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain || 0.14, start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g); g.connect(actx.destination);
  o.start(start); o.stop(start + dur + 0.02);
}
function speakCue(text, pitch, rate) {
  try {
    if (!window.speechSynthesis) return false;
    const u = new SpeechSynthesisUtterance(text);
    u.pitch = pitch || 1.2;
    u.rate = rate || 1.05;
    u.volume = 1;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    return true;
  } catch (e) { return false; }
}
function cashRegister(now) {
  tone(1318, now, 0.12, 'square', 0.08);
  tone(1760, now + 0.08, 0.16, 'square', 0.07);
  const len = Math.floor(actx.sampleRate * 0.18);
  const buf = actx.createBuffer(1, len, actx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = actx.createBufferSource();
  const g = actx.createGain();
  const f = actx.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = 1800;
  src.buffer = buf;
  g.gain.setValueAtTime(0.12, now + 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
  src.connect(f); f.connect(g); g.connect(actx.destination);
  src.start(now + 0.12);
}
function sound(ok) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = actx || new AC();
    if (actx.state === 'suspended') actx.resume();
    const now = actx.currentTime;
    if (ok) {
      const n = pickSound(5, lastGoodSound);
      lastGoodSound = n;
      if (n === 0) [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, now + i * 0.09, 0.18, 'triangle', 0.16));
      else if (n === 1) cashRegister(now);
      else if (n === 2) { if (!speakCue('Yay!', 1.6, 1.05)) [659, 784, 988, 1319].forEach((f, i) => tone(f, now + i * 0.07, 0.16, 'sine', 0.15)); }
      else if (n === 3) { if (!speakCue('Woohoo!', 1.4, 0.95)) { tone(392, now, 0.22, 'triangle', 0.14); tone(523, now + 0.16, 0.28, 'triangle', 0.15); tone(784, now + 0.34, 0.32, 'triangle', 0.14); } }
      else [784, 988, 1175, 1568].forEach((f, i) => tone(f, now + i * 0.06, 0.14, 'sine', 0.13));
    } else {
      const n = pickSound(4, lastBadSound);
      lastBadSound = n;
      if (n === 0) {
        tone(140, now, 0.28, 'sawtooth', 0.28);
        tone(132, now, 0.28, 'square', 0.22);
        tone(98, now + 0.26, 0.42, 'sawtooth', 0.3);
        tone(90, now + 0.26, 0.42, 'square', 0.22);
      } else if (n === 1) {
        tone(110, now, 0.55, 'sawtooth', 0.26);
        tone(104, now + 0.02, 0.55, 'square', 0.2);
        tone(82, now + 0.42, 0.7, 'sawtooth', 0.28);
      } else if (n === 2) {
        [220, 185, 147, 110].forEach((f, i) => {
          tone(f, now + i * 0.2, 0.28, 'sawtooth', 0.26);
          tone(f * 0.94, now + i * 0.2, 0.28, 'square', 0.16);
        });
      } else {
        speakCue('Wrong!', 0.35, 0.75);
        tone(160, now, 0.2, 'square', 0.24);
        tone(150, now, 0.2, 'sawtooth', 0.2);
        tone(80, now + 0.22, 0.55, 'sawtooth', 0.3);
      }
    }
  } catch (e) {}
}

function flipSound() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = actx || new AC();
    if (actx.state === 'suspended') actx.resume();
    const now = actx.currentTime;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(420, now);
    o.frequency.exponentialRampToValueAtTime(980, now + 0.08);
    o.frequency.exponentialRampToValueAtTime(520, now + 0.18);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    o.connect(g); g.connect(actx.destination);
    o.start(now); o.stop(now + 0.22);
  } catch (e) {}
}

// ---------- quiz runner (multiple choice / true or false / fill in the blank / matching / mixed) ----------
function runQuiz(sh, qs, mode, count) {
  count = count || 10;
  let i = 0, right = 0; const missed = [];
  const duckSess = window.Duck ? window.Duck.session() : null; let qStart = 0;
  const qKey = q => (sh.id || '') + '|' + q.type + '|' + (q.type === 'match' ? q.pairs.map(p => p.term).join('~') : (q.q || q.statement || '') + '|' + (q.proposed || q.term || '') + '|' + (q.answer != null ? q.answer : ''));
  const M = window.Mastery;
  const mKey = f => M ? M.keyOf(f) : '';
  const lvlOf = q => M && q.fact ? M.get(sh.id, mKey(q.fact)) : 0;
  // Record mastery for the question and update its badge. Returns the level before the answer.
  const markQ = (q, ok) => {
    if (!M || !q.fact) return null;
    const r = M.record(sh.id, mKey(q.fact), ok);
    const el = main.querySelector('.qbadge');
    if (el) el.outerHTML = M.badge(r.after, 'qbadge ' + (r.after > r.before ? 'up' : r.after < r.before ? 'down' : ''));
    return r.before;
  };
  const badgeHtml = q => M && q.fact ? '<div class="mline">' + M.badge(lvlOf(q), 'qbadge') + '</div>' : '';
  const reward = (q, ok) => {
    const before = q.type === 'match' ? null : markQ(q, ok);
    try { if (window.Duck) window.Duck.answer(duckSess, qKey(q), ok, performance.now() - qStart, before); } catch (e) {}
  };
  const next = () => { i++; i < qs.length ? draw() : done(); };
  const head = () => '<div class="prog"><div style="width:' + (i / qs.length * 100) + '%"></div></div><p class="mut">Question ' + (i + 1) + ' of ' + qs.length + '</p>' + badgeHtml(qs[i]);
  const nextBtn = '<button class="btn" id="b-next">Next</button>';
  function draw() {
    const q = qs[i]; qStart = performance.now();
    if (q.type === 'mc') {
      main.innerHTML = head() + '<div class="q">' + esc(q.q) + '</div><div class="choices">' + q.options.map((o, k) => '<button class="opt" data-k="' + k + '">' + esc(o) + '</button>').join('') + '</div><div id="after"></div>';
      main.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        const pick = q.options[+b.dataset.k], ok = pick === q.answer;
        main.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (q.options[+x.dataset.k] === q.answer) x.classList.add('right'); });
        sound(ok); reward(q, ok);
        if (!ok) { b.classList.add('wrong'); missed.push(q); } else right++;
        $('#after').innerHTML = (q.context ? '<div class="fb close">' + esc(q.context) + '</div>' : '') + nextBtn; $('#b-next').onclick = next;
      });
    } else if (q.type === 'tf') {
      main.innerHTML = head() + '<div class="q">True or false?</div><div class="card"><p>' + esc(q.q || q.statement || '') + '</p><b>' + esc(q.proposed || q.term) + '</b></div>' +
        '<div class="row"><button class="opt" data-v="1" style="text-align:center">True</button><button class="opt" data-v="0" style="text-align:center">False</button></div><div id="after"></div>';
      main.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        const ok = (b.dataset.v === '1') === q.answer;
        main.querySelectorAll('.opt').forEach(x => { x.disabled = true; if ((x.dataset.v === '1') === q.answer) x.classList.add('right'); });
        sound(ok); reward(q, ok);
        if (ok) right++; else { b.classList.add('wrong'); missed.push(q); }
        $('#after').innerHTML = (q.answer ? '<div class="fb ok">True.</div>' : '<div class="fb bad">False. The answer is ' + esc(q.correct) + '.</div>') + (q.context ? '<div class="fb close">' + esc(q.context) + '</div>' : '') + nextBtn; $('#b-next').onclick = next;
      });
    } else if (q.type === 'fill') {
      main.innerHTML = head() + '<div class="q">' + esc(q.q) + '</div>' + (q.hint ? '<p class="mut">' + esc(q.hint) + '</p>' : '') +
        '<input type="text" id="ans" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Type your answer"><button class="btn" id="b-chk">Check</button><button class="btn sec small" id="b-skip">Show answer</button><div id="after"></div>';
      const inp = $('#ans'); inp.focus();
      const finish = r => {
        inp.disabled = true; $('#b-chk').remove(); $('#b-skip').remove();
        const fb = r.result === 'exact' ? '<div class="fb ok">✅ Correct!</div>'
          : r.result === 'close' ? '<div class="fb close">✅ Correct! Watch the spelling: <b>' + esc(q.answer) + '</b></div>'
          : '<div class="fb bad">❌ Not quite. The answer is <b>' + esc(q.answer) + '</b></div>';
        sound(r.result !== 'wrong'); reward(q, r.result !== 'wrong');
        if (r.result === 'wrong') missed.push(q); else right++;
        $('#after').innerHTML = fb + (q.context ? '<div class="fb close">' + esc(q.context) + '</div>' : '') + nextBtn; $('#b-next').onclick = next; $('#b-next').focus();
      };
      $('#b-chk').onclick = () => { if (!inp.value.trim()) return inp.focus(); finish(window.Fuzzy.check(inp.value, q.answer)); };
      inp.onkeydown = e => { if (e.key === 'Enter') $('#b-chk') && $('#b-chk').click(); };
      $('#b-skip').onclick = () => finish({ result: 'wrong' });
    } else if (q.type === 'match') {
      const pairs = q.pairs, L = window.Gen.shuffle(pairs.map((p, k) => ({ k, t: p.term }))), R = window.Gen.shuffle(pairs.map((p, k) => ({ k, t: p.def })));
      let sel = null, mistakes = 0, done = 0; const missedPair = new Set();
      const qaMatch = pairs.some(p => p.qa);
      const left = qaMatch ? window.Gen.shuffle(pairs.map((p, k) => ({ k, t: p.def }))) : L;
      const rightCol = qaMatch ? window.Gen.shuffle(pairs.map((p, k) => ({ k, t: p.term }))) : R;
      main.innerHTML = head() + '<div class="q">' + (qaMatch ? 'Match each question to its answer' : 'Match each term to its meaning') + '</div><p class="mut">' + (qaMatch ? 'Tap a question then tap its answer.' : 'Tap a term then tap its meaning.') + '</p><div class="match">' +
        '<div>' + left.map(x => '<button data-l="' + x.k + '">' + (M ? M.badge(M.get(sh.id, mKey(pairs[x.k])), 'pbadge') : '') + esc(x.t) + '</button>').join('') + '</div><div>' + rightCol.map(x => '<button data-r="' + x.k + '">' + esc(x.t) + '</button>').join('') + '</div></div><div id="after"></div>';
      main.querySelectorAll('.match>div').forEach(col => col.style.display = 'grid');
      main.querySelectorAll('.match>div').forEach(col => col.style.gap = '8px');
      main.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { if (b.classList.contains('done')) return; main.querySelectorAll('[data-l]').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b; });
      main.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
        if (!sel || b.classList.contains('done')) return;
        if (sel.dataset.l === b.dataset.r) { sound(true);
          if (M) { const k = +sel.dataset.l, r = M.record(sh.id, mKey(pairs[k]), !missedPair.has(k)); const pb = sel.querySelector('.pbadge'); if (pb) pb.outerHTML = M.badge(r.after, 'pbadge ' + (r.after > r.before ? 'up' : r.after < r.before ? 'down' : '')); }
          sel.classList.remove('sel'); sel.classList.add('done'); b.classList.add('done'); sel = null; done++;
          if (done === pairs.length) { const ok = mistakes === 0; reward(q, ok); if (ok) right++; else missed.push(q);
            $('#after').innerHTML = '<div class="fb ' + (ok ? 'ok">✅ All matched!' : 'close">All matched with ' + mistakes + ' miss' + (mistakes > 1 ? 'es' : '')) + '</div>' + nextBtn; $('#b-next').onclick = next; }
        } else { sound(false); mistakes++; missedPair.add(+sel.dataset.l); b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 500); }
      });
    }
  }
  function done() {
    const pct = Math.round(right / qs.length * 100);
    main.innerHTML = '<div class="score">' + right + ' / ' + qs.length + '</div><p style="text-align:center" class="mut">' + (pct >= 90 ? 'Awesome job!' : pct >= 70 ? 'Nice work!' : 'Keep practicing. You got this!') + '</p>' +
      (missed.length ? '<h3>Review these</h3>' + missed.map(q => '<div class="card"><b>' + esc(q.type === 'tf' ? q.term : q.type === 'match' ? 'Matching round' : q.q) + '</b><p class="mut">' + esc(q.type === 'tf' ? q.correct : q.type === 'match' ? q.pairs.map(p => p.term + ' = ' + p.def).join(' · ') : q.answer) + '</p></div>').join('') : '') +
      '<button class="btn" id="b-again">Try again</button><button class="btn sec" id="b-other">Another set</button><button class="btn sec" id="b-sheet">Back to sheet</button>';
    $('#b-again').onclick = () => { i = 0; right = 0; missed.length = 0; draw(); };
    $('#b-other').onclick = () => { qs = window.Gen.build(sh, mode, count, masteryOpts(sh)); i = 0; right = 0; missed.length = 0; draw(); };
    $('#b-sheet').onclick = back;
  }
  draw();
}

// ---------- study karaoke ----------
let karaoke = null;
function karaokeBounce(w, t) {
  const enter = t - w.s;
  let y = 0, scale = 1;
  if (enter >= -0.02 && enter < 0.34) {
    const p = Math.max(0, Math.min(1, (enter + 0.02) / 0.36));
    const hop = Math.sin(p * Math.PI);
    y = -12 * hop;
    scale = 1 + 0.16 * hop;
  } else if (t >= w.s && t < w.e + 0.04) {
    scale = 1.08;
  }
  return 'transform:translateY(' + y.toFixed(2) + 'px) scale(' + scale.toFixed(3) + ')';
}

function stopKaraoke() {
  if (!karaoke) return;
  cancelAnimationFrame(karaoke.raf);
  if (karaoke.audio) { karaoke.audio.pause(); karaoke.audio.removeAttribute('src'); karaoke.audio.load(); karaoke.audio.remove(); }
  const bar = document.getElementById('karaoke-bar');
  if (bar) bar.remove();
  document.body.classList.remove('karaoke-on');
  karaoke = null;
}
const KARAOKE_SONGS = [
  { id: 'constitutions-song', sheet: 'chapter-7-confederation-and-constitution', title: "The Constitution's Song", note: 'History Chapter 7 Study Guide · Pirate shanty', audio: 'songs/constitutions-song.mp3', lyrics: 'songs/constitutions-song.json', duration: 104 },
  { id: 'two-houses-one-voice', sheet: 'chapter-7-confederation-and-constitution', title: 'Two Houses, One Voice', note: 'History Chapter 7 Study Guide · K-pop version', audio: 'songs/two-houses-one-voice.mp3', lyrics: 'songs/two-houses-one-voice.json', duration: 200 },
  { id: 'walk-in-the-spirit', sheet: 'literature-unit-4-study-guide', title: 'Walk in the Spirit', note: 'Literature Unit 4 Study Guide · Female folk', audio: 'songs/walk-in-the-spirit.mp3', lyrics: 'songs/walk-in-the-spirit.json', duration: 123 },
  { id: 'mango-smoothie', sheet: 'literature-unit-4-study-guide', title: 'Mango Smoothie', note: 'Literature Unit 4 Study Guide · Pirate song', audio: 'songs/mango-smoothie.mp3', lyrics: 'songs/mango-smoothie.json', duration: 115 },
];
let karaokeSheet = 'chapter-7-confederation-and-constitution';
function songsForSheet() {
  return KARAOKE_SONGS.filter(s => s.sheet === karaokeSheet);
}
function renderKaraokeList() {
  stopKaraoke();
  const songs = songsForSheet();
  main.innerHTML = '<h2>Study karaoke</h2><p class="mut">Pick a song.</p>' +
    songs.map(s => '<button class="sheet song-pick" data-song="' + s.id + '"><div class="ph">🎤</div><div><b>' + esc(s.title) + '</b><span>' + esc(s.note) + '</span></div></button>').join('');
  main.querySelectorAll('[data-song]').forEach(b => b.onclick = () => {
    const song = KARAOKE_SONGS.find(s => s.id === b.dataset.song);
    go(() => renderKaraoke(song), song.title);
  });
}
async function renderKaraoke(song) {
  song = song || songsForSheet()[0] || KARAOKE_SONGS[0];
  stopKaraoke();
  document.body.classList.add('karaoke-on');
  main.innerHTML = '<div class="card karaoke-card"><h2>' + esc(song.title) + '</h2><p class="mut">' + esc(song.note) + '</p>' +
    '<button class="btn" id="k-play">Play</button>' +
    '<input id="k-seek" type="range" min="0" max="' + song.duration + '" step="0.1" value="0" aria-label="Song position">' +
    '<p class="mut" id="k-time">0:00</p>' +
    '<div class="karaoke-bar" id="karaoke-bar"><div class="lyric-cur">Get ready to sing along</div><div class="nxt"></div></div></div>';
  const audio = new Audio(song.audio);
  audio.id = 'k-audio';
  audio.hidden = true;
  document.body.append(audio);
  audio.preload = 'auto';
  const started = audio.play();
  const bar = document.getElementById('karaoke-bar');
  karaoke = { audio, raf: 0, data: null, lineKey: '' };
  const play = $('#k-play');
  const seek = $('#k-seek');
  const timeEl = $('#k-time');
  const fmt = s => { s = Math.max(0, s || 0); const m = Math.floor(s / 60); const r = Math.floor(s % 60); return m + ':' + String(r).padStart(2, '0'); };
  const mine = karaoke;
  try {
    const r = await fetch(song.lyrics, { cache: 'no-cache' });
    const data = await r.json();
    if (karaoke !== mine) return;
    karaoke.data = data;
  } catch (e) { if (karaoke === mine) bar.querySelector('.lyric-cur').textContent = 'The song lyrics could not load.'; }
  play.onclick = () => {
    if (audio.paused) audio.play().catch(() => toast('Tap Play again to start the song'));
    else audio.pause();
  };
  audio.onplay = () => { play.textContent = 'Pause'; };
  audio.onpause = () => { play.textContent = 'Play'; };
  audio.onended = () => { play.textContent = 'Play'; };
  if (started) started.then(() => { if (karaoke === mine && !audio.paused) play.textContent = 'Pause'; }).catch(() => {});
  else if (!audio.paused) play.textContent = 'Pause';
  seek.oninput = () => { audio.currentTime = +seek.value; };
  function lineAt(t) {
    const lines = karaoke && karaoke.data && karaoke.data.lines;
    if (!lines) return null;
    for (let i = 0; i < lines.length; i++) {
      const L = lines[i];
      const nextStart = lines[i + 1] ? lines[i + 1].s : L.e + 1.2;
      if (t >= L.s - 0.15 && t < nextStart) return { cur: L, next: lines[i + 1] || null, i };
      if (t < L.s - 0.15) return { cur: null, next: L, i };
    }
    return null;
  }
  function tick() {
    if (!karaoke) return;
    const t = audio.currentTime + 0.18;
    if (timeEl) timeEl.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration || song.duration);
    if (seek && document.activeElement !== seek) seek.value = String(audio.currentTime || 0);
    const hit = lineAt(t);
    const curEl = bar.querySelector('.lyric-cur');
    const nxtEl = bar.querySelector('.nxt');
    if (!hit || !hit.cur) {
      const key = 'idle:' + (hit && hit.next ? hit.next.t : '');
      if (karaoke.lineKey !== key) {
        karaoke.lineKey = key;
        curEl.textContent = audio.currentTime < 1 ? 'Get ready to sing along' : '';
        nxtEl.textContent = hit && hit.next ? hit.next.t : '';
      }
    } else {
      const key = String(hit.i);
      if (karaoke.lineKey !== key) {
        karaoke.lineKey = key;
        curEl.innerHTML = hit.cur.w.map(w => '<span>' + esc(w.t) + '</span>').join(' ');
        nxtEl.textContent = hit.next ? hit.next.t : '';
      }
      const spans = curEl.querySelectorAll('span');
      hit.cur.w.forEach((w, i) => {
        const span = spans[i];
        if (!span) return;
        const on = t >= w.s - 0.03 && t < w.e + 0.04;
        const gone = t >= w.e + 0.04;
        const cls = on ? 'on' : (gone ? 'gone' : '');
        if (span.className !== cls) span.className = cls;
        if (on || gone) span.style.cssText = karaokeBounce(w, t);
        else if (span.style.cssText) span.removeAttribute('style');
      });
    }
    karaoke.raf = requestAnimationFrame(tick);
  }
  karaoke.raf = requestAnimationFrame(tick);
}

// ---------- start ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
function sheetFromUrl() {
  var m = /[?&]sheet=([^&]+)/.exec(location.search || '');
  return m ? decodeURIComponent(m[1]) : '';
}
(async () => {
  try { history.replaceState({ n: 0 }, ''); } catch (e) {}
  useEmbeddedSheets();
  await Promise.race([loadBundled(), new Promise(ok => setTimeout(ok, 2500))]);
  if (!bundled.length) useEmbeddedSheets();
  var want = sheetFromUrl();
  home();
  if (want) openSheet(want);
  loadBundled().then(() => { if (!want && stack.length <= 1 && bundled.length) renderHome(); }).catch(() => {});
})();
