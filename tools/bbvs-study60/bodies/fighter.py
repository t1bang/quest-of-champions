# fighter.py id [...] : the full bake. body + physically draped outfit in the fighter's own stance + 6 pose layers + carried details
import sys; sys.path.insert(0,'/home/claude/w73/bake'); sys.path.insert(0,'/home/claude/bodies/view')
from make import *; from poses import key,features; import gzip
GUARD=json.load(open(W73+'guards.json')); NK=6
JACK={4800,648,870,432,288,1122,480,240,924,5040,660,930,2736}
def med(o,ids):
    v=np.isin(o.pid,list(ids)); return np.median(o.C[v],0) if v.any() else None
def find(o,bone,n,tag=None,kind=None): return [i for i,p in enumerate(o.parts) if p[0]==bone and p[4]==n and (tag is None or p[2]==tag) and (kind is None or p[1]==kind)]
def edgeline(o):
    """half width of the jacket opening against height, from the old front bands (old rest coords)"""
    ids=find(o,'Chest',648) or find(o,'Chest',930) or find(o,'Chest',3636); 
    if not ids: return None
    v=np.isin(o.pid,ids); P=o.P[v]; ys=np.linspace(P[:,1].min(),P[:,1].max(),12); x=np.array([np.median(np.abs(P[np.abs(P[:,1]-y)<.03,0])) if (np.abs(P[:,1]-y)<.03).any() else np.nan for y in ys]); k=~np.isnan(x); return ys[k],x[k]
# ---------- garments
def jacket(s,Po,o,ribhem=False,tuck=0,open=0,sleeve=1.9,fit=1.06,hem=.955,thick=.013,neck='crew',edge=None,long=0.,crop=0.,cuffs=True,**k):
    N=dict(crew=s.neck(1.605,1.655,.088),stand=s.neck(1.60,1.655,.084),shirt=s.neck(1.585,1.655,.086),v=s.neck(1.45,1.655,.092,v=True),hood=s.neck(1.590,1.650,.090),gi=s.neck(1.50,1.655,.088,v=True))[neck]; hem=hem-long+crop
    arm=s.hole(at=.006) if sleeve<=0 else s.sleeve(sleeve); F=[N,arm,s.y-hem+3*np.maximum(0,s.aw-.5)]
    if open:
        R=s.S@Po; xe=np.interp(R[:,1],edge[0],edge[1]) if edge is not None else .02+.05*open; xe=xe*(1. if open is True else 1.); front=sm(-.01,.03,R[:,2]); F.append(np.abs(R[:,0])-xe*front+(1-front)*.3+3*np.maximum(0,s.aw-.25))   # the opening is a cut in the body panel only, never in a sleeve
    g=s.cutout(np.minimum.reduce(F)); ez=s.torso_ease(g,1.05*fit,1.0*fit,1.0*fit); T,r=s.rarm; R_=np.interp(np.clip(g.arm,0,2),T,r); bi=r[(T>.35)&(T<.75)].max(); fa=r[(T>1.1)&(T<1.5)].max(); wr=np.interp(1.9,T,r)
    if sleeve>1: q_=k.get('arm',1.); tg=np.interp(g.arm,[0,.5,1,1.5,1.78,1.9],[bi*1.16*fit,bi*1.14*fit*(1+q_)/2,bi*1.08*fit*q_,fa*1.22*fit*q_,fa*1.14*fit*q_,wr*(1.22 if cuffs else 1.45)]); svv=.085*q_**3
    else: tg=np.full(len(g.X0),bi*1.16*fit); svv=.02
    es=np.maximum(1.03,tg/np.maximum(.02,R_)); w=sm(.35,.9,g.aw); g.su=ez*(1-w)+es*w; g.sv=1.012+svv*w; g.thick=np.full(len(g.X0),thick)+.011*sm(1.13,1.07,g.X0[:,1])*(g.aw<.3); g.loops=loops(g.F); pin=np.zeros(len(g.X0))
    bd=np.unique(boundary(g.F)); nk=bd[(g.X0[bd,1]>1.56)&(np.abs(g.X0[bd,0])<.13)&(g.aw[bd]<.3)]; pin[nk]=.35
    if sleeve>1 and cuffs:
        q=g.arm>sleeve-.10; pin[q&(g.aw>.8)]=.22; wb=bd[(g.aw[bd]>.8)]; pin[wb]=.45
    if ribhem:
        q=(g.X0[:,1]<hem+.052)&(g.aw<.3); wv=sm(hem+.075,hem+.045,g.X0[:,1])*(g.aw<.3); hb=np.interp(hem+.02,s.ys,s.H)*1.03/np.interp(g.X0[:,1],s.ys,s.G); g.su=g.su*(1-wv)+hb*wv; pin[q]=np.maximum(pin[q],.10); g.sv=np.where(g.aw<.3,g.sv*1.05,g.sv); g.thick=g.thick-.004*wv
    if tuck: q=(g.aw<.3); pin=np.maximum(pin,.75*sm(1.118,1.098,g.X0[:,1])*q); g.thick=np.where(q,g.thick-.011*sm(1.13,1.07,g.X0[:,1]),g.thick)   # held at the waistband, full above it
    g.pin=pin; g.kind='top'; return g
