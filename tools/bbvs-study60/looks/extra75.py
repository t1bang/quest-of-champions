# extra75.py : clean cuts, rolled edges, chain links, hand relief, loose hair, body balls
import sys; sys.path.insert(0,'/home/claude/n1/py')
from head75 import *
from scipy.spatial import cKDTree
def isocut(X,F,s):
    """keep the part where s<0, cut along the smooth line s=0. returns X,F, source (i,j,t) of the new corners and the border edges"""
    n=len(X); neg=s<0; k=neg[F].sum(1); full=F[k==3]; mix=np.where((k==1)|(k==2))[0]; key={}; I=[];J=[];T=[]; out=[]; edge=[]
    def cut(a,b):
        q=(min(a,b),max(a,b)); r=key.get(q)
        if r is None: t=s[a]/(s[a]-s[b]); t=min(.97,max(.03,t)); r=n+len(I); key[q]=r; I.append(a);J.append(b);T.append(t)
        return r
    for f in mix:
        a,b,c=F[f]
        for _ in range(3):
            if (neg[a] and not neg[b] and not neg[c]) or (neg[a] and neg[b] and not neg[c]): break
            a,b,c=b,c,a
        if neg[b]: bc=cut(b,c); ac=cut(a,c); out+=[[a,b,bc],[a,bc,ac]]; edge.append((bc,ac))
        else: ab=cut(a,b); ac=cut(a,c); out.append([a,ab,ac]); edge.append((ab,ac))
    I,J,T=np.array(I,int),np.array(J,int),np.array(T); Xn=X[I]*(1-T)[:,None]+X[J]*T[:,None] if len(I) else np.zeros((0,3)); return np.vstack([X,Xn]),np.vstack([full,np.array(out,int).reshape(-1,3)]),(I,J,T),np.array(edge,int).reshape(-1,2)
def rim(X,F,edge,N,thick,back):
    """roll a border inward: a visible thickness, then a flap that turns back under"""
    b=np.unique(edge); m={v:i for i,v in enumerate(b)}; n0=len(X); kd=np.zeros((len(X),3)); cn=np.zeros(len(X)); c=X[F].mean(1); isb=np.zeros(len(X),bool); isb[b]=True; tb=isb[F].any(1)
    for q in range(3): v=F[tb,q]; np.add.at(kd,v,c[tb]-X[v]); np.add.at(cn,v,1)
    bk=nrm(kd[b]/np.maximum(1,cn[b])[:,None]); nn=N[b]; bk=nrm(bk-(bk*nn).sum(1,keepdims=True)*nn); r0=X[b]-nn*thick*.35-bk*thick*.45; r1=X[b]-nn*thick; r2=X[b]-nn*thick*1.15+bk*back; Xo=np.vstack([X,r0,r1,r2]); k=len(b); Q=[]
    for u,v in edge:
        a,c_=m[u],m[v]; R=[(u,v),(n0+a,n0+c_),(n0+k+a,n0+k+c_),(n0+2*k+a,n0+2*k+c_)]
        for (p,q),(p1,q1) in zip(R[:-1],R[1:]): Q+=[[q,p,p1],[q,p1,q1]]
    return Xo,np.vstack([F,np.array(Q,int)]),np.r_[np.arange(n0),b,b,b]
def taubin(X,F,w,it=120,l=.5,m=-.52):
    _,An,_=lap(F,len(X)); Y=X.copy()
    for _ in range(it): Y=Y+w[:,None]*l*(An@Y-Y); Y=Y+w[:,None]*m*(An@Y-Y)
    return Y
