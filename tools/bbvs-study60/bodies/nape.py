# nape.py ids : sews the neck to the skull. the top of the neck turns with the head, ends just inside the skull, and fills the hollow under the back of the head
import sys,os; sys.path.insert(0,'/home/claude/w73/neck'); sys.path.insert(0,'/home/claude/w73/bake')
from nio import *
from base import nrm
W='/home/claude/w73/'; NECK,HEAD=4,5; NA=144
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def skull(id,HJ):
    import json; from make import Old
    o=Old(id); z=np.load(W+f'heads/{id}.npz'); P=z['p1'].astype(float)-o.J['Head']+HJ; k=z['k1']; q=(k[:,0]==1)&(k[:,1]==1)&(k[:,2]==1)&(k[:,3]==1); F=z['i1'].reshape(-1,3).astype(int); F=F[q[F].all(1)]; H=z['p0'].astype(float)-o.J['Head']+HJ; kh=z['k0'][:,0]==5; G=z['i0'].reshape(-1,3).astype(int); G=G[kh[G].all(1)]; return P,F,bool(o.prof['female']),H,G
def polar(P,F,ax,ys):
    """outermost radius of the skull by height and direction"""
    # dense points on every triangle
    T=P[F]; n=9; u,v=np.meshgrid(np.arange(n+1)/n,np.arange(n+1)/n); m=(u+v)<=1.0001; u,v=u[m],v[m]; X=(T[:,None,0]*(1-u-v)[None,:,None]+T[:,None,1]*u[None,:,None]+T[:,None,2]*v[None,:,None]).reshape(-1,3); x=X[:,0]; zz=X[:,2]-ax(X[:,1]); a=np.arctan2(x,zz); r=np.hypot(x,zz)
    i=np.round((X[:,1]-ys[0])/(ys[1]-ys[0])).astype(int); j=np.round((a+np.pi)/(2*np.pi)*NA).astype(int)%NA; g=(i>=0)&(i<len(ys)); R=np.zeros((len(ys),NA)); np.maximum.at(R,(i[g],j[g]),r[g])
    from scipy.ndimage import maximum_filter,gaussian_filter
    M=R>0
    for _ in range(3): R=np.where(R<=0,maximum_filter(R,(1,3),mode=('nearest','wrap')),R)
    return R,M
def bil(R,ys,y,a):
    i=np.clip((y-ys[0])/(ys[1]-ys[0]),0,len(ys)-1.001); j=((a+np.pi)/(2*np.pi)*NA)%NA; i0=i.astype(int); j0=np.floor(j).astype(int); fi,fj=i-i0,j-j0; g=lambda I,J:R[I,J%NA]; return (g(i0,j0)*(1-fj)+g(i0,j0+1)*fj)*(1-fi)+(g(i0+1,j0)*(1-fj)+g(i0+1,j0+1)*fj)*fi
