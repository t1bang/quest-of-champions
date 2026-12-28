# wear.py : wardrobe. Every garment is cut from the fighter's own (subdivided) body, given a pattern (ease) and draped with physics.
import numpy as np, scipy.sparse as sp, scipy.sparse.csgraph as cg
from garment import *
class G_: pass
def cutseam(S,F,g):
    """cut triangles exactly along g=0 but keep both sides"""
    n=S.shape[0]; pos=g>0; k=pos[F].sum(1); keep=F[(k==0)|(k==3)]; r=[];c=[];w=[]; cut={}; nx=[n]; T=[]
    def ev(a,b):
        key=(a,b) if a<b else (b,a)
        if key not in cut: t=np.clip(g[a]/(g[a]-g[b]),.02,.98); cut[key]=nx[0]; r.extend((nx[0],nx[0])); c.extend((a,b)); w.extend((1-t,t)); nx[0]+=1
        return cut[key]
    for f in F[(k==1)|(k==2)]:
        p=pos[f]; i=int(np.argmax(p)) if p.sum()==1 else int(np.argmin(p)); a,b,d=f[i],f[(i+1)%3],f[(i+2)%3]; x,y=ev(a,b),ev(a,d); T+=[(a,x,y),(x,b,d),(x,d,y)]
    Fn=np.concatenate([keep,np.array(T,np.int64).reshape(-1,3)]); A=sp.vstack([sp.identity(n,format='csr'),sp.coo_matrix((w,(np.array(r,int)-n,c)),(nx[0]-n,n)).tocsr()]).tocsr(); return A@S,Fn
def hullp(V,F,y):
    from scipy.spatial import ConvexHull
    a=V[F]; q=(a[:,:,1].min(1)<y)&(a[:,:,1].max(1)>y); p=a[q].reshape(-1,3)[:,[0,2]]
    if len(p)<9: return 0.
    return ConvexHull(p).area
