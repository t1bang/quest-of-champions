# run.py id [...] : bake fighters to bin/<id>.b73 (gzip). preview with --view
import sys; sys.path.insert(0,'/home/claude/w73/bake'); from fighter import *
JKT={'leather':(4,.0145,1.05,1.6e-6),'bomber':(2,.0135,1.12,2.5e-6),'track':(2,.0120,1.08,3e-6),'shirt':(2,.0095,1.06,3e-6),'suit':(2,.0135,1.03,1.2e-6),'hoodie':(8,.0135,1.12,2e-6),'puffer':(2,.0200,1.14,1.0e-6),'denim':(2,.0145,1.06,1.4e-6),'gi':(2,.0125,1.14,1.8e-6),'sweat':(8,.0120,1.12,2.4e-6),'knit':(8,.0105,1.06,3e-6)}
def skinflex(s,X,N,th,male):
    """muscles bunch when the elbow closes"""
    Y=X.copy()
    for S,x in(('R',-1),('L',1)):
        A=s.b.bind['Arm'+S]; q=(s.x*x>0)&(s.aw>.2); f=-(N[q]@A[1][:,2]); t=s.arm[q]; u=np.clip(th[S]/115,0,1.15); d=(.011 if male else .006)*u*np.exp(-((t-.55)/.17)**2)*np.clip(f+.15,0,1)+(.0045 if male else .002)*u*np.exp(-((t-1.22)/.14)**2); Y[q]+=N[q]*(d*sm(.2,.8,s.aw[q]))[:,None]
    return Y
def mush(s,X,P,it=14):
    T=dqblend(prune(s.W),s.b,P.M); S0=smooth(X,s.F,it,.5); return dqun(T,smooth(dqdo(T,X),s.F,it,.5))+(X-S0)
def gloves(l,s,u,g):
    """padded fight gloves built on the real hand: open fingers, wrapped wrist"""
    W=s.W[u]; hd=W[:,[SI['HandR'],SI['HandL']]].sum(1); fb=W[:,[SI[f+q] for f in FING for q in 'RL']].sum(1); fp=W[:,[SI[f+q+'PIP'] for f in FING for q in 'RL']].sum(1); t=s.arm[u]; m=np.maximum(sm(.35,.55,hd+fb+.55*fp),sm(1.76,1.79,t)*(s.aw[u]>.5)); m=np.where(fb+fp+hd<.02,sm(1.76,1.79,t)*(s.aw[u]>.5),m); on=m>.5; back=0*m
    for S,x in(('R',-1),('L',1)): q=s.x[u]*x>0; R=s.b.bind['Hand'+S][1]; back[q]=np.clip(-x*-1*(l.N[q]@R[:,0]),0,1) if S=='R' else np.clip(l.N[q]@R[:,0],0,1)
    back=np.where(s.x[u]<0,np.clip(-(l.N@s.b.bind['HandR'][1][:,0]),0,1),np.clip(l.N@s.b.bind['HandL'][1][:,0],0,1)); th=m*(.0035+.0095*back*sm(.2,.6,hd+fb)+.0025*(t>1.76)*(hd<.3)); 
    l.V=l.V+l.N*th[:,None]; l.K=[k+n*th[:,None] for k,n in zip(l.K,l.KN)]; c=np.array(g['col']); l.C[on]=c; l.kind[on]=4; band=(t>1.80)&(t<1.93)&(hd<.45)&on; l.C[band]=np.array(g.get('band',c*.45)); l.cr=np.where(on,l.cr*.5,l.cr)
def regions(l,b,shirt):
    X=l.V; ax=np.abs(X[:,0]); y=X[:,1]; sj=np.where(X[:,0:1]>0,b.J['ShoulderL'],b.J['ShoulderR']); d=np.linalg.norm(X-sj,axis=1); aw=(np.abs(l.code)==1); a=np.where(aw,1.,sm(.34,.13,d)*sm(.0,.07,ax)); lw=l.W[:,[SI[n+q] for q in 'RL' for n in('Leg0','Leg1','Shin','Ankle','Toe')]].sum(1)
    if aw.any() and (~aw).any():
        # where sleeve meets body both sides must follow the same pose blend, or the armhole tears open
        from scipy.spatial import cKDTree
        ab=sm(.34,.13,d)*sm(.0,.07,ax); mix=np.zeros(len(X),bool); f=l.F; k=aw[f]; e=f[k.any(1)&~k.all(1)]; mix[np.unique(e)]=True; dd,_=cKDTree(X[~aw]).query(X); mix|=dd<2e-5; q=mix&aw
        if q.any(): ds,_=cKDTree(X[q]).query(X[aw]); a[aw]=ab[aw]+(1-ab[aw])*sm(0,.085,ds)
    g=np.maximum(sm(.15,.75,lw),sm(1.03,.93,y))*sm(.0,.07,ax) if not shirt else sm(1.05,.95,y)*sm(0,.08,ax)*.8; g=np.where(aw,0,g); g=np.minimum(g,1-a); return a,g
def cuffs(pl,S,b,over):
    """trouser hems and boot shafts never share the same space: over the boot, or tucked into it"""
    from scipy.ndimage import gaussian_filter,maximum_filter
    for sd,x in(('R',-1),('L',1)):
        A=b.bind['Ankle'+sd][0]; K=b.bind['Shin'+sd][0]; u=nrm((K-A)[None])[0]; e1=nrm((np.array([0,0,1.])-u*u[2])[None])[0]; e2=np.cross(u,e1)
        def pol(X): d=X-A; h=d@u; a,c=d@e1,d@e2; return h,np.arctan2(c,a),np.hypot(a,c)
        q=(S.V[:,0]*x>0); h,t,rr=pol(S.V[q]); k=h>.015
        if k.sum()<40: continue
        hm=float(np.quantile(h[k],.985)); nb=max(3,int(hm/.012)+1); R=np.zeros((nb,24)); np.maximum.at(R,(np.clip((h[k]/.012).astype(int),0,nb-1),((t[k]+np.pi)/(2*np.pi)*24).astype(int)%24),rr[k])
        for _ in range(6): R=np.where(R<=0,maximum_filter(R,3,mode=('nearest','wrap')),R)
        R=gaussian_filter(R,.7,mode=('nearest','wrap')); out=[]
        for X in [pl.V]+pl.K:
            m=(X[:,0]*x>0); h,t,rr=pol(X); g=m&(h>-.06)&(h<hm+.05)&(rr<.22); i=np.clip(h/.012-.5,0,nb-1); j=(t+np.pi)/(2*np.pi)*24-.5; i0=np.floor(i).astype(int); i1=np.minimum(i0+1,nb-1); j0=np.floor(j).astype(int); fi=i-i0; fj=j-j0; Z=(R[i0,j0%24]*(1-fj)+R[i0,(j0+1)%24]*fj)*(1-fi)+(R[i1,j0%24]*(1-fj)+R[i1,(j0+1)%24]*fj)*fi
            w=sm(hm+.045,hm+.004,h)*g if over else sm(hm+.004,hm-.012,h)*g; tg=np.maximum(rr,Z+.0065) if over else np.minimum(rr,np.maximum(Z-.008,.02)); dr=(tg-rr)*w; ax=A+h[:,None]*u; dirn=(X-ax)/np.maximum(1e-6,rr)[:,None]; out.append(X+dirn*dr[:,None])
        pl.V=out[0]; pl.K=out[1:]
def tuck(a,o,depth=.0055):
    """push layer a under layer o in every pose layer, except where o is open"""
    F=o.F if not hasattr(o,'inner') else o.F[~o.inner[o.F].any(1)]; out=[]
    for X,Y in zip([a.V]+a.K,[o.V]+o.K):
        N=vnorm(Y,F); t,ba,d=nearest(Y,F,X,maxd=.06); f=F[np.maximum(t,0)]; ip=lambda A:np.einsum('vk,vkj->vj' if A.ndim>1 else 'vk,vk->v',ba,A[f]); n=nrm(ip(N)); sd=((X-ip(Y))*n).sum(1); w=sm(.004,.022,ip(o.hem))*(t>=0); mv=np.where(sd>-depth,-(sd+depth),0)*w; D=smooth(n*mv[:,None],a.F,2,.5); out.append(X+np.where(np.abs(D).sum(1)[:,None]>np.abs(n*mv[:,None]).sum(1)[:,None],D,n*mv[:,None]))
    a.V=out[0]; a.K=out[1:]; return a
