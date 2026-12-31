# worn90.py : what the new Tony T wears: leather harness with buckles and studs, two silver chains and a cross, gloves, bracelet, thigh rig with two pouches, belt buckle
# one picture unit is about 1.9 m, so .0021 is 4 mm
import sys; sys.path[:0]=['/home/claude/n3/m4']
from worn88 import *
from scipy.ndimage import gaussian_filter
STEEL=(.78,.78,.77); BLACK=(.0105,.0100,.0102)
class Wrap:
    """a surface seen from an axis: angle round it and place along it -> distance. axis 'y': round the trunk or a leg, axis 'x': over the shoulder"""
    def __init__(s,X,c,axis='y',na=240,h=.004,sm=(1.6,1.6),pct=100):
        s.c,s.axis=np.asarray(c,float),axis; a,l,r=s.polar(X); s.na=na; s.h=h; s.l0=l.min()-h; nl=int((l.max()-s.l0)/h)+3; ia=np.round((a+np.pi)/(2*np.pi)*na).astype(int)%na; il=np.round((l-s.l0)/h).astype(int); R=np.full((na,nl),-1.); np.maximum.at(R,(ia,il),r); ok=R>0
        T=cKDTree(np.column_stack([np.repeat(np.arange(na),nl)[ok.ravel()]*1.,np.tile(np.arange(nl),na)[ok.ravel()]*1.])); q=np.argwhere(~ok).astype(float); d,j=T.query(q,k=4); w=1/(d+.2); w/=w.sum(1,keepdims=True); v=R[ok]; R[~ok]=(v[j]*w).sum(1); s.raw=R; S=gaussian_filter(R,sm,mode=('wrap','nearest')); s.R=np.maximum(S,gaussian_filter(R,(.8,.8),mode=('wrap','nearest')))
    def polar(s,X):
        q=X-s.c
        return (np.arctan2(q[:,0],q[:,2]),X[:,1],np.hypot(q[:,0],q[:,2])) if s.axis=='y' else (np.arctan2(q[:,2],q[:,1]),X[:,0],np.hypot(q[:,1],q[:,2]))
    def rad(s,a,l):
        x=(np.asarray(a)+np.pi)/(2*np.pi)*s.na; y=np.clip((np.asarray(l)-s.l0)/s.h,0,s.R.shape[1]-1.001); i=np.floor(x).astype(int); f=x-i; i0,i1=i%s.na,(i+1)%s.na; j=np.floor(y).astype(int); g=y-j; return (s.R[i0,j]*(1-g)+s.R[i0,j+1]*g)*(1-f)+(s.R[i1,j]*(1-g)+s.R[i1,j+1]*g)*f
    def at(s,a,l,up=0.):
        a,l=np.asarray(a,float),np.asarray(l,float); f=lambda a,l:(lambda r:np.stack([s.c[0]+np.sin(a)*r,l,s.c[2]+np.cos(a)*r],-1) if s.axis=='y' else np.stack([l,s.c[1]+np.cos(a)*r,s.c[2]+np.sin(a)*r],-1))(s.rad(a,l)); P=f(a,l); e=.02; da=f(a+e,l)-f(a-e,l); dl=f(a,l+.004)-f(a,l-.004); n=nrm(np.cross(dl,da)); o=P-s.c; o[...,1 if s.axis=='y' else 0]=0; n=np.where((n*o).sum(-1,keepdims=True)<0,-n,n); return P+n*np.asarray(up)[...,None],n
def bridged(S,x0,x1,sm=(4.,1.2),keep=.985):
    """stiff leather spans the hollow between neck and arm: along each direction only the outermost line counts"""
    j0=int(np.clip((x0-S.l0)/S.h,0,S.R.shape[1]-2)); j1=int(np.clip((x1-S.l0)/S.h+1,j0+2,S.R.shape[1]-1)); R=S.R.copy(); g=np.arange(j0,j1+1)
    for i in range(S.na):
        r=S.R[i,j0:j1+1]; h=[0]
        for k in range(1,len(r)):
            while len(h)>1 and (r[h[-1]]-r[h[-2]])*(k-h[-2])<=(r[k]-r[h[-2]])*(h[-1]-h[-2]): h.pop()
            h.append(k)
        q=np.interp(np.arange(len(r)),h,r[h]); R[i,j0:j1+1]=r*(1-keep)+q*keep
    G=gaussian_filter(R,sm,mode=('wrap','nearest')); S.R=np.maximum(G,np.maximum(S.R,S.raw)); return S
