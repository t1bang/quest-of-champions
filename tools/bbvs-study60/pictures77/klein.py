# klein.py : FLUX.2 klein 4B (Apache 2.0) on this machine's own processor, weights read straight from disk so it fits in small memory
# python3 klein.py job.json        job = [{out, prompt, refs:[...], w, h, steps, seed, refpx}]
import sys,json,os,time,gc,hashlib,torch,numpy as np
from PIL import Image
M='/home/claude/n2/m/klein'; C='/home/claude/n2/m/emb'; os.makedirs(C,exist_ok=True); torch.set_num_threads(int(os.environ.get('TH','2'))); torch.set_grad_enabled(False)
sys.path.insert(0,'/home/claude/n2/py'); import lock77
def key(p): return f'{C}/{hashlib.sha1(p.encode()).hexdigest()[:16]}.pt'
def text(prompts):
    todo=[p for p in dict.fromkeys(prompts) if not os.path.exists(key(p))]
    if not todo: return
    from transformers import Qwen3ForCausalLM,Qwen2TokenizerFast
    t=time.time(); tok=Qwen2TokenizerFast.from_pretrained(M+'/tokenizer'); te=Qwen3ForCausalLM.from_pretrained(M+'/text_encoder',dtype=torch.bfloat16,low_cpu_mem_usage=True).eval()
    # only the first 27 layers are ever read
    te.model.layers=te.model.layers[:27]; te.model.norm=torch.nn.Identity(); print('text model open',round(time.time()-t),'s',flush=True)
    for p in todo:
        t=time.time(); s=tok.apply_chat_template([{'role':'user','content':p}],tokenize=False,add_generation_prompt=True,enable_thinking=False); q=tok(s,return_tensors='pt',padding='max_length',truncation=True,max_length=512)
        o=te.model(input_ids=q['input_ids'],attention_mask=q['attention_mask'],output_hidden_states=True,use_cache=False); h=torch.stack([o.hidden_states[k] for k in(9,18,27)],1); b,c,n,d=h.shape; h=h.permute(0,2,1,3).reshape(b,n,c*d).clone(); torch.save(h.to(torch.bfloat16),key(p)); open(key(p)+'.n','w').write(str(int(q['attention_mask'].sum()))); print('  words read',int(q['attention_mask'].sum()),'tokens',round(time.time()-t),'s',flush=True)
    del te; gc.collect()
def words(p):
    e=torch.load(key(p)); n=os.path.exists(key(p)+'.n') and int(open(key(p)+'.n').read()); return e[:,:max(64,(n+15)//16*16)] if n and os.environ.get('TRIM') else e
def fit(im,px):
    # keep the shape, limit the number of pixels, sides divisible by 16
    w,h=im.size; k=min(1,(px/(w*h))**.5); return im.resize((max(16,round(w*k/16)*16),max(16,round(h*k/16)*16)),Image.LANCZOS)
def main(jobs):
    text([j['prompt'] for j in jobs])
    from diffusers import Flux2KleinPipeline,Flux2Transformer2DModel,AutoencoderKLFlux2,FlowMatchEulerDiscreteScheduler
    from transformers import Qwen2TokenizerFast
    t=time.time(); tr=Flux2Transformer2DModel.from_pretrained(M+'/transformer',torch_dtype=torch.bfloat16,low_cpu_mem_usage=True).eval(); vae=AutoencoderKLFlux2.from_pretrained(M+'/vae',torch_dtype=torch.bfloat16).eval(); vae.enable_tiling() if hasattr(vae,'enable_tiling') else None
    pipe=Flux2KleinPipeline(scheduler=FlowMatchEulerDiscreteScheduler.from_pretrained(M+'/scheduler'),vae=vae,text_encoder=None,tokenizer=Qwen2TokenizerFast.from_pretrained(M+'/tokenizer'),transformer=tr,is_distilled=True); pipe.set_progress_bar_config(disable=True); print('picture model open',round(time.time()-t),'s',flush=True)
    for j in jobs:
        t=time.time(); refs=[]
        for r in j.get('refs',[]):
            f,px=(r,j.get('refpx',1024*1024)) if isinstance(r,str) else r; im=Image.open(f)
            if im.mode=='RGBA': b=Image.new('RGB',im.size,(128,128,128)); b.paste(im,(0,0),im.split()[3]); im=b
            refs.append(fit(im.convert('RGB'),px))
        st=[time.time()]
        def cb(p,i,ts,kw): st.append(time.time()); print('  step',i+1,round(st[-1]-st[-2]),'s',flush=True); return kw
        im=pipe(image=refs or None,prompt_embeds=words(j['prompt']),height=j['h'],width=j['w'],num_inference_steps=j.get('steps',4),guidance_scale=1.0,generator=torch.Generator('cpu').manual_seed(j.get('seed',0)),callback_on_step_end=cb,output_type='latent').images
        t2=time.time(); torch.save(im,j['out'][:-4]+'.lat.pt'); lock77.take('nrm','bake'); im=vae.decode(im.to(torch.bfloat16),return_dict=False)[0].float(); lock77.free('nrm'); im=Image.fromarray(((im[0].clamp(-1,1)+1)*127.5).round().byte().permute(1,2,0).numpy()); print('  drawn out',round(time.time()-t2),'s',flush=True)
        im.save(j['out']); print('made',j['out'],im.size,'refs',[r.size for r in refs],round(time.time()-t),'s',flush=True)
if __name__=='__main__': main(json.load(open(sys.argv[1])))
