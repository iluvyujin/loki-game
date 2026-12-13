import './style.css';
import * as THREE from 'three';
import { SoundManager } from './audio.js';
import { MusicManager } from './music.js';
import { SkinManager } from './skins.js';
import { UIManager } from './ui.js';
import { PrologueController } from './prologue.js';
import { buildAsgardWorld } from './world.js';
import {
  createLokiCharacter,
  createThorCharacter,
  createFriggaCharacter,
  createSifCharacter,
  createOdinCharacter,
  createGuardCharacter
} from './characters.js';
import { EffectsManager, getPersistedShardIds } from './effects.js';
import { PlayerController } from './player.js';
import { QuestManager } from './quests.js';
import { Chapter2Manager } from './chapter2Manager.js';
import { Chapter3Manager } from './chapter3Manager.js';
import { Chapter4Manager } from './chapter4Manager.js';
import { Chapter5Manager } from './chapter5Manager.js';
import { Chapter6Manager } from './chapter6Manager.js';
import { WorldTreeManager } from './worldTreeManager.js';

/**
 * 《洛基：時間之神》遊戲主程式入口（完整 7 章＋世界樹自由模式）
 * 狀態機：LOADING → TITLE → PROLOGUE → PLAYING (1..7) → CHAPTER_END .. CHAPTER6_END
 * 支援 URL 參數 ?chapter=0..7（0/prologue, 1..5, 6/finale, 7/worldtree，可選 &scene=1..6&sub=flight|street）
 */
class LokiGameApp {
  constructor() {
    this.state = 'LOADING';
    this.activeChapter = 1;
    this.titleCamAngle = 0;
    this.worldTreeUnlockedReturn = false;

    this.sound = new SoundManager();
    this.music = new MusicManager(); // 嚴格不自動播放，僅切章同步目標編曲
    this.skinManager = new SkinManager();
    this.ui = new UIManager(this.sound, this.music);
    this.ui.setAudioState(false);

    this._initRenderer();
    this._initWorldAndCharacters();
    this._initPrologue();
    this._initChapter2();
    this._initChapter3();
    this._initChapter4();
    this._initChapter5();
    this._initChapter6();
    this._initWorldTree();
    this._bindEvents();

    // 檢查 URL 參數 ?chapter=0..7（可選 &scene=1..6&sub=flight|street）
    const params = new URLSearchParams(window.location.search);
    const chapterParam = (params.get('chapter') || '').toLowerCase();
    const sceneParam = parseInt(params.get('scene') || '1', 10);
    const subParam = params.get('sub');

    this.ui.setLoading(100, '九界、TVA、時間織布機與翡翠世界樹構築完成');
    setTimeout(() => {
      this.ui.hideLoading();
      if (chapterParam === '0' || chapterParam === 'prologue') {
        this._startPrologue();
      } else if (chapterParam === '1') {
        this._startChapterOne();
      } else if (chapterParam === '2') {
        this._startChapterTwo(Number.isFinite(sceneParam) ? sceneParam : 1);
      } else if (chapterParam === '3') {
        this._startChapterThree(Number.isFinite(sceneParam) ? sceneParam : 1, subParam);
      } else if (chapterParam === '4') {
        this._startChapterFour(Number.isFinite(sceneParam) ? sceneParam : 1);
      } else if (chapterParam === '5') {
        this._startChapterFive(Number.isFinite(sceneParam) ? sceneParam : 1);
      } else if (chapterParam === '6' || chapterParam === 'finale') {
        this._startChapterSix(Number.isFinite(sceneParam) ? sceneParam : 1);
      } else if (chapterParam === '7' || chapterParam === 'worldtree') {
        this._startWorldTree();
      } else {
        this._enterTitle();
      }
    }, chapterParam ? 160 : 420);

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _initRenderer() {
    this.container = document.getElementById('canvas-container');
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.15, 680);
  }

