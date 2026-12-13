// Data shared between the physical stations, presence and the instrument panels.
export const TITLES = {
  beats:'Beat Lab', guitar:'Guitar Coach', keys88:'Studio Keys', kit:'Drum Kit', vocals:'Mic Check',
  wax:'Encore Lounge · Vinyl Flip', steps:'Neon Steps'
};
export const reactions = ['Great game!', 'Meet at the studio!', 'One more round?', 'Nice moves!', 'Join me for laser tag!'];
export function validBeat(b) {
  return !!b && Number.isInteger(b.bpm) && b.bpm>=60 && b.bpm<=180 &&
    Number.isInteger(b.swing) && b.swing>=0 && b.swing<=40 &&
    Array.isArray(b.rows) && b.rows.length===4 && b.rows.every(n=>Number.isInteger(n)&&n>=0&&n<=65535);
}
export function beatCopy(b) { return validBeat(b) ? {bpm:b.bpm,swing:b.swing,rows:b.rows.slice()} : null; }
export function stepSeconds(b, step) {return 15/b.bpm*(1+(step%2?-1:1)*b.swing/100);}
export function challenge(kind,seed,score) {
  return ['keys88','kit','guitar','steps','wax','vocals'].includes(kind) &&
    Number.isInteger(seed) && seed>0 && seed<2147483647 && Number.isInteger(score) && score>=0 && score<=99999;
}
export function sequence(seed) {
  let n=seed;
  return size=>{n=n*16807%2147483647;return Math.floor(size*n/2147483647)};
}
export const chords = [
  {name:'Em',frets:'022000',fingers:'023000'},
  {name:'G',frets:'320003',fingers:'210003'},
  {name:'C',frets:'x32010',fingers:'x32010'},
  {name:'D',frets:'xx0232',fingers:'xx0132'},
  {name:'Am',frets:'x02210',fingers:'x02310'},
  {name:'A',frets:'x02220',fingers:'x01230'}
];
export function pitches({frets}) {return [...frets].flatMap((v,i)=>v==='x'?[]:[+[40,45,50,55,59,64][i]+Number(v)]);}
