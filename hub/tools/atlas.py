# Builds art/atlas.webp (textures for the 3D floor) and art/<id>.webp (covers) from the two arcade repos.
# python3 tools/atlas.py <quest-of-champions> <big-bang-arcade-live> <hub-time art folder> <tilt-warp.woff2>
import sys, json, os, io
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
from fontTools.ttLib import TTFont
Q, L, H, FONT = sys.argv[1:5]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'art')
f = TTFont(FONT); f.flavor = None; buf = io.BytesIO(); f.save(buf)
font = lambda s: ImageFont.truetype(io.BytesIO(buf.getvalue()), s)
q = lambda p: os.path.join(Q, p)
l = lambda p: os.path.join(L, 'site/assets/img', p)
h = lambda p: os.path.join(H, p)
# id: (title for a drawn marquee, colour, screen, marquee or None, side or None, cover, focus x 0-1)
MAIN = {
 'quest':    ('QUEST OF CHAMPIONS', '#d9262b', q('assets/qoc-play.jpg'), None, None, q('assets/qoc-play.jpg'), .5),
 'vendetta': ('T1 VERSUS', '#e08a00', q('assets/cabs/versus-screen.jpg'), q('assets/cabs/versus-marquee.jpg'), q('assets/cabs/versus-side.jpg'), q('assets/cabs/versus-play-super.jpg'), .5),
 'guerilla': ('GORILLA CITY 2032', '#1f9d4d', q('assets/cabs/gorilla-screen.jpg'), q('assets/cabs/gorilla-marquee.jpg'), q('assets/cabs/gorilla-side.jpg'), q('assets/cabs/gorilla-screen.jpg'), .5),
 'gamerboy': ('GAMER BOYZ', '#2f86e0', q('assets/gamerboyz-cover.jpg'), None, None, q('assets/gamerboyz-cover.jpg'), .5),
 'blankman': ('BLANKMAN', '#e2a200', q('assets/cabs/blankman-screen.jpg'), q('assets/cabs/blankman-marquee.jpg'), q('assets/cabs/blankman-side.jpg'), q('assets/cabs/blankman-screen.jpg'), .5),
 'cruizin':  ('GTA380', '#ef6c12', h('game_cruizin.webp'), None, None, h('game_cruizin.webp'), .62),
 'tiny':     ('TINY PROMPTERS', '#1c9fd0', q('assets/tiny-prompters-cover.jpg'), None, None, q('assets/tiny-prompters-cover.jpg'), .5),
 'bslam':    ('BASKETBALL SLAM', '#e8850c', q('assets/slam-cover.jpg'), None, None, q('assets/slam-cover.jpg'), .5),
 'midas':    ('MIDAS KONG', '#b02d9a', q('assets/cabs/midas-screen.jpg'), q('assets/cabs/midas-marquee.jpg'), q('assets/cabs/midas-side.jpg'), h('game_midas.webp'), .5),
 'golf':     ('BIG BANG GOLF', '#24995c', q('games/golf/cover.jpg'), None, None, q('games/golf/cover.jpg'), .55),
 'strays':   ('STREETLIGHT STRAYS', '#178f78', q('assets/cabs/strays-screen.jpg'), q('assets/cabs/strays-marquee.jpg'), q('assets/cabs/strays-side.jpg'), h('game_strays.webp'), .5),
 'cedar':    ('CEDAR CRUSH', '#e2487d', q('assets/cabs/cedar-cover.webp'), None, None, q('assets/cabs/cedar-cover.webp'), .5),
 'bbvs':     ('BIG BANG VS.', '#e84a24', q('assets/cabs/bbvs-screen.jpg'), q('assets/cabs/bbvs-marquee.jpg'), q('assets/cabs/bbvs-side.jpg'), h('game_bbvs.webp'), .5),
 'cacheout': ('CACHE OUT', '#12a19c', q('assets/cabs/cacheout-screen.jpg'), q('assets/cabs/cacheout-marquee.jpg'), q('assets/cabs/cacheout-side.jpg'), q('assets/cabs/cacheout-screen.jpg'), .5),
}
LIVE = {
 'live-last-showing':     (l('last-theater.webp'), .5), 'live-one-of-one': (None, .5), 'live-toothbrush-tunnel': (None, .62),
 'live-rush-hour':        (l('play-rush.webp'), .5),    'live-night-shift': (l('play-night.webp'), .62), 'live-t1-versus': (l('play-t1.webp'), .42),
 'live-big-bang-vs':      (l('play-vs.webp'), .5),      'live-cedar-crush': (l('play-cedar.webp'), .5), 'live-gta380': (l('play-gta.webp'), .5),
 'live-golf':             (l('play-golf.webp'), .42),   'live-basketball': (l('play-slam.webp'), .5),
}
def cover(im, w, hh, fx=.5, fy=.4):
    im = im.convert('RGB'); s = max(w / im.width, hh / im.height); im = im.resize((round(im.width * s) or 1, round(im.height * s) or 1), Image.LANCZOS)
    x = round((im.width - w) * fx); y = round((im.height - hh) * fy); return im.crop((x, y, x + w, y + hh))
