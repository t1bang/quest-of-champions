import { createLobbySounds } from './lobby-sounds.js?v=hall-1';
import { GAMES as baseGames, SONGS, MUSIC_PAGES, DONATE, SOCIALS, CLAIM_HELP, BGM, SOON, MACHINES, VAULT, SOCIAL_AUTH, JUKEBOX_PLAYLIST, WALL_VIDEO, WALL_SONG } from './config.js?v=versus-17';
import { PRIZES, REWARDS, REAL_PRIZES_LIVE, BAR, TOKEN_PACK, WEAR, SLOTS, JEWELRY, DEFAULT_FIT, MOVES, UPGRADES } from './prizes.js?v=crew-2';
import { TITLES,reactions,beatCopy,challenge } from './encore.js?v=encore-1';
import { createMoves, SPRITE } from './moves.js?v=crew-2';
import { createLive } from './live.js';
import { createAlerts } from './alerts.js';
import { openBartender, BARTENDER } from './bartender.js';
import { createVoice } from './voice.js';
import { createVersus } from './versus.js';
import { EMOTES,drawAvatar as artAvatar, paintIcons, iconTag } from './avatar.js?v=crew-2';
import { COVERS, playTrailer } from './art.js?v=versus-17';
import { buildRoom, DIMS } from './room.js?v=one1';
import { createX2 } from './x2.js?v=stats-1';
import { supabase, authHeaders, playerCall, enabledProviders, escapeHtml, createActivityTracker } from './player-services.js';
import { GAME_SERVICES, saveFor, createSiteTracker } from './game-services.js?v=blackout-1';

import { matches, selections, searchBox, bindSearch } from './discovery.js?v=cedar-1';
import { gameShelf } from './game-shelf.js?v=cedar-1';

import { CEDAR } from './cedar-cabinet.js?v=cedar-1';

import { BBVS } from './bbvs.js?v=free1';
import { CACHEOUT } from './cacheout.js?v=launch-2';
const ONE = {id:'one',title:'One of One',genre:'LIVE • Party',color:'#fa532d',trim:'#dbff35',art:'one.svg',play:'https://live.bigbangarcade.com/studio?game=one#gift-lab',blurb:'Pick a rare number. Survive the rooftop. Play solo, simulate 500 viewers or connect your TikTok LIVE.'};
const GAMES = [...baseGames, CEDAR, BBVS, CACHEOUT, ONE];
const $ = s => document.querySelector(s);
// anonymous activity counts for the admin hub (hub.js loads after this file, so early calls wait for it)
import { createGameStats, createCabinetVisit } from './arcade-stats.js?v=detail1';
const stats = createGameStats(function publish(id,kind,value,tries=0){
  if (window.bbHubAs) window.bbHubAs(id,kind,value);
  else if (tries<5) setTimeout(()=>publish(id,kind,value,tries+1),500);
});
const hub = (kind, val, tries = 0) => { if (!tries && kind === 'laser_start') sit('lasertag'); if (!tries && kind === 'laser_end') leaveSeat(); try { if (!tries && window.__bbaLive) { const k = String(kind); if (k.startsWith('open:')) window.__bbaLive.event('game', k.slice(5)); else if (k.startsWith('mini:')) window.__bbaLive.event('mini', 1); } } catch {} try { if (window.bbHub) window.bbHub(kind, val); else if (tries < 20) setTimeout(() => hub(kind, val, tries + 1), 300); } catch {} };
// Time at a lobby game, from sitting down to walking away. Cabinets do the same in launchGame.
let seat = null, seatFor = null;
const sit = id => { seat?.close(); seat = createCabinetVisit(seconds => { if (seconds > 4) stats.report(id, 'cabinet_seconds', seconds); }); seat.visible(!document.hidden); };
const leaveSeat = () => { seat?.close(); seat = null; };
document.addEventListener('visibilitychange', () => seat?.visible(!document.hidden));
addEventListener('pagehide', e => { if (e.persisted) seat?.visible(false); else leaveSeat(); });
addEventListener('pageshow', () => seat?.visible(!document.hidden));
const view = $('#view'), panel = $('#panel'), pbody = $('#pbody');
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
let toastT;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// ---------------- online database ----------------
let auth = store.get('bba-auth') || {}, me = null;
const activity = createActivityTracker();
const siteActivity = createSiteTracker(playerCall);
setInterval(()=>siteActivity.flush(),10000);
setInterval(() => activity.flush(), 30000);
addEventListener('pagehide',()=>{activity.stop();siteActivity.flush();});
addEventListener('pointerdown', () => { activity.input(); playUsed = Date.now(); });
addEventListener('keydown', () => { activity.input(); playUsed = Date.now(); });
// Time played: a running total, today's total and a split by game, kept in this browser. It counts while the page
// is in front and in use: a game on screen, or the lobby touched in the last two minutes. Once there is a player
// profile (a nickname or an account) the same seconds are added to that profile every two minutes, per game and
// day and nothing else, so the owners' hub can show time played. Off with ?hub=off or Global Privacy Control.
const playLog = Object.assign({ total: 0, today: 0, day: '', games: {} }, store.get('bba-playtime') || {});
let playTick = Date.now(), playUsed = Date.now();
const hm = secs => { const s = Math.round(secs), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}h ${String(m).padStart(2, '0')}m` : m ? `${m}m` : `${s}s`; };
setInterval(() => {
  const now = Date.now(), dt = (now - playTick) / 1000, gf = document.querySelector('#gf'), inGame = !!gf && !gf.hidden; playTick = now;
  if (dt > 40 || document.hidden || !document.hasFocus() || (!inGame && now - playUsed > 120000)) return;
  const day = new Date().toDateString(), g = inGame && /^[a-z0-9_-]{2,24}$/.test(gf.dataset.game || '') ? gf.dataset.game : 'arcade';
  if (playLog.day !== day) { playLog.day = day; playLog.today = 0; }
  playLog.total += dt; playLog.today += dt; playLog.games[g] = (playLog.games[g] || 0) + dt; store.set('bba-playtime', playLog);
  playWait[g] = (playWait[g] || 0) + dt; if (now - playSent > 120000) sendPlay();
}, 15000);
const playWait = {}; let playSent = Date.now(), playBusy = false;
const playOff = () => { try { return localStorage.getItem('bbh.off') === '1' || !!navigator.globalPrivacyControl || /[?&](solo|nohub)=/.test(location.search); } catch { return true; } };
async function sendPlay(leaving) {
  const games = {}; let sum = 0; for (const k in playWait) { const v = Math.floor(playWait[k]); if (v > 0) { games[k] = v; sum += v; } }
  if (!auth.pid || playBusy || sum < 5 || playOff()) return;
  playBusy = true; playSent = Date.now(); for (const k in games) playWait[k] -= games[k];
  try {
    const r = await fetch(`${SOCIAL_AUTH.url}/rest/v1/rpc/bba_playtime`, { method: 'POST', keepalive: !!leaving,
      headers: { apikey: SOCIAL_AUTH.key, 'Content-Type': 'application/json', ...await authHeaders() }, body: JSON.stringify({ p_action: 'add', p_body: { ...auth, games } }) });
    if (!r.ok && r.status >= 500) throw new Error('later');
  } catch { for (const k in games) playWait[k] = (playWait[k] || 0) + games[k]; }   // keep it for the next try
  playBusy = false;
}
addEventListener('pagehide', () => sendPlay(true));
async function api(a, body, q = '', signal) {
  const r = await fetch(`/api/arcade?a=${a}${q}`, body ? { signal, method: 'POST', headers: { 'Content-Type': 'application/json', ...await authHeaders() }, body: JSON.stringify({ ...auth, ...body }) } : undefined);
  const j = await r.json().catch(() => ({ error: 'The arcade database is not reachable right now' }));
  if (!r.ok) throw new Error(j.error || 'Something went wrong');
  if (j.welcome) setTimeout(() => toast(`SIGN-IN BONUS: +${j.welcome} TOKENS`), 1200);
  return j;
}
// One arcade-wide level from every token ever earned, in any game (the database uses the same formula).
const levelOf = earned => 1 + Math.floor(Math.sqrt(Math.max(0, earned || 0) / 20));
let tokSeen = null;
function setMe(p) {
  if (p && me && !(p.claims || []).length && (me.claims || []).length && p.name === me.name) p.claims = me.claims; // some replies leave claims out
  if (p && me && !p.outfit && me.outfit && p.name === me.name) p.outfit = me.outfit;
  if (p && p.outfit && Object.keys(p.outfit).length && !store.get('bba-fit')) myFit = cleanFit(p.outfit, p.closet);
  me = p; activity.enabled(!!p?.linked && !!p?.analytics); siteActivity.enabled(!!p?.linked && !!p?.analytics); if (p && p.avatar && !store.get('bba-av')) myAv = cleanAv(p.avatar);
  if (p && tokSeen != null && p.tokens > tokSeen) { try { window.__bbaMoves && window.__bbaMoves.toss(); } catch {} } tokSeen = p ? p.tokens : null;
  $('#tok b').textContent = p ? p.tokens : 0;
  const icon = p && (PRIZES.find(x => x.id === p.badge) || {}).icon;
  $('#who').textContent = p ? (icon ? icon + ' ' : '') + p.name + (p.local ? '' : ' · LV ' + levelOf(p.earned)) : 'SIGN IN';
}
async function earn(why, game, score) {
  if (!auth.pid) return;
  try { const r = await api('earn', { why, game, score }); setMe(r.player); if (r.gained && (why === 'minute' || why === 'trailer') && window.__bbaLive) window.__bbaLive.event(why, 1); if (r.gained) toast(why === 'daily' && r.streak ? `DAY ${r.streak} STREAK: +${r.gained} TOKENS` : `+${r.gained} TOKENS`); } catch {}
}
async function join(name) {
  name = String(name).replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0,16);
  if (name.length < 2) throw new Error('Pick a nickname of 2–16 characters');
  store.set('bba-guest-name', name);
  // A nickname makes an online player straight away: tokens, levels and leaderboards work without signing in.
  // The player is tied to this browser by a secret; signing in later keeps it on every device.
  try {
    const r = await api('join', { name });
    auth = { pid: r.pid, key: r.key }; store.set('bba-auth', auth); setMe(r.player);
    api('avatar', { av: myAv }).then(x => { if (x?.player) setMe(x.player); }).catch(() => {});
    setTimeout(() => earn('daily'), 2800);
  } catch { setMe({ local:true, name, tokens:0, earned:0, closet:[], badge:'' }); }
}

// ---------------- the 3D room ----------------
const svgUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
GAMES.forEach(g => { g.art = g.art || svgUrl(COVERS[g.id]); });
const soonCard = g => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d0508"/><stop offset="1" stop-color="${g.color}"/></linearGradient></defs><rect width="400" height="400" fill="url(#s)"/><rect x="14" y="14" width="372" height="372" fill="none" stroke="#fff" stroke-width="6"/><text x="200" y="170" text-anchor="middle" font-family="Impact,'Arial Black',sans-serif" font-size="${g.title.length > 14 ? 40 : 54}" fill="#fff" stroke="#000" stroke-width="2">${g.title.toUpperCase()}</text><text x="200" y="250" text-anchor="middle" font-family="Impact,'Arial Black',sans-serif" font-size="34" fill="#ffc93a">COMING SOON</text><text x="200" y="330" text-anchor="middle" font-family="monospace" font-size="16" fill="#fff">BIG BANG ARCADE</text></svg>`;
SOON.forEach(g => { g.art = g.art || svgUrl(soonCard(g)); });
const cover = g => `<img src="${g.art}" alt="${g.title} cover art">`;
await Promise.race([Promise.all([document.fonts.load('40px Bungee'), document.fonts.load('16px "Press Start 2P"')]).catch(() => {}), new Promise(r => setTimeout(r, 1800))]);
const handlers = { encore:id=>openEncore(id), game: g => g.physics ? openMini(g.id) : openGame(g), bigbox: () => openBigBox(), jukebox: () => openJukebox(), closet: () => openCloset(), prizes: () => openPrizes(), scores: () => openBoard('all'), donate: () => openDonate(), credits: () => openCredits(), soon: g => g.physics ? openMini(g.id) : openSoon(g), vault: () => openVault(), bar: () => openBar(), sit: id => sitDown(id), takeSeat, mini: k => openMini(k), eastwing: () => goTo('claw'), arena: () => enterArena(), club: () => enterClub(), dj: () => openDj(), book: i => x2 && x2.book(i), x2: what => x2 && x2.act(what) };
const wallId = ((WALL_VIDEO || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1] || '';
const room = buildRoom(view, GAMES, PRIZES, handlers, MACHINES, { wallVideo: !!wallId });
// The wall board in the lobby shows the real arcade standings and refreshes while the room is open.
const refreshWall = () => { if ($('#gf').hidden && room && room.setScores && !document.hidden) board('all').then(r => room.setScores(r.rows)).catch(() => {}); };
refreshWall(); setInterval(refreshWall, 60000);
const stations = room ? room.stations : Object.fromEntries([...GAMES.map(g => [g.id, { id: g.id, label: 'PLAY ' + g.title.toUpperCase(), open: () => openGame(g) }]),
  ...Object.entries(TITLES).map(([id,label])=>[id,{id,label,room2:id==='wax'?'encore':id==='steps'?'steps':'studio',open:()=>openEncore(id)}]),
  ...MACHINES.filter(g=>g.physics).map(g => [g.id, {id:g.id,label:'PLAY '+g.title.toUpperCase(),open:()=>openMini(g.id)}]),
  ...SOON.map(g => [g.id, { id: g.id, label: 'COMING SOON: ' + g.title.toUpperCase(), open: () => openSoon(g) }]),
  ...[['darts', 'PLAY DARTS'], ['pool', 'PLAY POOL'], ['hockey', 'PLAY AIR HOCKEY'], ['bowling', 'GO BOWLING']].map(([id, label]) => [id, { id, label, open: () => openMini(id) }]),
  ...[['bar', 'VISIT THE BAR'], ['arena', 'ENTER THE ARENA'], ['club', 'ENTER THE CLUB'], ['dj', 'STEP UP TO THE DJ BOOTH'], ['vault', 'OPEN THE BIG BANG VAULT'], ['eastwing', 'EAST WING • PRIZE CLAW'], ['bigbox', 'OPEN THE BIG BANG BOX'], ['jukebox', 'OPEN THE JUKEBOX'], ['closet', 'OPEN MY CLOSET'], ['prizes', 'SHOP THE PRIZE WALL'], ['scores', 'SEE THE LEADERBOARD'], ['donate', 'DONATE'], ['credits', 'CREDITS + SOCIALS']].map(([id, label]) => [id, { id, label, open: handlers[id] }])]);
hub('ready');
if (!room) { $('#hint').textContent = 'YOUR BROWSER CANNOT SHOW THE 3D ROOM. USE THE MAP BUTTON.'; $('#stick').hidden = true; }

// ---------------- movement + controls ----------------
const P = { x: 0, z: 780, yaw: 0, pitch: 0, eye: 300 }, keys = {}, joy = { x: 0, y: 0 };
let goal = null, near = null, walkT = 0, bob = 0, stride = 0;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const physicsTitles = {hockey:'AIR HOCKEY',bowling:'BOWLING',pool:'POOL',roller:'BIG BANG ROLL',claw:'PRIZE CLAW'};
const cabinets = new Map(GAMES.map(g => [g.id, g]));
function sportsHeading(kind) {
  if (!['pool','bowling','hockey'].includes(kind)) return `<h2>${physicsTitles[kind]}</h2>`;
  return `<h2 class="sports-banner art-${kind}"><span>${physicsTitles[kind]}</span></h2>`;
}
for (const [id,title] of Object.entries(physicsTitles)) cabinets.set(id,{id,title,color:'#ffc93a'});
for (const [id,title] of Object.entries(TITLES)) if(stations[id]) cabinets.set(id,{id,title,color:'#45f6de'});
if(stations.lasertag)cabinets.set('lasertag',{id:'lasertag',title:'Laser Tag',color:'#39ecff'});
if(stations.closet)cabinets.set('closet',{id:'closet',title:'My Closet',color:'#ffc93a'});
const catalog = [
  ...GAMES.map(game=>({...game, group:'Cabinets'})),
  ...(stations.lasertag?[{id:'lasertag',title:'Laser Tag',group:'Arcade Physics',genre:'Teams 3v3'}]:[]),
  ...Object.entries(physicsTitles).map(([id,title])=>({id,title,group:'Arcade Physics',genre:id==='claw'?'Prizes':'Sports'})),
  ...Object.entries(TITLES).filter(([id])=>stations[id]).map(([id,title])=>({id,title,group:'Studio + Encore',genre:'Music'}))
];
const myPicks = () => selections(store, auth.pid, catalog);
function physicsLinks(){
  return `<section class="physics-links"><h3>ARCADE PHYSICS</h3>${Object.entries(physicsTitles).map(([id,title])=>`<button class="btn" data-physics="${id}">${title}</button>`).join('')}</section>`;
}
const cues = createLobbySounds();
let effects = store.get('bba-lobby-effects') !== false;
function useStation() {
  const target = goal && cabinets.has(goal.id) ? stations[goal.id] : near;
  if (target) { goal = null; target.open(); }
}
let x2 = null;   // the expansion rooms (x2.js): set once the room and the moves exist
const { HW, HD, ZF, BZ, WD, WZ, WX, WZ0, WZ1, AX, AZ0, AZ1, ADZ, ADW, BW, BD, CX, CZ0, CZ1, CDZ, CDW } = DIMS; // floor plan from room.js
const BR = 215, ZMIN = 320 - HD, ZMAX = ZF - 110, XMAX = HW - 110; // Big Box half-size + walkable main floor
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const LANE = 120, HEND = -HD - BD + 400, HZA = -HD - 110, HXB = BW - 270, inHall = p => p.z < ZMIN; // the back room behind the cabinets: a doorway lane, then a room (HZA = just inside it)
const LZ0 = 960, LZ1 = 1850, inLounge = p => p.z > ZMAX;      // the lounge past the front doorway
const SOLID = [[-490, 1090, -290, 1390], [216, 1144, 414, 1456], [535, 1275, 591, 1482], [-350, 1680, 350, 1900], [596, 1250, 784, 1900], [-800, 1590, -695, 1890], [-740, 1795, -400, 1900]]; // lounge furniture
const WLANE = WD - 50, WXA = HW + 110, WXB = WX - 110, WZA = WZ0 + 320, WZB = WZ1 - 320, inWing = p => p.x > XMAX && p.z <= ZMAX && p.z >= ZMIN; // the East Wing past the right-wall doorway
// The Arena, west of the lounge: walkable box, and the doorway lane that joins it to the lounge
const AXA = AX + 110, AXB = -800 - 110, AZA = AZ0 + 110, AZB = AZ1 - 110, ADLANE = ADW - 50, inArena = p => p.x < -730 && p.z > ZMAX;
// The Club, east of the lounge (the Arena's mirror image). The stage with the DJ booth fills its far end.
const CXA = 800 + 110, CXB = CX - 340, CZA = CZ0 + 110, CZB = CZ1 - 110, CDLANE = CDW - 50, inClub = p => p.x > 730 && p.z > ZMAX;
let sitting = false, inCinemaSeat = false;
function standUp() {
  if (inCinemaSeat) { P.x=-1850; P.z=-150; inCinemaSeat=false; }
  sitting=false;
}
function takeSeat(x,z) {
  goal=null;
  P.x=x; P.z=z;
  P.yaw=Math.atan2(-1850-x,z+690);
  P.pitch=Math.atan2(112,Math.hypot(x+1850,z+690));
  sitting=inCinemaSeat=true;
  cues.play('select');
  toast('MOVE TO RETURN TO THE AISLE');
}
function collide() { if (x2) x2.collide(); else collideOld(); }
function collideOld() {
  if (inWing(P)) {
    if (P.x < WXA) { if (Math.abs(P.z - WZ) > WLANE) { if (P.x < XMAX + 60) P.x = XMAX; else if (P.x > WXA - 60) P.x = WXA; else P.z = WZ + Math.sign(P.z - WZ) * WLANE; } }
    else { P.x = Math.min(WXB, P.x); P.z = Math.max(WZA, Math.min(WZB, P.z)); }
    if (inWing(P)) return;
  }
  if (inHall(P)) {
    if (P.z > HZA) { if (Math.abs(P.x) > LANE) { if (P.z > ZMIN - 40) P.z = ZMIN; else if (P.z < HZA + 60) P.z = HZA; else P.x = Math.sign(P.x) * LANE; } }   // in the doorway
    else { P.x = Math.max(-HXB, Math.min(HXB, P.x)); P.z = Math.max(HEND, P.z); }
    if (inHall(P)) return;
  }
  if (inArena(P)) {
    if (P.x > AXB) { if (Math.abs(P.z - ADZ) > ADLANE) { if (P.x > -790) P.x = -730; else if (P.x < AXB + 60) P.x = AXB; else P.z = ADZ + Math.sign(P.z - ADZ) * ADLANE; } }   // in the doorway
    else { P.x = Math.max(AXA, P.x); P.z = Math.max(AZA, Math.min(AZB, P.z)); }
    if (inArena(P)) return;
  }
  if (inClub(P)) {
    if (P.x < CXA) { if (Math.abs(P.z - CDZ) > CDLANE) { if (P.x < 790) P.x = 730; else if (P.x > CXA - 60) P.x = CXA; else P.z = CDZ + Math.sign(P.z - CDZ) * CDLANE; } }      // in the doorway
    else { P.x = Math.min(CXB, P.x); P.z = Math.max(CZA, Math.min(CZB, P.z)); }
    if (inClub(P)) return;
  }
  if (inLounge(P)) {
    if (P.z < LZ0) { if (Math.abs(P.x) > LANE) { if (P.z < ZMAX + 60) P.z = ZMAX; else if (P.z > LZ0 - 60) P.z = LZ0; else P.x = Math.sign(P.x) * LANE; } }
    else { P.x = Math.max(-730, Math.min(730, P.x)); P.z = Math.min(LZ1, P.z); }
    for (const [x0, z0, x1, z1] of SOLID) { const m = 30; if (P.x > x0 - m && P.x < x1 + m && P.z > z0 - m && P.z < z1 + m) { const d = [P.x - x0 + m, x1 + m - P.x, P.z - z0 + m, z1 + m - P.z], k = d.indexOf(Math.min(...d)); if (k === 0) P.x = x0 - m; else if (k === 1) P.x = x1 + m; else if (k === 2) P.z = z0 - m; else P.z = z1 + m; } }
    if (inLounge(P)) return;
  }
  P.x = Math.max(-XMAX, Math.min(XMAX, P.x));
  // Keep the camera clear of the two deep machines wrapping the back-left corner.
  if (P.x < -895 && P.z < -732) P.z = -732;
  if (P.z > -595 && P.z < -265 && P.x < -1006) P.x = -1006;
  // Leave camera clearance around the two south-wall cabinets.
  if (P.z > 663 && Math.abs(P.x) > 660 && Math.abs(P.x) < 970) {
    const side = Math.sign(P.x), x = Math.abs(P.x);
    if (P.z - 663 < 155 - Math.abs(x - 815)) P.z = 663;
    else P.x = side * (x < 815 ? 660 : 970);
  }
  const dx = P.x, dz = P.z - BZ;
  if (Math.abs(dx) < BR && Math.abs(dz) < BR) { if (Math.abs(dx) > Math.abs(dz)) P.x = Math.sign(dx || 1) * BR; else P.z = Math.sign(dz || 1) * BR + BZ; }
}
// does the straight walk from a to b cut through the Big Box?
function blocked(a, b) {
  let t0 = 0, t1 = 1; const R = BR - 2;
  for (const [o, d, c] of [[a.x, b.x - a.x, 0], [a.z, b.z - a.z, BZ]]) {
    if (Math.abs(d) < 1e-6) { if (Math.abs(o - c) >= R) return false; continue; }
    let u = (c - R - o) / d, v = (c + R - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v);
  }
  return t0 < t1;
}
function route(from, to) {
  // An assisted walk may start or finish beside the cabinet. Clear its front corners.
  const flank = (a, b) => {
    if (a.z <= 663) return null;
    const x = b.z >= 663 ? b.x : a.x + (b.x - a.x) * (a.z - 663) / (a.z - b.z);
    if (a.x <= -970 && x > -970) return { x: -976, z: 657 };
    if (a.x >= -660 && x < -660) return { x: -654, z: 657 };
    return a.x <= 660 && x > 660 ? { x: 654, z: 657 } : a.x >= 970 && x < 970 ? { x: 976, z: 657 } : null;
  };
  const first = flank(from, to), last = flank(to, from);
  if (first || last) return [...(first ? [first] : []), ...route(first || from, last || to), ...(last ? [to] : [])];
  const K = BR + 12, C = [[-K, BZ - K], [K, BZ - K], [K, BZ + K], [-K, BZ + K]].map(([x, z]) => ({ x, z }));
  if (!blocked(from, to)) return [to];
  let best = null, bl = 1e9; const len = (...p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - p[i].x, q.z - p[i].z), 0);
  for (const c of C) if (!blocked(from, c) && !blocked(c, to) && len(from, c, to) < bl) { bl = len(from, c, to); best = [c, to]; }
  for (let i = 0; i < 4; i++) for (const j of [(i + 1) % 4, (i + 3) % 4]) { const c = C[i], e = C[j]; if (!blocked(from, c) && !blocked(e, to) && len(from, c, e, to) < bl) { bl = len(from, c, e, to); best = [c, e, to]; } }
  return best || [to];
}
function enterClub() { closePanel(); goal = null; standUp(); P.x = CXA + 120; P.z = CDZ; P.yaw = Math.PI / 2; P.pitch = 0; collide(); toast('THE CLUB: STEP UP TO THE DJ BOOTH'); hub('club'); }
// The DJ booth plays the same music as the jukebox; stepping up to it also gets you dancing.
function openDj() { try { if (moves && moves.myPose() !== 'dance') moves.doEmote('dance'); } catch {} hub('dj_booth'); openJukebox(); toast('YOU ARE ON THE DECKS: PICK A TRACK'); }
function enterArena() { closePanel(); goal = null; standUp(); P.x = AXB - 120; P.z = ADZ; P.yaw = -Math.PI / 2; P.pitch = 0; collide(); toast('THE ARENA: THE BIG BOSSES FIGHT HERE'); hub('arena'); }
function goTo(id, approach) {
  const s = stations[id]; if (!s) return;
  if (cabinets.has(id) && !xr) cues.play('select');
  closePanel(); $('#hint').style.opacity = 0; standUp();
  // The game map and shared link go directly to this cabinet. In-room walks
  // keep the camera move, with a real-time limit on slow 3D renderers.
  if (!room || (id === 'cacheout' && !xr && (approach === 'direct' || motion.matches))) return s.open();
  if (x2 && x2.goTo(id)) return;      // something in one of the new rooms
  const d = (s.depth || 0) + Math.max(190, Math.min(410, Math.max((s.w / 2) / Math.tan(room.hfov() / 2) * 1.15, (s.max[1] / 2) / Math.tan(room.vfov() / 2))));
  let to = { x: s.x + Math.sin(s.T.th) * d, z: s.z + Math.cos(s.T.th) * d };
  // The Arena and the Club are side rooms off the lounge: each has a doorway (in = just inside, out = just outside in the lounge).
  const SIDE = { arena: { in: { x: AXB - 10, z: ADZ }, out: { x: -640, z: ADZ } }, club: { in: { x: CXA + 10, z: CDZ }, out: { x: 640, z: CDZ } } };
  const here = inArena(P) ? 'arena' : inClub(P) ? 'club' : null, dest = id === 'arena' ? 'arena' : id === 'club' || s.zone === 'club' ? 'club' : null;
  const inside = s.zone === 'club' ? { x: Math.max(CXA + 20, Math.min(CXB, to.x)), z: Math.max(CZA, Math.min(CZB, to.z)) } : null;       // a spot inside the Club (the DJ booth)
  if (here && here === dest) { goal = { path: [inside || SIDE[here].in], yaw: -s.T.th, pitch: s.pitch || 0, id, t: 0 }; return; }
  const zone = p => p.zone === 'club' ? 'lounge' : p.x > HW ? 'wing' : p.z < -HD ? 'hall' : p.z > ZF ? 'lounge' : 'main', tz = zone(s), S = here ? { x: 0, z: 1020 } : P, pz = here ? 'lounge' : inWing(P) ? 'wing' : inHall(P) ? 'hall' : inLounge(P) ? 'lounge' : 'main';   // S = where the walk really starts once out of a side room
  to = tz === 'hall' ? { x: Math.max(-HXB, Math.min(HXB, to.x)), z: Math.max(HEND, Math.min(HZA - 20, to.z)) }
    : tz === 'lounge' ? { x: Math.max(-730, Math.min(730, to.x)), z: Math.max(LZ0 + 20, Math.min(LZ1, to.z)) }
    : tz === 'wing' ? { x: Math.max(WXA + 20, Math.min(WXB, to.x)), z: Math.max(WZA, Math.min(WZB, to.z)) }
    : { x: Math.max(-XMAX, Math.min(XMAX, to.x)), z: Math.max(ZMIN, Math.min(ZMAX, to.z)) };
  // Stop in the central aisle for hockey and in front of lane 01 for bowling.
  if (id === 'roller') to = {x: -915, z: -538};
  if (id === 'hockey') to = {x: 20, z: s.z};
  if (id === 'bowling') to = {x: 688, z: 1020};
  collide();
  const doorH = { x: 0, z: ZMIN + 10 }, inH = { x: 0, z: HZA - 20 }, doorL = { x: 0, z: ZMAX - 10 }, doorW = { x: XMAX - 10, z: WZ }, inW = { x: WXA + 10, z: WZ }, path = here ? [SIDE[here].in, SIDE[here].out, { x: SIDE[here].out.x, z: 1020 }, S] : []; let cur = S;
  if (dest) to = SIDE[dest].out;
  if (pz !== tz || pz === 'lounge') {
    if (pz === 'hall') { path.push(inH, doorH); cur = doorH; }
    if (pz === 'lounge') { if (!here) {
      const viaZ = P.z > 1650 ? 1540
        : P.x >= 186 && P.z < 1486 ? (P.z <= 1114 || P.x >= 505 ? 1020 : 1540)
        : P.x <= -260 && P.z < 1420 ? (P.z <= 1060 ? 1020 : 1540) : P.z;
      if (viaZ!==P.z) path.push({x:P.x,z:viaZ});
      path.push({x:0,z:viaZ});
    }
    cur = path.at(-1); if (tz !== 'lounge') { path.push(doorL); cur = doorL; } }
    if (pz === 'wing') { path.push(inW, doorW); cur = doorW; }
  }
  if (tz === 'main') path.push(...(pz === 'main' || cur !== S ? route(cur, to) : [to]));
  else if (tz === 'hall') { if (pz !== 'hall') path.push(...route(cur, doorH), inH); else if (P.z > HZA) path.push(inH); path.push(to); }
  else if (tz === 'wing') { if (pz !== 'wing') path.push(...route(cur, doorW), inW); path.push(to); }
  else { if (pz !== 'lounge') path.push(...route(cur, doorL)); if (dest) path.push({ x: 0, z: 1020 }, { x: to.x, z: 1020 }, to, ...(inside ? [SIDE[dest].in, inside] : [])); else path.push({ x: 0, z: to.z }, to); }
  goal = { path, yaw: id === 'roller' ? -.21 : -s.T.th, pitch: id === 'roller' ? -.32 : s.pitch || 0, id, t: 0 };
  if (id === 'cacheout' && !xr) {
    const walk = goal;
    setTimeout(() => {
      if (goal === walk && panel.hidden && !launch && !xr) useStation();
    }, 2000);
  }
}
let last = performance.now();
// Standard Xbox / PlayStation layout. Read the pad only in the room or map.
let padButtons = [], padConnected = false;
function roomPad(dt, blocked) {
  if (!navigator.getGamepads || document.hidden || !$('#gate').hidden || document.permissionsPolicy?.allowsFeature('gamepad') === false) return;
  let pad;
  try { pad = Array.from(navigator.getGamepads()).find(p => p?.mapping === 'standard'); } catch { return; }
  if (!pad) { padConnected = false; padButtons = []; return; }
  const previous = padButtons;
  padButtons = pad.buttons.map(b => b.pressed);
  if (!padConnected) {
    padConnected = true;
    toast('LEFT STICK MOVE · RIGHT LOOK · A / ✕ USE · Y / △ MAP');
    return;
  }
  const tap = i => padButtons[i] && !previous[i];
  if (blocked) {
    if (!panel.hidden && !pbody.querySelector('input:focus, textarea:focus')) {
      if (tap(1)) { closePanel(); return; }
      if (!pbody.querySelector('.mapGroup, #gplay, #shelf, .tag-menu, .closet-layout')) return;
      const items = Array.from(pbody.querySelectorAll('summary, button:not(:disabled)')).filter(b => b.getClientRects().length);
      const index = items.indexOf(document.activeElement);
      const step = tap(13) || tap(15) ? 1 : tap(12) || tap(14) ? -1 : 0;
      if (items.length && (index < 0 || step)) items[index < 0 ? 0 : (index + step + items.length) % items.length].focus();
      if (tap(0) && index >= 0) items[index].click();
    }
    return;
  }
  const axis = n => {
    const v = pad.axes[n] || 0;
    return Math.sign(v) * Math.max(0, Math.abs(v) - 0.18) / (1 - 0.18);
  };
  if (x2?.laser.state.on) {
    if(tap(1)||tap(9)){ x2.laser.pause();return; }
    if(tap(0)||tap(7))x2.laser.fire();
  } else if (tap(3)) { goal = null; openMap(); return; }
  if (!x2?.laser.state.on && tap(0) && (near || cabinets.has(goal?.id))) { useStation(); return; }
  if (axis(2) || axis(3)) goal = null;
  P.yaw += axis(2) * dt * 2.3;
  P.pitch = Math.max(-0.45, Math.min(0.45, P.pitch - axis(3) * dt * 1.4));
  return { x: axis(0), y: axis(1) };
}
function frame(now, xf) {
  if (xr && !xf) return;                    // a leftover page frame after VR started
  if (!xr && xf) return;                    // a leftover headset frame after VR ended
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  // The embedded game owns the screen. Keep presence and account timers alive.
  if (!xr && (!$('#gf').hidden || !$('#gate').hidden)) {
    raf0 = requestAnimationFrame(frame);
    return;
  }
  const inputBlocked = !$('#panel').hidden || !$('#gate').hidden;
  if (inputBlocked) { for (const k of Object.keys(keys)) delete keys[k]; joy.x = joy.y = 0; }
  if (xr) xrInput(dt);
  const padMove = !xr && roomPad(dt, inputBlocked);
  const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y - (padMove?.y || 0), st = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x + (padMove?.x || 0);
  const look = xr ? xr.yaw : P.yaw;        // in VR you walk and aim where your head points
  if (x2?.laser.state.on && (keys.i || keys.k)) P.pitch=Math.max(-.45,Math.min(.45,P.pitch+dt*((keys.i||0)-(keys.k||0))));
  if (keys.arrowleft) P.yaw -= dt * 1.8; if (keys.arrowright) P.yaw += dt * 1.8;
  if (f || st) { goal = null; standUp(); }
  const prevX = P.x, prevZ = P.z;
  if (goal) {
    const w = goal.path[0], dx = w.x - P.x, dz = w.z - P.z, d = Math.hypot(dx, dz), step = 560 * dt * (1 - (drunk || 0) * 0.17), lastLeg = goal.path.length === 1;
    if (d > step) { P.x += dx / d * step; P.z += dz / d * step; } else { P.x = w.x; P.z = w.z; if (!lastLeg) goal.path.shift(); }
    const want = lastLeg && d < 260 ? goal.yaw : Math.atan2(dx, -dz), da = angDiff(d > step || lastLeg ? want : P.yaw, P.yaw);
    P.yaw += Math.abs(da) < 0.02 ? da : da * Math.min(1, dt * 6); P.pitch += ((lastLeg ? goal.pitch : 0) - P.pitch) * Math.min(1, dt * 5);
    goal.t += dt;
    if ((lastLeg && d <= step && Math.abs(angDiff(goal.yaw, P.yaw)) < 0.05) || goal.t > 16) { const id = goal.id; P.pitch = goal.pitch; goal = null; stations[id].open(); }
  } else if (f || st) {
    const sp = (xr ? 300 : 430) * (x2?.laser.multiplier ?? 1) * dt / Math.max(1, Math.hypot(f, st)) * (x2?.laser.state.on ? 1 : 1 - (drunk || 0) * 0.17), s = Math.sin(look), c = Math.cos(look);
    P.x += (s * f + c * st) * sp; P.z += (-c * f + s * st) * sp; collide();
  }
  // Count actual travel, so a blocked stick cannot play footsteps against a wall.
  const distance = Math.min(560 * dt, Math.hypot(P.x - prevX, P.z - prevZ));
  const walking = !xr && !inputBlocked && distance > 0.1;
  if (walking) {
    walkT += distance * 0.025;
    stride += distance;
    if (stride >= 158) { stride %= 158; cues.play('step'); }
  } else stride = 0;
  bob += ((walking && !motion.matches ? 3.5 : 0) - bob) * (1 - Math.exp(-14 * dt));
  P.eyeBase = (P.eyeBase || 300) + ((sitting ? 190 : x2?.laser.team ? 260 : 300) - (P.eyeBase || 300)) * Math.min(1, dt * 6);
  P.eye = P.eyeBase + Math.sin(walkT) * bob;
  if (xr) xrDraw(xf, now / 1000, dt);
  else if (room && !window.__skip && !lobbyPaused) {
    const t = now / 1000, spr = peerSprites(dt), mv = moves && !x2?.laser.state.on ? moves.update(dt, spr) : null; if (live && !x2?.laser.state.on) live.update(dt, spr); const xo = x2 ? x2.update(dt, spr) : null;      // moves add blasts, sparks and the sparring bot, and lift or shake the view
    const V = mv && (mv.lift || mv.shakeX || mv.shakeY || mv.spin) ? { ...P, eye: P.eye + mv.lift + mv.shakeY, yaw: P.yaw + mv.shakeX + mv.spin } : P;
    room.render(drunk && !x2?.laser.state.on ? { ...V, yaw: V.yaw + Math.sin(t * 1.3) * 0.03 * drunk, pitch: V.pitch + Math.sin(t * 0.9) * 0.018 * drunk } : V, t, spr, xo && xo.beams, goal?.id ?? near?.id); placeWall();
  }
  let best = null, bd = 1e9;
  if (room) for (const s of Object.values(stations)) {
    if ((TITLES[s.id] || s.room2==='encore'||s.room2==='laser') && x2?.roomOf(P)!==s.room2) continue;
    const d = Math.hypot(s.x - P.x, s.z - P.z), a = Math.atan2(s.x - P.x, -(s.z - P.z));
    const angle = Math.abs(angDiff(a, look));
    // Favor the station in the middle of the view when two prompts overlap.
    const priority = d * (1 + 2 * angle * angle);
    if (d < 620 && priority < bd && angle < 0.6) { best = s; bd = priority; }
  }
  const ov = x2 && !xr ? x2.override() : null; if (ov) best = ov;      // holding a ball, a ball at your feet, a laser round: the button does that instead
  const shortcut = !xr && goal && cabinets.get(goal.id);
  if (shortcut) best = stations[goal.id];
  const action = $('#act');
  if (best !== near || !!shortcut !== action.classList.contains('walking') || (ov && !shortcut)) {
    near = best;
    action.hidden = !near || !panel.hidden;
    action.classList.toggle('walking', !!shortcut);
    const game = cabinets.get(near?.id);
    if (game) action.style.setProperty('--cabinet', game.color);
    else action.style.removeProperty('--cabinet');
    const label = shortcut ? '▶ OPEN NOW · ' + shortcut.title.toUpperCase() : near ? (ov ? '' : '▶ ') + near.label : '';
    if (action.textContent !== label) action.textContent = label;
  }
  if (xr) xr.session.requestAnimationFrame(frame); else raf0 = requestAnimationFrame(frame);
}
let raf0 = requestAnimationFrame(frame);

