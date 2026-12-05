// MPH Presenter. Library, viewer, script, remote mode and screens.
import * as cloud from './cloud.js?v=1.0.0';
import { mount } from './player.js?v=1.0.0';

const VERSION = '1.0.0';
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = {
  upload: '<path d="M12 16V4M7 9l5-5 5 5M5 15v4h14v-4"/>', open: '<path d="M4 7h6l2 2h8v10H4z"/>', more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  script: '<path d="M7 3.5h7.5L19 8v12.5H7z"/><path d="M14 3.5V8h5M10 12h6M10 15.5h6M10 19h3.5"/>',
  remote: '<rect x="7" y="7" width="10" height="14.5" rx="2.5"/><path d="M10.5 18h3M9 3.8a6 6 0 0 1 6 0M10.6 5.6a3 3 0 0 1 2.8 0"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  screen: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>', settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>', down: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>', tour: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6M12 17h.01"/>'
};
const ic = (n, s = 18) => `<svg class="i" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${P[n]}</svg>`;
const wm = (sub = 'Presenter') => `<span class="wm"><b>MPH</b><i></i>${sub ? `<span>${sub}</span>` : ''}</span>`;
const WELCOME = { id: 'welcome', title: 'Welcome to MPH Presenter', kind: 'deck', builtin: true, url: 'kit/welcome.html', slides: 5, notes: {} };

// this device
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
// one id per open window (a laptop with two tabs is two devices for the remote), kept across reloads
const DEV = (() => { try { let v = sessionStorage.getItem('mphp:dev'); if (!v) { v = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('mphp:dev', v); } return v; } catch (e) { return Math.random().toString(36).slice(2, 10); } })();
function guessName() {
  const u = navigator.userAgent;
  if (/iPhone/.test(u)) return 'iPhone'; if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/Android/.test(u)) return /Mobile/.test(u) ? 'Android phone' : 'Android tablet';
  if (/Macintosh/.test(u)) return 'Mac'; if (/Windows/.test(u)) return 'Windows PC'; if (/CrOS/.test(u)) return 'Chromebook'; return 'Computer';
}
const devName = () => store('mphp:name') || guessName();

const A = { docs: [], q: '', local: {}, doc: null, ctl: null, notes: {}, script: false, editing: false, remote: false, target: null, peers: [], rt: null, t0: 0, applying: 0, sentAt: 0, screen: false, pending: null, view: '' };

// little helpers for messages
let toastT;
function toast(t, ms = 3200) { let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); } el.textContent = t; clearTimeout(toastT); toastT = setTimeout(() => el.remove(), ms); }
function sheet(html, onAct) {
  const s = document.createElement('div'); s.className = 'scrim'; s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  s.addEventListener('click', e => { if (e.target === s) close(); const b = e.target.closest('[data-s]'); if (b) onAct && onAct(b.dataset.s, s, b); });
  const close = () => s.remove(); s.close = close; document.body.appendChild(s); const f = s.querySelector('input,textarea'); if (f) setTimeout(() => f.focus(), 60); return s;
}
function menu(at, items) {
  document.querySelectorAll('.menu').forEach(m => m.remove());
  const m = document.createElement('div'); m.className = 'menu';
  m.innerHTML = items.map(([k, label, icon, cls]) => `<button data-m="${k}" class="${cls || ''}">${ic(icon)}${label}</button>`).join('');
  document.body.appendChild(m); const r = at.getBoundingClientRect();
  m.style.top = Math.min(innerHeight - m.offsetHeight - 10, r.bottom + 6) + 'px'; m.style.left = Math.max(10, Math.min(innerWidth - m.offsetWidth - 10, r.right - m.offsetWidth)) + 'px';
  return new Promise(res => { const off = e => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('pointerdown', off, true); res(null); } }; document.addEventListener('pointerdown', off, true); m.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { m.remove(); document.removeEventListener('pointerdown', off, true); res(b.dataset.m); } }); });
}
const size = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
function ago(t) { if (!t) return 'not opened yet'; const s = (Date.now() - new Date(t)) / 1000; if (s < 90) return 'opened just now'; if (s < 3600) return `opened ${Math.round(s / 60)} min ago`; if (s < 86400) return `opened ${Math.round(s / 3600)} h ago`; const d = Math.round(s / 86400); return d < 2 ? 'opened yesterday' : `opened ${d} days ago`; }

// ROUTING
async function boot() {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!cloud.config()) return route();
  cloud.connect();
  await cloud.session();
  cloud.sb.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_OUT') { location.hash = ''; route(); } if (s && cloud.sb.realtime) cloud.sb.realtime.setAuth(s.access_token); });
  if (cloud.user) { rtStart(); A.docs = cloud.cachedList(); }
  route();
}
addEventListener('hashchange', () => route());
function route() {
  const h = location.hash.slice(1);
  leaveViewer(h);
  if (!cloud.config()) return setupView();
  if (!cloud.user) return loginView();
  if (h.startsWith('/view/')) return viewer(decodeURIComponent(h.slice(6)));
  if (h === '/screen') return screenView();
  return library();
}

