// MPH Chinese (since 1.1). HSK 2.0, levels 1 to 4, plus radicals and strokes. A building with one floor per level.
// Every word keeps a separate review history per track: v vocabulary (HSK 4), r reading, l listening, w writing (characters).
// Progress lives in mph_doc_state as 'zh2' (merged between devices by mergeProg: each card carries `at`).
import { esc, icon } from './core.js?v=1.3.0';
import { peek, catalog, progress, saveProgress, unlockData } from './content.js?v=1.3.0';
import { ZP, zhRunAfter } from './zhpages.js?v=1.3.0';

export const redraw = () => window.dispatchEvent(new Event('mph:redraw'));
export const DAY = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
export const dkey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayToKey = n => dkey(new Date(n * 86400000 + new Date().getTimezoneOffset() * 60000));
export { esc, icon, dayToKey };

// Fisher-Yates, on every question (10.1)
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// DATA
export const Z = { run: null, tok: null, lv: {}, msg: '' };
let IDX = null, IDXsrc = null;
export function lang() { const c = catalog(redraw); return c && !c.__error ? c.languages.find(l => l.id === 'zh') : null; }
export function data() {
  const L = lang(); if (!L) return null;
  const d = peek(L.core, L.coreV, redraw); if (!d || d.__error) return d;
  if (IDXsrc !== d) { IDX = index(d); IDXsrc = d; }
  return d;
}
export const X = () => IDX;
function index(d) {
  const byId = {}, byLv = { 1: [], 2: [], 3: [], 4: [] }, byH = {};
  d.words.forEach(w => { byId[w.id] = w; byLv[w.lv].push(w); (byH[w.h] = byH[w.h] || []).push(w); });
  const texts = {}; d.texts.forEach(t => { texts[t.id] = t; });
  const lessons = {}; d.lessons.forEach((l, i) => { l.i = i; lessons[l.r] = l; l.v.forEach(v => { lessons[v] = lessons[v] || l; }); });
  const k214 = {}; d.k214.forEach(k => { k214[k.r] = k; k.v.forEach(v => { k214[v] = k214[v] || k; }); });
  // HSK characters per level, in order of first appearance
  const charsLv = { 1: [], 2: [], 3: [], 4: [] }, seen = new Set();
  [1, 2, 3, 4].forEach(n => byLv[n].forEach(w => [...w.h].forEach(c => { if (d.chars[c] && /[一-鿿]/.test(c) && !seen.has(c)) { seen.add(c); charsLv[n].push(c); } })));
  return { byId, byLv, byH, texts, lessons, k214, charsLv };
}
export const wordsWith = c => IDX ? Object.values(IDX.byId).filter(w => w.h.includes(c)).sort((a, b) => a.lv - b.lv) : [];

// PROGRESS
const PK = 'zh2';
export function prog() {
  const p = progress(PK, redraw); if (!p) return null;
  ['cards', 'intro', 'log', 'core', 'yt', 'rad', 'quiz', 'wfin'].forEach(k => { if (!p[k] || typeof p[k] !== 'object') p[k] = {}; });
  if (!Array.isArray(p.ex)) p.ex = [];
  if (!Array.isArray(p.saved)) p.saved = [];
  return p;
}
export function save(now) { const p = prog(); if (p) saveProgress(PK, p, now); }

