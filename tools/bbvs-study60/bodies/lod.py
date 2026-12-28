# lod.py : lighter versions of a finished fighter. Uses meshoptimizer (MIT). Every kept vertex is one of the originals, so skin, cloth and poses stay the same.
import numpy as np
LOCK=1; PRUNE=8
import ctypes as C
from meshoptimizer._loader import lib as _L
_F=_L.meshopt_simplifyWithAttributes; _F.restype=C.c_size_t
_F.argtypes=[C.c_void_p,C.c_void_p,C.c_size_t,C.c_void_p,C.c_size_t,C.c_size_t,C.c_void_p,C.c_size_t,C.c_void_p,C.c_size_t,C.c_void_p,C.c_size_t,C.c_float,C.c_uint,C.c_void_p]
def simplify(P,attr,w,tri,target,lock=None,err=1.0,opt=0):
    """P n x 3 metres, attr n x k, w k weights, tri t x 3 -> fewer triangles on the same vertices"""
    P=np.ascontiguousarray(P,np.float32); ix=np.ascontiguousarray(tri.ravel(),np.uint32); out=np.zeros(len(ix),np.uint32); a=np.ascontiguousarray(attr,np.float32); w=np.ascontiguousarray(w,np.float32); l=None if lock is None else np.ascontiguousarray(lock,np.uint8); e=C.c_float(0)
    n=_F(out.ctypes.data,ix.ctypes.data,len(ix),P.ctypes.data,len(P),12,a.ctypes.data,a.shape[1]*4,w.ctypes.data,a.shape[1],None if l is None else l.ctypes.data,int(target)*3,err,opt,C.byref(e))
    return out[:n].reshape(-1,3).astype(np.int64)
def border(P,tri,q=1e-4):
    """vertices on the open edge of the surface, after joining doubles"""
    k=np.round(P/q).astype(np.int64); _,inv=np.unique(k,axis=0,return_inverse=True); inv=inv.ravel(); t=inv[tri]; e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); s=np.sort(e,1); u,c=np.unique(s,axis=0,return_counts=True); b=np.zeros(inv.max()+1,bool); b[u[c==1].ravel()]=True; return b[inv]
def body(h,A,target,lite=False):
    P=A['position'][:,:3]/12000.; tri=A['index'].astype(np.int64).reshape(-1,3); k=A['info73'].astype(float); N=A['normal'][:,:3]/127.; C=A['tint73'][:,:3]/255.; M=A['mask73'][:,:2]/255.; E=A['position'][:,3:4]/30000.
    # kinds and panels are categories: spread them so that a wrong merge always costs a lot
    K=np.stack([np.sin(k[:,0]*2.399),np.cos(k[:,0]*2.399),np.sin(k[:,1]*1.7),np.cos(k[:,1]*1.7)],1)
    sk=np.zeros((len(P),4)); 
    attr=np.concatenate([N,C,K,M,E],1); w=np.r_[[.35]*3,[.9]*3,[1.2]*4,[.5]*2,[.8]]
    if lite: w=np.r_[[.05]*3,[.02]*3,[0.]*4,[.1]*2,[0.]]
    B=border(P,tri); neck=B&(P[:,1]>1.44)&(np.abs(P[:,0])<.14)&(k[:,0]==1)          # the ring sewn to the head stays put
    return simplify(P,attr,w,tri,target,neck.astype(np.uint8),opt=PRUNE if lite else 0)
def head(part,target,lite=False):
    at=part['at']; P=at['position'][0].astype(np.float64); tri=part['ix'].astype(np.int64).reshape(-1,3); N=at['normal'][0]/127.; C=at['pigment'][0]/255.; pr=at['props'][0].astype(float); ang=pr*2.399
    attr=np.concatenate([N,C,np.sin(ang),np.cos(ang)],1); w=np.r_[[.5]*3,[1.2]*3,[1.]*8]
    if lite: w=np.r_[[.06]*3,[.05]*3,[0.]*8]
    D=[at[f'd{j}'][0]/32767.*1.3 for j in range(6) if f'd{j}' in at and part['k'] in(1,2)]
    if D and not lite: d=np.concatenate(D,1); attr=np.concatenate([attr,d],1); w=np.r_[w,[1.5]*d.shape[1]]
    if attr.shape[1]>32: attr=attr[:,:32]; w=w[:32]
    return simplify(P*.144,attr,w,tri,target,None,opt=PRUNE if lite else 0)
def keep(tri,n,m=None):
    """only the vertices still in use, in the old order"""
    u=np.unique(tri); inv=np.full(n,-1,np.int64); inv[u]=np.arange(len(u)); return u,inv[tri],(None if m is None else int((u<m).sum()))