def bake(id,verbose=1):
    t0=time.time(); o=Old(id); C=CAST[id]; male=not o.prof['female']; b=build(J=o.J,**bodyspec(id,o)); s=Fit(b,2); s.o=o; log=lambda *a:print(id,round(time.time()-t0,1),*a,flush=True) if verbose else None
    B=Pose(b,fk(GUARD[id],b.J),h=.008); keys=[Pose(b,key(GUARD[id],b.J,k,b),h=.009) for k in range(NK)]; Po=oldrest(o,b); log('poses'); L=[]; hosts={}; edge=edgeline(o); Rs=s.S@Po
    cov=np.zeros(len(s.V),bool); deep=np.zeros(len(s.V))
    def cover(l,m=.028):
        q=l.g.S.tocoo(); k=q.data>.999; cov[q.col[k]]|=l.hem[:l.n0][q.row[k]]>m; np.maximum.at(deep,q.col[k],l.hem[:l.n0][q.row[k]])
    # pants
    bk,bo=C['bottom']; pcol,pk=shellcolor(o,3,{5544,6048}); hc,_=shellcolor(o,4,{4320}); pcol=np.array(bo['col']) if 'col' in bo else pcol if pcol is not None else hc
    if bk=='short' and bo.get('under'):
        u=pants(s,'tight',cut=bo['under'] if bo['under']>1.01 else 1.9); u.thick[:]=.0035; drape_all(s,u,B,keys,6e-6); uc=np.array(bo.get('ucol',[.012,.012,.016])); l=cloth_layer(s,u,Po,2,3,uc,band=None); l.simp=4200; L.append(l); cover(l)
    if bk=='short' and hc is not None and pk is None: pcol=hc
    p=pants(s,bk,fit=bo.get('fit',1.),cut=bo.get('len')); 
    if bk=='short' and bo.get('under'): p.thick+=.004
    drape_all(s,p,B,keys,bo.get('bend',2.0e-6)); l=cloth_layer(s,p,Po,bo.get('kind',KIND.get(pk,2)),3,pcol); l.tag=np.where(np.abs(l.code)==2,3,4); l.simp=bo.get('n',9000); l.bias=.45*sm(.020,.005,l.hem)*sm(.90,.98,l.V[:,1]); L.append(l); hosts['pants']=l; cover(l); log('pants')
    # tops
    tc,tk=shellcolor(o,1,{12672}); 
    if tc is None: tc,tk=shellcolor(o,5,{12672,11088})
    ic=med(o,find(o,'Chest',4800)); nt=len(C['tops'])
    for i,(kd,k) in enumerate(C['tops']):
        inner=i<nt-1; col=np.array(k['col']) if 'col' in k else (ic if inner and ic is not None else tc); mat=k.get('mat'); fit=k.get('fit',1.); opn=False
        if kd=='jacket':
            kk,th,f0,bd=JKT[mat]; opn=bool(k.get('open')) ; ed_=(edge[0],np.maximum(edge[1],k['gap'])) if k.get('gap') and edge is not None else edge; cl=k.get('collar','none'); nk={'lapel':'v','shirt':'shirt','stand':'stand','hood':'hood','rib':'crew','none':'crew','gi':'gi'}[cl]; 
            g=jacket(s,Po,o,ribhem=(mat in('bomber','track','hoodie','sweat') and not k.get('crop')) or bool(k.get('tuck')),tuck=k.get('tuck',0),hem=k.get('hem',{'bomber':1.005,'track':.985,'hoodie':.975 if not inner else 1.03,'leather':.985,'puffer':.985,'denim':.985,'shirt':.955 if not inner else 1.03}.get(mat,.955)),open=k.get('open',0) if opn else 0,sleeve=k.get('sleeve',1.9),fit=f0*fit,thick=th+(.004 if i else 0),neck=nk,edge=ed_ if opn else None,long=k.get('long',0),crop=k.get('cropy',.20 if k.get('crop')==1 else .14 if k.get('crop') else 0),cuffs=k.get('cuffs',cl!='shirt' and mat not in('suit','gi')),arm=k.get('arm',dict(gi=.95,suit=.92,puffer=.94).get(mat,.88))); kind=k.get('kind',kk)
        else:
            bd=k.get('bend',1.3e-6); kind=k.get('kind',{'leather':4,'knit':8,'sweat':8}.get(mat,KIND.get(tk,2) if not inner else 2)); 
            if kd in('cut',): g=tee(s,sleeve=0,neck=k.get('neck','crew'),fit=fit,hem=.985,waist=.92,thick=.006)
            elif kd=='tee': g=tee(s,sleeve=k.get('sleeve',.62),neck=k.get('neck','crew'),fit=fit,hem=k.get('hem',.975 if not inner else 1.035),waist=.92,thick=.006)
            elif kd=='long': g=tee(s,sleeve=1.88,neck=k.get('neck','crew'),fit=k.get('fit',1.05),hem=k.get('hem',.965),waist=.93,thick=.0075)
            elif kd=='crop': g=tee(s,sleeve=k.get('sleeve',.55),neck='crew',fit=.98,hem=1.13,waist=.9,thick=.005)
            elif kd=='bra': g=bra(s,**k)
            elif kd=='tank': g=tank(s,fit=fit,hem=.975 if not inner else k.get('hem',1.035))
            if kd in('cut','tee','long','tank'): g.thick=g.thick+.017*sm(1.16,1.09,g.X0[:,1])*(g.aw<.3)
            if i: g.thick+=.004
        drape_all(s,g,B,keys,bd,mu=.5 if kd=='jacket' else .4); iron(s,g,B,keys) if kd in('tee','cut','tank','long') and not inner and k.get('press',1) else None; long_=bool(k.get('tails')) and not inner; l=cloth_layer(s,g,Po,kind,1,col,band=k.get('band',(.016,.0016)),lipd=.018 if kd=='jacket' else .012) if not long_ else coat(s,g,Po,B,keys,kind,col,**(k['tails'] if isinstance(k['tails'],dict) else {})); l.tag=np.where(np.abs(l.code)==1,2,1) if not inner else np.full(len(l.V),5); l.simp=l.simp if long_ else k.get('n',11500 if kd=='jacket' else 9800); l.cull=np.concatenate([g.X0[:,1],np.zeros(len(l.V)-len(g.X0))])>1.079 if k.get('tuck') else None; l.open=opn; l.outer=not inner; l.bias=None if inner else .5*sm(.024,.006,l.hem)*(1. if kd in('tank','bra') else np.where((np.abs(l.code)==3)&((l.V[:,1]>1.0)&(l.hem<.05) if kd=='jacket' else (l.V[:,1]>1.50)&(np.abs(l.V[:,0])<.14)),0.,1.))   # a cloth edge always wins over the skin beside it, except where a collar or lapel lies on top
        if inner:
            # only what shows through the opening
            R=l.rest; xe=np.interp(R[:,1],edge[0],edge[1])+.035 if edge is not None else np.full(len(R),.16); vis=((R[:,2]>-.02)&(np.abs(R[:,0])<xe))|(R[:,1]>1.575); l.cull=vis|((np.abs(l.code)==1)&(l.V[:,1]*0+np.r_[g.arm,g.arm[np.unique(boundary(g.F))],g.arm[np.unique(boundary(g.F))]][:len(l.V)]>C['tops'][-1][1].get('sleeve',.62)-.12)) if k.get('sleeves') else vis; l.simp=6200 if k.get('sleeves') else 4600; l.bias=np.full(len(l.V),-.55)
        hosts['inner' if inner else 'top']=l; L.append(l); cover(l,.085 if kd in('cut','tank','bra') else .05 if kd in('tee','crop') else .03); log(kd,len(g.X))
        # neck pieces
        ck=k.get('collar') if kd=='jacket' else {'polo':'shirt'}.get(k.get('neck'),'rib' if kd in('tee','long','crop','cut') and k.get('neck','crew') in('crew','v','jersey') else None); cc=np.array(k.get('ccol',col*(.80 if ck=='rib' else 1.)))
        if ck in('rib','stand','shirt','hood') and not(kd!='jacket' and ck=='rib' and inner and False):
            closed=(not opn) and ck in('rib',); parts=[]
            for X in [g.X]+g.K:
                N=vnorm(X,g.F); r=collar(g,s,ck,X,N,closed=(not opn) if ck in('rib','hood') else (False if opn else True),h=k.get('ch'),opt=dict(gap=k.get('cgap',0))); V,F,ix=r; V=fold_out(V,F,X,g.F,lift=.0025) if ck in('shirt','hood') else V; parts.append((V,F,ix))
            e=extra_layer(l,parts,kind,1 if not inner else 5,cc); e.collar=ck; e.hem[:]=.03; L.append(e)
            if ck in('stand','hood','shirt'): 
                up=sm(.0,.06,e.V[:,1]-b.J['Neck'][1]+.02)[:,None]*(.35 if ck!='hood' else .15); e.W=e.W*(1-up); e.W[:,SI['Neck']]+=up[:,0]
        if ck=='lapel' and opn:
            bd_=np.unique(boundary(g.F)); 
            for sd in(-1,1):
                R=g.T@Po; q=bd_[(np.sign(R[bd_,0])==sd)&(R[bd_,2]>.02)&(g.aw[bd_]<.3)&(R[bd_,1]>1.02)&(R[bd_,1]<1.64)&(np.abs(R[bd_,0])<.24)]; parts=[lapel(g,X,vnorm(X,g.F),q,sd,w0=k.get('lw',.078),y0=k.get('ly',1.24),biker=mat=='leather') for X in [g.X]+g.K]
                if parts[0] is not None: parts=[(fold_out(V,F,X,g.F,lift=.003),F,ix) for (V,F,ix),X in zip(parts,[g.X]+g.K)]; e=extra_layer(l,parts,kind,1,np.array(k.get('lcol',col))); e.hem[:]=.03; L.append(e)
            parts=[]
            for X in [g.X]+g.K: V,F,ix=collar(g,s,'shirt',X,vnorm(X,g.F),closed=False); parts.append((fold_out(V,F,X,g.F,lift=.003),F,ix))
            e=extra_layer(l,parts,kind,1,np.array(k.get('lcol',col))); e.hem[:]=.03; L.append(e)
    if 'inner' in hosts and 'top' in hosts: tuck(hosts['inner'],hosts['top'],.007); log('tuck')
    # what the shirt hides of the trousers is never drawn
    if 'top' in hosts and hosts['top'].V[:,1].min()<1.06 and not C['tops'][-1][1].get('tuck'):
        t_=hosts['top']; hy=t_.hemy if hasattr(t_,'hemy') else float(np.median(t_.V[(t_.hem<1e-6)&(np.abs(t_.code)==3)&(t_.V[:,1]<1.12),1])) if ((t_.hem<1e-6)&(np.abs(t_.code)==3)&(t_.V[:,1]<1.12)).any() else 9; pl=hosts['pants']; pl.cull=pl.V[:,1]<hy+.140; pl.bias=0*pl.bias-.9*sm(hy-.015,hy+.012,pl.V[:,1])   # what sits just under the shirt hem stays behind it
    # skin
    head=s.W[:,SI['Head']]; ft=sum(s.W[:,SI[n+q]] for q in 'RL' for n in('Ankle','Toe')); keep=~cov[s.F].all(1)&(head[s.F]<.72).all(1)&(ft[s.F]<.30).all(1); u,i=np.unique(s.F[keep],return_inverse=True); sk=None
    for q in range(len(o.parts)):
        if o.parts[q][1]=='skin' and o.parts[q][4] in(7056,2520,4536): sk=np.median(o.C[o.pid==q],0); break
    if sk is None: sk=np.median(o.C[(np.round(o.S[:,0])==1)&(o.S[:,1]<.5)],0)
    if 'skin' in C: sk=np.array(C['skin'])
    th=lambda G:{q:features(G,b)['arm'+q][3] for q in 'RL'}
    near_=np.zeros(len(s.V),bool); near_[u]=True
    for _ in range(9): near_[np.unique(s.F[near_[s.F].any(1)])]=True
    v=np.where(near_)[0]; mp=-np.ones(len(s.V),int); mp[v]=np.arange(len(v)); sf=mp[s.F[near_[s.F].all(1)]]; uu=mp[u]
    class Sub: pass
    q=Sub(); q.b=b; q.F=sf; q.W=s.W[v]; q.x=s.x[v]; q.aw=s.aw[v]; q.arm=s.arm[v]; full=[mush(q,skinflex(q,s.V[v],s.N[v],th(P.G),male),P) for P in [B]+keys]; SK=layer(full[0][uu],i.reshape(-1,3),s.W[u],oldcoords(o,b,s.V[u],s.W[u]),1,0,sk,N=vnorm(full[0],sf)[uu],vscale=1.); nn_,cc_=facing(full,sf,q.W,[B]+keys,b,0,8,2.6); SK.N=nn_[0][uu]; SK.cr=cc_[0][uu]; SK.K=[f[uu] for f in full[1:]]; SK.KN=[f[uu] for f in nn_[1:]]; SK.KC0=[f[uu] for f in cc_[1:]]; SK.sway=np.zeros(len(u)); dp=deep[u]; ins=.0085*sm(.0005,.012,dp)[:,None]; SK.V=SK.V-SK.N*ins; SK.K=[k-n*ins for k,n in zip(SK.K,SK.KN)]; SK.bias=-sm(.0005,.008,dp); kd_,kw_=C['tops'][-1] if C['tops'] else ('',{}); sl_=kw_.get('sleeve',{'tee':.62,'crop':.55,'jacket':1.9,'long':1.9}.get(kd_,0)); SK.bias=np.maximum(-1,SK.bias-(.55*sm(sl_+.32,sl_+.05,s.arm[u])*(s.aw[u]>.5)*(dp<.0005) if .3<sl_<1.2 else 0)); SK.simp=C.get('skn',11000); gloves(SK,s,u,C.get('gloves')) if C.get('gloves') else None; L.append(SK); hosts['skin']=SK; log('skin',len(u))
    # shoes and carried details
    import prints as PRN; bk_,fr_=PRN.pick(o.parts,C); fr_=[] if C.get('nofront') else fr_; inked_=set(bk_+fr_); b.prn={}
    if bk_: b.prn['b']=PRN.draw(o,bk_,-1)
    if fr_: im_,bx_=PRN.draw(o,fr_,1); b.prn['f']=(im_,bx_+[5. if 'inner' in hosts and abs(bx_[0])<.075 else 1.])
    keepk=set(C.get('keep',())); drop=set(C.get('drop',())); jk=any(k=='jacket' for k,_ in C['tops']); ids=[]
    tl=[k for k,_ in C['tops']]; longs=any((kd=='jacket' and kk_.get('sleeve',1.9)>1) or kd=='long' for kd,kk_ in C['tops']); short_top=not C['tops'] or tl==['bra'] or 'crop' in tl or any(kk_.get('crop') for _,kk_ in C['tops']); belt=C.get('belt',short_top)
    for i_,p_ in enumerate(o.parts):
        bone,kd,tg,st,n,bb,c=p_; r=region(bone); dm=max(bb[3]-bb[0],bb[4]-bb[1],bb[5]-bb[2]); mx=max(c)
        if i_ in inked_: continue
        if i_ in keepk: ids.append(i_); continue
        if C.get('nodetail') and r=='torso': continue
        if r=='torso' and kd in('cloth','knit','leather') and n>3500: continue   # the old shell itself
        if r=='torso' and kd=='metal' and dm>.25 and not C.get('vest') and any(k=='jacket' and v.get('open') for k,v in C['tops']): continue
        if C.get('nopanel') and r in('torso','armR','armL','arm') and kd in('cloth','knit','leather','skin','rubber') and dm>.045 and not(bone.startswith('Fore') and bb[4]<-.20 and n<=900 and tg==0): continue
        if C.get('pat') in('paisley','floral','kente','racer','denimcamo','referee') and kd in('cloth','knit','leather') and (r=='torso' or r[:3]=='arm'): continue
        if C.get('pat')=='sequin' and n in(12,24) and (r=='torso' or r[:3]=='arm'): continue
        if (n in DROP and st!='seg') or r=='other' or i_ in drop or (tg in(50,51,52) and (n>400 or dm>.07) and kd!='metal'): continue
        if st=='seg' and (n>1400 and tg in(1,2,3,4,5) and kd!='gold' or kd=='skin' or r[:3]=='leg' or tg==7): continue
        if bone.startswith('Hand') or any(bone.startswith(f) for f in FING):
            if not(C.get('gloves') and kd in('leather','rubber','cloth','knit')): continue
        elif r[:3]=='arm':
            if kd=='skin' and mx>.10: continue
            if st=='seg' and kd=='cloth' and n<100: continue
            if kd not in('gold','metal') and longs: continue
            wrist=bone.startswith('Fore') and bb[4]<-.20 and n<=900 and tg==0
            if kd in('cloth','knit','leather') and st in('BPtw','kit') and not longs and dm>.055 and not wrist: continue
        elif r[:3]=='leg':
            if not C.get('legkeep') or not(dm<.17 and mx>.28): continue
        elif r=='torso':
            if kd=='skin': continue
            if bone=='Pelvis' and not belt: continue
            if jk and tg in(1,5) and n in JACK: continue
            if tg in(1,5) and kd in('cloth','knit') and mx<.03 and dm>.05 and tc is not None and float(np.max(np.abs(np.sqrt(np.clip(c,0,1))-np.sqrt(np.clip(np.array(C['tops'][-1][1].get('col',tc)) if C['tops'] else tc,0,1)))))<(.20 if float(np.max(tc))>.40 else 9): continue
            if st=='seg' and n<60: continue
        ids.append(i_)
    foot=[q for q in ids if region(o.parts[q][0]).startswith('foot')]; det=[q for q in ids if not region(o.parts[q][0]).startswith('foot')]
    # watches, bracelets and headphones are hard: they keep their shape and only change size
    ri=[q for q in det if o.parts[q][0].startswith('Forearm') and o.parts[q][1] in('gold','metal') and o.parts[q][5][4]<-.12]
    if ri: det=[q for q in det if q not in ri]; L.append(rings(o,b,s,hosts['top'] if longs else hosts['skin'],ri)); log('rings',len(ri))
    if C.get('ring'): be=[q for q in C['ring']]; det=[q for q in det if q not in be]; L.append(ring(o,b,s,hosts['top'] if C.get('over') else hosts['pants'],be,over=C.get('over'))); log('belt',len(be))
    if C.get('gear'): ge=[q for q in range(len(o.parts)) if q in set(C['gear'])]; det=[q for q in det if q not in ge]; g_=gear(o,b,s,hosts[C.get('gearhost','top')],ge,plate=False); L.append(g_); log('gear',len(ge))
    if C.get('vest'):
        ge=[q for q in det if o.parts[q][3]=='forge' and region(o.parts[q][0])=='torso']; det=[q for q in det if q not in ge]; L.append(gear(o,b,s,hosts['top'],ge)); log('gear',len(ge))
    if det: D=details(o,b,s,Po,hosts,det,edge); L.append(D) if D is not None else None; log('details',len(det),[(q,o.parts[q][1],o.parts[q][3],o.parts[q][4]) for q in det if region(o.parts[q][0])=='torso'][:60])
    if foot: S_=shoes(o,b,foot); L.append(S_)
    if foot:
        pl=hosts['pants']; hi=S_.V[:,1]>np.minimum(.15,S_.V[:,1].max()-.03); 
        if hi.sum()>30:
            t,ba,d=nearest(pl.V,pl.F,S_.V[hi],maxd=.12); f=pl.F[np.maximum(t,0)]; Nq=vnorm(pl.V,pl.F); sd=np.where(t>=0,((S_.V[hi]-np.einsum('vk,vkj->vj',ba,pl.V[f]))*nrm(np.einsum('vk,vkj->vj',ba,Nq[f]))).sum(1),-.01); out=float((sd>.002).mean()); low=pl.g.leg if hasattr(pl,'g') else None
            lg=np.r_[low,np.full(len(pl.V)-len(low),low.max())] if low is not None else np.zeros(len(pl.V)); up=sm(1.50,1.66,lg)*(np.abs(pl.code)==2); S_.bias=np.zeros(len(S_.V))
            cuffs(pl,S_,b,out<=.5)
            if out>.5:
                pl.bias=getattr(pl,'bias',0)+(-up); S_.bias[hi]=.6; kp=np.ones(len(pl.V),bool)
                # trouser legs end a hand's breadth inside the boot, so a bent ankle never pushes them through the leather
                for sd,x in(('R',-1),('L',1)):
                    A_=b.bind['Ankle'+sd][0]; ax=nrm((b.bind['Shin'+sd][0]-A_)[None])[0]; sh=(S_.V-A_)@ax; q=(S_.V[:,0]*x>0)&(sh>.015)
                    if q.sum()>40: h_=(pl.V-A_)@ax; kp&=~((pl.V[:,0]*x>0)&(h_<np.quantile(sh[q],.985)-.045)&(np.linalg.norm(pl.V-A_-h_[:,None]*ax,axis=1)<.17))
                pl.cull=kp if getattr(pl,'cull',None) is None else pl.cull&kp
            else: pl.bias=getattr(pl,'bias',0)+(up); S_.bias[hi]=-.9
            log('boots',round(out,2))
    st_=strays(o,b,s,hosts,C); L.append(st_) if st_ is not None else None
    return o,b,s,Po,L,B,keys
