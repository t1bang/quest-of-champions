# polish90.py : the second pass over a finished fighter, just before he is packed. everything is in the game's rest place
from wrist90 import *
import atlas90,time,os,pickle
MAS=None; HOOKS=[]
def hollows(name,P,tex,r):
    import pit92; return pit92.pits(name,P,tex,r)
HOOKS.append(hollows)
def collars(name,P,tex,r):
    import collars as c; return c.edges_(name,P,tex,r)
HOOKS.insert(0,collars)
def bands(name,P,tex,r):
    import collars as c; return c.follow(name,P,tex,r)
HOOKS.append(bands)
def tips(name,P,tex,r):
    import trim90; return trim90.horned(name,P,tex,r)
HOOKS.append(tips)
def seats(name,P,tex,r):
    import seat90
    if os.environ.get('PRE'): pickle.dump((name,P,tex),open(f'/tmp/m90/pre_{name}.pkl','wb')); raise SystemExit('kept what comes before the seat')
    if name=='tone': import cling90,crotch91,strap91; P,tex=strap91.strap(name,P,tex,r); P,tex=crotch91.strip(name,P,tex,r); P=cling90.tuck(name,cling90.skirt(name,P))      # a clean strip between the legs, then the shirt that hangs with them
    P,tex=seat90.seat(name,P,tex,r)
    return P,tex
HOOKS.append(seats)
def under(name,P,tex,r):
    import inner90; P,tex=inner90.inner(name,P,tex,r)
    if name=='tone':      # what lies behind his trousers is as black as they are
        pa=[p for p in P if p['name']=='pants'][0]; T_=tex['base'].shape[0]; tex={k:(np.array(v) if k!='have' else v) for k,v in tex.items()}; yy,xx,t,w=texels(pa['uv'],pa['F'],T_); g=(pa['G'][pa['F'][t]]*w[...,None]).sum(1); c=tex['base'][yy,xx].astype(float); l=c@np.array([.3,.6,.1]); sat=(c.max(1)-c.min(1))/np.maximum(1e-4,c.max(1)); md=np.median(c[(sat<.4)],0); ml=float(md@np.array([.3,.6,.1])); m=(g[:,1]>.50)&(g[:,1]<1.03)&(np.abs(g[:,0])<.17)&((l>1.35*ml)|(sat>.45)); h=.86+.28*np.random.default_rng(3).random(int(m.sum())); tex['base'][yy[m],xx[m]]=md[None]*h[:,None]; print('   trousers inside: light texels darkened',int(m.sum()),'cloth',md.round(4)); BLK=md*.95
        for p in P:
            if not p['name'].startswith('inner'): continue
            c=p['G'][p['F']].mean(1); k=~((c[:,1]>1.64)&(np.abs(c[:,0])<.24)); print('   lining: faces left out at the neck',int((~k).sum()),'of',len(k)); p['F']=p['F'][k]      # the hood is closed round the neck
            if not len(p['F']): continue
            N_=vn_(p['G'],p['F']); p['G']=p['G']-N_*(.016*np.clip((1.24-p['G'][:,1])/.06,0,1)*np.clip((p['G'][:,1]-.955)/.02,0,1))[:,None]      # it stays under shirt and trousers
            yy,xx,t,w=texels(p['uv'],p['F'],p['T']); g=(p['G'][p['F'][t]]*w[...,None]).sum(1); m=g[:,1]<.970; o=p['own']={k:v.copy() for k,v in p['own'].items()}; o['base'][yy[m],xx[m]]=BLK[None]*(.86+.28*np.random.default_rng(4).random(int(m.sum())))[:,None]; o['mat'][yy[m],xx[m],1]=.9; o['mat'][yy[m],xx[m],0]=np.minimum(o['mat'][yy[m],xx[m],0],.38+.42*np.clip((np.abs(g[m,0])-.055)/.03,0,1))
        P=[p for p in P if len(p['F'])]
    return P,tex