// CONNECT: the person's own Supabase project
function setupView() {
  document.body.className = ''; A.view = 'setup';
  app.innerHTML = `<main class="entry"><div class="card glass">${wm()}
    <h1>Connect your Supabase</h1><p>MPH Presenter keeps your documents in your own free Supabase project. Paste its address and key once on each device.</p>
    <label class="lab" for="u">Project URL</label><input id="u" class="field" placeholder="https://yourproject.supabase.co" autocomplete="off" autocapitalize="off" spellcheck="false">
    <label class="lab" for="k">Anon public key</label><input id="k" class="field" placeholder="eyJhbGciOi… or sb_publishable_…" autocomplete="off" autocapitalize="off" spellcheck="false">
    <div id="m"></div>
    <div class="acts"><button class="btn primary" id="go">Connect</button><a class="btn" href="guide.html" target="_blank" rel="noopener">${ic('help')}Open the setup guide</a></div>
    <p class="foot">Find both in Supabase, under Project Settings, API Keys and Data API.</p></div></main>`;
  $('#go').onclick = async () => {
    const u = $('#u').value.trim(), k = $('#k').value.trim(); const m = $('#m');
    if (!/^https:\/\/.+/.test(u) || k.length < 20) { m.innerHTML = `<div class="msg err">Paste both the Project URL (starting with https://) and the key.</div>`; return; }
    $('#go').innerHTML = '<span class="busy"></span>Checking'; $('#go').disabled = true;
    const why = await cloud.probe(u, k);
    if (why) { m.innerHTML = `<div class="msg err">${esc(why)}</div>`; $('#go').textContent = 'Connect'; $('#go').disabled = false; return; }
    cloud.saveConfig(u, k); location.hash = ''; location.reload();
  };
}

// SIGN IN or CREATE ACCOUNT
function loginView(mode = 'in', note = '') {
  document.body.className = ''; A.view = 'login';
  const host = (() => { try { return new URL(cloud.config().url).hostname.split('.')[0]; } catch (e) { return ''; } })();
  app.innerHTML = `<main class="entry"><div class="card glass">${wm()}
    <h1>${mode === 'in' ? 'Welcome back' : 'Create your account'}</h1><p>${mode === 'in' ? 'Sign in to see your presentations on this device.' : 'One account for all your devices. Use any email and a password of at least 6 characters.'}</p>
    <form id="f"><label class="lab" for="e">Email</label><input id="e" class="field" type="email" autocomplete="email" required>
    <label class="lab" for="p">Password</label><input id="p" class="field" type="password" autocomplete="${mode === 'in' ? 'current-password' : 'new-password'}" minlength="6" required>
    <div id="m">${note}</div>
    <div class="acts"><button class="btn primary" type="submit">${mode === 'in' ? 'Sign in' : 'Create account'}</button>
    <button class="btn" type="button" id="sw">${mode === 'in' ? 'I am new here, create an account' : 'I already have an account'}</button></div></form>
    <p class="foot">Connected to ${esc(host)}. ${cloud.config().fixed ? '' : '<button class="link" id="dc">Change</button>'}</p></div></main>`;
  $('#sw').onclick = () => loginView(mode === 'in' ? 'up' : 'in');
  const dc = $('#dc'); if (dc) dc.onclick = () => { cloud.forgetConfig(); location.reload(); };
  $('#f').onsubmit = async e => {
    e.preventDefault(); const b = $('#f [type=submit]'); const m = $('#m'); b.innerHTML = '<span class="busy"></span>'; b.disabled = true;
    try {
      if (mode === 'in') await cloud.signIn($('#e').value.trim(), $('#p').value);
      else { const r = await cloud.signUp($('#e').value.trim(), $('#p').value); if (!r.session) return loginView('in', `<div class="msg ok">Account created. Open the email Supabase sent you and confirm it, then sign in here.</div>`); }
      rtStart(); route();
    } catch (err) {
      const t = /Invalid login/i.test(err.message) ? 'That email and password do not match.' : /confirm/i.test(err.message) ? 'Confirm your email first: open the message Supabase sent you.' : err.message;
      m.innerHTML = `<div class="msg err">${esc(t)}</div>`; b.textContent = mode === 'in' ? 'Sign in' : 'Create account'; b.disabled = false;
    }
  };
}

