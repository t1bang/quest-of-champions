# place77.py k : where the head sits on the body, from the face's own landmarks (front) and its profile (side)
import sys; sys.path[:0]=['/home/claude/n3/m4']
from cfg77 import *
from tmpl75 import U
import cv2,json,face2d
VIEW=['front','left','back','right']
def imgof(n): return cv2.imread(f'{RF}{n}.png',-1)
def facepts(im,cx,cy,size):
    """landmarks of a small face: the crop is enlarged first"""
    s=700./size; x0,y0=cx-size/2,cy-size/2; q=cv2.warpAffine(im,np.array([[s,0,-x0*s],[0,s,-y0*s]],np.float32),(700,700),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0)); p,f=face2d.points(q,350,350,690); p=np.asarray(p,float); return p[:,:2]/s+[x0,y0],f
KEYP=[33,133,263,362,1,2,4,61,291,0,17,152,10,234,454,127,356,172,397,136,365,148,377,70,300,105,334,168,6,197]
def simfit(a,b,w):
    """b = s*a + t, without turning"""
    w=w/w.sum(); ma,mb=(a*w[:,None]).sum(0),(b*w[:,None]).sum(0); A,Bb=a-ma,b-mb; s=(w[:,None]*A*Bb).sum()/(w[:,None]*A*A).sum(); return s,mb-s*ma
def profile(im,rows,left):
    """x of the outline on the face side for every row"""
    m=im[...,3]>128; o=[]
    for r in rows:
        c=np.where(m[int(np.clip(r,0,len(m)-1))])[0]; o.append(np.nan if not len(c) else (c.min() if left else c.max()+1))
    return np.array(o,float)
def run(k,log=True,**kw):
    h=HEAD[k]; J=json.load(open(O+'joints2d.json'))[k]['front']; B={v:imgof(f'{k}_{v}') for v in VIEW}; Hh={v:imgof(f'{h}w_{v}') for v in VIEW}; Sb=B['front'].shape[0]; Sh=Hh['front'].shape[0]; lm=np.load(O+h+'w_lm.npy')[:,:2]
    c=(np.array(J['eyeLo'][:2])+np.array(J['eyeRo'][:2])+2*np.array(J['nose'][:2]))/4; e=np.linalg.norm(np.array(J['shL'][:2])-np.array(J['shR'][:2])); p,f=facepts(B['front'],c[0],c[1]-.02*e,e*kw.get('win',.62)); w=np.ones(len(KEYP))
    for _ in range(6): s,t=simfit(lm[KEYP],p[KEYP],w); d=np.linalg.norm(lm[KEYP]*s+t-p[KEYP],axis=1); w=1/(1+(d/np.maximum(.6,np.median(d)))**2)
    sx=np.linalg.norm(p[33]-p[263])/np.linalg.norm(lm[33]-lm[263]); sy=np.linalg.norm(p[[33,263]].mean(0)-p[152])/np.linalg.norm(lm[[33,263]].mean(0)-lm[152]); foot={v:np.where(B[v][...,3].max(1)>128)[0].max() for v in VIEW}
    tx=(t[0]+s*Sh/2-Sb/2)/U; ty=(foot['front']-(t[1]+s*Sh))/U; tz=[]
    for v,sg in(('left',1),('right',-1)):
        left=(profile(Hh[v],[lm[4,1]],True)[0]-Sh/2)<-(profile(Hh[v],[lm[4,1]],False)[0]-Sh/2)*0 and None; rh=np.linspace(lm[168,1],lm[152,1]-6,40); rb=rh*s+t[1]+foot[v]-foot['front']; best=[]
        side=None
        for L in(True,False): a=profile(Hh[v],rh,L); b=profile(B[v],rb,L); q=b-(a*s); best.append((np.nanstd(np.diff(a)),L,np.nanmedian(q),np.nanstd(q)))
        # the face side is the rough outline, the back is smooth
        r_=max(best); tz.append(sg*(r_[2]+s*Sh/2-Sb/2)/U); side=(r_[1],round(float(r_[3]),2)); log and print('  ',v,'face to the','left' if r_[1] else 'right','profile spread',side[1],'px')
    log and print(k,'face sure',np.round(f,2),'scale',round(float(s),4),'by eyes',round(float(sx),4),'by eye-chin',round(float(sy),4),'left over',round(float(np.median(d)),2),'px; t',round(tx,4),round(ty,4),np.round(tz,4)); return dict(s=float(s),t=[float(tx),float(ty),float(np.mean(tz))]),p
if __name__=='__main__':
    k=sys.argv[1]; r,p=run(k); im=imgof(k+'_front'); a=im[...,3:]/255.; g=(im[...,:3]*a+90*(1-a)).astype(np.uint8)
    lm=np.load(O+HEAD[k]+'w_lm.npy')[:,:2]; Sh=imgof(HEAD[k]+'w_front').shape[0]; c=p.mean(0); q=cv2.resize(g[int(c[1]-110):int(c[1]+110),int(c[0]-110):int(c[0]+110)],None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC)
    for x,y in p: cv2.circle(q,(int((x-int(c[0]-110))*3),int((y-int(c[1]-110))*3)),1,(0,255,0),-1)
    cv2.imwrite('/tmp/m76/pl.jpg',q); print(r)
