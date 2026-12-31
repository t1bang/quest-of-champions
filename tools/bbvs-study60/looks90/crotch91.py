# crotch91.py : trousers between the legs. where the thighs touch, no picture shows the cloth: it came out as a web from leg to leg.
# that strip is cut out along an even line and a clean one is sewn in, corner to corner, shaped with the legs apart
from seat90 import *
from scipy.spatial import Delaunay
SHAPE={'tone':dict(w=.046,top=.952,full=.885,low=.715,end=.640,wend=.030)}
def half(y,o):
    """half width of the strip by height at rest: closes over the front and the back like an arch, narrows at its lower ends"""
    a=np.clip((o['top']-y)/(o['top']-o['full']),0,1); a=np.where(y>o['top'],-(y-o['top'])*4,np.sqrt(np.clip(1-(1-a)**2,0,1))); b=np.clip((y-o['end'])/(o['low']-o['end']),0,1); b=b*b*(3-2*b); return np.where(y>o['full'],a*o['w'],o['wend']+(o['w']-o['wend'])*b)
def back_(Y,b):
    """out of a stance back to the rest place"""
    t=fwd(np.zeros_like(Y),b); c=b[:,:4]*np.array([-1,-1,-1,1.]); return qrot(c,Y-t)
def refine(p,want):
    """long edges are halved, neighbours go along, so nothing tears"""
    F=p['F']; n=len(p['G']); e=np.stack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1); mk=want(p['G'][e[...,0]],p['G'][e[...,1]]); k=np.sort(e,2); key=k[...,0].astype(np.int64)*n+k[...,1]; uq,inv_=np.unique(key[mk],return_inverse=True); mid=-np.ones(mk.shape,int); mid[mk]=n+inv_.ravel(); a,b=uq//n,uq%n; new=[]; c=mk.sum(1); keep=F[c==0]
    for f,m in zip(F[c>0],mid[c>0]):
        i,j,l=f; ij,jl,li=m; q=(m>=0).sum()
        if q==3: new+=[[i,ij,li],[ij,j,jl],[li,jl,l],[ij,jl,li]]
        elif q==1:
            r_=int(np.argmax(m>=0)); i,j,l=np.roll(f,-r_); new+=[[i,m[r_],l],[m[r_],j,l]]
        else:
            r_=int(np.argmin(m>=0)); i,j,l=np.roll(f,-r_); jl,li=m[(r_+1)%3],m[(r_+2)%3]; new+=[[l,li,jl],[i,j,jl],[i,jl,li]]
    q=dict(p); q['F']=np.vstack([keep,np.array(new,int).reshape(-1,3)])
    for name,arr in p.items():
        if isinstance(arr,np.ndarray) and name!='F' and len(arr)==n and arr.dtype.kind=='f': q[name]=np.concatenate([arr,(arr[a]+arr[b])/2])
    return q
