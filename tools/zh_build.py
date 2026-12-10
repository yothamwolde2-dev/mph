"""Chinese course data for MPH (HSK 2.0, levels 1 to 4).

Built from:
  complete-hsk-vocabulary (github.com/drkameleon/complete-hsk-vocabulary), old HSK levels o1..o4 = HSK 2.0
  Make Me a Hanzi (github.com/skishore/makemeahanzi): dictionary.txt (radical, decomposition) and graphics.txt (strokes)
  Original MPH material in the sources folder: hsk2_raw.json, hsk3_*.txt (dialogs, passages, examples),
  zh_ex_123.txt and zh_ex_4*.txt (example sentences), zh_radicals.txt (the 100 radical lessons).
The public datasets are downloaded into <sources>/_zhcache on first build (not packed into _sources.bin).
Needs: pip install pypinyin jieba
"""
import os, re, json, collections, unicodedata, urllib.request

DATA = {
    'complete.min.json': 'https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.min.json',
    'dictionary.txt': 'https://raw.githubusercontent.com/skishore/makemeahanzi/master/dictionary.txt',
    'graphics.txt': 'https://raw.githubusercontent.com/skishore/makemeahanzi/master/graphics.txt',
}
LEVELS = ['o1', 'o2', 'o3', 'o4']
BAD = re.compile(r'^(surname|variant of|old variant|used in|see |erhua variant|\(old\)|abbr|unofficial variant|\(archaic\)|\(classical\))', re.I)
# the reading taught at this level, where the dataset lists several
READ = {'的': 'de', '东西': 'dōngxi', '都': 'dōu', '读': 'dú', '多少': 'duōshao', '好': 'hǎo', '喝': 'hē', '和': 'hé', '会': 'huì', '几': 'jǐ', '看': 'kàn',
        '了': 'le', '里': 'lǐ', '吗': 'ma', '没': 'méi', '哪': 'nǎ', '那': 'nà', '呢': 'ne', '少': 'shǎo', '听': 'tīng', '喂': 'wéi',
        '场': 'chǎng', '成功': 'chénggōng', '大夫': 'dàifu', '弹': 'tán', '当': 'dāng', '当时': 'dāngshí', '底': 'dǐ', '发': 'fā', '干': 'gàn', '过': 'guò',
        '好处': 'hǎochu', '假': 'jiǎ', '结果': 'jiéguǒ', '精神': 'jīngshen', '满': 'mǎn', '弄': 'nòng', '起来': 'qǐlai', '省': 'shěng', '狮子': 'shīzi',
        '孙子': 'sūnzi', '台': 'tái', '汤': 'tāng', '趟': 'tàng', '现代': 'xiàndài', '行': 'xíng', '页': 'yè', '友好': 'yǒuhǎo', '与': 'yǔ', '脏': 'zāng',
        '重点': 'zhòngdiǎn', '赚': 'zhuàn', '得': 'de', '长': 'cháng', '还': 'hái', '只': 'zhǐ', '对': 'duì', '等': 'děng',
        '吧': 'ba', '啊': 'a', '呀': 'ya', '着': 'zhe', '么': 'me', '们': 'men', '上': 'shàng', '下': 'xià', '地': 'dì', '大': 'dà', '要': 'yào', '为': 'wèi', '种': 'zhǒng', '教': 'jiāo', '数': 'shù', '说': 'shuō', '觉': 'jué', '便': 'biàn', '少': 'shǎo', '好': 'hǎo', '处': 'chù', '空': 'kòng', '差': 'chà', '难': 'nán', '倒': 'dào', '应': 'yīng', '中': 'zhōng', '会': 'huì', '和': 'hé', '分': 'fēn', '还': 'hái', '藏': 'cáng', '乐': 'lè', '片': 'piàn', '血': 'xuè', '尽': 'jǐn', '降': 'jiàng', '散': 'sàn', '调': 'diào', '传': 'chuán', '假': 'jiǎ'}
