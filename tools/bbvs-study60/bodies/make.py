# make.py id [...] : full fighter bake
import sys; sys.path.insert(0,'/home/claude/w73/bake'); sys.path.insert(0,'/home/claude/bodies/view')
from bake import *
BONE2=dict(Pelvis='Pelvis',Lumbar='Lumbar',Thorax='Thorax',Chest='Chest',Neck='Neck',Head='Head')
for s in 'RL': BONE2.update({'Clavicle'+s:'Clavicle'+s,'Shoulder'+s:'Arm1'+s,'Forearm'+s:'Fore0'+s,'Twist'+s:'Fore1'+s,'Hand'+s:'Hand'+s,'Thigh'+s:'Leg1'+s,'Shin'+s:'Shin'+s,'Calf'+s:'Shin'+s,'Quad'+s:'Leg1'+s,'Hamstring'+s:'Leg1'+s,'Ankle'+s:'Ankle'+s,'Toe'+s:'Toe'+s})
def region(bone):
    s=bone[-1] if bone[-1] in 'RL' else ''
    if bone[:-1] in('Shoulder','Forearm','Hand','Twist') or any(bone.startswith(f) for f in FING): 
        for f in FING:
            if bone.startswith(f): s=bone[len(f)]
        return 'arm'+s
    if bone[:-1] in('Thigh','Shin'): return 'leg'+s
    if bone[:-1] in('Ankle','Toe'): return 'foot'+s
    if bone in('Chest','Pelvis','Neck','Lumbar','Thorax') or bone.startswith('Clavicle'): return 'torso'
    return 'other'
def bodyspec(id,o):
    c=CAST[id]['body']; fem=o.prof['female']; loc={'stomach-pregnant-incr':c.get('belly',0)}
    if not fem: loc.update({'torso-vshape-incr':.35*(1-c.get('belly',0)*2),'measure-neck-circ-incr':.5,'l-upperarm-shoulder-muscle-incr':.35,'r-upperarm-shoulder-muscle-incr':.35,'torso-muscle-pectoral-incr':.35,'l-lowerarm-muscle-incr':.4,'r-lowerarm-muscle-incr':.4,'l-hand-scale-incr':.25,'r-hand-scale-incr':.25})
    else: loc.update({'torso-vshape-incr':.1,'l-upperarm-shoulder-muscle-incr':.2,'r-upperarm-shoulder-muscle-incr':.2})
    loc.update(c.get('local',{})); loc={k:v for k,v in loc.items() if abs(v)>1e-4}
    B=o.prof['build']; e=B-1; hv=max(0,e); mass=dict(wide=1+.80*hv+.30*min(0,e)+.04,girth=1+.62*hv+.25*min(0,e),depth=1+.46*hv+.15*min(0,e),arm=1.05+.62*hv+.25*min(0,e),leg=1.0+.42*hv+.2*min(0,e),hips=1+.40*hv,neckr=1.08+.5*hv,hand=1.05+.32*hv,define=.32) if not fem else dict(wide=1.03+.6*hv,girth=1+.6*hv,depth=1+.4*hv,arm=1.02+.5*hv,leg=1.02+.5*hv,hips=1+.4*hv,neckr=1.,hand=1.0,define=.22)
    mass.update({k:c[k] for k in mass if k in c}); return dict(mass,gender=1. if fem else 0.,muscle=c['m'],weight=c['w'],age=c.get('a',.62),proportions=c.get('p',.75 if not fem else 1.),local=loc)
def shellcolor(o,tag,cnt,kinds=None):
    best=None
    for i,(b,k,g,s,n,bb,c) in enumerate(o.parts):
        if g==tag and n in cnt and (best is None or n>best[1]): best=(i,n,k)
    if best is None: return None,None
    v=o.pid==best[0]; return (np.median(o.C[v],0) if v.any() else np.array(o.parts[best[0]][6])),best[2]