def pants2(s,kd,o,**k):
    if kd=='tight': return pants(s,'tight')
    return pants(s,kd,**k)
def bra(s,crop=0,**k):
    lo=1.335 if crop else 1.30; n=s.neck(1.50,1.56,.125); st=np.maximum(.150-s.ax,(s.yap+.004-s.y)-2*np.maximum(0,s.aw-.3)); g=s.cutout(np.minimum.reduce([n,st,s.y-lo,s.hole(at=-.03)])); g.su=np.full(len(g.X0),.985); g.sv=.99; g.thick=np.full(len(g.X0),.0045); g.pin=np.zeros(len(g.X0)); bd=np.unique(boundary(g.F)); g.pin[bd]=.3; g.kind='top'; g.loops=loops(g.F); return g
def tank(s,fit=1.0,hem=.975,**k):
    n=s.neck(1.475,1.57,.118); st=np.maximum((.158-s.ax)+.10*np.clip(s.y-1.56,-.1,.1),(s.yap-.02-s.y)-2*np.maximum(0,s.aw-.3)); g=s.cutout(np.minimum.reduce([n,st,s.y-hem,s.hole(at=-.03)])); g.su=s.torso_ease(g,1.005*fit,.93*fit,.97*fit); g.sv=1.01; g.thick=np.full(len(g.X0),.0055); g.pin=np.zeros(len(g.X0)); bd=np.unique(boundary(g.F)); q=bd[g.X0[bd,1]>1.40]; g.pin[q]=.22; g.kind='top'; g.loops=loops(g.F); return g
# ---------- collars, hoods, lapels. all are built on the finished cloth in every pose layer
def rim(g,s,which='neck'):
    """ordered edge points round the neck: angle, index"""
    bd=np.unique(boundary(g.F)); X=g.X0[bd]; q=(X[:,1]>1.52)&(np.hypot(X[:,0],X[:,2]-.01)<.175)&(g.aw[bd]<.45); i=bd[q]; a=np.arctan2(g.X0[i,0],g.X0[i,2]-.012); a=np.where(a<0,a+2*np.pi,a); o=np.argsort(a); return a[o],i[o]
def sheet_grid(P,close=False):
    """grid (m,k,3) -> verts, faces"""
    m,k=P.shape[:2]; V=P.reshape(-1,3); F=[]; r=m if close else m-1
    i=np.arange(r)[:,None]; j=np.arange(k-1)[None]; a=(i*k+j).ravel(); b=(((i+1)%m)*k+j).ravel(); F=np.concatenate([np.stack([a,b,b+1],1),np.stack([a,b+1,a+1],1)]); return V,F
