# pit90.py : the hollow under the arm. nothing in the pictures shows it, so it is taken from the anatomy: a clean piece with the right folds and weights,
# laid under the edges of what the pictures did show
from raise90 import *
from scipy.sparse.csgraph import dijkstra
SIDE=lambda s:1. if s=='L' else -1.
def graph(X,F):
    e=np.unique(np.sort(edges(F),1),axis=0); l=np.linalg.norm(X[e[:,0]]-X[e[:,1]],axis=1); n=len(X); return sp.coo_matrix((np.r_[l,l],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr()
def sub(F,keep):
    """a piece of a mesh: faces whose corners are all kept. returns faces in new numbers and the old number of each corner"""
    f=F[keep[F].all(1)]; u=np.unique(f); rn=-np.ones(len(keep),int); rn[u]=np.arange(len(u)); return rn[f],u
class Tmpl:
    """the clean body with its arms lifted"""
    def __init__(s,r):
        s.r=r; s.X,s.F,s.W=r['X0'],r['F0'],r['W0']; s.G=r['togame'](s.X,s.W); s.dq,s.fr=raised(r); s.Y,s.b=go(s.G,s.W,s.dq); s.N=vn_(s.Y,s.F); s.tree=cKDTree(s.Y); s.NX=vn_(s.X,s.F); s.A={}
    def area(t,s,half=.135,down=.25,arm=1.22,torso=.25,sho=(-.01,.09)):
        """a strip of skin from the elbow through the hollow down the ribs, laid flat. first coordinate runs from the hip (-) to the elbow (+), second from back (-) to front (+), in metres"""
        if s in t.A: return t.A[s]
        P,Q,sp_,sq=t.fr; sg=SIDE(s); sh=sp_[IX['Arm0'+s]]; el=sp_[IX['Fore0'+s]]; g=graph(t.Y,t.F); a=nz(el-sh); L=np.linalg.norm(el-sh)
        m=(np.abs((t.Y-sh)@a-L*arm)<.03)&(np.linalg.norm((t.Y-sh)-((t.Y-sh)@a)[:,None]*a,axis=1)<.13)&(t.W[:,[IX['Arm0'+s],IX['Arm1'+s],IX['Fore0'+s]]].sum(1)>.5); e0=np.flatnonzero(m)[(t.Y[m,1]-.4*np.abs(t.Y[m,2]-el[2])).argmin()]
        top=sh[1]-.10; m=(np.abs(t.Y[:,1]-(top-down))<.025)&(np.abs(t.Y[:,2]-sh[2]*.5)<.05)&(t.W[:,[IX['Pelvis'],IX['Lumbar'],IX['Thorax'],IX['Chest']]].sum(1)>.7); h0=np.flatnonzero(m)[(sg*t.Y[m,0]).argmax()]
        d0,pr=dijkstra(g,indices=e0,return_predecessors=True); path=[h0]; 
        while path[-1]!=e0: path.append(pr[path[-1]])
        path=np.array(path[::-1]); c=path[np.linalg.norm(t.Y[path]-(sh-[0,.115,0]),axis=1).argmin()]; dq=dijkstra(g,indices=path,min_only=True); near=path[cKDTree(t.Y[path]).query(t.Y)[1]]; ar=(t.Y-sh)@a; wide=1-ss(sho[0],sho[1],ar); keep=(ar<L*arm+.01)&(t.Y[:,1]>top-down-.01)&(t.W[:,[IX['Neck'],IX['Head']]].sum(1)<.3)&(sg*t.Y[:,0]>.02)
        for hf in np.arange(half,.05,-.006):
            F,u=sub(t.F,keep&(dq<hf*1.12+(max(torso,hf)-hf)*1.12*wide)); lb=atlas90.comps(F,len(u)); k=lb[np.flatnonzero(u==c)[0]]; F,u2=sub(F,lb==k); u=u[u2]
            if len(rings(F))==1 and len(u)-len(np.unique(np.sort(edges(F),1),axis=0))+len(F)==1: break
        U=flat(t.Y[u],F,250); at=lambda v:U[np.flatnonzero(u==v)[0]]; pp=[v for v in path if v in set(u)]; e1=nz(at(pp[0])-at(pp[-1])); e2=np.array([-e1[1],e1[0]]); U=U-at(c); d=t.Y[u]-t.Y[c]; n_=np.linalg.norm(d,axis=1)<.12
        if np.corrcoef(U[n_]@e2,d[n_,2])[0,1]<0: e2=-e2
        U=np.stack([U@e1,U@e2],1); t.A[s]=dict(F=F,u=u,U=U,c=c,half=hf,path=U[[np.flatnonzero(u==v)[0] for v in pp]]); return t.A[s]
VW4={'front':(0,1.),'right':(1,None),'back':(2,None),'left':(3,None)}
def visible(X,F,XX,NN,S=900):
    """how well a point shows in one of the four pictures: X,F everything the fighter wears (in the pose of the pictures)"""
    lo,hi=X.min(0),X.max(0); sc=S*.96/(hi[1]-lo[1]); c=(lo+hi)/2; v=np.zeros(len(XX))
    for ax,dr in(((1,0,0),(0,0,1)),((-1,0,0),(0,0,-1)),((0,0,-1),(1,0,0)),((0,0,1),(-1,0,0))):
        A=np.array([ax,(0,1,0),dr],float); q=lambda P:np.column_stack([S/2+((P-c)@A[0])*sc,S/2-((P-c)@A[1])*sc,(P-c)@A[2]]); z,_=raster(q(X),F,S,S); p=q(XX); i=np.clip(p[:,1].astype(int),0,S-1); j=np.clip(p[:,0].astype(int),0,S-1); f=NN@A[2]; ok=p[:,2]>z[i,j]-.012; v=np.maximum(v,np.clip((f-.12)/.45,0,1)*ok)
    return v

def onto(Xo,No,t,a,k=16):
    """nearest place of the clean body for points of a garment, in the pose of the pictures: flat coordinates (far away when it is no part of this hollow), distance along the normal, agreement of the normals, distance sideways, template weights"""
    if not hasattr(t,'full'): t.full=cKDTree(t.X)
    d,i=t.full.query(Xo,k=k,workers=2); Nt=t.NX[i]; v=Xo[:,None]-t.X[i]; h=(v*Nt).sum(2); side=np.linalg.norm(v-h[...,None]*Nt,axis=2); ag=(No[:,None]*Nt).sum(2); c=side+.40*np.abs(h)+.035*np.clip(.40-ag,0,2); j=np.argsort(c,1)[:,:4]; ta=lambda A_:np.take_along_axis(A_,j,1); cj=ta(c); w=1/(ta(side)+.003)**2*np.exp(-np.maximum(0,cj-cj[:,:1])/.006)+1e-9; w/=w.sum(1,keepdims=True); I=ta(i); rn=-np.ones(len(t.X),int); rn[a['u']]=np.arange(len(a['u'])); L=rn[I]; inn=(w*(L>=0)).sum(1); wl=w*(L>=0); U=(a['U'][np.maximum(L,0)]*wl[...,None]).sum(1)/np.maximum(1e-9,wl.sum(1))[:,None]; U[inn<.75]=9.; H=(ta(h)*w).sum(1); return U,H,(ta(ag)*w).sum(1),ta(side)[:,0],(t.W[I]*w[...,None]).sum(1)
def harmonic(F,n,known,val,U,power=1):
    """values spread from where they are known over the rest of a sheet"""
    e=np.unique(np.sort(edges(F),1),axis=0); l=np.linalg.norm(U[e[:,0]]-U[e[:,1]],axis=1)+1e-4; w=1/l; L=sp.coo_matrix((np.r_[-w,-w,w,w],(np.r_[e[:,0],e[:,1],e[:,0],e[:,1]],np.r_[e[:,1],e[:,0],e[:,0],e[:,1]])),shape=(n,n)).tocsr(); 
    if power==2: D=sp.diags(1/np.maximum(1e-9,L.diagonal())); L=L@D@L
    fr_=~known; o=np.array(val,float).copy(); 
    if fr_.any(): o[fr_]=sl.spsolve((L[fr_][:,fr_]+sp.eye(fr_.sum())*1e-9).tocsc(),-(L[fr_][:,known]@o[known])).reshape(o[fr_].shape)
    return o
def knn(U0,V0,U,k=6,r=.02):
    d,i=cKDTree(U0).query(U,k=k); w=np.exp(-(d/r)**2)+1e-9; w/=w.sum(1,keepdims=True); return (V0[i]*w.reshape(w.shape+(1,)*(V0.ndim-1))).sum(1),d[:,0]
def vsample(img,uv,r=5):
    b=cv2.GaussianBlur(np.asarray(img,np.float32),(0,0),r/2); T=b.shape[0]; return b[np.clip((uv[:,1]*T).astype(int),0,T-1),np.clip((uv[:,0]*T).astype(int),0,T-1)]
def fnoise(U,L,seed=0,ang=0.,st=1.):
    c,s=np.cos(ang),np.sin(ang); p=np.stack([(U[:,0]*c+U[:,1]*s)/L,(-U[:,0]*s+U[:,1]*c)/(L*st),np.full(len(U),seed*7.31)],1); return vn(p)*2-1
GS=.004
def grid(U,F,ok,lo,sh):
    """which part of the flat sheet is covered by good faces"""
    m=np.zeros(sh,np.uint8)
    for f in F[ok]:
        q=(U[f]-lo)/GS
        if np.ptp(q,axis=0).max()<.07/GS: cv2.fillConvexPoly(m,np.round(q).astype(np.int32),1)
    return m
def shapeof(U,F,ok,a,s,grow_=.012,ends=(-.21,.36)):
    """the part of the sheet that needs a new piece: where nothing good lies. smooth edges. returns a function, positive inside"""
    lo=a['U'].min(0)-.03; hi=a['U'].max(0)+.03; sh=tuple(np.ceil((hi-lo)/GS).astype(int)[::-1]+1); m=grid(U,F,ok,lo,sh); E=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*int(r/GS)+1,)*2); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,E(.010)); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,E(.012)); dom=np.zeros(sh,np.uint8)
    for f in a['F']: cv2.fillConvexPoly(dom,np.round((a['U'][f]-lo)/GS).astype(np.int32),1)
    X_,Y_=np.meshgrid(lo[0]+np.arange(sh[1])*GS,lo[1]+np.arange(sh[0])*GS); dom=cv2.copyMakeBorder(dom,2,2,2,2,cv2.BORDER_CONSTANT,value=0); dom=cv2.erode(dom,E(.030))[2:-2,2:-2]; h=((m==0)&(dom>0)&(X_>ends[0])&(X_<ends[1])).astype(np.uint8); n_,lb,st,ce=cv2.connectedComponentsWithStats(h); 
    if n_<2: return None
    mid=(np.abs(X_)<.12)&(np.abs(Y_)<.045); k=1+int(np.argmax([((lb==i)&mid).sum() for i in range(1,n_)])); h=(lb==k).astype(np.uint8); q=cv2.copyMakeBorder(1-h,1,1,1,1,cv2.BORDER_CONSTANT,value=1); ff_=np.zeros((q.shape[0]+2,q.shape[1]+2),np.uint8); cv2.floodFill(q,ff_,(0,0),2); h=(q[1:-1,1:-1]!=2).astype(np.uint8)      # no islands
    h=cv2.dilate(h,E(grow_)); w=cv2.GaussianBlur(h.astype(np.float32),(0,0),.012/GS); inn=(w>.5).astype(np.uint8); d=cv2.distanceTransform(inn,cv2.DIST_L2,5)-cv2.distanceTransform(1-inn,cv2.DIST_L2,5); d=cv2.GaussianBlur(d.astype(np.float32)*GS,(0,0),.006/GS)
    def f(V):
        x=((V-lo)/GS).astype(np.float32); o=cv2.remap(d,x[:,0].reshape(-1,1),x[:,1].reshape(-1,1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).ravel(); far=(np.abs(V)>1).any(1); return np.where(far,-.2,o).astype(float)
    f.area=float(inn.sum()*GS*GS); f.box=(X_[inn>0].min(),X_[inn>0].max(),Y_[inn>0].min(),Y_[inn>0].max()); return f
def pit(p,s,t,r,allP,tex,vis,cover=None,kind='cloth',dens=1000.,exemplar=None,log=True,ends=(-.21,.36)):
    """one hollow of one garment. returns the garment with a clean cut, and the new piece"""
    a=t.area(s); n=len(a['u']); gu=r['g']; No=vn_(p['X'],p['F']); cX=t.X[a['c']]; near=np.linalg.norm(p['X']-cX,axis=1)*gu<.52; near&=(p['X'][:,0]*SIDE(s)>0); ix=np.flatnonzero(near); U,H,ag,sd,Wt=onto(p['X'][ix],No[ix],t,a); H=H*gu; sd=sd*gu; inside=(np.abs(U)<1).all(1); T=tex['base'].shape[0]; UU=np.full((len(No),2),9.); UU[ix]=U; vz=np.zeros(len(No)); q_=(vis[ix]>.38)&(ag>.40)&(sd<.026)&(np.abs(H)<.095)&inside; vz[ix]=q_
    e_=lambda A_:np.stack([np.linalg.norm(A_[p['F'][:,i]]-A_[p['F'][:,(i+1)%3]],axis=1) for i in range(3)],1).max(1); eu,ex=e_(UU),e_(p['X'])*gu; fn=near[p['F']].all(1); out_=(np.abs(UU[p['F']])>1).any(2); far=out_.any(1); part_=far&~out_.all(1)
    # round the hollow every garment moves as the clean body does
    be=1-ss(.30,.43,np.linalg.norm(p['X'][ix]-cX,axis=1)*gu); W=p['W'].copy(); W[ix]=W[ix]*(1-be)[:,None]+Wt*be[:,None]; i4=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,i4,0,1); W/=W.sum(1,keepdims=True); G=p['G'].copy(); m=ix[be>0]; G[m]=r['togame'](p['X'][m],W[m]); p=dict(p,W=W,G=G); Yn,_=go(G,W,t.dq); ey=e_(Yn)
    web=fn&((~far&(eu>.030+2.0*ex))|(ey>.034+1.7*ex)|(part_&(ex>.03)&(ey>1.5*ex+.01))); okf=fn&~far&~web&(vz[p['F']].min(1)>.5); f=shapeof(UU,p['F'],okf,a,s,ends=ends)
    if f is None: return p,None
    fu=f(U); good=q_&(fu<.0); g_=U[good]; gi=ix[good]
    # cut: everything of the garment inside the shape goes, and threads that reach from the arm to the ribs
    val=np.full(len(G),-.2); val[ix]=np.where(inside,fu,-.2); bridge=web&(ey>1.45*ex+.008)&((~far&(eu>.055)&(eu>1.8*ex))|(~out_.all(1)&(ey>.075))|(ey>.13)); q0=dict(p,F=p['F'][~bridge]); cutp=planecut(dict(q0,_U=val[:,None]),np.ones(len(val),bool),val); cutp.pop('_U')
    # crumbs that lost their garment go too
    for _ in range(2):
        _,wi=np.unique(np.round(cutp['X'],5),axis=0,return_inverse=True); wi=wi.ravel(); wl=atlas90.comps(wi[cutp['F']],wi.max()+1); fl=wl[wi[cutp['F'][:,0]]]; cnt=np.bincount(fl); nearc=np.linalg.norm(cutp['X'][cutp['F']].mean(1)-cX,axis=1)*gu<.40; crumb=(cnt[fl]<170)&nearc&(cnt.max()>800)
        if crumb.any(): F2=cutp['F'][~crumb]; us=np.unique(F2); nn_=len(cutp['G']); rn=-np.ones(nn_,int); rn[us]=np.arange(len(us)); cutp={k_:(x[us] if isinstance(x,np.ndarray) and k_!='F' and len(x)==nn_ else x) for k_,x in cutp.items()}; cutp['F']=rn[F2]
    # the new piece: the clean body, as far from it as the garment is all round
    cy=(f.box[2]+f.box[3])/2*.5; ft=f(a['U']); Hs,dn=knn(g_,H[good],a['U'],8,.016); known=(ft<-.002)&(dn<.022); W0=t.W[a['u']]; D=harmonic(a['F'],n,known,np.where(known,Hs,0),a['U'],1); D2=harmonic(a['F'],n,known,np.where(known,Hs,0),a['U'],2); lo_,hi_=np.percentile(Hs[known],[3,97]); D=np.clip(.6*D+.4*np.clip(D2,lo_-.006,hi_+.006),lo_-.004,hi_+.004)
    D=D-np.where(ft<0,np.clip(-ft*.12,0,.0032)+.0005,0)      # under the edge of the garment it lies a little deeper
    if cover is not None:      # skin stays under the shirt
        m_=np.linalg.norm(cover['X']-cX,axis=1)*gu<.42; Uc,Hc,agc,sdc,_=onto(cover['X'][m_],vn_(cover['X'],cover['F'])[m_],t,a); gc=(agc>.2)&(sdc*gu<.024)&(np.abs(Uc)<1).all(1); 
        if gc.sum()>20: tc=cKDTree(Uc[gc]); dk,jk=tc.query(a['U'],k=6); Hk=(Hc[gc]*gu)[jk]; Hk=np.where(dk<.022,Hk,9.).min(1); D=np.where(dk[:,0]<.012,np.minimum(D,Hk-.007),D); deep=(np.sort(dk,1)[:,5]<.016)&(ft<.004); a['deep']=deep
    keep=ft>-.050; keep&=~a.pop('deep',np.zeros(n,bool)); Fp,u=sub(a['F'],keep); Up=a['U'][u]; Yp=t.Y[a['u'][u]]+t.N[a['u'][u]]*D[u][:,None]; Wp=W0[u].copy(); i4=np.argsort(-Wp,1)[:,4:]; np.put_along_axis(Wp,i4,0,1); Wp/=Wp.sum(1,keepdims=True)
    # one step finer and smooth
    from t_head import smoothsub
    F1,(Y1,U1,W1,one)=smoothsub(Fp,len(u),[Yp,Up,Wp,np.ones((len(u),1))]); Y1,U1,W1=Y1/one,U1/one,W1/one; i4=np.argsort(-W1,1)[:,4:]; np.put_along_axis(W1,i4,0,1); W1/=W1.sum(1,keepdims=True); ff=f(U1); b1=blendn(W1,t.dq); G1=inv(Y1,b1); Ny=vn_(Y1,F1); Ng=nz(qrot(qinv(b1[:,:4]),Ny))
    lo_=U1.min(0)-.004; S=int(np.ceil(max(np.ptp(U1,axis=0))*dens))+10; uv=((U1-lo_)*dens+1)/S; yy,xx,tt,bw=texels(uv,F1,S); fc=F1[tt]; ev=lambda A_:(A_[fc]*bw[...,None]).sum(1) if A_.ndim>1 else (A_[fc]*bw).sum(1); Ut=ev(U1); nt=nz(ev(Ng)); fte=ev(ff); 
    # paint from the good places round it
    cb=vsample(tex['base'],p['uv'][gi],7); cm=vsample(tex['mat'],p['uv'][gi],7); kn2=(ft<.004)&(dn<.026); Cb,_=knn(g_,cb,a['U'],14,.022); Cm,_=knn(g_,cm,a['U'],14,.03); 
    if kind=='mixed':
        sk=(cm[:,2]>.25)&(cm[:,2]<.62); ms=harmonic(a['F'],n,kn2,np.where(kn2,knn(g_,sk*1.,a['U'],8,.014)[0],0),a['U']); f1=lambda c_,m_:(harmonic(a['F'],n,kn2&(knn(g_[m_],c_[m_],a['U'],6,.02)[1]<.05),np.nan_to_num(knn(g_[m_],c_[m_],a['U'],10,.025)[0]),a['U'])) if m_.sum()>10 else np.tile(np.median(c_,0),(n,1)); Cs,Cc=f1(cb,sk),f1(cb,~sk); C2=[Cs,Cc,ms]
    else: C2=[harmonic(a['F'],n,kn2,np.where(kn2[:,None],Cb,0),a['U'])]
    up_=lambda A_:ev(smoothsub(Fp,len(u),[A_[u]])[1][0]/one); cen=np.exp(-((Ut[:,0]/.05)**2+((Ut[:,1]-cy)/.035)**2)); edge=np.clip(fte/.022,0,1)
    if kind=='mixed': mk_=up_(ms[:,None])[:,0]+.10*fnoise(Ut,.012,3)+.05*fnoise(Ut,.005,4); isk=ss(.47,.53,mk_); col=up_(Cs)*isk[:,None]+up_(Cc)*(1-isk)[:,None]
    else: col=up_(C2[0]); isk=np.full(len(Ut),1. if kind=='skin' else 0.)
    if exemplar is not None: col=exemplar(Ut,col)
    def relief(V):
        c_=.35+.65*np.exp(-((V[:,0]/.10)**2+((V[:,1]-cy)/.075)**2)); w_=.0034*(1-np.abs(fnoise(V+.012*np.stack([fnoise(V,.05,5),fnoise(V,.05,6)],1),.030,1,.15,2.6)))**2*c_+.0016*fnoise(V,.019,2,-.5,2.4)*c_+.00025*fnoise(V,.006,8); y_=V[:,1]-cy; k_=0
        for x0,am in((-.012,.0010),(.006,.0013),(.021,.0008)): k_=k_-am*np.exp(-((V[:,0]-x0-.16*y_-3.2*y_**2)/.0011)**2)*np.exp(-(y_/.026)**2)
        s_=k_*.8+.00004*fnoise(V,.0021,9)+.00012*fnoise(V,.0075,10); return w_,s_
    e=.0008; h0=relief(Ut); hx=relief(Ut+[e,0]); hy=relief(Ut+[0,e]); ed_=edge if exemplar is None else edge*.6; dx=((hx[0]-h0[0])*(1-isk)+(hx[1]-h0[1])*isk)/e*ed_; dy=((hy[0]-h0[0])*(1-isk)+(hy[1]-h0[1])*isk)/e*ed_
    # directions of the flat sheet on the body
    J1=np.zeros((len(F1),2,3)); a_,b_,c_=[F1[:,i] for i in range(3)]; Mu=np.stack([U1[b_]-U1[a_],U1[c_]-U1[a_]],1); Mg=np.stack([G1[b_]-G1[a_],G1[c_]-G1[a_]],1); de=np.linalg.det(Mu); de=np.where(np.abs(de)<1e-12,1e-12,de); inv_=np.stack([np.stack([Mu[:,1,1],-Mu[:,0,1]],1),np.stack([-Mu[:,1,0],Mu[:,0,0]],1)],1)/de[:,None,None]; J1=inv_@Mg; Jv=np.zeros((len(U1),2,3)); cn=np.zeros(len(U1)); [np.add.at(Jv,F1[:,i],J1) for i in range(3)]; [np.add.at(cn,F1[:,i],1) for i in range(3)]; Jv/=np.maximum(1,cn)[:,None,None]; Tu,Tv=nz(ev(Jv[:,0])),nz(ev(Jv[:,1])); nn=nz(nt-Tu*np.clip(dx,-.8,.8)[:,None]-Tv*np.clip(dy,-.8,.8)[:,None])
    hv=(h0[0]*(1-isk)+h0[1]*isk)*edge; col=col*(1+np.clip(hv/.0030,-1,1)*.20*(1-.55*isk)-.03)[:,None]*(1+.05*fnoise(Ut,.0035,11)+.04*fnoise(Ut,.012,12))[:,None]; 
    if kind!='cloth': col=col*(1-(isk*cen*.10)[:,None]*np.array([.7,1.,1.05]))
    rm=np.median(cm[:,1]); ro=np.where(isk>.5,.56,rm if kind!='mixed' else np.median(cm[~sk,1]) if (~sk).any() else rm); ao=np.clip((1.-.24*cen)*up_(harmonic(a['F'],n,kn2,np.where(kn2,np.clip(Cm[:,0],.35,1),0),a['U'])[:,None])[:,0],0,1); 
    im={q_:np.zeros((S,S,3),np.float32) for q_ in('base','nrm','mat')}; im['base'][yy,xx]=np.clip(col,0,1); im['nrm'][yy,xx]=nn; im['mat'][yy,xx]=np.stack([ao,ro,.5*isk],1); mk=np.zeros((S,S),np.uint8); mk[yy,xx]=1; d_,l_=cv2.distanceTransformWithLabels((mk==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l_.max()+1,np.int64); ii=np.flatnonzero(mk.ravel()); lut[l_.ravel()[ii]]=ii; j=lut[l_]
    for q_ in im: im[q_]=im[q_].reshape(-1,3)[j].reshape(S,S,3)
    new=dict(name='pit'+s,X=G1,G=G1,GN=vn_(G1,F1),F=F1,W=W1,uv=uv,own=im,T=S); log and print('   ',s,p['name'],'strip %.2f'%a['half'],'hollow %.0f cm2, from %.0f to %.0f and %.0f to %.0f cm'%(f.area*1e4,*[v_*100 for v_ in f.box]),'cut',len(p['F'])-len(cutp['F']),'new',len(F1),'threads',int(bridge.sum()),'off the body %.1f..%.1f cm'%(D[u].min()*100,D[u].max()*100)); return cutp,new
KIND={'tone':('top','cloth'),'dachaman':('body','cloth'),'tonyt':('skin','skin'),'oxmccoy':('body','mixed'),'windsay':('skin','skin'),'ti':('skin','skin'),'souljagp':('skin','skin'),'jory':('skin','skin'),'jbiii':('top','cloth'),'saan':('top','cloth'),'ikemidas':('top','cloth'),'jay':('top','cloth'),'loukane':('vest','cloth')}
COVER={'windsay':'top','ti':'top','souljagp':'top','jory':'top','tonyt':'top'}
def pits(name,P,tex,r):
    """both hollows of a fighter"""
    t=Tmpl(r); lay,kind=KIND[name]; [t.area(s_,half=.19 if lay=='body' else .15) for s_ in'RL']; P=list(P); o=np.r_[0,np.cumsum([len(p['X']) for p in P])]; X=np.vstack([p['X'] for p in P]); F=np.vstack([p['F']+q for p,q in zip(P,o)]); i=[p['name'] for p in P].index(lay); new=[]; cv=[p for p in P if p['name']==COVER.get(name)]
    ah=[IX[q+s_] for q in('Arm0','Arm1','Fore0') for s_ in'RL']
    for i_,p in enumerate(P):      # the hem of a sleeve goes with the arm all the way round
        if p['name'][:3]=='hem': sg=SIDE(p['name'][-1]); c_=np.flatnonzero((t.W[:,ah].sum(1)>.55)&(t.X[:,0]*sg>0)); d_,j_=cKDTree(t.X[c_]).query(p['X'],k=6); w_=1/(d_+.004)**2; w_/=w_.sum(1,keepdims=True); W=(t.W[c_][j_]*w_[...,None]).sum(1); q_=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,q_,0,1); W/=W.sum(1,keepdims=True); P[i_]=dict(p,W=W,G=r['togame'](p['X'],W))
    for s in'RL': v=visible(X,F,P[i]['X']+vn_(P[i]['X'],P[i]['F'])*.004,vn_(P[i]['X'],P[i]['F'])); P[i],q=pit(P[i],s,t,r,P,tex,v,cover=cv[0] if cv else None,kind=kind); new.append(q)
    return P+new,tex