def chain(curve,nor,link=.0058,r=.0019,squash=.72,seg=9,sid=5,gap=.0076,tilt=38.):
    """round links along a curve that lies on a surface with normals nor (metres)"""
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(curve,axis=0),axis=1))]; n=int(L[-1]/gap); s=(np.arange(n)+.5)*L[-1]/n; f=lambda a:np.stack([np.interp(s,L,a[:,i]) for i in range(3)],1); C,Nn=f(curve),nrm(f(nor)); T=nrm(np.gradient(C,axis=0)); Nn=nrm(Nn-(Nn*T).sum(1,keepdims=True)*T); B=np.cross(T,Nn); V=[];F=[]
    for i in range(n):
        a_=np.radians(tilt if i%2 else -tilt); u=T[i]; v=B[i]*np.cos(a_)+Nn[i]*np.sin(a_); w=np.cross(u,v); b0=len(V)
        for j in range(seg):
            t=2*np.pi*j/seg; d=np.cos(t)*u*link*1.0+np.sin(t)*v*link*squash; e=nrm(np.cos(t)*u*squash+np.sin(t)*v)
            for q in range(sid): z=2*np.pi*q/sid; V.append(C[i]+Nn[i]*(r*.9+link*squash*np.sin(np.radians(tilt))*.55)+d+e*r*np.cos(z)+w*r*np.sin(z))
        for j in range(seg):
            for q in range(sid): a,b,c,d=b0+j*sid+q,b0+j*sid+(q+1)%sid,b0+((j+1)%seg)*sid+q,b0+((j+1)%seg)*sid+(q+1)%sid; F+=[[a,c,b],[b,c,d]]
    V,F=np.array(V),np.array(F); q=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); vol=(q*(V[F[:,0]]-np.repeat(C,seg*sid*2,0))).sum(); return V,(F if vol>0 else F[:,::-1])
def cuff(X,c0,ax,t0,t1,off=.0012,n=64):
    """a solid band round a limb, from height t0 to t1 along ax, made to measure"""
    e1=nrm(np.cross(ax,[0,0,1.])); e2=np.cross(ax,e1); p=X-c0; t=p@ax; m=(t>t0+.002)&(t<t1-.001); x,y,t=p[m]@e1,p[m]@e2,t[m]; cx,cy=(np.percentile(x,1)+np.percentile(x,99))/2,(np.percentile(y,1)+np.percentile(y,99))/2; a=np.arctan2(y-cy,x-cx); d=np.hypot(x-cx,y-cy); an=np.arange(n)*2*np.pi/n; r=np.zeros((2,n))
    for i,q in enumerate(an):
        w=np.abs((a-q+np.pi)%(2*np.pi)-np.pi)<.20
        for h in(0,1): u=w&((t>(t0+t1)/2) if h else (t<=(t0+t1)/2)); r[h,i]=np.percentile(d[u],96) if u.sum()>3 else np.nan
    for h in(0,1): k=~np.isnan(r[h]); r[h]=np.interp(an,an[k],r[h][k],period=2*np.pi) if k.any() else r[1-h]
    for _ in range(10): r=.5*r+.25*np.roll(r,1,1)+.25*np.roll(r,-1,1)
    # an ellipse carries most of the shape, the arm only a little
    c2,s2=np.cos(an),np.sin(an); A=np.stack([np.ones(n),np.cos(2*an),np.sin(2*an)],1)
    for h in(0,1): q=A@np.linalg.lstsq(A,r[h],rcond=None)[0]; r[h]=np.maximum(.35*r[h]+.65*q,r[h]-.0006)+off
    H=t1-t0; u=H/.030; rows=[(.0,-.0065),(.0002,-.0030),(-.0004,-.0004),(.0000,.0008),(.0009*u,.0016),(.0026*u,.0018),(.0040*u,.0013),(.0046*u,.0004),(.0054*u,.0002),(.0064*u,.0006),(.35*H,.0011),(.65*H,.0011),(H-.0064*u,.0006),(H-.0054*u,.0002),(H-.0046*u,.0004),(H-.0040*u,.0013),(H-.0026*u,.0018),(H-.0009*u,.0016),(H,.0008),(H+.0004,-.0004),(H-.0002,-.0026),(H-.004,-.0042),(H-.014,-.0060)]; V=[]; K=[]
    for h,o in rows: f=np.clip((h/H-.25)/.5,0,1); R=r[0]*(1-f)+r[1]*f+o; V.append(c0+ax*(t0+h)+np.outer(cx+R*c2,e1)+np.outer(cy+R*s2,e2))
    V=np.vstack(V)
    for j in range(len(rows)-1):
        for i in range(n): q,b,c,d_=j*n+i,j*n+(i+1)%n,(j+1)*n+i,(j+1)*n+(i+1)%n; K+=[[q,b,d_],[q,d_,c]]
    K=np.array(K); ce=c0+ax*(t0+H/2)+e1*cx+e2*cy; nn=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); w=(nn*(V[K[:,0]]-ce)).sum(1)[10*n*2:11*n*2].sum(); return V,(K if w>0 else K[:,::-1])
