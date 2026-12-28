"""pack_pub.py <game folder> <out>: the private build as a page that can live on its own. Short file names, kept stable in names.json."""
import sys,re,json,pathlib,shutil,hashlib,html as H
game,out=map(pathlib.Path,sys.argv[1:3]); out.mkdir(exist_ok=True); HERE=pathlib.Path(__file__).parent
page=(game/'index.html').read_text(); F=re.search(r'fight-[0-9a-f]{12}\.js',page).group(); js=(game/F).read_text()
names=json.loads((out/'../pub74-names.json').read_text()) if (out/'../pub74-names.json').exists() else {}
refs=set()
for t in (page,js):
    refs|=set(re.findall(r'(?:art/)?[\w-]+(?:\.[\w-]+)?\.(?:webp|png|jpg|jpeg|bin|json|gif|svg)',t))
bare={r for r in refs if not r.startswith('art/') and (game/'art'/r).is_file()}; refs={r for r in refs if (game/r).is_file()}|{'art/'+r for r in bare}
def short(r):
    if r in names: return names[r]
    d='a' if r.startswith('art/') else {'head':'h','fighter':'f','body':'b'}.get(r.split('-')[0]); ext=r.rsplit('.',1)[1]
    n=r if d is None else f"{d}/{1+sum(v.startswith(d+'/') for v in names.values())}.{ext}"; names[r]=n; return n
M={r:short(r) for r in sorted(refs)}; (out/'../pub74-names.json').write_text(json.dumps(names))
pat=re.compile('|'.join(re.escape(r) for r in sorted(M,key=len,reverse=True)))
for r in bare: M[r]=M['art/'+r][2:]   # the program adds the folder itself
pat=re.compile('|'.join(re.escape(r) for r in sorted(M,key=len,reverse=True)))
swap=lambda t: pat.sub(lambda m:M[m.group()],t)
a='Yi();if(no){let t=new URLSearchParams'; assert js.count(a)==1; b='let A=dn?.air?IC(dn):fD(),e=pX(Co,t);'; assert js.count(b)==1
import os; FINAL=bool(os.environ.get('FINAL')); bench='' if FINAL else (HERE/'bench74.js').read_text()
js=swap(js).replace("'art/'+","'a/'+").replace(b,'let A=window.__ai?pX(ae,t):dn?.air?IC(dn):fD(),e=pX(Co,t);').replace(a,bench+a)
head,body=re.search(r'<head>(.*?)</head>',page,re.S).group(1),re.search(r'<body([^>]*)>(.*)</body>',page,re.S).group(2)
styles=''.join(m.group() for m in re.finditer(r'<style[^>]*>.*?</style>',head,re.S)); scripts=re.findall(r'<script>(.*?)</script>',head+body,re.S); body=re.sub(r'<script[^>]*>.*?</script>','',body,flags=re.S)
at=dict(re.findall(r'([\w-]+)="([^"]*)"',re.search(r'<html([^>]*)>',page).group(1))); bt=dict(re.findall(r'([\w-]+)="([^"]*)"',re.search(r'<body([^>]*)>',page).group(1)))
G='game.js'; (out/G).write_text(js); (out/'boot.js').write_text(swap('\n;\n'.join(scripts))); (out/'markup.txt').write_text(swap(styles+body))
wrap=lambda pre:'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>Big Bang Vs. private build</title>
<meta name="claude:search" content="Big Bang Vs. private build: a 3D anime-style fighting game with 57 fighters and ten arenas. Faster loading, smoother on phones, a next rival and a new stage after every win.">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
</head><body style="background:#060a10;color:#cfe3ff"><p id="boot" style="font:16px sans-serif;padding:24px">Loading Big Bang Vs.</p>
<script>'''+pre+'''
(async()=>{const say=t=>{const b=document.getElementById('boot');if(b)b.textContent=t};
 try{
  const r=await fetch('markup.txt');if(!r.ok)throw Error('markup '+r.status);
  const html=await r.text();
  for(const [k,v] of Object.entries('''+json.dumps(at)+'''))document.documentElement.setAttribute(k,v);
  for(const [k,v] of Object.entries('''+json.dumps(bt)+'''))document.body.setAttribute(k,v);
  document.body.removeAttribute('style');document.body.innerHTML=html;
  for(const src of ['boot.js','game.js'])await new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('could not load '+src));document.body.append(s)});
 }catch(e){document.body.insertAdjacentHTML('afterbegin','<p id="boot" style="position:fixed;z-index:9999;left:12px;top:12px;font:15px sans-serif;background:#000;color:#fff;padding:10px"></p>');say('The game could not load: '+e.message)}
})();
</script></body></html>
'''
(out/'index.html').write_text(wrap('') if FINAL else wrap("addEventListener('keydown',e=>{const p=e.shiftKey&&{Digit9:'bench.html',Digit8:'parts.html'}[e.code];if(p){e.stopImmediatePropagation();location.assign(p)}},true);"))
PH="window.__phone=1;Object.defineProperty(navigator,'deviceMemory',{get:()=>4});Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});for(const[k,v]of[['innerWidth',393],['innerHeight',852],['devicePixelRatio',3]])Object.defineProperty(window,k,{configurable:true,get:()=>v});try{localStorage.setItem('bbvs.lesson','1')}catch(e){}"
(out/'bench.html').write_text(wrap(PH)); (out/'parts.html').write_text(wrap(PH+"window.__parts=1;"))
n=0
for r in bare: M.pop(r)
for r,s in M.items():
    p=out/s; p.parent.mkdir(exist_ok=True)
    if not p.exists() or p.stat().st_size!=(game/r).stat().st_size: shutil.copy(game/r,p); n+=1
tot=sum(f.stat().st_size for f in out.rglob('*') if f.is_file()); print(len(M),'files, copied',n,'total MB',round(tot/1e6,1),{d:round(sum(f.stat().st_size for f in (out/d).iterdir())/1e6,1) for d in 'ahfb'},'others',[s for s in M.values() if '/' not in s])
