// MPH study pages (since 1.2): Today, one plan across the languages and the Library, and the Notebook,
// everything saved and everything hard in one place.
import { esc, icon } from './core.js?v=1.3.0';
import { store } from './store.js?v=1.3.0';
import { catalog, progress } from './content.js?v=1.3.0';
import { homeLearning, langNotebook, langStreak } from './lang.js?v=1.3.0';
import { homeBooks, SHELF } from './book.js?v=1.3.0';
import { data as zhData, prog as zhProg, dueAll, newDone, coreStreak, hardList, X, playBtns, mine, PRACTICE } from './zh.js?v=1.3.0';

const redraw = () => window.dispatchEvent(new Event('mph:redraw'));
const head = (eb, t, sub) => `<div class="phead"><div><span class="eyebrow">${eb}</span><h1 class="display" style="margin-top:10px">${t}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div></div>`;

function greet() {
  const h = new Date().getHours(); const name = (store.state.profile && store.state.profile.name) || '';
  return (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + (name ? ', ' + esc(name.split(' ')[0]) : '');
}

function zhCard() {
  const d = zhData(), p = zhProg();
  if (!d || !p) return `<a class="st-card dark" href="#/lang/zh/today"><span class="eyebrow">Chinese</span><b class="display">Today's plan</b><small>Opening your course</small></a>`;
  const due = dueAll(), nw = newDone();
  const left = (due ? due + ' reviews' : '') + (due && !nw ? ' and ' : '') + (!nw ? 'five new HSK 4 words' : '');
  return `<a class="st-card dark" href="#/lang/zh/today"><span class="eyebrow">Chinese · first</span><b class="display">${left ? esc(left[0].toUpperCase() + left.slice(1)) : 'Core done today'}</b>
    <small>${coreStreak()} day streak · then one reading, one listening, one writing session</small><span class="st-go">${left ? 'Start' : 'Practise more'}${icon('chev', 16)}</span></a>`;
}

export function todayView() {
  const idx = catalog(redraw);
  const shelf = idx && !idx.__error ? idx.books.filter(b => SHELF.includes(b.id)) : [];
  const zp = zhProg(); const saved = zp ? zp.saved.length : 0;
  const dt = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  return `${head(esc(dt), greet(), 'One plan for today. Chinese first, then your other languages, then something to read.')}
    <section class="st-grid">${zhCard()}
      <a class="st-card" href="#/notebook"><span class="eyebrow">Notebook</span><b class="display">${saved} saved</b><small>Sentences you kept and the words that are hard for you, in one place.</small><span class="st-go">Open${icon('chev', 16)}</span></a></section>
    <section class="lx-sec"><div class="ptitle"><i class="tick"></i><span class="eyebrow">Your languages</span><a class="more" href="#/learning">All</a></div>${homeLearning()}</section>
    ${shelf.length ? `<section class="lx-sec"><div class="ptitle"><i class="tick"></i><span class="eyebrow">Reading</span><a class="more" href="#/library">Library</a></div>${homeBooks()}</section>` : ''}`;
}

export function notebookView() {
  const zp = zhProg(); zhData();
  const saved = zp ? zp.saved.slice().sort((a, b) => (b.at || 0) - (a.at || 0)) : [];
  const zhHard = zp && X() ? hardList().map(x => X().byId[x.id] || null).filter(Boolean) : [];
  const zhUniq = [...new Map(zhHard.map(w => [w.h, w])).values()];
  const zm = mine(); const xyHard = zm && !zm.__error ? zm.topics.flatMap(t => t.hard.map(w => Object.assign({ t }, w))) : [];
  const xy = xyHard.length ? `<div class="nb-words">${xyHard.map(w => `<a class="nb-w" href="#/lang/zh/topic/${w.t.id}"><b class="zh-big2">${esc(w.h)}</b><small>${esc(w.p)}</small><span>${esc(w.m)}</span></a>`).join('')}</div>` : '';
  const langs = langNotebook();
  const idx = catalog(redraw);
  const books = idx && !idx.__error ? idx.books.filter(b => SHELF.includes(b.id)).map(b => ({ b, p: progress('book:' + b.id, redraw) || {} })) : [];
  const sec = (t, body, more) => `<section class="lx-sec"><div class="ptitle"><i class="tick"></i><span class="eyebrow">${t}</span>${more || ''}</div>${body}</section>`;
  const empty = t => `<p class="muted">${t}</p>`;
  const sv = saved.length ? `<div class="nb-list">${saved.map(x => `<div class="nb-row"><div><b class="zh-big2">${esc(x.h)}</b><small>${esc(x.p || '')}</small><p>${esc(x.e || '')}</p>${x.f ? `<span class="faint">${esc(x.f)}</span>` : ''}</div>${playBtns(x.h)}</div>`).join('')}</div>`
    : empty('Tap the bookmark on any Chinese example, story or dialogue line to keep it here.');
  const zh = zhUniq.length ? `<div class="nb-words">${zhUniq.map(w => `<a class="nb-w" href="#/lang/zh/word/${encodeURIComponent(w.id)}"><b class="zh-big2">${esc(w.h)}</b><small>${esc(w.p)}</small><span>${esc(w.m)}</span></a>`).join('')}</div>` : empty('Words you rate Red in Chinese land here until you get them right twice in a row.');
  const other = langs.map(x => sec(`${esc(x.lang.name)} · ${esc(x.level.name)} · hard words`,
    x.hard.length ? `<div class="nb-words">${x.hard.map(h => `<span class="nb-w"><b>${esc(h.h)}</b><span>${esc(h.m)}</span></span>`).join('')}</div>${x.nMis ? `<p class="muted" style="margin-top:12px">${x.nMis} mistakes to repeat in Progress.</p>` : ''}`
      : empty('Nothing hard yet. Words you forget in flashcards come here.'),
    `<a class="more" href="#/lang/${x.lang.id}/${x.level.id}/progress">Practise</a>`)).join('');
  const bk = books.map(({ b, p }) => { const n = (p.marks || []).length + (p.hls || []).length; return `<a class="doc" href="#/book/${b.id}"><span class="bar"></span><span class="grow" style="flex:1"><span class="kind">Book</span><span class="dtitle" style="display:block">${esc(b.title)}</span></span><span class="faint">${n} saved</span></a>`; }).join('');
  return `${head('Study', 'Notebook', 'Everything you kept and everything that is still hard, from your lessons and your books.')}
    ${sec('Chinese · saved sentences', sv, saved.length ? `<a class="more" href="#/lang/zh/saved">Open</a>` : '')}
    ${sec('Chinese · hard words', zh, zhUniq.length ? `<a class="more" href="#/lang/zh/hard">Practise</a>` : '')}
    ${xy ? sec(`Chinese · ${esc(PRACTICE.zh)} · hard words`, xy, `<a class="more" href="#/lang/zh/practice">Practise</a>`) : ''}
    ${other}
    ${bk ? sec('Bookmarks and highlights in your books', `<div class="continue-list">${bk}</div>`) : ''}`;
}