  _initWorldAndCharacters() {
    this.ui.setLoading(30, '正在點亮阿斯嘉金色天空與宮殿尖塔……');
    this.world = buildAsgardWorld(this.scene);

    this.ui.setLoading(50, '正在召喚洛基與阿斯嘉眾神……');
    this.effects = new EffectsManager(this.scene);

    // 第一章預設玩家主角：小洛基（正常兒童比例 1:5）
    this.defaultKidLoki = createLokiCharacter();
    this.loki = this.defaultKidLoki;
    this.ch1CustomSkinRig = null;
    this.scene.add(this.loki.root);

    const frigga = createFriggaCharacter();
    const thor = createThorCharacter();
    const sif = createSifCharacter();
    const odin = createOdinCharacter();

    const guard1 = createGuardCharacter('寶庫守衛', [
      new THREE.Vector3(17.6, 0, -15.4),
      new THREE.Vector3(17.6, 0, -4.6)
    ]);
    const guard2 = createGuardCharacter('宮廷守衛', [
      new THREE.Vector3(11.8, 0, -10.0),
      new THREE.Vector3(19.2, 0, -10.0)
    ]);

    this.npcs = {
      frigga,
      thor,
      sif,
      odin,
      guards: [guard1, guard2]
    };

    this.scene.add(frigga.root, thor.root, sif.root, odin.root, guard1.root, guard2.root);

    this.player = new PlayerController(
      this.loki,
      this.camera,
      this.container,
      this.world,
      this.effects,
      this.sound
    );

    this.quests = new QuestManager({
      world: this.world,
      npcs: this.npcs,
      player: this.player,
      effects: this.effects,
      ui: this.ui,
      sound: this.sound,
      onChapterComplete: (summary) => this._enterChapterEnd(summary)
    });

    this.player.onIllusionCast = (targetPos) => {
      this.quests.onPlayerCastIllusion(targetPos);
    };
  }

  _syncChapter1PlayerSkin() {
    if (this.ch1CustomSkinRig) {
      if (this.ch1CustomSkinRig.root.parent) {
        this.ch1CustomSkinRig.root.parent.remove(this.ch1CustomSkinRig.root);
      }
      this.ch1CustomSkinRig = null;
    }

    if (this.skinManager.activeSkinId) {
      this.defaultKidLoki.root.visible = false;
      this.ch1CustomSkinRig = this.skinManager.createPlayerRig(() => this.defaultKidLoki);
      this.scene.add(this.ch1CustomSkinRig.root);
      this.loki = this.ch1CustomSkinRig;
    } else {
      this.defaultKidLoki.root.visible = true;
      this.loki = this.defaultKidLoki;
    }
    this.player.loki = this.loki;
  }

  _initPrologue() {
    this.ui.setLoading(64, '正在凝結約頓海姆序章冰雪……');
    this.prologue = new PrologueController(this.ui, () => {
      this._startChapterOne();
    });
  }

  _initChapter2() {
    this.ui.setLoading(72, '正在準備第二章王宮大廳與彩虹橋……');
    this.chapter2 = new Chapter2Manager({
      camera: this.camera,
      domElement: this.container,
      ui: this.ui,
      sound: this.sound,
      skinManager: this.skinManager,
      onChapterComplete: (summary) => this._enterChapter2End(summary)
    });
  }

  _initChapter3() {
    this.ui.setLoading(78, '正在準備第三章紐約曼哈頓與史塔克大樓……');
    this.chapter3 = new Chapter3Manager({
      camera: this.camera,
      domElement: this.container,
      ui: this.ui,
      sound: this.sound,
      skinManager: this.skinManager,
      onChapterComplete: (summary) => this._enterChapter3End(summary)
    });
  }

  _initChapter4() {
    this.ui.setLoading(84, '正在準備第四章 TVA 總部、虛空與時間盡頭城堡……');
    this.chapter4 = new Chapter4Manager({
      camera: this.camera,
      domElement: this.container,
      ui: this.ui,
      sound: this.sound,
      skinManager: this.skinManager,
      onChapterComplete: (summary) => this._enterChapter4End(summary)
    });
  }

  _initChapter5() {
    this.ui.setLoading(90, '正在校準第五章時間滑移與朋友分支時間線……');
    this.chapter5 = new Chapter5Manager({
      camera: this.camera,
      domElement: this.container,
      ui: this.ui,
      sound: this.sound,
      skinManager: this.skinManager,
      onChapterComplete: (summary) => this._enterChapter5End(summary)
    });
  }

  _initChapter6() {
    this.ui.setLoading(95, '正在點亮終章時間織布機與時間之神王座……');
    this.chapter6 = new Chapter6Manager({
      camera: this.camera,
      domElement: this.container,
      ui: this.ui,
      sound: this.sound,
      music: this.music,
      onChapterComplete: (summary) => this._enterChapter6End(summary)
    });
  }