def resample(a,Y,A): return np.stack([np.interp(A,a,Y[:,k]) for k in range(Y.shape[1])],1)
class Extra: pass
def collar(g,s,kind,X,N,h=None,closed=True,opt={}):
    """returns (V,F,weights,rest index) for the collar on cloth shape X (bind space) with normals N"""
    a,i=rim(g,s); cx=np.array([0,0,.012]); p=X[i]; n=N[i]; E=nrm(np.stack([np.sin(a),np.zeros(len(a)),np.cos(a)],1)); up=np.array([0,1.,0]); gp=opt.get('gap',0); full=closed and not gp; A=np.linspace(0,2*np.pi,73)[:-1] if full else np.linspace(a[0]+gp,a[-1]-gp,64); aa=np.r_[a-2*np.pi,a,a+2*np.pi]; W3=lambda Y:np.concatenate([Y,Y,Y])
    P=resample(aa,W3(p),A) if full else resample(a,p,A); Nn=nrm(resample(aa,W3(n),A) if full else resample(a,n,A)); 
    for _ in range(3): P=(np.roll(P,1,0)+2*P+np.roll(P,-1,0))/4 if full else np.concatenate([P[:1],(P[:-2]+2*P[1:-1]+P[2:])/4,P[-1:]])
    E=np.stack([np.sin(A),0*A,np.cos(A)],1); fr=(1+np.cos(A))/2; bk=1-fr; U=nrm(up*1.0-E*.22+0*E); L=[]
    if kind=='rib': H=.013; prof=[(P+Nn*.0030-U*.009),(P+Nn*.0042-U*.002),(P+E*.0038+U*H*.6),(P+E*.0015+U*H),(P-E*.0022+U*H*.8),(P-E*.0040-U*.004)]
    elif kind=='stand':
        H=(h or .050)*(1-.12*fr)[:,None]; out=.004+.016*fr[:,None]; prof=[P+Nn*.004-U*.008,P+E*.006+U*H*.25,P+E*(.006+out*.6)+U*H*.7,P+E*(.005+out)+U*H,P+E*(.001+out)+U*(H+.002),P+E*(-.002+out*.7)+U*H*.65,P-E*.005+U*H*.2,P-E*.006-U*.006]
    elif kind=='shirt':
        h1=(.030-.008*fr)[:,None]; d=np.minimum(A-A[0],A[-1]-A) if not full else np.minimum(A,2*np.pi-A); LL=(.050+.040*np.exp(-((d-.16)/.22)**2))[:,None]; T=P+U*h1+E*.004; dn=nrm(E*.62-up*.78); sp_=np.sign(np.sin(A))[:,None]*np.array([1.,0,0]); tip=np.exp(-(d/.20)**2)[:,None]; end=T+dn*LL+E*.010+sp_*.012*tip; mid=(T+end)/2+E*.012+up*.004
        prof=[P-E*.004-U*.004,P-E*.003+U*h1*.6,T-E*.004+U*.002,T+U*.004,T+E*.006+U*.001,(T+mid)/2+E*.004,mid,(mid+end)/2+E*.001,end,end-E*.004-U*.002,(mid+end)/2-E*.006]
    elif kind=='hood':
        r=1+.05*np.sin(5*A+.6)*bk; H=((.016+.050*bk+.018*np.sin(A)**2)*r)[:,None]; O=((.014+.034*bk+.020*np.sin(A)**2)*r)[:,None]; B=((.026+.062*bk+.026*np.sin(A)**2)*r)[:,None]; D=((.030+.105*bk**1.5)*r)[:,None]
        prof=[P-E*.006-up*.012,P+E*.000+up*H*.45,P+E*O*.35+up*H*.92,P+E*O+up*H,P+E*(O*.4+B*.6)+up*H*.72,P+E*B+up*H*.22,P+E*B*1.02-up*D*.30,P+E*B*.92-up*D*.66,P+E*B*.62-up*D*.94,P+E*B*.25-up*D*.96]
    elif kind=='gi': return None
    G=np.stack([np.broadcast_to(q,P.shape) for q in prof],1); 
    # keep the sheet outside the cloth
    V,F=sheet_grid(G,full); near=np.repeat(np.arange(len(A)),G.shape[1]); idx=i[np.array([np.argmin(np.abs(np.angle(np.exp(1j*(a-A[k]))))) for k in range(len(A))])][near]; return V,F,idx
def fold_out(V,F,X,Fx,lift=.004,span=None):
    """push sheet vertices to stay in front of cloth X"""
    N=vnorm(X,Fx); t,b,d=nearest(X,Fx,V,maxd=.05); f=Fx[np.maximum(t,0)]; p=np.einsum('vk,vkj->vj',b,X[f]); n=nrm(np.einsum('vk,vkj->vj',b,N[f])); s=((V-p)*n).sum(1); q=(t>=0)&(s<lift); V=V.copy(); V[q]+=n[q]*(lift-s[q])[:,None]; return V
