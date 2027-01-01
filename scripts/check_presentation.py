"""Run against a local build served by FastAPI. No internet or user data needed."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
offline = Path(os.getenv('RELINK_HTML', root / 'ReLink.html')).resolve()
base = 'http://relink.localhost:' + os.getenv('PORT', '8000')
shots = Path(os.getenv('SHOTS','/tmp/relink-present'))
shots.mkdir(exist_ok=True, parents=True)
sizes = [(1920,1080),(1440,900),(1366,768),(1280,720),(1024,768),(768,1024),(430,932),(390,844),(360,800)]
errors = []


def layouts(page, view):
    page.evaluate('document.fonts.ready')
    for width, height in sizes:
        page.set_viewport_size(dict(width=width, height=height))
        overflow = page.evaluate("""() => Math.max(...[document.documentElement, ...document.querySelectorAll('.film-stage')]
          .map(el=>el.scrollWidth-el.clientWidth))""")
        assert overflow <= 1, (view, width, overflow)
        if width in [1366,390]:
            page.screenshot(path=str(shots/f'{view}-{width}.jpg'),quality=90,full_page=True)
    page.set_viewport_size(dict(width=1366,height=768))
    print(view, 'fits', len(sizes), 'sizes')


with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=[
        '--no-sandbox','--host-resolver-rules=MAP relink.localhost 127.0.0.1'])
    def browser(width=1366,height=768):
        page=b.new_page(viewport=dict(width=width,height=height))
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(15000)
        return page

    p=browser()
    p.goto(base)
    layouts(p,'home')
    p.get_by_text('Present',exact=True).click()
    p.wait_for_function("document.querySelector('video')?.currentTime > 0")
    el=p.locator('video')
    assert el.evaluate('v=>v.textTracks[0].cues.length') >= 20
    p.get_by_label('Fullscreen',exact=True).click()
    p.get_by_label('Exit fullscreen',exact=True).click()
    el.evaluate('v=>v.currentTime=41.7')
    p.wait_for_selector('.join-code')
    assert el.evaluate('v=>v.paused && v.currentTime<43')
    layouts(p,'present')
    url=p.locator('.join-code').get_attribute('href')
    assert url.startswith(base+'/vote.html#')
    a=browser(390,844)
    c=browser(360,800)
    for v in [a,c]:
        v.goto(url)
        v.get_by_role('button',name='Peo town road').click()
        expect(v.get_by_text('You voted for Peo town road.',exact=False)).to_be_visible()
    layouts(a,'ballot')
    a.reload()
    a.get_by_role('button',name='Chungling road').click()
    expect(a.get_by_text('You voted for Chungling road.',exact=False)).to_be_visible()
    expect(p.locator('.film-voters h2')).to_contain_text('· 2',timeout=10000)
    p.get_by_text('Close & compare').click()
    expect(p.locator('.film-tally h1')).to_have_text('Tie')
    expect(p.locator('.film-plans section b')).to_have_text(['0','3,400'])
    layouts(p,'results')
    expect(a.get_by_role('heading')).to_have_text('Voting closed',timeout=10000)
    p.get_by_label('Comparison hour').press('End')
    expect(p.locator('.film-plans section b')).to_have_text(['6,770','6,770'])
    p.get_by_text('Continue film').click()
    p.wait_for_function("document.querySelector('video').currentTime > 43")
    el.evaluate('v=>v.currentTime=84')
    p.wait_for_selector('.film-done')
    p.get_by_text('Open simulator',exact=True).click()
    p.wait_for_selector('.stats')
    expect(p.locator('.valley-status')).to_contain_text('Peo town road')
    print('Two isolated browsers, changed vote, close, replay, continuation and simulator passed.')
    for v in (a,c):v.close()
    p.route('**/api/polls',lambda route:route.fulfill(status=503,body='{}'))
    p.goto(base+'/#/present?scene=snow')
    p.get_by_text('Skip to vote').click()
    p.get_by_text('Phone voting is unavailable.').wait_for()
    p.get_by_text('Compare plans').click()
    expect(p.locator('.film-tally h1')).to_have_text('No votes')
    p.close()

    p=browser()
    p.context.set_offline(True)
    p.goto(offline.as_uri())
    p.get_by_text('Present',exact=True).click()
    p.wait_for_function("document.querySelector('video')?.currentTime > 0")
    p.get_by_text('Skip to vote').click()
    p.get_by_label('Chungling road votes').fill('3')
    p.get_by_label('Add vote for Peo town road').click()
    layouts(p,'manual')
    p.get_by_text('Compare plans').click()
    expect(p.locator('.film-tally h1')).to_contain_text('Chungling road')
    p.get_by_text('Open simulator').click()
    expect(p.locator('.valley')).to_be_visible()
    p.get_by_text('Diagram',exact=True).first.click()
    p.get_by_text('Street map',exact=True).first.click()
    p.locator('[title="Next repair"]').click()
    assert '3,370' in p.locator('.stats').inner_text()
    p.locator('.playbar .play').click()
    p.wait_for_function("Number(document.querySelector('.track input').value)>3")
    p.locator('.playbar .play').click()
    with p.expect_download() as file:
        p.get_by_role('button',name='Export CSV').click()
    assert '43780' in file.value.path().read_text()
    p.get_by_role('button',name='Operations',exact=True).click()
    p.wait_for_selector('.ops-panel table')
    assert 'Peo town road' in p.locator('.ops-panel').inner_text()
    print('Server failure, offline video, tally, map, timeline, schedule and CSV passed.')
    p.close()

    if 'RELINK_STANDALONE' in os.environ:
        p=browser(390,844)
        p.context.set_offline(True)
        p.goto((offline.parent / 'frontend/dist/guide.html').as_uri())
        expect(p.locator('#contents a[href="#snow"]')).to_have_count(1)
        p.wait_for_function("""() => document.images.length > 0 &&
            Array.from(document.images).every(img => img.complete && img.naturalWidth > 0)""")
        print('Offline guide loaded all',p.locator('img').count(),'illustrations.')

        # The separate HTML download has no adjacent film. A presenter
        # should still be able to vote and show the two repair plans.
        p.goto(Path(os.environ['RELINK_STANDALONE']).resolve().as_uri())
        p.get_by_text('Present',exact=True).click()
        expect(p.get_by_text('The opening film is unavailable.')).to_be_visible()
        p.get_by_text('Skip to vote').click()
        p.get_by_label('Add vote for Peo town road').click()
        p.get_by_text('Compare plans').click()
        expect(p.locator('.film-tally h1')).to_contain_text('Peo town road')
        expect(p.locator('.film-plans section b')).to_have_text(['0','3,400'])
        p.get_by_text('Open simulator',exact=True).click()
        expect(p.locator('.stats')).to_be_visible()
        print('Standalone HTML without the film passed on a phone viewport.')
        p.close()
    b.close()
assert not errors,errors