# names written with a capital
PHRASE = {'睡不着': 'shuì bu zháo', '找不到': 'zhǎo bu dào', '看不见': 'kàn bu jiàn', '听不懂': 'tīng bu dǒng', '起不来': 'qǐ bu lái', '买不到': 'mǎi bu dào', '孩子们': 'háizimen', '同学们': 'tóngxuémen', '朋友们': 'péngyoumen'}
PROPER = {'上海': 'Shànghǎi', '北京': 'Běijīng', '中国': 'Zhōngguó', '埃塞俄比亚': 'Āisài\'ébǐyà', '长城': 'Chángchéng', '长江': 'Cháng Jiāng', '亚洲': 'Yàzhōu', '王': 'Wáng', '李': 'Lǐ', '小王': 'Xiǎo Wáng', '王明': 'Wáng Míng', '李月': 'Lǐ Yuè'}
MEAN = {'里': 'inside, in', '底': 'bottom, base', '台': 'classifier for machines; platform', '干': 'to do, to work', '假': 'false, fake', '当': 'to be, to act as',
        '行': 'all right; to walk', '得': 'structural particle after a verb (degree, result)', '的': 'possessive and descriptive particle'}

def fetch(cache):
    os.makedirs(cache, exist_ok=True)
    for n, u in DATA.items():
        p = os.path.join(cache, n)
        if not os.path.exists(p):
            print('downloading', n); urllib.request.urlretrieve(u, p)
    return cache

def nospace(y): return re.sub(r'\s+', '', y)
def lowfirst(y, word):
    return y if word in ('北京', '中国', '长城', '长江', '亚洲', '中文', '汉语', '普通话', '京剧', '人民币') and y[:1].isupper() else y[:1].lower() + y[1:]
def short(m):
    m = re.sub(r'\bCL:[^;]*', '', m); m = re.sub(r'\s+', ' ', m).strip(' ;,')
    return m[:90]