BAND={'toneb':.0118,'dachaman':.0100,'tonyt':.0100}
def four(a,n): return np.stack([np.ones_like(a)]+[f(i*a) for i in range(1,n+1) for f in(np.cos,np.sin)],1)
def neckline(k,X,F,s,cl,HX):
    """a drawn neck hole for the tees: smooth all the way round. returns the new cut field and the hole's middle"""
    X1,F1,_,ed=isocut(X,F,s); b=X1[np.unique(ed)]; b=b[b[:,1]>.70]; c=HX[HX[:,1]<np.percentile(HX[:,1],12)].mean(0)[[0,2]]; an=lambda P:np.arctan2(P[:,0]-c[0],P[:,2]-c[1]); a=an(b); rr=np.hypot(X[:,0]-c[0],X[:,2]-c[1]); A=an(X)
    if k=='toneb': q=np.linalg.lstsq(np.vstack([four(a,3),np.diag([0,0,.6,.6,2.,2.,3.])]),np.r_[b[:,1],np.zeros(7)],rcond=None)[0]; f=lambda t:four(t,3)@q; m=(rr<.10)&(X[:,1]>.86); s=np.where(m,np.clip((X[:,1]-f(A))/.02,-1,1),s)
    else: y0=np.median(b[np.abs(a)<.26,1]); f=lambda t:y0+.0008+.075*(1-np.cos(t))/2; m=(rr<.10)&(X[:,1]>y0-.03)&(np.abs(A)<1.15)&np.isin(cl,[0,1,5,6,-1]); s=np.where(m,np.maximum(np.where(X[:,1]<f(A),-1.,s),np.clip((X[:,1]-f(A))/.02,-1,1)),s)
    return s,c
def neckband(k,X,F,N,b,c,n=132):
    """a sewn band round the hole: b border corners, c the hole's middle. returns corners, faces, place along and across"""
    w=BAND[k]; a=np.arctan2(b[:,0]-c[0],b[:,2]-c[1]); r=np.hypot(b[:,0]-c[0],b[:,2]-c[1]); t=np.arange(n)*2*np.pi/n-np.pi
    if k=='toneb': fy=four(t,4)@np.linalg.lstsq(four(a,4),b[:,1],rcond=None)[0]; fr=four(t,4)@np.linalg.lstsq(four(a,4),r,rcond=None)[0]
    else:
        q=np.abs(a)<.62; y0=np.median(b[np.abs(a)<.26,1]); r0=np.median(r[np.abs(a)<.3]); r1=np.median(r[(np.abs(a)>.45)&(np.abs(a)<.62)]) if ((np.abs(a)>.45)&(np.abs(a)<.62)).any() else r0; fy=y0+.066*(1-np.cos(t))/2; g=np.clip((np.abs(t)-.50)/.9,0,1); g=g*g*(3-2*g); fr=(r0+(r1-r0)*np.clip(np.abs(t)/.55,0,1)**2)*(1-g)+.0505*g
    A=np.stack([c[0]+fr*np.sin(t),fy,c[1]+fr*np.cos(t)],1); T=nrm(np.roll(A,-1,0)-np.roll(A,1,0)); tr=cKDTree(X); out=np.stack([np.sin(t),0*t,np.cos(t)],1); B=np.zeros((n,3)); Nn=np.zeros((n,3))
    for i in range(n):      # walk down the cloth from the edge
        d=nrm(np.cross(T[i],[0,1.,0])); d=d if d@out[i]>0 else -d; j=np.array(tr.query_ball_point(A[i]+(d*.6-np.array([0,.8,0]))*w,.0075)); 
        if len(j)>3: Nn[i]=nrm(N[j].mean(0)); q=X[j].mean(0)-A[i]; q-=T[i]*(q@T[i]); B[i]=q
        else: Nn[i]=nrm(out[i]+[0,.8,0]); B[i]=out[i]*.5-np.array([0,.85,0])
    B=nrm(B)
    for _ in range(14): B=.5*B+.25*np.roll(B,1,0)+.25*np.roll(B,-1,0); Nn=.5*Nn+.25*np.roll(Nn,1,0)+.25*np.roll(Nn,-1,0)
    B=nrm(B); Nn=nrm(Nn-(Nn*B).sum(1,keepdims=True)*B-(Nn*T).sum(1,keepdims=True)*T); Nn=np.where(((Nn*(out+[0,.7,0])).sum(1)<0)[:,None],-Nn,Nn)
    rows=[(1.06,-.0016),(1.03,.0010),(.97,.0019),(.80,.0024),(.50,.0027),(.22,.0025),(.04,.0021),(-.07,.0012),(-.09,-.0001),(-.02,-.0014),(.20,-.0026),(.60,-.0040)]; V=[]; U=[]
    for q,h in rows: V.append(A+B*w*q+Nn*h); U.append(np.column_stack([np.arange(n)/n,np.full(n,q)]))
    # one column is doubled so the pattern closes
    V=[np.vstack([v,v[:1]]) for v in V]; U=[np.vstack([u,[[1.,u[0,1]]]]) for u in U]; m=n+1; K=[]
    for j in range(len(rows)-1):
        for i in range(n): q,b_,c_,d_=j*m+i,j*m+i+1,(j+1)*m+i,(j+1)*m+i+1; K+=[[q,b_,d_],[q,d_,c_]]
    V,U,K=np.vstack(V),np.vstack(U),np.array(K); nn=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); s=(nn[4*n*2:5*n*2]*np.repeat(Nn,2,0)).sum(); K=K if s>0 else K[:,::-1]; L=np.linalg.norm(A-np.roll(A,1,0),axis=1).sum(); return V,K,U,L,A-Nn*.0014
