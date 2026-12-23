// BIG BANG ARCADE — everything you may want to change lives in this file.
// Leave a value as '' and the site shows that slot as "coming soon".

// Where a cabinet stands: by default the main back wall (six slots), then the East Wing.
// Add  room: 'east'  to put a game in the East Wing, or  hallSlot: 0-3  to pin it to the hallway.
export const GAMES = [
  { id: 'quest', title: 'Quest of Champions', genre: 'Action', color: '#ff2a3c',
    blurb: 'Grab the mic, collect the records and fight your way to the ring. The main event.',
    play: 'games/quest-of-champions/',   // link to the playable build
    trailer: '',                         // YouTube link for the real trailer (the built-in one plays until then)
    art: 'assets/qoc-title.jpg', poster: 'assets/qoc-play.jpg',
    shots: ['assets/qoc-title.jpg', 'assets/qoc-play.jpg'] },
  { id: 'vendetta', title: 'T1 Versus', genre: 'Fighting', color: '#ffb400', trim: '#d2142a',
    blurb: '32 fighters, 14 arenas. Climb the ladder, throw rivals through the scenery and finish the round.',
    play: 'https://t1game.chucksi.com/?v=0.17', trailer: '',  // bump v when a big update ships so nobody gets a saved copy
    cab: 'assets/cabs/versus',           // cabinet art wrap: -marquee, -screen, -side, -panel, -base, -coin
    art: 'assets/cabs/versus-cabinet.jpg',
    shots: ['assets/cabs/versus-play-throw.jpg', 'assets/cabs/versus-play-super.jpg', 'assets/cabs/versus-play-select.jpg', 'assets/cabs/versus-play-finish.jpg', 'assets/cabs/versus-play-dread.jpg', 'assets/cabs/versus-play-hit.jpg'] },
  { id: 'guerilla', title: 'Gorilla City 2032', genre: 'Open World', color: '#35e06f', trim: '#16a08e',
    blurb: 'The whole city is yours. Go anywhere, run everything.',
    play: 'https://gorillacity.bigbangarcade.com/', trailer: '',
    cab: 'assets/cabs/gorilla',
    art: 'assets/cabs/gorilla-cabinet.jpg',
    shots: ['assets/cabs/gorilla-screen.jpg', 'assets/cabs/gorilla-cabinet.jpg'] },
  { id: 'gamerboy', title: 'Gamer Boyz', genre: 'Adventure', color: '#3ea8ff',
    blurb: 'Tone Da Boss and Entre Luché run, jump and grab records in a handheld side-scroller synced to the song.',
    play: 'https://gamer-boyz.vercel.app', trailer: '',
    art: 'assets/gamerboyz-cover.jpg',
    shots: ['assets/gamerboyz-cover.jpg'] },
  { id: 'blankman', title: 'Blankman: The Game', genre: 'Beat ’em up', color: '#ffcf24', trim: '#ef2638', hallSlot: 2,
    blurb: 'A homemade hero. Eight comic-book stages, mob battles, gadgets, and a wild Blankmobile rail run. Keyboard, touch, and controller ready.',
    play: 'games/blankman/', trailer: '', cab: 'assets/cabs/blankman', frontArt: 'assets/cabs/blankman-front.jpg',
    art: 'assets/cabs/blankman-side.jpg',
    shots: ['assets/cabs/blankman-screen.jpg', 'assets/cabs/blankman-play.jpg', 'assets/cabs/blankman-cabinet.jpg'] },
  { id: 'cruizin', title: 'Cruizin IA', genre: 'Racing', color: '#ff7a1a', style: 'racer', hallSlot: 0,   // twin sit-down racer, in the hallway
    blurb: 'Cedar Rapids in 3D. Run the I-380 S-curve sprint, then take the exit and roam downtown on wheels, on foot or on a board. Keyboard on a computer, touch controls on a phone (turn it sideways).',
    play: 'https://cruizin.chucksi.com/', trailer: '',
    art: 'assets/cruizin-cover.jpg',
    shots: ['assets/cruizin-cover.jpg'] },
  { id: 'tiny', title: 'Tiny Prompters: Rocket Escape', genre: 'Platformer', color: '#31e1ff', trim: '#ffd23e', room: 'east',   // East Wing
    blurb: 'A retro rocket platformer with Astra, Rivet and Quark. Climb each planet, grab the fuel cells and blast off before the danger rises. Five planets. Keyboard, touch or controller.',
    play: 'games/tiny-prompters/', trailer: '',
    art: 'assets/tiny-prompters-cover.jpg',
    shots: ['assets/tiny-prompters-cover.jpg', 'assets/tiny-prompters-play.jpg'] },
  { hallSlot: 1, model: 'hoops', fit: 'h', id: 'bslam', title: 'Basketball Slam', color: '#ffd23e', song: 'Slam', file: 'assets/audio/slam.mp3', art: 'assets/slam-cover.jpg',
    genre: 'Sports', play: 'games/basketball-slam/', trailer: '', shots: ['assets/slam-cover.jpg'],
    blurb: 'Race the 30-second clock, pass the court to a friend or try Rack Rush. Five racks, 25 shots and double points on every gold ball.' },
  { id: 'midas', title: 'Midas Kong', genre: 'Platformer', color: '#ff4697', trim: '#ffb634', backRight: true, singleStick: true,
    blurb: 'Climb six Iowa stages, dodge Ike’s kegs and reach the mic. Play the tour or chase a high score in Endless. Move with arrows or WASD, jump with Space and drop the mic with X. Touch and gamepad supported.',
    play: 'games/midas-kong/', trailer: 'games/midas-kong/preview.mp4',
    cab: 'assets/cabs/midas', art: 'assets/cabs/midas-cover.jpg', cabinetPhoto: 'assets/cabs/midas-cabinet.jpg',
    shots: ['assets/cabs/midas-cover.jpg', 'assets/cabs/midas-screen.jpg'] },
  { room: 'east', style: 'golf', id: 'golf', title: 'Big Bang Golf', color: '#35e06f', genre: 'Sports',
    play: 'games/golf/', trailer: '', art: 'games/golf/cover.jpg', shots: ['games/golf/cover.jpg'],
    blurb: 'Play the Cedar Rapids Tour in 3D, invite up to three friends or take on Daily Three. Swing with a tap, Space or an optional webcam.' },
  { id: 'strays', title: 'Streetlight Strays', genre: 'Adventure', room: 'east', wingBackRight: true,
    color: '#ffba54', trim: '#76f5bf', singleStick: true, stickColor: '#76f5bf',
    blurb: 'Four hungry animals. Three districts. One night to bring breakfast home. Run with arrows or WASD, jump with Space and hold E to search. Touch controls on mobile.',
    play: 'games/streetlight-strays/', trailer: 'games/streetlight-strays/preview.mp4',
    cab: 'assets/cabs/strays', art: 'assets/cabs/strays-cover.jpg', cabinetPhoto: 'assets/cabs/strays-cabinet.jpg',
    shots: ['assets/cabs/strays-cover.jpg', 'assets/cabs/strays-screen.jpg'] },
];

