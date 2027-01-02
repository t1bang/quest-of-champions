# crayon75.py : a person made in the Crayon editor -> a fighter in the game's own file format (joints, closed fist, five faces, painted surfaces)
import sys,json,struct,io,os,time,hashlib,numpy as np; sys.path[:0]=['/home/claude/x100/py','/home/claude/n1/py']
from bake75 import texels,occlusion,nrm,SLOTS,SI,FING,lin,srgb,cv2,cKDTree,carry,vnorm
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
import xatlas
HERO='/home/claude/x100/hero/'; OUT=os.environ.get('LOOKOUT','/home/claude/x100/w100/'); os.makedirs(OUT,exist_ok=True)
LENG=dict(up=.36,fore=.316,thigh=.492,shin=.476)
TY={5126:('<f4',4),5121:('u1',1),5123:('<u2',2),5125:('<u4',4),5120:('i1',1),5122:('<i2',2)}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.b=b[28+n:]; j=s.j
        sk=j['skins'][0]; s.names=[j['nodes'][k]['name'] for k in sk['joints']]; s.par={c:i for i,x in enumerate(j['nodes']) for c in x.get('children',[])}; s.sk=sk; m=s.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); s.J={n:np.linalg.inv(q)[:3,3] for n,q in zip(s.names,m)}
    def acc(s,i):
        a=s.j['accessors'][i]; c=NC[a['type']]; t,z=TY[a['componentType']]
        if 'bufferView' in a:
            v=s.j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0)
            if st and st!=z*c: raw=np.frombuffer(s.b,np.uint8,st*(a['count']-1)+z*c,o); ix=(np.arange(a['count'])[:,None]*st+np.arange(z*c)); x=np.ascontiguousarray(raw[ix]).view(t).reshape(-1,c)
            else: x=np.frombuffer(s.b,t,a['count']*c,o).reshape(-1,c)
            x=x.astype(np.float64) if a['componentType'] not in(5125,) else x.astype(np.int64)
        else: x=np.zeros((a['count'],c))
        if 'sparse' in a:
            q=a['sparse']; vi=s.j['bufferViews'][q['indices']['bufferView']]; ti,zi=TY[q['indices']['componentType']]; I=np.frombuffer(s.b,ti,q['count'],vi.get('byteOffset',0)+q['indices'].get('byteOffset',0)).astype(int); vv=s.j['bufferViews'][q['values']['bufferView']]; x=x.copy(); x[I]=np.frombuffer(s.b,t,q['count']*c,vv.get('byteOffset',0)+q['values'].get('byteOffset',0)).reshape(-1,c)
        if a.get('normalized'): x=x/{'u1':255.,'<u2':65535.,'i1':127.,'<i2':32767.}[t]
        return x
    def img(s,i):
        im=s.j['images'][s.j['textures'][i]['source']]; v=s.j['bufferViews'][im['bufferView']]; return np.asarray(Image.open(io.BytesIO(s.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB'))
    def size(s,i): im=s.j['images'][s.j['textures'][i]['source']]; v=s.j['bufferViews'][im['bufferView']]; return Image.open(io.BytesIO(s.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).size
    def parts(s,only=None):
        o=[]
        for m in s.j['meshes']:
            for p in m['primitives']:
                mt=s.j['materials'][p['material']]; nm=mt['name']
                if only and nm not in only: continue
                A=p['attributes']; V=s.acc(A['POSITION']); N=s.acc(A['NORMAL']); F=s.acc(p['indices']).reshape(-1,3).astype(int); uv=s.acc(A['TEXCOORD_0']) if 'TEXCOORD_0' in A else np.zeros((len(V),2)); C=s.acc(A['COLOR_0'])[:,:3] if 'COLOR_0' in A else None; J=[s.acc(A['JOINTS_0']).astype(int)]; W=[s.acc(A['WEIGHTS_0'])]
                if 'JOINTS_1' in A: J.append(s.acc(A['JOINTS_1']).astype(int)); W.append(s.acc(A['WEIGHTS_1']))
                mo={}
                tn=m.get('extras',{}).get('targetNames',[])
                for k,t in enumerate(p.get('targets',[])): mo[tn[k]]=s.acc(t['POSITION'])
                u=np.unique(F); r=-np.ones(len(V),int); r[u]=np.arange(len(u)); o.append(dict(name=nm,mesh=m['name'],V=V[u],N=nrm(N[u]),F=r[F],uv=uv[u],C=None if C is None else C[u],J=np.hstack(J)[u],W=np.hstack(W)[u],M={k:v[u] for k,v in mo.items()},mt=mt))
        return o
# ---- joints
def family(g):
    """every joint of the file -> which of our limbs it belongs to"""
    import re
    def one(n):
        m=re.match(r'(.+)_([lr])$',n); b,s=(m.group(1),m.group(2).upper()) if m else (n,'')
        if b.startswith('cloth_') or n.startswith('cloth_'): return None
        T={'root':[('Pelvis',1)],'pelvis':[('Pelvis',1)],'spine_01':[('Pelvis',.3),('Lumbar',.7)],'spine_02':[('Lumbar',.8),('Thorax',.2)],'spine_03':[('Lumbar',.2),('Thorax',.8)],'spine_04':[('Thorax',.6),('Chest',.4)],'spine_05':[('Chest',1)],'neck_01':[('Chest',.4),('Neck',.6)],'neck_02':[('Neck',.6),('Head',.4)],'head':[('Head',1)],'soft_belly':[('Lumbar',.7),('Pelvis',.3)],'soft_chest':[('Thorax',.3),('Chest',.7)],'soft_glute':[('Pelvis',1)]}
        if b in T: return T[b]
        L=dict(clavicle=[('Clavicle',1)],shoulder_mid=[('Clavicle',.5),('ARM',.5)],upperarm=[('ARM',1)],upperarm_twist_01=[('ARM',1)],upperarm_twist_02=[('ARM',1)],soft_arm=[('ARM',1)],elbow_mid=[('ARM',.5),('FORE',.5)],lowerarm=[('FORE',1)],lowerarm_twist_01=[('FORE',1)],lowerarm_twist_02=[('FORE',1)],wrist_mid=[('FORE',.5),('Hand',.5)],wrist_mid_front=[('FORE',.5),('Hand',.5)],wrist_mid_back=[('FORE',.5),('Hand',.5)],hand=[('Hand',1)],hip_mid=[('Pelvis',.5),('LEG',.5)],thigh=[('LEG',1)],thigh_twist_01=[('LEG',1)],thigh_twist_02=[('LEG',1)],soft_thigh=[('LEG',1)],knee_mid=[('LEG',.5),('Shin',.5)],calf=[('Shin',1)],calf_twist_01=[('Shin',1)],calf_twist_02=[('Shin',1)],foot=[('Ankle',1)],ball=[('Toe',1)])
        if b in L: return [(k if k=='Pelvis' else k+s,w) for k,w in L[b]]
        if re.match(r'(index|middle|ring|pinky)_metacarpal',b): return [('Hand'+s,1)]
        m=re.match(r'(thumb|index|middle|ring|pinky)_0([123])$',b)
        if m: return [(m.group(1).capitalize()+s+['','PIP','DIP'][int(m.group(2))-1],1)]
        if re.match(r'(bigtoe|indextoe|middletoe|ringtoe|littletoe)',b): return [('Toe'+s,1)]
        if b.startswith('ik_'): return [('Pelvis',1)]
        return None
    o=[]
    for n,k in zip(g.names,g.sk['joints']):
        while True:
            r=one(g.j['nodes'][k].get('name',''))
            if r is not None: o.append(r); break
            if k not in g.par: o.append([('Head',1)]); break
            k=g.par[k]
    return o
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def slots(g,p,fam):
    names=SLOTS+[a+s for a in('ARM','FORE','LEG') for s in'RL']; ix={n:i for i,n in enumerate(names)}; T=np.zeros((len(fam),len(names)))
    for i,r in enumerate(fam):
        for n,w in r: T[i,ix[n]]+=w
    W=np.zeros((len(p['V']),len(names)))
    for k in range(p['J'].shape[1]): W+=T[p['J'][:,k]]*p['W'][:,k:k+1]
    V=p['V']
    for s,l in(('R','r'),('L','l')):
        for a,(q,r),(n0,n1),(lo,hi) in(('ARM',('upperarm_','lowerarm_'),('Arm0','Arm1'),(.22,.80)),('FORE',('lowerarm_','hand_'),('Fore0','Fore1'),(.15,.85)),('LEG',('thigh_','calf_'),('Leg0','Leg1'),(.15,.75))):
            A,B=g.J[q+l],g.J[r+l]; t=((V-A)@(B-A))/((B-A)@(B-A)); k=ss(lo,hi,t); w=W[:,ix[a+s]]; W[:,ix[n0+s]]+=w*(1-k); W[:,ix[n1+s]]+=w*k
    W=W[:,:len(SLOTS)]; return W/W.sum(1,keepdims=True)
def skeleton(g,gs=1.,hu=1.04,wide=1.,B={}):
    """places his joints on the game's skeleton: limbs take the game's lengths, the trunk keeps his own shape"""
    q=g.J; A={}; tw,tz,ra,rl,rh,rf=[gs*B.get(k,v) for k,v in(('torso',1.),('deep',1.),('arm',1.),('leg',1.),('hand',1.04),('foot',1.))]; wide=wide*tw/gs
    for s,l in(('R','r'),('L','l')): A.update({'Shoulder'+s:q['upperarm_'+l],'Elbow'+s:q['lowerarm_'+l],'Wrist'+s:q['hand_'+l],'Hip'+s:q['thigh_'+l],'Knee'+s:q['calf_'+l],'Ankle'+s:q['foot_'+l],'Toe'+s:q['ball_'+l]})
    hy,sy=A['HipL'][1],A['ShoulderL'][1]; Y=lambda y:1.02+(y-hy)*gs; T_=Y(sy)-1.02; f=T_/.559; J={}
    J['Pelvis']=[0,1.02,0]; J['Lumbar']=[0,1.028,0]; J['Thorax']=[0,1.02+.163*f,0]; J['Chest']=[0,1.02+.338*f,0]; J['Neck']=[0,Y(q['neck_01'][1]),.012]; J['Head']=[0,Y(q['head'][1]),.024]; sx,hx=A['ShoulderL'][0]*gs*wide,A['HipL'][0]*gs*(1+(tw/gs-1)*.8)
    for s,x in(('R',-1),('L',1)): J.update({'Clavicle'+s:[x*.054*sx/.227,Y(sy)-.012,0],'Shoulder'+s:[x*sx,Y(sy),0],'Thigh'+s:[x*hx,1.02,0]})
    J={n:np.array(v,float) for n,v in J.items()}; ya=np.array([hy-.4,hy,sy,q['neck_01'][1],q['head'][1],q['head'][1]+.3]); za=np.array([A['HipL'][2],A['HipL'][2],A['ShoulderL'][2],q['neck_01'][2],q['head'][2],q['head'][2]]); zg=np.array([0,0,0,.012,.024,.024]); M={}; lin_=lambda R3,p,o:(np.asarray(R3,float),np.asarray(p,float),np.asarray(o,float))
    TW=lambda y:gs+(tw-gs)*(1-np.clip((y-sy-.02)/.08,0,1)); TZ=lambda y:gs+(tz-gs)*(1-np.clip((y-sy-.02)/.08,0,1)); torso=lambda X:np.stack([X[:,0]*TW(X[:,1]),Y(X[:,1]),(X[:,2]-np.interp(X[:,1],ya,za))*TZ(X[:,1])+np.interp(X[:,1],ya,zg)],1)
    for n in('Pelvis','Lumbar','Thorax','Chest','Neck'): M[n]=('torso',None)
    M['Head']=lin_(np.eye(3)*gs*hu,[0,q['head'][1],q['head'][2]],J['Head']); bind={n:(J[n],np.eye(3)) for n in('Pelvis','Lumbar','Thorax','Chest','Neck','Head')}; app=lambda m,p:(np.atleast_2d(p)-m[1])@m[0].T+m[2]
    for s,l in(('R','r'),('L','l')):
        bind['Clavicle'+s]=(J['Clavicle'+s],np.eye(3)); M['Clavicle'+s]=('torso',None); sh,el,wr,hp,kn,an,to=[A[n+s] for n in('Shoulder','Elbow','Wrist','Hip','Knee','Ankle','Toe')]
        def seg(p,r,P,L,rad): d=nrm(r-p); k=L/np.linalg.norm(r-p); return lin_(rad*np.eye(3)+(k-rad)*np.outer(d,d),p,P),P+d*L,d
        m1,EL,du=seg(sh,el,J['Shoulder'+s],LENG['up'],ra); m2,WR,df=seg(el,wr,EL,LENG['fore'],ra); M['Arm0'+s]=M['Arm1'+s]=m1; M['Fore0'+s]=M['Fore1'+s]=m2; mh=lin_(np.eye(3)*rh,wr,WR); M['Hand'+s]=mh
        l1,KN,dt=seg(hp,kn,J['Thigh'+s],LENG['thigh'],rl); l2,AN,ds=seg(kn,an,KN,LENG['shin'],rl); M['Leg0'+s]=M['Leg1'+s]=l1; M['Shin'+s]=l2; ft=lin_(np.eye(3)*rf,an,AN); M['Ankle'+s]=M['Toe'+s]=ft
        z=-nrm(df-(df@du)*du); y=-du; x=np.cross(y,z); bind['Arm'+s]=(J['Shoulder'+s],np.stack([x,y,z],1)); y2=-df; z2=np.cross(x,y2); bind['Fore'+s]=(EL,np.stack([x,y2,z2],1))
        for fn in FING:
            for j in('','PIP','DIP'): M[fn+s+j]=mh
        k_=lambda f,i:app(mh,q[f'{f.lower()}_0{i}_{l}'])[0]; mid=nrm((k_('Middle',1)+k_('Ring',1))/2-WR); lat=k_('Index',1)-k_('Pinky',1); z=nrm(lat-(lat@mid)*mid); y=-mid; x=np.cross(y,z); RH=np.stack([x,y,z],1); bind['Hand'+s]=(WR,RH)
        for fn in FING:
            Q=[k_(fn,i) for i in(1,2,3)]; Q.append(Q[2]+(Q[2]-Q[1])*(.95 if fn=='Thumb' else .9))
            for j,kk in enumerate(('','PIP','DIP')):
                y=-nrm(Q[j+1]-Q[j])
                if fn=='Thumb': c=np.cross(Q[1]-Q[0],Q[2]-Q[1]); z=nrm(c) if np.linalg.norm(c)>1e-6 else RH[:,2]
                else: z=RH[:,2]
                z=nrm(z-(z@y)*y); x=np.cross(y,z); bind[fn+s+kk]=(Q[j],np.stack([x,y,z],1))
        def lf(d,fw=np.array([0,0,1.])): y=-d; x=nrm(np.cross(y,fw)); return np.stack([x,y,np.cross(x,y)],1)
        bind['Leg'+s]=(J['Thigh'+s],lf(dt)); bind['Shin'+s]=(KN,lf(ds)); fd=nrm((to-an)*[1,0,1]); toe=app(ft,an+(to-an)*.95)[0]; bind['Ankle'+s]=(AN,np.stack([np.cross([0,1.,0],fd),[0,1.,0],fd],1)); bind['Toe'+s]=(toe,bind['Ankle'+s][1]); J['Ankle'+s]=AN; J['Hand'+s]=WR; J['Forearm'+s]=EL
    def togame(X,W):
        o=np.zeros_like(X)
        for i,n in enumerate(SLOTS):
            w=W[:,i]; k=w>0
            if k.any(): m=M[n]; o[k]+=w[k,None]*(torso(X[k]) if isinstance(m[0],str) else (X[k]-m[1])@m[0].T+m[2])
        return o
    def mat3(W):
        """how each corner's own little space turns and stretches"""
        o=np.zeros((len(W),3,3))
        for i,n in enumerate(SLOTS):
            w=W[:,i]; k=w>0
            if k.any(): m=M[n]; o[k]+=w[k,None,None]*(np.diag([tw,gs,tz]) if isinstance(m[0],str) else m[0])
        return o
    return dict(J=J,bind=bind,togame=togame,mat3=mat3,g=gs,M=M)
# ---- paint
def islands(F,n):
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components
    return connected_components(sp.coo_matrix((np.ones(len(F)*3),(F.ravel(),np.roll(F,1,1).ravel())),shape=(n,n)),directed=False)[1]
def layout(P,T,pad=5):
    """every island of every surface gets room by its real size. hair ribbons go in rows of little cells at the bottom"""
    rib=[p for p in P if p.get('rib')]; rows=0
    for p in rib: nv=p.setdefault('nv',2); cs=p.get('cs',2); p['_cw']=cs*(p['rib']//nv); p['_ch']=cs*nv; p['_n']=len(p['V'])//p['rib']; p['_per']=(T-8)//p['_cw']; p['_y']=rows; rows+=int(np.ceil(p['_n']/p['_per']))*p['_ch']
    H=T-(rows+6 if rib else 0)
    jobs=[]
    for p in P:
        if p.get('rib'): continue
        V,F,uv=p['V'],p['F'],p['uv'].astype(float).copy(); e=V[F]; A3=np.linalg.norm(np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0]),axis=1)/2; u=uv[F]; d=(u[:,1]-u[:,0]); q=(u[:,2]-u[:,0]); Au=np.abs(d[:,0]*q[:,1]-d[:,1]*q[:,0])/2; lab=islands(F,len(V)); fl=lab[F[:,0]]; p['A3']=max(A3[fl==c].sum() for c in np.unique(fl))
        for c in np.unique(fl):
            f=F[fl==c]; us=np.unique(f); r=-np.ones(len(V),int); r[us]=np.arange(len(us)); jobs.append((p,us,f))
    lo,hi=50.,6000.; best=None
    def go(t):
        b=xatlas.Atlas()
        for p,us,f in jobs:
            r=-np.ones(len(p['V']),int); r[us]=np.arange(len(us)); b.add_uv_mesh(jobs_uv[id(f)],r[f].astype(np.uint32))
        po=xatlas.PackOptions(); po.padding=pad; po.texels_per_unit=t; po.resolution=0; po.bilinear=True; po.rotate_charts=True; po.bruteForce=False; b.generate(xatlas.ChartOptions(),po); return b
    jobs_uv={}
    for p,us,f in jobs:
        V,uv=p['V'],p['uv'].astype(float); e=V[f]; A3=np.linalg.norm(np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0]),axis=1).sum()/2; u=uv[f]; d=(u[:,1]-u[:,0]); q=(u[:,2]-u[:,0]); Au=np.abs(d[:,0]*q[:,1]-d[:,1]*q[:,0]).sum()/2; dn=p.get('dens',1.)*(p.get('small',1.) if A3<.5*p['A3'] else 1.); jobs_uv[id(f)]=(uv[us]*np.sqrt(A3/max(1e-12,Au))*dn).astype(np.float32)
    for _ in range(11):
        t=(lo*hi)**.5; b=go(t); ok=max(b.width,1)<=T and max(b.height,1)<=H and b.atlas_count==1
        if ok: lo=t; best=b
        else: hi=t
    w,h=best.width,best.height; out={}; print('   layout',w,'x',h,'of',T,'x',H,'at',round(lo),'texels a metre')
    for i,(p,us,f) in enumerate(jobs): vm,I,uv=best[i]; out.setdefault(id(p),[]).append((us[vm],I.astype(int),uv.astype(float)*[w/T,h/T]))
    for p in P:
        if p.get('rib'): continue
        vm=[];I=[];U=[];n=0
        for a_,b_,c_ in out[id(p)]: vm.append(a_); I.append(b_+n); U.append(c_); n+=len(a_)
        vm=np.concatenate(vm); I=np.vstack(I); U=np.vstack(U); e=p['V'][vm[I]]; L3=np.linalg.norm(e-np.roll(e,1,1),axis=2).max(1); u=U[I]*T; L2=np.linalg.norm(u-np.roll(u,1,1),axis=2).max(1); bad=np.where(L2>6+4.5*L3*lo*p.get('dens',1.))[0]
        if len(bad): j=I[bad]; c=u[bad]; far=np.stack([np.linalg.norm(c-c[:,k:k+1],axis=2).sum(1) for k in range(3)],1).argmin(1); I[bad]=np.arange(3*len(bad)).reshape(-1,3)+len(vm); vm=np.r_[vm,vm[j.ravel()]]; U=np.vstack([U,np.repeat(U[j[np.arange(len(j)),far]],3,0)]); print('   ',p['name'],'torn corners closed',len(bad))
        p['vm']=vm; p['I']=I; p['U']=U
    for p in rib:
        m=p['rib']; nv=p['nv']; nu=m//nv; cw,ch=p['_cw'],p['_ch']; c=np.arange(p['_n']); x0=4+(c%p['_per'])*cw; y0=H+3+p['_y']+(c//p['_per'])*ch; j=np.arange(m); px=x0[:,None]+.9+(j//nv)*((cw-1.8)/max(1,nu-1)); py=y0[:,None]+.9+(j%nv)*((ch-1.8)/(nv-1)); p['U']=np.stack([px.ravel()/T,py.ravel()/T],1); p['vm']=np.arange(len(p['V'])); p['I']=p['F']; p['cell']=(x0,y0,cw,ch)
def tangents(p):
    V,F,uv,N=p['V'],p['F'],p['uv'],p['N']; e1=V[F[:,1]]-V[F[:,0]]; e2=V[F[:,2]]-V[F[:,0]]; d1=uv[F[:,1]]-uv[F[:,0]]; d2=uv[F[:,2]]-uv[F[:,0]]; det=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]; det=np.where(np.abs(det)<1e-14,1e-14,det); t=(e1*d2[:,1:2]-e2*d1[:,1:2])/det[:,None]; b=(e2*d1[:,0:1]-e1*d2[:,0:1])/det[:,None]; T=np.zeros_like(V); B=np.zeros_like(V); ar=np.linalg.norm(np.cross(e1,e2),axis=1)[:,None]
    for k in range(3): np.add.at(T,F[:,k],nrm(t)*ar); np.add.at(B,F[:,k],nrm(b)*ar)
    T=nrm(T-N*(T*N).sum(1,keepdims=True)); s=np.sign((np.cross(N,T)*B).sum(1,keepdims=True)); s[s==0]=1; return T,np.cross(N,T)*s
