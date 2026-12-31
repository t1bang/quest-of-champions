# edge90.py : clean edges. a thin sewn band along a smooth line, made to measure
from pit92 import *
def lowpass(P,closed,wave,step=.006):
    """a clean curve: nothing shorter than wave stays. evenly spaced"""
    Q=np.vstack([P,P[:1]]) if closed else P; d=np.linalg.norm(np.diff(Q,axis=0),axis=1); L=d.sum(); u=np.r_[0,np.cumsum(d)]; m=max(24,int(L/.0025)); t=np.arange(m)*L/m if closed else np.linspace(0,L,m); X=np.stack([np.interp(t,u,Q[:,i]) for i in range(P.shape[1])],1)
    if closed: f=np.fft.rfftfreq(m,L/m); g=np.exp(-(f*wave)**2*.7); X=np.fft.irfft(np.fft.rfft(X,axis=0)*g[:,None],m,axis=0)
    else:
        a,b=X[0],X[-1]; s=np.linspace(0,1,m)[:,None]; line=a*(1-s)+b*s; r=X-line; r2=np.vstack([r,-r[-2:0:-1]]); f=np.fft.rfftfreq(len(r2),L/m); g=np.exp(-(f*wave)**2*.7); X=line+np.fft.irfft(np.fft.rfft(r2,axis=0)*g[:,None],len(r2),axis=0)[:m]
    Q=np.vstack([X,X[:1]]) if closed else X; d=np.linalg.norm(np.diff(Q[:,:3],axis=0),axis=1); u=np.r_[0,np.cumsum(d)]; n=max(12,int(u[-1]/step)); t=np.arange(n)*u[-1]/n if closed else np.linspace(0,u[-1],n); return np.stack([np.interp(t,u,Q[:,i]) for i in range(P.shape[1])],1)
