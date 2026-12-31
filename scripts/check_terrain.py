"""Exercise the packaged terrain and dispatch clock offline in Chromium."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
base = Path(os.getenv('RELINK_HTML',root/'ReLink.html')).resolve().as_uri()
shots = Path(os.getenv('SHOTS','/tmp/relink-terrain'))
shots.mkdir(exist_ok=True, parents=True)
sizes = [(1920,1080),(1440,900),(1366,768),(1280,720),(1024,768),(768,1024),(430,932),(390,844),(360,800)]
errors = []


def layouts(page, name):
    page.evaluate('document.fonts.ready')
    for w, h in sizes:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_function("""() => {
          const map=document.querySelector('.valley-roads')
          return map && Math.abs(map.viewBox.baseVal.width-map.clientWidth)<1
        }""")
        problems=page.evaluate("""() => {
          const map=document.querySelector('.valley').getBoundingClientRect()
          const issues=[]
          if(document.documentElement.scrollWidth>innerWidth+1) issues.push('overflow')
          document.querySelectorAll('.valley-tools,.valley-status,.valley-follow,.valley-credit,.valley-scale').forEach(el=>{
            const r=el.getBoundingClientRect()
            if(r.left<map.left-1||r.top<map.top-1||r.right>map.right+1||r.bottom>map.bottom+1) issues.push(el.className)
          })
          return issues
        }""")
        assert not problems,(name,w,problems)
        if w in (390,1366):
            page.locator('.valley').screenshot(path=str(shots/f'{name}-{w}.jpg'),quality=90)
    page.set_viewport_size(dict(width=1366,height=800))
    print(name, 'fits all',len(sizes),'viewports')


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=1366,height=800))
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.set_default_timeout(12000)
    page.context.set_offline(True)
    page.goto(base+'#/simulator?scene=snow&map=terrain')
    def button(name):
        return page.get_by_role('button',name=name,exact=True)

    panel=page.locator('.valley')
    truck=panel.locator('.terrain-machine')
    status=panel.locator('.valley-status')
    board=panel.locator('.valley-roads')
    clock=page.get_by_label('Simulation hour')
    expect(truck).to_have_count(1)
    expect(status).to_contain_text('Peo town road')
    expect(page.locator('.stats')).to_contain_text('6,770')
    layouts(page,'snow')
    button('Face north').click()
    expect(panel).to_have_attribute('data-view-angle','0')
    board.press('ArrowRight')
    expect(panel).to_have_attribute('data-view-angle','10')
    box=board.bounding_box()
    x,y=box['x']+60,box['y']+120
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+90,y+25,steps=4)
    page.mouse.up()
    assert panel.get_attribute('data-view-angle')!='10'
    button('Tilt terrain').click()
    button('Zoom in').click()
    button('Reset terrain view').click()
    expect(panel).to_have_attribute('data-view-angle','-18')
    clock.fill('1.5')
    button('Follow C1').click()
    expect(panel).to_have_attribute('data-following','true')
    expect(status).to_contain_text('50%')
    layouts(page,'follow')
    page.locator('[title="Full-screen map"]').click()
    expect(panel).to_be_visible()
    page.locator('[title="Exit full screen"]').click()
    page.locator('.playbar .play').click()
    page.wait_for_function("Number(document.querySelector('.track input').value)>1.5")
    page.locator('.playbar .play').click()
    button('Overview').click()
    clock.fill('2.75')
    expect(button('Peo town road · blocked')).to_have_count(1)
    clock.fill('3')
    expect(button('Peo town road · open')).to_have_count(1)
    expect(page.locator('.stats')).to_contain_text('3,370')
    page.get_by_label('Trace hospital route').select_option('7')
    expect(status).to_contain_text('Reckong Peo')
    clock.fill('12')
    expect(truck).to_have_count(0)
    page.get_by_label('Trace hospital route').select_option('0')
    expect(status).to_contain_text('All roads open')
    clock.fill('0')
    page.get_by_label('Crews',exact=True).select_option('2')
    expect(truck).to_have_count(2)
    page.get_by_label('Follow crew').select_option('1')
    expect(panel).to_have_attribute('data-following','true')
    expect(page.get_by_label('Follow crew')).to_have_value('1')
    button('Overview').click()
    button('Hospital link · open').press('Enter')
    expect(button('Hospital link · blocked')).to_have_count(1)
    button('Hospital link · blocked').press('Space')
    page.reload()
    expect(truck).to_have_count(2)
    button('Diagram').click()
    expect(panel).to_have_count(0)
    button('Street map').click()
    button('3D terrain').click()
    expect(truck).to_have_count(2)
    print('Camera, follow, schedule, clock boundaries, route, multi-crew, closures and reload passed')

    page.goto(base+'#/live?scene=snow')
    button('3D terrain').click()
    drill=page.get_by_label('Drill hour')
    drill.fill('2')
    page.get_by_label('Open road').select_option('1')
    button('Close road').click()
    expect(button('Hospital link · blocked')).to_have_count(1)
    expect(status).to_contain_text('Peo town road')
    expect(page.locator('.live-count')).to_contain_text('8,500')
    button('Next completion').click()
    expect(status).to_contain_text('Hospital link')
    layouts(page,'incident')
    button('Heatmap').click()
    expect(panel).to_have_count(0)
    button('Roads').click()
    expect(page.locator('.live-stage .live-map')).to_be_visible()
    page.goto(base+'#/simulator?scene=kalpa&map=terrain')
    expect(truck).to_have_count(1)
    layouts(page,'landslide')
    page.goto(base+'#/simulator?scene=pune&map=terrain')
    expect(button('Street map')).to_have_attribute('aria-pressed','true')
    expect(button('3D terrain')).to_have_count(0)
    print('Live replan, alternative layers and location restrictions passed')
    browser.close()
assert not errors,errors
