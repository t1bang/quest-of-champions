# eyeview.py h : both eyes of a bare head, close
import sys; sys.path[:0]=['/home/claude/n3/m4']
from hb77 import *
import face; from t_head77 import ball
def eyes(h,out):
    d=np.load(O+h+'_h1.npz'); X,F=d['X'],d['F']; col=np.tile([200.,205,210],(len(X),1)); lm=np.load(O+h+'w_lm.npy'); S=json.load(open(f'{O}{h}w.json'))['S']; ey=(S-lm[[33,263],1].mean())/U; cx=(lm[[33,133],0].mean()-S/2)/U; dx=(lm[[362,263],0].mean()-S/2)/U
    for C,r in zip(d['eyeC'],d['eyeR']): x,g=ball(C,r); F=np.vstack([F,g+len(X)]); X=np.vstack([X,x]); col=np.vstack([col,np.tile([90.,90,235],(len(x),1))])
    head75.turncam(0); o=[]
    for c in(cx,dx):
        for y in(0,-30,30): 
            a=np.radians(y); T=X-np.array([c,ey,0]); z=T[(np.abs(T[:,0])<.04)&(np.abs(T[:,1])<.03),2].max(); T=T-np.array([0,0,z]); o.append(face.close(T,F,y,0,(0,0,.13),460,col=col)[90:370])
    f=cv2.imread(f'{RF}{h}w_front.png',-1)[...,:3]; q=[cv2.resize(f[int(S-ey*U)-40:int(S-ey*U)+40,int(S/2+c*U)-65:int(S/2+c*U)+65],(460,280),interpolation=cv2.INTER_CUBIC) for c in(cx,dx)]
    cv2.imwrite(out,np.vstack([np.hstack([q[0]]+o[:3]),np.hstack([q[1]]+o[3:])]))
if __name__=='__main__':
    for h in sys.argv[1:]: eyes(h,f'/tmp/m76/ey_{h}.jpg')
