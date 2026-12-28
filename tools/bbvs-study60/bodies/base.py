# base.py : anatomical body (Anny: CC0/Apache-2.0 data) placed on the game's skeleton, in a relaxed bind pose, with twist-aware skin weights
import numpy as np, torch, warnings, os, json
warnings.filterwarnings('ignore')
_m=None
def anny_model():
    global _m
    if _m is None:
        import anny; _m=anny.Anny(topology="anny",local_changes="all").to(dtype=torch.float32)
    return _m
FING=['Thumb','Index','Middle','Ring','Pinky']
SLOTS=['Pelvis','Lumbar','Thorax','Chest','Neck','Head']+[n+s for s in 'RL' for n in ['Clavicle','Arm0','Arm1','Fore0','Fore1','Hand']+[f+j for f in FING for j in('','PIP','DIP')]+['Leg0','Leg1','Shin','Ankle','Toe']]
SI={n:i for i,n in enumerate(SLOTS)}
def slotmap():
    M={'root':{'Pelvis':1},'spine05':{'Pelvis':.45,'Lumbar':.55},'spine04':{'Lumbar':.55,'Thorax':.45},'spine03':{'Thorax':1},'spine02':{'Thorax':.4,'Chest':.6},'spine01':{'Chest':1},
       'neck01':{'Chest':.45,'Neck':.55},'neck02':{'Neck':1},'neck03':{'Neck':.5,'Head':.5},'head':{'Head':1},'eye.L':{'Head':1},'eye.R':{'Head':1}}
    for s in 'RL':
        t='.'+s; M['pelvis'+t]={'Pelvis':1}; M['upperleg01'+t]={'Leg0'+s:1}; M['upperleg02'+t]={'Leg1'+s:1}; M['lowerleg01'+t]=M['lowerleg02'+t]={'Shin'+s:1}; M['foot'+t]={'Ankle'+s:1}
        for i in range(1,6):
            for j in range(1,4): M[f'toe{i}-{j}{t}']={'Toe'+s:1}
        M['clavicle'+t]={'Clavicle'+s:1}; M['shoulder01'+t]={'Clavicle'+s:.6,'Arm0'+s:.4}; M['upperarm01'+t]={'Arm0'+s:1}; M['upperarm02'+t]={'Arm1'+s:1}; M['lowerarm01'+t]={'Fore0'+s:1}; M['lowerarm02'+t]={'Fore1'+s:1}; M['wrist'+t]={'Hand'+s:1}
        for i in range(1,5): M[f'metacarpal{i}{t}']={'Hand'+s:1}
        for i,f in enumerate(FING):
            for j,k in enumerate(('','PIP','DIP')): M[f'finger{i+1}-{j+1}{t}']={f+k+s if False else (f+s+k if k else f+s):1}
    return M
# finger slot names follow the game's own bone names: IndexR, IndexRPIP, IndexRDIP
SLOTS=[n if not any(n.startswith(f) for f in FING) else n for n in SLOTS]
def _fix():
    out=['Pelvis','Lumbar','Thorax','Chest','Neck','Head']
    for s in 'RL': out+=['Clavicle'+s,'Arm0'+s,'Arm1'+s,'Fore0'+s,'Fore1'+s,'Hand'+s]+[f+s+j for f in FING for j in('','PIP','DIP')]+['Leg0'+s,'Leg1'+s,'Shin'+s,'Ankle'+s,'Toe'+s]
    return out
SLOTS=_fix(); SI={n:i for i,n in enumerate(SLOTS)}
def nrm(v): return v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
class Body: pass
def skeleton(male,wide=1.,hips=1.):
    """game rest joints (world, arms/legs straight down)"""
    sh=(.227 if male else .188)*wide; hp=(.121 if male else .106)*hips
    J=dict(Pelvis=(0,1.02,0),Lumbar=(0,1.028,0),Thorax=(0,1.183,0),Chest=(0,1.358,0),Neck=(0,1.662,.012),Head=(0,1.784,.024))
    for s,x in(('R',-1),('L',1)): J.update({'Clavicle'+s:(x*.054*wide,1.567,0),'Shoulder'+s:(x*sh,1.579,0),'Forearm'+s:(x*sh,1.219,0),'Hand'+s:(x*sh,.903,0),'Thigh'+s:(x*hp,1.02,0),'Shin'+s:(x*hp,.528,0),'Ankle'+s:(x*hp,.052,0),'Toe'+s:(x*hp,-.041,.143)})
    return {k:np.array(v,float) for k,v in J.items()}
