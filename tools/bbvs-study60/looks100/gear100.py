# gear100.py : things people wear, made from numbers: chains, glasses, caps, hats, headphones, ear rings, bands, ties. All in the editor's own metres
import numpy as np
from crayon75 import nrm,cKDTree,SLOTS,SI,lin
GOLD=dict(C=(1.,.58,.16),ro=.24,me=1.); SILVER=dict(C=(.78,.78,.80),ro=.24,me=1.); BLACK=dict(C=(.012,.012,.014),ro=.35,me=0.); STEEL=dict(C=(.55,.56,.58),ro=.3,me=1.)
hexl=lambda h:tuple(float(x) for x in lin(np.array([int(h[i:i+2],16) for i in(1,3,5)])/255.))
def one(name): S=np.zeros(len(SLOTS)); S[SI[name]]=1; return S
def part(name,V,N,F,m,S,rib=None,nv=2,uv=None,dens=.8,**k):
    n=len(V); cls=1. if m.get('me',0)>.5 else m.get('cls',0.); S=np.repeat(S[None],n,0) if S is not None and S.ndim==1 else S; C=m['C'] if np.ndim(m['C'])==2 else np.repeat(np.array(m['C'],float)[None],n,0)
    p=dict(name=name,mesh='',V=np.asarray(V,float),N=nrm(np.asarray(N,float)),F=np.asarray(F,int),uv=np.zeros((n,2)) if uv is None else uv,C=C,J=np.zeros((n,4),int),W=np.ones((n,4))/4,M={},S=S,cls=cls,ro=m.get('ro',.5),dens=dens,gear=True,mt=dict(name=name,pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],roughnessFactor=m.get('ro',.5),metallicFactor=0)),**k)
    if rib: p['rib']=rib; p['nv']=nv; p['cs']=4 if n//rib<12 else 3 if n//rib<80 else 2
    return p
def grid(nu,nv,wrap=False):
    i,j=np.meshgrid(np.arange(nu-1),np.arange(nv-1),indexing='ij'); a=(i*nv+j).ravel(); b=a+1; c=a+nv; d=c+1; return np.vstack([np.stack([a,c,b],1),np.stack([b,c,d],1)])
def face(V,N,F): e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); return F[:,::-1] if (e*N[F].mean(1)).sum()<0 else F
def tube(name,path,r,m,S,nv=7,closed=False,flat=1.,up=None):
    """a round or flattened bar along a path"""
    P=np.asarray(path,float); P=np.vstack([P,P[:1]]) if closed else P; n=len(P); t=np.gradient(P,axis=0); 
    if closed: t[0]=t[-1]=P[1]-P[-2]
    t=nrm(t); A=np.zeros_like(P); a=np.array(up if up is not None else [0,1.,.01],float); a=nrm(a-t[0]*(a@t[0])) if np.linalg.norm(a-t[0]*(a@t[0]))>1e-4 else nrm(np.cross(t[0],[1.,0,.2])); 
    for i in range(n): a=nrm((np.array(up,float) if up is not None else a)-t[i]*((np.array(up,float) if up is not None else a)@t[i])); A[i]=a
    B=np.cross(t,A); an=np.arange(nv)/(nv-1)*2*np.pi; r=np.broadcast_to(np.asarray(r,float),(n,)); ring=np.cos(an)[None,:,None]*A[:,None]*flat+np.sin(an)[None,:,None]*B[:,None]; V=(P[:,None]+ring*r[:,None,None]).reshape(-1,3); N=nrm((np.cos(an)[None,:,None]*A[:,None]/max(flat,.2)+np.sin(an)[None,:,None]*B[:,None]).reshape(-1,3)); return part(name,V,N,face(V,N,grid(n,nv)),m,S,rib=n*nv,nv=nv)
def links(name,path,L,w,th,m,S,tr=None,nu=9,nv=5):
    """a chain of real links along a path"""
    P=np.asarray(path,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=max(3,int(d[-1]/(L*.72))); s=np.linspace(0,d[-1],n); C=np.stack([np.interp(s,d,P[:,i]) for i in range(3)],1); t=nrm(np.gradient(C,axis=0)); V=[];N=[];F=[];k=0; f0=grid(nu,nv); ou=nrm(m.get('out',None) if m.get('out',None) is not None and np.ndim(m.get('out'))==2 else np.repeat([[0,.25,1.]],n,0))
    for i in range(n):
        u=nrm(ou[i]-t[i]*(ou[i]@t[i])); b=np.cross(t[i],u); q=.5 if i%2 else -.5; u2=nrm(u*np.cos(q)+b*np.sin(q)); b2=np.cross(t[i],u2); a=np.arange(nu)/(nu-1)*2*np.pi; c=C[i]+np.outer(np.cos(a)*(L/2-th),t[i])+np.outer(np.sin(a)*(w/2-th),b2); tg=nrm(np.outer(-np.sin(a)*(L/2-th),t[i])+np.outer(np.cos(a)*(w/2-th),b2)); o=np.cross(tg,u2); an=np.arange(nv)/(nv-1)*2*np.pi; ring=np.cos(an)[None,:,None]*u2[None,None]+np.sin(an)[None,:,None]*o[:,None]; v=(c[:,None]+ring*th).reshape(-1,3); nn=ring.reshape(-1,3); V.append(v); N.append(nn); F.append(face(v,nn,f0)+k); k+=nu*nv
    V=np.vstack(V); S=S if S is not None else carry_s(tr,C.repeat(nu*nv,0)); return part(name,V,np.vstack(N),np.vstack(F),m,S,rib=nu*nv,nv=nv)
def slab(name,poly,center,X,Y,depth,m,S,bevel=.18):
    """a flat cut-out shape with thickness: pendants, buckles, whistles"""
    P=np.asarray(poly,float); n=len(P); Z=np.cross(X,Y); c=P.mean(0); a=np.sum(P[:,0]*np.roll(P[:,1],-1)-np.roll(P[:,0],-1)*P[:,1]); P=P if a>0 else P[::-1]; at=lambda q,z:center+np.outer(q[:,0],X)+np.outer(q[:,1],Y)+np.outer(np.full(len(q),z),Z); q=c+(P-c)*(1-bevel*.5); V=[];N=[];F=[]; k=0
    import mapbox_earcut as ec
    tri=ec.triangulate_float64(P,np.array([n],np.uint32)).reshape(-1,3).astype(int)
    for z,nz,fl in((depth/2,1,0),(-depth/2,-1,1)): v=at(q,z); V.append(v); N.append(np.repeat((Z*nz)[None],n,0)); F.append((tri[:,::-1] if fl else tri)+k); k+=n
    e=nrm(np.roll(P,-1,0)-P); o=np.stack([e[:,1],-e[:,0]],1); oo=nrm(o+np.roll(o,1,0)); ou=np.outer(oo[:,0],X)+np.outer(oo[:,1],Y)
    for z0,z1,q0,q1 in((depth/2,depth*.28,q,P),(depth*.28,-depth*.28,P,P),(-depth*.28,-depth/2,P,q)): a_=at(q0,z0); b_=at(q1,z1); V+= [a_,b_]; nz=Z*(.7 if z0>0 and q0 is q else -.7 if q1 is q else 0); N+=[ou+nz,ou+nz]; i=np.arange(n); j=(i+1)%n; F.append(np.vstack([np.stack([i,i+n,j],1),np.stack([j,i+n,j+n],1)])+k); k+=2*n
    V=np.vstack(V); N=np.vstack(N); F=np.vstack(F); e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); bad=(e*N[F].mean(1)).sum(1)<0; F[bad]=F[bad][:,::-1]; return part(name,V,N,F,m,S,unwrap=True,dens=1.6)
