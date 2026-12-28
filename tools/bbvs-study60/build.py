#!/usr/bin/env python3
"""Big Bang Vs. build. Applies src/*.js and the listed edits to the Study 59 bundle, and packs the fighter bodies.
usage: build.py <big-bang-vs folder> [output folder]
Fresh bakes are read from $BODY73/bin (see bodies/README.md). Without them, the body files already in the game folder are kept."""
import sys,os,hashlib,re,pathlib,json,shutil
WORK=pathlib.Path(os.environ.get('BODY73','/home/claude/w73')); BODIES=WORK/'bin'; SMALL=WORK/'bin2'; LIST={}
def bodies(game,out):
    if not BODIES.is_dir():
        for f in sorted(game.glob('body-*.bin')):
            LIST[f.name.split('-')[1]]=[f.name,f.stat().st_size]
            if out!=game: shutil.copy(f,out/f.name)
        print(len(LIST),'bodies kept'); return
    sys.path.insert(0,str(HERE/'bodies' if (HERE/'bodies').is_dir() else WORK/'bake')); from squeeze import load,squeeze
    SMALL.mkdir(exist_ok=True)
    for f in sorted(BODIES.glob('*.b73')):
        t=SMALL/f.name
        if not t.exists() or t.stat().st_mtime<f.stat().st_mtime: squeeze(*load(str(f)),str(t))
    for f in out.glob('body-*.bin'): f.unlink()
    for f in sorted(SMALL.glob('*.b73')):
        d=f.read_bytes(); n=f'body-{f.stem}-{hashlib.sha256(d).hexdigest()[:10]}.bin'; (out/n).write_bytes(d); LIST[f.stem]=[n,len(d)]
    print(len(LIST),'bodies',round(sum(v[1] for v in LIST.values())/1048576,1),'MB')
HERE=pathlib.Path(__file__).parent; BASE='fight-0e2a52773d2d.js'
def build(game):
    s=(game/BASE).read_text()
    for name,old,new in edits():
        n=s.count(old)
        if n!=1: raise SystemExit(f'{name}: anchor found {n} times')
        s=s.replace(old,new)
    return s
def edits():
    src=lambda n:(HERE/'src'/n).read_text()
    ns={}; exec((HERE/'edits.py').read_text(),dict(src=src,LIST='const LIST73='+json.dumps(LIST,separators=(',',':'))+';'),ns); return ns['EDITS']
if __name__=='__main__':
    game=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else game
    bodies(game,out); s=build(game); h='fight-'+hashlib.sha256(s.encode()).hexdigest()[:12]+'.js'
    for f in out.glob('fight-*.js'):
        if out!=game and f.name!=BASE and f.name!='fight-460894894777.js': f.unlink()
    (out/h).write_text(s)
    (out/'CREDITS.txt').write_text((HERE/'CREDITS.txt').read_text())
    i=(game/'index.html').read_text(); i=re.sub(r'fight-[0-9a-f]{12}\.js',h,i).replace('data-study="59-local"','data-study="60"'); (out/'index.html').write_text(i); print(h,len(s))
