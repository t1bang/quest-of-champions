import numpy as np,json
from bake76 import NAMES,PAR
d=np.load('clips.npz',allow_pickle=True); raw=d['raw'].astype(float); M=json.loads(str(d['meta']))
from scipy.spatial.transform import Rotation as Rot
for n,m in M.items():
    o,c,st=m[0],m[1],m[3]; q=raw[o:o+c,:72].reshape(c,18,4); q/=np.linalg.norm(q,axis=-1,keepdims=True); G=[None]*18
    for i in range(18): l=Rot.from_quat(q[:,i]); G[i]=l if PAR[i]<0 else G[PAR[i]]*l
    out=[]
    for i in range(18):
        a=(G[i][:-1].inv()*G[i][1:]).magnitude()/st; k=int(a.argmax()); 
        if a[k]>.62: out.append(f'{NAMES[i]} {a[k]:.2f}@{k}')
    if out: print(n,'contact',m[2],'|',', '.join(out))