def ball(name,c,r,m,S,nu=9,nv=7,sq=(1,1,1)):
    a=np.linspace(0,np.pi,nu); b=np.linspace(0,2*np.pi,nv); n=np.stack([np.outer(np.sin(a),np.cos(b)),np.repeat(np.cos(a)[:,None],nv,1),np.outer(np.sin(a),np.sin(b))],-1).reshape(-1,3); V=c+n*r*np.array(sq); return part(name,V,n,face(V,n,grid(nu,nv)),m,S,rib=nu*nv,nv=nv)
def merge(ps):
    """parts made of equal cells in one"""
    q=dict(ps[0]); off=np.cumsum([0]+[len(p['V']) for p in ps]); q['F']=np.vstack([p['F']+o for p,o in zip(ps,off)]); [q.update({a:np.vstack([p[a] for p in ps])}) for a in('V','N','C','S','uv','J','W')]; return q
# ---- where things sit
def carry_s(tr,X): i=tr['t'].query(X)[1]; return tr['S'][i]
def surface(parts):
    """points of the body with their joints, seen from the front: for chains and ties"""
    R=np.random.default_rng(2); P=[];S=[];N=[]
    for p in parts: e=p['V'][p['F']]; A=np.linalg.norm(np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0]),axis=1); k=np.repeat(np.arange(len(e)),np.maximum(1,(A/2/2.2e-5).astype(int))); w=R.dirichlet((1,1,1),len(k)); P.append((e[k]*w[...,None]).sum(1)); S.append((p['S'][p['F'][k]]*w[...,None]).sum(1)); N.append(nrm((p['N'][p['F'][k]]*w[...,None]).sum(1)))
    P=np.vstack(P); return dict(P=P,S=np.vstack(S),N=np.vstack(N),t=cKDTree(P))
def necklace(sf,g,drop,wide=.088,n=90,off=.004,top=.02,side=0.,front=None):
    """a line round the neck that lies on the chest: how far the lowest point hangs under the collar bones"""
    nk=g.J['neck_01']; a=np.linspace(-np.pi,np.pi,n); k=(.5+.5*np.cos(a)); y=nk[1]+top-drop*k**1.25-.02*(1-k); x=np.sin(a)*(wide+.012*np.sin(a)**2)+side*k; f=sf['N'][:,2]>.05; P=sf['P'][f]; t2=cKDTree(P[:,:2]); z=np.zeros(n); b=sf['P'][sf['N'][:,2]<-.05]; tb=cKDTree(b[:,:2])
    for i in range(n):
        if np.cos(a[i])>-.15: q=t2.query_ball_point([x[i],y[i]],.011); z[i]=P[q,2].max() if q else np.nan
        else: q=tb.query_ball_point([x[i],y[i]],.014); z[i]=b[q,2].min() if q else np.nan
    zs=z.copy(); zs[:]=np.nan; ok=~np.isnan(z); z=np.interp(np.arange(n),np.where(ok)[0],z[ok]); s=np.sign(np.cos(a)+.15); w=np.clip((np.cos(a)+.15)/.5,-1,1)
    for _ in range(3): z=np.maximum(z*(s>0),0)+z*(s<=0); m=(np.roll(z,1)+2*z+np.roll(z,-1))/4; m[0]=z[0]; m[-1]=z[-1]; z=np.where(s>0,np.maximum(m,z),np.minimum(m,z))
    V=np.stack([x,y,z+off*w],1)
    if front is not None: k_=(np.cos(a)>.05)&(y<nk[1]+front); V=V[k_]; V[0]+=[0,.006,-.016]; V[-1]+=[0,.006,-.016]      # only the part that hangs out of the collar
    return V
