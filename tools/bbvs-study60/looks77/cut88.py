# cut88.py : four-view sheets with see-through backdrop and their part maps -> the pictures the 3D steps read, plus a twice as fine copy for the paint
import sys; sys.path[:0]=['/home/claude/n3/m4','/home/claude/n2/look','/home/claude/n2/py']
import cv2,json,numpy as np,os
from cut77 import KEY,classes,paintid,back,holes
P='/home/claude/n3/ref/'; RF='/home/claude/n1/ref/'; NAMES=('front','left','back','right')      # left: he looks to the right in the picture
def load(f):
    im=cv2.imread(P+f+'.png',-1); return im
def figures(M,n=4):
    k,l,s,c=cv2.connectedComponentsWithStats(M.astype(np.uint8)); b=sorted(sorted(range(1,k),key=lambda i:-s[i,4])[:n],key=lambda i:c[i][0]); return l,[(i,*s[i][:4]) for i in b]
def alphaof(im,I):
    """who is in front, 0..1, at the size of the sheet"""
    H,W=im.shape[:2]; ia=cv2.resize(I[...,3],(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255.
    if im.shape[2]==4: a=im[...,3].astype(np.float32)/255.; a=np.clip((a-.10)/.80,0,1)
    else:
        d,_=back(im[...,:3]); near=cv2.dilate((ia>.5).astype(np.uint8),np.ones((15,15),np.uint8)); core=cv2.erode((ia>.5).astype(np.uint8),np.ones((13,13),np.uint8)); m=((d>7)&(near>0))|(core>0); m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); m=holes(m,d,H*W*.00002); a=np.clip((cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)-.36)/.36,0,1)
    M=(a>.5).astype(np.uint8); l,b=figures(M,4 if W>H else 1); keep=np.isin(l,[q[0] for q in b]); a=a*cv2.dilate(keep.astype(np.uint8),np.ones((5,5),np.uint8)); return a,l,b
def fitid(a,I,b):
    """the part map of each figure, moved and scaled onto the figure itself"""
    H,W=a.shape; out=np.zeros((H,W,4),np.uint8); s=W/I.shape[1]; ia=(I[...,3]>128).astype(np.uint8); l,bi=figures(ia,len(b)); r=[]
    for (i,x,y,w,h),(j,xi,yi,wi,hi) in zip(b,bi):
        best=None; A=cv2.resize((a[max(0,y-20):y+h+20,max(0,x-20):x+w+20]>.5).astype(np.uint8),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); m=(l==j).astype(np.uint8); sx,sy=w/wi,h/hi
        for kx in(1,): T=np.float32([[sx,0,x-xi*sx],[0,sy,y-yi*sy]])
        # small shifts on top of the box fit
        q=cv2.warpAffine(m,T,(W,H),flags=cv2.INTER_NEAREST); K=(a>.5)&(cv2.dilate((q>0).astype(np.uint8),np.ones((41,41),np.uint8))>0); bst=(-1,0,0)
        for dy in range(-4,5):
            for dx in range(-4,5): z=np.roll(np.roll(q,dy,0),dx,1); u=(z>0)&K; bst=max(bst,(u.sum()/((z>0)|K).sum(),dx,dy))
        T[0,2]+=bst[1]; T[1,2]+=bst[2]; c=I.copy(); c[l!=j]=0; g=cv2.warpAffine(c,T,(W,H),flags=cv2.INTER_LINEAR); u=g[...,3]>out[...,3]; out[u]=g[u]; r.append((round(sx,3),round(sy,3),round(float(bst[0]),4)))
    return out,r
def parts(a,I2,keys=None):
    M=(a>.5).astype(np.uint8); o=I2[...,:3].astype(np.float32); al=I2[...,3:].astype(np.float32)/255.; o=np.where(al>.05,o,0).astype(np.uint8); return classes(o,M&(I2[...,3]>40).astype(np.uint8),keys) if True else None
def grown(c,a):
    """every pixel of the figure gets a class, the nearest one"""
    k=c>=0; _,l=cv2.distanceTransformWithLabels((~k).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l.max()+1,int); lut[l[k]]=c[k]; o=lut[l]; o[a<=.5]=-1; return o
