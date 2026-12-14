// Search the labels players see and the names they use when asking for a game.
const aliases = {
  cedar: 'cedar rapids candy puzzle match 3 match three match-3 daily dash river rush',
  strays: 'street light stray raccoon racoon cat fox opossum possum rook fig ember midge animals alley platformer',
  bslam: 'hoops shootout basketball rack rush',
  golf: 'cedar rapids crcc elmcrest swing daily three',
  hockey: 'air hockey puck',
  roller: 'skeeball skee ball alley',
  bowling: 'pins lane',
  pool: 'billiards eight ball',
  claw: 'crane plush prizes',
  beats: 'drum machine beats sequencer',
  keys88: 'piano keyboard',
  vocals: 'mic microphone singing',
  kit: 'drums drumset',
  guitar: 'guitar chords webcam',
  wax: 'turntable records dj',
  steps: 'dance rhythm',
  lasertag: 'laser tag lazer tag',
  prizes: 'store shop rewards gear',
  closet: 'clothes avatar wardrobe outfits',
  cruizin: 'driving cars i380',
  vendetta: 'versus fighter',
  guerilla: 'gorilla',
  scores: 'scores rankings',
};
const normalize = (value) =>
  String(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export function matches(query, { id, title, genre, group }) {
  const words = normalize(query).split(' ');
  const name = normalize([title, genre, group, aliases[id]].join(' '));
  const compact = name.replaceAll(' ', '');
  return words.every((word) => name.includes(word) || compact.includes(word));
}

export function selections(store, player, catalog) {
  const key = 'bba-picks-v1:' + (player || 'guest');
  const ids = new Set(catalog.map((item) => item.id));
  const stored = store.get(key);
  const clean = (list) => (Array.isArray(list) ? [...new Set(list.filter((id) => ids.has(id)))] : []);
  const favorites = new Set(clean(stored?.favorites));
  const recent = clean(stored?.recent).slice(0, 8);
  function save() {
    store.set(key, { favorites: [...favorites], recent });
    return store.get(key);
  }
  return {
    favorites,
    recent,
    toggle(id) {
      if (!ids.has(id)) return false;
      if (!favorites.delete(id)) favorites.add(id);
      const saved = save();
      return (
        Array.isArray(saved?.favorites) &&
        saved.favorites.length === favorites.size &&
        saved.favorites.every((x) => favorites.has(x))
      );
    },
    played(id) {
      if (!ids.has(id) || recent[0] === id) return;
      const index = recent.indexOf(id);
      if (index !== -1) recent.splice(index, 1);
      recent.unshift(id);
      if (recent.length > 8) recent.pop();
      save();
    },
  };
}

export function filterPicks(catalog, picks, filter, query) {
  const items =
    filter === 'recent'
      ? picks.recent.map((id) => catalog.find((item) => item.id === id)).filter(Boolean)
      : filter === 'favorites'
        ? catalog.filter((item) => picks.favorites.has(item.id))
        : catalog;
  return items.filter((item) => matches(query, item));
}

export function searchBox(prompt) {
  return `<div class="find-row"><input id="find-game" type="search" autocomplete="off" maxlength="64" placeholder="${prompt}" aria-label="${prompt}">
    <button class="btn" id="find-clear" hidden>CLEAR</button></div>`;
}

// Do not focus the input on open. This keeps a phone's keyboard off the games.
export function bindSearch(root, update, close) {
  const input = root.querySelector('#find-game'),
    clear = root.querySelector('#find-clear');
  const sync = () => {
    clear.hidden = !input.value;
    update(input.value);
  };
  clear.onclick = () => {
    input.value = '';
    sync();
    input.focus();
  };
  input.oninput = sync;
  root.onkeydown = (e) => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/' && e.target !== input) {
      e.preventDefault();
      input.focus();
    }
    if (e.target !== input) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (input.value) clear.click();
      else close();
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      root.querySelector('[data-search-results] :is([data-library-play], [data-go], [data-reset])')?.focus();
    }
  };
  sync();
  return () => {
    root.onkeydown = null;
  };
}
