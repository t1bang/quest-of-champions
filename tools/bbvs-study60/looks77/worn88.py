# worn88.py : what Jory, Saan, Ike Midas, Lou Kane and Jay wear on wrists, neck and chest
import sys; sys.path[:0]=['/home/claude/n3/m4']
from worn77 import *
from gear77 import flatshade
GOLD=(1.,.62,.18); SILVER=(.80,.80,.79)
def striped(col,bars,ro=.95):
    """a knitted sweatband. bars: (from, to, colour) as shares of its width"""
    base=terry(col,ro,.0030); b_=[(a,b,np.asarray(c,float)) for a,b,c in bars]
    def f(P,N,U):
        c,n2,r,m,s=base(P,N,U); t=terry((1,1,1),ro,.0030)(P,N,U)[0]
        for a,b,q in b_: k=np.clip((U[:,1]-a)/.018,0,1)*np.clip((b-U[:,1])/.018,0,1); c=c*(1-k)[:,None]+(q[None]*t)*k[:,None]
        return c,n2,r,m,s
    return f
def gold(col=GOLD,ro=.17,brush=0.,n=.03):
    """polished metal with faint wear"""
    col=np.asarray(col,float)
    def f(P,N,U): w=noise(P,.006,3.); s=np.clip(noise(P,.0025,11.)*2.6-.55,0,1); return col[None]*(1+n*2*noise(P,.004)-.10*s)[:,None],N,np.clip(ro+.05*w+.16*s,.06,1),np.ones(len(P)),np.zeros(len(P))
    return f
def perlink(W,m):
    """every link stays stiff: one set of weights for its corners"""
    w=W.reshape(-1,m,W.shape[1]).mean(1); return four4(np.repeat(w,m,0))
def noarms(w): w=w.copy(); w[:,ARM]*=.04; return w/np.maximum(1e-9,w.sum(1,keepdims=True))
def smoothline(C,k=6):
    for _ in range(k): C=np.vstack([C[:1],.25*C[:-2]+.5*C[1:-1]+.25*C[2:],C[-1:]])
    return C
def even(C,n):
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; g=np.linspace(0,L[-1],n); return np.stack([np.interp(g,L,C[:,i]) for i in range(3)],1),L[-1]
def curb(C,Nn,pitch,la,lb,r,tilt=.62,flat=.78,nu=12,nv=5):
    """a flat gold chain: ovals lying in each other, all turned the same way. C: line it follows, Nn: away from the body"""
    C,L=even(C,400); n=max(6,int(round(L/pitch))); g=(np.arange(n)+.5)/n*(len(C)-1); i=g.astype(int); f=(g-i)[:,None]; c=C[i]*(1-f)+C[i+1]*f; T=nrm(C[np.minimum(i+6,len(C)-1)]-C[np.maximum(i-6,0)]); d,j=cKDTree(Nn[0]).query(c,k=4); w=1/(d+1e-4); w/=w.sum(1,keepdims=True); N=(Nn[1][j]*w[...,None]).sum(1); N=nrm(N-(N*T).sum(1,keepdims=True)*T); B=np.cross(T,N); u=np.linspace(0,2*np.pi,nu,endpoint=False); v=np.linspace(0,2*np.pi,nv,endpoint=False)+.4; V=[];K=[];M_=[]
    for q in range(n):
        b=B[q]*np.cos(tilt)+N[q]*np.sin(tilt); m=np.cross(T[q],b)*-1; m=m if m@N[q]>0 else -m; e=1.25; cu,su=np.cos(u),np.sin(u); x=np.sign(cu)*np.abs(cu)**(2/2.4)*la; y=np.sign(su)*np.abs(su)**(2/2.4)*lb; P=c[q]+np.outer(x,T[q])+np.outer(y,b); tn=nrm(np.roll(P,-1,0)-np.roll(P,1,0)); o=np.cross(tn,m); o=np.where(((P-c[q])*o).sum(1)[:,None]<0,-o,o); R=P[:,None]+r*(np.cos(v)[None,:,None]*o[:,None]+flat*np.sin(v)[None,:,None]*m[None,None]); V.append(R.reshape(-1,3)); a=np.arange(nu); 
        for h in range(nv): h2=(h+1)%nv; a2=(a+1)%nu; K.append(np.stack([a*nv+h,a2*nv+h,a2*nv+h2],1)+q*nu*nv); K.append(np.stack([a*nv+h,a2*nv+h2,a*nv+h2],1)+q*nu*nv)
    V=np.vstack(V); K=np.vstack(K); X=V[K[:2*nv*nu]]; mid=c[0]; 
    # outward: the volume of the first link decides
    k0=K[(K<nu*nv).all(1)]; q=np.cross(V[k0[:,1]]-V[k0[:,0]],V[k0[:,2]]-V[k0[:,0]]); vol=(q*(V[k0[:,0]]-mid)).sum(); K=K if vol>0 else K[:,::-1]; return V,K,n,nu*nv
