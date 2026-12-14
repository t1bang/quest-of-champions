import { bindSearch, filterPicks, searchBox } from './discovery.js?v=picks-1';

export function gameShelf(
  root,
  {
    catalog,
    picks,
    linked,
    escapeHtml: esc,
    closePanel,
    saveStatus,
    play,
    board,
    save,
    account,
    invites,
    map,
    toast,
  },
) {
  const $ = (s) => root.querySelector(s);
  const find = (id) => catalog.find((item) => item.id === id);
  let filter = 'all',
    query = '',
    stats = linked ? undefined : [],
    visible = [];
  const tabs = { all: 'All', favorites: 'Favorites', recent: 'Recent' };
  root.innerHTML = `<div class="shelf-header"><h2>MY ARCADE</h2><button class="btn" id="to-map">MAP ↗</button></div>
    ${searchBox('Search games, sports and music')}
    <div class="shelf-tabs" role="group" aria-label="Show games">${Object.entries(tabs)
      .map(([value, label]) => `<button data-filter="${value}">${label}</button>`)
      .join('')}</div>
    <p class="found" role="status"></p>
    <div data-search-results></div>
    <footer><button class="btn" id="library-account">MY ACCOUNT</button>${linked ? '<button class="btn" id="library-lobbies">INVITE LOBBIES</button>' : ''}
    <p>Favorites and recent plays stay on this device. Cloud saves are available for supported games.</p></footer>`;
  function star(g) {
    const on = picks.favorites.has(g.id);
    return `<button class="pick-star" data-star="${g.id}" aria-pressed="${on}" aria-label="Favorite ${esc(g.title)}" title="${on ? 'Remove from' : 'Add to'} favorites">${on ? '★' : '☆'}</button>`;
  }
  function card(g) {
    const title = esc(g.title);
    const poster = ['hockey', 'pool', 'bowling'].includes(g.id) ? ' sport-pick art-' + g.id : '';
    if (!g.art)
      return `<div class="quick-pick${poster}"><button data-library-play="${g.id}">${title}</button>${star(g)}</div>`;
    const slot = saveStatus(g.id);
    return `<article class="library-game" data-library-game="${g.id}" style="--game-color:${g.color}">
      <img src="${esc(g.art)}" loading="lazy" alt="">
      <div class="game-meta"><h3>${title}</h3><p data-personal></p></div>${star(g)}
      <div class="shelf-actions"><button class="btn go" aria-label="Play ${title}" data-library-play="${g.id}">PLAY</button>
        <button class="btn" aria-label="Scores for ${title}" data-library-board="${g.id}">SCORES</button>
        ${slot.supported ? `<button class="btn" aria-label="Save slot for ${title}" data-library-save="${g.id}">${linked ? 'SAVE SLOT' : 'CONNECT'}</button>` : ''}</div>
    </article>`;
  }
  // A slow stats request must not replace the search field, move focus or reopen a closed panel.
  function refreshStats() {
    for (const el of root.querySelectorAll('[data-library-game]')) {
      const id = el.dataset.libraryGame;
      const row = stats?.find((s) => s.game === id),
        slot = saveStatus(id);
      const score = !linked
        ? find(id).genre
        : stats === undefined
          ? 'Loading stats…'
          : stats === null
            ? 'Stats unavailable'
            : row?.best_score == null
              ? 'No online score yet'
              : 'Best ' + Number(row.best_score).toLocaleString();
      const sessions = row?.launches ? Number(row.launches) + ' sessions' : '';
      const progress = row?.save_revision
        ? 'Cloud connected'
        : slot.local
          ? 'Local save'
          : slot.supported
            ? 'Cloud save available'
            : '';
      el.querySelector('[data-personal]').textContent = [score, sessions, progress]
        .filter(Boolean)
        .join(' · ');
    }
  }
  function render() {
    visible = filterPicks(catalog, picks, filter, query);
    for (const tab of root.querySelectorAll('[data-filter]'))
      tab.setAttribute('aria-pressed', tab.dataset.filter === filter);
    const count = visible.length;
    $('.found').textContent = count
      ? count +
        (count === 1 ? ' match' : ' matches') +
        (filter === 'recent' ? ' · Latest first' : ' · Tap a star to save a favorite')
      : query.trim()
        ? 'No matches in ' + tabs[filter] + '. Try another search.'
        : filter === 'favorites'
          ? 'Tap the star beside a game to save it here.'
          : 'Start a game to see it here.';
    const results = $('[data-search-results]');
    if (!count) {
      results.innerHTML = '<button class="btn" data-reset>SHOW ALL</button>';
      return;
    }
    if (filter === 'recent') {
      results.innerHTML = '<div class="pick-list">' + visible.map(card).join('') + '</div>';
    } else {
      results.innerHTML = ['Arcade Physics', 'Cabinets', 'Studio + Encore']
        .map((group) => {
          const items = visible.filter((g) => g.group === group);
          return items.length
            ? `<section class="pick-group ${group === 'Studio + Encore' ? 'music' : ''}"><h3>${group}</h3><div class="pick-list">${items.map(card).join('')}</div></section>`
            : '';
        })
        .join('');
    }
    refreshStats();
  }
  const destroy = bindSearch(
    root,
    (value) => {
      query = value;
      render();
    },
    closePanel,
  );
  $('#to-map').onclick = map;
  $('#library-account').onclick = account;
  if (linked) $('#library-lobbies').onclick = invites;
  root.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const data = b.dataset;
    if (data.filter) {
      filter = data.filter;
      render();
    }
    if (b.hasAttribute('data-reset')) {
      filter = 'all';
      $('#find-clear').click();
    }
    if (data.star) {
      const index = visible.findIndex((g) => g.id === data.star);
      if (!picks.toggle(data.star)) toast('DEVICE STORAGE UNAVAILABLE · CHANGES ARE TEMPORARY');
      if (filter === 'favorites') {
        render();
        const next = visible[Math.min(index, visible.length - 1)];
        (next ? $(`[data-star="${next.id}"]`) : $('[data-reset]')).focus({ preventScroll: true });
      } else {
        const on = picks.favorites.has(data.star);
        b.setAttribute('aria-pressed', on);
        b.title = (on ? 'Remove from' : 'Add to') + ' favorites';
        b.textContent = on ? '★' : '☆';
      }
    }
    if (data.libraryPlay) play(data.libraryPlay);
    if (data.libraryBoard) board(data.libraryBoard);
    if (data.librarySave) save(data.librarySave);
  };
  return {
    destroy,
    update(rows) {
      stats = Array.isArray(rows) ? rows : null;
      refreshStats();
    },
  };
}
