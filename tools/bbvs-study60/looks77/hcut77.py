# head pictures -> cut-out views, face points, flat colours, all in the form the head steps read
import sys; sys.path[:0]=['/home/claude/n3/m4']
import cfg77
from cfg77 import *
from cut77 import *
from views77 import split
import face2d,cv2
def cut(h,sheet,ids,order=('front','left'),pad=1.10,keys=None):
    im=cv2.imread(sheet); I=cv2.imread(ids); a,M,I2,l,box=split(im,I,len(order)); c=classes(I2,M,keys); y0=min(b[2] for b in box); y1=max(b[2]+b[4] for b in box); S=int(max(y1-y0,max(b[3] for b in box))*pad); top=y0-int((S-(y1-y0))*.45); out={}
    for b,name in zip(box,order):
        i,x,y,w,hh=b; m=cv2.dilate((l==i).astype(np.uint8),np.ones((5,5),np.uint8)); T=np.float32([[1,0,S/2-(x+w/2)],[0,1,-top]]); g=lambda A,q=cv2.INTER_CUBIC:cv2.warpAffine(A,T,(S,S),flags=q,borderValue=0); al=np.clip(g((a*m).astype(np.float32),cv2.INTER_LINEAR),0,1); rgb=g(im.astype(np.float32)).clip(0,255); ci=cv2.warpAffine((c+1).astype(np.float32),T,(S,S),flags=cv2.INTER_NEAREST).astype(int)-1; ci[al<.5]=-1; out[name]=(np.dstack([rgb,al*255]).astype(np.uint8),ci)
    if 'right' not in out: A,ci=out['left']; out['right']=(A[:,::-1].copy(),ci[:,::-1].copy())
    for v,(A,ci) in out.items(): cv2.imwrite(f'{RF}{h}_{v}.png',A); cv2.imwrite(f'{RF}{h}I_{v}.png',paintid(ci,KEY))
    print(h,'square',S,{v:(int((c_>=0).sum()),np.bincount(c_[c_>=0],minlength=8).tolist()) for v,(A,c_) in out.items()}); return out,S
def points(h,cx=.5,cy=.45,size=.6):
    im=cv2.imread(f'{RF}{h}_front.png',-1); S=im.shape[0]; q,f=face2d.points(im,cx*S,cy*S,size*S); np.save(f'{O}{h}_lm.npy',q); print(h,'face points, sure',np.round(f,2)); return q