class Fit:
    def __init__(s,b,levels=1):
        s.b=b; s.c=Coords(b); V,F=b.V,b.F; W=b.W; fw=sum(W[:,i] for i,n in enumerate(SLOTS) if any(n.startswith(f) for f in FING)); s.c.aw=np.minimum(1,s.c.aw+fw)
        S,F1=loop(F,len(V)); 
        for _ in range(levels-1): S2,F1=loop(F1,S.shape[0]); S=S2@S
        s.S=S; s.F=F1; s.V=S@V; s.N=vnorm(s.V,F1); s.W=S@W; s.arm,s.leg,s.aw,s.lw=[S@k for k in(s.c.arm,s.c.leg,s.c.aw,s.c.lw)]; s.x,s.y,s.z=s.V.T; s.ax=np.abs(s.x)
        s.sdf=SDF(V,F); s.sh=b.J['ShoulderL']; q=(s.aw>.35)&(s.aw<.65)&(s.N[:,1]<-.35)&(s.y>1.2); s.yap=float(np.median(s.y[q])) if q.sum()>5 else 1.43
        q=(s.ax<.012)&(s.lw>.0)&(s.y<1.0); s.ycr=float(s.y[(s.ax<.01)&(s.y>.7)&(s.y<1.1)].min()); s.A=axes(b,s.V,s.W)
        # girth tables
        tor=(s.aw[F1]<.35).all(1); s.ys=np.linspace(.9,1.46,24); s.G=np.array([girth(s.V,F1[tor],q) for q in s.ys]); s.H=np.array([hullp(s.V,F1[tor],q) for q in s.ys]); k=s.ys<s.ycr+.03; s.G[k]=s.G[~k][0] if k.any() else s.G[k]
        s.rarm=s.radius(s.arm,s.aw>.9,'arm'); s.rleg=s.radius(s.leg,(s.lw>.85),'leg')
    def radius(s,t,q,kind):
        b=s.b; r=np.zeros(len(s.V))
        for S,x in(('R',-1),('L',1)):
            m=q&(s.x*x>0); a,c,d=[b.bind[k+S][0] for k in(('Arm','Fore','Hand') if kind=='arm' else ('Leg','Shin','Ankle'))]; P=s.V[m]
            def dl(P,p0,p1): u=p1-p0; w=np.clip(((P-p0)@u)/(u@u),0,1)[:,None]; return np.linalg.norm(P-p0-w*u,axis=1)
            r[m]=np.minimum(dl(P,a,c),dl(P,c,d))
        T=np.linspace(0,2,41); o=np.array([np.mean(r[q&(abs(t-u)<.04)]) if (q&(abs(t-u)<.04)).sum()>4 else np.nan for u in T]); i=np.isnan(o); o[i]=np.interp(T[i],T[~i],o[~i]); return T,o
    # --- cutting fields (positive = keep)
    def neck(s,yf=1.60,yb=1.655,w=.088,p=2.4,top=1.665,v=False):
        if v: f=yf+(top-yf)*np.minimum(s.ax/w,1.8)**1.05
        else: f=yf+(top-yf)*np.minimum(s.ax/w,1.8)**p
        bk=yb+(top-yb)*np.minimum(s.ax/w,1.8)**3; return bk+(f-bk)*sm(-.03,.05,s.z)-s.y
    def hole(s,at=-.004,n=(.94,-.34)):
        q=(s.ax-s.sh[0])*n[0]+(s.y-s.sh[1])*n[1]; return np.maximum(at-q,(s.yap-.012-s.y)-2*np.maximum(0,s.aw-.3))
    def sleeve(s,cut): return (cut-s.arm)*.36+2*np.maximum(0,.35-s.aw)
    def noarm(s): return .4-1.3*s.aw
    def cutout(s,g):
        S,F,_=clip(s.F,g,len(s.V)); X=S@s.V; E=edges(F); lab=cg.connected_components(sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(len(X),)*2),directed=False)[1]; big=np.argmax(np.bincount(lab)); k=lab==big; ix=-np.ones(len(X),int); ix[k]=np.arange(k.sum()); F=ix[F[k[F].all(1)]]; S=S[k]; a_=S@s.aw
        if (a_>.55).sum()>40 and (a_<.45).sum()>40: S,F=cutseam(S,F,a_-.5)
        o=G_(); o.S=S; o.F=F; o.X0=S@s.V; o.N0=nrm(S@s.N); o.W=S@s.W; o.A=nrm(S@s.A); o.arm,o.leg,o.aw,o.lw=[S@q for q in(s.arm,s.leg,s.aw,s.lw)]; o.T=S@s.S; return o
    def rest(s,o,su,sv):
        X=o.X0; A=o.A; su=np.broadcast_to(su,(len(X),)); sv=np.broadcast_to(sv,(len(X),))
        def f(E):
            d=X[E[:,0]]-X[E[:,1]]; l=np.linalg.norm(d,axis=1); a=nrm(A[E[:,0]]+A[E[:,1]]); v=(d*a).sum(1); u=np.sqrt(np.maximum(0,l*l-v*v)); return np.sqrt((u*(su[E[:,0]]+su[E[:,1]])/2)**2+(v*(sv[E[:,0]]+sv[E[:,1]])/2)**2)
        return f
    def torso_ease(s,o,chest=1.02,waist=.97,hem=.98):
        """cloth spans hollows: ease is measured on the outline, not on the skin"""
        c=s.H[s.ys>1.3].max(); tg=np.interp(s.ys,[.9,1.08,1.28,1.40],[c*hem,c*waist,c*chest,c*chest]); tg=np.maximum(tg,s.H*1.012); r=tg/s.G
        for _ in range(3): r=np.convolve(np.pad(r,1,mode='edge'),[.25,.5,.25],'valid')
        return np.interp(o.X0[:,1],s.ys,r)*sm(1.60,1.44,o.X0[:,1])+1.0*(1-sm(1.60,1.44,o.X0[:,1]))
def boundary(F):
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); k=np.sort(e,1); u,i,c=np.unique(k,axis=0,return_index=True,return_counts=True); return e[i[c==1]]
def loops(F):
    B=boundary(F); nx={}; 
    for a,b in B: nx.setdefault(a,[]).append(b)
    out=[]; 
    while nx:
        s=next(iter(nx)); L=[s]; c=s
        while c in nx:
            n=nx[c].pop(); 
            if not nx[c]: del nx[c]
            if n==s: break
            L.append(n); c=n
        out.append(np.array(L))
    return sorted(out,key=len,reverse=True)
