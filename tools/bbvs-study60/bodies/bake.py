# bake.py id [...] : build one fighter -> out/<id>.npz (preview) and bin/<id>.b73 (game)
import sys,os,json,time,struct; sys.path.insert(0,'/home/claude/w73/bake')
from wear import *; from rig import slots,skin,prune,rot
from cast import C as CAST
import meshoptimizer as mo, ctypes
W73='/home/claude/w73/'
SWA=mo.simplifier.lib.meshopt_simplifyWithAttributes; SWA.restype=ctypes.c_size_t; SWA.argtypes=[ctypes.c_void_p,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_float,ctypes.c_uint,ctypes.c_void_p]
DROP={12672,7056,6552,2520,4536,5544,6048,4320,468,4032,2184,990,156,132,264,168,810,690,720,1344,300,78,66}
KIND=dict(skin=1,cloth=2,gold=3,leather=4,metal=5,rubber=6,hair=7,knit=8,face=9,lens=10)
class Old:
    """old model: mesh, parts, rest skeleton"""
    def __init__(s,id):
        z=np.load(f'{W73}old/{id}.npz'); j=json.load(open(f'{W73}old/{id}.json')); s.P=z['a_position'].astype(float); s.N=z['a_normal'].astype(float); s.C=z['a_color'].astype(float); s.S=z['a_surface']; s.T=z['a_tailoring']; s.SI=z['a_skinIndex']; s.SW=z['a_skinWeight']; s.pid=np.round(z['a_pid'][:,0]).astype(int) if 'a_pid' in z.files else None
        s.F=np.concatenate([z['index']]+[z[k] for k in z.files if k.startswith('extra_')]).astype(np.int64); s.parts=j['parts']; s.bones=j['bones']; s.prof=j['prof']; s.scale=j['scale']; w={}
        for b in s.bones:
            p=np.array(b['pos'],float); w[b['n']]=p+(w[b['p']] if b['p'] in w else 0)
        s.J=w; s.names=[b['n'] for b in s.bones]; s.par={b['n']:b['p'] for b in s.bones}
        if not s.parts or s.pid is None: s.segment()
    def segment(s):
        """Tone and Windsay were built before parts were tracked: split their mesh into connected pieces"""
        import scipy.sparse as sp, scipy.sparse.csgraph as cg
        key=np.concatenate([np.round(s.P*2e4),np.round(s.S[:,:1]),np.round(s.S[:,1:2]*4)],1).astype(np.int64); _,w=np.unique(key,axis=0,return_inverse=True); w=w.ravel(); f=w[s.F]; n=w.max()+1; A=sp.coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(n,n)); lab=cg.connected_components(A,directed=False)[1][w]; s.pid=lab; m=s.SI[np.arange(len(s.SI)),s.SW.argmax(1)]; K={v:k for k,v in KIND.items()}; s.parts=[]; o=np.argsort(lab,kind='stable'); cut=np.r_[0,np.flatnonzero(np.diff(lab[o]))+1,len(o)]
        for a,b in zip(cut[:-1],cut[1:]):
            q=o[a:b]; bn=s.names[np.bincount(m[q]).argmax()]; bn={'Calf':'Shin','Quad':'Thigh','Hamstring':'Thigh','Biceps':'Shoulder','Triceps':'Shoulder','Deltoid':'Shoulder','Brachioradialis':'Forearm','Twist':'Forearm'}.get(bn[:-1],bn[:-1])+bn[-1] if bn[-1:] in 'RL' else bn; P=s.P[q]; J=s.J.get(bn,np.zeros(3)); s.parts.append([bn if not bn.startswith('Wear') else 'Chest',K.get(int(round(s.S[q[0],0])),'cloth'),float(s.S[q[0],1]),'seg',len(q),[*(P.min(0)-J),*(P.max(0)-J)],s.C[q].mean(0).tolist()])
    def sel(s,ids):
        """sub-mesh of chosen part ids"""
        ids=np.asarray(sorted(ids)); f=s.F[np.isin(s.pid[s.F[:,0]],ids)]; u,i=np.unique(f,return_inverse=True); return u,i.reshape(-1,3)