// ---------------- VR (WebXR): walk the room in a headset ----------------
// Menus and the games themselves are flat web pages, so opening a machine ends the VR session and shows it on screen.
let xr = null;
const vrBtn = $('#vr');
if (room && navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (ok && vrBtn) vrBtn.hidden = false; }).catch(() => {});
function xrSign(lines, color) {
  return room.tex(1024, 256, (x, W, H) => {
    x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(22,4,6,.92)'; x.beginPath(); x.roundRect(6, 6, W - 12, H - 12, 36); x.fill(); x.lineWidth = 8; x.strokeStyle = color; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((t, i) => { let f = i ? 44 : 70; do { x.font = `${f}px Bungee,Impact,'Arial Black',sans-serif`; f -= 2; } while (x.measureText(t).width > W - 70 && f > 16); x.fillStyle = i ? '#fff' : color; x.fillText(t, W / 2, lines.length === 1 ? H / 2 : i ? 88 + i * 64 : 72); });
  });
}
async function enterVR() {
  if (xr || !room) return;
  if (!$('#gate').hidden) return toast('ENTER THE ARCADE FIRST');
  let session;
  try { session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); } catch { return toast('VR DID NOT START ON THIS DEVICE'); }
  try {
    const ref = await room.xrBegin(session);
    closePanel(); goal = null; standUp(); P.pitch = 0;
    xr = { session, ref, yaw: P.yaw, head: null, rays: [], aim: null, armed: null, turned: false, label: null, labelKey: '', help: xrSign(['WELCOME TO BIG BANG ARCADE VR', 'LEFT STICK WALK · RIGHT STICK TURN', 'POINT + TRIGGER TO GO TO A MACHINE'], '#ffc93a'), helpT: 10, after: null };
    session.addEventListener('select', xrSelect);
    session.addEventListener('end', () => { const a = xr && xr.after; if (xr) { room.freeTex(xr.help); if (xr.label) room.freeTex(xr.label); } xr = null; last = performance.now(); raf0 = requestAnimationFrame(frame); if (vrBtn) vrBtn.textContent = 'VR'; if (a) a(); });
    cancelAnimationFrame(raf0); last = performance.now(); session.requestAnimationFrame(frame);
    if (vrBtn) vrBtn.textContent = 'EXIT VR';
    hub('vr');
  } catch (err) { console.error(err); try { await session.end(); } catch {} toast('VR DID NOT START ON THIS DEVICE'); }
}
function leaveVR(after) { if (!xr) return after && after(); xr.after = after || null; xr.session.end().catch(() => {}); }
if (vrBtn) vrBtn.onclick = () => xr ? leaveVR() : enterVR();
// thumbsticks: left hand walks, right hand snap-turns (one controller does both: push forward/back to walk, sideways to turn)
function xrInput(dt) {
  let mx = 0, my = 0, tx = 0; const pads = [...xr.session.inputSources].filter(s => s.gamepad);
  for (const s of pads) {
    const ax = s.gamepad.axes, x = ax.length >= 4 ? ax[2] : ax[0] || 0, y = ax.length >= 4 ? ax[3] : ax[1] || 0;
    if (s.handedness === 'left' && pads.length > 1) { mx += x; my += y; } else if (pads.length > 1) tx += x; else { my += y; tx += x; }
  }
  const dead = v => Math.abs(v) < 0.25 ? 0 : v;
  joy.x = dead(mx); joy.y = dead(my);
  if (Math.abs(tx) > 0.7) { if (!xr.turned) { P.yaw += Math.sign(tx) * Math.PI / 6; xr.turned = true; } } else if (Math.abs(tx) < 0.3) xr.turned = false;
  if (joy.x || joy.y) xr.armed = null;
}
function xrDraw(xf, time, dt) {
  // where each controller points, and which machine (if any) the main one is aimed at
  xr.rays = []; xr.aim = null;
  const srcs = [...xr.session.inputSources].filter(s => s.targetRaySpace && s.targetRayMode !== 'gaze').sort((a, b) => (a.handedness === 'right' ? 0 : 1) - (b.handedness === 'right' ? 0 : 1));
  srcs.forEach((src, i) => {
    const pose = xf.getPose(src.targetRaySpace, xr.ref); if (!pose) return;
    const ray = room.xrRay(pose, P), hit = room.pickRay(ray.o, ray.d);
    let len = hit ? hit.t : 900; if (!hit && ray.d[1] < -0.02) len = Math.min(1600, -ray.o[1] / ray.d[1]);
    if (i === 0 && hit) xr.aim = hit.s;
    xr.rays.push({ o: ray.o, d: ray.d, len, w: 2.5, c: hit ? [1, 0.79, 0.23] : [0.55, 0.85, 1] });
  });
  const spr = peerSprites(dt).slice(), a = xr.aim; if (live) live.update(dt, spr);
  if (a) {
    const key = a.id + (xr.armed === a.id ? '!' : '');
    if (key !== xr.labelKey) { if (xr.label) room.freeTex(xr.label); xr.labelKey = key; xr.label = xrSign([a.label, xr.armed === a.id ? 'TRIGGER AGAIN TO OPEN (LEAVES VR)' : 'PULL TRIGGER TO GO THERE'], '#31d7ff'); }
    spr.push({ x: a.x, y: Math.min(520, a.max[1] + 16), z: a.z, w: 300, h: 75, tex: xr.label });
  }
  if (xr.helpT > 0 && xr.head) { xr.helpT -= dt; spr.push({ x: xr.head.x + Math.sin(xr.yaw) * 420, y: 250, z: xr.head.z - Math.cos(xr.yaw) * 420, w: 520, h: 130, tex: xr.help }); }
  const head = room.renderXR(xf, xr.ref, P, time, spr, xr.rays);
  if (head) { xr.head = head; xr.yaw = head.yaw; }
}
function xrSelect(e) {
  if (!xr) return;
  const pose = e.frame.getPose(e.inputSource.targetRaySpace, xr.ref); if (!pose) return;
  const ray = room.xrRay(pose, P), hit = room.pickRay(ray.o, ray.d), head = xr.head || { x: P.x, z: P.z, yaw: P.yaw };
  xr.helpT = 0;
  if (hit) {
    const s = hit.s;
    if (s.tap) return leaveVR(s.tap);
    if (xr.armed === s.id) return leaveVR(() => s.open());
    goTo(s.id); if (!goal) return;              // reuse the walk-up spot, but jump there: gliding is uncomfortable in a headset
    const to = goal.path[goal.path.length - 1], faceYaw = goal.yaw; goal = null;
    const da = angDiff(faceYaw, head.yaw), ox = head.x - P.x, oz = head.z - P.z, ca = Math.cos(da), sa = Math.sin(da);
    P.yaw += da;                                // turn the rig so your head faces the machine,
    P.x = to.x - (ca * ox - sa * oz); P.z = to.z - (sa * ox + ca * oz); xr.armed = s.id; return; // and put your head (not the play-space centre) on the spot
  }
  if (ray.d[1] < -0.02) {                       // pointed at the floor: step to that spot
    const t = -ray.o[1] / ray.d[1]; if (t > 1600) return;
    P.x += ray.o[0] + ray.d[0] * t - head.x; P.z += ray.o[2] + ray.d[2] * t - head.z; collide(); xr.armed = null;
  }
}

