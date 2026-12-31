# pits.py folder out names.. : armpits of the packed fighters in poses with a raised arm
from prev90 import *
FQ_=None
def fold(h):
    f=h.get('fist')
    if not f: return None
    F={k:np.array(v) for k,v in f.items()}
    def g(sp,sq,P,Q):
        for s in 'RL':
            for fi in FING:
                a=IX['Hand'+s]
                for j in('','PIP','DIP'): i=IX[fi+s+j]; sp[i]=sp[a]+qrot(sq[a],qrot(qinv(Q[a]),P[i]-P[a])); sq[i]=qmul(sq[a],F[fi+s+j]); a=i
    return g
OLD_='/home/claude/w88'
def posedq(name,label,h):
    p=pose(name,label); h0,_=HD.setdefault(name,load(OLD_,name)); return rebind(p['dq'],h0,h,fold(h)),p
HD={}
def pit(name,h,o,label,s,S=360,dist=.62,views=((-40,-.15),(140,.05)),tun=None):
    dq,p=posedq(name,label,h); M=np.array(p['m'],float).reshape(4,4).T; P,Q=bones(h); sp,sq=world(dq,P,Q); w=lambda i:M[:3,:3]@sp[IX[i]]+M[:3,3]; sh,el,ch=w('Arm0'+s),w('Fore0'+s),w('Chest'); lat=nz(M[:3,:3]@qrot(sq[IX['Chest']],np.array([1. if s=='L' else -1.,0,0]))); fw=nz(M[:3,:3]@qrot(sq[IX['Chest']],np.array([0,0,1.]))); up=np.cross(fw,lat)*(1 if s=='L' else -1); c=sh-up*.075-lat*.02; r=[]
    for y,e in views: a=np.radians(y); d=nz(np.cos(a)*(lat*.35+fw)+np.sin(a)*(-lat)*0+(0 if abs(y)<90 else 0)*fw+up*e) if abs(y)<90 else nz(-fw+lat*.45+up*e); r.append(look(o,dq,p['m'],c+d*dist,c,34,S,S,tun=tun))
    return r
if __name__=='__main__':
    f,out=sys.argv[1:3]; rows=[]
    for n in sys.argv[3:]:
        h,o=load(f,n); row=[]
        for lb in('guard 14','fly 16','l 10'):
            for s in'RL': row+=pit(n,h,o,lb,s,S=300)
        r=np.hstack(row); cv2.putText(r,n,(8,20),0,.6,(0,255,255),1); rows.append(r)
    cv2.imwrite(out,np.vstack(rows),[cv2.IMWRITE_JPEG_QUALITY,88])
