# tmpl75.py : anatomical template (Anny / MakeHuman data) set into a fighter's own A pose, then pulled onto the four outlines
import sys,json,cv2,numpy as np,scipy.sparse as sp,scipy.sparse.linalg as sl
sys.path.insert(0,'/home/claude/quest-of-champions/tools/bbvs-study60/bodies')
import base
from base import SLOTS,SI,FING,nrm,slotmap
R='/home/claude/n1/'; U=1000.
VIEW=('front','right','back','left')        # right png: seen from his left side, he looks to image left
def masks(k):
    o={}
    for v in VIEW:
        im=cv2.imread(f'{R}ref/{k}_{v}.png',-1); o[v]=im
    return o
def raw_joints(k,ims):
    J=json.load(open(R+'out/joints2d.json'))[k]; S=ims['front'].shape[0]; c=S/2; f,b=J['front'],J['back']; sl_,sr=J['right'],J['left']   # his left side, his right side
    base_y={v:np.where(ims[v][...,3].max(1)>128)[0].max() for v in VIEW}
    Y=lambda v,p:(base_y[v]-p[1])/U
    A={}
    for n,m in dict(Shoulder='sh',Elbow='el',Wrist='wr',Hip='hip',Knee='kn',Ankle='an',Heel='he',Toe='to',Index='in',Pinky='pi',Thumb='th').items():
        x=np.mean([f[m+'L'][0]-c,c-f[m+'R'][0],c-b[m+'L'][0],b[m+'R'][0]-c])/U
        y=np.mean([Y('front',f[m+'L']),Y('front',f[m+'R']),Y('back',b[m+'L']),Y('back',b[m+'R']),Y('right',sl_[m+'L']),Y('left',sr[m+'R'])])
        if n in('Toe','Heel'): y=np.mean([Y('right',sl_[m+'L']),Y('left',sr[m+'R'])])
        z=np.mean([c-sl_[m+'L'][0],sr[m+'R'][0]-c])/U
        A[n+'L']=np.array([x,y,z]); A[n+'R']=np.array([-x,y,z])
    ear=np.array([0,np.mean([Y('right',sl_['earL']),Y('left',sr['earR'])]),np.mean([c-sl_['earL'][0],sr['earR'][0]-c])/U]); A['Ear']=ear
    return A