const MOVE_KEYS = { j: 'punch', k: 'kick', ' ': 'jump', l: 'combo', f: 'blast', q: 'special' };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || !$('#gf').hidden) return; keys[e.key.toLowerCase()] = 1;
  if (x2?.laser.state.on && panel.hidden) {
    if ([' ','e','enter','escape','p'].includes(e.key.toLowerCase())) {
      e.preventDefault();
      if(!e.repeat) ['escape','p'].includes(e.key.toLowerCase()) ? x2.laser.pause() : x2.laser.fire();
    }
    return;
  }
  if (moves && !e.repeat && panel.hidden && $('#gate').hidden) { const m = MOVE_KEYS[e.key.toLowerCase()]; if (m) { e.preventDefault(); moves.doMove(m); } else if (/^[1-9]$/.test(e.key)) moves.doEmote(EMOTES[Number(e.key)-1]); } if ((e.key === 'Enter' || e.key.toLowerCase() === 'e') && !e.repeat && panel.hidden && $('#gate').hidden && e.target.tagName !== 'BUTTON') useStation(); if (e.key === 'Escape') closePanel(); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; });
// ---- looking and walking with a mouse or fingers ----
// Phones and tablets work the way Roblox does: the left thumb gets a walk stick that appears wherever it lands,
// any other finger looks around, and both work at the same time. A quick tap still walks you to what you tapped.
const stick = $('#stick'), knob = stick.firstElementChild;
let lookPt = null, movePt = null;
const hintOff = () => { $('#hint').style.opacity = 0; };
const stickHome = () => { stick.style.left = stick.style.top = stick.style.bottom = ''; stick.classList.remove('on'); knob.style.transform = ''; joy.x = joy.y = 0; };
const stickAt = (cx, cy) => { const R = stick.offsetWidth / 2; cx = Math.max(R + 6, Math.min(innerWidth - R - 6, cx)); cy = Math.max(R + 6, Math.min(innerHeight - R - 6, cy)); stick.style.left = (cx - R) + 'px'; stick.style.top = (cy - R) + 'px'; stick.style.bottom = 'auto'; stick.classList.add('on'); return [cx, cy]; };
function stickPush(m, x, y) {
  const R = stick.offsetWidth / 2; let dx = x - m.cx, dy = y - m.cy, d = Math.hypot(dx, dy);
  if (m.float && d > R * 1.2) { const over = d - R * 1.2; [m.cx, m.cy] = stickAt(m.cx + dx / d * over, m.cy + dy / d * over); dx = x - m.cx; dy = y - m.cy; d = Math.hypot(dx, dy); }   // the stick follows a thumb that slides past its edge
  const lim = Math.min(1, d / R), dead = 0.16, v = lim <= dead ? 0 : (lim - dead) / (1 - dead), ux = d ? dx / d : 0, uy = d ? dy / d : 0;
  joy.x = ux * v * 0.85; joy.y = uy * v; knob.style.transform = `translate(${ux * lim * R * 0.58}px,${uy * lim * R * 0.58}px)`;
  if (v) { goal = null; hintOff(); }
}
const tapAt = e => { if (room) { const ov = x2 && x2.override(); if (ov) return ov.open(e); const s = room.pick(e.clientX, e.clientY, P); if (s?.tap) { goal=null; return s.tap(); } if (s && cabinets.has(s.id) && (s === near || s.id === goal?.id)) { goal = null; s.open(); } else if (s) goTo(s.id); } };
view.addEventListener('pointerdown', e => {
  const touch = e.pointerType !== 'mouse';
  try { view.setPointerCapture(e.pointerId); } catch {}
  if (touch && !movePt && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.3) { movePt = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, on: false, float: true }; return; }
  if (!lookPt) lookPt = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, touch };
});
view.addEventListener('pointermove', e => {
  if (movePt && e.pointerId === movePt.id) {
    if (!movePt.on && Math.hypot(e.clientX - movePt.sx, e.clientY - movePt.sy) > 10) { movePt.on = true; [movePt.cx, movePt.cy] = stickAt(movePt.sx, movePt.sy); }
    if (movePt.on) stickPush(movePt, e.clientX, e.clientY);
    return;
  }
  if (!lookPt || e.pointerId !== lookPt.id) return;
  const k = (lookPt.touch ? 3.1 : 2.4) / Math.max(innerWidth, 500);
  P.yaw -= (e.clientX - lookPt.x) * k; P.pitch = Math.max(-0.45, Math.min(0.45, P.pitch + (e.clientY - lookPt.y) * k)); lookPt.x = e.clientX; lookPt.y = e.clientY;
  if (Math.hypot(e.clientX - lookPt.sx, e.clientY - lookPt.sy) > 8) { lookPt.moved = true; goal = null; hintOff(); }
});
const viewEnd = (e, cancelled) => {
  if (movePt && e.pointerId === movePt.id) { const tap = !movePt.on && !cancelled; movePt = null; stickHome(); if (tap) tapAt(e); return; }
  if (!lookPt || e.pointerId !== lookPt.id) return;
  const tap = !cancelled && !lookPt.moved && Math.hypot(e.clientX - lookPt.sx, e.clientY - lookPt.sy) < 9; lookPt = null; if (tap) tapAt(e);
};
view.addEventListener('pointerup', e => viewEnd(e, false)); view.addEventListener('pointercancel', e => viewEnd(e, true));
// the stick itself can also be grabbed where it rests (a mouse on a computer, or a thumb that lands right on it)
stick.addEventListener('pointerdown', e => { if (movePt) return; e.preventDefault(); const r = stick.getBoundingClientRect(); movePt = { id: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2, on: true, float: false, own: true }; try { stick.setPointerCapture(e.pointerId); } catch {} stick.classList.add('on'); stickPush(movePt, e.clientX, e.clientY); });
stick.addEventListener('pointermove', e => { if (movePt && movePt.own && e.pointerId === movePt.id) stickPush(movePt, e.clientX, e.clientY); });
const stickEnd = e => { if (movePt && movePt.own && e.pointerId === movePt.id) { movePt = null; stickHome(); } };
stick.addEventListener('pointerup', stickEnd); stick.addEventListener('pointercancel', stickEnd);
addEventListener('blur', () => { lookPt = movePt = null; stickHome(); });
// stop the browser's own gestures from fighting the game: long-press menus, pinch and double-tap zoom, rubber-band scrolling
for (const el of [view, stick, $('#moves')]) el.addEventListener('contextmenu', e => e.preventDefault());
for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.cancelable && e.touches.length > 1 && !e.target.closest('.box,#gf')) e.preventDefault(); }, { passive: false });
$('#act').onclick = useStation;

// ---------------- panels ----------------
let cleanup = null, panelVersion = 0;
function closePanel() { panelVersion++; leaveSeat(); if (cleanup) { cleanup(); cleanup = null; } panel.hidden = true; pbody.innerHTML = ''; $('#act').hidden = !near; }
function show(html, color) { goal = null; closePanel(); if (seatFor) { sit(seatFor); seatFor = null; } pbody.innerHTML = html; paintIcons(pbody, findItem); panel.hidden = false; $('#act').hidden = true; panel.firstElementChild.style.borderColor = color || ''; panel.firstElementChild.scrollTop = 0; }
panel.querySelector('.x').onclick = closePanel;
panel.addEventListener('pointerdown', e => {
  if (e.target !== panel) return;
  // A stray thumb on the bezel shouldn't throw away a game.
  if (e.pointerType === 'touch' && pbody.querySelector('#physics,#icegame')) return;
  closePanel();
});
const link = (label, url, cls = '') => url ? `<a class="btn ${cls}" href="${url}" target="_blank" rel="noopener">${label}</a>` : `<button class="btn off ${cls}" data-soon="1">${label}</button>`;
pbody.addEventListener('click', e => { const play=e.target.closest('[data-physics]');
  if (play) return openMini(play.dataset.physics);
  if (e.target.closest('[data-soon]')) toast('COMING SOON'); });
const needMe = () => { if (auth.pid) return true; openProfile(); toast('CONNECT A PLAYER ACCOUNT TO SAVE ONLINE'); return false; };
const badgeIcon = id => (PRIZES.find(x => x.id === id) || {}).icon || '';
const rows = (list, unit) => list.length ? list.map((r, i) => `<li><span class="who">${i + 1}. <canvas class="mini" width="24" height="40" data-av="${escapeHtml(JSON.stringify(r.avatar || {}))}"></canvas>${escapeHtml(badgeIcon(r.badge))} ${escapeHtml(r.name)}${r.level ? ` <small class="lv">LV ${r.level}</small>` : ''}${r.linked ? ' <small class="lv ok" title="Signed-in player">✔</small>' : ''}</span><b>${Number(r.score).toLocaleString()}${unit}</b></li>`).join('') : '<li class="dim">No scores yet. Be the first.</li>';
// Every row shows that player's own avatar, the same one they wear in the lobby and carry into games.
const paintMinis = root => { for (const c of (root || document).querySelectorAll('canvas.mini')) { try { drawAvatar(c.getContext('2d'), 24, 40, cleanAv(JSON.parse(c.dataset.av || '{}')), ''); } catch {} } };
async function board(game) {
  try {
    const r = await fetch(`${SOCIAL_AUTH.url}/rest/v1/rpc/bba_boards`, { method: 'POST', headers: { apikey: SOCIAL_AUTH.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_game: game }) });
    if (!r.ok) throw new Error('board'); return { rows: await r.json() };
  } catch { return api('board', null, '&game=' + game); }
}

// Games cost 1 token to play, except the ones marked free. If the token bank cannot be reached, the game still opens.
const price = g => g.free ? 'FREE' : '🪙 1';
const nameFirst = g => g.free ? 'PICK A PLAYER NAME TO PLAY. IT’S FREE' : 'PICK A PLAYER NAME: GAMES COST 1 TOKEN';
async function payToPlay(g) {
  if (!auth.pid) { openProfile(); toast(nameFirst(g)); return false; }
  if (g.free || me?.local) return true;
  const owner = auth.pid, controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try { const r = await api('spend', { what: 'play', game: g.id }, '', controller.signal);
    if (owner !== auth.pid) return false;
    setMe(r.player); toast('-1 TOKEN'); return true; }
  catch (err) { if (/not enough/i.test(err.message)) { toast('YOU NEED 1 TOKEN TO PLAY'); return false; } return true; }
  finally { clearTimeout(timeout); }
}
function openGame(g) {
  if(g.id==='one'){
    goal=null; cues.play('cabinet'); siteActivity.event('cabinet_view',g.id);
    show(`<h2>ONE OF ONE</h2><div class="stage">${cover(g)}</div><p>${g.blurb}</p><a class="btn go" href="${g.play}" target="_blank" rel="noopener">OPEN CREATOR STUDIO ↗</a>`,g.color);
    return
  }
  goal = null;
  cues.play('cabinet');
  if (drunk) { const others = GAMES.filter(x => x.play && x.id !== g.id); if (others.length) { g = others[Math.floor(Math.random() * others.length)]; setTimeout(() => toast('BEER GOGGLES... IS THIS THE ONE YOU PICKED?'), 300); } }
  siteActivity.event('cabinet_view',g.id); hub('view:' + g.id);
  show(`<span class="tag" style="--c:${g.color}">${g.genre.toUpperCase()}</span><h2>${g.title}</h2>
    <div class="stage" style="--c:${g.color}">${cover(g)}</div>
    <p>${g.blurb}</p>
    ${g.id === 'quest' || g.id === 'cruizin' || g.id === 'bbvs' ? '<p class="rotateTip">↻ Turn your phone sideways for this game.</p>' : ''}
    <button class="btn go" id="gplay">▶ PLAY · ${price(g)}</button><button class="btn" id="gtrail">↻ TRAILER</button>
    ${g.cabinetPhoto ? '<button class="btn" id="gcabinet">CABINET</button>' : ''}
    <div class="cols"><section><h3>HIGH SCORES</h3><ol class="rank" id="grank"><li class="dim">Loading…</li></ol></section>
    <section><h3>COMMENTS</h3><form class="cf" id="gform"><input maxlength="280" placeholder="Say something about ${g.title}"><button class="btn go">POST</button></form><ul class="cm" id="gcm"></ul></section></div>`, g.color);
  const stage = pbody.querySelector('.stage'); let stop = null, timer, paid = false;
  const trailer = () => {
    clearTimeout(timer); if (stop) stop();
    if (g.trailer.endsWith('.mp4')) {
      stage.innerHTML = `<video muted autoplay playsinline loop aria-label="${g.title} gameplay" poster="${g.art}" src="${g.trailer}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain"></video>`;
      const video = stage.firstChild;
      video.muted = true;
      if (g.id === 'bbvs' || g.id === 'cacheout') { video.controls = true; video.style.pointerEvents = 'auto'; }
      video.play().catch(() => { video.controls = true; });
      video.onerror = () => { if (video.isConnected) stage.innerHTML = cover(g); };
      stop = () => { video.pause(); video.onerror = null; };
      return;
    }
    if (g.id === 'golf') {
      stage.innerHTML = '<iframe title="Big Bang Golf preview" tabindex="-1" style="pointer-events:none" src="games/golf/?demo"></iframe><em>DEMO</em>';
      return;
    }
    if (g.id === 'bslam') {
      stage.innerHTML = '<iframe title="Basketball Slam preview" tabindex="-1" style="pointer-events:none" src="games/basketball-slam/?demo"></iframe><em>DEMO</em>';
      return;
    }
    const yt = (g.trailer.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1];
    if (yt) { stage.innerHTML = `<iframe src="https://www.youtube.com/embed/${yt}?autoplay=1&playsinline=1" allow="autoplay; fullscreen"></iframe>`; stop = null; earn('trailer', g.id); return; }
    stage.innerHTML = '<canvas width="480" height="270"></canvas><em>TRAILER</em>';
    stop = playTrailer(stage.firstChild, g.id, g.title, () => { if (!paid) { paid = true; earn('trailer', g.id); } }, g.shots);
  };
  timer = setTimeout(trailer, 2600);
  if (g.id === 'cacheout') lobbyPaused = true;
  cleanup = () => {
    if (g.id === 'cacheout') lobbyPaused = false;
    clearTimeout(timer);
    if (stop) stop();
  };
  $('#gtrail').onclick = () => { stats.report(g.id,'trailer_click'); clearTimeout(timer); if (stop) stop(); stop = null; stage.innerHTML = cover(g); timer = setTimeout(trailer, 1200); };
  if (g.cabinetPhoto) $('#gcabinet').onclick = () => {
    clearTimeout(timer); if (stop) stop(); stop = null;
    stage.innerHTML = `<img src="${g.cabinetPhoto}" alt="${g.title} arcade cabinet">`;
  };
  // Keep a new guest on the cabinet they chose. Joining never spends a token.
  const play = $('#gplay');
  if (g.id === 'cacheout' && !auth.pid) {
    const form = el('form', 'cf', '<input maxlength="16" required aria-label="Guest nickname" placeholder="YOUR NICKNAME"><button class="btn go">PLAY AS GUEST</button>');
    const note = el('p', 'dim', 'Choose a nickname to continue. Your player stays on this browser.');
    play.before(note, form);
    play.hidden = true;
    form.onsubmit = async event => {
      event.preventDefault();
      const button = form.querySelector('button');
      if (button.disabled) return;
      button.disabled = true;
      try {
        if (!auth.pid) await join(form.querySelector('input').value);
        if (!form.isConnected) return;
        if (!auth.pid) { note.textContent = 'Guest service unavailable. Please try again.'; return; }
        form.remove(); play.hidden = false;
        note.textContent = 'Ready. Press Play to start for one token.';
        play.focus();
      } catch (err) { note.textContent = err.message; }
      finally { button.disabled = false; }
    };
  }
  play.onclick = () => {
    stats.report(g.id,'play_click');
    if (!g.play) return toast('PLAYABLE BUILD COMING SOON');
    if (!auth.pid) { stats.report(g.id,'profile_prompt'); openProfile(); toast(nameFirst(g)); return; }
    if (!g.free && !me?.local && me?.tokens === 0) { stats.report(g.id,'token_stop'); return toast(g.id === 'cacheout' ? 'ONE TOKEN NEEDED · CHECK YOUR BALANCE OR DAILY BONUS' : 'YOU NEED 1 TOKEN TO PLAY'); }
    launchGame(g);
  };
  board(g.id).then(r => { const o = $('#grank'); if (o) { o.innerHTML = rows(r.rows, ''); paintMinis(o); } }).catch(() => { const o = $('#grank'); if (o) o.innerHTML = '<li class="dim">Leaderboard is offline.</li>'; });
  const loadC = () => api('comments', null, '&game=' + g.id).then(r => {
    const u = $('#gcm'); if (!u) return; u.innerHTML = '';
    if (!r.rows.length) u.innerHTML = '<li class="dim">No comments yet.</li>';
    for (const c of r.rows) { const li = el('li'), b = el('b'), s = el('span'); b.textContent = `${c.badge || ''} ${c.name}`; s.textContent = c.text; li.append(b, s); u.append(li); }
  }).catch(() => {});
  loadC();
  $('#gform').onsubmit = async e => {
    e.preventDefault(); if (!needMe()) return;
    const inp = e.target.querySelector('input');
    try { await api('comment', { game: g.id, text: inp.value }); inp.value = ''; loadC(); } catch (err) { toast(err.message.toUpperCase()); }
  };
}
let playTimer, passport = () => {};
const gameShell = $('#gf'), loading = $('#launchScreen');
let launch = null, deferPromptUntil = 0;
document.addEventListener('visibilitychange',()=>launch?.visit?.visible(!document.hidden));
addEventListener('pagehide',e=>{
  if(e.persisted)launch?.visit?.visible(false);
  else if(launch && !launch.active) stats.report(launch.id,'left_loading');
  else launch?.visit?.close();
});
addEventListener('pageshow',()=>launch?.visit?.visible(!document.hidden));
function setExpanded(on) {
  gameShell.classList.toggle('expanded', on);
  $('#restoreBar').hidden = !on;
  if (!on && document.fullscreenElement === gameShell) document.exitFullscreen().catch(() => {});
}
$('#expandGame').onclick = () => {
  setExpanded(true);
  // CSS still fills the viewport on browsers without native fullscreen.
  if (!matchMedia('(max-width: 640px), (max-height: 500px)').matches) {
    gameShell.requestFullscreen?.().catch(() => {});
  }
  gameShell.querySelector('iframe').focus();
};
$('#restoreBar').onclick = () => setExpanded(false);
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) setExpanded(false);
});
function exitGame() {
  const current = launch;
  if (!current) return;
  launch = null;
  deferPromptUntil = Date.now() + 10000;
  padConnected = false;
  clearTimeout(current.timeout);
  current.confirmCedar?.(false);
  clearInterval(playTimer);
  if (!current.active) stats.report(current.id,current.outcome || 'launch_cancelled');
  current.visit?.close();
  if (current.active) {
    siteActivity.event('game_exit', gameShell.dataset.game);
    stats.exit(gameShell.dataset.game);
    activity.stop();
  }
  setExpanded(false);
  gameShell.hidden = true;
  current.frame.onload = current.frame.onerror = null;
  current.frame.src = 'about:blank';
  passport = () => {};
  pauseBgm(false);
  if (current.active) cues.play('return');
  if (current.active && drunk) { setDrunk(0); toast('YOU SOBERED UP'); }
}
$('#exitGame').onclick = $('#cancelGame').onclick = exitGame;
function launchGame(g) {
  if (launch) return;
  goal = null;
  for (const k of Object.keys(keys)) delete keys[k];
  movePt = lookPt = null;
  stickHome();
  stopJuke(); closePanel(); prox.pause(); proxId = null; pauseBgm(true);
  const gf = gameShell, old = gf.querySelector('iframe');
  // A fresh browsing context isolates delayed loads and messages from previous games.
  const frame = old.cloneNode(false);
  const current = launch = { id:g.id, startedAt:performance.now(), frame, owner: auth.pid, active: false, pending: false };
  stats.report(g.id,'launch_attempt');
  gf.dataset.game = g.id;
  gf.querySelector('b').textContent = g.title.toUpperCase();
  gf.querySelector('a').href = g.play;
  gf.hidden = loading.hidden = false;
  gf.querySelector('.gfbar').inert = true;
  loading.querySelector('span').textContent = 'LOADING ' + g.title.toUpperCase() + '…';
  $('#cancelGame').disabled = false;
  frame.inert = true;
  frame.title = g.title;
  if (g.id === 'golf') frame.allow = "autoplay; fullscreen; gamepad; camera 'self'";
  else frame.allow = 'autoplay; fullscreen; gamepad';
  const fail = () => {
    if (launch !== current || current.pending || current.active) return;
    current.outcome='launch_failed';
    exitGame();
    if (g.id === 'cacheout') {
      openGame(g);
      $('#gplay').textContent = '↻ RETRY · 🪙 1';
      const reason = el('p', 'dim', 'Cache Out couldn’t finish loading. No token was spent. Please retry.');
      reason.setAttribute('role', 'alert');
      $('#gplay').before(reason);
    }
    toast(g.free ? 'GAME DID NOT LOAD. PLEASE TRY AGAIN' : 'GAME DID NOT LOAD · NO TOKEN SPENT');
  };
  current.timeout = setTimeout(() => {
    if (launch!==current || current.pending || current.active) return;
    stats.report(g.id,'load_timeout');
    fail();
  }, (g.id === 'bbvs' || g.id === 'cacheout') ? 90000 : 30000);
  frame.onerror = fail;
  const readyToPlay = async () => {
    if (launch !== current || current.pending || current.active) return;
    // A cross-origin load can also be an error page. Wait for the game and artwork.
    if (g.id === 'cedar') {
      if (current.confirmCedar) return;
      const ready = new Promise(resolve => { current.confirmCedar = resolve; });
      frame.contentWindow.postMessage({ bba: 'check-ready', game: 'cedar', v: 1 }, new URL(g.play).origin);
      if (!await ready) return fail();
      if (launch !== current || current.pending || current.active) return;
    }
    if (g.id === 'cacheout') {
      // A postMessage can arrive before the iframe load event. Use a single
      // confirmed ready promise and a live Start button for either path.
      if (current.checking) return;
      try {
        if (frame.contentWindow.location.href === 'about:blank') return;
        current.checking = true;
        if (await frame.contentWindow.cacheoutReady !== true ||
            !frame.contentDocument.querySelector('#enter:enabled')) return fail();
      } catch { return fail(); }
      if (launch !== current || current.pending || current.active) return;
    }
    if (g.id === 'bbvs') {
      // Require a real rendered frame and decoded game textures before the token step.
      try { if (await frame.contentWindow.bbvsReady !== true) return fail(); } catch { return fail(); }
      if (launch !== current || current.pending || current.active) return;
    }
    if (g.id === 'strays') {
      try { await frame.contentWindow.straysReady; } catch { return fail(); }
      if (launch !== current || current.pending || current.active) return;
    }
    if (g.id === 'midas') {
      try { await frame.contentWindow.midasReady; } catch { return fail(); }
      if (launch !== current || current.pending || current.active) return;
    }
    if (g.id === 'golf') {
      try { await frame.contentWindow.golfReady; } catch { return fail(); }
      if (launch !== current || current.pending || current.active) return;
    }
    const selector = { strays: 'canvas#stage[data-ready="yes"]', golf: 'canvas#links[data-ready="yes"]', midas: 'canvas#screen[data-ready="yes"]', quest: 'canvas#c', tiny: 'canvas#c', blankman: '#controls-panel', bslam: 'canvas#court[data-ready="yes"]' }[g.id];
    if (selector && !frame.contentDocument?.querySelector(selector)) return fail();
    if (current.owner !== auth.pid) { current.outcome='launch_blocked'; return exitGame(); }
    stats.report(g.id,'launch_ready',Math.round(performance.now()-current.startedAt));
    current.pending = true;
    clearTimeout(current.timeout);
    loading.querySelector('span').textContent = 'STARTING GAME…';
    $('#cancelGame').disabled = true;
    const paid = await payToPlay(g);
    if (launch !== current) return;
    if (!paid || current.owner !== auth.pid) { current.outcome='launch_blocked'; return exitGame(); }
    current.active = true;
    stats.report(g.id,'launch_success');
    current.visit=createCabinetVisit(seconds=>stats.report(g.id,'cabinet_seconds',seconds));
    current.visit.visible(!document.hidden);
    myPicks().played(g.id);
    current.pending = false;
    loading.hidden = true;
    gf.querySelector('.gfbar').inert = false;
    frame.inert = false;
    siteActivity.event('game_launch',g.id);
    activity.start(g.id, GAME_SERVICES[g.id]?.build || 'unknown');
    if (me?.linked && saveFor(g.id)) prepareCloudSave(g.id).catch(() => {});
    hub('open:' + g.id);
    stats.ready(g.id,performance.now()-current.startedAt);
    passport = g.id === 'cedar' ? () => {} : () => { try { frame.contentWindow.postMessage({ bba: 'passport', v: 1, game: g.id, player: me ? { name: me.name, level: levelOf(me.earned), avatar: myAv, badge: me.badge || '', tokens: me.tokens || 0, account: me.linked ? 'linked' : auth.pid ? 'guest' : 'local' } : null }, new URL(g.play, location.href).origin); } catch {} };
    frame.focus(); passport();
    playTimer = setInterval(() => { if (gf.hidden || document.hidden) return; earn('minute', g.id); if (g.id === 'cedar') stats.report('cedar', 'beat'); }, 60000);   // Cedar Crush lives on another address, so the lobby says somebody is still in it
  };
  frame.onload = readyToPlay;
  if (g.id === 'cacheout') current.boot = data => {
    if (launch !== current || current.pending || current.active) return;
    if (data.state === 'error') return fail();
    if (data.state === 'ready') return readyToPlay();
    if (!['load','retry'].includes(data.state) || !Number.isInteger(data.progress) || data.progress < 0 || data.progress > 99) return;
    loading.querySelector('span').textContent = (data.state === 'retry' ? 'RETRYING' : 'LOADING') + ' CACHE OUT · ' + data.progress + '%';
  };
  frame.src = g.play;
  old.replaceWith(frame);
}
// The launcher is the only interactive layer while the game is loading.
// Games report scores with: parent.postMessage({ bba: 'score', score: 1234 }, '*')
// and events with: parent.postMessage({ bba: 'level' }, '*')  or  { bba: 'fatality' }
addEventListener('message', e => {
  const gf = $('#gf'), d = e.data, frame = gf.querySelector('iframe');
  if (!launch || gf.hidden || !d || e.source !== frame.contentWindow || e.origin !== new URL(frame.src, location.href).origin || (d.game && d.game !== gf.dataset.game)) return;
  if (gf.dataset.game === 'cacheout' && d.game === 'cacheout' && d.v === 1 && d.bba === 'boot') {
    launch.boot?.(d);
    return;
  }
  if (gf.dataset.game === 'cedar') {
    if (d.game !== 'cedar' || d.v !== 1) return;
    if (!launch.active && !launch.pending && (d.bba === 'ready' || d.bba === 'unavailable')) {
      launch.confirmCedar?.(d.bba === 'ready');
      return;
    }
    if (d.bba !== 'score' || !Number.isInteger(d.score) || d.score < 1 || d.score > 1000000) return;
  }
  if (!launch.active) return;
  if (d.bba === 'hello') { passport(); return; }     // a game asking who is playing
  if (d.bba === 'score' && (!Number.isFinite(d.score) || d.score < 0 || d.score > 1e9)) return;
  if (d.bba === 'score' && gf.dataset.game === 'cacheout' && (d.game !== 'cacheout' || d.v !== 1 || !Number.isInteger(d.score) || d.score < 1 || d.score > 1000000)) return;
  if (d.bba === 'score' && gf.dataset.game === 'bbvs' && (d.game !== 'bbvs' || d.v !== 1 || !Number.isInteger(d.score) || d.score < 1 || d.score > 1000000)) return;
  if (d.bba === 'score' && gf.dataset.game === 'strays' && (d.game !== 'strays' || d.v !== 1 || !Number.isInteger(d.score) || d.score < 100 || d.score > 2000)) return;
  if (d.bba === 'score' && gf.dataset.game === 'golf' && (d.game !== 'golf' || d.v !== 1 || !Number.isInteger(d.score) || d.score < 500 || d.score > 1600)) return;
  if (launch.active) stats.cabinet(gf.dataset.game,d);
  if (d.bba === 'score') { earn('score', gf.dataset.game, d.score); activity.event({ kind:'score_reported', score:d.score }); }
  if (d.bba === 'activity' && d.v === 1 && d.game === gf.dataset.game) activity.event(d.event);
  if (d.bba === 'status' && d.v === 1 && d.game === gf.dataset.game) { activity.playing(d.playing === true); if (d.input === true) activity.input(); }
  if (d.bba === 'save' && d.v === 1 && saveFor(d.game)) queueCloudSave(d.game,d.data);
  if (d.bba === 'level' || d.bba === 'fatality') earn(d.bba, gf.dataset.game);
});

