# bod77.py : the clothed body in layers, joined to the head's neck without a seam, with textures from the pictures
import sys; sys.path[:0]=['/home/claude/n3/m4']
import cfg77
from geo77 import *
import fin_body,pickle,trimesh
from fin_body import HAND,bviews,vclass,handcolor,template_joints,skintone,Bare
from extra75 import vn,handfield,chain
from bake75 import KEY as K8
ARM=[SI[a+s] for a in('Arm0','Arm1','Fore0','Fore1','Hand') for s in'RL']; LEG=[SI[a+s] for a in('Leg0','Leg1','Shin','Ankle','Toe') for s in'RL']; HD=[SI[a] for a in('Neck','Head')]
from cfg77 import rich
import fine88,bare88
def fighter(k):
    """rig75's fighter with this one's own limb thickness"""
    from tmpl75 import template as T0
    def t(A,ph,local={},rad=None,neck=None):
        o=T0(A,ph,local,*RAD[k]); 
        for q in('T','a','lab','Wa','V0'): setattr(t,q,getattr(T0,q))
        return o
    old=rig75.template; rig75.template=t
    try: return rig75.fighter(k)
    finally: rig75.template=old
def four4(w): w=w.copy(); i=np.argsort(-w,1)[:,4:]; np.put_along_axis(w,i,0,1); return w/np.maximum(1e-9,w.sum(1,keepdims=True))
def softpit(X,F,W,as0,r,log=True,R=.026,it=70):
    """where the arm meets the ribs the pull of the arm fades in over a hand's breadth, so nothing tears when it swings"""
    e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); e=e[as0[e[:,0]]!=as0[e[:,1]]]; b=np.unique(e); b=b[(X[b,1]<r['A']['ShoulderL'][1]-.02)&(X[b,1]>r['A']['ShoulderL'][1]-.085)&(np.abs(X[b,0])<abs(r['A']['ShoulderL'][0])+.05)]
    if len(b)<4: return W
    d=cKDTree(X[b]).query(X)[0]; k=np.exp(-(d/R)**2)*.6; k[d>2.4*R]=0; _,A,_=lap(F,len(X)); W=W.copy()
    for _ in range(it): W=W*(1-k)[:,None]+(A@W)*k[:,None]
    log and print('   arm and ribs blended round',len(b),'corners'); return W
def unfold(X,F,W,r,extra):
    """folded or knotted spots in the hollow under the arm are cut out and closed again with a smooth patch. extra: more values per corner"""
    y=r['A']['ShoulderL'][1]; X=X.copy(); log=[]; nx=0; best=None
    def bad_():
        _,A,_=lap(F,len(X)); zone=(np.abs(X[:,0])>.07)&(np.abs(X[:,0])<.19)&(X[:,1]<y+.01)&(X[:,1]>y-.19); f=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); a=np.linalg.norm(f,axis=1); f=f/np.maximum(1e-12,a)[:,None]; N=vnorm(X,F)
        for _ in range(3): N=nrm(.4*N+.6*(A@N))
        return ((f*N[F].mean(1)).sum(1)<.10)&zone[F].all(1)
    for g in(2,2,3,3,4,4,5,5,6,6,7):
        b=bad_(); log.append(int(b.sum())); best=(log[-1],X,F,W,extra) if best is None or log[-1]<best[0] else best
        if not b.any(): break
        m=np.zeros(len(X),bool); m[F[b]]=True; m=grow(F,len(X),m,g-1); R=m[F].any(1)
        for _ in range(12):      # the cut edge must be made of simple rings
            K=F[~R]; E=np.vstack([K[:,[0,1]],K[:,[1,2]],K[:,[2,0]]]); S=np.sort(E,1); key=S[:,0].astype(np.int64)*(len(X)+1)+S[:,1]; u,inv,c=np.unique(key,return_inverse=True,return_counts=True); be=E[c[inv.ravel()]==1]; d=np.bincount(be.ravel(),minlength=len(X)); sel=d>2
            if not sel.any(): break
            R|=sel[F].any(1)
        nxt={int(a):int(q) for a,q in be}; seen_=set(); loops_=[]
        for a in list(nxt):
            if a in seen_: continue
            l=[];q=a
            while q not in seen_ and q in nxt: seen_.add(q); l.append(q); q=nxt[q]
            if len(l)>=3 and q==a: loops_.append(l)
        inR=np.zeros(len(X),bool); inR[F[R]]=True; loops_=[l for l in loops_ if inR[l].all()]; Fn=[F[~R]]; Xn=[X];Wn=[W];En=[extra]; n=len(X); fresh=[]
        for l in loops_:
            l=np.array(l)[::-1]; P=X[l]; c=P.mean(0); k=len(l); rn=max(1,int(round(k/9))); prev=l; 
            for q in range(1,rn): t=q/rn; ids=n+np.arange(k); Xn.append(P*(1-t)+c*t); Wn.append(W[l]*(1-t)+W[l].mean(0)*t); En.append(extra[l]); a=np.arange(k); a2=(a+1)%k; Fn+=[np.stack([prev[a],prev[a2],ids[a2]],1),np.stack([prev[a],ids[a2],ids[a]],1)]; prev=ids; n+=k; fresh+=ids.tolist()
            Xn.append(c[None]); Wn.append(W[l].mean(0)[None]); En.append(np.median(extra[l].astype(float),0)[None]); a=np.arange(k); Fn.append(np.stack([prev[a],prev[(a+1)%k],np.full(k,n)],1)); fresh.append(n); n+=1; nx+=1
        X,W,extra,F=np.vstack(Xn),np.vstack(Wn),np.vstack(En),np.vstack(Fn); m=np.zeros(len(X),bool); m[fresh]=True; m=grow(F,len(X),m,2); X=fair(X,F,m,even=True)
    if int(bad_().sum())>best[0]: _,X,F,W,extra=best
    u=np.unique(F); rn=-np.ones(len(X),int); rn[u]=np.arange(len(u)); X,W,extra,F=X[u],W[u],extra[u],rn[F]; lb=lab_(F,len(X)); big=np.bincount(lb).argmax(); keep=lb[F[:,0]]==big
    if not keep.all(): F=F[keep]; u=np.unique(F); rn=-np.ones(len(X),int); rn[u]=np.arange(len(u)); X,W,extra,F=X[u],W[u],extra[u],rn[F]
    print('   folded triangles under the arms',log,'->',int(bad_().sum()),'patches',nx); return X,F,W,extra