def lapel(g,X,N,edge_idx,side,w0=.075,y0=1.30,y1=1.62,notch=True,biker=False):
    """leaf folded back from the front edge of an open jacket. edge_idx ordered bottom to top"""
    P=X[edge_idx]; n=N[edge_idx]; y=g.X0[edge_idx,1]; q=(y>y0)&(y<y1); P,n,y=P[q],n[q],y[q]
    if len(P)<6: return None
    o=np.argsort(y); P,n,y=P[o],n[o],y[o]; Y=np.linspace(y[0],y[-1],30); P=resample(y,P,Y); n=nrm(resample(y,n,Y)); 
    for _ in range(4): P=np.concatenate([P[:1],(P[:-2]+2*P[1:-1]+P[2:])/4,P[-1:]])
    tan=nrm(np.gradient(P,axis=0)); inw=nrm(np.cross(n,tan)); inw*=np.sign((inw[:,0]*side).sum()); u=(Y-Y[0])/(Y[-1]-Y[0]); w=w0*np.clip(u/.62,0,1)**.85; 
    if biker: w=w0*(1.18*np.clip(u/.66,0,1)**.8); w=np.where(u>.70,w*(1-.55*np.clip((u-.70)/.06,0,1)),w)
    elif notch: w=np.where(u>.72,w*(1-.50*np.clip((u-.72)/.05,0,1)),w)
    v=np.array([0,.12,.35,.65,.92,1.,.97]); lift=np.array([-.004,.006,.0085,.0075,.0065,.004,.0005]); G=P[:,None]+inw[:,None]*(w[:,None]*v[None])[...,None]+n[:,None]*lift[None,:,None]; V,F=sheet_grid(G); 
    if side<0: F=F[:,::-1]
    idx=np.repeat(np.array([edge_idx[np.argmin(np.abs(g.X0[edge_idx,1]-k))] for k in Y]),len(v)); return V,F,idx
# ---------- assemble
def drape_all(s,g,B,keys,bend,rest_steps=34,st=44,ks=34,mu=.4):
    # the cloth simulation is by far the slowest step: remember it by everything that shapes it
    import hashlib; h=hashlib.sha1(); f32=lambda a:np.round(np.asarray(a,float),5).astype(np.float32).tobytes()
    for a in (g.X0,np.broadcast_to(g.su,(len(g.X0),)),np.broadcast_to(g.sv,(len(g.X0),)),g.thick,g.pin,[bend,rest_steps,st,ks,mu],B.V)+tuple(k.V for k in keys): h.update(f32(a))
    h.update(g.F.astype(np.int32).tobytes()); fn=W73+f'cache/{h.hexdigest()}.npz'; os.makedirs(W73+'cache',exist_ok=True)
    if os.path.exists(fn):
        try: z=np.load(fn)['a'].astype(float); g.X=z[0]; g.K=list(z[1:]); return g
        except Exception as e: print('cache',e)
    _drape(s,g,B,keys,bend,rest_steps,st,ks,mu); t=fn[:-4]+f'.{os.getpid()}.tmp.npz'; np.savez(t,a=np.stack([g.X]+g.K).astype(np.float32)); os.replace(t,fn); return g
def _drape(s,g,B,keys,bend,rest_steps=34,st=44,ks=34,mu=.4):
    sim(s,g,steps=rest_steps,bend=bend,mu=mu); g.X,_=posed(s,g,B,steps=st,bend=bend,mu=mu); g.K=[posed(s,g,k,X=g.X,steps=ks,bend=bend,mu=mu)[0] for k in keys]; return g
def cloth_layer(s,g,Po,kind,tag,col,band=(.016,.0016),lipd=.012):
    bd=np.unique(boundary(g.F)); hem=dist_to(g.X,g.F,bd); R=oldcoords(s.o,s.b,g.X0,g.W); out=[]; n0=len(g.X)
    for X in [g.X]+g.K:
        N=vnorm(X,g.F); Y=X+N*(band[1]*sm(band[0]+.0025,band[0]-.0025,hem))[:,None] if band else X; V,F,W,Rr,inner,bv=lip(Y,g.F,g.W,N,R,depth=lipd); out.append(V)
    l=layer(out[0],F,W,Rr,kind,tag,col,soft=.62,vscale=1.9); l.hem=np.concatenate([hem,np.zeros(2*len(bv))]); l.C[inner]*=.55; l.cr[inner]=.006; l.K=out[1:]; l.inner=inner; l.n0=n0; l.g=g; l.base=out[0][:n0]; l.sway=np.concatenate([sm(.16,.0,hem)*(1-np.minimum(1,g.pin*4)),]*1+[sm(.16,0,0*bv)*(1-np.minimum(1,g.pin[bv]*4))]*2); return l