# ------------------------------------------------------------------ bodies
S1=1216; BASE=S1-46; TALL=1066
BODY={'jor':'jory','saa':'saan','ike':'ikemidas','lou':'loukane','jay':'jay','tny':'tonyt','bos':'tone'}; HEADS={'bosh':('tone',.5),'tnyh':('tonyt',.5),'jorh':('jory',.78),'saah':('saan',.70),'ikeh':('ikemidas',.72),'louh':('loukane',.68),'jayh':('jay',.70)}
UPPER={'lou':(2,)}; LOWER={'bos':(3,)}      # his title belt sits over the jersey
def rmap(src,dst,S):
    s,d=np.asarray(src,float),np.asarray(dst,float); r=np.arange(S,dtype=float)+.5; f=np.interp(r,d,s); a=(s[1]-s[0])/(d[1]-d[0]); b=(s[-1]-s[-2])/(d[-1]-d[-2]); f=np.where(r<d[0],s[0]+(r-d[0])*a,f); return np.where(r>d[-1],s[-1]+(r-d[-1])*b,f)-.5
def hemrow(c,y,h,up,lo=(3,7)):
    a=np.isin(c[:-1],up)&np.isin(c[1:],lo); r,x=np.where(a); k=(r>y+.36*h)&(r<y+.62*h); return float(np.median(r[k])) if k.sum()>30 else None
def mirror(m,cx,rng=24):
    """the column a figure is symmetrical about"""
    best=(-1,cx); m=m.astype(np.uint8); W=m.shape[1]
    for d in np.arange(-rng,rng+.1,1.): c=cx+d; T=np.float32([[-1,0,2*c],[0,1,0]]); q=cv2.warpAffine(m,T,(W,m.shape[0]),flags=cv2.INTER_NEAREST); best=max(best,((m&q).sum()/(m|q).sum(),c))
    return best
def take(im,a,c,cx,my,mx_,S):
    X_,Y_=np.meshgrid(mx_.astype(np.float32),my.astype(np.float32)); g=lambda A,q=cv2.INTER_CUBIC:cv2.remap(A,X_,Y_,q,borderMode=cv2.BORDER_CONSTANT,borderValue=0); al=np.clip(g(a.astype(np.float32),cv2.INTER_LINEAR),0,1); rgb=g(im[...,:3].astype(np.float32)).clip(0,255); ci=g((c+1).astype(np.float32),cv2.INTER_NEAREST).astype(int)-1; ci[al<.5]=-1; return np.dstack([rgb,al*255]).astype(np.uint8),ci