def merge(G,F): _,first,wi=np.unique(np.round(G,5),axis=0,return_index=True,return_inverse=True); wi=wi.ravel(); return first,wi,wi[F]
def strip(name,P,tex,r,log=True,step=.013,ab=34.):
    if name not in SHAPE: return P,tex
    o=SHAPE[name]; P=[dict(p) for p in P]; i=[p['name'] for p in P].index('pants'); p=P[i]; n0=len(p['F'])
    for _ in range(3): p=refine(p,lambda A,B:(np.linalg.norm(A-B,axis=-1)>.016)&(np.minimum(np.abs(A[...,0]),np.abs(B[...,0]))<o['w']+.018)&(np.minimum(A[...,1],B[...,1])<o['top']+.02)&(np.maximum(A[...,1],B[...,1])>o['end']-.03))
    log and print('    strip between the legs: trousers',n0,'->',len(p['F']),'faces'); G=p['G']; f=half(G[:,1],o)-np.abs(G[:,0]); q=planecut(p,np.ones(len(G),bool),f)
    # scraps that hang on nothing go
    first,wi,Fw=merge(q['G'],q['F']); l=atlas90.comps(Fw,len(first))[Fw[:,0]]; k=np.bincount(l); q['F']=q['F'][k[l]>60]; first,wi,Fw=merge(q['G'],q['F']); q['G']; G=q['G']; F=q['F']
    L=[(a,c) for a,c in loops(F,G)]; fa=lambda a:np.abs(half(G[a,1],o)-np.abs(G[a,0])); s=[(len(a)*(np.median(fa(a))<.002),k) for k,(a,c) in enumerate(L)]; a,closed=L[max(s)[1]]; assert closed; log and print('    strip between the legs: open edges',[(len(x),round(float(np.median(fa(x))),4)) for x,_ in L],'corners at the seam',len(a))
    dq,_=straddled(r,ab=ab); Y,_=go(G,q['W'],dq); g=G[a]; zc=(g[:,2].min()+g[:,2].max())/2; n=len(a); up=g[:,1]>o['full']-.02; fr=np.flatnonzero(up&(g[:,2]>zc)); bk=np.flatnonzero(up&(g[:,2]<zc)); ifr=fr[np.abs(g[fr,0]).argmin()]; ibk=bk[np.abs(g[bk,0]).argmin()]; iL=np.flatnonzero(g[:,0]>0)[g[g[:,0]>0,1].argmin()]; iR=np.flatnonzero(g[:,0]<0)[g[g[:,0]<0,1].argmin()]
    # the seam laid out as an oval: right leg - front - left leg - back
    a=np.roll(a,-iR); at=lambda k:(k-iR)%n; order=[at(ifr),at(iL),at(ibk)]
    if order[0]>order[2]: a=np.r_[a[0],a[1:][::-1]]; order=[(n-k)%n for k in order]
    k0=[0]+order+[n]; assert k0==sorted(k0),k0; Ya=Y[a]; A_,B_=.30,.125; U=np.zeros((n,2)); ang=[np.pi,np.pi/2,0,-np.pi/2,-np.pi]
    for j in range(4):
        ix=np.arange(k0[j],k0[j+1]+1)%n; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Ya[ix],axis=0),axis=1))]; t=ang[j]+(ang[j+1]-ang[j])*d/d[-1]; U[ix[:-1]]=np.c_[np.cos(t),np.sin(t)][:-1]
    U*=[A_,B_]; xs=np.arange(-A_,A_+step,step); ys=np.arange(-B_,B_+step,step*.87); I=np.array([(x+(j%2)*step/2,y) for j,y in enumerate(ys) for x in xs]); I=I[(I[:,0]/A_)**2+(I[:,1]/B_)**2<.90]; V=np.vstack([U,I]); D=Delaunay(V).simplices; c=V[D]; ar=(c[:,1,0]-c[:,0,0])*(c[:,2,1]-c[:,0,1])-(c[:,1,1]-c[:,0,1])*(c[:,2,0]-c[:,0,0]); D=D[np.abs(ar)>1e-7]; ar=ar[np.abs(ar)>1e-7]; D[ar<0]=D[ar<0][:,::-1]
    # one mesh: trousers (corners joined by place) and strip
    m=len(first); idx=np.r_[wi[a],m+np.arange(len(I))]; Fp=idx[D]; Fall=np.vstack([Fw,Fp]); N=m+len(I); known=np.zeros(N,bool); known[:m]=True; Yw=np.zeros((N,3)); Yw[:m]=Y[first]
    S=harmonic(D,len(V),np.arange(len(V))<n,np.vstack([Ya,np.zeros((len(I),3))]),V); Yw[m:]=S[n:]
    near=np.unique(Fw[(np.linalg.norm(Yw[Fw].mean(1)[:,None]-Ya[None,::4],axis=2).min(1)<.12)]); sel=np.zeros(N,bool); sel[near]=True; sel[m:]=True; sel[wi[a]]=True; rn=-np.ones(N,int); us=np.flatnonzero(sel); rn[us]=np.arange(len(us)); Fs=rn[Fall[sel[Fall].all(1)]]; kn=known[us]; Ys=Yw[us]
    for _ in range(4): Ys=harmonic(Fs,len(us),kn,np.where(kn[:,None],Ys,0),Ys,power=2)
    inner_=np.flatnonzero(us>=m); vv=V[n+us[inner_]-m]; hang=o.get('hang',.0)*np.exp(-(vv[:,0]/.085)**2)*np.clip(1-(vv[:,1]/B_)**2-(vv[:,0]/A_)**2,0,1); Ys[inner_,1]-=hang      # cloth sits a little lower than the body
    Wt=np.zeros((N,q['W'].shape[1])); Wt[:m]=q['W'][first]; Ws=harmonic(Fs,len(us),kn,np.where(kn[:,None],Wt[us],0),Ys); Yw[us]=Ys; Wt[us]=np.clip(Ws,0,None)
    X=np.vstack([Ya,Yw[m:]]); W=np.vstack([q['W'][a],renorm(few_(Wt[m:]))]); nn=vn_(X,D); mid=np.argmin(np.linalg.norm(V,axis=1)); D=D if nn[mid,1]<0 else D[:,::-1]; b=blendn(W,dq); Gs=back_(X,b); Gs[:n]=G[a]; P[i]=q
    log and print('    strip: corners',len(V),'faces',len(D),'middle at',Gs[mid].round(3),'most it reaches over the middle',round(float(np.where(Gs[:,0]>0,0,0).max()),3))
    s_=dict(name='seat',X=Gs,G=Gs,GN=vn_(Gs,D),F=D,W=W); tex=paint_(q,s_,V,a,tex,o,log); P.append(s_); return P,tex