def path(pts,step=.0085):
    """a smooth line through (angle, place, width) stations, evenly spaced. angle counts as length with a middle radius of .09"""
    from scipy.interpolate import PchipInterpolator as Pc
    p=np.asarray(pts,float); d=np.r_[0,np.cumsum(np.hypot(np.diff(p[:,0])*.09,np.diff(p[:,1])))]; n=max(8,int(round(d[-1]/step))); g=np.linspace(0,d[-1],n); q=np.stack([Pc(d,p[:,i])(g) for i in range(p.shape[1])],1)
    for i in range(p.shape[1]):
        for _ in range(3): q[1:-1,i]=.25*q[:-2,i]+.5*q[1:-1,i]+.25*q[2:,i]
    return q
FLAT=[(-.44,-.0009),(-.497,-.0003),(-.5,.62),(-.484,.93),(-.45,1.),(-.22,1.03),(0.,1.04),(.22,1.03),(.45,1.),(.484,.93),(.5,.62),(.497,-.0003),(.44,-.0009)]
def ribbon(S,q,t=.0021,lift=.0004,round0=0.,round1=0.,prof=FLAT):
    """a leather strap along stations q (angle, place, width) of the surface S. returns corners, faces, (along 0..1, across 0..1, length)"""
    P0,n0=S.at(q[:,0],q[:,1]); T=nrm(np.gradient(P0,axis=0)); W=nrm(np.cross(n0,T)); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P0,axis=0),axis=1))]; L=d[-1]; w=q[:,2].copy()
    for e,R in((0,round0),(1,round1)):      # rounded or pointed end
        if R: u=np.clip((d if e==0 else L-d)/R,0,1); w=w*np.maximum(.04,np.sqrt(np.clip(1-(1-u)**2,0,1)))
    V=[];U=[]
    for a,h in prof:
        # step sideways on the surface itself, so that the strap follows the body across its width too
        A,l=q[:,0].copy(),q[:,1].copy(); r=S.rad(A,l); e=.012; Pa,_=S.at(A+e,l); Pl,_=S.at(A,l+e*.09); ga,gl=(Pa-P0)/e,(Pl-P0)/(e*.09); M=np.stack([np.stack([(ga*ga).sum(1),(ga*gl).sum(1)],1),np.stack([(ga*gl).sum(1),(gl*gl).sum(1)],1)],1); b=np.stack([(ga*W).sum(1),(gl*W).sum(1)],1); s_=np.linalg.solve(M,b[...,None])[...,0]*(w*a)[:,None]; P,n=S.at(A+s_[:,0],l+s_[:,1]); n=nrm(.5*n+.5*n0); V.append(P+n*(lift+(h*t if h>0 else h))); U.append(np.column_stack([d/L,np.full(len(d),a+.5),np.full(len(d),L)]))
    m=len(d); V_=np.stack(V,1).reshape(-1,3); U_=np.stack(U,1).reshape(-1,3); k=len(prof); i,j=np.meshgrid(np.arange(m-1),np.arange(k-1),indexing='ij'); a,b,c,e=(i*k+j).ravel(),(i*k+j+1).ravel(),((i+1)*k+j).ravel(),((i+1)*k+j+1).ravel(); K=np.vstack([np.stack([a,b,e],1),np.stack([a,e,c],1)]); up=np.repeat(n0,k,0); f=(np.cross(V_[K[:,1]]-V_[K[:,0]],V_[K[:,2]]-V_[K[:,0]])*up[K[:,0]]).sum(1); mid=np.isin(K%k,[5,6,7]).all(1); K=K if f[mid].sum()>0 else K[:,::-1]; return V_,K,U_,dict(P=P0,n=n0,T=T,W=W,d=d,L=L,w=w)
def hide(col=BLACK,ro=.40,edge=.085,pitch=.0021,wear=.16,holes=None):
    """black leather with a stitched line along both edges, a little worn there"""
    f=leather(col,ro,1.1,wear*.6)
    def g(P,N,U):
        c,n2,r,m,s=f(P,N,U); v=np.minimum(U[:,1],1-U[:,1]); x=U[:,0]*U[:,2]; st=np.exp(-((v-edge)/.016)**2); dash=np.clip(np.sin(x*2*np.pi/pitch)*3+1.3,0,1); e=np.clip((.045-v)/.03,0,1); w=np.clip(noise(P,.018,8.)*2.4+.35,0,1)*e*wear*2.2
        c=c*(1-.35*st*(1-dash))[:,None]+(np.array([.019,.0185,.018])*(st*dash*.75)[:,None])+w[:,None]*np.array([.045,.042,.040]); wl=np.clip((.030-v)/.012,0,1); c=c*(1-.65*wl)[:,None]; r=np.clip(r+.18*st*dash+.12*w-.02+.50*wl,0,1)
        if holes is not None:
            for h in holes: d=np.hypot((U[:,0]-h)*U[:,2],(U[:,1]-.5)*holes_w); q=np.clip((.0011-d)/.0004,0,1); c=c*(1-.85*q)[:,None]; r=np.clip(r+.3*q,0,1)
        return c,n2,r,m,s
    return g