def rings(o,b,s,l,ids):
    """one rigid piece per wrist, sized to the arm or the sleeve it sits on"""
    E=[]
    for sd in 'RL':
        q=[i for i in ids if o.parts[i][0]=='Forearm'+sd]
        if not q: continue
        u,F=o.sel(q); p,R=b.bind['Fore'+sd]; X=o.P[u]-o.J['Forearm'+sd]; y0,y1=X[:,1].min(),X[:,1].max(); r=np.hypot(X[:,0],X[:,2]); ro=np.quantile(r,.10); cen=[]; rn=[]
        for V in [l.V]+(l.K if l.K is not None else []):
            Y=(V-p)@R; m=(Y[:,1]>y0-.008)&(Y[:,1]<y1+.008)&(np.hypot(Y[:,0],Y[:,2])<.13)&((V[:,0]>0)==(sd=='L'))
            if m.sum()>8: c=np.array([(np.quantile(Y[m,k],.97)+np.quantile(Y[m,k],.03))/2 for k in(0,2)]); cen.append(c); rn.append(np.quantile(np.hypot(Y[m,0]-c[0],Y[m,2]-c[1]),.90))
        c=cen[0] if cen else np.zeros(2); k=np.clip((max(rn[0],np.median(rn))+.0035)/max(ro,1e-3),.70,1.5) if rn else 1.; Z=np.stack([X[:,0]*k+c[0],X[:,1],X[:,2]*k+c[1]],1); W=np.zeros((len(u),len(SLOTS))); W[:,SI['Fore1'+sd]]=1; E.append((Z@R.T+p,F,W,o.P[u],o.C[u],o.N[u]@R.T,np.round(o.S[u,0]).astype(int)))
    n=0; FF=[]
    for e in E: FF.append(e[1]+n); n+=len(e[0])
    e=layer(np.concatenate([x[0] for x in E]),np.concatenate(FF),np.concatenate([x[2] for x in E]),np.concatenate([x[3] for x in E]),3,20,np.concatenate([x[4] for x in E]),N=np.concatenate([x[5] for x in E])); e.kind=np.concatenate([x[6] for x in E]); e.cr[:]=0; e.K=None; e.sway=np.zeros(n); e.simp=5200; e.hard=True; e.bias=np.full(n,.25); return e