function openBigBox() {
  show(`<h2>BIG BANG BOX</h2><p>Pick a game. Walk up to its cabinet or jump straight in.</p>${physicsLinks()}` +
    GAMES.map(g => `<h3 style="color:${g.color}">${g.genre.toUpperCase()}</h3><div class="card" style="flex-direction:row;text-align:left;border-color:${g.color}">
      <div class="thumb" style="width:110px;flex:none">${cover(g)}</div><div style="flex:1"><p style="color:#fff">${g.title.toUpperCase()}</p><p class="dim">${g.blurb}</p>
      <button class="btn go" data-open="${g.id}">▶ SELECT</button><button class="btn" data-walk="${g.id}">WALK UP</button></div></div>`).join(''), '#ffc93a');
  pbody.onclick = e => { const o = e.target.closest('[data-open]'), w = e.target.closest('[data-walk]'); if (o) openGame(GAMES.find(g => g.id === o.dataset.open)); if (w) goTo(w.dataset.walk); };
  cleanup = () => { pbody.onclick = null; };
}

// The jukebox plays in a small player docked in the corner, so the music keeps going when you walk away.
let jukeOn = false;
const jukeDock = () => { let d = $('#jukedock'); if (!d) { d = el('div', '', '<iframe allow="autoplay; encrypted-media; fullscreen" title="Jukebox"></iframe><div><b>JUKEBOX</b><button aria-label="Stop the jukebox">■ STOP</button></div>'); d.id = 'jukedock'; d.hidden = true; document.body.append(d); d.querySelector('button').onclick = () => { stopJuke(); if ($('#jnow')) openJukebox(); }; } return d; };
function playJuke(src, title) { const d = jukeDock(); d.querySelector('iframe').src = src; d.querySelector('b').textContent = title; d.hidden = false; jukeOn = true; pauseBgm(true); }
function stopJuke() { if (!jukeOn) return; const d = jukeDock(); d.querySelector('iframe').src = 'about:blank'; d.hidden = true; jukeOn = false; pauseBgm(false); }
function openJukebox() {
  const pl = ((JUKEBOX_PLAYLIST || '').match(/[?&]list=([\w-]+)/) || [])[1], ids = SONGS.map(s => s.yt).filter(Boolean);
  show(`<h2>JUKEBOX</h2><p>Pick a record. It keeps playing while you walk around the arcade.</p>
    <button id="roomEffects" class="btn" aria-pressed="${effects}">LOBBY EFFECTS · ${effects ? 'ON' : 'OFF'}</button>
    <p id="jnow" style="color:var(--gold)">${jukeOn ? 'NOW PLAYING: ' + jukeDock().querySelector('b').textContent : '&nbsp;'}</p>${jukeOn ? '<button class="btn" id="jstop">■ STOP THE MUSIC</button>' : ''}
    ${pl ? '<button class="btn go" data-list="1">▶ PLAY THE FULL PLAYLIST</button>' : ''}
    <ul class="list">${SONGS.map((s, i) => `<li><span>${i + 1}. ${s.title}</span><button class="btn go" data-song="${i}">▶ PLAY</button></li>`).join('')}</ul>
    <h3>ARCADE MUSIC</h3><button class="btn" id="jbgm">${muted ? 'TURN SOUND ON' : 'TURN SOUND OFF'}</button>
    <h3>MORE MUSIC</h3>${MUSIC_PAGES.map(([n, u]) => link(n, u)).join('')}`, '#ff4fd8');
  pbody.onclick = e => {
    if (e.target.closest('[data-list]')) { playJuke(`https://www.youtube.com/embed/videoseries?list=${pl}&autoplay=1&playsinline=1`, 'BIG BANG PLAYLIST'); return openJukebox(); }
    const b = e.target.closest('[data-song]'); if (!b) return;
    const s = SONGS[+b.dataset.song]; earn('song');
    if (s.yt) { const k = ids.indexOf(s.yt), rest = [...ids.slice(k + 1), ...ids.slice(0, k)]; playJuke(`https://www.youtube.com/embed/${s.yt}?autoplay=1&playsinline=1&playlist=${rest.join(',')}`, s.title.toUpperCase()); toast('NOW PLAYING: ' + s.title.toUpperCase()); openJukebox(); }
    else if (s.link) window.open(s.link, '_blank', 'noopener'); else toast('COMING SOON');
  };
  $('#roomEffects').onclick = e => {
    effects = !effects;
    store.set('bba-lobby-effects', effects);
    cues.setEnabled(effects && !muted && !held);
    e.currentTarget.textContent = 'LOBBY EFFECTS · ' + (effects ? 'ON' : 'OFF');
    e.currentTarget.setAttribute('aria-pressed', String(effects));
    if (effects) { cues.unlock(); cues.play('cabinet'); }
  };
  $('#jbgm').onclick = () => { toggleMute(); openJukebox(); };
  if ($('#jstop')) $('#jstop').onclick = () => { stopJuke(); openJukebox(); };
  cleanup = () => { pbody.onclick = null; };
}

let payCfg;
const payConfig = () => payCfg || (payCfg = fetch('/api/pay?a=config').then(r => r.json()).catch(() => ({ enabled: false })));
// Coming back from PayPal: finish the payment and add the tokens.
async function payReturn() {
  const u = new URLSearchParams(location.search), kind = u.get('pay'); if (!kind) return;
  history.replaceState(null, '', location.pathname);
  if (kind !== 'return' || !u.get('token')) return toast('PAYMENT CANCELLED');
  try {
    const r = await fetch('/api/pay?a=capture', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order: u.get('token') }) }), j = await r.json();
    if (!r.ok) throw new Error(j.error);
    toast(j.credited ? `PAYMENT RECEIVED: +${j.tokens} TOKENS` : 'THIS PAYMENT WAS ALREADY ADDED');
    if (auth.pid) api('me', {}).then(x => setMe(x.player)).catch(() => {});
  } catch (err) { toast((err.message || 'PAYMENT COULD NOT BE CONFIRMED').toUpperCase()); }
}

// Only presets, four 16-bit instrument lanes and seeded scores travel over presence.
// Challenges have no effect on accounts, leaderboards, rewards or balances.
let sendEncore=null, lastDelivery=0, lastSend=0, invitation=null, playingStation='';
function receiveEncore(m){
  const p=peers.get(m?.id), now=Date.now();
  if(!p || !me || now-lastDelivery<1800 || now-(p.encoreAt||0)<4000 || document.hidden) return;
  const name=p.name.slice(0,16);
  if(Number.isInteger(m.reaction)&&reactions[m.reaction]) {
    if(Math.hypot(p.x-P.x,p.z-P.z)>1450) return;
    toast(name+' · '+reactions[m.reaction]);
  } else {
    const beat=beatCopy(m.beat), valid=challenge(m.kind,m.seed,m.score);
    if(!beat && !valid)return;
    invitation={name,beat,kind:beat?'beats':m.kind,seed:valid?m.seed:0,score:valid?m.score:0,expires:now+120000};
    toast(name+(beat?' shared a beat':' challenged you to '+TITLES[m.kind])+' · Open MOVES');
    $('#mv').classList.add('mail');
  }
  lastDelivery=now; p.encoreAt=now;
}
async function broadcastEncore(data) {
  if(!auth.pid||!me)return toast('SIGN IN TO SHARE');
  if(!peers.size||!sendEncore)return toast('WAIT FOR ANOTHER PLAYER TO JOIN');
  if(Date.now()-lastSend<4500)return toast('GIVE IT A FEW SECONDS');
  lastSend=Date.now();
  try {
    if(await sendEncore({id:sid,...data})==='ok')return toast('SENT TO THE LOBBY');
  } catch {}
  toast('LOBBY OFFLINE · TRY AGAIN');
}
function openEncore(id,invite=null){
  if(!Object.hasOwn(TITLES,id))return;
  show(`<h2>${TITLES[id]}</h2><div id="console">Warming up…</div>`,'#49ead2');
  hub('mini:'+id); sit(id);
  stopJuke();prox.pause();proxId=null;pauseBgm(true);lobbyPaused=true;playingStation=id;
  let closed=false,destroy;
  cleanup=()=>{closed=true;destroy?.();playingStation='';lobbyPaused=false;pauseBgm(false)};
  import('./studio.js?v=stats-1').then(({mount})=>{
    if(!closed) destroy=mount($('#console'),id,{invite,store,toast,onStart:()=>{myPicks().played(id);stats.start(id)},finish:score=>stats.finish(id,score),share:broadcastEncore,muted:()=>muted});
  }).catch(err=>{console.error(err);if(!closed)$('#console').textContent='Could not load this station. Close and try again.'});
}
const quietMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function socialPanel(){
  if(invitation && invitation.expires<Date.now()) invitation=null;
  $('#mv').classList.remove('mail');
  const reply=invitation;
  return `<h3>LOBBY · ${peers.size} OTHER PLAYERS</h3>
    ${reply?`<button class="btn go" id="invite">${escapeHtml(reply.name)} · ${reply.beat?'REMIX BEAT':'BEAT '+reply.score+' IN '+TITLES[reply.kind]}</button>`:''}
    <div class="chips">${reactions.map((s,i)=>`<button class="btn" data-react="${i}">${s}</button>`).join('')}</div>`;
}
function previewShop(item){
  const fit=wearItem(item.id)?{...myFit,[item.slot]:item.id}:myFit;
  const pose={'move-pulse':'clap','move-starlight':'hype','move-tornado':'spin','move-uppercut':'punch','move-dash':'punch','move-slam':'jump','move-wave':'blast','move-meteor':'blast'}[item.id];
  const tile=$('#fitting');
  tile.hidden=false;
  tile.innerHTML=`<canvas width="192" height="224"></canvas><div><b>${item.name}</b><p>${pose?'MOVE PREVIEW':'TRYING ON · UNSAVED'}</p></div><button aria-label="End preview" class="btn" data-dismiss>✕</button>`;
  const x=tile.querySelector('canvas').getContext('2d');
  let k=0;
  function paint(){
    const frame=quietMotion()?7:k++%12;
    drawAvatar(x,192,224,myAv,'',fit,null,(pose||'groove')+':'+frame,item.accent);
  }
  paint();return quietMotion()?null:setInterval(paint,85);
}

function openPrizes() {
  siteActivity.event('rewards_open');
  let previewTimer;
  const card = p => { const own = me && me.closet.includes(p.id) && !p.real, locked = !own && p.needs && !(me && me.closet.includes(p.needs)); return `<div class="card ${own ? 'on' : ''} ${p.design?'drop':''}" style="--pop:${p.accent||'#ffc93a'}"><div class="ico">${p.slot ? iconTag(p.id) : p.icon}</div><span>${p.name}</span>${p.about ? `<p class="about">${p.about}</p>` : ''}
      ${wearItem(p.id)||p.slot==='move'?`<button class="btn try" data-try="${p.id}">${p.slot==='move'?'PREVIEW':'TRY ON'}</button>`:''}
      <button class="btn ${own || locked ? 'off' : 'go'}" data-buy="${p.id}" ${own || locked ? 'disabled' : ''}>${own ? 'OWNED' : locked ? 'GET LEVEL 2 FIRST' : '🪙 ' + p.cost}</button></div>`; };
  const real = PRIZES.filter(p => p.real && REAL_PRIZES_LIVE), songs = PRIZES.filter(p => p.file);
  const group = (label, list, note) => list.length ? `<h3>${label}</h3>${note ? `<p class="dim">${note}</p>` : ''}<div class="grid">${list.map(card).join('')}</div>` : '';
  const bySlot = slots => PRIZES.filter(p => slots.includes(p.slot));
  show(`<h2>PRIZE WALL</h2><p>You have <b style="color:var(--gold)">🪙 ${me ? me.tokens : 0}</b> tokens. Avatar items go in your closet. Plain tees, jeans and sneakers are already there for free.</p>
    <div class="tabs pwmenu"><button class="btn on" data-jump="pw-avatar">AVATAR ITEMS</button><button class="btn" data-jump="pw-moves">MOVES</button><button class="btn" data-jump="pw-songs">SONGS</button><button class="btn" data-jump="pw-real">REAL LIFE ITEMS</button></div>
    <aside id="fitting" hidden></aside>
    <button class="btn" id="freeFit">MY CLOSET · FREE TEE + HEADPHONES</button>
    <div id="paybox"></div>
    <section id="pw-avatar">${group('STUDIO COLLECTION', PRIZES.filter(w=>w.design))}${group('AVATAR HATS', bySlot(['hat']).filter(w=>!w.design))}${group('AVATAR CLOTHES', bySlot(['shirt', 'pants', 'shoes', 'eyes']).filter(w=>!w.design))}
    ${group('AVATAR JEWELRY', bySlot(JEWELRY))}${group('AVATAR EXTRAS', bySlot(['hand']))}</section>
    <section id="pw-moves">${group('SPECIAL MOVES', MOVES, 'Punch, kick, jump, combo and blast are free. Buy a special move once, then press Q (or ★) to use it. Try them on OPP-BOT on the main floor.')}${group('MOVE UPGRADES', UPGRADES, 'Upgrades make every move you have hit harder, recharge faster or blast bigger.')}</section>
    <section id="pw-songs">${group('SONG DOWNLOADS', songs)}</section>
    <section id="pw-real">${group('REAL LIFE ITEMS', real, 'Sign in to redeem. Your claim code and any ticket link are emailed to you.')}</section>
    <h3>HOW TO WIN TOKENS</h3><p class="dim">Every minute you play +${REWARDS.minute} · Beat a Quest of Champions level +${REWARDS.level} · T1 Versus fatality +${REWARDS.fatality} · Big Bang Vs. is free, other games cost 1 token to start · Sign-in bonus +${REWARDS.signup} (one time) · Daily streak +${REWARDS.daily} on day 1 up to +${REWARDS.daily * REWARDS.streakMax} a day by day ${REWARDS.streakMax} · Game scores up to +${REWARDS.scoreMax} a run</p>`, '#ffc93a');
  pbody.onclick = async e => {
    if(e.target.closest('#freeFit'))return openCloset();
    const sample=e.target.closest('[data-try]');
    if(sample||e.target.closest('[data-dismiss]')){
      clearInterval(previewTimer);
      if(sample)previewTimer=previewShop(findItem(sample.dataset.try));
      else $('#fitting').hidden=true;
      return;
    }
    const j = e.target.closest('[data-jump]'); if (j) { $('#' + j.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); pbody.querySelectorAll('[data-jump]').forEach(x => x.classList.toggle('on', x === j)); return; }
    const b = e.target.closest('[data-buy]'); if (!b || !needMe()) return;
    try { const r = await api('buy', { id: b.dataset.buy }); setMe(r.player); hub('prize');
      if (/^(move|up)-/.test(b.dataset.buy)) { const isMove = b.dataset.buy.startsWith('move-'); if (isMove && moves) moves.setSpecial(b.dataset.buy); hub(isMove ? 'move_bought' : 'upgrade_bought'); openPrizes(); $('#pw-moves')?.scrollIntoView({ block: 'start' }); toast(isMove ? 'MOVE UNLOCKED! PRESS Q OR ★ TO USE IT' : 'UPGRADE ON! YOUR MOVES JUST GOT BETTER'); return; } if (r.code || b.dataset.buy.startsWith('song-') || wearItem(b.dataset.buy)) { const w = wearItem(b.dataset.buy); if (w) { myFit[w.slot] = w.id; store.set('bba-fit', myFit); api('wear', { outfit: myFit }).then(x => x?.player && setMe(x.player)).catch(() => {}); } openCloset(); if (w) toast('BOUGHT! IT IS ON YOUR AVATAR'); if (r.code) toast(r.emailed ? 'REDEEMED! CHECK YOUR EMAIL' : 'REDEEMED! YOUR CODE IS IN YOUR CLOSET'); } else { toast('ADDED TO YOUR CLOSET'); openPrizes(); } } catch (err) { toast(err.message.toUpperCase()); if (/sign in/i.test(err.message)) openProfile(); }
  };
  // Buy tokens with real money (only shown when the payment service is switched on)
  if(auth.pid) payConfig().then(c => { const box = $('#paybox'); if (!box || !c.enabled) return;
    box.innerHTML = `<h3>BUY TOKENS</h3><div class="card on" style="flex-direction:row;text-align:left;gap:12px"><div class="ico">🪙</div><div style="flex:1"><p style="color:#fff">${c.tokens} TOKENS</p><p class="dim">Pay with PayPal. Tokens are added to this player right after payment.</p><button class="btn go" id="paygo">BUY FOR $${c.price}</button></div></div>`;
    $('#paygo').onclick = async () => { const btn = $('#paygo'); btn.disabled = true; btn.textContent = 'OPENING PAYPAL…';
      try { const r = await fetch('/api/pay?a=create', { method: 'POST', headers: { 'Content-Type': 'application/json', ...await authHeaders() }, body: JSON.stringify(auth) }), j = await r.json(); if (!r.ok) throw new Error(j.error); location.href = j.url; }
      catch (err) { toast((err.message || 'PAYMENT COULD NOT START').toUpperCase()); btn.disabled = false; btn.textContent = `BUY FOR $${c.price}`; } };
  });
  cleanup = () => { clearInterval(previewTimer); pbody.onclick = null; };
}

