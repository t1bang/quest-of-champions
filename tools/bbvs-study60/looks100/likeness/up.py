# up.py : enlarges each drawn face four times with Real-ESRGAN "anime 6B" (BSD-3, runs here on the processor)
import torch,torch.nn as nn,torch.nn.functional as F,numpy as np,pickle,glob,os,time,sys; from PIL import Image
class D(nn.Module):
    def __init__(s,n=64,g=32):
        super().__init__(); s.conv1=nn.Conv2d(n,g,3,1,1); s.conv2=nn.Conv2d(n+g,g,3,1,1); s.conv3=nn.Conv2d(n+2*g,g,3,1,1); s.conv4=nn.Conv2d(n+3*g,g,3,1,1); s.conv5=nn.Conv2d(n+4*g,n,3,1,1)
    def forward(s,x):
        l=lambda v:F.leaky_relu(v,.2); a=l(s.conv1(x)); b=l(s.conv2(torch.cat((x,a),1))); c=l(s.conv3(torch.cat((x,a,b),1))); d=l(s.conv4(torch.cat((x,a,b,c),1))); return s.conv5(torch.cat((x,a,b,c,d),1))*.2+x
class R3(nn.Module):
    def __init__(s): super().__init__(); s.rdb1,s.rdb2,s.rdb3=D(),D(),D()
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*.2+x
class Net(nn.Module):
    def __init__(s,k=6):
        super().__init__(); s.conv_first=nn.Conv2d(3,64,3,1,1); s.body=nn.Sequential(*[R3() for _ in range(k)]); s.conv_body=nn.Conv2d(64,64,3,1,1); s.conv_up1=nn.Conv2d(64,64,3,1,1); s.conv_up2=nn.Conv2d(64,64,3,1,1); s.conv_hr=nn.Conv2d(64,64,3,1,1); s.conv_last=nn.Conv2d(64,3,3,1,1)
    def forward(s,x):
        l=lambda v:F.leaky_relu(v,.2); f=s.conv_first(x); f=f+s.conv_body(s.body(f)); f=l(s.conv_up1(F.interpolate(f,scale_factor=2))); f=l(s.conv_up2(F.interpolate(f,scale_factor=2))); return s.conv_last(l(s.conv_hr(f)))
if __name__=='__main__':
    os.makedirs('up',exist_ok=True); torch.set_num_threads(2); w=torch.load('sr/anime6b.pth',map_location='cpu',weights_only=True); w=w.get('params_ema',w); net=Net(); net.load_state_dict(w); net.eval(); P=pickle.load(open('portraits.pkl','rb')); box=pickle.load(open('up/box.pkl','rb')) if os.path.exists('up/box.pkl') else {}
    for n in sys.argv[1:] or list(P):
        p=np.asarray(P[n][0]); f=sorted(glob.glob(f'/home/claude/quest-of-champions/games/big-bang-vs/art/{n}-*.webp'),key=os.path.getmtime)[-1]; im=Image.open(f).convert('RGB'); lo,hi=p[:,:2].min(0),p[:,:2].max(0); c=(lo+hi)/2; r=max(hi-lo)*.72; b=[int(max(0,c[0]-r)),int(max(0,c[1]-r)),int(min(im.width,c[0]+r)),int(min(im.height,c[1]+r))]; t=time.time()
        x=torch.from_numpy(np.asarray(im.crop(b)).copy()).permute(2,0,1)[None].float()/255
        with torch.inference_mode(): y=net(x)[0].permute(1,2,0).clamp(0,1).numpy()
        Image.fromarray((y*255).round().astype(np.uint8)).save(f'up/{n}.png'); box[n]=b; pickle.dump(box,open('up/box.pkl','wb')); print(n,b,y.shape,'%.0f s'%(time.time()-t),flush=True)