PIT={'jor':(6.,52.,1.)}      # bare arms: the hollow under the arm is made smooth with the arms half raised, as they are in a fight. shirts with sleeves hide it
def layers(k,Vw,r,occ,log=True):
    d=np.load(f'{O}{k}_t1.npz'); X,W,F=d['X'],d['W'],d['F'].astype(int); d={q:d[q] for q in d.files};
    if k in cfg77.NEW:
        e_=np.column_stack([d[q].astype(float) if q in d else np.zeros(len(X)) for q in('armside','hidden')]); X,F,W,e_=unfold(X,F,W,r,e_); d.update(X=X,F=F,W=W)
        for i_,q in enumerate(('armside','hidden')):
            if q in d: d[q]=e_[:,i_]>.5
        shift_=np.zeros_like(X); soft_=None
        if 'armside' in d and k in PIT: import armpit88; Xs_,W,soft_=armpit88.smooth(X,F,W,d['armside'],r['A'],up=PIT[k][0],fwd=PIT[k][1],mix=PIT[k][2],new=d.get('hidden')); shift_=Xs_-X; W=armpit88.share(Xs_,F,W,d['armside'],r['A'],new=d.get('hidden')); d.update(W=W)      # what is cloth and what is skin is still decided on the old shape
    W=softpit(X,F,W,d['armside'],r,log) if 'armside' in d and k not in PIT else W; N=vnorm(X,F); cs=vclass(X,N,Vw,X,F,occ); tot=cs.sum(1); P=cs/np.maximum(1e-6,tot)[:,None]; conf=np.clip(tot/.25,0,1)*(tot>.02); arm=W[:,ARM].sum(1); leg=W[:,LEG].sum(1); hw=W[:,HAND].sum(1)
    q=EDGE.get((k,'hidden'),{}); lo=r['A']['HipL'][1]+.10; hid=(conf<q.get('least',.45))&(arm<.5)&(X[:,1]>lo)&(X[:,1]<r['A']['ShoulderL'][1]-.012); hid=grow(F,len(X),hid,q.get('grow',2)); hid&=(X[:,1]>lo-.01)&(arm<.72)&~(d['hidden'] if 'hidden' in d else np.zeros(len(X),bool))
    X=fair(X,F,hid,soft=np.full(len(X),q.get('soft',2e-4))); N=vnorm(X,F); log and print('   hidden corners made smooth',int(hid.sum()))
    # a material can only be where that garment is
    for q in(1,): P[:,q]*=np.where(leg>.75,.0,1.)
    armside=d['armside'] if 'armside' in d else (arm>.42)&(X[:,1]<r['A']['ShoulderL'][1]-.040); bare_=((arm>.85)|armside) if not EDGE.get((k,'sleeves')) else np.zeros(len(X),bool); P[bare_]=0; P[bare_,0]=1
    if EDGE.get((k,'covered')): q_=(arm<.42)&~bare_&(X[:,1]<r['A']['ShoulderL'][1]-.085)&(X[:,1]>r['A']['HipL'][1]-.02); P[q_,0]=0; P[q_&(P.sum(1)<1e-6),1]=.5; conf[q_&(P.sum(1)<.3)]=0
    for q in(3,7,6): P[:,q]*=np.where((arm>.45)|(X[:,1]>r['A']['ShoulderL'][1]-.02),0.,1.)
    P[:,0]*=np.where((leg>.35)&(X[:,1]<r['A']['HipL'][1]+.03),0.,1.); P[:,6]*=X[:,1]<.30; P[:,5]=0; bad=P.sum(1)<.3; conf=np.where(bad,0,conf); conf=np.where(bare_,np.maximum(conf,.9),conf); P/=np.maximum(1e-6,P.sum(1,keepdims=True))
    for nme,c_ in LAY[k]:
        if nme in('top','vest'): P,conf=sidefill(X,N,P,conf,arm,c_,r['A']['ShoulderL'][1]-.028,r['A']['HipL'][1]+.05,log,bool(EDGE.get((k,'covered'))))
    if EDGE.get((k,'waist')):      # a shirt tucked into the belt: one even line all the way round
        yw=EDGE[k,'waist']; q_=(arm<.42)&~bare_&(X[:,1]>yw-.045)&(X[:,1]<yw+.045)&(leg<.98); up_=q_&(X[:,1]>=yw); dn_=q_&~up_; e_=np.clip(.5+(X[:,1]-yw)/.004,0,1); P[up_]=0; P[up_,1]=e_[up_]; P[up_,7]=1-e_[up_]; b_=P[dn_][:,[3,7,4]].copy(); b_=np.where(b_.sum(1,keepdims=True)>.05,b_/np.maximum(1e-6,b_.sum(1,keepdims=True)),np.array([0,1.,0])); P[dn_]=0; P[np.ix_(np.where(dn_)[0],[3,7,4])]=b_*(1-e_[dn_])[:,None]; P[dn_,1]=e_[dn_]; conf[q_]=.95; log and print('   waist line at',yw,'corners',int(q_.sum()))
    if EDGE.get((k,'sleeves')):      # a shirt with sleeves covers the whole trunk and the hollow under the arm
        o_=EDGE[k,'sleeves']; c1=o_.get('cls',1); ax_=np.abs(X[:,0]); q_=(X[:,1]<r['A']['ShoulderL'][1]-.004)&(X[:,1]>r['A']['HipL'][1]-.02)&((ax_<o_['rib'])|(X[:,1]>(o_['hem'][0]+o_['hem'][2]*(ax_-o_['hem'][1]) if 'hem' in o_ else 9.)))
        if 'long' in o_:      # a jacket: the whole arm down to the wrist, the open front stays what the pictures show
            q_=np.zeros(len(X),bool); low_=np.zeros(len(X),bool)
            for s_ in'LR': w_=r['A']['Wrist'+s_]; ax2=nrm(w_-r['A']['Elbow'+s_]); t_=(X-w_)@ax2; hnd=(X[:,0]*(1 if s_=='L' else -1)>.10)&((arm>.25)|armside); q_|=hnd&(t_<-o_['long']); low_|=hnd&(t_>=-o_['long'])
            P[low_]=0; P[low_,0]=1; conf[low_]=.95
            q_|=(X[:,1]<r['A']['ShoulderL'][1]-.004)&(X[:,1]>o_['low'])&(ax_>o_['rib'])&(arm<.6); P[q_]=0; P[q_,c1]=1; conf[q_]=.95
        else:
            if k in cfg77.NEW: low_=(arm>.5)&(ax_>o_['rib']+.014)&(X[:,1]<o_['hem'][0]+o_['hem'][2]*(ax_-o_['hem'][1])-.014); P[low_]=0; P[low_,0]=1; conf[low_]=.95
            P[q_,1]+=P[q_,0]; P[q_,0]=0; m_=q_&(P.sum(1)<.12*np.maximum(1e-6,1)); P[m_]=0; P[m_,1]=1; conf[m_]=np.maximum(conf[m_],.55)
    if EDGE.get((k,'ribs')):      # a sleeveless shirt reaches up into the armpit
        as0=d['armside'] if 'armside' in d else np.zeros(len(X),bool); Nq=N.copy(); _,Aq,_=lap(F,len(X))
        for _ in range(6 if k in cfg77.NEW else 0): Nq=nrm(.3*Nq+.7*(Aq@Nq))
        q_=~as0&(arm<(.92 if k not in PIT else .24))&(X[:,1]<EDGE[k,'ribs'])&(X[:,1]>r['A']['HipL'][1]+.06)&(np.abs(X[:,0])>.07)&(np.abs(N[:,0])>.35)&(Nq[:,0]*np.sign(X[:,0])>.05 if k in cfg77.NEW else True); rim_=grow(F,len(X),as0,EDGE.get((k,'rim'),5))&~as0&q_; P[q_]=0; P[q_,1]=1; conf[q_]=.95; P[rim_]=0; P[rim_,0]=1; u_=(arm>=.24)&(X[:,1]>r['A']['HipL'][1]+.06)&(X[:,1]<r['A']['ShoulderL'][1]-.03)&(np.abs(X[:,0])>.07) if k in PIT else np.zeros(len(X),bool); u_|=(grow(F,len(X),d['hidden'],4)&(X[:,1]>EDGE[k,'ribs']+.004)&(X[:,1]<r['A']['ShoulderL'][1]-.022)) if k in PIT and 'hidden' in d else u_; P[u_]=0; P[u_,0]=1; conf[u_]=.95; pitskin_=((arm>.17)&(X[:,1]>r['A']['HipL'][1]+.06)&(X[:,1]<r['A']['ShoulderL'][1]-.03)&(np.abs(X[:,0])>.095))|(d['hidden']&(X[:,1]>EDGE[k,'ribs']+.012)&(X[:,1]<r['A']['ShoulderL'][1]-.03)) if k in PIT else None      # a narrow strip of skin stays in the hollow, so the hem lies on the ribs alone
        _,Ar,_=lap(F,len(X)); nb=grow(F,len(X),q_,3)&grow(F,len(X),~q_,3)&(X[:,1]>EDGE[k,'ribs']-.03)      # ribs soft
        for _ in range(10): Z_=.5*P+.5*(Ar@P); P[nb]=Z_[nb]
    lw_=(arm<.42)&(X[:,1]<r['A']['HipL'][1]-.032)&(X[:,1]>.24); P[lw_,:3]=0; m_=lw_&(P.sum(1)<.05); P[m_]=0; P[m_,3]=1; conf[m_]=np.maximum(conf[m_],.6)      # below the hips everything is trousers
    if EDGE.get((k,'legs')):      # the hem of the trousers is one clean line, higher over the instep
        z_=np.array(EDGE[k,'legs'],float); h_=np.interp(X[:,2],z_[:,0],z_[:,1]); q_=(leg>.35)&(X[:,1]<.24); w_=np.clip(.5+(X[:,1]-h_)/.006,0,1); P[q_]=0; P[q_,3]=w_[q_]; P[q_,6]=1-w_[q_]; conf[q_]=.95
    if k in cfg77.NEW and soft_ is not None:
        _,Ap,_=lap(F,len(X))
        for _ in range(16): Z_=.5*P+.5*(Ap@P); P[soft_]=Z_[soft_]
        conf=np.where(soft_,np.maximum(conf,.6),conf); X=X+shift_; N=vnorm(X,F)
    P=harmonic(F,len(X),P,conf); full=(X,F,W,N)
    out=[]; Xc,Fc,Wc=X,F,W
    for name,cls in LAY[k][:-1]:
        p=P[:,cls].sum(1)/np.maximum(1e-6,P.sum(1)); p=bridge(Xc,vnorm(Xc,Fc),p,EDGE.get((k,name),{}).get('bridge')); p=armhole(Xc,Fc,p,r,EDGE[k,name]['armhole']) if EDGE.get((k,name),{}).get('armhole') else p; p=neckline(Xc,Fc,p,r,EDGE[k,name]['neckline']) if EDGE.get((k,name),{}).get('neckline') else p; p=tidy(Fc,Xc,p,EDGE.get((k,name),{}).get('least',.0016)); Nc=vnorm(Xc,Fc); o=EDGE.get((k,name),{}); s,C=border(Xc,Fc,Nc,p,wave=o.get('wave',.045),flatten=o.get('flat') and o['flat'](r)); am_=Wc[:,ARM].sum(1); as_=armside if len(Xc)==len(armside) else nearcarry(X,N,armside.astype(float)[:,None],Xc,vnorm(Xc,Fc),.03)[:,0]>.5; no_=((am_>.85)|as_) if name in('top','vest') and not EDGE.get((k,'sleeves')) else np.zeros(len(Xc),bool); s=np.where(no_&(p<.5),np.maximum(s,.0045),s); q_=tidy(Fc,Xc,np.where(s<0,.9,.1),o.get('least',.0016)*.7); s=np.where((q_>.5)&(s>0),-.0025,np.where((q_<.5)&(s<0),.0025,s)); _,Sm_,_=lap(Fc,len(Xc)); sc_=np.clip(s,-.02,.02)
        for _ in range(o.get('round',3)): sc_=.5*sc_+.5*(Sm_@sc_)
        s=np.where(np.abs(s)<.018,sc_,s)
        if k in PIT and name=='top': f_=pitskin_ if len(Xc)==len(pitskin_) else nearcarry(X,N,pitskin_.astype(float)[:,None],Xc,vnorm(Xc,Fc),.03)[:,0]>.5; s=np.where(f_,np.maximum(s,.0024),s)      # the rounded hem never runs up the arm
        s=np.where(np.abs(s)<1e-5,1e-5,s); pr=dict(under=.022,deep=.0022,thick=.0018,back=.008); pr.update({q:o[q] for q in pr if q in o}); (xp,fp,ap,ne),(Xc,Fc,Ac,sc,_)=peel(Xc,Fc,Wc,s,extra=P,**pr); out.append(dict(name=name,X=xp,F=fp,W=four4(ap[:,:len(SLOTS)]),C=C,cls=cls)); Wc,P=Ac[:,:len(SLOTS)],Ac[:,len(SLOTS):]; P=P.copy(); P[:,cls]=0; P=harmonic(Fc,len(Xc),P,np.clip((sc-.001)/.004,0,1)*(P.sum(1)>.2)); print('  ',name,len(fp),'faces, edge',ne,'lines',[round(float(np.linalg.norm(np.diff(c,axis=0),axis=1).sum()),3) for c in C]) if log else None
    out.append(dict(name='skin',X=Xc,F=Fc,W=four4(Wc),C=[],cls=LAY[k][-1][1]))
    if k in PIT:      # crumbs of cloth in the armpit go, the skin under them is still there
        import scipy.sparse as sp_; from scipy.sparse.csgraph import connected_components as cc_
        for q in out[:-1]:
            _,wi=np.unique(np.round(q['X'],5),axis=0,return_inverse=True); wi=wi.ravel(); G=wi[q['F']]; n=wi.max()+1; l=cc_(sp_.coo_matrix((np.ones(3*len(G)),(np.r_[G[:,0],G[:,1],G[:,2]],np.r_[G[:,1],G[:,2],G[:,0]])),shape=(n,n)),False)[1]; c=np.bincount(l[G[:,0]],minlength=l.max()+1); f_=q['F'][c[l[G[:,0]]]>200]
            if len(f_)<len(q['F']): u=np.unique(f_); rn=-np.ones(len(q['X']),int); rn[u]=np.arange(len(u)); print('  ',q['name'],'crumbs taken away',len(q['F'])-len(f_)) if log else None; q['X']=q['X'][u]; q['W']=q['W'][u]; q['F']=rn[f_]
    return out,full
