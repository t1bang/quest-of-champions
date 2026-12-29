# hfin77.py : pieces that sit on the bare head: lashes, hair on the skull, long beards
import sys; sys.path[:0]=['/home/claude/n3/m4']
from gear77 import *
from shell77 import *
from hd77 import *
from cfg77 import rich
def lashes(h,inf,cm,n=46,L=(.75,1.10),low=.45,col=(.0035,.003,.003),seed=2):
    """fine curved hairs on both lids. they close with the lids"""
    X,D=inf['X'],inf['D']; rng=np.random.default_rng(seed); V=[];K=[];DD=[]
    for l,(C,r) in zip(inf['LP'],inf['eyes']):
        P=X[l]; c=P.mean(0); x0,x1=P[:,0].argmin(),P[:,0].argmax(); out=1 if c[0]>0 else -1
        for up in(True,False):
            yl=np.interp(P[:,0],[P[x0,0],P[x1,0]],[P[x0,1],P[x1,1]]); m=(P[:,1]>yl) if up else (P[:,1]<=yl); q=np.where(m)[0]; q=q[np.argsort(P[q,0])]; u=(P[q,0]-P[x0,0])/(P[x1,0]-P[x0,0]); k=n if up else int(n*.6); t=np.clip((np.arange(k)+.5+rng.uniform(-.25,.25,k))/k,.04,.97); 
            for a in t:
                i=int(np.clip(np.searchsorted(u,a),1,len(q)-1)); w=(a-u[i-1])/max(1e-6,u[i]-u[i-1]); p=P[q[i-1]]*(1-w)+P[q[i]]*w; d=D[l[q[i-1]],:,:]*(1-w)+D[l[q[i]],:,:]*w; e=(a if out>0 else 1-a); ln=rng.uniform(*L)*cm*(low if not up else 1.)*(.62+.55*e); fw=nrm(p-C); side=np.array([out*(e-.38)*1.1+rng.normal(0,.06),0,0]); up_=np.array([0,1.,0])*(1 if up else -1); d0=nrm(fw*1.0+side+up_*.12); d1=nrm(fw*.55+side*1.15+up_*(1.05 if up else .55)); p=p+fw*.0012; m1=p+d0*ln*.48; m2=m1+d1*ln*.55; wd=nrm(np.cross(d0,up_))*.0021*(1. if up else .8); o=len(V); V+=[p-wd,p+wd,m1-wd*.72,m1+wd*.72,m2]; K+=[[o,o+1,o+2],[o+1,o+3,o+2],[o+2,o+3,o+4]]; DD+=[d]*5
    V=np.array(V); K=np.array(K); K=np.vstack([K,K[:,::-1]]); N=np.tile([0,.25,.97],(len(V),1)); return hp('lashes',V,K,mat(col,.97,cm=cm),dens=.35,N=N,D=np.array(DD))
def hairmask(gv,cut,cls=5):
    """hair in every picture down to a row (rows may differ per side)"""
    o={}
    for v in VIEW: m=(gv.cl[v]==cls); m[int(cut if np.isscalar(cut) else cut[v]):]=False; k,l,s,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))); o[v]=np.isin(l,[i for i in range(1,k) if s[i,4]>.02*s[1:,4].max()])&m|(m&False) if k>1 else m; o[v]=np.isin(l,[i for i in range(1,k) if s[i,4]>.10*s[1:,4].max()]) if k>1 else m
    return o
def wholes(V,F,part=.02):
    """only the big pieces stay"""
    l=lab_(F,len(V)); a=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1); s=np.bincount(l[F[:,0]],a,minlength=l.max()+1); k=s[l[F[:,0]]]>part*s.max(); print('   hair pieces',int((s>0).sum()),'kept',int((s>part*s.max()).sum())); F=F[k]; u=np.unique(F); r=np.full(len(V),-1); r[u]=np.arange(len(u)); return V[u],r[F]