holes_w=.0230
def frame(c,n,T,a,b,r=.00125,nc=6,prong=True):
    """a square buckle: rounded wire frame, a along the strap, b across it, with its pin"""
    n=nrm(n); T=nrm(T-(T@n)*n); W=np.cross(n,T); R=min(a,b)*.16; th=np.linspace(0,np.pi/2,4); C=[]
    for sx,sy,t0 in((1,1,0),(-1,1,np.pi/2),(-1,-1,np.pi),(1,-1,1.5*np.pi)):
        for q in th: C.append(c+T*(sx*(a/2-R)+R*np.cos(t0+q))+W*(sy*(b/2-R)+R*np.sin(t0+q)))
    C.append(C[0]); C=np.array(C); L=[tube3(C,r,nc,flat=.8,ref=tuple(n))]
    if prong: z=np.linspace(-.5,.5,6)[:,None]; L.append(tube3(c+T*z*a+n*(r*.9+.0006*np.cos(z*np.pi)),r*.62,6))
    V=np.vstack([l[0] for l in L]); K=np.vstack([l[1]+o for l,o in zip(L,np.r_[0,np.cumsum([len(l[0]) for l in L])[:-1]])]); return V,K
def dome(c,n,R=.0034,h=.0017):
    n=nrm(n); a=nrm(np.cross(n,[.3,1.,.2])); return lathe(c,n,a,[(-.0009,1.02),(.0002,1.02),(.0005,1.),(h*.55,.86),(h*.88,.55),(h,.02)],R,R,12,2.)
def rbox(c,T,W,n,a,b,d,e=.10,na=9,nb=9):
    """a soft box: a wide (T), b high (W), d deep (n)"""
    g=lambda k:np.linspace(-1,1,k); V=[];K=[]; o=0
    def side(fx,ku,kv):
        nonlocal o; u,v=np.meshgrid(g(ku),g(kv),indexing='ij'); P=np.stack(fx(u.ravel(),v.ravel()),1); i,j=np.meshgrid(np.arange(ku-1),np.arange(kv-1),indexing='ij'); q=(i*kv+j).ravel(); V.append(P); K.append(np.vstack([np.stack([q,q+1,q+kv+1],1),np.stack([q,q+kv+1,q+kv],1)])+o); o+=len(P)
    one=np.ones_like; side(lambda u,v:(u,v,one(u)),na,nb); side(lambda u,v:(u,v,-one(u)),na,nb); side(lambda u,v:(u,one(u),v),na,5); side(lambda u,v:(u,-one(u),v),na,5); side(lambda u,v:(one(u),u,v),nb,5); side(lambda u,v:(-one(u),u,v),nb,5)
    P=np.vstack(V); K=np.vstack(K); p=5.; l=(np.abs(P)**p).sum(1)**(1/p); P=P/l[:,None]*(1+.0*l[:,None]); P*=1.03; P[:,2]*=1-.10*(P[:,0]**2+P[:,1]**2)*.5; X=c+P[:,:1]*T*a/2+P[:,1:2]*W*b/2+P[:,2:]*n*d/2; f=np.cross(X[K[:,1]]-X[K[:,0]],X[K[:,2]]-X[K[:,0]]); s=(f*(X[K].mean(1)-c)).sum(1)<0; K[s]=K[s][:,::-1]; _,i,j=np.unique(np.round(X,7),axis=0,return_index=True,return_inverse=True); j=j.ravel(); K=j[K]; K=K[(K[:,0]!=K[:,1])&(K[:,1]!=K[:,2])&(K[:,0]!=K[:,2])]; return X[i],K,P[i]
def evenbars(x,f,n):
    """both bars of a cross face outwards"""
    k=len(f)//2; o=[]
    for q in(f[:k],f[k:]): c=x[q].reshape(-1,3).mean(0)-n*.002; m=np.cross(x[q[:,1]]-x[q[:,0]],x[q[:,2]]-x[q[:,0]]); o.append(q if (m*(x[q].mean(1)-c)).sum()>0 else q[:,::-1])
    return np.vstack(o)
