// Turns study sheet text into facts (term + meaning) and builds questions from them. This is a simple rule based
// generator: it works best when the sheet has lines like "Term - meaning" or "Term: meaning".
(function () {
  'use strict';
  const SEP = /\s+[-\u2013\u2014=]+\s+|\s*[:\u2192]\s+|\s*=\s*|\s+-\s*/;
  const BULLET = /^\s*(?:[\u2022\u25cf\u25aa\u25e6*\u00b7>-]+|\(?\d{1,3}[.)]|\(?[a-zA-Z][.)])\s+/;
  function cleanTerm(s) { return s.replace(BULLET, '').replace(/^[\s"'\u201c]+|[\s"'\u201d.,;]+$/g, '').trim(); }
  function cleanDef(s) { return s.replace(/^[\s"'\u201c]+|[\s"'\u201d]+$/g, '').replace(/\s+/g, ' ').trim(); }
  function parseFacts(text) {
    const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const facts = []; let last = null; let q = null;
    for (const raw of lines) {
      let m;
      if ((m = raw.match(/^\s*(?:Q|Question)\s*[:.)-]\s*(.+)$/i))) { q = m[1].trim(); last = null; continue; }
      if (q && (m = raw.match(/^\s*(?:A|Answer)\s*[:.)-]\s*(.+)$/i))) { facts.push({ term: cleanDef(m[1]), def: cleanDef(q), qa: true }); q = null; last = null; continue; }
      const line = raw.replace(BULLET, '');
      const sm = line.match(SEP);
      if (sm && sm.index > 0) {
        const term = cleanTerm(line.slice(0, sm.index)), def = cleanDef(line.slice(sm.index + sm[0].length));
        if (term.length >= 1 && term.length <= 70 && term.split(' ').length <= 9 && def.length >= 3) {
          last = { term, def }; facts.push(last); continue;
        }
      }
      // "X was the ..." / "X is a ..." style sentence
      if ((m = line.match(/^([A-Z0-9][^.,;]{1,60}?)\s+(was|were|is|are|means|refers to)\s+(.{6,})$/))) {
        const term = cleanTerm(m[1]);
        if (term.split(' ').length <= 6) { last = { term, def: cleanDef(m[2] + ' ' + m[3]) }; facts.push(last); continue; }
      }
      // continuation of the previous meaning
      if (last && /^[a-z(,]/.test(line)) { last.def = cleanDef(last.def + ' ' + line); continue; }
      last = null;
    }
    // drop duplicates
    const seen = new Set();
    return facts.filter(f => { const k = f.term.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
      .map(f => ({ term: f.term, def: f.def.replace(/[.;]+$/, '') }));
  }
  function guessLabel(lines) {
    const good = lines.map(l => String(l.text != null ? l.text : l).trim())
      .filter(t => (t.match(/[A-Za-z]/g) || []).length >= 3 && t.length <= 70);
    const top = good.slice(0, 4);
    const pref = top.find(t => /(study guide|review|chapter|unit|lesson|quiz|test|exam|notes|vocab|history|war|revolution|era|age|empire|civiliz)/i.test(t));
    let label = pref || top.find(t => !SEP.test(t)) || top[0] || '';
    label = label.replace(BULLET, '').replace(/[:\-\u2013\u2014]+$/, '').trim();
    return label.length > 60 ? label.slice(0, 60).trim() : label;
  }
  // ---------- question building ----------
  const rnd = n => Math.floor(Math.random() * n);
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const isYear = s => /^\s*(c\.\s*)?\d{3,4}(\s*(bc|bce|ad|ce))?\s*$/i.test(s);
  const isName = s => { const w = s.trim().split(/\s+/); return w.length <= 4 && w.every(x => /^[A-Z][a-zA-Z.'-]*$/.test(x) || /^(of|the|de|van|von)$/.test(x)); };
  const kind = s => isYear(s) ? 'year' : isName(s) ? 'name' : s.split(' ').length > 6 ? 'long' : 'short';
  const NAMES = ['George Washington', 'Thomas Jefferson', 'Abraham Lincoln', 'Benjamin Franklin', 'John Adams', 'Andrew Jackson', 'Theodore Roosevelt', 'Ulysses S. Grant', 'Robert E. Lee', 'Alexander Hamilton', 'James Madison', 'Frederick Douglass', 'Harriet Tubman', 'Napoleon Bonaparte', 'Queen Elizabeth I', 'King George III', 'Julius Caesar', 'Martin Luther King Jr.', 'Franklin D. Roosevelt', 'Woodrow Wilson'];
  const SHORT = ['The Bill of Rights', 'The Magna Carta', 'The Louisiana Purchase', 'The Emancipation Proclamation', 'Manifest Destiny', 'The Industrial Revolution', 'The Monroe Doctrine', 'The Articles of Confederation', 'The Great Depression', 'The Treaty of Paris', 'Reconstruction', 'The Boston Tea Party', 'The Constitution', 'Federalism', 'Imperialism'];
  const same = (a, b) => window.Fuzzy.norm(a) === window.Fuzzy.norm(b);
  const isYesNo = s => /^(yes|no)\b/i.test(String(s).trim());
  const isDuration = s => /\b\d+\s*(years?|months?|days?)\b/i.test(s) || /as long as/i.test(s);
  const isNumber = s => /^\s*\d+\s*$/.test(s);
  const isList = s => String(s).split(',').length >= 3;
  function shape(s) {
    s = String(s || '');
    if (isYesNo(s)) return 'yesno';
    if (isDuration(s)) return 'duration';
    if (isNumber(s)) return 'number';
    if (/^article\s+\d+/i.test(s)) return 'article';
    if (/^(legislative|executive|judicial)$/i.test(s.trim())) return 'branch';
    if (isList(s)) return 'list';
    return kind(s);
  }
  function scrambleList(answer) {
    const parts = String(answer).split(/\s*,\s*/).map(x => x.trim()).filter(Boolean);
    if (parts.length < 3) return [];
    const out = [];
    for (let n = 0; n < 12 && out.length < 3; n++) {
      const s = shuffle(parts).join(', ');
      if (!same(s, answer) && !out.some(o => same(o, s))) out.push(s);
    }
    return out;
  }
  function nearbyNumbers(answer) {
    const n = parseInt(String(answer).match(/\d+/)[0], 10);
    const unit = (String(answer).match(/years?|months?|days?/i) || [''])[0];
    const opts = shuffle([1, 2, 3, 4, 5, 6, 8, 10, 12].filter(x => x !== n)).slice(0, 6);
    return opts.map(x => unit ? (x + ' ' + unit) : String(x));
  }
  function distractors(answer, pool, fact) {
    if (fact && Array.isArray(fact.wrong) && fact.wrong.filter(Boolean).length >= 3) return fact.wrong.filter(Boolean).slice(0, 3);
    const out = [];
    const add = p => { if (out.length >= 3 || !p || same(p, answer) || out.some(o => same(o, p))) return; out.push(p); };
    if (isList(answer)) scrambleList(answer).forEach(add);
    const sh = shape(answer);
    const others = shuffle((pool || []).filter(p => p && !same(p, answer) && !(isYesNo(p) && sh !== 'yesno')));
    others.filter(p => shape(p) === sh).forEach(add);
    if ((sh === 'duration' || sh === 'number') && out.length < 3) nearbyNumbers(answer).forEach(add);
    if (sh === 'yesno') ['Yes', 'No', 'Yes, if they become a citizen'].forEach(add);
    if (sh === 'branch') ['Legislative', 'Executive', 'Judicial'].forEach(add);
    if (sh === 'article') ['Article 1', 'Article 2', 'Article 3', 'Article 4', 'Article 5'].forEach(add);
    // Only fall back to other sheet answers when they are the same kind of answer.
    others.filter(p => shape(p) === sh).forEach(add);
    const k = kind(answer);
    if (out.length < 3 && k === 'year') {
      const y = parseInt(answer.match(/\d{3,4}/)[0], 10);
      for (const d of shuffle([-12, -7, -4, -2, 3, 5, 9, 14])) { if (out.length >= 3) break; const c = answer.replace(/\d{3,4}/, String(y + d)); if (!out.includes(c)) out.push(c); }
    }
    const fill = k === 'name' ? NAMES : SHORT;
    for (const p of shuffle(fill)) { if (out.length >= 3) break; if (!same(p, answer) && !out.some(o => same(o, p))) out.push(p); }
    return out.slice(0, 3);
  }
  function mc(f, facts, sheet) {
    // Usually: show the meaning, pick the term. For short meanings sometimes reverse it.
    const shortDefs = facts.filter(x => x.def.split(' ').length <= 10);
    if (!f.qa && f.def.split(' ').length <= 10 && shortDefs.length >= 4 && Math.random() < 0.35) {
      const wrong = distractors(f.def, shortDefs.map(x => x.def), f);
      return { type: 'mc', q: 'What is ' + f.term + '?', answer: f.def, options: shuffle([f.def].concat(wrong)), context: f.context || '' };
    }
    const wrong = distractors(f.term, facts.map(x => x.term), f);
    return { type: 'mc', q: f.qa ? f.def : 'Which one matches this? ' + f.def, answer: f.term, options: shuffle([f.term].concat(wrong)), context: f.context || '' };
  }
  function tf(f, facts) {
    const wrongs = distractors(f.term, facts.map(x => x.term), f);
    const makeFalse = wrongs.length && Math.random() < 0.5;
    const proposed = makeFalse ? wrongs[0] : f.term;
    if (f.qa) {
      return { type: 'tf', qa: true, q: f.def, proposed, answer: !makeFalse, correct: f.term, term: f.def, context: f.context || '' };
    }
    return { type: 'tf', q: f.term, proposed: makeFalse ? (wrongs[0] || f.def) : f.def, answer: !makeFalse, correct: f.def, term: f.term, context: f.context || '' };
  }
  function fill(f) {
    if (!f.qa && f.def.split(' ').length <= 6 && f.term.split(' ').length > 1 && Math.random() < 0.3)
      return { type: 'fill', q: 'What is ' + f.term + '?', answer: f.def, context: f.context || '' };
    return { type: 'fill', q: f.qa ? f.def : f.def, hint: f.qa ? '' : 'Type the term that matches.', answer: f.term, context: f.context || '' };
  }
  function matchRound(facts, n) { return { type: 'match', pairs: shuffle(facts).slice(0, Math.min(n || 5, facts.length)) }; }
  function custom(sheet) {
    return (sheet.questions || []).filter(q => q && q.q && q.a).map(q => ({ type: 'mc', q: q.q, answer: q.a, fact: { custom: q.q },
      options: shuffle([q.a].concat((q.wrong && q.wrong.length >= 3 ? q.wrong.slice(0, 3) : distractors(q.a, (sheet.facts || []).map(x => x.term))))) }));
  }
  const tag = (q, f) => { q.fact = f; return q; };
  // Split facts into matching rounds of 5. A leftover single fact joins the last round.
  function matchRounds(list) {
    const out = [];
    for (let i = 0; i < list.length; i += 5) out.push(list.slice(i, i + 5));
    if (out.length > 1 && out[out.length - 1].length < 2) out[out.length - 2] = out[out.length - 2].concat(out.pop());
    return out.filter(g => g.length >= 2).map(g => ({ type: 'match', pairs: g }));
  }
  // opts.order(facts) returns facts with weaker ones first (mastery mode). Falls back to a plain shuffle.
  function build(sheet, mode, count, opts) {
    const facts = (sheet.facts || []).filter(f => f.term && f.def);
    const n = count || 10;
    const ord = opts && opts.order ? opts.order : shuffle;
    if (mode === 'mc') {
      const cq = custom(sheet);
      const fq = facts.map(f => tag(mc(f, facts, sheet), f));
      const all = cq.length && opts && opts.orderQ ? opts.orderQ(cq.concat(fq)) : cq.length ? shuffle(cq).concat(ord(facts).map(f => fq[facts.indexOf(f)])) : ord(facts).map(f => fq[facts.indexOf(f)]);
      return shuffle(all.slice(0, Math.max(n, 0) || 999));
    }
    if (mode === 'tf') return shuffle(ord(facts).slice(0, n)).map(f => tag(tf(f, facts), f));
    if (mode === 'fill') return shuffle(ord(facts).slice(0, n)).map(f => tag(fill(f), f));
    if (mode === 'match') return matchRounds(ord(facts).slice(0, n));
    if (mode === 'mixed') {
      const s = shuffle(ord(facts).slice(0, Math.min(n - 1, facts.length))), out = [];
      const types = ['mc', 'tf', 'fill', 'mc', 'fill', 'tf'];
      s.forEach((f, i) => { const t = types[i % types.length]; out.push(tag(t === 'mc' ? mc(f, facts) : t === 'tf' ? tf(f, facts) : fill(f), f)); });
      if (facts.length >= 3) out.splice(Math.min(3, out.length), 0, { type: 'match', pairs: ord(facts).slice(0, 4) });
      return out;
    }
    return [];
  }
  window.Gen = { parseFacts, guessLabel, build, shuffle, distractors, kind };
})();
