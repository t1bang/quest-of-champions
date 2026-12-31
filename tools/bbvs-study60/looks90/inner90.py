# inner90.py : a clean body under everything. where a garment gapes, or where no picture showed anything, one sees skin (or trousers) there and not the inside of the shirt.
# a piece is made only where one can really look in, in some pose, from some side. it lies on the skin round the gap and carries that skin's own paint at its rim, so no edge shows
from pit92 import *
import holes,pickle
from pits import posedq,HD
from try90 import setsof
LAB=['body 0','guard 14','hit 5','fly 16','j 6','l 10','signature 24','command 15','down 70','launch 9']
SMALLP=('armband','sweat','band','strap','glove','watchband','orange','wrist','cuff','bangle')
NOTSURF=('chain','chain2','coin','cross','bail','charm','case','dial','bezel','studL','studR')
HEADS={}
NOW={}
def now(name):
    """the fighter as he is packed now (joints and head). the recorded poses stay with the look they were recorded in"""
    return NOW.setdefault(name,None) or NOW.__setitem__(name,load('/home/claude/w90s' if name=='tone' else '/home/claude/w88',name)) or NOW[name]
def headpart(name):
    """the head as it is packed: position, paint. only what shows from outside (not the mouth), and the line where it ends on the neck"""
    if name in HEADS: return HEADS[name]
    _,st=now(name); q=st[1]; X=q['X'].astype(float); F=q['F']; c=(X.min(0)+X.max(0))/2; S=700; sc=S*.94/np.ptp(X,axis=0).max(); see=np.zeros(len(F),bool)
    for d in nz(np.array([(a,b,c_) for a in(-1,0,1) for b in(-1,0,1) for c_ in(-1,0,1) if (a,b,c_)!=(0,0,0)],float)):
        x=nz(np.cross([0,1.,.013],d)); y=np.cross(d,x); _,ii=raster(np.column_stack([S/2+(X-c)@x*sc,S/2-(X-c)@y*sc,(X-c)@d]),F,S,S); ii=ii[ii>=0]; fn=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); see[np.unique(ii)]|=(fn[np.unique(ii)]@d)>0
    ue=q['uv'][F]; ue=np.abs((ue[:,1,0]-ue[:,0,0])*(ue[:,2,1]-ue[:,0,1])-(ue[:,1,1]-ue[:,0,1])*(ue[:,2,0]-ue[:,0,0])); see&=(ue>2e-9)|(name in('tone','dachaman','oxmccoy'))      # rows without paint of their own do not count, they are pushed inside later
    m=q['tex'][2]; T=m.shape[0]; uv=q['uv'][F].mean(1); sk=m[np.clip((uv[:,1]*T).astype(int),0,T-1),np.clip((uv[:,0]*T).astype(int),0,T-1),2]; sk=(sk>.25)&(sk<.62); import neck90; e=neck90.low(dict(F=F[sk],uv=q['uv']),X); E=neck90.dense(X[e]) if e is not None else np.zeros((0,3))
    see&=sk      # hair and beard hang over the neck, they are no garment
    HEADS[name]=dict(name='head',X=X,G=X,F=F[see],uv=q['uv'],own=dict(base=q['tex'][0],nrm=q['tex'][1],mat=q['tex'][2]),T=T,edge=E); return HEADS[name]