def glasses(g,sk,m,lens=None,w=.030,h=.022,p=2.6,r=.0016,fwd=.0250,up=-.002,gap=.033,arm=None,top=0.,sq=0.):
    """frames and lenses in front of the eyes. p: roundness, 2 is a circle, 5 nearly a box"""
    H=one('Head'); e=(g.J['eye_l']+g.J['eye_r'])/2; z0=e[2]+fwd; out=[]; ears=sk['V'][(np.abs(sk['V'][:,1]-e[1])<.02)]; ex=np.abs(ears[:,0]).max(); bend=lambda x:-.9*np.abs(x)**2*2.2
    for s in(-1,1):
        a=np.linspace(0,2*np.pi,29)[:-1]; c,d=np.cos(a),np.sin(a); x=np.sign(c)*np.abs(c)**(2/p)*w; y=np.sign(d)*np.abs(d)**(2/p)*h*(1-sq*.16*np.sign(-d)*0)+top*np.clip(d,0,1); cx=s*gap; P=np.stack([cx+x,e[1]+up+y,z0+bend(cx+x)],1); out.append(tube('Frame',P,r,m,H,nv=6,closed=True))
        if lens:
            nr=5; rr=np.linspace(.0008,1.,nr); V=np.stack([np.stack([cx+x*q,e[1]+up+y*q,z0+bend(cx+x*q)+.0012*(1-q*q)],1) for q in rr],0); V=np.concatenate([V,V[:,:1]],1); N=np.stack([.9*4*.9*V[...,0]*1.1,(V[...,1]-e[1]-up)*3.,np.ones(V.shape[:2])],-1); nu,nv=V.shape[:2]; V=V.reshape(-1,3); N=nrm(N.reshape(-1,3)); out.append(part('Lens',V,N,face(V,N,grid(nu,nv)),lens,H,rib=nu*nv,nv=nv))
        xo=s*(gap+w); pa=np.array([[xo,e[1]+up+h*.45,z0+bend(xo)],[s*(ex-.004),e[1]+up+h*.5,z0-.022],[s*(ex+.001),e[1]+.006,e[2]-.055],[s*(ex-.001),e[1]+.004,e[2]-.092],[s*(ex-.006),e[1]-.016,e[2]-.106]]); t=np.linspace(0,1,12); u=np.linspace(0,1,len(pa)); out.append(tube('Arm',np.stack([np.interp(t,u,pa[:,i]) for i in range(3)],1),(r if arm is None else arm),m,H,nv=6))
    a=np.linspace(-1,1,8); out.append(tube('Bridge',np.stack([a*(gap-w+.001),e[1]+up+h*.35+.004*(1-a*a),z0+bend(a*(gap-w))+.002],1),r*1.1,m,H,nv=6)); return out