def sidefill(X,N,P,conf,arm,cls,hi,lo,log=True,covered=False):
    """under the arms no picture sees the cloth: its upper and lower edge run on in a straight line from the front to the back"""
    P=P.copy(); conf=conf.copy(); tor=(arm<.42)&(X[:,1]>lo)&(X[:,1]<hi); g=P[:,cls].sum(1)>.5*P.sum(1); yb=np.arange(lo,hi,.004); zc=np.array([ (X[tor&(np.abs(X[:,1]-y)<.006),2].min()+X[tor&(np.abs(X[:,1]-y)<.006),2].max())/2 if (tor&(np.abs(X[:,1]-y)<.006)).sum()>8 else np.nan for y in yb]); ok=~np.isnan(zc); zc=np.interp(X[:,1],yb[ok],zc[ok]); n_=0
    for sg in(1,-1):
        th=np.degrees(np.arctan2(X[:,0]*sg,X[:,2]-zc)); side=tor&(X[:,0]*sg>.03); kn=side&(conf>.55); un=side&(conf<=.55)&(th>35)&(th<150); E={}
        for nm,(a,b) in dict(f=(20,92),b=(88,165)).items():
            # the last corners that are seen before the arm covers the cloth
            q=np.where(kn&(th>a)&(th<b))[0]; rows=[]
            for y in yb:
                r=q[np.abs(X[q,1]-y)<.005]
                if len(r)<2: rows.append((np.nan,np.nan)); continue
                o=r[np.argsort(-th[r] if nm=='f' else th[r])[:3]]; rows.append((g[o].mean(),th[o].mean()))
            R_=np.array(rows); v=R_[:,0]; k=~np.isnan(v)
            if k.sum()<5 or (v[k]>.5).sum()<3: continue
            on=np.where(k&(v>.5))[0]; run=max(np.split(on,np.where(np.diff(on)>3)[0]+1),key=len); E[nm]=(yb[run[0]],yb[run[-1]],np.nanmedian(R_[run,1]))
        if len(E)<2: continue
        (l0,h0,t0),(l1,h1,t1)=E['f'],E['b']; u=np.where(un)[0]; t=np.clip((th[u]-t0)/max(1.,t1-t0),0,1); L=l0+(l1-l0)*t; H=h0+(h1-h0)*t; d=np.minimum(X[u,1]-L,H-X[u,1]); w=np.clip(.5+d/.006,0,1); m_=X[u,1]>L-.009; u,w=u[m_],w[m_]; P[u]=0; P[u,cls[0]]=w; P[u,0]=1-w; conf[u]=.95; cv_=(u if not covered else u[X[u,1]<H[m_]-.02]); P[cv_,0]=0; P[cv_,cls[0]]=np.maximum(P[cv_,cls[0]],.6) if covered else P[cv_,cls[0]]; n_+=len(u); log and print('   side',sg,'cloth from',round(l0,3),round(h0,3),'to',round(l1,3),round(h1,3),'between',round(float(t0)),round(float(t1)),'degrees')
    return P,conf