def lettering(d, box, text, fill, maxs):
    x0, y0, x1, y1 = box; s = maxs
    while s > 8 and d.textbbox((0, 0), text, font=font(s))[2] > x1 - x0: s -= 1
    b = d.textbbox((0, 0), text, font=font(s)); d.text(((x0 + x1 - b[2] - b[0]) / 2, (y0 + y1 - b[3] - b[1]) / 2), text, font=font(s), fill=fill)
def shade(c, k):
    r, g, b = [int(c[i:i + 2], 16) for i in (1, 3, 5)]; return tuple(max(0, min(255, round(v * k))) for v in (r, g, b))
extra = {k: os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'src-' + k + '.webp') for k in ('live-one-of-one', 'live-toothbrush-tunnel')}
COLS, BW, BH = 5, 400, 256
rows = -(-(len(MAIN) + 0) // COLS); live_y = rows * BH
W, HH = 2048, live_y + 256
at = Image.new('RGB', (W, HH), '#ffffff'); uv = {}
for i, (k, (title, col, scr, mar, side, cov, fx)) in enumerate(MAIN.items()):
    x, y = (i % COLS) * BW, (i // COLS) * BH
    m = Image.open(mar).convert('RGB').resize((256, 64), Image.LANCZOS) if mar else Image.new('RGB', (256, 64), shade(col, 1))
    if not mar:
        d = ImageDraw.Draw(m); d.rectangle((0, 0, 255, 63), outline=shade(col, .7), width=4); lettering(d, (12, 6, 244, 58), title, '#ffffff', 44)
    at.paste(m, (x, y)); at.paste(ImageEnhance.Brightness(cover(Image.open(scr), 256, 192, fx)).enhance(1.12), (x, y + 64))
    if side: s = cover(Image.open(side), 136, 256)
    else:
        s = Image.new('RGB', (136, 256), shade(col, 1)); d = ImageDraw.Draw(s)
        for n, kk in enumerate((1.28, .82, 1.5)): d.polygon([(0, 120 + n * 34), (136, 60 + n * 34), (136, 84 + n * 34), (0, 144 + n * 34)], fill=shade(col, kk))
    at.paste(s, (x + 260, y)); uv[k] = {'m': [x, y, 256, 64], 's': [x, y + 64, 256, 192], 'd': [x + 260, y, 136, 256]}
for i, (k, (src, fx)) in enumerate(LIVE.items()):
    src = src or extra[k]
    if not os.path.exists(src): print('missing', k); continue
    x = i * 148; at.paste(ImageEnhance.Brightness(cover(Image.open(src), 144, 256, fx, .5)).enhance(1.1), (x, live_y)); uv[k] = {'p': [x, live_y, 144, 256]}
ImageDraw.Draw(at).rectangle((2032, 0, 2047, 15), fill='#ffffff')
at.save(os.path.join(OUT, 'atlas.webp'), quality=82, method=6)
json.dump({'w': W, 'h': HH, 'uv': uv}, open(os.path.join(OUT, 'atlas.json'), 'w'), separators=(',', ':'))
for k, v in MAIN.items(): cover(Image.open(v[5]), 640, 400, v[6]).save(os.path.join(OUT, k + '.webp'), quality=78, method=6)
for k, (src, fx) in LIVE.items():
    src = src or extra[k]
    if os.path.exists(src): cover(Image.open(src), 640, 400, .5, .5).save(os.path.join(OUT, k + '.webp'), quality=78, method=6)
sheets = {'sheet_sports.webp': ['darts', 'hockey', 'pool', 'bowling', 'roller', 'claw'], 'sheet_games.webp': ['lasertag', 'shootem', 'bot', 'pilot', 'peg', 'steps'], 'sheet_studio.webp': ['beats', 'guitar', 'keys88', 'kit', 'vocals', 'wax']}
for s, ids in sheets.items():
    im = Image.open(h(s)).convert('RGB'); cw, ch = im.width // 3, im.height // 2
    for n, k in enumerate(ids): cover(im.crop(((n % 3) * cw + 2, (n // 3) * ch + 2, (n % 3 + 1) * cw - 2, (n // 3 + 1) * ch - 2)), 384, 240).save(os.path.join(OUT, k + '.webp'), quality=80, method=6)
print(at.size, os.path.getsize(os.path.join(OUT, 'atlas.webp')), sum(os.path.getsize(os.path.join(OUT, x)) for x in os.listdir(OUT)))
