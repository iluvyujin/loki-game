/**
 * 程式合成音效系統（Web Audio API）
 * 嚴格遵守不自動播放規範：預設靜音，僅在使用者手動點擊音效開關後初始化與發聲。
 */
export class SoundManager {
  constructor() {
    this.enabled = false;
    this.ctx = null;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this._ensureContext();
      this.playClick();
    }
    return this.enabled;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _tone(freq, duration, { type = 'sine', volume = 0.08, delay = 0, freqEnd = null } = {}) {
    if (!this.enabled) return;
    this._ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.03, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._tone(580, 0.07, { type: 'triangle', volume: 0.06, freqEnd: 740 });
  }

  playDialogue() {
    this._tone(420, 0.06, { type: 'sine', volume: 0.045, freqEnd: 480 });
  }

  playIllusion() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this._tone(n, 0.36, { type: 'sine', volume: 0.055, delay: idx * 0.055 });
    });
  }

  playSnakeTransform(toSnake = true) {
    if (toSnake) {
      this._tone(680, 0.28, { type: 'triangle', volume: 0.07, freqEnd: 240 });
      this._tone(1100, 0.22, { type: 'sine', volume: 0.035, delay: 0.06, freqEnd: 420 });
    } else {
      this._tone(260, 0.28, { type: 'triangle', volume: 0.07, freqEnd: 660 });
      this._tone(520, 0.24, { type: 'sine', volume: 0.04, delay: 0.06, freqEnd: 880 });
    }
  }

  playInvisibility() {
    this._tone(880, 0.42, { type: 'sine', volume: 0.05, freqEnd: 440 });
    this._tone(1320, 0.38, { type: 'sine', volume: 0.035, delay: 0.05, freqEnd: 660 });
  }

  playShardCollect() {
    const notes = [587.33, 880, 1174.66, 1760];
    notes.forEach((n, idx) => {
      this._tone(n, 0.42, { type: 'triangle', volume: 0.06, delay: idx * 0.07 });
    });
  }

  playGuardAlert() {
    this._tone(220, 0.26, { type: 'sawtooth', volume: 0.065, freqEnd: 196 });
    this._tone(293.66, 0.36, { type: 'sawtooth', volume: 0.06, delay: 0.14, freqEnd: 246.94 });
  }

  playSnip() {
    this._tone(1600, 0.06, { type: 'triangle', volume: 0.07, freqEnd: 620 });
    this._tone(1900, 0.07, { type: 'triangle', volume: 0.065, delay: 0.09, freqEnd: 540 });
  }

  playDaggerPoke() {
    this._tone(480, 0.12, { type: 'sawtooth', volume: 0.06, freqEnd: 160 });
    this._tone(820, 0.09, { type: 'triangle', volume: 0.055, delay: 0.03, freqEnd: 320 });
  }

  playQuestComplete() {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this._tone(n, 0.55, { type: 'triangle', volume: 0.06, delay: idx * 0.09 });
    });
  }

  playChaosStorm() {
    const notes = [329.63, 440, 554.37, 659.25, 880, 1108.73, 1318.5];
    notes.forEach((n, idx) => {
      this._tone(n, 0.65, { type: 'sine', volume: 0.055, delay: idx * 0.08, freqEnd: n * 1.12 });
    });
  }

  // ==================== 第二章：戰鬥、技能與 Boss 合成音效 ====================

  _noiseBurst(duration = 0.12, { volume = 0.05, delay = 0, filterFreq = 1200, filterType = 'bandpass' } = {}) {
    if (!this.enabled) return;
    this._ensureContext();
    if (!this.ctx) return;

    const sampleRate = this.ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playSlash(comboStep = 0) {
    const baseFreqs = [680, 820, 1040];
    const f = baseFreqs[comboStep % 3];
    this._tone(f, 0.11, { type: 'triangle', volume: 0.06, freqEnd: f * 0.32 });
    this._noiseBurst(0.09, { volume: 0.045, filterFreq: 2100 + comboStep * 450, filterType: 'bandpass' });
    if (comboStep === 2) {
      this._tone(1320, 0.14, { type: 'sine', volume: 0.045, delay: 0.04, freqEnd: 520 });
    }
  }

  playHit(isCrit = false) {
    if (isCrit) {
      // 背刺暴擊：厚實打擊＋翡翠高頻共鳴
      this._tone(150, 0.18, { type: 'sawtooth', volume: 0.09, freqEnd: 46 });
      this._tone(987.77, 0.24, { type: 'triangle', volume: 0.075, delay: 0.02, freqEnd: 1480 });
      this._noiseBurst(0.12, { volume: 0.07, filterFreq: 1600, filterType: 'highpass' });
    } else {
      this._tone(185, 0.12, { type: 'triangle', volume: 0.075, freqEnd: 65 });
      this._noiseBurst(0.08, { volume: 0.055, filterFreq: 1100, filterType: 'bandpass' });
    }
  }

  playCloneSummon() {
    this._tone(440, 0.24, { type: 'sine', volume: 0.06, freqEnd: 880 });
    this._tone(659.25, 0.28, { type: 'triangle', volume: 0.05, delay: 0.05, freqEnd: 1318.5 });
  }

  playCloneSwap() {
    this._tone(980, 0.16, { type: 'sine', volume: 0.07, freqEnd: 360 });
    this._tone(360, 0.22, { type: 'triangle', volume: 0.065, delay: 0.05, freqEnd: 1240 });
    this._noiseBurst(0.11, { volume: 0.04, filterFreq: 2600 });
  }

  playDisguise(active = true) {
    if (active) {
      this._tone(520, 0.26, { type: 'sine', volume: 0.06, freqEnd: 780 });
      this._tone(780, 0.28, { type: 'triangle', volume: 0.045, delay: 0.08, freqEnd: 640 });
    } else {
      this._tone(720, 0.22, { type: 'sine', volume: 0.055, freqEnd: 420 });
    }
  }

  playTelekinesis() {
    this._tone(120, 0.42, { type: 'sine', volume: 0.095, freqEnd: 42 });
    this._tone(340, 0.34, { type: 'triangle', volume: 0.06, delay: 0.03, freqEnd: 920 });
    this._noiseBurst(0.24, { volume: 0.065, filterFreq: 680, filterType: 'lowpass' });
  }

  playEnemyAttack() {
    this._tone(160, 0.18, { type: 'sawtooth', volume: 0.065, freqEnd: 70 });
    this._noiseBurst(0.14, { volume: 0.055, filterFreq: 520, filterType: 'lowpass' });
  }

  playFrostShatter() {
    const notes = [1480, 1860, 1180, 2240];
    notes.forEach((n, i) => {
      this._tone(n, 0.18, { type: 'triangle', volume: 0.048, delay: i * 0.03, freqEnd: n * 0.65 });
    });
    this._noiseBurst(0.18, { volume: 0.06, filterFreq: 2800, filterType: 'highpass' });
  }

  playHammerThrow() {
    this._tone(260, 0.28, { type: 'sawtooth', volume: 0.075, freqEnd: 520 });
    this._noiseBurst(0.22, { volume: 0.06, filterFreq: 900 });
  }

  playThunder() {
    this._tone(95, 0.55, { type: 'sawtooth', volume: 0.095, freqEnd: 34 });
    this._noiseBurst(0.45, { volume: 0.085, filterFreq: 420, filterType: 'lowpass' });
    this._tone(880, 0.12, { type: 'triangle', volume: 0.05, delay: 0.02, freqEnd: 240 });
  }

  playPlayerHurt() {
    this._tone(190, 0.2, { type: 'sawtooth', volume: 0.085, freqEnd: 78 });
    this._noiseBurst(0.12, { volume: 0.06, filterFreq: 600, filterType: 'lowpass' });
  }

  playRespawn() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this._tone(n, 0.35, { type: 'sine', volume: 0.055, delay: i * 0.065 });
    });
  }

  playBifrostBeam() {
    this._tone(180, 0.85, { type: 'sine', volume: 0.085, freqEnd: 620 });
    this._tone(540, 0.75, { type: 'triangle', volume: 0.06, delay: 0.1, freqEnd: 1080 });
    this._noiseBurst(0.55, { volume: 0.06, filterFreq: 1400 });
  }

  // ==================== 第三章：心靈權杖、復仇者、奇塔瑞與 TVA 合成音效 ====================

  playScepterBeam() {
    this._tone(740, 0.26, { type: 'sine', volume: 0.075, freqEnd: 1480 });
    this._tone(370, 0.3, { type: 'triangle', volume: 0.06, delay: 0.03, freqEnd: 220 });
    this._noiseBurst(0.16, { volume: 0.045, filterFreq: 2400, filterType: 'bandpass' });
  }

  playScepterBolt() {
    // 權杖藍光能量彈射擊：俐落高能脈衝（與 R 心靈操控分開）
    this._tone(960, 0.12, { type: 'triangle', volume: 0.068, freqEnd: 420 });
    this._tone(1480, 0.09, { type: 'sine', volume: 0.045, delay: 0.015, freqEnd: 780 });
    this._noiseBurst(0.07, { volume: 0.038, filterFreq: 2800, filterType: 'highpass' });
  }

  playArmorSpark(overloaded = false) {
    // 命中利維坦裝甲節點冒火花音效
    this._tone(overloaded ? 220 : 1240, overloaded ? 0.32 : 0.14, {
      type: 'sawtooth',
      volume: overloaded ? 0.085 : 0.06,
      freqEnd: overloaded ? 68 : 680
    });
    this._noiseBurst(overloaded ? 0.26 : 0.11, {
      volume: overloaded ? 0.08 : 0.055,
      filterFreq: overloaded ? 1600 : 3400,
      filterType: 'highpass'
    });
    if (overloaded) {
      this._tone(880, 0.22, { type: 'triangle', volume: 0.055, delay: 0.04, freqEnd: 1520 });
    }
  }

  playElevatorChime() {
    // TVA 復古中庭玻璃電梯抵達叮噹聲
    this._tone(784.0, 0.28, { type: 'sine', volume: 0.06 });
    this._tone(1046.5, 0.42, { type: 'sine', volume: 0.065, delay: 0.18 });
  }

  playElevatorMove() {
    // TVA 電梯平穩運行低鳴
    this._tone(140, 0.55, { type: 'triangle', volume: 0.032, freqEnd: 185 });
  }

  playMindControl() {
    const notes = [440, 587.33, 880, 1174.66];
    notes.forEach((n, idx) => {
      this._tone(n, 0.38, { type: 'sine', volume: 0.06, delay: idx * 0.055, freqEnd: n * 1.06 });
    });
    this._tone(220, 0.45, { type: 'triangle', volume: 0.05, freqEnd: 330 });
  }

  playShieldThrow() {
    this._tone(960, 0.18, { type: 'triangle', volume: 0.075, freqEnd: 1580 });
    this._tone(480, 0.22, { type: 'sine', volume: 0.06, delay: 0.03, freqEnd: 720 });
    this._noiseBurst(0.14, { volume: 0.05, filterFreq: 1800 });
  }

  playRepulsor() {
    this._tone(520, 0.18, { type: 'sawtooth', volume: 0.065, freqEnd: 1680 });
    this._noiseBurst(0.12, { volume: 0.05, delay: 0.06, filterFreq: 2600, filterType: 'highpass' });
  }

  playHulkSmash() {
    this._tone(85, 0.42, { type: 'sawtooth', volume: 0.11, freqEnd: 28 });
    this._noiseBurst(0.32, { volume: 0.095, filterFreq: 360, filterType: 'lowpass' });
  }

  playChariotBoost() {
    this._tone(240, 0.36, { type: 'sawtooth', volume: 0.06, freqEnd: 680 });
    this._noiseBurst(0.28, { volume: 0.05, filterFreq: 1500, filterType: 'bandpass' });
  }

  playAlarm() {
    for (let i = 0; i < 3; i++) {
      this._tone(640, 0.18, { type: 'sawtooth', volume: 0.065, delay: i * 0.28, freqEnd: 460 });
    }
  }

  playPortalOpen() {
    this._tone(160, 0.72, { type: 'sine', volume: 0.085, freqEnd: 540 });
    this._tone(480, 0.65, { type: 'triangle', volume: 0.06, delay: 0.08, freqEnd: 960 });
    this._noiseBurst(0.45, { volume: 0.055, filterFreq: 1200 });
  }

  playTimedoor() {
    this._tone(190, 0.65, { type: 'sawtooth', volume: 0.07, freqEnd: 320 });
    this._tone(380, 0.55, { type: 'triangle', volume: 0.065, delay: 0.08, freqEnd: 570 });
    this._noiseBurst(0.36, { volume: 0.055, filterFreq: 900, filterType: 'bandpass' });
  }

  playArrowShot() {
    this._tone(820, 0.1, { type: 'triangle', volume: 0.055, freqEnd: 340 });
    this._noiseBurst(0.08, { volume: 0.04, filterFreq: 2400, filterType: 'highpass' });
  }

  // ==================== 第四章：TVA、魔法失效、剪除棒、虛空與時間分岔合成音效 ====================

  playMagicFizzle() {
    // 魔法火花熄滅：高頻翡翠微光迅速衰減斷電
    this._tone(540, 0.14, { type: 'sine', volume: 0.055, freqEnd: 140 });
    this._tone(320, 0.18, { type: 'sawtooth', volume: 0.035, delay: 0.05, freqEnd: 85 });
    this._noiseBurst(0.16, { volume: 0.045, delay: 0.02, filterFreq: 1800, filterType: 'highpass' });
  }

  playPruneStick() {
    // 剪除棒揮擊與琥珀電流打擊
    this._tone(380, 0.13, { type: 'sawtooth', volume: 0.075, freqEnd: 170 });
    this._tone(920, 0.1, { type: 'triangle', volume: 0.055, delay: 0.02, freqEnd: 520 });
    this._noiseBurst(0.11, { volume: 0.055, filterFreq: 1600, filterType: 'bandpass' });
  }

  playPruneVoid() {
    // 命中送進虛空：橘光燃燒消散嗡鳴
    this._tone(260, 0.42, { type: 'sawtooth', volume: 0.075, freqEnd: 92 });
    this._tone(680, 0.36, { type: 'triangle', volume: 0.06, delay: 0.04, freqEnd: 1420 });
    this._noiseBurst(0.32, { volume: 0.06, delay: 0.03, filterFreq: 1350, filterType: 'bandpass' });
  }

  playStamp() {
    // TVA 抽號碼牌／蓋章／簽文件清脆機械聲
    this._tone(210, 0.08, { type: 'square', volume: 0.055, freqEnd: 90 });
    this._tone(760, 0.06, { type: 'triangle', volume: 0.045, delay: 0.05, freqEnd: 620 });
  }

  playScanner() {
    // 時間靈光掃描門復古電子音
    this._tone(340, 0.32, { type: 'sine', volume: 0.055, freqEnd: 680 });
    this._tone(680, 0.24, { type: 'triangle', volume: 0.045, delay: 0.22, freqEnd: 520 });
  }

  playProjector() {
    // 時間劇場復古放映機切換聲
    this._tone(160, 0.06, { type: 'triangle', volume: 0.04, freqEnd: 120 });
    this._tone(240, 0.08, { type: 'sine', volume: 0.035, delay: 0.07, freqEnd: 280 });
  }

  playChomp() {
    // 鱷魚洛基大口咬合聲
    this._tone(320, 0.09, { type: 'sawtooth', volume: 0.08, freqEnd: 85 });
    this._noiseBurst(0.08, { volume: 0.07, filterFreq: 950, filterType: 'bandpass' });
  }

  playAliothRoar() {
    // 吞噬獸阿里奧斯低沉風暴怒吼
    this._tone(78, 0.85, { type: 'sawtooth', volume: 0.095, freqEnd: 34 });
    this._tone(118, 0.75, { type: 'triangle', volume: 0.06, delay: 0.08, freqEnd: 52 });
    this._noiseBurst(0.75, { volume: 0.085, filterFreq: 340, filterType: 'lowpass' });
  }

  playBranchSplit() {
    // 時間線無限分岔結晶光鳴
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, idx) => {
      this._tone(n, 0.72, { type: 'sine', volume: 0.055, delay: idx * 0.075, freqEnd: n * 1.05 });
    });
    this._noiseBurst(0.42, { volume: 0.045, delay: 0.1, filterFreq: 2200, filterType: 'highpass' });
  }

  // ==================== 第五章／終章／世界樹合成音效 ====================

  playTimeSlip() {
    // 失控時間滑移：扭曲撕扯＋空間倒捲嗡鳴
    this._tone(640, 0.24, { type: 'sawtooth', volume: 0.075, freqEnd: 130 });
    this._tone(160, 0.34, { type: 'triangle', volume: 0.07, delay: 0.09, freqEnd: 920 });
    this._noiseBurst(0.32, { volume: 0.068, filterFreq: 1850, filterType: 'bandpass' });
  }

  playRewind() {
    // 按 X 主動時間滑移倒帶：清脆時間回捲綠光聲
    const notes = [880, 698.46, 587.33, 440, 587.33];
    notes.forEach((n, idx) => {
      this._tone(n, 0.14, { type: 'triangle', volume: 0.06, delay: idx * 0.045, freqEnd: n * 0.88 });
    });
    this._noiseBurst(0.24, { volume: 0.045, filterFreq: 2400, filterType: 'highpass' });
  }

  playLoomExplosion() {
    // 時間織布機超載巨爆
    this._tone(110, 0.95, { type: 'sawtooth', volume: 0.11, freqEnd: 28 });
    this._tone(240, 0.72, { type: 'triangle', volume: 0.08, delay: 0.04, freqEnd: 52 });
    this._noiseBurst(0.88, { volume: 0.1, filterFreq: 480, filterType: 'lowpass' });
  }

  playLoomShatter() {
    // 終章親手摧毀織布機：翡翠神力爆破＋金屬環碎裂
    this._tone(140, 0.85, { type: 'sawtooth', volume: 0.1, freqEnd: 38 });
    const shards = [1180, 1480, 920, 1760, 680];
    shards.forEach((f, idx) => {
      this._tone(f, 0.35, { type: 'triangle', volume: 0.05, delay: 0.05 + idx * 0.045, freqEnd: f * 0.45 });
    });
    this._noiseBurst(0.65, { volume: 0.08, filterFreq: 1200, filterType: 'bandpass' });
  }

  playBranchHold() {
    // 握住時間分支蓄力共鳴
    this._tone(293.66, 0.36, { type: 'sine', volume: 0.055, freqEnd: 440 });
    this._tone(440, 0.36, { type: 'triangle', volume: 0.04, delay: 0.04, freqEnd: 587.33 });
  }

  playBranchRevive(index = 0) {
    // 分支重獲翡翠生機：隨抓住條數越發明亮輝煌（D Major 和弦漸升！）
    const base = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0];
    const start = base[Math.min(index, base.length - 1)];
    [1, 1.25, 1.5, 2].forEach((m, i) => {
      this._tone(start * m, 0.65, { type: 'triangle', volume: 0.058, delay: i * 0.065 });
    });
  }

  playWorldTreeGrow() {
    // 世界樹參天綻放宏大共鳴
    const chord = [146.83, 220.0, 293.66, 369.99, 440.0, 587.33, 739.99, 1174.66];
    chord.forEach((f, i) => {
      this._tone(f, 1.45, { type: 'triangle', volume: 0.052, delay: i * 0.08 });
    });
  }

  playSkinSwitch() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, i) => {
      this._tone(f, 0.28, { type: 'sine', volume: 0.055, delay: i * 0.045 });
    });
  }

  playWarningBeep() {
    this._tone(720, 0.14, { type: 'sawtooth', volume: 0.055, freqEnd: 540 });
  }
}