def nape(id,src=None,dst=None):
    mg,h,a=load(src or W+f'bin/{id}.b73')
    if h.get('nape'): return None
    P=a['position'][:,:3]/12000.; info=a['info73']; code=info[:,2].astype(int)-4; HJ,NJ=np.array(h['bind']['Head'][0]),np.array(h['bind']['Neck'][0]); F=a['index'].reshape(-1,3).astype(int)
    ax=lambda y:np.interp(y,[NJ[1],HJ[1]],[NJ[2],HJ[2]]); Q=np.where((info[:,0]==1)&(np.abs(code)==3)&(P[:,1]>1.585)&(np.abs(P[:,0])<.155))[0]; X=P[Q]; A=np.arctan2(X[:,0],X[:,2]-ax(X[:,1])); R0=np.hypot(X[:,0],X[:,2]-ax(X[:,1])); ab=np.abs(A)
    SP,SF,fem,HP,HF=skull(id,HJ); ys=np.arange(1.60,1.90,.004); Rh,M=polar(SP,SF,ax,ys)
    if len(HF): R9,M9=polar(HP,HF,ax,ys); Rh=np.where((R9>Rh)&(R9<Rh+.018)&(Rh>0),R9-.0015,Rh)   # short hair lies over the neck, never under it
    # fill under the back of the skull: a line that leaves the skull at a set lean
    lean=1.05 if fem else .80; fill=np.zeros_like(Rh)
    for i in range(len(ys)):
        d=ys[i:]-ys[i]; q=(ys[i:]<1.845); fill[i]=(np.where(Rh[i:]>0,Rh[i:]-.0015,0)-lean*d[:,None])[q].max(0) if q.any() else 0
    from scipy.ndimage import gaussian_filter
    fill=gaussian_filter(fill,(1.2,2.0),mode=('nearest','wrap')); back=sm(1.45,2.25,ab)   # nape and the sides behind the ear only: the jaw keeps its own edge
    rf=bil(fill,ys,X[:,1],A)*back; d=rf-R0; R1=R0+np.where(d>-.012,(d+.012)**2/.048*(d<.012)+d*(d>=.012),0)*sm(1.60,1.66,X[:,1])*(back>0)
    # where the skull is wider than the neck, the neck stays under it
    rh=bil(Rh,ys,X[:,1],A); lim=rh-.0030; inside=rh>.02
    # the height of the seam in every direction: the lowest place where the neck goes under the skull
    seam=np.full(NA,1.80); j=((A+np.pi)/(2*np.pi)*NA).round().astype(int)%NA; hid=inside&(R1>=0)&(lim>R1-.0005)&(X[:,1]>1.62)
    # neck radius profile by direction, then compare with the skull
    prof=np.zeros_like(Rh); cnt=np.zeros_like(Rh); i=np.clip(np.round((X[:,1]-ys[0])/.004).astype(int),0,len(ys)-1)
    for dj in(-1,0,1): np.add.at(prof,(i,(j+dj)%NA),R1); np.add.at(cnt,(i,(j+dj)%NA),1)
    prof=np.where(cnt>0,prof/np.maximum(cnt,1),0)
    for c in range(NA):
        g=cnt[:,c]>0
        if g.sum()<2: continue
        pr=np.interp(ys,ys[g],prof[g,c]); ok=(Rh[:,c]+.0055>=pr)&(ys>1.63)&(Rh[:,c]>0); 
        if ok.any(): seam[c]=ys[np.argmax(ok)]
    from scipy.ndimage import median_filter
    seam=gaussian_filter(median_filter(seam,7,mode='wrap'),2.0,mode='wrap'); ysm=np.interp((A+np.pi)/(2*np.pi)*NA,np.arange(-1,NA+2),np.r_[seam[-1],seam,seam[:2]]); y=X[:,1]
    clamp=sm(ysm-.012,ysm+.009,y); R2=np.where(inside,np.minimum(R1,np.where(clamp>0,lim*clamp+(1-clamp)*np.maximum(R1,lim),R1)),R1)
    dy=0*y; V=X.copy(); s_=R2/np.maximum(R0,1e-6); V[:,0]=X[:,0]*s_; V[:,2]=ax(X[:,1])+(X[:,2]-ax(X[:,1]))*s_
    t=sm(ysm-.055,ysm-.006,y); 
    # weights: rigid with the head at the seam
    I,WW=a['skinIndex'],a['skinWeight'].astype(float)/255; full=np.zeros((len(Q),256)); 
    for c in range(4): np.add.at(full,(np.arange(len(Q)),I[Q,c]),WW[Q,c])
    wh=np.maximum(full[:,HEAD],t); rest=full.copy(); rest[:,HEAD]=0; rs=rest.sum(1); rest*=((1-wh)/np.maximum(rs,1e-9))[:,None]; rest[:,HEAD]=wh; ix=np.argsort(-rest,1)[:,:4]; ww=np.take_along_axis(rest,ix,1); ww/=ww.sum(1,keepdims=True); wq=np.round(ww*255).astype(int); wq[:,0]+=255-wq.sum(1); I[Q]=ix.astype(np.uint8); a['skinWeight'][Q]=wq.astype(np.uint8)
    # corrections per pose fade out toward the seam
    MM=h['m']; 
    for k in range(6):
        m=a[f'morph{k}'].reshape(MM,2,4).astype(float); q=Q<MM; e=(1-t[q])[:,None]; w=m[Q[q]]; w[:,0,:3]*=np.sqrt(e); w[:,1,:3]*=e; w[:,:,3]*=e; m[Q[q]]=w; a[f'morph{k}']=np.clip(np.round(m),-127,127).astype(np.int8).reshape(-1,4)
    P2=P.copy(); P2[Q]=V; a['position'][Q,:3]=np.clip(np.round(V*12000),-32767,32767).astype(np.int16)
    from garment import vnorm,nearest
    wd,inv=np.unique(np.round(P2*12000).astype(np.int64),axis=0,return_inverse=True); inv=inv.ravel(); N=vnorm(wd/12000.,inv[F])[inv]; SN=vnorm(SP,SF); tr,ba,ds=nearest(SP,SF,V,maxd=.05); f=SF[np.maximum(tr,0)]; hn=nrm(np.einsum('vk,vkj->vj',ba,SN[f])); old=nrm(a['normal'][Q,:3].astype(float)); mv=sm(.0005,.004,np.abs(R2-R0)); n=nrm(old*(1-mv)[:,None]+N[Q]*mv[:,None]); th=sm(ysm-.030,ysm+.004,y)*(tr>=0); n=nrm(n*(1-th)[:,None]+hn*th[:,None]); a['normal'][Q,:3]=np.clip(np.round(n*127),-127,127).astype(np.int8)
    # no dark ring at the seam
    ao=a['tint73'][Q,3].astype(float); a['tint73'][Q,3]=np.clip(ao+(235-ao)*np.maximum(th,t*.6)*(ao<235),0,255).astype(np.uint8)
    cr=a['normal'][Q,3].astype(float); a['normal'][Q,3]=np.round(cr*(1-t)).astype(np.int8)
    h['nape']=1; save(dst or W+f'bin/{id}.b73',mg,h,a); return dict(seam=(round(float(seam.min()),3),round(float(seam[NA//2]),3),round(float(seam[0]),3)),moved=round(float(np.abs(R2-R0).max()*1000),1),n=len(Q))
if __name__=='__main__':
    os.makedirs(W+'binraw',exist_ok=True); import shutil
    for id in sys.argv[1:]:
        p=W+f'bin/{id}.b73'; mg,h,a=load(p)
        if not h.get('nape'): shutil.copy(p,W+f'binraw/{id}.b73')
        print(id,nape(id,W+f'binraw/{id}.b73',p),flush=True)
