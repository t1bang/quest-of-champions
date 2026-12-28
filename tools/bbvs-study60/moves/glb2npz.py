# glb2npz.py : clips from the OpenGame library -> the same joint tables as the other recordings (60 frames a second, rest pose first)
import sys,struct,json,numpy as np,glob,os
from scipy.spatial.transform import Rotation as Rot,Slerp
MAP={'Hips':'Hips','Spine':'LowerBack','Spine1':'Spine','Spine2':'Spine1','Neck':'Neck1','Head':'Head'}
for s in ('Left','Right'):
    for k in ('Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase'): MAP[s+k]=s+k
KEEP=list(MAP.values())
def load(path,fps=60):
    b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bin_=b[20+n+8:]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); k={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; assert a['componentType']==5126; return np.frombuffer(bin_,'<f4',a['count']*k,o).reshape(-1,k).astype(float)
    N=j['nodes']; par=[-1]*len(N)
    for i,x in enumerate(N):
        for c in x.get('children',[]): par[c]=i
    name=[x.get('name','').split(':')[-1] for x in N]; T=[np.array(x.get('translation',[0,0,0]),float) for x in N]; R=[np.array(x.get('rotation',[0,0,0,1]),float) for x in N]; S=[np.array(x.get('scale',[1,1,1]),float) for x in N]
    an=j['animations'][0]; dur=max(acc(s['input'])[-1,0] for s in an['samplers']); F=int(round(dur*fps))+1; t=np.arange(F)/fps
    Tr=[np.repeat(v[None],F,0) for v in T]; Ro=[np.repeat(v[None],F,0) for v in R]
    for c in an['channels']:
        s=an['samplers'][c['sampler']]; k=acc(s['input'])[:,0]; v=acc(s['output']); i=c['target']['node']; tt=np.clip(t,k[0],k[-1])
        if c['target']['path']=='translation': Tr[i]=np.stack([np.interp(tt,k,v[:,d]) for d in range(3)],1)
        elif c['target']['path']=='rotation' and len(k)>1: Ro[i]=Slerp(k,Rot.from_quat(v))(tt).as_quat()
    order=[]; seen=set()
    def go(i):
        if i in seen: return
        if par[i]>=0: go(par[i])
        seen.add(i); order.append(i)
    for i in range(len(N)): go(i)
    # rest pose from the skin, animated pose from the channels
    W={};P={};sc={}
    for i in order:
        r=Rot.from_quat(Ro[i]).as_matrix()
        if par[i]<0: W[i]=r;P[i]=Tr[i].copy();sc[i]=S[i].mean()
        else: q=par[i]; W[i]=W[q]@r; P[i]=P[q]+(W[q]@(Tr[i]*sc[q])[...,None])[...,0]; sc[i]=sc[q]*S[i].mean()
    sk=j['skins'][0]; ib=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); W0={};P0={}
    for k,i in enumerate(sk['joints']):
        m=np.linalg.inv(ib[k]); u=np.linalg.norm(m[:3,0]); W0[i]=m[:3,:3]/np.linalg.norm(m[:3,:3],axis=0); P0[i]=m[:3,3]
    ix={name[i]:i for i in range(len(N))}; out=[MAP[k] for k in MAP]; I=[ix[k] for k in MAP]
    Pn=np.stack([np.vstack([P0[i][None],P[i]]) for i in I],1); Wn=np.stack([np.concatenate([W0[i][None],W[i]]) for i in I],1); return out,Pn,Wn
if __name__=='__main__':
    o='/home/claude/mocap/npz/'
    for f in sorted(glob.glob('/home/claude/gcd/a/*.glb')):
        n,P,W=load(f); np.savez_compressed(o+'og_'+os.path.basename(f)[:-4]+'.npz',n=n,p=[-1]*len(n),P=P.astype('f4'),W=W.astype('f4'))
    n,P,W=load('/home/claude/gcd/a/hook_punch.glb'); I={k:i for i,k in enumerate(n)}; print('rest',{k:np.round(P[0,I[k]],2).tolist() for k in ('Hips','Head','LeftHand','LeftFoot','LeftToeBase')}); print('frame 1',{k:np.round(P[1,I[k]],2).tolist() for k in ('Hips','Head','LeftHand','LeftFoot')}, len(P))
