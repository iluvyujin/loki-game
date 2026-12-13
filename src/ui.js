import { ALL_STORY_SHARDS, STORY_SHARDS_DATA } from './effects.js';
import { SKIN_CATALOG } from './skins.js';

const SPEAKER_META = {
  洛基: { role: '阿斯嘉二王子 · 詭計之神', glyph: '洛', bg: '#1b7a52' },
  弗麗嘉: { role: '阿斯嘉王后', glyph: '弗', bg: '#c49635' },
  索爾: { role: '雷霆繼承人', glyph: '索', bg: '#b5282c' },
  希芙: { role: '阿斯嘉女戰士', glyph: '希', bg: '#8f2c3a' },
  奧丁: { role: '眾神之父', glyph: '奧', bg: '#a87a1c' },
  阿斯嘉守衛: { role: '王宮守衛', glyph: '衛', bg: '#7d6230' },
  阿斯嘉貴族: { role: '王廷貴族', glyph: '貴', bg: '#6c3e5e' },
  鷹眼: { role: '神盾局神射手 · 克林特·巴頓', glyph: '鷹', bg: '#6a3e94' },
  神盾局特工: { role: '神盾局戰術部隊', glyph: '特', bg: '#2c4666' },
  廣場長者: { role: '斯圖加特市民', glyph: '長', bg: '#5a6370' },
  美國隊長: { role: '復仇者聯盟 · 史蒂夫·羅傑斯', glyph: '隊', bg: '#1e4f9c' },
  黑寡婦: { role: '神盾局頂尖特工 · 娜塔莎', glyph: '寡', bg: '#9e2630' },
  鋼鐵人: { role: '復仇者聯盟 · 東尼·史塔克', glyph: '鐵', bg: '#c43422' },
  浩克: { role: '綠巨人 · 布魯斯·班納', glyph: '浩', bg: '#2f8c3e' },
  'TVA 獵人 B-15': { role: '時間變異管理局 · 獵人隊長', glyph: 'B', bg: '#d96e14' },
  'TVA 獵人': { role: '時間變異管理局', glyph: 'T', bg: '#b85c14' },
  時間小姐: { role: 'TVA 虛擬引導員 · Miss Minutes', glyph: '時', bg: '#e87818' },
  'TVA 職員': { role: '時間變異管理局 · 行政科', glyph: '職', bg: '#8a6638' },
  凱西: { role: 'TVA 證物檔案管理員', glyph: '凱', bg: '#8c6b3f' },
  拉芙娜法官: { role: 'TVA 時間審判庭 · 法官', glyph: '法', bg: '#5a324e' },
  莫比烏斯: { role: 'TVA 時間分析師 · Mobius', glyph: '莫', bg: '#8d562c' },
  'O.B.': { role: 'TVA 維修與研發部 · 烏洛波洛斯', glyph: '歐', bg: '#c48a20' },
  希爾維: { role: '時間變體 · Sylvie', glyph: '希', bg: '#1e7848' },
  經典老年洛基: { role: '1962 經典時間變體', glyph: '老', bg: '#b89422' },
  小孩洛基: { role: '虛空之王 · Kid Loki', glyph: '王', bg: '#228056' },
  鱷魚洛基: { role: '虛空咬合變體 🐊', glyph: '鱷', bg: '#2f8a42' },
  總統洛基: { role: '虛空軍閥 · 競選變體', glyph: '總', bg: '#245c38' },
  吹牛洛基: { role: '誇張戰錘變體', glyph: '吹', bg: '#9e7226' },
  變體手下: { role: '總統洛基軍閥手下', glyph: '幫', bg: '#564d36' },
  遺留之人: { role: '時間盡頭城堡 · 掌管者', glyph: '遺', bg: '#583278' },
  旁白: { role: '敘事', glyph: '✦', bg: '#384b5c' }
};

/**
 * 全繁體中文遊戲介面與對話框控制器（支援第一章與第二章動態 HUD）
 */
