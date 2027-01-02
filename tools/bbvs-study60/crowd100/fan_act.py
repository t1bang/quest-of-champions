# fan_act.py out.jpg person moves... : a light figure in its moves
import sys,numpy as np; sys.path.insert(0,'/home/claude/x100/py'); from lib22 import PAR,qm,qr; from fan_view import draw; from PIL import Image,ImageDraw
M=np.load('/home/claude/x100/crowd/moves.npz'); names=list(M['names']); at=M['at']; B=['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','thigh_l','calf_l','foot_l','ball_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_r','calf_r','foot_r','ball_r']
z=np.load(f'/home/claude/x100/crowd/low/{sys.argv[2]}.npz'); J=z['J']; w=z['W']; o=np.argsort(-w,1)[:,:3]; ww=np.take_along_axis(w,o,1); ww/=ww.sum(1,keepdims=True); leg=J[0][1]/.917
def pose(f):
    S=M['S'][f]; P=np.zeros((22,3)); 
    for i,b in enumerate(B):
        a=PAR[b]; P[i]=J[0]+M['P'][f]*leg if a is None else P[B.index(a)]+qr(S[B.index(a)],J[i]-J[B.index(a)])
    X=np.zeros_like(z['X']); N=np.zeros_like(X)
    for k in range(3): i=o[:,k]; X+=ww[:,k:k+1]*(P[i]+qr(S[i],z['X']-J[i])); N+=ww[:,k:k+1]*qr(S[i],z['N'])
    return X,N
rows=[]
for n in sys.argv[3:]:
    i=names.index(n); a,b=at[i],at[i+1]; r=[]
    for k in range(7): X,N=pose(int(a+(b-1-a)*k/6)); r.append(draw(X,z['I'],z['uv'],z['im'],.45,H=300,W=190,N=N,sc=128))
    im=Image.fromarray(np.concatenate(r,1)); ImageDraw.Draw(im).text((4,4),n,fill=(255,230,90)); rows.append(np.asarray(im))
Image.fromarray(np.concatenate(rows,0)).save(sys.argv[1],quality=88)
