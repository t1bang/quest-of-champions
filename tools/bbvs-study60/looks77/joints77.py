# body joints in the four views, added to the list the 3D steps read
import sys,json,cv2,numpy as np,mediapipe as mp
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision
L=vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(base_options=mpt.BaseOptions(model_asset_path='/home/claude/n1/ext/mp/pose_heavy.task'),num_poses=1,min_pose_detection_confidence=.3))
N=['nose','eyeLi','eyeL','eyeLo','eyeRi','eyeR','eyeRo','earL','earR','mouthL','mouthR','shL','shR','elL','elR','wrL','wrR','piL','piR','inL','inR','thL','thR','hipL','hipR','knL','knR','anL','anR','heL','heR','toL','toR']
f='/home/claude/n1/out/joints2d.json'; out=json.load(open(f))
for k in sys.argv[1:]:
    out[k]={}; vis=[]
    for v in('front','left','back','right'):
        im=cv2.imread(f'/home/claude/n1/ref/{k}_{v}.png',-1); a=im[...,3:]/255.; rgb=(im[...,:3]*a+205*(1-a)).astype(np.uint8); S=im.shape[0]
        r=L.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(cv2.cvtColor(rgb,cv2.COLOR_BGR2RGB))))
        if not r.pose_landmarks: print(k,v,'none'); vis.append(cv2.resize(rgb,(500,500))); continue
        P={n:(round(p.x*S,1),round(p.y*S,1),round(p.visibility,2)) for n,p in zip(N,r.pose_landmarks[0])}; out[k][v]=P
        for n,(x,y,c) in P.items(): cv2.circle(rgb,(int(x),int(y)),6,(0,255,0) if n.endswith('L') else (0,0,255),-1)
        vis.append(cv2.resize(rgb,(500,500),interpolation=cv2.INTER_AREA))
    cv2.imwrite(f'/tmp/m76/j_{k}.jpg',np.hstack(vis))
json.dump(out,open(f,'w'))