// LIBRARY
async function library() {
  document.body.className = ''; A.view = 'lib'; A.screen = false; track();
  drawLibrary();
  try { A.docs = await cloud.list(); if (A.view === 'lib') drawLibrary(); } catch (e) { if (!A.docs.length) toast(navigator.onLine ? 'Could not load your library: ' + e.message : 'You are offline. Documents you opened before still open.'); }
}
function others() { return A.peers.filter(p => p.dev !== DEV); }
function drawLibrary() {
  const q = A.q.toLowerCase(); const docs = A.docs.filter(d => !q || d.title.toLowerCase().includes(q));
  const peers = others(); const first = (cloud.user.email || '').split('@')[0];
  const card = d => `<article class="doc glass" data-id="${d.id}">
      <button class="cover ${d.kind}" data-a="open" data-id="${d.id}" aria-label="Open ${esc(d.title)}"><span class="tag">${d.kind === 'deck' ? 'Presentation' : d.kind === 'pdf' ? 'PDF' : 'Document'}</span><b>${esc(d.title)}</b></button>
      <div class="meta"><div><strong>${esc(d.title)}</strong><small>${d.slides ? d.slides + (d.kind === 'pdf' ? ' pages' : ' slides') + '  ·  ' : ''}${d.builtin ? 'built in tour' : size(d.size || 0) + '  ·  ' + ago(d.opened_at)}</small></div>
      ${d.builtin ? '' : `<button class="ib" data-a="more" data-id="${d.id}" aria-label="More for ${esc(d.title)}">${ic('more')}</button>`}</div></article>`;
  app.innerHTML = `<main class="lib">
    <header class="top">${wm()}<span class="sp"></span>
      <button class="screens glass ${peers.length ? 'on' : ''}" data-a="devices"><i></i>${peers.length ? peers.length + (peers.length === 1 ? ' device' : ' devices') + ' online' : 'Devices'}</button>
      <button class="ib" data-a="settings" aria-label="Settings">${ic('settings')}</button></header>
    <section class="hero"><div><span class="k">Hello${first ? ', ' + esc(first) : ''}</span><h1>Present from anywhere.</h1><p>Open a presentation here, or turn this device into the big screen and drive it from your phone.</p></div>
      <div class="acts"><button class="btn primary" data-a="upload">${ic('upload')}Upload</button><button class="btn" data-a="screen">${ic('screen')}Use as screen</button></div></section>
    <div class="bar"><h2>Your library</h2><input class="field" id="q" type="search" placeholder="Search" value="${esc(A.q)}" aria-label="Search"><button class="btn sm" data-a="local">${ic('open', 16)}Open without saving</button></div>
    ${docs.length ? `<div class="grid">${docs.map(card).join('')}</div>`
      : A.q ? `<div class="empty glass"><h3>Nothing matches</h3><p>Try another word.</p></div>`
      : `<div class="empty glass"><h3>Your library is empty</h3><p>Upload an HTML presentation, an interactive document or a PDF. Start with the short tour to see how it works.</p><button class="btn" data-a="open" data-id="welcome">${ic('tour')}Take the tour</button>  <button class="btn primary" data-a="upload">${ic('upload')}Upload</button></div>`}
    <input type="file" id="fu" class="hide" accept=".html,.htm,.pdf,text/html,application/pdf" multiple><input type="file" id="fl" class="hide" accept=".html,.htm,.pdf,text/html,application/pdf">
  </main>`;
  $('#q').oninput = e => { A.q = e.target.value; const pos = e.target.selectionStart; drawLibrary(); const f = $('#q'); f.focus(); f.setSelectionRange(pos, pos); };
  $('#fu').onchange = e => uploadFiles([...e.target.files]);
  $('#fl').onchange = e => openLocal(e.target.files[0]);
}
async function uploadFiles(files) {
  for (const f of files) {
    toast('Uploading ' + f.name, 60000);
    try { const d = await cloud.add(f); A.docs = [d, ...A.docs.filter(x => x.id !== d.id)]; toast('Added ' + d.title); }
    catch (e) { toast(e.message || 'Upload failed', 6000); }
    if (A.view === 'lib') drawLibrary();
  }
}
function openLocal(f) {
  if (!f) return; const id = 'local-' + Date.now();
  f.text && (async () => { const isPdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf'; const text = isPdf ? '' : await f.text();
    A.local[id] = { doc: { id, title: cloud.titleOf(f, text), kind: cloud.kindOf(f, text), local: true, notes: {} }, blob: isPdf ? f : new Blob([text], { type: 'text/html' }) };
    location.hash = '/view/' + id; })();
}
// drag and drop onto the library
let dragN = 0;
addEventListener('dragenter', e => { if (A.view !== 'lib' || !e.dataTransfer.types.includes('Files')) return; dragN++; if (!$('.drop')) { const d = document.createElement('div'); d.className = 'drop'; d.textContent = 'Drop to upload'; document.body.appendChild(d); } });
addEventListener('dragleave', () => { if (--dragN <= 0) { dragN = 0; $('.drop')?.remove(); } });
addEventListener('dragover', e => { if (A.view === 'lib') e.preventDefault(); });
addEventListener('drop', e => { if (A.view !== 'lib') return; e.preventDefault(); dragN = 0; $('.drop')?.remove(); uploadFiles([...e.dataTransfer.files]); });