def look(im,uv):
    h,w=im.shape[:2]; n=len(uv); m=int(np.ceil(n/16384)); q=np.zeros((m*16384,2),np.float32); q[:n,0]=uv[:,0]%1*w-.5; q[:n,1]=uv[:,1]%1*h-.5; r=cv2.remap(im,q[:,0].reshape(m,-1),q[:,1].reshape(m,-1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); return r.reshape(-1,im.shape[2])[:n]
def paint(g,P,T,hook=None):
    base=np.zeros((T,T,3),np.float32); nor=np.zeros((T,T,3),np.float32); nor[...,1]=1; mat=np.zeros((T,T,3),np.float32); mat[...,0]=1; have=np.zeros((T,T),bool); cache={}
    def pic(i,f):
        k=(id(G_),i,f)
        if k not in cache: im=G_.img(i); cache[k]=im if f<=1 else cv2.resize(im,(im.shape[1]//f,im.shape[0]//f),interpolation=cv2.INTER_AREA)
        return cache[k]
    for p in P:
        G_=p.get('g') or g
        if p.get('rib'):
            x0,y0,cw,ch=p['cell']; m=p['rib']; nv=p['nv']; k=m//nv; n=len(x0); C=p['C'].reshape(n,k,nv,3); N3=np.einsum('nij,nj->ni',p['G3i'],p['N']).reshape(n,k,nv,3); ao=p['ao'].reshape(n,k,nv,1)
            if 'strands' in p: rs_=np.random.default_rng(p['strands']); q_=64; T1=rs_.random((n,q_)); T2=rs_.random((n,q_)); wb=rs_.uniform(0,6.28,n); wf=rs_.uniform(2.,4.,n)
            for a in range(cw):
                u=np.clip((a+.5-.9)/(cw-1.8)*(k-1),0,k-1); i=min(int(u),k-2); f=u-i
                for b in range(ch):
                    v=np.clip((b+.5-.9)/(ch-1.8)*(nv-1),0,nv-1); j=min(int(v),nv-2); e=v-j; g4=lambda Q:(Q[:,i,j]*(1-e)+Q[:,i,j+1]*e)*(1-f)+(Q[:,i+1,j]*(1-e)+Q[:,i+1,j+1]*e)*f; base[y0+b,x0+a]=g4(C); nor[y0+b,x0+a]=nrm(g4(N3)); mat[y0+b,x0+a]=np.stack([g4(ao)[:,0],np.full(n,p.get('ro',.5)),np.full(n,p.get('cls',0.))],1); have[y0+b,x0+a]=True
                    if 'strands' in p:      # fine hairs along the lock, a dark line here and there
                        x_=(b/(ch-1))*22+1.1*np.sin(a/cw*wf+wb); i_=np.floor(x_).astype(int); e_=x_-i_; r1=T1[np.arange(n),i_%q_]; r2=T1[np.arange(n),(i_+1)%q_]; y_=(b/(ch-1))*7+.7*np.sin(a/cw*wf*.7+wb*2); j_=np.floor(y_).astype(int); g_=y_-j_; m1=T2[np.arange(n),j_%q_]; fine=r1*(1-e_)+r2*e_; line=np.clip(1-np.minimum(g_,1-g_)*9,0,1)*(m1<.55); m_=(.50+.95*fine)*(1-.62*line);
                        if p.get('twist') is not None: v_=(a/(cw-1))*p['twist']+(b/(ch-1))*1.; z_=np.abs(np.sin(np.pi*(v_+wb))); m_=(.42+.80*z_**.7)*(.72+.56*fine); line=line*0+np.clip(1-z_*3.2,0,1)
                        base[y0+b,x0+a]*=m_[:,None]; mat[y0+b,x0+a,0]*=1-.35*line; mat[y0+b,x0+a,1]=np.clip(mat[y0+b,x0+a,1]+.22*(.5-fine),.2,1)
            continue
        yy,xx,t,w=texels(p['U'],p['I'],T); f=p['I'][t]; s=p['vm'][f]; I=lambda A:np.einsum('nk...,nk->n...',A[s],w); mt=p['mt']; pb=mt['pbrMetallicRoughness']; u=I(p['uv']); N=nrm(I(p['N'])); X=I(p['V']); n=N
        e=p['uv'][p['F']]; d1=e[:,1]-e[:,0]; d2=e[:,2]-e[:,0]; Au=np.abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]).sum()/2; fx=lambda i:max(1,int(round(np.sqrt(Au*np.prod(G_.size(i))/max(1,len(yy)))*.9)))
        if 'baseColorTexture' in pb: i=pb['baseColorTexture']['index']; c=lin(look(pic(i,fx(i)),u)/255.)
        else: c=np.ones((len(u),3))
        c=c*np.array(pb.get('baseColorFactor',[1,1,1,1])[:3])*(I(p['C']) if p['C'] is not None else 1); ro=np.full(len(u),pb.get('roughnessFactor',1.)); me=np.full(len(u),0.); ao=np.ones(len(u))
        if 'metallicRoughnessTexture' in pb: i=pb['metallicRoughnessTexture']['index']; o=look(pic(i,fx(i)),u)/255.; ro=ro*o[:,1]; me=o[:,2]*pb.get('metallicFactor',1.); ao=o[:,0]
        if 'normalTexture' in mt and not p.get('flat'):
            i=mt['normalTexture']['index']; q=look(pic(i,fx(i)),u)/255.*2-1; k=p.get('bump',1.); Ta,Ba=p['tb']; n=nrm(I(Ta)*q[:,:1]*k-I(Ba)*q[:,1:2]*k+N*np.maximum(.12,q[:,2:3]))
        n=nrm(np.einsum('nij,nj->ni',I(p['G3i']),n)); d=dict(c=c,n=n,ro=ro,me=me,ao=ao*I(p['ao']),X=X,N=N,u=u,cls=np.full(len(u),p.get('cls',0.)),G=I(p['G']),G3i=I(p['G3i']))
        if hook: hook(p,d)
        base[yy,xx]=d['c']; nor[yy,xx]=d['n']; mat[yy,xx]=np.stack([d['ao'],d['ro'],np.where(d['me']>.5,1.,d['cls'])],1); have[yy,xx]=True
    # paint runs on a little past every edge
    from scipy.ndimage import distance_transform_edt
    di,(iy,ix)=distance_transform_edt(~have,return_indices=True); m=(di>0)&(di<14); 
    for a in(base,nor,mat): a[m]=a[iy[m],ix[m]]
    far=di>=14; base[far]=base[have].mean(0); return dict(base=base,nrm=nor,mat=mat)
# ---- file
def order(F,n):
    import trimesh
    seen=-np.ones(n,int); k=0; o=[]
    for t in F:
        for v in t:
            if seen[v]<0: seen[v]=k; k+=1; o.append(v)
    return np.array(o),seen[F]
def buf(sets):
    off=0; out=[]; tabs=[]
    for s in sets:
        tab=[]
        for n,(a,k,nm) in s['a'].items(): a=np.ascontiguousarray(a); pad=(-off)%4; out.append(b'\0'*pad); off+=pad; b=a.tobytes(); tab.append([n,a.dtype.name,k,int(nm),off,len(b)]); out.append(b); off+=len(b)
        tabs.append(dict(ps=s['ps'],ms=s.get('ms',0),tab=tab))
    return tabs,b''.join(out)
def geo(X,N,uv,F,W,extra={}):
    o,F=order(F,len(X)); X,N,uv,W=X[o],N[o],uv[o],W[o]; ps=np.abs(X).max()/32700; q=np.round(X/ps).astype(np.int16); i=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,i,1); w/=w.sum(1,keepdims=True); wq=np.round(w*255).astype(int); wq[:,0]+=255-wq.sum(1); a={}
    p4=np.zeros((len(q),4),np.int16); p4[:,:3]=q; a['position']=(p4,4,0); n4=np.zeros((len(q),4),np.int8); n4[:,:3]=np.round(np.clip(N,-1,1)*127); a['normal']=(n4,4,1); a['uv']=(np.round(np.clip(uv,0,1)*65535).astype(np.uint16),2,1); a['jx']=(i.astype(np.uint8),4,0); a['jw']=(np.clip(wq,0,255).astype(np.uint8),4,1)
    for k,(v,c,nm) in extra.items(): a[k]=(v[o],c,nm)
    a['index']=(F.astype(np.uint16 if len(X)<65536 else np.uint32).ravel(),1,0); return dict(a=a,ps=float(ps))
def textures(t,name,size,qs):
    o=[]; T=t['base'].shape[0]; B=np.clip(t['base'],0,1); Nn=t['nrm']; M=np.clip(t['mat'],0,1)
    if size!=T: B=cv2.resize(B,(size,size),interpolation=cv2.INTER_AREA); Nn=nrm(cv2.resize(Nn,(size,size),interpolation=cv2.INTER_AREA))
    M=cv2.resize(M,(size//2,size//2),interpolation=cv2.INTER_AREA)
    for a,q,sub,k in((np.round(srgb(B)*255).astype(np.uint8),qs[0],'4:2:0','b'),(np.round((Nn*.5+.5)*255).clip(0,255).astype(np.uint8),qs[1],'4:4:4','n'),(np.round(M*255).astype(np.uint8),qs[2],'4:4:4','m')):
        b=io.BytesIO(); Image.fromarray(a).save(b,'AVIF',quality=q,subsampling=sub,speed=8); d=b.getvalue(); f=f'look-{name}{k}-{hashlib.sha256(d).hexdigest()[:10]}.avif'; open(OUT+f,'wb').write(d); o.append((f,len(d)))
    return o