export class UIManager {
  constructor(sound, music = null) {
    this.sound = sound;
    this.music = music;

    // 畫面元素參照
    this.loadingScreen = document.getElementById('loading-screen');
    this.loadingBar = document.getElementById('loading-bar');
    this.loadingText = document.getElementById('loading-text');

    this.titleScreen = document.getElementById('title-screen');
    this.btnStartGame = document.getElementById('btn-start-game');
    this.btnTitleWorldTree = document.getElementById('btn-title-worldtree');
    this.titleChapterGrid = document.getElementById('title-chapter-grid');

    this.prologueScreen = document.getElementById('prologue-screen');
    this.prologueTag = document.getElementById('prologue-tag');
    this.prologueSubtitle = document.getElementById('prologue-subtitle');
    this.btnSkipPrologue = document.getElementById('btn-skip-prologue');

    this.sceneTransition = document.getElementById('scene-transition');
    this.transitionSub = document.getElementById('transition-sub');
    this.transitionMain = document.getElementById('transition-main');

    this.hud = document.getElementById('hud');
    this.chapterBadge = document.getElementById('hud-chapter-badge');
    this.questTitle = document.getElementById('hud-quest-title');
    this.questObjective = document.getElementById('hud-quest-objective');
    this.questProgress = document.getElementById('hud-quest-progress');

    this.playerHpPanel = document.getElementById('player-hp-panel');
    this.hpText = document.getElementById('hud-hp-text');
    this.hpFill = document.getElementById('hud-hp-fill');

    this.bossBarPanel = document.getElementById('boss-bar-panel');
    this.bossBarName = document.getElementById('boss-bar-name');
    this.bossBarPct = document.getElementById('boss-bar-pct');
    this.bossBarFill = document.getElementById('boss-bar-fill');

    this.shardCountEl = document.getElementById('hud-shard-count');
    this.shardTotalEl = document.getElementById('hud-shard-total');
    this.btnShards = document.getElementById('btn-shards');
    this.btnSkins = document.getElementById('btn-skins');
    this.btnReturnWorldTree = document.getElementById('btn-return-worldtree');
    this.shardsModal = document.getElementById('shards-modal');
    this.shardsList = document.getElementById('shards-list');
    this.btnCloseShards = document.getElementById('btn-close-shards');

    // 變體皮膚聖壇彈窗
    this.skinModal = document.getElementById('skin-modal');
    this.skinGrid = document.getElementById('skin-grid');
    this.btnCloseSkins = document.getElementById('btn-close-skins');
    this.btnSkinDefault = document.getElementById('btn-skin-default');
    this.skinModalActive = false;

    // 音效、原創合成配樂與本機 MP3 播放器元素
    this.btnAudioToggle = document.getElementById('btn-audio-toggle');
    this.audioIcon = document.getElementById('audio-icon');
    this.audioLabel = document.getElementById('audio-label');

    this.btnMusicToggle = document.getElementById('btn-music-toggle');
    this.musicIcon = document.getElementById('music-icon');
    this.musicLabel = document.getElementById('music-label');
    this.btnMp3Toggle = document.getElementById('btn-mp3-toggle');
    this.mp3ChipLabel = document.getElementById('mp3-chip-label');

    this.musicDrawer = document.getElementById('music-drawer');
    this.btnCloseMusicDrawer = document.getElementById('btn-close-music-drawer');
    this.musicTrackName = document.getElementById('music-track-name');
    this.btnDrawerSynth = document.getElementById('btn-drawer-synth');
    this.mp3FileInput = document.getElementById('mp3-file-input');
    this.btnMp3Pick = document.getElementById('btn-mp3-pick');
    this.mp3TrackName = document.getElementById('mp3-track-name');
    this.btnMp3Prev = document.getElementById('btn-mp3-prev');
    this.btnMp3Play = document.getElementById('btn-mp3-play');
    this.btnMp3Next = document.getElementById('btn-mp3-next');
    this.btnMp3Stop = document.getElementById('btn-mp3-stop');
    this.mp3VolumeSlider = document.getElementById('mp3-volume-slider');

    // 第五章蒙太奇計數器 & 終章人生閃回字幕
    this.timeslipCounter = document.getElementById('timeslip-counter');
    this.timeslipAttempt = document.getElementById('timeslip-attempt');
    this.timeslipYears = document.getElementById('timeslip-years');
    this.timeslipStatus = document.getElementById('timeslip-status');

    this.flashbackBanner = document.getElementById('flashback-banner');
    this.flashbackTitle = document.getElementById('flashback-title');
    this.flashbackText = document.getElementById('flashback-text');
    this.flashbackTimeout = null;

    this.toastBanner = document.getElementById('toast-banner');
    this.toastTitle = document.getElementById('toast-title');
    this.toastBody = document.getElementById('toast-body');
    this.toastTimeout = null;

    this.interactPrompt = document.getElementById('interact-prompt');
    this.interactLabel = document.getElementById('interact-label');
    this.controlsStrip = document.getElementById('controls-strip');
    this.skillBarEl = document.getElementById('skill-bar');

    this.scepterReticle = document.getElementById('scepter-reticle');

    this.flightHud = document.getElementById('flight-hud');
    this.flightLabelLeft = document.getElementById('flight-label-left');
    this.flightLabelRight = document.getElementById('flight-label-right');
    this.flightControlsTip = document.getElementById('flight-controls-tip');
    this.flightSpeed = document.getElementById('flight-speed');
    this.flightRings = document.getElementById('flight-rings');
    this.flightBoostFill = document.getElementById('flight-boost-fill');

    // TVA 電梯樓層選擇彈窗
    this.elevatorModal = document.getElementById('tva-elevator-modal');
    this.elevatorCurrentFloor = document.getElementById('elevator-current-floor');
    this.elevatorButtons = document.getElementById('tva-elevator-buttons');
    this.btnCloseElevator = document.getElementById('btn-close-elevator');
    this.elevatorActive = false;

    this.skillSlots = {
      1: {
        el: document.getElementById('skill-1'),
        icon: document.getElementById('skill-1-icon'),
        name: document.getElementById('skill-1-name'),
        mask: document.getElementById('skill-1-cd'),
        text: document.getElementById('skill-1-cd-text')
      },
      2: {
        el: document.getElementById('skill-2'),
        icon: document.getElementById('skill-2-icon'),
        name: document.getElementById('skill-2-name'),
        mask: document.getElementById('skill-2-cd'),
        text: document.getElementById('skill-2-cd-text')
      },
      3: {
        el: document.getElementById('skill-3'),
        icon: document.getElementById('skill-3-icon'),
        name: document.getElementById('skill-3-name'),
        mask: document.getElementById('skill-3-cd'),
        text: document.getElementById('skill-3-cd-text')
      },
      Q: {
        el: document.getElementById('skill-q'),
        icon: document.getElementById('skill-q-icon'),
        name: document.getElementById('skill-q-name'),
        mask: document.getElementById('skill-q-cd'),
        text: document.getElementById('skill-q-cd-text')
      },
      F: {
        el: document.getElementById('skill-f'),
        icon: document.getElementById('skill-f-icon'),
        name: document.getElementById('skill-f-name'),
        mask: document.getElementById('skill-f-cd'),
        text: document.getElementById('skill-f-cd-text')
      },
      G: {
        el: document.getElementById('skill-g'),
        icon: document.getElementById('skill-g-icon'),
        name: document.getElementById('skill-g-name'),
        mask: document.getElementById('skill-g-cd'),
        text: document.getElementById('skill-g-cd-text')
      },
      R: {
        el: document.getElementById('skill-r'),
        icon: document.getElementById('skill-r-icon'),
        name: document.getElementById('skill-r-name'),
        mask: document.getElementById('skill-r-cd'),
        text: document.getElementById('skill-r-cd-text')
      },
      4: {
        el: document.getElementById('skill-4'),
        icon: document.getElementById('skill-4-icon'),
        name: document.getElementById('skill-4-name'),
        mask: document.getElementById('skill-4-cd'),
        text: document.getElementById('skill-4-cd-text')
      },
      V: {
        el: document.getElementById('skill-v'),
        icon: document.getElementById('skill-v-icon'),
        name: document.getElementById('skill-v-name'),
        mask: document.getElementById('skill-v-cd'),
        text: document.getElementById('skill-v-cd-text')
      },
      T: {
        el: document.getElementById('skill-t'),
        icon: document.getElementById('skill-t-icon'),
        name: document.getElementById('skill-t-name'),
        mask: document.getElementById('skill-t-cd'),
        text: document.getElementById('skill-t-cd-text')
      },
      X: {
        el: document.getElementById('skill-x'),
        icon: document.getElementById('skill-x-icon'),
        name: document.getElementById('skill-x-name'),
        mask: document.getElementById('skill-x-cd'),
        text: document.getElementById('skill-x-cd-text')
      },
      C: {
        el: document.getElementById('skill-c'),
        icon: document.getElementById('skill-c-icon'),
        name: document.getElementById('skill-c-name'),
        mask: document.getElementById('skill-c-cd'),
        text: document.getElementById('skill-c-cd-text')
      }
    };

    this.dialogueOverlay = document.getElementById('dialogue-overlay');
    this.dialogueEmblem = document.getElementById('dialogue-emblem');
    this.dialogueSpeaker = document.getElementById('dialogue-speaker');
    this.dialogueRole = document.getElementById('dialogue-role');
    this.dialogueText = document.getElementById('dialogue-text');
    this.dialogueChoices = document.getElementById('dialogue-choices');
    this.dialogueFooter = document.getElementById('dialogue-footer');
    this.btnDialogueNext = document.getElementById('btn-dialogue-next');

    this.screenFlash = document.getElementById('screen-flash');
    this.timeslipFlash = document.getElementById('timeslip-flash');

    this.chapterEndScreen = document.getElementById('chapter-end-screen');
    this.endSummary = document.getElementById('end-summary');
    this.btnEnterChapter2 = document.getElementById('btn-enter-chapter2');
    this.btnReplayChapter = document.getElementById('btn-replay-chapter');
    this.btnBackTitle = document.getElementById('btn-back-title');

    this.chapter2EndScreen = document.getElementById('chapter2-end-screen');
    this.ch2EndSummary = document.getElementById('ch2-end-summary');
    this.btnEnterChapter3 = document.getElementById('btn-enter-chapter3');
    this.btnReplayChapter2 = document.getElementById('btn-replay-chapter2');
    this.btnCh2BackTitle = document.getElementById('btn-ch2-back-title');

    this.chapter3EndScreen = document.getElementById('chapter3-end-screen');
    this.ch3EndSummary = document.getElementById('ch3-end-summary');
    this.btnEnterChapter4 = document.getElementById('btn-enter-chapter4');
    this.btnReplayChapter3 = document.getElementById('btn-replay-chapter3');
    this.btnCh3BackTitle = document.getElementById('btn-ch3-back-title');

    this.chapter4EndScreen = document.getElementById('chapter4-end-screen');
    this.ch4EndSummary = document.getElementById('ch4-end-summary');
    this.btnEnterChapter5 = document.getElementById('btn-enter-chapter5');
    this.btnReplayChapter4 = document.getElementById('btn-replay-chapter4');
    this.btnCh4BackTitle = document.getElementById('btn-ch4-back-title');

    this.chapter5EndScreen = document.getElementById('chapter5-end-screen');
    this.ch5EndSummary = document.getElementById('ch5-end-summary');
    this.btnEnterChapter6 = document.getElementById('btn-enter-chapter6');
    this.btnReplayChapter5 = document.getElementById('btn-replay-chapter5');
    this.btnCh5BackTitle = document.getElementById('btn-ch5-back-title');

    this.chapter6EndScreen = document.getElementById('chapter6-end-screen');
    this.ch6EndSummary = document.getElementById('ch6-end-summary');
    this.btnEnterWorldTree = document.getElementById('btn-enter-worldtree');
    this.btnReplayChapter6 = document.getElementById('btn-replay-chapter6');
    this.btnCh6BackTitle = document.getElementById('btn-ch6-back-title');

    // 對話引擎狀態
    this.dialogueActive = false;
    this.dialogueQueue = [];
    this.dialogueOnFinish = null;
    this.dialogueLockUntil = 0;

    this._bindInternalEvents();
  }