let outfitTimer, outfitRevision=0, outfitQueue=Promise.resolve();
function openCloset() {
  const closet = me?.closet || [];
  const owned = slot => WEAR.filter(w => w.slot === slot && (w.cost === 0 || closet.includes(w.id)));
  const sw = (k, label, list) => `<h3>${label}</h3><div class="swatches">${list.map((c, i) => `<button class="sw ${myAv[k] === i ? 'on' : ''}" data-sw="${k}:${i}" style="background:${c}" aria-label="${label} ${i + 1}"></button>`).join('')}</div>`;
  const pick = (k, label, list) => `<h3>${label}</h3><div class="tabs">${list.map((t, i) => `<button class="btn ${myAv[k] === i ? 'on' : ''}" data-sw="${k}:${i}">${t}</button>`).join('')}</div>`;
  const tile = (slot, w) => `<button class="wtile ${(w ? myFit[slot] === w.id : !myFit[slot]) ? 'on' : ''}" data-fit="${slot}:${w ? w.id : ''}">${w ? iconTag(w.id) : '<b>✕</b>'}<span>${w ? w.name : 'None'}</span>${w ? `<em>${w.loot ? w.loot.toUpperCase() + ' LOOT' : w.cost ? 'BOUGHT' : 'FREE'}</em>` : ''}</button>`;
  const section = ([slot, label]) => { const list = owned(slot), must = slot === 'shirt' || slot === 'pants' || slot === 'shoes'; if (!list.length) return `<h3>${label}</h3><p class="dim">Nothing yet. Find these on the prize wall.</p>`; return `<h3>${label}</h3><div class="wgrid">${must ? '' : tile(slot, null)}${list.map(w => tile(slot, w)).join('')}</div>`; };
  const songs = PRIZES.filter(p => p.file && closet.includes(p.id));
  const bookmarkKey='bba-fits-v1.'+(auth.pid||'guest');
  const looks=Array.from({length:3},(_,i)=>store.get(bookmarkKey)?.[i]||null);
  const kits=['volt','pulse'].map(team=>({shirt:'tag-'+team,pants:'tag-stripe',shoes:'tag-kicks',eyes:'tag-visor'}));
  const pages=[
    ['Looks',`<div class="quick-kits">${kits.map((kit,i)=>`<button data-kit="${i}" style="--side:${i?'#ff74b3':'#3deaff'}">
      <canvas width="192" height="212"></canvas><b>${i?'▲ PULSE':'◆ VOLT'}</b><span>Equip free set</span></button>`).join('')}</div>
      <h3>SAVED LOOKS</h3><div class="fit-lockers">${looks.map((_,i)=>`<div><button data-load="${i}" aria-label="Wear look ${i+1}"><canvas width="140" height="140"></canvas><span></span></button><button data-store="${i}"></button></div>`).join('')}</div>
      <p class="fit-help">Save up to three outfits on this device. Select a saved look to wear it again.</p>`],
    ['Clothes',SLOTS.slice(1,4).map(section).join('')],
    ['Gear',[SLOTS[0],...SLOTS.slice(4)].map(section).join('')],
    ['Style',sw('skin','SKIN',AV.skin)+pick('hair','HAIR',AV.hair)+sw('hc','HAIR COLOR',AV.hc)]
  ];
  show(`<div class="closet-layout">
    <div class="tag-eyebrow">BIG BANG ARCADE &nbsp; / &nbsp; PLAYER</div><h2>MY CLOSET</h2>
    <div class="fit-columns"><div class="fit-preview">
      <div class="fit-stage"><canvas width="480" height="640" id="clav" aria-label="Your avatar"></canvas></div>
      <div class="fit-controls">
        <div class="fit-poses"><button aria-label="Previous pose" data-pose="-1">‹</button><b id="pose-name"></b><button aria-label="Next pose" data-pose="1">›</button></div>
        <button class="btn" id="remix">SHUFFLE MY FIT</button>
        ${stations.lasertag?'<button class="btn go" id="fit-tag">LASER TAG ↗</button>':''}
        <p class="dim" id="clsaved" role="status"></p></div>
    </div>
    <div class="fit-shelf">
      <div class="fit-tabs">${pages.map(([title],i)=>`<button data-page="${i}" aria-pressed="${!i}">${title}</button>`).join('')}</div>
      ${pages.map(([,content],i)=>`<section data-fitpage="${i}" ${i?'hidden':''}>${content}</section>`).join('')}
      <button class="btn" data-go="prizes">SHOP THE PRIZE WALL ↗</button>
    </div></div></div>
    ${songs.length ? `<h3>MY SONG DOWNLOADS</h3><div class="grid">${songs.map(p => `<div class="card"><div class="ico">${p.icon}</div><span>${p.name}</span><a class="btn go" href="${p.file}" download="${p.name}.mp3">⬇ DOWNLOAD</a></div>`).join('')}</div>` : ''}
    ${me && me.claims && me.claims.length ? `<h3>REAL LIFE ITEMS: CLAIM CODES</h3><p>${CLAIM_HELP}</p>${me.claims.map(c => `<div><span class="code">${c.code}</span> ${c.name || (PRIZES.find(p => p.id === c.id) || {}).name || ''}${c.link ? ` <a class="btn go" href="${c.link}" target="_blank" rel="noopener">GET YOUR TICKETS</a>` : ''}</div>`).join('')}` : ''}`, '#3ea8ff');
  const poses=['breathe','walk','run',...EMOTES.slice(6),...EMOTES.slice(0,6)];
  const canvas=$('#clav'), saved=$('#clsaved');
  let tick=0, poseIndex=0;
  const paint = () => {
    const name=poses[poseIndex];
    const pose=quietMotion()?name+':5':name==='breathe'&&tick%52===49?'blink':name+':'+Math.floor(tick/(name==='breathe'?3:1))%12;
    drawAvatar(canvas.getContext('2d'),480,640,myAv,'',myFit,null,pose);
    tick++;
  };
  function refresh(){
    for(const b of pbody.querySelectorAll('[data-fit]')){
      const [k,v]=b.dataset.fit.split(':');
      b.classList.toggle('on',(myFit[k]||'')===v);b.setAttribute('aria-pressed',b.classList.contains('on'));
    }
    for(const b of pbody.querySelectorAll('[data-kit]')){
      const kit=kits[b.dataset.kit],cv=b.querySelector('canvas');
      b.setAttribute('aria-pressed',Object.entries(kit).every(([k,v])=>myFit[k]===v));
      drawAvatar(cv.getContext('2d'),cv.width,cv.height,myAv,'',{...myFit,...kit},null,+b.dataset.kit?'salute:4':'hype:5');
    }
    for(const [i,outfit] of looks.entries()){
      const b=pbody.querySelector(`[data-load="${i}"]`),cv=b.querySelector('canvas');
      b.disabled=!outfit;cv.hidden=!outfit;
      b.querySelector('span').textContent=outfit?'LOOK '+(i+1):'+ '+(i+1);
      const saveButton=pbody.querySelector(`[data-store="${i}"]`);
      saveButton.textContent=outfit?'REPLACE':'SAVE';
      saveButton.setAttribute('aria-label',(outfit?'Replace':'Save')+' look '+(i+1));
      if(outfit)drawAvatar(cv.getContext('2d'),cv.width,cv.height,myAv,'',cleanFit(outfit,closet));
    }
    $('#pose-name').textContent=poseIndex?poses[poseIndex].toUpperCase():'IDLE';
    paint();
  }
  refresh();
  const display=quietMotion()?null:setInterval(paint,83);
  const save = () => {
    const tee=WEAR.findIndex(w=>w.id===myFit.shirt);
    if(tee>=0&&tee<8)myAv.shirt=tee;
    myAv.shades=myFit.eyes==='shades'?1:0;
    const revision=++outfitRevision,pid=auth.pid,av={...myAv},outfit={...myFit};
    store.set('bba-av',av);store.set('bba-fit',outfit);clearTimeout(outfitTimer);
    saved.textContent='SAVED ON THIS DEVICE';
    if(!pid)return;
    outfitTimer=setTimeout(()=>{
      outfitQueue=outfitQueue.then(async()=>{
        if(auth.pid!==pid||revision!==outfitRevision)return;
        try{
          await api('avatar',{av});
          if(auth.pid!==pid||revision!==outfitRevision)return;
          const result=await api('wear',{outfit});
          if(auth.pid!==pid||revision!==outfitRevision||!result?.player)return;
          setMe(result.player);
          if(Object.entries(outfit).every(([k,v])=>result.player.outfit?.[k]===v))saved.textContent='SAVED';
        }catch{} // Keep the device copy even if offline.
      });
    },700);
  };
  pbody.onclick = e => {
    const action=e.target.closest('button')?.dataset||{};
    if(action.page!=null){
      pbody.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.page===action.page));
      pbody.querySelectorAll('[data-fitpage]').forEach(b=>b.hidden=b.dataset.fitpage!==action.page);
      return;
    }
    if(action.pose){
      poseIndex=(poseIndex+Number(action.pose)+poses.length)%poses.length;
      tick=0;refresh();return;
    }
    if(action.store!=null){
      looks[action.store]={...myFit};store.set(bookmarkKey,looks);
      saved.textContent=store.get(bookmarkKey)?.[action.store]?'LOOK '+(+action.store+1)+' SAVED':'STORAGE UNAVAILABLE';
      refresh();return;
    }
    if(action.kit!=null||action.load!=null){
      const choice=action.kit!=null?{...myFit,...kits[action.kit]}:looks[action.load];
      if(choice){myFit=cleanFit(choice,closet);refresh();save()}
      return;
    }
    if(e.target.closest('#fit-tag'))return goTo('lasertag');
    if(e.target.closest('#remix')){
      for(const slot of ['hat','shirt','pants','shoes','eyes']) {
        const choices=owned(slot);
        if(choices.length)myFit[slot]=choices[Math.floor(Math.random()*choices.length)].id;
      }
      refresh();save();return;
    }
    if (e.target.closest('[data-go]')) return goTo('prizes');
    const c = e.target.closest('[data-sw]'), t = e.target.closest('[data-fit]');
    if (c) { const [k, i] = c.dataset.sw.split(':'); myAv[k] = +i; myAv = cleanAv(myAv); pbody.querySelectorAll(`[data-sw^="${k}:"]`).forEach(x => x.classList.toggle('on', x === c)); refresh(); save(); }
    if(t){
      const [slot,id]=t.dataset.fit.split(':');
      if(id)myFit[slot]=id;else delete myFit[slot];
      myFit=cleanFit(myFit,closet);refresh();save();
    }
  };
  cleanup = () => { clearInterval(display); pbody.onclick = null; };
}

function openBoard(which) {
  siteActivity.event('leaderboard_view',which==='all'?undefined:which);
  const tabs = [['all', 'ARCADE RANK · ALL GAMES'], ...GAMES.map(g => [g.id, g.title.toUpperCase()])];
  show(`<h2>LEADERBOARD</h2><div class="tabs">${tabs.map(([id, n]) => `<button class="btn ${id === which ? 'on' : ''}" data-tab="${id}">${n}</button>`).join('')}</div><ol class="rank" id="brank"><li class="dim">Loading…</li></ol>`, '#35e06f');
  board(which).then(r => { const o = $('#brank'); if (o) { o.innerHTML = rows(r.rows, which === 'all' ? ' 🪙' : ''); paintMinis(o); } }).catch(() => { const o = $('#brank'); if (o) o.innerHTML = '<li class="dim">Leaderboard is offline.</li>'; });
  pbody.onclick = e => { const t = e.target.closest('[data-tab]'); if (t) openBoard(t.dataset.tab); };
  cleanup = () => { pbody.onclick = null; };
}

function openDonate() {
  show(`<h2>DONATE</h2><p>Help keep the machines on and new games coming. Choose your amount on PayPal.</p>${DONATE.map(([n, u]) => link(n, u, 'go')).join('')}<p class="dim">Donations support Big Bang Arcade. For tokens, visit the Prize Wall.</p>`, '#ff2a3c');
}
function openCredits() {
  show(`<h2>BIG BANG ARCADE</h2><p>Created by <b style="color:var(--gold)">Chuck Crawley</b> and <b style="color:var(--gold)">Tone Da Boss</b>.</p><p class="dim">A T1 Entertainment production.</p>` +
    Object.entries(SOCIALS).map(([who, list]) => `<h3>${who.toUpperCase()}</h3>${list.map(([n, u]) => link(n, u)).join('')}`).join('') +
    `<h3>MUSIC</h3>${MUSIC_PAGES.map(([n, u]) => link(n, u)).join('')}`, '#ffffff');
}
function openCircuit() {
  show(`<h2>DAILY CIRCUIT</h2><iframe title="Daily Circuit" src="games/circuit/" style="display:block;width:100%;height:min(76dvh,690px);border:0"></iframe>`, '#ffcf42');
  const frame = pbody.querySelector('iframe');
  lobbyPaused = true;
  const leave = e => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
    if (e.data?.bba === 'close-circuit') closePanel();
    else stats.circuit(e.data);
  };
  window.addEventListener('message', leave);
  cleanup = () => { window.removeEventListener('message', leave); lobbyPaused = false; };
}