EDGE={('gpb','top'):dict(wave=.075,deep=.0048,armhole=dict(span=(-118,112))),('tib','covered'):1,('gpb','covered'):1,('gpb','ribs'):.806,('jbb','covered'):1,('jbb','sleeves'):dict(rib=.131,hem=(.724,.14,.19)),('jbb','vest'):dict(wave=.060,deep=.0045,bridge=dict(straps=[(.079,.063,.0205),(-.074,-.082,.0205)],y0=.872)),('jbb','top'):dict(wave=.060,deep=.0040),('jbb','pants'):dict(deep=.0045),('kir','pants'):dict(deep=.0045),('tib','pants'):dict(deep=.0045),('tib','ribs'):.788,('tib','rim'):3,('gpb','rim'):3,('tib','top'):dict(wave=.075,deep=.0045,bridge=dict(free=1,straps=[(.073,.0635,.0125),(-.060,-.0775,.0125)],y0=.850)),('kir','top'):dict(wave=.075,deep=.0045,bridge=dict(straps=[(.072,.074,.0100),(-.063,-.081,.0100)],y0=.874))}
EDGE.update({('bos','covered'):1,('bos','sleeves'):dict(rib=.128,hem=(.639,.169,.45)),('bos','top'):dict(wave=.060,deep=.0050,round=8),('bos','pants'):dict(deep=.0045),('bos','legs'):[(-.10,.113),(-.05,.114),(-.02,.119),(0.,.126),(.03,.133)],
('tny','covered'):1,('tny','waist'):.6400,('tny','ribs'):.790,('tny','rim'):3,('tny','top'):dict(wave=.075,deep=.0048,round=8,neckline=dict(h=(.8925,.9190,.9235)),armhole=dict(span=(-118,112))),('tny','pants'):dict(deep=.0045),('tny','legs'):[(-.09,.085),(-.05,.085),(-.02,.092),(0.,.101),(.03,.112)],
('saa','covered'):1,('saa','sleeves'):dict(rib=.118,hem=(.732,.14,.42)),('saa','top'):dict(wave=.060,deep=.0045),('saa','pants'):dict(deep=.0045),('saa','legs'):[(-.09,.098),(-.05,.098),(0.,.107),(.03,.110)],
('ike','covered'):1,('ike','sleeves'):dict(rib=.132,hem=(.684,.14,.26)),('ike','top'):dict(wave=.060,deep=.0050),('ike','pants'):dict(deep=.0050),('ike','legs'):[(-.09,.085),(-.05,.085),(-.02,.094),(0.,.103),(.03,.121)],
('jay','covered'):1,('jay','sleeves'):dict(rib=.118,hem=(.731,.14,.36)),('jay','top'):dict(wave=.050,deep=.0045,round=8),('jay','pants'):dict(deep=.0050),('jay','legs'):[(-.10,.060),(-.05,.061),(-.02,.069),(0.,.080),(.03,.090)],
('lou','sleeves'):dict(cls=2,long=.0055,rib=.075,low=.545),('lou','vest'):dict(wave=.050,deep=.0050),('lou','top'):dict(wave=.050,deep=.0035),('lou','pants'):dict(deep=.0045),('lou','legs'):[(-.09,.082),(-.05,.083),(-.02,.089),(0.,.096),(.02,.106)],
('jor','covered'):1,('jor','ribs'):.772,('jor','rim'):3,('jor','top'):dict(wave=.085,deep=.0045,round=8,bridge=dict(free=1,straps=[(.0725,.0670,.0140),(-.0685,-.0630,.0140)],y0=.852)),('jor','pants'):dict(deep=.0045),('jor','legs'):[(-.09,.124),(-.05,.124),(-.02,.131),(0.,.137),(.02,.140)]})
def neckline(X,F,p,r,o,log=True):
    """a round neck hole is one even curve, higher at the back than in front"""
    y0=r['A']['ShoulderL'][1]; m0=(np.abs(X[:,0])<.075)&(X[:,1]>y0+o.get('from',.02)); zc=float((np.percentile(X[m0&(X[:,1]>y0+.05),2],5)+np.percentile(X[m0&(X[:,1]>y0+.05),2],95))/2); e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); e=e[(p[e[:,0]]>.5)!=(p[e[:,1]]>.5)]; t=((.5-p[e[:,0]])/(p[e[:,1]]-p[e[:,0]]))[:,None]; Q=X[e[:,0]]*(1-t)+X[e[:,1]]*t; m=(np.abs(Q[:,0])<.072)&(Q[:,1]>y0+o.get('from',.02)); Q=Q[m]; q=np.abs(np.arctan2(Q[:,0],Q[:,2]-zc)); B=lambda a:np.stack([np.ones_like(a),np.cos(a),np.cos(2*a),np.cos(3*a)],1); y=Q[:,1]; w=np.ones(len(y))
    for _ in range(30): G=B(q)*w[:,None]; c=np.linalg.solve(G.T@B(q)+np.diag([0,.01,.06,.25])*w.sum()*.2,G.T@y); d=B(q)@c-y; w=1/(1+(d/.004)**2)
    if 'h' in o: h0,h1,h2=o['h']; c=np.array([(h0+2*h1+h2)/4,(h0-h2)/2,(h0-2*h1+h2)/4,0.])
    a=np.abs(np.arctan2(X[:,0],X[:,2]-zc)); yn=B(a)@c+o.get('up',0.); log and print('   neckline',len(y),'points, off by',round(float(np.median(np.abs(d))),4),'height in front, at the side, behind',np.round(B(np.radians([0.,90,180]))@c,3).tolist())
    R=np.hypot(X[:,0],X[:,2]-zc); near=np.clip((.088-R)/.012,0,1)*np.clip((X[:,1]-yn+.045)/.012,0,1); return p*(1-near)+np.clip(.5+(yn-X[:,1])/.010,0,1)*near
def armhole(X,F,p,r,o,log=True):
    """the hem round the arm is one even curve: both sides are read together, front to back over the shoulder"""
    A=r['A']; cy,cz=A['ShoulderL'][1]-.018,A['ShoulderL'][2]; ph=np.degrees(np.arctan2(X[:,2]-cz,X[:,1]-cy)); e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); e=e[(p[e[:,0]]>.5)!=(p[e[:,1]]>.5)]; t=((.5-p[e[:,0]])/(p[e[:,1]]-p[e[:,0]]))[:,None]; Q=X[e[:,0]]*(1-t)+X[e[:,1]]*t; rr=np.hypot(Q[:,1]-cy,Q[:,2]-cz); m=(np.abs(np.abs(Q[:,0])-abs(A['ShoulderL'][0]))<.07)&(rr<.13)&(rr>.02); Q=Q[m]; q=np.degrees(np.arctan2(Q[:,2]-cz,Q[:,1]-cy)); lim=o.get('span',(-118,112)); u=(q>lim[0])&(q<lim[1]); Q,q=Q[u],np.radians(q[u]); B=lambda a:np.stack([np.ones_like(a),np.cos(a),np.sin(a),np.cos(2*a),np.sin(2*a)],1); y=np.abs(Q[:,0]); w=np.ones(len(y))
    for _ in range(12): G=B(q)*w[:,None]; c=np.linalg.solve(G.T@B(q)+np.diag([0,.02,.02,.2,.2])*w.sum(),G.T@y); d=np.abs(B(q)@c-y); w=1/(1+(d/.006)**2)
    log and print('   armhole',len(y),'points, off by',round(float(np.median(d)),4),'curve at front/top/back',np.round(B(np.radians([90.,0,-90]))@c,3).tolist())
    a=np.radians(ph); xb=B(a)@c+o.get('out',0.); near=(np.hypot(X[:,1]-cy,X[:,2]-cz)<.125)&(np.abs(np.abs(X[:,0])-xb)<.055); f=np.clip(np.minimum(ph-lim[0],lim[1]-ph)/14.,0,1)*near; return p*(1-f)+np.clip(.5+(xb-np.abs(X[:,0]))/.016,0,1)*f
def bridge(X,N,p,b):
    """shoulder straps are seen from neither side at the very top: carry them over from front to back"""
    if not b: return p
    p=p.copy(); t=np.clip(.5-.62*N[:,2],0,1)
    for xf,xb,hw in b['straps']: q=np.clip(.5+(hw-np.abs(X[:,0]-(xf*(1-t)+xb*t)))/.005,0,1)*np.clip((X[:,1]-b['y0'])/.006,0,1); near=np.abs(X[:,0]-(xf+xb)/2)<.035; up=near&(X[:,1]>b['y0']+.012); p=p if b.get('free') else np.where(up,np.minimum(p,np.clip(.5+(hw*1.5-np.abs(X[:,0]-(xf*(1-t)+xb*t)))/.005,0,1)),p); p=np.maximum(p,q)
    return p
def section(V,G,c,ax,sg,far=.16):
    """the corners where a mesh crosses a plane"""
    s=(V-c)@ax*sg; s=np.where(np.linalg.norm(V-c,axis=1)<far,s,-1.); X1,F1,_,ed=isocut(V,G,s); u=np.zeros(len(X1),bool); u[F1]=True; ed=ed[u[ed].all(1)]; P=X1[np.unique(ed)] if len(ed) else np.zeros((0,3)); return P[np.linalg.norm(P-c,axis=1)<far]
def neckbend(k,Xs,Fb,H,HF,r,f,tilt,L=.062,log=True):
    """the body's neck leans until it meets the head's neck. Xs: all meshes of the body, the first one is the skin"""
    c,ax,e1,e2=ringframe(r,f); t=np.radians(tilt); ax=nrm(ax*np.cos(t)+e2*np.sin(t)); e2=np.cross(e1,ax); e2=e2 if e2[2]>0 else -e2; mid=lambda P:np.array([(P@q).max()+(P@q).min() for q in(e1,e2)])/2; Xs=[X.copy() for X in Xs]; tot=0
    for _ in range(3):
        P=section(Xs[0],Fb,c,ax,1.); Q=section(H,HF,c,ax,-1.); d=mid(Q)-mid(P); D=e1*d[0]+e2*d[1]; m=P.mean(0); tot=tot+d
        for i,X in enumerate(Xs):
            h=(X-c)@ax; w=np.clip((h+L)/L,0,1); w=w*w*(3-2*w); q=X-m; rr=np.hypot(q@e1,q@e2); a=np.clip((.120-rr)/.065,0,1); Xs[i]=X+D*(w*a*a*(3-2*a))[:,None]
    log and print('   neck bent by',np.round(tot,4)); return Xs
def biggest(F,n):
    l=lab_(F,n); b=np.bincount(l[F.ravel()]).argmax(); return F[l[F[:,0]]==b]
