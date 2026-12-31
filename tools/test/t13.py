import asyncio
from h import *
async def act(pg, a, i=0, extra=''):
    await pg.locator(f'[data-act="{a}"]{extra}').nth(i).click(); await pg.wait_for_timeout(350)
async def main():
    async with async_playwright() as p:
        b,c,pg,errs = await setup(p)
        for mode in ['reading','listening']:
          await pg.goto(BASE+'#/lang/zh/'+mode); await pg.wait_for_selector('.zh-body'); await pg.wait_for_timeout(1500)
          await act(pg,'zhText')
          if await pg.locator('[data-act="zhEn"]').count(): await act(pg,'zhEn',0); await act(pg,'zhEn',1)
          print(mode,'english shown before', await pg.locator('.zh-line p').count())
          while await pg.locator('[data-act="zhLine"][data-d="1"]').count(): await act(pg,'zhLine',0,'[data-d="1"]')
          if await pg.locator('[data-act="zhToQ"]').count(): await act(pg,'zhToQ')
          n = await pg.locator('.zh-q').count()
          print(mode,'questions',n,'english lines during quiz',await pg.locator('.zh-line p').count(),'EN btns',await pg.locator('[data-act="zhEn"]').count(),'qe shown',await pg.locator('.zh-q small').count())
          print([ (await pg.locator('.zh-q b').nth(i).inner_text()) for i in range(n)])
          await pg.screenshot(path=f'v13_{mode}_q.png', full_page=True)
          for qi in range(n): await act(pg,'zhTQ',0,f'[data-q="{qi}"]')
          print(mode,'after: english lines',await pg.locator('.zh-line p').count(),'EN btns',await pg.locator('[data-act="zhEn"]').count(), await pg.inner_text('.zh-pn'))
          await act(pg,'zhQuit')
        print('ERRS',errs[:5]); await b.close()
asyncio.run(main())
