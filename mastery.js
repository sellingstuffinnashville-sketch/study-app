// Mastery mode (like Blooket). Every fact or question has a level saved on this phone.
// Levels: 0 Unknown, 1 Needs Review, 2 Familiar, 3 Proficient, 4 Mastered.
// Right answer: up one level (Unknown goes straight to Familiar). Wrong answer: down one level, never below Needs Review.
// Weaker questions are picked more often.
'use strict';
(function () {
  const KEY = 'btt-mastery-v1';
  const LEVELS = ['Unknown', 'Needs Review', 'Familiar', 'Proficient', 'Mastered'];
  const SHORT = ['NEW', 'REVIEW', 'FAMILIAR', 'PRO', 'MASTERED'];
  const COLORS = ['#9a8f86', '#e0453a', '#f0a21a', '#3a9ad9', '#2fb35a'];
  const WEIGHT = [3, 4, 2, 1.2, 0.5];
  // Home screen tiers. Score is the average level as a percent of Mastered.
  const TIERS = [
    { min: 0, name: 'Egg', color: '#e9ddd0', ink: '#3b2418' },
    { min: 15, name: 'Bronze', color: '#c77b3a', ink: '#fff' },
    { min: 40, name: 'Silver', color: '#b9c2cc', ink: '#3b2418' },
    { min: 70, name: 'Gold', color: '#ffd23f', ink: '#3b2418' },
    { min: 100, name: 'Champion', color: '#7a4de0', ink: '#fff' }
  ];
  let S;
  function load() { try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; } if (!S || !S.sheets) S = { v: 1, sheets: {} }; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  load();
  const norm = t => String(t == null ? '' : t).trim().toLowerCase().replace(/\s+/g, ' ');
  // One key per fact or custom question.
  function keyOf(f) {
    if (!f) return '';
    if (f.custom) return 'c:' + norm(f.custom);
    return 'f:' + norm(f.term) + '|' + norm(f.def);
  }
  const registered = {};
  function keysFor(sheetId) {
    if (registered[sheetId]) return registered[sheetId];
    const b = (window.BUNDLED_SHEETS || []).find(s => s && s.id === sheetId);
    return b ? sheetKeys(b) : [];
  }
  function sheetKeys(sh) {
    return (sh.facts || []).filter(f => f.term && f.def).map(keyOf).concat((sh.questions || []).filter(q => q && q.q && q.a).map(q => keyOf({ custom: q.q })));
  }
  function register(sh) { if (sh && sh.id) registered[sh.id] = sheetKeys(sh); }
  function get(sheetId, key) { const m = S.sheets[sheetId]; return (m && m[key]) || 0; }
  function record(sheetId, key, ok) {
    if (!sheetId || !key) return { before: 0, after: 0 };
    const m = S.sheets[sheetId] || (S.sheets[sheetId] = {});
    const before = m[key] || 0;
    let after;
    if (ok) after = before === 0 ? 2 : Math.min(4, before + 1);
    else after = Math.max(1, before - 1);
    m[key] = after; save();
    try { if (window.Duck && window.Duck.checkSpecials) window.Duck.checkSpecials(sheetId); } catch (e) {}
    return { before, after };
  }
  // Weighted random order without replacement: weak questions come first more often.
  function order(sheetId, facts, keyFn) {
    keyFn = keyFn || keyOf;
    return facts.map(f => ({ f, k: Math.pow(Math.random(), 1 / WEIGHT[get(sheetId, keyFn(f))]) }))
      .sort((a, b) => b.k - a.k).map(x => x.f);
  }
  function stats(sheetId, keys) {
    keys = keys || keysFor(sheetId);
    const counts = [0, 0, 0, 0, 0];
    keys.forEach(k => counts[get(sheetId, k)]++);
    const total = keys.length;
    const score = total ? Math.round(keys.reduce((a, k) => a + get(sheetId, k), 0) / (4 * total) * 100) : 0;
    const mastered = counts[4];
    const pct = total ? Math.round(mastered / total * 100) : 0;
    const all = total > 0 && mastered === total;
    let tier = TIERS[0];
    TIERS.forEach(t => { if (score >= t.min) tier = t; });
    if (!all && tier.min >= 100) tier = TIERS[3];
    return { counts, total, mastered, pct, score, all, tier };
  }
  function reset(sheetId) { delete S.sheets[sheetId]; save(); }
  const escH = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function badge(level, extra) {
    return '<span class="mbadge' + (extra ? ' ' + extra : '') + '" data-level="' + level + '" style="background:' + COLORS[level] + '" title="' + escH(LEVELS[level]) + '">' + escH(LEVELS[level]) + '</span>';
  }
  // Stacked bar: one colored segment per level, Mastered on the left.
  function bar(st, cls) {
    if (!st.total) return '<div class="mbar ' + (cls || '') + '"></div>';
    return '<div class="mbar ' + (cls || '') + '" role="img" aria-label="' + st.mastered + ' of ' + st.total + ' mastered">' + [4, 3, 2, 1, 0].map(l => st.counts[l] ? '<i style="width:' + (st.counts[l] / st.total * 100) + '%;background:' + COLORS[l] + '"></i>' : '').join('') + '</div>';
  }
  function tierBadge(st) { return '<span class="mtier" style="background:' + st.tier.color + ';color:' + st.tier.ink + '">' + escH(st.tier.name) + '</span>'; }
  window.Mastery = { LEVELS, SHORT, COLORS, TIERS, keyOf, keysFor, register, get, record, order, stats, reset, badge, bar, tierBadge, _state: () => S };
})();
