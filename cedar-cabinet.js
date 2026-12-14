export const CEDAR = { id: 'cedar', title: 'Cedar Crush', genre: 'Match 3', room: 'east', wingFrontRight: true,
    color: '#ff6395', trim: '#ffc263',
    blurb: 'Swipe or tap two neighbors to match Cedar Rapids treats. Trigger River Rush, restore the city across 51 stops or chase a high score in Daily Dash.',
    play: 'https://crush.chucksi.com/?arcade=1', trailer: '',
    art: 'assets/cabs/cedar-cover.webp', cabinetPhoto: 'assets/cabs/cedar-cabinet.webp', touchscreen: 'assets/cabs/cedar-play.webp',
    shots: ['assets/cabs/cedar-level.webp', 'assets/cabs/cedar-crates.webp', 'assets/cabs/cedar-town.webp', 'assets/cabs/cedar-cover.webp'] };

// Wrap both sides, control deck, coin door and backlit arch from one cabinet photo.
// Each row specifies height, depth, then front and rear image points in the mural.
const profile = [
  [0,150, 640,1417,900,1300], [150,150, 642,970,905,960],
  [165,195, 645,933,905,927], [180,195, 655,887,906,881],
  [200,132, 703,832,907,823], [397,96, 746,277,908,345],
  [409,145, 748,245,907,316], [469,145, 749,95,904,235]
];
const uv = (...points) => points.map((v,i) => v / (i % 2 ? 1536 : 1024));

export function cedarCabinet(g, T, { quad, mat, solid, imgTex, glow, light, neon, add, handlers, cabinetLights }) {
  const plum = solid('#37102c', .32, .5), brass = solid(g.trim, .72, .55);
  const photo = imgTex(g.cabinetPhoto, 512, 1024);
  const wrap = mat(photo, { emis:.85, spec:.22 });
  const marquee = mat(photo, { emis:1, spec:.12 });
  const screen = mat(imgTex(g.touchscreen, 512, 1024), { emis:1, spec:.18 });
  screen.cabinet = marquee.cabinet = cabinetLights.get(T);
  for (let i = 1; i < profile.length; i++) {
    const [y,z,u,v,r,s] = profile[i], [Y,Z,U,V,R,S] = profile[i-1];
    for (const side of [-1,1]) {
      const x = 100 * side;
      quad(wrap,T,[x,y,z],[x,y,0],[x,Y,0],[x,Y,Z],uv(u,v,r,s,R,S,U,V));
      quad(brass,T,[x,y,z],[x*.95,y,z],[x*.95,Y,Z],[x,Y,Z]);
    }
    const face = (m, coords) => quad(m,T,[-95,y,z],[95,y,z],[95,Y,Z],[-95,Y,Z],coords);
    if (i === 1) face(wrap,uv(141,969,620,982,615,1417,152,1391));
    else if (i === 4) face(wrap,uv(183,839,644,847,608,928,125,900));
    else if (i !== 7) face(i === 3 ? brass : plum);
  }
  // Recessed portrait touchscreen on the inclined bezel.
  quad(brass,T,[-66,395,98],[66,395,98],[66,204,134],[-66,204,134]);
  quad(screen,T,[-61,391,100],[61,391,100],[61,209,135],[-61,209,135],[0,.147,1,.86]);
  quad(plum,T,[-100,469,0],[100,469,0],[100,469,145],[-100,469,145]);
  const arch = [[192,116,469],[280,103,470],[315,59,485],[398,30,493],
    [488,22,494],[574,43,487],[633,78,471],[709,84,469]];
  const edge = u => (u-192)*190/517-95;
  const foot = u => 239-(u-192)*15/517;
  for (let i = 1; i < arch.length; i++) {
    const [u,v,y] = arch[i-1], [U,V,Y] = arch[i];
    const x = edge(u), X = edge(U);
    quad(marquee,T,[x,y,145],[X,Y,145],[X,409,145],[x,409,145],uv(u,v,U,V,U,foot(U),u,foot(u)));
    quad(brass,T,[x,y,139],[X,Y,139],[X,Y,145],[x,y,145]);
  }
  glow(g.color,T,0,434,155,350,135);
  light(T,[0,255,255],g.color,1);
  quad(neon('MATCH 3',g.color),T,[-145,553,5],[145,553,5],[145,505,5],[-145,505,5]);
  add(g.id,'PLAY CEDAR CRUSH',T,200,195,494,()=>handlers.game(g));
}
