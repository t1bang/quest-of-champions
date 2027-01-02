# warp.py : the drawing's near half of the face laid onto the head's own texture map, feature on feature, and mirrored to the other half
import numpy as np,pickle,cv2,sys; from PIL import Image; from scipy.interpolate import RBFInterpolator
PO=pickle.load(open('/home/claude/fm/portraits.pkl','rb')); L2=pickle.load(open('/home/claude/fm/lm2.pkl','rb')); BOX=pickle.load(open('/home/claude/fm/up/box.pkl','rb')); USE_OLD={'malachi','uncridikolous','tevin','klazik','ember'}
UV={s:np.load(f'/home/claude/fm/uv_{s}.npz')['U'][:468] for s in('male','female')}
R=(.325,.735,.345,.655); S=3072      # window of the map that holds the face, and its scale
def pts(n): p=PO[n][0] if n in USE_OLD else L2[n][0]; return np.asarray(p)[:468,:2]
def mirror_index():
    """which point is the twin of which on the other half"""
    U=UV['male'].copy(); m=U*[1,-1]; v0=np.nanmedian(U[[1,4,5,195,197,6,168,8,9,151,10,0,17,152],1]); from scipy.spatial import cKDTree
    ok=np.isfinite(U[:,0]); t=cKDTree(U[ok]); ix=np.where(ok)[0]; tw=np.full(468,-1); d,i=t.query(np.c_[U[ok][:,0],2*v0-U[ok][:,1]]); tw[ix]=ix[i]; return v0,tw,d
V0,TW,_=mirror_index()
def warp(n,sex,smooth=.0,both=False,soft=.0055):
    """colour picture of the face in the map (upright: forehead left, chin right, as the map has it), and where it holds"""
    im=np.asarray(Image.open(f'/home/claude/fm/up/{n}.png').convert('RGB')).astype(np.float32)/255; b=BOX[n]; p=(pts(n)-np.array(b[:2]))*4; U=UV[sex]; ok=np.isfinite(U[:,0]); w=lambda a,b_:abs(p[a,0]-p[b_,0]); near_r=w(234,1)>w(454,1); side=U[:,1]-V0; sgn=np.sign(np.nanmean(side[[234,93,132,50]])); near=side*sgn*(1 if near_r else -1)   # >0 on the half we see well
    use=ok&(near>-.012); y,x=np.mgrid[int(R[2]*S):int(R[3]*S),int(R[0]*S):int(R[1]*S)]; u=(x+.5)/S; v=(y+.5)/S; dv=(v-V0)*sgn*(1 if near_r else -1); vv=V0+np.sqrt(dv*dv+soft*soft)*sgn*(1 if near_r else -1) if not both else v
    step=4; uu,vc=u[::step,::step],vv[::step,::step]; f=RBFInterpolator(U[use]*S,p[use],kernel='thin_plate_spline',smoothing=smooth,neighbors=60); q=f(np.c_[uu.ravel(),vc.ravel()]*S).reshape(*uu.shape,2).astype(np.float32); q=cv2.resize(q,(x.shape[1],x.shape[0]),interpolation=cv2.INTER_LINEAR)
    out=cv2.remap(im,q[...,0],q[...,1],cv2.INTER_AREA if 0 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); return np.clip(out,0,1),q,near_r,p
if __name__=='__main__':
    import sys; sys.path[:0]=['/home/claude/x100/py']; from cast100 import CAST
    L=[]
    for n in sys.argv[2:]:
        o,q,nr,p=warp(n,'female' if CAST[n]['make']['sex']=='female' else 'male'); o=np.rot90(o,-1); im=Image.fromarray((o*255).astype(np.uint8)); im=im.resize((int(im.width*.55),int(im.height*.55)),Image.LANCZOS); L.append(im); print(n,im.size,'near right' if nr else 'near left')
    W=sum(i.width for i in L[:4]); T=Image.new('RGB',(W,L[0].height*((len(L)+3)//4)))
    for i,im in enumerate(L): T.paste(im,(i%4*L[0].width,i//4*L[0].height))
    T.save(sys.argv[1],quality=90); print(T.size)