// Coming-soon games in the hallway. "file" = the song that plays when a player walks up
// (an MP3 address); "art" = the song artwork used as the cover for now.
// Preserve floor slots when a prebuilt machine becomes playable in the lobby.
export const MACHINES = [
  // Machines that are 3D models (assets/models/<model>.glb). hallSlot 0-5 = back room side walls, 6-7 = either side of the vault;
  // floor: true = a free spot on the main floor's back wall. fit: 'h' sizes the model by height instead of width.
  { hallSlot: 4, model: 'punch', fit: 'h', id: 'punch', title: 'Knockout Punch', color: '#ff2a3c', song: '', file: '', art: '' },
  { hallSlot: 5, model: 'whack', id: 'whack', title: 'Bot Bopper', color: '#35e06f', song: '', file: '', art: '' },
  { hallSlot: 6, model: 'cockpit', id: 'starpilot', title: 'Star Pilot', color: '#3ea8ff', song: '', file: '', art: '' },
  { hallSlot: 7, model: 'moto', id: 'moto', title: 'Moto Rush', color: '#ff7a1a', song: '', file: '', art: '' },
  { floor: true, model: 'roller', physics: true, id: 'roller', title: 'Big Bang Roll', color: '#ffc93a', song: '', file: '', art: '' },
  { hallSlot: 3, id: 'toptier', title: 'Top Tier Wrestling', color: '#ff2a3c', song: 'Everything Top Tier, Everything Critical', file: '', art: '' },
  // East Wing machines. "style" picks the cabinet shape (see cabs.js): racer, golf, dance, pinball, claw.
  // The titles are working names: change them here and every sign updates.
  { room: 'east', style: 'dance', id: 'dance', title: 'T1 Dance Off', color: '#ff4fd8', song: '', file: '', art: '' },
  { room: 'east', style: 'pinball', id: 'pinball', title: 'Big Bang Pinball', color: '#b06cff', song: '', file: '', art: '' },
  { room: 'east', style: 'claw', physics: true, id: 'claw', title: 'Prize Claw', color: '#ff4fd8', song: '', file: '', art: '' },
];