  _initWorldTree() {
    this.ui.setLoading(98, '正在編織翡翠世界樹自由模式聖殿……');
    this.worldTree = new WorldTreeManager({
      camera: this.camera,
      domElement: this.container,
      ui: this.ui,
      sound: this.sound,
      skinManager: this.skinManager,
      onSelectChapter: (chapterNum) => {
        this.worldTreeUnlockedReturn = true;
        this._jumpToChapter(chapterNum);
      }
    });
  }

  _stopAllChapters() {
    this.prologue.stop();
    this.chapter2.stop();
    this.chapter3.stop();
    this.chapter4.stop();
    this.chapter5.stop();
    this.chapter6.stop();
    this.worldTree.stop();
    this.player.clearKeys();
    this.ui.shardsModal.classList.remove('active');
    this.ui.closeElevatorModal();
    this.ui.closeSkinModal();
    this.ui.setInteractPrompt(null);
    this.ui.showTimeSlipCounter(false);
    this.ui.showFlashbackBanner(false);
    this.ui.showBossBar(false);
    this.ui.showFlightHud(false);
    this.ui.setScepterReticleVisible(false);
  }

  _hideAllEndScreens() {
    this.ui.hideChapterEnd();
    this.ui.hideChapter2End();
    this.ui.hideChapter3End();
    this.ui.hideChapter4End();
    this.ui.hideChapter5End();
    this.ui.hideChapter6End();
  }

  _jumpToChapter(chapterNum) {
    if (chapterNum === 0) this._startPrologue();
    else if (chapterNum === 1) this._startChapterOne();
    else if (chapterNum === 2) this._startChapterTwo(1);
    else if (chapterNum === 3) this._startChapterThree(1);
    else if (chapterNum === 4) this._startChapterFour(1);
    else if (chapterNum === 5) this._startChapterFive(1);
    else if (chapterNum === 6) this._startChapterSix(1);
    else if (chapterNum === 7) this._startWorldTree();
  }

