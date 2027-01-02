# locks100.py : dreads, braids and long loose hair for the new heads, as ropes the game lets swing and rest on the clothes
import sys,numpy as np; sys.path[:0]=['/home/claude/x100/py','/home/claude/n3/m4']
from crayon75 import nrm,cKDTree,lin,SLOTS,SI,vnorm
from hairpack import describe
import balls88
rgb=lambda *c:tuple(float(v) for v in lin(np.array(c,float)/255.))
class Head:
    """the head in its own frame: how far it reaches in every direction, and everything hair can lie on"""
    def __init__(s,S,SN,X,F,W,p,eye,chin):
        s.S=S-p; s.SN=SN; B=X-p; N=vnorm(X,F); arms=[SI[a+t] for a in('Arm0','Arm1','Fore0','Fore1','Hand') for t in'RL']; k=W[:,arms].sum(1)<.6; up=s.S[:,1]>chin-p[1]-.03; s.TX=np.vstack([B[k],s.S[up]]); s.TN=np.vstack([N[k],SN[up]]); s.tree=cKDTree(s.TX); s.eye=eye-p[1]; s.chin=chin-p[1]; s.top=float(s.S[:,1].max()); m=np.abs(s.S[:,1]-s.eye+.01)<.012; s.zc=float((s.S[m,2].min()+s.S[m,2].max())/2); e=s.S[np.abs(s.S[:,1]-s.eye+.012)<.03]; i=np.abs(e[:,0]).argmax(); s.ear=(s.eye+.012,s.eye-.040,float(e[i,2])); s.ex=float(np.abs(e[:,0]).max()); c=s.S[s.S[:,1]>s.chin]; s.sa=np.arctan2(c[:,0],c[:,2]-s.zc); s.sy=c[:,1]; s.sr=np.hypot(c[:,0],c[:,2]-s.zc); m=(np.abs(B[:,0])<.03)&(B[:,1]>s.chin-.30); s.back=float(B[m,2].min()); s.field=balls88.field(X,F,W,arms,log=False); near=np.array([[x,y,z] for x in(-.12,0,.12) for y in(s.chin-.10,s.chin-.25) for z in(-.12,.12)])+p; s.balls,_=balls88.balls(X,F,N,1.25,18,near,log=False)
    def rad(s,th,y): d=np.abs((s.sa-th+np.pi)%(2*np.pi)-np.pi)*.09; m=np.hypot(d,s.sy-y); i=np.argsort(m)[:10]; return float(np.median(s.sr[i]))
    def on(s,th,y,off=0.): r=s.rad(th,y)+off; return np.array([np.sin(th)*r,y,s.zc+np.cos(th)*r])
    def out(s,P,off,rounds=6,k0=1,soft=.5):
        P=np.array(P,float)
        for q in range(rounds):
            d,j=s.tree.query(P,k=6); w=1/(d+2e-3); w/=w.sum(1,keepdims=True); c=(s.TX[j]*w[...,None]).sum(1); nn=nrm((s.TN[j]*w[...,None]).sum(1)); h=((P-c)*nn).sum(1); go=np.maximum(0,off-h)*(d[:,0]<.07); go[:k0]=0; P=P+nn*go[:,None]
            if q<rounds-1: Z=P.copy(); Z[1:-1]=.25*P[:-2]+.5*P[1:-1]+.25*P[2:]; a=P[0].copy(); P=P*(1-soft)+Z*soft; P[0]=a
        return P
def curve(W,n=60):
    from scipy.interpolate import PchipInterpolator as Pc
    W=np.asarray(W,float); u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(W,axis=0),axis=1))]; g=np.linspace(0,u[-1],n); return np.stack([Pc(u,W[:,i])(g) for i in range(3)],1)