def pieces(F,X,least): 
    """drop crumbs"""
    l=lab_(F,len(X)); a=np.linalg.norm(np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]),axis=1)/2; s=np.bincount(l[F[:,0]],a,minlength=l.max()+1); return F[s[l[F[:,0]]]>least]
# ---------------------------------------------------------------- the neck: one ring shared by body and head
def ringframe(r,f):
    a,b=r['raw']['neck'],r['raw']['head']; ax=nrm(np.asarray(b)-np.asarray(a)); c=np.asarray(a)+(np.asarray(b)-np.asarray(a))*f; e1=np.array([1.,0,0]); e2=np.cross(e1,ax); e2=e2 if e2[2]>0 else -e2; return c,ax,e1,e2
def ringcurve(P,c,ax,e1,e2,n=180):
    """distance from the middle for every angle"""
    q=P-c; x,y=q@e1,q@e2; a=np.arctan2(x,y); d=np.hypot(x,y); g=np.linspace(-np.pi,np.pi,n,endpoint=False); o=np.argsort(a); a,d=a[o],d[o]; v=np.interp(g,np.r_[a-2*np.pi,a,a+2*np.pi],np.tile(d,3)); f=np.fft.rfft(v); f[14:]=0; return g,np.fft.irfft(f,n)
def at(g,v,a): return np.interp(a,np.r_[g,g[0]+2*np.pi],np.r_[v,v[:1]]) if v.ndim==1 else np.stack([np.interp(a,np.r_[g,g[0]+2*np.pi],np.r_[v[:,i],v[:1,i]]) for i in range(v.shape[1])],1)
def ringbody(k,X,F,W,r,f,tilt=0.):
    """body side: cut the skin at the ring. returns mesh, tables and the ring itself"""
    c,ax,e1,e2=ringframe(r,f)
    if tilt: t=np.radians(tilt); ax=nrm(ax*np.cos(t)+e2*np.sin(t)); e2=np.cross(e1,ax); e2=e2 if e2[2]>0 else -e2
    h=(X-c)@ax; near=np.linalg.norm(X-c,axis=1)<.16; s=np.where(near|(X[:,1]>c[1]+.05),h,-1.); X1,F1,(I,J,T),ed=isocut(X,F,s); W1=np.vstack([W,W[I]*(1-T)[:,None]+W[J]*T[:,None]]); F1=pieces(F1,X1,4e-4); u=np.zeros(len(X1),bool); u[F1]=True; ed=ed[u[ed].all(1)]; ed=ed[(np.linalg.norm(X1[ed[:,0]]-c,axis=1)<.16)]; P=X1[np.unique(ed)]; m=P.mean(0); m=m-ax*((m-c)@ax)+0*c; g,rad=ringcurve(P,m,ax,e1,e2); X2,F2,ix=drop2(X1,F1); return X2,F2,four4(W1[ix]),dict(c=m,ax=ax,e1=e1,e2=e2,g=g,r=rad)
def zipslits(X,F,h,ed,eps=6e-4,log=True):
    """slits that run up into the neck from its lower edge are sewn shut, side to side"""
    e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]).astype(np.int64); n=len(X); k=e[:,0]*n+e[:,1]; r=e[:,1]*n+e[:,0]; b=e[~np.isin(k,r)]; nx={}
    for a,c in b: nx.setdefault(int(a),[]).append(int(c))
    add=[];new=[];done=set()
    for a in list(nx):
        if a in done or abs(h[a])>eps: continue
        c=nx[a][0]
        if h[c]<=eps: continue
        l=[a,c]
        while h[l[-1]]>eps and l[-1] in nx and len(l)<4000: l.append(nx[l[-1]][0])
        done.add(a)
        if abs(h[l[-1]])>eps or np.linalg.norm(X[l[0]]-X[l[-1]])>.05 or np.linalg.norm(X[a])>1e6: continue
        i,j=0,len(l)-1
        while j-i>1:
            u=np.linalg.norm(X[l[i+1]]-X[l[j]]); v=np.linalg.norm(X[l[i]]-X[l[j-1]])
            if u<=v: add.append([l[i],l[j],l[i+1]]); i+=1
            else: add.append([l[i],l[j],l[j-1]]); j-=1
        new.append([l[0],l[-1]])
    log and add and print('   neck slits sewn',len(new),'with',len(add),'faces'); return (np.vstack([F,np.array(add,F.dtype)]),np.vstack([ed,np.array(new,ed.dtype)])) if add else (F,ed)
def ringhead(H,F,ring,tabs,hb=.05):
    """head side: the neck takes the body's width at the ring, fading upwards. tabs: list of per corner tables. H in body units"""
    c,ax,e1,e2=[ring[q] for q in('c','ax','e1','e2')]; h=(H-c)@ax; far=np.linalg.norm(H-c,axis=1)>.30; X1,F1,(I,J,T),ed=isocut(H,F,np.where(far,-1.,-h)); F1,ed=zipslits(X1,F1,(X1-c)@ax+np.where(np.linalg.norm(X1-c,axis=1)>.30,9.,0.),ed); A=[np.concatenate([t,t[I]*(1-T).reshape((-1,)+(1,)*(t.ndim-1))+t[J]*T.reshape((-1,)+(1,)*(t.ndim-1))]) for t in tabs]; l=lab_(F1,len(X1)); u=np.zeros(len(X1),bool); u[F1]=True; ed=ed[u[ed].all(1)]; P=X1[np.unique(ed)]; ang=lambda Q:np.arctan2((Q-c)@e1,(Q-c)@e2); g,rh=ringcurve(P,c,ax,e1,e2); q=X1-c; h=q@ax; a=ang(X1); rho=np.hypot(q@e1,q@e2); w=1-np.clip(h/hb,0,1); w=w*w*(3-2*w); w=w*np.clip((1.40*at(g,rh,a)-rho)/(.30*at(g,rh,a)),0,1)*(np.linalg.norm(q,axis=1)<.2); d=(at(ring['g'],ring['r'],a)-at(g,rh,a))*w; dr=np.sin(a)[:,None]*e1+np.cos(a)[:,None]*e2; X1=X1+dr*d[:,None]; b=np.unique(ed); rb=at(ring['g'],ring['r'],a[b]); X1[b]=c+dr[b]*rb[:,None]; print('   neck ring: body',np.round([ring['r'].min(),ring['r'].max()],4),'head',np.round([rh.min(),rh.max()],4),'moved up to',round(float(np.abs(d).max()),4)); return X1,F1,A,ed
# ---------------------------------------------------------------- textures
GL=np.array([.3,.6,.1])
def arc(C):
    """points along the edge lines with their running length"""
    P=[];S=[]; b=0
    for c in C: d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; P.append(c); S.append(d+b); b+=d[-1]+1
    return (cKDTree(np.vstack(P)),np.concatenate(S)) if P else None
def sewn(P,N,C,col,N2,w=.0060,two=True,dark=.62,thread=None):
    """a sewn hem: a shallow fold along the edge and a row of stitches"""
    if C is None: return col,N2
    tr,S=C; d,j=tr.query(P,workers=2); s=S[j]; X=tr.data[j]; o=nrm(P-X); fold=np.exp(-((d-w)/.0007)**2); st=np.zeros(len(P))
    for q in([w-.0014,w-.0030] if two else [w-.0014]): st=np.maximum(st,np.exp(-((d-q)/.00036)**2)*np.clip(np.sin(s*2*np.pi/.0021)*3+1.2,0,1))
    N2=nrm(N2+o*(-(d-w)/.0007*fold*.55)[:,None]); col=col*(1-(1-dark)*fold)[:,None]; t=col*1.45+.02 if thread is None else np.asarray(thread)[None]; return col*(1-.7*st)[:,None]+t*(.7*st)[:,None],N2
