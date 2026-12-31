# strap91.py : the leather of the title belt, in one piece all the way round. the pictures show it in front and behind, under the arms it was missing
from pit92 import *
WHO={'tone':dict(y=(1.1615,1.2885),thick=.0036,over=('top','pitR','pitL'),raise_=('snap',))}
def strap(name,P,tex,r,log=True,nx=132,dens=600.,seg=4):
    if name not in WHO: return P,tex
    o=WHO[name]; y0,y1=o['y']; P=[dict(p) for p in P]; L=[p for p in P if p['name'] in o['over']]; S=[]
    for p in L:
        F=p['F']; c=p['G'][F][:,:,1]; f=F[(c.min(1)<y1+.05)&(c.max(1)>y0-.05)]; f=f[np.abs(p['G'][f][:,:,0]).max(1)<.30]; e=np.stack([np.linalg.norm(p['G'][f[:,i]]-p['G'][f[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); S.append(samples(np.c_[p['G'],vn_(p['G'],p['F']),p['W']],f,step=.004,size=e))
    S=np.vstack(S); m=(S[:,1]>y0-.03)&(S[:,1]<y1+.03); mid=S[np.abs(S[:,1]-(y0+y1)/2)<.02]; zc=(np.percentile(mid[:,2],1)+np.percentile(mid[:,2],99))/2; S=S[m]; th=np.arctan2(S[:,0],S[:,2]-zc); rr=np.hypot(S[:,0],S[:,2]-zc); out=(S[:,3]*np.sin(th)+S[:,5]*np.cos(th))>.2; S,th,rr=S[out],th[out],rr[out]
    # how far out the cloth is, from every side
    A=np.linspace(-np.pi,np.pi,nx+1)[:-1]; w=y1-y0; V=np.array([0,0,.0022,.010,.020,.034,.048,.0635,.079,.093,.107,.117,w-.0022,w,w]); lift=np.array([-.0030,.0024,.0036,.0036,.0036,.0036,.0036,.0036,.0036,.0036,.0036,.0036,.0036,.0024,-.0030])*o['thick']/.0036; ry=y0+np.linspace(0,w,14); key=lambda a,y:np.c_[np.sin(a)*.2,np.cos(a)*.2,y]; T=cKDTree(key(th,S[:,1])); aa,yy_=np.meshgrid(A,ry,indexing='ij'); ix=T.query_ball_point(key(aa.ravel(),yy_.ravel()),.0085); R=np.array([np.percentile(rr[i],88) if len(i)>3 else np.nan for i in ix]).reshape(aa.shape)
    bad=np.isnan(R)
    for _ in range(200):
        if not np.isnan(R).any(): break
        q=np.stack([np.roll(R,1,0),np.roll(R,-1,0),np.c_[R[:,1:],R[:,-1:]],np.c_[R[:,:1],R[:,:-1]]]); R=np.where(np.isnan(R),np.nanmean(q,0),R)
    R0=R.copy()
    def blur(R,it):
        for _ in range(it): R=.5*R+.25*(np.roll(R,1,0)+np.roll(R,-1,0)); R=.6*R+.2*(np.c_[R[:,1:],R[:,-1:]]+np.c_[R[:,:1],R[:,:-1]])
        return R
    Rs=blur(R0,10)      # leather is stiff: it spans the hollows and lies on what stands out
    for _ in range(12): Rs=blur(np.maximum(Rs,R0-.0015),2)
    Rs=np.maximum(Rs,R0-.0015); f=np.polynomial.polynomial.polyfit(ry-y0,Rs.T,2); Rf=np.polynomial.polynomial.polyval(V,f); Rf=Rf if Rf.shape[0]==nx else Rf.T; ex=np.maximum(0,np.stack([np.interp(ry-y0,V[1:-1],Rf[i,1:-1]) for i in range(nx)])); push=np.clip((R0-.0015-ex).max(1),0,.012); push=blur(np.repeat(push[:,None],3,1),6)[:,0]; Rf=Rf+push[:,None]
    log and print('   strap: middle of the waist z',round(float(zc),3),'radius',Rf.min().round(3),Rf.max().round(3),'places filled',int(bad.sum()),'pushed out by up to',round(float(push.max())*1000,1),'mm')
    # corners, cut in pieces for the paint
    nv=len(V); per=nx//seg; X=[];UV=[];F=[]; arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.c_[np.sin(A)*Rf[:,7],np.cos(A)*Rf[:,7]],axis=0,append=np.c_[np.sin(A[:1])*Rf[:1,7],np.cos(A[:1])*Rf[:1,7]]),axis=1))]; ln=np.r_[0,np.cumsum(np.hypot(np.diff(V),np.diff(lift)))]; rowh=ln[-1]+8/dens; T_=int(np.ceil(max(rowh*seg,arc[per:].__sub__(arc[:-per]).max()+.014)*dens))+6; T_+=T_%2
    for s in range(seg):
        i=np.arange(s*per,(s+1)*per+1); ii=i%nx; a=A[ii]; rad=Rf[ii]+lift[None]; G=np.stack([np.sin(a)[:,None]*rad,np.broadcast_to(y0+V,rad.shape),zc+np.cos(a)[:,None]*rad],2); b=len(X)*0+sum(len(x) for x in X); X.append(G.reshape(-1,3)); u=(arc[i]-arc[i[0]])[:,None]+.006; v=ln[None]+s*rowh+.004; UV.append(np.stack(np.broadcast_arrays(u,v),2).reshape(-1,2)*dens/T_); I=b+np.arange(per)[:,None]*nv+np.arange(nv-1)[None]; q=np.stack([I,I+nv,I+nv+1,I+1],2).reshape(-1,4); F.append(np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]]))
    X=np.vstack(X); UV=np.vstack(UV); F=np.vstack(F); _,wi=np.unique(np.round(X,6),axis=0,return_inverse=True); wi=wi.ravel(); fn=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); N=np.zeros((wi.max()+1,3)); [np.add.at(N,wi[F[:,k]],fn) for k in range(3)]; N=nz(N)[wi]; c=X-np.array([0,0,zc]); 
    if (N[:,0]*c[:,0]+N[:,2]*c[:,2]).mean()<0: F=F[:,::-1]; N=-N
    d,j=cKDTree(S[:,:3]).query(X,k=40); q=1/(d+.012)**2; q/=q.sum(1,keepdims=True); W=(S[j][...,6:]*q[...,None]).sum(1)
    Wg=np.zeros((wi.max()+1,W.shape[1])); Wg[wi]=W; e=np.unique(np.sort(edges(wi[F]),1),axis=0); Am=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(Wg),)*2).tocsr(); dg=np.asarray(Am.sum(1)).ravel()[:,None]
    for _ in range(8): Wg=.5*Wg+.5*(Am@Wg)/dg
    W=renorm(Wg[wi])
    # paint: soft black leather with a stitched edge
    yy,xx,t,bw=texels(UV,F,T_); fc=F[t]; g=(X[fc]*bw[...,None]).sum(1); n=nz((N[fc]*bw[...,None]).sum(1)); an=np.arctan2(g[:,0],g[:,2]-zc); s_=np.interp(an,np.r_[A,np.pi],arc); v=g[:,1]-y0; U=np.c_[s_,v]; e1=nz(np.cross([0,1.,0],n)); e2=np.cross(n,e1); ed=np.minimum(v,w-v); st=np.exp(-((ed-.0065)/.0011)**2); ph=(s_/.0062)%1; thr=st*(np.abs(ph-.5)<.36); gro=np.exp(-((ed-.0065)/.0024)**2); hgt=lambda U_:.00034*fnoise(U_,.0021,71)+.00030*fnoise(U_,.0052,72)+.0006*fnoise(U_,.034,73); ep=.0004; h0=hgt(U); dx=(hgt(U+[ep,0])-h0)/ep; dy=(hgt(U+[0,ep])-h0)/ep; sl=.55*(ed-.0065)/.0024*gro*np.where(v<w/2,1,-1); n=nz(n-e1*(dx*.55)[:,None]-e2*(dy*.55+sl*.35)[:,None]+e2*(thr*.35*np.sign(np.where(v<w/2,.0065-v,v-(w-.0065))))[:,None])
    lum=.0105*(1+.28*fnoise(U,.03,74)+.16*fnoise(U,.004,75)); col=lum[:,None]*np.array([1.06,1.,.96]); col=col*(1-.55*gro*(1-thr))[:,None]; col=np.where((thr>.4)[:,None],np.array([.060,.054,.046]),col); ro=np.clip(.40+.09*fnoise(U,.02,76)+.05*fnoise(U,.0035,77)+.16*gro,.26,.8); ao=np.clip(.55+.45*np.clip(ed/.006,0,1),0,1)*(1-.25*gro)
    im={k:np.zeros((T_,T_,3),np.float32) for k in('base','nrm','mat')}; im['base'][yy,xx]=col; im['nrm'][yy,xx]=n; im['mat'][yy,xx]=np.c_[ao,ro,np.zeros(len(ro))]; mk=np.zeros((T_,T_),np.uint8); mk[yy,xx]=1; _,l_=cv2.distanceTransformWithLabels((mk==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l_.max()+1,np.int64); ii=np.flatnonzero(mk.ravel()); lut[l_.ravel()[ii]]=ii; jj=lut[l_]
    for k in im: im[k]=im[k].reshape(-1,3)[jj].reshape(T_,T_,3)
    # the cloth under it gives way a little, the studs sit on top of it
    ss_=lambda a,b,x:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1)); RF=lambda a,y:(lambda ia,fa:np.stack([np.interp(y,y0+V[1:-1],Rf[k,1:-1]) for k in()]) if False else None)(0,0)
    from scipy.interpolate import RegularGridInterpolator as RG
    rg=RG((np.r_[A,np.pi],y0+V[1:-1]),np.vstack([Rf,Rf[:1]])[:,1:-1],bounds_error=False,fill_value=None)
    for p in P:
        G=p['G']
        if p['name'] in o['over']:
            a=np.arctan2(G[:,0],G[:,2]-zc); q=np.hypot(G[:,0],G[:,2]-zc); lim=rg(np.c_[a,np.clip(G[:,1],y0,y1)])-.0022; k=ss_(y0-.001,y0+.008,G[:,1])*(1-ss_(y1-.008,y1+.001,G[:,1])); b=(k>0)&(q>lim)&(q<lim+.05); g2=G.copy(); f_=1-k[b]*(1-lim[b]/q[b]); g2[b,0]*=f_; g2[b,2]=zc+(g2[b,2]-zc)*f_; p['G']=g2; log and print('   strap: cloth under it laid in',p['name'],int(b.sum()))
        elif p['name'] in o['raise_']:
            c=G.mean(0); a=np.arctan2(c[0],c[2]-zc); q=np.hypot(G[:,0],G[:,2]-zc); base=np.percentile(np.hypot(G[:,0]-0,G[:,2]-zc),4); want=float(rg([[a,c[1]]])[0])+o['thick']-.0008; u=np.array([np.sin(a),0,np.cos(a)]); p['G']=G+u*(want-base)
    # smears of the painted strap below the real one become cloth again
    tex={k:(np.array(v,np.float32) if k!='have' else v) for k,v in tex.items()}; p=[q for q in L if q['name']=='top'][0]; Tm=tex['base'].shape[0]; ya,xa,ta,wa=texels(p['uv'],p['F'],Tm); ga=(p['X'][p['F'][ta]]*wa[...,None]).sum(1) if False else (np.asarray(p['G'])[p['F'][ta]]*wa[...,None]).sum(1); k=(ga[:,1]>y0-.050)&(ga[:,1]<y0+.006); ya,xa,ga=ya[k],xa[k],ga[k]; c=tex['base'][ya,xa]; l=c@np.array([.3,.6,.1]); md=np.median(l[l>.1]); dark=l<.40*md; dk,ik=cKDTree(ga[dark]).query(ga) if dark.sum()>20 else (np.full(len(ga),9.),None); near=dk<.0032; cnt=cKDTree(ga[dark]).query_ball_point(ga[near],.006,return_length=True) if near.any() else np.zeros(0); near[np.flatnonzero(near)[cnt<14]]=False; ok=~(dk<.0045)&(l>.75*md)
    if near.sum() and ok.sum()>50: d,i=cKDTree(ga[ok]).query(ga[near],k=30); q=1/(d+.004)**2; q/=q.sum(1,keepdims=True); m_=(c[ok][i]*q[...,None]).sum(1); rs=c[ok][i[:,np.random.default_rng(5).integers(0,30)]] if False else c[ok][i[np.arange(len(i)),np.random.default_rng(5).integers(0,30,len(i))]]; tex['base'][ya[near],xa[near]]=.75*m_+.25*rs; mt=tex['mat'][ya[ok],xa[ok]]; tex['mat'][ya[near],xa[near]]=(mt[i]*q[...,None]).sum(1); nm=tex['nrm'][ya[ok],xa[ok]]; tex['nrm'][ya[near],xa[near]]=nz((nm[i]*q[...,None]).sum(1)); log and print('   strap: smears under it made cloth again',int(near.sum()))
    # the cloth nobody can see any more goes, that leaves more room for the paint of the rest
    for i_,p in enumerate(P):
        if p['name']=='top': y_=p['G'][:,1]; n0=len(p['F']); P[i_]=planecut(p,np.ones(len(y_),bool),np.where(np.abs(p['G'][:,0])<.27,np.minimum(y_-(y0+.014),(y1-.014)-y_),-1.)); log and print('   strap: faces of the shirt',n0,'->',len(P[i_]['F']))
    P.append(dict(name='strap',X=X,G=X,GN=N,F=F,W=W,uv=UV,own=im,T=T_)); log and print('   strap: corners',len(X),'faces',len(F),'paint',T_); return P,tex
