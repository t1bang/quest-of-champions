# the anatomical template with face actions. y up, x his left, z forward
import warnings; warnings.filterwarnings('ignore')
import anny,torch,numpy as np
_m=None
def model():
    global _m
    if _m is None: _m=anny.Anny(topology="anny",local_changes="all",facial_actions="all",phenotypes="all").to(dtype=torch.float32)
    return _m
def yup(V): return np.stack([V[...,0],V[...,2],-V[...,1]],-1)
def rest(ph={},local={},act={}):
    m=model(); 
    with torch.no_grad(): o=m(pose_parameters=torch.eye(4)[None,None].repeat(1,m.bone_count,1,1),phenotype_kwargs=ph,local_changes_kwargs=local,facial_actions=act)
    V=yup(o['rest_vertices'][0].numpy().astype(float)); B=o['rest_bone_poses'][0].numpy().astype(float); H=yup(B[:,:3,3]); return V,{n:H[i] for i,n in enumerate(m.bone_labels)}
if __name__=='__main__':
    m=model(); print(m.phenotype_labels); V,H=rest(dict(gender=0.,age=.66,muscle=.9,weight=1.,african=1.,asian=0.,caucasian=0.)); print(V.min(0),V.max(0),H['head'],H['eye.L'])
    import time; t=time.time(); A={a:rest(act={a:1.})[0]-rest()[0] for a in ('jawOpen','eyeBlinkLeft')}; print({k:np.linalg.norm(v,axis=1).max() for k,v in A.items()},time.time()-t)
