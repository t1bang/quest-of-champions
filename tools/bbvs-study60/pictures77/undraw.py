# undraw.py name.png : the last step again, from the saved raw result
import sys,time,torch,numpy as np; sys.path.insert(0,'/home/claude/n2/py'); import lock77
from PIL import Image
from diffusers import AutoencoderKLFlux2
M=[l.split('=')[1].strip().strip("'") for l in open('/home/claude/n2/py/klein.py') if l.startswith('M=')] ; M=M[0] if M else None
if __name__=='__main__':
    lock77.take('nrm','bake'); import klein; vae=AutoencoderKLFlux2.from_pretrained(klein.M+'/vae',torch_dtype=torch.bfloat16).eval(); vae.enable_tiling()
    for f in sys.argv[1:]:
        with torch.no_grad(): im=vae.decode(torch.load(f[:-4]+'.lat.pt').to(torch.bfloat16),return_dict=False)[0].float()
        Image.fromarray(((im[0].clamp(-1,1)+1)*127.5).round().byte().permute(1,2,0).numpy()).save(f); print('made',f,im.shape)
