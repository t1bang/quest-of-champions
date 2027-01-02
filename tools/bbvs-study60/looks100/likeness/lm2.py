# lm2.py : steadier reading of the 44 drawings (many slightly turned and scaled looks at each face, trimmed mean)
import pickle,glob,os; from lm import *
P=pickle.load(open('portraits.pkl','rb')); L=lander(.1); O={}
for n,(p,M,b) in P.items():
    f=sorted(glob.glob(f'/home/claude/quest-of-champions/games/big-bang-vs/art/{n}-*.webp'),key=os.path.getmtime)[-1]; im=np.array(Image.open(f).convert('RGB')); H,W=im.shape[:2]; c=(p[:,:2].min(0)+p[:,:2].max(0))/2; h=(p[:,:2].max(0)-p[:,:2].min(0)).max()/2; roll=np.arctan2(p[263,1]-p[33,1],p[263,0]-p[33,0]); A=[];E=[]
    for k in(1.5,1.7,1.9,2.2,2.6):
        for dx,dy,t in((0,0,0),(.08,-.05,.09),(-.08,.06,-.09),(.05,.08,.16),(-.05,-.08,-.16)):
            r=h*k; a=-roll+t; N=512; s=N/(2*r); cx,cy=c[0]+dx*h,c[1]+dy*h; R=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])*s; T=np.c_[R,np.array([N/2,N/2])-R@np.array([cx,cy])]; g=cv2.warpAffine(im,T,(N,N),flags=cv2.INTER_CUBIC if s>1 else cv2.INTER_AREA,borderValue=(128,128,128))
            q=L.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(g)))
            if not q.face_landmarks: continue
            z=np.array([[v.x*N,v.y*N,v.z*N] for v in q.face_landmarks[0]]); xy=(z[:,:2]-T[:,2])@np.linalg.inv(R).T; A.append(np.c_[xy,z[:,2]/s]); E.append({c_.category_name:c_.score for c_ in q.face_blendshapes[0]})
    if len(A)<3: print(n,'only',len(A)); O[n]=(p,b,1,W,H); continue
    A=np.array(A); med=np.median(A,0); d=np.hypot(*(A-med)[:,:,:2].transpose(2,0,1)).mean(1); keep=d<np.median(d)*2+1e-6; m=np.sort(A[keep],0); t=len(m)//5; m=m[t:len(m)-t].mean(0); O[n]=(m,{k:float(np.median([e[k] for e,g_ in zip(E,keep) if g_])) for k in E[0]},len(A),W,H); print(n,len(A),int(keep.sum()),'spread %.1f%% of the face'%(100*np.median(d)/(2*h)),'moved %.1f%%'%(100*np.hypot(*(m-p)[:,:2].T).mean()/(2*h)))
pickle.dump(O,open('lm2.pkl','wb'))