def shade_(G,o): x=np.abs(G[:,0]); y=G[:,1]; k=np.clip((o['top']+.02-y)/.06,0,1)*np.clip((y-o['end']+.03)/.09,0,1); return 1-.30*k*np.clip(1-(x-o['w'])/.045,0,1)      # it is darker between the legs
def few_(w):
    """hips and both legs, no more than four joints anywhere, so nothing jumps at the middle"""
    w=w.copy(); up=[k for k in range(w.shape[1]) if k!=IX['Pelvis'] and not SLOT[k].startswith(('Leg','Shin','Ankle'))]; w[:,IX['Pelvis']]+=w[:,up].sum(1); w[:,up]=0; g=lambda s_:w[:,[IX['Leg0'+s_],IX['Leg1'+s_],IX['Shin'+s_]]].sum(1); l,r_=g('L'),g('R')
    for s_,mi in(('L',l<r_),('R',l>=r_)):
        for n_ in('Leg1','Shin'): w[mi,IX['Leg0'+s_]]+=w[mi,IX[n_+s_]]; w[mi,IX[n_+s_]]=0
    return w
def paint_(q,s,V,a,tex,o,log,dens=700.):
    n=len(a); lo=V.min(0); T=int(np.ceil(np.ptp(V,axis=0).max()*dens))+12; uv=((V-lo)*dens+6)/T; s['uv']=uv; s['T']=T; TT=tex['base'].shape[0]; F=s['F']; D=F; kn=np.arange(len(V))<n
    c0=vsample(tex['base'],q['uv'][a],9); m0=vsample(tex['mat'],q['uv'][a],9); n0=nz(vsample(tex['nrm'],q['uv'][a],5)); spr=lambda v:harmonic(D,len(V),kn,np.vstack([v,np.zeros((len(V)-n,v.shape[1]))]),V); c=spr(c0); m=spr(m0); ns=nz(spr(n0)); gn=s['GN'].copy()
    # one soft bend of light over the seam
    qn=vn_(q['G'],q['F']); r_=np.linalg.norm(V/np.abs(V).max(0),axis=1); near=np.clip((r_-.72)/.28,0,1)[:,None]; gn=nz(gn*(1-near)+nz(ns*.5+spr(qn[a])*.5)*near)
    yy,xx,t,w=texels(uv,F,T); fc=F[t]; ev=lambda A_:(A_[fc]*w[...,None]).sum(1); U=ev(V); g=ev(s['G']); nt=nz(ev(gn)); mid=denim([q],tex); col=mid(U,ev(c)); rr=np.sqrt((U[:,0]/.30)**2+(U[:,1]/.125)**2)
    e1=nz(np.cross(nt,np.array([0,0,1.]))); e2=np.cross(nt,e1); a1=.10*fnoise(U,.030,61,.5,2.2)+.05*fnoise(U,.009,62); a2=.10*fnoise(U,.034,63,-.6,2.)+.05*fnoise(U,.008,64); k=np.clip((1-rr)/.12,0,1)[:,None]; nt=nz(nt+(e1*a1[:,None]+e2*a2[:,None])*k); mt=ev(m); ao=shade_(np.c_[np.full(len(g),o['w']),g[:,1],g[:,2]],o)*(1-.35*np.clip((1-rr)/.7,0,1)**.8); mt=np.c_[ao,np.clip(mt[:,1],.55,1),np.zeros(len(g))]
    im={k_:np.zeros((T,T,3),np.float32) for k_ in('base','nrm','mat')}; im['base'][yy,xx]=col; im['nrm'][yy,xx]=nt; im['mat'][yy,xx]=mt; mk=np.zeros((T,T),np.uint8); mk[yy,xx]=1; _,l_=cv2.distanceTransformWithLabels((mk==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l_.max()+1,np.int64); ii=np.flatnonzero(mk.ravel()); lut[l_.ravel()[ii]]=ii; j=lut[l_]
    for k_ in im: im[k_]=im[k_].reshape(-1,3)[j].reshape(T,T,3)
    s['own']=im
    # the trousers get darker towards the seam, by the same rule
    tex={k_:(np.array(v,np.float32) if k_!='have' else v) for k_,v in tex.items()}; y2,x2,t2,w2=texels(q['uv'],q['F'],TT); G2=(q['G'][q['F'][t2]]*w2[...,None]).sum(1); sh=shade_(G2,o); tex['mat'][y2,x2,0]=np.minimum(tex['mat'][y2,x2,0],np.maximum(sh,.0)); log and print('    strip: paint',T,'cloth',c0.mean(0).round(4),'roughness',round(float(m0[:,1].mean()),2)); return tex