def hemline(X,cl,c0,ax,nb=30):
    """where a sleeve ends on an arm: smooth height along the axis for every angle round it"""
    e1=nrm(np.cross(ax,[0,0,1.])); e2=np.cross(ax,e1); p=X-c0; t=p@ax; a=np.arctan2(p@e2,p@e1); k=(cl==0)|(cl==1); T=[];A=[];Q=[]
    for i in range(nb):
        q=-np.pi+(i+.5)*2*np.pi/nb; m=k&(np.abs((a-q+np.pi)%(2*np.pi)-np.pi)<np.pi/nb*1.6)
        if m.sum()<12: continue
        o=np.argsort(t[m]); u=t[m][o]; s=(cl[m][o]==0).astype(float); bad=np.cumsum(s)+(s.sum()*0+np.r_[(1-s)[::-1].cumsum()[::-1][1:],0]); j=int(bad.argmin()); T.append(u[j]+.0006); A.append(q); Q.append(bad[j]/m.sum())
    T,A,Q=map(np.array,(T,A,Q)); w=np.exp(-(Q/.12)**2)+.02; f=np.median(T)*np.ones(len(T))
    for _ in range(6): g=w*np.exp(-((T-f)/.007)**2)+1e-4; q=np.linalg.lstsq(four(A,2)*g[:,None],T*g,rcond=None)[0]; f=four(A,2)@q
    return (e1,e2,q),float(np.abs(T-f).mean())
