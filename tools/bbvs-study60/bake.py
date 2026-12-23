# Retargets the chosen CMU captures to the Big Bang Vs. rig and packs them. Data: mocap.cs.cmu.edu (free for all uses), BVH conversion by B. Hahne.
import numpy as np,json,base64,gzip
from scipy.spatial.transform import Rotation as Rot
B=[('Pelvis',-1,'Hips'),('Lumbar',0,'LowerBack'),('Thorax',1,'Spine'),('Chest',2,'Spine1'),('Neck',3,'Neck1'),('Head',4,'Head'),
 ('ClavicleL',3,'LeftShoulder'),('ShoulderL',6,'LeftArm'),('ForearmL',7,'LeftForeArm'),('HandL',8,'LeftHand'),
 ('ClavicleR',3,'RightShoulder'),('ShoulderR',10,'RightArm'),('ForearmR',11,'RightForeArm'),('HandR',12,'RightHand'),
 ('ThighL',0,'LeftUpLeg'),('ShinL',14,'LeftLeg'),('AnkleL',15,'LeftFoot'),('ThighR',0,'RightUpLeg'),('ShinR',17,'RightLeg'),('AnkleR',18,'RightFoot')]
NEXT={'LeftArm':'LeftForeArm','LeftForeArm':'LeftHand','LeftHand':None,'RightArm':'RightForeArm','RightForeArm':'RightHand','RightHand':None,'LeftUpLeg':'LeftLeg','LeftLeg':'LeftFoot','RightUpLeg':'RightLeg','RightLeg':'RightFoot'}
# name: (capture, start, contact, end, facing) facing: limb name = strike direction, 'face' = chest at start, 'feet' = back foot to front foot
C={
 'front':('135_04',163,187,212,'RightFoot'),'round':('135_07',362,386,411,'RightFoot'),'side':('135_11',282,304,329,'RightFoot'),'hook':('135_01',1857,1877,1904,'RightFoot'),
 'high':('113_13',473,495,520,'RightFoot'),'low':('143_24',288,310,335,'RightFoot'),'fly':('75_16',96,120,146,'RightFoot'),'bicycle':('90_07',325,353,376,'LeftFoot'),
 'butterfly':('88_06',12,33,62,'RightFoot'),'flare':('85_12',1275,1303,1345,'RightFoot'),'heli':('85_08',297,339,363,'LeftFoot'),'kickflip':('85_06',336,366,392,'RightFoot'),
 'jab':('143_23',98,114,132,'LeftHand'),'cross':('143_23',142,158,178,'RightHand'),'straight':('13_17',98,119,142,'RightHand'),'lunge':('113_13',85,109,134,'RightHand'),'spear':('80_10',306,321,346,'RightHand'),
 'backflip':('87_03',54,78,100,'face'),'monkey':('90_19',317,347,372,'face'),'cart':('144_01',1090,1112,1150,'face'),
 'ragdoll':('90_12',232,262,300,'back'),'faceplant':('90_16',186,226,250,'face'),
 'getF':('139_16',106,130,212,'end',4),'getB':('140_08',138,204,348,'end',6),'slip':('90_17',168,206,234,'face',2),'rug':('90_18',42,70,100,'face',2),
 'karate':('135_03',270,280,290,'feet'),'guardS':('144_21',196,200,206,'feet'),'boxS':('13_17',84,92,100,'feet'),'sideS':('135_11',270,274,278,'RightFootF'),
}
def norm(v): return v/(np.linalg.norm(v)+1e-9)
def between(a,b): return Rot.align_vectors([b],[a])[0] if np.dot(a,b)<.999 else Rot.identity()
blob=[];meta={};off=0
for name,(cap,a,c,b,face,*st) in C.items():
    st=st[0] if st else 2
    d=np.load(f'npz/{cap}.npz');n=list(d['n']);ix={k:i for i,k in reversed(list(enumerate(n)))};P=d['P'].astype(float);W=d['W'].astype(float)
    leg=np.linalg.norm(P[0,ix['LeftUpLeg']]-P[0,ix['LeftLeg']])+np.linalg.norm(P[0,ix['LeftLeg']]-P[0,ix['LeftFoot']]);k=.968/leg
    fl=np.percentile(P[1:,:,1].min(1),4); ank=np.percentile(np.minimum(P[1:,ix['LeftFoot'],1],P[1:,ix['RightFoot'],1]),6)
    fr=sorted(set(list(range(c,a-1,-st))+list(range(c,b+1,st)))); ci=fr.index(c); F=np.array(fr)+1
    hip=P[F,ix['Hips']]; 
    def xz(v): v=np.array([v[0],0,v[2]]); return norm(v)
    if face=='face' or face=='back': h=P[F[0],ix['LeftUpLeg']]-P[F[0],ix['RightUpLeg']]; fw=xz(np.cross(h,[0,1,0])); fw=-fw if False else fw
    elif face=='end': h=P[F[-1],ix['LeftUpLeg']]-P[F[-1],ix['RightUpLeg']]; fw=xz(np.cross(h,[0,1,0]))
    elif face=='feet':
        x=P[F[ci],ix['LeftFoot']]-P[F[ci],ix['RightFoot']]; h=P[F[ci],ix['LeftUpLeg']]-P[F[ci],ix['RightUpLeg']]; ff=np.cross(h,[0,1,0]); fw=xz(x if np.dot(x,ff)>0 else -x)
    elif face=='RightFootF': q=np.load(f'npz/{cap}.npz')['P'][305]; fw=xz(q[ix['RightFoot']]-q[ix['Hips']])
    else: fw=xz(P[F[ci],ix[face]]-hip[ci])
    yaw=np.arctan2(fw[0],fw[2]); Y=Rot.from_euler('y',-yaw)
    G=[]
    for bn,par,src in B:
        if src not in ix: src={'Neck1':'Neck'}.get(src,src)
        r0=Rot.from_matrix(W[0,ix[src]]); al=Rot.identity(); nx=NEXT.get(src)
        base='LeftHand' if src=='LeftHand' else 'RightHand' if src=='RightHand' else None
        if base: s=src.replace('Hand','ForeArm'); al=between(np.array([0,-1.,0]),norm(P[0,ix[src]]-P[0,ix[s]]))
        elif nx: al=between(np.array([0,-1.,0]),norm(P[0,ix[nx]]-P[0,ix[src]]))
        G.append(Y*Rot.from_matrix(W[F,ix[src]])*r0.inv()*al)
    Q=np.zeros((len(F),20,4))
    for i,(bn,par,src) in enumerate(B):
        l=G[i] if par<0 else G[par].inv()*G[i]; q=l.as_quat()
        for t in range(len(q)):
            if t and np.dot(q[t],q[t-1])<0: q[t]*=-1
        Q[:,i]=q
    o=Y.apply((hip-hip[0])*k); p=np.stack([o[:,0],(hip[:,1]-ank)*k+.118,o[:,2]],1)
    feet=Y.apply((P[F][:,[ix['LeftFoot'],ix['RightFoot']]].reshape(-1,3)-np.repeat(hip,2,0))*k).reshape(-1,2,3)
    q16=np.round(Q.reshape(len(F),-1)*32767).astype('<i2'); p16=np.round(p*4096).clip(-32767,32767).astype('<i2')
    raw=np.hstack([q16,p16]).astype('<i2'); blob.append(raw.reshape(-1)); meta[name]=[off,len(F),ci]; off+=len(F)
    print(name,len(F),ci,'hip y %.2f..%.2f'%(p[:,1].min(),p[:,1].max()),'travel',np.round(o[-1],2),'limb@c',np.round((feet[ci]).reshape(-1),2) if 'Foot' in face else '')
raw=np.concatenate(blob).reshape(-1,83)
dl=np.vstack([raw[:1],np.diff(raw.astype(int),axis=0)]).astype('<i2'); by=dl.T.tobytes(); hi=np.frombuffer(by,'u1').reshape(-1,2); by=hi.T.tobytes()
z=gzip.compress(by,9); s=base64.b64encode(z).decode(); print('frames',off,'raw',raw.nbytes,'b64',len(s))
open('/home/claude/s60/src/motion65.js','w').write('// Fight motion retargeted from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, free for all uses; BVH conversion by B. Hahne). Built by tools/bbvs-study60/bake.py\nvar motion65='+json.dumps({'m':meta,'n':off,'d':s},separators=(',',':'))+';\n')