// SPACED REPETITION (9). SM-2 with three grades.
// Red: back to the start, due again today (and again in this round), marks the word as a Hard Word in this track.
// Yellow: a short step, interval x1.2, ease down, the green streak restarts.
// Green: interval 1, 3, then x ease (ease up). Mastered only after 4 greens in a row with an interval of 21 days or more.
export const TRACKS = { v: 'Vocabulary', r: 'Reading', l: 'Listening', w: 'Writing' };
export function rate(c, g) {
  const t = DAY(); c = Object.assign({ n: 0, g: 0, iv: 0, ef: 2.5, err: 0, due: t, h: [] }, c || {});
  c.n++; c.last = g;
  if (g === 'r') { c.g = 0; c.err++; c.ef = Math.max(1.3, c.ef - 0.2); c.iv = 0; c.due = t; c.hard = true; }
  else if (g === 'y') { c.g = 0; c.ef = Math.max(1.3, c.ef - 0.15); c.iv = c.iv > 0 ? Math.max(1, Math.round(c.iv * 1.2)) : 1; c.due = t + c.iv; }
  else { c.g++; c.iv = c.iv <= 0 ? 1 : c.iv === 1 ? 3 : Math.round(c.iv * c.ef); c.ef = Math.min(3, c.ef + 0.1); c.due = t + c.iv; if (c.hard && c.g >= 2) c.hard = false; }
  c.h = (c.h || []).concat([[t, g]]).slice(-12); c.at = Date.now();
  return c;
}
export function status(c) {
  if (!c || !c.n) return 'new';
  if (c.hard || c.last === 'r') return 'weak';
  if (c.g >= 4 && c.iv >= 21) return 'mastered';
  if (c.n <= 2) return 'learning';
  return 'developing';
}
export const isDue = c => c && c.n && c.due <= DAY();
export const cardKey = (track, id) => track + '|' + id;
export function rateItem(track, id, g) {
  const p = prog(); const k = cardKey(track, id);
  p.cards[k] = rate(p.cards[k], g);
  const day = dkey(); const lg = p.log[day] = p.log[day] || {}; const a = lg[track] = lg[track] || [0, 0, 0, 0];
  a[0]++; a[{ g: 1, y: 2, r: 3 }[g]]++; lg.at = Date.now();
  save();
  return p.cards[k];
}
// objective exercises: a right answer is logged, a wrong one is a Red for that word in that track
export function markObjective(track, id, ok) {
  const p = prog(); const day = dkey(); const lg = p.log[day] = p.log[day] || {}; const a = lg[track] = lg[track] || [0, 0, 0, 0];
  if (ok) { a[0]++; a[1]++; lg.at = Date.now(); save(); }
  else rateItem(track, id, 'r');
}
export function logExercise(kind, track, lv, n, ok, extra = {}) {
  const p = prog();
  p.ex = p.ex.concat([{ id: Math.random().toString(36).slice(2, 10), at: Date.now(), day: dkey(), kind, track, lv, n, ok, ...extra }]).slice(-500);
  checkCore(); save(true);
}
export const doneToday = (pred) => { const p = prog(); const t = dkey(); return p ? p.ex.some(e => e.day === t && pred(e)) : false; };

// what is due, per track
export function dueList(track) {
  const p = prog(); if (!p) return [];
  return Object.keys(p.cards).filter(k => k.startsWith(track + '|') && isDue(p.cards[k])).map(k => k.slice(2));
}
export const dueAll = () => ['v', 'r', 'l', 'w'].reduce((n, t) => n + dueList(t).length, 0);
export function hardList() { const p = prog(); return p ? Object.keys(p.cards).filter(k => p.cards[k].hard).map(k => ({ track: k[0], id: k.slice(2), c: p.cards[k] })) : []; }

