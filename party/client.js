import { modes, pick, challenges } from './rules.js';
import { escapeHtml as esc } from '../player-services.js';
import { mountTable } from './table.js';
const valid = (code) => /^[A-Z2-9]{9}$/.test(code);
const badge = (n) =>
  n >= 50
    ? '✦ LEGEND'
    : n >= 25
      ? '✦ CABINET'
      : n >= 10
        ? '✦ VIP'
        : n >= 5
          ? '✦ GROOVE'
          : n >= 3
            ? '✦ CREW'
            : '';
const btn = (action, text, attr = '') => `<button data-do="${action}" ${attr}>${text}</button>`;
const when = (k) => (k === 'ice' ? '2' : k === 'lanes' ? '2–4' : k === 'teams' ? '4' : '2 / 4');
const key = 'bba-party-v1',
  ticket = 'bba-challenge-v1';
export function invitation(hash) {
  const params = new URLSearchParams(hash.slice(1));
  const code = params.get('party') || params.get('challenge');
  if (!valid(code)) return null;
  return { code, ref: params.get('ref'), challenge: params.has('challenge') };
}
export function partyClient({
  supabase,
  credentials,
  name,
  join,
  store,
  show,
  free,
  toast,
  openGame,
  stats,
  hub,
  cues,
}) {
  const $ = (s) => document.querySelector(s);
  let room = null,
    user = null,
    rev = 0,
    roomCode = '',
    timer,
    channel,
    table,
    tableId,
    focus = false,
    active = false,
    lastSuccess = 0;
  let wake,
    task = Promise.resolve(),
    pending = false,
    preferred = '',
    generation = 0;
  let challenge = null,
    challengeCode = '',
    dismissed = '';
  const launch = $('#parties');
  const account = () => credentials()?.pid;
  const saved = () => (store.get(key)?.pid === account() ? store.get(key)?.code : '');
  const mount = () => {
    if ($('#pt')) return;
    show('<section id="pt"></section>', () => {
      focus = false;
      resetTable();
    });
    focus = true;
    $('#pt').onclick = (e) => {
      const button = e.target.closest('[data-do]');
      if (button && !button.disabled) act(button.dataset.do, button);
    };
  };
  function resetTable() {
    table?.stop();
    table = null;
    tableId = '';
  }
  function clear() {
    ++generation;
    clearInterval(timer);
    clearTimeout(wake);
    if (channel) supabase.removeChannel(channel);
    channel = null;
    room = null;
    roomCode = '';
    rev = 0;
    active = false;
    user = null;
    challenge = null;
    attempt = null;
    preferred = '';
    wake = null;
    resetTable();
    launch.textContent = '＋ Party';
    store.set(key, null);
  }
  async function call(action, params = {}) {
    const { pid, key } = credentials();
    if (!pid) throw Error('Pick a nickname first');
    if (key) {
      const r = await fetch('/api/party-guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pid, key, action, ...params }),
        signal: AbortSignal.timeout(12000),
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error || 'Guest parties unavailable');
      return data;
    }

    const { data, error } = await supabase.functions.invoke('arcade-party', {
      body: { pid, key, action, ...params },
      signal: AbortSignal.timeout(12000),
    });
    if (error) {
      let body;
      try {
        body = await error.context?.json();
      } catch {}
      throw Error(body?.error || 'Party service unavailable. Try again shortly.');
    }
    return data;
  }
  function emit(event, payload) {
    if (channel?.state === 'joined') channel.send({ type: 'broadcast', event, payload }).catch(() => {});
  }
  function sync() {
    if (!active || pending || document.hidden) return;
    if (credentials().pid !== store.get(key)?.pid) {
      clear();
      if (focus) open();
      return;
    }
    pending = true;
    send('sync').finally(() => (pending = false));
  }
  function connect() {
    channel = supabase.channel('arcade-party-' + room.bus, { config: { broadcast: { self: false } } });
    channel.on('broadcast', { event: 'wake' }, () => {
      if (!wake)
        wake = setTimeout(() => {
          wake = null;
          sync();
        }, 180);
    });
    channel.on('broadcast', { event: 'ice' }, ({ payload }) => {
      if (payload) table?.receive?.(payload);
    });
    channel.on('broadcast', { event: 'cheer' }, ({ payload }) => {
      if (focus && ['GG!', 'Nice shot!', 'Rematch?', '🔥'].includes(payload?.text)) toast(payload.text);
    });
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        emit('wake', {});
        sync();
      }
    });
    timer = setInterval(sync, 4000);
  }
  document.addEventListener('visibilitychange', sync);
  addEventListener('online', sync);
  function send(action, params = {}) {
    const gen = generation;
    task = task
      .then(async () => {
        if (gen !== generation) return;
        const response = await call(action, { code: roomCode, rev, ...params });
        if (gen !== generation) return;
        lastSuccess = Date.now();
        if (action === 'leave') {
          emit('wake', {});
          clear();
          return open();
        }
        const prev = room?.game;
        if (response.state?.type === 'challenge') {
          return displayChallenge(response);
        }
        user = response.me;
        rev = response.rev;
        if (response.state) room = response.state;
        if (!room) return;
        if (!active) {
          active = true;
          roomCode = response.code;
          store.set(key, { code: roomCode, pid: account() });
          connect();
          hub('party_' + action);
          mount();
          if (preferred) {
            const mode = preferred;
            preferred = '';
            queueMicrotask(() => send(room.host === user.id ? 'select' : 'vote', { mode }));
          }
        } else if (action !== 'sync') emit('wake', {});
        if (action === 'join' || action === 'create') {
          challenge = null;
          mount();
        }
        const g = room.game;
        launch.textContent = g && !g.over ? '▶ Rejoin game' : 'Party · ' + room.players.length;
        if (g && g.id !== prev?.id) {
          if (!focus && free() && g.id !== dismissed) {
            challenge = null;
            mount();
          } else if (!focus) toast(modes[g.mode].title + ' is ready · tap Party');
          const seat = g.seats.some((x) => x.id === user.id);
          if (seat && !g.over) {
            stats.start(g.game, 'online');
            hub('party_match:' + g.game);
          }
        }
        if (g?.over && !prev?.over) {
          const i = g.seats.findIndex((x) => x.id === user.id);
          if (i >= 0)
            stats.finish(
              g.game,
              g.game === 'bowling' ? g.boards[i].score : g.game === 'hockey' ? g.goals[i] : undefined,
              { wins: +g.winners.includes(user.id) },
            );
        }
        if (focus) render();
      })
      .catch((err) => {
        if (gen !== generation) return;
        if (!focus && !active) open();
        if (action !== 'sync') toast(err.message);
        if (/expired|closed|Join the party first/.test(err.message)) {
          clear();
          if (focus) open();
          toast(err.message);
        } else if (action === 'sync' && Date.now() - lastSuccess > 8000) {
          launch.textContent = 'Reconnecting…';
          if ($('#pt-status')) $('#pt-status').textContent = 'Reconnecting…';
        } else if (action !== 'sync' && focus && !room) open();
      });
    return task;
  }
  function link(kind, code) {
    const url = new URL(location.pathname, location.origin);
    url.hash = kind + '=' + code + (kind === 'party' ? '&ref=' + user.id : '');
    return url.href;
  }
  function sharing(code) {
    return `<div class="pt-share"><b>${code}</b>${btn('copy', 'Copy link')}${btn('share', 'Share')}${btn('qr', 'QR')}</div><div id="pt-qr" hidden></div>`;
  }
  async function share(action) {
    const url = challenge ? link('challenge', challengeCode) : link('party', roomCode);
    if (action === 'qr') {
      const el = $('#pt-qr');
      el.hidden = !el.hidden;
      if (el.hidden || el.childElementCount) return;
      const { default: make } = await import('../vendor/qrcode.js');
      const qr = make(0, 'M');
      qr.addData(url);
      qr.make();
      el.innerHTML = qr.createSvgTag(4, 16);
    } else if (action === 'share' && navigator.share) {
      await navigator.share({
        title: 'Big Bang Arcade',
        text: challenge ? 'Can you beat ' + challenge.score + '?' : 'Join my arcade party',
        url,
      });
    } else {
      try {
        await navigator.clipboard.writeText(url);
        toast('Link copied');
      } catch {
        const el = $('#pt-qr');
        el.hidden = false;
        el.innerHTML = '<input readonly aria-label="Invitation link">';
        el.firstChild.value = url;
        el.firstChild.select();
      }
    }
  }
  function profile() {
    return user
      ? `<small>${user.points} party points · ${user.friends} friends · ${badge(user.friends) || 'Crew flair at 3'}</small>`
      : '';
  }
  function open(kind) {
    challenge = null;
    if (kind) preferred = { hockey: 'ice', bowling: 'lanes', pool: 'nine' }[kind] || '';
    mount();
    if (room) {
      render();
      if (preferred) {
        send(room.host === user.id ? 'select' : 'vote', { mode: preferred });
        preferred = '';
      }
      return;
    }
    const old = saved(),
      last = store.get(ticket);
    $('#pt').innerHTML = `<small>BIG BANG ARCADE / 01–08</small><h2>Party up</h2>
      <p>Bring friends to the same table. Anyone with your link or code can join for 24 hours.</p>
      ${account() ? '<p>Playing as <b>' + esc(name()) + '</b></p>' : '<input id="pt-name" maxlength="16" placeholder="Your nickname" aria-label="Your nickname">'}
      <div class="pt-row">${btn('create', '＋ Start a party', 'class="pt-go"')}${valid(old) ? btn('resume', 'Rejoin ' + old) : ''}</div>
      <form id="pt-form"><input id="pt-code" maxlength="12" placeholder="9-character code" autocapitalize="characters" aria-label="Party or challenge code"><button>Join</button></form>
      <div class="pt-card"><h3>Beat my score</h3><p>Finish a solo game and share a seven-day challenge. Friends can play later.</p>
      <div class="pt-row">${['bowling', 'pool', 'roller'].map((k) => btn('solo', k === 'roller' ? 'Big Bang Roll' : k, 'data-game="' + k + '"')).join('')}
      ${valid(last) ? btn('last', 'Last challenge') : ''}</div></div>
      <details><summary>Refer a friend · +25 each</summary><p>Invite a new arcade profile. Complete a qualifying party game or have them finish your challenge. Up to ten friends per day. Only completed referrals count toward flair. Party points can’t be spent.</p>
      <p>3 Crew · 5 Groove · 10 VIP · 25 Cabinet · 50 Legend</p><div id="pt-progress">${profile()}</div></details>`;
    $('#pt-form').onsubmit = (e) => {
      e.preventDefault();
      enter({ code: $('#pt-code').value.trim().toUpperCase() });
    };
    if (account())
      call('profile')
        .then((r) => {
          if ($('#pt-progress')) {
            user = r.me;
            $('#pt-progress').innerHTML = profile();
          }
        })
        .catch(() => {});
  }
  async function ensure() {
    if (!account())
      await join(
        ($('#pt-name')?.value || name() || '').trim() ||
          'Player ' + String(Math.floor(Math.random() * 9000) + 1000),
      );
    if (!account()) throw Error('Connect to the arcade to play online');
  }
  async function enter(inv) {
    try {
      if (inv && !valid(inv.code)) throw Error('Check the nine-character code');
      await ensure();
      if (inv?.challenge) return await loadChallenge(inv.code);
      if (active && roomCode !== inv?.code) return toast('Leave your current party first');
      await send(inv ? 'join' : 'create', inv || {});
    } catch (e) {
      toast(e.message);
      if (!focus) open();
    }
  }
  function settled(game) {
    if (!focus || tableId !== game.id) return;
    if (game.over) render();
    else if ($('#pt-score')) $('#pt-score').innerHTML = score(game);
  }
  function render() {
    const r = room,
      g = r.game,
      me = r.players.find((x) => x.id === user.id),
      host = r.host === user.id;
    if (!me) return;
    if (g?.over && g.id === tableId && !challenge) {
      table.update(g);
      if (table.playing?.()) return;
    }
    if (g && !g.over && !challenge) {
      const i = g.seats.findIndex((p) => p.id === me.id);
      if (tableId !== g.id) {
        resetTable();
        $('#pt').innerHTML =
          `<small id="pt-status">${i < 0 ? 'SPECTATING' : 'ONLINE'} · ${roomCode}</small><h2>${modes[g.mode].title}</h2>
          <div id="pt-score"></div><div id="pt-table"></div><div class="pt-row">${btn('cheer', 'Nice shot!')}${btn('cheer', '🔥')}<span id="pt-end"></span>${btn('leave', 'Leave')}</div>`;
        table = mountTable($('#pt-table'), g, i, send, (p) => emit('ice', p), cues, settled);
        tableId = g.id;
      } else table.update(g);
      $('#pt-status').textContent = (i < 0 ? 'SPECTATING' : 'ONLINE') + ' · ' + roomCode;
      if (!table.playing?.()) $('#pt-score').innerHTML = score(g);
      if (!!$('#pt-end').firstElementChild !== host)
        $('#pt-end').innerHTML = host ? btn('back', 'End match') : '';
      return;
    }
    if (challenge) return;
    resetTable();
    const ready = r.players.filter((p) => p.ready && Date.now() - p.seen < 45000),
      suggestion = pick(r.players, g?.mode);
    const selected = modes[r.mode],
      n = selected.sizes.filter((n) => n <= ready.length).at(-1);
    const state = JSON.stringify([
      r.host,
      r.mode,
      r.players.map((p) => [p.id, p.ready, p.vote, Date.now() - p.seen >= 45000, p.friends]),
      g?.id,
      user.points,
    ]);
    if ($('#pt-lobby')?.dataset.state === state) {
      if ($('#pt-status'))
        $('#pt-status').textContent = (host ? 'HOST' : 'PARTY') + ' · ' + r.players.length + '/8';
      return;
    }
    const savedQr = $('#pt-lobby #pt-qr');
    $('#pt').innerHTML =
      `<div id="pt-lobby"><small id="pt-status">${host ? 'HOST' : 'PARTY'} · ${r.players.length}/8</small><h2>${g ? 'Play again?' : 'Party room'}</h2>
      ${
        g
          ? '<strong>' +
            esc(
              g.winners.length === g.seats.length
                ? 'Tie!'
                : g.seats
                    .filter((x) => g.winners.includes(x.id))
                    .map((p) => p.name)
                    .join(' + ') + ' win!',
            ) +
            '</strong>' +
            score(g) +
            btn('cheer', 'GG!')
          : ''
      }
      ${sharing(roomCode)}
      <div class="pt-roster">${r.players
        .map(
          (
            p,
          ) => `<div><b>${esc(p.name)} ${p.id === me.id ? '(you)' : ''}</b> ${p.id === r.host ? '★' : ''} ${badge(p.friends)}
        <em>${Date.now() - p.seen >= 45000 ? 'Away' : p.ready ? 'Ready' : 'Waiting'} ${modes[p.vote]?.title || ''}</em>
        ${host && p.id !== me.id ? '<details><summary>Manage</summary>' + btn('host', 'Pass host', 'data-id="' + p.id + '"') + btn('kick', 'Remove', 'data-id="' + p.id + '"') + '</details>' : ''}</div>`,
        )
        .join('')}</div>
      <h3>Vote for the next table</h3><div class="pt-row">${Object.entries(modes)
        .map(([k, m]) =>
          btn(
            'vote',
            m.title + ' · ' + r.players.filter((x) => x.vote === k).length,
            'data-mode="' + k + '" aria-pressed="' + (me.vote === k) + '"',
          ),
        )
        .join('')}</div>
      ${
        host
          ? `<div class="pt-row"><select aria-label="Table to launch" id="pt-select">${Object.entries(modes)
              .map(
                ([k, m]) =>
                  `<option value="${k}" ${k === r.mode ? 'selected' : ''}>${m.title} · ${when(k)} players</option>`,
              )
              .join('')}</select>
      ${btn('pick', 'Pick for us · ' + modes[suggestion].title, 'data-mode="' + suggestion + '"')}</div>`
          : ''
      }
      <p><b>${selected.title}</b> · ${selected.tip} ${
        n
          ? 'Playing next: ' +
            ready
              .slice(0, n)
              .map((x) => esc(x.name))
              .join(' / ') +
            '.'
          : 'Need ' + selected.sizes[0] + ' ready.'
      } Others watch.</p>
      <div class="pt-row">${btn('ready', me.ready ? 'Ready ✓' : 'Ready up', 'class="pt-go"')}${host ? btn('start', g && g.mode === r.mode ? 'Rematch' : 'Start match', n ? 'class="pt-go"' : 'disabled') : ''}
      ${btn('leave', 'Leave party')}</div>${profile()}<p>Bring a new friend. Earn 25 party points each after a qualifying game.</p></div>`;
    $('#pt-lobby').dataset.state = state;
    if (savedQr) $('#pt-qr').replaceWith(savedQr);
    if (host) $('#pt-select').onchange = (e) => send('select', { mode: e.target.value });
  }
  function score(g) {
    const totals =
      g.mode === 'teams'
        ? '<strong>Team A ' +
          (g.boards[0].score + g.boards[2].score) +
          ' · Team B ' +
          (g.boards[1].score + g.boards[3].score) +
          '</strong>'
        : '';
    return (
      totals +
      '<div class="pt-row pt-scores">' +
      g.seats
        .map(
          (p, i) =>
            `<b class="${g.turn === i && g.game !== 'hockey' ? 'pt-current' : ''}">${g.seats.length === 4 && g.mode !== 'lanes' ? (i % 2 ? 'B · ' : 'A · ') : ''}${esc(p.name)} ${g.game === 'hockey' ? g.goals[i] : g.game === 'bowling' ? g.boards[i].score : ''}</b>`,
        )
        .join('') +
      '</div>'
    );
  }
  function displayChallenge(res) {
    if (res.state.type !== 'challenge') throw Error('Use a challenge link');
    mount();
    challenge = res.state;
    challengeCode = res.code;
    user = res.me;
    store.set(ticket, res.code);
    const c = challenge,
      own = c.owner.id === user.id,
      best = c.results.find((x) => x.id === user.id)?.score;
    resetTable();
    $('#pt').innerHTML = `<small>7-DAY CHALLENGE · ${esc(c.owner.name)}</small><h2>${challenges[c.mode]}</h2>
      <div class="pt-card"><strong>Beat ${c.score}</strong><p>${own ? 'Share this score with a friend.' : best == null ? 'Your best score counts.' : best > c.score ? 'You beat it!' : best === c.score ? 'Tied!' : 'Best so far · ' + best}</p>
      ${own ? '' : btn('playChallenge', 'Take the challenge', 'class="pt-go"')}</div>${sharing(res.code)}
      <h3>Best runs</h3>${c.results.map((p) => '<p>' + esc(p.name) + ' · ' + p.score + '</p>').join('') || '<p>No challengers yet.</p>'}
      ${btn('last', 'Refresh')} ${btn('home', 'Party menu')}`;
  }
  async function loadChallenge(code) {
    displayChallenge(await call('read', { code }));
  }
  let attempt = null;
  function finish(kind, m) {
    const root = $('#pt-result');
    if (!root || m.duel || !m.record?.length) return;
    const mode = kind === 'roller' && !m.spotlight ? 'classicRoll' : kind;
    const shots = m.record,
      code = attempt?.mode === mode ? attempt.code : '';
    const b = document.createElement('button');
    b.className = 'pt-link';
    b.textContent = code ? 'Submit challenge · ' + m.score : 'Challenge a friend · ' + m.score;
    root.replaceChildren(b);
    root.hidden = false;
    b.onclick = async () => {
      b.disabled = true;
      try {
        await ensure();
        const res = await call(code ? 'answer' : 'publish', { mode, code, shots });
        if (res.state.type === 'challenge') {
          attempt = null;
          displayChallenge(res);
          hub(code ? 'challenge_answer' : 'challenge_publish');
        }
      } catch (e) {
        toast(e.message);
      } finally {
        b.disabled = false;
      }
    };
  }
  async function act(a, b) {
    try {
      if (a === 'create') return enter();
      if (a === 'resume') return enter({ code: saved() });
      if (a === 'solo') {
        attempt = null;
        return openGame(b.dataset.game);
      }
      if (a === 'home') return open();
      if (a === 'last') {
        await ensure();
        return await loadChallenge(store.get(ticket));
      }
      if (a === 'playChallenge') {
        const { mode } = challenge;
        attempt = { mode, code: challengeCode };
        challenge = null;
        openGame(mode === 'classicRoll' ? 'roller' : mode, mode);
        return;
      }
      if (['copy', 'share', 'qr'].includes(a)) return await share(a);
      if (a === 'cheer') {
        emit('cheer', { text: b.textContent });
        toast(b.textContent);
        return;
      }
      if (a === 'kick' || a === 'back' || a === 'leave') {
        if (!b.dataset.confirm) {
          b.dataset.confirm = '1';
          b.textContent = 'Confirm?';
          setTimeout(() => {
            if (b.isConnected) {
              delete b.dataset.confirm;
              b.textContent = { kick: 'Remove', back: 'End match', leave: 'Leave' }[a];
            }
          }, 4000);
          return;
        }
      }
      if (a === 'ready') return send(a, { ready: !room.players.find((p) => p.id === user.id).ready });
      if (a === 'pick') a = 'select';
      return send(a, { mode: b.dataset.mode, target: b.dataset.id, match: room.game?.id });
    } catch (e) {
      if (e.name !== 'AbortError') toast(e.message);
    }
  }
  launch.onclick = () => open();
  return {
    open,
    enter,
    finish,
    clear,
    resetAttempt() {
      attempt = null;
    },
    onClose() {
      dismissed = room?.game?.id;
    },
  };
}
