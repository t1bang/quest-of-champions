# cr.py : drives the Crayon character editor in a headless browser (no network beyond the local folder)
import time,base64,json,sys
from playwright.sync_api import sync_playwright
class Ed:
    def __init__(s,w=1100,h=800):
        s.p=sync_playwright().start(); s.b=s.p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']); c=s.b.new_context(viewport={'width':w,'height':h},accept_downloads=True); c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:8091','http://localhost:8091','blob:','data:')) else r.abort()); s.pg=c.new_page(); s.log=[]; s.pg.on('console',lambda m:s.log.append(m.text[:300])); s.pg.on('pageerror',lambda e:s.log.append('ERR '+str(e)[:300])); s.pg.on('requestfailed',lambda r:s.log.append('FAIL '+r.url[:120])); s.pg.on('response',lambda r:s.log.append(f'{r.status} {r.url[-80:]}') if r.status>=400 else None); s.pg.goto('http://127.0.0.1:8091/',timeout=120000)
        try: s.pg.wait_for_function('()=>typeof builder!=="undefined"',timeout=60000)
        except Exception as e: print(s.log[:20]); raise
        t=time.time(); s.pg.evaluate('()=>builder.ready()'); print('ready after %.0f s'%(time.time()-t),s.pg.evaluate('()=>JSON.stringify(builder.status)')[:300],flush=True)
    def js(s,e,*a): return s.pg.evaluate(e,*a)
    def do(s,l,v=None):
        r=s.pg.evaluate('async([l,v])=>{try{const r=v===null?await builder.do(l):await builder.do(l,v);return r&&r.notes?r.notes:0}catch(e){return "ERR "+e.message}}',[l,v]); 
        if r: print('  ',l,v,r,flush=True)
        return r
    def pic(s,f,views=('front','side','quarter')): d=s.js("async v=>(await CrayonSculpt.pictures(v)).toDataURL('image/jpeg',.88)",list(views)); open(f,'wb').write(base64.b64decode(d.split(',')[1]))
    def close(s): s.b.close(); s.p.stop()