def show3(names,out='/tmp/m90/f1.jpg'):
    rows=[]
    for n in names:
        k,d,r=body(n); t=Tmpl(r); P=d['parts']; o=np.r_[0,np.cumsum([len(p['X']) for p in P])]; X=np.vstack([p['X'] for p in P]); F=np.vstack([p['F']+q for p,q in zip(P,o)]); v=visible(X,F,t.X+t.NX*.012,t.NX); col=np.stack([.2+.2*v,.2+.7*v,.9-.7*v],1); a=t.area('L'); mk=[(t.Y[a['c']],(255,255,255))]; g=np.zeros(len(t.Y)); g[a['u']]=1; col=col*(.55+.45*g[:,None]); c=t.Y[a['c']]; rows.append(np.hstack([ortho(t.Y,t.F,A,S=460,span=.7,c=c,col=col,marks=mk) for A in(((1,0,0),(0,1,0),(0,0,1)),((-1,0,0),(0,1,0),(0,0,-1)),((0,0,-1),(0,1,0),(1,0,0)),((0,0,-1),(1,0,0),(0,-1,0)))]))
    cv2.imwrite(out,np.vstack(rows))
if __name__=='__main__':
    show3(sys.argv[1:4]); rows=[]
    for n in sys.argv[1:]:
        k,d,r=body(n); t=Tmpl(r); P=d['parts']; o=np.r_[0,np.cumsum([len(p['X']) for p in P])]; X=np.vstack([p['X'] for p in P]); F=np.vstack([p['F']+q for p,q in zip(P,o)]); row=[]
        for s in'RL':
            a=t.area(s); v=visible(X,F,t.X[a['u']]+t.NX[a['u']]*.012,t.NX[a['u']]); S=460; sc=S/.62; im=np.full((S,S,3),40,np.uint8); q=np.column_stack([S/2+a['U'][:,0]*sc,S/2-a['U'][:,1]*sc]); 
            for f in a['F']: c=v[f].mean(); cv2.fillConvexPoly(im,np.round(q[f]).astype(int),(int(60+60*c),int(60+180*c),int(230-170*c)))
            for g in range(-30,31,5): cv2.putText(im,str(g),(int(S/2+g*.01*sc)-6,S-4),0,.35,(255,255,255),1); cv2.putText(im,str(g),(2,int(S/2-g*.01*sc)+4),0,.35,(255,255,255),1)
            cv2.circle(im,(S//2,S//2),4,(255,255,255),-1); cv2.putText(im,f'{n} {s} R{a["R"]:.2f}',(6,14),0,.5,(0,255,255),1); row.append(im)
        rows.append(np.hstack(row))
    m=len(rows); w=3; rows+=[np.zeros_like(rows[0])]*((-m)%w); cv2.imwrite('/tmp/m90/f.jpg',np.vstack([np.hstack(rows[i:i+w]) for i in range(0,len(rows),w)]))
