# hand90.py : one good hand, worked out as a closed fist, then given to every fighter in his own size
import sys; sys.path[:0]=['/home/claude/n4','/home/claude/n3/m4','/home/claude/n1/py']
from prev90 import *
import pickle,os
def raw(k='ike',s='R'):
    """the template's hand in the hand joint's own frame, metres in the game"""
    import cfg77,rig75,fin_body
    from bod77 import fighter as f77
    r=f77(k) if k in cfg77.WHO else rig75.fighter(k); o=[q for q in fin_body.hands(k,r) if q[0]==s][0]; _,x,g,w,x3,g3,w3=o; G=r['togame'](x,w); G3=r['togame'](x3,w3); P=np.array([r['bind'][n][0] for n in ['Hand'+s]+[f+s+j for f in FING for j in('','PIP','DIP')]],float); R=np.array([np.array(r['bind'][n][1]).reshape(3,3) for n in ['Hand'+s]+[f+s+j for f in FING for j in('','PIP','DIP')]],float)
    H=R[0]; loc=lambda X:(X-P[0])@H; Rl=np.einsum('ji,njk->nik',H,R); sl=['Fore0'+s,'Fore1'+s,'Hand'+s]+[f+s+j for f in FING for j in('','PIP','DIP')]; ix=[SLOT.index(n) for n in sl]; rest=[i for i in range(len(SLOT)) if i not in ix]; print(k,s,'other weights',float(w[:,rest].sum(1).max()),'faces',len(g),len(g3),'vertices',len(x),len(x3))
    return dict(X=loc(G),F=g,W=w[:,ix],X3=loc(G3),F3=g3,W3=w3[:,ix],P=loc(P),R=Rl,slots=[n.replace(s,'') if not n.startswith('Hand') else 'Hand' for n in sl],r=r)
if __name__=='__main__':
    h=raw(); np.set_printoptions(precision=3,suppress=True)
    print('extent',h['X'].min(0),h['X'].max(0)); print('joints'); 
    for n,p,R in zip(['Hand']+[f+j for f in FING for j in('','PIP','DIP')],h['P'],h['R']): print(n.ljust(9),p,'axis',-R[:,1])
