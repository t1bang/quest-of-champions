# nrm.py in.png out.png [long side] [x0 y0 x1 y1] : surface map with YOSO-normal 1.8 (Stable-X, Apache 2.0) on this machine. one step, no text, no noise
import sys,time,json,torch,numpy as np,cv2
from PIL import Image
from diffusers import UNet2DConditionModel,AutoencoderKL
from diffusers.models import ControlNetModel
from safetensors.torch import load_file
torch.set_grad_enabled(False); torch.set_num_threads(2); M='/home/claude/n2/m/yoso/'; _N=None
def rss(t):
    if __import__('os').environ.get('RSS'): m={l.split(':')[0]:l.split()[1] for l in open('/proc/self/smaps_rollup') if ':' in l and 'kB' in l}; print('  ',t,'own',int(m['Anonymous'])//1024,'MB of',int(m['Rss'])//1024,flush=True)
def net():
    global _N
    if _N is None:
        D='/home/claude/n2/m/yoso16/'; g=lambda C,p:C.from_pretrained(D+p,torch_dtype=torch.bfloat16,low_cpu_mem_usage=True).eval()
        c=json.load(open(D+'controlnet/config.json')); cn=ControlNetModel.from_config({k:v for k,v in c.items() if not k.startswith('_')}).to(torch.bfloat16); r=cn.load_state_dict(load_file(D+'controlnet/diffusion_pytorch_model.safetensors'),strict=False,assign=True); assert not [k for k in r.missing_keys if 'controlnet_cond' not in k] and not r.unexpected_keys
        vae=g(AutoencoderKL,'vae'); vae.enable_tiling(); _N=(vae,cn.eval(),g(UNet2DConditionModel,'unet'))
    return _N
def control(cn,x,e):
    t=cn.time_embedding(cn.time_proj(torch.tensor([0])).to(x.dtype)); h=cn.conv_in(x); R=(h,)
    for b in cn.down_blocks:
        if getattr(b,'has_cross_attention',False): h,q=b(hidden_states=h,temb=t,encoder_hidden_states=e)
        else: h,q=b(hidden_states=h,temb=t)
        R+=q
    return R,cn.mid_block(h,t,encoder_hidden_states=e)
def normal(rgb,long=1024):
    """rgb uint8 on white. returns HxWx3 unit normals in the model's own axes"""
    vae,cn,un=net(); H,W=rgb.shape[:2]; k=long/max(H,W); h,w=int(round(H*k/64))*64,int(round(W*k/64))*64; im=np.asarray(Image.fromarray(rgb).resize((w,h),Image.LANCZOS)).astype(np.float32)/127.5-1; x=torch.from_numpy(im).permute(2,0,1)[None]; e=torch.load('/home/claude/n2/m/empty.pt'); z=vae.encode(x.to(torch.bfloat16)).latent_dist.mode()*vae.config.scaling_factor; rss('encoded')
    z=z.to(torch.bfloat16); e=e.to(torch.bfloat16); d,m=control(cn,z,e); y=un(z,0,encoder_hidden_states=e,down_block_additional_residuals=d,mid_block_additional_residual=m,return_dict=False)[0]
    rss('surface'); del d,m; n=vae.decode(y/vae.config.scaling_factor,return_dict=False)[0][0].permute(1,2,0).float().numpy(); rss('decoded'); n=cv2.resize(n,(W,H),interpolation=cv2.INTER_CUBIC); return n/np.maximum(1e-6,np.linalg.norm(n,axis=2,keepdims=True))
if __name__=='__main__':
    im=Image.open(sys.argv[1]); 
    if im.mode=='RGBA': b=Image.new('RGB',im.size,(255,255,255)); b.paste(im,(0,0),im.split()[3]); im=b
    a=np.asarray(im.convert('RGB')); L=int(sys.argv[3]) if len(sys.argv)>3 else 1024; t=time.time(); n=normal(a,L); print('surface map',a.shape,L,round(time.time()-t),'s'); Image.fromarray(((n+1)*127.5).clip(0,255).astype(np.uint8)).save(sys.argv[2])