function openMap() {
  siteActivity.event('map_open');
  const groups = { 'ARCADE PHYSICS': [], 'BANG STUDIOS': [], 'ENCORE + NEON STEPS': [], GAMES: [], ACTIVITIES: [], PLACES: [], 'COMING SOON': [] };
  const activities = new Set([...Object.keys(MINI), 'lasertag', 'shootem', 'ballrack', 'arena', 'ballpit', 'dj']);
  for (const s of Object.values(stations)) {
    if (s.hidden) continue;
    const group = s.room2==='studio'?'BANG STUDIOS': ['encore','steps'].includes(s.room2)?'ENCORE + NEON STEPS':physicsTitles[s.id] ? 'ARCADE PHYSICS' : GAMES.some(g => g.id === s.id) ? 'GAMES'
      : SOON.some(g => g.id === s.id) ? 'COMING SOON'
      : activities.has(s.id) ? 'ACTIVITIES' : 'PLACES';
    groups[group].push(s);
  }

  const destinations = Object.entries(groups).map(([group,items])=>[group,items.map(s=>({
    id:s.id, group, genre:cabinets.get(s.id)?.genre,
    title:physicsTitles[s.id] || s.label.replace(/^(COMING SOON: |(PLAY|OPEN|SEE|SHOP) (THE |MY )?)/, '')
  }))]);
  show(`<h2>ARCADE MAP</h2><button class="btn go" id="circuit">DAILY CIRCUIT · 3 EVENTS</button>
    <button class="btn" id="to-games">MY ARCADE</button>${searchBox('Find a game, room or activity')}
    <p class="found" role="status"></p><div data-search-results></div>`);
  $('#circuit').onclick = openCircuit;
  $('#to-games').onclick = openMyArcade;
  const release=bindSearch(pbody, query=>{
    let count=0;
    pbody.querySelector('[data-search-results]').innerHTML=destinations.map(([title,all])=>{
      const items=all.filter(s=>matches(query,s));
      if(!items.length)return '';
      count+=items.length;
      const buttons=items.map(s=>`<button class="btn" data-go="${escapeHtml(s.id)}">${escapeHtml(s.title)}</button>`).join('');
      return `<details class="mapGroup" ${query.trim()||title!=='COMING SOON'?'open':''}><summary>${title} · ${items.length}</summary><div class="grid">${buttons}</div></details>`;
    }).join('');
    pbody.querySelector('.found').textContent=count ? count+' '+(count===1?'stop':'stops')+' · Choose a spot to walk there.' : 'No stops found. Try a game or room name.';
  }, closePanel);
  pbody.onclick = e => { const b = e.target.closest('[data-go]'); if (b) {
    const id=b.dataset.go;
    if(catalog.some(item=>item.id===id)) stats.report(id,'map_pick');
    goTo(id, 'direct');
  } };
  cleanup = () => { release();pbody.onclick = null; };
}
// ---------------- the lounge: couches, bar, table games ----------------
function sitDown(id) {
  const s = stations[id] || stations.couch; if (!s || !s.seat) return;
  goal = null; P.x = s.seat[0]; P.z = s.seat[2]; P.yaw = Math.PI - s.T.th; P.pitch = 0; sitting = true; toast('YOU SIT DOWN. MOVE TO STAND UP.');
}
// Drinks: each one makes the room blurrier and you slower (up to 3). Leaving a game sobers you up.
var drunk = 0;
function setDrunk(n) { drunk = Math.max(0, Math.min(3, n)); view.style.filter = drunk ? `blur(${0.8 + drunk * 0.9}px) saturate(${1 + drunk * 0.15})` : ''; for (const p of peers.values()) p.key = ''; }
function drinkAnim() { const d = el('div', '', '🍺'); d.id = 'drink'; document.body.append(d); setTimeout(() => d.remove(), 1900); }
function openBar() {
  if (!auth.pid) { openProfile(); return toast('SIGN IN TO ORDER AT THE BAR'); }
  show(`<h2>THE BAR</h2><p>You have <b style="color:var(--gold)">🪙 ${me ? me.tokens : 0}</b> tokens${drunk ? ` · ${drunk} drink${drunk > 1 ? 's' : ''} in` : ''}.</p>
    <div class="grid"><div class="card"><div class="ico">🍺</div><span>Drink</span><button class="btn go" data-bar="beer">🪙 ${BAR.beer}</button></div>
      <div class="card"><div class="ico">🗣️</div><span>Talk to Dee</span><p class="about">Tell the bartender what you think of the arcade. Type it or say it.</p><button class="btn go" id="bartalk">GIVE FEEDBACK</button></div></div>
    <h3>LEAVE A TIP</h3>${BAR.tips.map(t => `<button class="btn" data-tip="${t}">🪙 ${t}</button>`).join('')}
    <p class="dim">In-game drinks only. A drink blurs the room, slows you down and scrambles the game you pick. Play a game and leave it to sober up.</p>`, '#ffb400');
  pbody.onclick = async e => {
    if (e.target.closest('#bartalk')) return talkToDee();
    const b = e.target.closest('[data-bar]'), t = e.target.closest('[data-tip]'); if (!b && !t) return;
    try { const r = await api('spend', b ? { what: 'beer' } : { what: 'tip', amount: +t.dataset.tip }); setMe(r.player);
      if (b) { closePanel(); drinkAnim(); setTimeout(() => { setDrunk(drunk + 1); toast('CHEERS! 🍺'); }, 1300); } else { openBar(); toast('THANKS FOR THE TIP!'); } } catch (err) { toast(err.message.toUpperCase()); }
  };
  cleanup = () => { pbody.onclick = null; };
}
// Dee the bartender takes feedback (typed or spoken); the website emails it to the arcade admin as it arrives.
function talkToDee() {
  if (!needMe()) return;
  openBartender({ show, pbody, toast, hub, onClose: fn => { cleanup = fn; }, back: openBar, games: GAMES.filter(g => g.play).map(g => [g.id, g.title]),
    send: async payload => { const r = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json', ...await authHeaders() }, body: JSON.stringify({ ...auth, ...payload }) }); const j = await r.json().catch(() => ({ error: 'The bartender is busy. Try again.' })); if (!r.ok) throw new Error(j.error || 'Could not send'); return j; } });
}
const MINI = {
  darts: { title: 'DARTS', icon: '🎯', rounds: 3, verb: 'THROW', unit: 'POINTS', score: a => a > 0.93 ? 50 : a > 0.8 ? 25 : Math.round(a * 20), three: true },   // the real game is darts3d.js; this line is the fallback if 3D cannot start
  bowling: { title: 'BOWLING', icon: '🎳', rounds: 2, verb: 'ROLL', unit: 'PINS', score: (a, left) => Math.min(left, Math.round(a * a * (left === 10 ? 10 : left + 1))), pool: 10 },
  pool: { title: 'POOL', icon: '🎱', rounds: 4, verb: 'SHOOT', unit: 'BALLS SUNK', score: a => a > 0.9 ? 2 : a > 0.6 ? 1 : 0 },
  hockey: { title: 'AIR HOCKEY', icon: '🏒', rounds: 5, verb: 'SHOOT', unit: 'GOALS', score: a => a > 0.72 ? 1 : 0 },
};
// Darts is a real 3D game (darts3d.js, with models made in Tripo): hold on the board to aim, let go to throw.
// Solo: 3 rounds of 3 darts, real darts scoring, your best total is remembered on this device.
let lobbyPaused = false;                         // the lobby stops drawing while the 3D darts game is on screen
const dartsGame = () => import('./darts3d.js');
async function openDarts() {
  show(`<h2>🎯 DARTS</h2><div class="dstage" id="dstage"><div class="dload">SETTING UP THE BOARD…</div></div>
    <p id="dtxt" class="dim">Hold on the board to aim. Your hand sways, so let go when the ring is where you want it. Trebles (the thin inner ring) score three times the number.</p>
    <button class="btn go" id="dagain" hidden>PLAY AGAIN</button> <button class="btn" id="dvs">⚔ CHALLENGE A PLAYER</button>`, '#ffc93a');
  let view = null, closed = false, round = 0, thrown = 0, total = 0, roundPts = 0, over = false, wait = 0;
  cleanup = () => { closed = true; lobbyPaused = false; clearTimeout(wait); if (view) view.destroy(); window.__darts = null; };
  $('#dvs').onclick = () => { if (needMe()) versus.pick('darts'); }; $('#dagain').onclick = openDarts;
  const best = () => +store.get('bba-darts-best') || 0;
  const hud = () => view.hud(`<span>ROUND <b>${Math.min(round + 1, 3)}</b>/3</span><span class="dd">${'<i></i>'.repeat(3 - thrown)}${'<i class="u"></i>'.repeat(thrown)}</span><span>SCORE <b>${total}</b></span>`);
  try {
    lobbyPaused = true; const mod = await dartsGame(); if (closed) return;
    view = await mod.createDarts($('#dstage'), { muted: () => muted, canThrow: () => !over && !wait, sway: () => 1 + round * 0.18,
      onLand: hit => {
        if (!round && !thrown) stats.start('darts');
        total += hit.score; roundPts += hit.score; thrown++; hud();
        view.pop(hit.label, hit.score ? '+' + hit.score : 'NO SCORE', hit.ring === 'bull' || hit.ring === 'treble' ? '#3dff9a' : hit.score ? '#ffc93a' : '#ff5a6a');
        if (thrown < 3) return;
        wait = setTimeout(() => {                                                         // three darts thrown: pull them and start the next round
          wait = 0; if (closed) return; if (roundPts === 180) toast('ONE HUNDRED AND EIGHTY!');
          round++; thrown = 0; roundPts = 0; view.clear();
          if (round >= 3) { over = true; const top = total > best(); if (top) store.set('bba-darts-best', total); view.hint(''); view.pop('FINAL ' + total, top ? 'NEW BEST!' : 'BEST ' + best(), '#ffc93a'); $('#dagain').hidden = false; $('#dtxt').textContent = `Final score: ${total}. Your best: ${best()}. The most possible is 540.`; hub('darts_done', total); stats.finish('darts',total); }
          hud();
        }, 1300);
      } });
    if (closed) { view.destroy(); return; }
    window.__darts = view; hud(); view.hint('HOLD TO AIM · LET GO TO THROW');
  } catch (err) { lobbyPaused = false; if (!closed) openMini('darts', true); }           // no 3D on this device: the simple version still works
}
// Keep the legacy turn-based challenge and timing mode alongside solo physics.
async function openAirHockey() {
  show(sportsHeading('hockey')+'<div id="icegame">SETTING UP THE TABLE…</div>', '#ffcf41');
  const root = $('#icegame');
  let closed = false, destroy;
  lobbyPaused = true;
  cleanup = () => { closed = true; lobbyPaused = false; destroy?.(); };
  try {
    const { mountHockey } = await import('./air-hockey.js?v=stats-1');
    if (closed) return;
    destroy = mountHockey(root, cues, (you,cpu,rally) => {
      hub('hockey_done',you);
      stats.finish('hockey',you,{wins:Number(you>cpu),rally});
    }, level => {myPicks().played('hockey');stats.start('hockey',level.toLowerCase());});
    root.querySelector('[data-classic]').onclick = () => openMini('hockey', true);
    root.querySelector('[data-vs]').onclick = () => { if (needMe()) versus.pick('hockey'); };
  } catch (err) {
    if (!closed) openMini('hockey', true);
  }
}
// Simple timing games: stop the marker as close to the centre as you can.
async function openPhysics(kind) {
  show(`${sportsHeading(kind)}<div id="physics">SETTING UP…</div>`, '#ffc93a');
  const root = $('#physics');
  let closed = false, destroy;
  lobbyPaused = true;
  cleanup = () => { closed = true; lobbyPaused = false; destroy?.(); };
  try {
    const mount = kind === 'pool'
      ? (await import('./physics/pool-hall.js?v=stats-1')).mountPool
      : (await import('./physics/play.js?v=stats-1')).mount;
    if (closed) return;
    destroy = mount(root, kind, {
      store, cues,
      onStart: m => {myPicks().played(kind);stats.start(kind,m.duel?'duel':m.spotlight?'spotlight':'solo');},
      finish: (score,m) => {if(!m.duel)hub(kind+'_done',score);stats.physicsEnd(kind,score,m);},
      classic: MINI[kind] ? () => openMini(kind, true) : null,
      versus: () => { if (needMe()) versus.pick(kind); }
    });
  } catch (error) {
    if (closed) return;
    console.error('Arcade Physics', error);
    if (MINI[kind]) return openMini(kind, true);
    root.innerHTML='<p>Could not load this game. Check your connection and reload the arcade.</p>';
  }
}
function openMini(kind, classic) {
  const g = MINI[kind]; hub('mini:' + kind); seatFor = kind;
  if (!classic && kind !== 'hockey' && physicsTitles[kind]) return openPhysics(kind);
  if (g.three && !classic) return openDarts();
  if (kind === 'hockey' && !classic) return openAirHockey();
  show(`<h2>${g.icon} ${g.title}</h2><p>Stop the marker in the gold zone. ${g.rounds} tries.</p><div class="stage" style="--c:#ffc93a;aspect-ratio:16/6"><canvas width="640" height="240" id="mcv"></canvas></div>
    <p id="mtxt" style="color:var(--gold)">&nbsp;</p><button class="btn go" id="mgo">${g.verb}</button><button class="btn" id="magain" hidden>PLAY AGAIN</button> <button class="btn" id="mvs">⚔ CHALLENGE A PLAYER</button>`, '#ffc93a');
  const cv = $('#mcv'), c = cv.getContext('2d'); let round = 0, total = 0, left = g.pool || 0, t0 = performance.now(), frozen = null, raf, done = false;
  const pos = now => { const sp = 0.9 + round * 0.35, u = ((now - t0) / 1000 * sp) % 2; return u < 1 ? u : 2 - u; };
  const draw = now => {
    const p = frozen == null ? pos(now) : frozen; c.fillStyle = '#120405'; c.fillRect(0, 0, 640, 240);
    c.fillStyle = '#401013'; c.fillRect(40, 100, 560, 40); c.fillStyle = '#35e06f'; c.fillRect(40 + 560 * 0.36, 100, 560 * 0.28, 40); c.fillStyle = '#ffc93a'; c.fillRect(40 + 560 * 0.465, 100, 560 * 0.07, 40);
    c.fillStyle = '#fff'; c.fillRect(40 + 560 * p - 4, 84, 8, 72); c.font = '48px sans-serif'; c.textAlign = 'center'; c.fillText(g.icon, 40 + 560 * p, 70);
    c.font = '14px "Press Start 2P",monospace'; c.fillStyle = '#fff'; c.fillText(done ? 'FINAL' : `TRY ${Math.min(round + 1, g.rounds)} OF ${g.rounds}`, 320, 200); c.fillStyle = '#ffc93a'; c.fillText(`${total} ${g.unit}`, 320, 226);
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  const act = () => {
    if (done || frozen != null) return;
    if(round===0){stats.start(kind,'classic');if(physicsTitles[kind])myPicks().played(kind);}
    frozen = pos(performance.now()); const a = 1 - Math.abs(frozen - 0.5) * 2, pts = g.score(a, left); total += pts; if (g.pool) left -= pts; round++;
    $('#mtxt').textContent = pts ? `+${pts} ${g.unit}!` : 'MISSED!';
    setTimeout(() => { if ($('#mcv')!==cv) return; if (round >= g.rounds || (g.pool && left <= 0)) { done = true; stats.finish(kind,undefined,{classic_result:total}); $('#mgo').hidden = true; $('#magain').hidden = false; $('#mtxt').textContent = `FINAL: ${total} ${g.unit}` + (g.pool && total >= 10 ? ' — STRIKE OUT!' : ''); } else { frozen = null; t0 = performance.now(); } }, 800);
  };
  $('#mgo').onclick = act; cv.onpointerdown = act; $('#magain').onclick = () => openMini(kind, classic); $('#mvs').onclick = () => { if (needMe()) versus.pick(kind); };
  cleanup = () => cancelAnimationFrame(raf);
}

// ---------------- avatars + seeing other players ----------------
const AV = { skin: ['#f1c9a5', '#d9a273', '#b9794f', '#8a5a3c', '#5a3a26'], hc: ['#111111', '#5a3a1a', '#d2142a', '#ffd23e', '#3ea8ff', '#e8e8f0'], shirt: ['#e01226', '#111111', '#ffffff', '#3ea8ff', '#35e06f', '#ffc93a', '#b06cff', '#ff7a1a'], hair: ['LOCS', 'SHORT', 'AFRO', 'CAP', 'BALD'] };
const cleanAv = a => { a = a || {}; const n = (v, m) => Math.max(0, Math.min(m, Math.floor(Number(v) || 0))); return { skin: n(a.skin, 4), hair: n(a.hair, 4), hc: n(a.hc, 5), shirt: n(a.shirt, 7), shades: n(a.shades, 1) }; };
let myAv = cleanAv(store.get('bba-av') || { skin: 3, hair: 0, hc: 0, shirt: 0, shades: 1 });
// What the avatar is wearing: one item id per slot. Only free items or owned ones (when a closet is given) survive.
const wearItem = id => WEAR.find(w => w.id === id);
const cleanFit = (f, closet) => { const out = {}; for (const [slot] of SLOTS) { const w = wearItem((f || {})[slot]); if (w && w.slot === slot && (!closet || w.cost === 0 || closet.includes(w.id))) out[slot] = w.id; } if (!out.shirt) out.shirt = DEFAULT_FIT.shirt; if (!out.pants) out.pants = DEFAULT_FIT.pants; return out; };
var myFit = cleanFit(store.get('bba-fit') || { ...DEFAULT_FIT, shirt: WEAR[myAv.shirt]?.id || DEFAULT_FIT.shirt, ...(myAv.shades ? { eyes: 'shades' } : {}) });
// The avatar picture itself is drawn by avatar.js (cartoon art with poses). An avatar with no outfit saved gets the classic default.
function drawAvatar(x, W, H, a, name, fit, look, pose, tint) {
  const f = fit || { shirt: WEAR[a.shirt]?.id || 'tee-red', pants: 'jeans-black', shoes: 'kicks', ...(a.shades ? { eyes: 'shades' } : {}) };
  artAvatar(x, W, H, a, name, f, look, pose || 'idle', tint, AV, WEAR);
}
const findItem = id => WEAR.find(w => w.id === id) || PRIZES.find(q => q.id === id) || null;
// Creating your avatar happens in the closet now.
function openAvatar() { siteActivity.event('avatar_open'); openCloset(); }
function openAvatarOld() {
  siteActivity.event('avatar_open');
  const rows = [['skin', 'SKIN', 5], ['hair', 'HAIR', 5], ['hc', 'HAIR COLOR', 6], ['shirt', 'SHIRT', 8], ['shades', 'SHADES', 2]];
  show(`<h2>YOUR AVATAR</h2><p>This is how other players see you in the arcade.</p><div class="cols"><div class="stage" style="--c:#3ea8ff;aspect-ratio:3/4;max-width:240px"><canvas width="240" height="320" id="avc"></canvas></div>
    <div>${rows.map(([k, label]) => `<ul class="list"><li><span>${label}</span><button class="btn" data-av="${k}">CHANGE ▶</button></li></ul>`).join('')}<button class="btn go" id="avsave">SAVE AVATAR</button></div></div>`, '#3ea8ff');
  const paint = () => drawAvatar($('#avc').getContext('2d'), 240, 320, myAv, me ? me.name : ''); paint();
  pbody.onclick = e => { const b = e.target.closest('[data-av]'); if (!b) return; const [, , n] = rows.find(r => r[0] === b.dataset.av); myAv[b.dataset.av] = (myAv[b.dataset.av] + 1) % n; paint(); };
  $('#avsave').onclick = async () => { store.set('bba-av', myAv); if (auth.pid) { try { const r = await api('avatar', { av: myAv }); setMe(r.player); } catch { toast('AVATAR SAVED ON THIS DEVICE; CLOUD UNAVAILABLE'); return; } } closePanel(); toast('AVATAR SAVED'); };
  cleanup = () => { pbody.onclick = null; };
}
// Your moves: what each button does, your levels, and which special move is equipped.
function openMoves() {
  if (!moves) return;
  const lv = s => moves.level(s), have = moves.specials();
  if (have.length && !have.some(m => m.id === moves.special)) moves.setSpecial(have[0].id);
  const basics = [['👊', 'PUNCH', 'J'], ['🦵', 'KICK', 'K'], ['⤴', 'JUMP', 'SPACE'], ['🌀', 'COMBO', 'L'], ['💥', 'BLAST', 'F'], ['★', 'SPECIAL', 'Q'], ['👋', 'WAVE', '1'], ['🕺', 'DANCE', '2']];
  show(`<h2>YOUR MOVES</h2><p>Use the round buttons on screen or the keys. Other players see your avatar do every move. Hits are just for show.</p>
    <div class="cols"><div class="stage" style="--c:#31d7ff;aspect-ratio:1/1;max-width:240px"><canvas width="256" height="256" id="mvc"></canvas></div>
    <div><ul class="list movelist">${basics.map(([i, n, k]) => `<li><span>${i} ${n}<small>KEY ${k}</small></span></li>`).join('')}</ul></div></div>
    <button class="btn" id="mvcloset">MY CLOSET</button><div class="chips">${EMOTES.map((m,i)=>`<button class="btn" data-emote="${m}">${i+1} · ${m.toUpperCase()}</button>`).join('')}</div>${socialPanel()}
    <h3>YOUR LEVELS</h3><p>💪 POWER LV ${lv('power')} · ⏱️ SPEED LV ${lv('speed')} · 🔆 BLAST LV ${lv('blast')}</p>
    <h3>SPECIAL MOVE</h3>${have.length ? `<ul class="list">${have.map(m => `<li><span>${iconTag(m.id)} ${m.name}<small style="display:block;color:var(--dim);font-size:8px">${m.about}</small></span><button class="btn ${moves.special === m.id ? 'off' : 'go'}" data-eq="${m.id}" ${moves.special === m.id ? 'disabled' : ''}>${moves.special === m.id ? 'EQUIPPED' : 'EQUIP'}</button></li>`).join('')}</ul>` : '<p class="dim">You have no special move yet.</p>'}
    <button class="btn go" id="mvshop">GET MORE MOVES + UPGRADES</button> <button class="btn" id="mvbot">WALK TO OPP-BOT</button>`, '#31d7ff');
  const c=$('#mvc').getContext('2d'), seq=[...EMOTES,'walk','run','jump','punch','kick','blast'];let n=0;
  const paint=()=>{moves.preview(c,256,256,seq[Math.floor(n/24)%seq.length]+':'+n%12,moves.special);n++};
  paint();const timer=quietMotion()?null:setInterval(paint,75);
  const reply=invitation;
  pbody.onclick = e => {
    const {emote,react}=e.target.dataset;
    if(emote){closePanel();return moves.doEmote(emote)}
    if(react!=null){closePanel();return broadcastEncore({reaction:+react})}
    if(e.target.id==='invite'&&reply){
      invitation=null;
      if(reply.expires<Date.now())return toast('INVITE EXPIRED');
      return openEncore(reply.kind,reply);
    }
    const b = e.target.closest('[data-eq]'); if (b) { moves.setSpecial(b.dataset.eq); clearInterval(timer); openMoves(); } };
  $('#mvcloset').onclick = openCloset;
  $('#mvshop').onclick = () => { clearInterval(timer); openPrizes(); setTimeout(() => $('#pw-moves')?.scrollIntoView({ block: 'start' }), 60); };
  $('#mvbot').onclick = () => { clearInterval(timer); closePanel(); const b = moves.bot; P.x = b.x + 20; P.z = b.z + 215; P.yaw = Math.atan2(b.x - P.x, -(b.z - P.z)); P.pitch = 0; collide(); toast('OPP-BOT IS RIGHT IN FRONT OF YOU'); };
  cleanup = () => { clearInterval(timer); pbody.onclick = null; };
}
// Other players: positions are shared live through a Supabase Realtime channel.
const peers = new Map(), sid = Math.random().toString(36).slice(2, 10);
let live = null; // who's here, daily quests and the lobby bosses (live.js)
// Moves and animation for avatars (moves.js). Actions are shared on the same live channel as positions.
const moves = room ? createMoves({ room, P, peers, sid, closet: () => (me && me.closet) || [], skin: () => AV.skin[myAv.skin] || '#c68642', drawMine: (c, W, H, pose, tint) => drawAvatar(c, W, H, myAv, me ? me.name : '', myFit, null, pose, tint),
  blocked: () => !$('#gf').hidden || !panel.hidden || !$('#gate').hidden || !!xr || !!x2?.laser.state.on, stand: () => { standUp(); }, collide, toast, hub, event: (type, n) => { if (live) live.event(type, n); }, send: payload => { try { window.__bbaAct && window.__bbaAct(payload); } catch {} }, name: () => (me ? me.name : 'Player') }) : null;
// The expansion rooms: doors, mirrors, books, basketballs, laser tag (x2.js)
let mirrorTex=null,mirrorKey='',mirrorPose='idle',mirrorNext=0;
function mirrorAvatar(){
  const now=performance.now(), key=JSON.stringify([myAv,myFit,me?.name]);
  if(mirrorTex&&key===mirrorKey&&now<mirrorNext)return mirrorTex;
  const emote=moves?.myPose();
  const pose=quietMotion()?'idle':EMOTES.includes(emote)?emote+':'+Math.floor(now/78)%12:
    stride>0?'run:'+Math.floor(walkT*2.6)%12:now%4200<140?'blink':'breathe:'+Math.floor(now/250)%12;
  if(!mirrorTex||key!==mirrorKey||pose!==mirrorPose){
    mirrorPose=pose;mirrorKey=key;
    if(mirrorTex)mirrorTex.redraw();
    else mirrorTex=room.tex(256,256,(ctx,w,h)=>drawAvatar(ctx,w,h,myAv,me?.name||'',myFit,null,mirrorPose));
  }
  mirrorNext=now+68;
  return mirrorTex;
}
if (room) x2 = createX2({
  stats,
  sid, sb:supabase, profile:()=>({name:me?.name||'Player',av:myAv,fit:myFit}),
  onClose:fn=>{ cleanup=fn; },quiet:quietMotion,muted:()=>muted,closet:openCloset,
  started:()=>myPicks().played('lasertag'),drawPlayer:drawAvatar,
  paused:()=>!panel.hidden||!$('#gf').hidden||document.hidden, P, room, stations, peers, store, toast, show, closePanel, legacyCollide: collideOld, setGoal: g => { goal = g; }, sprite: SPRITE, hub, openGame: g => openGame(g),
  emote: m => { try { if (moves) moves.doMove(m); } catch {} },
  swordArt: svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><radialGradient id="g" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#6a2ad0"/><stop offset="1" stop-color="#0c0418"/></radialGradient></defs><rect width="400" height="400" fill="url(#g)"/><path d="M200 50l14 30v170h-28V80z" fill="#e6ecff"/><rect x="150" y="250" width="100" height="16" rx="6" fill="#ffc93a"/><rect x="190" y="266" width="20" height="56" fill="#5a3282"/><circle cx="200" cy="330" r="14" fill="#ffc93a"/><path d="M110 400l30-90 50-24 60 10 40 60 10 44z" fill="#46425a"/></svg>'),
  selfTex: mirrorAvatar });
window.__bbaMoves = moves; window.__P = P; window.__x2 = x2; window.__bbaSid = sid; window.__bbaOpen = (id, arg) => handlers[id] && handlers[id](arg);
const alerts = createAlerts({ toast, hub, call: async (action, body) => { const { data, error } = await supabase.rpc('bba_push', { p_action: action, p_body: { ...auth, ...body } }); if (error) throw new Error(error.message); return data; } });
live = createLive({ room, P, peers, moves, toast, hub, collide, show, closePanel, pbody, onClose: fn => { cleanup = fn; }, alertsHtml: () => alerts.html(), alerts: want => alerts.toggle(want), alertsOn: () => alerts.on || !alerts.can,
  call: async (action, body) => { const { data, error } = await supabase.rpc('bba_daily', { p_action: action, p_body: { ...auth, ...body } }); if (error) throw new Error(error.message); return data; },
  signedUp: () => !!(auth.pid && me && !me.local), setPlayer: ({ tokens, earned, closet }) => { if (me) { me.tokens = tokens; if (earned != null) me.earned = earned; if (Array.isArray(closet)) me.closet = closet; setMe(me); } },
  itemInfo: id => WEAR.find(w => w.id === id) || PRIZES.find(x => x.id === id) || null, itemIcon: it => it.slot ? iconTag(it.id) : it.icon || '🎁', paintIcons: root => paintIcons(root, findItem),
  equip: id => { const w = wearItem(id); if (w) { myFit[w.slot] = w.id; myFit = cleanFit(myFit, me ? me.closet : null); store.set('bba-fit', myFit); api('wear', { outfit: myFit }).then(x => x?.player && setMe(x.player)).catch(() => {}); toast(w.name.toUpperCase() + ' IS ON YOUR AVATAR'); } else if (/^move-/.test(id) && moves) { moves.setSpecial(id); toast('EQUIPPED! PRESS Q OR ★ TO USE IT'); } },
  blocked: () => !$('#gf').hidden || !panel.hidden || !$('#gate').hidden || !!xr || !!x2?.laser.state.on, inGame: () => !$('#gf').hidden,
  gameTitle: id => (GAMES.find(g => g.id === id) || {}).title, myName: () => (me ? me.name : 'You'), sendBoss: payload => { try { window.__bbaBoss && window.__bbaBoss(payload); } catch {} } });
window.__bbaLive = live;
// Voice chat (opt-in) and bar games against another player; both ride the same live channel as positions.
const voice = createVoice({ sid, peers, P, toast, hub, show, pbody, closePanel, onClose: fn => { cleanup = fn; }, send: payload => { try { window.__bbaRtc && window.__bbaRtc(payload); } catch {} } });
const versus = createVersus({ sid, peers, MINI, toast, hub, show, pbody, closePanel, voice, onClose: fn => { cleanup = fn; }, myName: () => (me ? me.name : 'Player'), solo: kind => openMini(kind), event: t => live && live.event(t, 1), darts: dartsGame, pauseLobby: on => { lobbyPaused = on; }, muted: () => muted,
  send: payload => { try { window.__bbaMini && window.__bbaMini(payload); } catch {} } });
window.__bbaVoice = voice; window.__bbaVersus = versus;
if (moves) {
  $('#mv').onclick = openMoves;
  const dancer=document.createElement('canvas');
  dancer.id='dancer';dancer.width=dancer.height=192;dancer.hidden=true;document.body.append(dancer);
  let poseFrame=0;
  setInterval(()=>{
    const m=moves.myPose();
    dancer.hidden=!EMOTES.includes(m)||!panel.hidden||!$('#gf').hidden||!!xr||document.hidden||!!x2?.laser.state.on;
    if(!dancer.hidden)moves.preview(dancer.getContext('2d'),192,192,m+':'+(quietMotion()?6:poseFrame++%12));
  },78);
  const pad = $('#moves');
  // Each button is its own touch, so you can walk, look and fight together. Holding punch, kick or blast keeps it going.
  const held = new Map(), buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch {} };
  pad.addEventListener('pointerdown', e => { const b = e.target.closest('[data-move]'); if (!b) return; e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch {} if (moves.doMove(b.dataset.move)) buzz(); b.classList.add('down'); held.set(e.pointerId, b); });
  const letGo = e => { const b = held.get(e.pointerId); if (b) { b.classList.remove('down'); held.delete(e.pointerId); } };
  pad.addEventListener('pointerup', letGo); pad.addEventListener('pointercancel', letGo); pad.addEventListener('lostpointercapture', letGo);
  setInterval(() => { for (const b of held.values()) if (/^(punch|kick|blast)$/.test(b.dataset.move) && moves.doMove(b.dataset.move)) buzz(); }, 60);
  setInterval(() => { const off = !$('#gf').hidden || !panel.hidden || !$('#gate').hidden || !!xr; if (pad.hidden !== off) pad.hidden = off; if (!off) pad.querySelectorAll('[data-move]').forEach(b => b.classList.toggle('cd', moves.cooldown(b.dataset.move) > 0.05)); }, 120);
} else if ($('#mv')) $('#mv').hidden = true;

function peerSeen(d) {
  if (!d || typeof d.id !== 'string' || d.id === sid || (peers.size >= 40 && !peers.has(d.id))) return;
  const name = String(d.n || 'Player').replace(/[^A-Za-z0-9 _-]/g, '').slice(0, 16), av = cleanAv(d.av), fit = d.fit ? cleanFit(d.fit) : null, look = { goggles: !!d.d, curvy: drunk > 0 };
  const g = typeof d.g === 'string' && /^[a-z0-9-]{2,24}$/.test(d.g) ? d.g : '', away = !!d.h && !g, tag = name + (g ? ' ▶' : away ? ' …' : ''), key = tag + JSON.stringify(av) + JSON.stringify(fit) + JSON.stringify(look);
  const x = Math.max(-5480, Math.min(4500, +d.x || 0)), z = Math.max(-4600, Math.min(2010, +d.z || 0)); // anywhere you can walk: main floor, hallway, lounge, East Wing
  let p = peers.get(d.id); if (!p) { p = { x, z }; peers.set(d.id, p); if (live) live.joined(name); }
  if(typeof d.em==='string')p.emote=EMOTES.includes(d.em)?d.em:null;
  p.name = name; p.g = g; p.away = away; p.v = !!d.v;
  if (p.key !== key && room) { if (moves) moves.freePeer(p); p.draw = (c, W, H, pose, tint) => drawAvatar(c, W, H, av, tag, fit, look, pose, tint); p.key = key; }
  p.tx = x; p.tz = z; p.sit = !!d.s; p.drunk = !!d.d; p.last = d; p.seen = performance.now();
}
window.__bbaPeer = peerSeen;
function peerSprites(dt) {
  const out = [], now = performance.now();
  for (const [id, p] of peers) {
    if (now - p.seen > 13000) { if (moves) moves.freePeer(p); peers.delete(id); continue; }
    if (x2?.laser.team) continue;
    if (!p.key && p.last) { const seen = p.seen; peerSeen(p.last); p.seen = seen; } // redraw after my own drinks change how I see people
    p.x += (p.tx - p.x) * Math.min(1, dt * 5); p.z += (p.tz - p.z) * Math.min(1, dt * 5);
    const wob = p.drunk && !p.sit ? now / 260 + id.charCodeAt(0) : 0; // a stumble: sway side to side and dip
    const pose = moves && p.draw ? moves.peerSprite(p, id, dt) : null;      // which picture: standing, walking, a move, an emote
    if (voice.talking(id) && room) { talkTex = talkTex || room.tex(64, 64, (c, W) => { c.clearRect(0, 0, W, W); c.fillStyle = '#000'; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill(); c.fillStyle = '#3dff9a'; c.beginPath(); c.arc(32, 32, 25, 0, 7); c.fill(); c.fillStyle = '#05020a'; c.fillRect(14, 25, 9, 14); c.beginPath(); c.moveTo(23, 25); c.lineTo(34, 15); c.lineTo(34, 49); c.lineTo(23, 39); c.fill(); c.strokeStyle = '#05020a'; c.lineWidth = 4; for (const r of [9, 16]) { c.beginPath(); c.arc(36, 32, r, -0.9, 0.9); c.stroke(); } }); out.push({ tex: talkTex, x: p.x, z: p.z, y: SPRITE.h + 6 + Math.sin(now / 90) * 4, w: 64, h: 64 }); }
    if (pose && pose.tex) out.push({ tex: pose.tex, x: p.x + (wob ? Math.sin(wob) * 22 : 0), z: p.z + (wob ? Math.cos(wob * 0.7) * 14 : 0), y: (p.sit ? -70 : pose.lift) - (wob ? Math.abs(Math.sin(wob)) * 10 : 0), w: SPRITE.w, h: SPRITE.h });
  }
  if (room) { // Dee, behind the bar
    if (!deeTex || deeDrunk !== drunk) { if (deeTex) room.freeTex(deeTex); deeDrunk = drunk; deeTex = room.tex(256, 256, (c, W, H) => drawAvatar(c, W, H, BARTENDER.av, BARTENDER.name, BARTENDER.fit, { curvy: drunk > 0 })); }
    out.push({ tex: deeTex, x: BARTENDER.x + Math.sin(now / 2400) * 60, z: BARTENDER.z, y: Math.sin(now / 450) * 3, w: SPRITE.w, h: SPRITE.h });
  }
  return out;
}
let deeTex = null, deeDrunk = -1, talkTex = null;
let presenceStarted=false;
async function startPresence() {
  if(presenceStarted)return;presenceStarted=true;
  try {
    const c = await sb(), ch = c.channel('bba-arcade-room', { config: { broadcast: { self: false } } });
    ch.on('broadcast',{event:'encore'},m=>receiveEncore(m.payload));
    ch.on('broadcast', { event: 'pos' }, m => peerSeen(m.payload));
    ch.on('broadcast', { event: 'act' }, m => moves && !x2?.laser.state.on && moves.onAct(m.payload));
    ch.on('broadcast', { event: 'boss' }, m => live && live.onBoss(m.payload));
    window.__bbaBoss = payload => { if (auth.pid && me) ch.send({ type: 'broadcast', event: 'boss', payload }); };
    ch.on('broadcast', { event: 'rtc' }, m => voice.onSignal(m.payload));
    ch.on('broadcast', { event: 'mini' }, m => versus.onMsg(m.payload));
    window.__bbaRtc = payload => { if (auth.pid && me) ch.send({ type: 'broadcast', event: 'rtc', payload }); };
    window.__bbaMini = payload => { if (auth.pid && me) ch.send({ type: 'broadcast', event: 'mini', payload }); };
    window.__bbaAct = payload => { if (auth.pid && me) ch.send({ type: 'broadcast', event: 'act', payload }); };
    let timer, previous = '', sentAt = 0;
    ch.subscribe(st => { sendEncore=st==='SUBSCRIBED'?payload=>ch.send({type:'broadcast',event:'encore',payload}):null;clearInterval(timer); if (st === 'SUBSCRIBED') timer = setInterval(() => {
      if (!auth.pid || !me) return;
      // Players stay visible while they are inside a game or on another tab: a slow heartbeat says where they are standing and what they are doing.
      const inGame = !$('#gf').hidden || !!x2?.laser.state.on, idle = document.hidden || inGame;
      const payload = { id:sid, n:me.name, av:myAv, fit:myFit, em: EMOTES.includes(moves?.myPose())?moves.myPose():'', d:drunk ? 1 : 0, x:Math.round(P.x), z:Math.round(P.z), s:sitting ? 1 : 0, ...(x2?.laser.state.on?{g:'lasertag'}:playingStation?{g:playingStation}:inGame ? { g: $('#gf').dataset.game || 'game' } : document.hidden ? { h: 1 } : {}), ...(voice.on ? { v: 1 } : {}) }, next = JSON.stringify(payload);
      const gap = idle ? 4000 : peers.size > 24 ? 1400 : peers.size > 12 ? 1000 : 0;   // a busy room sends positions a little less often
      if (Date.now()-sentAt < gap || (next === previous && Date.now()-sentAt < 4000)) return;
      previous = next; sentAt = Date.now(); ch.send({ type:'broadcast', event:'pos', payload });
    }, 700); });
    addEventListener('pagehide', () => { clearInterval(timer); c.removeChannel(ch); }, { once:true });
  } catch {}
}

function openSoon(g) {
  show(`<span class="tag" style="--c:${g.color}">COMING SOON</span><h2>${g.title}</h2><div class="stage" style="--c:${g.color};aspect-ratio:1/1;max-width:340px">${cover(g)}</div>
    <p>This game is on the way.${g.song ? ` Soundtrack: <b style="color:var(--gold)">${g.song}</b>.` : ''}</p>${g.song && !g.file ? '<p class="dim">The song will play here once it is added.</p>' : g.file ? '<p class="dim">Playing now while you stand at this cabinet.</p>' : ''}`, g.color);
}
const ytId = u => ((u || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1];
function openVault() {
  show(`<h2>BIG BANG VAULT</h2><p>Big Bang videos. Pick one to watch.</p><div class="stage" id="vstage" style="--c:#3ea8ff" hidden></div>
    <ul class="list">${VAULT.map((v, i) => `<li><span>${v.title}</span><button class="btn go" data-vid="${i}">▶ WATCH</button></li>`).join('')}</ul>`, '#3ea8ff');
  pbody.onclick = e => {
    const b = e.target.closest('[data-vid]'); if (!b) return;
    const v = VAULT[b.dataset.vid], id = ytId(v.link), st = $('#vstage');
    if (id) { stopJuke(); st.hidden = false; st.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1" allow="autoplay; fullscreen" allowfullscreen></iframe>`; pauseBgm(true); panel.firstElementChild.scrollTop = 0; }
    else window.open(v.link || 'https://www.youtube.com/results?search_query=' + encodeURIComponent(v.title), '_blank', 'noopener');
  };
  cleanup = () => { pbody.onclick = null; pauseBgm(false); };
}
// Player Passport: optional account features live inside the arcade, not the gate.
const sb = async () => supabase;
let availableProviders = [], accountSession = null, accountOwner = false, restoring = false;
const cloudSlots = new Map();
let accountNote = '';
function clearDeviceSaves(){for(const service of Object.values(GAME_SERVICES)){if(service.save)localStorage.removeItem(service.save.key);}for(const game of Object.keys(GAME_SERVICES))localStorage.removeItem('bba-save-backup-'+game);localStorage.removeItem('bba-blankman-local-backup');}
const providersReady = enabledProviders().then(p => { availableProviders = p; });
function saveAccountSetup() {
  if (!$('#account-adult')?.checked) { $('#account-adult')?.focus(); throw new Error('Confirm you are 18 or older to sign in.'); }
  const setup = { adult:true, name: me?.name || store.get('bba-guest-name') || 'Player', claim_guest: !!$('#claim-guest')?.checked };
  sessionStorage.setItem('bba-account-setup', JSON.stringify(setup));
  return setup;
}
async function socialSignIn(provider) {
  try {
    if (!availableProviders.some(([id]) => id === provider)) throw new Error('This connection is not available yet');
    saveAccountSetup();
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + '/?account=return' } });
    if (error) throw error;
  } catch (err) { toast(err.message); }
}
async function restoreAccount() {
  if (restoring) return; restoring = true;
  try {
    const { data } = await supabase.auth.getSession(); accountSession = data.session;
    if (accountSession) {
      let setup = {}; try { setup = JSON.parse(sessionStorage.getItem('bba-account-setup') || '{}'); } catch {}
      try {
        const r = await playerCall('account', { ...auth, ...setup });
        if (auth.key && r.pid !== auth.pid) store.set('bba-previous-guest', auth);
        auth = { pid:r.pid }; store.set('bba-auth', auth); accountOwner = !!r.owner; setMe(r.player);
        sessionStorage.removeItem('bba-account-setup'); gname.hidden = true; earn('daily'); accountBonus();
        if (new URLSearchParams(location.search).has('account')) { history.replaceState(null,'',location.pathname); toast('PLAYER PASSPORT CONNECTED'); }
      } catch (err) { accountNote = err.message; if (!me) await restoreGuest(); }
    } else await restoreGuest();
  } finally { restoring = false; }
}
// One-time free tokens for having an account. The database decides; this only asks once per player on this device.
async function accountBonus() {
  if (!me?.linked || !auth.pid || store.get('bba-acct-bonus') === auth.pid) return;
  try {
    const { data, error } = await supabase.rpc('bba_account_bonus'); if (error) return;
    store.set('bba-acct-bonus', auth.pid); if (data?.player) setMe(data.player);
    if (data?.gained) setTimeout(() => toast(`FREE ACCOUNT BONUS: +${data.gained} TOKENS`), 1800);
  } catch {}
}
// Guests get a pop-up about making a free account: once they have had a moment to look around, and again a few days later.
function accountNudge(force) {
  if(x2?.laser.state.on)return false;
  if (me?.linked || accountSession) return true;
  if (!force && Date.now() - (+store.get('bba-acct-nudge') || 0) < 3 * 864e5) return true;
  const boss = $('#bossbar');
  if (Date.now() < deferPromptUntil || !panel.hidden || !$('#gf').hidden || !$('#gate').hidden || xr || goal || movePt || lookPt || (boss && !boss.hidden) || (moves && moves.myPose())) return false;      // busy (walking, fighting, in a game): try again shortly
  store.set('bba-acct-nudge', Date.now()); hub('account_nudge');
  show(`<span class="tag">FREE · TAKES ABOUT A MINUTE</span><h2>KEEP WHAT YOU WIN</h2>
    <p>You are playing as a guest${me ? ', <b>' + escapeHtml(me.name) + '</b>' : ''}. Guest progress lives only in this browser. A free Big Bang Arcade account keeps it for good.</p>
    <ul class="perks">
      <li><i>🪙</i><span><b>+${REWARDS.account} FREE TOKENS</b>the first time you sign in</span></li>
      <li><i>💾</i><span><b>SAVES THAT FOLLOW YOU</b>tokens, prizes, avatar and game saves on any phone, tablet or computer</span></li>
      <li><i>🏆</i><span><b>YOUR NAME STAYS YOURS</b>levels, streaks, boss loot and leaderboard spots are never lost</span></li>
    </ul>
    <p><button class="btn go" id="nudge-yes">CREATE MY FREE ACCOUNT</button><button class="btn" id="nudge-no">KEEP PLAYING AS A GUEST</button></p>
    <p class="dim">Accounts are for players 18 and older right now. Everyone can keep playing as a guest.${auth.key ? ' To bring your guest tokens with you, tick “Connect this browser’s existing tokens” on the next screen.' : ''}</p>`, '#ffc93a');
  $('#nudge-yes').onclick = () => { hub('account_nudge_yes'); openProfile(); }; $('#nudge-no').onclick = closePanel;
  return true;
}
window.__bbaNudge = accountNudge;
function nudgeSoon(ms = 20000) { setTimeout(function tick() { if (!accountNudge()) setTimeout(tick, 4000); }, ms); }
async function restoreGuest() {
  accountOwner = false;
  if (auth.pid && auth.key) {
    try { const response = await fetch('/api/arcade?a=me',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(auth)}); const r=await response.json(); if(!response.ok)throw new Error(r.error); setMe(r.player); gname.hidden = true; if(!accountSession)earn('daily'); return; } catch {}
  }
  auth = {}; store.set('bba-auth', auth);
  const name = store.get('bba-guest-name'); if (name) { await join(name); gname.value = name; }
  gname.hidden = false;
}
supabase.auth.onAuthStateChange((event) => {
  // Auth callbacks run under a client lock: defer further Auth calls.
  if (event === 'SIGNED_IN') { hub('signin'); setTimeout(() => restoreAccount(),0); }
  if (event === 'SIGNED_OUT') {
    activity.enabled(false); siteActivity.enabled(false); cloudSlots.clear(); accountSession=null; accountOwner=false;
    // Also clear this tab when another tab signs out or its session is revoked.
    if (me?.linked) {
      if (!$('#gf').hidden) $('#exitGame').click();
      clearDeviceSaves();
      for (const key of ['bba-auth','bba-av','bba-guest-name']) localStorage.removeItem(key);
      auth={};myAv=cleanAv({});setMe(null);gname.hidden=false;gname.value='';closePanel();
    }
  }
});
async function signOutPlayer() {
  await activity.stop(); await siteActivity.flush(); siteActivity.enabled(false); cloudSlots.clear();
  const { error } = await supabase.auth.signOut({scope:'local'});
  if (error) return toast('SIGN OUT FAILED. PLEASE TRY AGAIN.');
  clearDeviceSaves();
      for (const key of ['bba-auth','bba-av','bba-guest-name']) localStorage.removeItem(key);
  auth = {}; accountSession = null; accountOwner = false; me = null; myAv = cleanAv({});
  const gf = $('#gf'); if (!gf.hidden) $('#exitGame').click();
  gname.hidden = false; gname.value = ''; setMe(null); openProfile(); toast('SIGNED OUT ON THIS DEVICE');
}
function openProfile(tab) {
  siteActivity.event('profile_view');
  const linked = !!me?.linked;
  if (linked) {
    show(`<span class="tag">BIG BANG ARCADE ACCOUNT</span><h2>${escapeHtml(me.name)}</h2>
      <p>One player across the arcade.</p>
          ${playLog.total >= 60 ? `<p>⏱ ${hm(playLog.total)} played on this device · ${hm(playLog.day === new Date().toDateString() ? playLog.today : 0)} today${(t => t ? ` · most in ${escapeHtml(t[0] === 'arcade' ? 'the lobby' : (GAMES.find(g => g.id === t[0]) || {}).title || t[0])}` : '')(Object.entries(playLog.games).sort((a, b) => b[1] - a[1])[0])}</p>` : ''}
    ${me ? `<p>🪙 ${me.tokens} tokens · ${me.earned} earned · ${me.closet.length} prizes</p><button class="btn" id="pav">EDIT AVATAR</button><button class="btn" data-go="closet">MY CLOSET</button>` : ''}

      <button class="btn go" id="my-arcade">MY GAMES + SAVES</button><button class="btn" id="my-boards">ALL LEADERBOARDS</button>
      <button class="btn" id="lobby-panel">INVITE LOBBIES</button>
      <h3>YOUR PRIVACY</h3><p>Optionally share visits, arcade features used, games played, level progress and approximate active play time to help improve the arcade. No recordings, chat text, or advertising tracking.</p>
      <label class="passport-check"><input type="checkbox" id="activity-optin" ${me.analytics ? 'checked' : ''}> Share gameplay activity (optional)</label>
      <p class="dim">Activity is kept for up to 90 days. Turning this off also deletes your activity history. Cloud saves and scores stay separate.</p>
      <button class="btn" id="save-preferences">SAVE PRIVACY CHOICE</button><button class="btn" id="export-player">DOWNLOAD MY ARCADE DATA</button>
      ${accountOwner ? '<button class="btn go" id="owner-stats">OWNER DASHBOARD</button>' : ''}<button class="btn" id="signout-player">SIGN OUT</button>
      <p class="dim"><a href="/privacy.html" target="_blank" rel="noopener">Privacy &amp; data</a></p>`, '#ffc93a');
  } else {
    show(`<section id="passport" aria-label="Big Bang Arcade">
      <div class="pass-art" role="img" aria-label="Big Bang Arcade"></div>
      <div class="pass-card">
        <h2>${me ? 'Hi, '+escapeHtml(me.name)+'!' : 'Welcome, player!'}</h2>
        <div class="pass-tabs"><button aria-controls="guestPane">Guest</button><button aria-controls="signPane">Sign in</button></div>
        <div id="guestPane">
              ${playLog.total >= 60 ? `<p>⏱ ${hm(playLog.total)} played on this device · ${hm(playLog.day === new Date().toDateString() ? playLog.today : 0)} today${(t => t ? ` · most in ${escapeHtml(t[0] === 'arcade' ? 'the lobby' : (GAMES.find(g => g.id === t[0]) || {}).title || t[0])}` : '')(Object.entries(playLog.games).sort((a, b) => b[1] - a[1])[0])}</p>` : ''}
    ${me ? `<p>🪙 ${me.tokens} tokens · ${me.earned} earned · ${me.closet.length} prizes</p><button class="btn" id="pav">EDIT AVATAR</button><button class="btn" data-go="closet">MY CLOSET</button>` : ''}

          <form id="pform">
            ${me ? '' : '<label for="nickname">Nickname</label><div class="pass-input"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="5"/><path d="M3 22v-2a9 7 0 0 1 18 0v2z"/></svg><input id="nickname" minlength="2" maxlength="16" placeholder="Nickname (optional)" autocomplete="off" spellcheck="false"></div>'}
            <button class="pass-go">${me ? 'Continue playing' : 'Play as guest'}</button>
          </form>
          <p>Use a nickname to earn tokens and rank.</p>
          <div class="pass-links"><button id="my-arcade"><i></i>Games &amp; Saves</button><button id="my-boards"><i></i>Leaderboards</button></div>
          <button class="pass-reward"><i></i><span><b>+${REWARDS.account} tokens</b>First sign-in</span></button>
        </div>
        <div id="signPane" hidden>
          <strong>Save your progress across devices</strong>
          <p>Get ${REWARDS.account} tokens on your first sign-in.</p>
          <label class="pass-check"><input type="checkbox" id="account-adult"> I’m 18 or older</label>
          ${auth.key ? '<label class="pass-check"><input type="checkbox" id="claim-guest"> Connect this guest’s tokens and scores to my account</label>' : ''}
          <div id="passProviders"></div>
                ${accountSession ? '<button class="btn go" id="finish-account">FINISH ACCOUNT SETUP</button><button class="btn" id="signout-player">SIGN OUT</button>' : '<details><summary>Sign in with email</summary><form id="account-login" class="passport-login"><label>Email<input type="email" name="email" autocomplete="username" required></label><label>Password<input type="password" name="password" autocomplete="current-password" required></label><button class="btn">SIGN IN</button></form></details>'}
        </div>
        <a class="pass-privacy" href="/privacy.html" target="_blank" rel="noopener">Privacy &amp; data</a>
      </div>
    </section>`);
    const guest=$('#guestPane'), sign=$('#signPane'), tabs=[...pbody.querySelectorAll('.pass-tabs button')];
    function chooseSignIn(on){
      guest.hidden=on; sign.hidden=!on;
      tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(on))));
    }
    tabs[0].onclick=()=>chooseSignIn(false);
    tabs[1].onclick=()=>chooseSignIn(true);
    $('.pass-reward').onclick=()=>{chooseSignIn(true); tabs[1].focus();};
    chooseSignIn(tab==='signin' || !!accountSession);
    const providers=$('#passProviders');
    providersReady.then(()=>{
      if(!providers.isConnected)return;
      for(const [id,label] of availableProviders){
        const btn=document.createElement('button');
        btn.dataset.social=id;btn.textContent='Continue with '+label;
        providers.append(btn);
      }
    });
    const form=$('#pform');
    form.onsubmit=async e=>{
      e.preventDefault();
      const btn=form.querySelector('button');
      if(btn.disabled)return;
      btn.disabled=true;
      try {
        const name=form.querySelector('input')?.value.trim();
        if(!me && name)await join(name);
        if(!form.isConnected)return;
        closePanel();
        if(!gate.hidden)await enter();
      } catch(err){ toast(err.message); } finally {btn.disabled=false;}
    };
  }
  pbody.onclick = e => { const g=e.target.closest('[data-go]'), s=e.target.closest('[data-social]'); if (g) goTo(g.dataset.go); if (s) socialSignIn(s.dataset.social); };
  cleanup = () => { pbody.onclick = null; };
  if ($('#pav')) $('#pav').onclick = openAvatar;
  if ($('#account-login')) $('#account-login').onsubmit = async e => {
    e.preventDefault(); const f = e.currentTarget, button=f.querySelector('button');
    try { saveAccountSetup(); button.disabled=true;
      const { error } = await supabase.auth.signInWithPassword({ email:f.email.value, password:f.password.value });
      f.password.value=''; if (error) throw error; await restoreAccount(); openProfile();
    } catch (err) { toast(err.message); } finally { button.disabled=false; }
  };
  if ($('#finish-account')) $('#finish-account').onclick = async () => { try { saveAccountSetup(); await restoreAccount(); openProfile(); } catch(err) { toast(err.message); } };
  if ($('#signout-player')) $('#signout-player').onclick = signOutPlayer;
  if ($('#save-preferences')) $('#save-preferences').onclick = async () => { try { const r=await playerCall('preferences',{analytics:$('#activity-optin').checked}); setMe(r.player); toast('PRIVACY CHOICE SAVED'); } catch(err) { toast(err.message); } };
  $('#my-arcade').onclick = openMyArcade;
  $('#my-boards').onclick = ()=>openBoard('all');
  if ($('#lobby-panel')) $('#lobby-panel').onclick = () => openLobby();
  if ($('#owner-stats')) $('#owner-stats').onclick = openDashboard;
  if ($('#export-player')) $('#export-player').onclick = async () => {
    try { const data=await playerCall('export'); try { const t=await supabase.rpc('bba_playtime',{p_action:'get',p_body:{}}); if(t.data) data.play_time=t.data; } catch {} const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      const a=document.createElement('a'); a.href=url; a.download='big-bang-arcade-my-data.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch(err) { toast(err.message); }
  };
}
function openMyArcade() {
  siteActivity.event('library_view');
  show('<div id="shelf"></div>', '#ffc93a');
  const owner=auth.pid, version=panelVersion;
  const shelf=gameShelf($('#shelf'),{
    catalog, picks:myPicks(), linked:!!me?.linked, escapeHtml, closePanel,
    saveStatus(id){
      const save=saveFor(id);
      return {supported:!!save, local:!!save?.clean(store.get(save.key))};
    },
    play(id){
      if(catalog.some(item=>item.id===id)) stats.report(id,'shelf_pick');
      if(id==='lasertag')return goTo(id);
      if(physicsTitles[id])return openMini(id);
      if(TITLES[id])return openEncore(id);
      openGame(cabinets.get(id));
    },
    board:openBoard, save:id=>me?.linked?openCloudSave(id):openProfile(),
    account:openProfile, invites:()=>openLobby(), map:openMap, toast
  });
  cleanup=shelf.destroy;
  if(me?.linked)playerCall('library').then(({games})=>{
    if(version===panelVersion && owner===auth.pid)shelf.update(games);
  }).catch(()=>{
    if(version===panelVersion && owner===auth.pid)shelf.update(null);
  });
}
function cloudSlot(game){
  let slot=cloudSlots.get(game);
  if(!slot || slot.player!==auth.pid){slot={player:auth.pid,ready:false,busy:false,pending:null,revision:0,note:''};cloudSlots.set(game,slot);}
  return slot;
}
function cloudEnabled(game){return store.get('bba-cloud-'+auth.pid+'-'+game) || (game==='blankman' && store.get('bba-cloud-'+auth.pid));}
async function prepareCloudSave(game) {
  const service=saveFor(game),slot=cloudSlot(game);slot.ready=false;
  if(!service || !me?.linked || !cloudEnabled(game))return;
  const owner=auth.pid,{save}=await playerCall('save_get',{game});
  if(owner!==auth.pid || cloudSlots.get(game)!==slot)return;
  slot.revision=save?.revision||0;
  const local=service.clean(store.get(service.key));
  slot.ready=!save || JSON.stringify(service.clean(save.data))===JSON.stringify(local);
  slot.note=slot.ready?'Cloud saving is ready.':'A different cloud save is waiting. Choose which progress to use.';
}
async function queueCloudSave(game,data) {
  const service=saveFor(game),slot=cloudSlot(game);
  if(!service || !me?.linked || !slot.ready)return;
  const save=service.clean(data);if(!save)return;
  slot.pending=save;if(slot.busy)return;slot.busy=true;
  try{
    while(slot.pending && slot.ready && slot.player===auth.pid && cloudSlots.get(game)===slot){
      const next=slot.pending;slot.pending=null;
      const r=await playerCall('save_put',{game,revision:slot.revision,data:next});
      if(slot.player!==auth.pid || cloudSlots.get(game)!==slot)break;
      slot.revision=r.save.revision;slot.note='Progress saved to your Big Bang Arcade account.';
    }
  }catch(err){slot.ready=false;slot.note=err.message;toast('LOCAL PROGRESS IS SAFE. CHECK MY ARCADE FOR CLOUD SAVES.');}
  finally{slot.busy=false;}
}
async function openCloudSave(game) {
  const g=GAMES.find(g=>g.id===game),service=saveFor(game);if(!g || !service)return openMyArcade();
  show(`<h2>${escapeHtml(g.title)}</h2><p>Checking your save slot…</p>`);const version=panelVersion;
  try{
    const owner=auth.pid,{save}=await playerCall('save_get',{game});if(owner!==auth.pid || version!==panelVersion)return;
    const slot=cloudSlot(game),local=service.clean(store.get(service.key)),cloud=service.clean(save?.data);
    show(`<span class="tag">MY ARCADE · CLOUD SAVE</span><h2>${escapeHtml(g.title)}</h2><p>Your save is separate from leaderboard scores.</p>
      <ul class="list"><li><span>THIS DEVICE</span><b>${local?service.label(local):'NO SAVE YET'}</b></li><li><span>CLOUD</span><b>${cloud?service.label(cloud):'EMPTY SLOT'}</b></li></ul>
      <p class="dim">${escapeHtml(slot.note)} Saving uses this device’s progress. Restoring reloads the game.</p>
      ${local?'<button class="btn go" id="cloud-upload">USE THIS DEVICE + ENABLE CLOUD SAVING</button>':''}
      ${cloud?'<button class="btn" id="cloud-restore">RESTORE CLOUD SAVE TO THIS DEVICE</button>':''}
      <button class="btn" id="cloud-off">KEEP SAVES ON THIS DEVICE ONLY</button><button class="btn" id="library-back">BACK TO MY ARCADE</button>`);
    $('#library-back').onclick=openMyArcade;
    $('#cloud-off').onclick=()=>{store.set('bba-cloud-'+auth.pid+'-'+game,false);if(game==='blankman')store.set('bba-cloud-'+auth.pid,false);slot.ready=false;toast('AUTOMATIC CLOUD SAVING OFF');};
    if($('#cloud-upload'))$('#cloud-upload').onclick=async()=>{try{
      if(slot.busy)return toast('A SAVE IS STILL FINISHING');
      if(cloud && !confirm('Replace the cloud save with progress from this device?'))return;
      const r=await playerCall('save_put',{game,revision:save?.revision||0,data:local});
      if(owner!==auth.pid)return;
      slot.revision=r.save.revision;slot.ready=true;store.set('bba-cloud-'+auth.pid+'-'+game,true);toast('CLOUD SAVE CONNECTED');openMyArcade();
    }catch(err){toast(err.message);}};
    if($('#cloud-restore'))$('#cloud-restore').onclick=()=>{
      if(!confirm(`Restore ${g.title} from the cloud? Current local progress will be backed up.`))return;
      if(owner!==auth.pid)return;
      if(local)store.set('bba-save-backup-'+game,local);
      store.set(service.key,cloud);slot.revision=save.revision;slot.ready=true;store.set('bba-cloud-'+auth.pid+'-'+game,true);
      const frame=$('#gf iframe');if(!$('#gf').hidden && $('#gf').dataset.game===game)frame.src=frame.src;
      toast('CLOUD PROGRESS RESTORED');openMyArcade();
    };
  }catch(err){toast(err.message);if(version===panelVersion)openMyArcade();}
}
async function openLobby(code=store.get('bba-lobby') || '') {
  siteActivity.event('lobby_open');
  show(`<h2>BRING YOUR CREW</h2><p>Private, eight-player gathering rooms. Pick the same game and compare scores. The games still run individually.</p>
    <label class="passport-login">CHOOSE A GAME<select id="lobby-game">${GAMES.map(g=>`<option value="${g.id}">${escapeHtml(g.title)}</option>`).join('')}</select></label>
    <button class="btn go" id="lobby-create">CREATE PRIVATE LOBBY</button>
    <form class="cf" id="lobby-join"><input placeholder="12-CHARACTER INVITE CODE" aria-label="Lobby invite code" maxlength="12" value="${escapeHtml(code)}"><button class="btn">JOIN</button></form>
    <div id="lobby-state"></div><button class="btn" id="passport-back">BACK TO MY PLAYER</button>`);
  let poll, current='', active=true; cleanup=()=>{active=false;clearInterval(poll);};
  $('#passport-back').onclick=openProfile;
  const render = r => {
    const box=$('#lobby-state'); if(!active || !box)return;
    current=r.code;store.set('bba-lobby',r.code);
    box.innerHTML=`<h3>INVITE CODE: ${escapeHtml(r.code)}</h3><p>Expires after 24 hours. Share this code only with your friends.</p><ul class="list">${r.members.map(m=>`<li>${escapeHtml(m.name)}${m.host?' · HOST':''}</li>`).join('')}</ul><button class="btn go" id="lobby-play">OPEN ${escapeHtml(GAMES.find(g=>g.id===r.game)?.title || r.game)}</button><button class="btn" id="lobby-leave">LEAVE LOBBY</button>`;
    $('#lobby-play').onclick=()=>openGame(GAMES.find(g=>g.id===r.game));
    $('#lobby-leave').onclick=async()=>{try{await playerCall('lobby_leave',{code:current});store.set('bba-lobby','');openLobby('');}catch(err){toast(err.message);}};
  };
  const begin = async (action, body) => { try { const r=await playerCall(action,body);if(!active)return;render(r);clearInterval(poll);poll=setInterval(async()=>{if(document.hidden)return;try{render(await playerCall('lobby_get',{code:current}));}catch{clearInterval(poll);const box=$('#lobby-state');if(box)box.textContent='This lobby has closed.';}},15000); } catch(err){toast(err.message);} };
  $('#lobby-create').onclick=()=>begin('lobby_create',{game:$('#lobby-game').value});
  $('#lobby-join').onsubmit=e=>{e.preventDefault();begin('lobby_join',{code:e.currentTarget.querySelector('input').value.trim().toUpperCase()});};
}
async function openDashboard() {
  show('<h2>ARCADE PULSE</h2><p>Loading owner statistics…</p>');
  const version=panelVersion;
  try { const d=await playerCall('site_dashboard');if(version!==panelVersion)return;
    show(`<span class="tag">OWNER ONLY · LAST 30 DAYS</span><h2>ARCADE PULSE</h2><div class="passport-metrics"><p><b>${d.players}</b>Player profiles</p><p><b>${d.linked}</b>Linked accounts</p><p><b>${d.opted_in}</b>Sharing activity</p><p><b>${d.saves}</b>Cloud saves</p></div>
      <h3>THE WHOLE WEBSITE</h3><p>${d.site?.visits||0} shared visits · ${d.site?.players||0} participating players</p>
      <ul class="list">${(d.site?.actions||[]).map(a=>`<li><span>${escapeHtml(a.kind.replaceAll('_',' '))}</span><b>${a.total}</b></li>`).join('') || '<li>Website activity appears after players opt in.</li>'}</ul>
      <h3>EVERY GAME</h3><ul class="list">${GAMES.map(game=>{const g=d.games.find(r=>r.game===game.id)||{launches:0,players:0,active_seconds:0};return `<li><span>${escapeHtml(game.title)}<small class="dim" style="display:block">${GAME_SERVICES[game.id]?.progress?'PROGRESS CONNECTED':'CABINET + SCORE MESSAGES; DETAILED PROGRESS PENDING'}</small></span><span>${g.launches} launches · ${g.players} players · ${Math.round(g.active_seconds/60)} active minutes</span></li>`;}).join('')}</ul>
      <h3>LEVELS + MOMENTS</h3><ul class="list">${d.events.map(e=>`<li><span>${escapeHtml(e.game)} · ${escapeHtml(e.kind.replaceAll('_',' '))}${e.stage == null ? '' : ' · stage '+(e.stage+1)}</span><b>${e.total}</b></li>`).join('') || '<li>No shared gameplay events yet.</li>'}</ul>
      <p class="dim">These figures cover opted-in adult accounts only. Active time is an estimate from visible gameplay and recent input. Browser-reported events and scores are not verified for competitive prizes.</p><button class="btn" id="passport-back">BACK TO MY PLAYER</button>`, '#35e06f');
    $('#passport-back').onclick=openProfile;
  } catch(err){toast(err.message);openProfile();}
}
$('#map').onclick = openMap; $('#who').onclick = openProfile; $('#tok').onclick = () => goTo('prizes');

