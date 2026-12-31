#!/usr/bin/env python3
"""
MPH private content builder.

Turns source material into the app's content format, compresses it and locks it with
AES-256-GCM. The key is NOT stored in this repository. It lives only in Yotham's
Supabase database (table mph_keys) and is passed in with the MPH_KEY environment variable:

  MPH_KEY=... python3 tools/build_content.py <source folder>

Each output file in content/ is: 12 byte IV + ciphertext (gzip of JSON) + 16 byte tag.
Without the key the files are unreadable.
"""
import os, sys, json, gzip, base64, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'content')
KEY = base64.b64decode(os.environ['MPH_KEY'])
os.makedirs(OUT, exist_ok=True)


def lock(name, obj):
    raw = gzip.compress(json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode('utf-8'), 9)
    iv = os.urandom(12)
    ct = AESGCM(KEY).encrypt(iv, raw, None)
    with open(os.path.join(OUT, name + '.bin'), 'wb') as f:
        f.write(iv + ct)
    return len(iv + ct)


def src(p):
    return os.path.join(SRC, p)


# Chinese HSK 2, converted from the Tingdong lab data
def hsk2():
    d = json.load(open(src('hsk2_raw.json')))
    words = []
    for line in d['VRAW'].strip().split('\n'):
        f = line.split('|')
        if len(f) < 9: continue
        words.append({'id': 'w2:' + f[0], 'h': f[0], 'p': f[1], 'pos': f[2], 'm': f[3], 'topic': f[4], 'col': f[5], 'ex': {'h': f[6], 'p': f[7], 'e': f[8]}})
    for w in d.get('H3', []):
        pass
    sentences = []
    for line in d['SRAW'].strip().split('\n'):
        f = line.split('|')
        if len(f) >= 3: sentences.append({'h': f[0], 'p': f[1], 'e': f[2]})
    dialogs = []
    for i, g in enumerate(d['DLG']):
        dialogs.append({'id': 'd2:%d' % i, 't': g['t'], 'te': g['t'], 'lines': [{'s': l[0], 'h': l[1], 'p': l[2], 'e': l[3]} for l in g['l']],
                        'q': [{'qh': q[0], 'qe': q[1], 'o': q[2], 'a': q[3]} for q in g.get('q', [])]})
    passages = []
    for i, g in enumerate(d['PAS']):
        passages.append({'id': 'p2:%d' % i, 't': g['t'], 'te': g['t'], 'lines': [{'h': l[0], 'p': l[1], 'e': l[2]} for l in g['l']],
                         'q': [{'qh': q[0], 'qe': q[1], 'o': q[2], 'a': q[3]} for q in g.get('q', [])]})
    grammar = []
    for i, g in enumerate(d['GRAM']):
        grammar.append({'id': 'g2:%d' % i, 't': g['t'], 'p': g['p'], 'm': g['m'], 'h': g.get('h', ''), 'x': g.get('x', ''),
                        'ex': [{'h': e[0], 'p': e[1], 'e': e[2]} for e in g.get('e', [])]})
    return {'id': 'hsk2', 'lang': 'zh', 'name': 'HSK 2', 'words': words, 'grammar': grammar, 'dialogs': dialogs, 'passages': passages, 'sentences': sentences}


# Chinese HSK 3, written for MPH
def blocks(text):
    out, cur = [], None
    for line in text.split('\n'):
        line = line.rstrip()
        if not line: continue
        if line.startswith('# '):
            cur = {'head': line[2:], 'rows': [], 'q': []}
            out.append(cur)
        elif line.startswith('?'):
            cur['q'].append(line[1:])
        else:
            cur['rows'].append(line)
    return out