def ring(o,b,s,l,ids,over=None):
    """a belt: bent round the real waist and carried by it in every pose layer. over = height on the outer cloth, otherwise it sits on the trouser waistband"""
    from scipy.ndimage import gaussian_filter1d
    u,F=o.sel(ids); P=o.P[u]; pid=o.pid[u]; big=max(ids,key=lambda q:np.ptp(o.P[o.pid==q][:,0])); R_=P[pid==big]; z0=(R_[:,2].min()+R_[:,2].max())/2; yc=(R_[:,1].min()+R_[:,1].max())/2; nb=72; cir=lambda A,sg:gaussian_filter1d(A,sg,axis=0,mode='wrap'); at=lambda T,a:(lambda k:(lambda i:T[i%nb]*(1-(k-i))[:,None]+T[(i+1)%nb]*(k-i)[:,None])(np.floor(k).astype(int)))((a+np.pi)/(2*np.pi)*nb-.5)
    def fill(A,m):
        k=np.where(m)[0]; return np.stack([np.interp(np.arange(nb),np.r_[k-nb,k,k+nb],np.r_[A[k,j],A[k,j],A[k,j]]) for j in range(A.shape[1])],1)
    a=np.arctan2(P[:,0],P[:,2]-z0); r=np.hypot(P[:,0],P[:,2]-z0); ri=np.full((nb,1),np.nan); ra=np.arctan2(R_[:,0],R_[:,2]-z0); rr=np.hypot(R_[:,0],R_[:,2]-z0); bi=np.clip(((ra+np.pi)/(2*np.pi)*nb).astype(int),0,nb-1)
    for j in range(nb):
        if (bi==j).any(): ri[j]=rr[bi==j].min()
    ri=cir(fill(ri,~np.isnan(ri[:,0])),1.2); dr=r-at(ri,a)[:,0]
    inn=getattr(l,'inner',np.zeros(len(l.V),bool)); X=l.V; tor=np.abs(l.code)==3 if over else np.ones(len(X),bool)
    if over: hq=(~inn)&tor&(np.abs(X[:,1]-over)<.013); off=0.
    else: top=X[(l.hem<1e-6)&~inn,1].max(); hq=(~inn)&(l.hem<.004)&(X[:,1]>top-.06); off=-.014
    zc=(X[hq,2].min()+X[hq,2].max())/2; ha=np.arctan2(X[hq,0],X[hq,2]-zc); hi=np.clip(((ha+np.pi)/(2*np.pi)*nb).astype(int),0,nb-1); cnt=np.bincount(hi,minlength=nb); mean=lambda A:cir(fill(np.stack([np.bincount(hi,A[:,j],minlength=nb) for j in range(A.shape[1])],1)/np.maximum(1,cnt)[:,None],cnt>0),1.4)
    W=at(mean(l.W[hq]),a); W/=W.sum(1,keepdims=True); out=[]
    for Y in [l.V]+l.K:
        Q=Y[hq]; c=mean(Q); t=nrm(np.roll(c,-1,0)-np.roll(c,1,0)); up=np.array([0,1.,0]); n=nrm(np.cross(up,t)); n*=np.sign((n*(c-c.mean(0))).sum()); far=np.zeros(nb)
        np.maximum.at(far,hi,((Q-c[hi])*n[hi]).sum(1)); far=gaussian_filter1d(far,1.,mode='wrap'); out.append(at(c,a)+at(n,a)*(dr+.0025+np.clip(at(far[:,None],a)[:,0],0,.02))[:,None]+up*(P[:,1]-yc+off)[:,None])
    e=layer(out[0],F,W,P,2,20,o.C[u]); e.kind=np.round(o.S[u,0]).astype(int); e.K=out[1:]; e.N=vnorm(out[0],F); e.KN=[vnorm(q,F) for q in e.K]; e.cr[:]=0; e.sway=np.zeros(len(u)); e.simp=4000; e.hard=True; e.code=np.full(len(u),3); e.bias=np.full(len(u),.30); return e