  _bindInternalEvents() {
    this.btnDialogueNext.addEventListener('click', () => {
      this.advanceDialogue();
    });

    this.btnAudioToggle.addEventListener('click', () => {
      const enabled = this.sound.toggle();
      this.setAudioState(enabled);
    });

    this.btnCloseShards.addEventListener('click', () => {
      this.sound.playClick();
      this.shardsModal.classList.remove('active');
    });

    this.shardsModal.addEventListener('click', (e) => {
      if (e.target === this.shardsModal) {
        this.shardsModal.classList.remove('active');
      }
    });

    if (this.btnCloseElevator) {
      this.btnCloseElevator.addEventListener('click', () => {
        this.sound.playClick();
        this.closeElevatorModal();
      });
    }
    if (this.elevatorModal) {
      this.elevatorModal.addEventListener('click', (e) => {
        if (e.target === this.elevatorModal) {
          this.closeElevatorModal();
        }
      });
    }

    // 變體皮膚聖壇彈窗關閉
    if (this.btnCloseSkins) {
      this.btnCloseSkins.addEventListener('click', () => {
        this.sound.playClick();
        this.closeSkinModal();
      });
    }
    if (this.skinModal) {
      this.skinModal.addEventListener('click', (e) => {
        if (e.target === this.skinModal) this.closeSkinModal();
      });
    }

    // 配樂與本機 MP3 播放器事件（絕不自動播放，全由使用者手動觸發！）
    if (this.music) {
      this.music.onChange((st) => this._syncMusicUI(st));
      this._syncMusicUI(this.music.getState());

      if (this.btnMusicToggle) {
        this.btnMusicToggle.addEventListener('click', () => {
          this.sound.playClick();
          this.music.toggleSynth();
        });
      }
      if (this.btnDrawerSynth) {
        this.btnDrawerSynth.addEventListener('click', () => {
          this.sound.playClick();
          this.music.toggleSynth();
        });
      }
      if (this.btnMp3Toggle && this.musicDrawer) {
        this.btnMp3Toggle.addEventListener('click', () => {
          this.sound.playClick();
          this.musicDrawer.classList.toggle('hidden');
        });
      }
      if (this.btnCloseMusicDrawer && this.musicDrawer) {
        this.btnCloseMusicDrawer.addEventListener('click', () => {
          this.sound.playClick();
          this.musicDrawer.classList.add('hidden');
        });
      }
      if (this.btnMp3Pick && this.mp3FileInput) {
        this.btnMp3Pick.addEventListener('click', () => {
          this.mp3FileInput.click();
        });
        this.mp3FileInput.addEventListener('change', (e) => {
          const files = e.target.files;
          if (files && files.length > 0) {
            const ok = this.music.loadMp3Files(files);
            if (!ok) {
              this.showToast('未辨識到音訊檔案', '請選擇本機 MP3 / WAV / OGG / M4A 音檔。', 'alert', 2800);
            }
          }
          e.target.value = '';
        });
      }
      if (this.btnMp3Play) {
        this.btnMp3Play.addEventListener('click', () => {
          if (!this.music.toggleMp3PlayPause() && !this.music.getState().mp3HasTracks) {
            this.mp3FileInput?.click();
          }
        });
      }
      if (this.btnMp3Prev) {
        this.btnMp3Prev.addEventListener('click', () => this.music.prevMp3());
      }
      if (this.btnMp3Next) {
        this.btnMp3Next.addEventListener('click', () => this.music.nextMp3());
      }
      if (this.btnMp3Stop) {
        this.btnMp3Stop.addEventListener('click', () => this.music.stopMp3());
      }
      if (this.mp3VolumeSlider) {
        this.mp3VolumeSlider.addEventListener('input', (e) => {
          this.music.setMp3Volume(Number(e.target.value) / 100);
        });
      }
    }
  }

  _syncMusicUI(st) {
    if (!st) return;
    if (this.musicIcon) this.musicIcon.textContent = st.synthEnabled ? '🎶' : '🎵';
    if (this.musicLabel) this.musicLabel.textContent = st.synthEnabled ? '配樂：開' : '配樂：關';
    if (this.btnMusicToggle) {
      this.btnMusicToggle.classList.toggle('active-audio', st.synthEnabled);
      this.btnMusicToggle.title = `目前編曲：${st.trackName}（點擊切換開關，絕不自動播放）`;
    }
    if (this.musicTrackName) {
      this.musicTrackName.textContent = st.trackName;
    }
    if (this.btnDrawerSynth) {
      this.btnDrawerSynth.textContent = st.synthEnabled ? '關閉配樂' : '開啟配樂';
      this.btnDrawerSynth.classList.toggle('btn-mini-primary', !st.synthEnabled);
    }
    if (this.btnMp3Toggle) {
      this.btnMp3Toggle.classList.toggle('active-audio', st.mp3Playing);
    }
    if (this.mp3ChipLabel) {
      this.mp3ChipLabel.textContent = st.mp3Playing ? 'MP3 播放中' : 'MP3';
    }
    if (this.mp3TrackName) {
      if (st.mp3HasTracks) {
        this.mp3TrackName.textContent = `♪ (${st.mp3Index + 1}/${st.mp3Count}) ${st.mp3TrackName}`;
      } else {
        this.mp3TrackName.textContent = '尚未載入本機音檔';
      }
    }
    if (this.btnMp3Play) {
      this.btnMp3Play.textContent = st.mp3Playing ? '⏸ 暫停' : '▶ 播放';
    }
  }

  openSkinModal(skinManager) {
    if (!this.skinModal || !skinManager) return;
    this.sound.playClick();
    this.skinModalActive = true;
    this.setInteractPrompt(null);

    const renderGrid = () => {
      const curId = skinManager.activeSkinId;
      this.skinGrid.innerHTML = '';
      SKIN_CATALOG.forEach((sk) => {
        const card = document.createElement('button');
        card.className = `skin-card${curId === sk.id ? ' active-skin' : ''}`;
        card.innerHTML = `
          <div class="skin-card-top">
            <span class="skin-card-name">${sk.name}</span>
            <span class="skin-card-badge" style="background:${sk.color}">${sk.badge}</span>
          </div>
          <div class="skin-card-sub">${sk.subtitle}</div>
          <div class="skin-card-desc">${sk.desc}</div>
        `;
        card.addEventListener('click', () => {
          skinManager.setSkin(sk.id);
          renderGrid();
        });
        this.skinGrid.appendChild(card);
      });
    };
    renderGrid();

    if (this.btnSkinDefault) {
      this.btnSkinDefault.onclick = () => {
        this.sound.playClick();
        skinManager.setSkin(null);
        renderGrid();
        this.showToast('已恢復章節預設造型', '各章節將顯示原本的劇情服裝（世界樹預設為時間之神長袍）。', 'normal', 2600);
      };
    }

    this.skinModal.classList.add('active');
  }

  closeSkinModal() {
    this.skinModalActive = false;
    if (this.skinModal) {
      this.skinModal.classList.remove('active');
    }
  }

  setReturnWorldTreeVisible(visible) {
    if (this.btnReturnWorldTree) {
      this.btnReturnWorldTree.classList.toggle('hidden', !visible);
    }
  }

  openElevatorModal(floors, currentFloorId, onSelectFloor) {
    if (!this.elevatorModal) return;
    this.sound.playClick();
    this.elevatorActive = true;
    this.setInteractPrompt(null);

    const cur = floors.find((f) => f.id === currentFloorId) || floors[1];
    if (this.elevatorCurrentFloor && cur) {
      this.elevatorCurrentFloor.textContent = `${cur.code} ${cur.name}`;
    }

    this.elevatorButtons.innerHTML = '';
    [...floors].reverse().forEach((fl) => {
      const btn = document.createElement('button');
      btn.className = `tva-floor-btn${fl.id === currentFloorId ? ' current-floor' : ''}`;
      btn.innerHTML = `
        <span class="tva-floor-code">${fl.code}</span>
        <div>
          <div class="tva-floor-name">${fl.name}</div>
          <div class="tva-floor-desc">${fl.desc}</div>
        </div>
      `;
      btn.addEventListener('click', () => {
        this.sound.playClick();
        this.closeElevatorModal();
        if (onSelectFloor) onSelectFloor(fl);
      });
      this.elevatorButtons.appendChild(btn);
    });

    this.elevatorModal.classList.add('active');
  }

  closeElevatorModal() {
    this.elevatorActive = false;
    if (this.elevatorModal) {
      this.elevatorModal.classList.remove('active');
    }
  }

  setLoading(percent, message) {
    this.loadingBar.style.width = `${percent}%`;
    if (message) this.loadingText.textContent = message;
  }

  hideLoading() {
    this.loadingScreen.classList.remove('active');
    setTimeout(() => {
      this.loadingScreen.classList.add('hidden');
    }, 550);
  }

  showTitle(visible) {
    this.titleScreen.classList.toggle('active', visible);
  }

  showPrologue(visible, skipLabel = '跳過序章') {
    if (visible) {
      this.btnSkipPrologue.textContent = skipLabel;
    }
    this.prologueScreen.classList.toggle('active', visible);
  }

  setPrologueLine(tag, text) {
    this.prologueTag.textContent = tag;
    this.prologueSubtitle.classList.add('fade');
    setTimeout(() => {
      this.prologueSubtitle.textContent = text;
      this.prologueSubtitle.classList.remove('fade');
    }, 180);
  }