// HSK 4 new words: exactly 5 a day, the same 5 all day
export function todaysNew() {
  const p = prog(); const d = data(); if (!p || !d || d.__error) return [];
  const t = dkey(); if (p.intro[t] && p.intro[t].ids) return p.intro[t].ids;
  const introduced = new Set(Object.values(p.intro).flatMap(x => x && x.ids ? x.ids : []));
  // a fixed random order (the same on every device), not the alphabetical order of the list
  const rank = id => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
  return IDX.byLv[4].filter(w => !introduced.has(w.id)).sort((a, b) => rank(a.id) - rank(b.id)).slice(0, 5).map(w => w.id);
}
export const newDone = () => { const p = prog(); const x = p && p.intro[dkey()]; return !!(x && x.done); };
// due reviews come first: new words open once reviews are done, or after 60 reviews today
export function newOpen() {
  const p = prog(); const lg = p && p.log[dkey()]; const today = lg ? ['v', 'r', 'l', 'w'].reduce((n, t) => n + ((lg[t] || [0])[0]), 0) : 0;
  return dueAll() === 0 || today >= 60;
}
export function checkCore() {
  const p = prog(); if (!p) return false;
  const ok = dueAll() === 0 && (newDone() || todaysNew().length === 0);
  if (ok && !p.core[dkey()]) { p.core[dkey()] = { at: Date.now() }; save(); }
  return ok;
}
export function coreStreak() {
  const p = prog(); if (!p) return 0; let s = 0; const d = new Date();
  if (!p.core[dkey(d)]) d.setDate(d.getDate() - 1);
  for (;;) { if (p.core[dkey(d)]) { s++; d.setDate(d.getDate() - 1); } else break; }
  return s;
}

// AUDIO (1.5): a zh-CN voice, normal and slow, replay
let VO = [];
const loadVo = () => { try { VO = speechSynthesis.getVoices() || []; } catch (e) { VO = []; } };
try { loadVo(); speechSynthesis.addEventListener('voiceschanged', () => { loadVo(); redraw(); }); } catch (e) {}
// voices are per device: the chosen one is kept on this device only; otherwise the best mainland voice wins
const VK = 'mph:zhvoice';
const vScore = v => (/zh[-_]CN/i.test(v.lang) ? 40 : /HK|TW/i.test(v.lang) ? 0 : 20) + (/premium/i.test(v.name) ? 30 : /enhanced|natural|neural|online/i.test(v.name) ? 20 : 0)
  + (/tingting|ting-ting|yu-?shu|xiaoxiao|xiaoyi|huihui|yaoyao|meijia|google/i.test(v.name) ? 10 : 0) - (/li-?mu|kangkang|yunyang|eddy|reed|rocko|grandpa|grandma|sandy|shelley|flo/i.test(v.name) ? 15 : 0);
export const zhVoices = () => VO.filter(v => /^zh/i.test(v.lang) || /chinese/i.test(v.name)).sort((a, b) => vScore(b) - vScore(a));
export const zhVoice = () => { let want = ''; try { want = localStorage.getItem(VK) || ''; } catch (e) {} const all = zhVoices(); return (want && all.find(v => v.voiceURI === want)) || all[0]; };
export const setZhVoice = uri => { try { localStorage.setItem(VK, uri); } catch (e) {} };
export const noVoice = () => { try { return !('speechSynthesis' in window) || (VO.length > 0 && !zhVoice()); } catch (e) { return true; } };
export function speak(text, slow) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; const v = zhVoice(); if (v) u.voice = v;
    u.rate = slow ? 0.55 : 0.9; speechSynthesis.speak(u);
  } catch (e) {}
}
export const voiceNote = () => noVoice() ? `<div class="zh-note">${icon('alert', 16)}<span>This device has no Chinese voice, so audio is silent. iPhone: Settings, Accessibility, Spoken Content, Voices, Chinese. Mac: System Settings, Accessibility, Spoken Content, System voice, Manage Voices, Chinese.</span></div>` : '';
export const playBtns = (text, big) => `<span class="zh-play ${big ? 'big' : ''}"><button class="zh-pb" data-act="zhSay" data-t="${esc(text)}" aria-label="Play">${icon('sound', big ? 22 : 17)}</button><button class="zh-pb slow" data-act="zhSay" data-t="${esc(text)}" data-slow="1" aria-label="Play slowly">${icon('sound', big ? 18 : 14)}<small>slow</small></button></span>`;

// SAVED SENTENCES: a bookmark on any example or text line (synced; removals kept in gone)
export const isSaved = h => { const p = prog(); return !!(p && p.saved.some(x => x.id === 's:' + h)); };
export const saveBtn = (h, py, en, from) => `<button class="zh-pb t zh-save ${isSaved(h) ? 'on' : ''}" data-act="zhSave" data-h="${esc(h)}" data-p="${esc(py || '')}" data-e="${esc(en || '')}" data-f="${esc(from || '')}" aria-label="${isSaved(h) ? 'Remove from saved' : 'Save this sentence'}">${icon('bookmark', 16)}</button>`;