def build(SRC, hsk2, hsk3):
    import jieba
    from pypinyin import lazy_pinyin, Style
    jieba.setLogLevel(60)
    cache = fetch(os.path.join(SRC, '_zhcache'))
    D = json.load(open(os.path.join(cache, 'complete.min.json'), encoding='utf-8'))
    MM = {}
    for line in open(os.path.join(cache, 'dictionary.txt'), encoding='utf-8'):
        o = json.loads(line); MM[o['character']] = o

    # every dataset word, for segmentation, pinyin and level of any word in a sentence
    lex, lvl = {}, {}
    for w in D:
        fs = [f for f in w['f'] if not BAD.match(f['m'][0])] or w['f']
        if w['s'] in READ:
            fs = [f for f in fs if nospace(f['i']['y']) == READ[w['s']]] or [f for f in fs if nospace(f['i']['y']).lower() == READ[w['s']].lower()] or fs
        if w['s'] not in READ: fs = [f for f in fs if f['i']['y'][:1].islower()] or fs
        lex.setdefault(w['s'], (nospace(fs[0]['i']['y']), short('; '.join(fs[0]['m'][:2]))))
        old = [int(l[1]) for l in w['l'] if l.startswith('o')]
        if old: lvl[w['s']] = min(old + [lvl.get(w['s'], 9)])
        jieba.add_word(w['s'], freq=200000 if old else 20000)

    # existing MPH words (HSK 2 and 3) carry hand written pinyin, meanings and examples
    have = {}
    for lv in (hsk2, hsk3):
        for w in lv['words']: have.setdefault(w['h'], w)
    mine = {}
    for f in ['zh_ex_123.txt', 'zh_ex_4a.txt', 'zh_ex_4b.txt', 'zh_ex_4c.txt']:
        for line in open(os.path.join(SRC, f), encoding='utf-8').read().strip().split('\n'):
            h, s, e = line.split('|'); mine[h] = (s, e)

    for k, v in PROPER.items():
        lex[k] = (v, lex.get(k, ('', 'name'))[1] or 'name'); jieba.add_word(k, freq=300000)
    for k, v in PHRASE.items():
        lex[k] = (v.replace(' ', ''), lex.get(k, ('', ''))[1]); jieba.add_word(k, freq=400000)

    def segment(text):
        out = []
        for tok in jieba.cut(text):
            if tok in lex or not re.search('[一-鿿]', tok) or len(tok) == 1: out.append(tok); continue
            i = 0  # split unknown runs into the longest known words
            while i < len(tok):
                for n in (4, 3, 2, 1):
                    if tok[i:i + n] in lex or n == 1: out.append(tok[i:i + n]); i += n; break
        return out

    NUMS = set('零一二三四五六七八九十百千万两第几')
    def py_tokens(toks):
        res = []
        for i, t in enumerate(toks):
            if not re.search('[一-鿿]', t): res.append(t); continue
            if t in lex and len(t) > 1:
                p = lex[t][0]
                if t[0] in '一不' and not (t[0] == '一' and t[1] in '月号日'):  # tone change inside words: 一切 yíqiè, 一起 yìqǐ, 不过 búguò
                    t2 = ''.join(lazy_pinyin(t[1], style=Style.TONE3))
                    if t[0] == '一' and p.lower().startswith('yī'): p = p[0] + ('í' if t2.endswith('4') else 'ì') + p[2:]
                    elif t[0] == '不' and p.lower().startswith('bù') and t2.endswith('4'): p = p[0] + 'ú' + p[2:]
                res.append(p); continue
            p = READ.get(t) or ''.join(lazy_pinyin(t, style=Style.TONE))  # single characters: the reading taught, or the common reading
            nxt = toks[i + 1] if i + 1 < len(toks) else ''
            prev = toks[i - 1] if i else ''
            nx = ''.join(lazy_pinyin(nxt[:1], style=Style.TONE3)) if nxt and re.match('[一-鿿]', nxt) else ''
            if t == '不' and nx.endswith('4'): p = 'bú'
            elif t == '不': p = 'bù'
            elif t == '一':
                if prev[-1:] in NUMS or not nx or nxt in ('月', '号', '日', '楼', '层'): p = 'yī'
                elif nx.endswith('4') or nx.endswith('5') or nxt == '个': p = 'yí'
                else: p = 'yì'
            elif t == '只' and prev and (prev[-1] in NUMS or prev[-1] in '这那每哪'): p = 'zhī'
            elif t == '过' and prev and prev[-1] in '去来看吃喝听说做学用住见到买玩想试' and len(prev) <= 2: p = 'guo'
            elif t == '个' and prev and (prev[-1] in NUMS or prev in ('这', '那', '哪', '每')): p = 'ge'
            res.append(p)
        return res

    PUNCT = {'，': ',', '。': '.', '？': '?', '！': '!', '：': ':', '；': ';', '、': ',', '“': '"', '”': '"', '（': '(', '）': ')', '…': '…'}
    def pinyin_of(text):
        toks = segment(text); ps = py_tokens(toks); out = ''
        for t, p in zip(toks, ps):
            if t in PUNCT: out = out.rstrip() + PUNCT[t] + ' '
            elif re.search('[一-鿿]', t): out += p + ' '
            else: out += t + ' '
        out = re.sub(r'\s+', ' ', out).strip()
        out = re.sub(r'([.!?]\s+)([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])', lambda m: m.group(1) + m.group(2).upper(), out)
        return out[:1].upper() + out[1:]

    def seg(text, level):
        toks = segment(text); ps = py_tokens(toks); out = []
        for t, p in zip(toks, ps):
            if not re.search('[一-鿿]', t): out.append([t]); continue
            out.append([t, p, lex[t][1] if t in lex else '', lvl.get(t, 0)])
        return out

    # the four levels, each word once per level
    words, chars, seen_chars = [], collections.OrderedDict(), set()
    for L in LEVELS:
        n = int(L[1]); used = set()
        for w in D:
            if L not in w['l'] or w['s'] in used: continue
            used.add(w['s']); h = w['s']
            fs = [f for f in w['f'] if not BAD.match(f['m'][0])] or w['f']
            if h not in READ: fs = [f for f in fs if f['i']['y'][:1].islower()] or fs
            if h in READ: fs = [f for f in fs if nospace(f['i']['y']) == READ[h]] or [f for f in fs if nospace(f['i']['y']).lower() == READ[h].lower()] or fs
            p = lowfirst(nospace(fs[0]['i']['y']), h); m = MEAN.get(h) or short('; '.join(fs[0]['m'][:2]))
            pos = w.get('p', [])
            old = have.get(h) if n in (2, 3) else None
            if old and h in have:
                p, m = old['p'], old['m']
                ex = old['ex']; ex = {'h': ex['h'], 'p': ex['p'], 'e': ex['e']}
            elif h in mine:
                s, e = mine[h]; ex = {'h': s, 'p': pinyin_of(s), 'e': e}
            elif h in have:
                ex = dict(have[h]['ex'])
            else:
                raise SystemExit('no example for %s (HSK %d)' % (h, n))
            ex['s'] = seg(ex['h'], n)
            # one syllable per character, for tone training
            sy = fs[0]['i']['y'].split()
            hz = [c for c in h if '\u4e00' <= c <= '\u9fff']
            if len(sy) != len(hz): sy = lazy_pinyin(''.join(hz), style=Style.TONE)
            words.append({'id': '%d:%s' % (n, h), 'h': h, 'p': p, 'm': m, 'pos': pos[:3], 'lv': n, 'ex': ex, 'sy': [x.lower() for x in sy]})
            for c in h:
                if '一' <= c <= '鿿' and c not in chars: chars[c] = n

    # radicals: the 100 lessons
    lessons = []
    for line in open(os.path.join(SRC, 'zh_radicals.txt'), encoding='utf-8').read().strip().split('\n'):
        r, var, py, mean, story = line.split('|')
        lessons.append({'r': r, 'v': [x for x in var.split(',') if x], 'p': py, 'm': mean, 'story': story})
    ALIAS = {'月': ['⺼'], '竹': ['⺮'], '足': ['⻊'], '水': ['氵'], '人': ['亻'], '心': ['忄'], '手': ['扌'], '火': ['灬'], '犬': ['犭'], '牛': ['牜'], '衣': ['衤'], '示': ['礻'],
             '食': ['饣'], '言': ['讠'], '小': ['⺌'], '八': ['丷'], '刀': ['刂'], '王': ['玉'], '辶': ['辵'], '纟': ['糸'], '钅': ['金'], '艹': ['艸']}
    def forms(r, v): return set([r] + v + ALIAS.get(r, []))
    def comps(dec):
        return [c for c in dec if not ('⿰' <= c <= '⿿') and c != '？']
    # Kangxi 214
    STROKES = [(1, 1), (7, 2), (30, 3), (61, 4), (95, 5), (118, 6), (147, 7), (167, 8), (176, 9), (187, 10), (195, 11), (201, 12), (205, 13), (209, 14), (211, 15), (212, 16), (214, 17)]
    SIMP = {'言': '讠', '金': '钅', '食': '饣', '糸': '纟', '門': '门', '車': '车', '貝': '贝', '見': '见', '馬': '马', '魚': '鱼', '鳥': '鸟', '頁': '页', '風': '风', '飛': '飞', '長': '长',
            '韋': '韦', '麥': '麦', '黃': '黄', '齒': '齿', '龍': '龙', '龜': '龟', '黽': '黾', '鹵': '卤', '齊': '齐', '人': '亻', '刀': '刂', '心': '忄', '手': '扌', '水': '氵', '火': '灬',
            '犬': '犭', '玉': '王', '示': '礻', '衣': '衤', '网': '罒', '肉': '⺼', '艸': '艹', '辵': '辶', '阜': '阝', '邑': '阝', '足': '⻊', '竹': '⺮', '老': '耂', '爪': '爫', '攴': '攵', '牛': '牜', '乙': '乚', '小': '⺌'}
    k214 = []
    for i in range(214):
        u = chr(0x2F00 + i); c = unicodedata.normalize('NFKC', u)
        name = unicodedata.name(u).replace('KANGXI RADICAL ', '').lower()
        s = max(st for start, st in STROKES if i + 1 >= start)
        v = [SIMP[c]] if c in SIMP else []
        k214.append({'n': i + 1, 'r': c, 'v': v, 'm': name, 's': s})

    # every character the course shows: words, radical examples, strokes pages
    hsk_chars = list(chars.keys())
    def examples_for(fs, limit=8):
        first = [c for c in hsk_chars if MM.get(c, {}).get('radical') in fs]
        more = [c for c in hsk_chars if c not in first and any(x in fs for x in comps(MM.get(c, {}).get('decomposition', '')))]
        return (first + more)[:limit]
    word_of = {}
    for w in words:
        for c in w['h']: word_of.setdefault(c, w['id'])
    for L in lessons:
        L['ex'] = examples_for(forms(L['r'], L['v']))
    for k in k214:
        k['ex'] = examples_for(forms(k['r'], k['v']), 6)

    stroke_pages = STROKE_PAGES
    extra = set()
    for L in lessons: extra.update([L['r']] + L['v'] + L['ex'])
    for k in k214: extra.update([k['r']] + k['v'] + k['ex'])
    for s in stroke_pages['strokes'] + stroke_pages['rules']: extra.update(s['ex'])
    allc = list(dict.fromkeys(hsk_chars + sorted(extra)))
    cinfo = {}
    for c in allc:
        o = MM.get(c)
        if not o: continue
        dec = o.get('decomposition', '')
        cinfo[c] = {'p': (o.get('pinyin') or [''])[0], 'd': (o.get('definition') or '')[:80], 'r': o.get('radical', ''), 'dec': dec, 'parts': comps(dec),
                    'w': word_of.get(c, ''), 'lv': chars.get(c, 0), 'hint': ((o.get('etymology') or {}).get('hint') or '')[:120], 'm': o.get('matches')}
    # strokes and medians, and which strokes belong to the radical (drawn in green)
    G = {}
    want = set(cinfo)
    for line in open(os.path.join(cache, 'graphics.txt'), encoding='utf-8'):
        o = json.loads(line)
        if o['character'] in want: G[o['character']] = {'strokes': o['strokes'], 'medians': o['medians']}
    for c, info in cinfo.items():
        g = G.get(c); m = info.pop('m')
        if g: info['n'] = len(g['strokes'])
        if g and m and info['r'] and info['dec'] and info['r'] != c:
            path = find_path(parse_ids(info['dec']), info['r'])
            if path:
                rad = [i for i, mm_ in enumerate(m) if mm_ and list(mm_[:len(path)]) == path]
                if rad and len(rad) < len(g['strokes']): g['radStrokes'] = rad
    # reading and listening texts with tap to look up segments
    def texts(lv, n):
        out = []
        for t in lv['dialogs'] + lv['passages']:
            kind = 'dialog' if t['id'].startswith('d') else 'story'
            out.append({'id': t['id'], 'kind': kind, 'lv': n, 't': t['t'], 'te': t['te'],
                        'lines': [{**l, 's': l.get('s', ''), 'seg': seg(l['h'], n)} for l in t['lines']], 'q': t['q']})
        return out
    core = {'v': 1, 'std': 'HSK 2.0', 'words': words, 'chars': cinfo, 'lessons': lessons, 'k214': k214,
            'strokes': stroke_pages['strokes'], 'rules': stroke_pages['rules'],
            'texts': texts(hsk2, 2) + texts(hsk3, 3),
            'grammar': {'2': hsk2['grammar'], '3': hsk3['grammar']}}
    counts = collections.Counter(w['lv'] for w in words)
    report = {'words': dict(counts), 'chars': len(cinfo), 'graphics': len(G), 'lessons': len(lessons), 'texts': len(core['texts']),
              'missing_graphics': [c for c in cinfo if c not in G][:20]}
    return core, G, report


