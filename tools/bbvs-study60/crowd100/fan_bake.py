# fan_bake.py name... : turns an exported person into a light crowd figure: one closed skin of about 1,300 triangles, one small picture, 22 joints
import sys,json,struct,io,time,numpy as np; sys.path.insert(0,'/home/claude/x100/py')
import bpy; from PIL import Image; from scipy.spatial import cKDTree; import pymeshlab,xatlas
G='/home/claude/x100/crowd/glb/'; OUT='/home/claude/x100/crowd/low/'
B22=['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','thigh_l','calf_l','foot_l','ball_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_r','calf_r','foot_r','ball_r']
NAME={'root':'pelvis','spine_02':'spine_01','spine_03':'spine_02','spine_04':'spine_03','spine_05':'spine_03','neck_02':'neck_01','hip_mid_l':'thigh_l','hip_mid_r':'thigh_r','knee_mid_l':'calf_l','knee_mid_r':'calf_r','elbow_mid_l':'lowerarm_l','elbow_mid_r':'lowerarm_r','shoulder_mid_l':'upperarm_l','shoulder_mid_r':'upperarm_r'}
JREST={'spine_02':'spine_03','spine_03':'spine_04'}   # which joint of the file gives the place of ours
def load(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bn=b[28+n:]
    ty={5126:('<f4',4),5121:('u1',1),5123:('<u2',2),5125:('<u4',4)}; nc={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t,s=ty[a['componentType']]; c=nc[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0)
        if st and st!=s*c: x=np.stack([np.frombuffer(bn,t,c,o+k*st) for k in range(a['count'])])
        else: x=np.frombuffer(bn,t,a['count']*c,o).reshape(-1,c)
        x=x.astype(np.float64) if t!='<u4' else x.astype(np.int64)
        if a.get('normalized'): x=x/{'u1':255,'<u2':65535}[t]
        return x
    img=lambda i:np.asarray(Image.open(io.BytesIO(bn[(v:=j['bufferViews'][j['images'][j['textures'][i]['source']]['bufferView']]).get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')).astype(np.float64)/255
    sk=j['skins'][0]; names=[j['nodes'][k]['name'] for k in sk['joints']]; par={c:i for i,x in enumerate(j['nodes']) for c in x.get('children',[])}; ibm=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); J={n:np.linalg.inv(m)[:3,3] for n,m in zip(names,ibm)}
    def to22(k):
        while True:
            n=j['nodes'][k].get('name'); m=NAME.get(n,n)
            if m in B22: return B22.index(m)
            if k not in par: return 0
            k=par[k]
    m22=np.array([to22(k) for k in sk['joints']]); parts=[]; lin=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
    for m in j['meshes']:
        for p in m['primitives']:
            A=p['attributes']; V=acc(A['POSITION']); F=acc(p['indices']).reshape(-1,3).astype(np.int64); mt=j['materials'][p['material']]; pb=mt['pbrMetallicRoughness']; W=np.zeros((len(V),22)); q=acc(A['JOINTS_0']).astype(int); w=acc(A['WEIGHTS_0'])
            for k in range(4): np.add.at(W,(np.arange(len(V)),m22[q[:,k]]),w[:,k])
            if 'JOINTS_1' in A:
                q=acc(A['JOINTS_1']).astype(int); w=acc(A['WEIGHTS_1'])
                for k in range(4): np.add.at(W,(np.arange(len(V)),m22[q[:,k]]),w[:,k])
            W/=W.sum(1,keepdims=True)+1e-9; fac=np.array(pb.get('baseColorFactor',[1,1,1,1])[:3]); uv=acc(A['TEXCOORD_0']) if 'TEXCOORD_0' in A else np.zeros((len(V),2)); tx=img(pb['baseColorTexture']['index']) if 'baseColorTexture' in pb else None
            vc=acc(A['COLOR_0'])[:,:3] if 'COLOR_0' in A and tx is None else None
            parts.append(dict(name=m['name'],mat=mt['name'],V=V,F=F,W=W,uv=uv,tx=tx,vc=vc,fac=fac,N=acc(A['NORMAL']),lin=lin))
    return parts,J
def samples(parts,step,rng):
    P,C,T,W,N=[],[],[],[],[]
    for p in parts:
        V,F=p['V'],p['F']; a=V[F[:,1]]-V[F[:,0]]; b=V[F[:,2]]-V[F[:,0]]; n=np.cross(a,b); ar=np.linalg.norm(n,axis=1)/2; k=np.maximum(1,rng.poisson(ar/step**2)); f=np.repeat(np.arange(len(F)),k); r=rng.random((len(f),2)); r=np.where((r.sum(1)>1)[:,None],1-r,r); w=np.column_stack([1-r.sum(1),r]); t=F[f]
        I=lambda A:(A[t]*w[:,:,None]).sum(1); P.append(I(V)); W.append(I(p['W'])); N.append(I(p['N']))
        if p['tx'] is not None:
            u=I(p['uv']); h,l=p['tx'].shape[:2]; c=p['tx'][np.clip((u[:,1]%1*h).astype(int),0,h-1),np.clip((u[:,0]%1*l).astype(int),0,l-1)]; c=p['lin'](np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)*p['fac'])
        else: c=p['lin']((I(p['vc']) if p['vc'] is not None else 1)*p['fac']*np.ones((len(f),3)))
        if p['mat']=='Brows': c=c*.45+.55*np.median(C[0],0)
        C.append(c); T.append(np.full(len(f),1. if p['mat']=='Cloth_top' else 0.))
    return [np.concatenate(x) for x in (P,C,T,W,N)]
def wrap(parts,alpha,off):
    V=np.concatenate([p['V'] for p in parts]); o=np.cumsum([0]+[len(p['V']) for p in parts]); F=np.concatenate([p['F']+o[i] for i,p in enumerate(parts)]); ms=pymeshlab.MeshSet(); ms.add_mesh(pymeshlab.Mesh(V,F)); ms.generate_alpha_wrap(alpha=pymeshlab.PureValue(alpha),offset=pymeshlab.PureValue(off)); return ms
def run(n,tris=1300,size=320):
    t0=time.time(); rng=np.random.default_rng(5); parts,J=load(G+n+'.glb'); jr=np.array([J[JREST.get(b,b)] for b in B22])
    for p in parts:
        if p['name'].startswith('Hair') or p['name'].startswith('Beard'): p['hair']=True
    ms=wrap(parts,.016,.0035); m=ms.current_mesh(); D=m.vertex_matrix(); DF=m.face_matrix(); print(n,'wrap',len(DF),'%.0f s'%(time.time()-t0),flush=True)
    hdp=[p for p in parts if p['mat'] in('Skin_Head','Eye','Brows') or p['name'].startswith(('Hair','Beard'))]; oth=[p for p in parts if not any(p is q for q in hdp)]
    P,C,T,W,N=[np.concatenate(x) for x in zip(samples(hdp,.0017,rng),samples(oth,.0033,rng))]; kd=cKDTree(P)
    # the inside of sleeves, shirts and trousers cannot be seen: take it out
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    def norms(V,F):
        n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
        for k in range(3): np.add.at(n,F[:,k],f)
        return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
    R=rng.normal(size=(44,3)); R/=np.linalg.norm(R,axis=1,keepdims=True)
    def sky(V,F,far,low=-2.):
        bv=BVHTree.FromPolygons(V.tolist(),F.tolist()); n=norms(V,F); o=np.zeros(len(V))
        for u in range(len(V)):
            a=Vector(V[u]+n[u]*.004); c=w=0
            for v in R:
                k=v@n[u]; x=v if k>0 else -v
                if x[1]<low: continue
                k=abs(k)*(.7+.3*x[1]); w+=k; h=bv.ray_cast(a,Vector(x),far); c+=k if h[0] is None else k*min(1,h[3]/far)*.6*(far<2)
            o[u]=c/(w+1e-9)
        return o
    see=sky(D,DF,3.,-.3); keep=see>.09
    for _ in range(2):   # close small gaps, then open them again
        k=keep[DF].any(1); g=keep.copy(); g[DF[k].ravel()]=True; keep=g if _==0 else keep
    kf=keep[DF].all(1); DF=DF[kf]; us,iv=np.unique(DF,return_inverse=True); D=D[us]; DF=iv.reshape(-1,3); import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components
    nc,lb=connected_components(sp.coo_matrix((np.ones(len(DF)*3),(DF.ravel(),np.roll(DF,1,1).ravel())),shape=(len(D),len(D))),directed=False); sz=np.bincount(lb); big=sz[lb]>400; DF=DF[big[DF].all(1)]; us,iv=np.unique(DF,return_inverse=True); D=D[us]; DF=iv.reshape(-1,3); print('  outside',len(DF),'parts',int((sz>400).sum()),flush=True)
    # finer where people look: head 3x, hands 2x
    hd=jr[5]; q=np.ones(len(D))*.35; dh=np.linalg.norm(D-(hd+[0,.09,.02]),axis=1); q+=1.3*np.clip(1-(dh-.13)/.05,0,1)
    for k in (9,17): q+=.55*np.clip(1-(np.linalg.norm(D-jr[k],axis=1)-.16)/.06,0,1)
    ms.clear(); ms.add_mesh(pymeshlab.Mesh(D,DF,v_scalar_array=q)); ms.meshing_decimation_quadric_edge_collapse(targetfacenum=tris,qualityweight=True,preservenormal=True,optimalplacement=True,planarquadric=True,qualitythr=.4)
    m=ms.current_mesh(); V=m.vertex_matrix(); F=m.face_matrix(); dk=cKDTree(D); dn=np.zeros_like(D); fn=np.cross(D[DF[:,1]]-D[DF[:,0]],D[DF[:,2]]-D[DF[:,0]])
    for k in range(3): np.add.at(dn,DF[:,k],fn)
    dn/=np.linalg.norm(dn,axis=1,keepdims=True)+1e-12
    # picture layout: the head gets twice the room
    S=V.copy(); g=np.clip(1-(np.linalg.norm(V-(hd+[0,.09,.02]),axis=1)-.15)/.03,0,1); S=V+(V-hd)*(g*.9)[:,None]
    A=xatlas.Atlas(); A.add_mesh(S.astype(np.float32),F.astype(np.uint32)); po=xatlas.PackOptions(); po.padding=2; po.resolution=size; po.bilinear=True; co=xatlas.ChartOptions(); co.max_cost=7; co.normal_deviation_weight=1.; co.normal_seam_weight=1.; co.roundness_weight=.01; co.straightness_weight=3.; co.max_iterations=3; A.generate(chart_options=co,pack_options=po); vm,I,uv=A[0]; I=I.astype(np.int64); uw,uh=A.width,A.height; uvp=uv*[uw,uh]; sc=min(size/uw,size/uh); uvp*=[size/uw,size/uh]
    X=V[vm]; im=np.zeros((size,size,4)); hit=np.zeros((size,size),bool); nn=np.zeros_like(X); f2=np.cross(X[I[:,1]]-X[I[:,0]],X[I[:,2]]-X[I[:,0]]); nv=np.zeros_like(V); fv=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for k in range(3): np.add.at(nv,F[:,k],fv)
    nv/=np.linalg.norm(nv,axis=1,keepdims=True)+1e-12; XN=nv[vm]; XN=.5*XN+.5*dn[dk.query(X)[1]]; XN/=np.linalg.norm(XN,axis=1,keepdims=True)
    px,pp,pn=[],[],[]
    for t in I:
        a,b,c=uvp[t]; x0,y0=np.floor(np.minimum(np.minimum(a,b),c)-1).astype(int); x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)+1).astype(int); gx,gy=np.meshgrid(np.arange(max(0,x0),min(size,x1)),np.arange(max(0,y0),min(size,y1))); q2=np.column_stack([gx.ravel()+.5,gy.ravel()+.5]); M=np.array([b-a,c-a]).T; dt=np.linalg.det(M)
        if abs(dt)<1e-9: continue
        w=np.linalg.solve(M,(q2-a).T).T; w=np.column_stack([1-w.sum(1),w]); e=.9/np.sqrt(abs(dt)); ok=(w>-e).all(1)
        if not ok.any(): continue
        w=np.clip(w[ok],0,1); w/=w.sum(1,keepdims=True); px.append(q2[ok].astype(int)); pp.append(w@X[t]); pn.append(w@XN[t])
    px=np.concatenate(px); pp=np.concatenate(pp); pn=np.concatenate(pn); d,i=dk.query(pp,k=10); sc_=d-.03*(dn[i]*pn[:,None]).sum(2); i=i[np.arange(len(i)),sc_.argmin(1)]; pos=D[i].copy(); nn_=dn[i]; near=i; bv=BVHTree.FromPolygons(D.tolist(),DF.tolist())
    for u in range(len(pp)):
        h=bv.find_nearest(Vector(pp[u]),.05)
        if h[0] is not None and np.dot(h[1],pn[u])>-.1: pos[u]=h[0]
    d,i=kd.query(pos,k=12); w=np.exp(-(d/.004)**2)+1e-9; w*=np.clip((N[i]*nn_[:,None]).sum(2)+.25,.02,1); w/=w.sum(1,keepdims=True); col=(C[i]*w[...,None]).sum(1); top=(T[i]*w).sum(1)
    ao=sky(D,DF,.45); nb=sp.coo_matrix((np.ones(len(DF)*3),(DF.ravel(),np.roll(DF,1,1).ravel())),shape=(len(D),len(D))).tocsr(); nb=nb+nb.T; dg=np.asarray(nb.sum(1)).ravel()+1e-9
    for _ in range(3): ao=.5*ao+.5*(nb@ao)/dg
    sh=.30+.70*np.clip(ao[near]*1.12,0,1)**1.15
    for p in parts:   # the picture is too small for real eyes: clear ones are put on
        if p['mat']!='Eye': continue
        for s_ in (1,-1):
            v=p['V'][p['V'][:,0]*s_>0]; e=v[v[:,2]>np.quantile(v[:,2],.8)].mean(0); q=(pos-e)*1000; fr=np.abs(pos[:,2]-e[2])<.03; x,y=q[:,0]*s_,q[:,1]; lid=(x/15)**2+(y/6.5)**2; w=fr&(lid<1); skin=np.median(col[fr&(lid>1.6)&(lid<4)],0) if (fr&(lid>1.6)&(lid<4)).any() else col.mean(0)
            col[w]=np.array([.80,.78,.75])*.72; w2=w&((x/6.2)**2+((y+.3)/6.2)**2<1); col[w2]=[.10,.065,.05]; w3=fr&(lid>=.72)&(lid<1.75)&(y>0); col[w3]=skin*.30; w4=fr&(lid>=1)&(lid<1.5)&(y<=0); col[w4]=col[w4]*.72
            b=fr&(np.abs(x-1)<17)&(np.abs(y-15+.0*x)<3.4); hc=np.median(np.concatenate([C[T==0][:1]]),0); col[b]=col[b]*.45
    im[px[:,1],px[:,0],:3]=col*sh[:,None]; im[px[:,1],px[:,0],3]=top; hit[px[:,1],px[:,0]]=True
    for _ in range(6):   # bleed over the seams
        s=np.zeros_like(im); c=np.zeros((size,size)); 
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)): s+=np.roll(im*hit[...,None],(dy,dx),(0,1)); c+=np.roll(hit,(dy,dx),(0,1))
        nw=~hit&(c>0); im[nw]=s[nw]/c[nw][:,None]; hit|=nw
    d,i=kd.query(X,k=24); w=np.exp(-(d/.012)**2)+1e-9; w/=w.sum(1,keepdims=True); SW=(W[i]*w[...,None]).sum(1)
    np.savez_compressed(OUT+n+'.npz',X=X,N=XN,uv=uvp/size,I=I,W=SW,J=jr,im=(np.clip(im,0,1)*255+.5).astype(np.uint8)); print(n,'verts',len(X),'tris',len(I),'height %.2f'%(D[:,1].max()-D[:,1].min()),'%.0f s'%(time.time()-t0),flush=True)
if __name__=='__main__':
    import os; os.makedirs(OUT,exist_ok=True)
    for n in sys.argv[1:]: run(n)