  playSceneTransition(sub, main, onMidpoint) {
    this.transitionSub.textContent = sub;
    this.transitionMain.textContent = main;
    this.sceneTransition.classList.add('active');
    setTimeout(() => {
      if (onMidpoint) onMidpoint();
      setTimeout(() => {
        this.sceneTransition.classList.remove('active');
      }, 950);
    }, 520);
  }

  showHud(visible) {
    this.hud.classList.toggle('hidden', !visible);
  }

  setChapterBadge(text) {
    this.chapterBadge.textContent = text;
  }

  /**
   * 切換第一～七章的技能列、血量條、任務面板重置與底部操作提示
   */
  setChapterMode(chapterNum) {
    this.setSkillBarVisible(true);
    this.showFlightHud(false);
    this.showTimeSlipCounter(false);
    this.showFlashbackBanner(false);
    this.showBossBar(false);

    // 切章時立即清空／重置左上任務面板，徹底杜絕第一章文字殘留！
    const defaultQuests = {
      1: ['母親的魔法課', '前往花園北側找弗麗嘉對話', '進度 1 / 5'],
      2: ['第二章 · 王座與霜寒', '載入阿斯嘉王宮大廳……', '進度 1 / 4'],
      3: ['第三章 · 攻擊紐約', '載入神盾局基地與曼哈頓……', '進度 1 / 5'],
      4: ['第四章 · TVA 入境處理', '載入時間變異管理局接待大廳……', '進度 1 / 6'],
      5: ['第五章 · 時間滑移', '載入失控時間滑移場景……', '進度 1 / 5'],
      6: ['終章 · 時間之神', '走向織布機走廊，迎向最後抉擇……', '進度 1 / 4'],
      7: ['世界樹自由模式', '自由逛世界樹、選章重玩與切換變體皮膚', '自由漫遊']
    };
    const dq = defaultQuests[chapterNum] || defaultQuests[1];
    this.clearQuest(dq[0], dq[1], dq[2]);

    Object.values(this.skillSlots).forEach((s) => {
      if (!s || !s.el) return;
      s.el.classList.remove('magic-nullified', 'tva-orange', 'fizzle-flash', 'timeslip-urgent');
    });

    if (this.btnSkins) {
      this.btnSkins.classList.toggle('hidden', chapterNum !== 7);
    }
    if (this.skillSlots.X) this.skillSlots.X.el.classList.add('hidden');
    if (this.skillSlots.C) this.skillSlots.C.el.classList.add('hidden');

    if (chapterNum === 1) {
      this.setChapterBadge('第一章 · 阿斯嘉王宮花園');
      this.playerHpPanel.classList.add('hidden');
      this.bossBarPanel.classList.add('hidden');
      this.btnShards.classList.remove('hidden');

      this.skillSlots[1].icon.textContent = '🦋';
      this.skillSlots[1].name.textContent = '小幻術';
      this.skillSlots[1].el.title = '施放小幻術：召喚幻術蝴蝶並製造假聲音引開守衛';

      this.skillSlots[2].icon.textContent = '🐍';
      this.skillSlots[2].name.textContent = '變蛇';
      this.skillSlots[2].el.title = '變身為翡翠小蛇潛行，靠近索爾可觸發惡作劇';

      this.skillSlots[3].icon.textContent = '✨';
      this.skillSlots[3].name.textContent = '隱形';
      this.skillSlots[3].el.title = '短暫隱形 3 秒，避開守衛視線';

      this.skillSlots.Q.el.classList.add('hidden');
      this.skillSlots.F.el.classList.add('hidden');
      this.skillSlots.G.el.classList.add('hidden');
      this.skillSlots.R.el.classList.add('hidden');
      this.skillSlots[4].el.classList.add('hidden');
      this.skillSlots.V.el.classList.add('hidden');
      this.skillSlots.T.el.classList.add('hidden');
      this.setScepterReticleVisible(false);

      this.controlsStrip.innerHTML = `
        <span><kbd>WASD</kbd> 移動</span>
        <span><kbd>Shift</kbd> 跑步</span>
        <span><kbd>滑鼠拖曳</kbd> 旋轉視角</span>
        <span><kbd>E</kbd> 互動</span>
      `;
    } else if (chapterNum === 2) {
      this.playerHpPanel.classList.remove('hidden');
      this.btnShards.classList.add('hidden');

      this.skillSlots[1].icon.textContent = '👥';
      this.skillSlots[1].name.textContent = '完整分身';
      this.skillSlots[1].el.title = '按 1 召喚會走動的分身誘敵；分身存在時再按 1 瞬間換位';

      this.skillSlots[2].icon.textContent = '🛡️';
      this.skillSlots[2].name.textContent = '變形守衛';
      this.skillSlots[2].el.title = '變形為阿斯嘉守衛外觀混入，守衛不會警戒';

      this.skillSlots[3].icon.textContent = '🗡️';
      this.skillSlots[3].name.textContent = '隱形匕首';
      this.skillSlots[3].el.title = '隱形 4.5 秒，期間以 F 攻擊觸發高額背刺';

      this.skillSlots.Q.el.classList.remove('hidden');
      this.skillSlots.F.el.classList.remove('hidden');
      this.skillSlots.F.icon.textContent = '🗡️';
      this.skillSlots.F.name.textContent = '匕首連段';
      this.skillSlots.F.el.title = '雙匕首三段連擊（隱形或繞背施放觸發高額背刺）';
      this.skillSlots.G.el.classList.add('hidden');
      this.skillSlots.R.el.classList.add('hidden');
      this.skillSlots[4].el.classList.add('hidden');
      this.skillSlots.V.el.classList.add('hidden');
      this.skillSlots.T.el.classList.add('hidden');
      this.setScepterReticleVisible(false);

      this.controlsStrip.innerHTML = `
        <span><kbd>WASD</kbd> 移動</span>
        <span><kbd>Shift</kbd> 衝刺</span>
        <span><kbd>F</kbd> 匕首連段</span>
        <span><kbd>Q</kbd> 念力</span>
        <span><kbd>1</kbd> 分身/換位</span>
        <span><kbd>2</kbd> 變形</span>
        <span><kbd>3</kbd> 隱形</span>
        <span><kbd>E</kbd> 互動</span>
      `;
    } else if (chapterNum === 3) {
      // 第三章：攻擊紐約（延續第二章技能＋新增 R 心靈權杖＋紐約戰場解鎖 4 號令奇塔瑞）
      this.playerHpPanel.classList.remove('hidden');
      this.btnShards.classList.add('hidden');

      this.skillSlots[1].icon.textContent = '👥';
      this.skillSlots[1].name.textContent = '完整分身';
      this.skillSlots[1].el.title = '按 1 召喚會走動的分身吸引敵人火力；再按 1 瞬間換位';

      this.skillSlots[2].icon.textContent = '🕶️';
      this.skillSlots[2].name.textContent = '偽裝特工';
      this.skillSlots[2].el.title = '變形偽裝為神盾局特工，暫時躲避敵方鎖定';

      this.skillSlots[3].icon.textContent = '🗡️';
      this.skillSlots[3].name.textContent = '隱形匕首';
      this.skillSlots[3].el.title = '隱形 4.5 秒，擺脫鎖定並於近身觸發高額背刺';

      this.skillSlots.Q.el.classList.remove('hidden');
      this.skillSlots.F.el.classList.remove('hidden');
      this.skillSlots.F.icon.textContent = '🗡️';
      this.skillSlots.F.name.textContent = '匕首連段';
      this.skillSlots.F.el.title = '雙匕首三段連擊（隱形或繞背施放觸發高額背刺）';
      this.skillSlots.G.el.classList.remove('hidden');
      this.skillSlots.R.el.classList.remove('hidden');
      this.skillSlots[4].el.classList.add('hidden');
      this.skillSlots.V.el.classList.add('hidden');
      this.skillSlots.T.el.classList.add('hidden');

      this.controlsStrip.innerHTML = `
        <span><kbd>WASD</kbd> 移動</span>
        <span><kbd>左鍵拖曳</kbd> 視角</span>
        <span><kbd>右鍵 / G</kbd> 權杖射擊</span>
        <span><kbd>R</kbd> 心靈操控</span>
        <span><kbd>V</kbd> 飛艇起降</span>
        <span><kbd>F</kbd> 匕首</span>
        <span><kbd>Q</kbd> 念力</span>
        <span><kbd>E</kbd> 互動</span>
      `;
    } else if (chapterNum === 4) {
      // 第四章：時間變異管理局（TVA）
      this.playerHpPanel.classList.remove('hidden');
      this.btnShards.classList.add('hidden');
      this.skillSlots.G.el.classList.add('hidden');
      this.skillSlots.R.el.classList.add('hidden');
      this.skillSlots[4].el.classList.add('hidden');
      this.skillSlots.V.el.classList.add('hidden');
      this.setScepterReticleVisible(false);
      this.setChapter4HudMode({ inTva: true, hasTemPad: false, hasPruneStick: false });
    } else if (chapterNum === 5) {
      // 第五章：時間滑移（核心 X 倒帶＋幻影分身＋隱形＋念力）
      this.playerHpPanel.classList.remove('hidden');
      this.btnShards.classList.add('hidden');
      ['2', 'F', 'G', 'R', '4', 'V', 'T', 'C'].forEach((k) => {
        if (this.skillSlots[k]) this.skillSlots[k].el.classList.add('hidden');
      });
      this.setScepterReticleVisible(false);

      this.skillSlots.X.el.classList.remove('hidden');
      this.skillSlots.X.icon.textContent = '⏪';
      this.skillSlots.X.name.textContent = '時間倒帶';

      this.skillSlots[1].el.classList.remove('hidden');
      this.skillSlots[1].icon.textContent = '👥';
      this.skillSlots[1].name.textContent = '幻影分身';

      this.skillSlots[3].el.classList.remove('hidden');
      this.skillSlots[3].icon.textContent = '✨';
      this.skillSlots[3].name.textContent = '隱形潛行';

      this.skillSlots.Q.el.classList.remove('hidden');
      this.skillSlots.Q.icon.textContent = '🌀';
      this.skillSlots.Q.name.textContent = '念力震波';

      this.controlsStrip.innerHTML = `
        <span><kbd>WASD</kbd> 移動／爬梯</span>
        <span><kbd>Shift</kbd> 衝刺</span>
        <span><kbd>X</kbd> 時間滑移倒帶</span>
        <span><kbd>E</kbd> 電梯／對話／修復</span>
        <span><kbd>左鍵拖曳</kbd> 視角</span>
      `;
    } else if (chapterNum === 6) {
      // 終章：時間之神（純粹抉擇、摧毀織布機與握住分支神力）
      this.playerHpPanel.classList.add('hidden');
      this.btnShards.classList.add('hidden');
      ['1', '2', '3', 'Q', 'G', 'R', '4', 'V', 'T', 'X', 'C'].forEach((k) => {
        if (this.skillSlots[k]) this.skillSlots[k].el.classList.add('hidden');
      });
      this.setScepterReticleVisible(false);

      this.skillSlots.F.el.classList.remove('hidden');
      this.skillSlots.F.icon.textContent = '💚';
      this.skillSlots.F.name.textContent = '翡翠神力';
      this.skillSlots.F.el.title = '釋放時間之神翡翠神力（摧毀織布機／握住瀕死分支）';

      this.controlsStrip.innerHTML = `
        <span><kbd>WASD</kbd> 堅定前行</span>
        <span><kbd>E / F</kbd> 告別／摧毀織布機／親手握住時間分支</span>
        <span><kbd>左鍵拖曳</kbd> 欣賞星海與世界樹</span>
      `;
    } else {
      // 第七章：世界樹自由模式（選章重玩＋即時換皮膚＋跨章節故事碎片）
      this.playerHpPanel.classList.add('hidden');
      this.btnShards.classList.remove('hidden');
      ['2', 'F', 'G', 'R', '4', 'V', 'T', 'X'].forEach((k) => {
        if (this.skillSlots[k]) this.skillSlots[k].el.classList.add('hidden');
      });
      this.setScepterReticleVisible(false);

      this.skillSlots.C.el.classList.remove('hidden');
      this.skillSlots[1].el.classList.remove('hidden');
      this.skillSlots[1].icon.textContent = '👥';
      this.skillSlots[1].name.textContent = '幻影分身';
      this.skillSlots[3].el.classList.remove('hidden');
      this.skillSlots[3].icon.textContent = '✨';
      this.skillSlots[3].name.textContent = '隱形潛行';
      this.skillSlots.Q.el.classList.remove('hidden');
      this.skillSlots.Q.icon.textContent = '🌀';
      this.skillSlots.Q.name.textContent = '念力震波';

      this.controlsStrip.innerHTML = `
        <span><kbd>WASD</kbd> 自由漫遊世界樹</span>
        <span><kbd>E</kbd> 進入章節分支／坐王座／聊天</span>
        <span><kbd>C</kbd> 切換 10 套變體皮膚</span>
        <span><kbd>左鍵拖曳</kbd> 360° 欣賞視角</span>
      `;
    }
  }

