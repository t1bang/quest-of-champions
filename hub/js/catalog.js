// Every game in both arcades, in one list. Add a row when a game launches: the floor, the lists, the search and the
// signal check all read from here. A game that starts reporting without a row still shows up, marked "new".
//   site: main = a cabinet in the main arcade, lobby = a game built into the lobby, live = live.bigbangarcade.com
//   unit: what one "start" means for this game      art: art/<id>.webp      word: names people use when they search
export const GAMES = [
  { id: 'quest', name: 'Quest of Champions', site: 'main', color: '#d9262b', kind: 'Action', url: 'https://bigbangarcade.com/games/quest-of-champions/' },
  { id: 'cruizin', name: 'GTA380', site: 'main', color: '#ef6c12', kind: 'Open world', url: 'https://gta380.com/', word: 'cruizin ia gta 380 cedar rapids driving' },
  { id: 'vendetta', name: 'T1 Versus', site: 'main', color: '#c97a00', kind: 'Fighting', url: 'https://t1game.chucksi.com/', word: 'vendetta t1 vs' },
  { id: 'guerilla', name: 'Gorilla City 2032', site: 'main', color: '#1f9d4d', kind: 'Open world', url: 'https://gorillacity.bigbangarcade.com/', word: 'guerilla gorilla' },
  { id: 'bbvs', name: 'Big Bang Vs.', site: 'main', color: '#e84a24', kind: 'Fighting', url: 'https://bigbangarcade.com/games/big-bang-vs/', unit: 'matches', word: 'big bang versus fighters' },
  { id: 'gamerboy', name: 'Gamer Boyz', site: 'main', color: '#2f7fd6', kind: 'Adventure', url: 'https://gamer-boyz.vercel.app/' },
  { id: 'cacheout', name: 'Cache Out', site: 'main', color: '#0f938e', kind: 'Extraction', url: 'https://bigbangarcade.com/games/cache-out/', unit: 'raids' },
  { id: 'midas', name: 'Midas Kong', site: 'main', color: '#b02d9a', kind: 'Platformer', url: 'https://bigbangarcade.com/games/midas-kong/', unit: 'stages' },
  { id: 'blankman', name: 'Blankman', site: 'main', color: '#c98f00', kind: 'Beat ’em up', url: 'https://bigbangarcade.com/games/blankman/' },
  { id: 'bslam', name: 'Basketball Slam', site: 'main', color: '#d97a06', kind: 'Sports', url: 'https://bigbangarcade.com/games/basketball-slam/', unit: 'rounds', word: 'hoops slam' },
  { id: 'golf', name: 'Big Bang Golf', site: 'main', color: '#24995c', kind: 'Sports', url: 'https://bigbangarcade.com/games/golf/', unit: 'rounds' },
  { id: 'strays', name: 'Streetlight Strays', site: 'main', color: '#178f78', kind: 'Adventure', url: 'https://bigbangarcade.com/games/streetlight-strays/', unit: 'stages', word: 'raccoon fox possum cat' },
  { id: 'cedar', name: 'Cedar Crush', site: 'main', color: '#dd3f76', kind: 'Match three', url: 'https://crush.chucksi.com/', unit: 'games' },
  { id: 'tiny', name: 'Tiny Prompters', site: 'main', color: '#1590c0', kind: 'Platformer', url: 'https://bigbangarcade.com/games/tiny-prompters/', word: 'rocket escape' },

  { id: 'pool', name: 'Pool', site: 'lobby', color: '#1f9d62', kind: 'Lobby game', unit: 'racks' },
  { id: 'hockey', name: 'Air Hockey', site: 'lobby', color: '#e8503f', kind: 'Lobby game', unit: 'matches' },
  { id: 'darts', name: 'Darts', site: 'lobby', color: '#c0262b', kind: 'Lobby game', unit: 'games' },
  { id: 'bowling', name: 'Bowling', site: 'lobby', color: '#5b3bd6', kind: 'Lobby game', unit: 'games' },
  { id: 'roller', name: 'Big Bang Roll', site: 'lobby', color: '#6a45dd', kind: 'Lobby game', unit: 'games', word: 'skee ball' },
  { id: 'claw', name: 'Prize Claw', site: 'lobby', color: '#e2487d', kind: 'Lobby game', unit: 'tries' },
  { id: 'shootem', name: 'Big Bang Shoot’Em', site: 'lobby', color: '#e8780c', kind: 'Lobby game', unit: 'shots', word: 'hoops basketball' },
  { id: 'lasertag', name: 'Laser Tag', site: 'lobby', color: '#6d9a00', kind: 'Lobby game', unit: 'matches' },
  { id: 'bot', name: 'Bot Bopper', site: 'lobby', color: '#4f9a26', kind: 'Lobby game', unit: 'rounds', word: 'whack' },
  { id: 'pilot', name: 'Star Pilot', site: 'lobby', color: '#2f62e0', kind: 'Lobby game', unit: 'rounds' },
  { id: 'peg', name: 'Peg Rush', site: 'lobby', color: '#5b3bd6', kind: 'Lobby game', unit: 'rounds' },
  { id: 'steps', name: 'Neon Steps', site: 'lobby', color: '#e2487d', kind: 'Music', unit: 'dances', word: 'dance' },
  { id: 'beats', name: 'Beat Lab', site: 'lobby', color: '#c0262b', kind: 'Music', unit: 'sessions', word: 'drum machine' },
  { id: 'keys88', name: 'Studio Keys', site: 'lobby', color: '#1590c0', kind: 'Music', unit: 'sessions', word: 'piano' },
  { id: 'kit', name: 'Drum Kit', site: 'lobby', color: '#d97a06', kind: 'Music', unit: 'sessions' },
  { id: 'guitar', name: 'Guitar Coach', site: 'lobby', color: '#b5222b', kind: 'Music', unit: 'sessions' },
  { id: 'vocals', name: 'Mic Check', site: 'lobby', color: '#7a6fa8', kind: 'Music', unit: 'sessions', word: 'singing' },
  { id: 'wax', name: 'Vinyl Flip', site: 'lobby', color: '#6a45dd', kind: 'Music', unit: 'sessions', word: 'dj encore lounge' },
  { id: 'nameless', name: 'The Blade With No Name', site: 'lobby', color: '#7a6fa8', kind: 'Secret', unit: 'games', word: 'sword hidden' },

  { id: 'live-last-showing', name: 'Last Showing', site: 'live', color: '#c4302b', kind: 'LIVE original', url: 'https://live.bigbangarcade.com/studio?game=last#gift-lab', slug: 'last' },
  { id: 'live-one-of-one', name: 'One of One', site: 'live', color: '#d8482a', kind: 'LIVE original', url: 'https://live.bigbangarcade.com/studio?game=one#gift-lab', slug: 'one' },
  { id: 'live-toothbrush-tunnel', name: 'Toothbrush Tunnel', site: 'live', color: '#4a6a8a', kind: 'LIVE original', url: 'https://live.bigbangarcade.com/studio?game=tunnel#gift-lab', slug: 'tunnel', word: 'prison' },
  { id: 'live-rush-hour', name: 'Rush Hour 2032', site: 'live', color: '#a8437f', kind: 'LIVE original', url: 'https://live.bigbangarcade.com/studio?game=rush#gift-lab', slug: 'rush' },
  { id: 'live-night-shift', name: 'Night Shift', site: 'live', color: '#5b3bd6', kind: 'LIVE original', url: 'https://live.bigbangarcade.com/studio?game=night#gift-lab', slug: 'night' },
  { id: 'live-big-bang-vs', name: 'Big Bang Vs. LIVE', site: 'live', color: '#e84a24', kind: 'LIVE version', url: 'https://live.bigbangarcade.com/studio?game=vs#gift-lab', slug: 'vs' },
  { id: 'live-t1-versus', name: 'T1 Versus LIVE', site: 'live', color: '#c97a00', kind: 'LIVE version', url: 'https://live.bigbangarcade.com/studio?game=t1#gift-lab', slug: 't1' },
  { id: 'live-cedar-crush', name: 'Cedar Crush LIVE', site: 'live', color: '#dd3f76', kind: 'LIVE version', url: 'https://live.bigbangarcade.com/studio?game=cedar#gift-lab', slug: 'cedar' },
  { id: 'live-gta380', name: 'GTA380 LIVE', site: 'live', color: '#ef6c12', kind: 'LIVE version', url: 'https://live.bigbangarcade.com/studio?game=gta#gift-lab', slug: 'gta' },
  { id: 'live-golf', name: 'Golf LIVE', site: 'live', color: '#24995c', kind: 'LIVE version', url: 'https://live.bigbangarcade.com/studio?game=golf#gift-lab', slug: 'golf' },
  { id: 'live-basketball', name: 'Basketball LIVE', site: 'live', color: '#d97a06', kind: 'LIVE version', url: 'https://live.bigbangarcade.com/studio?game=slam#gift-lab', slug: 'slam' },
];
// Places that count visitors but are not games.
export const PAGES = [
  { id: 'arcade', name: 'The lobby', site: 'main', page: true, color: '#e5382f', url: 'https://bigbangarcade.com/' },
  { id: 'live-home', name: 'LIVE home page', site: 'live', page: true, color: '#2f5bff', url: 'https://live.bigbangarcade.com/' },
  { id: 'live-creator-studio', name: 'Creator Studio', site: 'live', page: true, color: '#2f5bff', url: 'https://live.bigbangarcade.com/studio' },
];
// Extra lists a game keeps beside its own: detail for that game, never a game of its own.
export const CHANNELS = { gta380: 'cruizin', gta380_radio: 'cruizin', gta380_cast: 'cruizin', gta380_tricks: 'cruizin', gta380_street: 'cruizin', gta380_money: 'cruizin', gta380_health: 'cruizin', gta380_build: 'cruizin', gta380_title: 'cruizin', 'live-stream': 'live-creator-studio' };
export const SITE = { main: 'Main arcade', lobby: 'Lobby games', live: 'LIVE' };

