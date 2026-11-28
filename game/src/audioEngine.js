/**
 * 零依赖 Web Audio API 分层音效引擎与原创 16-bit 秋日像素配乐。
 * 遵循 2D 像素游戏音效分层规范：动作触发层、材质碰撞层与结果反馈层分离叠加，
 * 加入微幅随机音高偏移与同类并发上限控制，避免高频连击听感混浊。
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.muted = false;
    this.bgmEnabled = true;
    this.bgmStep = 0;
    this.bgmTimer = 0;
    this.activeVoices = new Map();
    this.noiseBuffer = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.45;
    this.masterGain.connect(this.ctx.destination);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.85;
    this.sfxGain.connect(this.masterGain);

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = 0.24;
    this.bgmGain.connect(this.masterGain);

    this.noiseBuffer = this.createNoiseBuffer(0.6);
  }

  createNoiseBuffer(durationSec) {
    const length = Math.floor(this.ctx.sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  canSpawnVoice(channel, maxConcurrent = 3) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return false;
    const count = this.activeVoices.get(channel) || 0;
    if (count >= maxConcurrent) return false;
    this.activeVoices.set(channel, count + 1);
    return true;
  }

  releaseVoice(channel, delayMs) {
    setTimeout(() => {
      const count = this.activeVoices.get(channel) || 1;
      this.activeVoices.set(channel, Math.max(0, count - 1));
    }, delayMs);
  }

  playTone(freqStart, freqEnd, duration, type = 'square', gainPeak = 0.2, startDelay = 0, dest = null) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + startDelay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const pitchJitter = 1 + (Math.random() - 0.5) * 0.06;

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart * pitchJitter), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd * pitchJitter), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest || this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration, filterFreq, gainPeak = 0.16, filterType = 'bandpass', startDelay = 0) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + startDelay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playJump(isDouble = false) {
    if (!this.canSpawnVoice('jump', 3)) return;
    if (isDouble) {
      this.playTone(320, 620, 0.12, 'triangle', 0.22);
      this.playNoise(0.09, 1400, 0.12, 'bandpass'); // 拍翅羽毛气流层
    } else {
      this.playTone(210, 440, 0.11, 'square', 0.16);
      this.playNoise(0.06, 900, 0.08, 'highpass');
    }
    this.releaseVoice('jump', 140);
  }

  playSlide() {
    if (!this.canSpawnVoice('slide', 2)) return;
    this.playNoise(0.18, 720, 0.14, 'bandpass');
    this.playTone(190, 110, 0.14, 'triangle', 0.12);
    this.releaseVoice('slide', 200);
  }

  playDash() {
    if (!this.canSpawnVoice('dash', 2)) return;
    this.playNoise(0.2, 1800, 0.18, 'highpass');
    this.playTone(540, 260, 0.15, 'sawtooth', 0.16);
    this.playTone(760, 980, 0.11, 'square', 0.12, 0.03);
    this.releaseVoice('dash', 220);
  }

  playPepperBlast() {
    if (!this.canSpawnVoice('pepper', 2)) return;
    // 动作发射层 + 呛鼻咯咯反馈层
    this.playNoise(0.14, 2200, 0.2, 'bandpass');
    this.playTone(460, 180, 0.16, 'sawtooth', 0.22);
    this.playTone(690, 520, 0.08, 'square', 0.14, 0.05);
    this.releaseVoice('pepper', 220);
  }

  playCornPickup(combo = 1) {
    if (!this.canSpawnVoice('pickup', 4)) return;
    const boost = Math.min(combo, 6) * 42;
    this.playTone(560 + boost, 840 + boost, 0.09, 'square', 0.16);
    this.playTone(880 + boost, 1180 + boost, 0.09, 'triangle', 0.14, 0.05);
    this.releaseVoice('pickup', 150);
  }

  playCloseCall(streak = 1) {
    if (!this.canSpawnVoice('closecall', 3)) return;
    const base = 660 + Math.min(streak, 5) * 65;
    this.playTone(base, base * 1.25, 0.1, 'triangle', 0.18);
    this.playTone(base * 1.5, base * 1.8, 0.14, 'square', 0.15, 0.05);
    this.releaseVoice('closecall', 200);
  }

  playKnifeThrow() {
    if (!this.canSpawnVoice('knife', 3)) return;
    this.playNoise(0.11, 2900, 0.14, 'highpass');
    this.playTone(1240, 620, 0.12, 'sawtooth', 0.1);
    this.releaseVoice('knife', 150);
  }

  playKnifeClang() {
    if (!this.canSpawnVoice('clang', 3)) return;
    // 金属撞击清脆高频层
    this.playTone(1680, 1320, 0.1, 'square', 0.15);
    this.playTone(2340, 1980, 0.08, 'triangle', 0.13, 0.01);
    this.playNoise(0.06, 3600, 0.12, 'highpass');
    this.releaseVoice('clang', 140);
  }

  playOvenRoar() {
    if (!this.canSpawnVoice('oven', 2)) return;
    this.playNoise(0.32, 420, 0.22, 'lowpass');
    this.playTone(135, 78, 0.28, 'sawtooth', 0.16);
    this.releaseVoice('oven', 340);
  }

  playFarmerAlert() {
    if (!this.canSpawnVoice('alert', 2)) return;
    this.playTone(440, 660, 0.08, 'square', 0.16);
    this.playTone(660, 880, 0.12, 'square', 0.18, 0.08);
    this.releaseVoice('alert', 240);
  }

  playHit(isFatal = false) {
    if (!this.canSpawnVoice('hit', 2)) return;
    // 受击低频冲击 + 金属/羽毛噪声 + 惨叫滑音
    this.playTone(210, 62, isFatal ? 0.36 : 0.2, 'sawtooth', 0.26);
    this.playNoise(isFatal ? 0.28 : 0.16, 800, 0.24, 'lowpass');
    this.playTone(580, 220, isFatal ? 0.34 : 0.18, 'square', 0.18, 0.03);
    this.releaseVoice('hit', 360);
  }

  playHide() {
    if (!this.canSpawnVoice('hide', 2)) return;
    this.playNoise(0.14, 1100, 0.13, 'bandpass');
    this.playTone(260, 190, 0.09, 'triangle', 0.1);
    this.releaseVoice('hide', 150);
  }

  playSkilletBounce() {
    if (!this.canSpawnVoice('skillet', 2)) return;
    this.playTone(420, 980, 0.16, 'triangle', 0.2);
    this.playTone(1380, 1620, 0.11, 'square', 0.12, 0.01);
    this.releaseVoice('skillet', 200);
  }

  playVictoryFanfare() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.18, 'square', 0.18, idx * 0.1);
      this.playTone(n * 0.5, n * 0.5, 0.2, 'triangle', 0.14, idx * 0.1);
    });
  }

  updateBgm(dt, stageId, isPlaying) {
    if (!this.ctx || !this.bgmEnabled || this.muted || !isPlaying || this.ctx.state !== 'running') {
      return;
    }
    const stepDur = stageId === 2 ? 0.145 : stageId === 1 ? 0.165 : 0.185;
    this.bgmTimer += dt;
    if (this.bgmTimer < stepDur) return;
    this.bgmTimer -= stepDur;

    // 原创秋日民谣感 16-bit 追逐旋律（D 小调 / 五声交错）
    const melody = [
      293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 220.0,
      293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63,
    ];
    const bass = [146.83, 146.83, 110.0, 110.0, 130.81, 130.81, 110.0, 164.81];

    const mNote = melody[this.bgmStep % melody.length];
    const bNote = bass[Math.floor(this.bgmStep / 2) % bass.length];
    const stageShift = stageId === 2 ? 1.122 : stageId === 1 ? 1.059 : 1.0;

    this.playTone(mNote * stageShift, mNote * stageShift, stepDur * 0.72, 'square', 0.12, 0, this.bgmGain);
    if (this.bgmStep % 2 === 0) {
      this.playTone(bNote * stageShift, bNote * stageShift, stepDur * 1.4, 'triangle', 0.2, 0, this.bgmGain);
    }
    this.bgmStep = (this.bgmStep + 1) % 32;
  }
}