  /**
   * 動態切換第四章技能列：TVA 總部內魔法失效標記 / 外部戰場 TemPad (T) + 剪除棒 (F) + 魔法恢復 + 小孩洛基操控模式
   */
  setChapter4HudMode({
    inTva = true,
    hasTemPad = false,
    hasPruneStick = false,
    grandIllusion = false,
    controllingKid = false
  } = {}) {
    this.skillSlots[2].el.classList.add('hidden');
    this.skillSlots.R.el.classList.add('hidden');
    this.skillSlots[4].el.classList.add('hidden');

    // 1 / 3 / Q 為洛基阿斯嘉魔法：TVA 總部內顯示「無效」並觸發火花熄滅；外部可用！
    this.skillSlots[1].el.classList.remove('hidden');
    this.skillSlots[3].el.classList.remove('hidden');
    this.skillSlots.Q.el.classList.remove('hidden');

    this.skillSlots[1].icon.textContent = grandIllusion ? '🏰' : '👥';
    this.skillSlots[1].name.textContent = grandIllusion ? '大範圍幻象' : '幻影分身';
    this.skillSlots[1].el.title = inTva
      ? 'TVA 總部內魔法全部失效（按下可測試火花熄滅）'
      : grandIllusion
        ? '經典老年洛基傳授的大範圍阿斯嘉幻象：致盲並擾亂周圍敵人'
        : '按 1 召喚分身誘敵；分身存在時再按 1 瞬間換位';

    this.skillSlots[3].icon.textContent = '✨';
    this.skillSlots[3].name.textContent = '隱形潛行';
    this.skillSlots[3].el.title = inTva
      ? 'TVA 總部內魔法全部失效（按下可測試火花熄滅）'
      : '短暫隱形 4.5 秒，避開敵人鎖定並強化近戰剪除';

    this.skillSlots.Q.icon.textContent = '🌀';
    this.skillSlots.Q.name.textContent = '念力震波';
    this.skillSlots.Q.el.title = inTva
      ? 'TVA 總部內魔法全部失效（按下可測試火花熄滅）'
      : '施放念力震波推開並眩暈周圍敵人與物件';

    ['1', '3', 'Q'].forEach((k) => {
      this.skillSlots[k].el.classList.toggle('magic-nullified', inTva);
    });

    // F：剪除棒（非 TVA 拘留段取得後啟用）
    this.skillSlots.F.el.classList.toggle('hidden', !hasPruneStick || controllingKid);
    this.skillSlots.F.el.classList.toggle('tva-orange', hasPruneStick);
    this.skillSlots.F.icon.textContent = '⚡';
    this.skillSlots.F.name.textContent = '剪除棒';
    this.skillSlots.F.el.title = '按 F 近戰揮擊剪除棒：命中敵人將其送進虛空消失（並非殺死）';

    // T：TemPad 時間門
    this.skillSlots.T.el.classList.toggle('hidden', !hasTemPad || controllingKid);
    this.skillSlots.T.el.classList.toggle('tva-orange', hasTemPad);
    this.skillSlots.T.icon.textContent = '🚪';
    this.skillSlots.T.name.textContent = '時間門';
    this.skillSlots.T.el.title = '按 T 使用 TemPad 開啟橘色時間門，在指定傳送錨點之間傳送';

    if (controllingKid) {
      this.skillSlots[1].el.classList.add('hidden');
      this.skillSlots[3].el.classList.add('hidden');
      this.skillSlots.Q.el.classList.add('hidden');
      this.controlsStrip.innerHTML = `
        <span><kbd>WASD</kbd> 操控小孩洛基鑽通道</span>
        <span><kbd>Shift</kbd> 小跑</span>
        <span><kbd>E</kbd> 拾取鑰匙／切回成人洛基</span>
      `;
    } else if (inTva) {
      this.controlsStrip.innerHTML = `
        <span><kbd>WASD</kbd> 移動／爬樓梯與螺旋梯</span>
        <span><kbd>Shift</kbd> 跑步</span>
        <span><kbd>E</kbd> 電梯選層／對話互動</span>
        <span><kbd>1 / 3 / Q</kbd> 測試魔法（TVA 內無效）</span>
        <span><kbd>左鍵拖曳</kbd> 視角</span>
      `;
    } else {
      this.controlsStrip.innerHTML = `
        <span><kbd>WASD</kbd> 移動</span>
        <span><kbd>Shift</kbd> 衝刺</span>
        <span><kbd>F</kbd> 剪除棒（送進虛空）</span>
        <span><kbd>T</kbd> TemPad 時間門</span>
        <span><kbd>1</kbd> ${grandIllusion ? '大範圍幻象' : '分身/換位'}</span>
        <span><kbd>3</kbd> 隱形</span>
        <span><kbd>Q</kbd> 念力</span>
        <span><kbd>E</kbd> 互動</span>
      `;
    }
  }