def unseam(l):
    """sleeve and body keep separate fabric coordinates: double the vertices on the armhole seam"""
    c=(np.abs(l.code)==1); aw=l.W[:,[i for i,n in enumerate(SLOTS) if n[:3]=='Arm' or n[:4] in('Fore','Hand') or any(n.startswith(q) for q in FING)]].sum(1); on=np.abs(aw-.5)<2e-3; f=l.F; sl=np.where(~on[f],aw[f]>.5,False).any(1)|(on[f].all(1)); body=~sl
    if not sl.any() or not body.any(): return l
    sh=np.intersect1d(np.unique(f[sl]),np.unique(f[body])); mp=np.arange(len(l.V)); new=np.arange(len(sh))+len(l.V); mp[sh]=new; F=f.copy(); F[sl]=mp[f[sl]]
    for a in('V','N','C','W','rest','kind','tag','hem','seam','cr','ao','code','sway','inner','cull','bias'):
        if getattr(l,a,None) is not None: setattr(l,a,np.concatenate([getattr(l,a),getattr(l,a)[sh]]))
    l.K=[np.concatenate([k,k[sh]]) for k in l.K]
    for nm in('KN','KC'):
        if getattr(l,nm,None) is not None: setattr(l,nm,[np.concatenate([k,k[sh]]) for k in getattr(l,nm)])
    l.F=F; sg=np.where(l.V[:,0]>0,1,-1); arm=np.zeros(len(l.V),bool); arm[np.unique(F[sl])]=True; l.code=np.where(arm,sg,3*sg); l.seamlock=np.concatenate([sh,new]); return l
def extra_layer(l,parts,kind,tag,col,hemval=None):
    """glue collar sheets built per pose onto a cloth layer. parts: list over poses of (V,F,idx)"""
    V,F,i=parts[0]; W=l.W[i]; r=l.rest[i]+(V-l.V[i])*1.0; e=layer(V,F,W,r,kind,tag,col,soft=.35,vscale=1.6); e.K=[p[0] for p in parts[1:]]; e.sway=np.zeros(len(V)); e.code=l.code[i]; return e
def host_map(o,hosts,ids,rg,anywhere=False):
    pass
if __name__=='__main__': print('lib ok')