def band(name,C,N,B,W,closed,dq,w=.011,t=.0021,col=None,rough=.8,kind='rib',dens=1700.,inn=.0,mat=0.):
    """C: line on the cloth (arms lifted), N: away from the body, B: into the cloth, W: how it moves. w: width, t: thickness"""
    prof=np.array([(-.0002,-.0026),(-.0010,-.0002),(-.0004,.0011),(.0016,t),(w*.5,t*1.06),(w-.0016,t),(w-.0002,.0010),(w+.0006,-.0012)]); prof[:,0]+=inn; n=len(C); m=len(prof); idx=np.r_[np.arange(n),0] if closed else np.arange(n); k=len(idx); Y=C[idx][:,None]+B[idx][:,None]*prof[None,:,:1]+N[idx][:,None]*prof[None,:,1:]; Y=Y.reshape(-1,3); Wb=np.repeat(W[idx],m,axis=0); F=[]
    for i in range(k-1): a=i*m+np.arange(m-1); b=a+1; c=a+m; d=b+m; F+=[np.stack([a,b,d],1),np.stack([a,d,c],1)]
    F=np.vstack(F); fn=np.cross(Y[F[:,1]]-Y[F[:,0]],Y[F[:,2]]-Y[F[:,0]]); 
    if (fn*np.repeat(N[idx],m,axis=0)[F[:,0]])[np.isin(F[:,0]%m,[3,4])].sum()<0: F=F[:,::-1]
    Wb=renorm(Wb); G=inv(Y,blendn(Wb,dq)) if dq is not None else Y; L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C[idx],axis=0),axis=1))]; pl=np.r_[0,np.cumsum(np.linalg.norm(np.diff(prof,axis=0),axis=1))]; dens=min(dens,1500/max(L[-1],pl[-1])); S=int(np.ceil(max(L[-1],pl[-1])*dens))+8; uv=np.stack([np.repeat(L,m),np.tile(pl,k)],1)*dens; uv=(uv+4)/S; Gw=G.copy()
    # one smooth surface over the seam
    _,wi=np.unique(np.round(G,6),axis=0,return_inverse=True); wi=wi.ravel(); fnn=np.cross(G[F[:,1]]-G[F[:,0]],G[F[:,2]]-G[F[:,0]]); vn2=np.zeros((wi.max()+1,3)); [np.add.at(vn2,wi[F[:,i]],fnn) for i in range(3)]; GN=nz(vn2[wi]); H=int(np.ceil(pl[-1]*dens))+8; yy,xx,tt,bw=texels(uv,F,S); fc=F[tt]; ev=lambda A_:(A_[fc]*bw[...,None]).sum(1); nt=nz(ev(GN)); U=ev(np.stack([np.repeat(L,m),np.tile(pl,k)],1)); s_=U[:,0]; v_=U[:,1]; a0=pl[2]; a1=pl[6]; q=(v_-a0)/(a1-a0)
    Tg=nz(np.repeat(np.gradient(G.reshape(k,m,3)[:,4],axis=0),m,axis=0)); T1=nz(ev(Tg)); B1=nz(np.cross(nt,T1)); e=.00025
    if kind=='rib':      # fine ribs across, a seam on the inner side
        h=lambda s,v:.00011*np.cos(2*np.pi*s/.0024)*ss(0,.08,(v-a0)/(a1-a0))*ss(0,.10,1-(v-a0)/(a1-a0)+.02)-.00055*np.exp(-(((v-a0)/(a1-a0)-.80)/.045)**2)-.00016*np.exp(-(((v-a0)/(a1-a0)-.68)/.05)**2)*(.5+.5*np.cos(2*np.pi*s/.0032))
    elif kind=='fray': h=lambda s,v:.0003*np.sin(2*np.pi*s/.0031+3*np.sin(s*210))*1.
    else:      # sewn: two rows of stitches
        h=lambda s,v:sum(-.00030*np.exp(-(((v-a0)/(a1-a0)-c)/.05)**2)+.00034*np.exp(-(((v-a0)/(a1-a0)-c)/.045)**2)*(np.cos(2*np.pi*s/.0033)>-.35) for c in(.30,.74))+.00006*np.sin(2*np.pi*(s+v)/.0011)
    h0=h(s_,v_); dx=(h(s_+e,v_)-h0)/e; dy=(h(s_,v_+e)-h0)/e; nn=nz(nt-T1*np.clip(dx,-.7,.7)[:,None]-B1*np.sign((np.cross(GN[F[0,0]],Tg[F[0,0]])*1.).sum()*0+1)*np.clip(dy,-.7,.7)[:,None]); ci=np.repeat(col[idx],m,axis=0); cc=ev(ci)*(1+np.clip(h0/.0004,-1,.6)*.20)[:,None]*(1+.05*fnoise(U,.004,3))[:,None]; ao=np.clip(.70+.30*ss(-.05,.25,q)*ss(-.05,.20,1-q),0,1); mt=np.stack([ao,np.full(len(s_),rough),np.full(len(s_),mat)],1)
    im={a:np.zeros((S,S,3),np.float32) for a in('base','nrm','mat')}; im['base'][yy,xx]=np.clip(cc,0,1); im['nrm'][yy,xx]=nn; im['mat'][yy,xx]=mt; mk=np.zeros((S,S),np.uint8); mk[yy,xx]=1; r=min(S,H+12); sub_=mk[:r]; d_,l_=cv2.distanceTransformWithLabels((sub_==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l_.max()+1,np.int64); ii_=np.flatnonzero(sub_.ravel()); lut[l_.ravel()[ii_]]=ii_; j=lut[l_]
    for a in im: x=im[a][:r]; im[a][:r]=x.reshape(-1,3)[j].reshape(r,S,3)
    return dict(name=name,X=G,G=G,GN=GN,F=F,W=Wb,uv=uv,own=im,T=S)
def armband(z,q,D,top,side,tex,name,**kw):
    """the band along an armhole: on the cloth, all the way round"""
    dq=z.t.dq; f,cl=isoline(z,q,None); C=lowpass(f(z.Y+z.N*D[:,None]),cl,.05,.0095); n=len(C); Q=[]; lp=lambda A_,wave:(lambda L:np.fft.irfft(np.fft.rfft(A_,axis=0)*np.exp(-(np.arange(n//2+1)/L*wave)**2*.7)[:,None],n,axis=0))(np.linalg.norm(np.diff(C,axis=0),axis=1).sum())
    for p in(top,side):
        if p is None: continue
        y=go(p['G'],p['W'],dq)[0]; m=(np.linalg.norm(y[p['F']].mean(1)-z.c,axis=1)<.42); F=p['F'][m]; sz=np.stack([np.linalg.norm(y[F[:,i]]-y[F[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); A=np.c_[y,vn_(y,p['F']),p['W']]; k=sz<.08; Q.append(samples(A,F[k],step=.004,size=sz[k]))
    Q=np.vstack(Q); tq=cKDTree(Q[:,:3]); T=nz(np.roll(C,-1,0)-np.roll(C,1,0)); N0=nz(lp(f(z.N)[np.linspace(0,len(f(z.N))-1,n).astype(int)],.06)) if cl else None
    for _ in range(3):      # onto the cloth just inside the edge, then smooth again
        d,i=tq.query(C,k=16); w=np.exp(-(d/.007)**2)+1e-9; w/=w.sum(1,keepdims=True); c=(Q[i,:3]*w[...,None]).sum(1); N=nz((Q[i,3:6]*w[...,None]).sum(1)); on=1-ss(.010,.024,d[:,0]); C=C-N*(((C-c)*N).sum(1)*on)[:,None]; C=lp(C,.045)
    T=nz(np.roll(C,-1,0)-np.roll(C,1,0)); d,i=tq.query(C,k=28); w=np.exp(-(d/.011)**2)+1e-9; w/=w.sum(1,keepdims=True); N=nz(lp(nz((Q[i,3:6]*w[...,None]).sum(1)),.07)); N=nz(N-(N*T).sum(1,keepdims=True)*T); W=np.maximum(0,lp((Q[i,6:]*w[...,None]).sum(1),.05)); W/=W.sum(1,keepdims=True); B=nz(np.cross(N,T)); d1,_=z.at(q,C+B*.008); d0,_=z.at(q,C-B*.008); B=B*(1 if (d1-d0).mean()>0 else -1)
    y=go(top['G'],top['W'],dq)[0]; ix=np.flatnonzero(np.linalg.norm(y-z.c,axis=1)<.5); _,i=cKDTree(y[ix]).query(C+B*.020,k=8); cb=vsample(tex['base'],top['uv'],7); cm=vsample(tex['mat'],top['uv'],7); col=np.clip(lp(np.median(cb[ix][i],1),.12),0,1); kw.setdefault('rough',float(np.median(cm[ix][i][:,:,1]))); return band(name,C+N*.0008,N,B,W,cl,dq,col=col,**kw)
def neat(p,tex,name,pick,wave=.055,inn=.004,trim=.030,**kw):
    """a clean sewn edge along one open edge of a garment, in the game's rest place. pick: which loop. the cloth is cut along the same smooth line. returns the garment and the band"""
    G,F,W=p['G'],p['F'],p['W']; best=None
    for l,cl in loops(F,G):
        L=np.linalg.norm(np.diff(G[l],axis=0),axis=1).sum()
        if cl and L>.25 and pick(G[l],W[l]) and (best is None or L>best[1]): best=(l,L)
    if best is None: return p,None
    l=best[0]; N0=vn_(G,F); P0=G[l]; keep=np.r_[True,np.linalg.norm(np.diff(P0,axis=0),axis=1)>1e-6]; P0=P0[keep]; C=lowpass(P0,True,wave,.0095); n=len(C); lp=lambda A_,wv:np.fft.irfft(np.fft.rfft(A_,axis=0)*np.exp(-(np.arange(n//2+1)/np.linalg.norm(np.diff(C,axis=0),axis=1).sum()*wv)**2*.7)[:,None],n,axis=0)
    m=np.linalg.norm(G-C.mean(0),axis=1)<np.linalg.norm(C-C.mean(0),axis=1).max()+.12; Fm=F[m[F].all(1)]; sz=np.stack([np.linalg.norm(G[Fm[:,i]]-G[Fm[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); A=np.c_[G,N0,W]; Q=samples(A,Fm,step=.004,size=sz); tq=cKDTree(Q[:,:3]); T=nz(np.roll(C,-1,0)-np.roll(C,1,0))
    # which way the cloth lies: the middle of what is near the line
    d,i=tq.query(C,k=60); w=np.exp(-(d/.02)**2); w/=w.sum(1,keepdims=True); c=(Q[i,:3]*w[...,None]).sum(1); N=nz(lp(nz((Q[i,3:6]*w[...,None]).sum(1)),.10)); B=c-C; B=B-(B*N).sum(1,keepdims=True)*N; B=nz(lp(nz(B-(B*T).sum(1,keepdims=True)*T),.08))
    # how far the torn edge comes and goes: the line goes in far enough to lie on cloth nearly everywhere
    dl,il=cKDTree(C).query(P0); off=((P0-C[il])*B[il]).sum(1); C=C+B*(np.clip(np.percentile(off,80),0,.012)+inn)
    for _ in range(3): d,i=tq.query(C,k=14); w=np.exp(-(d/.007)**2)+1e-9; w/=w.sum(1,keepdims=True); c=(Q[i,:3]*w[...,None]).sum(1); Nq=nz((Q[i,3:6]*w[...,None]).sum(1)); on=1-ss(.012,.026,d[:,0]); C=C-Nq*(((C-c)*Nq).sum(1)*on)[:,None]; C=lp(C,wave)
    T=nz(np.roll(C,-1,0)-np.roll(C,1,0)); d,i=tq.query(C+B*.006,k=30); w=np.exp(-(d/.011)**2)+1e-9; w/=w.sum(1,keepdims=True); N=nz(lp(nz((Q[i,3:6]*w[...,None]).sum(1)),.08)); N=nz(N-(N*T).sum(1,keepdims=True)*T); B2=nz(np.cross(N,T)); B=B2*np.sign((B2*B).sum(1).mean()); Wl=np.maximum(0,lp((Q[i,6:]*w[...,None]).sum(1),.05)); Wl/=Wl.sum(1,keepdims=True)
    dl,il=cKDTree(C).query(G); v=G-C[il]; s_=(v*B[il]).sum(1); val=np.where((dl<trim)&(np.abs((v*N[il]).sum(1))<.02),-s_-.0015,-.2); q=planecut(p,np.ones(len(G),bool),val)
    ix=np.flatnonzero(m); _,i=cKDTree(G[ix]).query(C+B*.024,k=8); cb=vsample(tex['base'],p['uv'],7); cm=vsample(tex['mat'],p['uv'],7); col=np.clip(lp(np.median(cb[ix][i],1),.14),0,1)*kw.pop('tone',1.); kw.setdefault('rough',float(np.median(cm[ix][i][:,:,1]))); return q,band(name,C+N*.0008,N,B,Wl,True,None,col=col,**kw)
