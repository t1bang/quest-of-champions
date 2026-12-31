# bake90.py : paint and relief of the one good hand, worked out as a fist and kept for every fighter
from uv90 import *
from extra75 import vn
from bake75 import texels,occlusion
def fine(low,b,nl,nf,levels=2):
    """triangle and weights on the drawn hand -> triangle and weights on the fine one"""
    f=low.copy(); n=nl; w=b.copy()
    for _ in range(levels):
        k=w.argmax(1); mid=w.max(1)<=.5; c=np.where(mid,3,k); w0,w1,w2=w.T; opt=np.stack([np.stack([2*w0-1,2*w1,2*w2],1),np.stack([2*w1-1,2*w2,2*w0],1),np.stack([2*w2-1,2*w0,2*w1],1),np.stack([1-2*w2,1-2*w0,1-2*w1],1)],1); w=opt[np.arange(len(w)),c]; w=np.clip(w,0,1); w/=w.sum(1,keepdims=True); f=f+c*n; n*=4
    assert n==nf; return f,w
NAIL={'Thumb':(-1.3,.845,11.3,.265),'Index':(-1.0,.79,10.2,.30),'Middle':(-1.2,.79,10.3,.30),'Ring':(2.3,.81,10.0,.28),'Pinky':(.2,.86,7.6,.235)}
def coords(h,P,N,W):
    """for every point: which finger, how far along it (0..3), dorsal side, sideways"""
    n=len(P); o=dict(f=np.zeros(n,int),t=np.zeros(n),s=np.zeros(n),up=np.zeros(n),wf=np.zeros(n)); T=h['tips']; best=np.zeros(n)
    for a,f in enumerate(FING):
        w=W[:,[FC(f,j) for j in range(3)]].sum(1); m=(w>best)&(w>.02); t,p,d,ax=line(h,P,f,T); u=np.array([-1.,0,0]) if f!='Thumb' else nz(np.array([.25,.30,.92])); uu=nz(u-(ax@u)[:,None]*ax); z=np.cross(ax,uu); v=P-p; o['f'][m]=a+1; o['t'][m]=t[m]; o['s'][m]=(v*z).sum(1)[m]; o['up'][m]=(N*uu).sum(1)[m]; o['wf'][m]=w[m]; best[m]=w[m]
    k=best<.5; q=(best/.5).clip(0,1); o['up']=o['up']*q+(-N[:,0])*(1-q); return o