def lip(X,F,W,N,rest,depth=.012,inset=.006):
    """turn the open edges inward so cloth has thickness"""
    n=len(X); Xs=[X];Fs=[F];Ws=[W];Rs=[rest];m=n
    A={}; E=edges(F); nb=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); cen=(nb@X)/np.maximum(1,np.asarray(nb.sum(1)))
    B=boundary(F); bv=np.unique(B); ix=-np.ones(n,int); ix[bv]=np.arange(len(bv)); t=nrm(cen[bv]-X[bv]); t=nrm(t-(t*N[bv]).sum(1)[:,None]*N[bv])
    # one steady direction along each edge, so the turned-in strip never sticks out at a corner
    Lb=sp.coo_matrix((np.ones(2*len(B)),(np.r_[ix[B[:,0]],ix[B[:,1]]],np.r_[ix[B[:,1]],ix[B[:,0]]])),(len(bv),)*2).tocsr()
    for _ in range(5): t=nrm(t+Lb@t); t=nrm(t-(t*N[bv]).sum(1)[:,None]*N[bv])
    ed=nrm(X[B[:,1]]-X[B[:,0]]); tg=np.zeros((len(bv),3)); np.add.at(tg,ix[B[:,0]],ed); np.add.at(tg,ix[B[:,1]],ed); tg=nrm(tg); t2=nrm(t-(t*tg).sum(1)[:,None]*tg*.6); t=np.where(np.isfinite(t2).all(1)[:,None],t2,t)
    r1=X[bv]-N[bv]*inset; r2=r1+t*depth-N[bv]*.001
    a,b=B[:,0],B[:,1]; ia,ib=ix[a],ix[b]; k=len(bv); f=np.concatenate([np.stack([b,a,n+ia],1),np.stack([b,n+ia,n+ib],1),np.stack([n+ib,n+ia,n+k+ia],1),np.stack([n+ib,n+k+ia,n+k+ib],1)])
    return np.concatenate([X,r1,r2]),np.concatenate([F,f]),np.concatenate([W,W[bv],W[bv]]),np.concatenate([rest,rest[bv],rest[bv]]),np.concatenate([np.zeros(n,bool),np.ones(2*k,bool)]),bv
def garment_layer(s,o,Po,kind,tag,col,band=None):
    N=vnorm(o.X,o.F); rest=o.T@Po; bd=np.unique(boundary(o.F)); hem=dist_to(o.X,o.F,bd); X=o.X.copy()
    if band: X=X+N*(band[1]*sm(band[0]+.0025,band[0]-.0025,hem))[:,None]
    V,F,W,R,inner,bv=lip(X,o.F,o.W,N,rest); l=layer(V,F,W,R,kind,tag,col,soft=.6); l.hem=np.concatenate([hem,np.zeros(2*len(bv))]); l.C[inner]*=.55; l.cr[inner]=.004; l.n0=len(o.X); l.o=o; return l
def host(o,b,layers,Po_list,shell_ids):
    pass
