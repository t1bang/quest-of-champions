# prev90.py : the game's own skinning and light, outside the game. for looking at a model while it is being worked on
import sys,os,json,ctypes,numpy as np,cv2
sys.path[:0]=['/home/claude/n4','/home/claude/n3/m4','/home/claude/n1/py']
_l=ctypes.CDLL('/home/claude/n1/py/ras.so')
FING=['Thumb','Index','Middle','Ring','Pinky']; SLOT=['Pelvis','Lumbar','Thorax','Chest','Neck','Head']
for s in 'RL':
    SLOT+=['Clavicle'+s,'Arm0'+s,'Arm1'+s,'Fore0'+s,'Fore1'+s,'Hand'+s]
    for f in FING: SLOT+=[f+s+j for j in('','PIP','DIP')]
    SLOT+=['Leg0'+s,'Leg1'+s,'Shin'+s,'Ankle'+s,'Toe'+s]
IX={n:i for i,n in enumerate(SLOT)}
nz=lambda v:v/np.maximum(1e-12,np.linalg.norm(v,axis=-1,keepdims=True))
def raster(P,F,W,H):
    P=np.ascontiguousarray(P,np.float32); F=np.ascontiguousarray(F,np.int32); z=np.empty((H,W),np.float32); i=np.empty((H,W),np.int32)
    _l.raster(P.ctypes.data_as(ctypes.c_void_p),F.ctypes.data_as(ctypes.c_void_p),len(F),W,H,z.ctypes.data_as(ctypes.c_void_p),i.ctypes.data_as(ctypes.c_void_p)); return z,i
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
def load(folder,id_,hi=True):
    from PIL import Image
    L=json.load(open(folder+'/list.json'))[id_]; b=open(folder+'/'+L['bin'],'rb').read(); n=int.from_bytes(b[:4],'little'); h=json.loads(b[4:4+n]); B=b[4+n:]; o=[]
    im=[np.asarray(Image.open(folder+'/'+f).convert('RGB')).astype(np.float32)/255 for f in L['hi' if hi else 'lo']]
    for j,s in enumerate(h['sets']):
        a={}
        for nm,dt,k,_,off,ln in s['tab']: v=np.frombuffer(B[off:off+ln],dt); a[nm]=v.reshape(-1,k) if k>1 else v
        o.append(dict(X=a['position'][:,:3].astype(np.float32)*s['ps'],N=a['normal'][:,:3]/127.,uv=a['uv']/65535.,j=a['jx'].astype(int),w=a['jw']/255.,F=a['index'].astype(int).reshape(-1,3),tex=[lin(im[3*j]).astype(np.float32),im[3*j+1]*2-1.0039,im[3*j+2]]))
    return h,o
