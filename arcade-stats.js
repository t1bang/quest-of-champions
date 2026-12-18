// Fixed, numeric events only. The host tracker handles consent, identity and transport.
// Existing standalone games already send play events. Only bridge the newer games here.
const cabinets = new Set(['midas','strays','bslam','nameless','golf','cedar','bbvs','cacheout']);
const roster=new Set(["tone", "windsay", "dachaman", "streetguy", "saan", "unclu", "jory", "uncridikolous", "tufflaun", "tonyt", "ikemidas", "zaya", "jlimm", "aelo", "rich", "loukane", "jkilla", "roro", "mills", "jbooth", "baetresy", "amtrak", "bigd", "klazik", "silence", "aliciamonee", "neil", "malachi", "tevin", "royce", "skinny", "ember", "djbryan", "nate", "chapis", "chichi", "bfields", "djcommando", "beezy", "ti", "jay"]);
const circuit = new Set(['bot','pilot','peg']);
const modes = new Set(['duel','solo','rack','classic','spotlight','relay','bots','friends',
  'arcade','chill','pro','practice','daily','local','online']);
const valid = v => Number.isInteger(v) && v >= 0 && v <= 1e7;
export function createGameStats(emit) {
  const active = new Set();
  function report(id,kind,value) {
    if (value !== undefined && !valid(value)) return;
    try { emit(id,kind,value); } catch {} // analytics must never interrupt play
  }
  function start(id,mode) {
    active.add(id);
    report(id,'play');
    if (modes.has(mode)) report(id,'mode:'+mode);
  }
  function finish(id,score,details={}) {
    if (!active.delete(id)) return;
    report(id,'round_end',score);
    for (const [kind,n] of Object.entries(details)) if (valid(n)) report(id,kind,n);
  }
  function physicsEnd(id,score,m) {
    if(id==='pool') return finish(id,m.duel ? undefined : score,{pocketed:m.sunk,shots:m.count});
    if(id==='bowling') return finish(id,score,{strike_frames:m.frames.filter(frame=>frame[0]===10).length});
    finish(id,score);
  }
  function cabinet(id,d) {
    if (!cabinets.has(id)) return;
    if (d.bba==='score' && valid(d.score) && ['cedar','strays','golf'].includes(id)) report(id,'result',d.score);
    if (d.v!==1 || d.game!==id) return;
    if (d.bba==='activity' && (id==='midas'||id==='strays')) {
      const {kind,stage,score}=d.event||{};
      if (!valid(stage)||stage<1||stage>100) return;
      // A start here is one playable stage, never a pause/resume or preview.
      if (kind==='level_start') { start(id); report(id,kind,stage); }
      if (kind==='level_complete' && active.has(id)) { report(id,kind,stage); finish(id); }
      if (kind==='game_over' || kind==='victory') {
        active.delete(id);
        report(id,kind,stage);
        if (id==='midas' && valid(score)) report(id,'result',score);
      }
    }
    if (d.bba!=='stats') return;
    if (id==='cacheout') {
      // One event stream per raid. A local team shares one extraction result.
      if (d.action==='start' && !active.has(id) && ['solo','local','online'].includes(d.mode)) start(id,d.mode);
      if (d.action==='finish' && valid(d.score) && d.score<=1000000 && d.won===(d.score>0)) {
        finish(id,d.score,{wins:Number(d.won),raid_kos:d.knockouts,raid_bosses:d.bosses,raid_chain:d.streak});
      }
      return;
    }
    if (id==='bbvs') {
      // One play per CPU match. The score message is for the leaderboard only.
      if (d.action==='start' && d.mode==='solo') {
        start(id,'solo');
        if(roster.has(d.fighter))report(id,'pick:'+d.fighter);
        if(roster.has(d.opponent))report(id,'cpu:'+d.opponent);
        if(valid(d.arena)&&d.arena<6)report(id,'arena:'+d.arena);
      }
      if (d.action==='finish' && valid(d.score) && d.score<=1000000) {
        const detail={fight_rounds:d.rounds,fight_damage:d.damage};
        if(typeof d.won==='boolean'){
          detail.wins=Number(d.won);
          if(roster.has(d.fighter))detail['outcome:'+d.fighter]=Number(d.won);
        }
        finish(id,d.score,detail);
      }
      return;
    }
    if (id==='golf') {
      if (d.action==='start') start(id,d.mode);
      if (!active.has(id)) return;
      if (d.action==='camera') report(id,'swing_camera');
      if (d.action==='hole' && valid(d.strokes) && d.strokes<=50) report(id,'hole',d.strokes);
      if (d.action==='finish') finish(id);
    }
    if (id==='bslam'||id==='nameless') {
      if (d.action==='start') start(id,d.mode);
      if (d.action==='finish' && valid(d.score)) {
        const detail=id==='bslam' && valid(d.hits) && valid(d.shots) && d.hits<=d.shots
          ? {made:d.hits,shots:d.shots,best_streak:d.streak} : {};
        finish(id,d.score,detail);
      }
    }
  }
  return {start,finish,report,physicsEnd,cabinet,
    ready(id,ms){if(cabinets.has(id)) report(id,'ready',Math.round(ms));},
    exit(id){active.delete(id);},
    circuit(d) {
      if(d?.bba!=='stats'||d.v!==1||!circuit.has(d.game))return;
      if(d.action==='start')start(d.game,d.mode);
      if(d.action==='finish'&&valid(d.score)&&d.score<=100)finish(d.game,d.score);
    }
  };
}

// Foreground cabinet dwell, including menus. Not a claim of active gameplay.
// Count one explicit close per visit and pause while a tab is hidden.
export function createCabinetVisit(report, now=()=>performance.now()) {
  let started=null, elapsed=0, ended=false;
  return {
    visible(on) {
      if(ended)return;
      const at=now();
      if(started!==null)elapsed+=Math.max(0,at-started);
      started=on?at:null;
    },
    close() {
      if(ended)return;
      this.visible(false);
      ended=true;
      report(Math.min(28800,Math.round(elapsed/1000)));
    }
  };
}
