#!/usr/bin/env python3
"""Big Bang Vs. build. Applies src/*.js and the listed edits to the Study 59 bundle, and packs the fighter bodies.
usage: build.py <big-bang-vs folder> [output folder]
Fresh bakes are read from $BODY73/bin (see bodies/README.md). Without them, the body files already in the game folder are kept."""
import sys,os,hashlib,re,pathlib,json,shutil
WORK=pathlib.Path(os.environ.get('BODY73','/home/claude/w73')); BODIES=WORK/'bin'; SMALL=WORK/'bin2'; LIST={}
def bodies(game,out):
    """body-<id>: the full body. head-<id>: head and light copies for computers. fighter-<id>: everything in one smaller file for phones."""
    pk=pathlib.Path(os.environ.get('PACK74','/home/claude/w74/pk'))
    for f in sorted(game.glob('body-*.bin')):
        LIST[f.name.split('-')[1]]=[[f.name,f.stat().st_size]]
        if out!=game and not (out/f.name).exists(): shutil.copy(f,out/f.name)
    for kind,ext in (('head','hi'),('fighter','lo')):
        have={f.name.split('-')[1]:f for f in game.glob(kind+'-*.bin')}
        for i in LIST:
            q=pk/f'{i}.{ext}'
            if q.exists():
                d=q.read_bytes(); n=f'{kind}-{i}-{hashlib.sha256(d).hexdigest()[:10]}.bin'
                for f in out.glob(f'{kind}-{i}-*.bin'):
                    if f.name!=n: f.unlink()
                if not (out/n).exists(): (out/n).write_bytes(d)
            else: n=have[i].name; d=have[i].read_bytes()
            LIST[i].append([n,len(d)])
    print(len(LIST),'fighters',[round(sum(v[k][1] for v in LIST.values())/1048576,1) for k in range(3)],'MB (body, head, phone)')
HERE=pathlib.Path(__file__).parent; sys.path.insert(0,str(HERE)); from pics74 import pictures; BASE='fight-0e2a52773d2d.js'
def build(game,out):
    global PICS; LOOKS['l']=looks(game,out); CROWD['l']=crowd(game,out)
    s=spare((game/BASE).read_text(),out); BASEJS['t']=s; PICS=pictures(game,out,json.loads((HERE/'order.json').read_text()))
    for name,old,new in edits():
        n=s.count(old)
        if n!=1: raise SystemExit(f'{name}: anchor found {n} times')
        s=s.replace(old,new)
    assert not re.search(r'rival:"|\.rival\)|bossOf',s)      # nobody has a set opponent: every one is drawn
    return s
def edits():
    src=lambda n:(HERE/'src'/n).read_text(); J=lambda v:json.dumps(v,separators=(',',':')); t=BASEJS['t']
    a=t.index('const files55=[['); b=t.index('prepare55().then(([__bbvAssets54,raw55])=>{'); c=t.index('let received55=0;'); d=t.index('async function read55(')
    art,face,css=PICS
    files='const ART74=[{dachaman:[],jory:[]},{},[],...'+J(art[3:])+".map(n=>new URL('art/'+n,dir).href)],FACE74="+J(face)+",OLD74="+J(OLD['name'])+";for(const k in FACE74)FACE74[k]=new URL('art/'+FACE74[k],dir).href;\nconst msg55=document.querySelector('#loader small');\n"+t[c+len('let received55=0;\n'):d]+'Promise.resolve([ART74,[]]).then(([__bbvAssets54,raw55])=>{'
    ns={}; exec((HERE/'edits.py').read_text(),dict(src=src,LIST75=J(LOOKS['l']),CROWD100=J(CROWD['l']),LIST='const LIST73='+J(LIST)+';',CHUNK55=t[a:b]+'prepare55().then(([__bbvAssets54,raw55])=>{',FILES74=files,BASEJS=t,HERE=HERE),ns); return ns['EDITS']
def looks(game,out):
    """look-<id>: the fighters rebuilt in the new look. One mesh file each, six pictures for computers and six for phones.
    Fresh ones are read from $LOOK75 (list.json and the files). Without them, look75.json and the files in the game folder are kept."""
    w=pathlib.Path(os.environ.get('LOOK75','/home/claude/w75')); l=w/'list.json'; fresh=l.exists(); L=json.loads((l if fresh else HERE/'look75.json').read_text()); keep=set()
    if fresh: (HERE/'look75.json').write_text(json.dumps(L,indent=1)+'\n')
    for e in L.values():
        for n in [e['bin'],*e['hi'],*e['lo']]:
            keep.add(n)
            if not (out/n).exists(): shutil.copy((w if fresh else game)/n,out/n)
        size=lambda q:sum((out/n).stat().st_size for n in q); e['z']=[size([e['bin']]),size(e['hi']),size(e['lo'])]
    if out!=game:
        for f in out.glob('look-*'):
            if f.name not in keep: f.unlink()
    return L
