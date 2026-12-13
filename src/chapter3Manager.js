import * as THREE from 'three';
import {
  animateHumanoidWalk,
  createAdultLokiCharacter,
  createThorCharacter
} from './characters.js';
import { CombatVFX } from './chapter2Combat.js';
import {
  createBlackWidowCharacter,
  createCapCharacter,
  createChitauriChariotMesh,
  createCivilianCharacter,
  createHawkeyeCharacter,
  createHulkCharacter,
  createIronManCharacter,
  createShieldAgentCharacter,
  createTvaHunterCharacter,
  createTvaTimedoorMesh
} from './chapter3Characters.js';
import {
  buildGermanyPlazaWorld,
  buildHelicarrierCellWorld,
  buildNewYorkWorld,
  buildShieldBaseWorld,
  createTesseractMesh
} from './chapter3Worlds.js';
import {
  CaptainAmericaBoss,
  Chapter3Player,
  ChitauriAlly,
  ChitauriFlightController,
  NewYorkAvengerBoss,
  ShieldUnit
} from './chapter3Combat.js';

function faceTarget(obj, targetPos) {
  const dx = targetPos.x - obj.position.x;
  const dz = targetPos.z - obj.position.z;
  if (dx * dx + dz * dz > 0.0001) {
    obj.rotation.y = Math.atan2(dx, dz);
  }
}

const TVA_FINALE_LINES = [
  {
    tag: '第三章終幕 · 空間逃脫',
    text: '洛基趁混亂迅速撿起滾到腳邊的宇宙魔方——刺目藍光一閃，他在復仇者眾人眼前憑空傳送消失，墜落在一望無際的金色荒漠。'
  },
  {
    tag: '第三章終幕 · 橘色時間門',
    text: '還沒來得及慶祝重獲自由，一道燃燒著熾烈琥珀光芒的橘色時間門在沙丘前轟然開啟！'
  },
  {
    tag: 'TVA 獵人 B-15',
    text: '「以時間變異管理局（TVA）之名，洛基·勞菲森——你因偏離神聖時間線而被逮捕！放下宇宙魔方！」'
  },
  {
    tag: '未完待續 · 第四章：時間變異管理局',
    text: '詭計之神被押入橘色時間門深處。在那個連無限寶石都失去效力的神祕殿堂裡，全新的命運正等待著他……'
  }
];

/**
 * =========================================================================
 * 第三章完整管理器：《攻擊紐約》
 * 1. 神盾局基地（傳送登場＋R 權杖操控鷹眼／特工倒戈＋戰鬥＋奪宇宙魔方）
 * 2. 德國廣場「跪下」（群眾跪下＋演講分支選項＋美國隊長盾牌預警小戰＋故意被抓）
 * 3. 空天母艦牢房（純對話套話／挑撥黑寡婦＋讀記憶演出＋內亂引開守衛開門逃脫）
 * 4. 紐約大戰（4A 史塔克大樓頂開傳送門 → 4B 騎奇塔瑞飛艇穿梭大樓 → 4C 街道復仇者輪番倒數存活）
 * 5. 結尾演出（浩克摔打「好弱的神」→ 戰敗被抓 → 撿魔方逃走 → 橘色時間門與 TVA 獵人 → 第三章結尾畫面）
 * =========================================================================
 */
export class Chapter3Manager {
  constructor({ camera, domElement, ui, sound, skinManager = null, onChapterComplete }) {
    this.camera = camera;
    this.domElement = domElement;
    this.ui = ui;
    this.sound = sound;
    this.skinManager = skinManager;
    this.onChapterComplete = onChapterComplete;

    this.scene = new THREE.Scene();
    this.active = false;
    this.sceneIndex = 1; // 1..5
    this.subStage = '';
    this.elapsed = 0;

    this.world = null;
    this.vfx = null;
    this.loki = null;
    this.player = null;
    this.flightCtrl = null;

    this.waypointGroup = null;
    this.waypointDiamond = null;
    this.waypointRing = null;

    // 場景單位容器
    this.shieldUnits = [];
    this.hawkeyeUnit = null;
    this.civilians = [];
    this.fleeingPeds = [];
    this.chitauriAllies = [];
    this.capBoss = null;
    this.nyBosses = {};
    this.activeNyBoss = null;
    this.npcs = {};

    // 紐約大戰倒數狀態
    this.portalCountdown = 75;
    this.portalTotalDuration = 75;
    this.currentBossPhase = -1;

    // 場景三守衛引開動畫
    this.cellGuardsLeaving = false;
    this.cellMemoryFxActive = false;

    // 場景五過場與 TVA 字幕狀態
    this.hulkSmashTimer = -1;
    this.tesseractRollTimer = -1;
    this.rollingCube = null;
    this.timedoor = null;
    this.tvaSubtitleActive = false;
    this.tvaLineIndex = 0;
    this.tvaLineTimer = 0;
    this.tvaLineDuration = 4.6;

    // 統計資料（用於第三章結尾畫面）
    this.stats = {
      mindControls: 0,
      speechStyle: '威嚴宣告',
      flightRings: 0,
      chitauriCalls: 0,
      armorNodesCracked: 0
    };
  }

  start(startScene = 1, subMode = null) {
    this.active = true;
    this.tvaSubtitleActive = false;
    this.stats = {
      mindControls: 0,
      speechStyle: '威嚴宣告',
      flightRings: 0,
      chitauriCalls: 0,
      armorNodesCracked: 0
    };
    this.ui.setChapterMode(3);
    this.ui.showHud(true);
    this.ui.showBossBar(false);
    this.ui.showFlightHud(false);
    const targetScene = Math.max(1, Math.min(5, startScene));
    if (targetScene === 4 && subMode === 'flight') {
      this._setupScene4Flight();
      return;
    }
    if (targetScene === 4 && subMode === 'street') {
      this._setupScene4StreetBattle();
      return;
    }
    this.loadScene(targetScene, false);
  }

  stop() {
    this.active = false;
    this.tvaSubtitleActive = false;
    this.ui.showPrologue(false);
    this.ui.showBossBar(false);
    this.ui.showFlightHud(false);
    this.ui.setScepterReticleVisible(false);
    this.ui.setSkillBarVisible(true);
    this.ui.setChitauriSkillVisible(false);
    this.ui.setChariotSkillVisible(false);
    this._teardownScene();
  }

  _teardownScene() {
    if (this.player) {
      this.player.dispose();
      this.player = null;
    }
    if (this.flightCtrl) {
      this.flightCtrl.dispose();
      this.flightCtrl = null;
    }
    if (this.capBoss) {
      this.capBoss.stopFight();
      this.capBoss = null;
    }
    Object.values(this.nyBosses).forEach((b) => b.deactivate());
    this.nyBosses = {};
    this.activeNyBoss = null;

    this.shieldUnits.forEach((u) => u.clearBeams());
    this.chitauriAllies.forEach((a) => a.destroy());

    if (this.vfx) {
      this.vfx.clearAll();
      this.vfx = null;
    }

    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }

    this.camera.fov = 54;
    this.camera.updateProjectionMatrix();