// HANZI WRITER (1.3): the library from jsDelivr (kept on the device after the first load), the strokes from MPH's own locked data
const HW_URL = 'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5.0/dist/hanzi-writer.min.js';
let hwP = null, strokesP = null;
export function loadHW() {
  if (window.HanziWriter) return Promise.resolve(window.HanziWriter);
  if (hwP) return hwP;
  hwP = (async () => {
    let txt = null;
    try { const c = await caches.open('mph-zh-lib'); let r = await c.match(HW_URL); if (!r) { r = await fetch(HW_URL); if (!r.ok) throw new Error('hw'); await c.put(HW_URL, r.clone()); } txt = await r.text(); }
    catch (e) { const r = await fetch(HW_URL); txt = await r.text(); }
    const s = document.createElement('script'); s.textContent = txt; document.head.appendChild(s);
    if (!window.HanziWriter) throw new Error('Hanzi Writer did not load');
    return window.HanziWriter;
  })();
  hwP.catch(() => { hwP = null; });
  return hwP;
}
export function strokes() {
  if (strokesP) return strokesP;
  const L = lang(); strokesP = unlockData(L.strokes, L.strokesV); strokesP.catch(() => { strokesP = null; });
  return strokesP;
}
// Writers survive redraws: the same element (and its drawing) is moved into the new page.
const WR = new Map();
export const wslot = (key, char, mode, size = 220, extra = '') => `<div class="zh-wr ${mode}" data-wr="${esc(key)}" data-c="${esc(char)}" data-mode="${mode}" data-size="${size}" style="width:${size}px;height:${size}px" ${extra}></div>`;
export function wrGet(key) { return WR.get(key); }
export function wrDrop(prefix) { for (const k of [...WR.keys()]) if (k.startsWith(prefix)) { const w = WR.get(k); try { w.el.remove(); } catch (e) {} WR.delete(k); } }
export function zhAfter() {
  const slots = [...document.querySelectorAll('.zh-wr[data-wr]')];
  const live = new Set(slots.map(s => s.dataset.wr));
  for (const k of [...WR.keys()]) if (!live.has(k)) { WR.delete(k); }
  slots.forEach(s => {
    const k = s.dataset.wr; const have = WR.get(k);
    if (have && have.char === s.dataset.c && have.mode === s.dataset.mode) { if (have.el.parentElement !== s) s.appendChild(have.el); return; }
    const el = document.createElement('div'); el.className = 'zh-wr-in'; s.innerHTML = ''; s.appendChild(el);
    const rec = { el, char: s.dataset.c, mode: s.dataset.mode, writer: null, ready: null };
    WR.set(k, rec);
    rec.ready = mountWriter(rec, +s.dataset.size).catch(e => { el.innerHTML = `<span class="zh-wr-fail">${esc(s.dataset.c)}<small>Stroke animation needs an internet connection the first time.</small></span>`; });
  });
  zhRunAfter();
}
async function mountWriter(rec, size) {
  const [HW, G] = await Promise.all([loadHW(), strokes()]);
  const dark = document.documentElement.dataset.theme !== 'light';
  const ink = dark ? '#FFFFFF' : '#0B0D10';
  const opts = {
    width: size, height: size, padding: Math.round(size * 0.06), showOutline: rec.mode !== 'test', showCharacter: rec.mode === 'still' || rec.mode === 'anim',
    strokeColor: ink, radicalColor: rec.mode === 'test' ? null : '#39B44A', outlineColor: dark ? 'rgba(255,255,255,.16)' : 'rgba(11,13,16,.12)',
    drawingColor: ink, drawingWidth: Math.max(10, size / 18), highlightColor: '#39B44A',
    strokeAnimationSpeed: 1, delayBetweenStrokes: 260, delayBetweenLoops: 1600,
    charDataLoader: (c, ok, bad) => { const g = G[c]; if (g) ok(g); else bad(new Error('no data')); }
  };
  rec.writer = HW.create(rec.el, rec.char, opts);
  if (rec.mode === 'anim') rec.writer.loopCharacterAnimation();
  if (rec.mode === 'trace' || rec.mode === 'test') {
    rec.writer.quiz({
      showHintAfterMisses: rec.mode === 'trace' ? 1 : 3, highlightOnComplete: true,
      onMistake: s => { rec.miss = s.totalMistakes; },
      onCorrectStroke: s => { rec.stroke = s.strokeNum + 1; rec.miss = s.totalMistakes; },
      onComplete: s => { rec.done = true; rec.miss = s.totalMistakes; if (rec.onDone) rec.onDone(s.totalMistakes); }
    });
  }
  return rec.writer;
}
export function animate(key) { const w = WR.get(key); if (w && w.writer) { w.writer.showCharacter(); w.writer.animateCharacter(); } }

