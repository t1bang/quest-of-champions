# rig75.py : from picture space to the game's skeleton. limbs take the game's lengths, the rest keeps his own shape
import sys; sys.path.insert(0,'/home/claude/n1/py')
from tmpl75 import *
from t_tmpl import P as PH
LENG=dict(up=.36,fore=.316,thigh=.492,shin=.476)
G0={'toneb':1.90,'dachaman':1.86,'tonyt':1.88,'oxb':1.95}
HEADUP={'toneb':1.05,'dachaman':1.06,'tonyt':1.05,'oxb':1.05}
def fighter(k):
    """slot maps raw->game, bind frames and joints"""
    ims=masks(k); A=raw_joints(k,ims); X0,W0,F0,_=template(A,PH[k],rad=(1.25,1.2,1.12,1.12),neck=1.25); T,a=template.T,template.a; g=G0[k]
    raw={'neck':T['Neck'](a['neck01'][None])[0]*[0,1,1],'head':T['Head'](a['head'][None])[0]*[0,1,1]}
    hy,sy=A['HipL'][1],A['ShoulderL'][1]; J={}; Y=lambda y:1.02+(y-hy)*g; T_=Y(sy)-1.02; q=T_/.559
    J['Pelvis']=[0,1.02,0]; J['Lumbar']=[0,1.028,0]; J['Thorax']=[0,1.02+.163*q,0]; J['Chest']=[0,1.02+.338*q,0]; J['Neck']=[0,Y(raw['neck'][1]),.012]; J['Head']=[0,Y(raw['head'][1]),.024]
    sx,hx=A['ShoulderL'][0]*g,A['HipL'][0]*g
    for s,x in(('R',-1),('L',1)): J.update({'Clavicle'+s:[x*.054*sx/.227,Y(sy)-.012,0],'Shoulder'+s:[x*sx,Y(sy),0],'Thigh'+s:[x*hx,1.02,0]})
    J={n:np.array(v,float) for n,v in J.items()}
    ya=np.array([hy-.4,hy,sy,raw['neck'][1],raw['head'][1],raw['head'][1]+.3]); za=np.array([A['HipL'][2],A['HipL'][2],A['ShoulderL'][2],raw['neck'][2],raw['head'][2],raw['head'][2]]); zg=np.array([0,0,0,.012,.024,.024])
    M={}
    def lin(R3,p,q): return (np.asarray(R3,float),np.asarray(p,float),np.asarray(q,float))     # x -> R3 (x-p) + q
    torso=lambda X:np.stack([X[:,0]*g,Y(X[:,1]),(X[:,2]-np.interp(X[:,1],ya,za))*g+np.interp(X[:,1],ya,zg)],1)
    for n in('Pelvis','Lumbar','Thorax','Chest','Neck'): M[n]=('torso',None)
    hu=HEADUP[k]; M['Head']=lin(np.eye(3)*g*hu,raw['head'],J['Head']); bind={n:(J[n],np.eye(3)) for n in('Pelvis','Lumbar','Thorax','Chest','Neck','Head')}
    for s in'RL':
        t='.'+s; bind['Clavicle'+s]=(J['Clavicle'+s],np.eye(3)); M['Clavicle'+s]=('torso',None); sh,el,wr,hp,kn,an,to=[A[n+s] for n in('Shoulder','Elbow','Wrist','Hip','Knee','Ankle','Toe')]
        def seg(p,q,P,L,rad):
            d=nrm(q-p); l=L/np.linalg.norm(q-p); return lin(rad*np.eye(3)+(l-rad)*np.outer(d,d),p,P),P+d*L,d
        m1,EL,du=seg(sh,el,J['Shoulder'+s],LENG['up'],g); m2,WR,df=seg(el,wr,EL,LENG['fore'],g); M['Arm0'+s]=M['Arm1'+s]=m1; M['Fore0'+s]=M['Fore1'+s]=m2; mh=lin(np.eye(3)*g*1.0,wr,WR); M['Hand'+s]=mh
        l1,KN,dt=seg(hp,kn,J['Thigh'+s],LENG['thigh'],g); l2,AN,ds=seg(kn,an,KN,LENG['shin'],g); M['Leg0'+s]=M['Leg1'+s]=l1; M['Shin'+s]=l2; ft=lin(np.eye(3)*g,an,AN); M['Ankle'+s]=M['Toe'+s]=ft
        app=lambda m,p:(np.atleast_2d(p)-m[1])@m[0].T+m[2]
        # frames: -y along the bone; elbows and knees bend about x
        z=-nrm(df-(df@du)*du); y=-du; x=np.cross(y,z); bind['Arm'+s]=(J['Shoulder'+s],np.stack([x,y,z],1)); y2=-df; z2=np.cross(x,y2); bind['Fore'+s]=(EL,np.stack([x,y2,z2],1))
        kn_=lambda n:app(mh,T['Hand'+s](a[n+t][None]))[0]
        for f in FING:
            for j in('','PIP','DIP'): M[f+s+j]=mh
        mid=nrm((kn_('finger3-1')+kn_('finger4-1'))/2-WR); lat=kn_('finger2-1')-kn_('finger5-1'); z=nrm(lat-(lat@mid)*mid); y=-mid; x=np.cross(y,z); RH=np.stack([x,y,z],1); bind['Hand'+s]=(WR,RH); Wa,lab,V0=template.Wa,template.lab,template.V0
        for i,f in enumerate(FING):
            q_=[kn_(f'finger{i+1}-{j}') for j in(1,2,3)]; tip=app(mh,T['Hand'+s](V0[Wa[:,lab.index(f'finger{i+1}-3{t}')]>.6])); dl=nrm(q_[2]-q_[1]); q_.append(q_[2]+dl*np.max((tip-q_[2])@dl))
            for j,kk in enumerate(('','PIP','DIP')):
                y=-nrm(q_[j+1]-q_[j])
                if f=='Thumb': c=np.cross(q_[1]-q_[0],q_[2]-q_[1]); z=nrm(c) if np.linalg.norm(c)>1e-6 else RH[:,2]
                else: z=RH[:,2]
                z=nrm(z-(z@y)*y); x=np.cross(y,z); bind[f+s+kk]=(q_[j],np.stack([x,y,z],1))
        def lf(d,fw=np.array([0,0,1.])): y=-d; x=nrm(np.cross(y,fw)); return np.stack([x,y,np.cross(x,y)],1)
        bind['Leg'+s]=(J['Thigh'+s],lf(dt)); bind['Shin'+s]=(KN,lf(ds)); fd=nrm((to-an)*[1,0,1]); toe=app(ft,an+(to-an)*np.array([.72,.72,.72]))[0]; bind['Ankle'+s]=(AN,np.stack([np.cross([0,1.,0],fd),[0,1.,0],fd],1)); bind['Toe'+s]=(toe,bind['Ankle'+s][1])
        J['Forearm'+s]=EL; J['Hand'+s]=WR; J['Shin'+s]=KN; J['Ankle'+s]=AN; J['Toe'+s]=toe
    def togame(X,W):
        o=np.zeros_like(X)
        for i,n in enumerate(SLOTS):
            w=W[:,i]; q=w>0
            if not q.any(): continue
            m=M[n]; o[q]+=w[q,None]*(torso(X[q]) if isinstance(m[0],str) else (X[q]-m[1])@m[0].T+m[2])
        return o
    def tonormal(N,W):
        o=np.zeros_like(N)
        for i,n in enumerate(SLOTS):
            w=W[:,i]; q=w>0
            if not q.any(): continue
            m=M[n]; R3=np.eye(3)*g if isinstance(m[0],str) else m[0]; o[q]+=w[q,None]*(N[q]@np.linalg.inv(R3)*g)
        return nrm(o)
    def nmat(W):
        o=np.zeros((len(W),9))
        for i,n in enumerate(SLOTS):
            w=W[:,i]; q=w>0
            if q.any(): m=M[n]; o[q]+=w[q,None]*(np.linalg.inv(np.eye(3)*g if isinstance(m[0],str) else m[0])*g).ravel()[None]
        return o
    return dict(J=J,bind=bind,togame=togame,tonormal=tonormal,nmat=nmat,g=g,A=A,X0=X0,W0=W0,F0=F0,raw=raw,M=M,Y=Y)
if __name__=='__main__':
    for k in('toneb','dachaman','tonyt','oxb'):
        r=fighter(k); X=r['togame'](r['X0'],r['W0']); print(k,'game size',X.min(0).round(3),X.max(0).round(3),{n:r['J'][n].round(3).tolist() for n in('ShoulderL','Neck','Head','ThighL','AnkleL','HandL')})
