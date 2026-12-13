/**
 * =========================================================================
 * 《洛基：時間之神》原創 Web Audio 合成配樂系統 & 本機 MP3 播放器
 * =========================================================================
 *
 * 【嚴格規範】
 * 1. 絕不包含任何版權音樂／原聲帶檔案，100% 由 Web Audio API 即時原創合成。
 * 2. 絕不自動播放：預設「音樂：關」，僅在使用者手動開啟後初始化 AudioContext 並播音。
 * 3. 本機 MP3 播放器採用瀏覽器 File API（URL.createObjectURL），絕不上傳檔案，
 *    且與 Web Audio 合成配樂嚴格互斥（開啟一方自動暫停／關閉另一方）。
 *
 * 【原創洛基主題動機（Loki Original Leitmotif）】
 * 調性：D 小調（D Natural / Harmonic Minor，終章高潮昇華融入皮卡第大三和弦 D Major）
 * 16 步完整主題音高序列（每兩步一小節，共 8 小節記憶點旋律）：
 *   樂句 A（詭計與宿命的攀升）：
 *     Step 0 : D4  (MIDI 62, 293.66 Hz) — 主音起勢
 *     Step 1 : F4  (MIDI 65, 349.23 Hz) — 小三度神秘張力
 *     Step 2 : A4  (MIDI 69, 440.00 Hz) — 屬音高張
 *     Step 3 : Bb4 (MIDI 70, 466.16 Hz) — 標誌性小六度半音戲劇拉扯！
 *     Step 4 : A4  (MIDI 69, 440.00 Hz) — 回落屬音
 *     Step 5 : G4  (MIDI 67, 392.00 Hz) — 級進下行
 *     Step 6 : F4  (MIDI 65, 349.23 Hz) — 下行蓄勢
 *     Step 7 : E4  (MIDI 64, 329.63 Hz) — 屬前懸念停頓
 *   樂句 B（王冠與覺醒的轉折）：
 *     Step 8 : D4  (MIDI 62, 293.66 Hz) — 重返主音
 *     Step 9 : A3  (MIDI 57, 220.00 Hz) — 低五度深沉迴響
 *     Step 10: C#4 (MIDI 61, 277.18 Hz) — 和聲小調導音（北歐王者詭譎色澤）
 *     Step 11: D4  (MIDI 62, 293.66 Hz) — 解決回主音
 *     Step 12: F4  (MIDI 65, 349.23 Hz) — 再度昂揚
 *     Step 13: A4  (MIDI 69, 440.00 Hz) — 蓄積能量
 *     Step 14: G4  (MIDI 67, 392.00 Hz) — 躍動前奏（終章高潮轉為 A4/B4 莊嚴推進）
 *     Step 15: D5  (MIDI 74, 587.33 Hz) — 八度高潮收束（終章配以 D-F#-A-D 輝煌大調和弦）
 *
 * 【各章編曲變化（皆演奏同一條洛基主題動機）】
 * - title / prologue : 冰晶豎琴＋低沉大提琴長音
 * - ch1（童年阿斯嘉）: 調皮撥弦小調（Pizzicato 撥弦＋跳躍木琴與輕快低音）
 * - ch2（成人阿斯嘉）: 陰沉銅管（厚重低通濾波圓號／長號群＋深沉五度長音與定音鼓）
 * - ch3（攻擊紐約）  : 侵略性節奏（16 分音符重低音 Ostinato＋電子軍鼓／底鼓＋銳利主奏）
 * - ch4（TVA 總部）  : 復古合成器（70 年代微失諧類比合成器＋磁帶顫音＋復古鍵盤琶音）
 * - ch5（時間滑移）  : 緊張弦樂（急促 Spiccato 弦樂脈衝＋時鐘滴答節拍＋時間拉扯滑音）
 * - ch6（終章時間之神）: 莊嚴宏大管弦合唱版（多共振峰 Formant 合成人聲合唱墊＋宏偉銅管＋弦樂群；
 *                        隨握住分支數 `climaxLevel` 0→1 層層堆疊推至光明輝煌最高潮，絕不悲傷！）
 * - worldtree（世界樹）: 宇宙豎琴＋溫暖神聖合唱墊的寬廣昇華變奏
 * =========================================================================
 */

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 洛基主題 16 步核心 MIDI 音高序列（D 小調）
// D4, F4, A4, Bb4, A4, G4, F4, E4,  D4, A3, C#4, D4, F4, A4, G4, D5
export const LOKI_LEITMOTIF_MIDI = [
  62, 65, 69, 70,
  69, 67, 65, 64,
  62, 57, 61, 62,
  65, 69, 67, 74
];