def tails(s,l0,Po,B,keys,y1=.50,flare=.17,nu=92,nv=34,bend=7e-7,thick=.020,front=.62,simn=5200):
    """long coat skirts: a sheet hung from the lower edge of the jacket, dropped on the legs in every pose"""
    from garment import drape,edges
    g0=l0.g; bd=np.unique(boundary(g0.F)); q=(g0.aw[bd]<.3)&(g0.X0[bd,1]<np.quantile(g0.X0[bd,1][g0.aw[bd]<.3],.08)+.05); i=bd[q]
    a=np.arctan2(g0.X0[i,0],g0.X0[i,2]-.004); a=np.where(a<0,a+2*np.pi,a); o=np.argsort(a); i=i[o]; a=a[o]
    # keep the lowest point per angle, so the front edges do not climb
    bins=np.linspace(a.min(),a.max(),nu); e=(bins[1]-bins[0]); keep=[]
    for k in range(nu):
        m=np.abs(a-bins[k])<=e*.75
        if m.any(): j=np.where(m)[0]; keep.append(j[np.argmin(g0.X0[i[j],1])])
    keep=np.unique(keep); i=i[keep]; a=a[keep]; A=np.linspace(a.min(),a.max(),nu); rs=lambda Y:np.stack([np.interp(A,a,Y[:,k]) for k in range(Y.shape[1])],1); W0=rs(g0.W[i]); W0/=W0.sum(1,keepdims=True)
    top0=rs(g0.X[i]); tops=[rs(X[i]) for X in [g0.X]+g0.K]; L=top0[:,1].mean()-y1; t=np.linspace(0,1,nv)
    rad=np.stack([np.sin(A),np.zeros(nu),np.cos(A)],1); G=top0[:,None]+t[None,:,None]*L*np.array([0,-1.,0])+(flare*t**1.05)[None,:,None]*rad[:,None]; G[:,:,1]=np.minimum(G[:,:,1],top0[:,None,1]); V,F=sheet_grid(G)
    n=vnorm(V,F); 
    if ((n*np.repeat(rad,nv,0)).sum(1)).mean()<0: F=F[:,::-1].copy()
    g=G_(); g.X0=V; g.F=F; g.N0=vnorm(V,F); m=len(V); g.arm=np.zeros(m); g.aw=np.zeros(m); g.lw=np.zeros(m); g.leg=np.zeros(m); g.A=np.tile([0,1.,0],(m,1)); g.su=np.ones(m); g.sv=np.ones(m); g.thick=np.full(m,thick); g.pin=np.zeros(m); g.kind='top'
    # weights: the waist stays with the hips, lower down each side goes with its own thigh
    tt=np.tile(t,nu); aa=np.repeat(A,nv); fr=np.cos(aa)*.5+.5; side=np.sin(aa); wl=sm(.04,.95,tt)*(.34+.42*fr**.8)*front/.62; L_=sm(-.38,.38,side); W=np.repeat(W0,nv,0)*(1-wl)[:,None]; W[:,SI['Leg0L']]+=wl*L_*.4; W[:,SI['Leg1L']]+=wl*L_*.6; W[:,SI['Leg0R']]+=wl*(1-L_)*.4; W[:,SI['Leg1R']]+=wl*(1-L_)*.6; W[np.arange(0,m,nv)]=W0; g.W=W
    pin=np.zeros(m); r0=np.arange(0,m,nv); pin[r0]=1.; pin[r0+1]=.25; g.pin=pin; Ed=lambda E:np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1); out=[]; prev=V
    for P,tp in zip([B]+keys,tops):
        T=dqblend(prune(W),s.b,P.M); X=prev.copy(); X[r0]=tp; X[r0+1]=tp+(V[r0+1]-V[r0]); tgt=dqdo(T,X); st=dqdo(T,prev if len(out) else V); st+=vnorm(st,F)*.004; Y=drape(st,F,Ed,P.sdf,g.thick,pinT=tgt,pinK=pin,steps=90 if not out else 60,sub=14,bend=bend,mu=.25,damp=.02); Z=smooth(Y,F,2,.5); d=P.sdf(Z)[0]; Z=Z+vnorm(Z,F)*np.maximum(0,thick*.8-d)[:,None]; Z[r0]=tgt[r0]; U=dqun(T,Z); out.append(U); prev=out[0]
    g.X=out[0]; g.K=out[1:]; g.pin=np.repeat(1.,m)*0; col=np.median(l0.C[:l0.n0],0); l=cloth_layer(s,g,Po,2,1,col,band=(.016,.0016),lipd=.018)
    # distance to the free edges only: the waist seam is not a hem
    def seam_free(Fx,Vx,src): 
        fe=np.zeros(m,bool); fe[nv-1::nv]=True; fe[:nv]=True; fe[-nv:]=True; return dist_to(g.X,g.F,np.where(fe)[0])
    h=seam_free(None,None,None); bv=np.unique(boundary(g.F)); l.hem=np.concatenate([h,np.where(np.isin(bv,r0),.12,0),np.where(np.isin(bv,r0),.12,0)]); l.rest=l.rest.copy(); base=np.concatenate([V,V[bv],V[bv]]); l.rest[:,0]=base[:,0]; l.rest[:,1]=base[:,1]; l.rest[:,2]=base[:,2]; l.code=np.full(len(l.V),3.); l.tag=np.full(len(l.V),1.); tb=np.concatenate([tt,tt[bv],tt[bv]]); l.sway=np.clip(tb**1.6,0,1); l.simp=simn; l.coat=True; return l

