"""pics74.py : the pictures, one file each, so a page only fetches what it shows. Reads the old packs in the game folder, writes <out>/art/ and returns the names."""
import gzip,json,base64,io,hashlib,re,pathlib
from PIL import Image
PACK=('roster-b41ba77e86d4.bin','roster-87a7f7df2298.bin','roster-81eb7438536e.bin')
CACHE=pathlib.Path('/home/claude/w74/artcache'); NEW=pathlib.Path(__file__).parent/'faces'
def put(out,name,raw,ext,names):
    n=f'{name}-{hashlib.sha256(raw).hexdigest()[:8]}.{ext}'; p=out/'art'/n; names.add(n)
    if not p.exists(): p.write_bytes(raw)
    return n
def webp(im,q): b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=6); return b.getvalue()
def small(key,make):
    """re-encoding is slow, so keep the result"""
    CACHE.mkdir(parents=True,exist_ok=True); p=CACHE/key
    if not p.exists(): p.write_bytes(make())
    return p.read_bytes()
def pictures(game,out,order):
    (out/'art').mkdir(exist_ok=True); names=set(); A=json.loads(b''.join(gzip.open(game/f).read() for f in PACK)); art=[]
    for i,s in enumerate(A):
        if i<3: art.append(None); continue
        h,b=s.split(',',1); art.append(put(out,f'{i:03d}',base64.b64decode(b),{'jpeg':'jpg'}.get(h.split('/')[1].split(';')[0],h.split('/')[1].split(';')[0]),names))
    sheets=sorted({re.match(r'anime(\d+)-',f.name).group(1):f for f in game.glob('anime*-*.webp') if f.name!='anime10-de9de871d2df.webp'}.items(),key=lambda x:int(x[0])); face={}
    for e,i in enumerate(order):
        f=dict(sheets)[str(e//4)]
        def cut(f=f,e=e): im=Image.open(f).convert('RGB'); c,r=e%2,e%4//2; w=im.width//2; return webp(im.crop((c*w,r*w,c*w+w,r*w+w)),72)
        face[i]=put(out,i,small(f'face-{f.stem}-{e}.webp',cut),'webp',names)
    # redrawn portraits (faces/<id>.webp) take the place of the old ones, in the grid of all fighters too
    new={i:NEW/f'{i}.webp' for i in order if (NEW/f'{i}.webp').exists()}; tag=''.join(hashlib.sha256(p.read_bytes()).hexdigest()[:6] for p in new.values())
    for i,p in new.items(): face[i]=put(out,i,small(f'face-new-{hashlib.sha256(p.read_bytes()).hexdigest()[:10]}.webp',lambda p=p:webp(Image.open(p).convert('RGB').resize((627,627),Image.LANCZOS),80)),'webp',names)
    t=next(game.glob('thumbs-551201080470.webp')); s=next(game.glob('skyline-c6a290586025.webp'))
    def whole(f):
        im=Image.open(f).convert('RGB')
        if f==t:
            c=im.width//8
            for i,p in new.items(): e=order.index(i); im.paste(Image.open(p).convert('RGB').resize((c,c),Image.LANCZOS),(e%8*c,e//8*c))
        return im
    big=lambda f,size,q:(lambda:webp((lambda im:im if size is None else im.resize(size,Image.LANCZOS))(whole(f)),q))
    css={'grid':put(out,'grid',small(f'grid{tag}.webp',big(t,None,70)),'webp',names),'gridm':put(out,'gridm',small(f'gridm{tag}.webp',big(t,(1152,1152),72)),'webp',names),'city':put(out,'city',small('city.webp',big(s,None,74)),'webp',names),'citym':put(out,'citym',small('citym.webp',big(s,(1254,706),70)),'webp',names)}
    # a postage stamp of all 57 portraits, inside the page: something to see while a picture is on its way
    tiny='data:image/webp;base64,'+base64.b64encode(small(f'tiny3{tag}.webp',big(t,(288,288),26))).decode()
    for f in (out/'art').iterdir():
        if f.name not in names: f.unlink()
    print(len(names),'pictures',round(sum((out/'art'/n).stat().st_size for n in names)/1048576,1),'MB',{k:(out/'art'/v).stat().st_size//1024 for k,v in css.items() if k!='tiny'},'face avg KB',sum((out/'art'/v).stat().st_size for v in face.values())//57//1024)
    print('tiny',len(tiny)//1024,'KB'); css['tiny']=tiny; return art,face,css