def draped(X,F,W,N,side,yside,yfront,power=1.5,lift=.004,yback=None,n=121,sm=6,tuck=.0):
    """a line hanging round the neck: front part from side to side, and round the back if yback is given. returns points and the outward direction near them"""
    ok=W[:,ARM].sum(1)<.6; Xo,No=X[ok],N[ok]; ft=(No[:,2]>.02)&(np.abs(Xo[:,0])<side*1.9+.01)&(Xo[:,1]<yside+.03); 
    # of everything in front only the outermost counts
    A=Xo[ft]; g=.006; kx=np.round(A[:,:2]/g).astype(int); o=np.lexsort((A[:,2],kx[:,1],kx[:,0])); kk=kx[o]; last=np.r_[np.any(kk[1:]!=kk[:-1],1),True]; A=A[o][last]; tf=cKDTree(A[:,:2]); u=np.linspace(-1,1,n); fx=side*np.sign(u)*np.abs(u)**.92; fy=yfront+(yside-yfront)*np.abs(u)**power; d,j=tf.query(np.column_stack([fx,fy]),k=5); w=1/(d+.002); w/=w.sum(1,keepdims=True); fz=(A[j][:,:,2]*w).sum(1); C=np.column_stack([fx,fy,fz])
    if yback is not None:
        bk=(Xo[:,1]>min(yside,yback)-.03)&(Xo[:,1]<yback+.04)&(np.abs(Xo[:,0])<side*1.5); zb=Xo[bk][np.abs(Xo[bk,0])<.02][:,2].min(); zs=(fz[0]+fz[-1])/2; a=np.linspace(np.pi/2,3*np.pi/2,61)[1:-1]; q=zs-zb; C=np.vstack([C,np.column_stack([side*np.sin(a),yside+(yback-yside)*np.clip(-np.cos(a),0,1)**.8,zs+np.cos(a)*q])])
    tr=cKDTree(Xo); closed=yback is not None
    for _ in range(sm):
        d,j=tr.query(C,k=6); w=1/(d+1e-3); w/=w.sum(1,keepdims=True); nn=nrm((No[j]*w[...,None]).sum(1)); h=((C-(Xo[j]*w[...,None]).sum(1))*nn).sum(1); C=C+nn*(lift-h)[:,None]
        if closed: C=lowpass(C,True,.02)
        else: C=smoothline(C,5)
    if closed: C=np.vstack([C,C[:1]]); nn=np.vstack([nn,nn[:1]])
    elif tuck: q=np.clip((np.abs(np.linspace(-1,1,len(C)))-.80)/.20,0,1); C=C-nn*(tuck*q)[:,None]
    for _ in range(12): nn=nrm(np.vstack([nn[:1],nn[:-2]+2*nn[1:-1]+nn[2:],nn[-1:]]))
    i=int(np.argmin(np.where(C[:,2]>C[:,2].mean(),C[:,1],9))); return C,nn,i
def surf(B): X,F,W=B.full[:3]; return X,F,W,vnorm(X,F)
def low(B,X):
    """heights that fit this body: neck joint, shoulders"""
    r=B.r; return r['raw']['neck'][1],r['A']['ShoulderL'][1]
# ---- Jory: charcoal sweatbands with two light stripes
def jor(k,B,hands,tone):
    out=[]; g=(.30,.30,.31)
    for s in'LR': P,ax,_=strap('sweat',B,hands,s,-.0455,-.0035,soft(.0048,.15),striped((.030,.030,.032),((.30,.42,g),(.58,.70,g))),dens=1.1,pct=98,ownlimb=True); out.append(P)
    return dict(parts=out,bare={})