def dist_to(X,F,seeds):
    """distance along the surface from a set of vertices"""
    E=edges(F); w=np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1); n=len(X); A=sp.coo_matrix((np.r_[w,w],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); d=cg.dijkstra(A,indices=seeds,min_only=True); return np.where(np.isfinite(d),d,9)
def tee(s,sleeve=.62,fit=1.0,hem=.96,neck='crew',waist=None,thick=.0055,under=None,**k):
    N=dict(crew=s.neck(1.612,1.655,.082),v=s.neck(1.51,1.655,.088,v=True),polo=s.neck(1.60,1.655,.080),scoop=s.neck(1.50,1.62,.115),wide=s.neck(1.575,1.645,.10),notch=s.neck(1.54,1.655,.088),jersey=s.neck(1.56,1.655,.086,v=True),off=s.neck(1.52,1.60,.17,top=1.60))[neck]
    arm=s.hole() if sleeve<=0 else s.sleeve(sleeve); hemc=hem+.012*np.cos(np.clip(s.x/.2,-1,1)*np.pi/1)*0; o=s.cutout(np.minimum.reduce([N,arm,s.y-hemc+3*np.maximum(0,s.aw-.5)])); ez=s.torso_ease(o,1.03*fit,(.985 if waist is None else waist)*fit,1.0*fit)
    if sleeve>0:
        T,r=s.rarm; R=np.interp(np.clip(o.arm,0,2),T,r); bi=r[(T>.35)&(T<.75)].max(); 
        if sleeve<=1: tg=np.full(len(o.X0),bi*1.13*fit)
        else: tg=np.interp(o.arm,[0,.5,1,1.5,1.9],[bi*1.12*fit,bi*1.09*fit,bi*.98*fit,bi*.83*fit,bi*.68*fit])
        es=np.maximum(1.03,tg/np.maximum(.02,R)); w=sm(.35,.9,o.aw); su=ez*(1-w)+es*w; sv=1.01+(.02 if sleeve<=1 else .075)*w
    else: su,sv=ez,1.01
    o.su,o.sv=su,sv; o.kind='top'; o.thick=np.full(len(o.X0),thick)+.006*sm(1.10,1.05,o.X0[:,1])*(o.aw<.3)
    L=loops(o.F); o.loops=L; pin=np.zeros(len(o.X0)); 
    for l in L:
        c=o.X0[l].mean(0); 
        if c[1]>1.55 and abs(c[0])<.05: pin[l]=.25
        elif sleeve>1 and abs(c[0])>.3: pin[l]=.3
    o.pin=pin; return o
def pants(s,kind='jogger',fit=1.0,waist=1.085,cut=None,**k):
    cut={'jogger':1.90,'track':1.90,'cargo':1.92,'jean':1.93,'slack':1.95,'tight':1.9,'gi':1.78,'short':.72}[kind] if cut is None else cut
    o=s.cutout(np.minimum.reduce([waist-s.y,s.noarm(),(cut-s.leg)*.48+2*np.maximum(0,.25-s.lw)])); T,r=s.rleg; R=np.interp(np.clip(o.leg,0,2),T,r); th=r[(T>.18)&(T<.45)].max(); kn=np.interp(1,T,r); cf=r[(T>1.2)&(T<1.6)].max(); an=np.interp(1.85,T,r)
    P={'jogger':([.0,.3,1,1.5,1.82,1.9],[th*1.05,th*1.08,kn*1.42,cf*1.32,cf*1.18,an*1.12],1.075),'track':([0,.3,1,1.5,1.9],[th*1.04,th*1.06,kn*1.36,cf*1.24,cf*1.02],1.06),'cargo':([0,.3,1,1.5,1.86,1.92],[th*1.08,th*1.13,kn*1.55,cf*1.45,cf*1.3,an*1.25],1.09),
       'jean':([0,.3,1,1.5,1.95],[th*1.03,th*1.05,kn*1.28,cf*1.2,cf*1.12],1.055),'slack':([0,.3,1,1.5,1.95],[th*1.03,th*1.06,kn*1.3,cf*1.2,cf*1.1],1.03),'tight':([0,2],[0,0],1.0),'gi':([0,.3,1,1.8],[th*1.08,th*1.14,kn*1.7,kn*1.72],1.03),'short':([0,.3,1,2],[th*1.10,th*1.16,th*1.2,th*1.2],1.02)}[kind]
    tg=np.interp(o.leg,P[0],P[1])*fit; es=np.maximum(1.015,tg/np.maximum(.02,R)); w=sm(.45,.95,o.lw); o.su=1.02*(1-w)+es*w; o.sv=1.0+(P[2]-1)*w; o.kind='bottom'; o.thick=np.full(len(o.X0),.005); L=loops(o.F); o.loops=L; pin=np.zeros(len(o.X0))
    for l in L:
        c=o.X0[l].mean(0)
        if c[1]>.98: pin[l]=.5
        elif kind in('jogger','cargo','track','jean'): pin[l]=.25
    d=dist_to(o.X0,o.F,np.concatenate([l for l in L if o.X0[l].mean(0)[1]>.98])); pin=np.maximum(pin,.4*(d<.035)); o.su=np.where(d<.04,1.0,o.su); o.pin=pin; o.dw=d; return o
def axispt(s,o):
    """nearest point on the limb / spine axis for every garment vertex"""
    b=s.b; X=o.X0; q=s.aw<.3; zc=np.interp(X[:,1],s.ys,[ (s.z[q&(abs(s.y-y)<.02)].min()+s.z[q&(abs(s.y-y)<.02)].max())/2 for y in s.ys]); T=np.stack([np.zeros(len(X)),X[:,1],zc],1); out=T.copy()
    def seg(P,a,c): u=c-a; w=np.clip(((P-a)@u)/(u@u),0,1.05)[:,None]; return a+w*u
    for S,x in(('R',-1),('L',1)):
        m=X[:,0]*x>0; A=[b.bind[k+S][0] for k in('Arm','Fore','Hand')]; L=[b.bind[k+S][0] for k in('Leg','Shin','Ankle')]
        def near(p,q_,r): u,v=seg(X,p,q_),seg(X,q_,r); k=(np.linalg.norm(X-u,axis=1)<np.linalg.norm(X-v,axis=1))[:,None]; return np.where(k,u,v)
        wa=sm(.35,.95,o.aw)[:,None]; wl=sm(.4,.98,o.lw)[:,None]; out=np.where(m[:,None],out*(1-wa)+near(*A)*wa,out); out=np.where(m[:,None],out*(1-wl)+near(*L)*wl,out)
    return out
def sim(s,o,steps=70,sub=14,smooth0=4,sdf=None,bend=6e-6,mu=.4,noise=.0012,seed=3,g=-9.8,inflate=1.,post=2):
    X0=o.X0; ax=axispt(s,o); r=X0-ax; k=(np.maximum(o.su,.97)-1)*inflate; w=np.clip(np.maximum(sm(.3,.9,o.aw),np.maximum(sm(.4,.95,o.lw),sm(1.50,1.40,X0[:,1])*(o.aw<.5))),0,1); d=r-(r*o.A).sum(1)[:,None]*o.A
    st=X0+o.N0*(o.thick[:,None]+.003)+d*(k*w)[:,None]; st=smooth(st,o.F,smooth0); rs=np.random.RandomState(seed); st+=o.N0*(rs.randn(len(st),1)*noise); tgt=X0+o.N0*(o.thick[:,None]+.001)
    o.X=drape(st,o.F,s.rest(o,o.su,o.sv),sdf or s.sdf,o.thick,pinT=tgt,pinK=o.pin,steps=steps,sub=sub,bend=bend,mu=mu,g=g,damp=.02)
    if post: 
        Y=smooth(o.X,o.F,post,.5); d=s.sdf(Y)[0]; o.X=Y+vnorm(Y,o.F)*np.maximum(0,o.thick*.7-d)[:,None]
    return o
from rig import slots,prune,dqblend,dqdo,dqun,dqturn,fk
class Pose:
    """the body in one game pose, with its own distance field"""
    def __init__(s,b,G,h=.007):
        s.G=G; s.M=slots(G,b); s.b=b; s.T=dqblend(prune(b.W),b,s.M); s.V=dqdo(s.T,b.V); s.sdf=SDF(s.V,b.F,h=h)
def posed(s,o,P,X=None,steps=45,sub=14,bend=4e-6,mu=.4,post=2,ramp=1,g=-9.8,noise=.0008,seed=5):
    """drape garment o (bind shape X) on the body in pose P; returns un-posed bind-space shape"""
    X=o.X if X is None else X; T=dqblend(prune(o.W),s.b,P.M); st=dqdo(T,X); N=vnorm(st,o.F); st=st+N*(np.random.RandomState(seed).randn(len(st),1)*noise); tgt=dqdo(T,o.X0+o.N0*(o.thick[:,None]+.001))
    Y=drape(st,o.F,s.rest(o,o.su,o.sv),P.sdf,o.thick,pinT=tgt,pinK=o.pin,steps=steps,sub=sub,bend=bend,mu=mu,damp=.02,g=g)
    if post: Z=smooth(Y,o.F,post,.5); d=P.sdf(Z)[0]; Y=Z+vnorm(Z,o.F)*np.maximum(0,o.thick*.7-d)[:,None]
    return dqun(T,Y),Y
