import asyncio, json, sys, os
from playwright.async_api import async_playwright
T=os.path.dirname(os.path.abspath(__file__))
import os
KEY=os.environ['MPH_KEY']  # never write the key here; pass it as an environment value
BASE='http://127.0.0.1:8765/index.html'
async def setup(p, w=1280, h=860, mobile=False, ctx=None):
    b = await p.chromium.launch()
    c = ctx or await b.new_context(viewport={'width':w,'height':h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile)
    await c.add_init_script(f"window.__KEY='{KEY}';localStorage.setItem('mph:ck:u1','{KEY}');localStorage.setItem('mph-theme','light');")
    await c.route('**/js/supabase.js', lambda r: r.fulfill(path=T+'/mocksb.js', content_type='application/javascript'))
    await c.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(path=T+'/hwstub.js', content_type='application/javascript'))
    pg = await c.new_page()
    errs=[]
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.on('console', lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    return b,c,pg,errs
async def go(pg, route, wait='.zh-body'):
    await pg.goto(BASE+'#/'+route)
    await pg.wait_for_selector(wait, timeout=15000)
    await pg.wait_for_timeout(1500)
