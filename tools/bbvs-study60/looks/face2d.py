# 468 face points on a front picture. plain landmark net (MediaPipe, Apache-2.0)
import sys,cv2,numpy as np
from ai_edge_litert.interpreter import Interpreter
_I=None
def net(rgb):
    global _I
    if _I is None: _I=Interpreter('/home/claude/n1/ext/mpwheel/w/face_landmark.tflite',num_threads=2); _I.allocate_tensors()
    i=_I.get_input_details()[0]; _I.set_tensor(i['index'],rgb[None].astype(np.float32)); _I.invoke(); o=[_I.get_tensor(d['index']) for d in _I.get_output_details()]
    p=[a for a in o if a.size==1404][0].reshape(468,3); f=[float(a.ravel()[0]) for a in o if a.size==1]; return p,f
def points(im,cx,cy,size,rounds=4,bg=150):
    """im bgr or bgra. returns 468x3 (pixels, z in pixels) and score"""
    if im.shape[2]==4: a=im[...,3:]/255.; im=(im[...,:3]*a+bg*(1-a)).astype(np.uint8)
    rgb=cv2.cvtColor(im,cv2.COLOR_BGR2RGB).astype(np.float32)/255
    for r in range(rounds):
        s=size/192; M=np.array([[s,0,cx-size/2],[0,s,cy-size/2]],np.float32); c=cv2.warpAffine(cv2.GaussianBlur(rgb,(0,0),max(.1,s*.45)),M,(192,192),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP); p,f=net(c); q=np.column_stack([p[:,0]*s+cx-size/2,p[:,1]*s+cy-size/2,p[:,2]*s]); lo,hi=q[:,:2].min(0),q[:,:2].max(0); cx,cy=(lo+hi)/2; size=1.5*max(hi-lo)
    return q,f
if __name__=='__main__':
    o=[]
    for k,(cx,cy,sz) in dict(toneh=(.5,.55,.62),dachamanh=(.5,.52,.62),tonyth=(.5,.42,.68),oxh=(.5,.27,.42)).items():
        im=cv2.imread(f'/home/claude/n1/ref/{k}_front.png',-1); S=im.shape[0]; q,f=points(im,cx*S,cy*S,sz*S); print(k,S,'score',np.round(f,2),q.min(0).round(),q.max(0).round())
        a=im[...,3:]/255.; v=(im[...,:3]*a+90*(1-a)).astype(np.uint8)
        for p in q: cv2.circle(v,(int(p[0]),int(p[1])),max(2,S//500),(0,255,0),-1)
        o.append(cv2.resize(v,(700,700),interpolation=cv2.INTER_AREA)); np.save(f'/home/claude/n1/out/{k}_lm.npy',q)
    cv2.imwrite('/tmp/a.jpg',np.vstack([np.hstack(o[:2]),np.hstack(o[2:])]))
