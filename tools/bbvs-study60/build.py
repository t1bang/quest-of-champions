#!/usr/bin/env python3
"""Study 60 build. Applies src/*.js and the listed edits to the Study 59 bundle.
usage: build.py <big-bang-vs folder> [--write]"""
import sys,hashlib,re,pathlib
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
    ns={}; exec((HERE/'edits.py').read_text(),dict(src=src),ns); return ns['EDITS']
if __name__=='__main__':
    game=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else game
    s=build(game); h='fight-'+hashlib.sha256(s.encode()).hexdigest()[:12]+'.js'
    for f in out.glob('fight-*.js'):
        if out!=game and f.name!=BASE and f.name!='fight-460894894777.js': f.unlink()
    (out/h).write_text(s)
    i=(game/'index.html').read_text(); i=re.sub(r'fight-[0-9a-f]{12}\.js',h,i).replace('data-study="59-local"','data-study="60"'); (out/'index.html').write_text(i); print(h,len(s))