  flashMagicFizzleSlot(key) {
    const slot = this.skillSlots[key];
    if (!slot || !slot.el) return;
    slot.el.classList.remove('fizzle-flash');
    void slot.el.offsetWidth;
    slot.el.classList.add('fizzle-flash');
    setTimeout(() => {
      slot.el.classList.remove('fizzle-flash');
    }, 360);
  }

  updateChapter4Skills(state) {
    if (state.inTva) {
      this._updateSlot(1, { active: false, cd: 0, maxCd: 1 });
      this._updateSlot(3, { active: false, cd: 0, maxCd: 1 });
      this._updateSlot('Q', { active: false, cd: 0, maxCd: 1 });
      return;
    }

    if (state.grandIllusion) {
      this.skillSlots[1].name.textContent = '大範圍幻象';
      this._updateSlot(1, {
        active: state.grandIllusionTimer > 0,
        cd: state.grandIllusionCd,
        maxCd: state.grandIllusionMaxCd,
        activeLabel: state.grandIllusionTimer > 0 ? `${state.grandIllusionTimer.toFixed(1)}s` : ''
      });
    } else {
      this.skillSlots[1].name.textContent = state.cloneActive ? '按1換位' : '幻影分身';
      this._updateSlot(1, {
        active: state.cloneActive,
        cd: state.cloneActive ? 0 : state.cloneCd,
        maxCd: state.cloneMaxCd,
        activeLabel: state.cloneActive ? `換位 ${state.cloneTimer.toFixed(0)}s` : ''
      });
    }

    this._updateSlot(3, {
      active: state.invisTimer > 0,
      cd: state.invisTimer > 0 ? 0 : state.invisCd,
      maxCd: state.invisMaxCd,
      activeLabel: state.invisTimer > 0 ? `${state.invisTimer.toFixed(1)}s` : ''
    });

    this._updateSlot('Q', {
      active: false,
      cd: state.tkCd,
      maxCd: state.tkMaxCd
    });

    if (state.hasPruneStick) {
      this._updateSlot('F', {
        active: state.comboStep > 0,
        cd: state.attackCd,
        maxCd: state.attackMaxCd,
        activeLabel: state.comboStep > 0 ? `${state.comboStep + 1}擊` : ''
      });
    }

    if (state.hasTemPad) {
      this._updateSlot('T', {
        active: state.nearAnchor,
        cd: state.tempadCd,
        maxCd: state.tempadMaxCd,
        activeLabel: state.nearAnchor ? '可傳送' : ''
      });
    }
  }

  setSkillBarVisible(visible) {
    if (this.skillBarEl) {
      this.skillBarEl.classList.toggle('hidden', !visible);
    }
  }

  setChitauriSkillVisible(visible) {
    if (this.skillSlots[4]) {
      this.skillSlots[4].el.classList.toggle('hidden', !visible);
    }
  }

  setChariotSkillVisible(visible) {
    if (this.skillSlots.V) {
      this.skillSlots.V.el.classList.toggle('hidden', !visible);
    }
  }

  setScepterReticleVisible(visible) {
    if (this.scepterReticle) {
      this.scepterReticle.classList.toggle('hidden', !visible);
    }
  }

  showFlightHud(visible, data = null) {
    if (!this.flightHud) return;
    this.flightHud.classList.toggle('hidden', !visible);
    if (visible && data) {
      if (data.labelLeft && this.flightLabelLeft) {
        this.flightLabelLeft.innerHTML = data.labelLeft;
      } else if (this.flightSpeed) {
        this.flightSpeed.textContent = String(data.speedKmh);
      }
      if (data.labelRight && this.flightLabelRight) {
        this.flightLabelRight.innerHTML = data.labelRight;
      } else if (this.flightRings) {
        this.flightRings.textContent = `${data.passed} / ${data.total}`;
      }
      if (data.tipHtml && this.flightControlsTip) {
        this.flightControlsTip.innerHTML = data.tipHtml;
      }
      this.flightBoostFill.style.width = `${Math.max(0, Math.min(100, data.boostPct))}%`;
    }
  }

  showBossBarCountdown(label, remainingSec, totalSec) {
    this.bossBarPanel.classList.remove('hidden');
    this.bossBarName.textContent = label;
    const ratio = Math.max(0, Math.min(1, remainingSec / Math.max(1, totalSec)));
    this.bossBarFill.style.width = `${ratio * 100}%`;
    this.bossBarPct.textContent = `${Math.ceil(remainingSec)}s`;
  }

  updatePlayerHp(hp, maxHp = 100) {
    const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
    this.hpText.textContent = `${Math.ceil(hp)} / ${maxHp}`;
    this.hpFill.style.width = `${pct}%`;
    this.hpFill.classList.toggle('low', pct <= 35);
  }

  showBossBar(visible, name = '雷神 索爾 — 專注值', ratio = 1) {
    this.bossBarPanel.classList.toggle('hidden', !visible);
    if (visible) {
      this.bossBarName.textContent = name;
      this.updateBossBar(ratio);
    }
  }

  updateBossBar(ratio) {
    const pct = Math.max(0, Math.min(100, Math.round(ratio * 100)));
    this.bossBarFill.style.width = `${pct}%`;
    this.bossBarPct.textContent = `${pct}%`;
  }

  setAudioState(enabled) {
    this.audioIcon.textContent = enabled ? '🔊' : '🔇';
    this.audioLabel.textContent = enabled ? '音效：開' : '音效：關';
    this.btnAudioToggle.classList.toggle('active-audio', enabled);
  }

  clearQuest(title = '', objective = '', progressText = '') {
    this.questTitle.textContent = title;
    this.questObjective.textContent = objective;
    this.questProgress.textContent = progressText;
  }

  setQuest(title, objective, index, total = 5, customProgressText = null) {
    this.questTitle.textContent = title;
    this.questObjective.textContent = objective;
    this.questProgress.textContent = customProgressText || `進度 ${Math.min(index + 1, total)} / ${total}`;
  }

  setShardCount(count, total = 5) {
    this.shardCountEl.textContent = String(count);
    if (this.shardTotalEl) {
      this.shardTotalEl.textContent = String(total);
    }
  }

  openShardsModal(collectedIds, showAllCrossChapter = false) {
    this.sound.playClick();
    this.shardsList.innerHTML = '';
    const collectedSet = new Set(collectedIds);
    const list = showAllCrossChapter ? ALL_STORY_SHARDS : STORY_SHARDS_DATA;

    list.forEach((item, idx) => {
      const unlocked = collectedSet.has(item.id);
      const div = document.createElement('div');
      div.className = `shard-entry${unlocked ? '' : ' locked'}`;

      const chapterTag = item.chapter ? `[${item.chapter}] ` : '';
      const title = document.createElement('div');
      title.className = 'shard-entry-title';
      title.textContent = unlocked
        ? `◆ 碎片 ${idx + 1}：${chapterTag}${item.title}（${item.locationHint}）`
        : `◇ 尚未發現的碎片 ${idx + 1}：${chapterTag}（線索：${item.locationHint}）`;

      const desc = document.createElement('div');
      desc.className = 'shard-entry-desc';
      desc.textContent = unlocked
        ? item.lore
        : (showAllCrossChapter ? '在第一章阿斯嘉花園或世界樹分支自由探索收集。' : '在阿斯嘉王宮花園仔細探索，靠近翠綠發光碎片即可收集。');

      div.appendChild(title);
      div.appendChild(desc);
      this.shardsList.appendChild(div);
    });

    this.shardsModal.classList.add('active');
  }

