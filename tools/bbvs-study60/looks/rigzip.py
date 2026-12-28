# four cut-out views -> calibrated archive for the four-view 3D builder: rigzip.py prefix out.zip [fov] [fill]
import sys,json,math,zipfile,io,cv2,numpy as np
pre,out=sys.argv[1:3]; fov=float(sys.argv[3]) if len(sys.argv)>3 else 10; body=float(sys.argv[4]) if len(sys.argv)>4 else .96
V=[('front','front',lambda d:[[1,0,0,0],[0,0,-1,-d],[0,1,0,0],[0,0,0,1]]),
   ('azim090','right',lambda d:[[0,0,1,d],[1,0,0,0],[0,1,0,0],[0,0,0,1]]),
   ('azim180','back',lambda d:[[-1,0,0,0],[0,0,1,d],[0,1,0,0],[0,0,0,1]]),
   ('azim270','left',lambda d:[[0,0,-1,-d],[-1,0,0,0],[0,1,0,0],[0,0,0,1]])]
ims=[cv2.imread(f'{pre}_{f}.png',-1) for _,f,_ in V]
h=[np.ptp(np.where(i[...,3]>128)[0])/i.shape[0] for i in ims]; fill=float(np.mean(h)); span=body/fill; d=span/2/math.tan(math.radians(fov/2)); print('fill',[round(x,4) for x in h],'distance',round(d,3))
z=zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED); fr=[]
for k,(n,f,m) in enumerate(V):
    i=ims[k]; i=cv2.resize(i,(1024,1024),interpolation=cv2.INTER_AREA if i.shape[0]>1024 else cv2.INTER_CUBIC); nm=f'images/{k:02d}_{n}.png'; z.writestr(nm,cv2.imencode('.png',i)[1].tobytes())
    e={'file_path':nm,'transform_matrix':m(d)}; 
    if k==0:e['is_canonical_front']=True
    fr.append(e)
z.writestr('transforms.json',json.dumps({'camera_angle_x':math.radians(fov),'frames':fr},indent=1)); z.close()