def teethin(parts,m=.013,log=True):
    """teeth and gums keep behind the skin of a narrow jaw"""
    sk=[p for p in parts if p['name']=='skin'][0]; hx,hf,hn=sk['hi']; c=nearcarry(sk['X'],sk['N'],np.asarray(sk['cav'],float)[:,None],hx,hn)[:,0] if 'cav' in sk else np.zeros(len(hx)); k=c<.4; S,N=hx[k],hn[k]; t=cKDTree(S); mv=0
    for p in parts:
        if not p['name'].startswith('tooth'): continue
        X=p['X'].copy()
        for _ in range(6): d,j=t.query(X,k=6); w=1/(d+.002); w/=w.sum(1,keepdims=True); n=nrm((N[j]*w[...,None]).sum(1)); s=((X-(S[j]*w[...,None]).sum(1))*n).sum(1); X-=n*np.clip(s+m,0,.02)[:,None]
        mv=max(mv,float(np.linalg.norm(X-p['X'],axis=1).max())); p['X']=X
        if p.get('hi') is not None: p['hi']=(X,)+tuple(p['hi'][1:])
    log and print('   teeth moved in by up to',round(mv,3))
def teeth(inf,ml,cm,n=30):
    """two rows of teeth on an arch that bends back faster than the lips do, so they show only when the mouth opens"""
    P=inf['X'][ml]; xm=(P[:,0].min()+P[:,0].max())/2; hw=np.ptp(P[:,0])/2; i=np.argsort(np.abs(P[:,0]-xm))[:4]; zl,ym=P[i,2].mean(),P[i,1].mean(); ph=np.linspace(-1.12,1.12,n); x=np.sin(ph)*hw*1.02; z=zl-.85*cm-(1-np.cos(ph))*4.6*cm; out=[]
    for up in(True,False):
        h=(1.55 if up else 1.35)*cm; V=[];uv=[]; 
        for yy,dz in((0,-.20),(.14,.0),(.55,.05),(1.,-.12)): V+=[[xm+a*(1. if up else .95),(ym+.03*cm+yy*h) if up else (ym-.22*cm-yy*h),b+dz*cm-(0 if up else .30*cm)] for a,b in zip(x,z)]; uv+=[[k/(n-1),yy,0.] for k in range(n)]
        F=[]
        for j in range(3):
            for k in range(n-1): a,b,c,d=j*n+k,j*n+k+1,(j+1)*n+k,(j+1)*n+k+1; F+=[[a,b,c],[b,d,c]] if up else [[a,c,b],[b,c,d]]
        V,F=np.array(V),np.array(F); N=vnorm(V,F)
        if N[n+n//2,2]<0: F=F[:,::-1]; N=-N
        out.append(dict(name='tooth%d'%up,X=V,F=F,N=N,D=np.zeros((len(V),NA,3)) if up else np.repeat(inf['jaw'][None],len(V),0),kind='tooth',allow=None,dens=.8,cls=9,col=None,uvw=np.array(uv)))
    return out
def tuck(V,deep=.055,by=.17):
    """the lower edge of the hair on the skull turns in, so the loose hair can fall over it"""
    lo=V[:,1].min(); q=np.clip(1-(V[:,1]-lo)/deep,0,1)**1.6; cx,cz=0.,np.median(V[V[:,1]<lo+.03,2]) if (V[:,1]<lo+.03).any() else 0.; o=V.copy(); o[:,0]=cx+(V[:,0]-cx)*(1-by*q); o[:,2]=cz+(V[:,2]-cz)*(1-by*q); return o
def dome(V,F,deep=.060,goal=None):
    """the crown is in no picture: the roundest shape that goes on from what the pictures show. goal: its height in the front picture"""
    from geo77 import fair
    top=V[:,1].max(); q=V[:,1]>top-deep; l=lab_(F[q[F].any(1)],len(V)); b=np.bincount(l[np.where(q)[0]]).argmax(); q&=l==b
    # a softer rim first, so that single strands do not steer the whole dome
    _,A,_=lap(F,len(V)); Z=V.copy(); rim_=(V[:,1]>top-deep-.030)&~q&(l==b)
    for _ in range(12): Z[rim_]=(.5*Z+.5*(A@Z))[rim_]
    Y=fair(Z,F,q,even=True); t1=Y[:,1].max()
    if goal is not None and abs(t1-goal)>.002: h=np.clip((Y[:,1]-(top-deep))/max(1e-6,t1-(top-deep)),0,1); Y[q,1]+=(np.clip(goal-t1,-.05,.05)*(h*h*(3-2*h)))[q]
    print('   crown rounded',int(q.sum()),'corners, top',round(float(top),3),'->',round(float(Y[:,1].max()),3),'picture',goal); return Y
def crown(gv,M,sig=22.,deep=.80):
    """paint for the crown: the strands just under the crest, carried on over the top from front and back"""
    ga={v:rich(gv,{v:gv.alb[v]},sig,deep,.16,1.9)[v].astype(np.float16) for v in('front','back')}; S=gv.S; tp={}
    for v in('front','back'):
        m=M[v]; has=m.any(0); t=np.where(has,m.argmax(0),0).astype(float); x=np.where(has)[0]; t=np.interp(np.arange(S),x,t[x]); t=np.convolve(np.pad(t,20,'edge'),np.ones(41)/41,'valid'); tp[v]=(t,x.min()+12,x.max()-12)
    def fn(P,N,N2,col,ro):
        w=np.clip((N[:,1]-.50)/.22,0,1); w=w*w*(3-2*w); i=np.where(w>.001)[0]
        if not len(i): return col,N2,ro
        p=P[i]; zm=float(np.median(P[N[:,1]>.93][:,2])) if (N[:,1]>.93).sum()>50 else float(p[:,2].mean()); C=np.zeros((len(i),3)); G_=np.zeros(len(i)); W=np.zeros(len(i))
        for v,sg in(('front',1),('back',-1)):
            t,a,b=tp[v]; x=np.clip(S/2+sg*p[:,0]*U,a,b); r=t[x.astype(int)]+9+np.abs(p[:,2]-zm)*U*.62; k=1/(1+np.exp(-sg*(p[:,2]-zm)/.022)); f=lambda dx:gv.sample(ga[v],np.column_stack([x+dx,r])); c=f(0); lum=lambda q:np.log(q@np.array([.3,.6,.1])+.004); C+=c*k[:,None]; G_+=k*sg*(lum(f(1.6))-lum(f(-1.6))); W+=k
        C/=W[:,None]; G_/=W; low=np.median(C,0); C=C*.85+low*.15; col=col.copy(); N2=N2.copy(); col[i]=col[i]*(1-w[i,None])+C*w[i,None]; t_=nrm(np.array([1.,0,0])[None]-N[i]*N[i,0:1]); n3=nrm(N[i]+t_*np.clip(G_*.85,-.75,.75)[:,None]); N2[i]=nrm(N2[i]*(1-w[i,None])+n3*w[i,None]); return col,N2,ro
    return fn
def skullhair(h,gv,cut,hX,hF,p=2.25,blur=6.,target=7000,look={},log=False,carve=True):
    """the hair on the head itself, with its own thickness, open where the face shows"""
    if look.get('round'): return roundhair(h,gv,cut,hX,hF,target,look)
    M=hairmask(gv,cut); G=gv.only(M,own=True,blur=blur,rim=lambda v,q,n:q[:,1]>(cut if np.isscalar(cut) else cut[v])-8); rows=spanrows(gv,M); c=carver(gv,M,hX,hF,deep={'front':.11,'left':.05,'right':.05}) if carve else None; V,F=solidform(gv,rows,p=p,carve=c); V,F=shape(G,V,F,log=log); V,F=wholes(V,F); V=tuck(V) if look.get('tuck') else V; V=dome(V,F,goal=(gv.by['front']-np.where(M['front'].sum(1)>30)[0].min())/U); x,f=light(V,F,target); vn_=vnorm(V,F); n=nrm(nearcarry(V,vn_,vn_,x,vnorm(x,f))); print('   skull hair',len(F),'->',len(f)); q=dict(name='haircap',X=x,F=f,N=n,D=np.zeros((len(x),NA,3)),kind='pic',allow=[5],dens=.62,cls=5,col=None,uvw=None,hi=(V,F,vn_),gv=gv,look={**dict(sig=22.,deep=.80,fine=16.,amp=1.2,ro=.60,fn=crown(gv,M)),**look}); return q,(V,F)
def calmrows(rows,sig=26.):
    """the outline from row to row without steps"""
    from scipy.ndimage import gaussian_filter1d
    ok,X,Z=rows; r=np.where(ok)[0]; a,b=r.min(),r.max(); X,Z=X.copy(),Z.copy()
    for A in(X,Z):
        for j in(0,1): v=np.interp(np.arange(a,b+1),r,A[r,j]); q=gaussian_filter1d(v,sig,mode='nearest'); w=np.clip(np.arange(len(v))/40.,0,1); A[a:b+1,j]=v*(1-w)+q*w
    o=np.zeros(len(ok),bool); o[a:b+1]=True; return o,X,Z
def roundhair(h,gv,cut,hX,hF,target,look):
    """a full head of curls: the mass without its loose curls is one round, calm form. the curls themselves are laid over it as locks"""
    M=hairmask(gv,cut); el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n)); core={v:cv2.morphologyEx(np.pad(M[v].astype(np.uint8),60),cv2.MORPH_OPEN,el(int(look.get('open',95))))[60:-60,60:-60]>0 for v in M}; rows=spanrows(gv,core); rows=calmrows(rows); f=lambda n:cv2.dilate(M[n].astype(np.uint8),el(9))>0; c=carver(gv,{v:f(v) for v in M},hX,hF,deep={'front':.11,'left':.05,'right':.05}); V,F=solidform(gv,rows,p=look.get('oval',2.0),carve=c,grow=-look.get('inn',.010),sig=2.0); V,F=remesh(V,F,.012); _,A,_=lap(F,len(V))
    for i in range(60): V=V+(.5 if i%2==0 else -.515)*(A@V-V)
    V,F=wholes(V,F); x,f_=light(V,F,target); vn_=vnorm(V,F); n=nrm(nearcarry(V,vn_,vn_,x,vnorm(x,f_))); print('   round hair',len(F),'->',len(f_),'size',np.ptp(V,0).round(3)); q=dict(name='haircap',X=x,F=f_,N=n,D=np.zeros((len(x),NA,3)),kind='pic',allow=[5],dens=.62,cls=5,col=None,uvw=None,hi=(V,F,vn_),gv=gv,look={**dict(sig=22.,deep=.80,fine=16.,amp=1.2,ro=.60,fn=crown(gv,M)),**{a:b for a,b in look.items() if a not in('round','open','oval','inn')}}); return q,(V,F)
