/* MPH DECK KIT v1
   The engine inside every MPH presentation. Paste this whole block, unchanged, in one <script> at the end of the body.
   A presentation is a body with class "mph-deck" and one <section class="slide"> per slide.
   Each slide may hold <aside class="notes"> with the speaker script, and elements with class "step" that appear one by one.
   body data-mode="slides" (default): 1920 by 1080 slides, scaled to any screen.
   body data-mode="document": a scrolling interactive document, sections are the steps.
   Opened on its own: Script and Remote buttons at the bottom right, Grid, Full screen, keys and swipe.
   Opened inside MPH Presenter: the app draws the same controls and drives the deck through window.MPHDeck. */
(function () {
  'use strict';
  if (window.MPHDeck) return;
  var D = document, B = D.body, HOST = !!window.MPH_HOST;
  var MODE = (B.getAttribute('data-mode') || 'slides') === 'document' ? 'document' : 'slides';
  var W = 1920, H = 1080;
  var slides = [].slice.call(D.querySelectorAll('section.slide'));
  if (!slides.length) return;
  B.classList.add('mph-deck', 'mphk-' + MODE);

  /* style: only what the engine needs, everything else is the deck's own design */
  var css = ''
    + '.mph-deck aside.notes{display:none!important}'
    + '.mphk-slides{margin:0;overflow:hidden;background:var(--mphk-letterbox,#000);height:100vh;height:100dvh}'
    + '.mphk-stage{position:absolute;left:50%;top:50%;width:' + W + 'px;height:' + H + 'px;transform-origin:0 0}'
    + '.mphk-slides section.slide{position:absolute;inset:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden;box-sizing:border-box;opacity:0;visibility:hidden;transition:opacity .55s cubic-bezier(.2,.7,.2,1),visibility 0s linear .55s}'
    + '.mphk-slides section.slide.is-active{opacity:1;visibility:visible;transition:opacity .55s cubic-bezier(.2,.7,.2,1)}'
    + '.mph-deck .step{transition:opacity .45s ease,transform .45s cubic-bezier(.2,.7,.2,1)}'
    + '.mph-deck .step:not(.is-shown){opacity:0;transform:translateY(14px)}'
    + '.mphk-ui{font-family:Montserrat,"Segoe UI",system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased;color:#fff}'
    + '.mphk-ui *{box-sizing:border-box}'
    + '.mphk-dock{position:fixed;right:18px;bottom:18px;z-index:2147483000;display:flex;align-items:center;gap:6px;padding:6px;border-radius:999px;background:rgba(14,16,20,.62);-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 40px -18px rgba(0,0,0,.6);transition:opacity .35s,transform .35s}'
    + '.mphk-dock.idle{opacity:0;transform:translateY(8px);pointer-events:none}'
    + '.mphk-dock b{font-size:12.5px;font-weight:600;padding:0 10px 0 12px;letter-spacing:.02em;font-variant-numeric:tabular-nums;opacity:.85}'
    + '.mphk-btn{all:unset;box-sizing:border-box;cursor:pointer;display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;color:#fff;transition:background .2s}'
    + '.mphk-btn:hover,.mphk-btn:focus-visible{background:rgba(255,255,255,.14)}'
    + '.mphk-btn.on{background:#fff;color:#000}'
    + '.mphk-btn svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}'
    + '.mphk-script{position:fixed;top:18px;right:18px;bottom:78px;width:min(420px,calc(100vw - 36px));z-index:2147483000;border-radius:24px;padding:26px 26px 22px;background:rgba(14,16,20,.78);-webkit-backdrop-filter:blur(22px) saturate(160%);backdrop-filter:blur(22px) saturate(160%);border:1px solid rgba(255,255,255,.14);box-shadow:0 30px 60px -24px rgba(0,0,0,.7);display:flex;flex-direction:column;gap:12px;transform:translateX(24px);opacity:0;pointer-events:none;transition:opacity .3s,transform .35s cubic-bezier(.2,.7,.2,1)}'
    + '.mphk-script.open{transform:none;opacity:1;pointer-events:auto}'
    + '.mphk-k{font-size:11px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:rgba(255,255,255,.5)}'
    + '.mphk-h{font-size:22px;font-weight:800;letter-spacing:-.02em;line-height:1.2;margin:0}'
    + '.mphk-txt{flex:1;overflow:auto;font-size:16px;line-height:1.65;color:rgba(255,255,255,.9);white-space:pre-wrap}'
    + '.mphk-txt.empty{color:rgba(255,255,255,.45)}'
    + '.mphk-remote{position:fixed;inset:0;z-index:2147483001;background:radial-gradient(900px 600px at 50% 0%,rgba(57,180,74,.16),rgba(0,0,0,0) 60%),#050607;display:none;grid-template-columns:minmax(64px,19%) 1fr minmax(64px,19%);grid-template-rows:auto 1fr auto;gap:12px;padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom))}'
    + '.mphk-remote.open{display:grid}'
    + '.mphk-rtop{grid-column:1/-1;display:flex;align-items:center;gap:12px}'
    + '.mphk-rtop .sp{flex:1}'
    + '.mphk-chip{font-size:12.5px;font-weight:600;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.08);display:inline-flex;align-items:center;gap:8px}'
    + '.mphk-chip i{width:8px;height:8px;border-radius:50%;background:#39B44A}'
    + '.mphk-time{font-size:14px;font-weight:700;font-variant-numeric:tabular-nums;color:rgba(255,255,255,.7)}'
    + '.mphk-arrow{all:unset;cursor:pointer;border-radius:28px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);display:grid;place-items:center;transition:background .15s,transform .15s;-webkit-tap-highlight-color:transparent}'
    + '.mphk-arrow:active{background:#39B44A;transform:scale(.97)}'
    + '.mphk-arrow svg{width:46px;height:46px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}'
    + '.mphk-mid{min-width:0;display:flex;flex-direction:column;gap:14px;padding:10px 4px;overflow:hidden}'
    + '.mphk-num{font-size:13px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:rgba(255,255,255,.5)}'
    + '.mphk-mid .mphk-h{font-size:clamp(22px,3.4vw,34px)}'
    + '.mphk-mid .mphk-txt{font-size:clamp(17px,2.2vw,22px);line-height:1.6}'
    + '.mphk-next{font-size:13.5px;color:rgba(255,255,255,.55)}'
    + '.mphk-next b{color:#fff;font-weight:600}'
    + '.mphk-rbot{grid-column:1/-1;display:flex;justify-content:center;gap:10px}'
    + '.mphk-pill{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:10px;height:50px;padding:0 24px;border-radius:999px;background:rgba(255,255,255,.1);font-size:14.5px;font-weight:600;color:#fff}'
    + '.mphk-pill:active,.mphk-pill:hover{background:rgba(255,255,255,.18)}'
    + '.mphk-pill svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}'
    + '.mphk-grid{position:fixed;inset:0;z-index:2147483002;background:rgba(5,6,7,.94);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);display:none;flex-direction:column;padding:max(18px,env(safe-area-inset-top)) 18px 18px}'
    + '.mphk-grid.open{display:flex}'
    + '.mphk-ghead{display:flex;align-items:center;gap:12px;padding:4px 4px 16px}'
    + '.mphk-ghead .mphk-h{flex:1}'
    + '.mphk-cards{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px;align-content:start;padding:4px}'
    + '.mphk-card{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:9px}'
    + '.mphk-thumb{position:relative;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#111;border:2px solid transparent;transition:border-color .15s}'
    + '.mphk-card:hover .mphk-thumb,.mphk-card.on .mphk-thumb{border-color:#39B44A}'
    + '.mphk-thumb>div{position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;transform-origin:0 0;pointer-events:none}'
    + '.mphk-thumb section.slide{opacity:1!important;visibility:visible!important;transition:none!important}'
    + '.mphk-thumb .step{opacity:1!important;transform:none!important}'
    + '.mphk-doccard{aspect-ratio:16/9;border-radius:14px;background:rgba(255,255,255,.06);display:flex;align-items:flex-end;padding:16px;font-size:16px;font-weight:700;line-height:1.25}'
    + '.mphk-cap{font-size:13px;font-weight:600;color:rgba(255,255,255,.75);display:flex;gap:8px}'
    + '.mphk-cap span{color:rgba(255,255,255,.4);font-variant-numeric:tabular-nums}'
    + '@media (max-width:640px){.mphk-dock{right:12px;bottom:12px}.mphk-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.mphk-arrow{border-radius:22px}.mphk-arrow svg{width:36px;height:36px}}'
    + '@media (prefers-reduced-motion:reduce){.mphk-slides section.slide,.mph-deck .step{transition:none}}';
  var st = D.createElement('style'); st.textContent = css; D.head.appendChild(st);

  /* slides and their scripts */
  var info = slides.map(function (s, i) {
    var n = s.querySelector('aside.notes');
    var h = s.getAttribute('data-title') || ((s.querySelector('h1,h2,h3') || {}).textContent || '').trim() || ('Slide ' + (i + 1));
    return { title: h.replace(/\s+/g, ' ').slice(0, 90), notes: n ? n.textContent.replace(/^\s+|\s+$/g, '').replace(/[ \t]+\n/g, '\n') : '' };
  });
  var steps = slides.map(function (s) { return [].slice.call(s.querySelectorAll('.step')); });

  var stage = null;
  if (MODE === 'slides') {
    stage = D.createElement('div'); stage.className = 'mphk-stage';
    slides[0].parentNode.insertBefore(stage, slides[0]);
    slides.forEach(function (s) { stage.appendChild(s); });
    var fit = function () { var k = Math.min(innerWidth / W, innerHeight / H); stage.style.transform = 'translate(' + (-W * k / 2) + 'px,' + (-H * k / 2) + 'px) scale(' + k + ')'; };
    addEventListener('resize', fit); fit();
  }

  var idx = 0, stp = 0, subs = [];
  function emit() {
    var d = { index: idx, step: stp, count: slides.length };
    subs.forEach(function (f) { try { f(d); } catch (e) {} });
    try { dispatchEvent(new CustomEvent('mphdeck:change', { detail: d })); } catch (e) {}
    if (window.parent !== window) try { window.parent.postMessage({ mphDeck: 'change', index: idx, step: stp, count: slides.length }, '*'); } catch (e) {}
    if (!HOST) try { history.replaceState(null, '', '#' + (idx + 1)); } catch (e) {}
    paint();
  }
  function show(i, s, smooth) {
    i = Math.max(0, Math.min(slides.length - 1, i | 0));
    idx = i; stp = s || 0;
    slides.forEach(function (el, k) { el.classList.toggle('is-active', k === i); });
    steps[i].forEach(function (el, k) { el.classList.toggle('is-shown', k < stp); });
    if (MODE === 'document') { scrollLock = Date.now(); slides[i].scrollIntoView({ behavior: smooth === false ? 'auto' : 'smooth', block: 'start' }); }
    emit();
  }
  function next() { if (stp < steps[idx].length) { stp++; steps[idx][stp - 1].classList.add('is-shown'); emit(); } else if (idx < slides.length - 1) show(idx + 1, 0); }
  function prev() { if (stp > 0) { stp--; steps[idx][stp].classList.remove('is-shown'); emit(); } else if (idx > 0) show(idx - 1, steps[idx - 1].length); }

  /* document mode: the section in view is the current one */
  var scrollLock = 0;
  if (MODE === 'document') {
    steps.forEach(function (l) { l.forEach(function (el) { el.classList.add('is-shown'); }); });
    var onScroll = function () {
      if (Date.now() - scrollLock < 900) return;
      var best = 0, y = innerHeight * 0.35;
      slides.forEach(function (s, k) { if (s.getBoundingClientRect().top <= y) best = k; });
      if (best !== idx) { idx = best; stp = steps[idx].length; slides.forEach(function (el, k) { el.classList.toggle('is-active', k === idx); }); emit(); }
    };
    addEventListener('scroll', onScroll, { passive: true });
    steps = slides.map(function () { return []; });
  }

  /* keys and swipe */
  addEventListener('keydown', function (e) {
    if (e.target && /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable) return;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && MODE === 'slides')) { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); prev(); }
    else if (k === 'Home') { e.preventDefault(); show(0); } else if (k === 'End') { e.preventDefault(); show(slides.length - 1); }
    else if (HOST) return;
    else if (k === 'f' || k === 'F') full(); else if (k === 'g' || k === 'G') grid(true); else if (k === 's' || k === 'S') script(); else if (k === 'Escape') { grid(false); remote(false); if (scr) script(false); }
  });
  if (MODE === 'slides') {
    var tx = 0, ty = 0;
    addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3 && !remoteEl.classList.contains('open') && !gridEl.classList.contains('open')) { dx < 0 ? next() : prev(); } }, { passive: true });
  }

  /* the controls (not drawn when MPH Presenter hosts the deck, it draws its own) */
  var I = {
    script: '<svg viewBox="0 0 24 24"><path d="M7 3.5h7.5L19 8v12.5H7z"/><path d="M14 3.5V8h5M10 12h6M10 15.5h6M10 19h3.5"/></svg>',
    remote: '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="14.5" rx="2.5"/><path d="M10.5 18h3M9 3.8a6 6 0 0 1 6 0M10.6 5.6a3 3 0 0 1 2.8 0"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  var el = function (tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var dock, scriptEl, remoteEl, gridEl, scr = false, t0 = 0, timer = null;
  var ui = el('div', 'mphk-ui');
  if (!HOST) {
    dock = el('div', 'mphk-dock', '<b class="mphk-count"></b><button class="mphk-btn" data-k="script" aria-label="Script" title="Script (S)">' + I.script + '</button><button class="mphk-btn" data-k="remote" aria-label="Remote mode" title="Remote mode">' + I.remote + '</button><button class="mphk-btn" data-k="full" aria-label="Full screen" title="Full screen (F)">' + I.full + '</button>');
    scriptEl = el('aside', 'mphk-script', '<span class="mphk-k">Script</span><h3 class="mphk-h"></h3><div class="mphk-txt"></div><span class="mphk-next"></span>');
    ui.appendChild(dock); ui.appendChild(scriptEl);
  }
  remoteEl = el('div', 'mphk-remote', '<div class="mphk-rtop"><button class="mphk-btn" data-k="rclose" aria-label="Close remote mode">' + I.close + '</button><span class="mphk-chip"><i></i>This device</span><span class="sp"></span><span class="mphk-time">00:00</span></div>'
    + '<button class="mphk-arrow" data-k="prev" aria-label="Back">' + I.left + '</button>'
    + '<div class="mphk-mid"><span class="mphk-num"></span><h3 class="mphk-h"></h3><div class="mphk-txt"></div><span class="mphk-next"></span></div>'
    + '<button class="mphk-arrow" data-k="next" aria-label="Next">' + I.right + '</button>'
    + '<div class="mphk-rbot"><button class="mphk-pill" data-k="full">' + I.full + 'Full screen</button><button class="mphk-pill" data-k="grid">' + I.grid + 'Grid</button></div>');
  gridEl = el('div', 'mphk-grid', '<div class="mphk-ghead"><h3 class="mphk-h">All slides</h3><button class="mphk-btn" data-k="gclose" aria-label="Close grid">' + I.close + '</button></div><div class="mphk-cards"></div>');
  if (!HOST) ui.appendChild(remoteEl);
  ui.appendChild(gridEl); B.appendChild(ui);

  function paint() {
    [].forEach.call(gridEl.querySelectorAll('.mphk-card'), function (c, k) { c.classList.toggle('on', k === idx); });
    if (HOST) return;
    var s = info[idx], nx = info[idx + 1];
    dock.querySelector('.mphk-count').textContent = (idx + 1) + ' / ' + slides.length;
    [scriptEl, remoteEl].forEach(function (p) {
      p.querySelector('.mphk-h').textContent = s.title;
      var t = p.querySelector('.mphk-txt'); t.textContent = s.notes || 'No script for this slide.'; t.classList.toggle('empty', !s.notes); t.scrollTop = 0;
      p.querySelector('.mphk-next').innerHTML = nx ? 'Next: <b>' + esc(nx.title) + '</b>' : 'Last slide';
    });
    remoteEl.querySelector('.mphk-num').textContent = 'Slide ' + (idx + 1) + ' of ' + slides.length + (steps[idx].length ? '  ·  step ' + stp + ' of ' + steps[idx].length : '');
    [].forEach.call(gridEl.querySelectorAll('.mphk-card'), function (c, k) { c.classList.toggle('on', k === idx); });
  }
  function script(v) { scr = v == null ? !scr : v; scriptEl.classList.toggle('open', scr); dock.querySelector('[data-k="script"]').classList.toggle('on', scr); }
  function remote(v) {
    remoteEl.classList.toggle('open', !!v);
    if (v) { t0 = t0 || Date.now(); clearInterval(timer); timer = setInterval(tick, 1000); tick(); } else clearInterval(timer);
  }
  function tick() { var s = Math.floor((Date.now() - t0) / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; remoteEl.querySelector('.mphk-time').textContent = (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  function full() {
    var d = D.documentElement;
    if (D.fullscreenElement || D.webkitFullscreenElement) (D.exitFullscreen || D.webkitExitFullscreen).call(D);
    else if (d.requestFullscreen) d.requestFullscreen().catch(function () {}); else if (d.webkitRequestFullscreen) d.webkitRequestFullscreen();
  }
  function grid(v) {
    if (v && !gridEl.dataset.built) {
      gridEl.dataset.built = 1;
      var box = gridEl.querySelector('.mphk-cards');
      slides.forEach(function (s, k) {
        var c = el('button', 'mphk-card'); c.setAttribute('data-go', k);
        if (MODE === 'slides') { var th = el('div', 'mphk-thumb'), inner = el('div'); inner.appendChild(s.cloneNode(true)); th.appendChild(inner); c.appendChild(th); }
        else c.appendChild(el('div', 'mphk-doccard', esc(info[k].title)));
        c.appendChild(el('span', 'mphk-cap', '<span>' + (k + 1) + '</span>' + esc(info[k].title)));
        box.appendChild(c);
      });
      var sizeThumbs = function () { [].forEach.call(gridEl.querySelectorAll('.mphk-thumb'), function (t) { t.firstChild.style.transform = 'scale(' + (t.clientWidth / W) + ')'; }); };
      requestAnimationFrame(sizeThumbs); addEventListener('resize', sizeThumbs);
    }
    var was = gridEl.classList.contains('open'); gridEl.classList.toggle('open', !!v); paint();
    if (was && !v) try { dispatchEvent(new CustomEvent('mphdeck:grid', { detail: { open: false } })); } catch (e) {}
  }
  ui.addEventListener('click', function (e) {
    var b = e.target.closest('[data-k],[data-go]'); if (!b) return;
    if (b.hasAttribute('data-go')) { show(+b.getAttribute('data-go'), 0); grid(false); return; }
    var k = b.getAttribute('data-k');
    if (k === 'script') script(); else if (k === 'remote') { script(false); remote(true); } else if (k === 'rclose') remote(false);
    else if (k === 'full') full(); else if (k === 'grid') grid(true); else if (k === 'gclose') grid(false);
    else if (k === 'next') next(); else if (k === 'prev') prev();
  });
  /* the dock rests out of sight while you present, and comes back when you move the mouse or touch */
  if (!HOST) {
    var idleT; var wake = function () { dock.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(function () { if (!scr) dock.classList.add('idle'); }, 2800); };
    ['mousemove', 'touchstart', 'keydown'].forEach(function (ev) { addEventListener(ev, wake, { passive: true }); }); wake();
  }

  /* the API MPH Presenter uses */
  window.MPHDeck = {
    version: 1, mode: MODE, slides: info,
    get count() { return slides.length; }, get index() { return idx; }, get step() { return stp; },
    steps: function (i) { return steps[i] ? steps[i].length : 0; },
    go: function (i, s) { show(i, s || 0); }, next: next, prev: prev,
    on: function (f) { subs.push(f); return function () { subs = subs.filter(function (x) { return x !== f; }); }; },
    grid: function (v) { grid(v); }, element: function (i) { return slides[i]; }, stage: stage, size: { w: W, h: H }
  };
  var start = 0; if (!HOST) { var h = parseInt((location.hash || '').slice(1), 10); if (h > 0) start = h - 1; }
  show(start, 0, false);
})();
