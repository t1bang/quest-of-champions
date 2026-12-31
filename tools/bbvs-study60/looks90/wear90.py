# wear90.py : gives a fighter the one good hand, in his size and in his own skin
from bake90 import *
from parts import B as WHO_
import atlas90
MIR=np.array([-1.,1.,1.])
def mq(q): return q*np.array([1.,-1.,-1.,1.])      # the same turn seen in a mirror across x
def master(): return pickle.load(open('/home/claude/n4/o/handR.pkl','rb'))
def fists(h): return {f:np.array(h['L'][f]) for f in FING}
def paintmix(M,ao,tone,vein=1.,nail=None,rough=.55,crease=1.,leather=None):
    if leather is not None:      # a thin glove over the whole hand: no nails, no veins, worn and shiny over the knuckles
        q=lambda n:M[n][:,None]; col=np.asarray(leather,float); w=np.clip(M['kn']*1.1+.35*(M['mo']-.55),0,1); c=col[None]*(1+.55*(q('mo')-.5))*(1-.45*q('cr'))+w[:,None]*np.array([.0165,.0155,.0150])+q('pa')*np.array([.0030,.0028,.0026]); return np.clip(c,0,1),np.stack([ao,np.clip(.40+.14*(M['mo']-.5)-.05*M['kn']+.10*M['cr']+.05*M['pa'],0,1),np.zeros(len(ao))],1)
    lum=float(tone@np.array([.3,.6,.1])); dk=float(np.clip(1-lum/.42,0,1)); m=lambda q:M[q][:,None]
    pc=tone*(1-.50*dk)+np.array([.50,.27,.18])*.50*dk; pc=pc*np.array([1.05,.94,.91]); c=tone[None]*(1-.9*m('pa'))+pc[None]*.9*m('pa')
    c=c*(1-m('kn')*dk*.25*np.array([.80,1.,1.06])); c=c*(1+m('kn')*(1-dk)*np.array([.08,-.10,-.12])); c=c*(1+m('fl')*(1-dk)*np.array([.06,-.09,-.08]))
    c=c*(1-m('cr')*(.24+.12*dk)*crease*np.array([.84,1.,1.05])); c=c*(1-m('ve')*vein*np.array([.10,.05,.02])); c=c*(1+.16*(m('mo')-.5))
    nc=tone*(.42 if nail is None else 0)+np.array([.62,.40,.34])*.58 if nail is None else np.array(nail,float); nc=np.tile(nc,(len(c),1))
    if nail is None: nc=nc*(1+.14*m('lu')); nc=nc*(1-m('ed'))+np.array([.72,.63,.53])*m('ed')
    c=c*(1-m('na'))+nc*m('na'); ro=rough+.05*M['kn']-.05*M['pa']+.05*(M['mo']-.5); ro=ro*(1-M['na'])+(.24 if nail is None else .16)*M['na']; return np.clip(c,0,1),np.stack([ao,ro,np.full(len(ro),.5)],1)