def length(P): return float(np.linalg.norm(np.diff(P,axis=0),axis=1).sum())
def points(P,K): L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; g=L[-1]*np.linspace(0,1,K); return np.stack([np.interp(g,L,P[:,i]) for i in range(3)],1)
def rope(P,K,w,t,cross,tone,thin,rng,cuff=0.,deep=1.,th=None): R=points(P,K); a=np.arctan2(R[0,0],R[0,2]) if th is None else th; return dict(rest=R,w=w,th=t,R=cuff,turns=cross,phase=float(rng.uniform(0,3)),radial=thin,tone=tone,seed=float(rng.random()),out=(np.sin(a),.05,np.cos(a)),deep=deep)
def fall(c,th,y0,x1,y1,off,zb,lift=0.):
    """out of the scalp, over the skull, down the back of the shoulders"""
    nape=c.ear[1]-.005; P=[c.on(th,y0,-.006)]; r=c.rad(th,y0)
    for y in np.linspace(y0-.012,nape,7): r=max(r*.985 if y<c.ear[0] else r,c.rad(th,y)); f=np.clip((y0-y)/.03,0,1); P.append(np.array([np.sin(th)*(r+off*f+lift*f),y,c.zc+np.cos(th)*(r+off*f+lift*f)]))
    ysh=c.chin-.085; p=P[-1]
    if y1<ysh-.03: P.append(np.array([p[0]*.55+x1*.45,nape*.5+ysh*.5,min(p[2],zb+.012)*.6+zb*.4])); P.append(np.array([x1,ysh-.06,zb])); P.append(np.array([x1*1.03,min(y1,ysh-.09),zb+.012]))
    else: P.append(np.array([p[0]*.75+x1*.25,min(nape-.02,(nape+y1)/2),p[2]*.7+zb*.3])); P.append(np.array([x1,y1,p[2]*.4+zb*.6]))
    return c.out(curve(P),off,rounds=7)
def side(c,sg,th,dy,x1,x2,y1,off,z1=.10,i=0):
    """from behind the ear forward over the shoulder to the chest"""
    a=c.on(sg*th,c.ear[0]+dy,-.004); e=np.array([sg*(c.ex+.012+.006*i),c.ear[1]+.028,c.ear[2]-.012-.010*i]); ysh=c.chin-.075; s1=np.array([sg*(x1*.88),ysh+.045,c.ear[2]+.012]); s2=np.array([sg*x1,ysh-.035,z1*.68]); s3=np.array([sg*x2,y1,z1]); return c.out(curve([a,(a+e)/2+np.array([sg*.012,0,0]),e,s1,s2,s3]),off,rounds=8)
HOLD=[0,260,110,28,5,1.2,.5,.3]
def pack(L,col,kind,K,segs,sides,pad,bulge=.30,shine=.55,heavy=.95,hold=HOLD,drag=3.0,hang=.35,skull=None,bend=.95,rub=.06):
    d=describe([l['rest'] for l in L],L,col,K=K,segs=segs,sides=sides,hold=hold,heavy=heavy,pad=pad,drag=drag,hang=hang,skull=skull or ((0,.050,-.004,.098),)); d.update(rope=kind,bulge=bulge,shine=shine,bend=bend,rub=rub); return d
TONE=dict(dark=[rgb(15,11,10),rgb(29,19,16),rgb(43,28,23),rgb(62,41,33)],black=[rgb(17,14,14),rgb(34,26,24),rgb(58,38,30),rgb(92,62,46)],blue=[rgb(12,13,20),rgb(14,34,96),rgb(22,62,190),rgb(70,120,235)],honey=[rgb(16,12,11),rgb(40,26,18),rgb(196,142,66),rgb(232,190,110)],brown=[rgb(22,15,12),rgb(54,34,25),rgb(92,58,38),rgb(140,94,62)])
def dreads(c,rng,o):
    """ropes from the back of the head, and if asked for also over the shoulders and beside the face"""
    L=[]; K=8; ln=o.get('len',.35); w=o.get('w',.0122); t=w*.88; end=c.ear[1]-ln; cap=o.get('cap'); top=c.eye+.018 if cap else c.top-.030; rows=((9,top,1.16,.110,.0150,-.032,1.,0.),(9,top-.028,1.22,.120,.0105,-.016,.75,.030),(8,top-.055,1.18,.112,.0080,-.006,.5,.055)); cross=.032
    if not cap: rows=((8,c.top-.016,1.2,.100,.0165,-.040,1.,-.01),)+rows
    for n,y0,span,dx,off,dz,dp,dy in rows:
        for i in range(n): u=((i)/(n-1)-.5)*2; th=np.pi+u*span; yy=max(c.ear[1]+.012,y0-.030*abs(u)**1.5+rng.normal(0,.005)); P=fall(c,th,yy,-u*dx+rng.normal(0,.005),end+dy+.055*abs(u)**1.5+rng.uniform(-.03,.035),off,c.back+dz+.012*abs(u)); q=rng.uniform(.88,1.14); L.append(rope(P,K,w*q,t*q,length(P)/cross,float(np.clip(rng.normal(o.get('tone',.46),.07),.05,.95)),.80,rng,deep=dp))
    if o.get('where')=='all':
        for sg in(1,-1):
            for i,(dy,th,x1,x2,dd) in enumerate(((.020,1.50,.085,.088,.10),(.024,1.66,.100,.104,.06),(.020,1.82,.118,.124,.09),(.014,1.98,.136,.144,.05))): 
                P=side(c,sg,th,dy+(0 if cap else .030),x1,x2,c.chin-.12-ln*.45+dd*.5,.0125,.105-.012*i,i); q=rng.uniform(.9,1.1); L.append(rope(P,K,w*q,t*q,length(P)/cross,float(np.clip(rng.normal(o.get('tone',.46),.07),.05,.95)),.78,rng,th=sg*1.1))
            if not cap:
                for i,(th,dy) in enumerate(((1.05,.052),(1.28,.046))): a=c.on(sg*th,c.eye+dy,-.004); b=np.array([sg*(c.ex+.008),c.eye-.01,c.ear[2]+.045-.02*i]); d_=np.array([sg*(c.ex+.004+.01*i),c.chin-.005-.03*i,c.ear[2]+.040-.02*i]); P=c.out(curve([a,(a+b)/2+np.array([sg*.018,.004,.006]),b,d_]),.0105,rounds=6); L.append(rope(P,K,w*.95,t*.95,length(P)/cross,float(np.clip(rng.normal(o.get('tone',.46),.07),.05,.95)),.80,rng,th=sg*.9))
    return pack(L,TONE[o.get('col','black')],3,K,(70,42),(10,7),.0115)
