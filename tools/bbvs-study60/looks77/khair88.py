# khair88.py k : braids, dreads and locks of the five, laid over their own heads and shoulders, in the head's own frame of the game (metres)
import sys; from khair77 import *
from hairpack import describe
class Ctx:
    def __init__(s,k):
        s.k=k; s.h=HEAD[k]; s.r,s.pl,s.p,s.R,s.gm=frame_(k); X,F,H_=bodyof(k,s.p,s.R); N=vnorm(X,F); s.H=H_; sk=[p for p in H_['parts'] if p['name']=='skin'][0]; S=s.gm(sk['X']); SN=vnorm(S,sk['F']); s.skin=(S,SN); lm,Q=lm_(s.h); f=lambda r_:float(s.gm(np.array([[0,(Q-r_)/U,.1]]))[0,1]); s.eye,s.mouth,s.chin=f(lm[[33,263],1].mean()),f(lm[[13,14],1].mean()),f(lm[152,1]); b0,b1,t0,t1=head75.EARBOX[s.h]; e=s.gm(np.array([[0,(Q-t0)/U,((b0+b1)/2-Q/2)/U],[0,(Q-t1)/U,((b0+b1)/2-Q/2)/U]])); s.ear=(float(e[0,1]),float(e[1,1]),float(e[0,2])); s.top=float(S[:,1].max()); m=np.abs(S[:,1]-s.ear[0]-.02)<.012; s.zc=float((S[m,2].min()+S[m,2].max())/2); up=S[:,1]>s.chin-.03
        s.tree=cKDTree(np.vstack([X,S[up]])); s.TX=np.vstack([X,S[up]]); s.TN=np.vstack([N,SN[up]]); s.st=cKDTree(S); m=(np.abs(X[:,0])<.02); s.back=float(X[m,2].min()) if m.any() else -.12
        print(k,'eye',round(s.eye,3),'chin',round(s.chin,3),'top',round(s.top,3),'ear',np.round(s.ear,3).tolist(),'middle',round(s.zc,3),'skull back',round(float(S[up,2].min()),3),'body back',round(s.back,3),'body',X.min(0).round(3).tolist(),X.max(0).round(3).tolist())
        # the skull as a height field round its own axis
        c=S[(S[:,1]>s.chin)]; s.sa=np.arctan2(c[:,0],c[:,2]-s.zc); s.sy=c[:,1]; s.sr=np.hypot(c[:,0],c[:,2]-s.zc); s.sP=c
    def rad(s,th,y):
        """how far the head reaches at angle th (0 is the face) and height y"""
        d=np.abs((s.sa-th+np.pi)%(2*np.pi)-np.pi)*.09; m=np.hypot(d,s.sy-y); i=np.argsort(m)[:10]; return float(np.median(s.sr[i]))
    def on(s,th,y,off=0.): r=s.rad(th,y)+off; return np.array([np.sin(th)*r,y,s.zc+np.cos(th)*r])
    def out(s,P,off,rounds=5,k0=1,soft=.5,hold=None):
        """nothing of a rope goes into head or body"""
        P=np.array(P,float); n=len(P)
        for q in range(rounds):
            d,j=s.tree.query(P,k=6); w=1/(d+2e-3); w/=w.sum(1,keepdims=True); c=(s.TX[j]*w[...,None]).sum(1); nn=nrm((s.TN[j]*w[...,None]).sum(1)); h=((P-c)*nn).sum(1); go=np.maximum(0,off-h)*(d[:,0]<.07); go[:k0]=0; P=P+nn*go[:,None]
            if q<rounds-1: Z=P.copy(); Z[1:-1]=.25*P[:-2]+.5*P[1:-1]+.25*P[2:]; P=P*(1-soft)+Z*soft; P[0]=P[0]
        return P
def curve(W,n=60):
    """an even line through a few points"""
    from scipy.interpolate import PchipInterpolator as Pc
    W=np.asarray(W,float); u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(W,axis=0),axis=1))]; g=np.linspace(0,u[-1],n); return np.stack([Pc(u,W[:,i])(g) for i in range(3)],1)