// small rendering helpers shared by the pages
export const hz = (h, p, cls = '') => `<span class="zh-hz ${cls}">${p ? `<small class="zh-py">${esc(p)}</small>` : ''}<b>${esc(h)}</b></span>`;
// a sentence: every word can be tapped for pinyin and meaning; words above the level are tinted and labelled
// a word is above the level when it is a higher HSK word, or not an HSK word and has a character first taught above the level
export function above(s, level) {
  if (!level || s.length < 2 || !/[一-鿿]/.test(s[0])) return false;
  if (s[3] > level) return true;
  if (s[3]) return false;
  const ch = data() && data().chars; if (/^[王李张小]/.test(s[0])) return false;
  return [...s[0]].some(c => /[一-鿿]/.test(c) && !(ch && ch[c] && ch[c].lv && ch[c].lv <= level));
}
export function sentence(seg, level, key) {
  return `<span class="zh-sent">${seg.map((s, i) => s.length < 2 ? `<span class="zh-pu">${esc(s[0])}</span>` :
    `<button class="zh-tk ${above(s, level) ? 'above' : ''} ${Z.tok && Z.tok.k === key && Z.tok.i === i ? 'on' : ''}" data-act="zhTok" data-k="${esc(key)}" data-i="${i}"><small>${esc(s[1])}</small>${esc(s[0])}</button>`).join('')}</span>`;
}
export function tokPop(seg, key, level) {
  if (!Z.tok || Z.tok.k !== key) return '';
  const s = seg[Z.tok.i]; if (!s) return '';
  const up = above(s, level);
  return `<div class="zh-pop">${hz(s[0], s[1], 'md')}<div><b>${esc(s[2] || 'name or phrase')}</b><small>${s[3] ? 'HSK ' + s[3] + (up ? ', above this level' : '') : up ? 'Above this level' : 'Made of characters from this level'}</small></div>${playBtns(s[0])}</div>`;
}

export const lockTag = () => `<span class="zh-lock">${icon('lock', 13)}Locked</span>`;