def hsk3():
    words = []
    for part in ['a', 'b', 'c']:
        for line in open(src('hsk3_words_%s.txt' % part)).read().strip().split('\n'):
            f = line.split('|')
            words.append({'id': 'w3:' + f[0], 'h': f[0], 'p': f[1], 'pos': f[2], 'm': f[3], 'topic': f[4], 'ex': {'h': f[5], 'p': f[6], 'e': f[7]}})

    def q(lines):
        res = []
        for x in lines:
            f = x.split('|')
            res.append({'qh': f[0], 'qe': f[1], 'o': f[2].split(';'), 'a': int(f[3])})
        return res

    dialogs = []
    for i, b in enumerate(blocks(open(src('hsk3_dialogs.txt')).read())):
        zh, en = b['head'].split('|')
        lines = []
        for r in b['rows']:
            f = r.split('|')
            lines.append({'s': f[0], 'h': f[1], 'p': f[2], 'e': f[3]})
        dialogs.append({'id': 'd3:%d' % i, 't': zh, 'te': en, 'lines': lines, 'q': q(b['q'])})
    passages = []
    for i, b in enumerate(blocks(open(src('hsk3_passages.txt')).read())):
        zh, en = b['head'].split('|')
        lines = [dict(zip(['h', 'p', 'e'], r.split('|'))) for r in b['rows']]
        passages.append({'id': 'p3:%d' % i, 't': zh, 'te': en, 'lines': lines, 'q': q(b['q'])})
    grammar = []
    for i, b in enumerate(blocks(open(src('hsk3_grammar.txt')).read())):
        t, p, m, h, x = b['head'].split('|')
        ex = [dict(zip(['h', 'p', 'e'], r.split('|'))) for r in b['rows']]
        grammar.append({'id': 'g3:%d' % i, 't': t, 'p': p, 'm': m, 'h': h, 'x': x, 'ex': ex})
    return {'id': 'hsk3', 'lang': 'zh', 'name': 'HSK 3', 'words': words, 'grammar': grammar, 'dialogs': dialogs, 'passages': passages, 'sentences': []}


# Levels written as plain text files (German A1, Afaan Oromo level 1, and future levels).
# prefix_words*.txt   h|forms|pos|meaning|topic|example|example romanised (empty)|example English
# prefix_dialogs.txt  # title|English title, then speaker|line|romanised|English, then ?question|English|a;b;c;d|answer
# prefix_passages.txt # title|English title, then line|romanised|English, then questions
# prefix_grammar.txt  # title|pattern|meaning|how|mistake, then example|romanised|English
# prefix_exercises.txt # title|grammar point|intro, then ?question|hint|a;b;c|answer|why|audio or =question|hint|answer;also accepted|why|audio
def textlevel(prefix, lid, name, tag):
    import glob
    words = []
    for f in sorted(glob.glob(src(prefix + '_words*.txt'))):
        for line in open(f, encoding='utf-8').read().strip().split('\n'):
            x = line.split('|')
            if len(x) < 8: continue
            words.append({'id': tag + 'w:' + x[0], 'h': x[0], 'p': x[1], 'pos': x[2], 'm': x[3], 'topic': x[4], 'ex': {'h': x[5], 'p': x[6], 'e': x[7]}})

    def qs(lines):
        out = []
        for x in lines:
            f = x.split('|')
            out.append({'qh': f[0], 'qe': f[1], 'o': f[2].split(';'), 'a': int(f[3])})
        return out

    def rd(name):
        p = src(prefix + '_' + name + '.txt')
        return open(p, encoding='utf-8').read() if os.path.exists(p) else ''
    dialogs = []
    for i, b in enumerate(blocks(rd('dialogs'))):
        t, te = b['head'].split('|')
        dialogs.append({'id': tag + 'd:%d' % i, 't': t, 'te': te, 'lines': [dict(zip(['s', 'h', 'p', 'e'], r.split('|'))) for r in b['rows']], 'q': qs(b['q'])})
    passages = []
    for i, b in enumerate(blocks(rd('passages'))):
        t, te = b['head'].split('|')
        passages.append({'id': tag + 'p:%d' % i, 't': t, 'te': te, 'lines': [dict(zip(['h', 'p', 'e'], r.split('|'))) for r in b['rows']], 'q': qs(b['q'])})
    grammar = []
    for i, b in enumerate(blocks(rd('grammar'))):
        t, p_, m, h, x = b['head'].split('|')
        grammar.append({'id': tag + 'g:%d' % i, 't': t, 'p': p_, 'm': m, 'h': h, 'x': x, 'ex': [dict(zip(['h', 'p', 'e'], r.split('|'))) for r in b['rows']]})
    exercises = []
    cur = None
    for line in rd('exercises').split('\n'):
        line = line.rstrip()
        if not line: continue
        if line.startswith('# '):
            t, g, intro = (line[2:].split('|') + ['', ''])[:3]
            cur = {'id': tag + 'x:%d' % len(exercises), 't': t, 'g': g, 'intro': intro, 'items': []}; exercises.append(cur)
        elif line.startswith('?'):
            f = line[1:].split('|')
            cur['items'].append({'q': f[0], 'qe': f[1], 'o': f[2].split(';'), 'a': int(f[3]), 'e': f[4] if len(f) > 4 else '', 'h': f[5] if len(f) > 5 else ''})
        elif line.startswith('='):
            f = line[1:].split('|')
            cur['items'].append({'q': f[0], 'qe': f[1], 'a': f[2].split(';'), 'e': f[3] if len(f) > 3 else '', 'h': f[4] if len(f) > 4 else ''})
    lessons = lessons_of(rd('lessons'), tag, words, grammar, dialogs, passages, exercises)
    return {'id': lid, 'name': name, 'words': words, 'grammar': grammar, 'dialogs': dialogs, 'passages': passages, 'sentences': [], 'exercises': exercises, 'lessons': lessons}