def hemband(X,c0,ax,h,w=.0100,n=72):
    """a sewn hem on the sleeve's end. returns corners, faces, place round and across, length"""
    e1,e2,q=h; p=X-c0; t=p@ax; x,y=p@e1,p@e2; an=np.arange(n)*2*np.pi/n-np.pi; tb=four(an,2)@q; a0=np.arctan2(y,x); m=np.abs(t-four(a0,2)@q)<.016; cx,cy=(np.percentile(x[m],1)+np.percentile(x[m],99))/2,(np.percentile(y[m],1)+np.percentile(y[m],99))/2; a=np.arctan2(y-cy,x-cx); d=np.hypot(x-cx,y-cy); R=np.zeros((2,n))
    for i,z in enumerate(an):
        near=np.abs((a-z+np.pi)%(2*np.pi)-np.pi)<.16
        for j,(lo,hi) in enumerate(((-.0035,.0035),(-w-.004,-w+.002))): u=near&(t>tb[i]+lo)&(t<tb[i]+hi); R[j,i]=np.percentile(d[u],80) if u.sum()>2 else np.nan
    for j in(0,1): k=~np.isnan(R[j]); R[j]=np.interp(an,an[k],R[j][k],period=2*np.pi) if k.any() else R[1-j]
    R[0]=np.maximum(R[0],R[1]-.0015)
    for _ in range(8): R=.5*R+.25*np.roll(R,1,1)+.25*np.roll(R,-1,1)
    rows=[(1.10,-.0014),(1.05,.0006),(.97,.0015),(.80,.0018),(.50,.0021),(.20,.0021),(.02,.0017),(-.10,.0008),(-.13,-.0006),(-.06,-.0020),(.25,-.0030),(.70,-.0040)]; V=[];U=[]
    for v,o in rows: r=R[0]*(1-np.clip(v,0,1))+R[1]*np.clip(v,0,1)+o+.0004; z=tb-v*w; P=c0+np.outer(z,ax)+np.outer(cx+r*np.cos(an),e1)+np.outer(cy+r*np.sin(an),e2); V.append(np.vstack([P,P[:1]])); U.append(np.column_stack([np.arange(n+1)/n,np.full(n+1,v)]))
    m=n+1; K=[]
    for j in range(len(rows)-1):
        for i in range(n): a_,b_,c_,d_=j*m+i,j*m+i+1,(j+1)*m+i,(j+1)*m+i+1; K+=[[a_,b_,d_],[a_,d_,c_]]
    V,U,K=np.vstack(V),np.vstack(U),np.array(K); ce=c0+ax*tb.mean()+e1*cx+e2*cy; nn=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); s=(nn*(V[K[:,0]]-ce)).sum(1)[4*n*2:5*n*2].sum(); return V,(K if s>0 else K[:,::-1]),U,float(2*np.pi*R[0].mean()),(cx,cy,an,R[0])
# ---- hands
def h3(i): x=np.sin(i@np.array([127.1,311.7,74.7]))*43758.5453; return x-np.floor(x)
def vn(P):
    i=np.floor(P); f=P-i; f=f*f*(3-2*f); o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): o=o+h3(i+np.array([a,b,c]))*np.where(a,f[:,0],1-f[:,0])*np.where(b,f[:,1],1-f[:,1])*np.where(c,f[:,2],1-f[:,2])
    return o
def handfield(P,j,up,lat,mid,M):
    """height of skin detail on a hand in metres. P in metres, joints j in metres. also returns the creases for colour"""
    wr=j['wrist']; pn=lambda q:q; h=.00016*(vn(P/.0021)-.5)+.00010*(vn(P/.0010)-.5)+.00030*(vn(P/.0060)-.5); cr=np.zeros(len(P)); ve=np.zeros(len(P))
    for i in range(1,6):
        ks=[j[f'k{i}{n}'] for n in(1,2,3)]+[j[f't{i}']]
        for n in(1,2) if i>1 else(1,2):
            p=ks[n]; d=nrm(ks[n]-ks[n-1]); u=up if i>1 else nrm(np.cross(d,lat)); u=u if u@up>0 else -u; q=P-p; t=q@d; near=np.exp(-((np.linalg.norm(q-t[:,None]*d,axis=1))/.016)**4); ds=np.clip((q@u)/.004,0,1); e=np.exp(-(t/.0075)**2)*ds*near; c=e*(.5+.5*np.cos(t*2*np.pi/.0031+1.2*np.sin((q@np.cross(d,u))*500)))**2; h-=.00030*c; cr=np.maximum(cr,c*.9); h+=.0006*np.exp(-(t/.010)**2)*ds*near
            pl=np.clip(-(q@u)/.004,0,1)*near; c=np.exp(-(t/.0010)**2)*pl; h-=.0005*c; cr=np.maximum(cr,c)
        if i>1:
            k=ks[0]; d=nrm(k-wr); L=np.linalg.norm(k-wr); q=P-wr; t=(q@d)/L; b=np.cross(d,up); y=q@b; ds=np.clip((q@up)/.006,0,1); win=np.clip((t-.12)/.2,0,1)*np.clip((1.02-t)/.18,0,1); h+=.0011*np.exp(-(y/.0032)**2)*win*ds; h+=.0014*np.exp(-(np.linalg.norm((P-k)-((P-k)@up)[:,None]*up,axis=1)/.0085)**2)*ds
            y2=y-.0075+.0035*np.sin(t*7.+i*1.7); v=np.exp(-(y2/.0015)**2)*np.clip((t-.05)/.2,0,1)*np.clip((.86-t)/.2,0,1)*ds; h+=.0009*v; ve=np.maximum(ve,v)
    # palm lines
    q=P-wr; L=np.linalg.norm(j['k31']-wr); a,b=(q@mid)/L,(q@lat)/L; ps=np.clip(-(q@up)/.004,0,1)
    for x0,k,w in((.78,.10,1.),(.62,-.16,1.),(.40,-.55,.8)): c=np.exp(-((a-x0-k*b+.05*np.sin(b*6))*L/.0011)**2)*ps*(np.abs(b)<.55); h-=.0006*w*c; cr=np.maximum(cr,c*.7)
    return h,cr,ve
