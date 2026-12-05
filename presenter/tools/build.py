"""MPH Presenter build: examples with the kit inlined, the guide with the setup SQL, the Claude prompt, and the friends zip.
Run from anywhere: python3 tools/build.py [path/to/output.zip]"""
import os, sys, json, zipfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(R, p), 'w', encoding='utf-8').write(s)
kit = rd('kit/mph-deck.js')
wr('kit/welcome.html', rd('kit/welcome.src.html').replace('<!--MPH-DECK-KIT-->', '<script>\n' + kit + '</script>'))
sql = rd('setup.sql')
wr('guide.html', rd('tools/guide.src.html').replace('<script>/*SQL*/</script>', '<script>document.querySelector("#sqlbox span").textContent = ' + json.dumps(sql) + ';</script>'))
prompt = rd('kit/prompt.src.md').replace('<<KIT>>', kit.strip())
wr('kit/Claude prompt for presentations.md', prompt)
print('built guide, welcome deck and prompt')

if len(sys.argv) > 1:
    out = sys.argv[1]; top = 'MPH Presenter/'; app = top + 'MPH Presenter app/'
    skip_dirs = {'tools', '.git'}; skip_files = {'kit/welcome.src.html', 'kit/prompt.src.md', 'kit/Claude prompt for presentations.md'}
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr(top + 'Start here.html', rd('guide.html'))
        z.writestr(top + 'Supabase setup.sql', sql)
        z.writestr(top + 'Claude prompt for presentations.md', prompt)
        z.writestr(top + 'Example presentation.html', rd('kit/welcome.html'))
        for base, dirs, files in os.walk(R):
            rel = os.path.relpath(base, R)
            dirs[:] = [d for d in dirs if not (rel == '.' and d in skip_dirs)]
            for f in files:
                p = os.path.normpath(os.path.join(rel, f)).replace(os.sep, '/')
                if p in skip_files or f.startswith('.'): continue
                z.write(os.path.join(base, f), app + p)
    print('zip', out, os.path.getsize(out) // 1024, 'KB')