def gear(o,b,s,l,ids,plate=True):
    """stiff kit, such as a plate carrier: moved onto the new chest by one smooth warp, so plates stay flat and webbing stays straight. The shirt goes under it in every pose."""
    from scipy.ndimage import gaussian_filter,maximum_filter
    tor=(np.abs(l.code)==3)&~getattr(l,'inner',np.zeros(len(l.V),bool)); Ft=l.F[tor[l.F].all(1)]; D=smooth(l.V-l.rest,Ft,170,.5); W0=l.W.copy(); arm=[i for i,n in enumerate(SLOTS) if n[:3]=='Arm' or n[:4] in('Fore','Hand') or any(n.startswith(q) for q in FING)]; W0[:,arm]=0; W0/=np.maximum(1e-6,W0.sum(1,keepdims=True)); W0=smooth(W0,Ft,70,.5)
    u,F=o.sel(ids); P=o.P[u]; t,ba,d=nearest(l.rest,Ft,P,maxd=.32); f=Ft[np.maximum(t,0)]; ip=lambda A:np.einsum('vk,vkj->vj',ba,A[f]); V=P+ip(D); W=ip(W0); W/=W.sum(1,keepdims=True); z0=.004
    nt,ny=56,40; ys=(1.02,1.66); cell=lambda X:(((np.arctan2(X[:,0],X[:,2]-z0)+np.pi)/(2*np.pi)*nt).astype(int)%nt,np.clip(((X[:,1]-ys[0])/(ys[1]-ys[0])*ny).astype(int),0,ny-1)); rad=lambda X:np.hypot(X[:,0],X[:,2]-z0)
    lo=np.full((nt,ny),9.); np.minimum.at(lo,cell(V),rad(V)); hi=np.zeros((nt,ny)); tv=np.unique(Ft)
    np.maximum.at(hi,cell(l.V[tv]),rad(l.V[tv]))
    on=lo<8; need=np.where(on&(hi>0),np.clip(hi-.007-lo,0,.04),0); need=maximum_filter(need,(3,3),mode=('wrap','nearest')); need=np.maximum(gaussian_filter(need,(1.6,1.6),mode=('wrap','nearest')),need*.75); need=gaussian_filter(need,(1.,1.),mode=('wrap','nearest'))
    a=(np.arctan2(V[:,0],V[:,2]-z0)+np.pi)/(2*np.pi)*nt-.5; y=np.clip((V[:,1]-ys[0])/(ys[1]-ys[0])*ny-.5,0,ny-1.001); i0=np.floor(a).astype(int); fa=a-i0; j0=y.astype(int); fy=y-j0; g=lambda i,j:need[i%nt,np.minimum(j,ny-1)]; pu=(g(i0,j0)*(1-fa)+g(i0+1,j0)*fa)*(1-fy)+(g(i0,j0+1)*(1-fa)+g(i0+1,j0+1)*fa)*fy; r=np.stack([V[:,0],0*V[:,0],V[:,2]-z0],1); V=V+nrm(r)*pu[:,None]
    e=layer(V,F,W,P,2,20,o.C[u],N=o.N[u]); e.kind=np.round(o.S[u,0]).astype(int); e.cr[:]=0; e.K=None; e.sway=np.zeros(len(u)); e.simp=11000; e.hard=True; e.code=np.full(len(u),3); e.bias=np.full(len(u),.45)
    if not plate: return e
    ci,cj=cell(l.V); under=on[ci,cj]&tor; l.bias=getattr(l,'bias',np.zeros(len(l.V)))-.85*under; from scipy.ndimage import minimum_filter; deep=minimum_filter(on.astype(np.uint8),(5,5),mode=('wrap','nearest'))>0; l.cull=~(deep[ci,cj]&tor); return e
