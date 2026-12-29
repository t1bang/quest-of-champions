# dr77.py cut|flat kirh : the pictures with hair, hat or beard, brought into the bare head's frame
import sys; sys.path[:0]=['/home/claude/n3/m4','/home/claude/n2/look','/home/claude/n2/py']
from shell77 import *
import cut77,face2d,hrun77,hconf
from cut77 import matte,classes,paintid,flat
G='/home/claude/n2/pic/'
def cut(h,tag='g'):
    c=hconf.G[h]; q=hrun77.WHOH[h]; im=cv2.imread(f'{G}{q}_g1.png'); I=cv2.imread(f'{G}{q}_g1id.png'); a,M,I2,d=matte(im,I,3); cl=classes(I2,M); H,W=im.shape[:2]; V={}
    for v,(x0,x1) in c['x'].items():
        A=np.dstack([im,(a*255).astype(np.uint8)])[:,x0:x1].copy(); C=cl[:,x0:x1].copy()
        if v=='right': A,C=A[:,::-1].copy(),C[:,::-1].copy(); v='left'
        V[v]=(A,C)
    cx,cy,sz=c['face']; q_,f=face2d.points(V['front'][0],cx,cy,sz); np.save(f'{O}{h}{tag}_lm.npy',q_); print(h,'dressed face sure',np.round(f,1),'eyes',q_[[33,263],1].mean().round(),'mouth',q_[[13,14],1].mean().round(),'chin',q_[152,1].round()); lb=np.load(O+h+'w_lm.npy'); rb=[lb[[33,263],1].mean(),lb[2,1],lb[[13,14],1].mean(),lb[152,1]]; S=json.load(open(f'{O}{h}w.json'))['S']; W1=c['x'].get('right',c['x'].get('left')); W1=W1[1]-W1[0]; fx=(lambda x:W1-1-x) if 'right' in c['x'] else (lambda x:x)
    L=cv2.imread(f'{RF}{h}w_left.png',-1)[...,3]>128; r=int(lb[1,1]); nb=max(np.where(L[i])[0].max() for i in range(r-14,r+15)); out=dress(h,tag,V,dict(left=list(zip(c['side'],rb)),nose=(fx(c['nose']),nb)),**c.get('dress',{})); r=[]
    for v in('front','left','back'): A=out[v][0]; k=A[...,3:]/255.; q2=(A[...,:3]*k+90*(1-k)).astype(np.uint8); b=cv2.imread(f'{RF}{h}w_{v}.png',-1); s2,by=out[v][0].shape[0],json.load(open(f'{O}{h}{tag}.json'))['by']; e=np.zeros((s2,s2),np.uint8); y0=by-S; x0=(s2-S)//2; e[y0:y0+S,x0:x0+S]=cv2.morphologyEx((b[...,3]>128).astype(np.uint8),cv2.MORPH_GRADIENT,np.ones((5,5),np.uint8)); q2[e>0]=(0,255,0); r.append(cv2.resize(q2,(640,640),interpolation=cv2.INTER_AREA))
    cv2.imwrite(f'/tmp/m76/dr_{h}.jpg',np.hstack(r)); json.dump([dict(im=f'{RF}{h}{tag}_{v}.png',out=f'{RF}{h}{tag}N_{v}.png',whole=False,parts=[c.get('part',[.12,.04,.88,.66])]) for v in('front','left','back') if v in out],open(f'{G}n_{h}{tag}.json','w'))
def finish(h,tag='g'):
    b=cv2.imread(f'{RF}{h}{tag}N_left.png',-1)[:,::-1].copy(); b[...,2]=255-b[...,2]; cv2.imwrite(f'{RF}{h}{tag}N_right.png',b)
    for v in VIEW:
        A=cv2.imread(f'{RF}{h}{tag}_{v}.png',-1); N=cv2.imread(f'{RF}{h}{tag}N_{v}.png',-1); I=cv2.imread(f'{RF}{h}{tag}I_{v}.png',-1); c=((I[...,2::-1].astype(int)[:,:,None]-cut77.KEY.astype(int)[None,None])**2).sum(3).argmin(2); c[I[...,3]<128]=-1; n=N[...,2::-1].astype(np.float32)/127.5-1; n/=np.maximum(1e-3,np.linalg.norm(n,axis=2,keepdims=True)); o,_,q=flat(A[...,:3],n,c,(A[...,3]>128).astype(np.uint8),shine=(0,)); o=hrun77.even(o,c,cls=5,k=.60,sig=40,keep=.9); cv2.imwrite(f'{RF}{h}{tag}A_{v}.png',np.dstack([o,A[...,3]]))
    print(h,'hair pictures ready')
if __name__=='__main__':
    for h in sys.argv[2:]: dict(cut=cut,finish=finish)[sys.argv[1]](h)