const docById = id => id === 'welcome' ? WELCOME : A.local[id]?.doc || A.docs.find(d => d.id === id) || cloud.cachedList().find(d => d.id === id);

// clicks everywhere outside the viewer
app.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, id = b.dataset.id;
  if (a === 'open') location.hash = '/view/' + id;
  else if (a === 'upload') $('#fu').click();
  else if (a === 'local') $('#fl').click();
  else if (a === 'screen') location.hash = '/screen';
  else if (a === 'devices') devicesSheet();
  else if (a === 'settings') settingsSheet();
  else if (a === 'more') {
    const d = docById(id); const k = await menu(b, [['open', 'Present', 'play'], ['rename', 'Rename', 'edit'], ['download', 'Download', 'down'], ['delete', 'Delete', 'trash', 'danger']]);
    if (k === 'open') location.hash = '/view/' + id;
    else if (k === 'rename') renameSheet(d);
    else if (k === 'download') { try { const blob = await cloud.file(d); const u = URL.createObjectURL(blob); const l = document.createElement('a'); l.href = u; l.download = d.title.replace(/[\\/:*?"<>|]+/g, ' ') + (d.kind === 'pdf' ? '.pdf' : '.html'); l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); } catch (err) { toast(err.message); } }
    else if (k === 'delete') sheet(`<h3>Delete ${esc(d.title)}?</h3><p>It is removed from your library on every device. This cannot be undone.</p><div class="acts"><button class="btn" data-s="no">Keep it</button><button class="btn primary" data-s="yes">${ic('trash', 16)}Delete</button></div>`, async (s, el) => { el.close(); if (s !== 'yes') return; try { await cloud.remove(d); A.docs = A.docs.filter(x => x.id !== d.id); drawLibrary(); toast('Deleted'); } catch (err) { toast(err.message); } });
  }
});
function renameSheet(d) {
  sheet(`<h3>Rename</h3><input class="field" id="rn" value="${esc(d.title)}" style="margin-top:14px"><div class="acts"><button class="btn" data-s="no">Cancel</button><button class="btn primary" data-s="ok">Save</button></div>`, async (s, el) => {
    if (s === 'no') return el.close(); const t = el.querySelector('#rn').value.trim(); if (!t) return; el.close();
    try { const nd = await cloud.update(d.id, { title: t }); A.docs = A.docs.map(x => x.id === d.id ? nd : x); drawLibrary(); } catch (err) { toast(err.message); }
  });
}
function devicesSheet() {
  const p = others();
  sheet(`<h3>Your devices</h3><p>Every device signed in to your account and open on MPH Presenter. Open a presentation on your phone and tap the remote icon to control one of them.</p>
    ${p.length ? p.map(x => `<div class="row">${ic(x.mode === 'idle' ? 'phone' : 'screen', 22)}<div><b>${esc(x.name)}</b><small>${x.mode === 'screen' ? 'Ready as a screen' : x.mode === 'show' ? 'Showing ' + esc(x.title || '') : 'In the library'}</small></div></div>`).join('') : `<div class="msg">No other device is open right now. Open MPH Presenter on the big screen and choose Use as screen.</div>`}
    <label class="lab" for="dn">This device is called</label><input class="field" id="dn" value="${esc(devName())}">
    <div class="acts"><button class="btn" data-s="close">Done</button><button class="btn primary" data-s="screen">${ic('screen', 16)}Use this device as a screen</button></div>`, (s, el) => {
    const v = el.querySelector('#dn').value.trim(); if (v) { store('mphp:name', v); track(); }
    el.close(); if (s === 'screen') location.hash = '/screen';
  });
}
function settingsSheet() {
  const c = cloud.config(); const host = (() => { try { return new URL(c.url).hostname; } catch (e) { return c.url; } })();
  sheet(`<h3>Settings</h3>
    <div class="row">${ic('phone', 22)}<div><b>Account</b><small>${esc(cloud.user.email)}</small></div></div>
    <div class="row">${ic('screen', 22)}<div><b>Supabase project</b><small>${esc(host)}</small></div></div>
    <div class="row">${ic('help', 22)}<div><b>Put it on your home screen</b><small>iPhone and iPad: Safari, Share, Add to Home Screen. Android: Chrome menu, Add to Home screen. Mac: Safari, File, Add to Dock, or Chrome, Install. Windows: Edge or Chrome, Install app.</small></div></div>
    <div class="acts" style="justify-content:flex-start"><button class="btn sm" data-s="tour">${ic('tour', 16)}Take the tour</button><a class="btn sm" href="guide.html" target="_blank" rel="noopener">${ic('help', 16)}Setup guide</a></div>
    <div class="acts"><span class="muted" style="margin-right:auto;font-size:12.5px;align-self:center">MPH Presenter ${VERSION}</span>${c.fixed ? '' : '<button class="btn sm" data-s="disconnect">Change project</button>'}<button class="btn sm primary" data-s="out">Sign out</button></div>`, async (s, el) => {
    if (s === 'tour') { el.close(); location.hash = '/view/welcome'; }
    if (s === 'out') { el.close(); await cloud.signOut(); location.hash = ''; location.reload(); }
    if (s === 'disconnect') { el.close(); await cloud.signOut(); cloud.forgetConfig(); location.hash = ''; location.reload(); }
  });
}

// SCREEN MODE: this device waits for the phone
function screenView() {
  document.body.className = 'viewing'; A.view = 'screen'; A.screen = true; A.doc = null; track();
  app.innerHTML = `<main class="waiting"><button class="ib back" style="background:rgba(255,255,255,.08);border-color:transparent;color:#fff" data-a="home" aria-label="Back to library">${ic('back')}</button>
    <div>${wm('Presenter')}<h1>Ready for your remote</h1><p>On your phone, open a presentation in MPH Presenter and tap the remote icon at the bottom right. It will appear here.</p>
    <span class="dev"><i></i>${esc(devName())}</span>
    <p style="margin-top:22px;font-size:13.5px">${A.rt ? '' : 'Connecting…'}</p>
    <p style="margin-top:8px"><button class="link" style="color:rgba(255,255,255,.7)" data-a="fs">Full screen</button></p></div></main>`;
  app.querySelector('[data-a="home"]').onclick = () => { location.hash = ''; };
  app.querySelector('[data-a="fs"]').onclick = () => full(true);
}

// VIEWER
function leaveViewer(h) {
  if (A.ctl && !(h || '').startsWith('/view/' + (A.doc && A.doc.id))) {
    try { A.ctl.destroy(); } catch (e) {} A.ctl = null; A.doc = null; A.script = false; A.remote = false; A.editing = false; clearInterval(A.tick); track();
    document.removeEventListener('keydown', onKey); idle(false, true);
  }
}
async function viewer(id) {
  if (A.ctl && A.doc && A.doc.id === id) return;
  const doc = docById(id);
  if (!doc) { toast('That document is not in your library.'); location.hash = ''; return; }
  document.body.className = 'viewing'; A.view = 'view'; A.doc = doc; A.notes = { ...(doc.notes || {}) };
  if (doc.builtin || doc.local) { try { A.notes = { ...JSON.parse(store('mphp:notes:' + doc.id) || '{}') }; } catch (e) {} }
  app.innerHTML = `<div class="viewer" id="stage"></div>
    <div class="vtop"><button class="vb" data-v="back" aria-label="Back to library">${ic('back', 17)}</button><span>${esc(doc.title)}</span><span class="live hide" id="live"><i></i></span></div>
    <div class="dock" id="dock"><b id="cnt"></b><button class="vb" data-v="script" aria-label="Script" title="Script (S)">${ic('script')}</button><button class="vb" data-v="remote" aria-label="Remote mode" title="Remote mode (R)">${ic('remote')}</button>${canFull() ? `<button class="vb" data-v="full" aria-label="Full screen" title="Full screen (F)">${ic('full')}</button>` : ''}</div>
    <div id="ov"></div>`;
  app.onclick = viewerClick;
  let blob;
  try { blob = doc.local ? A.local[id].blob : await cloud.file(doc); }
  catch (e) { toast(navigator.onLine ? 'Could not open: ' + e.message : 'This document was never opened on this device, so it is not available offline.', 6000); location.hash = ''; return; }
  if (!A.doc || A.doc.id !== id) return;
  try { A.ctl = await mount($('#stage'), doc, blob, { key: k => onKey({ key: k, fromDoc: true }), wake: () => idle(false) }); }
  catch (e) { toast('Could not open: ' + e.message, 6000); location.hash = ''; return; }
  A.ctl.on(() => { paintDock(); paintScript(); paintRemote(); track(); if ((A.remote || A.gridFromRemote) && A.target && !A.applying) send('go'); });
  if (A.ctl.onGridClose) A.ctl.onGridClose(() => { document.body.classList.remove('gridopen'); if (A.gridFromRemote) { A.gridFromRemote = false; A.remote = true; paintRemote(); } });
  document.addEventListener('keydown', onKey);
  if (A.pending) { const p = A.pending; A.pending = null; A.applying++; A.ctl.go(p.idx, p.step); A.applying--; }
  paintDock(); idle(false); track();
  if (!doc.builtin && !doc.local) cloud.opened(doc.id, A.ctl.count && doc.slides !== A.ctl.count ? { slides: A.ctl.count } : {});
}
function viewerClick(e) {
  const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v;
  if (v === 'back') location.hash = A.screen ? '/screen' : '';
  else if (v === 'script') { A.script = !A.script; A.editing = false; paintScript(); }
  else if (v === 'remote') openRemote();
  else if (v === 'full') full();
  else if (v === 'edit') { A.editing = true; paintScript(); }
  else if (v === 'save') saveNote(); else if (v === 'cancel') { A.editing = false; paintScript(); }
  else if (v === 'sclose') { A.script = false; paintScript(); }
}
const canFull = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function full(force) {
  const d = document.documentElement;
  if (!force && (document.fullscreenElement || document.webkitFullscreenElement)) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  const p = d.requestFullscreen ? d.requestFullscreen() : d.webkitRequestFullscreen ? d.webkitRequestFullscreen() : null;
  return p && p.catch ? p.catch(() => {}) : p;
}
function onKey(e) {
  if (!A.ctl) return; if (e.target && /input|textarea/i.test(e.target.tagName || '')) return;
  const k = (e.key || '').toLowerCase(); idle(false);
  if (!e.fromDoc) { if (k === 'arrowright' || k === 'pagedown' || k === ' ') { e.preventDefault && e.preventDefault(); A.ctl.next(); return; } if (k === 'arrowleft' || k === 'pageup') { e.preventDefault && e.preventDefault(); A.ctl.prev(); return; } }
  if (k === 'f') full(); else if (k === 'g') openGrid(); else if (k === 's') { A.script = !A.script; paintScript(); } else if (k === 'r') openRemote();
  else if (k === 'escape') { if (A.remote) closeRemote(); else if (A.script) { A.script = false; paintScript(); } }
}
// the controls rest out of sight while presenting
let idleT;
function idle(on, off) { document.body.classList.toggle('idle', !!on); clearTimeout(idleT); if (!on && !off && A.view === 'view') idleT = setTimeout(() => { if (!A.script && !A.remote) idle(true); }, 2800); }
['mousemove', 'touchstart'].forEach(ev => addEventListener(ev, () => { if (A.view === 'view') idle(false); }, { passive: true }));

const titleAt = i => (A.ctl.slides[i] || {}).title || '';
const noteAt = i => A.notes[i] != null && A.notes[i] !== '' ? A.notes[i] : ((A.ctl.slides[i] || {}).notes || '');
function where() { const c = A.ctl, s = c.steps(c.index); return `${c.kind === 'pdf' ? 'Page' : 'Slide'} ${c.index + 1} of ${c.count}${s ? '  ·  step ' + c.step + ' of ' + s : ''}`; }
function paintDock() { const c = $('#cnt'); if (c && A.ctl) c.textContent = `${A.ctl.index + 1} / ${A.ctl.count}`; const sb = $('[data-v="script"]'); if (sb) sb.classList.toggle('on', A.script); }
function paintScript() {
  paintDock(); const ov = $('#ov'); if (!ov) return; let el = $('#script');
  if (!A.script || A.remote) { el?.remove(); return; }
  if (!el) { el = document.createElement('aside'); el.id = 'script'; el.className = 'script'; ov.appendChild(el); }
  const i = A.ctl.index, n = noteAt(i), nx = A.ctl.slides[i + 1];
  el.innerHTML = `<div style="display:flex;align-items:center;gap:8px"><span class="k" style="flex:1">Script  ·  ${esc(where())}</span><button class="vb" data-v="sclose" aria-label="Close script" style="width:34px;height:34px">${ic('close', 16)}</button></div><h3>${esc(titleAt(i))}</h3>
    ${A.editing ? `<textarea id="nt" placeholder="Write what you will say on this slide">${esc(n)}</textarea><div class="acts"><span class="sp"></span><button class="dbtn" data-v="cancel">Cancel</button><button class="dbtn w" data-v="save">Save</button></div>`
      : `<div class="txt ${n ? '' : 'none'}">${esc(n || 'No script for this slide yet.')}</div><div class="acts"><span class="nextline">${nx ? 'Next: <b>' + esc(nx.title) + '</b>' : 'Last slide'}</span><span class="sp"></span><button class="dbtn" data-v="edit">${ic('edit', 15)}Edit</button></div>`}`;
  if (A.editing) $('#nt').focus();
}
async function saveNote() {
  const v = $('#nt').value; const i = A.ctl.index; const embedded = (A.ctl.slides[i] || {}).notes || '';
  if (v.trim() === embedded.trim() || !v.trim()) delete A.notes[i]; else A.notes[i] = v;
  A.editing = false; paintScript();
  if (A.doc.builtin || A.doc.local) { store('mphp:notes:' + A.doc.id, JSON.stringify(A.notes)); return; }
  try { const nd = await cloud.update(A.doc.id, { notes: A.notes }); A.docs = A.docs.map(x => x.id === nd.id ? nd : x); A.doc.notes = nd.notes; toast('Script saved'); } catch (e) { toast('Not saved: ' + e.message); }
}

// GRID: the deck's own grid with real thumbnails, or the app's grid for PDF and other pages
function openGrid() {
  if (!A.ctl) return;
  if (A.ctl.grid) { if (A.remote) { A.gridFromRemote = true; A.remote = false; paintRemote(); } document.body.classList.add('gridopen'); A.ctl.grid(true); return; }
  const g = document.createElement('div'); g.className = 'agrid';
  g.innerHTML = `<div class="head"><h3>All ${A.ctl.kind === 'pdf' ? 'pages' : 'parts'}</h3><button class="vb" data-g="x" aria-label="Close">${ic('close')}</button></div>
    <div class="cards">${A.ctl.slides.map((s, i) => `<button class="gcard ${i === A.ctl.index ? 'on' : ''}" data-g="${i}"><div class="gthumb">${A.ctl.thumb ? '<canvas></canvas>' : esc(s.title)}</div><small><span>${i + 1}</span>${esc(s.title)}</small></button>`).join('')}</div>`;
  g.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; if (b.dataset.g !== 'x') A.ctl.go(+b.dataset.g); g.remove(); });
  document.body.appendChild(g);
  if (A.ctl.thumb) { const cs = g.querySelectorAll('canvas'); (async () => { for (let i = 0; i < cs.length && g.isConnected; i++) await A.ctl.thumb(i, cs[i], 260); })(); }
}