# ---- Saan: navy sweatbands with a teal stripe
def saa(k,B,hands,tone):
    out=[]
    for s in'LR': P,ax,_=strap('sweat',B,hands,s,-.0505,-.0035,soft(.0050,.15),striped((.0075,.0125,.045),((.36,.64,(.012,.27,.27)),)),dens=1.1,pct=98,ownlimb=True); out.append(P)
    return dict(parts=out,bare={})
# ---- Ike: wide gold bangles, a heavy gold chain and a little pixel man
MAN=["......#######......",".....#BBBBBBB#.....","....#BBBBBBBBB#....","....#BBBWWBBBB##...","...#BBBBBBBBBBBB#..","....#SKKKKKKKS#....","....#SKKSKKKKS#....","....#SSSSSSSSS#....",".....#SSSNSSS#.....","....##BSSSSSB##....","...#BBBWWWWWBBB#...","..#BBBBWNWNWBBBB#..",".#BB#BBWWWWWBB#BB#.",".#SS#BBWNWNWBB#SS#.",".####BBBWWWBBB####.","....#DDDDDDDDD#....","....#DDDD#DDDD#....","....#DDD###DDD#....","...#RRRR#.#RRRR#...","..#RRWWR#.#RWWRR#..","..#WWWWW#.#WWWWW#..","...#####...#####..."]
MCOL={'#':(.78,.78,.76),'B':(.012,.105,.42),'S':(.62,.30,.14),'K':(.010,.010,.012),'N':(.10,.055,.03),'W':(.70,.70,.68),'D':(.010,.040,.13),'R':(.52,.018,.018)}
def pixelman(p,n,h,t=.0030):
    """a charm cut out of thick plate, one block per picture point. p: where it hangs, h: its height"""
    R_=len(MAN); C_=len(MAN[0]); e=h/R_; u=nrm(np.array([0,1.,0])-n*n[1]); s=np.cross(u,n); on=np.array([[c!='.' for c in r] for r in MAN]); V=[];K=[];U=[]; org=p-s*(C_/2*e)+n*.0006
    def q(a,b,c,d,uv): i=len(V); V.extend([a,b,c,d]); U.extend(uv); K.extend([[i,i+1,i+2],[i,i+2,i+3]])
    at_=lambda x,y,z:org+s*(x*e)-u*(y*e)+n*z
    for r in range(R_):
        for c in range(C_):
            if not on[r,c]: continue
            z=t*(1.0 if MAN[r][c]=='#' else 1.55); uv=[(c+.02,r+.98,1),(c+.98,r+.98,1),(c+.98,r+.02,1),(c+.02,r+.02,1)]; q(at_(c,r+1,z),at_(c+1,r+1,z),at_(c+1,r,z),at_(c,r,z),uv)
            for dr,dc,a,b in((0,-1,(c,r),(c,r+1)),(0,1,(c+1,r+1),(c+1,r)),(-1,0,(c+1,r),(c,r)),(1,0,(c,r+1),(c+1,r+1))):
                rr,cc=r+dr,c+dc; z0=0. if not(0<=rr<R_ and 0<=cc<C_ and on[rr,cc]) else t*(1.0 if MAN[rr][cc]=='#' else 1.55)
                if z0<z-1e-6: q(at_(*a,z0),at_(*b,z0),at_(*b,z),at_(*a,z),[(c+.5,r+.5,0)]*4)
    V=np.array(V); K=np.array(K); f=np.cross(V[K[0,1]]-V[K[0,0]],V[K[0,2]]-V[K[0,0]])@n; K=K if f>0 else K[:,::-1]; tab=np.array([[MCOL.get(c,(0,0,0)) for c in r] for r in MAN])
    def fn(P,N,Q):
        x,y=Q[:,0],Q[:,1]; c=np.clip(x.astype(int),0,C_-1); r=np.clip(y.astype(int),0,R_-1); col=tab[r,c].copy(); ed=np.minimum(np.minimum(x-np.floor(x),1-(x-np.floor(x))),np.minimum(y-np.floor(y),1-(y-np.floor(y)))); g=np.where(Q[:,2]>.5,np.clip(ed/.10,0,1)*.35+.65,.75); N2=nrm(N+(s[None]*np.where(x-np.floor(x)<.12,-.35,np.where(x-np.floor(x)>.88,.35,0))[:,None]+u[None]*np.where(y-np.floor(y)<.12,.35,np.where(y-np.floor(y)>.88,-.35,0))[:,None])*(Q[:,2]>.5)[:,None]); return col*g[:,None],N2,np.full(len(P),.26),np.zeros(len(P)),np.zeros(len(P))
    return V,K,np.array(U,float),fn