def hand(h,B,s,pH,H,sf,tone,shape=None,**kw):
    """parts for one side in the game's rest place, with small pictures of their own, and the finger joints that go with them. shape: a last change of the corners"""
    F_=[];X_=[];W_=[];parts=[]; sl=['Fore0'+s,'Fore1'+s,'Hand'+s]+[f+s+j for f in FING for j in('','PIP','DIP')]; ix=[IX[n] for n in sl]; mir=np.ones(3) if s=='R' else MIR
    for b in B:
        x=h['X3'][b['old']]*sf*mir; x=x if shape is None else shape(x); w=np.zeros((len(x),len(SLOT))); w[:,ix]=h['W3'][b['old']]; i=np.argsort(-w,1)[:,4:]; np.put_along_axis(w,i,0,1); w/=w.sum(1,keepdims=True); F=b['q'] if s=='R' else b['q'][:,::-1]; hh,ww=b['size']; S=max(hh,ww); nn=(b['n']*mir)@H.T; c,m=paintmix(b['M'],b['ao'],tone,**kw); im={q:np.zeros((S,S,3),np.float32) for q in('base','nrm','mat')}; mk=np.zeros((S,S),np.uint8); yy,xx=b['yy'],b['xx']; im['base'][yy,xx]=c; im['nrm'][yy,xx]=nn; im['mat'][yy,xx]=m; mk[yy,xx]=1
        if kw.get('leather') is not None:      # nails do not show through leather
            na=np.zeros((S,S),np.float32); na[yy,xx]=np.maximum(b['M']['na'],b['M']['ed']); na=cv2.GaussianBlur(cv2.dilate(na,np.ones((9,9),np.uint8)),(0,0),3.); kk=mk.astype(np.float32); g=cv2.GaussianBlur(im['nrm']*kk[...,None],(0,0),9.)/np.maximum(.02,cv2.GaussianBlur(kk,(0,0),9.))[...,None]; e=np.clip(na*1.6,0,1)[...,None]; im['nrm']=(im['nrm']*(1-e)+g*e)*kk[...,None]; l_=np.linalg.norm(im['nrm'],axis=2,keepdims=True); im['nrm']=np.where(l_>1e-3,im['nrm']/np.maximum(1e-3,l_),im['nrm'])
        d,l=cv2.distanceTransformWithLabels((mk==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l.max()+1,np.int64); ii=np.flatnonzero(mk.ravel()); lut[l.ravel()[ii]]=ii; j=lut[l]
        for q in im: im[q]=im[q].reshape(-1,3)[j].reshape(S,S,3)
        G=x@H.T+pH; parts.append(dict(name='hand'+s,X=G.copy(),G=G,GN=vn_(G,F),F=F,W=w,uv=b['uv']/S,own=im,T=S))
    P=h['P']*sf*mir@H.T+pH; R=[(H@np.diag(mir)@r@np.diag(mir)) for r in h['R']]; bind={n:(P[i],R[i]) for i,n in enumerate(['Hand'+s]+[f+s+j for f in FING for j in('','PIP','DIP')])}; return parts,bind
def fistq(h,s): return {f+s+j:(h['L'][f][i] if s=='R' else mq(h['L'][f][i])) for f in FING for i,j in enumerate(('','PIP','DIP'))}
def closed(FQ,curl=1.):
    """what the game will do with the fingers of a closed hand"""
    def f(sp,sq,P,Q):
        for s in 'RL':
            for fi in FING:
                a=IX['Hand'+s]
                for j in('','PIP','DIP'):
                    i=IX[fi+s+j]; sp[i]=sp[a]+qrot(sq[a],qrot(qinv(Q[a]),P[i]-P[a])); sq[i]=qmul(sq[a],FQ[fi+s+j]); a=i
    return f
def drawset(P):
    """parts with their own pictures -> something prev90 can draw"""
    o=[]
    for p in P: j=np.argsort(-p['W'],1)[:,:4]; w=np.take_along_axis(p['W'],j,1); o.append(dict(X=p['G'],uv=p['uv'],j=j,w=w/w.sum(1,keepdims=True),F=p['F'],tex=[p['own'][q].astype(np.float32) for q in('base','nrm','mat')]))
    return o
if __name__=='__main__':
    from hv import *
    from fist90 import raw
    a,b=raw('ike','R'),raw('ike','L'); print('mirror check',np.abs(a['P']*MIR-b['P']).max().round(4),np.abs(np.einsum('ij,njk,kl->nil',np.diag(MIR),a['R'],np.diag(MIR))-b['R']).max().round(4))
    h,o,B=master(); name=sys.argv[1] if len(sys.argv)>1 else 'ikemidas'; hd,st=load('/home/claude/w88',name); P,Q=bones(hd); R=[np.array(hd['bind'][n][1]).reshape(3,3) for n in('HandR','HandL')]
    tone={'ikemidas':[.30,.115,.055],'jory':[.52,.27,.15]}[name]; sf={'ikemidas':1.0,'jory':.86}[name]; new=[]; h1=json.loads(json.dumps(hd))
    for s,H in zip('RL',R):
        p,bd=hand(h,B,s,np.array(hd['bind']['Hand'+s][0]),H,sf,np.array(tone)); new+=p
        for n,(q,r) in bd.items(): h1['bind'][n]=[list(q),list(r.ravel())]
    FQ={**fistq(h,'R'),**fistq(h,'L')}; ps=pose(name,'body 0'); dq=rebind(ps['dq'],hd,h1,closed(FQ)); ds=drawset(new); cv2.imwrite('/tmp/m90/f.jpg',fists_(name,h1,ds,dq,ps['m']) if False else __import__('hv').fists(name,h1,ds,dq,ps['m'],S=440,dist=.42),[cv2.IMWRITE_JPEG_QUALITY,92])