def nofringe(im,a):
    """colours right at the edge come from a little further in"""
    k=(a>.97).astype(np.uint8); k=cv2.erode(k,np.ones((3,3),np.uint8)); _,l=cv2.distanceTransformWithLabels((k==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); yy,xx=np.where(k>0); lut=np.zeros((l.max()+1,2),int); lut[l[yy,xx]]=np.column_stack([yy,xx]); q=lut[l]; o=im[...,:3].copy(); m=(k==0)&(a>0); o[m]=im[q[m][:,0],q[m][:,1],:3]; return o
def body(k,tag=''):
    q=BODY[k]; im=load(q+'_body' if not tag else q+'_bare'); I=load(q+'_id'); 
    if tag: W=load(q+'_body').shape[1]; im=cv2.resize(im,(W,W*9//16),interpolation=cv2.INTER_CUBIC)
    a,l,b=alphaof(im,I); J=json.load(open(P+'cut88.json')) if os.path.exists(P+'cut88.json') else {}
    if not tag: I2,r=fitid(a,I,b); c=grown(parts(a,I2),a); print(k,'part map fits',[x[2] for x in r])
    else: c=np.where(a>.5,1,-1)
    im3=nofringe(im,a); f=b[0]; s=TALL/(f[4]); H,W=a.shape; out={}
    if not tag:
        meta={}; 
        for n,(i,x,y,w,h) in zip(NAMES,b):
            m=l==i; hem=hemrow(np.where(m,c,-1),y,h,UPPER.get(k,(1,)),LOWER.get(k,(3,7))); e=mirror(m[:,max(0,x-60):x+w+60],w/2+min(60,x)) if n in('front','back') else (0,w/2+min(60,x)); meta[n]=[float(e[1]+max(0,x-60)),float(y),hem,float(y+h)]; print('  ',n,'middle',round(meta[n][0],1),'of',x+w/2,'sym',round(float(e[0]),3),'rows',y,hem,y+h)
        # both sides lie on each other
        L,R_=meta['left'],meta['right']; f2=lambda n,sg:cv2.warpAffine((l==b[NAMES.index(n)][0]).astype(np.uint8),np.float32([[sg*.25,0,150-sg*.25*meta[n][0]],[0,.25,-.25*meta[n][1]]]),(300,560),flags=cv2.INTER_NEAREST); A,B=f2('left',1),f2('right',-1); bst=max(((A&np.roll(B,d,1)).sum()/(A|np.roll(B,d,1)).sum(),d) for d in range(-20,21)); d=bst[1]*4/2; L[0]-=d; R_[0]-=d; print('   sides match',round(float(bst[0]),3),'moved',d); J[k]=dict(meta=meta,s=s); json.dump(J,open(P+'cut88.json','w'))
    meta=J[k]['meta']; s=J[k]['s']; F=meta['front']; dst=[BASE-TALL,BASE-(F[3]-F[2])*s,BASE]
    for n,(i,x,y,w,h) in zip(NAMES,b):
        near=cv2.dilate((l==i).astype(np.uint8),np.ones((5,5),np.uint8)); cx,t,hem,sole=meta[n]; src=[t,hem or F[2],sole]
        for z,S in((2,S1*2),(1,S1)):
            my=rmap(src,np.array(dst)*z,S); mx=(np.arange(S)+.5-S/2)/(s*z)+cx-.5; A=im3; 
            if z==1: A=cv2.GaussianBlur(im3,(0,0),.62/s*.5)
            o,ci=take(A,a*near,np.where(near>0,c,-1),cx,my,mx,S); X='X' if z==2 else ''
            if tag: cv2.imwrite(f'{RF}{k}{tag}{X}_{n}.png',o); continue
            cv2.imwrite(f'{RF}{k}{X}_{n}.png',o); cv2.imwrite(f'{RF}{k}{X}I_{n}.png',paintid(ci))
    print('  ',k,'written')
# ------------------------------------------------------------------ heads
def head(h):
    q,s=HEADS[h]; im=load(q+'_head'); I=load(q+'_hid'); a,l,b=alphaof(im,I); I2,r=fitid(a,I,b); c=grown(parts(a,I2),a); im3=nofringe(im,a); print(h,'part map fits',[x[2] for x in r]); S=1056; y0=min(x[2] for x in b); y1=max(x[2]+x[4] for x in b); mid=(y0+y1)/2; e={}
    for n,(i,x,y,w,hh) in zip(NAMES,b):
        near=cv2.dilate((l==i).astype(np.uint8),np.ones((5,5),np.uint8)); cx=x+w/2
        for z in(2,1):
            my=(np.arange(S*z)+.5-S*z/2)/(s*z)+mid-.5; mx=(np.arange(S*z)+.5-S*z/2)/(s*z)+cx-.5; A=im3 if z==2 else cv2.GaussianBlur(im3,(0,0),.62/s*.5); o,ci=take(A,a*near,np.where(near>0,c,-1),cx,my,mx,S*z); X='X' if z==2 else ''; cv2.imwrite(f'{RF}{h}{X}_{n}.png',o); cv2.imwrite(f'{RF}{h}{X}I_{n}.png',paintid(ci)); e[n,z]=np.bincount(ci[ci>=0],minlength=8).tolist()
    print('  ',h,'square',S,'height used',round((y1-y0)*s),{n:e[n,1] for n in NAMES})
def look(k,out,S=560,pre=('','I')):
    r=[]
    for p in pre: r.append(np.hstack([(lambda A:cv2.resize((A[...,:3]*(A[...,3:]/255.)+90*(1-A[...,3:]/255.)).astype(np.uint8),(S,S),interpolation=cv2.INTER_AREA))(cv2.imread(f'{RF}{k}{p}_{v}.png',-1)) for v in NAMES]))
    cv2.imwrite(out,np.vstack(r))
if __name__=='__main__':
    w=sys.argv[1]
    for k in sys.argv[2:]: dict(body=body,head=head,bare=lambda k:body(k,'B'),look=lambda k:look(k,f'/tmp/m76/c_{k}.jpg'))[w](k)