def shell(g,sk,off=.010,na=72,nk=16,front=.046,back=.004,c_up=.030,top=0.,ahead=0.,tall=0.,hair=None,line=None):
    """a close cap over the skull from the rim line up. returns points, outward directions, rim angles"""
    e=(g.J['eye_l']+g.J['eye_r'])/2; V=sk['V'][~((np.abs(sk['V'][:,0])>.071)&(np.abs(sk['V'][:,2]-(e[2]-.095))<.040)&(sk['V'][:,1]<e[1]+.035))]; V=V if hair is None else np.vstack([V,hair]); mid=V[np.abs(V[:,1]-e[1]-.05)<.02][:,2]; zc=(mid.max()+mid.min())/2; c=np.array([0,e[1]+c_up,zc]); d=V-c; r=np.linalg.norm(d,axis=1); dr=d/r[:,None]; k=V[:,1]>e[1]-.02; tr=cKDTree(dr[k]); rk=r[k]; az=np.linspace(0,2*np.pi,na); P=np.zeros((nk,na,3)); rim=e[1]+back+(front-back)*(.5+.5*np.cos(az)); rim=rim if line is None else e[1]+np.interp(np.degrees(np.minimum(az,2*np.pi-az)),*np.array(line).T); D=[]
    for i,a in enumerate(az):
        h=np.array([np.sin(a),0,np.cos(a)]); lo,hi=-1.2,1.5
        def rad(el): v=h*np.cos(el)+np.array([0,np.sin(el),0]); q=tr.query_ball_point(v,.20); return (np.percentile(rk[q],88) if len(q) else tr.query(v)[0]*0+rk[tr.query(v)[1]])+off+top*np.clip(np.sin(el),0,1)**2+tall*np.clip(np.cos(a),0,1)**.7*np.clip(np.sin(el*1.6),0,1),v
        for _ in range(14):
            m=(lo+hi)/2; R,v=rad(m); lo,hi=(m,hi) if (c+v*R)[1]<rim[i] else (lo,m)
        for j,t in enumerate(np.linspace(0,1,nk)): el=hi+(np.pi/2-hi)*t; R,v=rad(el); P[j,i]=c+v*(R-off*.55*max(0,1-t/.14)*(.25+.75*np.clip(-np.cos(a)+.3,0,1)))
    P[:,-1]=P[:,0]; tp=P[-1].mean(0); P[-1]=tp
    for _ in range(3):
        Q=P.copy(); Q[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4; R_=np.concatenate([Q[:,-2:-1],Q,Q[:,1:2]],1); Q=(R_[:,:-2]+2*R_[:,1:-1]+R_[:,2:])/4; Q[:,-1]=Q[:,0]; Q[-1]=tp; Q[0]=(P[0]+Q[0])/2; P=Q
    return P,c,az
def sheet(name,P,m,S,uvs=(1.,1.),flip=False,**k):
    nu,nv=P.shape[:2]; du=np.gradient(P,axis=0); dv=np.gradient(P,axis=1); dv[:,0]=dv[:,-1]=(dv[:,0]+dv[:,-1])/2 if np.allclose(P[:,0],P[:,-1]) else dv[:,0]; N=nrm(np.cross(du,dv).reshape(-1,3)); N=-N if flip else N; V=P.reshape(-1,3); a,b=np.meshgrid(np.linspace(0,1,nu)*uvs[0],np.linspace(0,1,nv)*uvs[1],indexing='ij'); return part(name,V,N,face(V,N,grid(nu,nv)),m,S,uv=np.stack([b.ravel(),a.ravel()],1),**k)
def cap(g,sk,col,brim=None,back=False,flatb=.35,length=.074,front=.038,rear=.000,off=.0095,tall=.014,hair=None,name='Hat',cls=.09,under=None,box=2.75,tilt=.20,square=2.5,gap=(.012,.008,.006),soft=0.):
    """a baseball cap of six panels: a front that stands up, a button, a peak with an edge. back: worn the wrong way round, with the gap and its strap over the forehead.
    flatb: 0 flat peak, 1 strongly bent; box: how upright the front stands (2 is a ball); tilt: how far the peak points down; soft: an unlined cap that gives way"""
    H=one('Head'); O,c,_=shell(g,sk,off=off,front=front,back=rear,hair=hair); na,nk=97,20; az=np.linspace(0,2*np.pi,na); a0=np.linspace(0,2*np.pi,O.shape[1]); R0=np.stack([np.interp(az,a0,O[0,:,i]) for i in range(3)],1); yt=O[-1,0,1]+tall; f=np.pi if back else 0.
    fw=np.clip(np.cos(az-f),0,1)**.7; ex=2.12+(box-2.12)*fw; th=np.linspace(0,1,nk)**.92*np.pi/2; ap=np.array([0,yt,c[2]-(.004 if not back else -.004)]); P=np.zeros((nk,na,3))
    for j,t in enumerate(th):
        q=np.cos(t)**(2/ex) if j<nk-1 else np.zeros(na); s=np.sin(t)**(2/ex); P[j,:,0]=ap[0]+(R0[:,0]-ap[0])*q; P[j,:,2]=ap[2]+(R0[:,2]-ap[2])*q; P[j,:,1]=R0[:,1]+(yt-R0[:,1])*s
    d0=O.reshape(-1,3)-c; r0=np.linalg.norm(d0,axis=1); t0=cKDTree(d0/r0[:,None])
    def clear(P):      # never inside the head
        d=P-c; r=np.linalg.norm(d,axis=-1,keepdims=True); w,i=t0.query((d/r).reshape(-1,3),k=5); w=1/(w+.01); need=((r0[i]*w).sum(1)/w.sum(1)).reshape(P.shape[:2])[...,None]+.0012; need[0]=0; return c+d/r*np.maximum(r,need)
    P=clear(P)
    for _ in range(2):
        Q=P.copy(); Q[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4; E_=np.concatenate([Q[:,-2:-1],Q,Q[:,1:2]],1); Q=(E_[:,:-2]+2*E_[:,1:-1]+E_[:,2:])/4; Q[:,-1]=Q[:,0]; Q[-1]=P[-1].mean(0); Q[0]=P[0]; P=Q
    v=np.linspace(0,1,nk)[:,None]; ou=nrm(P-c-[0,.01,0]); k6=np.abs(((az/(2*np.pi)*6+.5)%1)-.5)*2; puff=.0026*np.sin(np.pi*np.clip(v*1.05,0,1))**.7*np.sqrt(k6)[None]-.0013*np.exp(-(k6/.13)**2)[None]*np.clip((1-v)*4,0,1); P=P+ou*puff[...,None]
    if soft: P[...,1]-=soft*np.sin(np.pi*v)*(1-fw*.5)[None]*(.6+.4*np.sin(az*2+1.)[None])
    P[:,-1]=P[:,0]; m=dict(C=col,ro=.9,cls=cls); N0=P-c; o=sheet(name,P,m,H,uvs=(.5,1.),dens=1.2); o['N']=np.where((o['N']*N0.reshape(-1,3)).sum(1,keepdims=True)<0,-o['N'],o['N']); o['F']=face(o['V'],o['N'],o['F']); o['cap']=True; out=[o]
    I_=np.stack([P[0],P[0]-nrm(P[0]-c-[0,.0,0])*.004+[0,.012,0]],0); q=sheet(name+'In',I_,dict(C=tuple(np.array(col)*.5),ro=.95,cls=cls),H,uvs=(.05,1.),dens=.5); out.append(q)      # inside edge, so the rim has thickness
    A=1.06; aa=np.linspace(-A,A,31); base=np.stack([np.interp((f+aa)%(2*np.pi),az,P[0,:,i]) for i in range(3)],1); sg=-1. if back else 1.; t=np.linspace(0,1,9); w=np.abs(aa)/(A*1.004); L=length*np.clip(1-w**square,0,1)**(1/2.1); cc=col if brim is None else brim; X=lambda u,dy:base+np.stack([base[:,0]*.13*u*(L/length),(-np.tan(tilt)*L*u-.006*(L/length)*u*u-flatb*.040*w**2*(.10+.90*u)*(L/length+.12))+dy*np.minimum(1,(1-u)*7+.25)*np.minimum(1,L/length*3+.15)+.0006,sg*L*u],1)
    for lay,dy in((0,.0017),(1,-.0017)):
        B=np.stack([X(u,dy) for u in t],0); q=sheet('Brim'+str(lay),B,dict(C=under if lay and under is not None else cc,ro=.9,cls=cls),H,uvs=(.3,.7),dens=1.2); s=np.sign(q['N'][:,1]+1e-9); q['N']=q['N']*(s*(1 if lay==0 else -1))[:,None]; q['F']=face(q['V'],q['N'],q['F']); q['cap']=True; out.append(q)
    out.append(tube('Edge',X(1.,0.)[1:-1],.0017,dict(C=tuple(np.array(cc)*.8),ro=.9,cls=cls),H,nv=6)); out.append(ball('Button',P[-1,0]+[0,.0012,0],.0072,dict(C=cc,ro=.8,cls=cls),H,sq=(1,.5,1)))
    if back:      # the gap over the forehead, its edge, the strap with its studs
        arc=np.r_[np.zeros((1,na)),np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=2),0)]; C2=lambda a,h,o_:np.array([[np.interp(h_,arc[:,0]*0+np.array([np.interp(a_%(2*np.pi),az,arc[j]) for j in range(nk)]),[np.interp(a_%(2*np.pi),az,P[j,:,i]) for j in range(nk)]) for i in range(3)] for a_,h_ in zip(a,h)])+nrm(np.array([[np.sin(a_),.25,np.cos(a_)] for a_ in a]))*o_
        W=.43; hs=.0125; HG=.036; u_=np.linspace(-1,1,17); G=[]
        for r_ in np.linspace(0,1,6): G.append(C2(u_*W,hs*.8+r_*HG*np.sqrt(np.clip(1-u_**2,0,1)),.0009))
        q=sheet('Gap',np.array(G),dict(C=gap,ro=1.,cls=0.),H,uvs=(.2,.4),dens=.8); z_=np.sign(q['N'][:,2]+1e-9); q['N']*=z_[:,None]; q['F']=face(q['V'],q['N'],q['F']); out.append(q); an=np.linspace(0,np.pi,23); out.append(tube('Edge',C2(-np.cos(an)*W,hs*.8+HG*np.sin(an),.0012),.0023,dict(C=tuple(np.array(col)*1.25+.004),ro=.85,cls=cls),H,nv=6))
        us=np.linspace(-1.12,1.12,19); q=sheet('Strap',np.array([C2(us*W,np.full(19,h_),.0030-.0012*(abs(h_-hs*.5)/(hs*.5))**4) for h_ in np.linspace(.0008,hs,5)]),dict(C=tuple(np.array(col)*.72+.004),ro=.55,cls=cls),H,uvs=(.06,.5),dens=1.); z_=np.sign(q['N'][:,2]+1e-9); q['N']*=z_[:,None]; q['F']=face(q['V'],q['N'],q['F']); out.append(q)
        for x_ in np.linspace(-.80,.80,7): out.append(ball('Snap',C2([x_*W],[hs*.5],.0036)[0],.0021,dict(C=tuple(np.array(col)*.35+.002),ro=.4,cls=cls),H,nu=5,nv=6,sq=(1,1,.5)))
    return out
