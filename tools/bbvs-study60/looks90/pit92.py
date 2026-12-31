# pit92.py : the hollow under the arm, third version. everything is decided on the body itself (its arms lifted), not on a flat strip, so sleeves and shoulder blades of any width work.
# the new piece lies ON the garment, its rim sinks into it and carries the garment's own paint and relief there: no edge shows
from pit90 import *
from t_head import smoothsub
UN=[]; RIM=.028; CUT=.012; DBG=None
def jersey(U,col):
    """football mesh: fine weave with rows of small holes, over the colour of the cloth around"""
    s=.0158; v=U[:,1]/s; k=np.floor(v); u=U[:,0]/s+.5*np.mod(k,2); j=np.floor(u); h=lambda q:np.modf(np.abs(np.sin(j*127.1+k*311.7+q*74.7)*43758.5453))[0]; d=np.hypot(u-j-.5-(h(1)-.5)*.34,v-k-.5-(h(2)-.5)*.34)*s; hole=np.exp(-(d/.00125)**2)*(.25+.55*h(3)); w=.045*np.sin(U[:,0]*2*np.pi/.0021)*np.sin(U[:,1]*2*np.pi/.0021)+.06*(fnoise(U,.0042,41)-.5)*2; return col*(1+w-hole)[:,None]
def compg(A,mask):
    from scipy.sparse.csgraph import connected_components as cc
    i=np.flatnonzero(mask); l=-np.ones(len(mask),int)
    if len(i): l[i]=cc(A[i][:,i],directed=False)[1]
    return l
class Zone:
    """the clean body round one hollow, twice finer. first n1 corners are those of the coarser mesh that is given out"""
    def __init__(z,t,s,reach=.47,down=.30):
        P,Q,sp_,sq=t.fr; z.t=t; z.s=s; z.sg=SIDE(s); z.a=a=t.area(s,half=.14,torso=.20); z.c=t.Y[a['c']]; z.cX=t.X[a['c']]; sh=sp_[IX['Arm0'+s]]; el=sp_[IX['Fore0'+s]]; z.ax=nz(el-sh); z.sh=sh; z.L=np.linalg.norm(el-sh); g=graph(t.Y,t.F); d=dijkstra(g,indices=a['c'],limit=reach*1.6); ar=(t.Y-sh)@z.ax
        k=(d<reach*1.25)&(ar<z.L*1.42)&(z.sg*t.Y[:,0]>.012)&(t.W[:,[IX['Neck'],IX['Head']]].sum(1)<.45)&(t.Y[:,1]>z.c[1]-down-.05); F,u=sub(t.F,k); l=atlas90.comps(F,len(u)); F,u2=sub(F,l==l[np.flatnonzero(u==a['c'])[0]]); u=u[u2]; z.u=u
        A0=[t.Y[u],t.X[u],t.W[u],np.ones((len(u),1))]; z.F1,A1=smoothsub(F,len(u),A0); z.n1=len(A1[0]); z.F,A2=smoothsub(z.F1,z.n1,A1); o=A2[3]; z.Y,z.X,z.W=A2[0]/o,A2[1]/o,A2[2]/o; z.n=len(z.Y); z.N=vn_(z.Y,z.F); z.NX=vn_(z.X,z.F); e=np.unique(np.sort(edges(z.F),1),axis=0); l_=np.linalg.norm(z.Y[e[:,0]]-z.Y[e[:,1]],axis=1); z.E=e; z.A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(z.n,z.n)).tocsr(); z.ar=(z.Y-sh)@z.ax; z.tree=cKDTree(z.Y); z.dc=np.linalg.norm(z.Y-z.c,axis=1)
        b=np.unique(edges(z.F),axis=0) if False else None; q=np.sort(edges(z.F),1); uq,ct=np.unique(q,axis=0,return_counts=True); z.rimv=np.zeros(z.n,bool); z.rimv[uq[ct==1].ravel()]=True; z.db,_=cKDTree(z.Y[z.rimv]).query(z.Y); z.area=np.zeros(z.n); ta=area3(z.Y,z.F); [np.add.at(z.area,z.F[:,i],ta/3) for i in range(3)]
        # everything a garment may lie on: this zone, and the rest of the body
        rest=np.ones(len(t.X),bool); rest[u]=False; ri=np.flatnonzero(rest); z.cX_=np.vstack([z.X,t.X[ri]]); z.cN_=np.vstack([z.NX,t.NX[ri]]); z.cY_=np.vstack([z.Y,t.Y[ri]]); z.cW_=np.vstack([z.W,t.W[ri]]); z.full=cKDTree(z.cX_); z.cA_=z.cW_[:,[IX[n+q] for n in('Arm0','Arm1','Fore0','Fore1') for q in'RL']].sum(1)+z.cW_[:,[IX[f+q+j] for f in FING for q in'RL' for j in('','PIP','DIP')]+[IX['HandR'],IX['HandL']]].sum(1); z.ti=np.flatnonzero(z.cA_<.62); z.tors=cKDTree(z.cX_[z.ti])
    def mine(z,X): return X[:,0]*z.sg>0
    def onto(z,Xo,No,k=24,torso=False):
        """for points of a garment: the place on the body they lie on (arms lifted), how far off, how well it fits, and how the body moves there"""
        d,i=(z.tors if torso else z.full).query(Xo,k=k,workers=2); i=z.ti[i] if torso else i; Nt=z.cN_[i]; v=Xo[:,None]-z.cX_[i]; h=(v*Nt).sum(2); side=np.linalg.norm(v-h[...,None]*Nt,axis=2); ag=(No[:,None]*Nt).sum(2); c=side+.40*np.abs(h)+.035*np.clip(.40-ag,0,2); j=np.argsort(c,1)[:,:5]; ta=lambda A_:np.take_along_axis(A_,j,1); cj=ta(c); I=ta(i); far=np.linalg.norm(z.cY_[I]-z.cY_[I[:,:1]],axis=2)>.05; w=1/(ta(side)+.003)**2*np.exp(-np.maximum(0,cj-cj[:,:1])/.005)*(~far)+1e-12; w/=w.sum(1,keepdims=True); sm=lambda A_:(A_*w[...,None]).sum(1); return sm(z.cY_[I]),(ta(h)*w).sum(1),(ta(ag)*w).sum(1),ta(side)[:,0],sm(z.cW_[I]),(w*(I<z.n)).sum(1)
    def covered(z,Y,F,reach=.17,S=.004,need=.5):
        if not hasattr(z,'dirs'): z.dirs=nz(np.array([(a,b,c) for a in(-1,0,1) for b in(-1,0,1) for c in(-1,0,1) if (a,b,c)!=(0,0,0)],float)); z.nd=z.N@z.dirs.T
        num=np.zeros(z.n); den=np.zeros(z.n); lo=z.Y.min(0)-.12; hi=z.Y.max(0)+.12; F=F[((Y[F]>lo)&(Y[F]<hi)).all((1,2))]
        if len(F)<3: return np.zeros(z.n,bool)
        for k,d in enumerate(z.dirs):
            w=np.maximum(0,z.nd[:,k]-.45); m=w>0
            if not m.any(): continue
            x=nz(np.cross([0,1.,.013],d)); y=np.cross(d,x); c=(lo+hi)/2; q=lambda P:np.column_stack([((P-c)@x)/S+190,((P-c)@y)/S+190,(P-c)@d]); zb,_=raster(q(Y),F,380,380); p=q(z.Y[m]); i=np.clip(p[:,1].astype(int),0,379); j=np.clip(p[:,0].astype(int),0,379); dz=zb[i,j]-p[:,2]; hit=(dz>-.055)&(dz<reach); far=dz>=reach; num[m]+=w[m]*hit; den[m]+=w[m]*(~far)
        return num>need*np.maximum(1e-9,den)
    def near(z,mask,out=9.):
        """distance of every corner of the zone to a set of corners"""
        return z.tree.__class__(z.Y[mask]).query(z.Y)[0] if mask.any() else np.full(z.n,out)
    def field(z,h,grow=.010,it=5):
        l=compg(z.A,~h)      # no islands: what the hole goes all round belongs to it
        for q in range(l.max()+1):
            if not (z.rimv&(l==q)).any(): h=h|(l==q)
        if grow: h=z.near(h)<grow
        f=z.near(~h)-z.near(h); deg=np.asarray(z.A.sum(1)).ravel()
        for _ in range(it): f=.4*f+.6*(z.A@f)/deg
        return f
    def at(z,v,Yq,k=4):
        d,i=z.tree.query(Yq,k=k); w=1/(d+.002)**2; w/=w.sum(1,keepdims=True); return (v[i]*w.reshape(w.shape+(1,)*(v.ndim-1))).sum(1),d[:,0]
    def spread(z,known,val,power=1):
        l=np.linalg.norm(z.Y[z.E[:,0]]-z.Y[z.E[:,1]],axis=1)+1e-4; w=1/l; e=z.E; n=z.n; L=sp.coo_matrix((np.r_[-w,-w,w,w],(np.r_[e[:,0],e[:,1],e[:,0],e[:,1]],np.r_[e[:,1],e[:,0],e[:,0],e[:,1]])),shape=(n,n)).tocsr()
        if power==2: L=L@sp.diags(1/np.maximum(1e-9,L.diagonal()))@L
        o=np.array(val,float).copy(); fr_=~known
        if fr_.any(): o[fr_]=sl.spsolve((L[fr_][:,fr_]+sp.eye(fr_.sum())*1e-9).tocsc(),-(L[fr_][:,known]@o[known])).reshape(o[fr_].shape)
        return o