def relief(h,P,N,W,masks=True):
    c=coords(h,P,N,W); up,t,s,wf=c['up'],c['t'],c['s'],c['wf']; dor=ss(.05,.55,up); pal=ss(.10,.60,-up); J=h['P']; T=h['tips']; n=len(P); cr=np.zeros(n); kn=np.zeros(n); na=np.zeros(n); ed=np.zeros(n); lu=np.zeros(n); ve=np.zeros(n); fl=np.zeros(n)
    H=.00011*(vn(P/.0013)-.5)+.00020*(vn(P/.0042+7)-.5)+.00006*(vn(P/.0007+3)-.5)
    for a,f in enumerate(FING):
        m=(c['f']==a+1)&(wf>.25); L=[np.linalg.norm(J[FI(f,1)]-J[FI(f,0)]),np.linalg.norm(J[FI(f,2)]-J[FI(f,1)]),np.linalg.norm(T[f]-J[FI(f,2)])]; tt,ss_=t[m],s[m]; along=np.where(tt<1,tt*L[0],np.where(tt<2,L[0]+(tt-1)*L[1],L[0]+L[1]+(tt-2)*L[2])); g=ss(.25,.7,wf[m])
        for j,(x0,lines,wd,am) in enumerate(((L[0],5,.0062,.00020),(L[0]+L[1],3,.0036,.00016))):      # wrinkles over the two finger joints
            y=along-x0+.0006*np.sin(ss_*300+a)+10*ss_**2*np.sign(along-x0)*.35; e=np.exp(-(y/wd)**4)*dor[m]*g; per=2*wd/lines; w=np.abs(((y/per+.5)%1)-.5)*per; line_=np.exp(-(w/.00034)**2)*(.65+.35*vn(P[m]/.0025+a*5)); H[m]-=am*line_*e; cr[m]=np.maximum(cr[m],line_*e*.62); kn[m]=np.maximum(kn[m],np.exp(-(y/(wd*1.25))**2)*dor[m]*g*(1. if j==0 else .75))
            e=pal[m]*g; w=np.abs(y); q=np.exp(-(w/.00055)**2)+.6*np.exp(-((w-.0021)/.0004)**2)*(j==0); H[m]-=.0007*q*e; cr[m]=np.maximum(cr[m],q*e)
        if f!='Thumb': y=along+.002; q=np.exp(-((y-.012)/.0006)**2)*pal[m]*g; H[m]-=.0006*q; cr[m]=np.maximum(cr[m],q)
        # the nail
        z0,t0,hw,ht=NAIL[f]; u_,v_=(ss_*1000-z0)/hw,(tt-2-t0)/ht; r=(np.abs(u_)**2.7+np.abs(v_)**2.7)**(1/2.7); mm=hw*.5; k=(1-ss(1-.45/mm,1+.45/mm,r))*(up[m]>.15)*(tt>2); na[m]=np.maximum(na[m],k); ed[m]=np.maximum(ed[m],k*ss(t0+ht*.80,t0+ht*.90,tt-2+.02*u_**2)); lu[m]=np.maximum(lu[m],k*(1-ss(.18,.30,np.hypot(u_*.42,(v_+1.0)*.72)))); fold=np.exp(-((r-1.06)*mm/.55)**2)*(up[m]>.0)*(tt>2)*(1-ss(.55,.9,v_)); cr[m]=np.maximum(cr[m],.55*fold); H[m]+=0*k-.00018*fold; fl[m]=np.maximum(fl[m],np.exp(-(np.maximum(0,r-1.05)*mm/2.6)**2)*(1-k)*(tt>2.2))
    # knuckles, cords and veins on the back of the hand
    b=ss(.7,.2,wf)*dor; wr=np.zeros(3)
    for a,f in enumerate(FING[1:]):
        k=J[FI(f,0)]; d=nz(k-wr); L=np.linalg.norm(k-wr); q=P-wr; tl=(q@d)/L; y=q@np.cross(d,[-1.,0,0]); win=ss(.30,.55,tl)*(1-ss(.90,1.02,tl)); H+=.0011*np.exp(-(y/.0030)**2)*win*b*(1.1 if f in('Middle','Index') else .8)
        dk=np.linalg.norm(P-(k+[-.014,-.004,0]),axis=1); e=np.exp(-(dk/.0135)**2)*dor; kn=np.maximum(kn,e); w=np.abs(((q@d-L)/.0023+.35*np.sin(y*700+a)+.5)%1-.5)*.0023; q_=np.exp(-(w/.00030)**2)*np.exp(-(dk/.0125)**4)*dor*(.4+.6*vn(P/.003+9)); H-=.00013*q_; cr=np.maximum(cr,.45*q_)
    Z,Y=P[:,2],-P[:,1]; V=[((.048,.034),(.040,.055),(.046,.080),(.034,.105),(.036,.138)),((.004,.020),(.012,.050),(-.002,.078),(.004,.105),(-.001,.130)),((-.030,.025),(-.026,.055),(-.034,.085),(-.028,.112),(-.031,.128)),((.012,.050),(.026,.066),(.041,.068)),((-.002,.078),(-.016,.072),(-.030,.070))]
    for i,l in enumerate(V):
        l=np.array(l); u=np.linspace(0,1,900); x=np.linspace(0,1,len(l)); from scipy.interpolate import CubicSpline; c_=np.stack([CubicSpline(x,l[:,q])(u) for q in(0,1)],1); d,j=cKDTree(c_).query(np.stack([Z,Y],1)); q=np.exp(-(d/.0017)**2)*ss(.25,.8,up)*ss(.6,.1,wf)*np.interp(j/899,[0,.12,.85,1],[0,1,1,0]); ve=np.maximum(ve,q*(1. if i<3 else .8)); 
    H+=.00075*ve
    # lines of the palm
    q=P; L=.150; a_,b_=-q[:,1]/L,q[:,2]/L; ps=ss(.35,.8,P@np.array([1.,0,0])*0+N[:,0])*ss(.6,.2,wf)
    for x0,k,cv_,w,(lo,hi) in((.80,.12,.35,1.,(-.42,.28)),(.62,.10,.55,1.,(-.34,.42)),(.40,-.95,.0,.9,(-.05,.40))): e=np.exp(-((a_-x0-k*b_+cv_*b_*b_+.012*np.sin(b_*23))*L/.0008)**2)*ps*ss(lo,lo+.08,b_)*(1-ss(hi-.08,hi,b_)); H-=.00055*w*e; cr=np.maximum(cr,e*.8)
    for y0 in(.004,.0095): e=np.exp(-((-P[:,1]-y0-.03*P[:,2])/.0007)**2)*ss(.3,.8,N[:,0]); H-=.0004*e; cr=np.maximum(cr,e*.55)
    return (H,dict(cr=cr,kn=kn,na=na,ed=ed,lu=lu,ve=ve,pa=pal,fl=fl,mo=.55*vn(P/.0042+2)+.45*vn(P/.011+5))) if masks else H