def brimhat(g,sk,col,length=.055,drop=.6,front=.040,rear=.012,off=.012,tall=.0,band=None,crown=0.,pinch=0.,curl=0.,taper=.10,name='Hat',cls=.09,hair=None,rows=False):
    """bucket hats and wide hats: crown and a brim all the way round"""
    H=one('Head'); P,c,az=shell(g,sk,off=off,front=front,back=rear,tall=tall,hair=hair)
    if crown:      # straight sides and a flat top
        nk=P.shape[0]; top=P[...,1].max()+crown; R0=P[2].copy(); Q=np.zeros_like(P)
        for j in range(nk):
            t=j/(nk-1); ph=t*np.pi/2; s=np.sin(ph)**.55; u=1-np.cos(ph)**.55 if t<1 else 1.; mid=R0.mean(0); ring=mid+(R0-mid)*(1-taper*s)*(1-u); ring=ring.copy(); ring[:,1]=P[0][:,1]*(1-s)+top*s; 
            if pinch: ring[:,1]-=pinch*u*np.exp(-(ring[:,0]/.03)**2); ring[:,0]*=1-.35*pinch*12*s*np.exp(-((ring[:,2]-mid[2]-.07)/.05)**2)
            Q[j]=ring
        Q[0]=P[0]; P=Q
    N0=P-(c-[0,.05,0]); o=sheet(name,P,dict(C=col,ro=.9,cls=cls),H,uvs=(.5,1.),dens=1.); o['N']=np.where((o['N']*N0.reshape(-1,3)).sum(1,keepdims=True)<0,-o['N'],o['N']); o['F']=face(o['V'],o['N'],o['F']); out=[o]; t=np.linspace(0,1,9); ou=P[0]-c; ou[:,1]=0; ou=nrm(ou)
    for lay,dy in((0,.0012),(1,-.0012)):
        B=np.stack([P[0]+ou*length*u*np.cos(drop*(.6+.4*u))-np.array([0,1,0])*(length*u*np.sin(drop*(.6+.4*u)))+np.array([0,1,0])*(curl*(u**2)*np.abs(ou[:,0])[:,None]**2)+np.array([0,dy*min(1,(1-u)*6),0]) for u in t],0); q=sheet('Brim'+str(lay),B,dict(C=col,ro=.9,cls=cls),H,uvs=(.3,1.),dens=1.); q.update(cap=True) if rows else None; s=np.sign((q['N']*[0,1,0]).sum(1)+1e-9); q['N']=q['N']*(s*(1 if lay==0 else -1))[:,None]; q['F']=face(q['V'],q['N'],q['F']); out.append(q)
    if rows: out.append(tube('Edge',B[-1][:-1],.0016,dict(C=tuple(np.array(col)*.8),ro=.9,cls=cls),H,nv=5,closed=True))
    o['cap']=True
    if band is not None: b0=P[0]+nrm(P[0]-c)*.002; b1=P[2]+nrm(P[2]-c)*.002; q=sheet('Band',np.stack([b0,(b0+b1)/2,b1],0),band,H,uvs=(.06,1.),dens=1.); q['N']=np.where((q['N']*np.concatenate([b0-c,b0-c,b0-c])).sum(1,keepdims=True)<0,-q['N'],q['N']); q['F']=face(q['V'],q['N'],q['F']); out.append(q)
    return out
def phones(g,sf,cup,band,S=None):
    """headphones hanging round the neck"""
    nk=g.J['neck_01']; a=np.linspace(-2.35,2.35,34); R=.094; tr=sf; P=np.stack([np.sin(a)*R*1.06,nk[1]+.022-.020*(np.cos(a)*-1+1)*.5-.012*np.clip(-np.cos(a),0,1)*0,nk[2]-.008-np.cos(a)*R*1.02],1); out=[]; SC=np.zeros(len(SLOTS)); SC[SI['Chest']]=.75; SC[SI['Neck']]=.25; out.append(tube('PhoneBand',P,.0085,band,SC,nv=9,flat=.55,up=[0,1,0]))
    for s in(0,-1):
        c=P[s]; t=nrm(P[s]-P[1 if s==0 else -2]); x=np.sign(c[0]); ax=nrm(np.array([-x*.55,.15,.9])*[1,1,-1]*-1); 
        for r,h,m,o in((.039,.022,cup,0),(.041,.012,dict(C=(.02,.02,.022),ro=.8,cls=.09),-.016),(.024,.004,dict(C=(.6,.6,.62),ro=.25,me=1.),.012)):
            u=nrm(np.cross(ax,[0,1.,0])); v=np.cross(ax,u); cc=c+t*.030+np.array([0,-.018,.012])+ax*o; b=np.linspace(0,2*np.pi,21); pr=[(0,h/2),(r*.82,h/2),(r,h/2-.004),(r,-h/2+.004),(r*.82,-h/2),(0,-h/2)]; V=np.stack([cc+np.outer(np.cos(b)*q,u)+np.outer(np.sin(b)*q,v)+ax*z for q,z in pr],0); nz=[(0,1),(.15,1),(.8,.6),(.8,-.6),(.15,-1),(0,-1)]; N=np.stack([np.outer(np.cos(b)*q,u)+np.outer(np.sin(b)*q,v)+ax*z for q,z in nz],0); V=V.reshape(-1,3); N=nrm(N.reshape(-1,3)); out.append(part('Cup',V,N,face(V,N,grid(6,21)),m,SC,rib=6*21,nv=21))
    return out
