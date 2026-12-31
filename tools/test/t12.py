import asyncio, sys
from h import *
async def act(pg, a, i=0, extra=''):
    await pg.locator(f'[data-act="{a}"]{extra}').nth(i).click(); await pg.wait_for_timeout(350)
async def main():
    async with async_playwright() as p:
        for mob in (False, True):
            b,c,pg,errs = await setup(p, *( (390,844) if mob else (1280,860) ), mobile=mob)
            tag = 'm' if mob else 'd'
            await pg.goto(BASE); await pg.wait_for_timeout(2500)
            print(tag,'start hash',await pg.evaluate('location.hash'))
            for r in ['today','learning','library','notebook','settings','projects','plan','home']:
                await pg.goto(BASE+'#/'+r); await pg.wait_for_timeout(1800)
                h = await pg.evaluate('location.hash')
                txt = (await pg.inner_text('main') if await pg.locator('main').count() else await pg.inner_text('body'))[:260].replace('\n',' | ')
                print(tag, r, '->', h, '::', txt)
                await pg.screenshot(path=f'v12_{tag}_{r}.png', full_page=True)
            nav = await pg.inner_text('.side') if not mob else await pg.inner_text('.tabs') if await pg.locator('.tabs').count() else ''
            print(tag,'nav',nav.replace('\n',' | '))
            if not mob:
                await pg.goto(BASE+'#/lang/zh/reading'); await pg.wait_for_selector('.zh-body'); await pg.wait_for_timeout(1500)
                await act(pg,'zhText')
                while await pg.locator('[data-act="zhLine"][data-d="1"]').count(): await act(pg,'zhLine',0,'[data-d="1"]')
                body = await pg.inner_text('.zh-body')
                await pg.screenshot(path='v12_q.png', full_page=True)
                n = await pg.locator('.zh-q').count()
                en = await pg.locator('[data-act="zhEn"]').count()
                print('questions', n, 'EN button', en, 'has English lines', await pg.locator('.zh-en, .zh-tr').count())
                for qi in range(n): await act(pg,'zhTQ',0,f'[data-q="{qi}"]')
                print('after answering EN lines', await pg.locator('.zh-en, .zh-tr').count(), 'EN btn', await pg.locator('[data-act="zhEn"]').count())
                await pg.screenshot(path='v12_q_done.png', full_page=True)
                await pg.goto(BASE+'#/notebook'); await pg.wait_for_timeout(1500)
            print(tag,'ERRS',errs[:6])
            await b.close()
asyncio.run(main())
