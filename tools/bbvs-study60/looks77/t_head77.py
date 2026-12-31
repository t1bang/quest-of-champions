# the first pipeline's head step with three refinements (side anchors, calmer lids, closed lips)
import sys; sys.path.insert(0,'/home/claude/n1/py')
from head75 import *
from scipy.interpolate import RBFInterpolator
def comp_top(m):
    n,l,s,c=cv2.connectedComponentsWithStats(m.astype(np.uint8)); 
    return l==(1+s[1:,4].argmax()) if n>1 else m
def skip(k,v,c):
    S=c.shape[0]
    if k=='toneh': return (c==2)|(c==4)
    if k=='dachamanh':
        m=c==5; m[int(S*.70):]=False                                   # curls: everything magenta connected to the crown
        q=comp_top(m); 
        if v in('left','right'):                                       # the short fade before the ear belongs to the skin
            x=np.arange(S) if v=='left' else S-1-np.arange(S); r=np.arange(S)[:,None]; q=q&~((x[None]>600)&(r>590))
        elif v=='front': 
            r=np.arange(S)[:,None]; q=q&~(r>620)
        return q
    if k=='oxh':
        m=c==5; q=comp_top(m)|(c==4); r,x=np.arange(S)[:,None],np.arange(S)[None]; f={'front':(r>690)&(np.abs(x-S/2-30)<190),'left':(r>690)&(x>S*.62),'right':(r>690)&(x<S*.38)}.get(v); return q|(f&(c>=0)) if f is not None else q
    if k=='tonyth': return (c==4)|(c==2)|disc(c)
    return np.zeros_like(c,bool)
def disc(c):
    """round eye patch without its straps"""
    m=((c==2)|(c==4)).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8)); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61))); return cv2.dilate(m,np.ones((9,9),np.uint8))>0
def longbeard(k,v,c): return None
def runs(row):
    x=np.where(row)[0]; return (x.min(),x.max()) if len(x) else None