def earring(g,sk,m,hoop=0.,both=True,r=.0011):
    """a stud, or a hoop of the given size"""
    e=(g.J['eye_l']+g.J['eye_r'])/2; V=sk['V']; q=V[(np.abs(V[:,2]-(e[2]-.095))<.025)&(np.abs(V[:,1]-(e[1]-.032))<.008)]; x=np.abs(q[:,0]).max() if len(q) else .078; zz=q[np.abs(q[:,0]).argmax(),2] if len(q) else e[2]-.09; H=one('Head'); o=[]
    for s in((-1,1) if both else (1,)):
        c=np.array([s*(x+.001),e[1]-.036,zz])
        if hoop: a=np.linspace(0,2*np.pi,25)[:-1]; o.append(tube('Hoop',c+np.stack([s*.25*hoop*(1-np.cos(a))*.5,-hoop*(1-np.cos(a)),np.sin(a)*hoop],1),r*1.3,m,H,nv=6,closed=True))
        else: o.append(ball('Stud',c,.0042,m,H))
    return o
def bandon(g,sf,limb,t,width,thick,m,name='Wrist',n=20):
    """a ring round a wrist or arm"""
    a,b=dict(foreR=('lowerarm_r','hand_r'),foreL=('lowerarm_l','hand_l'),armR=('upperarm_r','lowerarm_r'),armL=('upperarm_l','lowerarm_l'))[limb]; A,B=g.J[a],g.J[b]; d=nrm(B-A); c=A+(B-A)*t; u=nrm(np.cross(d,[0,0,1.])); v=np.cross(d,u); P=sf['P']-c; z=P@d; x,y=P@u,P@v; R=np.hypot(x,y); an=np.arctan2(y,x); th=np.linspace(0,2*np.pi,n+1); r=[]
    for a_ in th: q=(np.abs(z)<width*.6+.004)&(np.abs((an-a_+np.pi)%(2*np.pi)-np.pi)<.3)&(R<.09); r.append(np.percentile(R[q],85) if q.any() else .03)
    r=np.array(r); r[-1]=r[0]; r=(np.roll(r[:-1],1)+2*r[:-1]+np.roll(r[:-1],-1))/4; r=np.r_[r,r[0]]; pr=[(-.5,0),(-.5,.7),(-.35,1),(.35,1),(.5,.7),(.5,0)]; V=np.stack([c+d*w*width+np.outer(np.cos(th)*(r+.0012+h*thick),u)+np.outer(np.sin(th)*(r+.0012+h*thick),v) for w,h in pr],0); nz=[(-1,.1),(-.7,.7),(-.2,1),(.2,1),(.7,.7),(1,.1)]; N=np.stack([d*w+(np.outer(np.cos(th),u)+np.outer(np.sin(th),v))*h for w,h in nz],0); V=V.reshape(-1,3); N=nrm(N.reshape(-1,3)); S=carry_s(sf,np.repeat(c[None],len(V),0)+nrm(V-c)*.03); S[:]=S.mean(0); return part(name,V,N,face(V,N,grid(6,n+1)),m,S,rib=6*(n+1),nv=n+1)
def tie(g,sf,m,top=.0,length=.40,wide=.040):
    nk=g.J['neck_01']; f=sf['N'][:,2]>.1; P=sf['P'][f]; tr=cKDTree(P[:,:2]); y0=nk[1]-.030+top; ys=np.linspace(0,1,15); out=[]; pr=[-1,-.7,0,.7,1]; B=np.zeros((15,5,3))
    for i,t in enumerate(ys):
        y=y0-length*t; w=(.017 if t<.02 else .012+(.5*wide-.012)*t**.8)*(1. if t<.93 else max(.02,(1-t)/.07)); q=tr.query_ball_point([0,y],.012); z=P[q,2].max() if q else (B[i-1,2,2] if i else .1); B[i]=np.stack([np.array(pr)*w,np.full(5,y),z+np.array([.002,.005,.007,.005,.002])],1)
    B[:,:,2]=(np.vstack([B[:1,:,2],B[:-1,:,2]])+2*B[:,:,2]+np.vstack([B[1:,:,2],B[-1:,:,2]]))/4+.001; q=sheet('Tie',B,m,None,uvs=(1.,.2),dens=1.2); q['N']=np.where(q['N'][:,2:3]<0,-q['N'],q['N']); q['F']=face(q['V'],q['N'],q['F']); q['S']=carry_s(sf,q['V']); kn=ball('Knot',B[0,2]+[0,.004,.003],.016,m,carry_s(sf,B[0,2][None])[0],sq=(1.05,1.1,.7)); return [q,kn]