  updateChapter5Skills(state) {
    if (this.skillSlots.X) {
      this.skillSlots.X.el.classList.toggle('timeslip-urgent', Boolean(state.rewindUrgent));
      this.skillSlots.X.name.textContent = state.rewindUrgent ? '快按X倒帶' : '時間倒帶';
      this._updateSlot('X', {
        active: state.rewindUnlocked && (state.rewindUrgent || state.rewindCd <= 0.05),
        cd: state.rewindUrgent ? 0 : state.rewindCd,
        maxCd: state.rewindMaxCd,
        activeLabel: state.rewindUnlocked ? (state.rewindUrgent ? '倒帶!' : '就緒') : '未解鎖'
      });
    }
    this._updateSlot(1, {
      active: state.cloneActive,
      cd: state.cloneActive ? 0 : state.cloneCd,
      maxCd: state.cloneMaxCd,
      activeLabel: state.cloneActive ? `換位 ${state.cloneTimer.toFixed(0)}s` : ''
    });
    this._updateSlot(3, {
      active: state.invisTimer > 0,
      cd: state.invisTimer > 0 ? 0 : state.invisCd,
      maxCd: state.invisMaxCd,
      activeLabel: state.invisTimer > 0 ? `${state.invisTimer.toFixed(1)}s` : ''
    });
    this._updateSlot('Q', { active: false, cd: state.tkCd, maxCd: state.tkMaxCd });
  }

  updateChapter6Skills(state) {
    if (this.skillSlots.F) {
      this.skillSlots.F.name.textContent = state.canStrikeLoom ? '摧毀織布機' : '握住分支';
      this._updateSlot('F', {
        active: Boolean(state.canStrikeLoom || state.canGrabBranch),
        cd: 0,
        maxCd: 1,
        activeLabel: state.canGrabBranch ? `${state.revivedCount || 0}/6` : 'E / F'
      });
    }
  }

  updateWorldTreeSkills(state) {
    this._updateSlot('C', { active: true, cd: 0, maxCd: 1, activeLabel: '換裝' });
    this._updateSlot(1, {
      active: state.cloneActive,
      cd: state.cloneActive ? 0 : state.cloneCd,
      maxCd: state.cloneMaxCd,
      activeLabel: state.cloneActive ? `換位 ${state.cloneTimer.toFixed(0)}s` : ''
    });
    this._updateSlot(3, {
      active: state.invisTimer > 0,
      cd: state.invisTimer > 0 ? 0 : state.invisCd,
      maxCd: state.invisMaxCd,
      activeLabel: state.invisTimer > 0 ? `${state.invisTimer.toFixed(1)}s` : ''
    });
    this._updateSlot('Q', { active: false, cd: state.tkCd, maxCd: state.tkMaxCd });
  }

  triggerTimeSlipFlash(mode = 'rewind') {
    if (!this.timeslipFlash) return;
    const cls = mode === 'glitch' ? 'active-glitch' : 'active-rewind';
    this.timeslipFlash.classList.remove('active-glitch', 'active-rewind');
    void this.timeslipFlash.offsetWidth;
    this.timeslipFlash.classList.add(cls);
    setTimeout(() => {
      this.timeslipFlash.classList.remove(cls);
    }, 360);
  }

  showTimeSlipCounter(visible, data = null) {
    if (!this.timeslipCounter) return;
    this.timeslipCounter.classList.toggle('hidden', !visible);
    if (visible && data) {
      if (this.timeslipAttempt) this.timeslipAttempt.textContent = data.attempt || '';
      if (this.timeslipYears) this.timeslipYears.textContent = data.years || '';
      if (this.timeslipStatus) this.timeslipStatus.textContent = data.status || '';
    }
  }

  showFlashbackBanner(visible, title = '', text = '', durationMs = 5400) {
    if (!this.flashbackBanner) return;
    clearTimeout(this.flashbackTimeout);
    if (!visible) {
      this.flashbackBanner.classList.add('hidden');
      return;
    }
    this.flashbackTitle.textContent = title;
    this.flashbackText.textContent = text;
    this.flashbackBanner.classList.remove('hidden');
    if (durationMs > 0) {
      this.flashbackTimeout = setTimeout(() => {
        this.flashbackBanner.classList.add('hidden');
      }, durationMs);
    }
  }

  setInteractPrompt(label) {
    if (!label) {
      this.interactPrompt.classList.add('hidden');
      return;
    }
    this.interactLabel.textContent = label;
    this.interactPrompt.classList.remove('hidden');
  }

  updateSkills(state) {
    this._updateSlot(1, {
      active: false,
      cd: state.illusionCd,
      maxCd: state.illusionMaxCd
    });

    this._updateSlot(2, {
      active: state.isSnake,
      cd: state.snakeCd,
      maxCd: state.snakeMaxCd,
      activeLabel: '蛇形'
    });

    this._updateSlot(3, {
      active: state.invisActiveTimer > 0,
      cd: state.invisActiveTimer > 0 ? 0 : state.invisCd,
      maxCd: state.invisMaxCd,
      activeLabel: state.invisActiveTimer > 0 ? `${state.invisActiveTimer.toFixed(1)}s` : ''
    });
  }

  updateChapter2Skills(state) {
    // 技能 1：完整分身／再按換位
    this.skillSlots[1].name.textContent = state.cloneActive ? '按1換位' : '完整分身';
    this._updateSlot(1, {
      active: state.cloneActive,
      cd: state.cloneActive ? 0 : state.cloneCd,
      maxCd: state.cloneMaxCd,
      activeLabel: state.cloneActive ? `換位 ${state.cloneTimer.toFixed(0)}s` : ''
    });

    // 技能 2：變形守衛
    this._updateSlot(2, {
      active: state.isDisguised,
      cd: state.disguiseCd,
      maxCd: state.disguiseMaxCd,
      activeLabel: '守衛中'
    });

    // 技能 3：隱形＋匕首背刺
    this._updateSlot(3, {
      active: state.invisTimer > 0,
      cd: state.invisTimer > 0 ? 0 : state.invisCd,
      maxCd: state.invisMaxCd,
      activeLabel: state.invisTimer > 0 ? `${state.invisTimer.toFixed(1)}s` : ''
    });

    // 技能 Q：念力
    this._updateSlot('Q', {
      active: false,
      cd: state.tkCd,
      maxCd: state.tkMaxCd
    });

    // 技能 F：匕首連段
    this._updateSlot('F', {
      active: state.comboStep > 0,
      cd: state.attackCd,
      maxCd: state.attackMaxCd,
      activeLabel: state.comboStep > 0 ? `${state.comboStep + 1}段` : ''
    });
  }

  updateChapter3Skills(state) {
    this.updateChapter2Skills(state);
    this._updateSlot('G', {
      active: false,
      cd: state.scepterShootCd || 0,
      maxCd: state.scepterShootMaxCd || 0.24
    });
    this._updateSlot('R', {
      active: false,
      cd: state.scepterCd,
      maxCd: state.scepterMaxCd
    });
    if (state.chitauriEnabled) {
      this._updateSlot(4, {
        active: false,
        cd: state.chitauriCd,
        maxCd: state.chitauriMaxCd
      });
    }
    if (state.canRideChariot && this.skillSlots.V) {
      this.skillSlots.V.name.textContent = state.onLeviathan
        ? '飛艇起飛'
        : state.ridingChariot
          ? '降落切換'
          : '騎乘飛艇';
      this._updateSlot('V', {
        active: state.ridingChariot || state.onLeviathan,
        cd: 0,
        maxCd: 1,
        activeLabel: state.onLeviathan ? '巨獸背' : state.ridingChariot ? '飛行中' : ''
      });
    }
  }

  _updateSlot(key, { active, cd, maxCd, activeLabel = '' }) {
    const slot = this.skillSlots[key];
    if (!slot) return;
    slot.el.classList.toggle('active-skill', active);
    const onCd = cd > 0.05;
    slot.el.classList.toggle('on-cooldown', onCd);

    if (onCd) {
      const pct = Math.min(100, (cd / maxCd) * 100);
      slot.mask.style.height = `${pct}%`;
      slot.text.textContent = cd >= 1 ? `${Math.ceil(cd)}` : cd.toFixed(1);
    } else if (active && activeLabel) {
      slot.mask.style.height = '0%';
      slot.text.textContent = activeLabel;
    } else {
      slot.mask.style.height = '0%';
      slot.text.textContent = '';
    }
  }

  showToast(title, body, variant = 'normal', durationMs = 3800) {
    clearTimeout(this.toastTimeout);
    this.toastBanner.className = 'toast-banner';
    if (variant === 'alert') this.toastBanner.classList.add('alert');
    if (variant === 'shard') this.toastBanner.classList.add('shard');
    if (variant === 'tva') this.toastBanner.classList.add('tva');

    this.toastTitle.textContent = title;
    this.toastBody.textContent = body;
    this.toastBanner.classList.remove('hidden');

    this.toastTimeout = setTimeout(() => {
      this.toastBanner.classList.add('hidden');
    }, durationMs);
  }