def lessons_of(text, tag, words, grammar, dialogs, passages, exercises):
    """The Course: <prefix>_lessons.txt, one block per lesson.
    @ id|title|English title|unit|minutes, then lines key|fields:
    goal, h, p, say (target|English), table (header cells ;), tr (row cells ;), tip, culture, mistake,
    words (topic:Name;=word;word), grammar, dialog, passage, practice (indices), task,
    check (question|hint|opt;opt|answer|why), watch (channel|title|url or q:search|why).
    *text* marks words in the language being learned."""
    out, cur = [], None
    byh = {w['h']: w['id'] for w in words}
    def idx(lst, v, what):
        r = []
        for x in v.split(','):
            x = x.strip()
            if not x: continue
            i = int(x)
            assert 0 <= i < len(lst), '%s %s: no %s %d' % (tag, cur['id'], what, i)
            r.append(lst[i]['id'])
        return r
    for raw in text.split('\n'):
        line = raw.rstrip()
        if not line: continue
        if line.startswith('@ '):
            f = line[2:].split('|')
            cur = {'id': tag + 'l:' + f[0], 't': f[1], 'te': f[2], 'unit': f[3] if len(f) > 3 else '', 'min': int(f[4]) if len(f) > 4 and f[4] else 30,
                   'goals': [], 'blocks': [], 'words': [], 'grammar': [], 'dialogs': [], 'passages': [], 'practice': [], 'task': '', 'check': [], 'watch': []}
            out.append(cur); continue
        k, _, v = line.partition('|')
        b = cur['blocks']
        if k == 'goal': cur['goals'].append(v)
        elif k in ('h', 'p', 'tip', 'culture', 'mistake'): b.append({'k': k, 'x': v})
        elif k == 'say':
            h, e = (v.split('|') + [''])[:2]
            if b and b[-1]['k'] == 'say': b[-1]['items'].append({'h': h, 'e': e})
            else: b.append({'k': 'say', 'items': [{'h': h, 'e': e}]})
        elif k == 'table': b.append({'k': 'table', 'head': v.split(';'), 'rows': []})
        elif k == 'tr': b[-1]['rows'].append(v.split(';'))
        elif k == 'words':
            for part in v.split(';'):
                part = part.strip()
                if part.startswith('topic:'):
                    t = part[6:]; got = [w['id'] for w in words if w['topic'] == t]
                    assert got, '%s: no words in topic %s' % (cur['id'], t)
                    cur['words'] += got
                elif part:
                    part = part.lstrip('=')
                    if part in byh: cur['words'].append(byh[part])
                    else: print('  note: %s word not in the list: %s' % (cur['id'], part))
        elif k == 'grammar': cur['grammar'] = idx(grammar, v, 'grammar')
        elif k == 'dialog': cur['dialogs'] = idx(dialogs, v, 'dialog')
        elif k == 'passage': cur['passages'] = idx(passages, v, 'passage')
        elif k == 'practice': cur['practice'] = idx(exercises, v, 'exercise')
        elif k == 'task': cur['task'] = v
        elif k == 'check':
            f = v.split('|')
            o = f[2].split(';'); a = int(f[3]); assert 0 <= a < len(o), cur['id'] + ' check answer out of range: ' + f[0]
            cur['check'].append({'q': f[0], 'qe': f[1], 'o': o, 'a': a, 'e': f[4] if len(f) > 4 else ''})
        elif k == 'watch':
            c, t, u, n = (v.split('|') + ['', '', ''])[:4]
            if u.startswith('q:'):
                import urllib.parse
                u = 'https://www.youtube.com/results?search_query=' + urllib.parse.quote_plus(u[2:]); kind = 'search'
            else: kind = 'video' if 'watch?v=' in u else 'channel'
            assert u.startswith('https://www.youtube.com/'), cur['id'] + ' watch link must be YouTube: ' + u
            cur['watch'].append({'c': c, 't': t, 'u': u, 'n': n, 'kind': kind})
        else: raise ValueError('%s: unknown lesson line %s' % (cur['id'], line[:40]))
    for l in out:
        l['words'] = list(dict.fromkeys(l['words']))
        txt = ' '.join([l['t'], l['te']] + l['goals'] + [x.get('x', '') for x in l['blocks']] + [i['h'] + ' ' + i['e'] for x in l['blocks'] if x['k'] == 'say' for i in x['items']])
        assert ' - ' not in txt and '\u2014' not in txt and '\u2013' not in txt, l['id'] + ' uses a dash as punctuation'
    return out