// REMOTE MODE
function screens() { return others().filter(p => p.mode === 'screen' || p.mode === 'show').sort((a, b) => (b.mode === 'screen') - (a.mode === 'screen') || b.at - a.at); }
function openRemote() {
  A.remote = true; A.script = false; A.t0 = A.t0 || Date.now(); paintScript();
  if (!A.target) { const s = screens()[0]; if (s) A.target = s.dev; }
  if (A.target) send('open');
  clearInterval(A.tick); A.tick = setInterval(() => { const t = $('#rtime'); if (t) t.textContent = clock(); }, 1000);
  paintRemote();
}
function closeRemote() { A.remote = false; clearInterval(A.tick); paintRemote(); paintDock(); }
const clock = () => { const s = Math.floor((Date.now() - A.t0) / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
function paintRemote() {
  const ov = $('#ov'); if (!ov) return; let el = $('#remote');
  if (!A.remote) { el?.remove(); return; }
  const t = A.target && A.peers.find(p => p.dev === A.target);
  if (!el) {
    el = document.createElement('div'); el.id = 'remote'; el.className = 'remote'; ov.appendChild(el);
    el.innerHTML = `<div class="rtop"><button class="vb" data-r="close" aria-label="Close remote mode">${ic('close')}</button><button class="target" data-r="target"><i></i><span id="rtg"></span></button><span class="sp"></span><span class="time" id="rtime">${clock()}</span></div>
      <button class="arrow" data-r="prev" aria-label="Back">${ic('left', 46)}</button>
      <div class="mid"><span class="k" id="rnum"></span><h3 id="rh"></h3><div class="txt" id="rtx"></div><span class="nextline" id="rnx"></span></div>
      <button class="arrow" data-r="next" aria-label="Next">${ic('right', 46)}</button>
      <div class="rbot"><button class="pill" data-r="full">${ic('full')}Full screen</button><button class="pill" data-r="grid">${ic('grid')}Grid</button></div>`;
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if (!b) return; const r = b.dataset.r;
      if (r === 'close') closeRemote(); else if (r === 'next') A.ctl.next(); else if (r === 'prev') A.ctl.prev();
      else if (r === 'grid') openGrid(); else if (r === 'target') targetMenu();
      else if (r === 'full') { if (A.target) send('full'); else full(); }
      if (navigator.vibrate && (r === 'next' || r === 'prev')) navigator.vibrate(8);
    });
  }
  const i = A.ctl.index, n = noteAt(i), nx = A.ctl.slides[i + 1];
  $('#rtg').textContent = t ? 'Showing on ' + t.name : A.target ? 'Waiting for the screen' : 'This device';
  el.querySelector('.target').classList.toggle('on', !!t);
  $('#rnum').textContent = where(); $('#rh').textContent = titleAt(i);
  const tx = $('#rtx'); tx.textContent = n || 'No script for this slide.'; tx.classList.toggle('none', !n); tx.scrollTop = 0;
  $('#rnx').innerHTML = nx ? 'Next: <b>' + esc(nx.title) + '</b>' : 'Last slide';
}
function targetMenu() {
  const s = screens(); const m = document.createElement('div'); m.className = 'rmenu';
  m.innerHTML = `<div><h4>Present on</h4>${s.map(p => `<button data-t="${p.dev}" class="${A.target === p.dev ? 'on' : ''}"><i></i><span><b>${esc(p.name)}</b><small>${p.mode === 'screen' ? 'Ready as a screen' : 'Showing ' + esc(p.title || '')}</small></span></button>`).join('')}
    <button data-t="" class="${A.target ? '' : 'on'}"><i></i><span><b>This device</b><small>Control the presentation here</small></span></button>
    ${s.length ? '' : `<p>No screen is open. On the big screen, open MPH Presenter, sign in with the same account and choose Use as screen.</p>`}</div>`;
  m.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { A.target = b.dataset.t || null; if (A.target) send('open'); paintRemote(); } m.remove(); });
  document.body.appendChild(m);
}