// 對應各步的低音進行（D minor: Dm → Bb → Gm → A7 → Dm → A7 → Bb → Dm/D）
const BASS_PROGRESSION_MIDI = [
  38, 38, 46, 46,
  43, 43, 45, 45,
  38, 38, 45, 45,
  46, 43, 45, 38
];

// 對應和聲三和弦音程（相對於低音或主調色澤）
const CHORD_VOICINGS_MINOR = [
  [50, 53, 57], // Dm
  [50, 53, 57], // Dm
  [46, 50, 53], // Bb
  [46, 50, 53], // Bb
  [43, 46, 50], // Gm
  [43, 46, 50], // Gm
  [45, 49, 52], // A (dominant)
  [45, 49, 55], // A7
  [50, 53, 57], // Dm
  [50, 57, 62], // Dm/A
  [45, 49, 52], // A
  [50, 53, 57], // Dm
  [46, 50, 53], // Bb
  [43, 50, 55], // Gm7
  [45, 52, 57], // Asus4->A
  [50, 57, 62]  // D5 open majestic
];

// 終章時間之神：莊嚴輝煌和聲（無悲傷感，融入 D Dorian 與光明 D Major / G Major / A Major 展開！）
const CHORD_VOICINGS_MAJESTIC = [
  [50, 57, 62, 65], // Dm(add9) noble
  [50, 57, 62, 66], // D Major radiance!
  [46, 53, 57, 62], // Bbmaj7 soaring
  [48, 55, 60, 64], // C Major uplift!
  [50, 57, 62, 66], // D Major triumph
  [43, 50, 55, 59], // G Major bright!
  [45, 52, 57, 61], // A Major resolve
  [45, 52, 57, 64], // A(add9)
  [50, 57, 62, 65], // Dm noble
  [48, 55, 60, 64], // C Major
  [45, 52, 57, 61], // A Major
  [50, 57, 62, 66], // D Major!
  [46, 53, 57, 62], // Bbmaj7 heroic
  [48, 55, 60, 67], // C(add9) soaring
  [45, 52, 57, 64], // A Major fanfare
  [50, 57, 62, 66]  // D Major glorious crown!
];

export const TRACK_METADATA = {
  title: { name: '序幕・北歐命運豎琴', bpm: 78, stepBeats: 1.0 },
  prologue: { name: '序章・約頓海姆冰晶', bpm: 74, stepBeats: 1.0 },
  ch1: { name: '第一章・調皮撥弦小調', bpm: 124, stepBeats: 0.5 },
  ch2: { name: '第二章・阿斯嘉陰沉銅管', bpm: 88, stepBeats: 1.0 },
  ch3: { name: '第三章・紐約侵略性節奏', bpm: 136, stepBeats: 0.5 },
  ch4: { name: '第四章・TVA 復古合成器', bpm: 106, stepBeats: 0.5 },
  ch5: { name: '第五章・時間滑移緊張弦樂', bpm: 132, stepBeats: 0.5 },
  ch6: { name: '終章・時間之神管弦合唱', bpm: 72, stepBeats: 1.0 },
  worldtree: { name: '世界樹・永恆星海昇華版', bpm: 82, stepBeats: 1.0 }
};

