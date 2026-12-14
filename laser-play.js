import {
  teams,
  targets,
  pads,
  createMatch,
  advanceMatch,
  tag,
  wallDistance,
  viewRay,
  winScore,
  seconds,
  distance,
  bounds,
  barriers,
  spawns,
  visible,
} from './laser-arena.js?v=crew-2';
import { connectTeam, cleanCode, validCode, codeFor } from './laser-room.js?v=crew-2';

const $ = (s) => document.querySelector(s);
const pad2 = (n) => String(n).padStart(2, '0');
const clock = (t) => Math.floor(Math.ceil(t) / 60) + ':' + pad2(Math.ceil(t) % 60);
function set(el, label) {
  if (el.textContent !== label) el.textContent = label;
}
const who = (list, id) => list.find((p) => p.id === id);
const desk = { x: -1700, z: -2820, yaw: Math.PI, pitch: -0.05 };
const trimName = (s) =>
  String(s || 'Player')
    .replace(/[^a-z0-9 _-]/gi, '')
    .slice(0, 14);
const suit = (team) => (team ? 'pulse' : 'volt');
export function createLaser(c, roomOf) {
  const { P, room, show, closePanel, store, hub, tone } = c;
  const sid = c.sid || 'player';
  const state = {
    on: false,
    target: -1,
    t: 0,
    tt: 0,
    score: 0,
    beams: [],
    cool: 0,
    best: Number(store.get('bb.laser.relay')) || 0,
  };
  const profile = () => c.profile?.() || { name: 'Player', av: {}, fit: {} };
  const silent = () => c.muted?.();
  function sound(f, t) {
    if (!silent()) tone(f, t);
  }
  let m = null,
    me = null,
    link = null,
    host = false,
    players = [],
    hud,
    side = 0,
    frame = 0,
    lastEvent = 0,
    nextInput = 0,
    life = -1;
  let msg = '',
    until = 0,
    lastMove = 0,
    session = 0;
  const textures = new Map(),
    poses = new Map();
  const wave = () => (state.t > 30 ? 1 : state.t > 15 ? 2 : 3);
  const forward = () => viewRay(P.yaw, P.pitch);
  function closeLink() {
    session++;
    link?.close();
    link = null;
  }
  function atDesk() {
    Object.assign(P, desk);
    c.setGoal(null);
  }
  function menu() {
    if (roomOf(P) !== 'laser' || state.on) return;
    closeLink();
    show(
      `<div class="tag-menu">
    <div class="tag-eyebrow">BIG BANG ARCADE   /   SECTOR 03</div>
    <h2>LASER TAG</h2>
    <div class="tag-hero"><canvas width="216" height="248" id="lz-volt"></canvas>
    <div><b>3 <i>v</i> 3</b><strong><span>VOLT</span> vs <span>PULSE</span></strong>
    <p>First to ${winScore} or highest score in ${seconds}s.</p></div>
    <canvas width="216" height="248" id="lz-pulse"></canvas></div>
    <div class="team-pick" role="group" aria-label="Your team">${teams.map((t, i) => `<button class="btn" data-side="${i}" style="--side:${t.color}" aria-pressed="${i === side}">${t.icon} ${t.name}</button>`).join('')}</div>
    <div class="tag-row"><button class="btn go" id="lz-practice">PLAY WITH BOTS</button><button class="btn" id="lz-host">HOST FRIENDS</button></div>
    <form id="lz-join" class="tag-row"><input aria-label="Room code" placeholder="Enter room code" autocomplete="off" maxlength="14" spellcheck="false"><button class="btn">JOIN ROOM</button></form>
    <p class="tag-status" role="status">Up to six friends. Bots fill the open spots.</p>
    <div class="tag-info"><b>HOW TO PLAY</b><p>Drag to look, move with the stick or WASD. Tap an opponent or aim and press Space. Step on a pad for a boost.</p>
    <div class="pad-key"><span>2× Points</span><span>Rush · Speed</span><span>Guard · Shield</span></div></div>
    <button class="btn" id="lz-solo">SOLO RELAY · 45 SEC</button>
    <button class="btn" id="lz-outfit">MY CLOSET</button></div>`,
      teams[side].color,
    );
    for (const [i, t] of teams.entries()) {
      const canvas = $('#lz-' + suit(i));
      drawPlayer(
        canvas.getContext('2d'),
        216,
        248,
        { team: i, name: '', slot: 0 },
        profile(),
        i ? 'salute:5' : 'hype:4',
        true,
      );
    }
    for (const b of document.querySelectorAll('[data-side]')) {
      b.onclick = () => {
        side = Number(b.dataset.side);
        b.closest('.box').style.borderColor = teams[side].color;
        for (const el of document.querySelectorAll('[data-side]')) el.setAttribute('aria-pressed', el === b);
      };
    }
    $('#lz-practice').onclick = practice;
    $('#lz-solo').onclick = relay;
    $('#lz-outfit').onclick = c.closet;
    $('#lz-host').onclick = () => party(true, codeFor());
    const field = $('#lz-join input');
    const invite = cleanCode(new URLSearchParams(location.search).get('crew'));
    if (validCode(invite)) {
      field.value = invite;
      $('.tag-status').textContent = 'Invite ready. Choose Join Room to meet your friends.';
    }
    $('#lz-join').onsubmit = (e) => {
      e.preventDefault();
      const code = cleanCode(field.value);
      if (!validCode(code)) {
        $('.tag-status').textContent = 'Use the ten letters and numbers from the host.';
        field.focus();
        return;
      }
      party(false, code);
    };
  }
  function party(isHost, code) {
    closeLink();
    host = isHost;
    const ver = session;
    const own = profile();
    show(
      `<div class="tag-menu"><div class="tag-eyebrow">LASER TAG   /   FRIENDS</div><h2>${host ? 'YOUR ROOM' : 'JOIN ROOM'}</h2>
     <div class="room-key"><strong>${code.slice(0, 5)} ${code.slice(5)}</strong><button class="btn" id="lz-copy">COPY LINK</button></div>
     <p class="tag-status" role="status">Connecting…</p>
     <div id="squads" class="tag-row"></div>
     <p class="tag-note">Choose a side. Bots fill empty places. Keep the host tab active throughout the match.</p>
     <div class="tag-row"><button class="btn" id="lz-back">LEAVE ROOM</button>${host ? '<button class="btn go" id="lz-start" disabled>START MATCH</button>' : ''}</div></div>`,
      teams[side].color,
    );
    let active = false;
    c.onClose(() => {
      if (!active) closeLink();
    });
    $('#lz-copy').onclick = async (e) => {
      const b = e.currentTarget;
      try {
        await navigator.clipboard.writeText(
          location.origin + location.pathname + '?cabinet=lasertag&crew=' + code,
        );
        b.textContent = 'LINK COPIED';
      } catch {
        b.textContent = 'USE CODE ABOVE';
      }
    };
    $('#lz-back').onclick = menu;
    if (host) $('#lz-start').onclick = () => link?.start();
    let previous = '';
    const fail = (reason) => {
      if (session !== ver) return;
      stop();
      atDesk();
      menu();
      $('.tag-status').textContent = reason;
    };
    try {
      link = connectTeam({
        sb: c.sb,
        code,
        id: sid,
        profile: own,
        hosting: host,
        side,
        onError: fail,
        onLobby(roster) {
          if (session !== ver || active) return;
          const key = JSON.stringify(roster);
          if (previous === key) return;
          previous = key;
          side = who(roster, sid)?.team ?? side;
          $('.tag-status').textContent =
            roster.length +
            '/6 connected · ' +
            (host ? 'Start when everyone is here.' : 'Waiting for the host to start.');
          if (host) $('#lz-start').disabled = false;
          $('#squads').innerHTML = teams
            .map((t, i) => {
              const squad = roster.filter((p) => p.team === i);
              return `<div style="--side:${t.color}"><button class="btn" data-switch="${i}" aria-pressed="${side === i}" ${squad.length >= 3 || side === i ? 'disabled' : ''}>${t.icon} ${t.name}</button>
             ${Array.from({ length: 3 }, (_, k) => `<p>${squad[k] ? trimName(squad[k].name) + (squad[k].id === sid ? ' · You' : '') : 'CPU'}</p>`).join('')}</div>`;
            })
            .join('');
          for (const b of document.querySelectorAll('[data-switch]'))
            b.onclick = () => link?.choose(+b.dataset.switch);
        },
        onFrame(next, roster) {
          if (ver !== session) return;
          players = roster;
          m = next;
          me = who(m.players, sid);
          if (!me) return fail('Your place was filled while you were away.');
          if (!active) {
            active = true;
            begin('team');
          }
          if (me.life !== life) spawn();
          if (!host && distance(P, me) > 185) {
            P.x = me.x;
            P.z = me.z;
          }
          if (m.done) endMatch();
        },
      });
    } catch {
      fail('Could not open this party. Please try again.');
    }
  }
  function practice() {
    closeLink();
    players = [{ ...profile(), id: sid, team: side }];
    host = true;
    m = createMatch(players);
    me = who(m.players, sid);
    begin('team');
    spawn();
  }
  function spawn() {
    life = me.life;
    Object.assign(P, { x: me.x, z: me.z, yaw: me.team ? Math.PI / 2 : -Math.PI / 2, pitch: -0.075 });
  }
  function begin(mode) {
    closePanel();
    c.setGoal(null);
    Object.assign(state, {
      on: true,
      mode,
      score: 0,
      t: mode === 'team' ? seconds : 45,
      chain: 0,
      longest: 0,
      cool: 0,
      beams: [],
      paused: false,
    });
    room.hideFb('relay-discs', mode !== 'relay');
    for(const i of pads.keys())room.hideFb('power-'+i, mode === 'relay');
    c.started?.();
    life = -1;
    lastEvent = 0;
    nextInput = 0;
    lastMove = 0;
    frame = 0;
    until = 0;
    msg = '';
    document.body.classList.add('tag-live');
    hud = document.createElement('div');
    hud.id = 'tag-hud';
    hud.innerHTML = `<div class="tag-score"><b></b><time></time><b></b></div><button id="tag-menu" aria-label="${link ? 'Leave match' : 'Pause laser tag'}">${link ? 'EXIT' : 'Ⅱ'}</button>
    <div class="reticle"></div><div id="tag-tip" role="status"></div><div id="tag-big"></div>
    <canvas id="tag-map" width="394" height="186" aria-label="Laser arena map"></canvas>
    <div id="tag-id"><b></b><span></span></div>`;
    document.body.append(hud);
    $('#tag-menu').onclick = pause;
    document.activeElement?.blur?.();
    sound(650, 0.17);
    hub('laser_start');
    c.stats?.start('lasertag',mode==='relay'?'relay':link?'friends':'bots');
  }
  function relay() {
    closeLink();
    m = me = null;
    [P.x, P.z] = spawns[0][0];
    P.yaw = -Math.PI / 2;
    P.pitch = -0.045;
    begin('relay');
    nextTarget();
  }
  function pause() {
    if (!state.on || !hud || c.paused()) return;
    state.paused = true;
    show(
      `<div class="tag-menu"><h2>${link ? 'LEAVE MATCH?' : 'TIME OUT'}</h2>
    <p>${link ? 'The online match continues while this menu is open. ' + (host ? 'Leaving ends it for everyone.' : 'A bot will take your place.') : 'Resume when you’re ready.'}</p>
    <div class="tag-row"><button class="btn go" id="lz-resume">RESUME</button>
    <button class="btn" id="lz-quit">${link && host ? 'END MATCH' : 'LEAVE MATCH'}</button></div></div>`,
      '#31d7ff',
    );
    c.onClose(() => (state.paused = false));
    $('#lz-resume').onclick = closePanel;
    $('#lz-quit').onclick = () => {
      stop();
      atDesk();
      menu();
    };
  }
  function stop(keepLink = false) {
    if (!keepLink) closeLink();
    if (!state.on) return;
    state.on = false;
    room.hideFb('relay-discs', true);
    state.paused = false;
    document.body.classList.remove('tag-live');
    hud?.remove();
    hud = null;
    if (state.target >= 0) room.hideFb('lt' + state.target, true);
    state.target = -1;
    state.beams = [];
    for (const i of pads.keys()) {
      room.hideFb('power-' + i, false);
      delete state['pad' + i];
    }
    for (const t of textures.values()) room.freeTex(t);
    textures.clear();
    poses.clear();
    m = null;
    me = null;
  }
  function endMatch() {
    if (!state.on) return;
    const mine = me,
      online = !!link,
      game = m;
    const diff = m.score[mine.team] - m.score[1 - mine.team];
    c.stats?.finish('lasertag',mine.points,{tags:mine.tags,best_streak:mine.best,wins:Number(diff>0)});
    // Let the last state go out before the host tears down the channel.
    const finished = link;
    if (online) {
      session++;
      link = null;
      setTimeout(() => finished.close(), 1000);
    }
    stop(true);
    atDesk();
    sound(diff > 0 ? 990 : 350, 0.35);
    const rows = game.players
      .slice()
      .sort((a, b) => b.points - a.points || b.tags - a.tags)
      .map(
        (p) =>
          `<li style="--side:${teams[p.team].color}"><b>${teams[p.team].icon} ${trimName(p.name)}${p === mine ? ' · You' : p.bot ? ' · CPU' : ''}</b><span>${p.tags} tags</span><strong>${p.points} pts</strong></li>`,
      )
      .join('');
    show(
      `<div class="tag-menu"><div class="tag-eyebrow">LASER TAG / FINAL</div>
   <h2>${!diff ? 'TIE GAME' : diff > 0 ? 'YOUR TEAM WINS' : teams[1 - mine.team].name + ' WINS'}</h2>
   <div class="tag-totals">◆ VOLT ${game.score[0]} <i>/</i> ${game.score[1]} PULSE ▲</div>
   <ol class="lz-ranks">${rows}</ol><p class="tag-note">Your best streak · ${mine.best} tags</p>
   <div class="tag-row"><button class="btn go" id="lz-again">${online ? 'NEW ROOM' : 'REMATCH'}</button><button class="btn" id="lz-home">MODES</button></div></div>`,
      teams[mine.team].color,
    );
    $('#lz-again').onclick = () => (online ? party(true, codeFor()) : practice());
    $('#lz-home').onclick = menu;
    hub('laser_end');
  }
  function nextTarget() {
    if (state.target >= 0) room.hideFb('lt' + state.target, true);
    const dir = forward();
    const options = targets.map(([x, y, z], i) => {
      const v = [x - P.x, y - P.eye, z - P.z],
        len = Math.hypot(...v) || 1,
        d = v.map((u) => u / len);
      const visible = wallDistance([P.x, P.eye, P.z], d) > len - 5;
      const dot = dir.reduce((s, n, k) => s + n * d[k], 0);
      return {
        i,
        rank:
          (visible ? 0 : 24) +
          (state.target === i ? 5 : 0) +
          (len < 153 ? 10 : 0) +
          len / 1200 -
          dot * 2 +
          Math.random() * 0.85,
      };
    });
    state.target = options.sort((a, b) => a.rank - b.rank)[0].i;
    room.hideFb('lt' + state.target, false);
    state.tt = 6 - wave();
  }
  function announce(text) {
    msg = text;
    until = performance.now() + 1080;
  }
  function rayAt(e) {
    if (!e || !Number.isFinite(e.clientX)) return forward();
    const x = ((2 * e.clientX) / innerWidth - 1) * Math.tan(room.hfov() / 2);
    const y = (1 - (2 * e.clientY) / innerHeight) * Math.tan(room.vfov() / 2);
    return viewRay(P.yaw, P.pitch, x, y);
  }
  function fire(e) {
    if (!state.on || state.cool > 0 || c.paused()) return;
    const d = rayAt(e);
    if (me) {
      if (me.down || m.countdown || m.done) return;
      state.cool = me.rush ? 0.17 : 0.36;
      if (host) {
        me.x = P.x;
        me.z = P.z;
        tag(m, me, d);
      } else link.input(P, life, d);
      return;
    }
    state.cool = 0.19;
    const [x, y, z] = targets[state.target];
    const v = [x - P.x, y - P.eye, z - P.z],
      t = v.reduce((n, u, j) => n + u * d[j], 0);
    const err = v.reduce((n, u, j) => n + (u - d[j] * t) ** 2, 0);
    const limit = wallDistance([P.x, P.eye, P.z], d);
    const hit = t > 0 && t < limit + 5 && err < 58 ** 2 && visible(P,{x,z},P.eye,y);
    if (hit) {
      state.longest = Math.max(state.longest, ++state.chain);
      const gain = Math.min(5, state.chain) * wave();
      state.score += gain;
      sound(900 + Math.min(8, state.chain) * 65, 0.14);
      announce('+' + gain + '  ·  CHAIN ' + state.chain);
      nextTarget();
    } else {
      state.chain = 0;
      sound(260, 0.07);
    }
    beam([P.x, P.eye, P.z], d, hit ? t : limit, hit ? [0.3, 1, 0.5] : teams[0].rgb, true);
  }
  function beam(o, d, len, rgb, local = false) {
    const start = local ? [P.x + Math.cos(P.yaw) * 18, P.eye - 26, P.z + Math.sin(P.yaw) * 18] : o;
    state.beams.push({
      o: start,
      d: d.map((n, i) => n + (o[i] - start[i]) / Math.max(len, 1)),
      len,
      w: 4,
      c: rgb,
      t: 0.135,
    });
  }
  function events() {
    for (const e of m.events) {
      if (e.seq <= lastEvent) continue;
      lastEvent = e.seq;
      const mine = e.from === sid;
      if (e.type === 'boost') {
        if (mine) {
          announce(pads[e.pad].label + ' ACTIVE');
          sound(1300, 0.2);
        }
        continue;
      }
      beam([e.x, 260, e.z], [e.dx, e.dy, e.dz], e.len, teams[e.team].rgb, mine);
      if (e.type === 'tag' && (mine || e.to === sid)) {
        announce(
          mine
            ? '+' + e.gain + ' · TAGGED ' + trimName(who(m.players, e.to)?.name)
            : 'TAGGED BY ' + trimName(who(m.players, e.from)?.name),
        );
        sound(mine ? 1080 : 250, 0.15);
      } else if (e.type === 'guard' && (mine || e.to === sid)) announce(mine ? 'SHIELDED' : 'TAG BLOCKED');
      else if (mine) sound(380, 0.06);
    }
  }
  function drawPlayer(ctx, w, h, p, person, pose, hero = false) {
    const team = teams[p.team],
      accent = team.color;
    const fit = { ...person?.fit, shirt: 'tag-' + suit(p.team) };
    if (!fit.pants) fit.pants = 'tag-stripe';
    if (!fit.shoes) fit.shoes = 'tag-kicks';
    const av = person?.av || {
      skin: (p.team * 3 + p.slot + 2) % 5,
      hair: (p.slot + p.team * 2) % 5,
      hc: p.slot,
    };
    c.drawPlayer(ctx, w, h, av, hero ? '' : team.icon + ' ' + p.name, fit, { team: accent }, pose);
    if (!hero) {
      ctx.fillStyle = accent;
      ctx.fillRect(w * 0.23, h * 0.103, w * 0.54, h * 0.014);
    }
  }
  function sprites(dt, spr) {
    for (const p of m.players) {
      if (p.id === sid || p.down) continue;
      let view = poses.get(p.id);
      if (!view || view.life !== p.life || view.name !== p.name) {
        if (textures.has(p.id)) {
          room.freeTex(textures.get(p.id));
          textures.delete(p.id);
        }
        view = { x: p.x, z: p.z, life: p.life, name: p.name, t: 0, dirty: 0 };
        poses.set(p.id, view);
      }
      const step = Math.min(1, dt * 14);
      view.x += (p.x - view.x) * step;
      view.z += (p.z - view.z) * step;
      const speed = Math.hypot(view.x - (view.px ?? view.x), view.z - (view.pz ?? view.z));
      view.t += speed;
      view.px = view.x;
      view.pz = view.z;
      const pose = c.quiet()
        ? 'idle'
        : speed > 0.2
          ? 'run:' + (Math.floor(view.t / 16) % 12)
          : 'breathe:' + (Math.floor(frame * 4) % 12);
      if (!textures.has(p.id)) {
        const design = who(players, p.id);
        view.pose = pose;
        textures.set(
          p.id,
          room.tex(256, 256, (ctx, w, h) => drawPlayer(ctx, w, h, p, design, view.pose)),
        );
      }
      // Cycle a single texture rather than allocating a new GPU image on every stride.
      if (pose !== view.pose && frame > view.dirty) {
        view.pose = pose;
        view.dirty = frame + 0.095;
        textures.get(p.id).redraw();
      }
      spr.push({ tex: textures.get(p.id), x: view.x, z: view.z, w: 325, h: 325, y: 0 });
      if (p.guard > 0) {
        const shield = 'guard' + p.team;
        if (!textures.has(shield))
          textures.set(
            shield,
            room.tex(128, 128, (ctx, w) => {
              ctx.strokeStyle = teams[p.team].color;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.ellipse(w / 2, w / 2, 47, 60, 0, 0, Math.PI * 2);
              ctx.stroke();
            }),
          );
        spr.push({ tex: textures.get(shield), x: view.x, z: view.z, w: 280, h: 340, y: 0 });
      }
    }
  }
  function radar() {
    const canvas = $('#tag-map'),
      x = canvas.getContext('2d');
    const px = (n) => 12 + ((n - bounds.x0) * 370) / (bounds.x1 - bounds.x0),
      pz = (n) => 10 + ((n - bounds.z0) * 166) / 1800;
    x.clearRect(0, 0, 394, 186);
    x.fillStyle = '#60618b';
    for (const [a, b, A, B] of barriers) x.fillRect(px(a), pz(b), px(A) - px(a), pz(B) - pz(b));
    if (m) {
      for (const [i, p] of pads.entries())
        if (!m.pads[i]) {
          x.fillStyle = p.color;
          x.fillRect(px(p.x) - 6, pz(p.z) - 6, 12, 12);
        }
      for (const p of m.players)
        if (!p.down && p.id !== sid) {
          x.fillStyle = teams[p.team].color;
          x.beginPath();
          x.arc(px(p.x), pz(p.z), 7, 0, 7);
          x.fill();
        }
    } else {
      const [a, , b] = targets[state.target];
      x.fillStyle = '#fff073';
      x.beginPath();
      x.arc(px(a), pz(b), 8, 0, 7);
      x.fill();
    }
    x.save();
    x.translate(px(P.x), pz(P.z));
    x.rotate(P.yaw);
    x.fillStyle = 'white';
    x.beginPath();
    x.moveTo(0, -16);
    x.lineTo(10, 10);
    x.lineTo(0, 5);
    x.lineTo(-10, 10);
    x.closePath();
    x.fill();
    x.restore();
  }
  function paint() {
    const team = !!m,
      now = performance.now();
    const scores = hud.querySelectorAll('.tag-score b');
    set(scores[0], team ? '◆ ' + pad2(m.score[0]) : state.score + ' PTS');
    set(scores[1], team ? pad2(m.score[1]) + ' ▲' : '×' + Math.min(5, state.chain + 1));
    set(hud.querySelector('time'), clock(team ? m.time : state.t));
    let hint = '',
      big = '';
    if (team) {
      const t = teams[me.team];
      if (m.countdown) big = Math.ceil(m.countdown);
      else if (me.down) big = 'BACK IN ' + Math.ceil(me.down);
      const boosts = [
        ['guard', 'GUARD'],
        ['double', '2×'],
        ['rush', 'RUSH'],
      ]
        .filter(([k]) => me[k] > 0)
        .map(([k, name]) => name + ' ' + Math.ceil(me[k]) + 's');
      set($('#tag-id b'), t.icon + ' ' + t.name + ' · ' + me.tags + ' TAGS');
      $('#tag-id b').style.color = t.color;
      set($('#tag-id span'), boosts.join('  ') || 'First to ' + winScore);
      if (m.countdown) hint = 'TAP A RIVAL OR AIM + SPACE';
      else if (!me.down) {
        const nearby = m.players.filter(
          (p) => p.team !== me.team && !p.down && distance(P, p) < 950 && visible(P, p),
        );
        const angle = (p) => {
          const a = Math.atan2(p.x - P.x, P.z - p.z) - P.yaw;
          return Math.atan2(Math.sin(a), Math.cos(a));
        };
        if (nearby.length && nearby.every((p) => Math.abs(angle(p)) > room.hfov() * 0.53)) {
          const closest = nearby.sort((a, b) => distance(P, a) - distance(P, b))[0];
          hint = angle(closest) > 0 ? 'RIVAL →' : '← RIVAL';
        }
      }
    } else {
      const [x, y, z] = targets[state.target],
        a = Math.atan2(x - P.x, P.z - z) - P.yaw;
      const yaw = Math.atan2(Math.sin(a), Math.cos(a)),
        pitch = Math.atan2(y - P.eye, Math.hypot(x - P.x, z - P.z)) - P.pitch;
      hint =
        Math.abs(yaw) > 0.1
          ? yaw > 0
            ? 'TURN →'
            : '← TURN'
          : Math.abs(pitch) > 0.07
            ? pitch > 0
              ? 'LOOK ↑'
              : 'LOOK ↓'
            : 'TAG!';
      set($('#tag-id b'), 'WAVE ' + wave() + ' / 3');
      set($('#tag-id span'), 'Disc · ' + Math.ceil(state.tt) + 's');
    }
    set($('#tag-big'), String(big));
    set($('#tag-tip'), now < until ? msg : hint);
    radar();
  }
  function update(dt, spr, here) {
    if (!state.on) return;
    if (here !== 'laser') {
      stop();
      return;
    }
    if (c.paused()) return;
    state.cool = Math.max(0, state.cool - dt);
    state.beams = state.beams.filter((b) => (b.t -= dt) > 0);
    frame += dt;
    if (m) {
      if (!me.down && !m.countdown) {
        if (host) {
          me.x = P.x;
          me.z = P.z;
        } else if (frame >= nextInput && (distance(P, me) > 1 || frame - lastMove > 1.2)) {
          link.input(P, life);
          nextInput = frame + 0.15;
          lastMove = frame;
        }
      }
      if (!link) {
        advanceMatch(m, dt);
        if (me.life !== life) spawn();
        if (m.done) return endMatch();
      }
      events();
      sprites(dt, spr);
      m.pads.forEach((n, i) => {
        const hidden = n > 0;
        if (!hidden) {
          const pad = pads[i],
            key = 'pad' + pad.kind;
          if (!textures.has(key))
            textures.set(
              key,
              room.tex(256, 128, (ctx) => {
                // The WebGL 1 room generates mipmaps, so both dimensions must be powers of two.
                const w = 192;
                ctx.scale(4 / 3, 4 / 3);
                ctx.fillStyle = '#0b0c22';
                ctx.strokeStyle = ctx.fillStyle;
                ctx.beginPath();
                ctx.moveTo(12, 6);
                ctx.lineTo(w - 6, 6);
                ctx.lineTo(w - 15, 70);
                ctx.lineTo(6, 70);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = pad.color;
                ctx.lineWidth = 5;
                ctx.stroke();
                ctx.fillStyle = pad.color;
                ctx.font = '900 39px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(pad.label, w / 2, 53);
                ctx.beginPath();
                ctx.moveTo(82, 78);
                ctx.lineTo(110, 78);
                ctx.lineTo(96, 92);
                ctx.fill();
              }),
            );
          spr.push({
            tex: textures.get(key),
            x: pad.x,
            z: pad.z,
            w: 148,
            h: 74,
            y: c.quiet() ? 58 : 58 + Math.sin(frame * 3 + i) * 9,
          });
        }
        if (state['pad' + i] !== hidden) {
          room.hideFb('power-' + i, hidden);
          state['pad' + i] = hidden;
        }
      });
    } else {
      state.t -= dt;
      state.tt -= dt;
      if (state.t <= 0) {
        c.stats?.finish('lasertag',undefined,{relay_score:state.score,chain:state.longest});
        stop();
        atDesk();
        const record = state.score > state.best;
        if (record) {
          state.best = state.score;
          store.set('bb.laser.relay', state.best);
        }
        show(
          `<div class="tag-menu"><h2>RELAY · ${state.score} PTS</h2>
       <p>${record ? 'New best! ' : ''}Best ${state.best} · Longest chain ${state.longest}</p><div class="tag-row">
       <button class="btn go" id="lzgo">REPLAY</button><button class="btn" id="lz-home">MODES</button></div></div>`,
          '#31d7ff',
        );
        $('#lzgo').onclick = relay;
        $('#lz-home').onclick = menu;
        hub('laser_end');
        return;
      }
      if (state.tt <= 0) {
        state.chain = 0;
        nextTarget();
      }
    }
    paint();
  }
  return {
    state,
    menu,
    stop,
    update,
    pause,
    relay,
    fire,
    get team() {
      return !!m;
    },
    get multiplier() {
      return me?.down || m?.countdown || state.paused ? 0 : me?.rush ? 1.5 : 1;
    },
    override: () =>
      state.on
        ? { label: me?.down ? 'RESET' : m?.countdown ? 'READY' : 'TAG', open: fire, live: true }
        : null,
  };
}