def braids(c,rng,o):
    """plaits behind the ears that fall on the chest, or a whole head of them"""
    L=[]; K=9; ln=o.get('len',.35); w,t=o.get('w',.0118),o.get('w',.0118)*.8; lobe=.022
    if o.get('where')=='sides':
        for sg in(1,-1): P=side(c,sg,1.75,.004,.082,.088,c.chin-.02-ln*.75,.0115,.110,0); L.append(rope(P,K,w*1.15,t*1.15,length(P)/lobe,.2,.66,rng,th=sg*1.1)); P=side(c,sg,1.95,.000,.102,.112,c.chin-ln*.62,.0115,.100,1); L.append(rope(P,K,w*1.05,t*1.05,length(P)/lobe,.2,.66,rng,th=sg*1.1))
    else:
        for n,y0,span,dx,off,dz,dp,dy in((10,c.top-.030,1.15,.118,.0145,-.030,1.,0.),(10,c.ear[0]+.045,1.22,.128,.0100,-.012,.7,.025)):
            for i in range(n): u=(i/(n-1)-.5)*2; P=fall(c,np.pi+u*span,y0-.03*abs(u)**1.5,-u*dx,c.ear[1]-ln+dy+.05*abs(u)**1.5+rng.uniform(-.02,.03),off,c.back+dz+.012*abs(u)); L.append(rope(P,K,w,t,length(P)/lobe,float(rng.choice(o.get('tones',(.2,.3)))),.66,rng,deep=dp))
    return pack(L,TONE[o.get('col','black')],1,K,(84,48),(9,7),.0110,bulge=.34,shine=.6,heavy=1.25,drag=2.4,hold=[0,260,130,46,14,5,2.4,1.4,.9])
def tails(c,rng,o):
    """ropes gathered high on the head that spread out and hang: one tail behind, or one on each side"""
    L=[]; K=8; ln=o.get('len',.40); w=o.get('w',.0115); n=o.get('n',16); sides=o.get('sides',(1,-1)); kind=o.get('kind'); B=[]
    for sg in sides:
        root=np.array([sg*.072,c.top-.012,c.zc-.020]) if sg else np.array([0.,c.top-.004,c.zc-.060]); ax=nrm(np.array([sg*.9,.75,-.15])) if sg else nrm(np.array([0,.62,-.8])); B.append(root+ax*.012)
        for i in range(n):
            a=i/n*2*np.pi+rng.normal(0,.15); q=nrm(np.cross(ax,[0,0,1.])); v=np.cross(ax,q); sp=rng.uniform(.30,1.); d=nrm(ax*1.1+(q*np.cos(a)+v*np.sin(a))*.75*sp); p0=root+(q*np.cos(a)+v*np.sin(a))*.012; p1=root+ax*.030+d*.030; h=rng.uniform(.035,.060); p2=p1+d*np.array([1,.3,1])*h+np.array([0,.012,0]); p3=p2+np.array([d[0]*.030,-.05,d[2]*.030]); dr=ln*rng.uniform(.80,1.08); p4=p3+np.array([d[0]*.012,-dr*.45,d[2]*.012]); p5=p4+np.array([0,-dr*.5,0]); P=c.out(curve([p0,p1,p2,p3,p4,p5]),.0105,rounds=6,k0=6); L.append(rope(P,K,w*rng.uniform(.9,1.12),w*.86,length(P)/(.030 if kind=='dreads' else .021),float(np.clip(rng.normal(.4,.08),.1,.9)) if 'tones' not in o else float(rng.choice(o['tones'])),.78,rng,th=np.arctan2(d[0],d[2])))
    return pack(L,TONE[o.get('col','black')],3 if kind=='dreads' else 1,K,(64,40),(9,7),.0110,hold=[0,340,190,60,14,4,1.5,.8]),B
