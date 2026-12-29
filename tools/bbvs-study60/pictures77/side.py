import cv2,numpy as np,sys
# side.py out.jpg cellsize label=file ... rows separated by --
out,S=sys.argv[1],int(sys.argv[2]); rows=[[]]
for a in sys.argv[3:]:
    if a=='--': rows.append([]); continue
    l,f=a.split('=',1); im=cv2.imread(f,-1); 
    if im is None: print('no',f); im=np.zeros((S,S,3),np.uint8)
    if im.ndim==2: im=cv2.cvtColor(im,cv2.COLOR_GRAY2BGR)
    if im.shape[2]==4: al=im[...,3:]/255.; im=(im[...,:3]*al+128*(1-al)).astype(np.uint8)
    h=int(im.shape[0]*S/im.shape[1]); im=cv2.resize(im,(S,h),interpolation=cv2.INTER_AREA); cv2.putText(im,l,(12,30),0,.8,(0,0,0),5,16); cv2.putText(im,l,(12,30),0,.8,(255,255,255),2,16); rows[-1].append(im)
R=[]
for r in rows: h=max(i.shape[0] for i in r); R.append(np.hstack([cv2.copyMakeBorder(i,0,h-i.shape[0],0,0,cv2.BORDER_CONSTANT) for i in r]))
w=max(r.shape[1] for r in R); cv2.imwrite(out,np.vstack([cv2.copyMakeBorder(r,0,0,0,w-r.shape[1],cv2.BORDER_CONSTANT) for r in R]),[1,88])