def block(name,V,K,W,fn,U=None,dens=1.): x,f,n=flatshade(V,K,.9); u=None if U is None else U[K].reshape(-1,3); return dict(name=name,X=x,F=f,N=n,D=np.zeros((len(x),1,3)),W=np.tile(W,(len(x),1)),kind='fn',fn=fn,uvw=u,dens=dens,hi=(x,f,n,np.tile(W,(len(x),1))))
def ike(k,B,hands,tone):
    out=[]
    for s in'LR': P,ax,_=strap('bangle',B,hands,s,-.0330,-.0095,[(.10,-.0014),(.02,.0002),(0.,.0022),(.02,.0036),(.07,.0044),(.5,.0046),(.93,.0044),(.98,.0036),(1.,.0022),(.98,.0002),(.90,-.0014)],gold(ro=.13),rigid=1.,dens=1.2,pct=99,ell=.9,ownlimb=True); out.append(P)
    X,F,W,N=surf(B); yn,ys=low(B,X); print('   neck',round(yn,3),'shoulder',round(ys,3)); C,nn,i=draped(X,F,W,N,.070,yn+.000,yn-.072,power=1.55,lift=.0070,yback=yn+.003,n=121); L_=curb(C,(C,nn),.0150,.0128,.0078,.0040,tilt=.60,nu=12,nv=5); V,K,n,m=L_; w=perlink(noarms(carry(X,F,W,V)),m); print('   big chain: links',n,'triangles',len(K),'lowest',C[i].round(3)); out.append(piece('chain',V,K,w,gold(ro=.16),dens=1.1))
    p,pn=C[i],nrm(nn[i]*[.0,1,1]); w0=four4(noarms(carry(X,F,W,p[None])))[0]; u=nrm(np.array([0,1.,0])-pn*pn[1]); sd=np.cross(u,pn); bl=lathe(p-u*.0095+pn*.0030,sd,u,[(-.0062,.80),(-.0058,1.),(.0058,1.),(.0062,.80)],.0056,.0125,24,3.2); out.append(piece('bail',bl[0],bl[1],np.tile(w0,(len(bl[0]),1)),gold(ro=.15),dens=1.1)); top=p-u*.0205; d,j=cKDTree(X).query(top[None],k=8); ld=float(((X[j[0]]-top)@pn).max()); V,K,U,fn=pixelman(top+pn*(max(0,ld)+.0010),pn,.070); out.append(block('charm',V,K,w0,fn,U,dens=1.5)); print('   pixel man: triangles',len(K)); return dict(parts=out,bare={})
# ---- Lou: two gold chains on the open chest, the longer one with a coin
def coin(c,n,R,t=.0030):
    u=nrm(np.array([0,1.,0])-n*n[1]); s=np.cross(u,n); V,K=lathe(c,n,u,[(-.0004,.96),(.0006,1.),(t*.8,1.),(t,.965),(t,.90),(t*.80,.86),(t*.78,.5),(t*.78,.002)],R,R,44,2.)
    def fn(P,N,U):
        q=P-c; x,y=q@s,q@u; d=np.hypot(x,y)/R; a=np.arctan2(x,y); front=np.clip((N@n-.5)/.3,0,1)
        def hgt(Q): q=Q-c; x,y=q@s,q@u; d=np.hypot(x,y)/R; a=np.arctan2(x,y); pet=np.clip(np.cos(a*4)**2*1.15-d/.62,0,1); lea=np.exp(-((d-.72)/.055)**2)*(.5+.5*np.cos(a*18)); st=np.exp(-((d-.16)/.09)**2); return .0009*pet**.6+.0006*lea+.0006*st
        n2=bump(P,N,lambda Q:hgt(Q)); h=hgt(P)/.0009; return np.asarray(GOLD)[None]*(.55+.45*np.clip(h*1.3+(d>.86),0,1)*front+.45*(1-front))[:,None],nrm(N*(1-front)[:,None]+n2*front[:,None]),np.clip(.24-.06*h,.1,1),np.ones(len(P)),np.zeros(len(P))
    return V,K,fn