def covered(X,F,gv,M):
    """how much of what can be seen of a corner lies behind hair, 0..1"""
    n=vnorm(X,F); a=np.zeros(len(X)); b=np.zeros(len(X)); S=gv.S
    for v in VIEW: f=np.clip(n@DIR[v],0,1)**2; q=proj(X,v,S,gv.by[v]); m=cv2.erode(M[v].astype(np.uint8),np.ones((25,25),np.uint8)); a+=f*m[np.clip(q[:,1].astype(int),0,S-1),np.clip(q[:,0].astype(int),0,S-1)]; b+=f
    c=a/np.maximum(1e-6,b); up=np.clip((n[:,1]-.45)/.25,0,1)*np.clip((X[:,1]-(X[:,1].max()-.16))/.03,0,1); c=np.maximum(c,up); _,A,_=lap(F,len(X))      # the crown is seen by nobody and always lies under hair
    for _ in range(4): c=.5*c+.5*(A@c)
    return np.clip((c-.55)/.35,0,1)
def under(X,F,V,K,room=.030,keep=None):
    """the skull stays under the hair: corners that would stick out are drawn in"""
    import trimesh
    m=trimesh.Trimesh(V,K,process=False); n=vnorm(V,K); d,j=cKDTree(V).query(X); s=((X-V[j])*n[j]).sum(1); w=np.clip((s+room)/room,0,1)*(d<.12); w=w if keep is None else w*keep; D=-n[j]*(np.maximum(0,s+room)*w)[:,None]; _,A,_=lap(F,len(X))
    for _ in range(10): D=.5*D+.5*(A@D)
    return X+D