def details(o,b,s,Po,hosts,det,edge):
    """old logos, chains, belts, pockets, zips: re-seated on the new clothes in every pose layer"""
    tot=[]; sh=[i for i,p in enumerate(o.parts) if p[4] in(12672,11088,7056,6552,2520,4536,5544,6048,4320,29376,29472,20280)] or [i for i,p in enumerate(o.parts) if p[3]=='seg' and p[4]>240 and p[2] in(0,1,2,3,4,5)]; su,sF=o.sel(sh); shP=o.P[su]
    def prep(l):
        if hasattr(l,'hi'): return
        F=l.F if not hasattr(l,'inner') else l.F[~l.inner[l.F].any(1)]; Nr=vnorm(l.rest,F); t,ba,d=nearest(shP,sF,l.rest,maxd=.10); pt=np.einsum('vk,vkj->vj',ba,shP[sF[np.maximum(t,0)]]) if len(sF) else l.rest; h=np.where(t>=0,((pt-l.rest)*Nr).sum(1),0); h=smooth(np.clip(h,-.05,.07)[:,None],F,25)[:,0]; l.hi=l.rest+Nr*h[:,None]; l.hN=vnorm(l.hi,F); l.hF=F; l.NV=[vnorm(X,F) for X in [l.V]+l.K]
    for q in det:
        p=o.parts[q]; u,F=o.sel([q]); 
        if len(F)==0: continue
        P=o.P[u]; r=region(p[0]); c=P.mean(0); 
        if r[:3]=='arm': cand=[hosts['top'],hosts['skin']] if 'top' in hosts else [hosts['skin']]
        elif r[:3]=='leg': cand=[hosts['pants'],hosts['skin']]
        elif p[2]==4 or p[0]=='Pelvis': cand=[hosts['pants']]
        else:
            cand=[hosts['top']] if 'top' in hosts else [hosts['skin']]
            if 'inner' in hosts and edge is not None and c[2]>.0 and np.abs(P[:,0]).max()<np.interp(c[1],edge[0],edge[1])+.012: cand=[hosts['inner']]
        best=None
        for l in cand:
            prep(l); sg=np.sign(c[0]) if r[:3] in('arm','leg') else 0; cd=l.code; hf=l.hF[(np.abs(cd[l.hF])>=2).any(1)] if r=='torso' else l.hF[(cd[l.hF]==sg*(1 if r[:3]=='arm' else 2)).any(1)]
            if len(hf)<10: continue
            t,ba,d=nearest(l.hi,hf,P,maxd=.2); ok=(t>=0).mean(); m=np.mean(np.where(t>=0,d,.3)); 
            if best is None or m<best[0]-.004: best=(m,l,hf,t,ba)
        if best is None or (best[0]>.045 and p[1] not in('gold',) and c[1]<1.28 and not CAST[o.prof['id']].get('vest')): print('far',q,p[0],p[1],p[4],None if best is None else round(float(best[0]),3)); continue
        m,l,hf,t,ba=best; f=hf[np.maximum(t,0)]; ip=lambda A:np.einsum('vk,vkj->vj',ba,A[f]); pp=ip(l.hi); n0=nrm(ip(l.hN)); off=((P-pp)*n0).sum(1); tn=P-pp-off[:,None]*n0
        if p[1] in('cloth','knit','leather','rubber') and np.median(off)>.030 and c[1]<1.28 and not CAST[o.prof['id']].get('vest'): print('loose',q,p[0],p[1],p[4],round(float(np.median(off)),3)); continue
        small=np.ptp(P,axis=0).max()<.06; Vs=[]
        if small:
            # small hard pieces stay rigid: seat the centre, turn with the cloth
            k=np.argmin(((P-c)**2).sum(1)); fc=hf[max(t[k],0)]; bc=ba[k]; 
            def fr(X,N): 
                a=X[fc]; n=nrm(bc@N[fc]); e=a[1]-a[0]; e=nrm(e-(e@n)*n); return bc@a,np.stack([e,np.cross(n,e),n],1)
            p0,R0=fr(l.hi,l.hN); 
            for X,N in zip([l.V]+l.K,l.NV): p1,R1=fr(X,N); Vs.append((P-p0)@R0@R1.T+p1+R1[:,2]*.0025)
        else:
            for X,N in zip([l.V]+l.K,l.NV): Vs.append(ip(X)+nrm(ip(N))*(np.maximum(off,-.003)+.0024)[:,None]+tn*.6)
        W=ip(l.W); W/=np.maximum(1e-9,W.sum(1,keepdims=True)); e=layer(Vs[0],F,W,P,KIND.get(p[1],2),20,o.C[u]); e.kind=np.round(o.S[u,0]).astype(int); e.K=Vs[1:]; e.cr[:]=0; e.sway=ip(l.sway[:,None])[:,0] if hasattr(l,'sway') else np.zeros(len(u)); e.code=l.code[f[:,0]]; e.bias=np.full(len(u),.55 if small else 1.); tot.append(e)
    if not tot: return None
    D=Layer(); n=0; D.F=[]
    for e in tot: D.F.append(e.F+n); n+=len(e.V)
    D.F=np.concatenate(D.F)
    for a in('V','N','C','W','rest','kind','tag','hem','seam','cr','ao','code','sway','bias'): setattr(D,a,np.concatenate([getattr(e,a) for e in tot]))
    D.K=[np.concatenate([e.K[k] for e in tot]) for k in range(NK)]; D.simp=5200; D.hard=True; return D
def strays(o,b,s,hosts,C):
    """chains and dreads stay on their own physics bones; chains move out to the new chest"""
    ids=[i for i,p in enumerate(o.parts) if (p[0].startswith('Chain') and not C.get('nochain')) or (p[0].startswith('Hair') and not C.get('nohair'))]
    if not ids: return None
    u,F=o.sel(ids); V=o.P[u].copy(); nm=np.array(o.names)[o.SI[u]]; ex=sorted({n for n in np.unique(nm[o.SW[u]>0]) if n not in BONE2 and not n.startswith('Wear')}); b.extra=[(n,o.J[n]) for n in ex]; W=np.zeros((len(u),len(SLOTS)+len(ex))); at={n:len(SLOTS)+i for i,n in enumerate(ex)}
    for k in range(4):
        for n in np.unique(nm[:,k]):
            q=(nm[:,k]==n)&(o.SW[u][:,k]>0)
            if q.any(): W[q,at[n] if n in at else SI[BONE2.get(n,'Chest')]]+=o.SW[u][q,k]
    ch=np.isin(o.pid[u],[i for i in ids if o.parts[i][0].startswith('Chain')]); hs=[hosts[k] for k in('top','inner') if k in hosts] or [hosts['skin']]
    if ch.any():
        A=[];B_=[];
        for l in hs:
            F_=l.F if not hasattr(l,'inner') else l.F[~l.inner[l.F].any(1)]; F_=F_[(np.abs(l.code[F_])==3).all(1)]; A.append((l,F_))
        P=V[ch]; best=np.full(len(P),9.); push=np.zeros(len(P)); 
        # how far the new cloth stands in front of the old chest at this spot
        for l,F_ in A:
            X=l.V; fr=F_[(X[F_][:,:,2]>.0).all(1)]; Q=X.copy(); Q[:,2]=0; P0=P.copy(); P0[:,2]=0; t,ba,d=nearest(Q,fr,P0,maxd=.10); z=np.einsum('vk,vk->v',ba,X[fr[np.maximum(t,0)]][:,:,2]); ok=(t>=0)&(d<.02); push=np.where(ok,np.maximum(push,z+.011-P[:,2]),push)
        front=P[:,2]>.02; push=np.where(front,np.clip(push,-.02,.10),0); y=P[:,1]; bins=np.linspace(y.min()-.001,y.max()+.001,26); ix=np.digitize(y,bins); sd=P[:,0]>0; g=np.zeros(len(P))
        for s_ in(False,True):
            m=np.array([np.quantile(push[(ix==k)&(sd==s_)&front],.92) if ((ix==k)&(sd==s_)&front).any() else np.nan for k in range(1,27)]); c=(bins[:-1]+bins[1:])/2; c=np.r_[c,c[-1]+.01][:26]; q=~np.isnan(m); 
            if q.sum()>1: mm=np.interp(c,c[q],m[q]); mm=np.convolve(np.pad(mm,2,mode='edge'),np.ones(5)/5,'valid'); g=np.where(sd==s_,np.interp(y,c,mm),g)
        fade=sm(-.06,.05,P[:,2]); V[ch,2]+=g*fade; back=(1-fade)*(P[:,1]>1.55); V[ch,2]-=.012*back; V[ch,1]+=.010*(P[:,1]>1.60)
    e=layer(V,F,W,o.P[u],2,20,o.C[u],N=o.N[u]); e.kind=np.round(o.S[u,0]).astype(int); e.cr[:]=0; e.K=None; e.sway=np.zeros(len(u)); e.simp=C.get('chn',9000); e.hard=True; e.code=np.full(len(u),3); return e
