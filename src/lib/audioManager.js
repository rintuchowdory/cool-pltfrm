// AudioManager — Web Audio API sound engine
// Generates all sounds procedurally (no external files needed)

class AudioManager {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicVolume = 0.3;
    this.sfxVolume = 0.6;
    this.currentMusic = null;
    this.musicNodes = [];
    this.enabled = true;
  }

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVolume;
    this.sfxGain.gain.value = this.sfxVolume;
    this.musicGain.connect(this.ctx.destination);
    this.sfxGain.connect(this.ctx.destination);
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _beep(freq, type, duration, gainNode, delay = 0, fadeOut = true) {
    if (!this.ctx || !this.enabled) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.connect(g);
    g.connect(gainNode);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
    g.gain.setValueAtTime(0.001, this.ctx.currentTime + delay);
    g.gain.exponentialRampToValueAtTime(1, this.ctx.currentTime + delay + 0.01);
    if (fadeOut) g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
    osc.start(this.ctx.currentTime + delay);
    osc.stop(this.ctx.currentTime + delay + duration + 0.05);
    return osc;
  }

  // ── SFX ──────────────────────────────────────

  playEat() {
    this.init(); this.resume();
    this._beep(440, 'square', 0.08, this.sfxGain);
    this._beep(660, 'square', 0.08, this.sfxGain, 0.09);
  }

  playDie() {
    this.init(); this.resume();
    [400, 300, 200, 100].forEach((f, i) => {
      this._beep(f, 'sawtooth', 0.15, this.sfxGain, i * 0.12);
    });
  }

  playShoot() {
    this.init(); this.resume();
    if (!this.ctx || !this.enabled) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.connect(g); g.connect(this.sfxGain);
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, this.ctx.currentTime + 0.15);
    g.gain.setValueAtTime(0.5, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
    osc.start(); osc.stop(this.ctx.currentTime + 0.2);
  }

  playExplosion() {
    this.init(); this.resume();
    if (!this.ctx || !this.enabled) return;
    const bufSize = this.ctx.sampleRate * 0.4;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 400;
    src.buffer = buf;
    src.connect(filter); filter.connect(g); g.connect(this.sfxGain);
    g.gain.setValueAtTime(1, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
    src.start(); src.stop(this.ctx.currentTime + 0.45);
  }

  playCardFlip() {
    this.init(); this.resume();
    this._beep(800, 'sine', 0.05, this.sfxGain);
  }

  playMatch() {
    this.init(); this.resume();
    [523, 659, 784, 1047].forEach((f, i) => {
      this._beep(f, 'sine', 0.15, this.sfxGain, i * 0.1);
    });
  }

  playLevelUp() {
    this.init(); this.resume();
    const melody = [523, 587, 659, 698, 784, 880, 988, 1047];
    melody.forEach((f, i) => this._beep(f, 'square', 0.12, this.sfxGain, i * 0.08));
  }

  playTetrisLine() {
    this.init(); this.resume();
    [330, 440, 550, 660].forEach((f, i) => this._beep(f, 'square', 0.1, this.sfxGain, i * 0.05));
  }

  playTetrisTetris() {
    this.init(); this.resume();
    // 4-line clear = special flash sound
    [220,440,880,1760,880,440,220].forEach((f,i) => this._beep(f,'square',0.1,this.sfxGain,i*0.06));
  }

  playBounce() {
    this.init(); this.resume();
    this._beep(300, 'square', 0.05, this.sfxGain);
  }

  playScore() {
    this.init(); this.resume();
    this._beep(660, 'sine', 0.1, this.sfxGain);
    this._beep(880, 'sine', 0.1, this.sfxGain, 0.1);
  }

  playWin() {
    this.init(); this.resume();
    const fanfare = [523,523,523,415,523,0,659,0,523];
    fanfare.forEach((f,i) => { if(f > 0) this._beep(f,'square',0.18,this.sfxGain,i*0.15); });
  }

  // ── MUSIC ─────────────────────────────────────

  stopMusic() {
    this.musicNodes.forEach(n => { try { n.stop(); } catch(e){} });
    this.musicNodes = [];
    this.currentMusic = null;
  }

  _scheduleLoop(notes, bpm, wave, loopRef) {
    if (!this.ctx || !this.enabled) return;
    const beat = 60 / bpm;
    let time = this.ctx.currentTime + 0.1;
    const schedule = () => {
      notes.forEach(([freq, dur]) => {
        if (freq > 0) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.connect(g); g.connect(this.musicGain);
          osc.type = wave;
          osc.frequency.value = freq;
          g.gain.setValueAtTime(0.001, time);
          g.gain.linearRampToValueAtTime(0.4, time + 0.02);
          g.gain.linearRampToValueAtTime(0.001, time + beat * dur - 0.05);
          osc.start(time); osc.stop(time + beat * dur);
          loopRef.push(osc);
        }
        time += beat * dur;
      });
      loopRef._nextSchedule = setTimeout(schedule, (time - this.ctx.currentTime - 0.5) * 1000);
    };
    schedule();
  }

  playSnakeMusic() {
    this.init(); this.resume();
    if (this.currentMusic === 'snake') return;
    this.stopMusic();
    this.currentMusic = 'snake';
    // Upbeat chiptune loop
    const melody = [
      [330,1],[392,1],[440,1],[392,1],[330,1],[294,1],[262,2],
      [330,1],[392,1],[440,1],[494,1],[523,2],[0,2]
    ];
    this._scheduleLoop(melody, 160, 'square', this.musicNodes);
  }

  playMemoryMusic() {
    this.init(); this.resume();
    if (this.currentMusic === 'memory') return;
    this.stopMusic();
    this.currentMusic = 'memory';
    const melody = [
      [523,2],[659,2],[784,2],[659,2],
      [523,2],[494,2],[440,4],
      [392,2],[494,2],[587,2],[494,2],
      [440,2],[392,2],[330,4]
    ];
    this._scheduleLoop(melody, 80, 'sine', this.musicNodes);
  }

  playSpaceMusic() {
    this.init(); this.resume();
    if (this.currentMusic === 'space') return;
    this.stopMusic();
    this.currentMusic = 'space';
    const bass = [
      [110,2],[0,2],[110,2],[0,2],[138,2],[0,2],[110,2],[0,2]
    ];
    this._scheduleLoop(bass, 120, 'sawtooth', this.musicNodes);
  }

  playTetrisMusic() {
    this.init(); this.resume();
    if (this.currentMusic === 'tetris') return;
    this.stopMusic();
    this.currentMusic = 'tetris';
    // Korobeiniki-inspired
    const melody = [
      [659,2],[494,1],[523,1],[587,2],[523,1],[494,1],
      [440,2],[440,1],[523,1],[659,2],[587,1],[523,1],
      [494,3],[523,1],[587,2],[659,2],
      [523,2],[440,2],[440,4]
    ];
    this._scheduleLoop(melody, 200, 'square', this.musicNodes);
  }

  playPongMusic() {
    this.init(); this.resume();
    if (this.currentMusic === 'pong') return;
    this.stopMusic();
    this.currentMusic = 'pong';
    const groove = [
      [220,1],[0,1],[220,1],[0,1],[277,2],[0,2],
      [220,1],[0,1],[220,1],[0,1],[220,4]
    ];
    this._scheduleLoop(groove, 130, 'square', this.musicNodes);
  }

  playBossMusic() {
    this.init(); this.resume();
    if (this.currentMusic === 'boss') return;
    this.stopMusic();
    this.currentMusic = 'boss';
    const boss = [
      [110,1],[110,1],[0,1],[110,1],[0,2],[138,2],
      [110,1],[110,1],[0,1],[110,1],[0,2],[104,4]
    ];
    this._scheduleLoop(boss, 180, 'sawtooth', this.musicNodes);
  }

  playMenuMusic() {
    this.init(); this.resume();
    if (this.currentMusic === 'menu') return;
    this.stopMusic();
    this.currentMusic = 'menu';
    const theme = [
      [262,2],[330,2],[392,2],[523,2],
      [494,2],[392,2],[330,2],[262,4]
    ];
    this._scheduleLoop(theme, 100, 'triangle', this.musicNodes);
  }

  setMusicVolume(v) { this.musicVolume = v; if(this.musicGain) this.musicGain.gain.value = v; }
  setSfxVolume(v) { this.sfxVolume = v; if(this.sfxGain) this.sfxGain.gain.value = v; }
  toggleEnabled() { this.enabled = !this.enabled; if(!this.enabled) this.stopMusic(); return this.enabled; }
}

export const audio = new AudioManager();