def surf(P,step=.004,box=None):
    """points on everything he wears, with the way they face, where their paint is"""
    o=[]
    for k,p in enumerate(P):
        if p['name'] in NOTSURF or p['name'][:4]=='hand' or p['name'].rstrip('LR') in SMALLP: continue
        F=p['F']; 
        if box is not None: c=p['G'][F].mean(1); F=F[((c>box[0])&(c<box[1])).all(1)]
        if not len(F): continue
        sz=np.stack([np.linalg.norm(p['G'][F[:,i]]-p['G'][F[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); q=sz<.12; s=samples(np.c_[p['G'],vn_(p['G'],p['F']),p['uv'],np.full(len(p['G']),k)],F[q],step=step,size=sz[q]); s[:,3:6]=nz(s[:,3:6]); o.append(s)
    return np.vstack(o)
def kinds(S,col,mat):
    """skin or not, and where there is no paint at all (no picture showed that place): there the rest of the part decides"""
    sk=(mat[:,2]>.25)&(mat[:,2]<.62); no=(col.sum(1)<.004)&(mat[:,1]<.03)
    for k in np.unique(S[no,8]): q=S[:,8]==k; g=q&~no; sk[q&no]=(sk[g].mean()>.5) if g.any() else False
    return sk,no
def paintat(P,tex,k,uv,r=0):
    c=np.zeros((len(k),3)); m=np.zeros((len(k),3)); nn=np.zeros((len(k),3))
    for q_ in np.unique(k).astype(int):
        q=k==q_; t=P[q_]['own'] if 'own' in P[q_] else tex; T=t['mat'].shape[0]; i=np.clip((uv[q,1]*T).astype(int),0,T-1); j=np.clip((uv[q,0]*T).astype(int),0,T-1)
        c[q]=vsample(t['base'],uv[q],r) if r else t['base'][i,j]; m[q]=t['mat'][i,j]; nn[q]=vsample(t['nrm'],uv[q],r) if r else t['nrm'][i,j]
    return c,m,nz(nn)
def smooth_(A,deg,x,k,it): 
    for _ in range(it): x=(1-k)*x+k*(A@x)/(deg if x.ndim==1 else deg[:,None])
    return x
def unweb(name,P,log=True):
    """sheets of trouser cloth stretched from leg to leg go, a proper crotch is laid in there afterwards"""
    hd,st=now(name); B0,_=bones(dict(bind=hd['bind'])); c=(B0[IX['Leg0R']]+B0[IX['Leg0L']])/2; out=[]
    for p in P:
        if p['name'] not in('pants','body'): out.append(p); continue
        F=p['F']; G=p['G']; near=(np.linalg.norm((G[F].mean(1)-c)*[1,.8,1],axis=1)<(.42 if name=='tone' else .24))&(G[F].mean(1)[:,1]<c[1]+.03); e=lambda A_:np.stack([np.linalg.norm(A_[F[:,i]]-A_[F[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); e0=e(G); bad=np.zeros(len(F),bool)
        for lb in('body 0','guard 14','signature 24','j 6','l 10','hit 5'):
            Y=go(G,p['W'],posedq(name,lb,dict(bind=hd['bind'],fist=None))[0])[0]; e1=e(Y); bad|=near&(e1>1.9*e0+.010)&(e1>.030)
        # what joins the two legs in the rest place, over open air
        wR=p['W'][:,[IX['Leg0R'],IX['Leg1R']]].sum(1); wL=p['W'][:,[IX['Leg0L'],IX['Leg1L']]].sum(1); d=(wR-wL)[F]; bad|=near&(np.ptp(d,axis=1)>(.80 if name=='tone' else 1.05))
        q=dict(p,F=F[~bad]); _,wi=np.unique(np.round(G,5),axis=0,return_inverse=True); wi=wi.ravel(); l=atlas90.comps(wi[q['F']],wi.max()+1)[wi[q['F'][:,0]]]; k=np.bincount(l); q['F']=q['F'][k[l]>40]; log and print('    crotch: stretched faces gone',int(bad.sum())); out.append(q)
    return out
def inner(name,P,tex,r,log=True):
    """twice: the second time only what the first piece left open"""
    n=len(P); P,_=inner_(name,P,tex,r,log); 
    if len(P)>n: P,_=inner_(name,P,tex,r,log,again=True)
    return P,tex
def inner_(name,P,tex,r,log=True,dens=640.,RIM=.020,again=False):
    t=Tmpl(r); fing=[f+s+j for f in FING for s in'RL' for j in('','PIP','DIP')]; w_=lambda W,*a:W[:,[IX[x] for x in a]].sum(1); W=t.W; k=(w_(W,'HandR','HandL',*fing)<.3)&(w_(W,'Head')<.90)&(w_(W,'ToeR','ToeL','AnkleR','AnkleL')<.35); F0,u=sub(t.F,k)
    # twice as fine
    F1,A1=smoothsub(F0,len(u),[t.G[u],t.W[u],np.ones((len(u),1))]); G0,W0=A1[0]/A1[2],A1[1]/A1[2]; n=len(G0); N0=vn_(G0,F1); Ph=P+[headpart(name)]; headi=len(Ph)-1; S=surf(Ph,.0045); col,mat,tn=paintat(Ph,tex,S[:,8],S[:,6:8],3); skin,blank=kinds(S,col,mat); e=np.unique(np.sort(edges(F1),1),axis=0); A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); deg=np.maximum(1,np.asarray(A.sum(1)).ravel()); leg=w_(W0,'Leg0R','Leg0L','Leg1R','Leg1L','ShinR','ShinL','AnkleR','AnkleL','Pelvis')>.5
    # what lies over every place of the clean body, and how far off it
    def column(B,Nb,src,lo=-.055,hi=.060,k=70,far=.080,S=S):
        q=np.flatnonzero(src)
        if len(q)<8: z_=np.full(len(B),np.nan); return z_,np.full(len(B),np.inf),np.zeros(len(B),int)
        d,i=cKDTree(S[q,:3]).query(B,k=k,distance_upper_bound=far,workers=2); ok=np.isfinite(d); i=q[np.where(ok,i,0)]; v=S[i,:3]-B[:,None]; h=(v*Nb[:,None]).sum(2); lat=np.linalg.norm(v-h[...,None]*Nb[:,None],axis=2); ag=(S[i,3:6]*Nb[:,None]).sum(2); ok&=(lat<.0065+.16*np.abs(h))&(h<hi)&(h>lo)&(ag>.05); c=np.where(ok,lat+.25*np.abs(h),9.); j=c.argmin(1); a=np.arange(len(B)); return np.where(ok.any(1),h[a,j],np.nan),np.where(ok,h,np.inf).min(1),i[a,j]
    hs,hsl,js=column(G0,N0,skin); hc,hcl,jc=column(G0,N0,~skin,hi=.115,k=90,far=.13)
    arm=w_(W0,'Arm0R','Arm0L','Arm1R','Arm1L','Fore0R','Fore0L','Fore1R','Fore1L')>.5; hc[arm&(hc>.045)]=np.nan; hcl[arm&(hcl>.045)]=np.inf
    # cloth that was there before and is gone now, well inside its old edges: it comes back
    lost=np.zeros(n,bool)
    if not again and name in():
        P0=[p for p in body(name)[1]['parts'] if p['name'][:3]!='hem']; S0=surf(P0,.0055); c9,m0,_=paintat(P0,tex,S0[:,8],S0[:,6:8]); k0,_=kinds(S0,c9,m0); up_=lambda c,s: np.isfinite(c)&~(np.nan_to_num(s,nan=-9)>c+.003); c0=column(G0,N0,~k0,hi=.115,k=80,far=.13,S=S0)[0]; s0=column(G0,N0,k0,S=S0)[0]; was=up_(c0,s0); lost=was&~up_(hc,hs)&(w_(W0,'Chest','Thorax','Lumbar','ClavicleR','ClavicleL')>.45); lost&=cKDTree(G0[~was]).query(G0)[0]>.030; l0=compg(A,lost); lost&=np.isin(l0,np.flatnonzero(np.bincount(l0[l0>=0],minlength=1)>=12)) if lost.any() else False
    # skin or cloth? what lies all round a gap decides
    top_=np.fmax(np.where(np.isfinite(hs),hs,-9),np.where(np.isfinite(hc),hc,-9)); any_=top_>-8; isc=np.where(np.isfinite(hc),(hc>=top_-.003)*1.,0.); cl_=np.clip(harmonic(F1,n,any_,np.where(any_,isc,0),G0),0,1); kt=np.flatnonzero(any_); dk_,ik_=cKDTree(G0[kt]).query(G0,k=48,distance_upper_bound=.040,workers=2); o9=np.isfinite(dk_); loc=(isc[kt][np.where(o9,ik_,0)]*o9).sum(1)/np.maximum(1,o9.sum(1)); cl_=np.where(o9.sum(1)>5,np.where(loc>.94,1.,np.minimum(cl_,.79)*np.where(loc<.5,.5,1.)),cl_); nb=np.array(r['bind']['Neck'][0],float); leg=leg|((cl_>np.where((np.linalg.norm(G0-nb,axis=1)>.150)&(w_(W0,'Neck','Head')<.12),.80,.985))&(w_(W0,'Neck','Head')<.5)&~(arm&(skin.sum()>0)&(np.isfinite(hs)|(cl_<.97))))
    leg=leg|lost
    own=~lost&np.where(leg,np.isfinite(hc)|(np.isfinite(hs)&(cl_<.80)),np.isfinite(hs)); ho=np.where(leg&np.isfinite(hc),hc,hs); ho=np.where(own,ho,np.nan)
    # first everything a little under the surface, to see where one looks in
    lowest=np.minimum(hsl,hcl); D0=harmonic(F1,n,own,np.where(own,ho,0),G0); D0=np.where(np.isfinite(lowest),np.minimum(D0,lowest)-.004,np.where(np.isfinite(D0),D0,0)-.002); D0=np.clip(D0,-.07,.05); mn=D0.copy(); np.minimum.at(mn,e[:,0],D0[e[:,1]]); np.minimum.at(mn,e[:,1],D0[e[:,0]]); D0=np.minimum(D0,smooth_(A,deg,mn,.6,3))
    hd,st=now(name); T=8; plain=[np.zeros((T,T,3),np.float32)+.5]*3; j=np.argsort(-W0,1)[:,:4]; w=np.take_along_axis(W0,j,1); me=dict(X=G0+N0*D0[:,None],uv=np.zeros((n,2)),j=j,w=w/w.sum(1,keepdims=True),F=F1,tex=plain); hq_=dict(st[1]); hq_['F']=Ph[headi]['F']; ds=setsof(P,tex)+[hq_]+[me]; f0=sum(len(q['F']) for q in ds[:-1]); cnt=np.zeros(n); ov=np.zeros(n); h1=dict(bind=hd['bind'],fist=None)
    for lb in LAB:
        for (i1,b1,_,_),(i2,b2,_,_) in zip(holes.views(h1,ds[:-1],name,lb,S=460)[0],holes.views(h1,ds,name,lb,S=460)[0]):
            me_=(i2>=f0)&~b2; gap=(i1<0)|b1; [np.add.at(cnt,F1[i2[me_&gap]-f0][:,q],1) for q in range(3)]; [np.add.at(ov,F1[i2[me_&~gap]-f0][:,q],1) for q in range(3)]
    ed=Ph[headi]['edge']; de,je=cKDTree(ed).query(G0) if len(ed) else (np.full(n,9.),np.zeros(n,int)); above=(G0[:,1]>(ed[je][:,1] if len(ed) else 9.)+.003)&(w_(W0,'Head','Neck')>.12)      # that is the head's own place
    ov=smooth_(A,deg,ov,.6,1); need=(cnt>=(4 if not again else 6))&(cnt>(1.5 if not again else .8)*ov)&~above&(leg|(w_(W0,'Thorax','Lumbar')<.55))
    need|=lost; log and lost.any() and print('    cloth that got lost comes back:',int(lost.sum()),'places')
    if need.sum()<4: return P,tex
    no=(ov>2)&(ov>cnt)&(not again); H=(cKDTree(G0[need]).query(G0)[0]<.011)&~(own&(cnt<2))&~(no&~lost)&~above; l=compg(A,H); q=np.bincount(l[l>=0],need[l>=0]*1.)
    q2=np.bincount(l[l>=0],(need&(de>.024))[l>=0]*1.); q=np.where(q2>=4,q,0)      # the slit between head and neck closes when the head is laid on the neck
    H&=np.isin(l,np.flatnonzero(q>=4)); H=cKDTree(G0[H]).query(G0)[0]<.004      # the gap itself, a little more than what is open
    f=cKDTree(G0[~H]).query(G0)[0]-cKDTree(G0[H]).query(G0)[0]; f=smooth_(A,deg,f,.6,4); pf=f+RIM
    if len(ed): pf=np.where(w_(W0,'Head','Neck')>.12,np.minimum(pf,.005-(G0[:,1]-ed[je][:,1])),pf)      # never up into the head's own neck, it moves differently
    # how high it lies: on the skin at its rim, across the gap a smooth sheet, always under the cloth
    kn=own&(f<.004); D=harmonic(F1,n,kn,np.where(kn,ho,0),G0); D=np.where(own,ho,D); D=smooth_(A,deg,D,.55,5); D=D*1.+np.where(f>-RIM*1.2,0,0); lift=.0016-(1-ss(0,.011,pf))*.0060; cap=np.where(leg,np.inf,hcl)-.0080; up=np.where(own,np.maximum(D,np.where(np.isfinite(ho),ho,D)),D)+lift; D=np.minimum(up,cap)
    for _ in range(3): D=np.minimum(D,smooth_(A,deg,D,.5,1)+.0008)
    D=np.where(leg&np.isfinite(hs)&(cKDTree(G0[lost]).query(G0)[0]<.012 if lost.any() else False),np.maximum(D,np.nan_to_num(hs,nan=-9)+.0050),D)
    D=np.where(leg&np.isfinite(hsl)&~lost,np.minimum(D,hsl-.0040),D)      # cloth of this body never lies over skin that is there
    Y=G0+N0*D[:,None]; pc=planecut(dict(F=F1[(pf[F1]>0).any(1)],G=Y,GN=N0,W=W0,_f=f[:,None],_l=leg[:,None]*1.,uv=np.zeros((n,2)),X=Y),np.ones(n,bool),-pf); us=np.unique(pc['F']); 
    if len(us)<4: return P,tex
    rn=-np.ones(len(pc['G']),int); rn[us]=np.arange(len(us)); Fk=rn[pc['F']]; Gk,Wk,fk,lk=pc['G'][us],renorm(pc['W'][us]),pc['_f'][us,0],pc['_l'][us,0]; nk_=len(Gk); lb=atlas90.comps(Fk,nk_); c_=np.bincount(lb[Fk[:,0]]); Fk=Fk[c_[lb[Fk[:,0]]]>5]; Nk=vn_(Gk,Fk)
    # laid out by the way the faces look, so no unfolding is needed
    fa=(nz(np.cross(Gk[Fk[:,1]]-Gk[Fk[:,0]],Gk[Fk[:,2]]-Gk[Fk[:,0]]))+.0); ax=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1.]]); fa=(nz(Nk[Fk].mean(1))@ax.T).argmax(1); X=[];U=[];FF=[];m=0
    for a in range(6):
        q=Fk[fa==a]
        if not len(q): continue
        lb=atlas90.comps(q,nk_)
        for l in np.unique(lb[q[:,0]]): g=q[lb[q[:,0]]==l]; v=np.unique(g); rn=np.zeros(nk_,int); rn[v]=np.arange(len(v)); ab=[k for k in range(3) if k!=a//2]; uv=Gk[v][:,ab]*dens; X.append(v); U.append(uv-uv.min(0)); FF.append(rn[g]+m); m+=len(v)
    o=np.argsort([-x[:,1].max() for x in U]); T=384; pos={}
    while True:
        x=y=4; sh=0; good=True
        for k in o:
            w1,h1_=U[k].max(0)+6
            if x+w1>T-4: x=4; y+=sh; sh=0
            if y+h1_>T-4 or w1>T-8: good=False; break
            pos[k]=(x,y); x+=w1; sh=max(sh,h1_)
        if good: break
        T+=96
    v=np.concatenate(X); uv=np.vstack([U[k]+pos[k] for k in range(len(U))])/T; Fq=np.vstack(FF); Gq,Wq,Nq,fq,lq=Gk[v],Wk[v],Nk[v],fk[v],lk[v]
    # paint: at the rim the skin's own, brought over; across the gap it spreads from there
    yy,xx,tt,bw=texels(uv,Fq,T); fc=Fq[tt]; ev=lambda A_:(A_[fc]*bw[...,None]).sum(1) if A_.ndim>1 else (A_[fc]*bw).sum(1); Yt=ev(Gq); nt=nz(ev(Nq)); ft=ev(fq); lg=ev(lq)>.5; c=np.zeros((len(Yt),3)); m_=np.zeros((len(Yt),3)); nn=nt.copy()
    for sel,src,kind in((~lg,skin,.5),(lg,~skin,0.)):
        if not sel.any(): continue
        src=src&~blank
        if src.sum()<200: src=~src&~blank
        q=np.flatnonzero(src); lo,hi=Yt[sel].min(0)-.05,Yt[sel].max(0)+.05; fine=surf([p if 1 else p for p in Ph],.0016,(lo,hi)) if False else S; tq=cKDTree(S[q,:3]); d,i=tq.query(Yt[sel],k=28,workers=2); ag=(S[q][i][...,3:6]*nt[sel][:,None]).sum(2); w=1/(d+.006)**2*(ag>-.1)+1e-9; w/=w.sum(1,keepdims=True); c[sel]=(col[q][i]*w[...,None]).sum(1); m_[sel]=np.c_[(np.clip(mat[q][i][...,0],.5,1)*w).sum(1),(mat[q][i][...,1]*w).sum(1),np.full(sel.sum(),kind)]; near=np.exp(-np.maximum(0,ft[sel]+.004)/.016)*(1-ss(.006,.016,d[:,0])); ns=nz((tn[q][i]*w[...,None]).sum(1)); nn[sel]=nz(nt[sel]*(1-near)[:,None]+ns*near[:,None])
    im={k:np.zeros((T,T,3),np.float32) for k in('base','nrm','mat')}
    # texel for texel where the real skin lies just under it
    B=(Yt.min(0)-.02,Yt.max(0)+.02); rim=np.flatnonzero(ft<.008)
    if len(rim):
        tx=[]; rt_=cKDTree(Yt[rim][::3])
        for k,p in enumerate(Ph):
            if p['name'] in NOTSURF or p['name'][:4]=='hand' or p['name'].rstrip('LR') in SMALLP: continue
            Fp=p['F']; cc=p['G'][Fp].mean(1); ok=((cc>B[0]-.02)&(cc<B[1]+.02)).all(1); Fp,cc=Fp[ok],cc[ok]; ok=rt_.query(cc,distance_upper_bound=.028)[0]<.03; Fp=Fp[ok]
            if not len(Fp): continue
            Tp=(p['own']['mat'] if 'own' in p else tex['mat']).shape[0]; y2,x2,t2,b2=texels(p['uv'],Fp,Tp); g=Fp[t2]; src=p['own'] if 'own' in p else tex; tx.append(np.c_[(p['G'][g]*b2[...,None]).sum(1),(vn_(p['G'],p['F'])[g]*b2[...,None]).sum(1),src['base'][y2,x2],src['nrm'][y2,x2],src['mat'][y2,x2]].astype(np.float32))
        tx=np.vstack(tx); tx=tx[~((tx[:,6:9].sum(1)<.004)&(tx[:,13]<.03))]; sk=(tx[:,14]>.25)&(tx[:,14]<.62)
        for sel,src in((~lg[rim],sk),(lg[rim],~sk)):
            if not sel.any() or src.sum()<50: continue
            Q=tx[src]; k=rim[sel]; d,i=cKDTree(Q[:,:3]).query(Yt[k]-nt[k]*.0012,k=4,workers=2); ag=(Q[i][...,3:6]*nt[k][:,None]).sum(2); w=1/(d+.0004)**2*(ag>.2)+1e-9; tr_=(1-ss(-.006,.007,ft[k]))*(1-ss(.006,.012,d[:,0]))*(ag.max(1)>.2); w/=w.sum(1,keepdims=True); V=(Q[i]*w[...,None]).sum(1); g=tr_[:,None]; c[k]=c[k]*(1-g)+V[:,6:9]*g; nn[k]=nz(nn[k]*(1-g)+nz(V[:,9:12])*g); m_[k,:2]=m_[k,:2]*(1-g)+V[:,12:14]*g
    im['base'][yy,xx]=c; im['nrm'][yy,xx]=nn; im['mat'][yy,xx]=m_; mk=np.zeros((T,T),np.uint8); mk[yy,xx]=1; d_,l_=cv2.distanceTransformWithLabels((mk==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l_.max()+1,np.int64); ii_=np.flatnonzero(mk.ravel()); lut[l_.ravel()[ii_]]=ii_; j=lut[l_]
    for q in im: im[q]=im[q].reshape(-1,3)[j].reshape(T,T,3)
    log and print('    inner body: open',int(need.sum()),'places, faces',len(Fq),'paint',T,'by part',[(SLOT[a],int(c)) for a,c in sorted(enumerate(np.bincount(W0[need].argmax(1),minlength=len(SLOT))),key=lambda q:-q[1])[:8] if c])
    return P+[dict(name='inner2' if again else 'inner',X=Gq,G=Gq,GN=Nq,F=Fq,W=Wq,uv=uv,own=im,T=T)],tex
if __name__=='__main__':
    import collars as C_
    from necks import ring_
    import time
    allr=[]
    for n in sys.argv[1:]:
        k,d,r=body(n); tex={q:np.asarray(v,np.float32) if q!='have' else v for q,v in d['tex'].items()}; hd,st=load('/home/claude/w88',n); HD[n]=(hd,st); P,_=C_.edges_(n,d['parts'],tex,r); P,_=pits(n,P,tex,r); P,_=C_.follow(n,P,tex,r); t0=time.time(); P2,_=inner(n,P,tex,r); print('took',round(time.time()-t0,1)); rows=[]
        for Q in(P,P2): rows.append(np.hstack(ring_(n,dict(bind=hd['bind']),setsof(Q,tex)+[st[1]],'Neck',S=520,dist=.42,dy=-.02,yaws=(60,0,-60,170),ups=(.35,.3,.35,.35))))
        allr+=rows
    cv2.imwrite('/tmp/m90/f.jpg',np.vstack(allr),[cv2.IMWRITE_JPEG_QUALITY,90])