def make(id,verbose=1):
    t0=time.time(); o=Old(id); C=CAST[id]; sp_=bodyspec(id,o); b=build(J=o.J,**sp_); s=Fit(b,2); Po=oldrest(o,b); L=[]; log=lambda *a:print(id,round(time.time()-t0,1),*a,flush=True) if verbose else None
    log('body',len(b.V)); T=C['tops']; bk,bo=C['bottom']; cover=np.full(len(s.V),-1.)
    # --- pants
    pcol,pk=shellcolor(o,3,{5544,6048}); P=sim(s,pants(s,bk,fit=bo.get('fit',1.),cut=bo.get('len')),bend=6e-6); pants_l=garment_layer(s,P,Po,KIND.get(pk,2),3,pcol); pants_l.tag=np.where(np.abs(pants_l.code)==2,3,4); L.append(pants_l); cover=np.maximum(cover,np.minimum.reduce([1.07-s.y,s.noarm(),(({'short':.72}.get(bk,1.9) if bo.get('len') is None else bo['len'])-.06-s.leg)*.48+2*np.maximum(0,.25-s.lw)])); log('pants',len(P.X))
    # --- tops
    tcol,tk=shellcolor(o,1,{12672}); extra=.0
    for i,(kd,k) in enumerate(T):
        if kd in('cut',): g=tee(s,sleeve=0,neck=k.get('neck','crew'),fit=k.get('fit',1.),hem=.985,waist=.95,thick=.006)
        elif kd=='tee': g=tee(s,sleeve=k.get('sleeve',.62),neck=k.get('neck','crew'),fit=k.get('fit',1.),hem=.975,waist=.95,thick=.006)
        elif kd=='long': g=tee(s,sleeve=1.88,neck=k.get('neck','crew'),fit=k.get('fit',1.05),hem=.965,waist=.92,thick=.007)
        else: raise SystemExit('todo '+kd)
        g.thick=g.thick+.014*sm(1.15,1.09,g.X0[:,1])*(g.aw<.3); sim(s,g,bend=4e-6); l=garment_layer(s,g,Po,KIND.get(tk,2),1,tcol,band=(.016,.0016)); l.tag=np.where(np.abs(l.code)==1,2,1); L.append(l); cover=np.maximum(cover,(g.S.T@np.ones(len(g.X)) if False else np.where(np.isin(np.arange(len(s.V)),g.S.tocoo().col[g.S.tocoo().data>.999]),0,-1))); g.keep=True; log(kd,len(g.X))
    # --- skin: everything not under cloth. covered = far enough inside a garment
    cov=np.zeros(len(s.V),bool)
    for l in L:
        q=l.o.S.tocoo(); hem=l.hem[:l.n0]; m=q.data>.999; cov[q.col[m]]|=hem[q.row[m]]>.03
    head=s.W[:,SI['Head']]; f=np.minimum(np.where(cov,-1.,1.),(.55-head)*3); f=np.where(cov,-1.,(.62-head)); ft=sum(s.W[:,SI[n+q]] for q in 'RL' for n in('Ankle','Toe')); barefoot=C.get('barefoot'); keep=((f[s.F]>0).any(1))&(barefoot or (ft[s.F]<.25).all(1))&~cov[s.F].all(1)&(head[s.F]<.72).all(1); fc=s.F[keep]; u,i=np.unique(fc,return_inverse=True); sk=None
    for q in range(len(o.parts)):
        if o.parts[q][1]=='skin' and o.parts[q][4] in(7056,2520,4536): sk=np.median(o.C[o.pid==q],0); break
    if sk is None: q=o.S[:,0]==1; sk=np.median(o.C[np.round(o.S[:,0])==1],0)
    SK=layer(s.V[u],i.reshape(-1,3),s.W[u],(s.S@Po)[u],1,0,sk,N=s.N[u]); L.append(SK); log('skin',len(u),'color',sk.round(3))
    # --- details from the old model
    ids=[i for i,p in enumerate(o.parts) if p[4] not in DROP and region(p[0])!='other' and not(region(p[0]).startswith('arm') and p[1]=='skin') and not (p[0].startswith('Hand') or any(p[0].startswith(f) for f in FING))]
    foot=[i for i in ids if region(o.parts[i][0]).startswith('foot')]; det=[i for i in ids if i not in set(foot)]
    det+=[i for i,p in enumerate(o.parts) if p[0][:-1]=='Forearm' and p[1]=='skin' and p[4] not in(4536,) and p[4] not in DROP]
    if foot:
        u,F=o.sel(foot); V=o.P[u]; W=np.zeros((len(u),len(SLOTS))); X=np.zeros_like(V); Nn=np.zeros_like(V)
        for sd in 'RL':
            q=(V[:,0]>0)==(sd=='L'); p,R=b.bind['Ankle'+sd]; X[q]=(V[q]-o.J['Ankle'+sd])@R.T+p; Nn[q]=o.N[u][q]@R.T; tw=np.zeros(q.sum())
            for k in range(4):
                nm=np.array(o.names)[o.SI[u][q][:,k]]; w=o.SW[u][q][:,k]; tw+=np.where(np.char.startswith(nm,'Toe'),w,0)
            W[q,SI['Toe'+sd]]=tw; W[q,SI['Ankle'+sd]]=1-tw
        S=layer(X,F,W,V,2,8,o.C[u],N=Nn); S.kind=np.round(o.S[u,0]).astype(int); S.tag[:]=8; L.append(S); log('shoes',len(u))
    if det:
        hosts=L[:-2] if foot else L[:-1]; hosts=[l for l in hosts]+[SK]; HV=np.concatenate([l.rest for l in hosts]); HX=np.concatenate([l.V for l in hosts]); HW=np.concatenate([l.W for l in hosts]); n=0; HF=[]; 
        for l in hosts: HF.append((l.F if not hasattr(l,'n0') else l.F[(l.F<l.n0).all(1)])+n); n+=len(l.V)
        HF=np.concatenate(HF); Nr=vnorm(HV,HF); Nx=vnorm(HX,HF); cd=np.concatenate([l.code for l in hosts]); sh=[i for i,p in enumerate(o.parts) if p[4] in(12672,7056,6552,2520,4536,5544,6048,4320)]; su,sF=o.sel(sh); t,ba,d=nearest(o.P[su],sF,HV,maxd=.12); pt=np.einsum('vk,vkj->vj',ba,o.P[su][sF[np.maximum(t,0)]]); h=np.where(t>=0,((pt-HV)*Nr).sum(1),0); h=np.clip(h,-.06,.08); h=smooth(h[:,None],HF,25)[:,0]; HI=HV+Nr*h[:,None]; NI=vnorm(HI,HF)
        u,F=o.sel(det); pr=np.array([region(o.parts[k][0]) for k in range(len(o.parts))]); rg=pr[o.pid[u]]; X=np.zeros((len(u),3)); W=np.zeros((len(u),len(SLOTS)))
        for r in np.unique(rg):
            q=rg==r; sg=1 if r.endswith('L') else -1; hf=HF[(np.abs(cd[HF])==3).any(1)|((np.abs(cd[HF])==2).any(1))] if r=='torso' else HF[(cd[HF]==sg*(1 if r[:3]=='arm' else 2)).any(1)]; t,ba,d=nearest(HI,hf,o.P[u][q],maxd=.25); ok=t>=0; f=hf[np.maximum(t,0)]; ip=lambda A:np.einsum('vk,vkj->vj',ba,A[f]); pp=ip(HI); n0=nrm(ip(NI)); off=((o.P[u][q]-pp)*n0).sum(1); tang=o.P[u][q]-pp-off[:,None]*n0; X[q]=ip(HX)+nrm(ip(Nx))*(np.maximum(off,-.004)+.0022)[:,None]+tang*.5; W[q]=ip(HW)
        D=layer(X,F,W/np.maximum(1e-9,W.sum(1,keepdims=True)),o.P[u],2,1,o.C[u]); D.kind=np.round(o.S[u,0]).astype(int); D.tag=np.where(np.round(o.S[u,1])>=1,20,20); D.cr[:]=0; L.append(D); log('details',len(u),'parts',len(det))
    return o,b,s,Po,L
