// Fuzzy answer checking for fill in the blank. Accepts close spellings and checks key names and words for long
// history answers. Returns { result: 'exact' | 'close' | 'wrong', answer }.
(function () {
  'use strict';
  const STOP = new Set('a an the of and or to in on at by for from with was were is are be been as that this it its his her their they he she who which into over under than then also had has have not but so'.split(' '));
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/&/g, ' and ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function lev(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length; if (!b.length) return a.length;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  function sim(a, b) { const m = Math.max(a.length, b.length); return m ? 1 - lev(a, b) / m : 1; }
  // Allowed typos for one word: short words must be nearly exact; numbers (years) must be exact.
  function wordOk(want, got) {
    if (/^\d+$/.test(want)) return want === got;
    const d = lev(want, got);
    const allow = want.length <= 3 ? 0 : want.length <= 5 ? 1 : want.length <= 8 ? 2 : 3;
    return d <= allow;
  }
  function keyWords(n) {
    const w = n.split(' ').filter(Boolean);
    const k = w.filter(x => !STOP.has(x) && (x.length > 2 || /^\d+$/.test(x)));
    return k.length ? k : w;
  }
  function check(typed, answer) {
    const t = norm(typed), a = norm(answer);
    if (!t) return { result: 'wrong', answer };
    if (t === a) return { result: 'exact', answer };
    const strip = s => s.split(' ').filter(x => !STOP.has(x)).join(' ');
    if (strip(t) && strip(t) === strip(a)) return { result: 'exact', answer };
    // Whole answer close enough (short answers like names)
    const s = sim(t.replace(/ /g, ''), a.replace(/ /g, ''));
    const kw = keyWords(a), tw = t.split(' ');
    if (kw.length <= 2) {
      if (kw.every(k => tw.some(x => wordOk(k, x)))) return { result: 'close', answer };
      // run-together or split words
      if (s >= 0.8 && !/\d/.test(a)) return { result: 'close', answer };
      return { result: 'wrong', answer };
    }
    // Long answers: count key words that appear (with typos allowed)
    const hit = kw.filter(k => tw.some(x => wordOk(k, x))).length;
    const nums = kw.filter(k => /^\d+$/.test(k));
    const numsOk = nums.every(n => tw.includes(n));
    if (numsOk && hit / kw.length >= 0.75) return { result: hit === kw.length && s > 0.9 ? 'exact' : 'close', answer };
    return { result: 'wrong', answer };
  }
  window.Fuzzy = { check, norm, sim, lev };
})();