def oldrest(o,b):
    """body carried into the old model's rest pose (arms straight down, flexion toward -z)"""
    G={}; 
    for n,p in o.J.items(): M=np.eye(4); M[:3,3]=p; G[n]=M
    G['_p']=o.par; return skin(b.V,b.W,b,slots(G,b))
def oldcoords(o,b,V,W,cd=None):
    """where each new vertex lived on the old model. arms use their own bone frame, exactly like the old rigid sleeves"""
    G={}
    for n,p in o.J.items(): M=np.eye(4); M[:3,3]=p; G[n]=M
    G['_p']=o.par; P=skin(V,prune(W),b,slots(G,b)); cd=code(W,V) if cd is None else cd
    for s,sg in(('R',-1),('L',1)):
        q=cd==sg
        if not q.any(): continue
        p0,R0=b.bind['Arm'+s]; p1,R1=b.bind['Fore'+s]; p2,R2=b.bind['Hand'+s]; X=V[q]; up=o.J['Shoulder'+s]; el=o.J['Forearm'+s]; A=(X-p0)@R0+up; B=(X-p1)@R1+el; d=(p1-p0)/np.linalg.norm(p1-p0); f=(p2-p1)/np.linalg.norm(p2-p1); t=((X-p1)@nrm(d+f)); w=sm(-.02,.02,t)[:,None]; P[q]=A*(1-w)+B*w
    return P
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def code(W,V):
    aw=sum(W[:,SI[n+s]] for s in 'RL' for n in('Arm0','Arm1','Fore0','Fore1','Hand')); fw=sum(W[:,i] for i,n in enumerate(SLOTS) if any(n.startswith(f) for f in FING)); lw=sum(W[:,SI[n+s]] for s in 'RL' for n in('Leg0','Leg1','Shin','Ankle','Toe')); sg=np.where(V[:,0]>0,1,-1); return np.where(aw+fw>.5,sg,np.where(lw>.5,2*sg,3*sg))
def valley(X,F,N,it=14):
    """+ in folds, - on ridges, metres"""
    return ((smooth(X,F,it,.6)-X)*N).sum(1)
class Layer: pass
def layer(X,F,W,rest,kind,tag,col,hem=None,seam=None,N=None,vscale=1.,soft=0.):
    l=Layer(); l.V=X; l.F=F; l.W=W; l.rest=rest; n=len(X); l.kind=np.broadcast_to(kind,(n,)).copy(); l.tag=np.broadcast_to(tag,(n,)).copy(); l.C=np.broadcast_to(np.asarray(col,float),(n,3)).copy(); l.N=nrm(vnorm(X,F)*(1-soft)+vnorm(smooth(X,F,12,.6),F)*soft) if N is None else N; l.hem=np.full(n,1.) if hem is None else hem; l.seam=np.full(n,1.) if seam is None else seam; l.cr=valley(X,F,l.N)*vscale; l.ao=np.ones(n); l.code=code(W,X); l.soft=soft; return l
def shrink(l,ratio,err=.004,lock=None):
    n0=len(l.F); idx=l.F.astype(np.uint32).ravel(); dst=np.zeros_like(idx); at=F32(np.concatenate([l.N*.35,l.C*.5,(l.cr*60)[:,None],l.kind[:,None]*1.],1))
    wt=F32(np.ones(at.shape[1])*.02); p=F32(l.V); ef=ctypes.c_float(0); vq=lambda a:a.ctypes.data; k=SWA(vq(dst),vq(idx),idx.size,vq(p),len(p),12,vq(at),4*at.shape[1],vq(wt),at.shape[1],None,int(n0*ratio)*3,float(err),mo.SIMPLIFY_LOCK_BORDER if lock else 0,ctypes.byref(ef)); f=dst[:k].reshape(-1,3).astype(np.int64); u,i=np.unique(f,return_inverse=True)
    for a in('V','N','C','W','rest','kind','tag','hem','seam','cr','ao','code'): setattr(l,a,getattr(l,a)[u])
    l.F=i.reshape(-1,3); return l
