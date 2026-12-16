// Reads a study sheet file on the phone: JPEG, PNG, WebP, GIF, BMP, HEIC/HEIF photos and PDF scans.
// Text comes from the PDF's own text layer when it has one; otherwise pages are drawn and read with on-device OCR
// (Tesseract.js, loaded from a CDN the first time). Each line keeps a confidence score so unsure words can be flagged.
(function () {
  'use strict';
  const LIB = {
    tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
    pdf: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
    pdfWorker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js',
    heic: 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js'
  };
  const UNSURE = 75;          // words under this OCR confidence (0-100) get flagged for review
  const MAX_PDF_PAGES = 6;
  const loaded = {};
  function load(src) {
    return loaded[src] || (loaded[src] = new Promise((ok, bad) => {
      const s = document.createElement('script'); s.src = src; s.async = true;
      s.onload = ok; s.onerror = () => { delete loaded[src]; bad(new Error('Could not load a reader library. Check your connection.')); };
      document.head.append(s);
    }));
  }
  const isPdf = f => /pdf/i.test(f.type) || /\.pdf$/i.test(f.name || '');
  const isHeic = f => /hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name || '');
  async function toBitmapSource(file) {
    let blob = file;
    try { return await loadImg(blob); } catch (e) {
      if (!isHeic(file)) throw new Error('This picture type could not be opened.');
    }
    await load(LIB.heic);
    const out = await window.heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
    return loadImg(Array.isArray(out) ? out[0] : out);
  }
  function loadImg(blob) {
    return new Promise((ok, bad) => {
      const u = URL.createObjectURL(blob), im = new Image();
      im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(u), 1000); };
      im.onerror = () => { URL.revokeObjectURL(u); bad(new Error('bad image')); };
      im.src = u;
    });
  }
  function toCanvas(src, maxSide) {
    const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
    const sc = Math.min(1, maxSide / Math.max(w, h));
    const c = document.createElement('canvas'); c.width = Math.round(w * sc); c.height = Math.round(h * sc);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  const thumbOf = src => toCanvas(src, 360).toDataURL('image/jpeg', 0.72);
  let worker = null;
  async function ocr(canvas, onProgress) {
    await load(LIB.tesseract);
    if (!worker) worker = await window.Tesseract.createWorker('eng', 1, { logger: m => { if (onProgress && m.status === 'recognizing text') onProgress(m.progress); } });
    const { data } = await worker.recognize(canvas);
    const lines = [];
    for (const ln of (data.lines || [])) {
      const words = (ln.words || []).map(w => ({ text: w.text, conf: Math.round(w.confidence) }));
      const text = words.map(w => w.text).join(' ').trim();
      if (!text) continue;
      const unsure = words.filter(w => w.conf < UNSURE || /[^\x20-\x7e\u2013\u2014\u2018\u2019\u201c\u201d]/.test(w.text)).map(w => w.text);
      lines.push({ text, conf: Math.round(ln.confidence), unsure });
    }
    if (!lines.length && data.text) data.text.split(/\n/).filter(t => t.trim()).forEach(t => lines.push({ text: t.trim(), conf: Math.round(data.confidence || 0), unsure: t.trim().split(/\s+/) }));
    return lines;
  }
  async function readPdf(file, step) {
    await load(LIB.pdf);
    const lib = window.pdfjsLib || window['pdfjs-dist/build/pdf'];
    lib.GlobalWorkerOptions.workerSrc = LIB.pdfWorker;
    const pdf = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages = Math.min(pdf.numPages, MAX_PDF_PAGES);
    let lines = [], thumb = '', textLayer = true;
    for (let p = 1; p <= pages; p++) {
      const page = await pdf.getPage(p);
      const vp = page.getViewport({ scale: 2 });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: g, viewport: vp }).promise;
      if (p === 1) thumb = thumbOf(c);
      const tc = await page.getTextContent();
      let cur = '', got = [];
      for (const it of tc.items) { cur += it.str; if (it.hasEOL) { if (cur.trim()) got.push(cur.trim()); cur = ''; } }
      if (cur.trim()) got.push(cur.trim());
      if (got.join('').replace(/\s/g, '').length > 40) {
        got.forEach(t => lines.push({ text: t.replace(/\s+/g, ' '), conf: 100, unsure: [] }));
      } else {
        textLayer = false;
        step('Reading page ' + p + ' of ' + pages + '...');
        lines = lines.concat(await ocr(toCanvas(c, 2200), pr => step('Reading page ' + p + ' of ' + pages + '... ' + Math.round(pr * 100) + '%')));
      }
    }
    return { lines, thumb, how: textLayer ? 'pdf-text' : 'ocr', pages: pdf.numPages };
  }
  async function readFile(file, step) {
    step = step || (() => {});
    if (isPdf(file)) { step('Opening PDF...'); return readPdf(file, step); }
    step('Opening picture...');
    const im = await toBitmapSource(file);
    const thumb = thumbOf(im);
    step('Reading the sheet...');
    const lines = await ocr(toCanvas(im, 2200), pr => step('Reading the sheet... ' + Math.round(pr * 100) + '%'));
    return { lines, thumb, how: 'ocr', pages: 1 };
  }
  async function readFiles(files, step) {
    let lines = [], thumb = '', how = 'ocr';
    for (let i = 0; i < files.length; i++) {
      const r = await readFile(files[i], s => step((files.length > 1 ? 'File ' + (i + 1) + ' of ' + files.length + ': ' : '') + s));
      lines = lines.concat(r.lines); if (!thumb) thumb = r.thumb; if (i === 0) how = r.how;
    }
    return { lines, thumb, how };
  }
  window.Reader = { readFiles, UNSURE, LIB };
})();