def shoes(o,b,foot):
    u,F=o.sel(foot); V=o.P[u]; W=np.zeros((len(u),len(SLOTS))); X=np.zeros_like(V); Nn=np.zeros_like(V); nm=np.array(o.names)[o.SI[u]]; tw=np.where(np.char.startswith(nm,'Toe'),o.SW[u],0).sum(1)
    for sd in 'RL': q=(V[:,0]>0)==(sd=='L'); p,R=b.bind['Ankle'+sd]; X[q]=(V[q]-o.J['Ankle'+sd])@R.T+p; Nn[q]=o.N[u][q]@R.T; W[q,SI['Toe'+sd]]=tw[q]; W[q,SI['Ankle'+sd]]=1-tw[q]
    S=layer(X,F,W,V,2,8,o.C[u],N=Nn); S.kind=np.round(o.S[u,0]).astype(int); S.tag[:]=8; S.cr[:]=0; S.sway=np.zeros(len(u)); S.K=None; S.simp=6800; S.hard=True; return S
def simplify(l):
    if getattr(l,'cull',None) is not None: k=l.cull[l.F].any(1); l.F=l.F[k]
    F=l.F; n0=len(np.unique(F)); nt=getattr(l,'simp',None); idx=F.astype(np.uint32).ravel(); cn=getattr(l,'cn',None)
    if nt and n0>nt*1.05:
        dst=np.zeros_like(idx); inn=getattr(l,'inner',np.zeros(len(l.V),bool)).astype(float); mv=[(l.K[k]-l.V) for k in range(NK)] if l.K is not None else []; at=[l.N*.9,l.C*1.2,(l.cr*70)[:,None],l.kind[:,None]*2.,inn[:,None]*1.5]+[m*3 for m in mv]; at=F32(np.concatenate(at,1)); wt=F32(np.ones(at.shape[1])*(.02 if not getattr(l,'hard',False) else .012)); p=F32(l.V); e=ctypes.c_float(0); v=lambda a:a.ctypes.data
        nmax=32
        if at.shape[1]>nmax: at=F32(at[:,:nmax]); wt=wt[:nmax]; at=np.ascontiguousarray(at)
        lock=np.zeros(len(p),np.uint8)
        if hasattr(l,'inner') and not getattr(l,'hard',False): lock[(l.hem<1e-6)&~l.inner]=1
        if hasattr(l,'seamlock'): lock[l.seamlock]=1
        k=SWA(v(dst),v(idx),idx.size,v(p),len(p),12,v(at),4*at.shape[1],v(wt),at.shape[1],lock.ctypes.data,int(len(F)*nt/n0)*3,.02,0,ctypes.byref(e)); F=dst[:k].reshape(-1,3).astype(np.int64)
    u,i=np.unique(F,return_inverse=True)
    for a in('V','N','C','W','rest','kind','tag','hem','seam','cr','ao','code','sway'): setattr(l,a,getattr(l,a)[u])
    for a in('inner','bias'):
        if hasattr(l,a): setattr(l,a,getattr(l,a)[u])
    if l.K is not None:
        l.K=[k[u] for k in l.K]; l.KN=[k[u] for k in l.KN]; l.KC=[k[u] for k in l.KC]
    l.F=i.reshape(-1,3); return n0,len(u)
def facing(Xs,F,W,Ps,b,soft,it,f):
    """which way the surface faces, and how deep its folds are, read off the posed shape and turned back. The unposed cloth is crumpled near the shoulders, so its own normals point the wrong way there."""
    W=prune(W); N=[];C=[]
    for X,P in zip(Xs,Ps):
        T=dqblend(W,b,P.M); Z=dqdo(T,X); n=vnorm(Z,F); n=nrm(n*(1-soft)+vnorm(smooth(Z,F,12,.6),F)*soft) if soft else n; C.append(valley(Z,F,n,it)*f); c=T[0]*np.array([-1,-1,-1,1.]); N.append(n+2*np.cross(c[:,:3],np.cross(c[:,:3],n)+c[:,3:]*n))
    return N,C
def finish(id,o,b,s,Po,L,B,keys,out=None):
    # normals and folds per pose on the dense meshes, then thin everything out
    for l in L:
        if l.K is not None:
            if not getattr(l,'hard',False) and (l.kind!=1).any() and l.W.shape[1]==len(SLOTS):
                nn,cc=facing([l.V]+l.K,l.F,l.W,[B]+keys,b,l.soft or .62,14,1.9); l.N=nn[0]; l.KN=nn[1:]; l.KC0=cc[1:]; l.cr=cc[0]; 
                if hasattr(l,'inner') and l.inner.shape[0]==len(l.V): l.cr[l.inner]=.006
            if not hasattr(l,'KN') or l.KN is None: l.KN=[nrm(vnorm(X,l.F)*.38+vnorm(smooth(X,l.F,12,.6),l.F)*.62) for X in l.K] if not getattr(l,'hard',False) else [vnorm(X,l.F) for X in l.K]
            f=1.9 if (l.kind!=1).any() else 2.6; l.KC=[c.copy() for c in l.KC0] if hasattr(l,'KC0') else [valley(X,l.F,n,it=14 if f<2 else 8)*f for X,n in zip(l.K,l.KN)] if not getattr(l,'hard',False) else [np.zeros(len(l.V)) for _ in l.K]
            if hasattr(l,'inner') and l.inner.shape[0]==len(l.V): 
                for c in l.KC: c[l.inner]=.006
            if hasattr(l,'g') and not getattr(l,'legs',False) and (np.abs(l.code)==1).any(): unseam(l); l.rest=np.where((np.abs(l.code)==3)[:,None]|(np.abs(l.code)==1)[:,None],oldcoords(o,b,np.concatenate([l.X0full,l.X0full[l.seamsrc]]) if False else l.V,l.W,cd=l.code),l.rest)
            if getattr(l,'nt',None) is not None: l.rest=l.rest.copy(); l.rest[l.nt]=l.ntr
        simplify(l)
    L=[l for l in L if l.K is not None]+[l for l in L if l.K is None]
    # light reaches less into the armpits, under hems, behind collars: measured in the stance
    P=[]
    for l in L: Q=Layer(); T=dqblend(prune(l.W[:,:len(SLOTS)]/np.maximum(1e-9,l.W[:,:len(SLOTS)].sum(1,keepdims=True)) if l.W[:,:len(SLOTS)].sum()>0 and l.W.shape[1]==len(SLOTS) else np.eye(len(SLOTS))[np.full(len(l.V),SI['Chest'])]),b,B.M); Q.V=dqdo(T,l.V); Q.N=dqturn(T,l.N); Q.F=l.F; P.append(Q)
    occlusion(P,rays=48,dist=.14)
    for l,q in zip(L,P): l.ao=q.ao
    r=pack2(L,b,W73+f'bin/{id}.b73',dict(id=id,female=bool(o.prof['female']),scale=CAST[id]['body'].get('size',1.)*o.prof['height'],bones={n:[float(v) for v in (b.J[n]-b.J[o.par[n]])] for s_ in 'RL' for n in('Clavicle'+s_,'Shoulder'+s_,'Thigh'+s_)},guard=features(B.G,b),**{k:v for k,v in CAST[id].items() if k in('pat','acc','inked')},inner=any(k=='jacket' for k,_ in CAST[id]['tops']) and len(CAST[id]['tops'])>1)); return r,L
