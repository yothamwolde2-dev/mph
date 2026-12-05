// MPH Presenter player. One controller for every kind of document:
//   deck  an MPH presentation (window.MPHDeck from the deck kit)
//   html  any other HTML: Reveal.js decks, pages made of sections, or a long page moved one screen at a time
//   pdf   pages drawn with pdf.js
// controller: { kind, count, index, step, steps(i), slides:[{title, notes}], go(i, s), next(), prev(), on(fn), grid(v)?, destroy() }
const HOSTMARK = '<script>window.MPH_HOST=1;</script>';

function emitter() {
  let subs = [];
  return { on: f => { subs.push(f); return () => { subs = subs.filter(x => x !== f); }; }, fire: d => subs.forEach(f => { try { f(d); } catch (e) { console.error(e); } }) };
}

export async function mount(host, doc, blob, hooks = {}) {
  if (doc.kind === 'pdf' || blob.type === 'application/pdf') return pdf(host, blob, hooks);
  return html(host, await blob.text(), hooks);
}

// HTML and decks run in a frame that keeps their own design and scripts
function html(host, text, hooks) {
  return new Promise(resolve => {
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-downloads');
    f.setAttribute('allow', 'fullscreen; autoplay; clipboard-write');
    f.setAttribute('title', 'Document');
    const at = text.search(/<head[^>]*>/i);
    f.srcdoc = at >= 0 ? text.replace(/<head[^>]*>/i, m => m + HOSTMARK) : HOSTMARK + text;
    let done = false;
    f.addEventListener('load', () => {
      if (done) return; done = true;
      const w = f.contentWindow, d = f.contentDocument;
      // keys inside the document reach the app (F full screen, G grid, S script, R remote)
      d.addEventListener('keydown', e => { if (e.target && /input|textarea|select/i.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (hooks.key && 'fgsr'.includes(k) && !e.metaKey && !e.ctrlKey) { hooks.key(k); e.preventDefault(); } });
      ['mousemove', 'touchstart', 'keydown'].forEach(ev => d.addEventListener(ev, () => hooks.wake && hooks.wake(), { passive: true }));
      const c = w.MPHDeck ? deckCtl(w, f) : w.Reveal && w.Reveal.isReady ? revealCtl(w, f) : pageCtl(w, d, f, hooks);
      resolve(c);
    });
    host.appendChild(f);
  });
}

function deckCtl(w, f) {
  const D = w.MPHDeck, ev = emitter();
  D.on(d => ev.fire(d));
  const ctl = {
    kind: 'deck', frame: f, slides: D.slides,
    get count() { return D.count; }, get index() { return D.index; }, get step() { return D.step; }, steps: i => D.steps(i),
    go: (i, s) => D.go(i, s), next: () => D.next(), prev: () => D.prev(), on: ev.on,
    grid: v => D.grid(v), onGridClose: fn => w.addEventListener('mphdeck:grid', fn),
    focus: () => { try { f.contentWindow.focus(); } catch (e) {} }, destroy: () => f.remove()
  };
  return ctl;
}

function revealCtl(w, f) {
  const R = w.Reveal, ev = emitter();
  const flat = R.getSlides ? R.getSlides() : [];
  const slides = flat.map((s, i) => ({ title: ((s.querySelector('h1,h2,h3') || {}).textContent || 'Slide ' + (i + 1)).trim().slice(0, 90), notes: ((s.querySelector('aside.notes') || {}).textContent || '').trim() }));
  const idxOf = () => { const cur = R.getCurrentSlide(); return Math.max(0, flat.indexOf(cur)); };
  R.on('slidechanged', () => ev.fire({ index: idxOf(), step: 0 }));
  return {
    kind: 'html', frame: f, slides, get count() { return flat.length; }, get index() { return idxOf(); }, step: 0, steps: () => 0,
    go: i => { const s = flat[i]; if (s) { const ix = R.getIndices(s); R.slide(ix.h, ix.v); } }, next: () => R.next(), prev: () => R.prev(), on: ev.on,
    focus: () => { try { f.contentWindow.focus(); } catch (e) {} }, destroy: () => f.remove()
  };
}

// Any other page: its sections are the steps; with no sections, one screen at a time
function pageCtl(w, d, f, hooks) {
  const ev = emitter();
  let els = [...d.querySelectorAll('section.slide,[data-slide]')];
  if (els.length < 2) els = [...d.querySelectorAll('section')].filter(s => !s.parentElement.closest('section') && s.getBoundingClientRect().height > 120);
  const sections = els.length >= 2;
  const scroller = () => d.scrollingElement || d.documentElement;
  const pages = () => Math.max(1, Math.ceil((scroller().scrollHeight - 4) / w.innerHeight));
  const titleOf = (el, i) => (el && (el.getAttribute('data-title') || (el.querySelector('h1,h2,h3') || {}).textContent) || '').replace(/\s+/g, ' ').trim().slice(0, 90) || (sections ? 'Part ' : 'Screen ') + (i + 1);
  const notesOf = el => el ? ((el.querySelector('aside.notes') || {}).textContent || el.getAttribute('data-notes') || '').trim() : '';
  const list = () => sections ? els.map((e, i) => ({ title: titleOf(e, i), notes: notesOf(e) })) : Array.from({ length: pages() }, (_, i) => ({ title: i ? 'Screen ' + (i + 1) : (d.title || 'Screen 1'), notes: '' }));
  if (sections) els.forEach(e => { const n = e.querySelector('aside.notes'); if (n) n.style.display = 'none'; });
  let idx = 0, lock = 0, slides = list();
  const current = () => {
    if (sections) { let b = 0; const y = w.innerHeight * .35; els.forEach((e, i) => { if (e.getBoundingClientRect().top <= y) b = i; }); return b; }
    return Math.min(pages() - 1, Math.round(scroller().scrollTop / w.innerHeight));
  };
  w.addEventListener('scroll', () => { if (Date.now() - lock < 800) return; const c = current(); if (c !== idx) { idx = c; ev.fire({ index: idx, step: 0 }); } }, { passive: true });
  w.addEventListener('resize', () => { if (!sections) { slides = list(); ctl.slides = slides; } });
  const go = i => {
    i = Math.max(0, Math.min(slides.length - 1, i | 0)); idx = i; lock = Date.now();
    if (sections) els[i].scrollIntoView({ behavior: 'smooth', block: 'start' }); else w.scrollTo({ top: i * w.innerHeight, behavior: 'smooth' });
    ev.fire({ index: idx, step: 0 });
  };
  d.addEventListener('keydown', e => {
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(idx + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(idx - 1); }
  });
  const ctl = {
    kind: 'html', frame: f, slides, get count() { return slides.length; }, get index() { return idx; }, step: 0, steps: () => 0,
    go, next: () => go(idx + 1), prev: () => go(idx - 1), on: ev.on,
    focus: () => { try { f.contentWindow.focus(); } catch (e) {} }, destroy: () => f.remove()
  };
  return ctl;
}

// PDF: pdf.js, loaded the first time a PDF opens and kept for offline use
let pdfjs = null;
function loadPdfjs() {
  if (pdfjs) return pdfjs;
  pdfjs = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'js/vendor/pdf.min.js';
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js'; res(window.pdfjsLib); };
    s.onerror = () => { pdfjs = null; rej(new Error('The PDF reader could not load.')); };
    document.head.appendChild(s);
  });
  return pdfjs;
}
async function pdf(host, blob, hooks) {
  const lib = await loadPdfjs();
  const doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
  const ev = emitter(); const box = document.createElement('div'); box.className = 'pdf'; host.appendChild(box);
  const cv = document.createElement('canvas'); box.appendChild(cv);
  let idx = 0, task = null, n = doc.numPages;
  const draw = async () => {
    const page = await doc.getPage(idx + 1); const v1 = page.getViewport({ scale: 1 });
    const k = Math.min((box.clientWidth - 24) / v1.width, (box.clientHeight - 24) / v1.height); const dpr = Math.min(3, window.devicePixelRatio || 1);
    const v = page.getViewport({ scale: k * dpr });
    cv.width = v.width; cv.height = v.height; cv.style.width = (v.width / dpr) + 'px'; cv.style.height = (v.height / dpr) + 'px';
    if (task) try { task.cancel(); } catch (e) {}
    task = page.render({ canvasContext: cv.getContext('2d'), viewport: v });
    try { await task.promise; } catch (e) {}
  };
  const go = i => { i = Math.max(0, Math.min(n - 1, i | 0)); if (i === idx && cv.width) return; idx = i; draw(); ev.fire({ index: idx, step: 0 }); };
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(draw, 120); });
  let tx = 0; box.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) dx < 0 ? go(idx + 1) : go(idx - 1); }, { passive: true });
  box.addEventListener('click', e => { const r = box.getBoundingClientRect(); if (e.clientX - r.left > r.width * .66) go(idx + 1); else if (e.clientX - r.left < r.width * .33) go(idx - 1); hooks.wake && hooks.wake(); });
  await draw();
  return {
    kind: 'pdf', slides: Array.from({ length: n }, (_, i) => ({ title: 'Page ' + (i + 1), notes: '' })),
    get count() { return n; }, get index() { return idx; }, step: 0, steps: () => 0,
    go, next: () => go(idx + 1), prev: () => go(idx - 1), on: ev.on,
    thumb: async (i, canvas, w) => { const p = await doc.getPage(i + 1); const v1 = p.getViewport({ scale: 1 }); const v = p.getViewport({ scale: w / v1.width }); canvas.width = v.width; canvas.height = v.height; await p.render({ canvasContext: canvas.getContext('2d'), viewport: v }).promise; },
    focus: () => {}, destroy: () => { box.remove(); try { doc.destroy(); } catch (e) {} }
  };
}