  _bindEvents() {
    // 標題畫面：開始旅程、直達世界樹、章節直達選擇按鈕
    this.ui.btnStartGame.addEventListener('click', () => {
      this.sound.playClick();
      this._startPrologue();
    });

    if (this.ui.btnTitleWorldTree) {
      this.ui.btnTitleWorldTree.addEventListener('click', () => {
        this.sound.playClick();
        this._startWorldTree();
      });
    }

    if (this.ui.titleChapterGrid) {
      this.ui.titleChapterGrid.querySelectorAll('[data-chapter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playClick();
          const ch = parseInt(btn.dataset.chapter, 10);
          if (Number.isFinite(ch)) {
            this._jumpToChapter(ch);
          }
        });
      });
    }

    // 序章／虛空墜落／TVA／終章登基共用電影字幕層的跳過與點擊推進
    this.ui.btnSkipPrologue.addEventListener('click', (e) => {
      e.stopPropagation();
      this.sound.playClick();
      if (this.state === 'PROLOGUE') {
        this.prologue.skip();
      } else if (this.state === 'PLAYING' && this.activeChapter === 2 && this.chapter2.voidFallActive) {
        this.chapter2.finishVoidSequence();
      } else if (this.state === 'PLAYING' && this.activeChapter === 3 && this.chapter3.tvaSubtitleActive) {
        this.chapter3.finishTvaSequence();
      } else if (this.state === 'PLAYING' && this.activeChapter === 4 && this.chapter4.finaleSubtitleActive) {
        this.chapter4.finishFinaleSequence();
      } else if (this.state === 'PLAYING' && this.activeChapter === 6 && this.chapter6.finaleSubtitleActive) {
        this.chapter6.finishFinaleSequence();
      }
    });

    this.ui.prologueScreen.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (this.state === 'PROLOGUE') {
        this.sound.playClick();
        this.prologue.advanceLine();
      } else if (this.state === 'PLAYING' && this.activeChapter === 2 && this.chapter2.voidFallActive) {
        this.sound.playClick();
        this.chapter2.advanceVoidSubtitle();
      } else if (this.state === 'PLAYING' && this.activeChapter === 3 && this.chapter3.tvaSubtitleActive) {
        this.sound.playClick();
        this.chapter3.advanceTvaSubtitle();
      } else if (this.state === 'PLAYING' && this.activeChapter === 4 && this.chapter4.finaleSubtitleActive) {
        this.sound.playClick();
        this.chapter4.advanceFinaleSubtitle();
      } else if (this.state === 'PLAYING' && this.activeChapter === 6 && this.chapter6.finaleSubtitleActive) {
        this.sound.playClick();
        this.chapter6.advanceFinaleSubtitle();
      }
    });

    // 故事碎片紀錄按鈕（第一章看花園 5 枚；世界樹看全劇 11 枚！）
    this.ui.btnShards.addEventListener('click', () => {
      if (this.state !== 'PLAYING') return;
      if (this.activeChapter === 1) {
        this.ui.openShardsModal(this.effects.getCollectedIds(), false);
      } else if (this.activeChapter === 7) {
        this.ui.openShardsModal(getPersistedShardIds(), true);
      }
    });

    // 變體皮膚聖壇與快速返回世界樹按鈕
    if (this.ui.btnSkins) {
      this.ui.btnSkins.addEventListener('click', () => {
        if (this.state === 'PLAYING') {
          this.ui.openSkinModal(this.skinManager);
        }
      });
    }
    if (this.ui.btnReturnWorldTree) {
      this.ui.btnReturnWorldTree.addEventListener('click', () => {
        this.sound.playClick();
        this._startWorldTree();
      });
    }

    // 畫面互動提示也可滑鼠點擊觸發
    this.ui.interactPrompt.addEventListener('click', () => {
      if (this.state === 'PLAYING' && !this.ui.dialogueActive) {
        this._tryInteract();
      }
    });

    // 技能列按鈕滑鼠點擊也能施放技能
    ['1', '2', '3', 'Q', 'F', 'G', 'R', '4', 'V', 'T', 'X', 'C'].forEach((key) => {
      const slot = this.ui.skillSlots[key];
      if (!slot || !slot.el) return;
      slot.el.addEventListener('click', () => {
        if (this.state !== 'PLAYING' || this.ui.dialogueActive || this.ui.elevatorActive || this.ui.skinModalActive) return;
        this._triggerSkill(key);
      });
    });

    // 第一章結尾按鈕
    this.ui.btnEnterChapter2.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.hideChapterEnd();
      this._startChapterTwo(1);
    });
    this.ui.btnReplayChapter.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.hideChapterEnd();
      this._startChapterOne();
    });
    this.ui.btnBackTitle.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.hideChapterEnd();
      this._enterTitle();
    });

    // 第二章結尾按鈕
    this.ui.btnEnterChapter3.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.hideChapter2End();
      this._startChapterThree(1);
    });
    this.ui.btnReplayChapter2.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.hideChapter2End();
      this._startChapterTwo(1);
    });
    this.ui.btnCh2BackTitle.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.hideChapter2End();
      this._enterTitle();
    });

    // 第三章結尾按鈕
    this.ui.btnEnterChapter4.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.hideChapter3End();
      this._startChapterFour(1);
    });
    this.ui.btnReplayChapter3.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.hideChapter3End();
      this._startChapterThree(1);
    });
    this.ui.btnCh3BackTitle.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.hideChapter3End();
      this._enterTitle();
    });

    // 第四章結尾按鈕（銜接第五章！）
    if (this.ui.btnEnterChapter5) {
      this.ui.btnEnterChapter5.addEventListener('click', () => {
        this.sound.playClick();
        this.ui.hideChapter4End();
        this._startChapterFive(1);
      });
    }
    this.ui.btnReplayChapter4.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.hideChapter4End();
      this._startChapterFour(1);
    });
    this.ui.btnCh4BackTitle.addEventListener('click', () => {
      this.sound.playClick();
      this.ui.hideChapter4End();
      this._enterTitle();
    });

    // 第五章結尾按鈕（銜接終章：時間之神！）
    if (this.ui.btnEnterChapter6) {
      this.ui.btnEnterChapter6.addEventListener('click', () => {
        this.sound.playClick();
        this.ui.hideChapter5End();
        this._startChapterSix(1);
      });
    }
    if (this.ui.btnReplayChapter5) {
      this.ui.btnReplayChapter5.addEventListener('click', () => {
        this.sound.playClick();
        this.ui.hideChapter5End();
        this._startChapterFive(1);
      });
    }
    if (this.ui.btnCh5BackTitle) {
      this.ui.btnCh5BackTitle.addEventListener('click', () => {
        this.sound.playClick();
        this.ui.hideChapter5End();
        this._enterTitle();
      });
    }

    // 終章全劇終畫面按鈕（踏入世界樹自由模式！）
    if (this.ui.btnEnterWorldTree) {
      this.ui.btnEnterWorldTree.addEventListener('click', () => {
        this.sound.playClick();
        this.ui.hideChapter6End();
        this._startWorldTree();
      });
    }
    if (this.ui.btnReplayChapter6) {
      this.ui.btnReplayChapter6.addEventListener('click', () => {
        this.sound.playClick();
        this.ui.hideChapter6End();
        this._startChapterSix(1);
      });
    }
    if (this.ui.btnCh6BackTitle) {
      this.ui.btnCh6BackTitle.addEventListener('click', () => {
        this.sound.playClick();
        this.ui.hideChapter6End();
        this._enterTitle();
      });
    }

    // 鍵盤操作
    window.addEventListener('keydown', (e) => this._onKeyDown(e));
    window.addEventListener('keyup', (e) => {
      this.player.setKey(e.code, false);
      this.chapter2.setKey(e.code, false);
      this.chapter3.setKey(e.code, false);
      this.chapter4.setKey(e.code, false);
      this.chapter5.setKey(e.code, false);
      this.chapter6.setKey(e.code, false);
      this.worldTree.setKey(e.code, false);
    });
    window.addEventListener('blur', () => {
      this.player.clearKeys();
      this.chapter2.clearKeys();
      this.chapter3.clearKeys();
      this.chapter4.clearKeys();
      this.chapter5.clearKeys();
      this.chapter6.clearKeys();
      this.worldTree.clearKeys();
    });

    // 視窗縮放自適應
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.prologue.onResize(w, h);
      this.renderer.setSize(w, h);
    });
  }

  _onKeyDown(e) {
    if (this.state === 'PROLOGUE') {
      if (e.code === 'Escape') {
        this.prologue.skip();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this.prologue.advanceLine();
      }
      return;
    }

    if (this.state !== 'PLAYING') return;

    // 結尾電影字幕操作（第 2、3、4、6 章）
    if (this.activeChapter === 2 && this.chapter2.voidFallActive) {
      if (e.code === 'Escape') this.chapter2.finishVoidSequence();
      else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this.chapter2.advanceVoidSubtitle();
      }
      return;
    }
    if (this.activeChapter === 3 && this.chapter3.tvaSubtitleActive) {
      if (e.code === 'Escape') this.chapter3.finishTvaSequence();
      else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this.chapter3.advanceTvaSubtitle();
      }
      return;
    }
    if (this.activeChapter === 4 && this.chapter4.finaleSubtitleActive) {
      if (e.code === 'Escape') this.chapter4.finishFinaleSequence();
      else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this.chapter4.advanceFinaleSubtitle();
      }
      return;
    }
    if (this.activeChapter === 6 && this.chapter6.finaleSubtitleActive) {
      if (e.code === 'Escape') this.chapter6.finishFinaleSequence();
      else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this.chapter6.advanceFinaleSubtitle();
      }
      return;
    }

    // 關閉彈窗（故事碎片、TVA 電梯、變體皮膚）
    if (this.ui.shardsModal.classList.contains('active')) {
      if (e.code === 'Escape') this.ui.shardsModal.classList.remove('active');
      return;
    }
    if (this.ui.elevatorActive) {
      if (e.code === 'Escape') this.ui.closeElevatorModal();
      return;
    }
    if (this.ui.skinModalActive) {
      if (e.code === 'Escape' || e.code === 'KeyC') this.ui.closeSkinModal();
      return;
    }

    // 對話進行中：空白鍵／Enter／E 推進一般台詞
    if (this.ui.dialogueActive) {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        this.ui.advanceDialogue();
      }
      return;
    }

    if (this.activeChapter === 1) {
      this.player.setKey(e.code, true);
    } else if (this.activeChapter === 2) {
      this.chapter2.setKey(e.code, true);
    } else if (this.activeChapter === 3) {
      if (e.code === 'Space' && (this.chapter3.subStage === 'ny_flight' || (this.chapter3.player && this.chapter3.player.ridingChariot))) {
        e.preventDefault();
      }
      this.chapter3.setKey(e.code, true);
    } else if (this.activeChapter === 4) {
      this.chapter4.setKey(e.code, true);
    } else if (this.activeChapter === 5) {
      this.chapter5.setKey(e.code, true);
    } else if (this.activeChapter === 6) {
      this.chapter6.setKey(e.code, true);
    } else if (this.activeChapter === 7) {
      this.worldTree.setKey(e.code, true);
    }

    if (!e.repeat) {
      if (e.code === 'KeyE') {
        this._tryInteract();
      } else if (e.code === 'Digit1') {
        this._triggerSkill('1');
      } else if (e.code === 'Digit2') {
        this._triggerSkill('2');
      } else if (e.code === 'Digit3') {
        this._triggerSkill('3');
      } else if (e.code === 'Digit4' && (this.activeChapter === 3 || this.activeChapter === 4)) {
        this._triggerSkill('4');
      } else if (e.code === 'KeyQ' && (this.activeChapter >= 2 && this.activeChapter !== 6)) {
        this._triggerSkill('Q');
      } else if (e.code === 'KeyF' && (this.activeChapter === 2 || this.activeChapter === 3 || this.activeChapter === 4 || this.activeChapter === 6)) {
        this._triggerSkill('F');
      } else if (e.code === 'KeyG' && this.activeChapter === 3) {
        this._triggerSkill('G');
      } else if (e.code === 'KeyV' && this.activeChapter === 3) {
        this._triggerSkill('V');
      } else if (e.code === 'KeyR' && (this.activeChapter === 3 || this.activeChapter === 4)) {
        this._triggerSkill('R');
      } else if (e.code === 'KeyT' && this.activeChapter === 4) {
        this._triggerSkill('T');
      } else if (e.code === 'KeyX' && this.activeChapter === 5) {
        this._triggerSkill('X');
      } else if (e.code === 'KeyC' && this.activeChapter === 7) {
        this._triggerSkill('C');
      }
    }
  }

  _tryInteract() {
    let target = null;
    if (this.activeChapter === 1) {
      target = this.quests.getNearbyInteractable();
      if (target && target.action) {
        this.player.clearKeys();
        target.action();
      }
    } else if (this.activeChapter === 2) {
      target = this.chapter2.getNearbyInteractable();
      if (target && target.action) {
        this.chapter2.clearKeys();
        target.action();
      }
    } else if (this.activeChapter === 3) {
      target = this.chapter3.getNearbyInteractable();
      if (target && target.action) {
        this.chapter3.clearKeys();
        target.action();
      }
    } else if (this.activeChapter === 4) {
      target = this.chapter4.getNearbyInteractable();
      if (target && target.action) {
        this.chapter4.clearKeys();
        target.action();
      }
    } else if (this.activeChapter === 5) {
      target = this.chapter5.getNearbyInteractable();
      if (target && target.action) {
        this.chapter5.clearKeys();
        target.action();
      }
    } else if (this.activeChapter === 6) {
      target = this.chapter6.getNearbyInteractable();
      if (target && target.action) {
        this.chapter6.clearKeys();
        target.action();
      }
    } else if (this.activeChapter === 7) {
      target = this.worldTree.getNearbyInteractable();
      if (target && target.action) {
        this.worldTree.clearKeys();
        target.action();
      }
    }
  }

  _triggerSkill(key) {
    if (this.activeChapter === 1) {
      if (key === '1') {
        const isFinaleClimax = this.quests.questIndex === 4 && this.quests.subStage === 'chaos_illusion';
        this.player.castIllusion(isFinaleClimax);
      } else if (key === '2') {
        this.player.toggleSnake(false);
      } else if (key === '3') {
        this.player.castInvisibility();
      }
    } else if (this.activeChapter === 2) {
      this.chapter2.triggerSkill(key);
    } else if (this.activeChapter === 3) {
      this.chapter3.triggerSkill(key);
    } else if (this.activeChapter === 4) {
      this.chapter4.triggerSkill(key);
    } else if (this.activeChapter === 5) {
      this.chapter5.triggerSkill(key);
    } else if (this.activeChapter === 6) {
      this.chapter6.triggerSkill(key);
    } else if (this.activeChapter === 7) {
      this.worldTree.triggerSkill(key);
    }
  }

  _enterTitle() {
    this.state = 'TITLE';
    this.activeChapter = 1;
    this._stopAllChapters();
    this._hideAllEndScreens();
    this.ui.showHud(false);
    this.ui.setReturnWorldTreeVisible(false);
    this.ui.closeDialogue(true);
    this.ui.showTitle(true);
    this.music.setChapterTrack('title');
  }

  _startPrologue() {
    this.state = 'PROLOGUE';
    this._stopAllChapters();
    this._hideAllEndScreens();
    this.ui.showTitle(false);
    this.ui.showHud(false);
    this.ui.setReturnWorldTreeVisible(false);
    this.music.setChapterTrack('prologue');
    this.prologue.start();
  }

  _startChapterOne() {
    this.state = 'PLAYING';
    this.activeChapter = 1;
    this._stopAllChapters();
    this._hideAllEndScreens();
    this.ui.showTitle(false);
    this.ui.closeDialogue(true);
    this.ui.setChapterMode(1);
    this.ui.setReturnWorldTreeVisible(this.worldTreeUnlockedReturn);
    this.music.setChapterTrack('ch1');

    this._syncChapter1PlayerSkin();
    this.effects.clearTransients();
    this.effects.resetShards();
    this.ui.setShardCount(0, 5);

    this.player.reset(this.world.landmarks.lokiSpawn);
    this.quests.reset();
    this.ui.showHud(true);

    this.ui.showToast(
      '第一章：金宮的陰影',
      '阿斯嘉王宮花園——先前往北側尋找母親弗麗嘉開始魔法課吧！',
      'normal',
      4200
    );
  }

  _startChapterTwo(sceneNum = 1) {
    this.state = 'PLAYING';
    this.activeChapter = 2;
    this._stopAllChapters();
    this._hideAllEndScreens();
    this.ui.showTitle(false);
    this.ui.closeDialogue(true);
    this.ui.setReturnWorldTreeVisible(this.worldTreeUnlockedReturn);
    this.music.setChapterTrack('ch2');
    this.chapter2.start(sceneNum);
  }

  _startChapterThree(sceneNum = 1, subMode = null) {
    this.state = 'PLAYING';
    this.activeChapter = 3;
    this._stopAllChapters();
    this._hideAllEndScreens();
    this.ui.showTitle(false);
    this.ui.closeDialogue(true);
    this.ui.setReturnWorldTreeVisible(this.worldTreeUnlockedReturn);
    this.music.setChapterTrack('ch3');
    this.chapter3.start(sceneNum, subMode);
  }

  _startChapterFour(sceneNum = 1) {
    this.state = 'PLAYING';
    this.activeChapter = 4;
    this._stopAllChapters();
    this._hideAllEndScreens();
    this.ui.showTitle(false);
    this.ui.closeDialogue(true);
    this.ui.setReturnWorldTreeVisible(this.worldTreeUnlockedReturn);
    this.music.setChapterTrack('ch4');
    this.chapter4.start(sceneNum);
  }

  _startChapterFive(sceneNum = 1) {
    this.state = 'PLAYING';
    this.activeChapter = 5;
    this._stopAllChapters();
    this._hideAllEndScreens();
    this.ui.showTitle(false);
    this.ui.closeDialogue(true);
    this.ui.setReturnWorldTreeVisible(this.worldTreeUnlockedReturn);
    this.music.setChapterTrack('ch5');
    this.chapter5.start(sceneNum);
  }

  _startChapterSix(sceneNum = 1) {
    this.state = 'PLAYING';
    this.activeChapter = 6;
    this._stopAllChapters();
    this._hideAllEndScreens();
    this.ui.showTitle(false);
    this.ui.closeDialogue(true);
    this.ui.setReturnWorldTreeVisible(this.worldTreeUnlockedReturn);
    this.music.setChapterTrack('ch6');
    this.chapter6.start(sceneNum);
  }

  _startWorldTree() {
    this.state = 'PLAYING';
    this.activeChapter = 7;
    this.worldTreeUnlockedReturn = true;
    this._stopAllChapters();
    this._hideAllEndScreens();
    this.ui.showTitle(false);
    this.ui.closeDialogue(true);
    this.ui.setReturnWorldTreeVisible(false);
    this.music.setChapterTrack('worldtree');
    this.worldTree.start();
  }

  _enterChapterEnd(summary) {
    this.state = 'CHAPTER_END';
    this.player.clearKeys();
    this.ui.showChapterEnd(summary);
  }

  _enterChapter2End(summary) {
    this.state = 'CHAPTER2_END';
    this.chapter2.stop();
    this.ui.showChapter2End(summary);
  }

  _enterChapter3End(summary) {
    this.state = 'CHAPTER3_END';
    this.chapter3.stop();
    this.ui.showChapter3End(summary);
  }

  _enterChapter4End(summary) {
    this.state = 'CHAPTER4_END';
    this.chapter4.stop();
    this.ui.showChapter4End(summary);
  }

  _enterChapter5End(summary) {
    this.state = 'CHAPTER5_END';
    this.chapter5.stop();
    this.ui.showChapter5End(summary);
  }

  _enterChapter6End(summary) {
    this.state = 'CHAPTER6_END';
    this.worldTreeUnlockedReturn = true;
    this.chapter6.stop();
    this.music.setChapterTrack('worldtree');
    this.ui.showChapter6End(summary);
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.state === 'PROLOGUE') {
      this.prologue.update(dt);
      this.prologue.render(this.renderer);
      return;
    }

    if (this.state === 'PLAYING' && this.activeChapter === 2) {
      this.chapter2.update(dt);
      this.chapter2.render(this.renderer);
      return;
    }
    if (this.state === 'PLAYING' && this.activeChapter === 3) {
      this.chapter3.update(dt);
      this.chapter3.render(this.renderer);
      return;
    }
    if (this.state === 'PLAYING' && this.activeChapter === 4) {
      this.chapter4.update(dt);
      this.chapter4.render(this.renderer);
      return;
    }
    if (this.state === 'PLAYING' && this.activeChapter === 5) {
      this.chapter5.update(dt);
      this.chapter5.render(this.renderer);
      return;
    }
    if (this.state === 'PLAYING' && this.activeChapter === 6) {
      this.chapter6.update(dt);
      this.chapter6.render(this.renderer);
      return;
    }
    if (this.state === 'PLAYING' && this.activeChapter === 7) {
      this.worldTree.update(dt);
      this.worldTree.render(this.renderer);
      return;
    }

    // 第一章與標題／結尾畫面背景：阿斯嘉金宮花園
    this.world.update(dt);
    this.effects.update(dt);

    if (
      this.state === 'TITLE' ||
      this.state === 'LOADING' ||
      this.state === 'CHAPTER_END' ||
      this.state === 'CHAPTER2_END' ||
      this.state === 'CHAPTER3_END' ||
      this.state === 'CHAPTER4_END' ||
      this.state === 'CHAPTER5_END' ||
      this.state === 'CHAPTER6_END'
    ) {
      this.titleCamAngle += dt * 0.11;
      const r = 21;
      this.camera.position.set(
        Math.sin(this.titleCamAngle) * r,
        9.2 + Math.sin(this.titleCamAngle * 1.5) * 0.8,
        Math.cos(this.titleCamAngle) * r + 3
      );
      this.camera.lookAt(0, 4.2, -10);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.state === 'PLAYING' && this.activeChapter === 1) {
      const canMove = !this.ui.dialogueActive && !this.ui.shardsModal.classList.contains('active') && !this.ui.skinModalActive;
      this.player.update(dt, canMove);
      this.quests.update(dt);

      this.effects.checkShardCollection(this.player.position, (shard) => {
        this.sound.playShardCollect();
        const count = this.effects.getCollectedIds().length;
        this.ui.setShardCount(count, 5);
        this.ui.showToast(
          `獲得故事碎片（${count} / 5）：${shard.title}`,
          shard.lore,
          'shard',
          4600
        );
      });

      if (canMove) {
        const nearby = this.quests.getNearbyInteractable();
        this.ui.setInteractPrompt(nearby ? nearby.label : null);
      } else {
        this.ui.setInteractPrompt(null);
      }

      this.ui.updateSkills(this.player.getSkillUIState());
      this.renderer.render(this.scene, this.camera);
    }
  }
}

new LokiGameApp();