def hemband(P,see,C,col,w):
    """the shade under a hem in the pictures is not its colour: the band along the edge takes the cloth right above it"""
    if C is None: return col
    d,j=C[0].query(P,distance_upper_bound=.045,workers=2); ok=np.isfinite(d); X=np.zeros_like(P); X[ok]=C[0].data[j[ok]]; o=P-X; o/=np.maximum(1e-6,np.linalg.norm(o,axis=1))[:,None]; src=np.where(ok&(d>w*1.15)&(d<w*3.2)&(see>.55))[0]; dst=np.where(ok&(d<w*1.35))[0]
    if len(src)<300 or not len(dst): return col
    src=src[::max(1,len(src)//120000)]; dd,q=cKDTree(P[src]).query(P[dst]+o[dst]*(w*1.55),k=5,workers=2); h=1/(dd+.0006); h/=h.sum(1,keepdims=True); c=(col[src][q]*h[...,None]).sum(1); k=np.clip((w*1.35-d[dst])/(w*.30),0,1)[:,None]; col=col.copy(); col[dst]=col[dst]*(1-k)+c*k*.94; return col
TRIM={'pants':(8,(3,10)),'top':(6,3),'vest':(6,3),'skin':(7,3),'shoes':(3,3)}
def trimmed(Vw,own,rim,gap):
    """the same pictures; the outermost pixels and those beside another material do not count"""
    q=object.__new__(type(Vw)); q.__dict__.update(Vw.__dict__); q.im={};q.cl={}
    for v in Vw.im:
        im=Vw.im[v].copy(); A=(im[...,3]>128).astype(np.uint8); d=cv2.distanceTransform(A,cv2.DIST_L2,5); im[...,3]=np.where(d>rim,im[...,3],0); c=Vw.cl[v]; oth=((c>=0)&~np.isin(c,own)).astype(np.uint8); e=cv2.distanceTransform(1-oth,cv2.DIST_L2,5); q.im[v]=im; gp=gap if np.isscalar(gap) else gap[v in('left','right')]; q.cl[v]=np.where((e>gp)|~np.isin(c,own),c,-1)
    return q
def noarm(Vw,X,F,arm,occ=None,near=13):
    """for ribs and clothes: what lies beside an arm is in its shade, so it does not count"""
    q=object.__new__(type(Vw)); q.__dict__.update(Vw.__dict__); q.cl={}; fa=arm[F].mean(1)>.6
    for v in Vw.im:
        c=cam(X,v,Vw.S,Vw.by[v]); z1,_=raster(c,F[fa],Vw.S); z0,_=raster(c,F[~fa],Vw.S); a=((z1>-1e20)&(z1>z0-60)).astype(np.uint8); d=cv2.distanceTransform(1-a,cv2.DIST_L2,5); q.cl[v]=np.where(d>near,Vw.cl[v],-1)
    return q
def softfill(P,see,col,r=.028,hi=.62,lo=.25,rows=None):
    """what no picture shows gets the soft average of what is around it. rows: (height, depth): near that edge things run round the body, not up and down"""
    i=np.where(see>hi)[0]; u=np.where(see<hi)[0]
    if len(i)<500 or len(u)<10: return col
    Q=P
    if rows is not None: Q=P.copy(); a=rows[0]-rows[1]; Q[:,1]=np.where(P[:,1]>a,a+(P[:,1]-a)*7,P[:,1])
    i=np.random.default_rng(4).choice(i,min(len(i),60000 if rows is not None else 40000),replace=False); t=cKDTree(Q[i]); C=col[i]; o=col.copy()
    for q in np.array_split(u,max(1,len(u)//50000)): d,j=t.query(Q[q],k=80,workers=2); w=np.exp(-((d-d[:,:1])/r)**2); c=np.einsum('nkc,nk->nc',C[j],w)/w.sum(1)[:,None]; k=np.clip((hi-see[q])/(hi-lo),0,1)[:,None]; o[q]=col[q]*(1-k)+c*k
    return o
def grain(P,see,col,shift=(0,-.11,0),r=.012):
    """the fine structure of a seen place a little further down, laid over what no picture shows"""
    i=np.where(see>.72)[0]; u=np.where(see<.45)[0]
    if len(i)<3000 or len(u)<50: return col
    g=np.array([.3,.6,.1]); rng=np.random.default_rng(5); q=rng.choice(i,min(len(i),50000),replace=False); t=cKDTree(P[q]); lq=col[q]@g; o=col.copy(); full=cKDTree(P[i])
    for b in np.array_split(u,max(1,len(u)//60000)): d,j=full.query(P[b]+np.asarray(shift),workers=2); src=i[j]; dd,jj=t.query(P[src],k=24,workers=2); w=np.exp(-(dd/r)**2)+1e-6; low=(lq[jj]*w).sum(1)/w.sum(1); f=np.clip((col[src]@g)/np.maximum(1e-4,low),.45,1.9); k=np.clip((.45-see[b])/.25,0,1)*(d<.05); o[b]=col[b]*(1+(f-1)*k)[:,None]
    return o
def evenskin(P,col,see,tone,k=.55,r=.030,floor=.42,blotch=0.,hue=False):
    """broad shade left in the skin goes, small shadows and marks stay"""
    g=np.array([.3,.6,.1]); l=np.log(col@g+.004); n=len(P); i=np.random.default_rng(2).choice(n,min(n,26000),replace=False); w=.05+see[i]; t=cKDTree(P[i]); low=np.concatenate([(lambda d,j:(lambda a:(l[i][j]*a).sum(1)/a.sum(1))(np.exp(-(d/r)**2)*w[j]))(*t.query(P[i][q],k=140,workers=2)) for q in np.array_split(np.arange(len(i)),4)]); d,j=t.query(P,k=6,workers=2); a=1/(d+.002); low=(low[j]*a).sum(1)/a.sum(1); md=np.median(l[see>.6]) if (see>.6).sum()>500 else np.median(l); q=low-md; col=col*np.exp(-k*np.clip(q,-1.6,.8)-np.minimum(0,q+floor)*(1-k)*.8)[:,None]
    if blotch:      # soft dark blotches where an arm lay against the ribs in the pictures
        l2=np.log(col@g+.004); w2=.05+see[i]; dd,jj=t.query(P[i],k=60,workers=2); a2=np.exp(-(dd/.0075)**2)*w2[jj]; m1=(l2[i][jj]*a2).sum(1)/a2.sum(1); dd,jj=t.query(P[i],k=420,workers=2); a3=np.exp(-(dd/.026)**2)*w2[jj]; m2=(l2[i][jj]*a3).sum(1)/a3.sum(1); e2=m1-m2; d,j=t.query(P,k=5,workers=2); a=1/(d+.002); e2=(e2[j]*a).sum(1)/a.sum(1); col=col*np.exp(-blotch*np.minimum(0,e2+.035))[:,None]
    if not hue: return col
    # skin next to a coloured shirt is painted too red: its hue goes back to the skin's own
    t_=np.maximum(.004,np.asarray(tone,float)); c_=np.maximum(.001,col); rr=(c_[:,0]/c_[:,1])/(t_[0]/t_[1]); e_=np.maximum(1,rr/1.16)**.92; col=np.column_stack([col[:,0]/e_**.55,col[:,1]*e_**.45,col[:,2]*e_**.45]); return col
def nostripe(col,i,cfg):
    """a coloured stripe runs down the outside of the legs only"""
    c=col[i]; s=np.asarray(cfg['stripe'],float); u=s/np.linalg.norm(s); l=np.linalg.norm(c,axis=1); sat=(c.max(1)-c.min(1))/np.maximum(1e-4,c.max(1)); w=np.clip(((c@u)/np.maximum(1e-6,l)-.90)/.05,0,1)*np.clip((sat-.30)/.12,0,1); md=np.median(c[w<.05],0) if (w<.05).sum()>50 else np.median(c,0); col=col.copy(); col[i]=c*(1-w)[:,None]+md*w[:,None]; return col
def despeck(P,col,where,r=.011,lim=.66):
    """small dark marks on plain cloth go"""
    i=np.where(where(P))[0]
    if len(i)<500: return col
    g=np.array([.3,.6,.1]); rng=np.random.default_rng(4); j=rng.choice(i,min(len(i),9000),replace=False); t=cKDTree(P[j]); m=np.array([np.median(col[j][a],0) if len(a)>4 else [np.nan]*3 for a in t.query_ball_point(P[j],r)]); ok=~np.isnan(m[:,0]); t2=cKDTree(P[j][ok]); d,q=t2.query(P[i],k=5,workers=2); w=1/(d+.001); w/=w.sum(1,keepdims=True); md=(m[ok][q]*w[...,None]).sum(1); rt=(col[i]@g)/np.maximum(1e-5,md@g); k=np.maximum(np.clip((lim+.12-rt)/.12,0,1),np.clip((rt-1.38)/.20,0,1))[:,None]; col=col.copy(); col[i]=col[i]*(1-k)+md*k; return col
def sharp(a,b):
    """b picks one picture and has gaps where none is head-on; a blends and has none"""
    m=(b[0].sum(1)<=1e-6)[:,None]; return np.where(m,a[0],b[0]),np.where(m,a[1],b[1]),np.where(m,a[2],b[2]),a[3]
def bakebody(k,parts,full,Vw,r,occ,hd,ring,cfg,T=2048,bareim=None):
    t0=time.time(); parts=atlas(parts,T,cost=5.); S=Vw.S; fine=fine88.has(k); det=fine88.det(k,Vw,5.) if fine else hiN(Vw,5.); fx,ff=light(full[0],full[1],30000); arm_=nearcarry(full[0],full[3],full[2][:,ARM].sum(1)[:,None],fx,vnorm(fx,ff))[:,0]; fb=ff[~(arm_[ff]>.55).any(1)]; albR=fine88.alb(k,Vw,9.,.42,.45,1.45) if fine else rich(Vw,Vw.alb,9.,.42,.45,1.45); fine and print('   painted from the fine pictures'); armx_=nearcarry(full[0],full[3],full[2][:,ARM].sum(1)[:,None],fx,vnorm(fx,ff))[:,0]
    if bareim is not None: Bv=Bare(Vw,bareim); new_=k in cfg77.NEW; Bv=bare88.classes(k,Bv,bareim) if new_ else Bv; Z0={v:np.zeros((S,S,3),np.float32) for v in VIEW}
    base=np.zeros((T,T,3),np.float32); nm=np.zeros((T,T,3),np.float32); mat=np.zeros((T,T,3),np.float32); have=np.zeros((T,T),bool); AP=[];AN=[];AY=[];AXx=[];AW=[]; ROU=np.array(cfg77.ROUGH[k]); tone=cfg['tone']; J=r['A']; rep={}
    for p in parts:
        yy,xx,t,w=texels(p['uv'],p['F'],T); f=p['F'][t]; M_=sp.csr_matrix((w.ravel().astype(np.float32),f.ravel().astype(np.int32),np.arange(0,3*len(f)+1,3)),(len(f),len(p['X']))); ev=lambda A:M_@A; P=ev(p['X']); hx,hf,hn,hw=p['hi']; N=nrm(nearcarry(hx,hn,hn,P,nrm(ev(p['N'])),.012)) if p['kind']=='pic' or p.get('fine') else nrm(ev(p['N'])); n=len(P)
        if p['kind']=='pic':
            G_=ev(np.column_stack([p['W'][:,ARM[::2]].sum(1),p['W'][:,ARM[1::2]].sum(1),p['W'][:,LEG[::2]].sum(1),p['W'][:,LEG[1::2]].sum(1)])); arm=np.clip((G_[:,0]+G_[:,1]-.35)/.3,0,1); leg=G_[:,2]+G_[:,3]; rm_,gp_=cfg.get('trim',{}).get(p['name'],TRIM[p['name']]); V1=trimmed(Vw,p['allow'],rm_,gp_); pw_=cfg.get('power',{}).get(p['name'],14.); PV0=lambda V_,q_:paint(P,N,fx,ff,V_,albR,det,p['allow'],power=q_,front=1.15,occ=occ,ban=cfg.get('ban',{}).get(p['name'])); PV=lambda V_:PV0(V_,pw_) if pw_<=16 else sharp(PV0(V_,14.),PV0(V_,pw_))
            col,dn,cl,see=PV(V1) if not p.get('painter') else p['painter'](P,N,Vw,albR,det)
            if p['name'] in('skin','top','vest') and (arm<.9).any(): c2,d2,l2,s2=PV(noarm(V1,fx,ff,armx_,near=cfg.get('near',{}).get(p['name'],13))); m_=np.clip((arm-.25)/.4,0,1); a_=(s2+1e-5)*(1-m_)*(c2.sum(1)>0); b_=(see+1e-5)*m_*(col.sum(1)>0); q_=np.maximum(1e-9,a_+b_); a_,b_=(a_/q_)[:,None],(b_/q_)[:,None]; col=c2*a_+col*b_; dn=d2*a_+dn*b_; cl=l2*a_+cl*b_; see=s2*(1-m_)+see*m_
            if bareim is not None and p['name']!='shoes':
                c2,_,_,s2=paint(P,N,fx,fb,Bv,Bv.alb,Z0,bare88.ALLOW(k,p['name']) if new_ else [1],power=16.,front=1.0,turn=.80,views=cfg.get('bareviews',('left','right'))); s2=s2*(1-arm); m=(see>.8)&(s2>.8)
                if m.sum()>800: g=np.median(col[m],0)/np.maximum(.004,np.median(c2[m],0)); c2=c2*np.clip(g,.6,1.7)
                u=(1-see)*s2; q=np.maximum(1e-6,see+u); col=(col*see[:,None]+c2*u[:,None])/q[:,None]; seeC=np.maximum(see,s2*.98)
            else: seeC=see.copy()
            # insides of the legs are in no picture: the outsides, mirrored
            for sg in(1,-1):
                g_=(leg>.35)&(P[:,0]*sg>0); yb=np.linspace(0,.55,60); vb=full[0][(full[0][:,0]*sg>.002)&(full[0][:,1]<.55)&(full[2][:,LEG].sum(1)>.5)]; ib=np.clip(np.searchsorted(yb,vb[:,1]),0,59); cx=np.array([(vb[ib==q,0].min()+vb[ib==q,0].max())/2 if (ib==q).sum()>3 else np.nan for q in range(60)]); ok=~np.isnan(cx)
                if ok.sum()<5: continue
                cx=np.interp(np.arange(60),np.where(ok)[0],cx[ok]); i_=np.clip(np.searchsorted(yb,P[:,1]),0,59); inn=(P[:,0]-cx[i_])*sg<0; src=np.where(g_&(seeC>.75)&~inn)[0]; dst=np.where(g_&(seeC<.55)&inn)[0]
                if len(src)<500 or len(dst)<50: continue
                src=src[::max(1,len(src)//250000)]; Pm=P[dst].copy(); Pm[:,0]=2*cx[i_[dst]]-Pm[:,0]; Nm=N[dst]*[-1,1,1]; ax_=np.array([.22,1.,1.]); d_,j_=cKDTree(np.column_stack([P[src]*ax_,N[src]*.008])).query(np.column_stack([Pm*ax_,Nm*.008]),k=3,workers=2); w3=1/(d_+.0006)**2; w3/=w3.sum(1,keepdims=True); f3=np.clip((.026-d_[:,0])/.012,0,1)*(1-seeC[dst]/.55); col[dst]=col[dst]*(1-f3)[:,None]+(col[src][j_]*w3[...,None]).sum(1)*f3[:,None]; dm=(dn[src][j_]*w3[...,None]).sum(1)*[-1,1,1]; s3=np.clip(((see[src][j_]*w3).sum(1)-.35)/.3,0,1)*f3; dn[dst]=dn[dst]*(1-s3)[:,None]+dm*s3[:,None]; cl[dst]=cl[dst]*(1-s3)[:,None]+(cl[src][j_]*w3[...,None]).sum(1)*s3[:,None]; col=nostripe(col,dst,cfg) if p['name']=='pants' and cfg.get('stripe') is not None else col; seeC[dst]=np.maximum(seeC[dst],.9*f3); see[dst]=np.maximum(see[dst],.9*s3)
            region=G_*.30
            col=fillfrom(P,N,seeC,[col],part=region,alpha=.02)[0]; _,dn,cl=fillfrom(P,N,see,[np.zeros((n,1)),dn*see[:,None],cl],part=region,alpha=.02); cl/=np.maximum(1e-6,cl.sum(1,keepdims=True)); rep[p['name']]=[round(float((seeC>.5).mean()),2)]
            if p['name']!='shoes': col=softfill(P,seeC,col,rows=(float(np.percentile(P[:,1],99.8)),cfg.get('band',.05)) if p['name']=='pants' else None)
            if p['name'] in cfg.get('grain',()): col=grain(P,seeC,col)
            if p['name'] in cfg.get('pattern',{}): v_,b_=cfg['pattern'][p['name']]; col=bare88.pattern(P,N,see if cfg.get('ownpattern') else seeC,col,albR[v_],S,b_)
            q_=cfg.get('level',{}).get(p['name'],0)
            if q_: col=evenskin(P,col,seeC,tone,k=q_,r=.05,floor=9.)
            if p['name'] in cfg.get('levelin',{}): k_,r_,wh_=cfg['levelin'][p['name']]; w_=wh_(P,N)[:,None]; col=col*(1-w_)+evenskin(P,col,seeC,tone,k=k_,r=r_,floor=9.)*w_
            if p['name'] in cfg.get('clean',{}): col=despeck(P,col,cfg['clean'][p['name']])
            if p['name'] in cfg.get('hemband',{}): col=hemband(P,seeC,arc([c_ for c_ in p['C'] if c_[:,1].mean()<.25]),col,cfg['hemband'][p['name']].get('w',.0105))
            if p['name'] in cfg.get('paint',{}):      # the garment's own colour, folds and prints kept
                for q,c_ in cfg['paint'][p['name']].items(): m=cl[:,q]>.5; md=np.median(col[m&(seeC>.6)],0) if (m&(seeC>.6)).sum()>200 else np.median(col[m],0) if m.any() else np.ones(3); g=lin(np.asarray(c_)/255.)/np.maximum(.004,md); like=np.ones(n) if p['name'] not in cfg.get('prints',()) else np.clip(((col@md)/np.maximum(1e-6,np.linalg.norm(col,axis=1)*np.linalg.norm(md))-.90)/.07,0,1); col=np.where(m[:,None],col*(1+(g-1)*like[:,None]),col)
            mw=cfg.get('metalwhere',{}).get(p['name'])
            if mw is not None: k_=np.asarray(mw(P),float); cl=cl.copy(); cl[:,7]+=cl[:,4]*(1-k_); cl[:,4]*=k_
            col=metalcolor(col,cl[:,4]); N2=nrm(N+dn*cfg.get('relief',{}).get(p['name'],1.15)); ro=cl@ROU; met=cl[:,4]*(p['name']!='skin'); sk=np.zeros(n)
            fx_=cfg.get('fixup',{}).get(p['name'])
            if fx_ is not None: fx_.C=p['C']; col,ro,met,N2=fx_(P,N,N2,col,ro,met,cl)
            if p['name']=='skin':
                sk=np.ones(n); met=np.zeros(n); g=cfg['skingain']; col=evenskin(P,col,see,tone,k=cfg.get('even',.55),blotch=cfg.get('blotch',0.),hue=True)*g; lum=col@GL; bad=np.abs(np.log(np.maximum(1e-3,lum)/(tone@GL)))>cfg.get('odd',1.1); 
                if ring is not None:      # at the neck: the head's own colour and direction
                    q=P-ring['c']; h=-(q@ring['ax']); a=np.arctan2(q@ring['e1'],q@ring['e2']); wn_=np.clip(1-h/.055,0,1)*(np.linalg.norm(q,axis=1)<.15); wn_=wn_*wn_*(3-2*wn_); rt=at(ring['g'],ring['col'],a)/np.maximum(.004,at(ring['g'],ring['own']*g,a)); rc_=at(ring['g'],ring['col'],a); lr_=np.clip((col@GL)/np.maximum(.004,rc_@GL),.55,1.25)**.35; col=col*(1-wn_)[:,None]+rc_*lr_[:,None]*wn_[:,None] if cfg.get('neckblend',1) else col*(1+(np.clip(rt,.45,2.2)-1)*wn_[:,None]); wq=np.clip(1-h/.022,0,1)*(np.linalg.norm(q,axis=1)<.12); wq=(wq*wq*(3-2*wq))[:,None]; N2=nrm(N2*(1-wq)+nrm(at(ring['g'],ring['nor'],a))*wq)
                if cfg.get('cuff') is not None:
                    gc_,gr_,t0_,t1_=cfg['cuff']
                    for sd_ in'LR': w_=J['Wrist'+sd_]; ax2=nrm(J['Elbow'+sd_]-w_); tq=(P-w_)@ax2; k_=(np.clip((t0_-tq)/.003,0,1)*(np.linalg.norm(P-w_,axis=1)<.09))[:,None]; col=col*(1-k_)+np.asarray(gc_)*k_; ro=ro*(1-k_[:,0])+gr_*k_[:,0]; sk=sk*(1-k_[:,0])
            elif p['name'] in cfg.get('hemband',{}): h_=cfg['hemband'][p['name']]; col,N2=sewn(P,N,arc([c_ for c_ in p['C'] if c_[:,1].mean()<.25]),col,N2,w=h_.get('w',.0105),two=False,dark=.72,thread=h_.get('thread'))
            elif cfg.get('hem',{}).get(p['name']) is not None and len(p['C']): col,N2=sewn(P,N,arc(p['C']),col,N2,**cfg['hem'][p['name']])
            if p['name'] in cfg.get('fabric',{}): col,N2,ro=cfg['fabric'][p['name']](P,N,N2,col,ro,cl)
        elif p['kind']=='hand':
            col,ro=handcolor(P,N,r,p['name'][-1],tone,hx,hf); sd_=p['name'][-1]; a_=template_joints(r,sd_); wr_=a_['wrist']; mid=nrm((a_['f3']+a_['f4'])/2-wr_); lat=nrm((a_['f2']-a_['f5'])-((a_['f2']-a_['f5'])@mid)*mid); up=np.cross(mid,lat)*(1 if sd_=='R' else -1); th_=a_['f1']-wr_
            if (th_-th_@mid*mid)@up>0: up=-up
            jm={q:v*1.9 for q,v in a_.items()}; Pm=P*1.9; e_=.00025; h0,cr,ve=handfield(Pm,jm,up,lat,mid,None); gr=np.stack([(handfield(Pm+np.eye(3)[q]*e_,jm,up,lat,mid,None)[0]-h0)/e_ for q in range(3)],1); gr-=(gr*N).sum(1,keepdims=True)*N; l_=np.linalg.norm(gr,axis=1,keepdims=True); gr*=np.minimum(1,.9/np.maximum(1e-6,l_)); N2=nrm(N-gr*cfg.get('handrelief',1.)); dk=np.clip(1-(tone@GL)/.42,0,1); col=col*(1-(.13+.07*dk)*cr)[:,None]*(1-ve[:,None]*np.array([.10,.05,.02])); col*=(1+.10*(vn(Pm/.004)-.5)+.12*(vn(Pm/.011)-.5))[:,None]; met=np.zeros(n); sk=np.ones(n)
            if cfg.get('cuff') is not None: gc_,gr_,t0_,t1_=cfg['cuff']; tq=(P-wr_)@mid; k_=np.clip((t1_-tq)/.004,0,1)[:,None]; col=col*(1-k_)+np.asarray(gc_)*k_; ro=ro*(1-k_[:,0])+gr_*k_[:,0]; sk=1-k_[:,0]; N2=nrm(N2*(1-k_)+N*k_)
            if cfg.get('nail') is not None: col=cfg['nail'](P,N,a_,up,lat,col,ro)
            if cfg.get('gloves') is not None: col,N2,ro=cfg['gloves'](P,N,N2,col,ro,a_,mid,lat,up); sk=np.zeros(n)
        else: col,N2,ro,met,sk=p['fn'](P,N,ev(p['uvw']) if p.get('uvw') is not None else None)
        NM=r['nmat'](p['W']).astype(np.float32); mm=(M_@NM.reshape(len(p['X']),9)).reshape(-1,3,3); N3=nrm(np.einsum('ni,nij->nj',N2,mm)); base[yy,xx]=np.clip(col,0,1); nm[yy,xx]=N3; mat[yy,xx]=np.stack([np.ones(n),ro,np.where(met>1.,met-1.,np.where(met>.5,1.,.5*sk))],1); have[yy,xx]=True; AP.append(P);AN.append(N);AW.append(ev(p['W'][:,ARM].sum(1)));AY.append(yy);AXx.append(xx)
    P,N,yy,xx=np.vstack(AP),np.vstack(AN),np.concatenate(AY),np.concatenate(AXx); XX=np.vstack([p['X'] for p in parts]); off=np.r_[0,np.cumsum([len(p['X']) for p in parts])]; FF=np.vstack([p['F']+o for p,o in zip(parts,off)]); HX,HF=hd; AX_=np.vstack([XX,HX]); AF=np.vstack([FF,HF+len(XX)]); s_=np.random.default_rng(0).choice(len(P),min(len(P),240000),replace=False); aw=np.concatenate([p['W'][:,ARM].sum(1) for p in parts]+[np.zeros(len(HX))]); fa_=aw[AF].mean(1); lo_=lambda k_:(lambda F_:(AX_[np.unique(F_)],np.searchsorted(np.unique(F_),F_)))(AF[k_]); wa_=np.concatenate(AW)[s_]; ao=np.ones(len(s_)); t_=wa_<.9
    if t_.any(): x_,f_=lo_(fa_<.60); ao[t_]=occlusion(P[s_][t_],N[s_][t_],x_,f_,n=72,R1=.085,res=1100)
    a_=wa_>.1
    if a_.any(): x_,f_=lo_(fa_>.35); q_=occlusion(P[s_][a_],N[s_][a_],x_,f_,n=72,R1=.085,res=1100); m_=np.clip((wa_[a_]-.1)/.8,0,1); ao[a_]=ao[a_]*(1-m_)+q_*m_
    d,j=cKDTree(np.column_stack([P[s_],N[s_]*.01])).query(np.column_stack([P,N*.01]),k=4,workers=2); w=1/(d+.0005); mat[yy,xx,0]=(ao[j]*w).sum(1)/w.sum(1); print('   baked body',round(time.time()-t0,1),'s, used',round(have.mean(),2),'seen',rep); return parts,{'base':bleed(base,have),'nrm':bleed(nm,have),'mat':bleed(mat,have),'have':have}