def fitted(J,wide,hips):
    J={k:np.array(v,float) for k,v in J.items()}
    for s_,x in(('R',-1),('L',1)):
        for k in('Clavicle','Shoulder','Forearm','Hand'): J[k+s_]=J[k+s_]*[wide,1,1]
        for k in('Thigh','Shin','Ankle','Toe'): J[k+s_]=J[k+s_]*[hips,1,1]
    return J
LEN=dict(up=.36,fore=.316,thigh=.492,shin=.476)
def build(gender=0.,age=.66,muscle=.85,weight=1.,height=.5,proportions=.6,local=None,arm=1.,leg=1.,girth=1.,depth=1.,waist=0.,wide=1.,hips=1.,define=0.,neckr=1.,hand=1.,taper=0.,J=None):
    m=anny_model(); male=gender<.5; ph=dict(gender=gender,age=age,muscle=muscle,weight=weight,height=height,proportions=proportions)
    lc={k:v for k,v in (local or {}).items()}
    with torch.no_grad(): o=m(pose_parameters=torch.eye(4)[None,None].repeat(1,m.bone_count,1,1),phenotype_kwargs=ph,local_changes_kwargs=lc)
    V=o['rest_vertices'][0].numpy().astype(float); V=np.stack([V[:,0],V[:,2],-V[:,1]],1); B=o['rest_bone_poses'][0].numpy().astype(float); H=np.stack([B[:,0,3],B[:,2,3],-B[:,1,3]],1); A={n:H[i] for i,n in enumerate(m.bone_labels)}
    # symmetrize joints
    for n in list(A):
        if n.endswith('.R'):
            l=n[:-1]+'L'; q=(A[n]*[-1,1,1]+A[l])/2; A[l]=q; A[n]=q*[-1,1,1]
        elif not n.endswith('.L'): A[n]=A[n]*[0,1,1]
    wi=m.vertex_bone_weights; idx=getattr(m,'vertex_bone_indices',None); n=len(V); W=np.zeros((n,len(SLOTS)))
    wd=wi.numpy(); ii=idx.numpy(); sm=slotmap(); lab=list(m.bone_labels); Wa=np.zeros((n,len(lab)))
    np.add.at(Wa,(np.repeat(np.arange(n),ii.shape[1]),ii.ravel()),wd.ravel())
    for i,l in enumerate(lab):
        for k,v in sm[l].items(): W[:,SI[k]]+=v*Wa[:,i]
    W/=W.sum(1,keepdims=True)
    J=skeleton(male,wide,hips) if J is None else fitted(J,wide,hips); LN=dict(up=J['ShoulderL'][1]-J['ForearmL'][1],fore=J['ForearmL'][1]-J['HandL'][1],thigh=J['ThighL'][1]-J['ShinL'][1],shin=J['ShinL'][1]-J['AnkleL'][1]); r=Body(); r.male=male; r.J=J; r.A=A; r.F=m.faces.numpy().astype(np.int64); r.W=W; r.Wa=Wa; r.lab=lab
    # torso map: x by height between hip and shoulder joints, y piecewise through hip/shoulder/neck/head, z about the joint line
    hip,sho=A['upperleg01.L'],A['upperarm01.L']; nk,hd=A['neck01'],A['head']
    ya=np.array([hip[1]-.6,hip[1],sho[1],nk[1],hd[1],hd[1]+.4]); s0=LN['thigh']/np.linalg.norm(A['lowerleg01.L']-hip)
    hy,sy,ny,dy=J['ThighL'][1],J['ShoulderL'][1],J['Neck'][1],J['Head'][1]; yg=np.array([hy-.6*s0,hy,sy,max(ny,sy+.06),dy,dy+.4*1.05]); sx0,sx1=J['ThighL'][0]/hip[0],J['ShoulderL'][0]/sho[0]
    za=np.array([hip[2],hip[2],sho[2],nk[2],hd[2],hd[2]]); zg=np.array([0,0,0,.012,.024,.024]); sm_=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
    def torso(X):
        y=X[:,1]; t=sm_((y-hip[1])/(sho[1]-hip[1])); sx=sx0+(sx1-sx0)*t; up=sm_((y-sho[1])/(nk[1]-sho[1])); sx=sx+(1.05-sx)*up*.8
        z0=np.interp(y,ya,za); z1=np.interp(y,ya,zg); gx=girth*(1-taper*np.exp(-((y-(hip[1]+.42*(sho[1]-hip[1])))/(.22*(sho[1]-hip[1])))**2)); gx=gx+(neckr-gx)*sm_((y-(sho[1]+.02))/(nk[1]-sho[1])); return np.stack([X[:,0]*sx*gx,np.interp(y,ya,yg),(X[:,2]-z0)*1.08*(depth+(neckr-depth)*sm_((y-(sho[1]+.02))/(nk[1]-sho[1])))+z1],1)
    r.dir={}; bind={}
    def limb(a,b,Jg,L,rad):
        d=nrm(A[b]-A[a]); l=L/np.linalg.norm(A[b]-A[a]); S=rad*np.eye(3)+(l-rad)*np.outer(d,d); return (lambda X,A0=A[a],G=Jg,S=S:(X-A0)@S.T+G),Jg+d*L,d
    T={}
    for s in 'RL':
        t='.'+s; ra=1.13*arm; T1,el,du=limb('upperarm01'+t,'lowerarm01'+t,J['Shoulder'+s],LN['up'],ra); T2,wr,df=limb('lowerarm01'+t,'wrist'+t,el,LN['fore'],ra*.985); hs=1.10*arm**.5*hand
        T3=lambda X,A0=A['wrist'+t],G=wr,hs=hs:(X-A0)*hs+G
        L1,kn,dt=limb('upperleg01'+t,'lowerleg01'+t,J['Thigh'+s],LN['thigh'],1.03*leg); L2,an,ds=limb('lowerleg01'+t,'foot'+t,kn,LN['shin'],1.03*leg); L3=lambda X,A0=A['foot'+t],G=an:(X-A0)*1.04+G
        for k in('Arm0','Arm1'): T[k+s]=T1
        for k in('Fore0','Fore1'): T[k+s]=T2
        T['Hand'+s]=T3
        for f in FING:
            for j in('','PIP','DIP'): T[f+s+j]=T3
        T['Leg0'+s]=T['Leg1'+s]=L1; T['Shin'+s]=L2; T['Ankle'+s]=T['Toe'+s]=L3
        # bind frames: -y along the bone, flexion toward -z for arms (game convention), knees flex the shin back
        z=-nrm(df-(df@du)*du); y=-du; x=np.cross(y,z); bind['Arm'+s]=(J['Shoulder'+s],np.stack([x,y,z],1)); y2=-df; z2=np.cross(x,y2); bind['Fore'+s]=(el,np.stack([x,y2,z2],1))
        kn_=lambda n:T3(A[n+t][None])[0]
        mid=nrm((kn_('finger3-1')+kn_('finger4-1'))/2-wr); lat=kn_('finger2-1')-kn_('finger5-1'); z=nrm(lat-(lat@mid)*mid); y=-mid; x=np.cross(y,z); RH=np.stack([x,y,z],1); bind['Hand'+s]=(wr,RH)
        for i,f in enumerate(FING):
            q=[kn_(f'finger{i+1}-{j}') for j in(1,2,3)]; tip=T3(V[Wa[:,lab.index(f'finger{i+1}-3{t}')]>.6]); dl=nrm(q[2]-q[1]); tip=q[2]+dl*np.max((tip-q[2])@dl); q.append(tip)
            for j,k in enumerate(('','PIP','DIP')):
                y=-nrm(q[j+1]-q[j]); 
                if f=='Thumb': ref=None; h=nrm(np.cross(q[1]-q[0],q[2]-q[1])); h=h if np.linalg.norm(np.cross(q[1]-q[0],q[2]-q[1]))>1e-6 else RH[:,2]; z=h
                else: z=RH[:,2]
                z=nrm(z-(z@y)*y); x=np.cross(y,z); bind[f+s+k]=(q[j],np.stack([x,y,z],1))
        lx=np.array([1.,0,0]); 
        def lf(d,fw=np.array([0,0,1.])): y=-d; x=nrm(np.cross(y,fw)); return np.stack([x,y,np.cross(x,y)],1)
        bind['Leg'+s]=(J['Thigh'+s],lf(dt)); bind['Shin'+s]=(kn,lf(ds)); toe=L3(A['toe1-1'+t][None]*0+np.mean([A[f'toe{i}-1'+t] for i in range(1,6)],0)[None])[0]
        fd=nrm((toe-an)*[1,0,1]); bind['Ankle'+s]=(an,np.stack([np.cross([0,1.,0],fd),[0,1.,0],fd],1)); bind['Toe'+s]=(toe,bind['Ankle'+s][1])
    for k in('Pelvis','Lumbar','Thorax','Chest','Neck','Head'): bind[k]=(J[k],np.eye(3)); T[k]=torso
    for s in 'RL': bind['Clavicle'+s]=(J['Clavicle'+s],np.eye(3)); T['Clavicle'+s]=torso
    X=np.zeros_like(V); cache={}
    for i,k in enumerate(SLOTS):
        w=W[:,i]; q=w>0
        if q.any(): X[q]+=w[q,None]*T[k](V[q])
    if define:
        import scipy.sparse as sp
        F=r.F; E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); A_=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); A_=sp.diags(1/np.maximum(1,np.asarray(A_.sum(1)).ravel()))@A_
        fg=sum(W[:,i] for i,k in enumerate(SLOTS) if any(k.startswith(f) for f in FING)); jt=np.zeros(n)
        for S_ in 'RL':
            for nm,rr in(('Fore',.085),('Shin',.10),('Arm',.10)): jt=np.maximum(jt,np.exp(-(np.linalg.norm(X-bind[nm+S_][0],axis=1)/rr)**2))
        if not male: jt=np.maximum(jt,np.exp(-((X[:,1]-1.44)/.10)**2)*(X[:,2]>.02))
        else: jt=np.maximum(jt,.8*np.exp(-((X[:,1]-1.42)/.05)**2)*(X[:,2]>.02))
        mk=(1-jt)*np.clip(1-W[:,SI['Head']]*1.5-fg-W[:,SI['HandR']]-W[:,SI['HandL']]-W[:,SI['AnkleR']]-W[:,SI['AnkleL']]-W[:,SI['ToeR']]-W[:,SI['ToeL']],0,1); mk=mk*(1-.85*np.exp(-((X[:,1]-.90)/.10)**2)*(np.abs(X[:,0])<.12)); Y=X
        for _ in range(20): Y=Y+.55*(A_@Y-Y)
        for _ in range(2): mk=A_@mk
        dl=X-Y; dl=dl*np.minimum(1,.022/np.maximum(1e-6,np.linalg.norm(dl,axis=1)))[:,None]; X=X+define*mk[:,None]*dl
    # fillseat: under trousers the pelvis is one smooth form, so cloth never sinks into it
    import scipy.sparse as sp
    F=r.F; E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); A_=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); A_=sp.diags(1/np.maximum(1,np.asarray(A_.sum(1)).ravel()))@A_; hy_=J['ThighL'][1]
    m_=np.clip(1-((X[:,1]-(hy_-.075))/.16)**4,0,1)*np.clip(1-(np.abs(X[:,0])/(.105 if male else .10))**4,0,1)*(1-W[:,[SI[q+k] for q in('Hand','Fore1','Fore0') for k in 'RL']].sum(1)>.5); 
    for _ in range(90): X=X+(.6*m_)[:,None]*(A_@X-X)
    r.V=X; r.V0=V; r.bind=bind; r.Tm=T
    return r
def frames(bind):
    """4x4 bind matrix per slot"""
    M=np.zeros((len(SLOTS),4,4))
    for i,k in enumerate(SLOTS):
        b=k[:-2]+k[-1] if k[:4] in('Arm0','Arm1','Leg0','Leg1') or k[:5] in('Fore0','Fore1') else k
        p,R=bind[b]; M[i,:3,:3]=R; M[i,:3,3]=p; M[i,3,3]=1
    return M