def length(P): return float(np.linalg.norm(np.diff(P,axis=0),axis=1).sum())
def points(P,K,p=1.):
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; g=L[-1]*np.linspace(0,1,K)**p; return np.stack([np.interp(g,L,P[:,i]) for i in range(3)],1)
def rope(P,K,w,t,cross,tone,thin,rng,cuff=0.,deep=1.,th=None):
    """one rope: half width, half depth, crossings, colour, how thin the end is, place of a gold cuff"""
    R=points(P,K); a=np.arctan2(R[0,0],R[0,2]); a=a if th is None else th; return dict(rest=R,w=w,th=t,R=cuff,turns=cross,phase=float(rng.uniform(0,3)),radial=thin,tone=tone,seed=float(rng.random()),out=(np.sin(a),.05,np.cos(a)),deep=deep)
def pack_(L,col,kind,K,segs,sides,hold,heavy,pad,bulge,shine=1.,drag=3.0,hang=.35,skull=None,bend=.95,rub=.06):
    d=describe([l['rest'] for l in L],L,col,K=K,segs=segs,sides=sides,hold=hold,heavy=heavy,pad=pad,drag=drag,hang=hang,skull=skull or ((0,.050,-.004,.098),)); d.update(rope=kind,bulge=bulge,shine=shine,bend=bend,rub=rub); return d
rgb=lambda *c:tuple(float(v) for v in lin(np.array(c,float)/255.))
def saa(c,rng):
    """long three-strand braids, black and honey: down the back, and a few over each shoulder"""
    L=[]; K=9; w,t=.0150,.0118; lobe=.0275; ysh=c.chin-.085; end=c.chin-.50; back=lambda x:c.back-.004
    def fall(th,y0,x1,y1,off,zb,face=False):
        nape=c.ear[1]-.005; P=[c.on(th,y0,-.006)]; r=c.rad(th,y0); 
        for y in np.linspace(y0-.012,nape,7): r=max(r*.985 if y<c.ear[0] else r,c.rad(th,y)); f=np.clip((y0-y)/.03,0,1); P.append(np.array([np.sin(th)*(r+off*f),y,c.zc+np.cos(th)*(r+off*f)]))
        p=P[-1]; P.append(np.array([p[0]*.55+x1*.45,nape*.55+ysh*.45,min(p[2],zb+.012)*.6+zb*.4])); P.append(np.array([x1,ysh-.05,zb])); P.append(np.array([x1*1.02,(ysh+y1)/2-.02,zb+.004])); P.append(np.array([x1*1.03,y1,zb+.010])); Q=curve(P); return c.out(Q,off,rounds=7)
    n=11
    for i in range(n):      # the outer curtain down the back
        u=(i/(n-1)-.5)*2; th=np.pi+u*1.22; P=fall(th,c.top-.035-.045*abs(u)**1.5+rng.normal(0,.004),-u*.158,end+.055*abs(u)**1.6+rng.uniform(-.012,.018),.0135,c.back-.030+.02*abs(u)); L.append(rope(P,K,w*rng.uniform(.95,1.06),t,length(P)/lobe,[2,1,0,2,1,1,2,0,1,2,1][i],.42,rng))
    n=10
    for i in range(n):      # what lies under it
        u=(i/(n-1)-.5)*2; th=np.pi+u*1.30; P=fall(th,c.ear[0]+.035+rng.normal(0,.006),-u*.150,end+.05+.05*abs(u)+rng.uniform(-.01,.03),.0085,c.back-.010); L.append(rope(P,K,w*.96,t,length(P)/lobe,[0,1,0,1,2,0,1,0,1,0][i],.42,rng,deep=.55))
    for sg in(1,-1):        # three on each side come forward over the shoulder
        for i,(y0,th,x1,x2,y1,tn) in enumerate(((c.ear[0]+.045,1.98,.108,.120,c.chin-.360,2),(c.ear[0]+.012,2.16,.134,.150,c.chin-.330,0),(c.ear[0]+.070,2.02,.088,.094,c.chin-.330,1))):
            ex=float(np.abs(c.skin[0][(np.abs(c.skin[0][:,1]-c.ear[0]+.02)<.02)&(np.abs(c.skin[0][:,2]-c.ear[2])<.03),0]).max()); a=c.on(sg*th,y0,-.006); b=c.on(sg*(th-.04),y0-.035,.012); e=np.array([sg*(ex+.012),c.ear[1]+.012,c.ear[2]-.022]); s1=np.array([sg*(x1*.80+.012*i),ysh+.050,c.ear[2]+.010]); s2=np.array([sg*x1,ysh-.030,.078]); s3=np.array([sg*x2*.98,(ysh+y1)/2-.02,.118]); s4=np.array([sg*x2,y1,.120]); P=c.out(curve([a,b,e,s1,s2,s3,s4]),.0125,rounds=8); L.append(rope(P,K,w*.94,t*.95,length(P)/lobe,tn,.40,rng,th=sg*1.2))
    col=[rgb(16,13,14),rgb(44,34,33),rgb(110,58,21),rgb(188,118,50)]
    return pack_(L,col,1,K,(92,54),(10,7),[0,260,110,30,5,1,.4,.3,.2],.95,.0125,.34)