def tears(inf,cm):
    """the pink inner corner of each eye, and a dark filler behind both corners"""
    V=[];K=[];C=[]
    for l,(c0,r) in zip(inf['LP'],inf['eyes']):
        P=inf['X'][l]; a,b=P[P[:,0].argmin()],P[P[:,0].argmax()]; inn,out=(b,a) if c0[0]<0 else (a,b); d=nrm(np.array(c0)-inn)
        for p,w,col in((inn,(.13,.10,.10),(.42,.13,.105)),(out,(.10,.08,.08),(.20,.055,.045))): v,f=ball(np.zeros(3),1.,16,10); s=np.sign(c0[0]-p[0]); q=p+np.array([s*.085*cm,0,-.10*cm]); K.append(f+sum(len(x) for x in V)); V.append(v*np.array(w)*cm*1.25+q); C.append(np.tile(col,(len(v),1)))
    V,K,C=np.vstack(V),np.vstack(K),np.vstack(C); 
    def fn(P,N,U): return U,N,np.full(len(P),.16),np.zeros(len(P)),np.full(len(P),.8)
    return hp('tears',V,K,fn,C,dens=.5)
from t_head77 import ball
def throat(inf,cm):
    """dark behind the tongue: nobody looks through an open mouth into the skull"""
    f=inf['front']; r=np.linspace(0,1,7); a=np.linspace(0,2*np.pi,25); R=[np.stack([f[0]+np.cos(a)*q*2.5*cm,f[1]-.7*cm+np.sin(a)*q*2.5*cm,np.full(25,f[2]-6.0*cm)+1.6*cm*q**2],1) for q in np.maximum(r,.001)]; V,K=rings(R); n=vnorm(V,K); K=K if n[30,2]>0 else K[:,::-1]; return hp('throat',V,K,lambda P,N,U:(np.tile([.030,.006,.005],(len(P),1)),N,np.full(len(P),.55),np.zeros(len(P)),np.zeros(len(P))),dens=.25)
def cropeyes(parts,inf,room=.022):
    """only the part of each eyeball that can be seen"""
    for p in parts:
        if p['name'] in('eye0','eye1'):
            l=inf['LP'][0 if np.linalg.norm(inf['X'][inf['LP'][0]].mean(0)-p['C'][0])<np.linalg.norm(inf['X'][inf['LP'][1]].mean(0)-p['C'][0]) else 1]; L=inf['X'][l][:,:2]; c=L.mean(0); a=np.arctan2(L[:,1]-c[1],L[:,0]-c[0]); o=np.argsort(a); r=np.linalg.norm(L-c,axis=1)[o]; q=p['X'][:,:2]-c; ok=np.linalg.norm(q,axis=1)<np.interp(np.arctan2(q[:,1],q[:,0]),a[o],r,period=2*np.pi)+np.where(q[:,1]<0,.007,room); F=p['F'][ok[p['F']].all(1)]; x,f,u=drop2(p['X'],F); p.update(X=x,F=f,N=p['N'][u],D=p['D'][u])
    return parts
