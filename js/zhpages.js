// MPH Chinese: pages, rounds and exercises. See zh.js for the data, the spaced repetition and the writers.
import { Z, X, data, prog, save, esc, icon, shuffle, DAY, dkey, rateItem, markObjective, logExercise, doneToday, dueList, dueAll, hardList, todaysNew, newDone, newOpen, checkCore, coreStreak,
  status, isDue, cardKey, TRACKS, speak, voiceNote, playBtns, hz, sentence, tokPop, wslot, wrGet, wrDrop, animate, lockTag, FLOORS, PRACTICE, mine, state, levelsFor, pickLevel, redraw, wordsWith, dayToKey, saveBtn, zhVoices, zhVoice, setZhVoice } from './zh.js?v=1.3.0';

const D = () => data();
const W = id => X().byId[id];
const C = c => D().chars[c];
const go = h => { location.hash = h; };
const btn = (act, label, attrs = '', cls = 'btn') => `<button class="${cls}" data-act="${act}" ${attrs}>${label}</button>`;
const lvName = n => n === 'rad' ? 'Radicals' : 'HSK ' + n;
const title = (t, sub) => `<div class="zh-title"><h2 class="display">${t}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div>`;
const STC = { new: 'New', learning: 'Learning', weak: 'Weak', developing: 'Developing', mastered: 'Mastered' };
const card = (p, t, id) => p.cards[cardKey(t, id)];
const meaningOf = it => it.t === 'w' ? (C(it.id.slice(2)) || {}).d || '' : (W(it.id) || {}).m || '';
const textOf = it => it.t === 'w' ? it.id.slice(2) : (W(it.id) || {}).h;
const pinyinOf = it => it.t === 'w' ? (C(it.id.slice(2)) || {}).p : (W(it.id) || {}).p;

// ROUND BUILDERS
// a recall round is exactly 10 different words: due ones first, then new ones in order, then the weakest
function recallRound(track, lv) {
  const p = prog(); const pool = X().byLv[lv];
  const due = shuffle(pool.filter(w => isDue(card(p, track, w.id))));
  const fresh = pool.filter(w => !card(p, track, w.id));
  const rest = shuffle(pool.filter(w => !due.includes(w) && !fresh.includes(w))).sort((a, b) => (card(p, track, a.id).g || 0) - (card(p, track, b.id).g || 0));
  const pick = [...due, ...fresh, ...rest].slice(0, 10);
  return shuffle(pick).map(w => ({ t: track, id: w.id }));
}
function distractors(w, n, pool) {
  const same = shuffle(pool.filter(x => x.id !== w.id && x.h !== w.h && x.m !== w.m && x.pos.some(q => w.pos.includes(q))));
  const any = shuffle(pool.filter(x => x.id !== w.id && x.h !== w.h && x.m !== w.m && !same.includes(x)));
  return [...same, ...any].slice(0, n);
}
const mcq = (correct, wrong) => { const opts = shuffle([correct, ...wrong]); return { opts, a: opts.indexOf(correct) }; };
function fillItems(lv) {
  const pool = X().byLv[lv];
  const ok = pool.filter(w => w.ex && w.ex.h.split(w.h).length === 2 && w.h.length < w.ex.h.length - 2);
  return shuffle(ok).slice(0, 10).map(w => {
    const q = mcq(w, distractors(w, 3, pool));
    return { t: 'r', id: w.id, kind: 'blank', prompt: w.ex.h.replace(w.h, '＿＿'), en: w.ex.e, opts: q.opts.map(x => x.h), a: q.a };
  });
}
function orderItems(lv) {
  const pool = X().byLv[lv];
  const ok = pool.filter(w => { const n = w.ex.s.filter(s => s.length > 1).length; return n >= 4 && n <= 8; });
  return shuffle(ok).slice(0, 10).map(w => {
    const toks = w.ex.s.filter(s => s.length > 1).map(s => s[0]);
    let mix = shuffle(toks.map((t, i) => ({ t, i }))); let guard = 0;
    while (mix.every((m, i) => m.t === toks[i]) && guard++ < 8) mix = shuffle(mix);
    const end = (w.ex.h.match(/[。？！]$/) || [''])[0];
    return { t: 'r', id: w.id, kind: 'order', toks, mix, end, en: w.ex.e, picked: [] };
  });
}
const numbered = s => s.normalize('NFD').replace(/ü/g, 'v').replace(/u\u0308/g, 'v').toLowerCase();
function toTones(py) {
  // "xǐhuan" -> letters and tones: ["xi3","huan5"] is not needed; compare as letters + tone digits per vowel mark
  const marks = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };
  let letters = '', tones = '';
  for (const ch of py.toLowerCase().normalize('NFD').replace(/u\u0308/g, 'v')) { if (marks[ch]) tones += marks[ch]; else if (/[a-zv]/.test(ch)) letters += ch; else if (ch === '\u0308') letters += ''; }
  return { letters: letters.replace(/ü/g, 'v'), tones };
}
function typedTones(s) {
  // accepts tone marks (nǐhǎo) or numbers (ni3hao3); neutral as 5, 0 or nothing
  s = s.trim().toLowerCase().replace(/u:/g, 'v').replace(/ü/g, 'v');
  if (/\d/.test(s)) { const letters = s.replace(/[^a-zv]/g, ''); const tones = (s.match(/[1-4]/g) || []).join(''); return { letters, tones }; }
  return toTones(s);
}
function dictItems(lv, mode) {
  const pool = X().byLv[lv];
  return shuffle(pool.filter(w => !/[…·]/.test(w.h))).slice(0, 10).map(w => {
    if (mode === 'chars') { const q = mcq(w, distractors(w, 3, pool)); return { t: 'l', id: w.id, kind: 'dictc', opts: q.opts.map(x => x.h), a: q.a }; }
    return { t: 'l', id: w.id, kind: 'dict', typed: '' };
  });
}
const toneOf = syl => { const m = syl.normalize('NFD').match(/[\u0304\u0301\u030c\u0300]/); return m ? { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 }[m[0]] : 5; };
function toneItems(lv) {
  const pool = X().byLv[lv].filter(w => w.sy && w.sy.length >= 1 && w.sy.length <= 2 && w.h.length === w.sy.length);
  return shuffle(pool).slice(0, 10).map(w => ({ t: 'l', id: w.id, kind: 'tone', want: w.sy.map(toneOf), got: w.sy.map(() => 0) }));
}

function startRun(run) { Z.run = Object.assign({ i: 0, res: [], started: Date.now() }, run); Z.tok = null; window.scrollTo(0, 0); redraw(); }
function startCards(items, opts) {
  if (!items.length) { Z.msg = 'Nothing to review here right now.'; redraw(); return; }
  startRun(Object.assign({ kind: 'cards', items, show: false, seen: {} }, opts));
  if (items[0].t === 'l') setTimeout(() => speak(textOf(items[0])), 350);
}