def coat(s,g0,Po,B,keys,kind,col,y1=.50,flare=.17,nu=92,nv=34,bend=7e-7,thick=.020,front=.62,simn=17000,band=(.016,.0016),blend=.034):
    """one long coat: the skirts are hung from the jacket's own lower edge and sewn to it, so cloth, trim and sway run through without a seam"""
    from garment import drape,edges
    LP=max(loops(g0.F),key=len); lo=g0.X0[LP,1][g0.aw[LP]<.3].min(); on=(g0.X0[LP,1]<lo+.0012)&(g0.aw[LP]<.3); r=int(np.where(~on)[0][0]); LP=np.roll(LP,-r); on=np.roll(on,-r); w=np.where(on)[0]; c=LP[w[0]:w[-1]+1]; assert on[w[0]:w[-1]+1].mean()>.97,on[w[0]:w[-1]+1].mean()
    arc=lambda X:np.r_[0,np.cumsum(np.linalg.norm(np.diff(X,axis=0),axis=1))]; uc=arc(g0.X[c]); uc/=uc[-1]; ut=np.linspace(0,1,nu); rs=lambda Y:np.stack([np.interp(ut,uc,Y[:,k]) for k in range(Y.shape[1])],1)
    W0=rs(g0.W[c]); W0/=W0.sum(1,keepdims=True); top0=rs(g0.X[c]); tops=[rs(X[c]) for X in [g0.X]+g0.K]; A=np.unwrap(np.arctan2(top0[:,0],top0[:,2]-.004)); L=top0[:,1].mean()-y1; t=np.linspace(0,1,nv)
    rad=np.stack([np.sin(A),np.zeros(nu),np.cos(A)],1); G=top0[:,None]+t[None,:,None]*L*np.array([0,-1.,0])+(flare*t**1.05)[None,:,None]*rad[:,None]; V=G.reshape(-1,3); m=len(V); I=np.arange(m).reshape(nu,nv)
    a,b_,c_,d_=I[:-1,:-1].ravel(),I[1:,:-1].ravel(),I[:-1,1:].ravel(),I[1:,1:].ravel(); F=np.concatenate([np.stack([b_,a,c_],1),np.stack([b_,c_,d_],1)])   # same winding as the jacket: the hem runs a to b there, so b to a here
    if (vnorm(V,F)*np.repeat(rad,nv,0)).sum(1).mean()<0: print('coat: winding is inside out')
    tt=np.tile(t,nu); aa=np.repeat(A,nv); fr=np.cos(aa)*.5+.5; side=np.sin(aa); wl=sm(.04,.95,tt)*(.34+.42*fr**.8)*front/.62; L_=sm(-.38,.38,side); W=np.repeat(W0,nv,0)*(1-wl)[:,None]; W[:,SI['Leg0L']]+=wl*L_*.4; W[:,SI['Leg1L']]+=wl*L_*.6; W[:,SI['Leg0R']]+=wl*(1-L_)*.4; W[:,SI['Leg1R']]+=wl*(1-L_)*.6; r0=I[:,0]; W[r0]=W0
    pin=np.zeros(m); pin[r0]=1.; pin[I[:,1]]=.25; Ed=lambda E:np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1); th=np.full(m,thick); out=[]; prev=V
    # merged mesh: jacket + skirt rows below the hem, joined by a strip that uses every hem point
    n0=len(g0.X0); J=lambda j,r:n0+j*(nv-1)+(r-1); T_=[]; i=j=0
    while i<len(c)-1 or j<nu-1:
        if j==nu-1 or (i<len(c)-1 and uc[i+1]<=ut[j+1]): T_.append((c[i+1],c[i],J(j,1))); i+=1
        else: T_.append((c[i],J(j,1),J(j+1,1))); j+=1
    kp=I[:,1:].ravel(); inv=-np.ones(m,int); inv[kp]=n0+np.arange(len(kp)); f=inv[F]; f=f[(f>=0).all(1)]; FM=np.concatenate([g0.F,np.array(T_),f]); WM=np.concatenate([g0.W,W[kp]]); near=dist_to(np.concatenate([g0.X,V[kp]]),FM,c); wb=np.exp(-(near/blend)**2)
    for P,tp,Xj in zip([B]+keys,tops,[g0.X]+g0.K):
        T=dqblend(prune(W),s.b,P.M); X=prev.copy(); X[r0]=tp; X[I[:,1]]=tp+(V[I[:,1]]-V[r0]); tgt=dqdo(T,X); st=dqdo(T,prev if len(out) else V); st+=vnorm(st,F)*.004; Y=drape(st,F,Ed,P.sdf,th,pinT=tgt,pinK=pin,steps=90 if not out else 60,sub=14,bend=bend,mu=.25,damp=.02); Z=smooth(Y,F,2,.5); d=P.sdf(Z)[0]; Z=Z+vnorm(Z,F)*np.maximum(0,thick*.8-d)[:,None]; Z[r0]=tgt[r0]
        if not out: prev=dqun(T,Z)
        TM=dqblend(prune(WM),s.b,P.M); Q=np.concatenate([dqdo(tuple(x[:n0] for x in TM),Xj),Z[kp]])
        for _ in range(3):
            Q=Q+(smooth(Q,FM,45,.5)-Q)*wb[:,None]; d=P.sdf(Q)[0]; Q=Q+vnorm(Q,FM)*(np.maximum(0,.014-d)*(wb>.05))[:,None]
        out.append(dqun(TM,Q))
    g=G_(); mm=n0+len(kp); jn=lambda a,b2:np.concatenate([np.broadcast_to(np.asarray(a,float),(n0,)+np.shape(b2)[1:]) if np.ndim(a)==0 else a,b2]); z=np.zeros(len(kp)); g.X0=np.concatenate([g0.X0,V[kp]]); g.F=FM; g.N0=vnorm(g.X0,FM); g.W=WM
    for q in('arm','aw','lw','leg','pin'): setattr(g,q,jn(getattr(g0,q),z))
    g.A=np.concatenate([g0.A,np.tile([0,1.,0],(len(kp),1))]); g.su=jn(g0.su,z+1); g.sv=jn(g0.sv,z+1); g.thick=jn(g0.thick,z+thick); g.kind='top'; g.S=sp.vstack([g0.S,sp.csr_matrix((len(kp),g0.S.shape[1]))]).tocsr(); g.X=out[0]; g.K=out[1:]; g.n0=n0; g.loops=loops(FM)
    l=cloth_layer(s,g,Po,kind,1,col,band=band,lipd=.018); bv=np.unique(boundary(FM)); src=np.concatenate([np.arange(mm),bv,bv]); tl=src>=n0; tb=np.concatenate([np.zeros(n0),tt[kp]])[src]; l.rest=l.rest.copy(); l.rest[tl]=g.X0[src[tl]]; l.code=l.code.copy(); l.code[tl]=np.where(l.V[tl,0]>0,3,-3); hm=dist_to(g.X,FM,bv)[src]; ya=l.V[:,1]
    l.sway=np.maximum(np.clip(tb**1.6,0,1),.30*sm(.12,0,hm)*sm(1.22,.98,ya)*(1-np.minimum(1,g.pin[src]*4))); l.simp=simn; l.coat=True; l.nt=np.where(tl)[0]; l.ntr=l.rest[tl].copy(); l.hemy=float(np.median(l.V[c,1])); return l