def lou(k,B,hands,tone):
    out=[]; X,F,W,N=surf(B); yn,ys=low(B,X); print('   neck',round(yn,3),'shoulder',round(ys,3)); C,nn,i=draped(X,F,W,N,.044,yn-.004,yn-.052,power=1.5,lift=.0036,n=91,tuck=.012); V,K,n,m=curb(C,(C,nn),.0094,.0080,.0050,.0025,tilt=.55,nu=12,nv=5); w=perlink(noarms(carry(X,F,W,V)),m); print('   short chain: links',n,'triangles',len(K),'lowest',C[i].round(3)); out.append(piece('chain',V,K,w,gold(ro=.17),dens=1.1))
    C,nn,i=draped(X,F,W,N,.046,yn-.010,yn-.100,power=1.25,lift=.0026,n=121,tuck=.012); V,K,n,m=curb(C,(C,nn),.0070,.0058,.0033,.0016,tilt=.8,nu=9,nv=4); w=perlink(noarms(carry(X,F,W,V)),m); print('   long chain: links',n,'triangles',len(K),'lowest',C[i].round(3)); out.append(piece('chain2',V,K,w,gold(ro=.18),dens=1.))
    p,pn=C[i],nrm(nn[i]*[.0,1,1]); u=nrm(np.array([0,1.,0])-pn*pn[1]); c=p-u*.0185; d,j=cKDTree(X).query(c[None],k=10); ld=float(((X[j[0]]-c)@pn).max()); c=c+pn*(max(0,ld)+.0012); w0=four4(noarms(carry(X,F,W,p[None])))[0]; V,K,fn=coin(c,pn,.0165); out.append(piece('coin',V,K,np.tile(w0,(len(V),1)),fn,dens=1.7)); return dict(parts=out,bare={})
# ---- Jay: leather wristbands with a stud, a silver chain with a cross
def jay(k,B,hands,tone):
    out=[]
    for s in'LR':
        P,ax,_=strap('band',B,hands,s,-.0300,-.0080,flatband(.0024,.08),leatherstrap((.0125,.0120,.0120),.42),dens=1.2,pct=98,ownlimb=True); out.append(P); a,wr,mid,lat,up=handframe(B.r,s); q=P['X']-wr; up=nrm(up-(up@ax)*ax); m=np.abs(q@ax+.0190)<.006; c=wr+ax*(-.0190)+up*float((q[m]@up).max()); V,K=lathe(c,up,ax,[(-.0010,1.),(.0006,1.),(.0013,.90),(.0017,.62),(.0018,.002)],.0042,.0042,24,2.); out.append(piece('stud'+s,V,K,np.tile(four4(P['W'].mean(0)[None])[0],(len(V),1)),solid(SILVER,.20,1.,.02),dens=1.4))
    X,F,W,N=surf(B); yn,ys=low(B,X); print('   neck',round(yn,3),'shoulder',round(ys,3)); C,nn,i=draped(X,F,W,N,.040,yn-.010,yn-.078,power=1.25,lift=.0022,n=141,tuck=.010); C2,L=even(C,150); V,K=tube3(C2,.00150,6); w=noarms(carry(X,F,W,V)); w=four4(w)
    def links(P,Nn,U): q=np.arctan2(P[:,0],P[:,2])*40+P[:,1]*520; g=np.clip(np.abs(np.sin(q*1.35))*1.6-.25,.12,1); return np.asarray(SILVER)[None]*g[:,None],Nn,.18+.2*(1-g),np.ones(len(P)),np.zeros(len(P))
    out.append(piece('chain',V,K,w,links,dens=.9)); p,n=C[i],nrm(nn[i]*[0,1,1]); x,f=cross(p+n*.0016,n,h=.040,w=.026,t=.0030,b=.0056); w0=four4(noarms(carry(X,F,W,p[None])))[0]; out.append(piece('cross',x,f,np.tile(w0,(len(x),1)),solid((.93,.93,.92),.40,1.,.02),dens=1.6)); print('   cross at',p.round(3)); return dict(parts=out,bare={})