def durag(g,sk,col,tails=True,hair=None):
    H=one('Head'); P,c,az=shell(g,sk,off=.0062,front=.044,back=-.014,na=97,nk=22,hair=hair); nk=P.shape[0]; v=np.linspace(0,1,nk)[:,None]; a=np.minimum(az,2*np.pi-az)[None]; ou=nrm(P-c)      # folds run from the forehead round to the knot
    f=np.sin(v*26-a*2.1)*np.sin(np.pi*np.clip(v*1.15+.04,0,1))*(.35+.65*np.clip(a/1.6,0,1))+.5*np.sin(v*41-a*3.3+1.)*np.clip(1-v*1.5,0,1)*np.clip(a/1.2,0,1); P=P+ou*(.0017*f)[...,None]; P[1:3]=P[1:3]+ou[1:3]*.0016; P[:,-1]=P[:,0]; P[-1]=P[-1].mean(0); o=sheet('Hat',P,dict(C=col,ro=.62,cls=0.),H,uvs=(.5,1.),dens=1.1); N0=(P-c).reshape(-1,3); o['N']=np.where((o['N']*N0).sum(1,keepdims=True)<0,-o['N'],o['N']); o['F']=face(o['V'],o['N'],o['F']); out=[o]; bk=P[0,len(az)//2]
    if tails:
        out.append(ball('Knot',bk+[0,.004,-.008],.017,dict(C=col,ro=.62),H,sq=(1.5,.9,.8)))
        for s,L in((-1,.17),(1,.13)):
            t=np.linspace(0,1,10)[:,None]; A=bk+[0,0,-.014]; path=A+t*np.array([s*.045,-L,-.035])+np.sin(t*4)*[s*.008,0,-.008]; w=.020*(1-.25*t[:,0]); B=np.stack([np.stack([path[:,0]-w,path[:,1]+.25*w*s,path[:,2]],1),path+[0,0,-.003],np.stack([path[:,0]+w,path[:,1]-.25*w*s,path[:,2]],1)],1)
            for z in(0,1): q=sheet('Tail',B-[0,0,z*.0025],dict(C=col,ro=.62),H,uvs=(1.,.3),dens=.9); q['N']=np.where((q['N'][:,2:3]>0)==(z==0),-q['N'] if z==1 else q['N'],q['N'] if z==1 else -q['N']); q['N']=q['N']*np.where((q['N'][:,2]<0)==(z==1),1,-1)[:,None]; q['F']=face(q['V'],q['N'],q['F']); out.append(q)
    return out
def cross(c,h,w,t,X=np.array([1.,0,0]),Y=np.array([0,1.,0])): return [(-t,h),(t,h),(t,h*.38+t),(w,h*.38+t),(w,h*.38-t),(t,h*.38-t),(t,-h),(-t,-h),(-t,h*.38-t),(-w,h*.38-t),(-w,h*.38+t),(-t,h*.38+t)]
def bow(g,sf,m):
    nk=g.J['neck_01']; c=np.array([0,nk[1]-.030,0]); f=sf['N'][:,2]>.1; P=sf['P'][f]; q=P[(np.abs(P[:,0])<.012)&(np.abs(P[:,1]-c[1])<.012)]; c[2]=(q[:,2].max() if len(q) else .1)+.008; S=sf['S'][sf['t'].query(c)[1]]; X,Y=np.array([1.,0,0]),np.array([0,1.,0]); W=[(0,.006),(.018,.014),(.044,.021),(.050,.0),(.044,-.021),(.018,-.014),(0,-.006)]; return [slab('Bow',W,c,X,Y,.014,m,S),slab('Bow',[(-x,y) for x,y in W],c,X,Y,.014,m,S),ball('Knot',c+[0,0,.005],.0085,m,S,sq=(.9,1.1,.8))]

HAIRLINE=[(0,.0),(20,.001),(36,.002),(52,-.008),(66,-.030),(78,-.062),(90,-.084),(104,-.096),(130,-.120),(180,-.134)]
def slick(g,sk,col,root=None,front=.066,rear=-.060,off=.0050,parts=0,cls=.09,name='Slick'):
    """hair pulled flat over the skull towards one place. parts: number of plaited rows, 0 is combed"""
    H=one('Head'); P,c,az=shell(g,sk,off=off,nk=20,front=front,back=rear,line=[(a_,front+h_) for a_,h_ in HAIRLINE]); e=(g.J['eye_l']+g.J['eye_r'])/2; rim=np.linspace(0,1,P.shape[0])[:,None,None]; skn=cKDTree(sk['V'])
    Q=P.reshape(-1,3); _,i=skn.query(Q,k=3); S_=sk['V'][i].mean(1); N=nrm(sk['N'][i].mean(1)); h=((Q-S_)*N).sum(1); t=np.repeat(np.linspace(0,1,P.shape[0]),P.shape[1]); Q=Q-N*(np.maximum(0,h-.0008)*np.clip(1-t/.16,0,1)**1.2)[:,None]; P=Q.reshape(P.shape); o=sheet(name,P,dict(C=col,ro=.50,cls=cls),H,uvs=(.5,1.),dens=1.2); N0=(P-c).reshape(-1,3); o['N']=np.where((o['N']*N0).sum(1,keepdims=True)<0,-o['N'],o['N']); o['F']=face(o['V'],o['N'],o['F']); o['root']=np.array(root if root is not None else [0,sk['V'][:,1].max()-.006,c[2]-.070]); o['rows']=parts; o['rim']=P[0].copy(); o['cen']=c; o['raz']=az; return o
def beltring(g,sf,y,width,thick,m,name='Belt',n=40):
    P=sf['P']; z=np.abs(P[:,1]-y)<width*.6; Q=P[z&(np.abs(P[:,0])<.26)]; c=np.array([0,y,(Q[:,2].max()+Q[:,2].min())/2]); an=np.arctan2(Q[:,0],Q[:,2]-c[2]); R=np.hypot(Q[:,0],Q[:,2]-c[2]); th=np.linspace(0,2*np.pi,n+1); r=[]
    for a in th: q=np.abs((an-a+np.pi)%(2*np.pi)-np.pi)<.14; r.append(np.percentile(R[q],92) if q.any() else .15)
    r=np.array(r); r[-1]=r[0]; r=(np.roll(r[:-1],1)+2*r[:-1]+np.roll(r[:-1],-1))/4; r=np.r_[r,r[0]]; pr=[(-.5,0),(-.5,.7),(-.3,1),(.3,1),(.5,.7),(.5,0)]; V=np.stack([np.stack([np.sin(th)*(r+.001+h*thick),np.full(n+1,y+w*width),c[2]+np.cos(th)*(r+.001+h*thick)],1) for w,h in pr],0); nz=[(-1,.1),(-.7,.7),(-.2,1),(.2,1),(.7,.7),(1,.1)]; N=np.stack([np.stack([np.sin(th)*h,np.full(n+1,w),np.cos(th)*h],1) for w,h in nz],0); V=V.reshape(-1,3); N=nrm(N.reshape(-1,3)); S=np.zeros(len(SLOTS)); S[SI['Pelvis']]=.55; S[SI['Lumbar']]=.45; return part(name,V,N,face(V,N,grid(6,n+1)),m,S,rib=6*(n+1),nv=n+1),float(c[2]+r[0]+thick)
def afro(g,sk,col,R=.075,n=620,seed=4,front=.050,rear=-.030):
    """a round cloud of curls"""
    H=one('Head'); P,c,az=shell(g,sk,off=.012,nk=18,front=front,back=rear); e=(g.J['eye_l']+g.J['eye_r'])/2; t=np.linspace(0,1,P.shape[0])[:,None,None]; D=nrm(P-c); rng=np.random.default_rng(seed); b=.0045*np.sin(D[...,0]*19+1)*np.sin(D[...,1]*17+2)*np.sin(D[...,2]*18); P=P+D*(R*np.sin(np.clip(t*2.6+.12,0,1)*np.pi/2)+b[...,None]); P=P+np.array([0,0,-.010]); o=sheet('SolidHair',P,dict(C=col,ro=.75,cls=.09),H,uvs=(.5,1.),dens=1.); N0=(P-c).reshape(-1,3); o['N']=np.where((o['N']*N0).sum(1,keepdims=True)<0,-o['N'],o['N']); o['F']=face(o['V'],o['N'],o['F']); return o,c

def lapels(g,sf,yb,wide=.021,thick=.0045,m=None,cross=.085):
    """the two crossing edges of a training jacket, from behind the neck to the belt"""
    nk=g.J['neck_01']; fr=sf['N'][:,2]>.05; P=sf['P'][fr]; t2=cKDTree(P[:,:2]); out=[]
    for lay,s in((0,-1),(1,1)):
        a=np.array([[0,nk[1]+.034,nk[2]-.072],[s*.042,nk[1]+.032,nk[2]-.060],[s*.072,nk[1]+.022,nk[2]-.016],[s*.072,nk[1]-.004,nk[2]+.040]]); n=26; u=np.linspace(0,1,n); x=s*.066+(-s*cross-s*.066)*u**1.05; y=nk[1]-.030+(yb-nk[1]+.030)*u; z=np.zeros(n)
        for i in range(n): q=t2.query_ball_point([x[i],y[i]],.014); z[i]=P[q,2].max() if q else np.nan
        ok=~np.isnan(z); z=np.interp(np.arange(n),np.where(ok)[0],z[ok]); 
        for _ in range(4): z=np.maximum(z,np.r_[z[0],(z[:-2]+2*z[1:-1]+z[2:])/4,z[-1]])
        F=np.vstack([a,np.stack([x,y,z+.006+lay*.005],1)]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(F,axis=0),axis=1))]; K=44; v=np.linspace(0,d[-1],K); C=np.stack([np.interp(v,d,F[:,i]) for i in range(3)],1)
        for _ in range(3): C[1:-1]=(C[:-2]+2*C[1:-1]+C[2:])/4
        T=nrm(np.gradient(C,axis=0)); N=nrm(C-np.array([0,0,nk[2]-.01])*[1,0,1]-np.stack([0*v,C[:,1],0*v],1)); w=np.clip((nk[1]-.03-C[:,1])/.10,0,1)[:,None]; fz=nrm(np.stack([C[:,0]*3.0,0*v+.05,np.ones(K)],1)); N=nrm(N*(1-w)+fz*w); N=nrm(N-T*(N*T).sum(1,keepdims=True)); B=np.cross(T,N); pr=[(-1,-.6),(-1,.5),(-.86,1),(-.30,1.06),(0,.82),(.30,1.06),(.86,1),(1,.5),(1,-.6)]; V=np.stack([C+B*(wide*p)+N*(thick*q) for p,q in pr],1).reshape(-1,3); L=part('Lapel',V,vnorm(V,grid(K,len(pr))),grid(K,len(pr)),m,None,uv=np.stack([np.tile(np.linspace(0,.10,len(pr)),K),np.repeat(v/v[-1],len(pr))],1),dens=.9); nn=(L['N'].reshape(K,-1,3)[:,4]*N).sum(1).mean()
        if nn<0: L['N']=-L['N']; L['F']=L['F'][:,::-1]
        out.append(L)
    return out