def iron(s,g,B,keys,top=1.13,low=1.03,it=70):
    """shirt tails hang and wrap, they do not knot up: the crumple at the lower front is pressed out in every pose, the free edge only along itself"""
    F=g.F; n=len(g.X); from garment import edges
    E=edges(F); A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); B_=boundary(F); bv=np.unique(B_); e=np.zeros(n); e[bv]=1; A=sp.diags(1-e)@A+sp.coo_matrix((np.ones(2*len(B_)),(np.r_[B_[:,0],B_[:,1]],np.r_[B_[:,1],B_[:,0]])),(n,n)).tocsr(); d=np.maximum(1e-9,np.asarray(A.sum(1)).ravel()); A=sp.diags(1/d)@A
    w=(sm(top,low,g.X0[:,1])*(g.aw<.3))[:,None]; W=prune(g.W); th=np.broadcast_to(g.thick,(n,)); out=[]
    for X,P in zip([g.X]+list(g.K),[B]+keys):
        T=dqblend(W,s.b,P.M); Z=dqdo(T,X)
        for r in range(4):
            Y=Z
            for _ in range(it//4): Y=.5*Y+.5*(A@Y)
            Z=Z+(Y-Z)*w
            for _ in range(2):
                h=.004; d0=P.sdf(Z)[0]; G=np.stack([P.sdf(Z+h*np.eye(3)[k])[0]-P.sdf(Z-h*np.eye(3)[k])[0] for k in range(3)],1); G=G/np.maximum(1e-6,np.linalg.norm(G,axis=1))[:,None]; Z=Z+G*(np.maximum(0,th*.9-d0)*(w[:,0]>.02))[:,None]
        out.append(dqun(T,Z))
    g.X=out[0]; g.K=out[1:]; return g