def template(A,ph,local={},rad=(1.,1.,1.,1.),neck=1.):
    """rad: arm, forearm, thigh, shin thickness"""
    import torch
    m=base.anny_model(); 
    with torch.no_grad(): o=m(pose_parameters=torch.eye(4)[None,None].repeat(1,m.bone_count,1,1),phenotype_kwargs=ph,local_changes_kwargs=local)
    V=o['rest_vertices'][0].numpy().astype(float); V=np.stack([V[:,0],V[:,2],-V[:,1]],1); B=o['rest_bone_poses'][0].numpy().astype(float); H=np.stack([B[:,0,3],B[:,2,3],-B[:,1,3]],1); a={n:H[i] for i,n in enumerate(m.bone_labels)}
    n=len(V); W=np.zeros((n,len(SLOTS))); wd=m.vertex_bone_weights.numpy(); ii=m.vertex_bone_indices.numpy(); lab=list(m.bone_labels); Wa=np.zeros((n,len(lab))); np.add.at(Wa,(np.repeat(np.arange(n),ii.shape[1]),ii.ravel()),wd.ravel()); smap=slotmap()
    for i,l in enumerate(lab):
        for k,v in smap[l].items(): W[:,SI[k]]+=v*Wa[:,i]
    W/=W.sum(1,keepdims=True)
    hip,sho,nk,hd=a['upperleg01.L'],a['upperarm01.L'],a['neck01'],a['head']; s=(A['ShoulderL'][1]-A['HipL'][1])/(sho[1]-hip[1])
    ear_a=hd+[0,.045,.0]    # ear canal over the skull joint
    HY,SY=A['HipL'][1],A['ShoulderL'][1]; EY=A['Ear'][1]; NY=SY+(nk[1]-sho[1])*s; hs=(EY-NY)/(ear_a[1]-nk[1])
    ya=np.array([hip[1]-.6,hip[1],sho[1],nk[1],ear_a[1],ear_a[1]+.4]); yg=np.array([HY-.6*s,HY,SY,NY,EY,EY+.4*s*.95])
    za=np.array([hip[2],hip[2],sho[2],nk[2],ear_a[2],ear_a[2]]); zg=np.array([A['HipL'][2],A['HipL'][2],A['ShoulderL'][2],(A['ShoulderL'][2]*.45+A['Ear'][2]*.55),A['Ear'][2],A['Ear'][2]]); sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
    sx0,sx1=A['HipL'][0]/hip[0],A['ShoulderL'][0]/sho[0]
    def torso(X):
        y=X[:,1]; t=sm((y-hip[1])/(sho[1]-hip[1])); sx=sx0+(sx1-sx0)*t; up=sm((y-sho[1])/(nk[1]-sho[1])); sx=sx+(s*neck-sx)*up; sz=s*1.05+(s*neck-s*1.05)*up
        return np.stack([X[:,0]*sx,np.interp(y,ya,yg),(X[:,2]-np.interp(y,ya,za))*sz+np.interp(y,ya,zg)],1)
    def rotto(d0,d1):
        v=np.cross(d0,d1); c=d0@d1; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
    def limb(p,q,P,Qg,r):
        d=nrm(a[q]-a[p]); D=nrm(Qg-P); l=np.linalg.norm(Qg-P)/np.linalg.norm(a[q]-a[p]); M=rotto(d,D)@(r*np.eye(3)+(l-r)*np.outer(d,d)); return lambda X,A0=a[p],G=P,M=M:(X-A0)@M.T+G
    T={k:torso for k in('Pelvis','Lumbar','Thorax','Chest','Neck','Head')}
    for S in 'RL':
        t='.'+S; T['Clavicle'+S]=torso; sh,el,wr,hp,kn,an,to=[A[k+S] for k in('Shoulder','Elbow','Wrist','Hip','Knee','Ankle','Toe')]
        T1=limb('upperarm01'+t,'lowerarm01'+t,sh,el,s*rad[0]); T2=limb('lowerarm01'+t,'wrist'+t,el,wr,s*rad[1])
        # hand: along the forearm, palm facing the thigh
        d=nrm(a['finger3-1'+t]-a['wrist'+t]); lat=a['finger2-1'+t]-a['finger5-1'+t]; lat=nrm(lat-(lat@d)*d); fr=np.stack([d,lat,np.cross(d,lat)],1)
        D=nrm(wr-el); L2=np.array([0,0,1.]); L2=nrm(L2-(L2@D)*D); FR=np.stack([D,L2,np.cross(D,L2)],1); Mh=FR@fr.T*s*1.12; T3=lambda X,A0=a['wrist'+t],G=wr,M=Mh:(X-A0)@M.T+G
        L1=limb('upperleg01'+t,'lowerleg01'+t,hp,kn,s*rad[2]); L2_=limb('lowerleg01'+t,'foot'+t,kn,an,s*rad[3])
        ta=a['toe1-1'+t]*[1,0,1]-a['foot'+t]*[1,0,1]; tg=to*[1,0,1]-an*[1,0,1]; ang=np.arctan2(tg[0],tg[2])-np.arctan2(ta[0],ta[2]); c_,s_=np.cos(ang),np.sin(ang); Mf=np.array([[c_,0,s_],[0,1,0],[-s_,0,c_]])*s*1.12; Mf[1]*=an[1]/((a['foot'+t][1]-V[:,1].min())*s*1.12)
        L3=lambda X,A0=a['foot'+t],G=an,M=Mf:(X-A0)@M.T+G
        for k in('Arm0','Arm1'): T[k+S]=T1
        for k in('Fore0','Fore1'): T[k+S]=T2
        T['Hand'+S]=T3
        for f in FING:
            for j in('','PIP','DIP'): T[f+S+j]=T3
        T['Leg0'+S]=T['Leg1'+S]=L1; T['Shin'+S]=L2_; T['Ankle'+S]=T['Toe'+S]=L3
    X=np.zeros_like(V)
    for i,k in enumerate(SLOTS):
        w=W[:,i]; q=w>0
        if q.any(): X[q]+=w[q,None]*T[k](V[q])
    template.T,template.a,template.lab,template.Wa,template.V0=T,a,lab,Wa,V
    return X,W,m.faces.numpy(),V
def lap(F,n):
    E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); return sp.diags(np.asarray(A.sum(1)).ravel())-A,sp.diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A,E
def vnorm(X,F):
    f=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); N=np.zeros_like(X)
    for i in range(3): np.add.at(N,F[:,i],f)
    return nrm(N)
# image axes of each view: world -> (image x to the right, up)
AX={'front':np.array([1.,0,0]),'back':np.array([-1.,0,0]),'right':np.array([0,0,-1.]),'left':np.array([0,0,1.])}   # +x is his left; front camera looks at him, his left is image right
DIR={'front':np.array([0,0,1.]),'back':np.array([0,0,-1.]),'right':np.array([1.,0,0]),'left':np.array([-1.,0,0])}   # towards the camera
def proj(X,v,S,by):
    return np.stack([X@AX[v]*U+S/2,by-X[:,1]*U],1)
def fillmask(X,F,v,S,by):
    p=np.round(proj(X,v,S,by)*8).astype(np.int32); m=np.zeros((S,S),np.uint8)
    for t in np.array_split(p[F],40):
        for q in t: cv2.fillConvexPoly(m,q,255,cv2.LINE_AA,3)
    return m
