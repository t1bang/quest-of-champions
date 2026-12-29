# body views, each its own picture -> squares in one frame, surface maps, flat colours. bcut77.py cut|surf|flat|look kir ...
import sys; sys.path[:0]=['/home/claude/n3/m4','/home/claude/n2/look','/home/claude/n2/py']
from cfg77 import *
import cv2,json,subprocess
from cut77 import *
from views77 import split,rowmap
import hrun77,bconf
SD={'kir':'right','tib':'right','gpb':'left','jbb':'right'}      # the side picture looks to the left -> we see the left side, 'right' in the old naming
def cut(k,S=1216):
    q=WHO[k]; out={}; C0=bconf.B.get(k,{}); rows=C0.get('rows'); base=S-46
    for n,v in(('f','front'),('s',SD[k]),('b','back')):
        im=cv2.imread(f'{P}{q}_v{n}.png'); I=cv2.imread(f'{P}{q}_v{n}id.png'); a,M,I2,l,box=split(im,I,1); c=classes(I2,M,C0.get('keys')); H,W=im.shape[:2]; w_=np.zeros((H,W),np.uint8); [cv2.fillPoly(w_,[np.array(p,np.int32)],1) for p in C0.get('wipe',{}).get(v,[])]; a=np.where(w_>0,0,a); c=np.where(w_>0,-1,c)
        for x0,y0,x1,y1,f,t in C0.get('swap',{}).get(v,[]): z=c[y0:y1,x0:x1]; z[(z>=0) if f=='*' else (z==f)]=t
        for pts,f,t in C0.get('poly',{}).get(v,[]): w2=np.zeros((H,W),np.uint8); cv2.fillPoly(w2,[np.array(pts,np.int32)],1); q2=(w2>0)&((c>=0) if f=='*' else (c==f)); c[q2]=t
        i,x,y,w,h=box[0]; sole=np.where((c>=0).any(1))[0].max(); src=rows[v] if rows else [y,sole]; dst=[base-((rows['front'][-1] if rows else sole)-r) for r in(rows['front'] if rows else [y,sole])]; my=rowmap(src,dst,S,None).astype(np.float32); m=cv2.dilate((l==i).astype(np.uint8),np.ones((5,5),np.uint8)); cx=C0.get('mid',{}).get(v,x+w/2); mx=(np.arange(S)-S/2+cx).astype(np.float32); X_,Y_=np.meshgrid(mx,my); g=lambda A,q_=cv2.INTER_CUBIC:cv2.remap(A,X_,Y_,q_,borderMode=cv2.BORDER_CONSTANT,borderValue=0); al=np.clip(g((a*m).astype(np.float32),cv2.INTER_LINEAR),0,1); rgb=g(im.astype(np.float32)).clip(0,255); ci=g((c+1).astype(np.float32),cv2.INTER_NEAREST).astype(int)-1; ci[al<.5]=-1; out[v]=(np.dstack([rgb,al*255]).astype(np.uint8),ci)
    s=SD[k]; o='left' if s=='right' else 'right'; A,ci=out[s]; out[o]=(A[:,::-1].copy(),ci[:,::-1].copy())
    for v,(A,ci) in out.items(): cv2.imwrite(f'{RF}{k}_{v}.png',A); cv2.imwrite(f'{RF}{k}I_{v}.png',paintid(ci))
    print(k,{v:np.bincount(c[c>=0],minlength=8).tolist() for v,(A,c) in out.items()})
def surf(k):
    s=SD[k]; o='left' if s=='right' else 'right'; json.dump([dict(im=f'{RF}{k}_{v}.png',out=f'{RF}{k}N_{v}.png',whole=False,parts=[[0.0,0.0,1.,.56],[0.0,.44,1.,1.]] if v!=s else [[.18,0.0,.82,.56],[.18,.44,.82,1.]]) for v in('front',s,'back')],open(f'{P}n_{k}.json','w')); subprocess.run([sys.executable,'/home/claude/n2/py/nrmset.py',f'{P}n_{k}.json'],check=True); b=cv2.imread(f'{RF}{k}N_{s}.png',-1)[:,::-1].copy(); b[...,2]=255-b[...,2]; cv2.imwrite(f'{RF}{k}N_{o}.png',b)