def make(o,c,seed=5):
    rng=np.random.default_rng(seed); k=o['kind']
    if o.get('style')=='tails': d,B=tails(c,rng,o)
    elif k=='dreads': d=dreads(c,rng,o)
    else: d=braids(c,rng,o)
    d['sdf']=c.field; return d
def lock(P,K,w,t,R,turns,ph,ring,tone,rng,deep=1.,th=None): Q=points(P,K); a=np.arctan2(Q[0,0],Q[0,2]) if th is None else th; return dict(rest=Q,w=w,th=t,R=R,turns=turns,phase=ph,radial=ring,tone=tone,seed=float(rng.random()),out=(np.sin(a),.05,np.cos(a)),deep=deep)
LOOSE=dict(red=[rgb(40,11,9),rgb(98,26,15),rgb(150,46,22),rgb(212,96,40)],blonde=[rgb(70,44,20),rgb(168,112,42),rgb(222,172,82),rgb(250,220,150)],brown=[rgb(24,13,9),rgb(70,36,22),rgb(128,68,38),rgb(196,112,58)],prism=[rgb(30,9,44),rgb(84,26,122),rgb(126,52,172),rgb(16,126,84)])
def smooth(c,P,off,K0=3): return c.out(curve(P),off,rounds=7,k0=K0)
def mane(c,rng,o):
    """loose hair all round the head, waves or ringlets, over the shoulders and down the back"""
    L=[];G=[]; K=7; ln=o.get('len',.36); ring=o.get('ring',0.); vol=o.get('vol',.020); w0=o.get('w',.013); R0=o.get('R',.008); turn=o.get('turn',.15); n=o.get('n',(30,28,22)); face=o.get('face',1.02); two=o.get('two'); ysh=c.chin-.075
    def way(th,y0,off,y1):
        s=(th+np.pi)%(2*np.pi)-np.pi; a=abs(s); P=[c.on(th,y0,-.004)]; r=c.rad(th,y0); low=c.ear[1]-.010; t2=s if a>1.45 else np.sign(s)*(a+(1.55-a)*.62)
        for q,y in enumerate(np.linspace(y0-.010,low,6)): f=(q+1)/6; z=s+(t2-s)*f; r=max(r*.99,c.rad(z,max(y,c.ear[1]))); k=np.clip((y0-y)/.04,0,1)**.6; P.append(np.array([np.sin(z)*(r+off*k),y,c.zc+np.cos(z)*(r+off*k)]))
        p=P[-1]; fr=a<2.0; X1=np.sign(s)*(.105+.030*(2.0-a)) if fr else p[0]*1.18; zb=.072 if fr else c.back-.014-off*.6; P.append(np.array([p[0]*.55+X1*.45,(low+ysh)/2,p[2]*.6+(zb if not fr else .02)*.4])); P.append(np.array([X1,ysh-.030,zb*.75 if fr else zb])); P.append(np.array([X1*1.02,min(y1,ysh-.06),zb+(.030 if fr else .006)])); return smooth(c,P,.006+off*.35,1)
    for q,(m,y,off,dp) in enumerate(((n[0],c.top-.020,vol,1.),(n[1],c.eye+.060,vol*.62,.85),(n[2],c.eye+.030,vol*.3,.6))):
        for i in range(m):
            th=face+(2*np.pi-2*face)*(i+.5+rng.uniform(-.4,.4))/m; s=abs((th+np.pi)%(2*np.pi)-np.pi); yy=min(y,c.top-.012)-(.016 if s<1.4 else 0)+rng.uniform(-.012,.012); P=way(th,yy,off*rng.uniform(.85,1.15),c.ear[1]-ln*rng.uniform(.82,1.06)+(.05 if s<1.7 else 0)); l=length(P); tn=(float(rng.uniform(.62,1.)) if (np.sin(th)*two>.15) and rng.random()<.8 else float(rng.choice([0,0,.15]))) if two else float(rng.choice([0,0,.12,.35,.6])); L.append(lock(P,K,w0*rng.uniform(.8,1.2),rng.uniform(.0030,.0046) if not ring else w0*.55,R0*rng.uniform(.8,1.2),l/(turn*rng.uniform(.92,1.08)),float(1.9*np.sin(1.5*th+q)+q*.9+rng.normal(0,.3)) if not ring else float(rng.uniform(0,6.28)),ring,tn,rng,dp))
    for i in range(0,len(L),4): G.append(L[i]['rest'])
    return describe(G,L,LOOSE[o['col']],K=K,segs=(40,24) if not ring else (60,34),sides=(6,4),few=int(len(L)*.62),heavy=1.0 if not ring else .8,pad=.006,hold=[0,70,44,26,15,9,6] if not ring else [0,90,60,40,26,16,11],drag=3.0,hang=.5)