def jay(c,rng):
    """thick dreads, black at the head and chestnut towards the ends, all behind the shoulders"""
    L=[]; K=8; ysh=c.chin-.085; end=c.chin-.315
    def fall(th,y0,x1,y1,off,zb):
        nape=c.ear[1]-.005; P=[c.on(th,y0,-.006)]; r=c.rad(th,y0)
        for y in np.linspace(y0-.012,nape,7): r=max(r*.985 if y<c.ear[0] else r,c.rad(th,y)); f=np.clip((y0-y)/.03,0,1); P.append(np.array([np.sin(th)*(r+off*f),y,c.zc+np.cos(th)*(r+off*f)]))
        p=P[-1]; P.append(np.array([p[0]*.55+x1*.45,nape*.5+ysh*.5,min(p[2],zb+.012)*.6+zb*.4])); P.append(np.array([x1,ysh-.06,zb])); P.append(np.array([x1*1.03,y1,zb+.012])); return c.out(curve(P),off,rounds=7)
    for n,y0,span,dx,off,dz,dp,dy in((9,c.top-.040,1.10,.108,.0150,-.034,1.,0.),(8,c.top-.075,1.22,.118,.0110,-.018,.8,.035),(8,c.ear[0]+.020,1.18,.112,.0080,-.008,.5,.055)):
        for i in range(n): u=((i+.5*(n==8)*0)/(n-1)-.5)*2; th=np.pi+u*span; P=fall(th,y0-.040*abs(u)**1.5+rng.normal(0,.005),-u*dx+rng.normal(0,.004),end+dy+.060*abs(u)**1.5+rng.uniform(-.022,.030),off,c.back+dz+.012*abs(u)); q=rng.uniform(.88,1.12); L.append(rope(P,K,.0128*q,.0112*q,length(P)/.032,float(np.clip(rng.normal(.46,.06),.30,.62)),.80,rng,deep=dp))
    col=[rgb(17,14,14),rgb(40,29,26),rgb(74,35,22),rgb(126,66,40)]
    return pack_(L,col,3,K,(70,42),(10,7),[0,260,110,28,5,1.2,.5,.3],.95,.0115,.30,shine=.55)