const all = [...GAMES, ...PAGES], index = Object.fromEntries(all.map(g => [g.id, g]));
const pretty = id => id.replace(/^live-/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) + (id.startsWith('live-') ? ' LIVE' : '');
// A game nobody has added here yet still gets a name, a colour and a place in the lists.
export const game = id => index[id] || (index[id] = { id, name: pretty(id), site: id.startsWith('live-') ? 'live' : 'main', color: '#6b5a86', kind: 'New game', fresh: true });
export const isGame = id => !CHANNELS[id] && !game(id).page;
export const bySlug = slug => GAMES.find(g => g.slug === slug);
export const art = g => g.fresh || g.page || g.id === 'nameless' ? null : `art/${g.id}.webp`;

// ---------- what each game should be sending ----------
// The signal check compares these with what has really arrived.
export const SIGNALS = [
  ['visit', 'Visits', 'Someone opened it'], ['start', 'Starts', 'Someone started playing'], ['time', 'Play time', 'How long they play'],
  ['load', 'Load speed', 'How long it takes to open'], ['fps', 'Smoothness', 'Frames per second'], ['error', 'Crash watch', 'Errors would be counted'], ['result', 'Results', 'Scores, wins, stages or rounds'],
];
// Lobby games open inside the lobby, so there is no separate page to load or crash.
export const expects = g => g.page ? ['visit', 'load'] : g.site === 'lobby' ? ['visit', 'start', 'time', 'result'] : g.site === 'live' ? ['visit', 'start', 'time', 'load', 'fps', 'error'] : ['visit', 'start', 'time', 'load', 'fps', 'error', 'result'];

