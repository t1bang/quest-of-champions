# hd77.py : finished head for the new four: face, mouth, eyes, teeth from the first pipeline; hair, cap, beard and gear as own pieces
import sys; sys.path[:0]=['/home/claude/n3/m4']
from bod77 import *
import fin_head,t_head,ann75,time
from fin_head import make_head,eyecolor,rich,paint,ROUGH as RO0,tuck
EY=fin_head.EYES; EY.update(kirh=('587f9e','1b3044'),tih=('5e3818','2a1408'),gph=('56707f','1f2e3a'),jbh=('4c2a15','1e0e06'),jorh=('5a3718','241106'),saah=('6b4524','2a1709'),ikeh=('4a2a14','1c0d06'),louh=('4f2d14','1e0e06'),jayh=('5c3a1c','24130a'),tnyh=('452612','1b0c06'),bosh=('4a2913','1c0d06'))
from cfg77 import rich,Lazy
import fine88
def skinof(Vw,rows=(.35,.95),view='front'):
    """median skin of a flat-colour picture set"""
    c=[]
    for v in((view,) if isinstance(view,str) else view): m=Vw.cl[v]==0; r=np.arange(Vw.S)[:,None]/Vw.S; m=m&(r>rows[0])&(r<rows[1]); m=cv2.erode(m.astype(np.uint8),np.ones((5,5),np.uint8))>0; c.append(Vw.alb[v][m][:,:3])
    return np.median(np.vstack(c),0)
def keepface(P,L): c=L.mean(0); return (np.abs(P[:,1]-c[1])<.16)&(P[:,2]>c[2]-.25)
def hi1(N,M,sig):
    """fine surface detail of one picture without its broad slopes"""
    N=np.asarray(N,np.float32); m=M.astype(np.float32); w=cv2.GaussianBlur(m,(0,0),sig); n=cv2.GaussianBlur(N*m[...,None],(0,0),sig)/np.maximum(.08,w)[...,None]; return ((N-n)*(m*np.clip((w-.55)/.35,0,1))[...,None]).astype(np.float32)
def nogrey(im,c,lum=88,sat=26):
    """hair pixels that are really backdrop: light and without colour"""
    q=im[...,:3].astype(int); g=(q.min(2)>lum)&(q.max(2)-q.min(2)<sat)&(c==5); g=cv2.dilate(g.astype(np.uint8),np.ones((5,5),np.uint8))>0; return np.where(g,-1,c)
def inner(G,r):
    """the same pictures without the outermost pixels, where the background shines through"""
    if not r or not hasattr(G,'cl'): return G
    q=object.__new__(type(G)); q.__dict__.update(G.__dict__); q.cl={v:np.where(cv2.distanceTransform((G.im[v][...,3]>128).astype(np.uint8),cv2.DIST_L2,5)>r,nogrey(G.im[v],c),-1) for v,c in G.cl.items()}; return q