def occlusion(L,rays=40,dist=.16):
    import trimesh; V=np.concatenate([l.V for l in L]); N=np.concatenate([l.N for l in L]); n=0; F=[]
    for l in L: F.append(l.F+n); n+=len(l.V)
    m=trimesh.Trimesh(V,np.concatenate(F),process=False); r=np.random.RandomState(5); acc=np.zeros(len(V)); 
    from trimesh.ray.ray_pyembree import RayMeshIntersector; I=RayMeshIntersector(m)
    for k in range(rays):
        d=r.randn(len(V),3); d=nrm(nrm(d)+N*1.02); o=V+N*.0025; t,idx,loc=I.intersects_id(o,d,multiple_hits=False,return_locations=True)[0:3] if False else (None,None,None); hit=I.intersects_first(o,d); q=hit>=0
        if q.any():
            tri=m.triangles[hit[q]]; nn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); den=(nn*d[q]).sum(1); tt=((tri[:,0]-o[q])*nn).sum(1)/np.where(abs(den)<1e-12,1e-12,den); acc[q]+=np.clip(1-tt/dist,0,1)
    a=1-acc/rays; i=0
    for l in L: l.ao=a[i:i+len(l.V)]; i+=len(l.V)
def pack(L,b,path,meta,extra=[]):
    V=np.concatenate([l.V for l in L]); N=np.concatenate([l.N for l in L]); C=np.concatenate([l.C for l in L]); W=prune(np.concatenate([l.W for l in L]),4); n=0; F=[]
    for l in L: F.append(l.F+n); n+=len(l.V)
    F=np.concatenate(F).astype(np.uint32); f=np.zeros_like(F.ravel()); mo.optimize_vertex_cache(f,F.ravel(),len(F)*3,len(V)); g=lambda a:np.concatenate([getattr(l,a) for l in L])
    ix=np.argsort(-W,1)[:,:4]; ww=np.take_along_axis(W,ix,1); wq=np.round(ww*255).astype(int); wq[:,0]+=255-wq.sum(1)
    q=lambda x,s:np.clip(np.round(x*s),-32767,32767).astype(np.int16)
    B=[]; add=lambda name,a:B.append((name,np.ascontiguousarray(a)))
    add('position',np.concatenate([q(V,12000),np.zeros((len(V),1),np.int16)],1)); add('normal',np.concatenate([np.round(nrm(N)*127).astype(np.int8),np.clip(np.round(g('cr')*127/.008),-127,127).astype(np.int8)[:,None]],1))
    add('color',np.concatenate([np.round(np.sqrt(np.clip(C,0,1))*255).astype(np.uint8),np.round(np.clip(g('ao'),0,1)*255).astype(np.uint8)[:,None]],1)); add('info',np.stack([g('kind'),g('tag'),g('code')+4,np.zeros(len(V))],1).astype(np.uint8))
    add('rest',np.concatenate([q(g('rest'),12000),q(np.minimum(g('hem'),.5),60000)[:,None]*0+np.clip(np.round(np.minimum(g('hem'),.12)*250000),0,32767).astype(np.int16)[:,None]],1)); add('skinIndex',ix.astype(np.uint8)); add('skinWeight',wq.astype(np.uint8)); add('index',f.astype(np.uint32) if len(V)>65535 else f.astype(np.uint16))
    head=dict(n=len(V),t=len(F),bind={k:[list(map(float,p.round(6))),[float(x) for x in R.round(6).ravel()]] for k,(p,R) in b.bind.items()},**meta); off=0; tab=[]
    for name,a in B: off=(off+3)&~3; tab.append([name,str(a.dtype),int(a.shape[1]) if a.ndim>1 else 1,off,int(a.nbytes)]); off+=a.nbytes
    head['tab']=tab; h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*((4-len(h)%4)%4); out=bytearray(struct.pack('<4sI',b'B73\0',len(h))+h); base=len(out)
    for (name,a),t in zip(B,tab): out+=b'\0'*(base+t[3]-len(out)); out+=a.tobytes()
    os.makedirs(os.path.dirname(path),exist_ok=True); open(path,'wb').write(out); return len(out),len(V),len(F)