# ---- loose hair: thin ribbons that break up hard edges
def ribbons(P,N,D,L,W,rng,lift=.35,wave=.12,curl=0.,seg=3,surf=None,off=.003):
    """P roots, N normals, D directions, L lengths, W widths. surf: tree of a surface to follow (points, normals)"""
    n=len(P); D=nrm(D-(D*N).sum(1,keepdims=True)*N*.8); B=nrm(np.cross(D,N)); ph=rng.random(n)*6.28; tl=(rng.random(n)-.5)*1.6; Wd=B*np.cos(tl)[:,None]+N*np.sin(tl)[:,None]; C=[P]; p=P.copy()
    for s in range(1,seg+1):
        t=s/seg; q=P+D*(L*t)[:,None]+N*(L*lift*t*t)[:,None]+B*(L*wave*np.sin(ph+t*4.5)*t)[:,None]+N*(L*curl*np.sin(ph*1.7+t*5.)*t)[:,None]
        if surf is not None: tr,sp,sn=surf; _,j=tr.query(q); hgt=((q-sp[j])*sn[j]).sum(1); q=q+sn[j]*np.maximum(0,off*(1.6-t)-hgt)[:,None]
        C.append(q)
    V=[];F=[]; k=2*seg+1
    for s in range(seg): w=(W*(1-.80*(s/seg)**1.4))[:,None]*.5; V+=[C[s]-Wd*w,C[s]+Wd*w]
    V.append(C[seg]); V=np.stack(V,1).reshape(-1,3); b=np.arange(n)*k
    for s in range(seg-1): F+=[np.stack([b+2*s,b+2*s+1,b+2*s+2],1),np.stack([b+2*s+1,b+2*s+3,b+2*s+2],1)]
    F.append(np.stack([b+2*seg-2,b+2*seg-1,b+2*seg],1)); return V,np.vstack(F),np.repeat(np.arange(n),k)
# ---- balls that fill the upper body, for hair to rest on
def balls(X,F,N,lo,m=16,rng=np.random.default_rng(4)):
    import trimesh
    t=trimesh.Trimesh(X,F,process=False); sel=(X[:,1]>lo); S=X[sel]; Sn=N[sel]; tr=cKDTree(X[X[:,1]>lo-.30]); cand=[]
    i=rng.choice(len(S),min(2500,len(S)),replace=False)
    for r in(.05,.07,.09,.11,.13,.15,.18,.21,.24): c=S[i]-Sn[i]*r; d,_=tr.query(c); ok=d>r-.006; cand.append(np.column_stack([c[ok],d[ok]]))
    C=np.vstack(cand); C=C[C[:,3]>.045]; C[:,3]-=.001; left=np.ones(len(S),bool); out=[]
    D=np.linalg.norm(S[None]-C[:,None,:3],axis=2)-C[:,3:]
    for _ in range(m):
        cov=((D<.010)&left[None]).sum(1); b=cov.argmax()
        if cov[b]<8: break
        out.append(C[b]); left&=~(D[b]<.010)
    return np.array(out),left.mean()