def crownfill(P,N,see,col,dn,cl,lo=.38,wd=.26):
    """no picture looks down on the head: the rows of braids run on over the top, from the front and from the back"""
    y1=P[:,1].max(); w=np.clip((N[:,1]-.70)/.13,0,1)*np.clip((P[:,1]-(y1-.20))/.05,0,1); d=np.where(w>.01)[0]; s=np.where((N[:,1]>.22)&(N[:,1]<.72)&(see>.45)&(P[:,1]>y1-.34))[0]
    if len(d)<500 or len(s)<2000: return col,dn,see
    x=P[d,0]; b=np.linspace(x.min(),x.max()+1e-6,41); k=np.clip(np.searchsorted(b,x)-1,0,39); f=lambda q:np.array([np.percentile(P[d[k==i],2],q) if (k==i).sum()>20 else np.nan for i in range(40)]); zf,zb=f(98),f(2); ok=~np.isnan(zf); g=np.arange(40); sm=lambda a:np.convolve(np.pad(np.interp(g,g[ok],a[ok]),4,'edge'),np.ones(9)/9,'valid'); m=(b[1:]+b[:-1])/2; sm2=lambda a,o_:np.convolve(np.pad(np.interp(g,g[o_],a[o_]),4,'edge'),np.ones(9)/9,'valid'); zf,zb=np.interp(x,m,sm(zf)),np.interp(x,m,sm(zb)); z=P[d,2]; t=np.clip((z-zb)/np.maximum(1e-4,zf-zb),0,1); mid=np.clip((t-lo)/wd,0,1); mid=mid*mid*(3-2*mid); C=np.zeros((len(d),3)); D=np.zeros((len(d),3)); hp_=cl[:,5]/np.maximum(1e-6,cl.sum(1)); s=s[hp_[s]>.45]; ks=np.clip(np.searchsorted(b,P[s,0])-1,0,39)
    for sg,bd,u in((1,zf,mid),(-1,zb,1-mid)):
        a_=N[s,2]*sg>.05; q=s[a_]; kq=ks[a_]; ed_=np.array([np.percentile(P[q[kq==i],2]*sg,96) if (kq==i).sum()>20 else np.nan for i in range(40)]); o2=~np.isnan(ed_)
        if o2.sum()<8: return col,dn,see
        L_=np.maximum(.03,np.interp(x,m,sm2(ed_,o2))-bd*sg-.012); q=q[::max(1,len(q)//200000)]; un=np.abs(z-bd); un=np.where(un>L_,np.abs(2*L_-un),un); un=np.clip(un,0,L_)
        if len(q)<500: return col,dn,see
        e,j=cKDTree(P[q][:,[0,2]]).query(np.column_stack([x,bd+sg*(un+.004)]),k=3,workers=2); v=1/(e+.0008); v/=v.sum(1,keepdims=True); C+=(col[q][j]*v[...,None]).sum(1)*u[:,None]; D+=(dn[q][j]*v[...,None]).sum(1)*[1,1,-1]*u[:,None]
    col,dn,see=col.copy(),dn.copy(),see.copy(); h=w[d][:,None]; col[d]=col[d]*(1-h)+C*h; dn[d]=dn[d]*(1-h)+D*h; see[d]=np.maximum(see[d],.95*w[d]); print('   crown painted on from front and back: texels',int((w>.5).sum())); return col,dn,see
def bakehead(h,parts,Vw,cfg,T=2048):
    """cfg: gain of the skin, extra pictures for the pieces"""
    t0=time.time(); parts=atlas(parts,T); S=Vw.S; alb={v:lin(cv2.imread(f'{RF}{h}wA_{v}.png',-1)[...,2::-1].astype(np.float32)/255.).astype(np.float32) for v in VIEW}; fine=fine88.has(h+'w'); albS=fine88.alb(h+'w',Vw,7.,.38,.5,1.35) if fine else rich(Vw,alb,7.,.38,.5,1.35); detS=fine88.det(h+'w',Vw,9.) if fine else hiN(Vw,9.); fine and print('   painted from the fine pictures'); XX=np.vstack([p['X'] for p in parts]); off=np.r_[0,np.cumsum([len(p['X']) for p in parts])]; FF=np.vstack([p['F']+o for p,o in zip(parts,off)]); base=np.zeros((T,T,3),np.float32); nrmm=np.zeros((T,T,3),np.float32); mat=np.zeros((T,T,3),np.float32); have=np.zeros((T,T),bool); rng=np.random.default_rng(1); skin0=[p for p in parts if p['name']=='skin'][0]; views=cfg.get('views',('front','left','right'))
    own=[i for i,p in enumerate(parts) if p['name'] in('skin','mouth','eye0','eye1')]; sX=np.vstack([parts[i]['X'] for i in own]); so=np.r_[0,np.cumsum([len(parts[i]['X']) for i in own])]; sF=np.vstack([parts[i]['F']+o for i,o in zip(own,so)])
    for i,p in enumerate(parts):
        yy,xx,t,w=texels(p['uv'],p['F'],T); f=p['F'][t]; M_=sp.csr_matrix((w.ravel().astype(np.float32),f.ravel().astype(np.int32),np.arange(0,3*len(f)+1,3)),(len(f),len(p['X']))); ev=lambda A:M_@A; P=ev(p['X']); N=nrm(ev(p['N'])); n=len(P)
        if p['kind']=='pic' and p['name'] in('skin','mouth'):
            hx,hf,hn=p['hi']; N=nrm(nearcarry(hx,hn,hn,P,N)); col,dn,cl,see=paint(P,N,sX,sF,Vw,albS,detS,p['allow'],views=views,ban=cfg.get('ban'),front=cfg.get('front',300.));
            if cfg.get('softban') is not None and p['name']=='skin':      # two ways to paint a place, one runs softly into the other
                c0,d0,l0,s0=paint(P,N,sX,sF,Vw,albS,detS,p['allow'],views=views,ban=None,front=cfg.get('front',300.)); q_=cfg['softban'](P)[:,None]; col=col*q_+c0*(1-q_); dn=dn*q_+d0*(1-q_); cl=cl*q_+l0*(1-q_); see=see*q_[:,0]+s0*(1-q_[:,0])
            cv_=ev(p['cav'][:,None])[:,0] if 'cav' in p else np.zeros(n); inn=(cv_>.5)|(p['name']=='mouth'); col,dn,see=crownfill(P,N,see,col,dn,cl,*(cfg['crown'] if isinstance(cfg['crown'],tuple) else ())) if cfg.get('crown') and p['name']=='skin' else (col,dn,see); see=np.where(inn,0,see); q=np.where(~inn)[0]
            if len(q): col[q],dn[q],cl[q]=fillfrom(P[q],N[q],see[q],[col[q],dn[q]*see[q,None],cl[q]])
            amp=cfg.get('amp',1.15); N2=nrm(N+dn*amp); cl/=np.maximum(1e-6,cl.sum(1,keepdims=True)); ro=cl@np.array(RO0[:8]); ro=ro*(1-cl[:,0])+cfg.get('skinrough',.52)*cl[:,0]; met=np.zeros(n); sk=np.maximum(cl[:,0],cl[:,5]*.55); red=np.clip((col[:,0]/np.maximum(.01,col[:,1])-1.9)*.8,0,1); ro-=.06*red*cl[:,0]; col=col*cfg.get('gain',np.ones(3))
            if inn.any(): m=inn; col[m]=np.array([.22,.035,.03])*(.4+.6*np.clip((P[m,2]-P[m,2].min())/max(1e-6,np.ptp(P[m,2])),0,1))[:,None]; ro[m]=.22; sk[m]=1; N2[m]=N[m]
            if p['name']=='skin' and cfg.get('lids') is not None:      # the part of a lid that only shows when it closes is skin, not stretched lash paint
                m0=np.linalg.norm(p['D'][:,0],axis=1); w0=ev(m0[:,None])[:,0]/max(1e-6,m0.max()); dl=cKDTree(cfg['lids']).query(P,workers=2)[0]; gl=np.array([.3,.6,.1]); fs=keepface(P,cfg['lids']); tn=np.median(col[fs&(cl[:,0]>.8)&(w0<.02)],0); k_=np.clip((w0-.04)/.16,0,1)*np.clip((dl-cfg.get('liner',.0028))/.004,0,1)*np.clip((.85*(tn@gl)-(col@gl))/(.35*(tn@gl)),0,1); lt=tn*np.array([.93,.82,.78])*(1+.10*vn(P/.012)-.05)[:,None]; col=col*(1-k_)[:,None]+lt*k_[:,None]; dn=dn*(1-k_)[:,None]; N2=nrm(N+dn*amp); p['lidw']=np.clip((w0-.03)/.15,0,1)
            if p['name']=='skin' and cfg.get('lipline') is not None:      # tongue and gums
                g_,zl,ym,cm_=cfg['lipline']; _,wi=np.unique(np.round(p['X'],5),axis=0,return_inverse=True); wi=wi.ravel(); lc=lab_(wi[p['F']],wi.max()+1); tc_=lc[wi[p['F'][:,0]]]; q_=(tc_!=np.bincount(tc_).argmax())[t]&(np.abs(P[:,1]-ym)<4*cm_); col[q_]=np.array([.26,.055,.050])*(1+.2*(vn(P[q_]/(.10*cm_))-.5))[:,None]; ro[q_]=.30; N2[q_]=N[q_]
            if p['name']=='skin' and cfg.get('face') is not None: col,N2,ro=cfg['face'](P,N,N2,col,ro,cl)
        elif p['kind']=='pic':      # hair, cap, beard: from their own pictures
            hx,hf,hn=p['hi']; N=nrm(nearcarry(hx,hn,hn,P,N)); G=inner(p['gv'],p['look'].get('rim',5.)); o=p['look']; ga=Lazy(lambda v:fine88.alb1(h+'w',v,G,o.get('sig',22.),o.get('deep',.85),.16,1.9,soft=0) if fine else rich(G,{v:G.alb[v]},o.get('sig',22.),o.get('deep',.85),.16,1.9)[v]); col,dn,cl,see=paint(P,N,XX if o.get('all') else p['X'],FF if o.get('all') else p['F'],G,ga,Lazy(lambda v:fine88.det1(h+'w',v,G,o.get('fine',16.),soft=0) if fine else hi1(G.N[v],G.M[v],o.get('fine',16.))),p['allow'],views=o.get('views',VIEW)); col,dn=fillfrom(P,N,see,[col,dn*see[:,None]]); 
            if o.get('gain') is not None: col=col*o['gain']
            N2=nrm(N+dn*o.get('amp',1.15)); ro=np.full(n,o.get('ro',.66)); met=np.zeros(n); sk=np.zeros(n)
            if o.get('fn') is not None: col,N2,ro=o['fn'](P,N,N2,col,ro)
            if p['name']=='haircap':      # white dots of the backdrop between the strands
                g_=np.array([.3,.6,.1]); l_=col@g_; sat=(col.max(1)-col.min(1))/np.maximum(1e-4,col.max(1)); md_=np.median(l_); hot=np.clip((l_/md_-3.)/2.,0,1)*np.clip((.42-sat)/.12,0,1); mc_=np.median(col[(l_>.5*md_)&(l_<1.5*md_)],0); col=col*(1-hot[:,None])+mc_*hot[:,None]
                if o.get('noskin'): rg=col[:,0]/np.maximum(1e-4,col[:,1]); bg=col[:,2]/np.maximum(1e-4,col[:,1]); l_=col@g_; dk=np.median(col[l_<1.2*md_],0); w_=np.clip((rg-1.92)/.12,0,1)*np.clip((bg-.42)/.06,0,1)*np.clip((l_-.040)/.025,0,1); col=col*(1-w_[:,None])+dk*(.6+.8*vn(P/.006))[:,None]*w_[:,None]; print('   bare scalp in the hair painted over',int((w_>.5).sum()))
        elif p['kind']=='eye': C,r=p['C']; d=nrm(P-C); gx,gy=p['gaze'] if p.get('gaze') is not None else (0,0); a_,b_=np.arcsin(gx),np.arcsin(gy); R1=np.array([[np.cos(a_),0,-np.sin(a_)],[0,1,0],[np.sin(a_),0,np.cos(a_)]]); R2=np.array([[1,0,0],[0,np.cos(b_),-np.sin(b_)],[0,np.sin(b_),np.cos(b_)]]); col=eyecolor(d@(R2@R1).T,h,rng); N2=d; ro=np.full(n,.06); met=np.zeros(n); sk=np.zeros(n); col*=(.62+.38*np.clip((.42-d[:,1])/.45,0,1))[:,None]
        elif p['kind']=='tooth': u=ev(np.asarray(p['uvw'])); g=np.abs(((u[:,0]*9.)%1)-.5)*2; line=np.clip((g-.90)/.10,0,1); col=np.array([.72,.66,.54])[None]*(1-.55*line)[:,None]; gum=np.clip((u[:,1]-.62)/.08,0,1)[:,None]; col=col*(1-gum)+np.array([.32,.07,.07])*gum; N2=N; ro=np.full(n,.18); met=np.zeros(n); sk=gum[:,0]*.8
        else: col,N2,ro,met,sk=p['fn'](P,N,ev(p['uvw']) if p.get('uvw') is not None else None)
        base[yy,xx]=np.clip(col,0,1); nrmm[yy,xx]=N2; mat[yy,xx]=np.stack([np.ones(n),ro,np.where(met>.5,1.,.5*sk)],1); have[yy,xx]=True; p['tex']=(yy,xx,P,N)
    P=np.vstack([p['tex'][2] for p in parts]); N=np.vstack([p['tex'][3] for p in parts]); yy=np.concatenate([p['tex'][0] for p in parts]); xx=np.concatenate([p['tex'][1] for p in parts]); s_=np.random.default_rng(0).choice(len(P),min(len(P),240000),replace=False); ao=occlusion(P[s_],N[s_],XX,FF,n=72,R1=.42,res=900); d,j=cKDTree(np.column_stack([P[s_],N[s_]*.05])).query(np.column_stack([P,N*.05]),k=4,workers=2); w=1/(d+.002); a=(ao[j]*w).sum(1)/w.sum(1); lf=np.concatenate([p['lidw']*.80 if p.get('lidw') is not None else np.full(len(p['tex'][0]),.72 if p['kind']=='tooth' else 0.) for p in parts]); mat[yy,xx,0]=np.maximum(a,lf); out={'base':bleed(base,have),'nrm':bleed(nrmm,have),'mat':bleed(mat,have),'have':have}; print('   baked head',round(time.time()-t0,1),'s, used',round(have.mean(),2)); return parts,out