def vnorm(V,F):
    n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for i in range(3): np.add.at(n,F[:,i],f)
    return nrm(n)

def bun(g,sk,col,R=(.070,.058,.064),at=(0,.040,-.030)):
    """a big knot of hair on the crown, the ground for curls"""
    e=(g.J['eye_l']+g.J['eye_r'])/2; top=sk['V'][:,1].max(); mid=sk['V'][np.abs(sk['V'][:,1]-e[1]-.05)<.02][:,2]; c=np.array([at[0],top+at[1],(mid.max()+mid.min())/2+at[2]]); nu,nv=17,29; a=np.linspace(.02,np.pi-.02,nu); b=np.linspace(0,2*np.pi,nv); n=np.stack([np.outer(np.sin(a),np.sin(b)),np.repeat(np.cos(a)[:,None],nv,1),np.outer(np.sin(a),np.cos(b))],-1); w=1+.06*np.sin(n[...,0]*9+1)*np.sin(n[...,1]*8)*np.sin(n[...,2]*9+2); V=c+n*w[...,None]*np.array(R); V[:,-1]=V[:,0]; u,v=np.meshgrid(a/np.pi*.5,b/(2*np.pi),indexing='ij'); N=n.reshape(-1,3); q=part('SolidHair',V.reshape(-1,3),N,face(V.reshape(-1,3),N,grid(nu,nv)),dict(C=col,ro=.7,cls=.09),one('Head'),uv=np.stack([v.ravel(),u.ravel()],1),dens=.9); return q

def on(hat,az,y,off=.0006):
    """the place on a hat at an angle (degrees, 0 is the front, + the wearer's left) and a height"""
    V,N=hat['V'],hat['N']; c=V.mean(0); a=np.degrees(np.arctan2(V[:,0]-0*c[0],V[:,2]-c[2])); d=((a-az+180)%360-180)/57.3*.09; i=np.argsort(d**2+(V[:,1]-y)**2)[:5]; w=1/(np.sqrt(d**2+(V[:,1]-y)**2)[i]+1e-4); w/=w.sum(); n=nrm((N[i]*w[:,None]).sum(0)); return (V[i]*w[:,None]).sum(0)+n*off,n
def ring(name,c,n,r,t,m,S,k=13,nv=6):
    """a small ring that lies flat on a surface: eyelets, nose rings"""
    n=nrm(n); x=nrm(np.cross(n,[0,1.,.02])); y=np.cross(n,x); a=np.linspace(0,2*np.pi,k)[:-1]; return tube(name,c+np.outer(np.cos(a)*r,x)+np.outer(np.sin(a)*r,y),t,m,S,nv=nv,closed=True)