// REALTIME: devices see each other through presence, and the remote sends commands by broadcast
function rtStart() {
  if (A.rt || A.rtTrying || !cloud.user) return; A.rtTrying = true;
  const topic = 'mphp-' + cloud.user.id;
  cloud.sb.auth.getSession().then(({ data }) => {
    if (data.session) cloud.sb.realtime.setAuth(data.session.access_token);
    const join = priv => {
      const ch = cloud.sb.channel(priv ? topic : topic + '-open', { config: { private: priv, broadcast: { self: false }, presence: { key: DEV } } });
      ch.on('broadcast', { event: 'cmd' }, ({ payload }) => onCmd(payload));
      ch.on('presence', { event: 'sync' }, () => {
        const st = ch.presenceState(); A.peers = Object.values(st).map(a => a[a.length - 1]).filter(Boolean);
        if (A.view === 'lib') { const b = $('.screens'); if (b) { const n = others().length; b.classList.toggle('on', !!n); b.innerHTML = `<i></i>${n ? n + (n === 1 ? ' device' : ' devices') + ' online' : 'Devices'}`; } }
        if (A.remote) { follow(); paintRemote(); }
      });
      ch.subscribe(s => {
        if (s === 'SUBSCRIBED') { A.rt = ch; A.rtTrying = false; track(true); if (A.view === 'screen') screenView(); }
        else if ((s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') && priv && !A.rt) { cloud.sb.removeChannel(ch); join(false); }
      });
    };
    join(true);
  });
}
let trackT;
function track(now) {
  if (!A.rt) return; clearTimeout(trackT);
  const go = () => A.rt && A.rt.track({ dev: DEV, name: devName(), mode: A.screen && !A.doc ? 'screen' : A.doc ? (A.screen ? 'screen' : 'show') : 'idle', doc: A.doc ? A.doc.id : null, title: A.doc ? A.doc.title : '', idx: A.ctl ? A.ctl.index : 0, step: A.ctl ? A.ctl.step : 0, count: A.ctl ? A.ctl.count : 0, at: Date.now() }).catch(() => {});
  if (now) go(); else trackT = setTimeout(go, 120);
}
function send(cmd) {
  if (!A.rt || !A.target || !A.ctl) return; A.sentAt = Date.now();
  A.rt.send({ type: 'broadcast', event: 'cmd', payload: { to: A.target, from: DEV, cmd, doc: A.doc.id, local: !!A.doc.local, idx: A.ctl.index, step: A.ctl.step } });
}
// the screen moved by itself (someone pressed a key there): the phone follows
function follow() {
  const t = A.target && A.peers.find(p => p.dev === A.target);
  if (!t || !A.ctl || t.doc !== A.doc.id || Date.now() - A.sentAt < 1500) return;
  if (t.idx !== A.ctl.index || t.step !== A.ctl.step) { A.applying++; A.ctl.go(t.idx, t.step); A.applying--; }
}
function onCmd(c) {
  if (!c || c.to !== DEV) return;
  if (c.local) { toast('The remote is showing a file that was opened without saving. Upload it to present it on this screen.', 6000); return; }
  if (c.cmd === 'full') { full(true); setTimeout(() => { if (!document.fullscreenElement && !document.webkitFullscreenElement && canFull()) askFull(); }, 300); return; }
  if (!A.doc || A.doc.id !== c.doc) {
    A.screen = true; A.pending = { idx: c.idx, step: c.step };
    if (!docById(c.doc)) { cloud.list().then(d => { A.docs = d; location.hash = '/view/' + c.doc; }).catch(() => toast('That document could not be found.')); return; }
    location.hash = '/view/' + c.doc; return;
  }
  if (A.ctl) { A.applying++; A.ctl.go(c.idx, c.step); A.applying--; idle(true); }
}
function askFull() {
  if ($('.fsask')) return; const d = document.createElement('div'); d.className = 'fsask';
  d.innerHTML = `<button>${ic('full', 22)}Tap to go full screen</button>`; d.onclick = () => { full(true); d.remove(); };
  document.body.appendChild(d); setTimeout(() => d.remove(), 15000);
}

boot();