def pony(c,rng,o):
    """a tail from high behind the crown"""
    L=[];G=[]; K=8; ln=o.get('len',.42); ring=o.get('ring',0.); w0=o.get('w',.013); R0=o.get('R',.010); turn=o.get('turn',.15); n=o.get('n',64); W_=o.get('wide',1.); root=np.array([0.,c.top-.006+o.get('up',0.),c.zc-.070]); ax=nrm(np.array([0,o.get('rise',.55),-.84])); q=np.array([1.,0,0]); v=np.cross(ax,q); fat=o.get('fat',1.)
    for i in range(n):
        a=rng.uniform(0,2*np.pi); sp=rng.uniform(.05,1.)**.5*fat; d=nrm(ax+(q*np.cos(a)+v*np.sin(a))*.62*sp); p0=root+(q*np.cos(a)+v*np.sin(a))*.010*sp; p1=root+ax*.026+d*.014; p2=p1+d*np.array([W_,.5+.25*(W_-1),1])*.050; p3=p2+np.array([d[0]*.040*W_,-.055,-.010*sp]); dr=ln*rng.uniform(.72,1.06); p4=np.array([p3[0]*1.15,p3[1]-dr*.45,min(p3[2]+.010,c.back-.012-.018*sp)]); p5=np.array([p3[0]*1.10+rng.normal(0,.008),p4[1]-dr*.5,min(p4[2]+.012,c.back-.010-.014*sp)]); P=smooth(c,[p0,p1,p2,p3,p4,p5],.008,8); l=length(P); L.append(lock(P,K,w0*rng.uniform(.8,1.2),rng.uniform(.0032,.0050) if not ring else w0*.55,R0*rng.uniform(.8,1.25),l/(turn*rng.uniform(.9,1.1)),float(a*1.3+rng.normal(0,.3)),ring,float(rng.choice([0,0,.15,.35,.65])),rng,1. if sp>.45 else .7,th=np.pi if abs(d[0])<.2 else np.arctan2(d[0],d[2])))
    for sg in(1,-1):      # strands left out beside the face
        for j in range(o.get('frame',0)):
            th=sg*(.98+.15*j); a_=c.on(th,c.eye+.060-.012*j,-.003); b_=np.array([sg*(c.ex+.008),c.eye+.004,c.ear[2]+.056-.016*j]); d_=np.array([sg*(c.ex+.006+.004*j),c.chin+.016,c.ear[2]+.058-.018*j]); e_=np.array([sg*(c.ex*.90+.006*j),c.chin-.050-.030*j,c.ear[2]+.066-.018*j]); P=c.out(curve([a_,(a_+b_)/2+np.array([sg*.010,0,.005]),b_,d_,e_]),.0065,rounds=7,k0=1); l=length(P); L.append(lock(P,K,w0*.85,.0034,R0*.8,l/(turn*1.05),float(rng.uniform(0,6.28)),ring,float(rng.choice([0,.15,.35])),rng,1.,th=sg*.9))
    for i in range(0,len(L),4): G.append(L[i]['rest'])
    return describe(G,L,LOOSE[o['col']],K=K,segs=(46,28),sides=(6,4),few=int(n*.62),heavy=1.0,pad=.006,hold=[0,420,180,60,24,12,7,4],drag=3.0,hang=.5)
_make=make
def make(o,c,seed=5):
    if o['kind'] in('mane','pony'): d=globals()[o['kind']](c,np.random.default_rng(seed),o); d['sdf']=c.field; return d
    d=_make(o,c,seed)
    if o['kind'] in('dreads','braids'): d['sdf']=c.field      # ropes lie on neck, shoulders and back instead of falling through them
    return d
