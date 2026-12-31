# hb77.py : bare head of one of the new four: frame -> face mesh. hb77.py frame|mesh kirh
import sys; sys.path[:0]=['/home/claude/n3/m4']
from cfg77 import *
import cv2,time,numpy as np
import head75,t_head77 as t_head,hprep,ann75,trimesh,face2d
from head75 import *
import hconf
H=hconf.H
def sidepx(h,p):
    """a point in the side picture (he or she looks left) -> the common frame, looking right"""
    r=np.array(H[h]['rows'],float)
    if h in NEWH: return (float(p[0]),float(np.interp(p[1],r[:,0],r[:,1])))
    return (1056-1-112-p[0],float(np.interp(p[1]+48,r[:,0],r[:,1])))
for h,c in H.items():
    head75.CH[h]=t_head.CH[h]=dict(ph=c['ph'],yaw=c['yaw'],hat=c.get('hat'),side={i:sidepx(h,p) for i,p in c.get('side',{}).items()},**{q:c[q] for q in('lid','eyeback','eyebig','sidegain','skiphair','eyefirm','dome') if q in c}); head75.EARBOX[h]=c['ear']; t_head.CUT[h]=c['cut']; t_head.RIMR[h]=c['rimr']; t_head.RIMB[h]=c['rimb']; hprep.VM[h]={'left':c['rows'],'right':c['rows']}
_old=t_head.skip
def skip(k,v,c):
    """hair that is only tied up for the picture is no part of the skull"""
    m=np.zeros_like(c,bool)
    if k not in H: return _old(k,v,c)
    S=c.shape[0]
    for x0,y0,x1,y1 in H[k].get('skip',{}).get(v,[]): m[y0:y1,x0:x1]=True
    if v=='right' and 'left' in H[k].get('skip',{}):
        for x0,y0,x1,y1 in H[k]['skip']['left']: m[y0:y1,S-x1:S-x0]=True
    if H[k].get('skiphair'):      # a big head of hair is no part of the skull either
        q=cv2.morphologyEx((c==5).astype(np.uint8),cv2.MORPH_OPEN,np.ones((7,7),np.uint8)); n,l,s,_=cv2.connectedComponentsWithStats(q); m|=cv2.dilate((l==1+s[1:,4].argmax()).astype(np.uint8),np.ones((9,9),np.uint8))>0
    b=longbeard(k,v,c)
    if b is not None: m|=b
    return m&(c>=0)
def longbeard(k,v,c):
    """a beard that hangs below the chin is its own piece later: the head under it is not where its outline is"""
    q=H.get(k,{}).get('skipbeard') if k in H else None
    if not q or v=='back': return None
    S=c.shape[0]; r=np.arange(S)[:,None]; x=np.arange(S)[None]
    return (c==5)&((r>q['front'][0])&(np.abs(x-S/2)<q['front'][1]) if v=='front' else (r>q['side'])&((x if v=='left' else S-1-x)>q.get('from',560)))
t_head.longbeard=longbeard
t_head.skip=skip
def frame(h):
    im=cv2.imread(f'{RF}{h}_front.png',-1); S=im.shape[0]; q,f=face2d.points(im,H[h].get('at',(.5,.48))[0]*S,H[h].get('at',(.5,.48))[1]*S,.62*S); np.save(f'{O}{h}_lm.npy',q); print(h,'face points sure',np.round(f,2),'eyes',q[[33,263],1].mean().round(),'nose base',q[2,1].round(),'mouth',q[[13,14],1].mean().round(),'chin',q[152,1].round()); hprep.run(h)
def mesh(h,log=True):
    m=ann75.model(); t0=time.time(); X,F,tabs,Vw,s,info,a=t_head.build(h,m,log=log); X=calmneck(h,X,F,tabs) if h in NEWH else X; print(h,len(X),len(F),round(time.time()-t0,1),'s'); np.savez(O+h+'_h1.npz',X=X,F=F,V0=tabs[1],cav=tabs[2][:,0],body=tabs[3][:,0],tube=tabs[4][:,0],acts=tabs[5].astype(np.float32),s=s,u=a['u'],Y=a['Y'],V=a['V'],F0=a['F'],eye0=info[0],eye1=info[1],mouth=info[2],mp=a['mp'],eyeC=np.array([b[0] for b in a['balls']]),eyeR=np.array([b[1] for b in a['balls']])); import shutil; shutil.copy(O+h+'_h1.npz',O+h+'_h0.npz'); view(h)
def calmneck(h,X,F,tabs,it=60):
    """the throat below the jaw without creases where two pictures meet; the ring at the bottom stays"""
    import scipy.sparse as sp
    lm=np.load(O+h+'w_lm.npy'); yc=(1056-lm[152,1])/U; n=len(X); _,wi=np.unique(np.round(X,6),axis=0,return_inverse=True); wi=wi.ravel(); E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); E=wi[E]; m=wi.max()+1; A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(m,m)).tocsr(); A.data[:]=1; A=sp.diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A; Y=np.zeros((m,3)); Y[wi]=X; back=np.clip((.12-Y[:,2])/.25,0,1); w=np.clip((yc-.035+.03*back-Y[:,1])/.05,0,1); lo=Y[:,1]<Y[:,1].min()+.012; w[lo]=0; cv=np.zeros(m); cv[wi]=tabs[2][:,0]; w[cv>.5]=0; w=w[:,None]; Z=Y.copy()
    for i in range(it): Z=Z+w*(.6 if i%2==0 else -.61)*(A@Z-Z)
    for i in range(10): Z=Z+w*.35*(A@Z-Z)
    print('  throat calmed: corners',int((w>.5).sum()),'moved by up to',round(float(np.linalg.norm(Z-Y,axis=1).max()),4)); return Z[wi]
def view(h):
    import face; from t_head77 import ball
    d=np.load(O+h+'_h1.npz'); X,F=d['X'],d['F']; col=np.tile([200.,205,210],(len(X),1)); lm=np.load(O+h+'w_lm.npy'); S=json.load(open(f'{O}{h}w.json'))['S']; cy=(S-(lm[10,1]*.35+lm[152,1]*.65))/U; hh=(lm[152,1]-lm[10,1])/U*1.9
    for C,r in zip(d['eyeC'],d['eyeR']): x,g=ball(C,r); F=np.vstack([F,g+len(X)]); X=np.vstack([X,x]); col=np.vstack([col,np.tile([235.,235,235],(len(x),1))])
    head75.turncam(0); o=[face.close(X,F,y,0,(0,cy,hh),620,col=col) for y in(0,-40,-90)]; f=cv2.imread(f'{RF}{h}w_front.png',-1); a=f[...,3:]/255.; f=(f[...,:3]*a+90*(1-a)).astype(np.uint8); k=620/(hh*U); y0=int(S-cy*U-hh*U/2); q=cv2.copyMakeBorder(f,400,400,400,400,cv2.BORDER_CONSTANT,value=(90,90,90)); c=q[y0+400:y0+400+int(hh*U),S//2+400-int(hh*U/2):S//2+400+int(hh*U/2)]; o.insert(0,cv2.resize(c,(620,620),interpolation=cv2.INTER_AREA)); cv2.imwrite(f'/tmp/m76/hm_{h}.jpg',np.hstack(o))
if __name__=='__main__':
    for h in sys.argv[2:]: dict(frame=frame,mesh=mesh,view=view)[sys.argv[1]](h)