def finish(id,o,b,s,Po,L,ratio=.42):
    for l in L:
        n=len(l.V)
        if hasattr(l,'n0'): shrink(l,ratio)
        elif l is L[-1] or n>60000 or (l.kind==1).all(): shrink(l,min(1,16000/n)) if n>20000 else None
        print('  layer',n,'->',len(l.V),len(l.F))
    occlusion(L); n=pack(L,b,W73+f'bin/{id}.b73',dict(id=id,female=bool(o.prof['female']),scale=CAST[id]['body'].get('size',1.)*o.prof['height'],bones={n:[float(v) for v in (b.J[n]-b.J[o.par[n]])] for s_ in 'RL' for n in('Clavicle'+s_,'Shoulder'+s_,'Thigh'+s_)})); return n
if __name__=='__main__':
    from view import sheet
    for id in sys.argv[1:]:
        r=make(id); L=r[-1]; print(finish(id,*r)); V=np.concatenate([l.V for l in L]); F=[];n=0
        for l in L: F.append(l.F+n); n+=len(l.V)
        C=np.concatenate([np.sqrt(np.clip(l.C,0,1))*(.35+.65*l.ao[:,None]) for l in L]); z=np.load(f'{W73}heads/{id}.npz')
        for q in range(8):
            if f'p{q}' in z.files: P=z[f'p{q}']; F.append(z[f'i{q}']+n); n+=len(P); V=np.concatenate([V,P]); C=np.concatenate([C,np.clip(z[f'c{q}'],0,1)**.5 if f'c{q}' in z.files else np.ones((len(P),3))*.5])
        sheet(f'{W73}out/m_{id}.jpg',[dict(V=V,F=np.concatenate(F),C=C,name=id)],w=430,h=760,fov=23,views=(0,45,90,180),at=[0,.98,0],two=True)
