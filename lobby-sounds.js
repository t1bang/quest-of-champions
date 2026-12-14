// Tiny, gesture-unlocked lobby sounds. No downloads or per-frame audio nodes.
export function createLobbySounds() {
  let audio, master, enabled = true, lastStep = -1, lastHit = -1;
  function unlock() {
    if (!enabled) return;
    try {
      if (!audio) {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        master = audio.createGain();
        master.gain.value = 0.65;
        master.connect(audio.destination);
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch { enabled = false; }
  }
  function setEnabled(value) {
    enabled = value;
    if (master) master.gain.setTargetAtTime(value ? 0.65 : 0, audio.currentTime, 0.008);
  }
  function tone(hz, end, duration, level, delay = 0, type = 'triangle') {
    const at = audio.currentTime + delay;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + duration);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain).connect(master);
    osc.start(at);
    osc.stop(at + duration + 0.01);
  }
  function play(cue) {
    if (!enabled || audio?.state !== 'running' || document.hidden) return;
    if(cue==='ivory'||cue==='cue'||cue==='pocket'){
      if(cue==='ivory' && audio.currentTime-lastHit<.03)return;
      lastHit=audio.currentTime;
      if(cue==='pocket'){
        [210,145,94].forEach((f,i)=>tone(f,f*.8,.12,.15,i*.053));
      }else{
        const f=cue==='cue'?540:1030;
        tone(f,f*.81,.05,.14);tone(f*2.7,f*2,.022,.068);
        tone(f*.47,f*.32,.081,.065,.003,'sine');
      }
    } else if (['pins','rail','clack','tick'].includes(cue)) {
      if (audio.currentTime-lastHit < .05) return;
      lastHit=audio.currentTime;
      if(cue==='pins') [480,720,530,810].forEach((f,i)=>tone(f,130,.11,.075,i*.042));
      else tone(cue==='rail'?230:880,145,.08,.08);
    } else if (cue==='release') {
      tone(245,70,.18,.085);
    } else if (cue==='miss') {
      tone(320,110,.25,.08);
    } else if (cue==='win'||cue==='sink') {
      (cue==='win'?[523,659,784,1047]:[659,988]).forEach((f,i)=>tone(f,f,.18,.07,i*.07));
    } else if (cue === 'step') {
      if (audio.currentTime - lastStep < 0.21) return;
      lastStep = audio.currentTime;
      tone(150, 57, 0.09, 0.055);
      tone(455, 180, 0.034, 0.012);
    } else if (cue === 'select') {
      tone(440, 660, 0.065, 0.045, 0, 'square');
    } else if (cue === 'cabinet') {
      tone(659, 659, 0.105, 0.085);
      tone(988, 988, 0.18, 0.07, 0.065);
    } else if (cue === 'return') {
      tone(784, 784, 0.09, 0.07);
      tone(523, 523, 0.16, 0.065, 0.06);
    }
  }
  return { play, unlock, setEnabled };
}