def lou(c,rng):
    """long brown plaited locks from under the hat, over the shoulders to the chest and down the back, some with gold cuffs"""
    L=[]; K=8; ysh=c.chin-.075; w,t=.0128,.0108; lobe=.0240; col=[rgb(27,17,14),rgb(66,43,35),rgb(44,28,23),rgb(98,66,50)]
    def fall(th,y0,x1,y1,off,zb):
        nape=c.ear[1]-.005; P=[c.on(th,y0,-.004)]; r=c.rad(th,y0)
        for y in np.linspace(y0-.012,nape,6): r=max(r,c.rad(th,y)); f=np.clip((y0-y)/.03,0,1); P.append(np.array([np.sin(th)*(r+off*f),y,c.zc+np.cos(th)*(r+off*f)]))
        p=P[-1]; P.append(np.array([p[0]*.5+x1*.5,nape*.5+ysh*.5,min(p[2],zb+.012)*.6+zb*.4])); P.append(np.array([x1,ysh-.06,zb])); P.append(np.array([x1*1.05,y1,zb+.014])); return c.out(curve(P),off,rounds=7)
    cu=lambda p:float(p); G={2:.62,5:.50,8:.74}
    for n,y0,span,dx,off,dz,dp,end in((11,c.ear[0]+.030,1.16,.150,.0150,-.034,1.,c.chin-.420),(9,c.ear[0]+.005,1.10,.135,.0095,-.014,.62,c.chin-.385)):
        for i in range(n): u=(i/(n-1)-.5)*2; th=np.pi+u*span; P=fall(th,y0+rng.normal(0,.004),-u*dx+rng.normal(0,.005),end+.055*abs(u)**1.5+rng.uniform(-.025,.040),off,c.back+dz+.018*abs(u)); q=rng.uniform(.90,1.12); L.append(rope(P,K,w*q,t*q,length(P)/lobe,0. if rng.random()<.6 else 1.,.62,rng,cuff=G.get(i,0.) if dp==1. else 0.,deep=dp))
    for sg in(1,-1):      # in front of the shoulders
        ex=float(np.abs(c.skin[0][(np.abs(c.skin[0][:,1]-c.ear[0]+.02)<.02)&(np.abs(c.skin[0][:,2]-c.ear[2])<.03),0]).max())
        for i,(dy,th,x1,x2,y1,cf) in enumerate(((.030,1.62,.098,.108,c.chin-.330,.60 if sg<0 else 0.),(.026,1.84,.120,.132,c.chin-.300,.80 if sg<0 else .55),(.022,2.04,.146,.160,c.chin-.260,0. if sg<0 else .72),(.012,2.20,.166,.186,c.chin-.215,0.))):
            a=c.on(sg*th,c.ear[0]+dy,-.004); e=np.array([sg*(ex+.014+.007*i),c.ear[1]+.030,c.ear[2]-.012-.012*i]); s1=np.array([sg*(x1*.86+.004*i),ysh+.045,c.ear[2]+.012-.004*i]); s2=np.array([sg*x1,ysh-.035,.070-.012*i]); s3=np.array([sg*x2,y1,.104-.014*i]); P=c.out(curve([a,(a+e)/2+np.array([sg*.012,.0,0]),e,s1,s2,s3]),.0125,rounds=8); q=rng.uniform(.92,1.10); L.append(rope(P,K,w*q,t*q,length(P)/lobe,0. if i%2 else 1.,.60,rng,cuff=cf,th=sg*1.1))
    return pack_(L,col,1,K,(84,48),(9,7),[0,240,110,28,5,1.2,.5,.3],1.0,.0115,.24,shine=.45)