// ---------------- arcade music ----------------
const bgm = new Audio(BGM); bgm.loop = true; bgm.volume = 0.45;
let muted = !!store.get('bba-mute'), held = false, started = false;
// The video wall: a YouTube player that sits behind the 3D canvas and shows through the screen on the wall.
// It starts (with sound) on the ENTER click, because browsers only allow sound after a tap or click.
// Phones often refuse to start a YouTube video with sound. So the song itself is also started (silently) on
// that same tap; if the video has not begun playing a few seconds later, the song is turned up and the
// video carries on as a silent picture.
let wall = null, wallMode = 'pending', wallPlaying = false;
const wsong = new Audio(); wsong.loop = true; wsong.preload = 'none';
const wallSrc = mute => `https://www.youtube.com/embed/${wallId}?autoplay=1&loop=1&playlist=${wallId}&controls=0&disablekb=1&playsinline=1&rel=0&enablejsapi=1${mute ? '&mute=1' : ''}&origin=${encodeURIComponent(location.origin)}`;
const wallCmd = (func, args = []) => { try { wall?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*'); } catch {} };
addEventListener('message', e => { // the YouTube player reports whether it is really playing
  if (!wall || e.source !== wall.contentWindow || typeof e.data !== 'string') return;
  try { const st = JSON.parse(e.data)?.info?.playerState; if (typeof st === 'number' && wallMode !== 'song') { wallPlaying = st === 1; if (wallPlaying && wallMode === 'pending') { wallMode = 'video'; wsong.pause(); applyVol(); } } } catch {}
});
function startWall() {
  if (!wallId || wall || !room) return;
  wall = document.createElement('iframe'); wall.id = 'wallvid'; wall.allow = 'autoplay; encrypted-media'; wall.tabIndex = -1; wall.setAttribute('aria-hidden', 'true');
  wall.src = wallSrc(muted);
  wall.addEventListener('load', () => { for (const t of [0, 800, 2000]) setTimeout(() => { try { wall.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch {} applyVol(); }, t); });
  document.body.insertBefore(wall, view);
  wsong.src = WALL_SONG || BGM; wsong.muted = true; wsong.play().catch(() => {});        // unlocked by this tap, silent for now
  setTimeout(() => { if (wallMode !== 'pending') return;                                 // the video never started: play the song
    wallMode = 'song'; try { wsong.currentTime = 0; } catch {} wall.src = wallSrc(true); applyVol(); }, 6000);
}
function placeWall() { // stretch the player onto the wall screen's four corners
  if (!wall) return;
  const q = xr ? null : room.videoQuad();
  if (!q) { wall.style.visibility = 'hidden'; return; }
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, W = 640, H = 360;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  wall.style.visibility = 'visible';
  wall.style.transform = `matrix3d(${(x1 - x0 + g * x1) / W},${(y1 - y0 + g * y1) / W},0,${g / W},${(x3 - x0 + h * x3) / H},${(y3 - y0 + h * y3) / H},0,${h / H},0,0,1,0,${x0},${y0},0,1)`;
}
const applyVol = () => {
  cues.setEnabled(effects && !muted && !held && !document.hidden);
  $('#snd').classList.toggle('off', muted); if (!started) return;
  if (wall) {
    const quiet = muted || held || document.hidden; bgm.pause();
    wallCmd(held || document.hidden ? 'pauseVideo' : 'playVideo');
    if (wallMode === 'song') { wallCmd('mute'); wsong.muted = false; if (quiet) wsong.pause(); else wsong.play().catch(() => {}); }
    else wallCmd(quiet ? 'mute' : 'unMute');
    return;
  }
  if (muted || held || document.hidden) bgm.pause(); else bgm.play().catch(() => {});
};
function startBgm() { started = true; cues.unlock(); startWall(); applyVol(); }
function pauseBgm(on) { held = on || jukeOn || !gameShell.hidden; if (!on) $('#song').pause(); applyVol(); }
function toggleMute() { muted = !muted; store.set('bba-mute', muted); started = true; applyVol(); if (!muted) cues.unlock(); }
$('#snd').onclick = toggleMute; applyVol();
document.addEventListener('visibilitychange', applyVol);
// coming-soon cabinets play their song when you walk up
const prox = new Audio(); prox.loop = true; let proxId = null;
setInterval(() => {
  // the cabinet you are standing in front of
  const hit = started && !muted && !document.hidden && !jukeOn && panel.hidden && !goal && $('#gf').hidden && near ? [...SOON, ...GAMES].find(g => g.file && g.id === near.id) || null : null;
  const id = hit ? hit.id : null; if (id === proxId) return; proxId = id;
  if (hit) { prox.src = hit.file; prox.play().catch(() => {}); pauseBgm(true); toast('NOW PLAYING: ' + hit.song.toUpperCase()); } else { prox.pause(); pauseBgm(false); }
}, 500);

// ---------------- entrance ----------------
const gate = $('#gate'), gname = $('#gname');
const enter = async () => {
  startBgm();
  const name = gname.value.trim();
  // A shared cabinet link walks to the preview. PLAY still requires a separate press.
  const cabinet = cabinets.get(new URLSearchParams(location.search).get('cabinet'));
  gate.hidden = true;
  if (!auth.pid && name) { try { await join(name); toast('WELCOME, ' + me.name.toUpperCase()); if (!cabinet && !store.get('bba-av')) openAvatar(); } catch (err) { toast(err.message.toUpperCase()); } }
  startPresence(); nudgeSoon();
  if (cabinet && panel.hidden) goTo(cabinet.id, 'direct');
};
$('#genter').onclick = enter; gname.addEventListener('keydown', e => { if (e.key === 'Enter') enter(); });
setMe(null);
payReturn();
restoreAccount();
import('./arcade-home.js?v=passport1').then(({mountHome})=>mountHome({
  games:GAMES, openGame, openProfile, enter, toggleMute, muted:()=>muted,
  player:()=>auth.pid ? me : null, join, toast
})).catch(err=>{gate.classList.add('classic');console.warn('Using classic entrance',err)});

if ($('#featured')) $('#featured').onclick = openMyArcade;
// Coarse foreground samples only. Never transmit coordinates or a movement path.
let floorTime=performance.now(),lastZone='';
function sampleFloor(flush=false){
  const now=performance.now(), elapsed=(now-floorTime)/1000;floorTime=now;
  const active=room&&gate.hidden&&panel.hidden&&gameShell.hidden&&!document.hidden&&document.hasFocus()&&Date.now()-playUsed<120000;
  const zone=active?(x2?.roomOf(P)|| (inArena(P)?'arena':inClub(P)?'club':P.x>HW?'wing':P.z< -HD?'hall':P.z>ZF?'lounge':'main')):'';
  if(lastZone&&elapsed>0&&elapsed<5)floorTotals[lastZone]=(floorTotals[lastZone]||0)+elapsed;
  lastZone=zone;
  if(flush)for(const id of Object.keys(floorTotals)){
    const seconds=Math.floor(floorTotals[id]);
    if(seconds>0){hub('floor:'+id,seconds);floorTotals[id]-=seconds;}
  }
}
const floorTotals=Object.create(null);
setInterval(()=>sampleFloor(),2000);
setInterval(()=>sampleFloor(true),60000);
document.addEventListener('visibilitychange',()=>sampleFloor(true));
addEventListener('pagehide',()=>sampleFloor(true));