def bindto(X,F,W,arm=True): return (lambda V:four4(carry(X,F,W,V))) if arm else (lambda V:four4(noarms(carry(X,F,W,V))))
def one(w,V): return np.tile(four4(w.mean(0)[None])[0],(len(V),1))
# ---- places in the pictures: sheet pixels of the 2048 wide picture -> the common frame
def spot(B,x2,y2,cx,top=40.):
    s=1066/2089.; S=1216; import bod77 as b7; U_=b7.U; return (x2*1.875-cx)*s/U_,(S-46-(1066-(y2*1.875-top)*s))/1.,s
def pad(S,x0,x1,spread,lift=.0058,t=.0024,flare=.0060,nu=14,nv=21,rim=.0013):
    """a moulded leather cap over one shoulder. S: the shoulder seen from an axis across the body. spread(u): how far it reaches to the front and to the back (radians), u from the neck side to the arm"""
    u=np.linspace(0,1,nu); v=np.linspace(-1,1,nv); u=u-.030*np.sin(2*np.pi*u); v=np.sign(v)*(1-(1-np.abs(v))**1.15); U_,V_=np.meshgrid(u,v,indexing='ij'); c0=.16; cut=lambda q:1-np.sqrt(np.clip(1-np.clip(1-q/c0,0,1)**2,0,1)); w=1-.17*cut(U_)-.15*cut(1-U_); f0,b0=spread(U_); A=np.where(V_>0,V_*f0,V_*b0)*w; X_=x0+(x1-x0)*(U_+.045*np.abs(V_)**3*np.clip(1-U_*3,0,1)-.030*np.abs(V_)**3*np.clip(U_*3-2,0,1))
    P,n=S.at(A.ravel(),X_.ravel()); d=np.minimum(np.minimum(U_,1-U_)*(x1-x0),(1-np.abs(V_))*.075).ravel(); up=lift+flare*np.clip((U_.ravel()-.62)/.38,0,1)**1.6; P=P+n*up[:,None]; k=lambda i,j:i*nv+j; i,j=np.meshgrid(np.arange(nu-1),np.arange(nv-1),indexing='ij'); a,b,c,e=k(i,j).ravel(),k(i,j+1).ravel(),k(i+1,j).ravel(),k(i+1,j+1).ravel(); K=np.vstack([np.stack([a,b,e],1),np.stack([a,e,c],1)]); q=(np.cross(P[K[:,1]]-P[K[:,0]],P[K[:,2]]-P[K[:,0]])*n[K[:,0]]).sum(1).sum(); K=K if q>0 else K[:,::-1]
    for _ in range(3):      # the leather bridges small hollows
        G=P.reshape(nu,nv,3); G2=G.copy(); G2[1:-1,1:-1]=.5*G[1:-1,1:-1]+.125*(G[:-2,1:-1]+G[2:,1:-1]+G[1:-1,:-2]+G[1:-1,2:]); P=np.where((((G2-G).reshape(-1,3)*n).sum(1)>0)[:,None],G2.reshape(-1,3),P)
    n=vnorm(P,K); r=np.exp(-((d-.0035)/.0022)**2)*rim; r=np.where(d<1e-5,0,r); T=P+n*(t*np.where(d<1e-5,.72,1.)+r)[:,None]; Bt=P.copy(); ring=np.r_[[k(0,j) for j in range(nv)],[k(i,nv-1) for i in range(1,nu)],[k(nu-1,j) for j in range(nv-2,-1,-1)],[k(i,0) for i in range(nu-2,0,-1)]]; N=len(P); r1=np.roll(ring,-1); W_=np.vstack([np.stack([ring,r1,r1+N],1),np.stack([ring,r1+N,ring+N],1)]); V=np.vstack([T,Bt]); c=V.mean(0); q=(np.cross(V[W_[:,1]]-V[W_[:,0]],V[W_[:,2]]-V[W_[:,0]])*(V[W_[:,0]]-P.mean(0))).sum(); W_=W_ if q>0 else W_[:,::-1]; F=np.vstack([K,K[:,::-1]+N,W_]); u3=np.column_stack([U_.ravel(),V_.ravel(),d]); return V,F,np.vstack([u3,u3]),P,n