# Ideographic description sequences: ⿲ and ⿳ take three parts, the other operators two.
def parse_ids(s):
    pos = [0]
    def node():
        c = s[pos[0]]; pos[0] += 1
        if '\u2ff0' <= c <= '\u2fff':
            n = 3 if c in '\u2ff2\u2ff3' else 2
            return [node() for _ in range(n) if pos[0] < len(s)]
        return c
    try: return node()
    except IndexError: return None
def find_path(tree, target, path=()):
    if tree == target: return list(path)
    if isinstance(tree, list):
        for i, ch in enumerate(tree):
            r = find_path(ch, target, path + (i,))
            if r is not None: return r
    return None


# Strokes section: 8 basic strokes, common compound strokes, and the stroke order rules.
# Paths are drawn in a 100 by 100 box (y downward) and animated in the app.
STROKE_PAGES = {
    'strokes': [
        {'id': 'heng', 'h': '横', 'p': 'héng', 'en': 'Horizontal', 'basic': 1, 'd': 'M15 50 L85 46', 'how': 'Left to right, almost level, rising very slightly.', 'ex': ['一', '二', '三']},
        {'id': 'shu', 'h': '竖', 'p': 'shù', 'en': 'Vertical', 'basic': 1, 'd': 'M50 12 L50 88', 'how': 'Straight down, top to bottom.', 'ex': ['十', '中', '上']},
        {'id': 'pie', 'h': '撇', 'p': 'piě', 'en': 'Left falling', 'basic': 1, 'd': 'M64 14 Q58 58 20 86', 'how': 'From top right, sweep down to the left and lighten at the end.', 'ex': ['八', '人', '大']},
        {'id': 'dian', 'h': '点', 'p': 'diǎn', 'en': 'Dot', 'basic': 1, 'd': 'M40 34 L60 58', 'how': 'A short press from top left to bottom right.', 'ex': ['六', '小', '主']},
        {'id': 'na', 'h': '捺', 'p': 'nà', 'en': 'Right falling', 'basic': 1, 'd': 'M22 16 Q48 60 88 82', 'how': 'From top left, sweep down to the right and widen before lifting.', 'ex': ['人', '大', '八']},
        {'id': 'ti', 'h': '提', 'p': 'tí', 'en': 'Rising', 'basic': 1, 'd': 'M24 74 L80 40', 'how': 'A quick flick from bottom left up to the right.', 'ex': ['我', '打', '地']},
        {'id': 'gou', 'h': '竖钩', 'p': 'shùgōu', 'en': 'Vertical hook', 'basic': 1, 'd': 'M54 12 L54 80 Q54 90 38 80', 'how': 'Straight down, then a short hook to the left.', 'ex': ['小', '水', '你']},
        {'id': 'zhe', 'h': '横折', 'p': 'héngzhé', 'en': 'Horizontal turning', 'basic': 1, 'd': 'M18 24 L78 24 L74 86', 'how': 'Across to the right, turn sharply and go down, one stroke.', 'ex': ['口', '日', '田']},
        {'id': 'henggou', 'h': '横钩', 'p': 'hénggōu', 'en': 'Horizontal hook', 'd': 'M14 42 L82 42 L68 58', 'how': 'Across, then hook down to the left.', 'ex': ['你', '字', '买']},
        {'id': 'hengpie', 'h': '横撇', 'p': 'héngpiě', 'en': 'Horizontal left falling', 'd': 'M20 22 L72 22 Q60 58 24 86', 'how': 'Across, then sweep down to the left.', 'ex': ['又', '水', '多']},
        {'id': 'hengzhegou', 'h': '横折钩', 'p': 'héngzhégōu', 'en': 'Horizontal turning hook', 'd': 'M18 22 L76 22 L73 82 Q71 91 57 82', 'how': 'Across, down, then hook to the left.', 'ex': ['月', '门', '们']},
        {'id': 'hengzheti', 'h': '横折提', 'p': 'héngzhétí', 'en': 'Horizontal turning rising', 'd': 'M28 24 L58 24 L52 76 L84 56', 'how': 'Short across, down, then flick up to the right.', 'ex': ['说', '话', '认']},
        {'id': 'hengzhewangou', 'h': '横折弯钩', 'p': 'héngzhéwāngōu', 'en': 'Horizontal turning curved hook', 'd': 'M16 26 L50 26 L46 62 Q46 82 66 82 L86 82 L86 66', 'how': 'Across, down, curve along the bottom, then hook up.', 'ex': ['九', '几', '飞']},
        {'id': 'shuti', 'h': '竖提', 'p': 'shùtí', 'en': 'Vertical rising', 'd': 'M36 14 L36 80 L72 60', 'how': 'Down, then flick up to the right.', 'ex': ['以', '比', '长']},
        {'id': 'shuzhe', 'h': '竖折', 'p': 'shùzhé', 'en': 'Vertical turning', 'd': 'M30 14 L30 76 L82 76', 'how': 'Down, then turn and go right.', 'ex': ['山', '出', '世']},
        {'id': 'shuwangou', 'h': '竖弯钩', 'p': 'shùwāngōu', 'en': 'Vertical curved hook', 'd': 'M28 12 L28 70 Q28 86 46 86 L84 86 L84 70', 'how': 'Down, curve to the right along the bottom, hook up.', 'ex': ['也', '儿', '七']},
        {'id': 'xiegou', 'h': '斜钩', 'p': 'xiégōu', 'en': 'Slanting hook', 'd': 'M24 14 Q56 50 84 88 L84 70', 'how': 'A long curve down to the right, then hook straight up.', 'ex': ['我', '找', '钱']},
        {'id': 'wogou', 'h': '卧钩', 'p': 'wògōu', 'en': 'Lying hook', 'd': 'M18 40 Q34 90 84 64 L70 58', 'how': 'A shallow curve along the bottom, then hook up to the left.', 'ex': ['心', '想', '您']},
        {'id': 'wangou', 'h': '弯钩', 'p': 'wāngōu', 'en': 'Curved hook', 'd': 'M54 12 Q72 46 56 84 L42 76', 'how': 'A gentle curve down, then hook to the left.', 'ex': ['家', '狗', '猫']},
        {'id': 'piedian', 'h': '撇点', 'p': 'piědiǎn', 'en': 'Left falling dot', 'd': 'M56 14 L30 54 L72 80', 'how': 'Sweep down left, then turn and press down right.', 'ex': ['女', '好', '妈']},
        {'id': 'piezhe', 'h': '撇折', 'p': 'piězhé', 'en': 'Left falling turning', 'd': 'M52 14 L26 56 L78 50', 'how': 'Sweep down left, then turn and go right.', 'ex': ['去', '么', '给']},
        {'id': 'shuzhezhegou', 'h': '竖折折钩', 'p': 'shùzhézhégōu', 'en': 'Vertical double turning hook', 'd': 'M30 14 L30 46 L70 46 L66 86 L54 78', 'how': 'Down, right, down again, then hook left.', 'ex': ['马', '弟', '吗']},
        {'id': 'hengzhezhepie', 'h': '横折折撇', 'p': 'héngzhézhépiě', 'en': 'Horizontal double turning left falling', 'd': 'M20 20 L56 20 L46 46 L76 46 Q62 70 24 88', 'how': 'Across, down left, across again, then sweep down left.', 'ex': ['及', '级', '建']},
    ],
    'rules': [
        {'id': 'r1', 't': 'Horizontal before vertical', 'zh': '先横后竖', 'd': 'When a horizontal and a vertical cross, write the horizontal first.', 'ex': ['十', '干', '王']},
        {'id': 'r2', 't': 'Left falling before right falling', 'zh': '先撇后捺', 'd': 'When two strokes form a roof or legs, write the one sweeping left first.', 'ex': ['人', '八', '大']},
        {'id': 'r3', 't': 'Top to bottom', 'zh': '从上到下', 'd': 'Write the top part before the part below it.', 'ex': ['三', '京', '学']},
        {'id': 'r4', 't': 'Left to right', 'zh': '从左到右', 'd': 'Write the left part before the right part.', 'ex': ['你', '好', '明']},
        {'id': 'r5', 't': 'Outside before inside', 'zh': '从外到内', 'd': 'Write the frame first, then what goes inside it.', 'ex': ['月', '问', '风']},
        {'id': 'r6', 't': 'Inside before closing', 'zh': '先里头后封口', 'd': 'For a full box, write the inside before the bottom stroke that closes it.', 'ex': ['回', '日', '国']},
        {'id': 'r7', 't': 'Middle before the sides', 'zh': '先中间后两边', 'd': 'When the middle is tall and the sides are small, write the middle first.', 'ex': ['小', '水', '办']},
        {'id': 'r8', 't': 'Top right dot last', 'zh': '点在右上最后写', 'd': 'A dot in the top right corner is written at the very end.', 'ex': ['我', '书', '代']},
        {'id': 'r9', 't': 'Bottom left enclosure last', 'zh': '辶 廴 最后写', 'd': 'The walking radical 辶 and 廴 wrap the bottom left and are written last.', 'ex': ['这', '进', '建']},
    ]
}