def samples(A,F,step=.005,size=None):
    """points spread over triangles: values of A there. size: longest edge of each triangle"""
    out=[]; k=np.clip(np.ceil(size/step).astype(int),1,16)
    for q in np.unique(k):
        f=F[k==q]; i,j=np.meshgrid(np.arange(q+1),np.arange(q+1)); m=(i+j)<=q; b=np.stack([i[m],j[m],q-i[m]-j[m]],1)/q if q>1 else np.full((1,3),1/3); out.append((A[f][:,None]*b[None,:,:,None]).sum(2).reshape(-1,A.shape[1]))
    return np.vstack(out) if out else np.zeros((0,A.shape[1]))
def renorm(W,k=4):
    i=np.argsort(-W,1)[:,k:]; W=W.copy(); np.put_along_axis(W,i,0,1); return W/W.sum(1,keepdims=True)
def pit(p,s,t,r,tex,vis,cover=None,kind='cloth',dens=780.,exemplar=None,log=True,hemp=None,fold=1.,skinny=False,limit=None,ends=None,ring=None,under=None,allXF=None,vth=.38,coll=None,force=None,rim=0.):
    tight=kind=='skin' or limit is not None      # skin and sleeveless tops lie on the body, shirts hang loose round it
    if not hasattr(t,'Z'): t.Z={}
    z=t.Z.setdefault(s,None) or Zone(t,s); t.Z[s]=z; gu=r['g']; z.bare=getattr(t,'bare',False); No=vn_(p['X'],p['F']); near=(np.linalg.norm(p['X']-z.cX,axis=1)*gu<.56)&z.mine(p['X']); ix=np.flatnonzero(near); n=len(near); foot=np.full((n,3),9.); H=np.zeros(n); fit=np.zeros(n,bool); inz=np.zeros(n); Wt=np.zeros((n,p['W'].shape[1])); y_,h_,ag,sd,w_,iz=z.onto(p['X'][ix],No[ix],torso=limit is not None and ring is None); foot[ix]=y_; H[ix]=h_*gu; inz[ix]=iz; Wt[ix]=w_; fit[ix]=((ag>(.55 if kind=='skin' else .40))&(sd*gu<.024)&(np.abs(h_)*gu<.095)) if tight else ((ag>.20)&(sd*gu<.050)&(h_*gu<.150)&(h_*gu>-.06)); vz=fit&(vis>vth)&(inz>.5); F=p['F']; T=tex['base'].shape[0]
    e_=lambda A_:np.stack([np.linalg.norm(A_[F[:,i]]-A_[F[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); ex=e_(p['X'])*gu; fn=near[F].all(1); eu=np.where(fn,e_(foot),0)
    # round the hollow every garment moves as the clean body does
    be=np.zeros(n); be[ix]=1-ss(.30,.43,np.linalg.norm(p['X'][ix]-z.cX,axis=1)*gu)
    if not tight:      # loose cloth: neighbours move together
        _,wi_=np.unique(np.round(p['X'],5),axis=0,return_inverse=True); wi_=wi_.ravel(); nw=wi_.max()+1; e0_=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); e0_=e0_[near[e0_].all(1)]; e0_=e0_[np.linalg.norm(foot[e0_[:,0]]-foot[e0_[:,1]],axis=1)<.045]; a0,b0=wi_[e0_[:,0]],wi_[e0_[:,1]]; Aw=sp.coo_matrix((np.ones(2*len(a0)),(np.r_[a0,b0],np.r_[b0,a0])),shape=(nw,nw)).tocsr(); Aw.data[:]=1; dw=np.maximum(1,np.asarray(Aw.sum(1)).ravel()); Ww=np.zeros((nw,Wt.shape[1])); cw=np.zeros(nw); np.add.at(Ww,wi_[ix],Wt[ix]); np.add.at(cw,wi_[ix],1); Ww/=np.maximum(1,cw)[:,None]; has=np.asarray(Aw.sum(1)).ravel()>0
        for _ in range(10): Ww=np.where(has[:,None],.45*Ww+.55*(Aw@Ww)/dw[:,None],Ww)
        Wt[ix]=Ww[wi_[ix]]
    W=renorm(p['W']*(1-be)[:,None]+Wt*be[:,None]); G=p['G'].copy(); m=be>0; G[m]=r['togame'](p['X'][m],W[m]); p=dict(p,W=W,G=G); Yn,bn=go(G,W,t.dq); ey=e_(Yn); foot0=foot.copy()
    web=fn&((eu>.030+2.*ex)|(ey>.034+1.7*ex)) if tight else fn&((ey>.042+2.3*ex)|((eu>.05+2.6*ex)&(ey>1.6*ex+.01))); br=web&(ey>1.45*ex+.008)&(((eu>.055)&(eu>1.8*ex))|(ey>.075)); vz=vz if tight else (vis>vth)&near; okf=fn&~web&(vz[F].min(1)); sz=np.where(fn,np.maximum(ex,eu),0)
    Hq=np.full(z.n,np.nan)
    if limit is not None and ring is None:      # a top close to the body: where the line straight out of the body meets it
        Fg=F[fn&~web]; gs_=samples(np.c_[Yn,vn_(Yn,F)],Fg,step=.004,size=ey[fn&~web]); tg_=cKDTree(gs_[:,:3]); dg_,ig_=tg_.query(z.Y,k=110,distance_upper_bound=.085,workers=2); okg=np.isfinite(dg_); ig_=np.where(okg,ig_,0); vg=gs_[ig_,:3]-z.Y[:,None]; hg=(vg*z.N[:,None]).sum(2); lg=np.linalg.norm(vg-hg[...,None]*z.N[:,None],axis=2); ang=(gs_[ig_,3:6]*z.N[:,None]).sum(2); okg&=(lg<.0055+.05*np.abs(hg))&(hg>-.035)&(hg<.075)&(ang>.15); m1=okg.any(1); Hq[m1]=[np.median(h_[k_]) if np.ptp(h_[k_])<.02 else np.max(h_[k_]) for h_,k_ in zip(hg[m1],okg[m1])]
    if tight: gs=samples(foot,F[okf],size=sz[okf]); good=(cKDTree(gs).query(z.Y)[0]<.0085)|(np.isfinite(Hq)&(z.dc>.13))
    else:      # a loose garment: where it lies on the body, and where it hides the body looked at from outside
        feet=lambda Yf,Ff,sz_:(lambda g0:~(z.near(~(z.near(g0)<.014))<.014)|g0)(cKDTree(samples(Yf,Ff,size=sz_)).query(z.Y)[0]<.0095); good=z.covered(Yn,F[okf])|feet(foot,F[okf],sz[okf])
    core=z.near(~good)>.010; good=z.near(core)<.012
    lim=z.L*1.2 if hemp is None and limit is None else 9.; inR=(z.ar<lim)&(z.Y[:,1]>z.c[1]-.215)&(z.db>.034); beyond=None
    if hemp is not None: beyond=(z.Y-hemp[0])@hemp[1]; inR&=beyond<.004      # the sleeve ends at its hem
    if limit is not None: beyond=-limit; inR=(z.Y[:,1]>z.c[1]-.215)&(z.db>.034)&(beyond<.004); al_=samples(foot,F[fn&~web],size=sz[fn&~web]); inR&=(cKDTree(al_).query(z.Y)[0]<.012)|(z.dc<.17)|((limit>-.004)&(limit<.05)&(z.dc<.28))
    nk=np.full(z.n,9.) if coll is None else collar_(z,coll); inR&=nk>.002; inR&=(z.only if hasattr(z,'only') else True); nearR=(z.near(inR)<.012)&(z.dc<(.42 if tight else .33))&(nk>.002); seen=visible(allXF[0],allXF[1],z.X+z.NX*.05/gu,z.NX)>.62 if allXF is not None and not tight else np.zeros(z.n,bool); seen=z.near(~seen)>.012; h=~good&inR&~seen; h=h if force is None else force; l=compg(z.A,h); 
    if l.max()<0: return p,None
    big=int(np.argmax([((l==q)&(z.dc<.09)).sum()*1e4+(l==q).sum() for q in range(l.max()+1)])); hole=l==big; allp=samples(foot,F[fn&~web],size=sz[fn&~web]); wasc=cKDTree(allp).query(z.Y)[0]<.012; wv=np.zeros(n,bool); wv[F[web].ravel()]=True; bv=np.zeros(n,bool); bv[F[br].ravel()]=True; was0=np.zeros(z.n,bool) if tight else z.covered(Yn,F[fn],need=.6); wasc|=(cKDTree(foot[wv]).query(z.Y)[0]<.014) if wv.any() else False
    if kind=='skin' or skinny: wasc[:]=True
    foot_f=lambda v:np.where(inz>.5,z.at(v,foot)[0],-.2); Dg=None
    if not tight:
        Fg=F[fn&~web]; Sg=np.c_[Yn,No*0+vn_(Yn,F)]; szg=ey[fn&~web]; gs_=samples(Sg,Fg,step=.006,size=szg); tg_=cKDTree(gs_[:,:3]); dg_,ig_=tg_.query(z.Y,k=90,distance_upper_bound=.19); okg=np.isfinite(dg_); ig_=np.where(okg,ig_,0); vg=gs_[ig_,:3]-z.Y[:,None]; hg=(vg*z.N[:,None]).sum(2); lg=np.linalg.norm(vg-hg[...,None]*z.N[:,None],axis=2); ang=(gs_[ig_,3:]*z.N[:,None]).sum(2); okg&=(lg<.010+.06*np.abs(hg))&(hg>-.055)&(hg<.16)&(ang>.10)
        # farther cloth needs a wider look: along the normal in steps
        Hr=np.full(z.n,np.nan); m1=okg.sum(1)>0; Hr[m1]=[np.median(h_[k_]) if (np.ptp(h_[k_])<.03) else np.max(h_[k_]) for h_,k_ in zip(hg[m1],okg[m1])]
        for st in np.arange(.03,.15,.015):
            u_=np.isnan(Hr); 
            if not u_.any(): break
            d_,i_=tg_.query(z.Y[u_]+z.N[u_]*st,k=1); hit=d_<.009; q_=np.flatnonzero(u_)[hit]; Hr[q_]=((gs_[i_[hit],:3]-z.Y[q_])*z.N[q_]).sum(1)
    fa=fn&~web; fv=np.zeros(n,bool); fv[F[fa].ravel()]=True; fv&=(inz>.5)&(np.abs(H)<.14); tv=cKDTree(foot[fv]); dv_,jv=tv.query(z.Y,k=min(8,int(fv.sum()))); wv2=np.exp(-(dv_/.008)**2)+1e-9; Hl=(H[fv][jv]*wv2).sum(1)/wv2.sum(1); Hm=np.where(dv_<.010,H[fv][jv],-9).max(1); hasv=dv_[:,0]<.010
    def heights(f):
        k_=vz&fit&(foot_f(f)<-.001)
        if not tight:
            kn=(f<-.003)&np.isfinite(Hr)&(f>-.10); D=z.spread(kn,np.where(kn,Hr,0)); D2=z.spread(kn,np.where(kn,Hr,0),2); a_,b_=np.percentile(Hr[kn],[2,98]); D=np.clip(.55*D+.45*np.clip(D2,a_-.01,b_+.01),a_-.006,b_+.006); deg=np.asarray(z.A.sum(1)).ravel(); w0=1-ss(-.012,.004,f)
            for q in range(6): Ds=.45*D+.55*(z.A@D)/deg; D=np.where(kn,Ds*(1-w0)+Hr*w0*.5+Ds*w0*.5,Ds)
            return D,kn,k_
        Hs,dn=knn(foot[k_],H[k_],z.Y,8,.014); kn=(f<-.003)&(dn<.020); D=z.spread(kn,np.where(kn,Hs,0)); D2=z.spread(kn,np.where(kn,Hs,0),2); a_,b_=np.percentile(Hs[kn],[3,97]); D=np.clip(.6*D+.4*np.clip(D2,a_-.006,b_+.006),a_-.004,b_+.004); dk,jk=cKDTree(foot[k_]).query(z.Y,k=min(10,int(k_.sum()))); Ht=np.where(dk<.011,H[k_][jk],-9).max(1); rw=(1-ss(-.018,-.003,f))*hasv; lo_=1-ss(-.024,-.015,f); D=D*(1-rw)+rw*(np.where(Hm>-1,Hm,Hl)*(1-lo_)+Hl*lo_); deg=np.asarray(z.A.sum(1)).ravel()
        for _ in range(4): D=.45*D+.55*(z.A@D)/deg
        return D,kn,k_
    def heights2(f):
        D,kn,k_=heights(f)
        if limit is not None:
            w=(1-ss(-.012,.003,f))*np.isfinite(Hq); D=D*(1-w)+np.where(np.isfinite(Hq),Hq,0)*w; deg=np.asarray(z.A.sum(1)).ravel()
            for q in range(3): D=.5*D+.5*(z.A@D)/deg
        return D,kn,k_
    prot=(bandside(coll,p['G'])<.014)*1. if coll is not None and kind=='skin' else np.zeros(n); prot=np.maximum(prot,z.top(p['X'])*1.) if hasattr(z,'top') and kind=='skin' else prot; limv=None
    limv=np.full(n,.5)
    if limit is not None and ring is None: limv,dv0=z.at(limit,Yn); limv=np.where(near&(dv0<.075)&(p['X'][:,0]*z.sg>.02),limv,.5)
    for it in range(6):
        f=z.field(hole); D,kn,k_=heights2(f)
        if coll is not None: nk=collar_(z,coll,D); f=np.minimum(f,nk-(.022 if kind=='skin' else .034)); D,kn,k_=heights2(f)
        if tight: fu=foot_f(f); Du=np.where(inz>.5,z.at(D,foot)[0],-1); v_=np.where(inz>.5,fu+CUT,-.2); bad=(inz>.5)&(fu>-.019)&(~fit|(H>Du+.006)|(H<Du-.030))
        else: ts=cKDTree(z.Y+z.N*D[:,None]); d_,i_=ts.query(Yn,k=4); w_=1/(d_+.002)**2; w_/=w_.sum(1,keepdims=True); fu=np.where(near&(d_[:,0]<.05),(f[i_]*w_).sum(1),-.2); v_=np.where(fu>-.19,fu+CUT,-.2); bad=(fu>-.019)&(d_[:,0]>.016); foot=np.where((near&(d_[:,0]<.05))[:,None],(z.Y[i_]*w_[...,None]).sum(1),9.); inz=np.where(near&(d_[:,0]<.05),1.,0.)
        v_=np.where(bad,np.maximum(v_,.006),v_); v_=v_ if limit is None else np.maximum(np.where((inz>.5)&(z.at(z.dc,foot)[0]<.40),np.maximum(v_,-z.at(limit,foot)[0]),v_),np.where(z.dc[z.tree.query(Yn)[1]]>.13,-limv,-.2)); v_=np.where(prot>.5,-.2,v_); extra=dict(_Y=foot,_i=inz[:,None],_p=prot[:,None]); brk=(br if coll is None or kind!='skin' else br&(foot_f(np.minimum(.1,nk))[F].max(1)>.02)) if tight else br&((fu[F].max(1)>-.025)|(f[ts.query(Yn[F].mean(1))[1]]>-.025)); brk=brk&(prot[F].max(1)<.5); cutp=planecut(dict(p,F=F[~brk],**extra),np.ones(n,bool),v_)
        for _ in range(2):      # crumbs that lost their garment go too
            _,wi=np.unique(np.round(cutp['X'],5),axis=0,return_inverse=True); wi=wi.ravel(); wl=atlas90.comps(wi[cutp['F']],wi.max()+1); fl=wl[wi[cutp['F'][:,0]]]; cnt=np.bincount(fl); nearc=np.linalg.norm(cutp['X'][cutp['F']].mean(1)-z.cX,axis=1)*gu<.45; crumb=(cnt[fl]<170)&nearc&(cnt.max()>800)&(cutp['_p'][cutp['F']].max((1,2))<.5)
            if crumb.any(): F2=cutp['F'][~crumb]; us=np.unique(F2); nn_=len(cutp['G']); rn=-np.ones(nn_,int); rn[us]=np.arange(len(us)); cutp={q:(x[us] if isinstance(x,np.ndarray) and q!='F' and len(x)==nn_ else x) for q,x in cutp.items()}; cutp['F']=rn[F2]
        yv=go(cutp['G'],cutp['W'],t.dq)[0]; tp=z.Y+z.N*D[:,None]; dq_,iq=cKDTree(tp).query(yv,k=1); dv=yv-tp[iq]; hv_=(dv*z.N[iq]).sum(1); lat=np.linalg.norm(dv-hv_[:,None]*z.N[iq],axis=1); fl_=(cutp['_p'][:,0]<.5)&(f[iq]>-.009)&(lat<.013)&(hv_>-.004)&(hv_<.10)&(np.linalg.norm(yv-z.c,axis=1)<.5); scr=int(fl_.sum()); cutp=planecut(cutp,np.ones(len(fl_),bool),np.where(fl_,.5,-.5)) if scr else cutp
        if scr:
            _,wi=np.unique(np.round(cutp['X'],5),axis=0,return_inverse=True); wi=wi.ravel(); wl=atlas90.comps(wi[cutp['F']],wi.max()+1); fl=wl[wi[cutp['F'][:,0]]]; cnt=np.bincount(fl); nearc=np.linalg.norm(cutp['X'][cutp['F']].mean(1)-z.cX,axis=1)*gu<.45; crumb=(cnt[fl]<170)&nearc&(cnt.max()>800)&(cutp['_p'][cutp['F']].max((1,2))<.5); F2=cutp['F'][~crumb]; us=np.unique(F2); nn_=len(cutp['G']); rn=-np.ones(nn_,int); rn[us]=np.arange(len(us)); cutp={q:(x[us] if isinstance(x,np.ndarray) and q!='F' and len(x)==nn_ else x) for q,x in cutp.items()}; cutp['F']=rn[F2]
        Fc=cutp['F']; nz_=(np.abs(cutp['_Y'][Fc])<5).all((1,2)); Fc=Fc[nz_]; sl_=np.stack([np.linalg.norm(cutp['_Y'][Fc[:,i]]-cutp['_Y'][Fc[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); q=sl_<.09; cov=cKDTree(samples(cutp['_Y'],Fc[q],size=sl_[q])).query(z.Y)[0]<.0095; cov=cov if kind=='skin' else (cov if tight else True)&z.covered(go(cutp['G'],cutp['W'],t.dq)[0],cutp['F'],need=.6); wasq=wasc if limit is None else wasc|((limit>.002)&(limit<.05)&(z.dc<.28)); need=wasq&~cov&(f<-RIM+.007)&nearR&(~seen|was0)&((beyond<.004) if beyond is not None else z.ar<z.L*1.3); need=need&~(np.isfinite(Hq)&(f<-.014)); need=need if cover is None else need&~cover_deep(z,cover,t)[1]; ar_=z.area[need].sum()
        if DBG is not None: DBG.append((s,it,z,good,f.copy(),cov,need,wasc))
        if ar_<.2e-4 or it==5: break
        hole=hole|(need&inR)
        if not tight: lh=compg(z.A,hole); ho=lh>=0; mh=np.full(lh.max()+1,9.); np.minimum.at(mh,lh[ho],z.dc[ho]); yh=np.bincount(lh[ho],z.Y[ho,1])/np.maximum(1,np.bincount(lh[ho])); hole=ho&((mh<.13)|(yh<z.c[1]+.07))[np.maximum(lh,0)]      # nothing on top of the shoulder

    wide=None
    if ar_>=.2e-4: wide=z.field(need,.014,3)
    pf=f+RIM if wide is None else np.maximum(f+RIM,wide+.004); cy=0.; Dr=D; D=D+.0016-(1-ss(0,.013,pf))*.0062; deep=np.zeros(z.n,bool)
    if rim>RIM: pf=np.maximum(pf,f+rim); D=D-.0062*(1-ss(-.028,-.015,f))-.0010-np.clip(-.028-f,0,.05)*.12      # a wide margin that lies well under the old cloth
    if cover is not None: Hk,deep=cover_deep(z,cover,t); D=np.where(np.isfinite(Hk),np.minimum(D,Hk-.007),D)
    if beyond is not None: pf=np.minimum(pf,(.006 if limit is None else .0)-beyond)
    pf=np.minimum(pf,nk+.001)
    if kind=='cloth' and not skinny:
        e0=(cKDTree(allp).query(z.Y)[0]<.0065)|((cKDTree(foot[wv]).query(z.Y)[0]<.014) if wv.any() else False)|(z.dc<.16)|((z.dc<.22)&(z.Y[:,1]<z.c[1])); e0=e0 if limit is None else e0|((limit>-.004)&(limit<.05)&(z.dc<.30)&(z.near(z.dc<.16)<.12)); lq=compg(z.A,~e0); e0=e0|((lq>=0)&~np.isin(lq,np.unique(lq[z.rimv&(lq>=0)]))); en=z.near(~e0)-z.near(e0); deg=np.asarray(z.A.sum(1)).ravel()
        for _ in range(3): en=.4*en+.6*(z.A@en)/deg
        pf=np.minimum(pf,en)
        if limit is not None: D=np.minimum(D,Dr+.0016-(1-ss(0,.013,np.minimum(en,nk+.001)))*.0062)      # a rim that ends on the old cloth sinks into it, whatever ends it
    if under is not None:
        uy=go(under['G'],under['W'],t.dq)[0]; Fu=under['F'][(np.linalg.norm(uy[under['F']].mean(1)-z.c,axis=1)<.45)]; su=np.stack([np.linalg.norm(uy[Fu[:,i]]-uy[Fu[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); Fu,su=Fu[su<.07],su[su<.07]
        if len(Fu)>50: us_=samples(uy,Fu,step=.004,size=su); d2,j2=cKDTree(us_).query(z.Y,k=70,distance_upper_bound=.075); o2=np.isfinite(d2); v2=us_[np.where(o2,j2,0)]-z.Y[:,None]; h2=(v2*z.N[:,None]).sum(2); l2=np.linalg.norm(v2-h2[...,None]*z.N[:,None],axis=2); o2&=(l2<.009+.08*np.abs(h2))&(h2<.06)&(h2>-.05); Hu=np.full(z.n,-9.); g2=o2.sum(1)>1; Hu[g2]=[np.percentile(h_[k_],85) for h_,k_ in zip(h2[g2],o2[g2])]; up_2=np.clip(Hu+.0045-D,0,.030 if coll is None else .009)*(1 if limit is None else (limit>-.006))*ss(.020,.060,nk); deg=np.asarray(z.A.sum(1)).ravel(); up2=np.maximum(up_2,(z.A@up_2)/deg); up2=.5*up2+.5*(z.A@up2)/deg; D=D+up2
    # give out the coarser mesh
    n1=z.n1; pv=np.where(deep[:n1],-.02,pf[:n1]); F1=z.F1[(pv[z.F1]>0).any(1)]; pc=planecut(dict(F=F1,X=z.Y[:n1]+z.N[:n1]*D[:n1,None],G=z.Y[:n1]+z.N[:n1]*D[:n1,None],GN=z.N[:n1],W=z.W[:n1],uv=np.zeros((n1,2)),_f=f[:n1,None]),np.ones(n1,bool),-pv); lb=atlas90.comps(pc['F'],len(pc['G'])); cn_=np.bincount(lb[pc['F'][:,0]]); dm=np.full(lb.max()+1,9.); np.minimum.at(dm,lb,np.linalg.norm(pc['G']-z.c,axis=1)); lf_=lb[pc['F'][:,0]]; ym=np.bincount(lb,pc['G'][:,1])/np.maximum(1,np.bincount(lb)); kf=(cn_[lf_]>12)&((dm[lf_]<.22) if tight else (dm[lf_]<.13)|((ym[lf_]<z.c[1]+.07)&(dm[lf_]<.33))); F1=pc['F'][kf]; us=np.unique(F1); rn=-np.ones(len(pc['G']),int); rn[us]=np.arange(len(us)); F1=rn[F1]; Y1=pc['G'][us]; W1=renorm(pc['W'][us]); ff=pc['_f'][us,0]; Fw=F[fn&~web]; sw=samples(np.c_[Yn,W],Fw,step=.006,size=ey[fn&~web]); dw_,iw=cKDTree(sw[:,:3]).query(Y1,k=6,workers=2); ww=np.exp(-(dw_/.006)**2)+1e-9; ww/=ww.sum(1,keepdims=True); rm_=((1-ss(-.012,.016,ff))*(1-ss(.009,.016,dw_[:,0])))[:,None]; W1=renorm(W1*(1-rm_)+(sw[iw,3:]*ww[...,None]).sum(1)*rm_)      # its rim moves with the garment it lies on
    if coll is not None:
        q9=bandside(coll,inv(Y1,blendn(W1,t.dq))); pc=planecut(dict(F=F1,G=Y1,W=W1,_f=ff[:,None],uv=np.zeros((len(Y1),2)),X=Y1,GN=Y1),np.ones(len(Y1),bool),-(q9+(.001 if kind!='skin' else .004))); us=np.unique(pc['F']); rn=-np.ones(len(pc['G']),int); rn[us]=np.arange(len(us)); F1=rn[pc['F']]; Y1,W1,ff=pc['G'][us],renorm(pc['W'][us]),pc['_f'][us,0]
    b1=blendn(W1,t.dq); G1=inv(Y1,b1); Ny=vn_(Y1,F1); Ng=nz(qrot(qinv(b1[:,:4]),Ny))
    # laid flat, turned so that the first direction runs along the arm
    lb=atlas90.comps(F1,len(Y1)); U1=np.zeros((len(Y1),2)); off=0.; ref=cKDTree(t.Y[z.a['u']])
    for q in np.argsort(-np.bincount(lb)):
        m=lb==q; Fq,uq=sub(F1,m); 
        if len(Fq)==0: continue
        u_=flat(Y1[uq],Fq,200); 
        if off==0.:
            d_,j_=ref.query(Y1[uq]); nr=(np.linalg.norm(Y1[uq]-z.c,axis=1)<.16)&(d_<.05); A_=u_[nr]; B_=z.a['U'][j_[nr]]; am,bm=A_.mean(0),B_.mean(0); M_=(A_-am).T@(B_-bm); us_,sv,vt=np.linalg.svd(M_); R_=us_@vt; u_=(u_-am)@R_+bm; first=u_.max(0)[0]
        else: u_=u_-u_.min(0)+[off,0]
        U1[uq]=u_; off=max(off,u_[:,0].max()+.01)
    lo2=U1.min(0)-.004; S=int(np.ceil(max(np.ptp(U1,axis=0))*dens))+10; uv=((U1-lo2)*dens+1)/S; 
    if np.linalg.det(np.stack([U1[F1[:,1]]-U1[F1[:,0]],U1[F1[:,2]]-U1[F1[:,0]]],1)).mean()<0: flipd=True
    yy,xx,tt,bw=texels(uv,F1,S); fc=F1[tt]; ev=lambda A_:(A_[fc]*bw[...,None]).sum(1) if A_.ndim>1 else (A_[fc]*bw).sum(1); Ut=ev(U1); nt=nz(ev(Ng)); fte=ev(ff); Yt=ev(Y1); tz=cKDTree(z.Y+z.N*D[:,None]); di,ii=tz.query(Yt,k=5,workers=2); wi_=1/(di+.0015)**2; wi_/=wi_.sum(1,keepdims=True); up_=lambda A_:(A_[ii]*(wi_[...,None] if A_.ndim>1 else wi_)).sum(1)
    # the garment's own paint and relief, brought over to the rim
    fm=z.at(f,foot[F].mean(1))[0]; agv=np.zeros(n); agv[ix]=ag; ds_=np.abs(H-np.where(inz>.5,z.at(D,foot)[0],9.)); fg=np.flatnonzero(okf&(fm<.008)&(fm>-.055)&(agv[F].min(1)>.62)&(ds_[F].max(1)<.0075)) if force is None else np.flatnonzero(fn&~web&(fm<.012)&(fm>-.060)); yy2,xx2,t2,bw2=texels(p['uv'],F[fg],T); fc2=F[fg][t2]; Y2=(Yn[fc2]*bw2[...,None]).sum(1); tr=np.zeros(len(Ut)); own={}
    if len(Y2)>50:
        w_=np.flatnonzero(fte<.010); d_,j_=cKDTree(Y2).query(Yt[w_],k=4,workers=2); ww=1/(d_+.0004)**2; ww/=ww.sum(1,keepdims=True); tr[w_]=(1-ss(-.006,.006,fte[w_]+(.006 if exemplar is not None else 0)))*(1-ss(.006,.011,d_[:,0]))
        for q in('base','nrm','mat'): x=np.zeros((len(Ut),3)); x[w_]=(tex[q][yy2[j_],xx2[j_]]*ww[...,None]).sum(1); own[q]=x
    gi=np.flatnonzero(k_); g_=foot[gi]; cb=vsample(tex['base'],p['uv'][gi],7); cm=vsample(tex['mat'],p['uv'][gi],7); cn2=vsample(tex['nrm'],p['uv'][gi],9); dn=cKDTree(g_).query(z.Y)[0]; kn2=(f<-.002)&(dn<.024); Cb,_=knn(g_,cb,z.Y,14,.022); Cm,_=knn(g_,cm,z.Y,14,.03); sk=(cm[:,2]>.25)&(cm[:,2]<.62)
    if kind=='skin': lu=cb@np.array([.3,.55,.15]); m_=np.percentile(lu,62); cb=cb*np.clip(m_*.90/np.maximum(lu,1e-4),1,1.9)[:,None]; Cb,_=knn(g_,cb,z.Y,14,.022)
    if kind=='mixed':
        mv0=np.where(kn2,knn(g_,sk*1.,z.Y,8,.014)[0],0); mk0=kn2
        if getattr(z,'bare',False):      # no sleeves: past the armhole there is only skin, on the chest side only cloth, and the skin keeps its own light tone
            as_=z.W[:,[IX[q+s] for q in('Arm0','Arm1','Fore0','Fore1')]].sum(1); yes,no_=as_>.66,as_<.24; mk0=kn2|yes|no_; mv0=np.where(yes,1.,np.where(no_,0.,mv0)); lu=cb@np.array([.3,.55,.15]); m_=np.percentile(lu[sk],62) if sk.any() else .2; cb=np.where(sk[:,None],cb*np.clip(m_*.92/np.maximum(lu,1e-4),1,2.8)[:,None],cb); tr=tr*np.where(up_(as_)>.60,np.where(own['mat'][:,2]<.25,0.,1.),1.) if own else tr
        ms=z.spread(mk0,mv0); f1=lambda c_,m_:(z.spread(kn2&(knn(g_[m_],c_[m_],z.Y,6,.02)[1]<.05),np.nan_to_num(knn(g_[m_],c_[m_],z.Y,10,.025)[0]))) if m_.sum()>10 else np.tile(np.median(c_,0),(z.n,1)); Cs,Cc=f1(cb,sk),f1(cb,~sk); mk_=up_(ms); isk=ss(.44,.56,mk_); col=up_(Cs)*isk[:,None]+up_(Cc)*(1-isk)[:,None]
    else: col=up_(z.spread(kn2,np.where(kn2[:,None],Cb,0))); isk=np.full(len(Ut),1. if kind=='skin' else 0.)
    cen=np.exp(-((Ut[:,0]/.05)**2+((Ut[:,1]-cy)/.035)**2)); edge=ss(-.012,.016,fte)
    if exemplar is not None: col=exemplar(Ut,col)
    def relief(V):
        c_=.35+.65*np.exp(-((V[:,0]/.10)**2+((V[:,1]-cy)/.075)**2)); w_=.0036*(1-np.abs(fnoise(V+.012*np.stack([fnoise(V,.05,5),fnoise(V,.05,6)],1),.030,1,.15,2.6)))**2*c_+.0018*fnoise(V,.019,2,-.5,2.4)*c_+.00025*fnoise(V,.006,8); y_=V[:,1]-cy; k_=0
        for x0,am in((-.012,.0010),(.006,.0013),(.021,.0008)): k_=k_-am*np.exp(-((V[:,0]-x0-.16*y_-3.2*y_**2)/.0011)**2)*np.exp(-(y_/.026)**2)
        s_=k_*.8+.00004*fnoise(V,.0021,9)+.00012*fnoise(V,.0075,10); return w_*fold,s_
    e=.0008; h0=relief(Ut); hx=relief(Ut+[e,0]); hy=relief(Ut+[0,e]); dx=((hx[0]-h0[0])*(1-isk)+(hx[1]-h0[1])*isk)/e*edge; dy=((hy[0]-h0[0])*(1-isk)+(hy[1]-h0[1])*isk)/e*edge
    a_,b_,c_=[F1[:,i] for i in range(3)]; Mu=np.stack([U1[b_]-U1[a_],U1[c_]-U1[a_]],1); Mg=np.stack([G1[b_]-G1[a_],G1[c_]-G1[a_]],1); de=np.linalg.det(Mu); de=np.where(np.abs(de)<1e-12,1e-12,de); inv_=np.stack([np.stack([Mu[:,1,1],-Mu[:,0,1]],1),np.stack([-Mu[:,1,0],Mu[:,0,0]],1)],1)/de[:,None,None]; J1=inv_@Mg; Jv=np.zeros((len(U1),2,3)); cn=np.zeros(len(U1)); [np.add.at(Jv,F1[:,i],J1) for i in range(3)]; [np.add.at(cn,F1[:,i],1) for i in range(3)]; Jv/=np.maximum(1,cn)[:,None,None]; Tu,Tv=nz(ev(Jv[:,0])),nz(ev(Jv[:,1]))
    # the light must not change at the rim: the garment's own lean goes on a little way into the new piece
    b0=blendn(renorm(z.W),t.dq); N0=nz(qrot(qinv(b0[:,:4]),z.N)); Nk,_=knn(g_,cn2,z.Y,12,.018); dNt=up_(z.spread(kn2,np.where(kn2[:,None],nz(Nk)-N0,0))); nt2=nz(nt+dNt*np.exp(-np.maximum(0,fte)/.030)[:,None]); nn=nz(nt2-Tu*np.clip(dx,-.8,.8)[:,None]-Tv*np.clip(dy,-.8,.8)[:,None])
    hv=(h0[0]*(1-isk)+h0[1]*isk)*edge; col=col*(1+np.clip(hv/.0030,-1,1)*.20*(1-.55*isk)-.03*edge)[:,None]*(1+(.05*fnoise(Ut,.0035,11)+.04*fnoise(Ut,.012,12))*edge)[:,None]
    if kind!='cloth': col=col*(1-(isk*cen*.10)[:,None]*np.array([.7,1.,1.05]))
    rm=np.median(cm[:,1]); ro=np.where(isk>.5,np.median(cm[sk,1]) if kind=='mixed' and sk.any() else rm,rm if kind!='mixed' else np.median(cm[~sk,1]) if (~sk).any() else rm); ao=np.clip((1.-.24*cen)*up_(z.spread(kn2,np.where(kn2,np.clip(Cm[:,0],.35,1),0))),0,1); mt=np.stack([ao,ro,.5*isk],1)
    if own: q=tr[:,None]; col=col*(1-q)+own['base']*q; nn=nz(nn*(1-q)+own['nrm']*q); mt=np.where(q>.5,own['mat'],mt); mt[:,:2]=(np.stack([ao,ro],1)*(1-q)+own['mat'][:,:2]*q)
    im={q:np.zeros((S,S,3),np.float32) for q in('base','nrm','mat')}; im['base'][yy,xx]=np.clip(col,0,1); im['nrm'][yy,xx]=nn; im['mat'][yy,xx]=mt; mk=np.zeros((S,S),np.uint8); mk[yy,xx]=1; d_,l_=cv2.distanceTransformWithLabels((mk==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l_.max()+1,np.int64); ii_=np.flatnonzero(mk.ravel()); lut[l_.ravel()[ii_]]=ii_; j=lut[l_]
    for q in im: im[q]=im[q].reshape(-1,3)[j].reshape(S,S,3)
    [cutp.pop(q) for q in('_Y','_i','_p')]; z.last=dict(D=D,f=f,beyond=beyond); new=dict(name=('pit' if kind!='cloth' or cover is not None or limit is None else 'side')+s,X=G1,G=G1,GN=vn_(G1,F1),F=F1,W=W1,uv=uv,own=im,T=S); log and print('   ',s,p['name'],'hole %.0f cm2'%(z.area[f>0].sum()*1e4),'rounds',it+1,'open %.1f'%(ar_*1e4),'cut',len(p['F'])-len(cutp['F']),'new',len(F1),'threads',int(br.sum()),'flaps',int(bad.sum()),'scraps',scr,'pieces',lb.max()+1,'paint',S,'own %.0f %%'%(100*(tr>.5).mean())); return cutp,new
def bandside(b,G,m=8,far=.10):
    """distance from the middle of a collar band in the rest place, positive on the side of the garment"""
    y=b['G'].reshape(-1,m,3); c=(y[:,1]+y[:,6])/2; B=nz(y[:,6]-y[:,1]); d,i=cKDTree(c).query(G); s=((G-c[i])*B[i]).sum(1); return np.where(d<far,s,np.where((G[:,1]>c[:,1].mean())&(np.linalg.norm(G[:,[0,2]]-c.mean(0)[[0,2]],axis=1)<.14),-9.,9.))
def collar_(z,b,D=None,m=8):
    """how far every place of the body lies from the middle of a collar band, positive on the side of the garment"""
    y=b['G'].reshape(-1,m,3); Zr=z.t.r['togame'](z.X,z.W) if D is None else inv(z.Y+z.N*D[:,None],blendn(renorm(z.W),z.t.dq)); c=(y[:,1]+y[:,6])/2; B=nz(y[:,6]-y[:,1]); d,i=cKDTree(c).query(Zr); s=((Zr-c[i])*B[i]).sum(1); return np.where(d<.10,s,np.where(s>-.02,9.,-9.))
CV={}
def cover_deep(z,cover,t):
    """height of the shirt over the skin, and where the skin lies well under it"""
    if hasattr(z,'q'): return np.where(z.q>.004,z.Dt,np.inf),z.q>.034
    k=(id(z),id(cover['X']))
    if k not in CV:
        gu=z.t.r['g']; m=np.linalg.norm(cover['X']-z.cX,axis=1)*gu<.60; ft=np.full((len(m),3),9.); h=np.zeros(len(m)); ok=np.zeros(len(m),bool); y_,h_,ag,sd,_,iz=z.onto(cover['X'][m],vn_(cover['X'],cover['F'])[m]); ft[m]=y_; h[m]=h_*gu; ok[m]=(ag>.2)&(sd*gu<.026)&(iz>.5); F=cover['F'][ok[cover['F']].all(1)]; Hk=np.full(z.n,np.inf); deep=np.zeros(z.n,bool)
        if len(F)>20: sz=np.stack([np.linalg.norm(ft[F[:,i]]-ft[F[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); q=sz<.08; S=samples(np.c_[ft,h],F[q],size=sz[q]); d,i=cKDTree(S[:,:3]).query(z.Y,k=6); Hk=np.where(d<.014,S[i,3],np.inf).min(1); un=d[:,0]>.010; deep=z.near(un)>.030
        CV[k]=(Hk,deep)
    return CV[k]
def loops(F,X):
    """open edges of a mesh whose corners were doubled along paint seams: joined by place first. lists of corner numbers, closed or not"""
    _,first,inv_=np.unique(np.round(X,5),axis=0,return_index=True,return_inverse=True); inv_=inv_.ravel(); Fw=inv_[F]; Fw=Fw[(Fw[:,0]!=Fw[:,1])&(Fw[:,1]!=Fw[:,2])&(Fw[:,0]!=Fw[:,2])]; e=np.vstack([Fw[:,[0,1]],Fw[:,[1,2]],Fw[:,[2,0]]]); n=len(first); k=e[:,0].astype(np.int64)*n+e[:,1]; r=e[:,1].astype(np.int64)*n+e[:,0]; b=e[~np.isin(k,r)]; nx={}
    for a,c in b: nx.setdefault(int(a),[]).append(int(c))
    out=[]
    for a in list(nx):
        while nx.get(a):
            l=[a]; c=nx[a].pop()
            while c!=a and nx.get(c) and len(l)<20000: l.append(c); c=nx[c].pop()
            out.append((first[np.array(l)],c==a))
    return out
def biggest(z,m):
    l=compg(z.A,m); return m if l.max()<1 else l==np.bincount(l[l>=0]).argmax()
def armhole(z,top,skin,vt,vs,down=.055,it=5,loose=False):
    """where a sleeveless top ends round the arm: as in the pictures in front and at the back, carried on smoothly through the hollow. metres, positive on the cloth"""
    gu=z.t.r['g']; p=top; m=(np.linalg.norm(p['X']-z.cX,axis=1)*gu<.62)&(p['X'][:,0]*z.sg>0); ft=np.full((len(m),3),9.); h=np.zeros(len(m)); ok=np.zeros(len(m),bool); in_=np.zeros(len(m),bool); y_,h_,ag,sd,_,iz=z.onto(p['X'][m],vn_(p['X'],p['F'])[m],torso=not loose); ft[m]=y_; h[m]=h_*gu; in_[m]=iz>.3; ok[m]=((ag>.30)&(sd*gu<.034)&(np.abs(h_)*gu<.10) if not loose else (ag>.05)&(sd*gu<.06)&(np.abs(h_)*gu<.17))&(iz>.5); ok&=vt>.34; F=p['F'][in_[p['F']].all(1)]; sz=np.stack([np.linalg.norm(ft[F[:,i]]-ft[F[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); ex=np.stack([np.linalg.norm(p['X'][F[:,i]]-p['X'][F[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1)*gu; q=sz<(.030+2*ex if not loose else .045+3*ex); F,sz=F[q],sz[q]; k=ok[F].all(1)&(sz<(.06 if not loose else .09)); sg_=cKDTree(samples(ft,F[k],size=sz[k])).query(z.Y)[0]; sa=cKDTree(samples(ft,F,size=sz)).query(z.Y)[0]
    a=z.W[:,[IX[n+z.s] for n in('Arm0','Arm1','Fore0','Fore1')]].sum(1); on=(sg_<(.0065 if not loose else .010))&(a<(.80 if not loose else .9)); off=((sa>.011)|(a>(.88 if not loose else .93)))&~on; low=(z.Y[:,1]<z.c[1]-down-.005)&(a<.3)&(z.dc<.26); on|=low; off&=~low; core=(z.dc<.085)&(z.Y[:,1]>z.c[1]-down*.22); un=(z.dc<(.20 if not loose else .24))&~core&~low&~on&(z.Y[:,1]<z.c[1]+(.05 if not loose else .02)); off=(off&~un)|core; v=z.spread(on|off,np.where(on&~core,1.,-1.)); deg=np.asarray(z.A.sum(1)).ravel()
    for _ in range(it if not loose else 12): v=.45*v+.55*(z.A@v)/deg
    l=compg(z.A,v>0); c=np.array([z.area[l==i].sum() for i in range(l.max()+1)]); m=np.isin(l,np.flatnonzero(c>12e-4)); l=compg(z.A,~m); c=np.array([z.area[l==i].sum() for i in range(l.max()+1)]); m=m|(np.isin(l,np.flatnonzero(c<12e-4))&(l>=0))
    up=(z.Y[:,1]>z.c[1]+.07)&(a<.5); cl=~(z.near(~(z.near(m)<.017))<.017); m=m|(cl&up)      # a strap that no picture shows at the very top
    l=compg(z.A,~m); m=~(l==l[np.where(l>=0,a,-1).argmax()])      # only what belongs to the arm is outside
    q=z.near(~m)-z.near(m); w=np.clip(v*.012,-.012,.012); q=np.where((np.abs(q)<.012)&(np.sign(w)==np.sign(q)),.5*q+.5*w,q)
    for _ in range(4): q=.4*q+.6*(z.A@q)/deg
    wv_=1-ss(.13,.20,z.dc); wv_*=1-ss(z.c[1]+.01,z.c[1]+.06,z.Y[:,1])
    for _ in range(26): q=q+wv_*(.6*(z.A@q)/deg-.6*q)
    if loose:
        for _ in range(14): q=.4*q+.6*(z.A@q)/deg
    return q
def isoline(z,q,P):
    """the closed line q=0 on the zone. returns places, and what they are mixed from (corner a, corner b, share)"""
    E={}; pts=[]; seg={}
    for f in z.F[(q[z.F]>0).any(1)&(q[z.F]<=0).any(1)]:
        s=[]
        for i in range(3):
            a,b=int(f[i]),int(f[(i+1)%3])
            if (q[a]>0)!=(q[b]>0):
                k=(min(a,b),max(a,b))
                if k not in E: E[k]=len(pts); pts.append((k[0],k[1],q[k[0]]/(q[k[0]]-q[k[1]])))
                s.append(E[k])
        if len(s)==2: seg.setdefault(s[0],[]).append(s[1]); seg.setdefault(s[1],[]).append(s[0])
    left=set(seg); best=[]
    while left:
        a=next(iter(left)); l=[a]; left.discard(a); 
        while True:
            n=[c for c in seg[l[-1]] if c in left]
            if not n: break
            l.append(n[0]); left.discard(n[0])
        if len(l)>len(best): best=l
    T=np.array([pts[i] for i in best]); a,b,u=T[:,0].astype(int),T[:,1].astype(int),T[:,2][:,None]; return (lambda A_:A_[a]*(1-u)+A_[b]*u),(len(best)>2 and best[0] in seg[best[-1]])
TANK={'tonyt':dict(kind='rib',w=.017),'jory':dict(kind='sewn'),'ti':dict(kind='rib'),'souljagp':dict(kind='rib',w=.014)}
LOOSE=('souljagp',); TOPS={'windsay':(.852,.108)}; BARE=('oxmccoy',)      # shirts without sleeves that are one piece with the skin
def shards(p,t,cX,gu):
    """skin under a shirt: slivers that reach from the arm to the ribs go"""
    X=p['X']; F=p['F']; e_=lambda A_:np.stack([np.linalg.norm(A_[F[:,i]]-A_[F[:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); y=go(p['G'],p['W'],t.dq)[0]; ex,ey=e_(X)*gu,e_(y); near=np.minimum(*[np.linalg.norm(X[F].mean(1)-c,axis=1) for c in cX])*gu<.45; g=e_(p['G']); bad=near&((ey>.030+1.5*ex)|(ey>2.2*ex+.006)|(ex>.085)|(g>.03+1.6*ex)); q=dict(p,F=F[~bad]); _,wi=np.unique(np.round(X,5),axis=0,return_inverse=True); wi=wi.ravel(); l=atlas90.comps(wi[q['F']],wi.max()+1)[wi[q['F'][:,0]]]; c=np.bincount(l); q['F']=q['F'][c[l]>60]; return q,int(bad.sum())
def vnw(G,F):
    """directions out of the surface, the same on both sides of a seam in the paint"""
    _,i=np.unique(np.round(G,5),axis=0,return_inverse=True); i=i.ravel(); Y=np.zeros((i.max()+1,3)); Y[i]=G; return vn_(Y,i[F])[i]
def rew(p,z,t,r):
    """a garment moves as the clean body does round the hollow"""
    gu=r['g']; near=(np.linalg.norm(p['X']-z.cX,axis=1)*gu<.45)&(p['X'][:,0]*z.sg>0); ix=np.flatnonzero(near); _,_,_,_,w_,_=z.onto(p['X'][ix],vn_(p['X'],p['F'])[ix]); be=1-ss(.30,.43,np.linalg.norm(p['X'][ix]-z.cX,axis=1)*gu); W=p['W'].copy(); W[ix]=W[ix]*(1-be)[:,None]+w_*be[:,None]; W=renorm(W); G=p['G'].copy(); m=ix[be>0]; G[m]=r['togame'](p['X'][m],W[m]); return dict(p,W=W,G=G)
def pits(name,P,tex,r,log=True):
    """both hollows of a fighter"""
    from edge90 import armband
    if name=='tonyt':      # his arm holes are sewn (collars.py). a corner of the skin that is pulled out like a thorn when he falls or guards moves with its neighbours instead
        import scipy.sparse as sp
        from prev90 import pose
        P=[dict(p) for p in P]; i=[p['name'] for p in P].index('skin'); p=P[i]; G,F,W=p['G'],p['F'],p['W'].copy(); _,wi=np.unique(np.round(G,5),axis=0,return_inverse=True); wi=wi.ravel(); m=wi.max()+1; T=wi[F]; e=np.unique(np.sort(np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0); A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(m,m)).tocsr(); dg=np.maximum(1,np.asarray(A.sum(1)).ravel()); An=sp.diags(1/dg)@A; first=np.zeros(m,int); first[wi]=np.arange(len(wi)); Y0=G[first]; w=W[first]; n_=0
        Q=[np.array(pose(name,l)['dq'],float).reshape(-1,8) for l in('fly 16','guard 14','l 10','launch 9','j 6','command 15','down 70')]
        for it in range(8):
            bad=np.zeros(m,bool)
            for q in Q: y=go(Y0,w,q)[0]; bad|=np.linalg.norm((y-An@y)-0*(Y0-An@Y0),axis=1)>np.maximum(.030,2.6*np.linalg.norm(Y0-An@Y0,axis=1)+.018)
            if not bad.any(): break
            n_=max(n_,int(bad.sum())); z=An@w; w[bad]=.25*w[bad]+.75*z[bad]; w=renorm(w)
        P[i]=dict(p,W=w[wi],G=G); log and print('    thorns of skin put back to their neighbours:',n_,'left',int(bad.sum())); return P,tex
    if name in('souljagp',): return P,tex      # a jersey with its sleeves cut off, open and rough as it is in the picture
    t=Tmpl(r); t.bare=name in BARE; lay,kind=KIND[name]; P=[dict(p) for p in P]; o=np.r_[0,np.cumsum([len(p['X']) for p in P])]; X=np.vstack([p['X'] for p in P]); F=np.vstack([p['F']+q for p,q in zip(P,o)]); ID={p['name']:i for i,p in enumerate(P)}; i=ID[lay]; new=[]; gu=r['g']; t.Z={}
    ah=[IX[q+s_] for q in('Arm0','Arm1','Fore0') for s_ in'RL']; hem={}; vis=lambda p:visible(X,F,p['X']+vn_(p['X'],p['F'])*.004,vn_(p['X'],p['F']))
    fit_=lambda y,s_:(lambda c,nn,ax:(c,nn*np.sign(nn@ax)))(y.mean(0),np.linalg.svd(y-y.mean(0),full_matrices=False)[2][2],nz(t.fr[2][IX['Fore0'+s_]]-t.fr[2][IX['Arm0'+s_]]))
    for i_,p in enumerate(P):      # the hem of a sleeve goes with the arm all the way round
        if p['name'][:3]=='hem':
            sg=SIDE(p['name'][-1]); c_=np.flatnonzero((t.W[:,ah].sum(1)>.55)&(t.X[:,0]*sg>0)); d_,j_=cKDTree(t.X[c_]).query(p['X'],k=6); w_=1/(d_+.004)**2; w_/=w_.sum(1,keepdims=True); W=renorm((t.W[c_][j_]*w_[...,None]).sum(1)); P[i_]=dict(p,W=W,G=r['togame'](p['X'],W))
            if lay not in('body','skin'): hem[p['name'][-1]]=fit_(go(P[i_]['G'],W,t.dq)[0],p['name'][-1])
    if lay not in('body','skin'):      # sleeves without a hem of their own end at their open edge
        p=P[i]; y=go(p['G'],p['W'],t.dq)[0]
        for l,cl in loops(p['F'],p['G']):
            w=p['W'][l].mean(0); L=np.linalg.norm(np.diff(p['G'][l],axis=0),axis=1).sum()
            for s_ in'RL':
                if L>.2 and w[[IX['Arm0'+s_],IX['Arm1'+s_],IX['Fore0'+s_]]].sum()>.8 and s_ not in hem: hem[s_]=fit_(y[l],s_)
        if 'skin' in ID:
            c=[t.X[t.area(s_,half=.14,torso=.20)['c']] for s_ in'RL']; P[ID['skin']],n_=shards(P[ID['skin']],t,c,gu); log and print('    slivers of skin under the shirt gone:',n_)
    for s in'RL':
        cv=dict(P[ID[COVER[name]]]) if name in COVER and name not in TANK else None
        if name in COVER and name not in TANK: z=Zone(t,s); t.Z[s]=z; P[ID[COVER[name]]]=rew(P[ID[COVER[name]]],z,t,r); c0=P[ID[COVER[name]]]; c0=dict(c0,G=c0['G']+vnw(c0['G'],c0['F'])*(.0030*ss(TOPS[name][0]-.03,TOPS[name][0],c0['X'][:,1])*(c0['X'][:,0]*z.sg>0))[:,None]); P[ID[COVER[name]]]=c0; cv=dict(c0); z.top=lambda X:(X[:,1]>TOPS[name][0])&(np.abs(X[:,0])<TOPS[name][1]); z.only=z.near(z.top(z.X))>.010      # straps go along with the skin they lie on
        if name in TANK:      # the top first: a clean armhole, a new side panel, a sewn band
            z=Zone(t,s); t.Z[s]=z; j=ID[COVER[name]]; top=P[j]; v_=vis(top); ls=name in LOOSE; q=armhole(z,top,P[i],v_,None,loose=ls); P[j],side=pit(top,s,t,r,tex,v_,kind='cloth',coll=P[ID['collar']] if 'collar' in ID else None,limit=q,ring=1 if ls else None,under=rew(P[i],z,t,r),allXF=(X,F)); D=z.last['D']; bd=armband(z,q,D,P[j],side,tex,'bind'+s,**TANK[name]); new+=[p_ for p_ in(side,bd) if p_ is not None]; cv=dict(P[j]); z.q=q; z.Dt=D
        if name=='loukane' and s=='R': from paisley import cloth; EXM=cloth(P[i],tex,gu)
        P[i],q_=pit(P[i],s,t,r,tex,vis(P[i]),coll=P[ID['collar']] if 'collar' in ID and name in TANK else None,exemplar=EXM if name=='loukane' else jersey if name=='tone' else None,vth=.62 if name=='loukane' else .38,cover=cv,kind=kind,hemp=hem.get(s),skinny=lay=='body',allXF=(X,F))
        if q_ is not None: new.append(q_)
        if name in TANK:
            cl=[]
            for p_ in(P[ID[COVER[name]]],side):
                if p_ is None: continue
                y=go(p_['G'],p_['W'],t.dq)[0]; Fc_=p_['F'][np.linalg.norm(y[p_['F']].mean(1)-z.c,axis=1)<.42]; sc=np.stack([np.linalg.norm(y[Fc_[:,i5]]-y[Fc_[:,(i5+1)%3]],axis=1) for i5 in range(3)],1).max(1); cl.append(samples(np.c_[y,vn_(y,p_['F'])],Fc_[sc<.08],step=.004,size=sc[sc<.08]))
            cl=np.vstack(cl); tc_=cKDTree(cl[:,:3])
            for sp_ in(P[i],q_):
                if sp_ is None: continue
                y=go(sp_['G'],sp_['W'],t.dq)[0]
                for _ in range(2): m_=np.flatnonzero(np.linalg.norm(y-z.c,axis=1)<.38); d_,i4_=tc_.query(y[m_],k=6); w_=np.exp(-(d_/.008)**2)+1e-9; w_/=w_.sum(1,keepdims=True); N_=nz((cl[i4_,3:]*w_[...,None]).sum(1)); h_=((y[m_]-(cl[i4_,:3]*w_[...,None]).sum(1))*N_).sum(1); qv=z.at(z.q,y[m_])[0]; dn_=np.maximum(0,h_+.0055)*ss(.002,.010,qv)*(1-ss(.012,.045,d_[:,0])); dn_=dn_*(ss(-.003,.010,bandside(P[ID['collar']],sp_['G'][m_])) if 'collar' in ID else 1); y[m_]=y[m_]-N_*dn_[:,None]
                sp_['G']=inv(y,blendn(sp_['W'],t.dq))
        if lay not in('body','skin') and 'skin' in ID and q_ is not None:
            z=t.Z[s]; sk=P[ID['skin']]; m_=(np.linalg.norm(sk['X']-z.cX,axis=1)*gu<.46)&(sk['X'][:,0]*z.sg>0); y2,_,_,_,_,i2=z.onto(sk['X'][m_],vn_(sk['X'],sk['F'])[m_]); by=z.last['beyond']; by=by if by is not None else z.ar-z.L*1.2; al_=np.zeros(len(m_),bool); al_[m_]=(i2>.5)&(z.at(by,y2)[0]<-.035)&(z.at(z.dc,y2)[0]<.27); k_=~al_[sk['F']].any(1); 
            if (~k_).any(): P[ID['skin']]=dict(sk,F=sk['F'][k_]); log and print('    skin under the sleeve gone:',int((~k_).sum()))
    return P+new,tex