def padskin(col=BLACK,ro=.36):
    f=leather(col,ro,1.2,.14)
    def g(P,N,U):
        c,n2,r,m,s=f(P,N,U); d=U[:,2]; st=np.exp(-((d-.0082)/.0007)**2); dash=np.clip(np.sin((P@np.array([1.,.7,1.3]))*2*np.pi/.0026)*3+1.3,0,1); gr=np.exp(-((d-.0062)/.0006)**2); w=np.clip(noise(P,.016,8.)*2.4+.4,0,1)*np.exp(-((d-.0030)/.0020)**2)*.55+np.clip(noise(P,.030,2.)*2.-.25,0,1)*.10
        return c*(1-.45*gr)[:,None]+np.array([.019,.0185,.018])*(st*dash*.8)[:,None]+w[:,None]*np.array([.040,.037,.035]),n2,np.clip(r+.15*st+.12*w+.10*gr,0,1),m,s
    return g
def tny(k,B,hands,tone):
    out=[]; r=B.r; A=r['A']; P_={p['name']:p for p in B.L}; top=P_['top']; Xt,Ft,Wt=top['X'],top['F'],top['W']; pa=P_['pants']; Xp,Fp,Wp=pa['X'],pa['F'],pa['W']; X,F,W,N=surf(B); yn,ys=low(B,X); steel=solid(STEEL,.22,1.,.03)
    yb=float(np.percentile(Xt[:,1],1)); print('   shirt from',round(yb,3),'to',round(float(Xt[:,1].max()),3),'neck',round(yn,3),'shoulder',round(ys,3),'at',A['ShoulderL'].round(3),'wide',np.abs(Xt[:,0]).max().round(3))
    cz=float((np.percentile(Xt[:,2],2)+np.percentile(Xt[:,2],98))/2); S=Wrap(Xt,(0,0,cz),'y'); wt=bindto(Xt,Ft,Wt)
    # ---- harness. F and R: the rivets in front and behind on his left side
    H=HARN; yF,yR=H['yF'],H['yR']; ang=lambda x,y,front:float((lambda a:a[np.argmin(np.abs(np.sin(a)*S.rad(a,np.full_like(a,y))-x)+(np.cos(a)<0 if front else np.cos(a)>0)*9)])(np.linspace(-np.pi,np.pi,1441)))
    aF,aR=ang(H['xF'],yF,True),ang(H['xR'],yR,False); w1,w2=H['w1'],H['w2']; yr,yl,ym=H['yrib'],H['yribL'],H['mid']
    # round his right side: from the front rivet down across the chest, under the right arm, up the back
    q1=path([(aF+.10,yF+.002,w1),(aF,yF,w1),(ang(.004,ym,True),ym,w1),(-np.pi*.30,yr+.012,w1),(-np.pi*.50,yr,w1),(-np.pi*.70,yr+.014,w1),(aR-2*np.pi-.42 if aR>0 else aR-.42,yR-.012,w1),(aR-2*np.pi if aR>0 else aR,yR,w1),(aR-2*np.pi+.0 -.10 if aR>0 else aR-.10,yR+.002,w1)])
    # the short one round his left side
    q2=path([(aF-.06,yF+.004,w2),(aF,yF-.002,w2),((aF+np.pi/2)/2+.02,yF+(yl-yF)*.55,w2),(np.pi*.50,yl,w2),((aR+np.pi/2)/2-.02,yR+(yl-yR)*.55,w2),(aR,yR-.002,w2),(aR+.06,yR+.004,w2)])
    V2,K2,U2,g2=ribbon(S,q2,t=.0019,lift=.0006); out.append(piece('harness2',V2,K2,wt(V2),hide(),U2,1.05)); V1,K1,U1,g1=ribbon(S,q1,t=.0021,lift=.0010)
    # over the shoulder: a wide yoke, narrow where it meets the rivets
    Sx=Wrap(Xt[Xt[:,0]>.01],(0,ys-.060,cz),'x',na=200,h=.004); fa=lambda y,z:float(np.arctan2(z-cz,y-(ys-.060))); pF,_=S.at(aF,yF); pR,_=S.at(aR,yR); a0,a1=fa(*pF[1:]),fa(*pR[1:]); xt,wy=H['xtop'],H['wtop']
    q3=path([(a0+.16,pF[0]+.002,w1*1.15),(a0,pF[0]+.001,w1*1.35),(a0*.62,(pF[0]*.45+xt*.55),wy*.86),(a0*.30,xt,wy),(0.,xt,wy),(a1*.30,xt,wy),(a1*.62,(pR[0]*.45+xt*.55),wy*.86),(a1,pR[0]+.001,w1*1.35),(a1-.16,pR[0]+.002,w1*1.15)]); V3,K3,U3,g3=ribbon(Sx,q3,t=.0021,lift=.0022,round0=.012,round1=.012)
    out.append(piece('harness1',V1,K1,wt(V1),hide(),U1,1.1)); out.append(piece('yoke',V3,K3,wt(V3),hide(edge=.055),U3,1.1))
    # rivets and buckles
    def rivet(p,n,up,w=None,R=.0036): v,f=dome(p+n*up,n,R); out.append(piece('rivet',v,f,one(wt(p[None]) if w is None else w,v),steel,dens=1.5))
    def onribbon(g,s): i=int(np.argmin(np.abs(g['d']-s*g['L']))); return g['P'][i],g['n'][i],g['T'][i],g['W'][i],g['w'][i]
    rivet(pF,S.at(aF,yF)[1],.0052); rivet(pR,S.at(aR,yR)[1],.0052)
    for s in H['buckles']: p,n,T,w_,w=onribbon(g1,s); v,f=frame(p+n*.0040,n,T,.0200,w*1.16); out.append(piece('buckle',v,f,one(wt(p[None]),v),steel,dens=1.4))
    for s in H['rivets1']: p,n,T,w_,w=onribbon(g1,s); rivet(p,n,.0032,R=.0030)
    for s in H['rivets2']: p,n,T,w_,w=onribbon(g2,s); rivet(p,n,.0026,R=.0030)
    # the leather cap on his left shoulder
    if H.get('pad'):
        G=H['pad']; q=X[(X[:,0]>.02)&(X[:,1]>ys-.075)&(X[:,1]<ys+.09)]; Sp=Wrap(q,(0,ys-.060,cz),'x',na=200,h=.004,sm=(3.,2.4)); Sp=bridged(Sp,G['x0'],G['x1']); V,K,U,Pm,nm=pad(Sp,G['x0'],G['x1'],lambda u:(np.radians(np.interp(u,[0,.35,1.],G['front'])),np.radians(np.interp(u,[0,.35,1.],G['back'])))); w=wt_=four4(carry(X,F,W,V)); n1=len(V)//2; out.append(piece('pad',V,K,w,padskin(),U,1.15)); print('   shoulder cap: triangles',len(K),'from',Pm.min(0).round(3),'to',Pm.max(0).round(3))
        for a,b in G['rivets']: i=int(np.argmin(np.hypot(U[:n1,0]-a,(U[:n1,1]-b)*.6))); v,f=dome(V[i]+nm[i]*.0002,nm[i],.0036); out.append(piece('rivet',v,f,one(w[[i]],v),steel,dens=1.5))
    print('   harness: triangles',[len(K1),len(K2),len(K3)],'length',round(g1['L'],3),round(g2['L'],3),round(g3['L'],3),'front rivet',pF.round(3),'back rivet',pR.round(3))
    # ---- two silver chains, the longer one with a cross
    Xh=np.vstack([X,V3]); Fh=np.vstack([F,K3+len(X)]); Wh=np.vstack([W,wt(V3)]); Nh=vnorm(Xh,Fh)
    Q=H['neck']; C,nn,i=draped(Xh,Fh,Wh,Nh,Q[0],Q[1],yn+H['ch1'],power=1.9,lift=.0034,yback=Q[2],n=121); V,K,n,m=curb(C,(C,nn),.0084,.0068,.0042,.0018,tilt=.62,nu=9,nv=4); out.append(piece('chain',V,K,perlink(noarms(carry(X,F,W,V)),m),gold((.66,.66,.66),ro=.24),dens=1.)); print('   short chain: links',n,'triangles',len(K),'lowest',C[i].round(3),'behind',C[np.argmin(C[:,2])].round(3))
    C,nn,i=draped(Xh,Fh,Wh,Nh,Q[0]-.003,Q[1]+.003,yn+H['ch2'],power=1.25,lift=.0024,yback=Q[2]+.004,n=141); c0=C[i].copy(); n0=nn[i].copy(); C2,L=even(C,150); V,K=tube3(C2,.00150,5); w=four4(noarms(carry(X,F,W,V)))
    def links(P,Nn,U): q=np.arctan2(P[:,0],P[:,2])*40+P[:,1]*520; g=np.clip(np.abs(np.sin(q*1.35))*1.6-.25,.12,1); return np.asarray(STEEL)[None]*g[:,None],Nn,.18+.2*(1-g),np.ones(len(P)),np.zeros(len(P))
    out.append(piece('chain2',V,K,w,links,dens=.9)); p,n=c0,nrm(n0*[0,1,1]); x,f=cross(p+n*H['crossup'],n,h=.0430,w=.0275,t=.0032,b=.0060); f=evenbars(x,f,n); w0=four4(noarms(carry(X,F,W,(p-np.array([0,.022,0]))[None])))[0]; out.append(piece('cross',x,f,np.tile(w0,(len(x),1)),solid((.88,.88,.87),.30,1.,.02),dens=1.6)); print('   cross at',p.round(3))
    # ---- glove cuffs, and a thin bracelet above the left one
    for s in'LR': P,ax,_=strap('cuff',B,hands,s,-.0330,.0040,flatband(.0026,.07),hide(ro=.42,edge=.10),dens=1.15,pct=99,ownlimb=True,n=44); out.append(P)
    a,wr,mid,lat,up=handframe(r,'L'); p_,q_=A['WristL'],A['ElbowL']; ax=nrm(p_-q_); V,K,U,I=bandround(armpoints(B,hands,'L'),p_,ax,-.0440,-.0400,[(.5,.0016)],n=56,pct=97) if False else (None,)*4
    Xa=armpoints(B,hands,'L'); q=Xa-p_; t=q@ax; m=(t>-.047)&(t<-.037); c=p_+ax*(-.042)+(q[m]-t[m][:,None]*ax).mean(0); e1=nrm(np.cross(ax,[0,0,1.])); e2=np.cross(ax,e1); th=np.linspace(0,2*np.pi,65); a_=np.arctan2((Xa[m]-c)@e2,(Xa[m]-c)@e1); d_=np.hypot((Xa[m]-c)@e2,(Xa[m]-c)@e1); R=np.array([np.percentile(d_[np.abs((a_-h+np.pi)%(2*np.pi)-np.pi)<.3],97) for h in th[:-1]]); 
    for _ in range(8): R=.5*R+.25*np.roll(R,1)+.25*np.roll(R,-1)
    R=np.r_[R,R[:1]]+.0016; C=c+np.outer(R*np.cos(th),e1)+np.outer(R*np.sin(th),e2); V,K=tube3(C,.0017,6); w=carry(X,F,W,V); k_=np.zeros(w.shape[1]); k_[[SI[q+'L'] for q in('Fore0','Fore1')]]=1; w=w*k_; w/=np.maximum(1e-6,w.sum(1,keepdims=True)); w=one(w,V)
    def stones(P,Nn,U): h=np.arctan2((P-c)@e2,(P-c)@e1); g=np.abs(np.sin(h*30)); return np.array([.86,.86,.88])[None]*(.35+.65*np.clip(g*2-.3,0,1))[:,None],nrm(Nn+.5*np.cos(h*60)[:,None]*np.cross(ax,Nn)),.12+.2*(1-g),np.ones(len(P)),np.zeros(len(P))
    out.append(piece('bracelet',V,K,w,stones,dens=1.6))
    # ---- thigh rig on his right leg: two straps, two pouches, a strap up to the belt
    hip,knee=A['HipR'],A['KneeR']; ax=nrm(knee-hip); L=np.linalg.norm(knee-hip); sel=(Xp[:,0]<.004)&(Xp[:,1]<hip[1]+.02); wp=bindto(Xp,Fp,Wp); G=THIGH; Xl=Xp[sel]; bands=[]
    for i,(y0,y1) in enumerate(G['straps']):
        t0,t1=(y0-hip[1])/ax[1],(y1-hip[1])/ax[1]; t0,t1=min(t0,t1),max(t0,t1); V,K,U,I=bandround(Xl,hip,ax,t0,t1,flatband(.0021,.05),n=52,pct=97,ell=.35); w=wp(V); p=piece('thigh%d'%i,V,K,w,hide(edge=.11),U,1.05); p['N']=seam(p['N'],U,53); p['hi']=(V,K,p['N'],w); out.append(p); bands.append((V,U,w))
    for i,(V,U,w) in enumerate(bands):
        # which corner of the band looks outward and to the front
        mid_=np.abs(U[:,1]-.5)<.02; Q=V[mid_]; c=Q.mean(0); d=nrm(np.array([np.sin(G['side']),0,np.cos(G['side'])])*[1,0,1]); o=Q-c; j=int(np.argmax((o*d).sum(1)/np.linalg.norm(o[:,[0,2]],axis=1))); p=Q[j]; n=nrm(d-(d@ax)*ax); T=nrm(np.cross(ax,n)); wv=one(w[mid_][[j]],p[None]); up=-ax
        for a,b,dd,yo,dp,nm in((G['pa'],G['pb'],G['pd'],-.002,0.,'pouch'),): c0=p+n*(dd*.42)+up*yo; v,f,uv=rbox(c0,T,up,n,a,b,dd); out.append(piece(nm+str(i),v,f,one(wv,v),hide(edge=.0,wear=.10,ro=.44),np.column_stack([uv[:,0]*.5+.5,uv[:,1]*.5+.5,np.full(len(uv),a)]),1.1)); c1=c0+up*(b*.235)+n*(dd*.045); v,f,uv=rbox(c1,T,up,n,a*1.07,b*.60,dd*1.07); out.append(piece('flap'+str(i),v,f,one(wv,v),hide(edge=.075,wear=.18,ro=.40),np.column_stack([uv[:,1]*.5+.5,uv[:,0]*.5+.5,np.full(len(uv),b*.6)]),1.1)); v,f=dome(c1+n*(dd*.52)-up*b*.13,n,.0030); out.append(piece('snap'+str(i),v,f,one(wv,v),steel,dens=1.4))
        # a buckle on the front of the strap
        d2=nrm(np.array([np.sin(G['front']),0,np.cos(G['front'])])); j=int(np.argmax((o*d2).sum(1)/np.linalg.norm(o[:,[0,2]],axis=1))); p=Q[j]; n2=nrm(d2-(d2@ax)*ax); T2=nrm(np.cross(ax,n2)); hw=abs(G['straps'][i][1]-G['straps'][i][0]); v,f=frame(p+n2*.0016,n2,T2,.0150,hw*1.22,r=.0010); out.append(piece('buckle',v,f,one(w[mid_][[j]],v),steel,dens=1.4))
    # ---- his blade on the back
    if HARN.get('sword',1): import sword91; out+=sword91.sword(X,F,W,W[:,ARM].sum(1)<.20)
    # ---- the buckle of the belt
    yb_=G['belt']; m=(np.abs(Xp[:,0])<.02)&(np.abs(Xp[:,1]-yb_)<.010); z=float(np.percentile(Xp[m][:,2],98)); c=np.array([.0012,yb_,z+.0012]); v,f,uv=rbox(c,np.array([1.,0,0]),np.array([0,1.,0]),np.array([0,0,1.]),.0430,.0360,.0060); out.append(piece('plate',v,f,one(wp(c[None]),v),solid((.26,.26,.27),.38,1.,.03),dens=1.4)); print('   worn: triangles',sum(len(p['F']) for p in out),{p['name']:len(p['F']) for p in out})
    return dict(parts=out,bare={})