def crowd(game,out):
    """crowd-<hash>: the people around the stage, one file with figures and moves and two pictures. Fresh ones are read from $CROWD100. Without them, crowd100.json and the files in the game folder are kept."""
    w=pathlib.Path(os.environ.get('CROWD100','/home/claude/x100/crowd/pack')); l=w/'list.json'; fresh=l.exists(); L=json.loads((l if fresh else HERE/'crowd100.json').read_text())
    if fresh: (HERE/'crowd100.json').write_text(json.dumps(L,indent=1)+'\n')
    for n in L.values():
        if not (out/n).exists(): shutil.copy((w if fresh else game)/n,out/n)
    if out!=game:
        for f in out.glob('crowd-*'):
            if f.name not in L.values(): f.unlink()
    return L
LOOKS={}; CROWD={}; BASEJS={}; PICS=None; OLD={}
def spare(s,out):
    """tables only the studio's Before view reads go to their own file"""
    i=s.index('var fE={tone:"')+7; j=s.index('};',i)+1; f=dict(re.findall(r'(\w+):"([A-Za-z0-9+/=]*)"',s[i:j])); k=s.index('var h6={index:"')+7; m=s.index(']}',k)+2
    if not f: return s
    idx=re.search(r'index:"([^"]*)"',s[k:m]).group(1); pts=re.findall(r'"([^"]*)"',s[k:m][s[k:m].index('points:['):]); assert len(f)>40 and len(pts)==2
    d=json.dumps(dict(f=f,i=idx,p=pts),separators=(',',':')).encode(); n='old74-'+hashlib.sha256(d).hexdigest()[:10]+'.json'
    for g in out.glob('old74-*.json'): g.unlink()
    (out/n).write_bytes(d); OLD['name']=n
    a,b=sorted([(i,j,'{}'),(k,m,'{index:"",points:["",""]}')]); return s[:a[0]]+a[2]+s[a[1]:b[0]]+b[2]+s[b[1]:]
GIF='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='
def page(i,css):
    """index.html: pictures out of the page, phone sizes, the title art behind the loader. Safe to run on its own output."""
    i=re.sub(r'(<div class="portrait"><img src=")data:image/png;base64,[A-Za-z0-9+/=]+(")',lambda m:m.group(1)+GIF+m.group(2),i)
    i=re.sub(r'\.animeTile\[data-sheet="\d+"\]\{(?:--full55|background-image):url\([^)]*\)\}','',i)
    i=re.sub(r'url\((?:thumbs-551201080470|art/grid-[0-9a-f]+)\.webp\)',f"url(art/{css['grid']})",i); i=re.sub(r'url\((?:skyline-c6a290586025|art/city-[0-9a-f]+)\.webp\)',f"url(art/{css['city']})",i)
    i=i.replace('background-size:200% 200%;background-position:var(--col) var(--row);background-image:var(--full55)','background-size:100% 100%;background-position:0 0;background-image:var(--full55)')
    i=re.sub(r'<style id="s74">.*?</style>','',i,flags=re.S); st=(HERE/'page74.css').read_text().replace('TINY',css['tiny']).replace('GRIDM',css['gridm']).replace('GRID74',css['grid']).replace('CITYM',css['citym']).replace('CITY',css['city'])
    # a blocked visit counter, or a script some in-app browser puts on the page, must not make the arcade say that the game did not load
    x=' const fail=()=>done(false);\n const assets=event=>{ if(event.target?.matches?.("script[src]"))fail() };\n'
    y=' const own=/\\/fight-[0-9a-f]{12}\\.js/;\n const fail=event=>{ if(event?.type==="error"&&!own.test(event.filename||""))return; done(false) };\n const assets=event=>{ if(event.target?.matches?.("script[src]")&&own.test(event.target.src))done(false) };\n'
    assert i.count(x)+i.count(y)==1; i=i.replace(x,y)
    # the people whose work is in here are named where players can find them
    i=re.sub(r'\n? ?<a id="credits100".*?</a>','',i,flags=re.S); k=i.index('</section>',i.index('id="titleScreen"')); i=i[:k]+'<a id="credits100" href="CREDITS.txt" target="_blank" rel="noopener">Credits</a>\n'+i[k:]
    assert i.count('</head>')==1; return i.replace('</head>','<style id="s74">'+st+'</style></head>')
if __name__=='__main__':
    game=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else game
    bodies(game,out); s=build(game,out); h='fight-'+hashlib.sha256(s.encode()).hexdigest()[:12]+'.js'
    for f in out.glob('fight-*.js'):
        if out!=game and f.name!=BASE and f.name!='fight-460894894777.js': f.unlink()
    (out/h).write_text(s)
    (out/'CREDITS.txt').write_text((HERE/'CREDITS.txt').read_text())
    i=(game/'index.html').read_text(); i=re.sub(r'fight-[0-9a-f]{12}\.js',h,i).replace('data-study="59-local"','data-study="60"'); i=page(i,PICS[2]); (out/'index.html').write_text(i); print(h,len(s)//1024,'KB, page',len(i)//1024,'KB')
