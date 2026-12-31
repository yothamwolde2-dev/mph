#!/usr/bin/env python3
"""Yotham's own Chinese practice words (since MPH 1.3): topics, phrases, hard words, mistakes and similar words.

Source: zh_my_words.txt in the sources folder (format at the top of that file and in HANDOVER.md).
It is kept apart from the HSK lists, which stay unchanged. Output: content/zh-mine.bin.

Quick update after a practice session, without the full build:
  MPH_KEY=... python3 tools/zh_mine.py <sources folder>
This locks zh-mine.bin, points the Chinese entry of index.bin at the new version, and relocks
_sources.bin so the new source file travels with the other sources. build_content.py also calls build().
"""
import os, sys, json, gzip, base64, hashlib, io, tarfile, urllib.request

LIST = 'https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.min.json'
SECTIONS = ('phrase', 'hard', 'mistake', 'similar')


def levels(src):
    """HSK 2.0 level of every word on the old HSK 1 to 6 lists."""
    cache = os.path.join(src, '_zhcache'); os.makedirs(cache, exist_ok=True)
    p = os.path.join(cache, 'complete.min.json')
    if not os.path.exists(p): urllib.request.urlretrieve(LIST, p)
    out = {}
    for w in json.load(open(p, encoding='utf-8')):
        old = [int(l[1]) for l in w['l'] if l.startswith('o') and l[1:].isdigit()]
        if old: out[w['s']] = min(old + [out.get(w['s'], 9)])
    return out


def build(src):
    lv = levels(src)
    topics, order, similar = {}, [], {}
    for n, line in enumerate(open(os.path.join(src, 'zh_my_words.txt'), encoding='utf-8'), 1):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('#'): continue
        f = line.split('|')
        if f[0] == 'topic':
            name, zh, py = f[1], f[2], f[3]
            topics[name] = {'id': name.lower().replace(' ', ''), 'name': name, 'zh': zh, 'p': py, 'phrase': [], 'hard': [], 'mistake': []}
            order.append(name); continue
        if len(f) != 7: raise SystemExit('zh_my_words.txt line %d needs 7 fields' % n)
        name, sec, h, p, m, note, hsk = f
        if sec not in SECTIONS: raise SystemExit('zh_my_words.txt line %d: unknown section %s' % (n, sec))
        item = {'h': h, 'p': p, 'm': m, 'n': note, 'lv': int(hsk) if hsk.strip() else lv.get(h, 0)}
        if sec == 'similar':
            if name not in similar: similar[name] = {'id': 's%d' % (len(similar) + 1), 'name': name, 'words': []}
            similar[name]['words'].append(item); continue
        if name not in topics: raise SystemExit('zh_my_words.txt line %d: topic %s has no topic line' % (n, name))
        topics[name][sec].append(item)
    return {'topics': [topics[t] for t in order], 'similar': list(similar.values())}


def version(data):
    return hashlib.sha1(json.dumps(data, ensure_ascii=False, sort_keys=True).encode('utf-8')).hexdigest()[:8]


if __name__ == '__main__':
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    SRC = sys.argv[1]
    KEY = base64.b64decode(os.environ['MPH_KEY'])
    OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'content')

    def write(name, raw):
        iv = os.urandom(12)
        with open(os.path.join(OUT, name + '.bin'), 'wb') as f: f.write(iv + AESGCM(KEY).encrypt(iv, raw, None))

    def pack(obj): return gzip.compress(json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode('utf-8'), 9)

    data = build(SRC); v = version(data)
    write('zh-mine', pack(data))
    blob = open(os.path.join(OUT, 'index.bin'), 'rb').read()
    index = json.loads(gzip.decompress(AESGCM(KEY).decrypt(blob[:12], blob[12:], None)))
    zh = next(l for l in index['languages'] if l['id'] == 'zh')
    zh['mine'], zh['mineV'] = 'zh-mine', v
    write('index', pack(index))
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w:gz') as t:
        for name in sorted(os.listdir(SRC)):
            if name.endswith(('.txt', '_raw.json', '.html', '.py')): t.add(os.path.join(SRC, name), arcname=name)
    write('_sources', buf.getvalue())
    print('zh-mine', v, len(data['topics']), 'topics', sum(len(t[s]) for t in data['topics'] for s in ('phrase', 'hard', 'mistake')), 'items', len(data['similar']), 'similar groups')
