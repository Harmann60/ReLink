"""CPU-only visual/interaction checks. BASE can be a test server or an offline file URL."""
import os
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv('BASE') or (Path(__file__).resolve().parents[1]/'ReLink.html').as_uri()
output = Path(os.environ.get('SHOTS', '/tmp/relink-review'))
output.mkdir(parents=True, exist_ok=True)
sizes = [(1920,1080),(1440,900),(1366,768),(1280,720),(1024,768),(768,1024),(430,932),(390,844),(360,800)]
routes = ['', 'operations', 'operations&tab=Compare', 'operations&tab=Risk', 'operations&tab=Files',
          'tour', 'simulator', 'research', 'history', 'methodology', 'live', 'challenge', 'compare', 'routes', 'streets', 'field']
issues = []
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--no-sandbox'])
    for language in ('hi','en'):
        for theme in ('dark','light'):
            page = b.new_page(reduced_motion='reduce')
            page.set_default_timeout(6500)
            page.add_init_script(f"localStorage.setItem('relink.lang','{language}');localStorage.setItem('relink.theme','{theme}')")
            page.on('pageerror',lambda e: issues.append(str(e)))
            page.goto(base)
            if base.startswith('file:'):
                page.context.set_offline(True)
            for w,h in sizes:
                page.set_viewport_size(dict(width=w,height=h))
                for name in routes:
                    route,*tab = name.split('&')
                    suffix = '&'+tab[0] if tab else ''
                    key = f"{language}-{theme}-{w}-{name.replace('&tab=','-') or 'home'}"
                    try:
                        page.evaluate("hash=>{location.hash=hash}",'#/'+route+'?scene=snow'+suffix)
                        page.wait_for_selector('.work-view.'+route if route and route!='simulator' else '#opening' if not route else '.stats')
                        if route=='operations':
                            page.wait_for_selector('.ops-map')
                            if tab:
                                page.wait_for_selector({'tab=Compare':'.fair-label','tab=Risk':'.risk-result','tab=Files':'.ops-files'}[tab[0]])
                        page.evaluate("()=>document.fonts.ready")
                        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))")
                        check = page.evaluate("""()=>{
                          const overflow=document.documentElement.scrollWidth-innerWidth
                          const visible=e=>e.getBoundingClientRect().width>0 && !e.closest('[aria-hidden=true]')
                          const controls=[...document.querySelectorAll('button,.choice-field,summary,input:not([type=range])')].filter(visible)
                          const clipped=controls.filter(e=>e.scrollWidth>e.clientWidth+4&&!e.closest('.leaflet-control')).map(e=>e.innerText.slice(0,50))
                          const unlabeled=controls.filter(e=>!e.textContent.trim()&&!e.title&&!e.getAttribute('aria-label')&&!e.closest('label')&&!e.labels?.length).map(e=>e.outerHTML.slice(0,70))
                          return {overflow,clipped,unlabeled,lang:document.documentElement.lang,theme:document.documentElement.dataset.theme}
                        }""")
                        if check['overflow']>2 or check['clipped'] or check['unlabeled'] or check['lang']!=language or check['theme']!=theme:
                            issues.append((key,check))
                        page.screenshot(path=str(output/(key+'.jpg')),quality=78)
                        if w==1440 and language=='hi' and theme=='dark':
                            (output/(key+'.txt')).write_text(page.locator('body').inner_text())
                    except Exception as exc:
                        issues.append((key,str(exc)[:195]))
                    (output/'issues.json').write_text(json.dumps(issues,ensure_ascii=False,indent=1))
                print(language,theme,w,len(issues),flush=True)
            page.close()
    b.close()
print('Review issues.json for any remaining findings.')