# ---- quaternions x,y,z,w
def qmul(a,b): ax,ay,az,aw=np.moveaxis(a,-1,0); bx,by,bz,bw=np.moveaxis(b,-1,0); return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1)
def qrot(q,p): v,c=q[...,:3],q[...,3:]; return p+2*np.cross(v,np.cross(v,p)+c*p)
qinv=lambda q:q*np.array([-1,-1,-1,1.])
def qmat(R):
    R=np.asarray(R,float).reshape(3,3); t=np.trace(R)
    if t>0: s=2*np.sqrt(t+1); q=[(R[2,1]-R[1,2])/s,(R[0,2]-R[2,0])/s,(R[1,0]-R[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(R))); j,k=(i+1)%3,(i+2)%3; s=2*np.sqrt(max(1e-12,1+R[i,i]-R[j,j]-R[k,k])); q=[0,0,0,0]; q[i]=s/4; q[j]=(R[j,i]+R[i,j])/s; q[k]=(R[k,i]+R[i,k])/s; q[3]=(R[k,j]-R[j,k])/s
    return np.array(q)
def bones(h):
    P=[];Q=[]
    for k in SLOT: b=k[:-2]+k[-1] if k[:4] in('Arm0','Arm1','Fore','Leg0','Leg1') else k; p,R=h['bind'][b]; P.append(p); Q.append(qmat(R))
    return np.array(P,float),np.array(Q,float)
def world(dq,P,Q):
    """slot positions and turns from the dual quaternions the game sent, for bind P,Q"""
    d=np.asarray(dq,float).reshape(-1,8)[:len(SLOT)]; q,e=d[:,:4],d[:,4:]; t=2*(q[:,3:]*e[:,:3]-e[:,3:]*q[:,:3]+np.cross(q[:,:3],e[:,:3])); return qrot(q,P)+t,qmul(q,Q)
def todq(sp,sq,P,Q):
    q=qmul(sq,qinv(Q)); q=nz(q); t=sp-qrot(q,P); x,y,z=t.T; a,b,c,w=q.T; return np.stack([a,b,c,w,.5*(x*w+y*c-z*b),.5*(y*w+z*a-x*c),.5*(z*w+x*b-y*a),-.5*(x*a+y*b+z*c)],1)
def rebind(dq,h0,h1,fist=None):
    """the same pose for a model whose fingers sit elsewhere: finger joints are walked again from the hand"""
    P0,Q0=bones(h0); P1,Q1=bones(h1); sp,sq=world(dq,P0,Q0); sp,sq=sp.copy(),sq.copy()
    for s in 'RL':
        for f in FING:
            a=IX['Hand'+s]
            for j in('','PIP','DIP'):
                i=IX[f+s+j]; off=qrot(qinv(Q1[a]),P1[i]-P1[a]); sp[i]=sp[a]+qrot(sq[a],off)
                a=i
    if fist: fist(sp,sq,P1,Q1)
    return todq(sp,sq,P1,Q1)
def bend(X,j,w,dq):
    q=dq[j]; s=np.sign((q[...,:4]*q[:,:1,:4]).sum(-1)); s[s==0]=1; b=(q*(w*s)[...,None]).sum(1); l=np.linalg.norm(b[:,:4],axis=1,keepdims=True); b=b/l; r,d=b[:,:4],b[:,4:]; return qrot(r,X)+2*(r[:,3:]*d[:,:3]-d[:,3:]*r[:,:3]+np.cross(r[:,:3],d[:,:3])),r
# ---- light, as in real75.js
PLACE=[([3.0,2.75,2.4],[.50,.60,.78],[.34,.29,.24],[1.5,1.6,1.9]),([3.1,2.7,2.2],[.52,.60,.74],[.36,.30,.24],[1.6,1.6,1.8]),([2.9,2.7,2.5],[.52,.60,.76],[.32,.30,.27],[1.5,1.6,1.9]),([2.8,2.6,2.5],[.55,.58,.68],[.36,.32,.30],[1.4,1.6,2.0]),([2.5,2.35,2.65],[.36,.42,.62],[.26,.22,.29],[1.6,1.7,2.8])]
ANG=[2.2,-2.59,2.5,1.1,2.25]; EXPO=[.84,.92,.86,1.0,1.04]
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); mix=lambda a,b,t:a+(b-a)*t
def smp(im,u):
    H,W=im.shape[:2]; m=np.stack([u[:,0]*W-.5,u[:,1]*H-.5],-1).astype(np.float32); n=len(m); k=int(np.ceil(np.sqrt(n))); pad=k*k-n; m=np.vstack([m,np.zeros((pad,2),np.float32)]).reshape(k,k,2); return cv2.remap(im,m[...,0],m[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape(k*k,-1)[:n]
def mips(im):
    o=[im]
    while o[-1].shape[0]>128: o.append(cv2.resize(o[-1],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
    return o
class Tun: skin=None
def shade(C,m,n,v,P,cam,place=2,tun=None):
    """the fragment shader. tun: a function that may change the terms"""
    s_,k_,g_,r_=[np.array(c) for c in PLACE[place]]; d=ANG[place]; sun=nz(np.array([6.5*np.cos(d),10.94,6.5*np.sin(d)])); y=k_@np.array([.3,.6,.1]); k_=k_*.55+y*.45; cx,cy,cz=cam; key=nz(-.55*cx+.55*cy+.75*cz); rA=nz(.86*cx+.38*cy-.52*cz); rB=nz(-.88*cx+.30*cy-.62*cz)
    ao,ro,b=m.T; metal=ss(.70,.92,b); skin=ss(.12,.42,b)*(1-ss(.56,.72,b)); t=dict(rough=1.,spec2=.22,wrap=(.34,.13,.085),sk_room=.80)
    if tun: C,ro,n,t=tun(C,ro,n,skin,P,t)
    nv=(n*v).sum(1); q=nv<.02; n=np.where(q[:,None],nz(n+v*(.02-nv)[:,None]),n); nv=np.maximum(nv,.02); ro=np.clip(ro,.06,1); f0=np.stack([mix(mix(.040,.030,skin),C[:,i],metal) for i in range(3)],1); dif=C*(1-metal)[:,None]; c=np.zeros_like(C); occ=np.minimum(1,ao*1.05); wr=mix(np.array([.02]*3)[None],np.array(t['wrap'])[None],skin[:,None])
    D=lambda nh,r:(lambda a2:a2/(3.14159*(nh*nh*(a2-1)+1)**2))(r**4)
    Vv=lambda nl,nv_,r:(lambda k:.25/((nl*(1-k)+k)*(nv_*(1-k)+k)))((r+1)**2*.125)
    def lit(L,LC,SH,WX):
        nonlocal c
        nl=n@L; w1=np.clip(nl,0,1); dl=np.clip((nl[:,None]+wr+WX)/(1+wr+WX),0,1); dl=dl*(dl*.35+.65); h=nz(v+L); nh=np.clip((n*h).sum(1),0,1); vh=np.clip((v*h).sum(1),0,1); sp=D(nh,ro)*Vv(w1,nv,ro); sp=np.where(skin>.01,mix(sp,sp*.75+t['spec2']*D(nh,ro*.62)*Vv(w1,nv,ro*.62),skin),sp); F=f0+(1-f0)*((1-vh)**5)[:,None]; c=c+np.where(nl>-.47,1,0)[:,None]*LC*SH[:,None]*(dif*dl*.3183*(1-F)+F*(sp*w1)[:,None])
    lit(sun,s_*1.38,mix(.55,1.,ao),0.); lit(key,np.array([1.22,1.13,1.03]),mix(.35,1.,ao),.12); e1=ss(0,.55,1-nv); rs=1-.42*skin; lit(rA,r_,(1.1+1.5*e1)*rs*mix(.25,1.,ao),0.); lit(rB,r_,(.7+1.2*e1)*rs*mix(.25,1.,ao),0.)
    cl0=(1-metal)*(1-skin)*ss(.52,.72,ro); up=n[:,1]*.5+.5; amb=mix(g_[None],k_[None],up[:,None])*.62; mb=occ[:,None]**mix(np.ones(3)[None],np.array([.72,.95,1.05])[None],skin[:,None]); c+=dif*amb*mb
    r=2*(n*v).sum(1,keepdims=True)*n-v; q=ro[:,None]*np.array([-1,-.0275,-.572,.022])+np.array([1,.0425,1.04,-.04]); a4=np.minimum(q[:,0]**2,2.**(-9.28*nv))*q[:,0]+q[:,1]; ab0,ab1=-1.04*a4+q[:,2],1.04*a4+q[:,3]; so=np.clip((nv+occ)**(2.**(-16*ro-1))-1+occ,0,1)
    w=mix(.12,.75,ro); rm=mix((g_*.62)[None],(k_*.95)[None],ss(-w,w,r[:,1])[:,None]); k=mix(90.,2.4,np.sqrt(ro)); g=mix(3.2,.55,np.sqrt(ro)); E=lambda L,f:np.exp(k*f*((r@L)-1))[:,None]; rm=rm+s_*g[:,None]*.34*E(sun,1)+np.array([1.05,1,.95])*g[:,None]*.85*E(key,.55)+r_*g[:,None]*.42*(E(rA,.5)+E(rB,.5))
    c+=rm*(f0*(ab0*(1-.35*cl0))[:,None]+(ab1*(1-.80*cl0)*mix(1.,.38,ss(.18,.50,ro)))[:,None])*so[:,None]*mix(1.,t['sk_room'],skin)[:,None]
    cloth=(1-metal)*(1-skin)*ss(.62,.85,ro); c+=(cloth*(1-nv)**3*occ)[:,None]*(dif*.75+.0025)*(amb*1.6+r_*.30)
    return c*.74
def grade(c,place=2):
    c=np.maximum(c*EXPO[place],0); L=np.array([.2126,.7152,.0722]); y=c@L; Y=(y*(2.51*y+.03))/(y*(2.43*y+.59)+.14); t=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); h=c*(Y/np.maximum(y,1e-4))[:,None]; c=mix(t,np.minimum(h,1.2),.38); y=c@L; c=mix(y[:,None],c,1.10)*mix(np.array([.98,.995,1.03])[None],np.array([1.03,1.,.96])[None],ss(.02,.5,y)[:,None]); return srgb(np.clip(c,0,1))
def look(sets,dq,M,eye,at,fov,W=600,H=600,place=2,tun=None,bg=(96,88,92),ss2=1,raw=None):
    """sets: list of dict X,uv,j,w,F,tex. M: root matrix (column major, as the game keeps it)"""
    W*=ss2; H*=ss2; M=np.array(M,float).reshape(4,4).T; eye,at=np.array(eye,float),np.array(at,float); z=nz(eye-at); x=nz(np.cross([0,1.,0],z)); y=np.cross(z,x); f=H/2/np.tan(np.radians(fov)/2); im=np.empty((H,W,3)); im[:]=np.array(bg)/255.; zb=np.full((H,W),-1e30,np.float32)
    for s in sets:
        if 'mip' not in s: s['mip']=[mips(t) for t in s['tex']]
        X,q=bend(s['X'],s['j'],s['w'],dq) if dq is not None else (s['X'],np.tile([0,0,0,1.],(len(s['X']),1))); R=M[:3,:3]; X=X@R.T+M[:3,3]; Rn=R/np.linalg.norm(R[:,0]); ax,ay=qrot(q,np.array([[1.,0,0]]))@Rn.T,qrot(q,np.array([[0,1.,0]]))@Rn.T
        E=(X-eye); d=-(E@z); P=np.column_stack([W/2+f*(E@x)/np.maximum(d,1e-3),H/2-f*(E@y)/np.maximum(d,1e-3),1/np.maximum(d,1e-3)]); F=s['F'][(d[s['F']]>.02).all(1)]; zz,ii=raster(P,F,W,H); k=(ii>=0)&(zz>zb); 
        if not k.any(): continue
        zb[k]=zz[k]; yy,xx=np.where(k); g=F[ii[k]]; A,B,C=[P[g[:,i]] for i in range(3)]; ar=(B[:,0]-A[:,0])*(C[:,1]-A[:,1])-(B[:,1]-A[:,1])*(C[:,0]-A[:,0]); px,py=xx+.5,yy+.5; w1=((px-A[:,0])*(C[:,1]-A[:,1])-(py-A[:,1])*(C[:,0]-A[:,0]))/ar; w2=((B[:,0]-A[:,0])*(py-A[:,1])-(B[:,1]-A[:,1])*(px-A[:,0]))/ar; b=np.stack([(1-w1-w2)*A[:,2],w1*B[:,2],w2*C[:,2]],1); b/=b.sum(1,keepdims=True); I=lambda V:V[g[:,0]]*b[:,:1]+V[g[:,1]]*b[:,1:2]+V[g[:,2]]*b[:,2:]
        uv=I(s['uv']); T=s['tex'][0].shape[0]; e=np.linalg.norm(np.cross(s['uv'][g[:,1]]-s['uv'][g[:,0]],s['uv'][g[:,2]]-s['uv'][g[:,0]]),axis=-1) if s['uv'].shape[1]==3 else np.abs((s['uv'][g[:,1],0]-s['uv'][g[:,0],0])*(s['uv'][g[:,2],1]-s['uv'][g[:,0],1])-(s['uv'][g[:,1],1]-s['uv'][g[:,0],1])*(s['uv'][g[:,2],0]-s['uv'][g[:,0],0])); lv=np.clip(.5*np.log2(np.maximum(1e-9,np.median(e)*T*T/np.maximum(1e-9,np.median(np.abs(ar))))),0,5); l=int(round(lv)); tx=[smp(m[min(l,len(m)-1)],uv) for m in s['mip']]
        X0=nz(I(ax)); Y0=I(ay); Y0=nz(Y0-X0*(X0*Y0).sum(1,keepdims=True)); Z0=np.cross(X0,Y0); nt=tx[1]; n=nz(X0*nt[:,:1]+Y0*nt[:,1:2]+Z0*nt[:,2:]); Pw=I(X); v=nz(eye-Pw); O=I(s['X'])
        c=shade(tx[0],tx[2],n,v,O,(x,y,z),place,tun); im[yy,xx]=grade(c,place) if raw is None else c
    im=(np.clip(im,0,1)*255).round().astype(np.uint8)[...,::-1]
    return im if ss2==1 else cv2.resize(im,(W//ss2,H//ss2),interpolation=cv2.INTER_AREA)
POSE={}
def pose(name,label):
    if not POSE:
        for f in('poseA','poseB'):
            for k,v in json.load(open(f'/home/claude/n4/{f}.json')).items(): POSE.setdefault(k,v)
    return POSE[f'{name}|{label}']
def slotcam(dq,h,M,slot,yaw=30,dist=.55,up=.12,side=1):
    P,Q=bones(h); sp,_=world(dq,P,Q); M=np.array(M,float).reshape(4,4).T; c=M[:3,:3]@sp[IX[slot]]+M[:3,3]; a=np.radians(yaw); return c+np.array([side*np.sin(a)*dist,up*dist,np.cos(a)*dist]),c
if __name__=='__main__':
    import time
    h,o=load('/home/claude/w88','jory'); p=pose('jory','body 0'); t=time.time(); dq=np.array(p['dq']).reshape(-1,8); s=p['s']; a=look(o,dq,p['m'],s['p'],s['l'],s['f'],480,600); e,c=slotcam(dq,h,p['m'],'HandR'); b=look(o,dq,p['m'],e,c,32,600,600); print(round(time.time()-t,1),'s'); cv2.imwrite('/tmp/m90/prev.jpg',np.hstack([a,b]))