def book():
    return json.load(open(src('book_raw.json')))


def speech_texts(level):
    """Every line the Languages screens can read aloud for one level."""
    out = []
    for w in level['words']: out += [w['h'], w['ex']['h']]
    for d in level['dialogs'] + level['passages']: out += [l['h'] for l in d['lines']] + [q['qh'] for q in d['q']]
    for g in level['grammar']: out += [e['h'] for e in g['ex']]
    for x in level['exercises']: out += [i.get('h', '') for i in x['items']]
    for l in level.get('lessons', []):
        for b in l['blocks']:
            if b['k'] == 'say': out += [i['h'] for i in b['items']]
            cells = [b.get('x', '')] + [c for r in b.get('rows', []) for c in r]
            for c in cells: out += re.findall(r'\*([^*]+)\*', c)
    seen = []
    for t in out:
        t = t.replace('*', '').strip()
        if t and t not in seen: seen.append(t)
    return seen


def tts(level, voice, cache_name):
    """Recorded voice for a language that phones and Macs cannot speak (Afaan Oromo).
    Made with the free espeak-ng synthesizer (apt-get install espeak-ng) and ffmpeg, as small mp3 clips.
    It is a computer voice: clear and regular, the way Qubee is written, but not a native speaker.
    Clips are cached in the sources folder (<cache_name>.json, not packed) so only new lines are made."""
    import shutil, subprocess, tempfile
    path = src(cache_name + '.json')
    cache = json.load(open(path)) if os.path.exists(path) else {}
    if not shutil.which('espeak-ng') or not shutil.which('ffmpeg'):
        print('  espeak-ng or ffmpeg missing: using %d cached clips' % len(cache))
        return cache or None
    texts = speech_texts(level); made = 0
    tmp = tempfile.mkdtemp()
    for t in texts:
        if t in cache: continue
        # tune the spelling for the synthesizer: the glottal stop as a tiny break, dh closer to the Oromo implosive d
        say = re.sub(r"(?<=\w)'(?=\w)", ' ', t).replace('dh', 'd').replace('Dh', 'D')
        wav, mp3 = os.path.join(tmp, 'a.wav'), os.path.join(tmp, 'a.mp3')
        subprocess.run(['espeak-ng', '-v', voice, '-s', '138', '-g', '3', '-w', wav, say], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ac', '1', '-ar', '22050', '-b:a', '32k', mp3], check=True)
        cache[t] = base64.b64encode(open(mp3, 'rb').read()).decode(); made += 1
    shutil.rmtree(tmp)
    cache = {t: cache[t] for t in texts if t in cache}
    json.dump(cache, open(path, 'w'))
    print('  voice %s: %d clips, %d new' % (cache_name, len(cache), made))
    return cache


# Courses in five levels (Library). Each sr_<id>.py in the sources folder defines SERIES and L1, L2, ...
def all_series():
    import glob, importlib.util
    sys.path.insert(0, SRC)
    out = []
    for f in sorted(glob.glob(src('sr_*.py'))):
        if f.endswith('sr_lib.py'): continue
        spec = importlib.util.spec_from_file_location(os.path.basename(f)[:-3], f); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        books = {lv['n']: getattr(m, 'L%d' % lv['n']) for lv in m.SERIES['levels'] if lv.get('book') and not lv.get('locked') and hasattr(m, 'L%d' % lv['n'])}
        out.append((m.SERIES, books))
    return out


# Library books that keep their own design and interactive tools (see tools/webbook.py)
from webbook import convert as web_convert, plain as web_plain


def coffee():
    html = open(src('coffee.html'), encoding='utf-8').read()
    D = {}
    for m in re.finditer(r'<script type="application/json" id="d\d">(.*?)</script>', html, re.S): D.update(json.loads(m.group(1)))
    flat = lambda v: web_plain(json.dumps(v, ensure_ascii=False).replace('"', ' ').replace('[', ' ').replace(']', ' ').replace('{', ' ').replace('}', ' '))
    where = {'c04': ['origins'], 'c05': ['proc'], 'c15': ['inc', 'incStages'], 'c18': ['docs'], 'c23': ['mkt'], 'c24': ['sup'], 'c25': ['buy', 'bdd'],
             'c26': ['bq'], 'c27': ['neg'], 'c28': ['sim'], 'c30': ['offer'], 'c31': ['spec'], 'c32': ['g'], 'c34': ['prep']}
    extra = """
$P main{margin-left:0!important;min-width:0}
$P{background:var(--paper);color:var(--ink);font-family:var(--f);font-size:16.5px;line-height:1.62}
$P section.chapter,$P header.cover{scroll-margin-top:124px}
$P .chapter.closed .ch-body{display:block!important}
"""
    return web_convert(html, 'coffee', 'Coffee Sourcing and Export Intelligence', 'Mansen manual · Buying Ethiopian green coffee and selling it to Europe, China and Russia',
                       'section.chapter', lambda a: {'t': a.get('data-title'), 'part': a.get('data-part'), 'n': a.get('data-num')},
                       ['.side', '.crumb', '.totop', '.ch-tools', '.results'], extra, lambda sid: ' '.join(flat(D[k]) for k in where.get(sid, []) if k in D))


def dahua():
    html = open(src('dahua.html'), encoding='utf-8').read()
    extra = """
$P{padding:0!important;background:#fff;color:#000;font-family:var(--font);font-size:16px;line-height:1.55;--hd:0px;--ft:0px}
$P section.s{scroll-margin-top:124px}
$P #modal{padding:136px 16px 40px calc(var(--side,236px) + 16px)!important}
@media (max-width:860px){$P #modal{padding:172px 10px 104px!important}}
"""
    return web_convert(html, 'dahua', 'The Intelligent District', 'Mansen and Dahua · Connected infrastructure, one operational picture',
                       'section.s', lambda a: {'t': a.get('data-title'), 'part': 'Executive story' if a.get('data-story') == '1' else 'Deep dive'},
                       ['header.band.top', 'footer.band.bot', '#index', '#back'], extra)


def integration():
    html = open(src('integration.html'), encoding='utf-8').read()
    js = html[html.index('<script>'):]
    cut = lambda a, b: web_plain(re.sub(r'[\[\]{}\'"]', ' ', js[js.index(a):js.index(b)]))
    data = {'i01': cut('var MAPL', 'function el('), 'i12': cut('var CHK', 'function chk('), 'i13': cut('var PATHS', 'function finder('), 'i14': cut('var QZ', 'function quiz(') + ' ' + cut('var GL', 'function gloss(')}
    extra = """
$P{background:#000;color:#fff;font-family:var(--f);font-size:16px;line-height:1.62}
$P section.ch{scroll-margin-top:124px}
"""
    return web_convert(html, 'integration', 'The Integration Atlas', 'How cameras, servers and platforms talk to each other, and how to keep every connection safe',
                       'section.ch', lambda a: {'t': a.get('data-title'), 'part': a.get('data-part')}, ['#iatop'], extra, lambda sid: data.get(sid, ''))


def smartcity():
    html = open(src('smartcity.html'), encoding='utf-8').read()
    js = html[html.index('<script>'):]
    gl = web_plain(re.sub(r'[\[\]{}\'"]', ' ', js[js.index('var G = {'):js.index('function esc(')]))
    extra = """
$P{background:#000;color:#fff;font-family:var(--f);font-size:16px;line-height:1.62}
$P section.ch{scroll-margin-top:124px}
$P #x00{min-height:78vh}
"""
    return web_convert(html, 'smartcity', 'Mansen Smart City Project Explanation', 'Shaggar City · Roadway AI, smart parking and EV charging, explained and ready to present',
                       'section.ch', lambda a: {'t': a.get('data-title'), 'part': a.get('data-part')}, ['#sctop'], extra, lambda sid: gl if sid == 'x15' else '')

def branding():
    html = open(src('branding.html'), encoding='utf-8').read()
    extra = """
$P{background:#F6F5F1;color:#0A0A0A;font-family:var(--f);font-size:17px;line-height:1.72}
$P section.ch{scroll-margin-top:124px}
$P #b00{min-height:84vh}
"""
    return web_convert(html, 'branding', 'Brand. The 2026 Edition', 'What makes a company stand out when anyone can make a logo · strategy, identity, AI, value and protection',
                       'section.ch', lambda a: {'t': a.get('data-title'), 'part': a.get('data-part')}, ['#bbtop'], extra)


def skills():
    html = open(src('skills.html'), encoding='utf-8').read()
    extra = """
$P{background:#F4F3EE;color:#0B0B0B;font-family:var(--f);font-size:17px;line-height:1.7}
$P section.ch{scroll-margin-top:124px}
$P #k00{min-height:84vh}
"""
    return web_convert(html, 'skills', 'The Skill Atlas', 'Coordination, Project management, Finance and AI · every skill defined, used, timed',
                       'section.ch', lambda a: {'t': a.get('data-title'), 'part': a.get('data-part')}, ['#satop'], extra)


def incoterms():
    html = open(src('incoterms.html'), encoding='utf-8').read()
    js = html[html.index('<script>'):]
    cut = lambda a, b: web_plain(re.sub(r'[\[\]{}\'"]', ' ', js[js.index(a):js.index(b)]))
    data = {'i04': cut('var R={', 'var ORDER'), 'i13': cut('var CASES', 'function caseDraw'), 'i15': cut('var QZ', 'var QS'), 'i16': cut('var GL', 'function glDraw'),
            'i07': cut('var LAD', 'var li'), 'i10': cut('var DOCS', 'var dsel')}
    extra = """
$P{background:#000;color:#fff;font-family:var(--f);font-size:16.5px;line-height:1.66}
$P section.ch{scroll-margin-top:124px}
$P #i00{min-height:84vh}
"""
    return web_convert(html, 'incoterms', 'Incoterms and Payment', 'International Business · Topic one · Risk, cost and getting paid, learned by watching the goods move',
                       'section.ch', lambda a: {'t': a.get('data-title'), 'part': a.get('data-part')}, ['#ictop'], extra, lambda sid: data.get(sid, ''))



if __name__ == '__main__':
    sizes = {}
    h2, h3, bk = hsk2(), hsk3(), book()
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import zh_build
    zcore, zstrokes, zrep = zh_build.build(SRC, h2, h3)
    sizes['zh-core'] = lock('zh-core', zcore)
    sizes['zh-strokes'] = lock('zh-strokes', zstrokes)
    print('chinese', json.dumps(zrep, ensure_ascii=False))
    import zh_mine  # Yotham's own practice words and topics (zh_my_words.txt), kept apart from the HSK lists
    zmine = zh_mine.build(SRC)
    sizes['zh-mine'] = lock('zh-mine', zmine)
    sizes['book-cm1'] = lock('book-cm1', bk)
    de1 = textlevel('de_a1', 'a1', 'A1', 'de1')
    # Afaan Oromo (since 1.1.4): Foundations and Level 1 of Yotham's own standard, both open; no audio
    # (no good Oromo voice exists, so listening is left out until one does). Sources come from the course
    # builder in the sources folder: om_course/gen_om.py then om_course/to_mph.py write om_f_*.txt and om_l1_*.txt.
    omf = textlevel('om_f', 'f', 'Foundations', 'omf')
    om1 = textlevel('om_l1', 'l1', 'Level 1', 'om1')
    sizes['de-a1'] = lock('de-a1', de1)
    sizes['om-f'] = lock('om-f', omf)
    sizes['om-l1'] = lock('om-l1', om1)
    series_meta, series_books = [], []
    for sr, books in all_series():
        for n, sbk in books.items():
            lv = next(l for l in sr['levels'] if l['n'] == n)
            sbk.setdefault('levels', [[l['name'], l['about'], ', '.join(l.get('can', []))] for l in sr['levels']])
            fid = 'book-' + lv['book']
            sizes[fid] = lock(fid, sbk)
            series_books.append({'id': lv['book'], 'title': sr['title'], 'sub': 'Level %d · %s' % (n, lv['name']), 'file': fid, 'v': lv.get('v', 1), 'size': sizes[fid], 'chapters': len(sbk['ch']), 'kind': 'study',
                                 'series': sr['id'], 'seriesTitle': sr['title'], 'level': n, 'levels': len(sr['levels']), 'levelName': lv['name'], 'tone': sr.get('tone', 'green')})
        series_meta.append(sr)
    cf, dh, ia = coffee(), dahua(), integration()
    scy = smartcity()
    brd, inc = branding(), incoterms()
    sizes['book-branding'] = lock('book-branding', brd)
    ska = skills()
    sizes['book-skills'] = lock('book-skills', ska)
    sizes['book-incoterms'] = lock('book-incoterms', inc)
    sizes['book-smartcity'] = lock('book-smartcity', scy)
    sizes['book-integration'] = lock('book-integration', ia)
    sizes['book-coffee'] = lock('book-coffee', cf)
    sizes['book-dahua'] = lock('book-dahua', dh)
    index = {
        'v': 1,
        'languages': [
            # Chinese since MPH 1.1: its own course (js/zh.js), HSK 2.0 levels 1 to 4 plus radicals, one data file and one stroke file
            {'id': 'zh', 'name': 'Chinese', 'native': '中文', 'voice': 'zh-CN', 'course': 'zh', 'std': 'HSK 2.0',
             'core': 'zh-core', 'coreV': 1, 'coreSize': sizes['zh-core'], 'strokes': 'zh-strokes', 'strokesV': 1, 'strokesSize': sizes['zh-strokes'],
             'mine': 'zh-mine', 'mineV': zh_mine.version(zmine),
             'levels': [{'id': 'rad', 'name': 'Radicals'}, {'id': '1', 'name': 'HSK 1'}, {'id': '2', 'name': 'HSK 2'}, {'id': '3', 'name': 'HSK 3'}, {'id': '4', 'name': 'HSK 4'}, {'id': '5', 'name': 'HSK 5', 'locked': True}]},
            {'id': 'de', 'name': 'German', 'native': 'Deutsch', 'voice': 'de-DE',
             'ui': {'script': 'Deutsch', 'roman': None, 'recall': 'Say or write it in German', 'hear': 'Choose the word you hear', 'search': 'Search German or English', 'latin': True, 'reading': True},
             'levels': [
                {'id': 'a1', 'name': 'A1', 'file': 'de-a1', 'v': 2, 'size': sizes['de-a1'], 'counts': {'words': len(de1['words']), 'dialogs': len(de1['dialogs']), 'grammar': len(de1['grammar']), 'lessons': len(de1['lessons'])}},
                {'id': 'a2', 'name': 'A2', 'locked': True},
                {'id': 'b1', 'name': 'B1', 'locked': True}]},
            {'id': 'om', 'name': 'Afaan Oromo', 'native': 'Afaan Oromoo', 'voice': 'om-ET',
             'ui': {'script': 'Oromoo', 'roman': None, 'recall': 'Say or write it in Afaan Oromo', 'hear': 'Choose the word you hear', 'search': 'Search Afaan Oromo or English', 'latin': True, 'reading': True, 'noaudio': True,
                    'novoice': 'Phones and Macs have no Afaan Oromo voice yet, so read the lines aloud yourself.'},
             'note': 'Yotham\'s own standard in four levels after Foundations: 400, 600, 800 and 1,000 words at five new words a day. Foundations and Level 1 are open together. Listening is left out until a good Afaan Oromo voice exists.',
             'levels': [
                {'id': 'f', 'name': 'Foundations', 'file': 'om-f', 'v': 1, 'size': sizes['om-f'], 'counts': {'words': len(omf['words']), 'dialogs': len(omf['passages']), 'grammar': 0, 'lessons': len(omf['lessons'])}},
                {'id': 'l1', 'name': 'Level 1', 'file': 'om-l1', 'v': 3, 'size': sizes['om-l1'], 'counts': {'words': len(om1['words']), 'dialogs': len(om1['passages']), 'grammar': len(om1['grammar']), 'lessons': len(om1['lessons'])}},
                {'id': 'l2', 'name': 'Level 2', 'locked': True}, {'id': 'l3', 'name': 'Level 3', 'locked': True}, {'id': 'l4', 'name': 'Level 4', 'locked': True}]}],
        'books': [
            {'id': 'cm1', 'title': 'Corporate Management', 'sub': 'Book 1 · How companies work, from structure to strategy', 'file': 'book-cm1', 'v': 1, 'size': sizes['book-cm1'], 'chapters': len(bk['ch']), 'kind': 'study', 'tone': 'green'},
            {'id': 'coffee', 'title': cf['title'], 'sub': cf['sub'], 'file': 'book-coffee', 'v': 1, 'size': sizes['book-coffee'], 'chapters': len(cf['sections']), 'kind': 'web', 'tone': 'coffee'},
            {'id': 'dahua', 'title': dh['title'], 'sub': dh['sub'], 'file': 'book-dahua', 'v': 9, 'size': sizes['book-dahua'], 'chapters': len(dh['sections']), 'kind': 'web', 'tone': 'light'},
            {'id': 'integration', 'title': ia['title'], 'sub': ia['sub'], 'file': 'book-integration', 'v': 1, 'size': sizes['book-integration'], 'chapters': len(ia['sections']), 'kind': 'web', 'tone': 'green'},
            {'id': 'smartcity', 'title': scy['title'], 'sub': scy['sub'], 'file': 'book-smartcity', 'v': 1, 'size': sizes['book-smartcity'], 'chapters': len(scy['sections']), 'kind': 'web', 'tone': 'green'},
            {'id': 'incoterms', 'title': inc['title'], 'sub': inc['sub'], 'file': 'book-incoterms', 'v': 1, 'size': sizes['book-incoterms'], 'chapters': len(inc['sections']), 'kind': 'web', 'tone': 'green'},
            {'id': 'branding', 'title': brd['title'], 'sub': brd['sub'], 'file': 'book-branding', 'v': 1, 'size': sizes['book-branding'], 'chapters': len(brd['sections']), 'kind': 'web', 'tone': 'light'},
            {'id': 'skills', 'title': ska['title'], 'sub': ska['sub'], 'file': 'book-skills', 'v': 1, 'size': sizes['book-skills'], 'chapters': len(ska['sections']), 'kind': 'web', 'tone': 'light'}] + series_books,
        'series': series_meta
    }
    lock('index', index)
    print(json.dumps(sizes), 'hsk2', len(h2['words']), len(h2['dialogs']), len(h2['grammar']), 'hsk3', len(h3['words']), len(h3['dialogs']), len(h3['grammar']), len(h3['passages']))


def pack_sources():
    """Lock the private source material too, so future sessions can rebuild from it with the key."""
    import tarfile, io
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w:gz') as t:
        for name in sorted(os.listdir(SRC)):
            if name.endswith(('.txt', '_raw.json', '.html', '.py')):
                t.add(os.path.join(SRC, name), arcname=name)
    iv = os.urandom(12)
    with open(os.path.join(OUT, '_sources.bin'), 'wb') as f:
        f.write(iv + AESGCM(KEY).encrypt(iv, buf.getvalue(), None))


if __name__ == '__main__':
    pack_sources()
