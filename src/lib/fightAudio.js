import { audio } from "./audioManager";

export function playPunch() {
  audio.init(); audio.resume();
  const ctx = audio.ctx; if (!ctx) return;
  const buf = ctx.createBuffer(1, ctx.sampleRate*0.08, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);
  const src = ctx.createBufferSource();
  const g = ctx.createGain(); const f = ctx.createBiquadFilter();
  f.type='bandpass'; f.frequency.value=300; f.Q.value=0.5;
  src.buffer=buf; src.connect(f); f.connect(g); g.connect(audio.sfxGain);
  g.gain.setValueAtTime(1.5,ctx.currentTime);
  src.start(); src.stop(ctx.currentTime+0.1);
}

export function playBlock() {
  audio.init(); audio.resume();
  audio._beep(200,'square',0.06,audio.sfxGain);
  audio._beep(150,'square',0.06,audio.sfxGain,0.03);
}

export function playSwordSlash() {
  audio.init(); audio.resume();
  const ctx = audio.ctx; if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.connect(g); g.connect(audio.sfxGain);
  osc.type='sawtooth';
  osc.frequency.setValueAtTime(800,ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(200,ctx.currentTime+0.2);
  g.gain.setValueAtTime(0.6,ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.2);
  osc.start(); osc.stop(ctx.currentTime+0.22);
}

export function playSpell(type='fire') {
  audio.init(); audio.resume();
  const ctx = audio.ctx; if (!ctx) return;
  const freqs = {fire:[440,880,1760],ice:[523,659,784],lightning:[330,660,1320]};
  const f = freqs[type]||freqs.fire;
  f.forEach((freq,i)=>{
    const osc=ctx.createOscillator(); const g=ctx.createGain();
    osc.connect(g); g.connect(audio.sfxGain);
    osc.type = type==='lightning'?'square':'sawtooth';
    osc.frequency.setValueAtTime(freq,ctx.currentTime+i*0.05);
    osc.frequency.exponentialRampToValueAtTime(freq*0.5,ctx.currentTime+i*0.05+0.3);
    g.gain.setValueAtTime(0.3,ctx.currentTime+i*0.05);
    g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+i*0.05+0.3);
    osc.start(ctx.currentTime+i*0.05);
    osc.stop(ctx.currentTime+i*0.05+0.35);
  });
}

export function playKO() {
  audio.init(); audio.resume();
  [880,660,440,220,110].forEach((f,i)=>audio._beep(f,'sawtooth',0.18,audio.sfxGain,i*0.15));
}

export function playRoundStart() {
  audio.init(); audio.resume();
  [523,659,784,1047].forEach((f,i)=>audio._beep(f,'square',0.1,audio.sfxGain,i*0.1));
}

export function playFightMusic() {
  audio.init(); audio.resume();
  if(audio.currentMusic==='fight') return;
  audio.stopMusic();
  audio.currentMusic='fight';
  const melody=[
    [220,1],[0,1],[220,1],[0,1],[277,1],[0,1],[220,2],
    [196,1],[0,1],[196,1],[0,1],[165,1],[0,1],[196,4]
  ];
  audio._scheduleLoop(melody,180,'sawtooth',audio.musicNodes);
}

export function playWizardMusic() {
  audio.init(); audio.resume();
  if(audio.currentMusic==='wizard') return;
  audio.stopMusic();
  audio.currentMusic='wizard';
  const melody=[
    [262,2],[330,2],[392,4],[349,2],[330,2],[294,4],
    [262,2],[294,2],[330,2],[349,2],[392,8]
  ];
  audio._scheduleLoop(melody,100,'triangle',audio.musicNodes);
}

export function playSwordMusic() {
  audio.init(); audio.resume();
  if(audio.currentMusic==='sword') return;
  audio.stopMusic();
  audio.currentMusic='sword';
  const melody=[
    [330,1],[330,1],[0,1],[330,1],[0,2],[262,2],
    [330,1],[330,1],[0,1],[392,2],[0,4]
  ];
  audio._scheduleLoop(melody,140,'square',audio.musicNodes);
}

export function playWrestleMusic() {
  audio.init(); audio.resume();
  if(audio.currentMusic==='wrestle') return;
  audio.stopMusic();
  audio.currentMusic='wrestle';
  const melody=[
    [196,1],[0,1],[196,1],[196,1],[0,2],[247,2],
    [196,1],[0,1],[196,1],[0,1],[175,4]
  ];
  audio._scheduleLoop(melody,160,'sawtooth',audio.musicNodes);
}