# heights are read off the front and back pictures (one unit = 1000 picture points from the sole)
HARN=dict(neck=(.0600,.9210,.9300),xF=.0700,yF=.836,xR=.0660,yR=.828,w1=.0245,w2=.0210,mid=.808,yrib=.755,yribL=.758,xtop=.0800,wtop=.0320,pad=dict(x0=.0560,x1=.1560,front=(46,58,84),back=(46,58,84),rivets=((.17,.80),(.40,.84),(.17,-.80),(.40,-.84))),buckles=(.20,.80),rivets1=(.36,.66),rivets2=(.30,.70),ch1=-.050,ch2=-.074,crossup=.0085)
THIGH=dict(straps=[(.4455,.4680),(.3935,.4160)],side=-1.05,front=-.25,pa=.0400,pb=.0460,pd=.0190,belt=.622)
def gloves(P,N,N2,col,ro,a,mid,lat,up):
    """thin black leather over the whole hand: ridges along the back, worn knuckles"""
    wr=a['wrist']; L=np.linalg.norm((a['f3']+a['f4'])/2-wr); q=P-wr; t=(q@mid)/L; b=(q@lat)/L; dz=np.clip((N@up-.15)/.3,0,1); c,n2,r,m,s=leather(BLACK,.36,1.1,.10)(P,N2,None); g=np.zeros(len(P)); 
    for x in(-.34,.0,.34): g+=np.exp(-((b-x*(.75+.25*t))/.020)**2)*np.clip((t-.22)/.08,0,1)*np.clip((.86-t)/.08,0,1)*dz
    s_=np.zeros(len(P)); 
    for x in(-.34,.0,.34): d=b-x*(.75+.25*t); s_+=np.sign(d)*np.exp(-((np.abs(d)-.020)/.014)**2)*np.clip((t-.22)/.08,0,1)*np.clip((.86-t)/.08,0,1)*dz
    n2=nrm(n2+lat*(s_*.45)[:,None]); kn=np.exp(-((t-1.0)/.10)**2)*dz; w=np.clip(noise(P,.010,2.)*2.+.5,0,1)*kn; c=c*(1+.25*g)[:,None]+w[:,None]*np.array([.020,.019,.018]); return c,n2,np.clip(r+.06*w,0,1)