    this.world = null;
    this.loki = null;
    this.flightCtrl = null;
    this.shieldUnits = [];
    this.hawkeyeUnit = null;
    this.civilians = [];
    this.fleeingPeds = [];
    this.chitauriAllies = [];
    this.npcs = {};
    this.waypointGroup = null;
    this.cellGuardsLeaving = false;
    this.cellMemoryFxActive = false;
    this.hulkSmashTimer = -1;
    this.tesseractRollTimer = -1;
    this.rollingCube = null;
    this.timedoor = null;
    this.ui.showFlightHud(false);
    this.ui.showBossBar(false);
    this.ui.setScepterReticleVisible(false);
    this.ui.setChariotSkillVisible(false);
  }

  _createWaypointBeacon() {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 32),
      new THREE.MeshBasicMaterial({
        color: 0x4ae8ff,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 1),
      new THREE.MeshStandardMaterial({
        color: 0x76eeff,
        emissive: 0x26baff,
        emissiveIntensity: 1.15,
        roughness: 0.16,
        metalness: 0.4
      })
    );
    diamond.position.y = 3.05;
    g.add(diamond);

    g.visible = false;
    this.scene.add(g);
    this.waypointGroup = g;
    this.waypointRing = ring;
    this.waypointDiamond = diamond;
  }

  _setWaypoint(pos) {
    if (!this.waypointGroup) return;
    if (!pos) {
      this.waypointGroup.visible = false;
      return;
    }
    this.waypointGroup.visible = true;
    this.waypointGroup.position.set(pos.x, 0, pos.z);
  }

  _initPlayer(
    spawnPos,
    yaw,
    { withScepter = true, chitauriEnabled = false, skillsLocked = false, canRideChariot = false } = {}
  ) {
    const shieldDisguise = createShieldAgentCharacter('', { showHealthBar: false, showNameplate: false });
    this.loki = this.skinManager
      ? this.skinManager.createPlayerRig(
        () => createAdultLokiCharacter({ isClone: false, withScepter, customDisguiseRig: shieldDisguise }),
        { withScepter, customDisguiseRig: shieldDisguise }
      )
      : createAdultLokiCharacter({
        isClone: false,
        withScepter,
        customDisguiseRig: shieldDisguise
      });
    this.scene.add(this.loki.root);

    this.player = new Chapter3Player(
      this.loki,
      this.camera,
      this.domElement,
      this.world,
      this.vfx,
      this.sound,
      this.ui,
      this.scene
    );
    this.player.reset(spawnPos, yaw);
    this.player.hasScepter = withScepter;
    this.player.skillsLocked = skillsLocked;
    this.player.chitauriEnabled = chitauriEnabled;
    this.player.canRideChariot = canRideChariot;
    this.player.getEnemies = () => this.shieldUnits.filter((u) => !u.dead && !u.mindControlled);
    this.player.getBoss = () => (this.capBoss && this.capBoss.active ? this.capBoss : this.activeNyBoss);
    this.player.onMindControl = (unit) => this._onUnitMindControlled(unit);
    this.player.onCommandChitauri = () => this._spawnChitauriReinforcements();
    this.player.onArmorNodeHit = (lev, node, overloaded) => {
      if (overloaded) {
        this.stats.armorNodesCracked += 1;
        this.ui.showToast(
          `擊毀利維坦裝甲節點！⚡`,
          `權杖能量彈引爆了 ${lev.name} 的背部裝甲節點，火花四濺！`,
          'shard',
          2600
        );
      }
    };
    this.player.onPlayerDeath = () => this._handlePlayerRespawn();
    this.ui.setScepterReticleVisible(withScepter && !skillsLocked);
    this.ui.setChariotSkillVisible(canRideChariot);
  }

  _handlePlayerRespawn() {
    this.sound.playRespawn();
    this.vfx.clearAll();
    if (this.capBoss && this.capBoss.active) this.capBoss.clearProjectiles();
    if (this.activeNyBoss && this.activeNyBoss.active) this.activeNyBoss.clearEffects();
    this.shieldUnits.forEach((u) => {
      if (u.activeWarning) {
        u.activeWarning.cancelled = true;
        u.activeWarning = null;
      }
    });

    let spawnPos = new THREE.Vector3(0, 0, 8);
    let yaw = Math.PI;
    if (this.sceneIndex === 1) {
      spawnPos = this.world.landmarks.lokiSpawn.clone();
    } else if (this.sceneIndex === 2) {
      spawnPos = this.world.landmarks.lokiSpeechPos.clone();
      yaw = 0;
    } else if (this.sceneIndex === 4) {
      spawnPos = this.world.landmarks.streetStart.clone();
      // 紐約倒數存活中重生不歸零整個場景，只稍微回復狀態避免卡關
      this.portalCountdown = Math.min(this.portalTotalDuration, this.portalCountdown + 6);
    }

    this.player.reset(spawnPos, yaw);
    this.ui.updatePlayerHp(this.player.hp, this.player.maxHp);
    this.vfx.spawnShockwave(spawnPos, 3.2, 0x46dcff, 0.45);
    this.ui.showToast('幻影重組', '洛基已於安全處重整身形，繼續作戰！', 'normal', 3000);
  }

  loadScene(index, withTransition = true) {
    const titles = {
      1: { sub: '第三章 · 場景一', main: '神盾局基地：心靈權杖降臨' },
      2: { sub: '第三章 · 場景二', main: '德國斯圖加特廣場：「跪下！」' },
      3: { sub: '第三章 · 場景三', main: '空天母艦牢房：心理博弈' },
      4: { sub: '第三章 · 場景四', main: '紐約大戰：史塔克大樓與奇塔瑞' },
      5: { sub: '第三章 · 終幕', main: '好弱的神與橘色時間門' }
    };
    const info = titles[index] || titles[1];

    const doLoad = () => {
      this._teardownScene();
      this.sceneIndex = index;
      this.elapsed = 0;
      this.tvaSubtitleActive = false;

      this.vfx = new CombatVFX(this.scene);
      this._createWaypointBeacon();

      this.ui.setChapterMode(3);
      this.ui.setChitauriSkillVisible(false);
      this.ui.setSkillBarVisible(index !== 3 && index !== 5);
      this.ui.showHud(index !== 5);

      if (index === 1) this._setupScene1ShieldBase();
      else if (index === 2) this._setupScene2GermanyPlaza();
      else if (index === 3) this._setupScene3HelicarrierCell();
      else if (index === 4) this._setupScene4Rooftop();
      else if (index === 5) this._setupScene5Finale();

      if (this.player) {
        this.ui.updatePlayerHp(this.player.hp, this.player.maxHp);
      }
    };

    if (withTransition) {
      this.ui.playSceneTransition(info.sub, info.main, doLoad);
    } else {
      doLoad();
      if (index !== 5) {
        this.ui.showToast(`${info.sub}：${info.main}`, '第三章已展開——新增 R 鍵「心靈權杖」技能！', 'normal', 3600);
      }
    }
  }

  // =========================================================================
  // 場景一：神盾局基地（室內大廳）
  // 傳送登場 → 按 R 心靈權杖操控鷹眼倒戈幫打 → 與神盾局特工戰鬥 → 奪宇宙魔方
  // =========================================================================
  _setupScene1ShieldBase() {
    this.world = buildShieldBaseWorld(this.scene);
    this.ui.setChapterBadge('第三章 · 場景一：神盾局基地');
    this.ui.setQuest('神盾局基地：心靈權杖降臨', '迎接宇宙魔方傳送登場，以心靈權杖掌控局勢。', 0, 5);
    this._initPlayer(this.world.landmarks.lokiSpawn, Math.PI, { withScepter: true });

    // 鷹眼＋4 名神盾局特工
    const hawkeyeRig = createHawkeyeCharacter({ showHealthBar: true });
    this.hawkeyeUnit = new ShieldUnit(this.scene, hawkeyeRig, this.world, this.vfx, this.sound, {
      pos: this.world.landmarks.hawkeyePos,
      hp: 110,
      isHawkeye: true
    });

    const agentSpecs = [
      { pos: new THREE.Vector3(3.4, 0, -2.5), label: '神盾局特工 1' },
      { pos: new THREE.Vector3(-5.8, 0, -5.8), label: '神盾局特工 2' },
      { pos: new THREE.Vector3(5.8, 0, -5.8), label: '神盾局特工 3' },
      { pos: new THREE.Vector3(0.0, 0, -5.5), label: '神盾局隊長' }
    ];
    const agents = agentSpecs.map((sp) => {
      const rig = createShieldAgentCharacter(sp.label, { showHealthBar: true });
      return new ShieldUnit(this.scene, rig, this.world, this.vfx, this.sound, {
        pos: sp.pos,
        hp: 75,
        isHawkeye: false
      });
    });

    this.shieldUnits = [this.hawkeyeUnit, ...agents];

    this.subStage = 'shield_intro';
    this.sound.playPortalOpen();
    this.vfx.spawnShockwave(this.world.landmarks.lokiSpawn, 6.0, 0x4ae6ff, 0.65);
    this.player.setCutsceneCamera(new THREE.Vector3(5.8, 3.6, 12.2), new THREE.Vector3(0, 1.8, -3.5));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '地下神盾局實驗大廳中，宇宙魔方驟然釋放蔚藍空間裂隙！手握心靈權杖的洛基踏出傳送門，降臨中庭。'
        },
        {
          speaker: '鷹眼',
          text: '（迅速舉弓瞄準洛基）放下那支權杖！這裡是神盾局最高機密基地，所有人戒備！'
        },
        {
          speaker: '洛基',
          text: '（揚起一抹從容冷笑，藍寶石權杖綻放幽光）多麼銳利的眼神……你有一顆很棒的心智，弓箭手。不如借我用用如何？'
        },
        {
          speaker: '旁白',
          text: '【權杖操控教學】按下「R」（或點擊下方「心靈權杖」）發射心靈能量！擊中鷹眼或神盾局特工，即可令他們雙眼發藍、倒戈為你而戰！'
        }
      ],
      () => {
        this.world.setArrivalPortalVisible(false);
        this.player.clearCutsceneCamera();
        this.subStage = 'shield_combat';
        this._setWaypoint(this.hawkeyeUnit.pos);
        this.ui.setQuest(
          '權杖操控教學與基地突圍',
          '按 R 用心靈權杖操控「鷹眼」倒戈幫打，並擊敗或操控其餘神盾局特工！',
          0,
          5
        );
        this.ui.showToast('心靈權杖就緒', '靠近鷹眼按 R 操控他成為友軍！也可使用 1 分身、3 隱形、Q 念力、F 匕首連段！', 'normal', 4200);
      }
    );
  }

  _onUnitMindControlled(unit) {
    this.stats.mindControls += 1;
    if (unit.isHawkeye && this.sceneIndex === 1) {
      this.ui.showToast(
        '鷹眼已倒戈效忠！',
        '巴頓雙眼泛起藍光，已拉弓為你掃蕩神盾局特工！你也可以繼續按 R 操控其他特工。',
        'shard',
        3800
      );
      this._setWaypoint(null);
    }
  }

  _triggerSeizeTesseract() {
    this.subStage = 'seizing_tesseract';
    this.player.clearKeys();
    this._setWaypoint(null);
    this.world.setTesseractVisible(false);
    this.sound.playPortalOpen();
    this.vfx.spawnShockwave(this.world.landmarks.tesseractPos, 7.5, 0x52e4ff, 0.65);
    this.vfx.spawnBurst(new THREE.Vector3(0, 2.0, -9.5), 0x76f2ff, 28, 1.4);

    this.player.setCutsceneCamera(new THREE.Vector3(4.5, 2.8, -5.0), new THREE.Vector3(0, 1.8, -9.5));

    this.ui.openDialogue(
      [
        {
          speaker: '洛基',
          text: '（將綻放璀璨藍光的宇宙魔方收入囊中）宇宙魔方到手了。凡人果然根本不懂這份力量的真正用途。'
        },
        {
          speaker: '鷹眼',
          text: '（眼神泛著幽藍光澤，收起長弓單膝點頭）長官，逃生載具已就緒。下一步我們前往哪裡？'
        },
        {
          speaker: '洛基',
          text: '德國斯圖加特。我們還需要一點銥元素……順便，讓中庭的凡人見識一下，什麼才是真正值得跪拜的神祇。'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.sound.playQuestComplete();
        this.loadScene(2, true);
      }
    );
  }

  // =========================================================================
  // 場景二：德國廣場「跪下」
  // 群眾跪下演出 → 洛基演講對話選項 → 美國隊長登場盾牌投擲預警小戰 → 故意被抓過場
  // =========================================================================
  _setupScene2GermanyPlaza() {
    this.world = buildGermanyPlazaWorld(this.scene);
    this.ui.setChapterBadge('第三章 · 場景二：德國斯圖加特廣場');
    this._initPlayer(this.world.landmarks.lokiSpeechPos, 0, { withScepter: true });

    // 生成 10 名廣場群眾圍成半圓面向洛基（其中 1 名為挺身而出的廣場長者）
    this.civilians = [];
    const crowdPositions = [
      [-6.5, 2.5], [-4.2, 4.4], [-2.0, 5.2], [2.0, 5.2], [4.2, 4.4],
      [6.5, 2.5], [-5.4, 0.2], [5.4, 0.2], [-3.2, 7.2], [3.2, 7.2]
    ];
    crowdPositions.forEach(([cx, cz], idx) => {
      const civ = createCivilianCharacter(idx, { label: null });
      civ.root.position.set(cx, 0, cz);
      faceTarget(civ.root, this.world.landmarks.lokiSpeechPos);
      this.scene.add(civ.root);
      this.civilians.push(civ);
    });

    const elder = createCivilianCharacter(4, { label: '廣場長者' });
    elder.root.position.copy(this.world.landmarks.elderPos);
    faceTarget(elder.root, this.world.landmarks.lokiSpeechPos);
    this.scene.add(elder.root);
    this.civilians.push(elder);

    // 美國隊長（開場隱藏，長者反抗後躍入救場！）
    const capRig = createCapCharacter({ showNameplate: true });
    capRig.root.visible = false;
    this.scene.add(capRig.root);

    this.capBoss = new CaptainAmericaBoss(this.scene, capRig, this.world, this.vfx, this.sound, this.ui, {
      startPos: this.world.landmarks.capSpawnPos,
      onDefeated: () => this._triggerDeliberateCapture()
    });

    // 過場用鋼鐵人（戰後從天而降鎖定洛基）
    const ironRig = createIronManCharacter({ showNameplate: true });
    ironRig.root.visible = false;
    ironRig.root.position.set(4.5, 0, 5.2);
    this.scene.add(ironRig.root);

    this.npcs = { elder, capRig, ironRig };
    this.subStage = 'plaza_speech';

    this.player.setCutsceneCamera(new THREE.Vector3(6.2, 4.0, 5.8), new THREE.Vector3(0, 1.5, -1.2));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '德國斯圖加特廣場。洛基身披墨綠金甲，高舉心靈權杖，數道幻影分身包圍了驚慌四散的群眾。'
        },
        {
          speaker: '洛基',
          text: '（權杖重擊石板，墨綠與金光衝擊波席捲廣場）——跪下！！',
          onEnter: () => {
            this.sound.playTelekinesis();
            this.vfx.spawnShockwave(this.world.landmarks.lokiSpeechPos, 11.5, 0x46e09c, 0.65);
            this.vfx.triggerHitstop(0.04, 0.25);
            this.civilians.forEach((c) => c.setKneeling(true));
          }
        },
        {
          speaker: '旁白',
          text: '懾於詭計之神的威壓，廣場上數十名群眾齊齊屈膝跪下，空氣陷入死寂。洛基緩步巡視眾人，開口發表宣言：',
          choices: [
            {
              label: '【威嚴宣告】「這樣不是輕鬆多了嗎？自由本就是人生最大的謊言，你們生來就是為了被統治。」',
              onSelect: () => {
                this.stats.speechStyle = '威嚴宣告「自由是謊言」';
              },
              nextNodes: [
                {
                  speaker: '洛基',
                  text: '「一旦你們接受臣服，不再為無意義的選擇爭鬥，內心就會獲得前所未有的平靜。這正是我帶來的恩賜。」'
                }
              ]
            },
            {
              label: '【冷酷嘲諷】「抬起頭看看你們的神吧！凡人總是渴望在強權面前屈膝，只是不敢承認罷了。」',
              onSelect: () => {
                this.stats.speechStyle = '冷酷嘲諷凡人軟弱';
              },
              nextNodes: [
                {
                  speaker: '洛基',
                  text: '「歷史一再證明，你們需要一位不容置疑的君王替你們決定命運——而今日，你們迎來了阿斯嘉的王者。」'
                }
              ]
            },
            {
              label: '【優雅誘惑】「向我效忠吧，凡人們。我將賜予這顆混亂星球前所未見的秩序與榮耀。」',
              onSelect: () => {
                this.stats.speechStyle = '優雅誘惑承諾秩序';
              },
              nextNodes: [
                {
                  speaker: '洛基',
                  text: '「交出微不足道的自由，換取神祇的庇護——多麼划算的交易，不是嗎？」'
                }
              ]
            }
          ]
        },
        {
          speaker: '廣場長者',
          text: '（在寂靜中緩緩站起身，直視洛基毫不退縮）「不……不是對你這種人。世上總會有你這樣自稱高高在上的暴君。」',
          onEnter: () => {
            elder.setKneeling(false);
            this.player.setCutsceneCamera(new THREE.Vector3(-3.8, 2.4, 6.2), new THREE.Vector3(0, 1.5, 1.2));
          }
        },
        {
          speaker: '洛基',
          text: '（冷笑抬起心靈權杖對準長者）「看看這位老人家，諸位。就拿他來殺雞儆猴吧——！」',
          onEnter: () => {
            this.loki.playScepterCastAnim();
          }
        },
        {
          speaker: '美國隊長',
          text: '（星條戰衣從天而降，舉起汎金屬圓盾硬生生彈開藍色權杖光束！）「上一次我在德國遇到一個自以為高人一等的傢伙，我們鬧得可不愉快！」',
          onEnter: () => {
            this.sound.playShieldThrow();
            capRig.root.visible = true;
            capRig.root.position.set(0, 0, 1.6);
            faceTarget(capRig.root, this.player.position);
            this.vfx.spawnShockwave(new THREE.Vector3(0, 0, 1.6), 4.5, 0x56a8ff, 0.5);
            this.vfx.spawnBurst(new THREE.Vector3(0, 1.5, 1.6), 0x76f0ff, 22);
            this.vfx.triggerHitstop(0.05, 0.3);
            // 群眾退至外圍
            this.civilians.forEach((c, idx) => {
              c.setKneeling(false);
              const a = (idx / this.civilians.length) * Math.PI * 2;
              c.root.position.set(Math.cos(a) * 15.2, 0, Math.sin(a) * 15.2);
            });
            this.player.setCutsceneCamera(new THREE.Vector3(5.6, 3.2, 4.8), new THREE.Vector3(0, 1.5, -0.5));
          }
        },
        {
          speaker: '洛基',
          text: '（眼中閃過一絲玩味）「星條旗士兵？真是過時的古董……來吧，讓我試試你的盾牌有多硬！」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'cap_fight';
        this.capBoss.startFight(new THREE.Vector3(0, 0, 5.2));
        this.ui.setQuest(
          '德國廣場交鋒：美國隊長',
          '閃避美國隊長的「盾牌投擲」直線預警，以分身(1)、隱形(3)、權杖(R)與匕首(F)壓制他！',
          1,
          5
        );
      }
    );
  }

  _triggerDeliberateCapture() {
    this.subStage = 'capture_cutscene';
    this.player.clearKeys();
    this.player.clearClone();
    this.player.toggleDisguise(true);
    if (this.player.isInvisible) {
      this.player.invisTimer = 0;
      this.loki.setInvisible(false);
    }

    // 鋼鐵人從天而降＋美國隊長前後夾擊，洛基嘴角微揚故意投降！
    this.player.position.set(0, 0, -1.2);
    this.player.yaw = 0;
    this.loki.root.position.copy(this.player.position);
    this.loki.root.rotation.y = 0;

    this.npcs.capRig.root.position.set(-2.4, 0, 3.2);
    faceTarget(this.npcs.capRig.root, this.player.position);

    this.npcs.ironRig.root.visible = true;
    this.npcs.ironRig.root.position.set(2.4, 0, 3.2);
    faceTarget(this.npcs.ironRig.root, this.player.position);
    this.sound.playRepulsor();
    this.vfx.spawnShockwave(this.npcs.ironRig.root.position, 4.2, 0xff8a42, 0.48);

    this.player.setCutsceneCamera(new THREE.Vector3(4.8, 2.9, 6.8), new THREE.Vector3(0, 1.5, 0.2));

    this.ui.openDialogue(
      [
        {
          speaker: '鋼鐵人',
          text: '（雙手掌心衝擊炮發光鎖定洛基）「嗨，鹿角老兄，派對結束了。不想被烤焦的話就乖乖投降吧。」'
        },
        {
          speaker: '美國隊長',
          text: '（穩步逼近舉盾警戒）「放下權杖，洛基，你已經無路可逃了。」'
        },
        {
          speaker: '洛基',
          text: '（看似無奈地緩緩收起戰甲光輝，眼底卻掠過一絲早已算計好的狡猾微笑）「……明智的選擇。既然復仇者盛情相邀，我就隨你們登上那艘飛天戰艦吧。」'
        },
        {
          speaker: '旁白',
          text: '復仇者以為自己輕易抓住了詭計之神——卻渾然不知，踏入空天母艦的牢房，正是洛基整個計畫最關鍵的一步。'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.sound.playQuestComplete();
        this.loadScene(3, true);
      }
    );
  }

  // =========================================================================
  // 場景三：空天母艦牢房（不能戰鬥，純對話操控）
  // 黑寡婦套話／挑撥選項 → 讀記憶演出 → 製造內亂警報 → 守衛被引開 → 開門逃脫
  // =========================================================================
  _setupScene3HelicarrierCell() {
    this.world = buildHelicarrierCellWorld(this.scene);
    this.ui.setChapterBadge('第三章 · 場景三：空天母艦牢房');
    this._initPlayer(this.world.landmarks.lokiCellStart, 0, {
      withScepter: false,
      skillsLocked: true
    });
    this.loki.leftDagger.visible = false;
    this.loki.rightDagger.visible = false;
    this.loki.helmetGroup.visible = false; // 牢房內卸甲脫盔，展現烏黑後梳長髮

    const widow = createBlackWidowCharacter({ showNameplate: true });
    widow.root.position.copy(this.world.landmarks.widowPos);
    faceTarget(widow.root, this.world.landmarks.lokiCellStart);

    const g1 = createShieldAgentCharacter('拘留艙守衛', { showHealthBar: false, showNameplate: true });
    g1.root.position.copy(this.world.landmarks.guard1Pos);
    faceTarget(g1.root, this.world.landmarks.lokiCellStart);

    const g2 = createShieldAgentCharacter('拘留艙守衛', { showHealthBar: false, showNameplate: true });
    g2.root.position.copy(this.world.landmarks.guard2Pos);
    faceTarget(g2.root, this.world.landmarks.lokiCellStart);

    this.scene.add(widow.root, g1.root, g2.root);
    this.npcs = { widow, guards: [g1, g2] };

    this.subStage = 'cell_talk_widow';
    this._setWaypoint(this.world.landmarks.cellDoorPos);
    this.ui.setQuest(
      '空天母艦牢房：心理博弈',
      '牢房內無法戰鬥——走到玻璃壁前按 E 與「黑寡婦」對話，套話挑撥並策劃內亂逃脫！',
      2,
      5
    );
    this.ui.showToast('空天母艦拘留艙', '此場景禁止戰鬥！靠言語交鋒與讀心伎倆瓦解復仇者防線！', 'normal', 4000);
  }

  _startWidowInterrogation() {
    this.subStage = 'cell_dialogue';
    this.player.clearKeys();
    this._setWaypoint(null);
    this.player.position.set(0, 0, 1.75);
    this.player.facePoint(this.npcs.widow.root.position);
    this.player.setCutsceneCamera(new THREE.Vector3(3.6, 2.35, 3.8), new THREE.Vector3(0, 1.55, 2.8));

    this.ui.openDialogue(
      [
        {
          speaker: '黑寡婦',
          text: '（雙臂抱胸，冷靜審視玻璃牢房內的洛基）「這座特製牢房原本不是為你建的。只要稍有異動，整座牢籠就會從三萬英尺高空直墜地面。」'
        },
        {
          speaker: '洛基',
          text: '（悠然背手踱步，唇角泛起微笑）「令人印象深刻的牢籠……但我更好奇的是，這座牢房原本是為了關住你們當中的哪一位『英雄』呢？」',
          choices: [
            {
              label: '【套話】「別裝冷靜了，羅曼諾夫特工。你來這裡不是為了審問我——你是來打聽巴頓的下落，對吧？」',
              nextNodes: [
                {
                  speaker: '黑寡婦',
                  text: '（眼神微不可察地一震）「你對克林特做了什麼？解除你對他的心靈操控！」'
                },
                {
                  speaker: '洛基',
                  text: '「原來鷹眼曾救過你一命，你欠他一筆永遠還不清的血債……多麼溫情又脆弱的軟肋啊。」'
                }
              ]
            },
            {
              label: '【挑撥】「你和那些自命不凡的士兵格格不入。你在紅房留下的血債，隊長和鋼鐵人知道多少？」',
              nextNodes: [
                {
                  speaker: '黑寡婦',
                  text: '（神情冷峻壓低聲音）「別想用廉價的心理把戲轉移焦點，洛基。你故意被抓，到底在打什麼主意？」'
                },
                {
                  speaker: '洛基',
                  text: '「這艘飛天戰艦上每個人都在提防彼此，我甚至不需要動手，你們自己就會先崩潰。」'
                }
              ]
            }
          ]
        },
        {
          speaker: '黑寡婦',
          text: '（逼近透明玻璃壁）「說吧，你究竟把魔方藏在哪裡？你想利用我們達成什麼目的？」',
          choices: [
            {
              label: '【讀心反擊】凝神感應她的思緒波動，揭開神盾局最害怕的秘密！',
              nextNodes: [
                {
                  speaker: '旁白',
                  text: '洛基眼底綻放幽深翠綠與心靈藍光，無形的讀心漣漪穿透厚重玻璃，瞬間讀取了娜塔莎藏在心底深處的警戒與記憶！',
                  onEnter: () => {
                    this.cellMemoryFxActive = true;
                    this.sound.playMindControl();
                    this.vfx.spawnShockwave(this.npcs.widow.root.position, 4.8, 0x46f0a4, 0.65);
                    this.vfx.spawnBurst(new THREE.Vector3(0, 1.65, 4.35), 0x52e4ff, 22);
                    this.player.setCutsceneCamera(new THREE.Vector3(-2.6, 2.0, 2.6), new THREE.Vector3(0, 1.6, 4.3));
                  }
                },
                {
                  speaker: '洛基',
                  text: '（臉上浮現徹底看穿一切的狂喜冷笑）「……啊哈！原來如此！這座玻璃牢房是為班納博士準備的——那頭一發怒就能撕碎整艘戰艦的綠色巨獸！」'
                },
                {
                  speaker: '黑寡婦',
                  text: '（臉色驟變，猛然意識到中計，轉身對通訊器急呼）「不好！他的目標是逼出浩克——立刻戒備實驗室！！」',
                  onEnter: () => {
                    this.cellMemoryFxActive = false;
                  }
                }
              ]
            },
            {
              label: '【製造混亂】「太遲了，特工……我的權杖一直在艦內悄悄放大你們心底的猜疑，聽聽外頭的聲音吧！」',
              nextNodes: [
                {
                  speaker: '旁白',
                  text: '洛基發動心靈共鳴波，讀取並放大了艦橋實驗室裡復仇者間的爭執記憶！',
                  onEnter: () => {
                    this.cellMemoryFxActive = true;
                    this.sound.playMindControl();
                    this.vfx.spawnShockwave(this.player.position, 5.5, 0x46dcff, 0.65);
                    this.vfx.spawnBurst(new THREE.Vector3(0, 1.65, 4.35), 0x46f0a4, 22);
                  }
                },
                {
                  speaker: '洛基',
                  text: '「你的心裡充滿了對那頭綠色怪物的恐懼——而你親愛的巴頓，此刻正替我敲響空天母艦的喪鐘！」',
                  onEnter: () => {
                    this.cellMemoryFxActive = false;
                  }
                }
              ]
            }
          ]
        },
        {
          speaker: '旁白',
          text: '轟然巨響撼動整艘空天母艦！紅光警報大作——受控的鷹眼引爆了三號渦輪引擎，艦內陷入一片內亂！',
          onEnter: () => {
            this.world.setAlarmActive(true);
            this.sound.playAlarm();
            this.vfx.triggerHitstop(0.05, 0.45);
            this.player.setCutsceneCamera(new THREE.Vector3(5.6, 4.0, 7.2), new THREE.Vector3(0, 1.8, 3.2));
          }
        },
        {
          speaker: '神盾局特工',
          text: '（急促通訊聲響起）「三號引擎嚴重受創！所有拘留艙守衛立即撤往輪機甲板支援，重複，立刻撤離！」',
          onEnter: () => {
            this.cellGuardsLeaving = true;
          }
        },
        {
          speaker: '洛基',
          text: '（目送黑寡婦與兩名守衛全數被引開，從容走向玻璃門）「精彩絕倫。守衛全都跑光了——現在，該打開這扇門去紐約準備煙火秀了。」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'cell_open_door';
        this._setWaypoint(this.world.landmarks.cellDoorPos);
        this.ui.setQuest(
          '趁亂逃脫牢房',
          '守衛已被內亂引開！走到牢房正面按 E 施展幻術解鎖玻璃門。',
          2,
          5
        );
      }
    );
  }

  _openHelicarrierCellDoor() {
    this.subStage = 'cell_escape';
    this.world.setCellDoorOpen(true);
    this.sound.playIllusion();
    this.vfx.spawnShockwave(this.world.landmarks.cellDoorPos, 4.2, 0x46f0a4, 0.5);
    this.vfx.spawnBurst(new THREE.Vector3(0, 1.5, 2.8), 0x52ffbc, 22);
    this._setWaypoint(this.world.landmarks.escapeExitPos);
    this.ui.setQuest(
      '逃離空天母艦',
      '玻璃門已滑開！走出牢房前往南側氣閘出口（按 E），直奔紐約史塔克大樓！',
      2,
      5
    );
    this.ui.showToast('牢門已開啟！', '穿過開啟的玻璃門，前往氣閘出口逃往曼哈頓！', 'shard', 3400);
  }

  // =========================================================================
  // 場景四：紐約大戰
  // 4A 史塔克大樓頂開傳送門 → 4B 騎奇塔瑞飛艇穿梭大樓 → 4C 街道復仇者輪番倒數存活
  // =========================================================================
  _setupScene4Rooftop() {
    this.world = buildNewYorkWorld(this.scene, 'rooftop');
    this.ui.setChapterBadge('第三章 · 場景四：史塔克大樓頂');
    this._initPlayer(this.world.landmarks.rooftopStart, Math.PI, { withScepter: true });

    this.subStage = 'ny_rooftop';
    this._setWaypoint(this.world.landmarks.rooftopMachine);
    this.ui.setQuest(
      '史塔克大樓頂：開啟天空傳送門',
      '走向北側宇宙魔方傳送裝置，按 E 以心靈權杖撕開紐約上空的空間傳送門！',
      3,
      5
    );
  }

  _activateStarkRooftopPortal() {
    this.subStage = 'ny_portal_cutscene';
    this.player.clearKeys();
    this._setWaypoint(null);
    this.loki.playScepterCastAnim();
    this.sound.playPortalOpen();
    this.world.setPortalOpen(1.0);
    this.vfx.spawnShockwave(this.world.landmarks.rooftopMachine, 8.5, 0x52e4ff, 0.7);
    this.vfx.triggerHitstop(0.05, 0.35);

    this.player.setCutsceneCamera(new THREE.Vector3(8.5, 4.2, 6.2), new THREE.Vector3(0, 14.5, -8.2));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '湛藍的宇宙魔方光束自史塔克大樓頂沖天而起，在明亮的紐約藍天撕開一座吞噬天際的巨型太空傳送門！'
        },
        {
          speaker: '旁白',
          text: '成群青銅金色的奇塔瑞飛艇湧出天空大洞，在曼哈頓摩天大樓之間低空盤旋呼嘯！'
        },
        {
          speaker: '洛基',
          text: '（雙臂張開仰望天空大洞，露出志得意滿的笑容）「奇塔瑞大軍，聽我號令——讓整座紐約見證新王的降臨！先乘飛艇穿梭高樓，去迎接那群復仇者吧！」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this._setupScene4Flight();
      }
    );
  }

  _setupScene4Flight() {
    this._teardownScene();
    this.sceneIndex = 4;
    this.subStage = 'ny_flight';
    this.elapsed = 0;

    this.vfx = new CombatVFX(this.scene);
    this.world = buildNewYorkWorld(this.scene, 'flight');
    this.ui.setChapterBadge('第三章 · 紐約大戰：奇塔瑞飛艇空戰');
    this.ui.setSkillBarVisible(false);
    this.ui.showHud(true);

    const chariot = createChitauriChariotMesh(1.15);
    this.scene.add(chariot);

    this.loki = createAdultLokiCharacter({ isClone: false, withScepter: true });

    this.flightCtrl = new ChitauriFlightController(chariot, this.loki, this.camera, this.world, this.vfx, this.sound, {
      scene: this.scene,
      domElement: this.domElement,
      ui: this.ui,
      onCheckpoint: (passed, total) => {
        this.stats.flightRings = passed;
        this.ui.showToast(`穿梭高樓檢查點（${passed} / ${total}）`, '加速能量已補充！繼續向史塔克大樓廣場俯衝！', 'shard', 2000);
      },
      onComplete: (passed) => {
        this.stats.flightRings = passed;
        this.ui.showFlightHud(false);
        this.ui.setScepterReticleVisible(false);
        this.sound.playQuestComplete();
        this.ui.playSceneTransition('第三章 · 紐約街頭大戰', '迎戰復仇者聯盟', () => {
          this._setupScene4StreetBattle();
        });
      }
    });

    this.ui.setScepterReticleVisible(true);
    this.ui.showFlightHud(true, this.flightCtrl.getHudState());
    this.ui.setQuest(
      '騎乘奇塔瑞飛艇穿梭曼哈頓',
      'A/D 傾斜轉向、W/S 升降、Shift/空白鍵 加速尾焰、右鍵/G 權杖射擊；靠近巡游利維坦背部可按 V 降落站立射擊裝甲節點！',
      3,
      5
    );
    this.ui.showToast(
      '奇塔瑞飛艇起飛！',
      '穿梭摩天大樓穿過 5 個光環！按右鍵/G 用權杖射擊藍光能量彈，靠近利維坦巨獸可按 V 降落背上！',
      'normal',
      4200
    );
  }

  _setupScene4StreetBattle() {
    this._teardownScene();
    this.sceneIndex = 4;
    this.subStage = 'ny_street_intro';
    this.elapsed = 0;

    this.vfx = new CombatVFX(this.scene);
    this._createWaypointBeacon();
    this.world = buildNewYorkWorld(this.scene, 'street');

    this.ui.setChapterMode(3);
    this.ui.setChapterBadge('第三章 · 紐約大戰：曼哈頓街頭');
    this.ui.setSkillBarVisible(true);
    this.ui.setChitauriSkillVisible(true);
    this.ui.showHud(true);

    this._initPlayer(this.world.landmarks.streetStart, Math.PI, {
      withScepter: true,
      chitauriEnabled: true,
      canRideChariot: true
    });

    // 街道成群常駐奇塔瑞步兵友軍小隊（灰銀生物機械甲＋金面甲＋爪武器＋棕腰布）
    const squadSpawns = [
      new THREE.Vector3(-6.2, 0, 6.2),
      new THREE.Vector3(6.2, 0, 6.0),
      new THREE.Vector3(-8.4, 0, -2.5),
      new THREE.Vector3(8.4, 0, -2.5)
    ];
    for (const sp of squadSpawns) {
      this.world.resolveMovement(sp, 0.5);
      const ally = new ChitauriAlly(this.scene, this.world, this.vfx, this.sound, sp, { permanent: true });
      this.chitauriAllies.push(ally);
    }

    // 生成 6 名紐約逃散行人 NPC（在兩側人行道驚慌奔跑循環）
    this.fleeingPeds = [];
    for (let i = 0; i < 6; i++) {
      const ped = createCivilianCharacter(i);
      const sideX = i % 2 === 0 ? -13.2 - (i % 3) * 0.8 : 13.2 + (i % 3) * 0.8;
      const startZ = -18 + i * 7;
      ped.root.position.set(sideX, 0, startZ);
      ped.root.rotation.y = 0;
      this.scene.add(ped.root);
      this.fleeingPeds.push({
        rig: ped,
        speed: 4.6 + (i % 3) * 0.9,
        dir: i % 2 === 0 ? 1 : -1
      });
    }

    // 初始化三大輪番復仇者 Boss：鋼鐵人、索爾、浩克
    const ironRig = createIronManCharacter({ showNameplate: true });
    const thorRig = createThorCharacter({ isAdult: true, showNameplate: true });
    const hulkRig = createHulkCharacter({ showNameplate: true });

    this.nyBosses = {
      ironman: new NewYorkAvengerBoss(this.scene, ironRig, 'ironman', this.world, this.vfx, this.sound),
      thor: new NewYorkAvengerBoss(this.scene, thorRig, 'thor', this.world, this.vfx, this.sound),
      hulk: new NewYorkAvengerBoss(this.scene, hulkRig, 'hulk', this.world, this.vfx, this.sound)
    };
    this.portalTotalDuration = 75;
    this.portalCountdown = 75;
    this.currentBossPhase = -1;

    this.player.setCutsceneCamera(new THREE.Vector3(10.5, 6.2, 18.5), new THREE.Vector3(0, 6.5, -24));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '陽光燦爛的紐約街頭陷入全面混戰！史塔克大樓頂的藍光直衝雲霄，車流奔逃、行人四散，復仇者聯盟已全數集結反擊！'
        },
        {
          speaker: '鋼鐵人',
          text: '（掠過街道上空）「大家聽好，黑寡婦正在頂樓設法關閉傳送門！我們輪番拖住鹿角佬，別讓他再靠近大樓！」'
        },
        {
          speaker: '旁白',
          text: '【紐約大戰操作升級】按住滑鼠右鍵或「G」可用心靈權杖發射藍色能量彈（「R」為心靈操控）；按「V」可隨時召喚奇塔瑞飛行器升空穿梭高樓，還能降落至巡游的「利維坦巨獸」背部站立並射擊牠的裝甲節點！撐過 75 秒傳送門倒數即可！'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'ny_survival';
        this._switchNyBossPhase(0);
        this._spawnChitauriReinforcements(); // 開場免費支援 2 名奇塔瑞友軍
      }
    );
  }

  _switchNyBossPhase(phaseIdx) {
    if (this.currentBossPhase === phaseIdx) return;
    this.currentBossPhase = phaseIdx;

    if (this.activeNyBoss) {
      this.activeNyBoss.deactivate();
    }

    const spawnPos = this.world.landmarks.bossSpawn.clone();
    if (phaseIdx === 0) {
      this.activeNyBoss = this.nyBosses.ironman;
      this.activeNyBoss.activate(spawnPos);
      this.ui.showToast('復仇者輪番進攻 1 / 3：鋼鐵人！', '注意閃避鋼鐵人的飛行衝擊炮預警圈與聚能光束！按 4 可召喚奇塔瑞友軍！', 'alert', 3800);
    } else if (phaseIdx === 1) {
      this.activeNyBoss = this.nyBosses.thor;
      this.activeNyBoss.activate(spawnPos);
      this.ui.showToast('復仇者輪番進攻 2 / 3：雷神索爾！', '索爾降臨街頭召喚落雷！快用分身(1)與隱形(3)周旋！', 'alert', 3800);
    } else {
      this.activeNyBoss = this.nyBosses.hulk;
      this.activeNyBoss.activate(spawnPos);
      this.ui.showToast('復仇者輪番進攻 3 / 3：浩克登場！', '極度危險！注意閃避浩克「跳躍重擊」的超大紅色預警圈，撐到最後！', 'alert', 4200);
    }
  }

  _spawnChitauriReinforcements() {
    this.stats.chitauriCalls += 1;
    // 保留常駐街道奇塔瑞小隊，額外召喚援軍最多同時維持 4 名臨時步兵
    while (this.chitauriAllies.filter((a) => !a.dead && !a.permanent).length >= 3) {
      const oldest = this.chitauriAllies.find((a) => !a.dead && !a.permanent);
      if (oldest) oldest.destroy();
      else break;
    }

    for (const side of [-2.4, 2.4]) {
      const sp = new THREE.Vector3(this.player.position.x + side, 0, this.player.position.z - 2.2);
      this.world.resolveMovement(sp, 0.5);
      const ally = new ChitauriAlly(this.scene, this.world, this.vfx, this.sound, sp, { permanent: false });
      this.chitauriAllies.push(ally);
    }
  }

  _finishNewYorkSurvival() {
    this.subStage = 'ny_portal_closing';
    this.player.clearKeys();
    this.player.clearClone();
    if (this.activeNyBoss) this.activeNyBoss.deactivate();
    this.chitauriAllies.forEach((a) => a.destroy());
    this.chitauriAllies = [];

    this.world.setPortalOpen(0);
    this.ui.showBossBar(false);
    this.sound.playThunder();
    this.ui.triggerScreenFlash();

    this.player.setCutsceneCamera(new THREE.Vector3(6.8, 3.8, 14.5), new THREE.Vector3(0, 12.0, -30));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '倒數歸零！史塔克大樓頂的傳送裝置被黑寡婦以權杖強行關閉——天空大洞轟然閉合，奇塔瑞大軍瞬間全數癱瘓！'
        },
        {
          speaker: '洛基',
          text: '（回望轟然閉合的天際，狼狽退入史塔克大樓頂樓大廳）「不……我的大軍……這不可能！」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.loadScene(5, true);
      }
    );
  }

  // =========================================================================
  // 場景五：結尾演出
  // 浩克摔打洛基（「好弱的神」）→ 戰敗被抓 → 宇宙魔方滾到腳邊 → 撿起傳送 → 橘色時間門與 TVA 獵人
  // =========================================================================
  _setupScene5Finale() {
    this.world = buildNewYorkWorld(this.scene, 'finale');
    this.ui.setChapterBadge('第三章 · 終幕演出');

    this.loki = createAdultLokiCharacter({ isClone: false, withScepter: false });
    this.loki.leftDagger.visible = false;
    this.loki.rightDagger.visible = false;
    this.loki.root.position.set(0, 0, -2.0);
    this.loki.root.rotation.y = 0;
    this.scene.add(this.loki.root);

    const hulk = createHulkCharacter({ showNameplate: false });
    hulk.root.position.set(0, 0, 3.5);
    hulk.root.rotation.y = Math.PI;
    this.scene.add(hulk.root);

    // 圍捕用復仇者小隊（浩克摔打後登場）
    const iron = createIronManCharacter({ showNameplate: false });
    const cap = createCapCharacter({ showNameplate: false });
    const thor = createThorCharacter({ isAdult: true, showNameplate: false });
    const widow = createBlackWidowCharacter({ showNameplate: false });
    const hawkeye = createHawkeyeCharacter({ showHealthBar: false, showNameplate: false });

    const avengerSpots = [
      [iron, -3.6, 2.2],
      [cap, -1.8, 3.6],
      [thor, 0.2, 4.0],
      [widow, 2.2, 3.4],
      [hawkeye, 3.8, 2.0]
    ];
    avengerSpots.forEach(([rig, x, z]) => {
      rig.root.position.set(x, 0, z);
      faceTarget(rig.root, new THREE.Vector3(0, 0, -2.0));
      rig.root.visible = false;
      this.scene.add(rig.root);
    });

    // 滾動到洛基腳邊的宇宙魔方
    this.rollingCube = createTesseractMesh(0.85);
    this.rollingCube.position.set(5.5, 0.28, -1.2);
    this.rollingCube.visible = false;
    this.scene.add(this.rollingCube);

    // 橘色時間門與 TVA 獵人小隊（傳送至沙漠後顯示！）
    this.timedoor = createTvaTimedoorMesh();
    this.timedoor.group.position.set(0, 0, -5.2);
    this.timedoor.group.visible = false;
    this.scene.add(this.timedoor.group);

    const hunterLeader = createTvaHunterCharacter('TVA 獵人 B-15');
    hunterLeader.root.position.set(0, 0, -3.2);
    hunterLeader.root.visible = false;
    const hunterL = createTvaHunterCharacter('TVA 獵人');
    hunterL.root.position.set(-2.1, 0, -3.8);
    hunterL.root.visible = false;
    const hunterR = createTvaHunterCharacter('TVA 獵人');
    hunterR.root.position.set(2.1, 0, -3.8);
    hunterR.root.visible = false;
    this.scene.add(hunterLeader.root, hunterL.root, hunterR.root);

    // 浩克摔打地板裂痕貼花（浩克狂摔時浮現）
    const craterMat = new THREE.MeshBasicMaterial({
      color: 0x1a1e26,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const crater = new THREE.Mesh(new THREE.RingGeometry(0.35, 1.95, 24), craterMat);
    crater.rotation.x = -Math.PI / 2;
    crater.position.set(0, 0.03, -1.8);
    crater.visible = false;
    this.scene.add(crater);

    this.npcs = {
      hulk,
      crater,
      avengers: [iron, cap, thor, widow, hawkeye],
      hunters: [hunterLeader, hunterL, hunterR]
    };

    this.subStage = 'finale_hulk_intro';
    this.camera.position.set(5.4, 2.7, 3.2);
    this.camera.lookAt(0, 1.8, 0.5);

    this.ui.openDialogue(
      [
        {
          speaker: '洛基',
          text: '（面對步步逼近的浩克，強裝威嚴怒喝）「夠了！你們全都在我之下！我是神，你這頭愚蠢的野獸——我絕不會被一頭怪物——」'
        },
        {
          speaker: '旁白',
          text: '話音未落，浩克巨掌猛然抓起洛基的腳踝，像甩破布娃娃般左右狂摔在地——砰！砰！砰！地板碎石四濺！',
          onEnter: () => {
            this.hulkSmashTimer = 0;
            this.sound.playHulkSmash();
          }
        },
        {
          speaker: '浩克',
          text: '（甩手拍拍灰塵，瞥了一眼嵌在裂縫裡呻吟的洛基，低沉吐出四個字）「……好弱的神。」',
          onEnter: () => {
            this.hulkSmashTimer = -1;
            if (this.npcs.crater) this.npcs.crater.visible = true;
            // 洛基倒地呻吟、浩克轉身大步離去
            this.loki.root.position.set(0, 0.2, -1.8);
            this.loki.root.rotation.set(-Math.PI * 0.48, 0.2, 0.15);
            hulk.root.position.set(-2.8, 0, 5.2);
            hulk.root.rotation.y = -0.3;
            this.camera.position.set(3.2, 2.4, 1.5);
            this.camera.lookAt(0, 0.6, -1.8);
          }
        },
        {
          speaker: '旁白',
          text: '紐約之戰落幕。戰敗被俘的洛基被復仇者團團包圍，準備押回阿斯嘉受審。',
          onEnter: () => {
            hulk.root.visible = false;
            this.loki.root.position.set(0, 0, -2.0);
            this.loki.root.rotation.set(0, 0, 0);
            this.npcs.avengers.forEach((a) => {
              a.root.visible = true;
            });
            this.camera.position.set(4.8, 3.1, 6.2);
            this.camera.lookAt(0, 1.5, -1.2);
          }
        },
        {
          speaker: '索爾',
          text: '「結束了，洛基。我會帶你和宇宙魔方一起返回阿斯嘉，接受父王的審判。」'
        },
        {
          speaker: '旁白',
          text: '一陣騷動混亂間，裝著宇宙魔方的手提箱意外被撞飛——散發蔚藍微光的宇宙魔方一路滑過地板，不偏不倚滾到洛基腳邊！',
          onEnter: () => {
            this.rollingCube.visible = true;
            this.tesseractRollTimer = 0;
            this.sound.playShardCollect();
            this.camera.position.set(2.8, 1.5, 0.8);
            this.camera.lookAt(0, 0.6, -1.7);
          }
        },
        {
          speaker: '洛基',
          text: '（低頭凝視腳邊閃耀的宇宙魔方，嘴角悄然綻放招牌狡猾微笑）「……看來，命運還沒打算讓我退場呢。」',
          onEnter: () => {
            this.tesseractRollTimer = -1;
            this.rollingCube.position.set(0.35, 0.24, -1.55);
          }
        },
        {
          speaker: '旁白',
          text: '洛基猛然俯身抓起宇宙魔方——轟然一聲蔚藍空間爆閃，詭計之神在復仇者驚呼聲中憑空傳送逃逸！',
          onEnter: () => {
            this.sound.playPortalOpen();
            this.ui.triggerScreenFlash();
            this.vfx.spawnShockwave(this.loki.root.position, 6.5, 0x52e4ff, 0.55);
            this.vfx.spawnBurst(new THREE.Vector3(0, 1.2, -2.0), 0x76f2ff, 30, 1.4);
          }
        }
      ],
      () => {
        this._startTvaDesertArrival();
      }
    );
  }

  _startTvaDesertArrival() {
    this.subStage = 'tva_desert';
    this.tvaSubtitleActive = true;
    this.tvaLineIndex = 0;
    this.tvaLineTimer = 0;

    // 切換成戈壁沙漠＋打開橘色時間門＋TVA 獵人登場！
    this.world.setDesertMode(true);
    if (this.npcs.crater) this.npcs.crater.visible = false;
    this.npcs.avengers.forEach((a) => {
      a.root.visible = false;
    });
    this.npcs.hulk.root.visible = false;

    this.loki.root.position.set(0, 0, 1.8);
    this.loki.root.rotation.set(0, Math.PI, 0);
    this.rollingCube.visible = true;
    this.rollingCube.position.set(0.45, 0.25, 1.4);

    this.timedoor.group.visible = true;
    this.npcs.hunters.forEach((h) => {
      h.root.visible = true;
      faceTarget(h.root, this.loki.root.position);
    });

    this.sound.playTimedoor();
    this.vfx.spawnShockwave(this.timedoor.group.position, 7.0, 0xff8c24, 0.7);

    this.ui.showPrologue(true, '進入結尾畫面');
    this._showTvaLine();
  }

  _showTvaLine() {
    const entry = TVA_FINALE_LINES[this.tvaLineIndex];
    this.ui.setPrologueLine(entry.tag, entry.text);
  }

  advanceTvaSubtitle() {
    if (!this.tvaSubtitleActive) return;
    this.tvaLineIndex += 1;
    this.tvaLineTimer = 0;
    if (this.tvaLineIndex >= TVA_FINALE_LINES.length) {
      this.finishTvaSequence();
    } else {
      this._showTvaLine();
    }
  }

  finishTvaSequence() {
    if (!this.tvaSubtitleActive) return;
    this.tvaSubtitleActive = false;
    this.ui.showPrologue(false);
    this.sound.playQuestComplete();
    if (this.onChapterComplete) {
      this.onChapterComplete({ ...this.stats });
    }
  }

  // =========================================================================
  // 互動與按鍵技能路由
  // =========================================================================
  getNearbyInteractable() {
    if (!this.active || this.ui.dialogueActive || this.tvaSubtitleActive) return null;

    // 4B 飛艇空戰段靠近利維坦巨獸背部時顯示降落提示
    if (this.flightCtrl && this.subStage === 'ny_flight') {
      if (this.flightCtrl.onLeviathan) {
        return {
          label: '召喚奇塔瑞飛艇從利維坦背部起飛（亦可按 V）',
          action: () => this.flightCtrl.toggleLeviathanLanding()
        };
      }
      if (this.flightCtrl.nearbyLeviathanLanding) {
        return {
          label: '降落至利維坦巨獸背部站立！（亦可按 V）',
          action: () => this.flightCtrl.toggleLeviathanLanding()
        };
      }
      return null;
    }

    if (!this.player) return null;

    // 4C 街頭騎飛艇靠近利維坦背部時顯示降落提示
    if (this.sceneIndex === 4 && this.subStage === 'ny_survival') {
      if (this.player.ridingChariot && this.player.nearbyLeviathanLanding) {
        return {
          label: '降落至利維坦巨獸背部站立！（亦可按 V）',
          action: () => this.player.landOnLeviathan(this.player.nearbyLeviathanLanding)
        };
      }
      if (this.player.onLeviathan) {
        return {
          label: '召喚奇塔瑞飛艇離開利維坦背部（亦可按 V）',
          action: () => this.player.toggleChariot(this.scene)
        };
      }
    }

    const p = this.player.position;

    if (this.sceneIndex === 1 && this.subStage === 'shield_seize') {
      if (p.distanceTo(this.world.landmarks.tesseractPos) < 3.5) {
        return {
          label: '奪取宇宙魔方',
          action: () => this._triggerSeizeTesseract()
        };
      }
    }

    if (this.sceneIndex === 3 && this.subStage === 'cell_talk_widow') {
      if (p.distanceTo(this.world.landmarks.cellDoorPos) < 3.4) {
        return {
          label: '與玻璃門外的黑寡婦對話套話',
          action: () => this._startWidowInterrogation()
        };
      }
    }

    if (this.sceneIndex === 3 && this.subStage === 'cell_open_door') {
      if (p.distanceTo(this.world.landmarks.cellDoorPos) < 3.2) {
        return {
          label: '施展幻術開啟牢房玻璃門',
          action: () => this._openHelicarrierCellDoor()
        };
      }
    }

    if (this.sceneIndex === 3 && this.subStage === 'cell_escape') {
      if (p.distanceTo(this.world.landmarks.escapeExitPos) < 3.6) {
        return {
          label: '逃離空天母艦，前往紐約史塔克大樓',
          action: () => {
            this.sound.playQuestComplete();
            this.loadScene(4, true);
          }
        };
      }
    }

    if (this.sceneIndex === 4 && this.subStage === 'ny_rooftop') {
      if (p.distanceTo(this.world.landmarks.rooftopMachine) < 3.8) {
        return {
          label: '以心靈權杖啟動宇宙魔方傳送門',
          action: () => this._activateStarkRooftopPortal()
        };
      }
    }

    return null;
  }

  triggerSkill(key) {
    if (!this.active || this.ui.dialogueActive || this.tvaSubtitleActive) return;

    // 飛艇空戰段按 F/R 發射電漿、按 G 發射權杖藍光彈、按 V 降落／離開利維坦背部！
    if (this.flightCtrl && this.subStage === 'ny_flight') {
      if (key === 'F' || key === 'R') {
        this.flightCtrl.firePlasma(this.scene);
      } else if (key === 'G') {
        this.flightCtrl.fireScepterBolt();
      } else if (key === 'V') {
        this.flightCtrl.toggleLeviathanLanding();
      }
      return;
    }

    if (!this.player) return;
    if (this.player.skillsLocked) {
      this.ui.showToast('牢房壓制中', '空天母艦拘留艙內無法戰鬥，請與黑寡婦對話周旋！', 'normal', 2200);
      return;
    }

    if (key === '1') {
      this.player.castCloneOrSwap(this.scene);
    } else if (key === '2') {
      this.player.toggleDisguise(false);
    } else if (key === '3') {
      this.player.castInvisibility();
    } else if (key === 'Q') {
      this.player.castTelekinesis();
    } else if (key === 'F') {
      this.player.castDaggerAttack();
    } else if (key === 'G') {
      this.player.fireScepterBolt(this.scene);
    } else if (key === 'R') {
      this.player.castMindScepter(this.scene);
    } else if (key === '4') {
      this.player.castCommandChitauri();
    } else if (key === 'V') {
      this.player.toggleChariot(this.scene);
    }
  }

  setKey(code, pressed) {
    if (this.flightCtrl) this.flightCtrl.setKey(code, pressed);
    if (this.player) this.player.setKey(code, pressed);
  }

  clearKeys() {
    if (this.flightCtrl) this.flightCtrl.clearKeys();
    if (this.player) this.player.clearKeys();
  }

  // =========================================================================
  // 每幀更新與渲染
  // =========================================================================
  update(dt) {
    if (!this.active || !this.world) return;
    this.elapsed += dt;

    // ===== 場景五：TVA 橘色時間門電影結尾模式 =====
    if (this.tvaSubtitleActive) {
      this.world.update(dt);
      this.vfx.update(dt);
      if (this.timedoor) this.timedoor.update(this.elapsed);
      this.npcs.hunters.forEach((h) => animateHumanoidWalk(h, dt, 0, this.elapsed));
      animateHumanoidWalk(this.loki, dt, 0, this.elapsed);

      this.tvaLineTimer += dt;
      if (this.tvaLineTimer >= this.tvaLineDuration) {
        this.advanceTvaSubtitle();
        if (!this.tvaSubtitleActive) return;
      }

      const ang = Math.sin(this.elapsed * 0.25) * 0.45;
      this.camera.position.set(Math.sin(ang) * 7.8, 2.6 + Math.sin(this.elapsed * 0.4) * 0.2, 5.2);
      this.camera.lookAt(0, 1.85, -3.5);
      return;
    }

    // ===== 場景四 B：奇塔瑞飛艇飛行模式 =====
    if (this.flightCtrl && this.subStage === 'ny_flight') {
      this.world.update(dt);
      this.vfx.update(dt);
      this.flightCtrl.update(dt, !this.ui.dialogueActive);
      this.ui.showFlightHud(true, this.flightCtrl.getHudState());
      const nearby = this.getNearbyInteractable();
      this.ui.setInteractPrompt(nearby ? nearby.label : null);
      return;
    }

    // ===== 場景五：浩克摔打與宇宙魔方滾動演出 =====
    if (this.sceneIndex === 5) {
      this.world.update(dt);
      this.vfx.update(dt);

      if (this.hulkSmashTimer >= 0) {
        const prevSlam = Math.floor(this.hulkSmashTimer / 0.55);
        this.hulkSmashTimer += dt;
        const currSlam = Math.floor(this.hulkSmashTimer / 0.55);
        const phase = (this.hulkSmashTimer % 0.55) / 0.55;
        const dir = currSlam % 2 === 0 ? 1 : -1;
        const arc = Math.sin(phase * Math.PI);

        // 浩克高舉左右猛砸洛基！
        this.npcs.hulk.root.position.set(0, 0, 0.2);
        this.npcs.hulk.root.rotation.y = Math.PI + dir * 0.45;
        this.npcs.hulk.rightArm.rotation.x = -2.3 + (1 - arc) * 1.4;

        this.loki.root.position.set(dir * (1.2 + (1 - arc) * 0.8), 0.35 + arc * 2.2, -0.8);
        this.loki.root.rotation.set(phase * 3.5, dir * 1.2, dir * 1.6);

        if (currSlam > prevSlam && currSlam <= 4) {
          this.sound.playHulkSmash();
          this.vfx.spawnShockwave(new THREE.Vector3(dir * 1.8, 0, -0.8), 3.4, 0xffe478, 0.35);
          this.vfx.spawnBurst(new THREE.Vector3(dir * 1.8, 0.4, -0.8), 0xd4cec2, 16, 1.1);
          this.vfx.triggerHitstop(0.03, 0.42);
        }
        const sx = (Math.random() - 0.5) * this.vfx.shakeIntensity * 0.6;
        const sy = (Math.random() - 0.5) * this.vfx.shakeIntensity * 0.6;
        this.camera.position.set(4.8 + sx, 2.5 + sy, 3.8);
        this.camera.lookAt(0, 1.3, -0.8);
      }

      if (this.tesseractRollTimer >= 0 && this.rollingCube) {
        this.tesseractRollTimer += dt;
        const p = Math.min(1, this.tesseractRollTimer / 1.3);
        this.rollingCube.position.set(5.2 * (1 - p) + 0.35 * p, 0.24, -1.2 * (1 - p) - 1.55 * p);
        this.rollingCube.rotation.z += dt * 7.5 * (1 - p * 0.7);
        this.rollingCube.rotation.x += dt * 4.5 * (1 - p * 0.7);
      }
      return;
    }

    // 命中停頓
    if (this.vfx.hitstopTimer > 0) {
      this.vfx.hitstopTimer = Math.max(0, this.vfx.hitstopTimer - dt);
      this.vfx.update(dt * 0.35);
      return;
    }

    this.world.update(dt);
    this.vfx.update(dt);

    // 任務指引光標
    if (this.waypointGroup && this.waypointGroup.visible) {
      const p = 1 + Math.sin(this.elapsed * 3.8) * 0.14;
      this.waypointRing.scale.set(p, p, 1);
      this.waypointDiamond.position.y = 3.05 + Math.sin(this.elapsed * 2.8) * 0.2;
      this.waypointDiamond.rotation.y += dt * 1.9;
    }

    const canMove = !this.ui.dialogueActive;
    if (this.player) {
      this.player.update(dt, canMove);
    }

    // ===== 場景一更新：神盾局基地 =====
    if (this.sceneIndex === 1) {
      if (canMove) {
        for (const u of this.shieldUnits) {
          u.update(dt, this.player, this.shieldUnits);
        }
        if (this.subStage === 'shield_combat') {
          const hostileAgents = this.shieldUnits.filter((u) => !u.dead && !u.mindControlled && !u.isHawkeye).length;
          const hawkeyeControlled = this.hawkeyeUnit && this.hawkeyeUnit.mindControlled;

          if (!hawkeyeControlled) {
            this._setWaypoint(this.hawkeyeUnit.pos);
            this.ui.setQuest(
              `神盾局基地激戰（剩餘敵特工 ${hostileAgents} 名）`,
              '請靠近「鷹眼」按 R 用心靈權杖操控他倒戈幫打，並清光敵對特工！',
              0,
              5
            );
          } else if (hostileAgents > 0) {
            this.ui.setQuest(
              `神盾局基地激戰（剩餘敵特工 ${hostileAgents} 名）`,
              '鷹眼已為你作戰！按 F/Q/R 擊敗或操控其餘特工，奪取宇宙魔方！',
              0,
              5
            );
          } else {
            this.subStage = 'shield_seize';
            this._setWaypoint(this.world.landmarks.tesseractPos);
            this.ui.setQuest('奪取宇宙魔方', '敵對特工已全數解決！前往中央能量台座按 E 奪取宇宙魔方！', 0, 5);
            this.ui.showToast('基地已清空！', '前往北側發光台座按 E 奪取宇宙魔方！', 'shard', 3600);
          }
        }
      } else {
        this.shieldUnits.forEach((u) => {
          if (!u.dead) animateHumanoidWalk(u.rig, dt, 0, this.elapsed);
        });
      }
    }

    // ===== 場景二更新：德國廣場 =====
    if (this.sceneIndex === 2) {
      this.civilians.forEach((c) => animateHumanoidWalk(c, dt, 0, this.elapsed));
      if (canMove && this.capBoss && this.capBoss.active) {
        this.capBoss.update(dt, this.player);
      } else if (this.npcs.capRig && this.npcs.capRig.root.visible) {
        animateHumanoidWalk(this.npcs.capRig, dt, 0, this.elapsed);
      }
      if (this.npcs.ironRig && this.npcs.ironRig.root.visible) {
        animateHumanoidWalk(this.npcs.ironRig, dt, 0, this.elapsed);
      }
    }

    // ===== 場景三更新：空天母艦牢房 =====
    if (this.sceneIndex === 3) {
      if (this.cellMemoryFxActive && Math.random() < dt * 2.4) {
        this.vfx.spawnShockwave(this.npcs.widow.root.position, 3.6, 0x4ae6ff, 0.55);
        this.vfx.spawnBurst(new THREE.Vector3(0, 1.62, 4.35), 0x46f0a4, 6, 0.65);
      }
      if (this.cellGuardsLeaving) {
        // 守衛與黑寡婦急奔離開牢房區域（被引開！）
        const exitTarget = new THREE.Vector3(0, 0, 12.6);
        const movers = [this.npcs.widow, ...this.npcs.guards];
        for (const m of movers) {
          if (!m.root.visible) continue;
          const dir = new THREE.Vector3().subVectors(exitTarget, m.root.position).setY(0);
          if (dir.length() > 0.7) {
            dir.normalize();
            m.root.position.addScaledVector(dir, 5.2 * dt);
            m.root.rotation.y = Math.atan2(dir.x, dir.z);
            animateHumanoidWalk(m, dt, 5.2, this.elapsed);
          } else {
            m.root.visible = false;
          }
        }
      } else {
        animateHumanoidWalk(this.npcs.widow, dt, 0, this.elapsed);
        this.npcs.guards.forEach((g) => animateHumanoidWalk(g, dt, 0, this.elapsed));
      }
    }

    // ===== 場景四 C 更新：紐約街頭復仇者輪番倒數存活 =====
    if (this.sceneIndex === 4 && this.subStage === 'ny_survival') {
      // 行人 NPC 驚慌逃散動畫
      for (const ped of this.fleeingPeds) {
        ped.rig.root.position.z += ped.dir * ped.speed * dt;
        ped.rig.root.rotation.y = ped.dir > 0 ? 0 : Math.PI;
        if (ped.dir > 0 && ped.rig.root.position.z > 24) ped.rig.root.position.z = -24;
        if (ped.dir < 0 && ped.rig.root.position.z < -24) ped.rig.root.position.z = 24;
        animateHumanoidWalk(ped.rig, dt, ped.speed, this.elapsed);
      }

      if (canMove) {
        this.portalCountdown = Math.max(0, this.portalCountdown - dt);
        const elapsedSurvival = this.portalTotalDuration - this.portalCountdown;
        if (elapsedSurvival < 25) this._switchNyBossPhase(0);
        else if (elapsedSurvival < 50) this._switchNyBossPhase(1);
        else this._switchNyBossPhase(2);

        const bossNames = ['鋼鐵人（飛行射擊）', '雷神索爾（雷電攻擊）', '浩克（跳躍重擊）'];
        this.ui.showBossBarCountdown(
          `傳送門關閉倒數 ｜ 當前強敵：${bossNames[this.currentBossPhase] || '復仇者'}`,
          this.portalCountdown,
          this.portalTotalDuration
        );
        this.ui.setQuest(
          `紐約大戰：撐過傳送門倒數（${Math.ceil(this.portalCountdown)} 秒）`,
          '無須全滅復仇者！善用 1 分身、3 隱形、R 權杖、4 號令奇塔瑞撐到倒數歸零！',
          3,
          5
        );

        // 更新奇塔瑞友軍與當前復仇者 Boss
        for (let i = this.chitauriAllies.length - 1; i >= 0; i--) {
          const ally = this.chitauriAllies[i];
          ally.update(dt, this.activeNyBoss, this.player.position);
          if (ally.dead) this.chitauriAllies.splice(i, 1);
        }

        if (this.activeNyBoss && this.activeNyBoss.active) {
          this.activeNyBoss.update(dt, this.player, this.chitauriAllies);
        }

        if (this.portalCountdown <= 0) {
          this._finishNewYorkSurvival();
          return;
        }
      }
    }

    // 同步 HUD 血量、技能列、街頭飛行狀態與互動提示
    if (this.player) {
      this.ui.updatePlayerHp(this.player.hp, this.player.maxHp);
      this.ui.updateChapter3Skills(this.player.getSkillUIState());
      const streetFlightHud = this.player.getStreetFlightHudState();
      if (streetFlightHud) {
        this.ui.showFlightHud(true, streetFlightHud);
      } else {
        this.ui.showFlightHud(false);
      }
      if (canMove) {
        const nearby = this.getNearbyInteractable();
        this.ui.setInteractPrompt(nearby ? nearby.label : null);
      } else {
        this.ui.setInteractPrompt(null);
      }
    }
  }

  render(renderer) {
    if (!this.active) return;
    renderer.render(this.scene, this.camera);
  }
}