HOOKS.append(under)
from cling90 import cling
HOOKS.append(cling)
def sheet(P,tex,log=True,T=2048):
    """lays the paint out again so the new, finer pieces find room"""
    C=[]
    for p in P:
        if 'own' in p: C+=atlas90.cut(p,p['own'],p['T'],pad=3)
        else: C+=atlas90.cut(p,tex,T,pad=3 if len(p['F'])>400 else 2)
    left=atlas90.place(C,T); k=1.
    while left:      # no room: the least looked-at pieces get a little smaller
        k*=.93; print('   no room, cloth is laid out at',round(k,2)); C2=[]
        for p in P:
            if 'own' in p or p['name'] in('skin','handL','handR'): continue
        C=[]
        for p in P:
            if 'own' in p and not p['name'].startswith('hand'): C+=atlas90.cut(p,p['own'],p['T'],pad=2); continue
            src,S=(p['own'],p['T']) if 'own' in p else (tex,T); q=k if p['name'] not in('body','skin') else k**.5; S2=int(round(S*q)); key=(id(src),S2)
            if key not in SMALL: SMALL[key]={a:cv2.resize(np.asarray(src[a],np.float32),(S2,S2),interpolation=cv2.INTER_AREA) for a in('base','nrm','mat')}
            C+=atlas90.cut(p,SMALL[key],S2,pad=2)
        left=atlas90.place(C,T)
        if k<.6: raise SystemExit('no room at all')
    t=atlas90.paint(C,T); n=np.linalg.norm(t['nrm'],axis=2,keepdims=True); t['nrm']=t['nrm']/np.maximum(1e-6,n); SMALL.clear(); return t
SMALL={}; LAST=[]
def neckskin(old):
    """the skin the neck of the head goes along with: the renewed one, not the one it was cut from"""
    n=[p['name'] for p in LAST[0]]; q=LAST[0][n.index('skin')] if 'skin' in n else None; ok=q is not None and 'X' in q and len(q['X'])==len(q['W']) and np.isfinite(q['X']).all(); print('   neck goes along with the renewed skin' if ok else '   neck goes along with the old skin'); return q if ok else old
def neckfit(G,P,off):
    import neck90; return neck90.fit(G,P,off,LAST[0])
def necktone(tex,G,P,off):
    import neck90; neck90.tone(tex,G,P,off,LAST[0],LAST[1])
def body(name,P,tex,r,log=True):
    global MAS
    if MAS is None: MAS=masters()
    t0=time.time(); P=[dict(p) for p in P]; tex={q:np.asarray(tex[q],np.float32) if q!='have' else tex[q] for q in tex}
    for f in HOOKS: P,tex=f(name,P,tex,r)
    P,bind,fist=wrists(name,P,tex,r,MAS,log)
    # how far the front of the fist is from the wrist joint
    s='R'; fr=frame(r,s); kn=float(np.linalg.norm(bind['MiddleR'][0]-bind['HandR'][0]))+.0165*float(np.linalg.norm(bind['MiddleR'][0]-bind['HandR'][0]))/.15
    if os.environ.get('KEEP'): pickle.dump([{k:p.get(k) for k in('name','G','GN','W','F','uv','own','T')} for p in P],open(f'/tmp/m90/P_{name}.pkl','wb'))
    tex=sheet(P,tex,log); LAST[:]=[P,tex]; print('   second pass',name,round(time.time()-t0,1),'s, triangles',sum(len(p['F']) for p in P)); return P,tex,dict(bind=bind,fist={k:[round(float(v),5) for v in q] for k,q in fist.items()},knuckle=round(kn,4))

def neckgrid(skirt,p):
    import skirt90; return skirt90.grid(skirt,p)
def neckrows(P,off,Xb,N,uv,h):
    import skirt90; skirt90.paint(P,off,Xb,N,uv,h)

def heads(k,h):
    """small things on the heads of the first four"""
    if k=='toneb': import strays; h=strays.stray(h)
    return h