// PAGES
export const ZP = {
  run: () => RUN[Z.run.kind](),

  today() {
    const p = prog(); const t = dkey(); const due = { v: dueList('v').length, r: dueList('r').length, l: dueList('l').length, w: dueList('w').length };
    const total = due.v + due.r + due.l + due.w; const nw = todaysNew(); const nd = newDone(); const open = newOpen(); const core = checkCore();
    const hard = hardList().length; const sunday = new Date().getDay() === 0;
    const row = (done, name, sub, action) => `<div class="zh-row ${done ? 'done' : ''}"><i class="zh-check">${done ? icon('check', 14) : ''}</i><div><b>${name}</b><small>${sub}</small></div>${action || ''}</div>`;
    const dueRows = Object.keys(TRACKS).map(tk => row(due[tk] === 0, TRACKS[tk] + ' flashcards', due[tk] ? `${due[tk]} due today` : 'Nothing due', due[tk] ? btn('zhDue', 'Start', `data-t="${tk}"`, 'btn sm primary') : '')).join('');
    const radNext = D().lessons.find(l => !p.rad[l.r]);
    const rec = [
      row(doneToday(e => e.track === 'r' && e.lv === 3), 'One HSK 3 reading exercise', 'A story, a recall round, fill in the blank or sentence order', btn('zhGo', 'Open', 'data-h="#/lang/zh/reading" data-sec="reading" data-lv="3"', 'btn sm')),
      row(doneToday(e => e.track === 'l' && e.lv === 2), 'One HSK 2 listening exercise', 'Recall, a dialogue, dictation or tones', btn('zhGo', 'Open', 'data-h="#/lang/zh/listening" data-sec="listening" data-lv="2"', 'btn sm')),
      row(doneToday(e => e.kind === 'wlesson'), 'One writing session', 'New characters, stroke by stroke', btn('zhGo', 'Open', 'data-h="#/lang/zh/writing"', 'btn sm')),
      row(doneToday(e => e.kind === 'radical'), 'One radical lesson or review', radNext ? `Next: ${radNext.r} ${radNext.m}` : 'All 100 done, review any', btn('zhGo', 'Open', `data-h="#/lang/zh/lesson/${encodeURIComponent(radNext ? radNext.r : D().lessons[0].r)}"`, 'btn sm')),
      `<div class="zh-row ${p.yt[t] ? 'done' : ''}"><button class="zh-check" data-act="zhYT" aria-label="Watched one Chinese YouTube video">${p.yt[t] ? icon('check', 14) : ''}</button><div><b>Watched one Chinese YouTube video</b><small>About 20 minutes, anything you enjoy</small></div></div>`
    ].join('');
    return `${voiceNote()}${title('Today', new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }))}
      <div class="zh-stats"><div><b class="num">${coreStreak()}</b><span>day streak</span></div><div><b class="num">${total}</b><span>due now</span></div><div><b class="num">${hard}</b><span>hard words</span></div><div><b class="num">${Object.values(p.intro).reduce((n, x) => n + (x && x.done ? x.ids.length : 0), 0)}</b><span>of ${X().byLv[4].length} HSK 4 words</span></div></div>
      ${Z.msg ? `<p class="zh-msg">${esc(Z.msg)}</p>` : ''}
      <section class="panel zh-block ${core ? 'complete' : ''}"><div class="zh-bh"><h3>Every day</h3><span class="zh-pill">${core ? 'Done for today' : 'Required'}</span></div>
        ${dueRows}
        ${row(nd || !nw.length, 'Five new HSK 4 words', !nw.length ? 'All HSK 4 words introduced' : nd ? 'Learned today' : open ? 'Characters, sound, meaning, example, radicals and strokes' : 'Opens after today\'s reviews, so new words never pile on top of them',
          nd || !nw.length ? '' : open ? btn('zhNew', 'Learn', '', 'btn sm primary') : `<span class="zh-wait">${icon('lock', 13)}After reviews</span>`)}
        ${hard ? row(false, 'Hard words', `${hard} words rated Red, practise them any time`, btn('zhHard', 'Practise', '', 'btn sm')) : ''}
        ${sunday ? row(!!((p.quiz[weekKey()] || {}).A && (p.quiz[weekKey()] || {}).B), 'Sunday quiz', 'This week\'s words in two parts', btn('zhGo', 'Open', 'data-h="#/lang/zh/vocab"', 'btn sm')) : ''}
      </section>
      <section class="panel zh-block"><div class="zh-bh"><h3>Recommended</h3><span class="zh-pill soft">Optional</span></div>${rec}</section>`;
  },

  building() {
    return `${title('The building', 'One floor per level, with our practice at the top. Radicals are the foundation. Locked rooms open later.')}
      <div class="zh-floors">${FLOORS.map(f => `<section class="zh-floor ${f.id === 'rad' ? 'base' : f.practice ? 'xy' : ''}"><div class="zh-fh"><b class="display">${f.name}</b><small>${f.sub}</small></div>
        <div class="zh-rooms">${f.sections.map(([id, n, st]) => st === 'locked' ? `<span class="zh-room locked">${icon('lock', 14)}<b>${n}</b><small>Locked</small></span>`
          : `<button class="zh-room ${st}" data-act="zhGo" data-h="#/lang/zh/${id}" data-sec="${id}" data-lv="${f.id}"><b>${n}</b><small>${st === 'main' ? 'Main focus' : st === 'optional' ? 'Optional practice' : 'Open'}</small></button>`).join('')}</div></section>`).join('')}</div>`;
  },

  vocab() {
    const p = prog(); const wk = weekKey(); const qw = weekWords(); const q = p.quiz[wk] || {};
    const intro = Object.entries(p.intro).filter(([, x]) => x && x.done).sort((a, b) => b[0].localeCompare(a[0]));
    const due = dueList('v').length; const nw = todaysNew(); const sunday = new Date().getDay() === 0;
    const part = (k, n) => { const r = q[k]; return `<div class="zh-ex"><b>Part ${k}</b><small>${r ? `${r.ok} of ${r.n} right` : `${n} words`}</small>${n ? btn('zhQuiz', r ? 'Again' : 'Start', `data-part="${k}"`, 'btn sm' + (r ? '' : ' primary')) : ''}</div>`; };
    return `${voiceNote()}${title('HSK 4 vocabulary', 'Five new words a day. Recall them on the following days until they stick.')}
      <div class="zh-exs">
        <div class="zh-ex big"><b>Today's five words</b><small>${newDone() ? 'Learned today' : !nw.length ? 'All introduced' : newOpen() ? nw.map(id => W(id).h).join('  ') : 'Finish today\'s reviews first'}</small>${!newDone() && nw.length ? btn('zhNew', newOpen() ? 'Learn' : 'Learn anyway', '', 'btn sm ' + (newOpen() ? 'primary' : '')) : ''}</div>
        <div class="zh-ex big"><b>Vocabulary recall</b><small>${due ? due + ' due today. Characters only: recall the sound and meaning, then rate.' : 'Nothing due today'}</small>${due ? btn('zhDue', 'Start', 'data-t="v"', 'btn sm primary') : ''}</div>
      </div>
      <section class="panel zh-block"><div class="zh-bh"><h3>Sunday quiz</h3><span class="zh-pill ${sunday ? '' : 'soft'}">${sunday ? 'Today' : 'Every Sunday'}</span></div>
        <p class="muted">All words introduced this week, ${qw.length} so far, in two parts: A with ${Math.min(20, qw.length)} words and B with ${Math.max(0, qw.length - 20)}. Wrong answers go to Hard Words.</p>
        <div class="zh-exs">${part('A', Math.min(20, qw.length))}${part('B', Math.max(0, qw.length - 20))}</div></section>
      <section class="panel zh-block"><div class="zh-bh"><h3>Words learned</h3><span class="zh-pill soft">${intro.reduce((n, [, x]) => n + x.ids.length, 0)} of ${X().byLv[4].length}</span></div>
        ${intro.length ? intro.slice(0, 14).map(([day, x]) => `<div class="zh-day"><small>${new Date(day + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</small><div class="zh-words">${x.ids.map(id => wordChip(id, 'v')).join('')}</div></div>`).join('') : '<p class="muted">Your first five words are waiting above.</p>'}</section>`;
  },

  reading() { return trackPage('reading', 'r'); },
  listening() { return trackPage('listening', 'l'); },

  writing() {
    const p = prog(); const lv = pickLevel('writing'); const due = dueList('w').length;
    const pool = writingPool(lv); const learned = pool.filter(c => p.cards[cardKey('w', 'c:' + c)]);
    return `${title('Writing', 'Watch the strokes, trace them, then write from memory on the following days.')}${levelChips('writing', lv)}
      <div class="zh-exs">
        <div class="zh-ex big"><b>Writing lesson</b><small>${lv === 4 ? 'Characters from the HSK 4 words you have learned' : 'Six new characters'}: stroke order, radical and components, with tracing when you want it.</small>${pool.length - learned.length ? btn('zhWLesson', 'Start', `data-lv="${lv}"`, 'btn sm primary') : '<small>All characters here are in your writing track</small>'}</div>
        <div class="zh-ex big"><b>Writing flashcards</b><small>${due ? due + ' due. Meaning, pinyin and sound only: write it from memory.' : 'Nothing due. Characters join from the day after their lesson.'}</small>${due ? btn('zhDue', 'Start', 'data-t="w"', 'btn sm primary') : ''}</div>
      </div>
      <section class="panel zh-block"><div class="zh-bh"><h3>${lvName(lv)} characters</h3><span class="zh-pill soft">${learned.length} of ${pool.length} in your writing track</span></div>
        <div class="zh-cgrid">${pool.map(c => { const k = card(p, 'w', 'c:' + c); return `<a class="zh-cc st-${status(k)}" href="#/lang/zh/char/${encodeURIComponent(c)}"><b>${esc(c)}</b><small>${esc(C(c).p)}</small></a>`; }).join('')}</div></section>`;
  },

  radicals() {
    const p = prog(); const ls = D().lessons; const done = ls.filter(l => p.rad[l.r]).length;
    return `${title('Radicals and strokes', 'The building blocks of every character. Everything here is open from day one.')}
      <div class="zh-exs">
        <a class="zh-ex big link" href="#/lang/zh/strokes"><b>Strokes</b><small>The 8 basic strokes, the common compound strokes, and the stroke order rules</small>${icon('chev', 16)}</a>
        <a class="zh-ex big link" href="#/lang/zh/k214"><b>All 214 radicals</b><small>The full Kangxi list with meanings, stroke counts and example characters</small>${icon('chev', 16)}</a>
      </div>
      <section class="panel zh-block"><div class="zh-bh"><h3>100 radical lessons</h3><span class="zh-pill soft">${done} of ${ls.length} done</span></div>
        <div class="zh-rgrid">${ls.map((l, i) => `<a class="zh-rt ${p.rad[l.r] ? 'done' : ''}" href="#/lang/zh/lesson/${encodeURIComponent(l.r)}"><small>${i + 1}</small><b>${esc(l.r)}</b><span>${esc(l.m.split(',')[0])}</span></a>`).join('')}</div></section>`;
  },

  lesson([r]) {
    r = decodeURIComponent(r || ''); const l = X().lessons[r]; if (!l) return '<p class="muted">Not found.</p>';
    const p = prog(); const k = X().k214[l.r]; const ls = D().lessons; const nx = ls[l.i + 1], pv = ls[l.i - 1];
    const ex = l.ex.map(c => { const ci = C(c) || {}; const w = ci.w && W(ci.w); return `<div class="zh-exc"><a href="#/lang/zh/char/${encodeURIComponent(c)}">${wslot('les-' + c, c, 'still', 96)}</a>
        <div><b class="zh-big">${esc(c)}</b> <span class="zh-py2">${esc(ci.p || '')}</span><small>${esc((ci.d || '').split(';')[0])}</small>
        <span class="zh-comp">${(ci.parts || []).map(x => `<i class="${x === l.r || l.v.includes(x) ? 'rad' : ''}">${esc(x)}</i>`).join('<em>+</em>')}</span>
        ${w ? `<a class="zh-wl" href="#/lang/zh/word/${encodeURIComponent(w.id)}">${esc(w.h)} <span>${esc(w.p)}</span> ${esc(w.m.split(';')[0])}</a><p class="zh-exs1">${esc(w.ex.h)}<small>${esc(w.ex.e)}</small></p>` : ''}</div></div>`; }).join('');
    return `<div class="zh-crumb"><a href="#/lang/zh/radicals">Radicals</a></div>
      <div class="zh-hero"><div class="zh-hero-c">${wslot('lr-' + l.r, l.r, 'anim', 170)}</div><div><span class="eyebrow">Lesson ${l.i + 1} of ${ls.length}</span><h2 class="display">${esc(l.r)} <span class="zh-py2">${esc(l.p)}</span></h2>
        <p class="zh-lead">${esc(l.m)}</p>${l.v.length ? `<p>Position forms: ${l.v.map(v => `<b class="zh-big">${esc(v)}</b>`).join(' ')}</p>` : ''}${k ? `<p class="muted">Kangxi radical ${k.n}, ${k.s} ${k.s === 1 ? 'stroke' : 'strokes'}</p>` : ''}${btn('zhAnim', 'Replay strokes', `data-k="lr-${esc(l.r)}"`, 'btn sm')}</div></div>
      <section class="panel zh-block"><h3>Memory story</h3><p class="zh-story">${esc(l.story)}</p></section>
      <section class="panel zh-block"><h3>Characters built with ${esc(l.r)}</h3><p class="muted">The radical is drawn in green. Tap a character for its strokes and words.</p><div class="zh-exgrid">${ex}</div></section>
      <section class="panel zh-block">${radQuiz(l)}</section>
      <div class="zh-pn">${pv ? `<a class="btn" href="#/lang/zh/lesson/${encodeURIComponent(pv.r)}">${icon('left', 15)}${esc(pv.r)} ${esc(pv.m.split(',')[0])}</a>` : '<span></span>'}${nx ? `<a class="btn" href="#/lang/zh/lesson/${encodeURIComponent(nx.r)}">${esc(nx.r)} ${esc(nx.m.split(',')[0])}${icon('chev', 15)}</a>` : ''}</div>`;
  },

  strokes() {
    const s = D().strokes;
    const tile = x => `<a class="zh-st" href="#/lang/zh/stroke/${x.id}">${strokeSvg(x, 76)}<b>${esc(x.h)}</b><small>${esc(x.p)}  ${esc(x.en)}</small></a>`;
    return `<div class="zh-crumb"><a href="#/lang/zh/radicals">Radicals</a></div>${title('Strokes', 'Every character is built from a small set of strokes, always written in a fixed direction.')}
      <section class="panel zh-block"><h3>The 8 basic strokes</h3><div class="zh-sgrid">${s.filter(x => x.basic).map(tile).join('')}</div></section>
      <section class="panel zh-block"><h3>Compound strokes</h3><p class="muted">Basic strokes joined without lifting the pen.</p><div class="zh-sgrid">${s.filter(x => !x.basic).map(tile).join('')}</div></section>
      <section class="panel zh-block"><h3>Stroke order rules</h3><div class="zh-rules">${D().rules.map((r, i) => `<a class="zh-rule" href="#/lang/zh/rule/${r.id}"><small>${i + 1}</small><div><b>${esc(r.t)}</b><span>${esc(r.zh)}</span><p>${esc(r.d)}</p></div><span class="zh-rex">${r.ex.map(c => `<i>${esc(c)}</i>`).join('')}</span></a>`).join('')}</div></section>`;
  },
  stroke([id]) {
    const x = D().strokes.find(s => s.id === id); if (!x) return '';
    return `<div class="zh-crumb"><a href="#/lang/zh/strokes">Strokes</a></div>
      <div class="zh-hero"><div class="zh-hero-c">${strokeSvg(x, 170, true)}</div><div><span class="eyebrow">${x.basic ? 'Basic stroke' : 'Compound stroke'}</span><h2 class="display">${esc(x.h)} <span class="zh-py2">${esc(x.p)}</span></h2><p class="zh-lead">${esc(x.en)}</p><p>${esc(x.how)}</p>${btn('zhReplay', 'Replay', '', 'btn sm')}</div></div>
      <section class="panel zh-block"><h3>Trace it</h3><p class="muted">Follow the grey stroke with your finger or mouse, in the direction shown.</p><div class="zh-trace" data-d="${esc(x.d)}"><svg viewBox="0 0 100 100"><path d="${esc(x.d)}" class="guide"/><path class="mine" d=""/></svg><span class="zh-trace-msg"></span></div>${btn('zhTraceClear', 'Clear', '', 'btn sm')}</section>
      <section class="panel zh-block"><h3>In characters</h3><div class="zh-wrow">${x.ex.map(c => `<a href="#/lang/zh/char/${encodeURIComponent(c)}" class="zh-wcell">${wslot('sx-' + c, c, 'anim', 120)}<b>${esc(c)}</b></a>`).join('')}</div></section>`;
  },
  rule([id]) {
    const r = D().rules.find(s => s.id === id); if (!r) return '';
    const i = D().rules.indexOf(r); const nx = D().rules[i + 1];
    return `<div class="zh-crumb"><a href="#/lang/zh/strokes">Strokes</a></div>${title(esc(r.t), esc(r.zh) + '. ' + esc(r.d))}
      <section class="panel zh-block"><h3>Watch</h3><div class="zh-wrow">${r.ex.map(c => `<div class="zh-wcell">${wslot('ra-' + c, c, 'anim', 140)}<b>${esc(c)}</b></div>`).join('')}</div></section>
      <section class="panel zh-block"><h3>Practise</h3><p class="muted">Write each one in order. A wrong stroke is shown after one miss.</p><div class="zh-wrow">${r.ex.map(c => `<div class="zh-wcell">${wslot('rp-' + c, c, 'trace', 160)}<b>${esc(c)}</b></div>`).join('')}</div></section>
      ${nx ? `<div class="zh-pn"><span></span><a class="btn" href="#/lang/zh/rule/${nx.id}">${esc(nx.t)}${icon('chev', 15)}</a></div>` : ''}`;
  },
  k214() {
    const by = {}; D().k214.forEach(k => { (by[k.s] = by[k.s] || []).push(k); });
    return `<div class="zh-crumb"><a href="#/lang/zh/radicals">Radicals</a></div>${title('All 214 radicals', 'The Kangxi radicals, grouped by stroke count. Simplified and position forms are shown beside each one.')}
      ${Object.keys(by).map(s => `<section class="zh-kg"><h3>${s} ${+s === 1 ? 'stroke' : 'strokes'}</h3><div class="zh-kgrid">${by[s].map(k => `<a class="zh-k ${X().lessons[k.r] ? 'les' : ''}" href="#/lang/zh/rad/${encodeURIComponent(k.r)}"><small>${k.n}</small><b>${esc(k.r)}</b>${k.v.length ? `<i>${k.v.map(esc).join(' ')}</i>` : ''}<span>${esc(k.m)}</span></a>`).join('')}</div></section>`).join('')}`;
  },
  rad([r]) {
    r = decodeURIComponent(r || ''); const k = X().k214[r]; const l = X().lessons[r];
    if (!k && l) return ZP.lesson([encodeURIComponent(l.r)]);
    if (!k) return '<p class="muted">Not found.</p>';
    const L2 = X().lessons[k.r] || k.v.map(v => X().lessons[v]).find(Boolean);
    return `<div class="zh-crumb"><a href="#/lang/zh/k214">All 214</a></div>
      <div class="zh-hero"><div class="zh-hero-c">${C(k.r) ? wslot('rk-' + k.r, k.r, 'anim', 170) : `<b class="zh-huge">${esc(k.r)}</b>`}</div><div><span class="eyebrow">Kangxi radical ${k.n}</span><h2 class="display">${esc(k.r)}${k.v.map(v => ' ' + esc(v)).join('')}</h2><p class="zh-lead">${esc(k.m)}</p><p class="muted">${k.s} ${k.s === 1 ? 'stroke' : 'strokes'}</p>${L2 ? `<a class="btn sm primary" href="#/lang/zh/lesson/${encodeURIComponent(L2.r)}">Open the lesson</a>` : ''}</div></div>
      <section class="panel zh-block"><h3>HSK characters with it</h3>${k.ex.length ? `<div class="zh-cgrid">${k.ex.map(c => `<a class="zh-cc" href="#/lang/zh/char/${encodeURIComponent(c)}"><b>${esc(c)}</b><small>${esc((C(c) || {}).p || '')}</small></a>`).join('')}</div>` : '<p class="muted">None in HSK 1 to 4.</p>'}</section>`;
  },
  char([c]) {
    c = decodeURIComponent(c || ''); const ci = C(c); if (!ci) return '<p class="muted">Not found.</p>';
    const p = prog(); const k = card(p, 'w', 'c:' + c); const ws = wordsWith(c).slice(0, 8); const rl = X().lessons[ci.r] || X().k214[ci.r];
    return `<div class="zh-crumb"><a href="javascript:history.back()">Back</a></div>
      <div class="zh-hero"><div class="zh-hero-c">${wslot('ch-' + c, c, 'anim', 200)}</div><div><span class="eyebrow">${ci.lv ? 'HSK ' + ci.lv + ' character' : 'Character'}</span><h2 class="display">${hz(c, ci.p, 'xl')}</h2><p class="zh-lead">${esc(ci.d)}</p>
        <p>${ci.n || '?'} strokes  ·  Radical ${rl ? `<a class="zh-big" href="#/lang/zh/${X().lessons[ci.r] ? 'lesson' : 'rad'}/${encodeURIComponent(ci.r)}">${esc(ci.r)}</a>` : `<b class="zh-big">${esc(ci.r)}</b>`}</p>
        ${ci.parts && ci.parts.length ? `<p class="zh-comp">${ci.parts.map(x => `<a class="${x === ci.r ? 'rad' : ''}" href="#/lang/zh/${D().chars[x] ? 'char' : 'rad'}/${encodeURIComponent(x)}">${esc(x)}</a>`).join('<em>+</em>')}</p>` : ''}
        ${ci.hint ? `<p class="muted">${esc(ci.hint)}</p>` : ''}${playBtns(c)} ${btn('zhAnim', 'Replay strokes', `data-k="ch-${esc(c)}"`, 'btn sm')}${k ? ` <span class="zh-st-tag st-${status(k)}">Writing: ${STC[status(k)]}</span>` : ''}</div></div>
      <section class="panel zh-block"><h3>Practise writing</h3><p class="muted">Trace it stroke by stroke. After one miss the next stroke is shown.</p>${wslot('cp-' + c + '-' + (Z.cpn || 0), c, 'trace', 220)}<div>${btn('zhCharAgain', 'Again', '', 'btn sm')}</div></section>
      ${ws.length ? `<section class="panel zh-block"><h3>Words with ${esc(c)}</h3><div class="zh-list">${ws.map(w => `<a class="zh-li" href="#/lang/zh/word/${encodeURIComponent(w.id)}">${hz(w.h, w.p, 'md')}<span>${esc(w.m)}</span><small>HSK ${w.lv}</small></a>`).join('')}</div></section>` : ''}`;
  },
  word([id]) {
    id = decodeURIComponent(id || ''); const w = W(id); if (!w) return '<p class="muted">Not found.</p>';
    const p = prog(); const tr = w.lv === 4 ? ['v', 'w'] : w.lv === 3 ? ['r', 'l'] : w.lv === 2 ? ['l', 'r', 'w'] : ['w'];
    return `<div class="zh-crumb"><a href="javascript:history.back()">Back</a></div>${voiceNote()}
      <section class="panel zh-block zh-wordp"><span class="eyebrow">HSK ${w.lv}</span>${hz(w.h, w.p, 'xl')}<p class="zh-lead">${esc(w.m)}</p>${playBtns(w.h, true)}
        <div class="zh-exbox">${sentence(w.ex.s, w.lv, 'wp-' + w.id)}${tokPop(w.ex.s, 'wp-' + w.id, w.lv)}<small>${esc(w.ex.p)}</small><p>${esc(w.ex.e)}</p><span class="zh-acts">${playBtns(w.ex.h)}${saveBtn(w.ex.h, w.ex.p, w.ex.e, 'HSK ' + w.lv + ', ' + w.h)}</span></div>
        <div class="zh-tags">${tr.map(t => { const k = t === 'w' ? null : card(p, t, w.id); return t === 'w' ? '' : `<span class="zh-st-tag st-${status(k)}">${TRACKS[t]}: ${STC[status(k)]}</span>`; }).join('')}</div></section>
      <section class="panel zh-block"><h3>Characters</h3><div class="zh-breaks">${[...w.h].filter(c => C(c)).map(c => charBreak(c)).join('')}</div></section>`;
  },

  hard() {
    const hs = hardList(); const by = { v: [], r: [], l: [], w: [] }; hs.forEach(h => by[h.track].push(h));
    return `${title('Hard words', 'Every word rated Red, in the track where it was hard. It leaves after two Greens in a row there.')}
      ${hs.length ? `<div class="zh-pn">${btn('zhHard', 'Practise all ' + hs.length, '', 'btn primary')}</div>` : '<p class="muted">Nothing here. Red ratings land here automatically.</p>'}
      ${Object.keys(by).filter(t => by[t].length).map(t => `<section class="panel zh-block"><div class="zh-bh"><h3>${TRACKS[t]}</h3>${btn('zhHard', 'Practise ' + by[t].length, `data-t="${t}"`, 'btn sm')}</div>
        <div class="zh-words">${by[t].map(h => t === 'w' ? `<a class="zh-chip-w" href="#/lang/zh/char/${encodeURIComponent(h.id.slice(2))}"><b>${esc(h.id.slice(2))}</b><small>${h.c.err} misses</small></a>` : wordChip(h.id, t)).join('')}</div></section>`).join('')}`;
  },

  voice() {
    const all = zhVoices(); const cur = zhVoice();
    return `${title('Voice', 'Each device has its own Chinese voices. Pick the one that sounds best here; the choice stays on this device.')}
      ${all.length ? `<div class="zh-list">${all.map(v => `<div class="zh-li ${cur && v.voiceURI === cur.voiceURI ? 'on' : ''}"><b>${esc(v.name)}</b><span>${esc(v.lang)}${v.localService ? '' : ', online'}</span>${btn('zhVoiceTry', 'Listen', `data-u="${esc(v.voiceURI)}"`, 'btn sm')}${cur && v.voiceURI === cur.voiceURI ? '<span class="zh-pill">In use</span>' : btn('zhVoiceUse', 'Use', `data-u="${esc(v.voiceURI)}"`, 'btn sm primary')}</div>`).join('')}</div>` : '<p class="muted">No Chinese voice on this device yet.</p>'}
      <section class="panel zh-block"><h3>Better voices on the Mac</h3><p class="zh-story">System Settings, Accessibility, Spoken Content, System voice, Manage Voices. Under Chinese (China), download Tingting (Premium) or Yu-shu (Premium), then come back here and choose it. Safari shows these voices; Chrome sometimes shows only the basic ones.</p></section>`;
  },

  saved() {
    const p = prog(); const list = p.saved.slice().sort((a, b) => (b.at || 0) - (a.at || 0));
    return `${title('Saved sentences', 'Sentences you bookmarked in examples, stories and dialogues. Tap the bookmark on any line to add it here.')}
      ${list.length ? `<div class="zh-list">${list.map(x => `<div class="zh-saved"><div><p class="zh-blank">${esc(x.h)}</p><small>${esc(x.p)}</small><p>${esc(x.e)}</p>${x.f ? `<span class="muted">${esc(x.f)}</span>` : ''}</div><span class="zh-acts">${playBtns(x.h)}${saveBtn(x.h, x.p, x.e, x.f)}</span></div>`).join('')}</div>` : '<p class="muted">Nothing saved yet.</p>'}`;
  },

  progress() { return progressPage(); },
  // 小云练习, Practice with Xiao Yun (since 1.3): topics from our conversation practice, then Similar words
  practice() {
    const m = mine(); if (!m) return `<div class="lx-wait">${icon('learning', 22)}<span>Opening your practice words</span></div>`;
    if (m.__error) return `<p class="muted">Your practice words could not be opened on this device. Check your connection, then reopen.</p>`;
    const n = t => t.phrase.length + t.hard.length + t.mistake.length;
    const cnt = t => [[t.phrase.length, 'phrase', 'phrases'], [t.hard.length, 'hard word', 'hard words'], [t.mistake.length, 'mistake', 'mistakes']].filter(x => x[0]).map(x => `${x[0]} ${x[0] === 1 ? x[1] : x[2]}`).join(', ') || 'Nothing yet';
    const pairs = m.similar.length;
    return `${xyHead('Topics from our practice. Each one keeps its phrases, hard words and mistakes, so we can bring them back the next time we talk about it.')}
      <div class="zh-exs">${m.topics.map(t => `<a class="zh-ex big link zh-topic" href="#/lang/zh/topic/${t.id}">${hz(t.zh, t.p, 'md')}<b>${esc(t.name)}</b><small>${cnt(t)}</small>${icon('chev', 16)}</a>`).join('')}
        <a class="zh-ex big link zh-topic alike" href="#/lang/zh/similar">${hz('近音词', 'jìnyīn cí', 'md')}<b>Similar words</b><small>${pairs} ${pairs === 1 ? 'pair' : 'pairs'} that sound alike</small>${icon('chev', 16)}</a></div>`;
  },

  topic(parts) {
    const m = mine(); if (!m || m.__error) return ZP.practice();
    const t = m.topics.find(x => x.id === parts[0]); if (!t) return ZP.practice();
    const all = [...t.hard, ...t.mistake, ...t.phrase];
    const sec = (name, list, empty) => `<section class="panel zh-block"><div class="zh-bh"><h3>${name}</h3><span class="zh-pill soft">${list.length}</span></div>
      ${list.length ? `<div class="zh-list">${list.map(mineRow).join('')}</div>` : `<p class="muted">${empty}</p>`}</section>`;
    return `<div class="zh-crumb"><a href="#/lang/zh/practice">${esc(PRACTICE.zh)} ${esc(PRACTICE.p)}</a></div>
      <div class="zh-hero"><div class="zh-hero-c">${hz(t.zh, t.p, 'xl')}</div><div><span class="eyebrow">${esc(PRACTICE.en)}</span><h2 class="display">${esc(t.name)}</h2>
        ${all.length ? btn('zhMine', 'Practise ' + all.length, `data-topic="${t.id}"`, 'btn primary') : ''}</div></div>
      ${sec('Hard words', t.hard, 'Words that are hard for you in our talks about this topic come here.')}
      ${sec('Mistakes', t.mistake, 'Sentences you said wrongly come here, written the right way.')}
      ${sec('Phrases', t.phrase, 'Phrases for this topic come here as we practise them.')}`;
  },

  similar() {
    const m = mine(); if (!m || m.__error) return ZP.practice();
    return `<div class="zh-crumb"><a href="#/lang/zh/practice">${esc(PRACTICE.zh)} ${esc(PRACTICE.p)}</a></div>
      ${title('Similar words', 'Words that sound alike. Listen to the tones, then test your ear.')}
      ${m.similar.length ? `<div class="zh-pn">${btn('zhAlike', 'Test my ear', '', 'btn primary')}</div>` : ''}
      ${m.similar.map(g => `<section class="panel zh-block"><div class="zh-alike">${g.words.map(w => `<div class="zh-alw">${hz(w.h, w.p, 'xl')}<p class="zh-lead">${esc(w.m)}</p>${w.n ? `<small>${esc(w.n)}</small>` : ''}${playBtns(w.h, true)}${w.lv ? `<span class="eyebrow">HSK ${w.lv}</span>` : ''}</div>`).join('')}</div></section>`).join('') || '<p class="muted">No pairs yet.</p>'}`;
  },
};

const xyHead = sub => `<div class="zh-title"><span class="eyebrow">${esc(PRACTICE.en)}</span>${hz(PRACTICE.zh, PRACTICE.p, 'lg')}${sub ? `<p class="muted">${sub}</p>` : ''}</div>`;
const mineRow = w => `<div class="zh-li zh-mrow">${hz(w.h, w.p, 'md')}<span>${esc(w.m)}${w.n ? `<small class="zh-note">${esc(w.n)}</small>` : ''}</span>${w.lv ? `<small>HSK ${w.lv}</small>` : ''}${playBtns(w.h)}</div>`;
function wordChip(id, t) { const w = W(id); if (!w) return ''; const k = card(prog(), t, id); return `<a class="zh-chip-w st-${status(k)}" href="#/lang/zh/word/${encodeURIComponent(id)}"><b>${esc(w.h)}</b><small>${esc(w.p)}</small></a>`; }
function charBreak(c) {
  const ci = C(c);
  return `<a class="zh-break" href="#/lang/zh/char/${encodeURIComponent(c)}">${wslot('br-' + c, c, 'still', 92)}<div><b class="zh-big">${esc(c)}</b> <span class="zh-py2">${esc(ci.p)}</span><small>${esc((ci.d || '').split(';')[0])}</small>
    <span class="zh-comp">${(ci.parts || []).map(x => `<i class="${x === ci.r ? 'rad' : ''}">${esc(x)}</i>`).join('<em>+</em>')}</span><small>Radical ${esc(ci.r)}  ·  ${ci.n || '?'} strokes</small></div></a>`;
}
function levelChips(section, lv) {
  return `<div class="lx-chips zh-lvs">${levelsFor(section).map(x => x.st === 'locked' ? `<span class="lx-chip locked" title="Locked">${icon('lock', 13)}${x.name}</span>`
    : `<button class="lx-chip ${x.lv === lv ? 'on' : ''}" data-act="zhLv" data-sec="${section}" data-lv="${x.lv}">${x.name}${x.st === 'main' ? '<i class="zh-dot"></i>' : x.st === 'optional' ? ' <small>optional</small>' : ''}</button>`).join('')}</div>`;
}
function trackPage(section, t) {
  const lv = pickLevel(section); const p = prog(); const due = dueList(t).length; const st = state(section, lv);
  const texts = Object.values(X().texts).filter(x => x.lv === lv && (t === 'r' || x.kind === 'dialog' || x.lines.length <= 8));
  const doneTxt = new Set(p.ex.filter(e => e.kind === (t === 'r' ? 'story' : 'dialog')).map(e => e.text));
  const pool = X().byLv[lv]; const seen = pool.filter(w => card(p, t, w.id)).length;
  const ex = t === 'r' ? [
      ['zhRound', 'Reading recall round', 'Exactly 10 words. See the characters, recall the sound and meaning, reveal, rate.', `data-t="r" data-lv="${lv}"`],
      ['zhBlank', 'Fill in the blank', '10 sentences from the level with one word missing.', `data-lv="${lv}"`],
      ['zhOrder', 'Sentence ordering', '10 sentences in pieces. Put the words in the right order.', `data-lv="${lv}"`]]
    : [['zhRound', 'Listening recall round', 'Exactly 10 words, sound only. Name the word and its meaning, reveal, rate.', `data-t="l" data-lv="${lv}"`],
      ['zhDict', 'Dictation', '10 words. Hear it, then type the pinyin with tones.', `data-lv="${lv}" data-mode="type"`],
      ['zhDict', 'Dictation with characters', '10 words. Hear it, then choose the characters.', `data-lv="${lv}" data-mode="chars"`],
      ['zhTone', 'Tone training', '10 words. Hear them and pick the tone of each syllable.', `data-lv="${lv}"`]];
  const voiceLink = t === 'l' ? `<a class="zh-ex link" href="#/lang/zh/voice"><b>Voice</b><small>${esc((zhVoice() || {}).name || 'No Chinese voice yet')}. Choose a better voice for this device.</small>${icon('chev', 18)}</a>` : '';
  return `${voiceNote()}${title(section === 'reading' ? 'Reading' : 'Listening', section === 'reading' ? 'HSK 3 is the main focus. HSK 2 reading is already strong, so it is optional practice.' : 'HSK 2 is the main focus. HSK 3 listening is open for extra practice.')}${levelChips(section, lv)}
    ${st === 'optional' ? '<p class="zh-msg">Optional practice level.</p>' : ''}
    <div class="zh-exs">${ex.map(([a, n, s, at]) => `<div class="zh-ex big"><b>${n}</b><small>${s}</small>${btn(a, 'Start', at, 'btn sm primary')}</div>`).join('')}
      <div class="zh-ex big"><b>${TRACKS[t]} flashcards</b><small>${due ? due + ' due today across all levels' : 'Nothing due today'}</small>${due ? btn('zhDue', 'Start', `data-t="${t}"`, 'btn sm') : ''}</div>${voiceLink}</div>
    <section class="panel zh-block"><div class="zh-bh"><h3>${t === 'r' ? 'Stories and dialogues' : 'Dialogue listening'}</h3><span class="zh-pill soft">${seen} of ${pool.length} ${lvName(lv)} words started</span></div>
      <p class="muted">${t === 'r' ? 'Tap any word for its pinyin and meaning. Listen to the whole text or line by line, then answer the questions.' : 'Played line by line with the text hidden. Answer the questions, then the text is revealed.'}</p>
      <div class="zh-list">${texts.map(x => `<button class="zh-li" data-act="zhText" data-id="${x.id}" data-mode="${t === 'r' ? 'read' : 'listen'}"><b class="zh-big2">${esc(x.t)}</b><span>${esc(x.te)}</span><small>${x.kind === 'dialog' ? 'Dialogue' : 'Story'}  ·  ${x.lines.length} lines${doneTxt.has(x.id) ? '  ·  done' : ''}</small></button>`).join('')}</div></section>`;
}
function writingPool(lv) {
  const p = prog();
  if (lv === 4) { const ids = Object.values(p.intro).filter(x => x && x.done).flatMap(x => x.ids); const s = []; ids.forEach(id => [...W(id).h].forEach(c => { if (C(c) && /[\u4e00-\u9fff]/.test(c) && !s.includes(c)) s.push(c); })); return s; }
  if (lv === 2) return X().charsLv[2];
  return X().charsLv[1];
}
export const weekKey = (d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return 'w' + dkey(x); };
function weekWords() {
  const p = prog(); const m = new Date(); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); const from = dkey(m);
  return Object.entries(p.intro).filter(([d, x]) => d >= from && x && x.done).sort().flatMap(([, x]) => x.ids);
}

// radical lesson quiz: four questions, options shuffled once
function radQuiz(l) {
  Z.rq = Z.rq || {};
  if (!Z.rq[l.r]) {
    const ls = D().lessons.filter(x => x.r !== l.r); const others = shuffle(ls);
    const qs = [];
    { const q = mcq(l.m, others.slice(0, 3).map(x => x.m)); qs.push({ q: `What does ${l.r} mean?`, ...q }); }
    if (l.ex.length) { const right = l.ex[0]; const wrong = shuffle(Object.keys(D().chars).filter(c => C(c).lv && !(C(c).parts || []).includes(l.r) && C(c).r !== l.r && !l.v.includes(C(c).r))).slice(0, 3); const q = mcq(right, wrong); qs.push({ q: `Which character contains ${l.r}?`, ...q }); }
    if (l.ex.length > 1) { const c = l.ex[1]; const q = mcq(l.r, others.slice(3, 6).map(x => x.r)); qs.push({ q: `Which radical is in ${c}?`, ...q }); }
    if (l.ex.length > 2) { const c = l.ex[2]; const w = C(c).w && W(C(c).w); const q = mcq(c, shuffle(l.ex.filter(x => x !== c)).slice(0, 3)); qs.push({ q: `Which character is ${C(c).p}, ${(C(c).d || '').split(/[;,]/)[0]}?`, ...q }); }
    Z.rq[l.r] = { qs, ans: [] };
  }
  const R = Z.rq[l.r]; const done = R.ans.length === R.qs.length; const ok = R.ans.filter((a, i) => a === R.qs[i].a).length;
  return `<div class="zh-bh"><h3>Quiz</h3>${done ? `<span class="zh-pill">${ok} of ${R.qs.length}</span>` : ''}</div>${R.qs.map((q, qi) => { const a = R.ans[qi]; return `<div class="zh-q"><b>${qi + 1}. ${esc(q.q)}</b><div class="zh-opts ${/^[\u2E80-\u9fff]+$/.test(q.opts[0]) ? 'hz' : ''}">${q.opts.map((o, oi) => `<button class="${a === undefined ? '' : oi === q.a ? 'ok' : oi === a ? 'bad' : ''}" data-act="zhRQ" data-r="${esc(l.r)}" data-q="${qi}" data-o="${oi}" ${a !== undefined || qi !== R.ans.length ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div></div>`; }).join('')}
    ${done ? `<div class="zh-pn">${btn('zhRQAgain', 'Try again', `data-r="${esc(l.r)}"`, 'btn sm')}</div>` : ''}`;
}

// strokes drawn as animated paths
function strokeSvg(x, size, big) {
  return `<svg class="zh-svg-st ${big ? 'big' : ''}" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><rect x="2" y="2" width="96" height="96" rx="10" class="box"/><path d="M50 4V96M4 50H96" class="grid"/><path d="${esc(x.d)}" class="ghost"/><path d="${esc(x.d)}" class="ink" pathLength="100"/><circle class="start" r="4.5" cx="${x.d.split(/[ML ]/).filter(Boolean)[0]}" cy="${x.d.split(/[ML ]/).filter(Boolean)[1]}"/></svg>`;
}

// RUNS
const rateBar = (sug) => `<div class="zh-rate">${[['r', 'Red', 'Wrong'], ['y', 'Yellow', 'Partly'], ['g', 'Green', 'Right']].map(([g, n, s]) => `<button class="g-${g} ${sug === g ? 'sug' : ''}" data-act="zhRate" data-g="${g}"><b>${n}</b><small>${s}</small><kbd>${{ r: 1, y: 2, g: 3 }[g]}</kbd></button>`).join('')}</div>`;
const runHead = (t, i, n, sub) => `<div class="zh-runh"><button class="iconbtn" data-act="zhQuit" aria-label="Close">${icon('x', 18)}</button><div><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</div><span class="zh-count">${Math.min(i + 1, n)} of ${n}</span></div><div class="zh-bar"><i style="width:${Math.round(i / n * 100)}%"></i></div>`;

const RUN = {
  // practice words: the meaning first, say it in Chinese, then reveal; Again puts it back at the end of the round
  mine() {
    const r = Z.run;
    if (r.i >= r.items.length) return `${runHead(r.title, r.items.length - 1, r.items.length)}<div class="zh-face"><h3 class="display">Round done</h3><p class="muted">${r.first} of ${r.n} right the first time.</p><div class="zh-pn">${btn('zhQuit', 'Done', '', 'btn primary')}</div></div>`;
    const w = r.items[r.i];
    const front = `<div class="zh-front"><span class="eyebrow">Say it in Chinese</span><p class="zh-lead big">${esc(w.m)}</p></div>`;
    const back = `<div class="zh-back">${hz(w.h, w.p, w.h.length > 4 ? 'lg' : 'xxl')}<p class="zh-lead">${esc(w.m)}</p>${w.n ? `<p class="muted">${esc(w.n)}</p>` : ''}${playBtns(w.h, true)}</div>`;
    return runHead(r.title, r.i, r.items.length, esc(PRACTICE.en)) + voiceNote() + `<div class="zh-face">${r.show ? back : front}${r.show
      ? `<div class="zh-pn">${btn('zhMineRate', 'Again later', 'data-ok="0"', 'btn')}${btn('zhMineRate', 'I knew it', 'data-ok="1"', 'btn primary')}</div>`
      : `<div class="zh-pn">${btn('zhMineShow', 'Reveal', '', 'btn primary')}</div>`}</div>`;
  },
  // similar words: hear one, pick which it was
  alike() {
    const r = Z.run;
    if (r.i >= r.items.length) return `${runHead('Test my ear', r.items.length - 1, r.items.length)}<div class="zh-face"><h3 class="display">${r.ok} of ${r.items.length} right</h3><p class="muted">Listen to the pairs again any time on Similar words.</p><div class="zh-pn">${btn('zhQuit', 'Done', '', 'btn primary')}</div></div>`;
    const q = r.items[r.i];
    return runHead('Test my ear', r.i, r.items.length, 'Which word did you hear?') + voiceNote() + `<div class="zh-face"><div class="zh-listen">${btn('zhSay', icon('sound', 34), `data-t="${esc(q.w.h)}" aria-label="Play"`, 'zh-bigplay')}${btn('zhSay', 'Slow', `data-t="${esc(q.w.h)}" data-slow="1"`, 'btn sm')}</div>
      <div class="zh-alike">${q.opts.map((o, k) => `<button class="zh-alw opt ${q.got == null ? '' : o === q.w ? 'right' : q.got === k ? 'wrong' : ''}" data-act="zhAlikePick" data-k="${k}" ${q.got == null ? '' : 'disabled'}>${hz(o.h, o.p, 'lg')}${q.got == null ? '' : `<small>${esc(o.m)}</small>`}</button>`).join('')}</div>
      ${q.got == null ? '' : `<div class="zh-pn">${btn('zhAlikeNext', 'Next', '', 'btn primary')}</div>`}</div>`;
  },
  cards() {
    const r = Z.run; if (r.i >= r.items.length) return summary();
    const it = r.items[r.i]; const t = it.t; const w = t === 'w' ? null : W(it.id); const c = t === 'w' ? it.id.slice(2) : null; const ci = c && C(c);
    const uniq = new Set(r.items.map(x => x.t + x.id)).size; const pos = new Set(r.items.slice(0, r.i).map(x => x.t + x.id)).size;
    let face = '';
    if (t === 'w') {
      const rec = wrGet(r.wkey);
      face = `<div class="zh-face"><span class="eyebrow">Write it from memory</span><p class="zh-lead">${esc(ci.d.split(';')[0])}</p><p class="zh-py2 big">${esc(ci.p)}</p>${playBtns(c)}
        ${ci.w && W(ci.w) && W(ci.w).h !== c ? `<p class="muted">As in ${esc(W(ci.w).h.replace(c, '＿'))} ${esc(W(ci.w).p)}, ${esc(W(ci.w).m.split(';')[0])}</p>` : ''}
        <div class="zh-pad">${wslot(r.wkey, c, r.show ? 'anim' : 'test', Math.min(300, innerWidth - 80))}</div>
        ${r.show ? `<p class="zh-result">${r.miss === 99 ? 'You looked at the answer: this one is Red.' : r.miss === 0 ? 'No stroke mistakes.' : `${r.miss} stroke ${r.miss === 1 ? 'mistake' : 'mistakes'}.`}</p>${rateBar(r.sug)}` : `<div class="zh-pn">${btn('zhWReveal', 'Show me', '', 'btn')}</div>`}</div>`;
    } else {
      const front = t === 'l' ? `<div class="zh-listen">${btn('zhSay', icon('sound', 34), `data-t="${esc(w.h)}" aria-label="Play"`, 'zh-bigplay')}${btn('zhSay', 'Slow', `data-t="${esc(w.h)}" data-slow="1"`, 'btn sm')}<p class="muted">Which word is it, and what does it mean?</p></div>`
        : `<div class="zh-front">${hz(w.h, '', 'xxl')}<p class="muted">Say it and its meaning, then reveal.</p></div>`;
      const back = `<div class="zh-back">${hz(w.h, w.p, 'xxl')}<p class="zh-lead">${esc(w.m)}</p>${playBtns(w.h, true)}
        <div class="zh-exbox">${sentence(w.ex.s, w.lv, 'rc-' + w.id)}${tokPop(w.ex.s, 'rc-' + w.id, w.lv)}<small>${esc(w.ex.p)}</small><p>${esc(w.ex.e)}</p><span class="zh-acts">${playBtns(w.ex.h)}${saveBtn(w.ex.h, w.ex.p, w.ex.e, 'HSK ' + w.lv + ', ' + w.h)}</span></div>
        ${t === 'v' ? `<div class="zh-breaks">${[...w.h].filter(x => C(x)).map(x => charBreak(x)).join('')}</div>` : ''}</div>`;
      face = `<div class="zh-face">${r.show ? back : front}${r.show ? rateBar() : `<div class="zh-pn">${btn('zhShow', 'Reveal', '', 'btn primary')}<span class="muted">Space</span></div>`}</div>`;
    }
    return runHead(r.title, pos, uniq, `${TRACKS[t]} track${w ? '  ·  HSK ' + w.lv : ''}`) + voiceNote() + face;
  },

  newwords() {
    const r = Z.run; if (r.i >= r.items.length) return `${runHead('Five new HSK 4 words', r.items.length - 1, r.items.length)}<div class="zh-face"><h3 class="display">All five learned</h3><p class="muted">They join your vocabulary flashcards from tomorrow. Recall them every day they come up.</p><div class="zh-pn">${btn('zhNewDone', 'Done', '', 'btn primary')}</div></div>`;
    const w = W(r.items[r.i]);
    return `${runHead('Five new HSK 4 words', r.i, r.items.length)}${voiceNote()}<div class="zh-face left">${hz(w.h, w.p, 'xxl')}<p class="zh-lead">${esc(w.m)}</p>${playBtns(w.h, true)}
      <div class="zh-exbox">${sentence(w.ex.s, 4, 'nw-' + w.id)}${tokPop(w.ex.s, 'nw-' + w.id, 4)}<small>${esc(w.ex.p)}</small><p>${esc(w.ex.e)}</p><span class="zh-acts">${playBtns(w.ex.h)}${saveBtn(w.ex.h, w.ex.p, w.ex.e, 'HSK ' + w.lv + ', ' + w.h)}</span></div>
      <h3>Each character</h3><div class="zh-breaks">${[...w.h].filter(x => C(x)).map(x => `<div class="zh-break">${wslot('nwa-' + x, x, 'anim', 120)}<div><b class="zh-big">${esc(x)}</b> <span class="zh-py2">${esc(C(x).p)}</span><small>${esc((C(x).d || '').split(';')[0])}</small><span class="zh-comp">${(C(x).parts || []).map(q => `<i class="${q === C(x).r ? 'rad' : ''}">${esc(q)}</i>`).join('<em>+</em>')}</span><small>Radical ${esc(C(x).r)}  ·  ${C(x).n || '?'} strokes</small></div></div>`).join('')}</div>
      <div class="zh-pn"><span></span>${btn('zhNext', r.i === r.items.length - 1 ? 'Finish' : 'Next word', '', 'btn primary')}</div></div>`;
  },

  mc() {
    const r = Z.run; if (r.i >= r.items.length) return summary();
    const q = r.items[r.i]; const w = W(q.id); const a = q.picked;
    let prompt = '';
    if (q.kind === 'blank') prompt = `<div class="zh-front left"><p class="zh-blank">${esc(q.prompt)}</p><p class="muted">${esc(q.en)}</p></div>`;
    else if (q.kind === 'dictc') prompt = `<div class="zh-listen">${btn('zhSay', icon('sound', 34), `data-t="${esc(w.h)}"`, 'zh-bigplay')}${btn('zhSay', 'Slow', `data-t="${esc(w.h)}" data-slow="1"`, 'btn sm')}<p class="muted">Choose the characters you hear.</p></div>`;
    else if (q.kind === 'quiz') prompt = `<div class="zh-front">${hz(w.h, a !== undefined ? w.p : '', 'xxl')}<p class="muted">What does it mean?</p></div>`;
    else if (q.kind === 'tq') prompt = `<div class="zh-front left"><b class="zh-big2">${esc(q.q)}</b>${q.qe ? `<p class="muted">${esc(q.qe)}</p>` : ''}</div>`;
    const big = q.kind === 'dictc' || q.kind === 'blank';
    return `${runHead(r.title, r.i, r.items.length, r.sub)}<div class="zh-face">${prompt}<div class="zh-opts ${big ? 'hz' : ''}">${q.opts.map((o, oi) => `<button class="${a === undefined ? '' : oi === q.a ? 'ok' : oi === a ? 'bad' : ''}" data-act="zhPick" data-o="${oi}" ${a !== undefined ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
      ${a !== undefined ? `${w && q.kind !== 'tq' ? `<div class="zh-back small">${hz(w.h, w.p, 'lg')}<span>${esc(w.m)}</span>${playBtns(w.h)}</div>` : ''}<div class="zh-pn"><span>${a === q.a ? '<b class="ok-t">Right</b>' : '<b class="bad-t">Not quite</b>'}</span>${btn('zhNext', 'Next', '', 'btn primary')}</div>` : ''}</div>`;
  },

  order() {
    const r = Z.run; if (r.i >= r.items.length) return summary();
    const q = r.items[r.i]; const done = q.checked !== undefined;
    return `${runHead(r.title, r.i, r.items.length, r.sub)}<div class="zh-face left"><p class="muted">${esc(q.en)}</p>
      <div class="zh-built">${q.picked.length ? q.picked.map((m, k) => `<button class="zh-tok-b" data-act="zhUnpick" data-k="${k}" ${done ? 'disabled' : ''}>${esc(q.mix[m].t)}</button>`).join('') : '<span class="muted">Tap the words below in order</span>'}${q.end ? `<span class="zh-pu">${q.end}</span>` : ''}</div>
      <div class="zh-pool">${q.mix.map((m, k) => q.picked.includes(k) ? `<span class="zh-tok-b ghost">${esc(m.t)}</span>` : `<button class="zh-tok-b" data-act="zhPickTok" data-k="${k}">${esc(m.t)}</button>`).join('')}</div>
      ${done ? `<div class="zh-back small"><span>${q.checked ? '<b class="ok-t">Right</b>' : '<b class="bad-t">The right order</b>'}</span><p class="zh-blank">${esc(q.toks.join('') + q.end)}</p><small>${esc(W(q.id).ex.p)}</small></div><div class="zh-pn"><span></span>${btn('zhNext', 'Next', '', 'btn primary')}</div>`
        : `<div class="zh-pn">${btn('zhOrderClear', 'Clear', '', 'btn')}${btn('zhOrderCheck', 'Check', q.picked.length === q.mix.length ? '' : 'disabled', 'btn primary')}</div>`}</div>`;
  },

  dict() {
    const r = Z.run; if (r.i >= r.items.length) return summary();
    const q = r.items[r.i]; const w = W(q.id); const done = q.ok !== undefined;
    return `${runHead(r.title, r.i, r.items.length, r.sub)}${voiceNote()}<div class="zh-face"><div class="zh-listen">${btn('zhSay', icon('sound', 34), `data-t="${esc(w.h)}"`, 'zh-bigplay')}${btn('zhSay', 'Slow', `data-t="${esc(w.h)}" data-slow="1"`, 'btn sm')}</div>
      <input class="field zh-input" data-k="zh-dict" data-enter="zhDictCheck" placeholder="Pinyin, like nihao, ni3hao3 or nǐhǎo" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(q.typed)}" ${done ? 'disabled' : ''}>
      ${done ? `<div class="zh-back small">${hz(w.h, w.p, 'lg')}<span>${esc(w.m)}</span><p>${q.ok ? `<b class="ok-t">Right</b>${q.tone === 'right' ? ', tones too' : q.tone === 'off' ? `. Tones as written: ${esc(w.p)}` : ''}` : '<b class="bad-t">Not quite</b>'}</p></div><div class="zh-pn"><span></span>${btn('zhNext', 'Next', '', 'btn primary')}</div>`
        : `<div class="zh-pn"><span class="muted">Tones are optional</span>${btn('zhDictCheck', 'Check', '', 'btn primary')}</div>`}</div>`;
  },

  tone() {
    const r = Z.run; if (r.i >= r.items.length) return summary();
    const q = r.items[r.i]; const w = W(q.id); const done = q.ok !== undefined;
    return `${runHead(r.title, r.i, r.items.length, r.sub)}${voiceNote()}<div class="zh-face"><div class="zh-listen">${btn('zhSay', icon('sound', 34), `data-t="${esc(w.h)}"`, 'zh-bigplay')}${btn('zhSay', 'Slow', `data-t="${esc(w.h)}" data-slow="1"`, 'btn sm')}<p class="muted">${q.want.length} ${q.want.length === 1 ? 'syllable' : 'syllables'}: pick the tone of each.</p></div>
      <div class="zh-tones">${q.want.map((tw, si) => `<div><small>Syllable ${si + 1}</small><div class="zh-tbtn">${[1, 2, 3, 4, 5].map(n => `<button class="${q.got[si] === n ? 'on' : ''} ${done ? (n === tw ? 'ok' : q.got[si] === n ? 'bad' : '') : ''}" data-act="zhToneSet" data-s="${si}" data-n="${n}" ${done ? 'disabled' : ''}>${['', 'mā  first', 'má  second', 'mǎ  third', 'mà  fourth', 'ma  neutral'][n]}</button>`).join('')}</div></div>`).join('')}</div>
      ${done ? `<div class="zh-back small">${hz(w.h, w.p, 'lg')}<span>${esc(w.m)}</span><p>${q.ok ? '<b class="ok-t">Right</b>' : '<b class="bad-t">Not quite</b>'}</p></div><div class="zh-pn"><span></span>${btn('zhNext', 'Next', '', 'btn primary')}</div>`
        : `<div class="zh-pn"><span></span>${btn('zhToneCheck', 'Check', q.got.every(Boolean) ? '' : 'disabled', 'btn primary')}</div>`}</div>`;
  },

  text() {
    const r = Z.run; const x = X().texts[r.id]; const listen = r.mode === 'listen';
    // while the questions are open the English stays hidden; it comes back once every question is answered
    const quiz = r.phase === 'q' && !r.qs.every(q => q.picked !== undefined);
    const lines = x.lines.map((l, i) => `<div class="zh-line ${listen && r.phase === 'play' && i === r.li ? 'now' : ''}">${l.s ? `<b class="zh-spk">${esc(l.s)}</b>` : ''}<div>${sentence(l.seg, x.lv, 'tx-' + i)}${tokPop(l.seg, 'tx-' + i, x.lv)}${r.en[i] && !quiz ? `<small>${esc(l.p)}</small><p>${esc(l.e)}</p>` : ''}</div><span class="zh-lb">${btn('zhSay', icon('sound', 15), `data-t="${esc(l.h)}" aria-label="Play line"`, 'zh-pb')}${quiz ? '' : btn('zhEn', 'EN', `data-i="${i}" aria-label="Show translation"`, 'zh-pb t')}${saveBtn(l.h, l.p, l.e, 'HSK ' + x.lv + ', ' + (x.te || x.t))}</span></div>`).join('');
    let body = '';
    if (listen && r.phase === 'play') body = `<div class="zh-face"><p class="muted">Line ${r.li + 1} of ${x.lines.length}. The text stays hidden.</p><div class="zh-listen">${btn('zhLine', icon('sound', 34), 'data-d="0"', 'zh-bigplay')}${btn('zhLine', 'Slow', 'data-d="0" data-slow="1"', 'btn sm')}</div>
      <div class="zh-pn">${btn('zhLine', 'Back', 'data-d="-1"', 'btn')}${btn('zhLine', r.li === x.lines.length - 1 ? 'To the questions' : 'Next line', 'data-d="1"', 'btn primary')}</div></div>`;
    else if (r.phase === 'q') {
      const qs = r.qs; const all = qs.every(q => q.picked !== undefined);
      body = `<section class="panel zh-block"><h3>Questions</h3>${qs.map((q, qi) => `<div class="zh-q"><b>${qi + 1}. ${esc(q.qh)}</b>${q.picked !== undefined && q.qe ? `<small class="muted">${esc(q.qe)}</small>` : ''}<div class="zh-opts">${q.opts.map((o, oi) => `<button class="${q.picked === undefined ? '' : oi === q.a ? 'ok' : oi === q.picked ? 'bad' : ''}" data-act="zhTQ" data-q="${qi}" data-o="${oi}" ${q.picked !== undefined ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div></div>`).join('')}
        ${all ? `<div class="zh-pn"><span>${qs.filter(q => q.picked === q.a).length} of ${qs.length} right</span>${btn('zhTextDone', listen ? 'Show the text' : 'Finish', '', 'btn primary')}</div>` : ''}</section>`;
      if (!listen) body = `<section class="panel zh-block zh-text">${lines}</section>` + body;
    } else if (r.phase === 'read' || r.phase === 'done') {
      body = `<section class="panel zh-block zh-text"><div class="zh-pn">${btn('zhSay', icon('sound', 16) + 'Play all', `data-t="${esc(x.lines.map(l => l.h).join(''))}"`, 'btn sm')}${btn('zhSay', 'Slow', `data-t="${esc(x.lines.map(l => l.h).join(''))}" data-slow="1"`, 'btn sm')}</div>${lines}</section>
        ${r.phase === 'read' ? `<div class="zh-pn"><span class="muted">Tap any word for its pinyin and meaning.</span>${btn('zhToQ', 'To the questions', '', 'btn primary')}</div>` : `<div class="zh-pn"><span>${r.score} of ${r.qs.length} right</span>${btn('zhQuit', 'Done', '', 'btn primary')}</div>`}`;
    }
    return `${runHead(x.t + '  ' + x.te, r.phase === 'q' || r.phase === 'done' ? 1 : 0, 2, (listen ? 'Dialogue listening' : x.kind === 'dialog' ? 'Dialogue reading' : 'Story reading') + '  ·  HSK ' + x.lv)}${voiceNote()}${body}`;
  },

  wlesson() {
    const r = Z.run;
    if (r.i >= r.chars.length) return `${runHead('Writing lesson', r.chars.length - 1, r.chars.length)}<div class="zh-face"><h3 class="display">${r.chars.map(esc).join(' ')}</h3><p class="muted">Press Finished to add these characters to your writing track. From tomorrow they come back as writing flashcards: meaning, pinyin and sound only, and you write them from memory.</p><div class="zh-pn">${btn('zhQuit', 'Not now', '', 'btn')}${btn('zhWFinish', 'Finished', '', 'btn primary')}</div></div>`;
    const c = r.chars[r.i]; const ci = C(c); const tracing = r.phase === 'trace';
    return `${runHead('Writing lesson', r.i, r.chars.length, lvName(r.lv))}<div class="zh-face left"><div class="zh-hero">
        <div class="zh-hero-c">${tracing ? wslot(r.tkey, c, 'trace', Math.min(280, innerWidth - 80)) : `<div class="zh-forms"><figure>${wslot('wl-a-' + c, c, 'anim', fsz())}<figcaption>Handwritten</figcaption></figure><figure><span class="zh-print" style="width:${fsz()}px;height:${fsz()}px;font-size:${Math.round(fsz() * .75)}px">${esc(c)}</span><figcaption>Printed</figcaption></figure></div>`}</div>
        <div>${hz(c, ci.p, 'xl')}<p class="zh-lead">${esc(ci.d.split(';')[0])}</p><p>${ci.n || '?'} strokes  ·  Radical <b class="zh-big">${esc(ci.r)}</b></p>
          <p class="zh-comp">${(ci.parts || []).map(x => `<i class="${x === ci.r ? 'rad' : ''}">${esc(x)}</i>`).join('<em>+</em>')}</p>${playBtns(c)}
          ${ci.w && W(ci.w) ? `<p class="muted">${esc(W(ci.w).h)} ${esc(W(ci.w).p)}, ${esc(W(ci.w).m.split(';')[0])}</p>` : ''}</div></div>
      ${tracing ? `<p class="muted">${r.traced ? 'Well done.' : 'Trace each stroke in order. After one miss the next stroke is shown.'}</p><div class="zh-pn">${btn('zhWWatch', 'Watch again', '', 'btn')}${btn('zhNext', r.i === r.chars.length - 1 ? 'Finish' : 'Next character', '', 'btn primary')}</div>`
        : `<div class="zh-pn"><span class="zh-acts">${btn('zhAnim', 'Replay', `data-k="wl-a-${esc(c)}"`, 'btn')}${btn('zhWTrace', 'Trace it, optional', '', 'btn')}</span>${btn('zhNext', r.i === r.chars.length - 1 ? 'Finish' : 'Next character', '', 'btn primary')}</div>`}</div>`;
  }
};

const fsz = () => Math.min(200, Math.floor((innerWidth - 110) / 2));
function summary() {
  const r = Z.run; const res = r.res; const g = res.filter(x => x.g === 'g').length, y = res.filter(x => x.g === 'y').length, rd = res.filter(x => x.g === 'r').length;
  const obj = r.kind !== 'cards';
  if (!r.logged) { r.logged = true; r.onEnd && r.onEnd(); }
  const list = res.map(x => { const it = { t: x.t, id: x.id }; return `<div class="zh-sr g-${x.g}"><i></i>${hz(textOf(it), pinyinOf(it), 'md')}<span>${esc(meaningOf(it).split(';')[0])}</span></div>`; }).join('');
  return `${runHead(r.title, 1, 1, 'Summary')}<div class="zh-face"><div class="zh-stats">${obj ? `<div><b class="num">${g}</b><span>right</span></div><div><b class="num">${rd}</b><span>wrong, now in Hard Words</span></div>`
    : `<div><b class="num g">${g}</b><span>Green</span></div><div><b class="num y">${y}</b><span>Yellow</span></div><div><b class="num r">${rd}</b><span>Red</span></div>`}</div>
    <div class="zh-srs">${list}</div><div class="zh-pn">${r.again ? btn('zhAgain', 'Another round', '', 'btn') : '<span></span>'}${btn('zhQuit', 'Done', '', 'btn primary')}</div></div>`;
}

function progressPage() {
  const p = prog(); const keys = Object.keys(p.cards); const today = DAY();
  const per = { v: {}, r: {}, l: {}, w: {} }; keys.forEach(k => { const t = k[0]; const s = status(p.cards[k]); per[t][s] = (per[t][s] || 0) + 1; });
  const acc = {}; Object.values(p.log).forEach(day => ['v', 'r', 'l', 'w'].forEach(t => { const a = day[t]; if (a) { acc[t] = acc[t] || [0, 0, 0, 0]; a.forEach((x, i) => acc[t][i] += x); } }));
  const pct = (t) => { const a = acc[t]; return a && a[0] ? Math.round(a[1] / a[0] * 100) : null; };
  const words = new Set(keys.map(k => k.slice(2))).size;
  const lvRows = [1, 2, 3, 4].map(n => { const ws = X().byLv[n]; const started = ws.filter(w => ['v', 'r', 'l'].some(t => p.cards[cardKey(t, w.id)])).length; const mast = ws.filter(w => ['v', 'r', 'l'].some(t => status(p.cards[cardKey(t, w.id)]) === 'mastered')).length;
    const chars = X().charsLv[n].filter(c => p.cards[cardKey('w', 'c:' + c)]).length;
    return `<div class="zh-lvr"><b>HSK ${n}</b><div class="zh-meter"><i style="width:${Math.round(started / ws.length * 100)}%"></i><i class="m" style="width:${Math.round(mast / ws.length * 100)}%"></i></div><small>${started} of ${ws.length} words started, ${mast} mastered${chars ? `, ${chars} characters in writing` : ''}</small></div>`; }).join('');
  const radDone = D().lessons.filter(l => p.rad[l.r]).length;
  // last 30 days: reviews per day and the share rated Green
  const days = []; for (let i = 29; i >= 0; i--) { const k = dayToKey(today - i); const d = p.log[k] || {}; const a = ['v', 'r', 'l', 'w'].reduce((s, t) => { const x = d[t] || [0, 0]; return [s[0] + x[0], s[1] + x[1]]; }, [0, 0]); days.push({ k, n: a[0], g: a[1], core: !!p.core[k] }); }
  const max = Math.max(10, ...days.map(d => d.n));
  const chart = `<svg class="zh-chart" viewBox="0 0 600 180" role="img" aria-label="Reviews in the last 30 days">${days.map((d, i) => { const h = Math.round(d.n / max * 140); const gh = d.n ? Math.round(d.g / max * 140) : 0; const x = 10 + i * 19.5;
      return `<rect x="${x}" y="${150 - h}" width="13" height="${h}" rx="3" class="all"/><rect x="${x}" y="${150 - gh}" width="13" height="${gh}" rx="3" class="green"/>${d.core ? `<circle cx="${x + 6.5}" cy="166" r="3" class="core"/>` : ''}`; }).join('')}</svg>
    <p class="muted zh-legend"><i class="all"></i>Reviews  <i class="green"></i>Rated Green  <i class="core"></i>Core done</p>`;
  const trackBox = t => `<div class="zh-tbox"><b>${TRACKS[t]}</b><span class="zh-acc">${pct(t) === null ? 'No reviews yet' : pct(t) + '% Green'}</span>${acc[t] ? `<small>${acc[t][0]} reviews: ${acc[t][1]} Green, ${acc[t][2]} Yellow, ${acc[t][3]} Red</small>` : ''}
    <div class="zh-stl">${['weak', 'learning', 'developing', 'mastered'].map(s => `<span class="st-${s}"><b>${per[t][s] || 0}</b>${STC[s]}</span>`).join('')}</div><small>${dueList(t).length} due now</small></div>`;
  return `${title('Progress', 'Reading, listening, writing and vocabulary are counted separately, even for the same word.')}
    <div class="zh-stats"><div><b class="num">${p.ex.length}</b><span>exercises completed</span></div><div><b class="num">${words}</b><span>words and characters attempted</span></div><div><b class="num">${dueAll()}</b><span>due for review</span></div><div><b class="num">${coreStreak()}</b><span>day streak of the core</span></div></div>
    <section class="panel zh-block"><h3>By track</h3><div class="zh-tboxes">${['r', 'l', 'w', 'v'].map(trackBox).join('')}</div></section>
    <section class="panel zh-block"><h3>Last 30 days</h3>${chart}</section>
    <section class="panel zh-block"><h3>By level</h3>${lvRows}<div class="zh-lvr"><b>Radicals</b><div class="zh-meter"><i style="width:${radDone}%"></i></div><small>${radDone} of 100 lessons done</small></div></section>`;
}

// ACTIONS
const cur = () => Z.run && Z.run.items && Z.run.items[Z.run.i];
function next() {
  const r = Z.run; r.i++; r.show = false; Z.tok = null;
  if (r.kind === 'cards' && r.i < r.items.length) { const it = r.items[r.i]; if (it.t === 'w') { r.wkey = 'wc-' + it.id + '-' + r.i; r.miss = 0; r.sug = null; } if (it.t === 'l') setTimeout(() => { if (Z.run === r) speak(textOf(it)); }, 300); }
  if (r.kind === 'wlesson') { r.phase = 'watch'; r.traced = false; }
  if ((r.kind === 'dict' || r.kind === 'tone' || (r.kind === 'mc' && r.items[r.i] && r.items[r.i].kind === 'dictc')) && r.items[r.i]) { const nx = W(r.items[r.i].id); setTimeout(() => { if (Z.run === r && nx) speak(nx.h); }, 300); }
  redraw(); window.scrollTo(0, 0);
}
function objective(ok) { const q = cur(); Z.run.res.push({ t: q.t, id: q.id, g: ok ? 'g' : 'r' }); markObjective(q.t, q.id, ok); }
function endObjective(kind, track) { const r = Z.run; r.onEnd = () => logExercise(kind, track, r.lv, r.res.length, r.res.filter(x => x.g === 'g').length); }

export const ZA = {
  zhSay(el) { speak(el.dataset.t, !!el.dataset.slow); },
  zhTok(el) { const k = el.dataset.k, i = +el.dataset.i; Z.tok = Z.tok && Z.tok.k === k && Z.tok.i === i ? null : { k, i }; redraw(); if (Z.tok) { const s = el.textContent.replace(el.querySelector('small') ? el.querySelector('small').textContent : '', ''); speak(s); } },
  zhGo(el) { if (el.dataset.sec) Z.lv[el.dataset.sec] = +el.dataset.lv || el.dataset.lv; go(el.dataset.h); },
  zhLv(el) { Z.lv[el.dataset.sec] = +el.dataset.lv; redraw(); },
  zhYT() { const p = prog(); const t = dkey(); if (p.yt[t]) delete p.yt[t]; else p.yt[t] = { at: Date.now() }; save(); redraw(); },
  zhQuit() { const r = Z.run; if (r && r.kind === 'cards' && r.res.length && !r.logged) { r.logged = true; r.onEnd && r.onEnd(); } Z.run = null; Z.tok = null; wrDrop('wc-'); wrDrop('wl-'); checkCore(); redraw(); window.scrollTo(0, 0); },
  zhAgain() { const f = Z.run.again; Z.run = null; f(); },
  zhAnim(el) { animate(el.dataset.k); },
  zhMine(el) {
    const m = mine(); const t = m && m.topics.find(x => x.id === el.dataset.topic); if (!t) return;
    const items = shuffle([...t.hard, ...t.mistake, ...t.phrase]);
    startRun({ kind: 'mine', items, n: items.length, first: 0, seen: {}, show: false, title: t.name });
  },
  zhMineShow() { const r = Z.run; r.show = true; speak(r.items[r.i].h); redraw(); },
  zhMineRate(el) {
    const r = Z.run; const w = r.items[r.i]; const ok = el.dataset.ok === '1';
    if (!r.seen[w.h]) { r.seen[w.h] = true; if (ok) r.first++; }
    if (!ok) r.items.push(w);
    r.i++; r.show = false; redraw(); window.scrollTo(0, 0);
  },
  zhAlike() {
    const m = mine(); if (!m) return;
    const items = shuffle(m.similar.flatMap(g => g.words.flatMap(w => [w, w]).map(w => ({ w, opts: shuffle(g.words), got: null })))).slice(0, 10);
    startRun({ kind: 'alike', items, ok: 0 });
    setTimeout(() => { if (Z.run && Z.run.kind === 'alike') speak(Z.run.items[0].w.h); }, 350);
  },
  zhAlikePick(el) { const r = Z.run; const q = r.items[r.i]; if (q.got != null) return; q.got = +el.dataset.k; if (q.opts[q.got] === q.w) r.ok++; redraw(); },
  zhAlikeNext() { const r = Z.run; r.i++; redraw(); window.scrollTo(0, 0); if (r.i < r.items.length) setTimeout(() => { if (Z.run === r) speak(r.items[r.i].w.h); }, 300); },

  zhDue(el) {
    const t = el.dataset.t; const ids = shuffle(dueList(t));
    startCards(ids.map(id => ({ t, id })), { title: TRACKS[t] + ' flashcards', wkey: t === 'w' ? 'wc-' + ids[0] + '-0' : null, onEnd() { const r = Z.run; logExercise('due', t, 0, new Set(r.res.map(x => x.id)).size, r.res.filter(x => x.g === 'g').length); }, again: dueList(t).length ? () => ZA.zhDue({ dataset: { t } }) : null });
    Z.msg = '';
  },
  zhHard(el) {
    const t = el.dataset.t; const hs = hardList().filter(h => !t || h.track === t);
    const items = shuffle(hs.map(h => ({ t: h.track, id: h.id })));
    startCards(items, { title: 'Hard words', wkey: items[0] && items[0].t === 'w' ? 'wc-' + items[0].id + '-0' : null, onEnd() { logExercise('hard', t || 'mix', 0, Z.run.res.length, Z.run.res.filter(x => x.g === 'g').length); } });
  },
  zhRound(el) {
    const t = el.dataset.t, lv = +el.dataset.lv;
    startCards(recallRound(t, lv), { title: (t === 'r' ? 'Reading' : 'Listening') + ' recall round', lv, onEnd() { const r = Z.run; logExercise(t === 'r' ? 'rrecall' : 'lrecall', t, lv, new Set(r.res.map(x => x.id)).size, r.res.filter(x => x.g === 'g').length); }, again: () => ZA.zhRound({ dataset: { t, lv } }) });
  },
  zhShow() { Z.run.show = true; const it = cur(); if (it && it.t !== 'l') speak(textOf(it)); redraw(); },
  zhRate(el) {
    const r = Z.run; const it = cur(); const g = el.dataset.g;
    rateItem(it.t, it.id, g);
    if (!r.seen[it.t + it.id]) r.res.push({ t: it.t, id: it.id, g }); else { const x = r.res.find(z => z.t === it.t && z.id === it.id); if (x) x.final = g; }
    r.seen[it.t + it.id] = true;
    if (g === 'r') r.items.splice(Math.min(r.items.length, r.i + 4), 0, { ...it });   // Red comes back in this round
    next();
  },
  zhWReveal() { const r = Z.run; r.show = true; r.miss = 99; r.sug = 'r'; wrDrop(r.wkey); redraw(); },

  zhNew() {
    const ids = todaysNew(); if (!ids.length) return;
    const p = prog(); const t = dkey(); p.intro[t] = Object.assign({ ids, done: false }, p.intro[t] || {}, { at: Date.now() }); save();
    startRun({ kind: 'newwords', items: ids });
  },
  zhNewDone() {
    const p = prog(); const t = dkey(); const x = p.intro[t]; const today = DAY();
    x.ids.forEach(id => { const k = cardKey('v', id); if (!p.cards[k]) p.cards[k] = { n: 1, g: 0, iv: 1, ef: 2.5, err: 0, due: today + 1, last: 'l', h: [[today, 'l']], at: Date.now() }; });
    x.done = true; x.at = Date.now(); logExercise('new', 'v', 4, x.ids.length, x.ids.length); Z.run = null; checkCore(); save(true); redraw();
  },
  zhNext() {
    const r = Z.run;
    if (r.kind === 'wlesson' && r.phase === 'trace') wrDrop(r.tkey);
    next();
  },

  zhBlank(el) { const lv = +el.dataset.lv; startRun({ kind: 'mc', items: fillItems(lv), title: 'Fill in the blank', sub: 'Reading  ·  HSK ' + lv, lv, again: () => ZA.zhBlank(el) }); endObjective('blank', 'r'); },
  zhOrder(el) { const lv = +el.dataset.lv; startRun({ kind: 'order', items: orderItems(lv), title: 'Sentence ordering', sub: 'Reading  ·  HSK ' + lv, lv, again: () => ZA.zhOrder(el) }); endObjective('order', 'r'); },
  zhDict(el) {
    const lv = +el.dataset.lv, mode = el.dataset.mode; const items = dictItems(lv, mode);
    startRun(mode === 'chars' ? { kind: 'mc', items, title: 'Dictation', sub: 'Choose the characters  ·  HSK ' + lv, lv, again: () => ZA.zhDict(el) } : { kind: 'dict', items, title: 'Dictation', sub: 'Type the pinyin  ·  HSK ' + lv, lv, again: () => ZA.zhDict(el) });
    endObjective('dict', 'l'); if (items[0]) setTimeout(() => speak(W(items[0].id).h), 350);
  },
  zhTone(el) { const lv = +el.dataset.lv; const items = toneItems(lv); startRun({ kind: 'tone', items, title: 'Tone training', sub: 'Listening  ·  HSK ' + lv, lv, again: () => ZA.zhTone(el) }); endObjective('tone', 'l'); if (items[0]) setTimeout(() => speak(W(items[0].id).h), 350); },
  zhPick(el) {
    const q = cur(); if (q.picked !== undefined) return; q.picked = +el.dataset.o; const ok = q.picked === q.a;
    if (q.kind === 'quiz') { Z.run.res.push({ t: 'v', id: q.id, g: ok ? 'g' : 'r' }); if (!ok) rateItem('v', q.id, 'r'); speak(W(q.id).h); } else objective(ok);
    redraw();
  },
  zhPickTok(el) { const q = cur(); q.picked.push(+el.dataset.k); redraw(); },
  zhUnpick(el) { const q = cur(); q.picked.splice(+el.dataset.k, 1); redraw(); },
  zhOrderClear() { cur().picked = []; redraw(); },
  zhOrderCheck() { const q = cur(); const built = q.picked.map(k => q.mix[k].t).join(''); q.checked = built === q.toks.join(''); objective(q.checked); speak(W(q.id).ex.h); redraw(); },
  zhVoiceTry(el) { const v = zhVoices().find(x => x.voiceURI === el.dataset.u); try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance('你好，我们今天学习汉语。'); u.lang = 'zh-CN'; if (v) u.voice = v; u.rate = 0.9; speechSynthesis.speak(u); } catch (e) {} },
  zhVoiceUse(el) { setZhVoice(el.dataset.u); redraw(); },
  zhSave(el) {
    const p = prog(); if (!p) return; const d = el.dataset; const id = 's:' + d.h; const now = Date.now();
    const i = p.saved.findIndex(x => x.id === id);
    if (i >= 0) { p.saved.splice(i, 1); p.gone = p.gone || {}; p.gone[id] = now; }
    else { p.saved.push({ id, h: d.h, p: d.p, e: d.e, f: d.f, at: now }); if (p.gone) delete p.gone[id]; }
    save(now); redraw();
  },
  zhDictCheck() {
    const q = cur(); if (q.ok !== undefined) return; const inp = document.querySelector('[data-k="zh-dict"]'); q.typed = inp ? inp.value : '';
    const w = W(q.id); const want = toTones(w.p); const got = typedTones(q.typed);
    const strip = s => s.replace(/5/g, ''); const same = a => a.replace(/v/g, 'u');
    // the sounds decide; tones are a bonus and never make a right answer wrong
    q.ok = !!got.letters && same(got.letters) === same(want.letters);
    q.tone = !q.ok || !got.tones ? '' : strip(got.tones) === strip(want.tones) ? 'right' : 'off';
    objective(q.ok); redraw();
  },
  zhToneSet(el) { const q = cur(); q.got[+el.dataset.s] = +el.dataset.n; redraw(); },
  zhToneCheck() { const q = cur(); q.ok = q.got.every((g, i) => g === q.want[i]); objective(q.ok); redraw(); },

  zhText(el) {
    const x = X().texts[el.dataset.id]; const mode = el.dataset.mode;
    const qs = x.q.map(q => { const order = shuffle(q.o.map((o, i) => i)); return { qh: q.qh, qe: q.qe, opts: order.map(i => q.o[i]), a: order.indexOf(q.a) }; });
    // and up to four questions on what words of the text mean here, with wrong answers from the same level
    const seen = new Set(); const cand = [];
    x.lines.forEach(l => l.seg.forEach(t => { if (t.length > 3 && t[3] && t[3] <= x.lv && t[2] && [...t[0]].length >= 2 && !seen.has(t[0])) { seen.add(t[0]); cand.push(t); } }));
    shuffle(cand).sort((a, b) => b[3] - a[3]).slice(0, 4).forEach(t => {
      const pool = shuffle((X().byLv[t[3]] || []).filter(w => w.h !== t[0] && w.m && w.m !== t[2])).slice(0, 3).map(w => w.m);
      if (pool.length < 3) return;
      const opts = shuffle([t[2], ...pool]); qs.push({ qh: '「' + t[0] + '」是什么意思？', qe: 'What does ' + t[0] + ' (' + t[1] + ') mean in this text?', opts, a: opts.indexOf(t[2]) });
    });
    startRun({ kind: 'text', id: x.id, mode, phase: mode === 'listen' ? 'play' : 'read', li: 0, en: {}, qs, lv: x.lv });
    if (mode === 'listen') setTimeout(() => speak(x.lines[0].h), 350);
  },
  zhEn(el) { const r = Z.run; r.en[+el.dataset.i] = !r.en[+el.dataset.i]; redraw(); },
  zhLine(el) {
    const r = Z.run; const x = X().texts[r.id]; const d = +el.dataset.d;
    if (d === 1 && r.li === x.lines.length - 1) { r.phase = 'q'; redraw(); return; }
    r.li = Math.max(0, Math.min(x.lines.length - 1, r.li + d)); speak(x.lines[r.li].h, !!el.dataset.slow); redraw();
  },
  zhToQ() { Z.run.phase = 'q'; redraw(); },
  zhTQ(el) { const r = Z.run; const q = r.qs[+el.dataset.q]; if (q.picked !== undefined) return; q.picked = +el.dataset.o; redraw(); },
  zhTextDone() {
    const r = Z.run; const x = X().texts[r.id]; r.score = r.qs.filter(q => q.picked === q.a).length; r.phase = 'done';
    const t = r.mode === 'listen' ? 'l' : 'r'; const p = prog(); const day = dkey(); const lg = p.log[day] = p.log[day] || {}; const a = lg[t] = lg[t] || [0, 0, 0, 0];
    r.qs.forEach(q => { a[0]++; if (q.picked === q.a) a[1]++; else a[3]++; }); lg.at = Date.now();
    logExercise(r.mode === 'listen' ? 'dialog' : 'story', t, x.lv, r.qs.length, r.score, { text: x.id }); redraw(); window.scrollTo(0, 0);
  },

  zhWLesson(el) {
    const lv = +el.dataset.lv; const p = prog();
    const chars = writingPool(lv).filter(c => !p.cards[cardKey('w', 'c:' + c)]).slice(0, 6);
    if (!chars.length) return;
    startRun({ kind: 'wlesson', chars, lv, phase: 'watch' });
  },
  zhWTrace() { const r = Z.run; r.phase = 'trace'; r.traced = false; r.tkey = 'wl-t-' + r.chars[r.i] + '-' + Date.now(); redraw(); },
  zhWWatch() { const r = Z.run; wrDrop(r.tkey); r.phase = 'watch'; redraw(); },
  zhWFinish() {
    const r = Z.run; const p = prog(); const today = DAY();
    r.chars.forEach(c => { const k = cardKey('w', 'c:' + c); if (!p.cards[k]) p.cards[k] = { n: 1, g: 0, iv: 1, ef: 2.5, err: 0, due: today + 1, last: 'l', h: [[today, 'l']], at: Date.now() }; p.wfin[c] = { at: Date.now(), day: dkey() }; });
    logExercise('wlesson', 'w', r.lv, r.chars.length, r.chars.length); Z.run = null; wrDrop('wl-'); save(true); redraw();
  },
  zhCharAgain() { Z.cpn = (Z.cpn || 0) + 1; redraw(); },

  zhQuiz(el) {
    const part = el.dataset.part; const ws = weekWords(); const ids = part === 'A' ? ws.slice(0, 20) : ws.slice(20, 35);
    if (!ids.length) return;
    const pool = X().byLv[4];
    const items = shuffle(ids).map(id => { const w = W(id); const q = mcq(w, distractors(w, 3, pool)); return { t: 'v', id, kind: 'quiz', opts: q.opts.map(x => x.m.split(';')[0]), a: q.a }; });
    startRun({ kind: 'mc', items, title: 'Sunday quiz, part ' + part, sub: ids.length + ' words from this week', lv: 4,
      onEnd() { const r = Z.run; const p = prog(); const wk = weekKey(); p.quiz[wk] = p.quiz[wk] || {}; p.quiz[wk][part] = { at: Date.now(), n: r.res.length, ok: r.res.filter(x => x.g === 'g').length, wrong: r.res.filter(x => x.g === 'r').map(x => x.id) }; logExercise('quiz', 'v', 4, r.res.length, r.res.filter(x => x.g === 'g').length, { part }); } });
  },

  zhRQ(el) {
    const R = Z.rq[el.dataset.r]; const qi = +el.dataset.q; if (R.ans[qi] !== undefined) return; R.ans[qi] = +el.dataset.o;
    if (R.ans.length === R.qs.length) { const ok = R.ans.filter((a, i) => a === R.qs[i].a).length; const p = prog(); p.rad[el.dataset.r] = { at: Date.now(), ok, n: R.qs.length }; logExercise('radical', 'rad', 0, R.qs.length, ok, { r: el.dataset.r }); }
    redraw();
  },
  zhRQAgain(el) { delete Z.rq[el.dataset.r]; redraw(); },
  zhReplay() { const s = document.querySelector('.zh-svg-st.big .ink'); if (s) { s.style.animation = 'none'; void s.getBoundingClientRect(); s.style.animation = ''; } },
  zhTraceClear() { const m = document.querySelector('.zh-trace .mine'); if (m) m.setAttribute('d', ''); const t = document.querySelector('.zh-trace-msg'); if (t) t.textContent = ''; }
};

// keyboard: space reveals, 1 2 3 rate
document.addEventListener('keydown', e => {
  if (!Z.run || /input|textarea/i.test((e.target.tagName || ''))) return;
  if (Z.run.kind === 'cards' && Z.run.i < Z.run.items.length) {
    if (e.key === ' ' && !Z.run.show && cur().t !== 'w') { e.preventDefault(); ZA.zhShow(); }
    else if (Z.run.show && ['1', '2', '3'].includes(e.key)) ZA.zhRate({ dataset: { g: { 1: 'r', 2: 'y', 3: 'g' }[e.key] } });
  }
});

// stroke tracing pad: compare the traced line with the stroke (start, end and shape)
document.addEventListener('pointerdown', e => {
  const pad = e.target.closest && e.target.closest('.zh-trace'); if (!pad) return;
  const svg = pad.querySelector('svg'); const mine = pad.querySelector('.mine'); const pts = [];
  const at = ev => { const r = svg.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * 100, (ev.clientY - r.top) / r.height * 100]; };
  const draw = () => mine.setAttribute('d', 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L'));
  pts.push(at(e)); draw(); e.preventDefault();
  const mv = ev => { pts.push(at(ev)); draw(); };
  const up = () => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
    const guide = pad.querySelector('.guide'); const L = guide.getTotalLength(); const N = 24;
    const g = Array.from({ length: N }, (_, i) => { const q = guide.getPointAtLength(L * i / (N - 1)); return [q.x, q.y]; });
    const tot = []; let acc = 0; for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); tot.push(acc); }
    const at2 = d => { if (!tot.length) return pts[0]; const k = tot.findIndex(x => x >= d); if (k < 0) return pts[pts.length - 1]; return pts[k + 1]; };
    const u = Array.from({ length: N }, (_, i) => at2(acc * i / (N - 1)));
    const err = u.reduce((s, p, i) => s + Math.hypot(p[0] - g[i][0], p[1] - g[i][1]), 0) / N;
    const msg = pad.querySelector('.zh-trace-msg');
    msg.textContent = err < 9 ? 'Good stroke.' : err < 16 ? 'Close. Follow the direction and the turns.' : 'Try again: start at the dot and follow the grey stroke.';
    msg.className = 'zh-trace-msg ' + (err < 9 ? 'ok' : err < 16 ? 'mid' : 'bad');
  };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
});

// writers report back: a test card suggests a rating, a traced lesson character unlocks Next
export function zhRunAfter() {
  const r = Z.run; if (!r) return;
  if (r.kind === 'cards' && r.wkey && !r.show) { const rec = wrGet(r.wkey); if (rec && !rec.onDone) rec.onDone = m => { r.show = true; r.miss = m; r.sug = m === 0 ? 'g' : m <= 3 ? 'y' : 'r'; redraw(); }; }
  if (r.kind === 'wlesson' && r.phase === 'trace') { const rec = wrGet(r.tkey); if (rec && !rec.onDone) rec.onDone = () => { r.traced = true; redraw(); }; }
}