def bos(c,rng):
    """red twisted locs, dark where they come out from under the cap: down the back over the hood, and a bunch on each side from behind the headphones to the chest"""
    L=[]; K=8; ysh=c.chin-.070; w,t=.0112,.0104; lobe=.0215; col=[rgb(15,10,10),rgb(48,13,12),rgb(118,20,16),rgb(156,34,24)]; ex=float(np.abs(c.skin[0][(np.abs(c.skin[0][:,1]-c.ear[0]+.02)<.02)&(np.abs(c.skin[0][:,2]-c.ear[2])<.03),0]).max()); em=(c.ear[0]+c.ear[1])/2; low=c.ear[1]
    tn=lambda:float(np.clip(rng.normal(.15,.05),.05,.28))
    def fall(th,y0,x1,y1,off,zb):
        nape=low-.010; P=[c.on(th,y0,-.005)]; r=c.rad(th,y0)
        for y in np.linspace(y0-.010,nape,5): r=max(r,c.rad(th,y)); f=np.clip((y0-y)/.03,0,1); P.append(np.array([np.sin(th)*(r+off*f),y,c.zc+np.cos(th)*(r+off*f)]))
        p=P[-1]; P.append(np.array([p[0]*.5+x1*.5,nape*.5+ysh*.5,min(p[2],zb+.012)*.6+zb*.4])); P.append(np.array([x1,ysh-.06,zb])); P.append(np.array([x1*1.05,y1,zb+.012])); return c.out(curve(P),off,rounds=7)
    for n,y0,span,dx,off,dz,dp,end in((10,low+.040,.98,.128,.0145,-.026,1.,c.chin-.345),(9,low+.022,.92,.112,.0090,-.010,.62,c.chin-.310)):
        for i in range(n): u=(i/(n-1)-.5)*2; P=fall(np.pi+u*span,y0+rng.normal(0,.004),-u*dx+rng.normal(0,.005),end+.050*abs(u)**1.5+rng.uniform(-.030,.040),off,c.back+dz+.016*abs(u)); q=rng.uniform(.90,1.14); L.append(rope(P,K,w*q,t*q,length(P)/lobe,tn(),.66,rng,deep=dp))
    for sg in(1,-1):      # beside the face: out from under the cap behind the headphones, forward over the shoulder
        for i,(th,dy,x1,x2,y1) in enumerate(((1.80,.028,.082,.082,c.chin-.200),(1.92,.022,.098,.098,c.chin-.232),(2.02,.030,.114,.116,c.chin-.206),(2.12,.018,.130,.134,c.chin-.170),(1.98,.014,.092,.106,c.chin-.150))):
            y1=y1+rng.uniform(-.016,.016); a=c.on(sg*th,low+dy,-.005); b=np.array([sg*(ex+.006+.003*i),low+.004,c.ear[2]-.040-.003*i]); e=np.array([sg*(ex+.016+.004*i),low-.030,c.ear[2]-.016-.006*i]); s1=np.array([sg*(x1*.90+.002*i),ysh+.038,c.ear[2]+.020-.004*i]); s2=np.array([sg*x1,ysh-.035,.074-.010*i]); s3=np.array([sg*x2,y1,.108-.013*i]); P=c.out(curve([a,(a+b)/2+np.array([sg*.004,0,-.004]),b,e,s1,s2,s3]),.0120 if i<4 else .0175,rounds=8); q=rng.uniform(.95,1.16); L.append(rope(P,K,w*q,t*q,length(P)/lobe,tn()*.8,.70,rng,th=sg*1.1,deep=1.))
    print('   locs',len(L)); return pack_(L,col,2,K,(60,34),(9,6),[0,240,110,40,16,6.,3.,2.],1.2,.0130,.34,shine=.30,rub=.10,bend=.88,hang=.80)
def ike(c,rng):
    """a mop of short thick dreads: up and back from the hairline, then falling to the sides and the nape. golden ends on his right and at the back"""
    L=[]; K=6; ctr=np.array([0,c.eye+.028,c.zc-.004]); col=[rgb(23,15,13),rgb(60,41,33),rgb(116,72,22),rgb(204,146,58)]
    rows=((9,-.62,.92),(12,-.30,1.08),(14,.06,1.22),(16,.42,1.32),(17,.80,1.36),(16,1.16,1.30),(13,1.48,1.10),(9,1.76,.84)); S,SN=c.skin; q0=S-ctr; rr=np.linalg.norm(q0,axis=1); dd=cKDTree(q0/rr[:,None]); g=np.array([0,-1.,0])
    for r_,(n,el,sp) in enumerate(rows):
        for i in range(n):
            u=(i/(n-1)-.5)*2; a=u*sp+rng.normal(0,.030); e=el+rng.normal(0,.035)+.10*abs(u); d=np.array([np.sin(a),np.cos(a)*np.cos(e),-np.cos(a)*np.sin(e)]); d/=np.linalg.norm(d); _,j=dd.query(d,k=8); p=(S[j]).mean(0); nn=nrm(SN[j].mean(0))
            if p[1]<c.ear[0]-.030 and abs(p[0])>.055: continue
            if p[2]>c.zc+.078: continue
            low=np.clip((c.top-p[1])/.16,0,1); side=np.clip(abs(p[0])/.08,0,1); out=nrm(np.array([p[0]*1.5+1e-4,0,min(-.012,p[2]-c.zc-.05)])); sw=nrm(out*(.55+.35*side)+np.array([0,.32*(1-low),-.55*(1-.5*side)])); ln=rng.uniform(.118,.150)*(1.05 if r_>=4 else .95 if r_>1 else .84); m=22; v=nrm(nn*(.85-.35*low)+sw*.45+np.array([0,.10*(1-low),0])); P=[p-nn*.006]; dr=(.30+.95*low)*rng.uniform(.80,1.20)
            for z in range(m-1): f=z/(m-2); v=nrm(v+.17*(sw*(.55-.40*f)+g*dr*(.20+1.45*f)+out*.14)); P.append(P[-1]+v*ln/(m-1))
            P=c.out(np.array(P),.0105,rounds=6); right=p[0]<.012; back=p[2]<c.zc-.035; gold=rng.random()<(.88 if right and p[2]<c.zc+.055 else .52 if back else .10); q=rng.uniform(.90,1.12); L.append(rope(P,K,.0112*q,.0104*q,ln/.0245,float(np.clip(rng.normal(.40,.07),.26,.58)) if gold else 3.,.90,rng,th=float(np.arctan2(p[0],p[2]-c.zc))))
    print('   dreads',len(L)); return pack_(L,col,2,K,(24,15),(9,6),[0,220,120,70,44,30.],.35,.010,.28,shine=.35,hang=.30,skull=((0,.055,-.006,.095),),bend=0,rub=.15)