def resurf(k,S=1216):
    """the surface maps were drawn on the first cut: move their rows to the new cut instead of drawing them again"""
    q=WHO[k]; rows=bconf.B[k]['rows']; base=S-46; s=SD[k]; o='left' if s=='right' else 'right'
    for n,v in(('f','front'),('s',s),('b','back')):
        im=cv2.imread(f'{P}{q}_v{n}.png'); I=cv2.imread(f'{P}{q}_v{n}id.png'); a,M,I2,l,box=split(im,I,1); c=classes(I2,M,bconf.B[k].get('keys')); sole=np.where((c>=0).any(1))[0].max(); my=rowmap(rows[v],[base-(rows['front'][-1]-r) for r in rows['front']],S,None); old=(my-sole+base).astype(np.float32); X_,Y_=np.meshgrid(np.arange(S,dtype=np.float32),old); f=f'{RF}{k}N_{v}.png'; b=f.replace('.png','.first.png'); os.path.exists(b) or os.rename(f,b); N=cv2.imread(b,-1); cv2.imwrite(f,cv2.remap(N,X_,Y_,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0))
    for v,L in bconf.B[k].get('plain',{}).items():      # printed pictures are flat: only the broad shape of the cloth stays under them
        f=f'{RF}{k}N_{v}.png'; N=cv2.imread(f,-1); a=(N[...,3]>200).astype(np.float32); w=cv2.GaussianBlur(a,(0,0),sigmaX=15); low=cv2.GaussianBlur(N[...,:3].astype(np.float32)*a[...,None],(0,0),sigmaX=15)/np.maximum(.05,w)[...,None]; m=np.zeros(N.shape[:2],np.float32)
        for x0,y0,x1,y1 in L: m[y0:y1,x0:x1]=1
        m=cv2.GaussianBlur(m,(0,0),sigmaX=5)[...,None]; N[...,:3]=(N[...,:3]*(1-m)+low*m).clip(0,255).astype(np.uint8); cv2.imwrite(f,N)
    b=cv2.imread(f'{RF}{k}N_{s}.png',-1)[:,::-1].copy(); b[...,2]=255-b[...,2]; cv2.imwrite(f'{RF}{k}N_{o}.png',b)
def flat_(k):
    for v in('front','left','right','back'):
        A=cv2.imread(f'{RF}{k}_{v}.png',-1); N=cv2.imread(f'{RF}{k}N_{v}.png',-1); I=cv2.imread(f'{RF}{k}I_{v}.png',-1); c=((I[...,2::-1].astype(int)[:,:,None]-KEY.astype(int)[None,None])**2).sum(3).argmin(2); c[I[...,3]<128]=-1; n=N[...,2::-1].astype(np.float32)/127.5-1; n/=np.maximum(1e-3,np.linalg.norm(n,axis=2,keepdims=True)); o,_,q=flat(A[...,:3],n,c,(A[...,3]>128).astype(np.uint8),shine=(0,2,6)); o=hrun77.even(hrun77.unshine(o,np.where(c==0,0,9),sig=26),c,k=.55,sig=30,keep=.34)
        for z in bconf.B.get(k,{}).get('even',(1,3)): o=hrun77.even(o,c,cls=z,k=.55,sig=46,keep=.45)
        cv2.imwrite(f'{RF}{k}A_{v}.png',np.dstack([o,A[...,3]])); print(k,v,'light',np.round(q,2))
def look(k,out=None):
    r=[]
    for p in('','N','A','I'):
        q=[]
        for v in('front','right','back','left'): A=cv2.imread(f'{RF}{k}{p}_{v}.png',-1); a=A[...,3:]/255.; q.append(cv2.resize((A[...,:3]*a+90*(1-a)).astype(np.uint8),(620,620),interpolation=cv2.INTER_AREA))
        r.append(np.hstack(q))
    cv2.imwrite(out or f'/tmp/m76/b_{k}.jpg',np.vstack(r))
if __name__=='__main__':
    for k in sys.argv[2:]: dict(cut=cut,surf=surf,resurf=resurf,flat=flat_,look=look)[sys.argv[1]](k)