// Counting that was added later. Until a game has had a few visits since that day, a missing signal is waited for, not reported.
const ADDED = '2026-12-27', COUNTER = ['golf', 'bslam', 'midas', 'strays', 'bbvs', 'cacheout', 'cedar'];
export const since = (g, s) => (COUNTER.includes(g.id) && ['start', 'time', 'load', 'fps'].includes(s)) || (g.site === 'lobby' && s === 'time') ? ADDED : null;

// ---------- fighters, places and other names that arrive as short ids ----------
export const FIGHTERS = { tone: 'Tone Da Boss', windsay: 'Kirsten', dachaman: 'DaChaman', streetguy: 'Street Guy', saan: 'Saan', unclu: 'Unc Lu', jory: 'Jory', uncridikolous: 'Unc Ridikolous', tufflaun: 'Tuff Laun', tonyt: 'Tony T.', ikemidas: 'Ike Midas', zaya: 'Zaya', jlimm: 'JLimm', aelo: 'Aelo', rich: 'Rich', loukane: 'Lou Kane', jkilla: 'JKilla', roro: 'RoRo', mills: 'Mills', jbooth: 'J Booth', baetresy: 'Bae Tresy', amtrak: 'Amtrak', bigd: 'Big D', klazik: 'Klazik', silence: 'Silence', aliciamonee: 'Alicia Monee', neil: 'Neil Da Ruler', malachi: 'Malachi', tevin: 'Tevin Jones', royce: 'Royce', skinny: 'Skinny', ember: 'Ember Rae', djbryan: 'DJ Bryan Lee', nate: 'Nate the Dealer', chapis: 'Chapis', chichi: 'Chichi', bfields: 'B', djcommando: 'DJ Commando', beezy: 'Beezy', ti: 'TI', jay: 'Jay' };
// Where each fighter's face sits in art/fighters.webp, seven to a row.
export const FACES = 'aelo aliciamonee amtrak baetresy beezy bfields bigd chapis chichi dachaman djbryan djcommando ember ikemidas jay jbooth jkilla jlimm jory klazik loukane malachi mills nate neil rich roro royce saan silence skinny streetguy tevin ti tone tonyt tufflaun unclu uncridikolous windsay zaya'.split(' ');
export const ARENAS = ['Skywalk', 'Jim’s Foods', 'May’s Island', 'Quaker Oats', 'Riverside', 'Westdale'];
export const AREAS = { i380: 'I-380', mays_island: 'May’s Island', cedar_crossing: 'Cedar Crossing Casino', kingston_yard: 'Kingston Yard', mcgrath_amphitheatre: 'McGrath Amphitheatre', police_hq: 'Police HQ', downtown: 'Downtown', quaker_oats: 'Quaker Oats', powerhouse: 'Alliant PowerHouse', riverfront: 'Riverfront', newbo: 'NewBo', medical_district: 'Medical District', st_lukes: 'St. Luke’s', coe_college: 'Coe College', northeast: 'Northeast', cedar_lake: 'Cedar Lake', west_side: 'West Side', south_side: 'South Side' };
export const RESIDENTS = { neil: 'Neil', 'tone-da-boss': 'Tone Da Boss', 'tony-t': 'Tony T', 'ike-midas': 'Ike Midas', 'afro-chuck': 'Afro Chuck', 'nate-the-dealer': 'Nate', jorel: 'Jorel', 'dj-bryan-lee': 'DJ Bryan Lee' };
export const CARS = { sedan80: '’80s sedan', policesuv: 'Police SUV', citybus: 'City bus', futurecar: 'Future car', classic2: 'Classic 2', classic3: 'Classic 3', armored: 'Armored truck', sport: 'Sports car' };
export const ROOMS = { main: 'Main floor', wing: 'East Wing', hall: 'Game hall', arena: 'Arena', club: 'Club', lounge: 'Lounge', outside: 'Outside', laser: 'Laser Tag', kids: 'Kid Zone', daycare: 'Daycare', steps: 'Neon Steps', studio: 'Studio', encore: 'Encore', closet: 'Closet', theater: 'Theater', library: 'Library', chamber: 'Chamber' };