// Big Bang Vault videos. Paste each YouTube link; until then the button opens a YouTube search.
export const VAULT = [
  { title: 'Big Bang - Spongebob Ready', link: 'https://www.youtube.com/watch?v=1AdMNkB8_qo' },
  { title: 'Big Bang - Polo', link: 'https://www.youtube.com/watch?v=ihnmObSXUAY' },
  { title: 'Big Bang - Hustlin Everyday featuring Wiz Khalifa', link: 'https://www.youtube.com/watch?v=gQofUolJ0Xs' },
  { title: 'Big Bang - Holster featuring Young Buck', link: 'https://www.youtube.com/watch?v=88MDfkaVc2E' },
];

// Sign in with Google / Facebook (Supabase Auth). Turn the providers on in the Supabase project first.
export const SOCIAL_AUTH = { url: 'https://tdjvnhuygpobdcmhlcms.supabase.co', key: 'sb_publishable_hQBcSsJqxa9vLTCAwx2W-w_ZlZDVMxy' };

// Video wall: this YouTube video plays on the big screen in the main room, and its sound is the
// room's sound. Leave it '' to go back to the room music below.
export const WALL_VIDEO = 'https://www.youtube.com/watch?v=3GKCej6kxc4';
// The same song as an MP3. On phones that will not start the video with sound, this plays instead
// (the video still shows, silent). Leave '' to use the lobby music below until the MP3 is added.
export const WALL_SONG = '';

// Original ElevenLabs 8-bit lobby theme, take 1.
export const BGM = 'assets/audio/big-bang-elevenlabs-take-1.mp3';

// Jukebox playlist: paste the YouTube / YouTube Music playlist link here and the jukebox
// plays the real songs in a built-in player.
export const JUKEBOX_PLAYLIST = '';

// Jukebox. "yt" is the YouTube video id of each song; they play inside the arcade.
const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent('Tone Da Boss ' + q);
export const SONGS = [
  { title: 'Spongebob Ready', yt: '1AdMNkB8_qo' },
  { title: 'Polo', yt: 'ihnmObSXUAY' },
  { title: 'Iowa City', yt: '4LPmJ98cW1Y' },
  { title: 'Vodka Sam', yt: 'SkN7nG0uYos' },
  { title: 'Gimme My Ring', yt: 'begAKL1vLKQ' },
  { title: 'Champions', yt: 'aKII61tbGk4' },
  { title: 'Victory Lap', yt: '5ffjcVkjQiI' },
  { title: 'Showtime', yt: '_beib350hDc' },
];
export const MUSIC_PAGES = [
  ['Spotify', 'https://open.spotify.com/artist/0INF89wwzGt2GtRrUKrhii'],
  ['Apple Music', 'https://music.apple.com/us/artist/tone-da-boss/318112377'],
  ['SoundCloud', 'https://m.soundcloud.com/tonedaboss'],
];

// Voluntary support is independent of the token store. Donors enter the amount on PayPal.
const donateParams = new URLSearchParams({
  cmd: '_donations',
  business: 'chuckgptx@gmail.com',
  item_name: 'Big Bang Arcade',
  currency_code: 'USD',
});
export const DONATE = [['DONATE WITH PAYPAL', 'https://www.paypal.com/cgi-bin/webscr?' + donateParams]];

export const SOCIALS = {
  'T1 Entertainment': [
    ['Instagram', ''], ['Facebook', ''], ['YouTube', ''], ['TikTok', ''], ['X', ''],
  ],
  'ChuckYouSuck': [
    ['Instagram', 'https://www.instagram.com/chuckyousuck'],
    ['Facebook', 'https://www.facebook.com/chuckyousuck'],
    ['YouTube', 'https://www.youtube.com/@chuckyousuck'],
    ['TikTok', 'https://www.tiktok.com/@chuckyousuck'],
    ['X', 'https://x.com/chuckyousuck'],
  ],
};

// How to claim a real prize (shown with the claim code).
export const CLAIM_HELP = 'We email your code to you. For merch, reply to that email with your size and shipping address.';


export const SOON = MACHINES.filter(g => !g.physics);