def start(k,V,H,F,m,verbose=True):
    """similarity, then a smooth warp by face points, eye and mouth lines, ears and outlines"""
    c=CH[k]; turncam(c['yaw']); lm=np.load(O+k+'w_lm.npy'); Vw=HV(k,lambda k,v,c:skip(k,v,c),rim=lm[152,1]+70); S=Vw.S; cav=np.load(O+'anny_face.npz')['cav']; lab=trimesh.graph.connected_component_labels(trimesh.Trimesh(V,F,process=False).edges_unique,node_count=len(V)); body=lab==np.bincount(lab).argmax(); iscav=np.zeros(len(V),bool); iscav[cav]=True; W=slotweights(m); hd=W[:,SI['Head']]+W[:,SI['Neck']]; sk=body[F].all(1)&(~iscav[F]).all(1)&(hd[F]>.3).all(1); tf,tw,ok,_,_=tface(V,F,sk); th=np.radians(c['yaw']); mi=mirror(V)
    P=(V[tf]*tw[...,None]).sum(1); G=np.column_stack([(lm[:,0]-S/2)/U,(S-lm[:,1])/U])      # camera x, y
    q=np.r_[np.arange(468)]; good=np.ones(468,bool)
    if k=='oxh': good[lm[:,1]>lm[2,1]+4]=False; good[[13,14,78,308]]=True
    if c.get('patch'): good[lm[:,0]>S/2+30]&=~((lm[lm[:,0]>S/2+30,1]>lm[10,1]+60)&(lm[lm[:,0]>S/2+30,1]<lm[2,1]-40))
    # a point looked up through an eye opening lands on the far side of the skull: leave those out
    far=P[:,2]<min(P[234,2],P[454,2])-.012*abs(P[10,1]-P[152,1])/.18; good&=~far; start.far=far; print('  points on the far side',np.where(far)[0].tolist()[:20])
    # similarity by heights and widths
    A=np.column_stack([P[good,1],np.ones(good.sum())]); sy,ty=np.linalg.lstsq(A,G[good,1],rcond=None)[0]; s=sy; X=V*s; X[:,1]+=ty
    eye_z=[]; 
    SK={v:skip(k,v,Vw.cl[v]) for v in VIEW}
    LB={v:longbeard(k,v,Vw.cl[v]) for v in VIEW}
    prof={}                                                             # side outline: front and back depth per row, skin only
    for r in range(S):
        z0,z1=[],[]
        for v,sg in(('left',1),('right',-1)):
            K=(Vw.im[v][r,:,3]>128); K=K&~LB[v][r] if LB[v] is not None else K; e=runs(K)
            if e is None: continue
            x=np.array(e); zz=(x-S/2)*sg/U; a,b=(zz[0],zz[1]) if sg>0 else (zz[1],zz[0]); xc=(int(e[0]),int(e[1])) if sg>0 else (int(e[1]),int(e[0])); X_=SK[v][r]; 
            if not X_[max(0,xc[0]-2):xc[0]+9].any(): z0.append(a)
            if not X_[max(0,xc[1]-8):xc[1]+3].any(): z1.append(b)
        prof[r]=(np.mean(z0) if z0 else np.nan,np.mean(z1) if z1 else np.nan)
    half={}
    for r in range(S):
        h=[]
        for v,sg in(('front',1),('back',-1)):
            K=Vw.im[v][r,:,3]>128; e=runs(K); 
            if e is None: continue
            X_=SK[v][r]
            for x in e:
                if not X_[max(0,x-8):x+9].any(): h.append(abs(x-S/2)/U)
        half[r]=np.mean(h) if h else np.nan
    # depth: nose, lips and chin on the side outline
    Q=(X[tf]*tw[...,None]).sum(1); d=[]; mids=[i for i in MID if good[i]]
    zt=np.array([prof[int(np.clip(lm[i,1],0,S-1))][1] for i in mids]); k_=~np.isnan(zt); X[:,2]+=np.median(zt[k_]-Q[mids][k_,2])
    Q=(X[tf]*tw[...,None]).sum(1); CZ=[Q[mids][k_]]; DZ=[zt[k_]-Q[mids][k_,2]]
    # ears
    b0,b1,t0,t1=EARBOX[k]; rim=np.array(RIM); E=X[rim]; zb,zf=E[:,2].min(),X[12044,2]; yt,yb=X[12005,1],X[12017,1]; tz=((b0+(E[:,2]-zb)/(zf-zb)*(b1-b0))-S/2)/U; ty_=(S-(t0+(yt-E[:,1])/(yt-yb)*(t1-t0)))/U
    for id_ in(rim,mi[rim]): CZ.append(X[id_]); DZ.append(tz-E[:,2])
    CY=[Q[good]]; DY=[G[good,1]-Q[good,1]]; 
    for id_ in(rim,mi[rim]): CY.append(X[id_]); DY.append(ty_-E[:,1])
    # outline rows: skull and neck
    fsk=F[sk]; chin_r=lm[152,1]; skin_v=np.unique(fsk); 
    def ring(y,ax,side):
        """template point on the outline at height y: ax 0 widest, ax 2 back or front on the middle line"""
        p=X[skin_v]; w=np.abs(p[:,1]-y)<.022*1.; 
        if ax==2: w&=np.abs(p[:,0])<.03
        if w.sum()<2: return None
        i=np.where(w)[0]; j=i[(p[i,ax]*side).argmax()]; return p[j]
    # the template's own height for a target row (from face points already placed)
    ya=np.r_[X[skin_v,1].max(),Q[10,1],Q[[33,263],1].mean(),Q[2,1],Q[152,1],Q[152,1]-.42]; yg=np.r_[(S-min(r for r in prof if not np.isnan(prof[r]).all()))/U if c['hat'] is None else X[skin_v,1].max()-Q[10,1]+G[10,1],G[10,1],G[[33,263],1].mean(),G[2,1],G[152,1],G[152,1]-.42]
    if c.get('skiphair'): yg[0]=G[[33,263],1].mean()+1.04*(G[[33,263],1].mean()-G[152,1]); print('  top of the skull under the hair at row',round(S-yg[0]*U))
    inv=lambda y:np.interp(y,yg[::-1],ya[::-1]); CX=[Q[good]]; xt=(G[:,0]-np.sin(th)*0)/np.cos(th); 
    rows=[r for r in range(0,S,max(8,S//60))]
    for r in rows:
        y=(S-r)/U; yy=inv(y); a,b=prof[r]; h=half[r]; inear=t0-12<r<t1+12
        for ax,side,val in((2,-1,a),(2,1,b if (r>chin_r+90 or r<lm[10,1]) and k!='oxh' else np.nan),(0,1,h if not inear and (r<t0 or r>chin_r-20) else np.nan)):
            if np.isnan(val) or r>S*.93: continue
            p=ring(yy,ax,side)
            if p is None: continue
            if abs(val*(1 if ax==2 else side)-p[ax])>.16: continue
            if ax==2: CZ.append(p[None]); DZ.append([val-p[2]]); CY.append(p[None]); DY.append([y-p[1]])
            else:
                for sg in(1,-1): pp=p*[sg,1,1]; CX.append(pp[None]); CY.append(pp[None]); DY.append([y-p[1]]); CX_=val*sg-pp[0]; DXR.append(CX_)
    if c.get('dome'):      # a bald skull: its round top is matched by direction from the middle, not row by row, and the ears stand off as far as in the picture
        top_=min(r for r in prof if not np.isnan(prof[r]).all()); rc=int(lm[[33,263],1].mean()-70); yT=(S-rc)/U; zT=(prof[rc][0]+prof[rc][1])/2; yS=float(inv(yT)); q0,q1=ring(yS,2,-1),ring(yS,2,1); zS=(q0[2]+q1[2])/2; p=X[skin_v]; md=np.abs(p[:,0])<.03; dz,dy=p[:,2]-zS,p[:,1]-yS; an_=np.degrees(np.arctan2(dy,dz)); rd=np.hypot(dz,dy); KL=Vw.im['left'][:,:,3]>128; n_=0; zz_=[]
        lo_=[i_ for i_,(q,w) in enumerate(zip(CZ,DZ))]; keepz=[]      # row by row points of the dome go
        for i_,(q,w) in enumerate(zip(CZ,DZ)):
            qq=np.atleast_2d(q); keepz.append(not(len(qq)==1 and qq[0,1]>yS+.02 and i_>1))
        CZ[:]=[q for q,k_ in zip(CZ,keepz) if k_]; DZ[:]=[q for q,k_ in zip(DZ,keepz) if k_]
        def reach(K,cx,cy,ux,uy):
            t=np.arange(20,900); xx=np.round(cx+ux*t).astype(int).clip(0,S-1); yy=np.round(cy-uy*t).astype(int).clip(0,S-1); q=np.where(K[yy,xx])[0]; return t[q.max()]/U
        r10=int(lm[10,1]); f10s=float(np.degrees(np.arctan2(Q[10,1]-yS,Q[10,2]-zS))); f10t=float(np.degrees(np.arctan2((S-r10)/U-yT,prof[r10][1]-zT))); gang=lambda q:f10t+(q-f10s)*(180-f10t)/(180-f10s); print('  top of the forehead at',round(f10s,1),'->',round(f10t,1),'degrees')
        for a_ in np.arange(f10s+10,180,6.):
            w=md&(np.abs(an_-a_)<5)
            if w.sum()<2: continue
            i_=np.where(w)[0]; j_=i_[rd[i_].argmax()]; t_=np.radians(gang(an_[j_])); R_=np.mean([reach(KL,S/2+zT*U,rc,np.cos(t_),np.sin(t_)),reach(Vw.im['right'][:,:,3]>128,S/2-zT*U,rc,-np.cos(t_),np.sin(t_))]); CZ.append(p[j_][None]); DZ.append([zT+np.cos(t_)*R_-p[j_,2]]); CY.append(p[j_][None]); DY.append([yT+np.sin(t_)*R_-p[j_,1]]); n_+=1
        ax_=np.degrees(np.arctan2(p[:,1]-yS,np.abs(p[:,0]))); rx=np.hypot(p[:,1]-yS,p[:,0]); KF=Vw.im['front'][:,:,3]>128
        for a_ in np.arange(8,88,7.):
            w=np.where(np.abs(ax_-a_)<4)[0]
            if len(w)<2: continue
            j_=w[rx[w].argmax()]; t_=np.radians(ax_[j_]); R_=np.mean([reach(KF,S/2,rc,np.cos(t_),np.sin(t_)),reach(KF,S/2,rc,-np.cos(t_),np.sin(t_))])
            for sg in(1,-1): pp=np.array([abs(p[j_,0])*sg,p[j_,1],p[j_,2]]); CX.append(pp[None]); DXR.append(np.cos(t_)*R_*sg-pp[0]); CY.append(pp[None]); DY.append([yT+np.sin(t_)*R_-pp[1]])
            n_+=1
        hE=max((lambda x:(x[1]-x[0])/2/U)(runs(KF[r])) for r in range(int(t0),int(t1),4)); hS=half[int(t0)-30]; ex=np.abs(E[:,0]).max(); p_=ring(float(inv((S-(t0-62))/U)),0,1); sx=min(abs(p_[0]),float(np.percentile(np.abs(E[:,0]),8))+.004); wr_=np.array([(lambda x:(x[1]-x[0])/2/U if x is not None else np.nan)(runs(KF[r])) for r in range(S)]); 
        for id_ in(rim,mi[rim]):
            q=X[id_]; f_=np.clip((np.abs(q[:,0])-sx)/max(1e-3,ex-sx),0,1); hr_=np.minimum(hE,np.interp(S-ty_*U,np.arange(S)[~np.isnan(wr_)],wr_[~np.isnan(wr_)])+.004); tx=hS+f_*np.maximum(0,hr_-hS)
            for a1,b1 in zip(q,tx*np.sign(q[:,0])): CX.append(a1[None]); DXR.append(b1-a1[0])
        print('  dome: directions matched',n_,'ears reach',round(hE,3),'skull',round(float(hS),3),'template',round(float(ex),3),round(float(sx),3))
    if c.get('skiphair'):      # the skull under a big head of hair is in no picture: the usual skull, as wide and as deep as his face asks for
        i_=[127,356,234,454,162,389]; kx=float(np.mean(np.abs(G[i_,0]))/np.mean(np.abs(Q[i_,0]))); ez=X[rim,2].mean(); tz0=float(np.mean(tz)); nz=[1,2,164]; kz=float(np.clip((np.nanmean([prof[int(np.clip(lm[i,1],0,S-1))][1] for i in nz])-tz0)/(Q[nz,2].mean()-ez),.85,1.15)); n_=0
        for r in range(int(min(r for r in prof if not np.isnan(prof[r]).all()) if 0 else S-yg[0]*U),int(t0),14):
            y=(S-r)/U; yy=inv(y)
            for ax,side in((2,-1),(2,1),(0,1)):
                p=ring(yy,ax,side)
                if p is None or (ax==2 and side==1 and r>lm[10,1]-6): continue
                CY.append(p[None]); DY.append([y-p[1]])
                if ax==2: CZ.append(p[None]); DZ.append([tz0+(p[2]-ez)*kz-p[2]])
                else:
                    for sg in(1,-1): pp=p*[sg,1,1]; CX.append(pp[None]); DXR.append((kx-1)*pp[0])
                    CY.append((p*[-1,1,1])[None]); DY.append([y-p[1]])
                n_+=1
        nape=next((r for r in range(int(t1)-30,S) if not np.isnan(prof[r][0]) and not np.isnan(prof[r+12][0])),int(t1)+60)
        for r in range(int(t0),int(nape)-44,14):
            y=(S-r)/U; p=ring(inv(y),2,-1)
            if p is not None: CZ.append(p[None]); DZ.append([tz0+(p[2]-ez)*kz-p[2]]); CY.append(p[None]); DY.append([y-p[1]]); n_+=1
        print('  skull under the hair: width',round(kx,3),'depth',round(kz,3),'points',n_)
    # sideways: camera x = cos x + sin z
    zq=Q[:,2]+0
    fz=RBFInterpolator(np.vstack(CZ)*[1,1,1],np.concatenate([np.ravel(d) for d in DZ]),kernel='thin_plate_spline',smoothing=2e-4)
    z_new=Q[:,2]+fz(Q); xt=(G[:,0]-np.sin(th)*z_new)/np.cos(th); dx=[xt[good]-Q[good,0]]; dx.append(np.array(DXR)); fx=RBFInterpolator(np.vstack(CX),np.concatenate(dx),kernel='thin_plate_spline',smoothing=2e-4); fy=RBFInterpolator(np.vstack(CY),np.concatenate([np.ravel(d) for d in DY]),kernel='thin_plate_spline',smoothing=2e-4)
    start.prof,start.half=prof,half
    # symmetric warp
    f=lambda g,sg:(g(X)+sg*g(X*[-1,1,1]))/2; Y=X+np.stack([f(fx,-1),f(fy,1),f(fz,1)],1)
    # points seen in the side picture as well set the depth of eye corners, mouth corners and nostrils, each only around itself
    PAIRS={130:359,226:446,61:291,129:358,64:294,70:300,48:278,98:327,46:276}; sm_={i:p for i,p in c.get('side',{}).items() if not start.far[i] and not start.far[PAIRS[i]]}
    if sm_:
        for _ in range(3):
            Qy=(Y[tf]*tw[...,None]).sum(1); I_=[j for i_ in sm_ for j in(i_,PAIRS[i_])]; tz_=np.array([(sm_[i_][0]-S/2)/U for i_ in sm_ for j in(0,1)]); C_=Qy[I_]; dz_=tz_-C_[:,2]; md_=[1,2,164,0,13,17,18,200,152,6,8,168]; C_=np.vstack([C_,Qy[md_]]); dz_=np.r_[dz_,np.zeros(len(md_))]
            if _==0: print('  side points off by',dict(zip(I_[::2],np.round(dz_[:len(I_)][::2],3))))
            K_=np.exp(-((C_[:,None]-C_[None])**2).sum(2)/(2*.075**2)); w_=np.linalg.solve(K_+.03*np.eye(len(K_)),dz_); Y[:,2]+=np.exp(-((Y[:,None]-C_[None])**2).sum(2)/(2*.075**2))@w_
    return Y,s,Vw,sk,hd,body,iscav,lm,G,tf,tw,good,mi,X
DXR=[]
CUT={'toneh':(1180,1380),'dachamanh':(1050,1200),'tonyth':(925,1130),'oxh':(890,1130)}; RIMR={'toneh':1500,'dachamanh':1250,'tonyth':1210,'oxh':1010}; NECKD={'oxh':.47}; RIMB={'toneh':1350,'dachamanh':1200,'tonyth':1180,'oxh':970}
def both(n,v): return {n+'Left':v,n+'Right':v}
ACTS=[{**both('eyeBlink',1.)},
      {'jawOpen':1.,**both('mouthStretch',.45),**both('mouthUpperUp',.75),**both('mouthLowerDown',.6),**both('noseSneer',.9),**both('cheekSquint',.6),**both('browDown',.35),**both('eyeSquint',.35)},                 # battle cry
      {'jawOpen':.30,**both('mouthStretch',1.),**both('mouthUpperUp',.85),**both('mouthLowerDown',.9),**both('noseSneer',1.),**both('cheekSquint',1.),**both('eyeSquint',1.),'browInnerUp':.55},                        # pain, teeth together
      {'jawOpen':.42,'mouthFunnel':.35,'browInnerUp':1.,**both('browOuterUp',1.),**both('eyeWide',1.)},                                                                                                                # surprise
      {'mouthSmileLeft':1.,'mouthSmileRight':.55,'cheekSquintLeft':.7,'cheekSquintRight':.3,'mouthDimpleLeft':.5,'browOuterUpLeft':.5}]                                                                                    # smirk
def sub(F,n,A):
    """each triangle into four; returns new triangles and the averaging of every per-corner table"""
    E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); e,inv=np.unique(E,axis=0,return_inverse=True); q=inv.reshape(3,-1).T+n
    return np.vstack([np.stack([F[:,0],q[:,0],q[:,2]],1),np.stack([F[:,1],q[:,1],q[:,0]],1),np.stack([F[:,2],q[:,2],q[:,1]],1),q]),[np.concatenate([a,(a[e[:,0]]+a[e[:,1]])/2]) for a in A]
def smoothsub(F,n,A):
    """Loop subdivision matrix"""
    E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); opp=np.concatenate([F[:,2],F[:,0],F[:,1]]); s=np.sort(E,1); e,inv,cnt=np.unique(s,axis=0,return_inverse=True,return_counts=True); inv=inv.ravel(); m=len(e); q=inv.reshape(3,-1).T+n
    F2=np.vstack([np.stack([F[:,0],q[:,0],q[:,2]],1),np.stack([F[:,1],q[:,1],q[:,0]],1),np.stack([F[:,2],q[:,2],q[:,1]],1),q]); 
    inner=cnt==2; w=np.where(inner,3/8,1/2); O_=sp.coo_matrix((np.where(inner[inv],1/8,0),(inv,opp)),(m,n)); ed=sp.coo_matrix((np.r_[w,w],(np.r_[np.arange(m)]*1 if False else np.r_[np.arange(m),np.arange(m)],np.r_[e[:,0],e[:,1]])),(m,n))+O_
    be=e[~inner]; isb=np.zeros(n,bool); isb[be.ravel()]=True; A1=sp.coo_matrix((np.ones(2*m),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); k=np.asarray(A1.sum(1)).ravel(); b=np.where(k==3,3/16,3/(8*np.maximum(k,1))); vi=sp.diags(np.where(isb,0,1-k*b))+sp.diags(np.where(isb,0,b))@A1; Ab=sp.coo_matrix((np.ones(2*len(be)),(np.r_[be[:,0],be[:,1]],np.r_[be[:,1],be[:,0]])),(n,n)).tocsr(); vb=sp.diags(np.where(isb,.75,0))+sp.diags(np.where(isb,.125,0))@Ab
    M=sp.vstack([(vi+vb).tocsr(),ed.tocsr()]).tocsr(); return F2,[M@a for a in A]
def finer(l,F,n):
    """a loop after subdivision: old corners and the new ones between them"""
    E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); e=np.unique(E,axis=0); key=e[:,0]*(n+1)+e[:,1]; a,b=l,np.roll(l,-1); s=np.sort(np.stack([a,b],1),1); i=np.searchsorted(key,s[:,0]*(n+1)+s[:,1]); assert (key[i]==s[:,0]*(n+1)+s[:,1]).all(); o=np.empty(2*len(l),int); o[::2]=l; o[1::2]=n+i; return o
def lidmarks(k,X,LP,Vw,lm,w_eye=40.,w_mouth=12.):
    S=Vw.S; w=white(k); out=[]; P=np.column_stack([X@AX['front']*U+S/2,S-X[:,1]*U])
    for l,q in zip(LP[:2],w):
        if q is None: continue
        A,p0,p1=arcs(np.column_stack([P[l,0],-P[l,1]])); B,q0,q1=arcs(np.column_stack([q[:,0],-q[:,1]])); gx=np.linspace(p0[0],p1[0],20); u=np.clip((P[l,0]-p0[0])/(p1[0]-p0[0]),0,1); up=-P[l,1]>=np.interp(P[l,0],gx,(np.interp(gx,A[0][:,0],A[0][:,1])+np.interp(gx,A[1][:,0],A[1][:,1]))/2); x=q0[0]+u*(q1[0]-q0[0]); y=np.where(up,np.interp(x,B[0][:,0],B[0][:,1]),np.interp(x,B[1][:,0],B[1][:,1])); y=(y+np.roll(y,1)+np.roll(y,-1))/3; out.append(('front',np.stack([l]*3,1),np.tile([1.,0,0],(len(l),1)),np.column_stack([x,-y]),w_eye))
    l=LP[2]; il=lm[[78,95,88,178,87,14,317,402,318,324,308]]; iu=lm[[78,191,80,81,82,13,312,311,310,415,308]]; ml=(il+iu)/2; x0,x1=P[l,0].min(),P[l,0].max(); u=(P[l,0]-x0)/(x1-x0); x=ml[0,0]+u*(ml[-1,0]-ml[0,0]); y=np.interp(x,ml[:,0],ml[:,1]); out.append(('front',np.stack([l]*3,1),np.tile([1.,0,0],(len(l),1)),np.column_stack([x,y]),w_mouth)); return out
def eyemarks(k,Y,F,sk,Vw,lm):
    """lid edges and mouth line onto the picture"""
    S=Vw.S; L=[l for l in loops(F,sk) if len(l)>8]; w=white(k); out=[]; info={}
    P=np.column_stack([Y@AX['front']*U+S/2,S-Y[:,1]*U]); 
    eyes=[]
    for a,b in((33,133),(362,263)):
        c=(lm[a,:2]+lm[b,:2])/2; j=min(range(len(L)),key=lambda i:np.linalg.norm(P[L[i]].mean(0)-c)); eyes.append(L[j])
    for j,(l,q) in enumerate(zip(eyes,w)):
        if q is None: info['eye%d'%j]=(l,None); continue
        A,p0,p1=arcs(np.column_stack([P[l,0],-P[l,1]])); B,q0,q1=arcs(np.column_stack([q[:,0],-q[:,1]])); u=(P[l,0]-p0[0])/(p1[0]-p0[0]); up=-P[l,1]>=np.interp(P[l,0],np.linspace(p0[0],p1[0],20),(np.interp(np.linspace(p0[0],p1[0],20),A[0][:,0],A[0][:,1])+np.interp(np.linspace(p0[0],p1[0],20),A[1][:,0],A[1][:,1]))/2); X=q0[0]+u*(q1[0]-q0[0]); y=np.where(up,np.interp(X,B[0][:,0],B[0][:,1]),np.interp(X,B[1][:,0],B[1][:,1])); e=np.minimum(u,1-u); t=np.column_stack([X,-y]); 
        out.append(('front',np.stack([l]*3,1),np.tile([1.,0,0],(len(l),1)),t,40.)); info['eye%d'%j]=(l,q)
    c=lm[[13,14],:2].mean(0); j=min((i for i in range(len(L)) if all(L[i] is not e for e in eyes)),key=lambda i:np.linalg.norm(P[L[i]].mean(0)-c)+(0 if len(L[i])<120 else 1e3)); l=L[j]; info['mouth']=l
    il=lm[[78,95,88,178,87,14,317,402,318,324,308]]; iu=lm[[78,191,80,81,82,13,312,311,310,415,308]]; ml=(il+iu)/2; x0,x1=P[l,0].min(),P[l,0].max(); u=(P[l,0]-x0)/(x1-x0); X=ml[0,0]+u*(ml[-1,0]-ml[0,0]); y=np.interp(X,ml[:,0],ml[:,1]); out.append(('front',np.stack([l]*3,1),np.tile([1.,0,0],(len(l),1)),np.column_stack([X,y]),12.)); return out,info
def build(k,m,levels=(8,5),log=False):
    DXR.clear(); c=CH[k]; ph=dict(gender=0.,age=.66,muscle=1.,weight=1.,height=.6,proportions=.6,african=0.,asian=0.,caucasian=0.); ph.update(c['ph']); V,H=ann75.rest(ph); F=m.faces.numpy().astype(int); Y,s,Vw,sk,hd,body,iscav,lm,G,tf,tw,good,mi,X=start(k,V,H,F,m); S=Vw.S
    # the head piece ends in a slanted ring round the upper neck; from there a clean tube runs down into the collar
    ls=eyemarks(k,Y,F,sk,Vw,lm); rb,rf=CUT[k]; prof,half=start.prof,start.half; zz=[prof[r][0] for r in range(rb-60,rb+60) if not np.isnan(prof[r][0])]; zb=np.mean(zz); zf_=[prof[r][1] for r in range(rf-40,rf+40) if not np.isnan(prof[r][1])]; zf=np.mean(zf_) if zf_ and k!='oxh' else zb+NECKD.get(k,.5); row=S-Y[:,1]*U; cut=rb+(rf-rb)*(Y[:,2]-zb)/(zf-zb); keep=(row<cut)&(np.abs(Y[:,0])<.7); l0=lab_(F,len(V)); eyes_=np.unique(l0[~body]); f=keep[F].all(1)&body[F].all(1)
    for _ in range(4):
        c_=np.bincount(F[f].ravel(),minlength=len(V)); f&=(c_[F]>1).all(1)
    l2=lab_(F[f],len(V)); hc=np.bincount(l2[F[f].ravel()]).argmax(); f&=(l2[F[:,0]]==hc); L=[l for l in loops(F,f)]; ring0=max(L,key=lambda l:np.ptp(Y[l][:,0])+np.ptp(Y[l][:,2])); f|=np.isin(l0[F[:,0]],eyes_)
    u=np.unique(F[f]); mp=-np.ones(len(V),int); mp[u]=np.arange(len(u)); F1=mp[F[f]]; b1=body[u]; X1=Y[u]
    # tube
    R0=mp[ring0]; P0=X1[R0]; n0=len(R0); rows=np.arange(S); good_r=[r for r in rows if not np.isnan(half[r]) and not np.isnan(prof[r][0]) and r>rb-40 and r<RIMR[k]]; hr=np.array([half[r] for r in good_r]); zg=[r for r in good_r if r<RIMB[k]]; z0r=np.interp(good_r,zg,[prof[r][0] for r in zg]); g1=[r for r in good_r if not np.isnan(prof[r][1])] if k!='oxh' else []; z1r=np.interp(good_r,g1,[prof[r][1] for r in g1]) if g1 else z0r+NECKD[k]
    sm=lambda a:np.convolve(np.pad(a,20,'edge'),np.ones(41)/41,'valid'); hr,z0r,z1r=sm(hr),sm(z0r),sm(z1r); NR=9; end=RIMR[k]+70; an=np.arctan2(P0[:,0],P0[:,2]-(np.interp(S-P0[:,1]*U,good_r,z0r)+np.interp(S-P0[:,1]*U,good_r,z1r))/2); extra=[]; 
    for i in range(1,NR+1):
        q=i/NR; r=(S-P0[:,1]*U)*(1-q)+end*q; rr=np.clip(r,good_r[0],good_r[-1]); h=np.interp(rr,good_r,hr); za=np.interp(rr,good_r,z0r); zb_=np.interp(rr,good_r,z1r); c0=(za+zb_)/2; d0=(zb_-za)/2; e=2.3; k0=(np.abs(np.sin(an))**e/h**e+np.abs(np.cos(an))**e/d0**e)**(-1/e); T=np.column_stack([np.sin(an)*k0,(S-r)/U,c0+np.cos(an)*k0]); w=np.clip(q*2.2,0,1); w=w*w*(3-2*w); B=P0.copy(); B[:,1]=T[:,1]; extra.append(B*(1-w)+T*w)
    base_=len(X1); X1=np.vstack([X1]+extra); nf=[]; ids=[R0]+[base_+i*n0+np.arange(n0) for i in range(NR)]
    for a_,b_ in zip(ids[:-1],ids[1:]):
        j=np.arange(n0); j2=(j+1)%n0; nf+=[np.stack([a_[j],b_[j],a_[j2]],1),np.stack([a_[j2],b_[j],b_[j2]],1)]
    nf=np.vstack(nf); 
    # same winding as the rest: a neighbour walks the shared edge the other way
    e0=set(map(tuple,np.concatenate([F1[:,[0,1]],F1[:,[1,2]],F1[:,[2,0]]]))); 
    if (nf[0][0],nf[0][1]) in e0 or (nf[0][2],nf[0][0]) in e0: nf=nf[:,::-1]
    F1=np.vstack([F1,nf]); nx=len(X1)-len(u); b1=np.r_[b1,np.ones(nx,bool)]
    def rem(t): return mp[t]
    LP=[mp[ls[1]['eye0'][0]],mp[ls[1]['eye1'][0]],mp[ls[1]['mouth']]]; ok=good&(mp[tf]>=0).all(1); face_=('front',mp[tf[ok]],tw[ok],lm[ok,:2],.25); PAIRS={130:359,226:446,61:291,129:358,64:294,70:300,48:278,98:327,46:276}; side_=[]; sm_={i:p for i,p in c.get('side',{}).items() if good[i] and good[PAIRS[i]]}; ia=np.array([i for i in sm_ if (mp[tf[i]]>=0).all()],int); sg_=c.get('sidegain',3.)
    if len(ia): pa=np.array([sm_[i] for i in ia],float); ib=np.array([PAIRS[i] for i in ia]); side_=[('left',mp[tf[ia]],tw[ia],pa,sg_),('right',mp[tf[ib]],tw[ib],np.column_stack([S-pa[:,0],pa[:,1]]),sg_)]
    V0_=np.vstack([V[u],np.repeat(V[u][R0][None],NR,0).reshape(-1,3)]); tube=np.r_[np.zeros(len(u)),np.repeat(np.arange(1,NR+1)/NR,n0)]; T=dict(V0=V0_,cav=np.r_[iscav[u],np.zeros(nx,bool)][:,None]*1.,body=b1[:,None]*1.)                   # eyeballs and tongue stay out of it
    acts=np.concatenate([ann75.rest(ph,act=a)[0]-V for a in ACTS],1); acts=np.vstack([acts[u],np.zeros((nx,acts.shape[1]))]); tabs=[X1,T['V0'],T['cav'],T['body'],tube[:,None],acts]
    for lv,it in enumerate(levels):
        n_=len(tabs[0]); LP=[finer(l,F1,n_) for l in LP]; F1,tabs=smoothsub(F1,n_,tabs); mk=lidmarks(k,tabs[0],LP,Vw,lm)+[face_]+side_
        # marks refer to old corners, which stay first in the list
        Xc=tabs[0]; bd=tabs[3][:,0]>.5; fr=bd*1.; Xc=fit(Xc,F1,Vw,fr,it=it,k_n=.85,w_s=(3.,1.)[lv],w_a=.02,smooth=(.05,.02)[lv],marks=mk,noedge={'front':ear(tabs,Vw,k),'back':ear(tabs,Vw,k)},near=(34,14)[lv],log=log); tabs[0]=Xc
    import pickle; pickle.dump((Xc,F1,LP,tabs,s),open(O+k+'_seat.pkl','wb'))
    Xc,balls,kill=seteyes(Xc,F1,LP,tabs,s,thick=c.get('lid',.012),pc=c.get('eyeback',22),big=c.get('eyebig',1.),firm=c.get('eyefirm',0)); Xc=shut(Xc,F1,LP[2],tabs); F1=F1[~kill[F1].any(1)]; return Xc,F1,tabs,Vw,s,LP,dict(balls=balls,u=u,mp=mp,V=V,H=H,F=F,Y=Y,ph=ph,lm=lm,hd=hd)
def ball(C,r,nu=28,nv=18):
    """a round eye, pole forward"""
    P=[[0,0,1.]]; F=[]
    for i in range(1,nv):
        t=np.pi*(i/nv)**1.15; P+=[[np.sin(t)*np.cos(2*np.pi*j/nu),np.sin(t)*np.sin(2*np.pi*j/nu),np.cos(t)] for j in range(nu)]
    P.append([0,0,-1.]); n=len(P)
    for j in range(nu): F.append([0,1+j,1+(j+1)%nu])
    for i in range(nv-2):
        for j in range(nu): a,b,c,d=1+i*nu+j,1+i*nu+(j+1)%nu,1+(i+1)*nu+j,1+(i+1)*nu+(j+1)%nu; F+=[[a,c,b],[b,c,d]]
    for j in range(nu): F.append([1+(nv-2)*nu+j,n-1,1+(nv-2)*nu+(j+1)%nu])
    return np.array(P)*r+C,np.array(F)
def shut(X,F,l,tabs,wide=.055):
    """both lips meet on one clean line"""
    P=X[l]; a,b=P[:,0].argmin(),P[:,0].argmax(); i,j=sorted((a,b)); q1=np.arange(i,j+1); q2=np.r_[np.arange(j,len(l)),np.arange(0,i+1)]; q1=q1[np.argsort(P[q1,0])]; q2=q2[np.argsort(P[q2,0])]; g=np.linspace(P[a,0],P[b,0],81); f=lambda q:np.stack([np.interp(g,P[q,0],P[q,k]) for k in(1,2)],1); M=(f(q1)+f(q2))/2; e0,e1=.25*M[0]+.75*(2*M[9]-M[18]),.25*M[-1]+.75*(2*M[-10]-M[-19]); M=M.copy(); r_=np.clip(1-np.arange(81)/9.,0,1)[:,None]; M+=(e0-M[0])*r_+(e1-M[-1])*r_[::-1]; u=np.linspace(0,1,81)[:,None]; B=e0*(1-u)+e1*u; Q=M-B; Q=np.vstack([-Q[::-1],Q[1:],-Q[::-1][1:]]); k=np.exp(-(np.arange(-14,15)/6.)**2); k/=k.sum(); Q=np.stack([np.convolve(Q[:,z],k,'same') for z in(0,1)],1)[80:161]; M=B+Q; D=np.zeros_like(X); 
    for z in(0,1): D[l,z+1]=np.interp(P[:,0],g,M[:,z])-P[:,z+1]
    fixd=np.zeros(len(X),bool); fixd[l]=True; A=sp.coo_matrix((np.ones(6*len(F)),(np.r_[F[:,0],F[:,1],F[:,1],F[:,2],F[:,2],F[:,0]],np.r_[F[:,1],F[:,0],F[:,2],F[:,1],F[:,0],F[:,2]])),(len(X),len(X))).tocsr(); A.data[:]=1; An=sp.diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A; from scipy.spatial import cKDTree; near=cKDTree(P).query(X)[0]<wide; E=D.copy()
    for _ in range(26): E=An@E; E[fixd]=D[fixd]; E[~near]=0
    X=X+E; q=np.minimum(np.linalg.norm(X-[P[a,0],e0[0],e0[1]],axis=1),np.linalg.norm(X-[P[b,0],e1[0],e1[1]],axis=1)); wc=np.exp(-(q/.020)**2)*(tabs[2][:,0]<=.5)
    for _ in range(24): X=X+(.45*wc)[:,None]*(An@X-X)
    cv=tabs[2][:,0]>.5; inner=near&cv&~fixd; dl=cKDTree(X[l]).query(X[inner])[0]; X[inner,2]=np.minimum(X[inner,2],np.interp(X[inner,0],g,M[:,1])-.003-.85*np.minimum(dl,.03)); return X
def seteyes(X,F,LP,tabs,s,gap=.0035,thick=.012,pc=22,big=1.,firm=0):
    """round eyeballs that touch the lids; lid edges lie on them, lids have some thickness, sockets are left out"""
    from scipy.optimize import least_squares; from scipy.spatial import cKDTree
    V0,cv,bdy=tabs[1],tabs[2][:,0],tabs[3][:,0]; lb=lab_(F,len(X)); n=np.bincount(lb); body_=n.argmax(); A=sp.coo_matrix((np.ones(6*len(F)),(np.r_[F[:,0],F[:,1],F[:,1],F[:,2],F[:,2],F[:,0]],np.r_[F[:,1],F[:,0],F[:,2],F[:,1],F[:,0],F[:,2]])),(len(X),len(X))).tocsr(); A.data[:]=1; An=sp.diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A; X=X.copy(); out=[]
    balls=[i for i in range(len(n)) if i!=body_ and np.ptp(V0[lb==i],0).max()<.046 and np.ptp(V0[lb==i],0).min()>.018]; kill=np.isin(lb,balls); pre=[]
    if firm:      # both eyes sit alike: same height and depth, no deeper than the eye that needs it least
        q0=[]
        for l in LP[:2]:
            c=X[l].mean(0); i=min(balls,key=lambda i:np.linalg.norm(X[lb==i].mean(0)-c)); v=V0[lb==i]; r=np.ptp(v[:,0])/2*s*big; c0=c-[0,0,r*.9]; f=lambda p:np.r_[np.linalg.norm(X[l]-p,axis=1)-(r+gap),.25*(p-c0)[:2]]; C=least_squares(f,c0).x; q=(np.linalg.norm(X-C,axis=1)<r*2.4)&(lb==body_)&(cv<.5); dl=cKDTree(X[l]).query(X[q])[0]; g=r+gap+thick*np.clip(dl/.03,0,1); h=np.hypot(X[q,0]-C[0],X[q,1]-C[1]); k_=(h<g*.93)&(dl>.012); zz=X[q,2][k_]-np.sqrt(g[k_]**2-h[k_]**2); pre.append(C); q0.append(max(0.,C[2]-np.percentile(zz,pc)))
        back=min(min(q0),firm); m_=(pre[0]+pre[1])/2; print('  eyeballs',np.round(pre,4).tolist(),'back by',np.round(q0,4),'->',round(float(back),4)); pre=[np.array([C[0],m_[1],m_[2]-back]) for C in pre]
    for j_,l in enumerate(LP[:2]):
        c=X[l].mean(0); i=min(balls,key=lambda i:np.linalg.norm(X[lb==i].mean(0)-c)); v=V0[lb==i]; r=np.ptp(v[:,0])/2*s*big
        if firm: C=pre[j_]
        else:
            c0=X[l].mean(0)-[0,0,r*.9]; kp=.25; f=lambda p:np.r_[np.linalg.norm(X[l]-p,axis=1)-(r+gap),kp*(p-c0)[:2]]; C=least_squares(f,c0).x; q=(np.linalg.norm(X-C,axis=1)<r*2.4)&(lb==body_)&(cv<.5); dl=cKDTree(X[l]).query(X[q])[0]; g=r+gap+thick*np.clip(dl/.03,0,1); h=np.hypot(X[q,0]-C[0],X[q,1]-C[1]); k_=(h<g*.93)&(dl>.012); zz=X[q,2][k_]-np.sqrt(g[k_]**2-h[k_]**2); C[2]=min(C[2],np.percentile(zz,pc))
        isl=np.zeros(len(X),bool); isl[l]=True
        out.append((C,r)); near=(np.linalg.norm(X-C,axis=1)<r*2.6)&(lb==body_); kill|=near&(cv>.5)&~isl&(np.linalg.norm(X-C,axis=1)<r*2.2)&(X[:,2]<C[2]+r*1.3)
        for rep in range(3):
            d=X-C; e=np.linalg.norm(d,axis=1); dl=cKDTree(X[l]).query(X)[0]; need=r+gap+thick*np.clip(dl/.028,0,1)*(2-np.clip(dl/.028,0,1)); push=np.zeros_like(X); sel=near&(cv<.5)&(e<need)&(X[:,2]>C[2]-.2*r); push[sel]=d[sel]/e[sel,None]*(need-e)[sel,None]; push[l]=d[l]/e[l,None]*(r+gap-e[l])[:,None]; D=push.copy(); fixd=sel|isl
            for _ in range(25): D=An@D; D[fixd]=push[fixd]; D[~near]=0
            X=X+D*((cv<.5)|isl)[:,None]
    return X,out,kill
def ear(tabs,Vw,k):
    """the ears keep their own outline when seen from the front"""
    b0,b1,t0,t1=EARBOX[k]; X=tabs[0]; S=Vw.S; z=X[:,2]*U+S/2; r=S-X[:,1]*U; hx=np.abs(X[:,0]); return (z>b0-14)&(z<b1+14)&(r>t0-14)&(r<t1+14)&(hx>.75*hx[(r>t0)&(r<t1)].max())
def lab_(F,n):
    return trimesh.graph.connected_component_labels(trimesh.Trimesh(np.zeros((n,3)),F,process=False).edges_unique,node_count=n)
if __name__=='__main__':
    m=ann75.model(); out=[]
    for k in sys.argv[1:]:
        t0=time.time(); X,F,tabs,Vw,s,info,a=build(k,m,log=True); print(k,len(X),len(F),round(time.time()-t0,1),'s'); r=[]; g=(tabs[2][:,0]<.5)|True; 
        np.savez(O+k+'_h1.npz',X=X,F=F,V0=tabs[1],cav=tabs[2][:,0],body=tabs[3][:,0],tube=tabs[4][:,0],acts=tabs[5].astype(np.float32),s=s,u=a['u'],Y=a['Y'],V=a['V'],F0=a['F'],eye0=info[0],eye1=info[1],mouth=info[2],mp=a['mp'],eyeC=np.array([b[0] for b in a['balls']]),eyeR=np.array([b[1] for b in a['balls']]))
        for v in VIEW: r.append(cv2.resize(shade(X,F,v,Vw.S,Vw.by[v]),(900,900),interpolation=cv2.INTER_AREA))
        im=np.vstack([np.hstack(r[:2]),np.hstack(r[2:])]); cv2.imwrite(f'/tmp/h_{k}.jpg',im)