export class MusicManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.noiseBuffer = null;

    // 合成配樂狀態（預設關閉，絕不自動播放）
    this.synthEnabled = false;
    this.currentTrack = 'title';
    this.climaxLevel = 0.25; // 終章 0.0 -> 1.0 動態高潮層級（每握住一條分支遞增）
    this.volume = 0.55;

    // 步進排程器
    this.stepIndex = 0;
    this.subStep = 0;
    this.nextNoteTime = 0;
    this.schedulerTimer = null;

    // 本機 MP3 播放器狀態（File API，不上傳，與合成配樂互斥）
    this.mp3Audio = new Audio();
    this.mp3Audio.loop = false;
    this.mp3Audio.volume = 0.65;
    this.mp3Playlist = []; // { name, url }
    this.mp3Index = -1;
    this.mp3Playing = false;

    this.mp3Audio.addEventListener('ended', () => {
      if (this.mp3Playlist.length > 1) {
        this.nextMp3();
      } else if (this.mp3Playlist.length === 1) {
        this.mp3Audio.currentTime = 0;
        this.mp3Audio.play().catch(() => {});
      } else {
        this.mp3Playing = false;
        this._emitChange();
      }
    });

    this.mp3Audio.addEventListener('pause', () => {
      this.mp3Playing = false;
      this._emitChange();
    });

    this.mp3Audio.addEventListener('play', () => {
      if (this.synthEnabled) {
        this.stopSynth();
      }
      this.mp3Playing = true;
      this._emitChange();
    });

    this.listeners = new Set();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emitChange() {
    const state = this.getState();
    for (const fn of this.listeners) {
      fn(state);
    }
  }

  getState() {
    const meta = TRACK_METADATA[this.currentTrack] || TRACK_METADATA.title;
    const currentMp3 = this.mp3Index >= 0 && this.mp3Playlist[this.mp3Index]
      ? this.mp3Playlist[this.mp3Index]
      : null;
    return {
      synthEnabled: this.synthEnabled,
      currentTrack: this.currentTrack,
      trackName: meta.name,
      climaxLevel: this.climaxLevel,
      mp3Playing: this.mp3Playing,
      mp3HasTracks: this.mp3Playlist.length > 0,
      mp3TrackName: currentMp3 ? currentMp3.name : '',
      mp3Index: this.mp3Index,
      mp3Count: this.mp3Playlist.length,
      mp3Volume: this.mp3Audio.volume
    };
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.22;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // 建立共用白噪聲緩衝（供打擊樂與時間滴答使用）
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 1.0, sr);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        d[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  // ==================== 合成配樂開關與切章 ====================

  toggleSynth() {
    if (this.synthEnabled) {
      this.stopSynth();
    } else {
      this.startSynth();
    }
    return this.synthEnabled;
  }

  startSynth() {
    // 嚴格互斥：開啟合成配樂時自動暫停本機 MP3
    if (this.mp3Playing || !this.mp3Audio.paused) {
      this.pauseMp3();
    }
    if (!this._ensureContext()) return false;
    this.synthEnabled = true;

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.35);

    this.stepIndex = 0;
    this.subStep = 0;
    this.nextNoteTime = now + 0.06;

    if (!this.schedulerTimer) {
      this.schedulerTimer = setInterval(() => this._schedulerTick(), 45);
    }
    this._emitChange();
    return true;
  }

  stopSynth() {
    this.synthEnabled = false;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.28);
    }
    this._emitChange();
  }

  /**
   * 切章自動切換編曲（若使用者尚未開啟音樂，只更新目前目標章節，絕不自動發聲！）
   */
  setChapterTrack(trackKey) {
    if (!TRACK_METADATA[trackKey]) return;
    if (this.currentTrack === trackKey) return;
    this.currentTrack = trackKey;
    this.stepIndex = 0;
    this.subStep = 0;

    if (this.synthEnabled && this.ctx && this.masterGain) {
      // 平滑交叉淡入淡出感
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.08, now + 0.16);
      this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.55);
      this.nextNoteTime = now + 0.14;
    }
    this._emitChange();
  }

  /**
   * 終章「握住分支」動態推高潮：level ∈ [0, 1]
   */
  setClimaxLevel(level) {
    const safe = Number.isFinite(level) ? level : 0;
    this.climaxLevel = Math.max(0, Math.min(1, safe));
  }

  // ==================== 本機 MP3 播放器（File API，不上傳，與合成配樂互斥） ====================

  loadMp3Files(fileList) {
    if (!fileList || fileList.length === 0) return false;
    // 釋放舊的 Object URL
    this.mp3Playlist.forEach((item) => {
      try {
        URL.revokeObjectURL(item.url);
      } catch {
        // ignore
      }
    });

    this.mp3Playlist = Array.from(fileList)
      .filter((f) => f && (f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac)$/i.test(f.name)))
      .map((f) => ({
        name: f.name.replace(/\.[^.]+$/, ''),
        url: URL.createObjectURL(f)
      }));

    if (this.mp3Playlist.length === 0) {
      this.mp3Index = -1;
      this._emitChange();
      return false;
    }

    this.playMp3(0);
    return true;
  }

  playMp3(index = 0) {
    if (this.mp3Playlist.length === 0) return false;
    const idx = ((index % this.mp3Playlist.length) + this.mp3Playlist.length) % this.mp3Playlist.length;
    this.mp3Index = idx;

    // 嚴格互斥：播放 MP3 前自動關閉 Web Audio 合成配樂！
    if (this.synthEnabled) {
      this.stopSynth();
    }

    this.mp3Audio.src = this.mp3Playlist[idx].url;
    this.mp3Audio.play().then(() => {
      this.mp3Playing = true;
      this._emitChange();
    }).catch(() => {
      this.mp3Playing = false;
      this._emitChange();
    });
    this._emitChange();
    return true;
  }

  toggleMp3PlayPause() {
    if (this.mp3Playlist.length === 0) return false;
    if (this.mp3Playing) {
      this.pauseMp3();
      return false;
    }
    // 嚴格互斥
    if (this.synthEnabled) {
      this.stopSynth();
    }
    if (!this.mp3Audio.src && this.mp3Playlist.length > 0) {
      return this.playMp3(Math.max(0, this.mp3Index));
    }
    this.mp3Audio.play().then(() => {
      this.mp3Playing = true;
      this._emitChange();
    }).catch(() => {});
    return true;
  }

  pauseMp3() {
    this.mp3Audio.pause();
    this.mp3Playing = false;
    this._emitChange();
  }

  stopMp3() {
    this.mp3Audio.pause();
    this.mp3Audio.currentTime = 0;
    this.mp3Playing = false;
    this._emitChange();
  }

  nextMp3() {
    if (this.mp3Playlist.length === 0) return;
    this.playMp3(this.mp3Index + 1);
  }

  prevMp3() {
    if (this.mp3Playlist.length === 0) return;
    this.playMp3(this.mp3Index - 1);
  }

  setMp3Volume(val) {
    const safe = Number.isFinite(val) ? val : 0.65;
    this.mp3Audio.volume = Math.max(0, Math.min(1, safe));
    this._emitChange();
  }

  // ==================== Lookahead 排程與樂器合成器 ====================

  _schedulerTick() {
    if (!this.synthEnabled || !this.ctx) return;
    const lookahead = 0.16;
    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      this._scheduleCurrentStep(this.nextNoteTime);
      this._advanceStep();
    }
  }

  _advanceStep() {
    const meta = TRACK_METADATA[this.currentTrack] || TRACK_METADATA.title;
    const secPerBeat = 60 / meta.bpm;
    // 每拍細分 2 格（8 分音符 / 16 分音符律動）
    const subDur = (secPerBeat * meta.stepBeats) * 0.5;
    this.nextNoteTime += subDur;

    this.subStep = (this.subStep + 1) % 2;
    if (this.subStep === 0) {
      this.stepIndex = (this.stepIndex + 1) % LOKI_LEITMOTIF_MIDI.length;
    }
  }

  _scheduleCurrentStep(t) {
    const track = this.currentTrack;
    const meta = TRACK_METADATA[track] || TRACK_METADATA.title;
    const beatDur = (60 / meta.bpm) * meta.stepBeats;
    const step = this.stepIndex;
    const isMain = this.subStep === 0;
    const melodyMidi = LOKI_LEITMOTIF_MIDI[step];
    const bassMidi = BASS_PROGRESSION_MIDI[step];
    const chord = CHORD_VOICINGS_MINOR[step];

    if (track === 'title' || track === 'prologue') {
      if (isMain) {
        this._playHarpPluck(midiToFreq(melodyMidi), t, beatDur * 1.4, 0.16);
        if (step % 2 === 0) {
          this._playWarmString(midiToFreq(bassMidi), t, beatDur * 2.1, 0.14, 620);
          chord.forEach((m, idx) => {
            this._playHarpPluck(midiToFreq(m + 12), t + idx * 0.08, beatDur * 1.1, 0.055);
          });
        }
      }
      return;
    }

    if (track === 'ch1') {
      // 第一章・童年：調皮撥弦小調（Pizzicato + 跳躍低音 + 木琴附點）
      if (isMain) {
        const octShift = step >= 12 ? 12 : 0;
        this._playPizzicato(midiToFreq(melodyMidi + octShift), t, beatDur * 0.85, 0.2);
        if (step % 2 === 0) {
          this._playPizzicato(midiToFreq(bassMidi + 12), t, beatDur * 0.75, 0.16, true);
        }
      } else {
        // 反拍調皮撥弦伴奏
        const offNote = chord[step % chord.length] + 12;
        this._playPizzicato(midiToFreq(offNote), t, beatDur * 0.45, 0.085);
        if (step % 4 === 3) {
          // 小跳音戲謔點綴
          this._playPizzicato(midiToFreq(melodyMidi + 7), t, beatDur * 0.4, 0.075);
        }
      }
      return;
    }

    if (track === 'ch2') {
      // 第二章・成人阿斯嘉：陰沉銅管（厚重圓號／長號＋低音五度＋定音鼓）
      if (isMain) {
        this._playDarkBrass(midiToFreq(melodyMidi - 12), t, beatDur * 0.96, 0.19);
        this._playDarkBrass(midiToFreq(melodyMidi), t, beatDur * 0.92, 0.1);
        if (step % 2 === 0) {
          this._playDarkBrass(midiToFreq(bassMidi), t, beatDur * 1.95, 0.17);
          this._playTimpani(midiToFreq(bassMidi), t, 0.45, 0.22);
        }
        if (step % 4 === 2) {
          this._playTimpani(midiToFreq(bassMidi + 7), t, 0.35, 0.15);
        }
      } else if (step % 4 === 3) {
        this._playTimpani(midiToFreq(bassMidi), t, 0.22, 0.13);
      }
      return;
    }

    if (track === 'ch3') {
      // 第三章・紐約大戰：侵略性節奏（電子軍鼓＋重低音脈衝＋尖銳銅管主旋律）
      this._playAggroBass(midiToFreq(bassMidi), t, beatDur * 0.42, isMain ? 0.18 : 0.11);
      if (isMain) {
        this._playKick(t, 0.28);
        this._playSharpLead(midiToFreq(melodyMidi), t, beatDur * 0.72, 0.15);
        if (step % 2 === 1) {
          this._playSnare(t, 0.16);
        }
        if (step % 4 === 0) {
          this._playDarkBrass(midiToFreq(bassMidi + 12), t, beatDur * 1.1, 0.14);
        }
      } else {
        this._playHiHat(t, 0.065);
        if (step % 2 === 1) {
          this._playKick(t, 0.16);
        }
      }
      return;
    }

    if (track === 'ch4') {
      // 第四章・TVA：70 年代復古合成器（微失諧類比 Lead + 磁帶顫音 + 復古琶音）
      if (isMain) {
        this._playRetroSynthLead(midiToFreq(melodyMidi), t, beatDur * 0.95, 0.155);
        if (step % 2 === 0) {
          this._playRetroAnalogPad(chord.map((m) => midiToFreq(m)), t, beatDur * 1.95, 0.065);
        }
        this._playRetroArp(midiToFreq(bassMidi + 12), t, beatDur * 0.48, 0.12);
      } else {
        const arpNote = chord[(step + 1) % chord.length] + 12;
        this._playRetroArp(midiToFreq(arpNote), t, beatDur * 0.45, 0.085);
      }
      return;
    }

    if (track === 'ch5') {
      // 第五章・時間滑移：緊張弦樂（急促 Spiccato 弦樂＋時鐘滴答＋不安定滑移音）
      this._playClockTick(t, isMain ? 0.11 : 0.055, isMain ? 2400 : 3400);
      this._playSpiccatoString(midiToFreq(bassMidi + 12), t, beatDur * 0.42, isMain ? 0.15 : 0.095);
      if (isMain) {
        const slipDetune = (step === 3 || step === 10) ? 1.012 : 1.0;
        this._playTenseStringLead(midiToFreq(melodyMidi) * slipDetune, t, beatDur * 0.85, 0.16);
        if (step % 4 === 0) {
          this._playWarmString(midiToFreq(bassMidi), t, beatDur * 2.0, 0.15, 900);
        }
      } else {
        const ost = chord[step % chord.length] + 12;
        this._playSpiccatoString(midiToFreq(ost), t, beatDur * 0.36, 0.09);
      }
      return;
    }

    if (track === 'ch6') {
      // 終章・時間之神：同一主題旋律【莊嚴宏大管弦合唱版】！
      // 隨 climaxLevel (0..1) 層層疊加，推至光明神聖最高潮，絕非悲傷告別！
      const c = this.climaxLevel;
      const majChord = CHORD_VOICINGS_MAJESTIC[step];
      // 在高潮段讓終止音與經過音更輝煌昂揚（step 14 昇為 A4 推進向 D5 高峰）
      const heroicMidi = (step === 14 && c > 0.45) ? 69 : melodyMidi;

      if (isMain) {
        // 1. 管弦長音低音＋大提琴根音
        if (step % 2 === 0) {
          this._playWarmString(midiToFreq(bassMidi), t, beatDur * 2.15, 0.18 + c * 0.08, 950 + c * 700);
          // 2. 合成人聲合唱墊（Formant Choir Pad — Ah/Oh 宏大聖詠感！）
          const choirNotes = majChord.map((m) => midiToFreq(m + (c > 0.6 ? 12 : 0)));
          this._playFormantChoirPad(choirNotes, t, beatDur * 2.15, 0.08 + c * 0.1);
        }

        // 3. 莊嚴管弦銅管＋高音弦樂齊奏洛基主題動機！
        this._playNobleBrass(midiToFreq(heroicMidi), t, beatDur * 1.08, 0.15 + c * 0.11);
        if (c >= 0.25) {
          this._playWarmString(midiToFreq(heroicMidi + 12), t, beatDur * 1.12, 0.07 + c * 0.09, 2600);
        }

        // 4. 隨握住分支數增加：加入莊嚴定音鼓、高音天籟合唱與金輝鐘聲！
        if (c >= 0.35 && step % 2 === 0) {
          this._playTimpani(midiToFreq(bassMidi), t, 0.65, 0.16 + c * 0.12);
        }
        if (c >= 0.55) {
          this._playChoirSopranoNote(midiToFreq(heroicMidi + 12), t, beatDur * 1.05, 0.06 + c * 0.075);
        }
        if (c >= 0.75 && (step === 0 || step === 3 || step === 8 || step === 12 || step === 15)) {
          this._playCathedralBell(midiToFreq(heroicMidi + 12), t, beatDur * 2.2, 0.09);
        }
      } else if (c >= 0.5) {
        // 壯闊弦樂流光琶音，帶來希望與創世脈動
        const arpM = majChord[(step + 1) % majChord.length] + 12;
        this._playHarpPluck(midiToFreq(arpM), t, beatDur * 0.9, 0.06 + c * 0.045);
      }
      return;
    }

    if (track === 'worldtree') {
      // 世界樹自由模式：璀璨宇宙豎琴＋溫暖神聖合唱墊
      const majChord = CHORD_VOICINGS_MAJESTIC[step];
      if (isMain) {
        this._playHarpPluck(midiToFreq(melodyMidi + 12), t, beatDur * 1.6, 0.12);
        this._playHarpPluck(midiToFreq(melodyMidi), t, beatDur * 1.5, 0.09);
        if (step % 2 === 0) {
          this._playFormantChoirPad(majChord.map((m) => midiToFreq(m)), t, beatDur * 2.2, 0.095);
          this._playWarmString(midiToFreq(bassMidi), t, beatDur * 2.2, 0.12, 850);
        }
      } else {
        const spark = majChord[step % majChord.length] + 24;
        this._playHarpPluck(midiToFreq(spark), t, beatDur * 1.1, 0.045);
      }
    }
  }

  // ==================== 原創 Web Audio 合成樂器庫 ====================

  _playPizzicato(freq, t, dur, vol, isBass = false) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = isBass ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isBass ? 750 : 2600, t);
    filter.frequency.exponentialRampToValueAtTime(isBass ? 180 : 480, t + Math.min(0.28, dur));

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.14, dur * 0.65));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  _playHarpPluck(freq, t, dur, vol) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.22;

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.04);
    osc2.stop(t + dur + 0.04);
  }

  _playDarkBrass(freq, t, dur, vol) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 1.0045, t); // 雙圓號群微失諧厚重感

    filter.type = 'lowpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(280, t);
    filter.frequency.linearRampToValueAtTime(1180, t + Math.min(0.24, dur * 0.35));
    filter.frequency.exponentialRampToValueAtTime(420, t + dur);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.08);
    gain.gain.setValueAtTime(vol * 0.85, t + dur * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.04);
    osc2.stop(t + dur + 0.04);
  }

  _playNobleBrass(freq, t, dur, vol) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 0.998, t);

    filter.type = 'lowpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.linearRampToValueAtTime(2400, t + Math.min(0.32, dur * 0.42));
    filter.frequency.linearRampToValueAtTime(1450, t + dur);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.12);
    gain.gain.setValueAtTime(vol * 0.88, t + dur * 0.78);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.05);
    osc2.stop(t + dur + 0.05);
  }

  _playWarmString(freq, t, dur, vol, cutoff = 1400) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.997, t);
    osc2.frequency.setValueAtTime(freq * 1.003, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.28, dur * 0.3));
    gain.gain.setValueAtTime(vol * 0.86, t + dur * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.06);
    osc2.stop(t + dur + 0.06);
  }

  _playSpiccatoString(freq, t, dur, vol) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(2800, freq * 3.2), t);
    filter.Q.value = 1.4;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  _playTenseStringLead(freq, t, dur, vol) {
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(6.8, t);
    lfoGain.gain.setValueAtTime(freq * 0.012, t);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + dur + 0.04);
    lfo.stop(t + dur + 0.04);
  }

  _playAggroBass(freq, t, dur, vol) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);

    filter.type = 'lowpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(980, t);
    filter.frequency.exponentialRampToValueAtTime(210, t + dur);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  _playSharpLead(freq, t, dur, vol) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, t);
    filter.frequency.exponentialRampToValueAtTime(900, t + dur);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  _playRetroSynthLead(freq, t, dur, vol) {
    // 70 年代復古類比合成器：微失諧鋸齒＋方波＋磁帶慢速 LFO 顫音
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 0.996, t);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(4.8, t);
    lfoGain.gain.setValueAtTime(freq * 0.0085, t);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    filter.type = 'lowpass';
    filter.Q.value = 3.8;
    filter.frequency.setValueAtTime(1850, t);
    filter.frequency.exponentialRampToValueAtTime(680, t + dur);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.03);
    gain.gain.setValueAtTime(vol * 0.72, t + dur * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc1.start(t);
    osc2.start(t);
    lfo.start(t);
    osc1.stop(t + dur + 0.05);
    osc2.stop(t + dur + 0.05);
    lfo.stop(t + dur + 0.05);
  }

  _playRetroAnalogPad(freqs, t, dur, vol) {
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, t);
    filter.Q.value = 1.4;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    filter.connect(gain);
    gain.connect(this.masterGain);

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f * (1 + (idx - 1) * 0.003), t);
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });
  }

  _playRetroArp(freq, t, dur, vol) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  /**
   * 合成人聲合唱墊（Formant Choir Pad — 使用三組人聲母音共振峰濾波器 Ah/Oh）
   */
  _playFormantChoirPad(freqs, t, dur, vol) {
    const srcGain = this.ctx.createGain();
    srcGain.gain.setValueAtTime(0.0001, t);
    srcGain.gain.linearRampToValueAtTime(vol, t + Math.min(0.42, dur * 0.32));
    srcGain.gain.setValueAtTime(vol * 0.9, t + dur * 0.72);
    srcGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    // 三組人聲母音共振峰（溫暖莊嚴的合唱 "Ah-Oh" 音色）
    const formants = [
      { freq: 650, q: 4.2, gain: 0.75 },
      { freq: 1150, q: 5.0, gain: 0.52 },
      { freq: 2550, q: 6.2, gain: 0.24 }
    ];

    formants.forEach((fm) => {
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(fm.freq, t);
      bp.Q.value = fm.q;
      const fg = this.ctx.createGain();
      fg.gain.value = fm.gain;
      srcGain.connect(bp);
      bp.connect(fg);
      fg.connect(this.masterGain);
    });

    freqs.forEach((f, idx) => {
      for (const detune of [-0.004, 0.004]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * (1 + detune + idx * 0.0006), t);
        osc.connect(srcGain);
        osc.start(t);
        osc.stop(t + dur + 0.08);
      }
    });
  }

  _playChoirSopranoNote(freq, t, dur, vol) {
    this._playFormantChoirPad([freq], t, dur, vol * 1.15);
  }

  _playCathedralBell(freq, t, dur, vol) {
    // 莊嚴金屬鐘聲泛音列
    const partials = [
      { mult: 1.0, amp: 1.0 },
      { mult: 2.0, amp: 0.45 },
      { mult: 3.0, amp: 0.24 },
      { mult: 4.2, amp: 0.12 }
    ];
    partials.forEach((p) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * p.mult, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * p.amp, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / Math.sqrt(p.mult));
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  _playTimpani(freq, t, dur, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.32, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(42, freq), t + 0.09);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  _playKick(t, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  _playSnare(t, vol) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1750, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.16);
  }

  _playHiHat(t, vol) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6800, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.07);
  }

  _playClockTick(t, vol, freq = 2600) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.value = 9.0;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.045);
  }
}