// The building: one floor per level, every section open, optional or locked (2). Unlock later by changing the state here.
// The practice level (since 1.3): words from conversation practice with Xiao Yun, kept apart from the HSK lists.
// Its name is here only, so it is easy to rename.
export const PRACTICE = { zh: '小云练习', p: 'Xiǎoyún liànxí', en: 'Practice with Xiao Yun' };
export function mine() { const L = lang(); if (!L || !L.mine) return null; return peek(L.mine, L.mineV, redraw); }
export const FLOORS = [
  { id: 'xy', practice: true, name: PRACTICE.zh, sub: PRACTICE.p + '  ·  ' + PRACTICE.en, sections: [['practice', 'Topics', 'main'], ['similar', 'Similar words', 'open']] },
  { id: '4', name: 'HSK 4', sub: 'New words every day', sections: [['vocab', 'Vocabulary', 'main'], ['writing', 'Writing', 'open'], ['reading', 'Reading', 'locked'], ['listening', 'Listening', 'locked']] },
  { id: '3', name: 'HSK 3', sub: 'Reading is the focus', sections: [['reading', 'Reading', 'main'], ['listening', 'Listening', 'open'], ['writing', 'Writing', 'locked']] },
  { id: '2', name: 'HSK 2', sub: 'Listening is the focus', sections: [['listening', 'Listening', 'main'], ['writing', 'Writing', 'open'], ['reading', 'Reading', 'optional']] },
  { id: '1', name: 'HSK 1', sub: 'Writing the first characters', sections: [['writing', 'Writing', 'main'], ['reading', 'Reading', 'locked'], ['listening', 'Listening', 'locked']] },
  { id: 'rad', name: 'Radicals', sub: 'The building blocks, all open', sections: [['radicals', 'Lessons', 'open'], ['strokes', 'Strokes', 'open'], ['k214', 'All 214', 'open']] }
];
export function state(section, lv) { const f = FLOORS.find(x => x.id === String(lv)); const s = f && f.sections.find(x => x[0] === section); return s ? s[2] : 'locked'; }
export const levelsFor = section => FLOORS.filter(f => f.id !== 'rad' && !f.practice).map(f => ({ lv: +f.id, name: f.name, st: state(section, f.id) })).reverse();
export function pickLevel(section) {
  const ls = levelsFor(section).filter(x => x.st !== 'locked');
  const want = Z.lv[section] || (ls.find(x => x.st === 'main') || ls[0] || {}).lv;
  return ls.some(x => x.lv === want) ? want : (ls[0] || {}).lv;
}

// the view
export function zhView(parts) {
  const L = lang(); const d = data();
  const page = parts[0] || 'today';
  const tabs = [['today', 'Today'], ['building', 'Levels'], ['vocab', 'Vocabulary'], ['reading', 'Reading'], ['listening', 'Listening'], ['writing', 'Writing'], ['radicals', 'Radicals'], ['hard', 'Hard words'], ['saved', 'Saved'], ['progress', 'Progress']];
  const on = ['practice', 'topic', 'similar'].includes(page) ? 'building' : ['word', 'char', 'rad', 'lesson', 'text'].includes(page) ? '' : page === 'strokes' || page === 'k214' || page === 'rule' || page === 'stroke' ? 'radicals' : page;
  setTimeout(() => { const t = document.querySelector('.lx-tab.on'), row = t && t.parentElement; if (row && row.scrollWidth > row.clientWidth) row.scrollLeft = t.offsetLeft - (row.clientWidth - t.offsetWidth) / 2; }, 0);
  let body;
  if (!L || !d) body = `<div class="lx-wait">${icon('learning', 22)}<span>Opening the Chinese course</span></div>`;
  else if (d.__error) body = `<div class="panel"><p class="muted">The Chinese course could not be unlocked on this device. Check your connection and that you are signed in, then reopen.</p></div>`;
  else if (!prog()) body = `<div class="lx-wait">${icon('learning', 22)}<span>Loading your progress</span></div>`;
  else if (Z.run) body = ZP.run();
  else body = (ZP[page] || ZP.today)(parts.slice(1));
  return `<div class="zh ${Z.run ? 'running' : ''}"><div class="lx-head"><div><a class="eyebrow" href="#/learning">Learning</a><h1 class="display">Chinese <span class="lx-n">中文</span></h1></div><span class="zh-std" title="All vocabulary follows the HSK 2.0 standard (6 levels)">HSK 2.0</span></div>
    ${Z.run ? '' : `<nav class="lx-tabs">${tabs.map(([id, n]) => `<a class="lx-tab ${on === id ? 'on' : ''}" href="#/lang/zh/${id}">${n}</a>`).join('')}</nav>`}
    <div class="zh-body">${body}</div></div>`;
}