def pack2(L,b,path,meta):
    cat=lambda a:np.concatenate([getattr(l,a) for l in L]); V=cat('V'); N=cat('N'); C=cat('C'); nx=len(getattr(b,'extra',[])); W=np.concatenate([l.W if l.W.shape[1]==len(SLOTS)+nx else np.concatenate([l.W,np.zeros((len(l.W),nx))],1) for l in L]); W=prune(W,4); n=0; F=[]; M=0
    for l in L: F.append(l.F+n); n+=len(l.V); M=n if l.K is not None else M
    F=np.concatenate(F).astype(np.uint32); f=np.zeros(F.size,np.uint32); mo.optimize_vertex_cache(f,F.ravel().copy(),F.size,len(V)); 
    rg=[regions(l,b,not((l.tag==3)|(l.tag==4)).any()) for l in L]; ra=np.concatenate([r[0] for r in rg]); rl=np.concatenate([r[1] for r in rg]); sw=np.clip(cat('sway'),0,1)*np.where(ra>.5,.55,sm(1.34,1.08,V[:,1]))   # only what hangs free swings: hems and coat skirts, never the neckline
    ix=np.argsort(-W,1)[:,:4]; ww=np.take_along_axis(W,ix,1); wq=np.round(ww*255).astype(int); wq[:,0]+=255-wq.sum(1); q=lambda x,s_:np.clip(np.round(x*s_),-32767,32767).astype(np.int16); u8=lambda x:np.clip(np.round(x*255),0,255).astype(np.uint8); i8=lambda x:np.clip(np.round(x*127),-127,127).astype(np.int8)
    T=[]; add=lambda nm,a:T.append((nm,np.ascontiguousarray(a)))
    add('position',np.concatenate([q(V,12000),q(np.minimum(cat('hem'),.12),250000)[:,None]],1)); add('normal',np.concatenate([i8(nrm(N)),i8(cat('cr')/.008)[:,None]],1)); add('tint73',np.concatenate([u8(np.sqrt(np.clip(C,0,1))),u8(np.clip(cat('ao'),0,1))[:,None]],1)); add('info73',np.stack([cat('kind'),cat('tag'),np.where(np.abs(cat('code'))==3,3,cat('code'))+4,np.zeros(len(V))],1).astype(np.uint8)); add('mask73',np.stack([u8(ra),u8(rl),u8(sw),np.clip(np.round(128+127*np.concatenate([getattr(l,'bias',np.zeros(len(l.V))) for l in L])),0,255).astype(np.uint8)],1)); add('rest73',np.concatenate([q(cat('rest'),12000),np.zeros((len(V),1),np.int16)],1)); add('skinIndex',ix.astype(np.uint8)); add('skinWeight',wq.astype(np.uint8)); add('index',f.astype(np.uint32) if len(V)>65535 else f.astype(np.uint16))
    K=[l for l in L if l.K is not None]; D=[np.concatenate([l.K[k] for l in K])-V[:M] for k in range(NK)]; sc=max(.03,float(np.quantile(np.abs(np.stack(D)),.9997))); KN=[np.concatenate([l.KN[k] for l in K]) for k in range(NK)]; KC=[np.concatenate([l.KC[k] for l in K]) for k in range(NK)]
    for k in range(NK): a=np.zeros((M,2,4),np.int8); a[:,0,:3]=np.clip(np.round(np.sign(D[k])*np.sqrt(np.abs(D[k])/sc)*127),-127,127); a[:,0,3]=i8((KC[k]-cat('cr')[:M])/.012); a[:,1,:3]=i8((nrm(KN[k])-nrm(N[:M]))/2); T.append((f'morph{k}',a.reshape(-1,4)))
    for k_,(im_,bx_) in getattr(b,'prn',{}).items(): T.append(('img'+k_,np.ascontiguousarray(im_[::-1].reshape(-1,4)))); meta['box'+k_]=[round(v,5) for v in bx_]
    if any(getattr(l,'coat',False) for l in L): meta['coat']=True
    head=dict(v=1,extra=[[n_,[round(float(x),6) for x in p_]] for n_,p_ in getattr(b,'extra',[])],n=len(V),t=len(F),m=M,ms=sc,bind={k:[[round(float(x),6) for x in p],[round(float(x),6) for x in R.ravel()]] for k,(p,R) in b.bind.items()},**meta); off=0; tab=[]
    for nm,a in T: off=(off+3)&~3; tab.append([nm,str(a.dtype),int(a.shape[1]) if a.ndim>1 else 1,off,int(a.nbytes)]); off+=a.nbytes
    head['tab']=tab; h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*((4-len(h)%4)%4); out=bytearray(struct.pack('<4sI',b'B73\1',len(h))+h); base=len(out)
    for (nm,a),t in zip(T,tab): out+=b'\0'*(base+t[3]-len(out)); out+=a.tobytes()
    os.makedirs(os.path.dirname(path),exist_ok=True); z=gzip.compress(bytes(out),9,mtime=0); open(path,'wb').write(z); return len(out),len(z),len(V),len(F),M,round(sc*1000,1)
def preview(id,r,L,b,B,keys):
    from view import sheet; ms=[]; z=np.load(f'{W73}heads/{id}.npz')
    for k in(-1,0,1,3,5):
        V=[];F=[];C=[];n=0; P=B if k<0 else keys[k]
        for l in L: X=l.V if (k<0 or l.K is None) else l.K[k]; T=dqblend(prune(l.W) if l.W.shape[1]==len(SLOTS) else np.eye(len(SLOTS))[np.full(len(l.V),SI['Chest'])],b,P.M); V.append(dqdo(T,X)); F.append(l.F+n); n+=len(X); C.append(np.sqrt(np.clip(l.C,0,1))*(.45+.55*l.ao[:,None]))
        h=P.G['Head']; 
        for q in range(8):
            if f'p{q}' in z.files: H=z[f'p{q}']-Old_head[id]; V.append(H@h[:3,:3].T+h[:3,3]); F.append(z[f'i{q}']+n); n+=len(H); C.append(np.clip(z[f'c{q}'],0,1)**.5 if f'c{q}' in z.files else np.ones((len(H),3))*.5)
        ms.append(dict(V=np.concatenate(V),F=np.concatenate(F),C=np.concatenate(C),name=f'{id} {k}'))
    sheet(f'{W73}out/r_{id}.jpg',ms,w=400,h=430,fov=25,views=(0,50,100,190),at=[0,1.0,0],two=True)
Old_head={}
if __name__=='__main__':
    for id in [a for a in sys.argv[1:] if a[:2]!='--']:
        t=time.time(); r=bake(id); o,b,s,Po,L,B,keys=r; Old_head[id]=o.J['Head']; res,L=finish(id,*r); print('BAKED',id,'raw',res[0]//1024,'KB gz',res[1]//1024,'KB verts',res[2],'tris',res[3],'morph',res[4],'max mm',res[5],'sec',round(time.time()-t),flush=True)
        if '--view' in sys.argv: preview(id,res,L,b,B,keys)