DENS={'Palm':1350.}      # texels a metre, on the biggest hand; fingers more
def bake(h,o,dens=1900.,ndir=64):
    B=[]; pad=4; X3,F3=h['X3'],h['F3']; Nr=vn_(X3,F3); Nf=h['N3']; b3=h['B3']; Q=[]; nl=len(h['F']); fid={tuple(sorted(f)):i for i,f in enumerate(h['F'].tolist())}
    for f,q,old,U in o:
        D=DENS.get(f,dens); px=U*D+pad; w,hh=(np.ceil(px.max(0))+pad).astype(int); w,hh=int(w),int(hh); S=max(w,hh); uv=px/S; yy,xx,t,bw=texels(uv,q,S); lowf=np.array([fid[tuple(sorted(old[v]))] for v in q]); F0=h['F'][lowf]; OQ=old[q]; pm=np.stack([(OQ==F0[:,[j]]).argmax(1) for j in range(3)],1); bb=np.take_along_axis(bw,pm[t],1); hf,hb=fine(lowf[t],bb,nl,len(F3)); g=F3[hf]; ev=lambda A:(A[g]*hb[...,None]).sum(1); P=ev(X3); n0=nz(ev(Nr)); nf=nz(ev(Nf)); Yp=ev(h['Y3']); W=ev(h['W3']); r=ev(b3[:,:4]); r=nz(r)
        H,M=relief(h,P,n0,W); e=.00022; G=np.stack([(relief(h,P+np.eye(3)[k]*e,n0,W,False)-relief(h,P-np.eye(3)[k]*e,n0,W,False))/(2*e) for k in range(3)],1); nb=nz(qrot(qinv(r),nf)); G-=(G*nb).sum(1,keepdims=True)*nb; l=np.linalg.norm(G,axis=1,keepdims=True); G*=np.minimum(1,.95/np.maximum(1e-6,l)); nn=nz(nb-G)
        B.append(dict(f=f,q=q,old=old,uv=px,size=(hh,w),yy=yy,xx=xx,n=nn,M=M,Y=Yp,N=nf,W=W)); print('   ',f,'texels',len(yy),(hh,w))
    Y=np.vstack([b['Y'] for b in B]); N=np.vstack([b['N'] for b in B]); ao=occlusion(Y,N,h['Y3'],F3,n=ndir,R1=.040,res=900); ao2=occlusion(Y,N,h['Y3'],F3,n=ndir,R1=.012,res=1100); a=0
    for b in B: n=len(b['yy']); b['ao']=(ao[a:a+n]**1.0*(.35+.65*ao2[a:a+n])); a+=n; b.pop('Y');b.pop('N')
    print('   texels in all',a,'shade',np.percentile(ao,[2,20,50,90]).round(2)); return B
if __name__=='__main__':
    import time; t=time.time(); g='F' if len(sys.argv)>1 else ''; h=pickle.load(open(f'/home/claude/n4/o/master{g}.pkl','rb')); o=open_hand(h); B=bake(h,o); pickle.dump((h,o,B),open(f'/home/claude/n4/o/handR{g}.pkl','wb')); print(round(time.time()-t),'s')