def jor(c,rng):
    """a full head of curls: soft clumps laid over a calm round mass, thinner curls that break its outline, and a loose fringe"""
    import curl88
    cap=[p for p in c.H['parts'] if p['name']=='haircap'][0]; X=c.gm(cap['X']); F=cap['F']; brow=c.eye+.020; L=curl88.locks(X,F,rng,None,brow=brow); A,B,C=X[F[:,0]],X[F[:,1]],X[F[:,2]]; ce=(A+B+C)/3
    # the fringe: from the front edge down over the forehead
    for i,x in enumerate(np.linspace(-.062,.062,11)):
        x=x+rng.normal(0,.003); m=(np.abs(ce[:,0]-x)<.014)&(ce[:,2]>c.zc+.035); 
        if not m.any(): continue
        e=ce[m]; y=e[:,1].min(); z=e[e[:,1]<y+.030,2].max(); ln=rng.uniform(.046,.062)*(1-.18*abs(x)/.062); sg=rng.choice([-1,1]); th=np.radians(rng.uniform(55,140)); d=nrm(np.array([rng.normal(0,.25),-1.,.16])); Q=[np.array([x,y+.024,z-.005])]; m_=26
        for q in range(m_-1): f=(q+.5)/(m_-1); w=sg*th/(m_-1)*2.0*f**1.2; d=np.array([d[0]*np.cos(w)-d[1]*np.sin(w),d[0]*np.sin(w)+d[1]*np.cos(w),d[2]*.97-.012]); Q.append(Q[-1]+d*ln/(m_-1))
        L.append(dict(path=c.out(np.array(Q),.0055,rounds=5),p=Q[0],a=nrm(np.array([x*3,.15,1.])),kind=0,w=rng.uniform(.0072,.0110),th=rng.uniform(.0034,.0046),tone=float(rng.choice([0,0,.15])),seed=float(rng.random())))
    K=6; o=[dict(rest=points(l['path'],K),w=l['w'],th=l['th'],R=0.,turns=0.,phase=float(rng.uniform(0,6.28)),radial=0.,tone=l['tone'],seed=l['seed'],out=(float(l['a'][0]),float(l['a'][1])*.6,float(l['a'][2])),deep=1. if l['kind']==0 else .92) for l in L]; od=list(rng.permutation(len(o))); o=[o[q] for q in od]; print('   curls',len(o)); col=[rgb(15,12,12),rgb(30,24,23),rgb(44,35,32),rgb(84,69,62)]; G=[q['rest'] for q in o[::7]]
    return describe(G,o,col,K=K,segs=(20,13),sides=(6,5),hold=[0,140,95,70,58,50],heavy=.10,pad=.004,hang=.15,few=175,skull=((0,.055,-.006,.080),))
if __name__=='__main__':
    for k in sys.argv[1:]:
        c=Ctx(k); d=globals()[k](c,np.random.default_rng(5)); json.dump(d,open(O+k+'_hair.json','w'),separators=(',',':')); g=np.array(d['guides']).reshape(-1,d['K'],3); print(k,'ropes',d['n'],'length',np.round([length(x) for x in g],2).tolist()[:40]); print('   from',g[:,0].min(0).round(3).tolist(),g[:,0].max(0).round(3).tolist(),'to',g[:,-1].min(0).round(3).tolist(),g[:,-1].max(0).round(3).tolist(),'triangles near',d['n']*d['segs'][0]*d['sides'][0]*2,'bytes',os.path.getsize(O+k+'_hair.json'))