  triggerScreenFlash() {
    this.screenFlash.classList.add('active');
    setTimeout(() => {
      this.screenFlash.classList.remove('active');
    }, 340);
  }

  /**
   * 開始多段／分支對話
   */
  openDialogue(nodes, onFinish = null) {
    this.dialogueActive = true;
    this.dialogueQueue = [...nodes];
    this.dialogueOnFinish = onFinish;
    this.dialogueLockUntil = performance.now() + 260;
    this.setInteractPrompt(null);
    this.dialogueOverlay.classList.remove('hidden');
    this._renderCurrentNode();
  }

  _renderCurrentNode() {
    if (this.dialogueQueue.length === 0) {
      this.closeDialogue();
      return;
    }

    const node = this.dialogueQueue[0];
    if (node.onEnter) {
      node.onEnter();
    }

    this.sound.playDialogue();
    const meta = SPEAKER_META[node.speaker] || SPEAKER_META.旁白;
    this.dialogueEmblem.textContent = meta.glyph;
    this.dialogueEmblem.style.background = meta.bg;
    this.dialogueSpeaker.textContent = node.speaker;
    this.dialogueRole.textContent = meta.role;
    this.dialogueText.textContent = node.text;

    this.dialogueChoices.innerHTML = '';

    if (node.choices && node.choices.length > 0) {
      this.dialogueFooter.classList.add('hidden');
      node.choices.forEach((choice) => {
        const btn = document.createElement('button');
        btn.className = 'dialogue-choice-btn';
        btn.textContent = `▸ ${choice.label}`;
        btn.addEventListener('click', () => {
          this.sound.playClick();
          this.dialogueQueue.shift();
          if (choice.onSelect) {
            choice.onSelect();
          }
          if (choice.nextNodes && choice.nextNodes.length > 0) {
            this.dialogueQueue = [...choice.nextNodes, ...this.dialogueQueue];
          }
          this.dialogueLockUntil = performance.now() + 180;
          this._renderCurrentNode();
        });
        this.dialogueChoices.appendChild(btn);
      });
    } else {
      this.dialogueFooter.classList.remove('hidden');
    }
  }

  advanceDialogue() {
    if (!this.dialogueActive) return;
    if (performance.now() < this.dialogueLockUntil) return;
    const current = this.dialogueQueue[0];
    if (current && current.choices && current.choices.length > 0) {
      return;
    }
    this.sound.playClick();
    this.dialogueQueue.shift();
    this.dialogueLockUntil = performance.now() + 150;
    this._renderCurrentNode();
  }

  closeDialogue(silent = false) {
    this.dialogueActive = false;
    this.dialogueQueue = [];
    this.dialogueOverlay.classList.add('hidden');
    const cb = this.dialogueOnFinish;
    this.dialogueOnFinish = null;
    if (!silent && cb) cb();
  }

  showChapterEnd(summary) {
    this.showHud(false);
    this.endSummary.innerHTML = '';

    const items = [
      { label: '變蛇惡作劇', value: summary.stabbedThor ? '真的捅了索爾一下' : '現身嚇了索爾一跳' },
      { label: '希芙金髮事件', value: summary.sifLabel },
      { label: '收集故事碎片', value: `${summary.shardsFound} / 5` }
    ];

    items.forEach((it) => {
      const pill = document.createElement('div');
      pill.className = 'summary-pill';
      pill.innerHTML = `<div class="summary-label">${it.label}</div><div class="summary-value">${it.value}</div>`;
      this.endSummary.appendChild(pill);
    });

    this.chapterEndScreen.classList.add('active');
  }

  hideChapterEnd() {
    this.chapterEndScreen.classList.remove('active');
  }

  showChapter2End(summary) {
    this.showHud(false);
    this.showBossBar(false);
    this.ch2EndSummary.innerHTML = '';

    const items = [
      { label: '寶庫潛入方式', value: summary.vaultMethod || '變形守衛混入' },
      { label: '質問奧丁分支', value: summary.odinAttitude || '質問真相' },
      { label: '背刺／換位次數', value: `${summary.backstabs || 0} 次背刺 · ${summary.cloneSwaps || 0} 次換位` }
    ];

    items.forEach((it) => {
      const pill = document.createElement('div');
      pill.className = 'summary-pill';
      pill.innerHTML = `<div class="summary-label">${it.label}</div><div class="summary-value">${it.value}</div>`;
      this.ch2EndSummary.appendChild(pill);
    });

    this.chapter2EndScreen.classList.add('active');
  }

  hideChapter2End() {
    this.chapter2EndScreen.classList.remove('active');
  }

  showChapter3End(summary) {
    this.showHud(false);
    this.showBossBar(false);
    this.showFlightHud(false);
    this.ch3EndSummary.innerHTML = '';

    const items = [
      { label: '心靈權杖操控', value: `成功操控 ${summary.mindControls || 0} 名目標` },
      { label: '德國廣場演講', value: summary.speechStyle || '威嚴宣告' },
      { label: '紐約大戰表現', value: `飛艇 ${summary.flightRings || 0}/5 環 · 召喚 ${summary.chitauriCalls || 0} 次` }
    ];

    items.forEach((it) => {
      const pill = document.createElement('div');
      pill.className = 'summary-pill';
      pill.innerHTML = `<div class="summary-label">${it.label}</div><div class="summary-value">${it.value}</div>`;
      this.ch3EndSummary.appendChild(pill);
    });

    this.chapter3EndScreen.classList.add('active');
  }

  hideChapter3End() {
    this.chapter3EndScreen.classList.remove('active');
  }

  showChapter4End(summary) {
    this.showHud(false);
    this.showBossBar(false);
    this.showFlightHud(false);
    this.ch4EndSummary.innerHTML = '';

    const items = [
      { label: '剪除送往虛空', value: `剪除 ${summary.prunedCount || 0} 名變體 · 開門 ${summary.timedoorsUsed || 0} 次` },
      { label: '虛空說謊對決', value: summary.boastfulResult || '逐句拆穿吹牛洛基' },
      { label: '時間盡頭抉擇', value: summary.citadelChoice || '勸阻希爾維守護秩序' }
    ];

    items.forEach((it) => {
      const pill = document.createElement('div');
      pill.className = 'summary-pill';
      pill.innerHTML = `<div class="summary-label">${it.label}</div><div class="summary-value">${it.value}</div>`;
      this.ch4EndSummary.appendChild(pill);
    });

    this.chapter4EndScreen.classList.add('active');
  }

  hideChapter4End() {
    this.chapter4EndScreen.classList.remove('active');
  }

  showChapter5End(summary = {}) {
    this.showHud(false);
    this.showBossBar(false);
    this.showTimeSlipCounter(false);
    this.ch5EndSummary.innerHTML = '';

    const items = [
      { label: '時間滑移倒帶', value: `成功倒帶 ${summary.rewindsUsed || 0} 次` },
      { label: '蒙太奇重來次數', value: summary.attemptsReached || '14,920 次（數百年）' },
      { label: '最後的選擇', value: summary.finalChoice || '拒絕奪走自由・走向織布機' }
    ];

    items.forEach((it) => {
      const pill = document.createElement('div');
      pill.className = 'summary-pill';
      pill.innerHTML = `<div class="summary-label">${it.label}</div><div class="summary-value">${it.value}</div>`;
      this.ch5EndSummary.appendChild(pill);
    });

    this.chapter5EndScreen.classList.add('active');
  }

  hideChapter5End() {
    if (this.chapter5EndScreen) this.chapter5EndScreen.classList.remove('active');
  }

  showChapter6End(summary = {}) {
    this.showHud(false);
    this.showBossBar(false);
    this.showFlashbackBanner(false);
    this.ch6EndSummary.innerHTML = '';

    const items = [
      { label: '拯救瀕死分支', value: `全數重燃（${summary.branchesSaved || 6} / 6）` },
      { label: '最終神格稱號', value: summary.finalTitle || '時間之神 · 故事守護者' },
      { label: '永恆誓言', value: summary.farewellQuote || '為了你，為了我們所有人。' }
    ];

    items.forEach((it) => {
      const pill = document.createElement('div');
      pill.className = 'summary-pill';
      pill.innerHTML = `<div class="summary-label">${it.label}</div><div class="summary-value">${it.value}</div>`;
      this.ch6EndSummary.appendChild(pill);
    });

    this.chapter6EndScreen.classList.add('active');
  }

  hideChapter6End() {
    if (this.chapter6EndScreen) this.chapter6EndScreen.classList.remove('active');
  }
}
