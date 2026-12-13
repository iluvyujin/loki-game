import * as THREE from 'three';
import { animateHumanoidWalk } from './characters.js';
import { CombatVFX } from './chapter2Combat.js';
import { createTvaHunterCharacter, createTvaTimedoorMesh } from './chapter3Characters.js';
import { spawnEnergyBeam } from './chapter3Combat.js';
import {
  createAlligatorLokiCharacter,
  createBoastfulLokiCharacter,
  createClassicLokiCharacter,
  createHeWhoRemainsCharacter,
  createHunterB15Character,
  createKidLokiCharacter,
  createMissMinutesStation,
  createMobiusCharacter,
  createOBCharacter,
  createPresidentLokiCharacter,
  createPrunableVariantEnemy,
  createRavonnaCharacter,
  createSylvieCharacter,
  createTvaClerkCharacter,
  createTvaLokiCharacter
} from './chapter4Characters.js';
import {
  buildApocalypseWorld,
  buildCitadelWorld,
  buildVoidWorld
} from './chapter4Worlds.js';
import { buildTvaComplexWorld } from './tvaComplexWorld.js';
import {
  AliothStormHazard,
  Chapter4Player,
  PresidentLokiBoss,
  PrunableVariantUnit
} from './chapter4Combat.js';

function faceTarget(obj, targetPos) {
  const dx = targetPos.x - obj.position.x;
  const dz = targetPos.z - obj.position.z;
  if (dx * dx + dz * dz > 0.0001) {
    obj.rotation.y = Math.atan2(dx, dz);
  }
}

const CHAPTER4_FINALE_LINES = [
  {
    tag: '第四章終幕 · 臨界點已過',
    text: '希爾維的利刃穿透了遺留之人的胸膛。隨著他那句意味深長的「待會見」，維持無數紀元的神聖時間線徹底失去了束縛。'
  },
  {
    tag: '第四章終幕 · 無限分岔',
    text: '哥德城堡巨窗之外，潔白單一的時間光環驟然碎裂——無數道璀璨的時間分支光線瘋狂增生、分岔、蔓延向浩瀚星海的每一個角落。'
  },
  {
    tag: '第四章終幕 · 多元宇宙誕生',
    text: '洛基獨自跌落回橘光閃爍的 TVA 大廳。他驚覺眼前的莫比烏斯與獵人竟完全不認得自己，而高台雕像已換成一張陌生而冷酷的征服者面孔……'
  },
  {
    tag: '未完待續 · 第五章：時間滑移',
    text: '時間織機即將超載崩毀，過去與未來開始不受控制地撕扯著洛基的身軀——通往「時間之神」的最後試煉，即將展開。'
  }
];

/**
 * =========================================================================
 * 第四章完整管理器：《時間變異管理局（TVA）》
 * 1. 入境處理（橘棕粗獷主義大廳、Miss Minutes、抽號碼牌→簽文件→掃描門→換米色 VARIANT 囚服→魔法失效演出→無限寶石紙鎮特寫）
 * 2. 審判廳（拉芙娜法官判剪除 → 莫比烏斯出面保人 → 多輪嘴砲分支莫比烏斯都接得住）
 * 3. 時間劇場（安靜沉重小放映室：童年／紐約／母親／自己之死閃回＋回應台詞＋換發 TVA 顧問襯衫領帶與裝備）
 * 4. 顧問任務／末日躲藏（末日星球隕石倒數、希爾維附身演出、TemPad 時間門跨谷追捕、剪除棒打退變體、倒數前逃生）
 * 5. 虛空與變體們（紫色風暴＋被剪除建築拼貼＋阿里奧斯掩體躲避＋六大變體全有戲：老年洛基大幻象與犧牲／小孩洛基可操控鑽通道／鱷魚洛基咬機關與咬總統手／吹牛洛基說謊對決／總統洛基軍閥挑撥內鬨 Boss 戰／希爾維附身守衛開門）
 * 6. 時間盡頭城堡（黑曜石金繕哥德殿＋星空＋神聖時間線光環＋遺留之人選擇分支＋希爾維殺死他＋時間線無限分岔視覺）
 * =========================================================================
 */
export class Chapter4Manager {
  constructor({ camera, domElement, ui, sound, skinManager = null, onChapterComplete }) {
    this.camera = camera;
    this.domElement = domElement;
    this.ui = ui;
    this.sound = sound;
    this.skinManager = skinManager;
    this.onChapterComplete = onChapterComplete;

    this.scene = new THREE.Scene();
    this.active = false;
    this.sceneIndex = 1; // 1..6
    this.subStage = '';
    this.elapsed = 0;

    this.world = null;
    this.vfx = null;
    this.loki = null;
    this.player = null;

    this.waypointGroup = null;
    this.waypointRing = null;
    this.waypointDiamond = null;

    this.npcs = {};
    this.enemies = [];
    this.presidentBoss = null;
    this.aliothHazard = null;
    this.missMinutes = null;
    this.beams = [];
    this.transientTimedoors = [];
    this.freeRoamTimedoor = null;
    this.lastZoneBadge = '';

    // 場景四末日倒數與隕石威脅
    this.apocalypseTimer = 115;
    this.apocalypseTotal = 115;
    this.meteorStrikeCd = 6.5;
    this.pendingMeteor = null;

    // 場景五虛空變體任務進度
    this.voidProgress = {
      classicDone: false,
      kidKeyDone: false,
      gatorDone: false,
      boastfulDone: false,
      presidentStarted: false,
      presidentDefeated: false,
      sylvieGateOpen: false,
      climaxStarted: false
    };
    this.gatorPos = new THREE.Vector3();
    this.gatorYaw = 0;
    this.gatorBusy = false;

    // 場景六終幕過場字幕
    this.finaleSubtitleActive = false;
    this.finaleLineIndex = 0;
    this.finaleLineTimer = 0;
    this.finaleLineDuration = 5.0;

    // 第四章統計（結尾畫面顯示）
    this.stats = {
      prunedCount: 0,
      timedoorsUsed: 0,
      boastfulResult: '逐句拆穿吹牛洛基',
      citadelChoice: '勸阻希爾維守護秩序'
    };
  }

  start(startScene = 1) {
    this.active = true;
    this.finaleSubtitleActive = false;
    this.stats = {
      prunedCount: 0,
      timedoorsUsed: 0,
      boastfulResult: '逐句拆穿吹牛洛基',
      citadelChoice: '勸阻希爾維守護秩序'
    };
    this.ui.setChapterMode(4);
    this.ui.showHud(true);
    this.ui.showBossBar(false);
    this.ui.showFlightHud(false);
    const targetScene = Math.max(1, Math.min(6, startScene));
    this.loadScene(targetScene, false);
  }

  stop() {
    this.active = false;
    this.finaleSubtitleActive = false;
    this.ui.closeElevatorModal();
    this.ui.showPrologue(false);
    this.ui.showBossBar(false);
    this.ui.setSkillBarVisible(true);
    this._teardownScene();
  }

  _teardownScene() {
    this.ui.closeElevatorModal();
    if (this.player) {
      this.player.dispose();
      this.player = null;
    }
    if (this.presidentBoss) {
      this.presidentBoss.stopFight();
      this.presidentBoss = null;
    }
    this.enemies.forEach((e) => e.destroyImmediate());
    this.enemies = [];

    for (const b of this.beams) {
      if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
    }
    this.beams = [];
    this.transientTimedoors = [];
    this.freeRoamTimedoor = null;
    this.lastZoneBadge = '';

    if (this.vfx) {
      this.vfx.clearAll();
      this.vfx = null;
    }

    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }

    this.world = null;
    this.loki = null;
    this.npcs = {};
    this.aliothHazard = null;
    this.missMinutes = null;
    this.waypointGroup = null;
    this.pendingMeteor = null;
    this.ui.showBossBar(false);
  }

  _createWaypointBeacon() {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffa638,
        transparent: true,
        opacity: 0.82,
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
        color: 0xffc862,
        emissive: 0xff7a12,
        emissiveIntensity: 1.2,
        roughness: 0.16
      })
    );
    diamond.position.y = 3.0;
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
    this.waypointGroup.position.set(pos.x, pos.y || 0, pos.z);
  }

  _initPlayer(spawnPos, yaw, { outfit = 'prisoner', inTva = true, hasPruneStick = false, hasTemPad = false } = {}) {
    this.loki = this.skinManager
      ? this.skinManager.createPlayerRig(() => createTvaLokiCharacter({ initialOutfit: outfit }))
      : createTvaLokiCharacter({ initialOutfit: outfit });
    this.loki.setPruneStickVisible(hasPruneStick);
    this.loki.setTemPadVisible(hasTemPad);
    this.scene.add(this.loki.root);

    this.player = new Chapter4Player(
      this.loki,
      this.camera,
      this.domElement,
      this.world,
      this.vfx,
      this.sound,
      this.ui
    );
    this.player.reset(spawnPos, yaw);
    this.player.inTva = inTva;
    this.player.hasPruneStick = hasPruneStick;
    this.player.hasTemPad = hasTemPad;
    this.player.getEnemies = () => this.enemies.filter((e) => !e.dead && !e.pruning && !e.provoked);
    this.player.getBoss = () => (this.presidentBoss && this.presidentBoss.active ? this.presidentBoss : null);
    this.player.onMagicFizzle = () => this._onPlayerMagicFizzle();
    this.player.onTemPadTeleport = (anc) => this._onTemPadTeleport(anc);
    this.player.onExtractionTimedoor = () => this._onApocalypseExtraction();
    this.player.onPruneEnemy = () => {
      this.stats.prunedCount += 1;
    };
    this.player.onPlayerDeath = () => this._handlePlayerRespawn();

    this.ui.setChapter4HudMode({
      inTva,
      hasTemPad,
      hasPruneStick,
      grandIllusion: this.player.grandIllusionUnlocked,
      controllingKid: false
    });
  }

  _handlePlayerRespawn() {
    this.sound.playRespawn();
    this.vfx.clearAll();
    let spawn = new THREE.Vector3(0, 0, 10);
    let yaw = Math.PI;
    if (this.sceneIndex === 4) {
      spawn = this.world.landmarks.lokiSpawn.clone();
      this.apocalypseTimer = Math.max(this.apocalypseTimer, 55);
    } else if (this.sceneIndex === 5) {
      spawn = this.world.landmarks.lokiSpawn.clone();
    }
    this.player.reset(spawn, yaw);
    this.ui.updatePlayerHp(this.player.hp, this.player.maxHp);
    this.vfx.spawnShockwave(spawn, 3.2, 0xff9e38, 0.45);
    this.ui.showToast('時間線重整', '洛基已在安全位置重整身形，繼續前進！', 'tva', 3000);
  }

  loadScene(index, withTransition = true) {
    const titles = {
      1: { sub: '第四章 · 場景一', main: 'TVA 入境處理：荒謬官僚與紙鎮寶石' },
      2: { sub: '第四章 · 場景二', main: '時間審判庭：法官拉芙娜與莫比烏斯' },
      3: { sub: '第四章 · 場景三', main: '時間劇場：放映洛基的一生' },
      4: { sub: '第四章 · 場景四', main: '顧問任務：末日星球追捕希爾維' },
      5: { sub: '第四章 · 場景五', main: '虛空與變體們：阿里奧斯與眾洛基' },
      6: { sub: '第四章 · 終幕', main: '時間盡頭城堡：遺留之人與無限分岔' }
    };
    const info = titles[index] || titles[1];

    const doLoad = () => {
      this._teardownScene();
      this.sceneIndex = index;
      this.elapsed = 0;
      this.finaleSubtitleActive = false;

      this.vfx = new CombatVFX(this.scene);
      this._createWaypointBeacon();

      this.ui.setChapterMode(4);
      this.ui.showHud(true);
      this.ui.setSkillBarVisible(true);

      if (index === 1) this._setupScene1Intake();
      else if (index === 2) this._setupScene2Courtroom();
      else if (index === 3) this._setupScene3TimeTheater();
      else if (index === 4) this._setupScene4Apocalypse();
      else if (index === 5) this._setupScene5Void();
      else if (index === 6) this._setupScene6Citadel();

      if (this.player) {
        this.ui.updatePlayerHp(this.player.hp, this.player.maxHp);
      }
    };

    if (withTransition) {
      this.ui.playSceneTransition(info.sub, info.main, doLoad);
    } else {
      doLoad();
      this.ui.showToast(`${info.sub}：${info.main}`, '第四章《時間變異管理局》展開！', 'tva', 3400);
    }
  }

  // =========================================================================
  // TVA 多層立體中庭總部共用角色配置與互動演出（接待大廳／檔案走廊／辦公區／餐廳派房／O.B.工作坊／觀景陽台／織布機走廊）
  // =========================================================================
  _populateTvaComplexNpcs() {
    const lm = this.world.landmarks;

    // 1F 接待大廳：Miss Minutes、橘色碗形櫃檯接待員、文件職員與證物科凱西
    this.missMinutes = createMissMinutesStation(lm.missMinutesPos);
    this.missMinutes.root.rotation.y = -0.45;
    this.scene.add(this.missMinutes.root);

    const receptionClerk = createTvaClerkCharacter('TVA 接待員', 0);
    receptionClerk.root.position.copy(lm.receptionClerkPos);
    receptionClerk.root.rotation.y = 0;

    const paperClerk = createTvaClerkCharacter('文件科 TVA 職員', 1);
    paperClerk.root.position.copy(lm.clerkPaperPos);
    faceTarget(paperClerk.root, lm.paperDeskPos);

    const casey = createTvaClerkCharacter('凱西（證物科）', 0);
    casey.root.position.copy(lm.caseyPos);
    faceTarget(casey.root, lm.stonesDeskPos);

    // 2F 西翼多層辦公區：隔間分析師群
    const officeClerk1 = createTvaClerkCharacter('時間分析師', 1);
    officeClerk1.root.position.set(-19.2, 6.0, -5.6);
    officeClerk1.root.rotation.y = Math.PI;

    const officeClerk2 = createTvaClerkCharacter('分支紀錄員', 0);
    officeClerk2.root.position.set(-24.1, 6.0, -0.6);
    officeClerk2.root.rotation.y = Math.PI;

    const officeClerk3 = createTvaClerkCharacter('CRT 監測員', 1);
    officeClerk3.root.position.set(-34.2, 6.0, 2.2);
    officeClerk3.root.rotation.y = -Math.PI * 0.5;

    // 2F 東翼餐廳派房：莫比烏斯正在享用青檸派！
    const mobiusPie = createMobiusCharacter({ showNameplate: true });
    mobiusPie.root.position.copy(lm.mobiusPiePos);
    faceTarget(mobiusPie.root, lm.pieTablePos);

    // B1 西翼：O.B.（烏洛波洛斯）維修與研發部工作坊！
    const ob = createOBCharacter({ showNameplate: true });
    ob.root.position.copy(lm.obNpcPos);
    ob.root.rotation.y = Math.PI * 0.45;

    // 3F 南翼：TVA 城市全景陽台上的莫比烏斯對話點！
    const balconyMobius = createMobiusCharacter({ showNameplate: true });
    balconyMobius.root.position.copy(lm.balconyMobiusPos);
    balconyMobius.root.rotation.y = 0;

    this.scene.add(
      receptionClerk.root,
      paperClerk.root,
      casey.root,
      officeClerk1.root,
      officeClerk2.root,
      officeClerk3.root,
      mobiusPie.root,
      ob.root,
      balconyMobius.root
    );

    Object.assign(this.npcs, {
      receptionClerk,
      paperClerk,
      casey,
      officeClerk1,
      officeClerk2,
      officeClerk3,
      mobiusPie,
      ob,
      balconyMobius
    });
  }

  _openTvaElevator(playerFloorId) {
    if (!this.world || !this.world.elevator) return;
    const elev = this.world.elevator;
    if (elev.isBusy()) {
      this.ui.showToast('玻璃電梯運行中', '請稍候電梯抵達並開啟玻璃滑門。', 'tva', 2200);
      return;
    }

    this.player.clearKeys();
    this.ui.openElevatorModal(this.world.floors, playerFloorId, (targetFloor) => {
      if (!targetFloor || !this.world || !this.world.elevator) return;
      if (targetFloor.id === playerFloorId) {
        if (elev.currentFloorId !== playerFloorId) {
          this.sound.playElevatorMove();
          elev.rideToFloor(targetFloor, {
            carryPlayer: false,
            onArrive: () => {
              this.sound.playElevatorChime();
              this.ui.showToast(`電梯已抵達 ${targetFloor.code}`, '玻璃滑門已開啟，隨時可再選樓層！', 'tva', 2400);
            }
          });
        } else {
          this.ui.showToast(`目前即位於 ${targetFloor.code} · ${targetFloor.name}`, targetFloor.desc, 'tva', 2400);
        }
        return;
      }

      // 若電梯廂目前停在其他樓層，立刻呼叫到位並讓洛基走進玻璃電梯廂！
      const curFloorObj = this.world.floors.find((f) => f.id === playerFloorId) || this.world.floors[1];
      if (elev.currentFloorId !== playerFloorId) {
        elev.snapToFloor(playerFloorId);
      }

      this.player.clearKeys();
      this.player.position.set(0, curFloorObj.y, 0.25);
      this.player.yaw = 0;
      this.loki.root.position.copy(this.player.position);
      this.loki.root.rotation.y = 0;
      this.world.setSafeReferencePos(this.player.position);

      this.sound.playElevatorMove();
      this.ui.showToast(`中央玻璃電梯啟動 → ${targetFloor.code}`, `前往：${targetFloor.name}（${targetFloor.desc}）`, 'tva', 2800);

      elev.rideToFloor(targetFloor, {
        carryPlayer: true,
        onArrive: (fl) => {
          this.sound.playElevatorChime();
          this.player.position.set(0, fl.y, 2.95);
          this.player.yaw = 0;
          this.loki.root.position.copy(this.player.position);
          this.loki.root.rotation.y = 0;
          this.world.setSafeReferencePos(this.player.position);
          this.ui.showToast(`已抵達 ${fl.code} · ${fl.name}`, fl.desc, 'tva', 3200);
        }
      });
    });
  }

  _interactMobiusPie() {
    this.player.clearKeys();
    this.player.facePoint(this.world.landmarks.mobiusPiePos);
    faceTarget(this.npcs.mobiusPie.root, this.player.position);
    this.player.setCutsceneCamera(new THREE.Vector3(21.4, 8.6, 4.2), new THREE.Vector3(26.0, 7.2, 0));

    this.ui.openDialogue(
      [
        {
          speaker: '莫比烏斯',
          text: '（挖起一大口嫩綠色的青檸派，指了指蜂巢天花下的販賣機牆）「洛基！來得正好，TVA 餐廳最值得稱道的奇蹟就是這個——無限量供應的青檸派。要不要來一塊？」',
          choices: [
            {
              label: '【嘴砲吐槽】「你們把整座宇宙的自由意志關進檔案櫃，結果員工福利只有綠色酸甜派？」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（大笑點頭）「別小看青檸派！在沒有日出也沒有週末的地方，一塊冰涼酸甜的派加上一本水上摩托車雜誌，就足以讓人撐過三百個世紀的加班。」'
                }
              ]
            },
            {
              label: '【試探真相】「莫比烏斯，你坐在這座棋盤地板下吃派這麼多年，真的從沒懷疑過自己從哪裡來嗎？」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（叉子微微頓了一秒，隨即微笑岔開話題）「時間守護者創造了我們每一位分析師……對吧？總之，吃完這口派，別忘了去 3F 陽台或樓下 O.B. 工作坊走走。」'
                }
              ]
            }
          ]
        },
        {
          speaker: '莫比烏斯',
          text: '（擦了擦嘴角）「順帶一提，從中庭可以直接搭中央玻璃電梯，或者走西側直梯與東側螺旋梯逛遍 TVA 四層樓。對面 2F 西翼辦公區還能爬樓梯上二層走道俯瞰整面 CRT 螢幕牆喔！」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
      }
    );
  }

  _interactOBWorkshop() {
    this.player.clearKeys();
    this.player.facePoint(this.world.landmarks.obNpcPos);
    faceTarget(this.npcs.ob.root, this.player.position);
    this.player.setCutsceneCamera(new THREE.Vector3(-19.5, -3.6, 2.2), new THREE.Vector3(-25.8, -4.4, -1.8));

    this.ui.openDialogue(
      [
        {
          speaker: 'O.B.',
          text: '（正對著復古打字機敲敲打打，抬起眼鏡驚喜大喊）「哇噢！有訪客耶！這大概是我這四百年來第一次在 B1 維修與研發部見到活生生的人！」'
        },
        {
          speaker: '洛基',
          text: '（環顧四周被黃色格窗光與旋轉排風扇照亮的雜亂書架與黃色長椅）「四百年都待在地下室？你就是寫出整本《TVA 技術手冊》的人？」'
        },
        {
          speaker: 'O.B.',
          text: '（驕傲拍拍滿桌零件與手冊）「沒錯！我叫烏洛波洛斯，大家都叫我 O.B.！整座 TVA 的魔法抑制力場、中央玻璃電梯、還有 TemPad 都是我維護的！',
          choices: [
            {
              label: '【詢問魔法抑制】「就是你關掉了我的阿斯嘉神力？能不能順手幫我把開關打開？」',
              nextNodes: [
                {
                  speaker: 'O.B.',
                  text: '（連連搖頭推眼鏡）「那可不行！TVA 魔法抑制系統與地下主能源網相連，一旦關閉，整棟建築的安全協定都會拉響紅燈警報！」'
                }
              ]
            },
            {
              label: '【詢問北側走廊】「從中庭往北走那條閃著橘燈與紅燈的防爆長廊，盡頭藏著什麼東西？」',
              nextNodes: [
                {
                  speaker: 'O.B.',
                  text: '（臉色難得正經了幾分）「那是通往『時間織布機（Temporal Loom）』的專屬走廊！織布機日夜不停把原始時間能量編織成神聖時間線。你可以走過去隔著發光面板看看——但千萬記住，若是有一天時間線開始無限分岔，織布機可是會超載崩毀的……」'
                }
              ]
            }
          ]
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
      }
    );
  }

  _interactTemporalLoomPreview() {
    this.player.clearKeys();
    this.player.facePoint(new THREE.Vector3(0, -6.0, -74.0));
    // 震撼鏡頭：穿透發光觀景面板直視旋轉的巨型時間織布機與奔湧時間線光束！
    this.player.setCutsceneCamera(new THREE.Vector3(0, -1.9, -50.2), new THREE.Vector3(0, -1.8, -74.0));
    this.sound.playBranchSplit();

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '【B1 織布機走廊盡頭 · 時間織布機觀察室】身後的防爆長廊橘色緊急燈與紅色警示燈規律閃爍；眼前大片熾亮發光面板之外，一座龐大得令人窒息的巨型環形機械——「時間織布機」正緩緩運轉，將奔湧而過的時間線光束收束成單一光流。'
        },
        {
          speaker: '洛基',
          text: '（手掌緩緩貼近微溫的發光觀景玻璃，瞳孔倒映著旋轉的金色巨環與狂湧時間能量）「……這座機器就是整座 TVA 的心臟。為什麼我盯著那道氣閘防爆門外時，竟感覺有某種無法抗拒的命運正在呼喚著我？」'
        },
        {
          speaker: '旁白',
          text: '【第五章／終章預告】當神聖時間線徹底分裂、時間織布機瀕臨超載崩毀之際，洛基終將親手推開這道防爆氣閘，步入時間輻射之中——迎向成為「時間之神」的最終抉擇。'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
      }
    );
  }

  _interactCityBalcony() {
    this.player.clearKeys();
    this.player.position.set(-0.6, 12.0, 23.8);
    this.player.yaw = 0;
    this.loki.root.position.copy(this.player.position);
    this.loki.root.rotation.y = 0;
    this.npcs.balconyMobius.root.rotation.y = -0.35;
    // 經典雙人背影遠眺 TVA 巨城構圖（圓盤建築、巨像托舉平台、懸浮碟形建築與穿梭高架軌道！）
    this.player.setCutsceneCamera(new THREE.Vector3(-4.2, 14.3, 19.8), new THREE.Vector3(2.4, 12.6, 72.0));

    this.ui.openDialogue(
      [
        {
          speaker: '洛基',
          text: '（雙手扶在 3F 陽台不鏽鋼欄杆上，凝視著無邊無際的圓盤巨城、托舉發光平台的宏偉巨像與穿梭空中的高架軌道）「……莫比烏斯。這座懸浮在時間之外的城市，比阿斯嘉的金宮還要浩瀚無數倍。這一切究竟是誰建造的？」'
        },
        {
          speaker: '莫比烏斯',
          text: '（靠在欄杆旁淡然一笑）「當你第一次站在這座陽台往外看，每個人都會安靜下來。在神聖時間線裡，我們自以為是歷史的主角；但站在這裡，一切王座與帝國都小得像一粒塵埃。」',
          choices: [
            {
              label: '【反問】「那你們這些維護秩序的人，難道就不是關在另一座更大牢籠裡的囚犯嗎？」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（望向遠方滑過雲霧的發光軌道列車，輕嘆一聲）「……有時候我也會這麼想，洛基。也許這就是我需要你在身邊幫我看清真相的原因。」'
                }
              ]
            },
            {
              label: '【低聲感慨】「曾幾何時，我以為『光榮的使命』意味著統治世界。站在此處，那句話聽來簡直荒謬。」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（拍了拍洛基肩膀）「放輕鬆，你還沒有寫完自己的故事呢。走吧，總部裡還有不少地方值得去看看。」'
                }
              ]
            }
          ]
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
      }
    );
  }

  _interactArchivesCorridor() {
    this.player.clearKeys();
    this.player.setCutsceneCamera(new THREE.Vector3(28.5, 2.2, 2.4), new THREE.Vector3(38.0, 1.8, 0));
    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '【1F 東翼 · 無限檔案走廊】沿著地面醒目的綠色導引線深入弧形混凝土長廊，兩側延綿至無盡深處的金屬檔案櫃整齊排列著數十億條時間線的卷宗。'
        },
        {
          speaker: '洛基',
          text: '（隨手拉開寫著『L1130』的銅拉手抽屜，翻閱厚重的阿斯嘉與紐約紀錄）「……每一場背叛、每一次勝利與狼狽的敗退，全都被冷冰冰地編號歸檔。總有一天，我要親手改寫這裡的規則。」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
      }
    );
  }

  _interactOfficeMezzanine() {
    this.player.clearKeys();
    this.player.setCutsceneCamera(new THREE.Vector3(-25.5, 10.6, 10.2), new THREE.Vector3(-35.5, 8.2, -1.5));
    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '【2F 辦公區上層走道】站在爬上樓梯抵達的高架走道俯瞰整座開放式辦公隔間，西側一整面四十台復古 CRT 螢幕正不斷跳動著神聖時間線的即時分支曲線。'
        },
        {
          speaker: '洛基',
          text: '「從高處俯瞰整群忙碌的官僚與閃爍的螢幕，還真有幾分站在阿斯嘉陽台上的錯覺——只可惜這裡的空氣全是咖啡與舊紙卷的味道。」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
      }
    );
  }

  // =========================================================================
  // 場景一：TVA 入境處理大廳（立體多層 TVA 總部 1F 南翼接待大廳，可隨時自由探索全四層！）
  // 抽號碼牌 → 簽文件（一疊紙）→ 掃描門 → 換米色 VARIANT 囚服 → 魔法失效演出 → 無限寶石紙鎮特寫
  // =========================================================================
  _setupScene1Intake() {
    this.world = buildTvaComplexWorld(this.scene);
    this.world.elevator.snapToFloor('1F');
    this.ui.setChapterBadge('第四章 · 1F TVA 接待大廳（入境處理）');
    this._initPlayer(this.world.landmarks.lokiSpawn, Math.PI, {
      outfit: 'asgard',
      inTva: true,
      hasPruneStick: false,
      hasTemPad: false
    });

    this._populateTvaComplexNpcs();

    // 獵人 B-15 與接待大廳戒備 TVA 獵人
    const b15 = createHunterB15Character({ showNameplate: true });
    b15.root.position.copy(this.world.landmarks.b15Pos);
    faceTarget(b15.root, this.world.landmarks.lokiSpawn);

    const hunter = createTvaHunterCharacter('TVA 獵人');
    hunter.root.position.set(-4.2, 0, 31.8);
    faceTarget(hunter.root, this.world.landmarks.lokiSpawn);

    this.scene.add(b15.root, hunter.root);
    this.npcs.b15 = b15;
    this.npcs.hunter = hunter;

    this.subStage = 'intake_intro';
    this.ui.setQuest(
      '第四章 · TVA 入境處理',
      '聆聽時間小姐與獵人 B-15 的入境說明，展開荒謬官僚流程。',
      0,
      6
    );
    this.missMinutes.setTalking(true);
    this.player.setCutsceneCamera(new THREE.Vector3(6.2, 3.1, 35.6), new THREE.Vector3(0.4, 1.8, 25.0), true);

    this.ui.openDialogue(
      [
        {
          speaker: '時間小姐',
          text: '「嗨各位變體朋友！歡迎來到時間變異管理局（TVA）！我是你們最親切的引導員——時間小姐 Miss Minutes！」'
        },
        {
          speaker: 'TVA 獵人 B-15',
          text: '（用橘光剪除棒敲了敲洛基肩甲）「少擺那副神祇臭臉，變體 L1130。照規矩排隊走完入境處理流程：抽號碼牌、簽逐字稿、過掃描門、換囚服！」'
        },
        {
          speaker: '洛基',
          text: '（不屑挑眉）「你們竟敢讓阿斯嘉王子抽號碼牌排隊？等我用幻術把這座橘色混凝土怪物燒成灰……」',
          choices: [
            {
              label: '【嘴砲】「你們這套 1970 年代復古地毯與官僚制度，是宇宙最差勁的審美災難。」',
              nextNodes: [
                {
                  speaker: 'TVA 獵人 B-15',
                  text: '「等會兒審判長會聽你申辯的——前提是你沒被排隊排到發瘋。快去左側抽號碼牌！」'
                }
              ]
            },
            {
              label: '【威脅】「我要見你們的最高領袖！立刻把宇宙魔方還給我！」',
              nextNodes: [
                {
                  speaker: '時間小姐',
                  text: '（在 CRT 螢幕上眨眼甜笑）「哎呀甜心，你很快就會見到時間審判官囉！先去領一張號碼牌吧！」'
                }
              ]
            }
          ]
        }
      ],
      () => {
        this.missMinutes.setTalking(false);
        this.player.clearCutsceneCamera();
        this.subStage = 'step_ticket';
        this._setWaypoint(this.world.landmarks.ticketMachinePos);
        this.ui.setQuest(
          '入境處理 1/6：抽號碼牌',
          '前往接待大廳左側橘色取號機按 E 領號碼牌（亦可往北走進挑高中庭搭電梯或爬樓梯參觀全四層 TVA！）。',
          0,
          6
        );
      }
    );
  }

  _interactTicketMachine() {
    this.sound.playStamp();
    const tp = this.world.landmarks.ticketMachinePos;
    this.vfx.spawnBurst(new THREE.Vector3(tp.x, 1.5, tp.z), 0xffb24c, 14);
    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '機器喀噠吐出一張橘黃紙片：「變體編號 L1130 · 排隊號碼 48102 號」。'
        },
        {
          speaker: '洛基',
          text: '「四萬八千一百零二號？！這裡明明只有我一個囚犯！」'
        },
        {
          speaker: 'TVA 獵人 B-15',
          text: '「別廢話，拿著號碼牌去前方櫃台簽署『此生言行逐字稿』。」'
        }
      ],
      () => {
        this.subStage = 'step_paperwork';
        this._setWaypoint(this.world.landmarks.paperDeskPos);
        this.ui.setQuest(
          '入境處理 2/6：簽署一疊超高文件',
          '前往西側文件櫃台按 E，面對你這輩子說過的所有話的逐字稿。',
          1,
          6
        );
      }
    );
  }

  _interactPaperwork() {
    this.sound.playStamp();
    const pp = this.world.landmarks.paperDeskPos;
    this.player.setCutsceneCamera(new THREE.Vector3(pp.x + 3.6, 2.5, pp.z + 3.0), new THREE.Vector3(pp.x, 1.5, pp.z));
    this.ui.openDialogue(
      [
        {
          speaker: 'TVA 職員',
          text: '（冷漠地推過一座比人還高的紙堆）「請在此確認並簽署，這疊文件記載了你這輩子說過的每一句話。」'
        },
        {
          speaker: '洛基',
          text: '（目瞪口呆地盯著紙山）「什麼？！這根本是荒謬透頂的惡作劇！」',
          onEnter: () => {
            this.sound.playStamp();
            this.world.setExtraPaperVisible(true);
            this.vfx.spawnBurst(new THREE.Vector3(pp.x + 0.35, 2.4, pp.z + 0.1), 0xf6eed8, 16);
          }
        },
        {
          speaker: 'TVA 職員',
          text: '（立刻又把一疊剛印好的紙砸在最頂端）「剛剛那句『荒謬透頂』也印上去了。請簽名。」'
        },
        {
          speaker: '洛基',
          text: '（咬牙刷刷簽下大名）「……好了！現在我可以走了嗎？」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'step_scanner';
        this._setWaypoint(this.world.landmarks.scannerGatePos);
        this.ui.setQuest(
          '入境處理 3/6：通過時空掃描門',
          '走到大廳中央北側的橘色拱形掃描門前按 E，接受荒謬的「非機器人靈光檢測」。',
          2,
          6
        );
      }
    );
  }

  _interactScannerGate() {
    this.sound.playScanner();
    this.world.triggerScanFlash();
    this.vfx.spawnShockwave(this.world.landmarks.scannerGatePos, 3.6, 0xff9e38, 0.52);
    this.ui.openDialogue(
      [
        {
          speaker: 'TVA 職員',
          text: '「掃描門會檢查你體內是否有機械構造。提醒您，如果您其實是機器人，通過時您的靈魂將瞬間汽化。」'
        },
        {
          speaker: '洛基',
          text: '（停在掃描光幕下皺眉）「……等一下，如果我是機器人，我自己會不知道嗎？」',
          choices: [
            {
              label: '【吐槽】「這問題簡直比索爾的戰術計畫還愚蠢！」',
              nextNodes: [
                {
                  speaker: 'TVA 職員',
                  text: '「滴——檢測通過！恭喜您並非機器人。請前往右側更衣艙領取專屬 VARIANT 囚服。」'
                }
              ]
            },
            {
              label: '【冷笑】「阿斯嘉神祇的血肉不需要你們的烤麵包機來驗證。」',
              nextNodes: [
                {
                  speaker: 'TVA 職員',
                  text: '「滴——神祇成分已建檔。請前往右側換裝艙更換標準米色囚服。」'
                }
              ]
            }
          ]
        }
      ],
      () => {
        this.subStage = 'step_uniform';
        this._setWaypoint(this.world.landmarks.uniformPodPos);
        this.ui.setQuest(
          '入境處理 4/6：更換 VARIANT 米色囚服',
          '前往東側更衣艙按 E，換上背後印有 VARIANT 字樣的米色囚服夾克。',
          3,
          6
        );
      }
    );
  }

  _interactUniformPod() {
    this.sound.playTimedoor();
    this.ui.triggerScreenFlash();
    const up = this.world.landmarks.uniformPodPos;
    this.vfx.spawnShockwave(up, 3.4, 0xffb24c, 0.45);
    this.loki.setOutfit('prisoner'); // 立即換上米色囚服夾克＋背後 VARIANT CanvasTexture！

    // 鏡頭轉到洛基身後特寫清楚展示背後「VARIANT」印字！
    this.player.position.set(up.x, 0, up.z + 2.2);
    this.player.yaw = Math.PI;
    this.loki.root.position.copy(this.player.position);
    this.loki.root.rotation.y = Math.PI;
    this.world.setSafeReferencePos(this.player.position);
    this.player.setCutsceneCamera(new THREE.Vector3(up.x, 2.0, up.z + 4.8), new THREE.Vector3(up.x, 1.35, up.z + 2.2));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '一陣琥珀色光幕掃過，洛基華麗的阿斯嘉綠金戰甲瞬間消失，取而代之的是一件米色粗布囚服夾克，背後赫然印著醒目的黑色大字——「VARIANT」！'
        },
        {
          speaker: '洛基',
          text: '（扯了扯米色衣領，滿臉嫌棄）「這算什麼品味……夠了，這場鬧劇到此為止！看我用阿斯嘉魔法脫身！」'
        },
        {
          speaker: '旁白',
          text: '【試用魔法】請按下技能鍵「1」、「3」或「Q」（或點擊下方任一技能圖示），親身測試洛基的魔法在 TVA 內會發生什麼事！'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'step_magic_test';
        this._setWaypoint(null);
        this.ui.setQuest(
          '入境處理 5/6：試用魔法（按 1 / 3 / Q）',
          '按下技能鍵 1、3 或 Q（或點擊技能欄），看看阿斯嘉魔法在 TVA 總部的下場！',
          4,
          6
        );
      }
    );
  }

  _onPlayerMagicFizzle() {
    if (this.sceneIndex === 1 && this.subStage === 'step_magic_test') {
      this.subStage = 'step_magic_done';
      setTimeout(() => {
        if (!this.active || this.sceneIndex !== 1) return;
        this.ui.openDialogue(
          [
            {
              speaker: '洛基',
              text: '（震驚地反覆張開雙手，只見幾縷微弱翡翠火花噗哧冒煙熄滅）「怎麼可能？！我的幻術、隱形、念力……全部失效了？！」'
            },
            {
              speaker: 'TVA 獵人 B-15',
              text: '（雙手抱胸冷笑）「歡迎來到 TVA，神祇大人。在這裡任何魔法都毫無作用。去北側證物辦公桌看看凱西抽屜裡的東西，你就會明白自己有多渺小。」'
            }
          ],
          () => {
            this.subStage = 'step_stones';
            this._setWaypoint(this.world.landmarks.stonesDeskPos);
            this.ui.setQuest(
              '入境處理 6/6：檢視證物桌「無限寶石紙鎮」',
              '前往大廳東北側的凱西證物辦公桌按 E，查看令人震撼的真相！',
              5,
              6
            );
          }
        );
      }, 650);
    }
  }

  _interactInfinityStonesDesk() {
    this.subStage = 'stones_closeup';
    this.player.clearKeys();
    this._setWaypoint(null);
    this.sound.playShardCollect();
    const sp = this.world.landmarks.stonesDeskPos;
    // 電影特寫鏡頭：直接推進至辦公桌上閃耀六色光芒的無限寶石紙鎮！
    this.player.setCutsceneCamera(new THREE.Vector3(sp.x + 0.35, 2.05, sp.z + 1.65), new THREE.Vector3(sp.x, 1.12, sp.z + 0.08));

    this.ui.openDialogue(
      [
        {
          speaker: '洛基',
          text: '（不可置信地俯視辦公桌托盤，瞳孔劇震）「那……那是時間寶石、空間魔方、心靈寶石、力量寶石……甚至還不只一顆？！你們把宇宙最致命的神器隨便丟在抽屜裡？！」'
        },
        {
          speaker: '凱西',
          text: '（一臉茫然地整理公文）「喔，你是說那些彩色石頭啊？我們常常沒收一堆，它們在 TVA 裡完全沒魔力，有些同事還會拿去當紙鎮壓公文呢。」'
        },
        {
          speaker: '洛基',
          text: '（緩緩直起身，生平第一次感到深深的敬畏與寒意）「……難道 TVA 才是整個宇宙中最強大的力量嗎……」'
        },
        {
          speaker: 'TVA 獵人 B-15',
          text: '「震驚完了嗎，變體？三樓時間審判庭輪到你開庭了——搭電梯上 3F，跟我走！」'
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
  // 場景二：審判廳（立體多層 TVA 總部 3F 北翼，y = 12.0，隨時可搭電梯／走樓梯逛全棟！）
  // 高台法官 Ravonna 判剪除 → 莫比烏斯出面保人 → 多輪嘴砲分支，莫比烏斯都接得住！
  // =========================================================================
  _setupScene2Courtroom() {
    this.world = buildTvaComplexWorld(this.scene);
    this.world.elevator.snapToFloor('3F');
    this.ui.setChapterBadge('第四章 · 3F TVA 時間審判庭');
    this._initPlayer(this.world.landmarks.courtLokiSpawn, Math.PI, {
      outfit: 'prisoner',
      inTva: true,
      hasPruneStick: false,
      hasTemPad: false
    });

    this._populateTvaComplexNpcs();

    const ravonna = createRavonnaCharacter({ showNameplate: true });
    ravonna.root.position.copy(this.world.landmarks.ravonnaPos);
    ravonna.root.rotation.y = 0;

    const b15 = createHunterB15Character({ showNameplate: true });
    b15.root.position.copy(this.world.landmarks.courtB15Pos);
    faceTarget(b15.root, this.world.landmarks.defendantPos);

    const hunter = createTvaHunterCharacter('TVA 審判庭獵人');
    hunter.root.position.copy(this.world.landmarks.courtHunterPos);
    faceTarget(hunter.root, this.world.landmarks.defendantPos);

    const mobius = createMobiusCharacter({ showNameplate: true });
    mobius.root.position.copy(this.world.landmarks.mobiusEntryPos);
    mobius.root.visible = false;

    this.scene.add(ravonna.root, b15.root, hunter.root, mobius.root);
    this.npcs.ravonna = ravonna;
    this.npcs.b15 = b15;
    this.npcs.hunter = hunter;
    this.npcs.mobius = mobius;

    this.subStage = 'walk_to_dock';
    this._setWaypoint(this.world.landmarks.defendantPos);
    this.ui.setQuest(
      '時間審判庭：站上被告席',
      '走上 3F 審判庭中央發光橘環「被告席」按 E 面對拉芙娜法官（亦可走出中庭逛遍 TVA 陽台、派房、O.B. 工作坊與織布機走廊！）。',
      0,
      2
    );
  }

  _startCourtroomTrial() {
    this.subStage = 'trial_active';
    this.player.clearKeys();
    this._setWaypoint(null);
    this.player.position.copy(this.world.landmarks.defendantPos);
    this.player.yaw = Math.PI;
    this.loki.root.position.copy(this.player.position);
    this.loki.root.rotation.y = Math.PI;
    this.world.setSafeReferencePos(this.player.position);

    this.player.setCutsceneCamera(new THREE.Vector3(4.4, 15.1, -19.2), new THREE.Vector3(0, 14.3, -31.0));

    this.ui.openDialogue(
      [
        {
          speaker: '拉芙娜法官',
          text: '（高坐審判台敲響木槌）「變體 L1130，洛基·勞菲森。你因於西元 2012 年撿走宇宙魔方逃離神聖時間線，被控犯下嚴重時間重罪。你認罪嗎？」'
        },
        {
          speaker: '洛基',
          text: '（昂起下巴冷笑反唇相譏）',
          choices: [
            {
              label: '【嘴砲反告】「如果撿魔方有罪，那穿越回 2012 年弄掉魔方的復仇者聯盟怎麼沒坐在這裡？」',
              nextNodes: [
                {
                  speaker: '拉芙娜法官',
                  text: '（神情冷峻毫不退讓）「復仇者的行動本就該發生。但你的逃亡卻不該發生——本庭裁定有罪，立刻剪除重置！」'
                }
              ]
            },
            {
              label: '【神祇傲慢】「我是阿斯嘉的詭計之神！你們這場滑稽的戲碼根本沒有資格審判我！」',
              nextNodes: [
                {
                  speaker: '拉芙娜法官',
                  text: '（重重敲下審判槌）「在神聖時間線面前沒有神祇，只有必須被修剪的枝椏！獵人，立刻將他剪除！」'
                }
              ]
            }
          ]
        },
        {
          speaker: 'TVA 獵人 B-15',
          text: '（高舉亮橘色剪除棒逼近被告席）「準備好進虛空了嗎，變體？」',
          onEnter: () => {
            this.sound.playPruneStick();
            this.npcs.b15.root.position.set(-1.35, 12.0, -23.8);
            faceTarget(this.npcs.b15.root, this.player.position);
          }
        },
        {
          speaker: '莫比烏斯',
          text: '（從旁聽席大步走上前，舉手微笑打斷）「等一下、等一下！法官大人，手下留情——這個變體我保了！這正是我正在追查的那個棘手案子最需要的顧問！」',
          onEnter: () => {
            this.npcs.mobius.root.visible = true;
            this.npcs.mobius.root.position.copy(this.world.landmarks.mobiusStandPos);
            faceTarget(this.npcs.mobius.root, this.world.landmarks.ravonnaPos);
            this.player.setCutsceneCamera(new THREE.Vector3(5.6, 14.5, -20.0), new THREE.Vector3(0.8, 13.5, -23.6));
          }
        },
        {
          speaker: '拉芙娜法官',
          text: '（微蹙眉頭）「莫比烏斯，你確定要為一個出了名的背叛慣犯擔保？如果他失控，由你負責。」'
        },
        {
          speaker: '莫比烏斯',
          text: '（轉頭看向洛基，語氣輕鬆自若）「嗨，洛基。我是莫比烏斯。趁法官還沒反悔，你有什麼想對我說的嗎？」',
          choices: [
            {
              label: '【毒舌試探】「棕色西裝配橘色領帶？你確定你是時間分析師，而不是 70 年代賣二手車的？」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（絲毫不惱，反而得意撫平領帶）「噢，有眼光！其實我更喜歡水上摩托車——那是 1990 年代人類智慧與速度的完美結晶。不過別轉移話題，你的嘴硬救不了你。」'
                }
              ]
            },
            {
              label: '【心理博弈】「你救我一定別有所圖。說吧，連 TVA 都搞不定的大麻煩是誰？」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（讚許地點點頭）「我就喜歡跟聰明人打交道！沒錯，這場交易對我們雙方都有利——而且我保證，比當場被剪除有趣多了。」'
                }
              ]
            },
            {
              label: '【虛張聲勢】「給你三秒鐘放開我，否則等我找回魔力，第一個就把你變成橘色金魚！」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（微笑攤手）「聽起來挺酷的，可惜在 TVA 裡你連點燃一根火柴的魔力都沒有。不如先跟我去時間劇場看場電影？」'
                }
              ]
            }
          ]
        },
        {
          speaker: '洛基',
          text: '（瞇起綠眼再次回嘴）',
          choices: [
            {
              label: '【反將一軍】「若時間守護者真的無所不知，那你現在救我也是劇本寫好的囉？真是無趣。」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（眨眨眼笑了）「或許吧！但連最完美的劇本，偶爾也需要一位最會即興演出的詭計之神。走吧，洛基，時間劇場見。」'
                }
              ]
            },
            {
              label: '【冷靜妥協】「好吧，莫比烏斯先生。既然我別無選擇，就看看你這場電影究竟想放映什麼把戲。」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（拍拍檔案夾）「這就對了！放輕鬆，我們只有一場安靜的談話。法官大人，借人先走一步啦！」'
                }
              ]
            }
          ]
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
  // 場景三：時間劇場（立體多層 TVA 總部 3F 西翼，放映完可選擇立即出勤或自由巡覽整座 TVA！）
  // 童年／紐約／母親之死／自己的死閃回演出 ＋ 沉重回應選項 ＋ 換上 TVA 顧問襯衫領帶與裝備！
  // =========================================================================
  _setupScene3TimeTheater() {
    this.world = buildTvaComplexWorld(this.scene);
    this.world.elevator.snapToFloor('3F');
    this.ui.setChapterBadge('第四章 · 3F 時間劇場放映室');
    this._initPlayer(this.world.landmarks.theaterLokiSpawn, -Math.PI * 0.5, {
      outfit: 'prisoner',
      inTva: true,
      hasPruneStick: false,
      hasTemPad: false
    });

    this._populateTvaComplexNpcs();

    const mobius = createMobiusCharacter({ showNameplate: true });
    mobius.root.position.copy(this.world.landmarks.mobiusSeatPos);
    mobius.root.rotation.y = -Math.PI * 0.35;
    mobius.setSitting(true);
    this.scene.add(mobius.root);
    this.npcs.mobius = mobius;

    this.subStage = 'theater_approach';
    this._setWaypoint(this.world.landmarks.lokiSeatPos);
    this.ui.setQuest(
      '時間劇場：入座觀看生命影帶',
      '走到圓桌南側座椅按 E 坐下，與莫比烏斯一同觀看洛基的一生。',
      0,
      2
    );
  }

  _startTimeTheaterScreening() {
    this.subStage = 'theater_watching';
    this.player.clearKeys();
    this._setWaypoint(null);
    this.player.position.copy(this.world.landmarks.lokiSeatPos);
    this.player.yaw = -Math.PI * 0.65;
    this.loki.root.position.copy(this.player.position);
    this.loki.root.rotation.y = -Math.PI * 0.65;
    this.loki.setSitting(true);
    this.world.setSafeReferencePos(this.player.position);

    // 電影靜謐構圖：從東側同時映出西牆大銀幕與靜坐圓桌邊的洛基和莫比烏斯！
    this.player.setCutsceneCamera(new THREE.Vector3(-17.6, 14.85, 0.25), new THREE.Vector3(-31.2, 14.6, 0));

    let departNow = true;

    this.ui.openDialogue(
      [
        {
          speaker: '莫比烏斯',
          text: '（輕輕按下桌上放映機開關，橘色光柱投向大銀幕）「我們安靜聊聊吧，洛基。別演戲、別說謊——我只想知道，你為什麼總是渴望讓別人感到渺小？」'
        },
        {
          speaker: '旁白',
          text: '【閃回 I：阿斯嘉的童年】銀幕亮起金宮花園的剪影——年幼的洛基在母親弗麗嘉身旁放出翡翠蝴蝶，卻總望著遠方光芒萬丈的索爾。',
          onEnter: () => {
            this.sound.playProjector();
            this.world.setReelSlide('childhood');
          }
        },
        {
          speaker: '莫比烏斯',
          text: '「從阿斯嘉的花園開始，你就一直覺得自己活在哥哥的陰影裡，不是嗎？」',
          choices: [
            {
              label: '【強撐驕傲】「那是奧丁與索爾愚蠢的偏心。我從不需要任何人的施捨。」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（平靜看著他）「嘴上這麼說，但銀幕裡那個拼命想讓父親回頭看一眼的男孩，可騙不了人。」'
                }
              ]
            },
            {
              label: '【低聲沉默】「……母親是唯一一個，看得出我藏在惡作劇背後其實只是寂寞的人。」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（語氣放柔）「她真的很愛你，洛基。接下來這幾段……恐怕會有些沉重。」'
                }
              ]
            }
          ]
        },
        {
          speaker: '旁白',
          text: '【閃回 II：王座與紐約】畫面急速切換——約頓海姆的藍膚真相、墜入彩虹橋虛空、以及在曼哈頓天空撕開傳送門高喊「跪下」的狂妄身影。',
          onEnter: () => {
            this.sound.playProjector();
            this.world.setReelSlide('newyork');
          }
        },
        {
          speaker: '莫比烏斯',
          text: '「你享受製造混亂嗎？還是你其實只是害怕孤單，所以強迫全世界都把目光聚焦在你身上？」',
          choices: [
            {
              label: '【自嘲】「看來你們 TVA 把我定義成專為成就『英雄』而存在的反派了？」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '「命運或許安排了劇本，但悲劇的代價……全都是真實的。」'
                }
              ]
            },
            {
              label: '【動搖】「我以為只要坐上王座，就再也不會被人看輕……我錯了嗎？」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（輕輕點頭）「繼續往下看吧。這是你原本應該走向的未來……」'
                }
              ]
            }
          ]
        },
        {
          speaker: '旁白',
          text: '【閃回 III：母親弗麗嘉的殞落】暖金色的阿斯嘉葬禮金船漂浮於夜河之上，萬千星火升空。洛基的指節猛然攥緊桌沿。',
          onEnter: () => {
            this.sound.playProjector();
            this.world.setReelSlide('frigga');
          }
        },
        {
          speaker: '洛基',
          text: '（聲音發顫，偽裝的冷酷徹底瓦解）「不……不可能……母親不會死的……是我無意間把敵人引向了她嗎……」',
          choices: [
            {
              label: '【悔恨低語】「我連最後一面都沒能好好對她說聲對不起……」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '「那一刻的你，其實已經開始改變了。再看最後一段吧。」'
                }
              ]
            },
            {
              label: '【克制淚意】「關掉它……我不想再看下去了。」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '「再堅持最後一幕，洛基。你必須親眼看見自己真正能成為什麼樣的人。」'
                }
              ]
            }
          ]
        },
        {
          speaker: '旁白',
          text: '【閃回 IV：洛基的死亡】暗紫的星艦廢墟裡，洛基不再逃跑，而是為守護哥哥索爾挺身面對龐大的薩諾斯，留下最後一句微笑——「太陽終會再次照耀我們，哥哥。」',
          onEnter: () => {
            this.sound.playProjector();
            this.world.setReelSlide('death');
          }
        },
        {
          speaker: '旁白',
          text: '銀幕驟然轉為雪花雜訊，浮現一行冰冷的字樣：「END OF FILE · 生命影帶結束」。小放映室陷入久久的靜默。',
          onEnter: () => {
            this.sound.playProjector();
            this.world.setReelSlide('static');
          }
        },
        {
          speaker: '洛基',
          text: '（久久不語，終於緩緩吐出一口氣）「……好吧。我不喜歡傷害別人，我只是……一直在演一場連自己都信以為真的戲。說吧，莫比烏斯，你真正需要我幫什麼忙？」'
        },
        {
          speaker: '莫比烏斯',
          text: '（起身微笑，遞來一套俐落的 TVA 顧問襯衫領帶、一支橘光剪除棒與一台掌上 TemPad）「有一名極度危險的變體正在屠殺 TVA 獵人——而那個變體，就是另一個『你』！換上顧問制服，跟我出外勤吧！」',
          onEnter: () => {
            this.sound.playQuestComplete();
            this.ui.triggerScreenFlash();
            this.loki.setSitting(false);
            this.loki.setOutfit('consultant'); // 正式換上 TVA 顧問襯衫領帶造型！
            this.loki.setPruneStickVisible(true);
            this.loki.setTemPadVisible(true);
            this.npcs.mobius.setSitting(false);
            this.player.setCutsceneCamera(new THREE.Vector3(-19.8, 14.0, 3.6), new THREE.Vector3(-22.8, 13.35, 1.5));
          }
        },
        {
          speaker: '旁白',
          text: '【獲得新造型與 TVA 裝備】洛基換上了俐落的「TVA 顧問襯衫領帶造型」，並配備了「剪除棒（按 F）」與「TemPad 時間門（按 T）」！要立即出發追捕希爾維，還是先在 TVA 四層總部自由巡覽？',
          choices: [
            {
              label: '【立即出勤】立刻開啟時間門前往末日星球追捕變體（進入場景四）',
              onSelect: () => {
                departNow = true;
              }
            },
            {
              label: '【先巡覽 TVA 總部】搭中庭電梯／爬樓梯逛遍陽台、派房、辦公區、O.B. 工作坊與織布機走廊（隨時可出發）',
              onSelect: () => {
                departNow = false;
              }
            }
          ]
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        if (departNow) {
          this.loadScene(4, true);
        } else {
          this._enterTvaFreeRoam();
        }
      }
    );
  }

  _enterTvaFreeRoam() {
    this.subStage = 'tva_freeroam';
    const tdPos = new THREE.Vector3(0, 12.0, 10.6);
    if (!this.freeRoamTimedoor) {
      const td = createTvaTimedoorMesh();
      td.group.position.copy(tdPos);
      this.scene.add(td.group);
      this.transientTimedoors.push(td);
      this.freeRoamTimedoor = { mesh: td, pos: tdPos };
    }
    this._setWaypoint(tdPos);
    this.ui.setQuest(
      '自由巡覽 TVA 總部（或前往場景四）',
      '可搭中庭玻璃電梯或爬樓梯／螺旋梯造訪 3F 陽台、2F 派房與辦公區、1F 檔案走廊與接待大廳、B1 O.B. 工作坊與織布機走廊；準備好時走入 3F 中庭橘色時間門按 E 出勤！',
      1,
      2
    );
    this.ui.showToast('TVA 總部自由探索開啟！', '歡迎穿著顧問制服逛遍全四層！B1 北側長廊盡頭還可預覽「時間織布機」！', 'tva', 4400);
  }

  // =========================================================================
  // 場景四：顧問任務／末日躲藏（末日星球 Lamentis 隕石倒數追捕希爾維）
  // =========================================================================
  _setupScene4Apocalypse() {
    this.world = buildApocalypseWorld(this.scene);
    this.ui.setChapterBadge('第四章 · 場景四：末日星球追捕希爾維');
    this._initPlayer(this.world.landmarks.lokiSpawn, Math.PI, {
      outfit: 'consultant',
      inTva: false, // 離開 TVA 總部，魔法重新恢復！
      hasPruneStick: true,
      hasTemPad: true
    });

    this.apocalypseTimer = 115;
    this.apocalypseTotal = 115;
    this.meteorStrikeCd = 7.0;
    this.pendingMeteor = null;

    // 莫比烏斯與 TVA 獵人同行支援
    const mobius = createMobiusCharacter({ showNameplate: true });
    mobius.root.position.copy(this.world.landmarks.mobiusPos);
    mobius.root.rotation.y = Math.PI;

    const allyHunter = createTvaHunterCharacter('TVA 獵人隊');
    allyHunter.root.position.copy(this.world.landmarks.hunter1Pos);
    allyHunter.root.rotation.y = Math.PI;

    // 希爾維（金髮、綠黑戰裝、斷角頭環、附身能力！）
    const sylvie = createSylvieCharacter({ showNameplate: true });
    sylvie.root.position.copy(this.world.landmarks.sylvieIntroPos);
    sylvie.root.rotation.y = 0;

    // 預備用於終幕埋伏剪除的拉芙娜（初始隱藏）
    const ravonna = createRavonnaCharacter({ showNameplate: true });
    ravonna.root.visible = false;

    this.scene.add(mobius.root, allyHunter.root, sylvie.root, ravonna.root);
    this.npcs = { mobius, allyHunter, sylvie, ravonna };

    this.subStage = 'apoc_intro';
    this.player.setCutsceneCamera(new THREE.Vector3(5.6, 3.6, 22.8), new THREE.Vector3(0, 1.8, 13.8));

    this.ui.openDialogue(
      [
        {
          speaker: '莫比烏斯',
          text: '（抬頭望著即將墜毀的碎裂行星）「真有你的，洛基！『末日躲藏理論』竟然是對的——只要藏在註定毀滅的末日裡，怎麼鬧都不會產生時間分支！」'
        },
        {
          speaker: '希爾維',
          text: '（從燃燒的廢墟高處現身，左手騰起耀眼的翠綠附身靈光！）「竟然有人能找到我的藏身處？可惜 TVA 的走狗，我一個都不想見！」',
          onEnter: () => {
            sylvie.setEnchantAura(1.3);
            this.sound.playMindControl();
            // 附身演出：綠色靈光光束擊中附近獵人！
            spawnEnergyBeam(
              this.scene,
              this.beams,
              new THREE.Vector3(0, 1.5, 13.8),
              new THREE.Vector3(3.2, 1.5, 18.8),
              0x46ffaa,
              0.14,
              0.85
            );
            this.vfx.spawnShockwave(this.world.landmarks.hunter1Pos, 3.5, 0x46ffaa, 0.55);
          }
        },
        {
          speaker: 'TVA 獵人',
          text: '（雙眼泛起幽綠光澤，用希爾維的語調嘲諷開口）「別白費力氣了，另類的『我』！想抓我，先跟你的好夥伴們玩玩吧！」'
        },
        {
          speaker: '旁白',
          text: '希爾維縱身躍過滾燙的岩漿裂谷逃向中庭！快用「剪除棒（按 F）」將被附身的失控變體送進虛空，再站到裂谷邊緣的橘色時間錨點按「T」開啟 TemPad 時間門追捕她！',
          onEnter: () => {
            sylvie.setEnchantAura(0);
            sylvie.root.position.copy(this.world.landmarks.sylvieMidPos);
            allyHunter.root.visible = false;
            this._spawnApocalypseWave(0);
          }
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'apoc_zone0';
        this._setWaypoint(this.world.tempadAnchors[0].pos);
        this.ui.setQuest(
          '末日追捕 1/3：剪除失控變體並跨谷追擊',
          '按 F 用剪除棒打退失控變體（送進虛空），再到裂谷邊橘色錨點按 T 開時間門跨過裂谷！',
          0,
          3
        );
        this.ui.showToast('魔法已恢復！', '離開 TVA 後，1 分身、3 隱形、Q 念力全面恢復；按 F 剪除、按 T 開橘色時間門！', 'shard', 4200);
      }
    );
  }

  _spawnApocalypseWave(zoneId) {
    const specs =
      zoneId === 0
        ? [
            { pos: new THREE.Vector3(-2.6, 0, 14.5), label: '受控 TVA 獵人', isHunter: true },
            { pos: new THREE.Vector3(2.8, 0, 14.2), label: '失控末日變體', isHunter: false }
          ]
        : [
            { pos: new THREE.Vector3(-3.2, 0, -1.2), label: '受控 TVA 獵人', isHunter: true },
            { pos: new THREE.Vector3(3.4, 0, -2.6), label: '失控末日變體', isHunter: false }
          ];

    specs.forEach((sp, i) => {
      const rig = createPrunableVariantEnemy(sp.label, { variant: zoneId * 2 + i, isHunter: sp.isHunter });
      const unit = new PrunableVariantUnit(this.scene, rig, this.world, this.vfx, this.sound, {
        pos: sp.pos,
        hp: 65,
        isHunter: sp.isHunter
      });
      this.enemies.push(unit);
    });
  }

  _onTemPadTeleport(anchor) {
    this.stats.timedoorsUsed += 1;
    if (this.sceneIndex === 4) {
      if (anchor.id === 'zone0_fwd' && this.subStage === 'apoc_zone0') {
        this.subStage = 'apoc_zone1';
        this.npcs.sylvie.root.position.copy(this.world.landmarks.sylvieRidgePos);
        this._spawnApocalypseWave(1);
        this._setWaypoint(this.world.tempadAnchors[1].pos);
        this.ui.setQuest(
          '末日追捕 2/3：穿越崩塌中庭追上希爾維',
          '閃避天降隕石，按 F 剪除中庭敵人後，到北方橘色錨點按 T 開時間門登上山脊！',
          1,
          3
        );
      } else if (anchor.id === 'zone1_fwd' && this.subStage === 'apoc_zone1') {
        this.subStage = 'apoc_zone2_talk';
        this._triggerSylvieRidgeParley();
      }
    }
  }

  _triggerSylvieRidgeParley() {
    this.player.clearKeys();
    this._setWaypoint(null);
    this.player.facePoint(this.npcs.sylvie.root.position);
    this.player.setCutsceneCamera(new THREE.Vector3(4.8, 2.8, -14.5), new THREE.Vector3(0, 1.5, -18.5));

    this.ui.openDialogue(
      [
        {
          speaker: '希爾維',
          text: '（橫起短刃警惕凝視洛基）「你這個替 TVA 賣命的笨蛋！你知道 TVA 的所有獵人和分析師，其實全都是被他們從神聖時間線綁架、洗腦的變體嗎？！」'
        },
        {
          speaker: '洛基',
          text: '（神情一震）「什麼……莫比烏斯也是變體？！難怪他對水上摩托車如此念念不忘……等等，整顆行星馬上就要撞毀了！不管你是誰，先別打了，快一起逃出去！」'
        },
        {
          speaker: '希爾維',
          text: '（望向遮蔽天際的火紅隕石雨，咬牙點頭）「算你還有點腦袋！快衝到山脊盡頭的橘色時間錨點，按 T 開啟逃生時間門！」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'apoc_escape';
        this._setWaypoint(this.world.landmarks.extractionPos);
        this.ui.setQuest(
          '末日追捕 3/3：倒數結束前逃回時間門！',
          '火速衝向北方盡頭橘色逃生錨點，按 T（或 E）開啟逃生橘色時間門逃離末日！',
          2,
          3
        );
      }
    );
  }

  _onApocalypseExtraction() {
    if (this.sceneIndex !== 4 || this.subStage === 'apoc_done') return;
    this.subStage = 'apoc_done';
    this.player.clearKeys();
    this._setWaypoint(null);
    this.ui.showBossBar(false);

    // 逃出末日門後遭遇拉芙娜法官埋伏剪除 → 被送往虛空（完美銜接場景五！）
    const td = createTvaTimedoorMesh();
    td.group.position.set(0, 0, -22.2);
    this.scene.add(td.group);
    this.transientTimedoors.push(td);

    this.npcs.ravonna.root.visible = true;
    this.npcs.ravonna.root.position.set(0, 0, -20.0);
    faceTarget(this.npcs.ravonna.root, this.player.position);

    this.player.setCutsceneCamera(new THREE.Vector3(4.6, 2.7, -17.5), new THREE.Vector3(0, 1.5, -21.0));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '千鈞一髮之際，洛基與希爾維穿過燃燒的橘色時間門逃離了毀滅的末日星球——卻正好踏入拉芙娜法官設下的伏擊圈！'
        },
        {
          speaker: '拉芙娜法官',
          text: '（從背後舉起熾亮橘色剪除棒）「你已經知道太多 TVA 的秘密了，變體 L1130。再見了。」',
          onEnter: () => {
            this.sound.playPruneVoid();
            this.ui.triggerScreenFlash();
            this.vfx.spawnShockwave(this.player.position, 5.5, 0xff7b14, 0.65);
            this.vfx.spawnBurst(new THREE.Vector3(this.player.position.x, 1.4, this.player.position.z), 0xff9428, 34, 1.4);
          }
        },
        {
          speaker: '洛基',
          text: '（整個人化為漫天橘色時間火花消散）「希爾維……！！這……就是被剪除的感覺嗎……？」'
        },
        {
          speaker: '旁白',
          text: '被剪除的人並不會死——他們會墜落至所有時間的終點垃圾場：「虛空（The Void）」。而當洛基再次睜眼，四雙極其熟悉的眼睛正盯著他……'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.sound.playQuestComplete();
        this.loadScene(5, true);
      }
    );
  }

  // =========================================================================
  // 場景五：虛空與變體們（加戲定案：六大變體全有專屬互動／解謎／小遊戲／Boss 戰／犧牲演出！）
  // =========================================================================
  _setupScene5Void() {
    this.world = buildVoidWorld(this.scene);
    this.ui.setChapterBadge('第四章 · 場景五：虛空與變體們');
    this._initPlayer(this.world.landmarks.lokiSpawn, Math.PI, {
      outfit: 'consultant',
      inTva: false,
      hasPruneStick: true,
      hasTemPad: true
    });

    this.voidProgress = {
      classicDone: false,
      kidKeyDone: false,
      gatorDone: false,
      boastfulDone: false,
      presidentStarted: false,
      presidentDefeated: false,
      sylvieGateOpen: false,
      climaxStarted: false
    };

    // 六大核心變體 NPC＋閘門守衛全數登場！
    const classic = createClassicLokiCharacter({ showNameplate: true });
    classic.root.position.copy(this.world.landmarks.classicPos);
    faceTarget(classic.root, this.world.landmarks.lokiSpawn);

    const kid = createKidLokiCharacter({ showNameplate: true });
    kid.root.position.copy(this.world.landmarks.kidPos);
    faceTarget(kid.root, this.world.landmarks.lokiSpawn);

    const gator = createAlligatorLokiCharacter({ showNameplate: true });
    this.gatorPos.copy(this.world.landmarks.gatorStartPos);
    this.gatorYaw = 0;
    this.gatorBusy = false;
    gator.root.position.copy(this.gatorPos);

    const boastful = createBoastfulLokiCharacter({ showNameplate: true });
    boastful.root.position.copy(this.world.landmarks.boastfulPos);
    faceTarget(boastful.root, this.world.landmarks.lokiSpawn);

    const sylvie = createSylvieCharacter({ showNameplate: true });
    sylvie.root.position.copy(this.world.landmarks.sylviePos);
    faceTarget(sylvie.root, this.world.landmarks.lokiSpawn);

    const gateGuard = createTvaHunterCharacter('TVA 閘門守衛');
    gateGuard.root.position.copy(this.world.landmarks.gateGuardPos);
    gateGuard.root.rotation.y = 0;

    // 總統洛基（軍閥 Boss，完成據點四項變體任務後帶小弟登場圍毆！）
    const presidentRig = createPresidentLokiCharacter({ showNameplate: true });
    presidentRig.root.visible = false;
    this.scene.add(presidentRig.root);

    this.presidentBoss = new PresidentLokiBoss(this.scene, presidentRig, this.world, this.vfx, this.sound, this.ui, {
      startPos: this.world.landmarks.warlordArenaPos,
      onHandBite: () => this._triggerAlligatorHandBite(),
      onDefeated: () => this._onPresidentDefeated()
    });

    this.aliothHazard = new AliothStormHazard(this.world, this.vfx, this.sound, this.ui);

    this.scene.add(classic.root, kid.root, gator.root, boastful.root, sylvie.root, gateGuard.root);
    this.npcs = { classic, kid, gator, boastful, sylvie, gateGuard, presidentRig };

    this.subStage = 'void_intro';
    this.player.setCutsceneCamera(new THREE.Vector3(6.8, 3.8, 21.5), new THREE.Vector3(-0.5, 1.5, 12.2));

    this.ui.openDialogue(
      [
        {
          speaker: '經典老年洛基',
          text: '（身著 1962 經典黃綠戰衣與大彎角微笑伸手）「醒來了？歡迎來到虛空——如果你不想被頭頂那團紫色風暴巨獸『阿里奧斯』吃掉，最好跟緊我們這群……你自己的變體。」'
        },
        {
          speaker: '小孩洛基',
          text: '（冷靜抱胸，頭戴迷你金角王冠）「我是虛空的王。提醒你，阿里奧斯巡邏橫掃時記得躲進『綠圈混凝土掩體亭』！此外，鱷魚洛基看起來很喜歡你，牠會跟著你。」'
        },
        {
          speaker: '鱷魚洛基',
          text: '（開心地張嘴喀嚓咬了兩下空氣，搖著尾巴湊到洛基腳邊！）「嘎啊——！🐊」',
          onEnter: () => {
            gator.triggerChomp();
            this.sound.playChomp();
          }
        },
        {
          speaker: '經典老年洛基',
          text: '「趁阿里奧斯還在遠方，先跟每位變體談談並完成據點準備：找我學習『大範圍幻象』、讓『小孩洛基』鑽低矮通道取鑰匙、派『鱷魚洛基』咬斷東側排水道電纜、並拆穿『吹牛洛基』的謊言！」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'void_explore';
        this._refreshVoidQuestUI();
      }
    );
  }

  _refreshVoidQuestUI() {
    const p = this.voidProgress;
    const prepCount = [p.classicDone, p.kidKeyDone, p.gatorDone, p.boastfulDone].filter(Boolean).length;

    if (!p.presidentStarted) {
      const missing = [];
      if (!p.classicDone) missing.push('經典老年洛基(學大幻象)');
      if (!p.kidKeyDone) missing.push('小孩洛基(鑽通道取鑰匙)');
      if (!p.gatorDone) missing.push('東側排水道(派鱷魚咬斷電纜)');
      if (!p.boastfulDone) missing.push('吹牛洛基(說謊對決)');

      if (prepCount < 4) {
        this.ui.setQuest(
          `虛空據點集結（${prepCount} / 4）`,
          `尚未完成：${missing.join('、')}。阿里奧斯逼近時躲入綠圈掩體！`,
          prepCount,
          6
        );
        // 導引下一個未完成目標
        if (!p.classicDone) this._setWaypoint(this.world.landmarks.classicPos);
        else if (!p.kidKeyDone) this._setWaypoint(this.world.landmarks.kidPos);
        else if (!p.gatorDone) this._setWaypoint(this.world.landmarks.waterwayPos);
        else if (!p.boastfulDone) this._setWaypoint(this.world.landmarks.boastfulPos);
      } else {
        // 四項據點事件全數完成 → 觸發總統洛基軍閥圍毆 Boss 戰！
        this._startPresidentAmbush();
      }
    } else if (!p.presidentDefeated) {
      this._setWaypoint(null);
      this.ui.setQuest(
        '虛空軍閥 Boss：總統洛基！',
        '靠近按 E「嘴砲挑撥」讓手下內鬨背叛他，並以 F 剪除棒與 1 大範圍幻象壓制軍閥！',
        4,
        6
      );
    } else if (!p.sylvieGateOpen) {
      this._setWaypoint(this.world.landmarks.sylviePos);
      this.ui.setQuest(
        '與希爾維合作：附身守衛開門',
        '前往北方封鎖閘門前按 E 與希爾維對話，聯手附身玻璃亭守衛開啟通往阿里奧斯山脊的大門！',
        4,
        6
      );
    } else if (!p.climaxStarted) {
      this._setWaypoint(this.world.landmarks.aliothRidgePos);
      this.ui.setQuest(
        '虛空終戰：面對吞噬獸阿里奧斯',
        '穿過開啟的北方閘門登上阿里奧斯山脊，按 E 與經典老年洛基、希爾維展開終極計畫！',
        5,
        6
      );
    }
  }

  // ----- 變體事件 1：經典老年洛基（導師對話＋傳授大範圍幻象！） -----
  _interactClassicLoki() {
    if (this.voidProgress.classicDone) {
      this.ui.openDialogue([
        {
          speaker: '經典老年洛基',
          text: '「別忘了按 1 施展『大範圍幻象』——我們洛基的力量，遠比刀劍與匕首深不可測。」'
        }
      ]);
      return;
    }

    this.player.clearKeys();
    this.player.facePoint(this.npcs.classic.root.position);
    this.ui.openDialogue(
      [
        {
          speaker: '經典老年洛基',
          text: '（捋起黃色披風眼神深邃）「你知道我為什麼活到這把年紀嗎？當年薩諾斯降臨時，我造出了一具連瘋狂泰坦都信以為真的完美幻象，真身變成一塊殘骸漂在太空活了下來。」'
        },
        {
          speaker: '洛基',
          text: '「你竟然單憑幻術騙過了薩諾斯……我們真的能做到那種境界？」'
        },
        {
          speaker: '經典老年洛基',
          text: '（雙手泛起濃烈金翠光芒傳授法門）「刀刃只是束縛！放下執念，讓你的想像力填滿整個天空——來，感受『大範圍幻象』的力量吧！」',
          onEnter: () => {
            this.npcs.classic.setCastingGlow(1.2);
            this.sound.playChaosStorm();
            this.vfx.spawnShockwave(this.player.position, 8.5, 0x46f0a4, 0.65);
            this.vfx.spawnShockwave(this.player.position, 5.5, 0xffe46b, 0.5);
          }
        },
        {
          speaker: '旁白',
          text: '【技能升級解鎖】按「1」升級為「大範圍幻象」！施放時展開震撼全場的黃金阿斯嘉光波，令周圍敵人陷入幻覺眩暈！'
        }
      ],
      () => {
        this.npcs.classic.setCastingGlow(0);
        this.voidProgress.classicDone = true;
        this.player.grandIllusionUnlocked = true;
        this.ui.setChapter4HudMode({
          inTva: false,
          hasTemPad: true,
          hasPruneStick: true,
          grandIllusion: true,
          controllingKid: false
        });
        this.sound.playQuestComplete();
        this._refreshVoidQuestUI();
      }
    );
  }

  // ----- 變體事件 2：小孩洛基（短暫切換直接操控小孩洛基鑽低矮通道拿鑰匙！） -----
  _interactKidLoki() {
    if (this.voidProgress.kidKeyDone) {
      this.ui.openDialogue([
        {
          speaker: '小孩洛基',
          text: '「虛空金鑰已經交給你了。別辜負虛空之王的信任，高個子。」'
        }
      ]);
      return;
    }

    this.player.clearKeys();
    this.ui.openDialogue(
      [
        {
          speaker: '小孩洛基',
          text: '（平靜指向西側低矮坍塌混凝土通道）「通往北區倉庫的『虛空金鑰』掉在那道坍塌管道最裡面了。你長得太高大根本鑽不進去——換我來吧。」'
        },
        {
          speaker: '洛基',
          text: '「你就是那位『殺死自己世界索爾』的虛空之王？好吧，靠你了，小陛下！」'
        },
        {
          speaker: '旁白',
          text: '【切換操控：小孩洛基】現在你直接操控 1:5 正常兒童比例的小孩洛基！沿著西側低矮坍塌通道往左深處移動，按 E 拾取發光的「虛空金鑰」即可自動帶回！'
        }
      ],
      () => {
        this.player.enterKidLokiControl(this.npcs.kid, this.world.landmarks.tunnelEntryPos);
        this.ui.setChapter4HudMode({
          inTva: false,
          hasTemPad: true,
          hasPruneStick: true,
          grandIllusion: this.player.grandIllusionUnlocked,
          controllingKid: true
        });
        this._setWaypoint(this.world.landmarks.voidKeyPos);
        this.ui.setQuest(
          '操控中：小孩洛基（鑽通道解謎）',
          '操控小孩洛基往西側低矮坍塌管道深處前進，靠近發光「虛空金鑰」按 E 拾取！',
          1,
          6
        );
        this.ui.showToast('已切換操控：小孩洛基', '沿著西側低矮隧道往左鑽入，取得發光的虛空金鑰！', 'shard', 3600);
      }
    );
  }

  _pickupVoidKeyAsKid() {
    this.sound.playShardCollect();
    this.world.setVoidKeyVisible(false);
    this.vfx.spawnBurst(this.world.landmarks.voidKeyPos, 0xffe46b, 24, 1.2);
    this.voidProgress.kidKeyDone = true;

    this.player.exitKidLokiControl(this.world.landmarks.kidPos);
    this.ui.setChapter4HudMode({
      inTva: false,
      hasTemPad: true,
      hasPruneStick: true,
      grandIllusion: this.player.grandIllusionUnlocked,
      controllingKid: false
    });

    this.ui.openDialogue(
      [
        {
          speaker: '小孩洛基',
          text: '（俐落地把閃閃發光的虛空金鑰拋給成人洛基）「搞定。記住，在虛空裡活下來靠的是腦袋，不是蠻力。」'
        }
      ],
      () => {
        this.sound.playQuestComplete();
        this._refreshVoidQuestUI();
      }
    );
  }

  // ----- 變體事件 3：鱷魚洛基（鑽排水道咬斷機關！） -----
  _interactWaterwayGrate() {
    if (this.voidProgress.gatorDone) return;
    this.player.clearKeys();
    this.gatorBusy = true;

    // 鱷魚洛基一躍衝進排水道大口咬斷橘色電源電纜！
    this.gatorPos.set(14.1, 0, 8.5);
    this.npcs.gator.root.position.copy(this.gatorPos);
    this.npcs.gator.root.rotation.y = Math.PI * 0.5;
    this.npcs.gator.triggerChomp();
    this.sound.playChomp();
    this.world.setWaterwayBroken();
    this.vfx.spawnBurst(new THREE.Vector3(14.6, 0.9, 8.5), 0xffa638, 26, 1.3);
    this.vfx.spawnFloatingText(this.world.landmarks.waterwayPos, '鱷魚洛基咬斷機關！🐊⚡', '#62ffb8');

    this.player.setCutsceneCamera(new THREE.Vector3(11.4, 2.2, 11.4), new THREE.Vector3(14.4, 0.7, 8.5));

    this.ui.openDialogue(
      [
        {
          speaker: '鱷魚洛基',
          text: '（敏捷地滑進排水管道，狠狠一口咬斷滋滋作響的橘色高壓電纜！）「咔嚓——嘎啊！！🐊」'
        },
        {
          speaker: '洛基',
          text: '（驚訝又佩服地鼓掌）「好樣的，小傢伙！整座廢墟外圍的攔截電網全被你咬斷了——我真慶幸你是站我這邊的！」'
        }
      ],
      () => {
        this.gatorBusy = false;
        this.player.clearCutsceneCamera();
        this.voidProgress.gatorDone = true;
        this.sound.playQuestComplete();
        this._refreshVoidQuestUI();
      }
    );
  }

  // ----- 變體事件 4：吹牛洛基（說謊對決小遊戲：選證據逐句拆穿！） -----
  _interactBoastfulLoki() {
    if (this.voidProgress.boastfulDone) {
      this.ui.openDialogue([
        {
          speaker: '吹牛洛基',
          text: '（垂頭喪氣抱著假金錘）「別再揭我短了……總統洛基真的隨時會帶人殺過來！」'
        }
      ]);
      return;
    }

    this.player.clearKeys();
    this.player.facePoint(this.npcs.boastful.root.position);
    let mistakes = 0;

    // 三輪說謊對決小遊戲：選錯立刻重試，選中確鑿證據逐句拆穿吹牛洛基！
    const runRound = (step) => {
      if (step === 1) {
        let passed = false;
        this.ui.openDialogue(
          [
            {
              speaker: '吹牛洛基',
              text: '【說謊對決 1/3】（高舉大金錘得意洋洋）「聽好了菜鳥！在我原本的世界，我靠這把雷神神錘，一個人就把鋼鐵人跟美國隊長打得跪地求饒！」',
              choices: [
                {
                  label: '【證據拆穿】「你這把錘子連烏魯神紋都沒有，柄上還刻著廢鐵焊接痕——根本是虛空撿的假貨！」',
                  onSelect: () => {
                    passed = true;
                    this.sound.playStamp();
                    this.vfx.spawnFloatingText(this.npcs.boastful.root.position, '拆穿成功 1/3！', '#62ffb8');
                  },
                  nextNodes: [
                    { speaker: '吹牛洛基', text: '（額頭冒汗急忙遮住錘頭）「哼……這叫戰術偽裝！算你眼尖，那接下來這件你絕對沒話說！」' }
                  ]
                },
                {
                  label: '【隨口反駁】「美國隊長才不用盾牌，你一定在編故事！」',
                  onSelect: () => {
                    mistakes += 1;
                    this.sound.playMagicFizzle();
                  },
                  nextNodes: [
                    { speaker: '吹牛洛基', text: '「哈哈你連盾牌都忘啦？別瞎猜，盯緊我手上那把錘子的破綻！」' }
                  ]
                }
              ]
            }
          ],
          () => runRound(passed ? 2 : 1)
        );
      } else if (step === 2) {
        let passed = false;
        this.ui.openDialogue(
          [
            {
              speaker: '吹牛洛基',
              text: '【說謊對決 2/3】（挺胸吹噓）「更厲害的是，我被抓進 TVA 總部時，直接抓起六顆無限寶石轟飛了審判官才瀟灑來到虛空的！」',
              choices: [
                {
                  label: '【證據拆穿】「天大的謊言！無限寶石在 TVA 總部裡完全沒有魔力，職員甚至拿來當紙鎮壓公文！」',
                  onSelect: () => {
                    passed = true;
                    this.sound.playStamp();
                    this.vfx.spawnFloatingText(this.npcs.boastful.root.position, '拆穿成功 2/3！', '#62ffb8');
                  },
                  nextNodes: [
                    { speaker: '吹牛洛基', text: '（語塞結巴）「呃……喔對……原來你也被抓進去過……好吧那是我聽說的！」' }
                  ]
                },
                {
                  label: '【隨口反駁】「宇宙裡根本只有三顆無限寶石！」',
                  onSelect: () => {
                    mistakes += 1;
                    this.sound.playMagicFizzle();
                  },
                  nextNodes: [
                    { speaker: '吹牛洛基', text: '「喂喂連寶石有六顆都不知道？想想你在 TVA 證物桌上親眼看到的真相！」' }
                  ]
                }
              ]
            }
          ],
          () => runRound(passed ? 3 : 2)
        );
      } else if (step === 3) {
        let passed = false;
        this.ui.openDialogue(
          [
            {
              speaker: '吹牛洛基',
              text: '【說謊對決 3/3】（眼神閃爍大聲辯解）「不管怎樣，我對虛空據點絕對忠心！我絕不可能背叛大家去聯絡什麼『總統洛基』！」',
              choices: [
                {
                  label: '【證據拆穿】「你靴口沾著『VOTE LOKI』徽章的金粉，口袋裡還露出一枚總統洛基的競選傳單！」',
                  onSelect: () => {
                    passed = true;
                    this.sound.playQuestComplete();
                    this.vfx.spawnShockwave(this.npcs.boastful.root.position, 4.2, 0xffe46b, 0.5);
                    this.vfx.spawnFloatingText(this.npcs.boastful.root.position, '全數拆穿！謊言破產！', '#ffe46b');
                  },
                  nextNodes: [
                    {
                      speaker: '吹牛洛基',
                      text: '（抱頭哀嚎全盤托出）「別打了別打了！我承認！我把據點座標賣給總統洛基換取副統領之位……糟了，他們的大軍應該已經到了！」'
                    },
                    {
                      speaker: '洛基',
                      text: '（冷笑搖頭）「把信任交給另一個穿西裝的洛基？你真是所有變體裡最天真的一個。」'
                    }
                  ]
                },
                {
                  label: '【隨口反駁】「因為你聲音太大，所以一定在說謊！」',
                  onSelect: () => {
                    mistakes += 1;
                    this.sound.playMagicFizzle();
                  },
                  nextNodes: [
                    { speaker: '吹牛洛基', text: '「大聲就是氣勢！拿不出確鑿證據就別想指控我！」' }
                  ]
                }
              ]
            }
          ],
          () => {
            if (!passed) {
              runRound(3);
            } else {
              this.voidProgress.boastfulDone = true;
              this.stats.boastfulResult =
                mistakes === 0 ? '零失誤完美三連拆穿' : `成功拆穿吹牛洛基（失誤 ${mistakes} 次）`;
              this._refreshVoidQuestUI();
            }
          }
        );
      }
    };

    runRound(1);
  }

  // ----- 變體事件 5：總統洛基軍閥 Boss 戰（對話挑撥＋內鬨互毆＋鱷魚咬手！） -----
  _startPresidentAmbush() {
    this.voidProgress.presidentStarted = true;
    this.subStage = 'president_boss';
    this.player.clearKeys();
    this._setWaypoint(null);

    // 總統洛基帶 4 名變體手下在中央廣場圍毆登場！
    const arena = this.world.landmarks.warlordArenaPos;
    this.player.position.set(arena.x, 0, arena.z + 6.5);
    this.player.yaw = Math.PI;
    this.loki.root.position.copy(this.player.position);
    this.loki.root.rotation.y = Math.PI;

    this.presidentBoss.startFight(new THREE.Vector3(arena.x, 0, arena.z - 2.2));
    this.enemies = [];
    const goonOffsets = [
      [-4.2, -0.5, '變體手下甲'],
      [4.2, -0.5, '變體手下乙'],
      [-3.0, 2.2, '變體手下丙'],
      [3.0, 2.2, '變體手下丁']
    ];
    goonOffsets.forEach(([ox, oz, label], idx) => {
      const rig = createPrunableVariantEnemy(label, { variant: idx, isHunter: false });
      const u = new PrunableVariantUnit(this.scene, rig, this.world, this.vfx, this.sound, {
        pos: new THREE.Vector3(arena.x + ox, 0, arena.z + oz),
        hp: 72,
        isHunter: false
      });
      this.enemies.push(u);
    });

    this.player.setCutsceneCamera(new THREE.Vector3(6.8, 3.6, arena.z + 10.5), new THREE.Vector3(arena.x, 1.5, arena.z - 1.2));

    this.ui.openDialogue(
      [
        {
          speaker: '總統洛基',
          text: '（整了整深綠西裝與胸前亮黃色「VOTE LOKI」徽章，笑得趾高氣揚）「各位變體選民，大家好！感謝吹牛洛基帶路，從今天起這座虛空據點歸我統治——小弟們，給我上！」'
        },
        {
          speaker: '洛基',
          text: '（望著四周虎視眈眈的變體小弟，眼珠一轉立刻展開詭計之神的挑撥離間！）',
          choices: [
            {
              label: '【挑撥離間】「等等！你們這群笨蛋知不知道，總統洛基早就偷偷向 TVA 提議出賣你們全部人來換自己的王位？！」',
              onSelect: () => {
                // 立刻讓 2 名小弟起疑內鬨轉頭互打與圍毆總統洛基！
                this.presidentBoss.mutinyTriggered = true;
                this.enemies[0].setProvokedMutiny();
                this.enemies[1].setProvokedMutiny();
              },
              nextNodes: [
                {
                  speaker: '變體手下',
                  text: '（瞬間拔刀怒指總統洛基）「什麼？！我就知道穿西裝的洛基最愛背刺！先搶了他的皇冠再說！」'
                },
                {
                  speaker: '總統洛基',
                  text: '（氣急敗壞大喊）「住手！別聽他挑撥！你們這群叛徒——全部一起打吧！」'
                }
              ]
            },
            {
              label: '【挑起貪念】「你們每個人都是洛基，憑什麼讓穿西裝的當老大？誰先放倒他，虛空王位就是誰的！」',
              onSelect: () => {
                this.presidentBoss.mutinyTriggered = true;
                this.enemies[0].setProvokedMutiny();
                this.enemies[2].setProvokedMutiny();
              },
              nextNodes: [
                {
                  speaker: '變體手下',
                  text: '（眼睛一亮彼此怒視）「說得太有道理了！我才是最正統的洛基！滾開，王位是我的！」'
                },
                {
                  speaker: '總統洛基',
                  text: '「喂！！你們打錯人了！別搶我的徽章！！」'
                }
              ]
            }
          ]
        },
        {
          speaker: '旁白',
          text: '【虛空軍閥混戰開始】半數手下已經陷入內鬨互毆並背叛總統洛基！戰鬥中可隨時靠近剩餘敵人按 E 繼續「嘴砲挑撥」，或以「剪除棒（F）」將失控小弟送進虛空、按「1」施放「大範圍幻象」重創軍閥！'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this._refreshVoidQuestUI();
      }
    );
  }

  _triggerAlligatorHandBite() {
    this.gatorBusy = true;
    const bp = this.presidentBoss.pos;
    this.gatorPos.set(bp.x + 0.65, 0.55, bp.z + 0.65);
    this.npcs.gator.root.position.copy(this.gatorPos);
    faceTarget(this.npcs.gator.root, bp);
    this.npcs.gator.triggerChomp();
    this.sound.playChomp();
    this.vfx.spawnBurst(new THREE.Vector3(bp.x, 1.2, bp.z), 0xff4242, 22, 1.2);
    this.vfx.spawnFloatingText(bp, '🐊 鱷魚洛基咬住總統的手！！', '#ff7058');

    // 全部剩餘小弟趁亂徹底背叛總統洛基！
    this.enemies.forEach((u) => {
      if (!u.dead && !u.pruning) u.setProvokedMutiny();
    });

    this.ui.openDialogue(
      [
        {
          speaker: '鱷魚洛基',
          text: '（從側面猛然凌空一躍，死死咬住總統洛基舉起發號施令的右手！）「嘎嗷——咔嚓！！🐊」'
        },
        {
          speaker: '總統洛基',
          text: '（痛得抱著右手原地狂跳尖叫）「啊啊啊！！我的手！！這隻臭鱷魚咬我的手！！你們還在愣什麼快救我啊！！」'
        },
        {
          speaker: '變體手下',
          text: '（集體冷笑轉頭圍攻他）「連隻鱷魚都打不過還想當總統？兄弟們，換我們上台啦！」'
        }
      ],
      () => {
        this.gatorPos.y = 0;
        this.gatorBusy = false;
      }
    );
  }

  _onPresidentDefeated() {
    this.voidProgress.presidentDefeated = true;
    // 將場上剩餘混戰手下全數橘光剪除送走或驅散
    this.enemies.forEach((e) => {
      if (!e.dead && !e.pruning) e.startPruneToVoid();
    });

    this.player.clearKeys();
    this.player.setCutsceneCamera(
      new THREE.Vector3(this.presidentBoss.pos.x + 4.5, 2.5, this.presidentBoss.pos.z + 4.5),
      new THREE.Vector3(this.presidentBoss.pos.x, 1.3, this.presidentBoss.pos.z)
    );

    this.ui.openDialogue(
      [
        {
          speaker: '總統洛基',
          text: '（捂著被咬紅的右手，皇冠歪斜狼狽後退）「背叛……竟然又被自己人背叛！你們給我等著，下一屆選舉我還會回來的——！」',
          onEnter: () => {
            this.npcs.presidentRig.root.visible = false;
            this.vfx.spawnBurst(this.presidentBoss.pos, 0xffe46b, 20);
          }
        },
        {
          speaker: '洛基',
          text: '（收起剪除棒拍拍西裝灰塵，低頭摸摸鱷魚洛基的小金角）「這才是真正的洛基風格。好了，現在立刻去北方封鎖閘門找希爾維會合！」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.sound.playQuestComplete();
        this._refreshVoidQuestUI();
      }
    );
  }

  // ----- 變體事件 6：希爾維主線夥伴對話＋附身守衛開門合作解謎！ -----
  _interactSylvieInVoid() {
    if (!this.voidProgress.presidentDefeated) {
      this.ui.openDialogue([
        {
          speaker: '希爾維',
          text: '「洛基，你還活著！不過這道封鎖閘門後面就是阿里奧斯的領地——先處理完據點裡的變體們與總統軍閥，再回來跟我合作破開這道閘門！」'
        }
      ]);
      return;
    }

    if (this.voidProgress.sylvieGateOpen) {
      this.ui.openDialogue([
        {
          speaker: '希爾維',
          text: '「閘門已經打開了！快往北登上阿里奧斯山脊，經典老年洛基也在那裡等我們！」'
        }
      ]);
      return;
    }

    this.player.clearKeys();
    this.player.facePoint(this.npcs.sylvie.root.position);
    this.player.setCutsceneCamera(new THREE.Vector3(6.2, 3.0, -7.2), new THREE.Vector3(2.4, 1.8, -12.6));

    this.ui.openDialogue(
      [
        {
          speaker: '希爾維',
          text: '（看到洛基安然無恙，眼中閃過一絲久違的溫暖）「我就知道你沒那麼容易消失。看右邊玻璃控制亭裡那名被困在虛空的 TVA 閘門守衛——開關就在他手裡，他絕不會乖乖幫我們開門。」'
        },
        {
          speaker: '洛基',
          text: '「所以需要我分散他的注意力，好讓你施展『附身能力』控制他打開閘門，對吧？」',
          choices: [
            {
              label: '【展開配合】施放金色幻象光影吸引玻璃亭守衛目光，讓希爾維趁機附身開門！',
              onSelect: () => {
                this.sound.playIllusion();
                this.vfx.spawnShockwave(this.world.landmarks.gateGuardPos, 4.2, 0xffe46b, 0.55);
              },
              nextNodes: [
                {
                  speaker: '希爾維',
                  text: '（箭步貼近強化玻璃壁，掌心迸發耀眼翡翠附身光束直穿守衛心智！）「就是現在——把通往時間盡頭的閘門打開！」',
                  onEnter: () => {
                    this.npcs.sylvie.setEnchantAura(1.4);
                    this.sound.playMindControl();
                    spawnEnergyBeam(
                      this.scene,
                      this.beams,
                      new THREE.Vector3(2.4, 1.5, -9.8),
                      new THREE.Vector3(4.8, 1.6, -12.7),
                      0x46ffaa,
                      0.14,
                      1.1
                    );
                    this.vfx.spawnBurst(new THREE.Vector3(4.8, 1.6, -12.7), 0x46ffaa, 24);
                  }
                },
                {
                  speaker: 'TVA 獵人',
                  text: '（面罩泛起幽綠光芒，木然按下控制台開關——轟隆一聲，橘光能量封鎖閘門徹底敞開！）「遵命……封鎖解除……」',
                  onEnter: () => {
                    this.npcs.sylvie.setEnchantAura(0);
                    this.world.openBunkerGate();
                    this.sound.playPortalOpen();
                    this.vfx.spawnShockwave(this.world.landmarks.bunkerGatePos, 6.0, 0x46f0a4, 0.65);
                  }
                }
              ]
            }
          ]
        },
        {
          speaker: '希爾維',
          text: '「完美配合！經典老年洛基說要幫我們引開阿里奧斯——快穿過閘門登上北方山脊！」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.voidProgress.sylvieGateOpen = true;
        // 將希爾維與經典老年洛基移至北方阿里奧斯山脊準備終戰！
        this.npcs.sylvie.root.position.set(2.2, 0, -21.0);
        this.npcs.sylvie.root.rotation.y = Math.PI;
        this.npcs.classic.root.position.set(-4.5, 0, -22.2);
        this.npcs.classic.root.rotation.y = Math.PI;
        this._refreshVoidQuestUI();
      }
    );
  }

  // ----- 虛空終幕：經典老年洛基造整座阿斯嘉幻象犧牲演出 ＋ 雙人附身阿里奧斯！ -----
  _startAliothClimax() {
    if (this.voidProgress.climaxStarted) return;
    this.voidProgress.climaxStarted = true;
    this.aliothHazard.enabled = false;
    this.player.clearKeys();
    this._setWaypoint(null);

    this.player.position.set(-0.6, 0, -20.8);
    this.player.yaw = Math.PI;
    this.loki.root.position.copy(this.player.position);
    this.loki.root.rotation.y = Math.PI;

    this.player.setCutsceneCamera(new THREE.Vector3(8.5, 4.8, -14.2), new THREE.Vector3(-4.5, 6.2, -30.0));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '吞噬獸阿里奧斯的紫黑風暴遮蔽了整片北境天空，排山倒海的雷電怒吼令人幾乎無法靠近！'
        },
        {
          speaker: '希爾維',
          text: '「牠太龐大了！我們根本撐不到附身牠的那一刻，牠會瞬間把我們吞噬！」'
        },
        {
          speaker: '經典老年洛基',
          text: '（緩緩踏前一步，張開雙臂望著翻湧的紫色巨雲，露出釋懷而豪邁的大笑）「那……就讓我給牠一場最盛大、最無法抗拒的幻象吧！年輕的自己，好好看著——」',
          onEnter: () => {
            this.npcs.classic.setCastingGlow(1.6);
            this.npcs.classic.leftArm.rotation.x = -2.4;
            this.npcs.classic.rightArm.rotation.x = -2.4;
            this.sound.playChaosStorm();
          }
        },
        {
          speaker: '經典老年洛基',
          text: '「——光榮的使命！！（GLORIOUS PURPOSE!!）」',
          onEnter: () => {
            // 造出整座璀璨黃金阿斯嘉幻象城，成功引開阿里奧斯！
            this.world.summonAsgardMirage();
            this.world.setAliothDistracted(true);
            this.sound.playBifrostBeam();
            this.ui.triggerScreenFlash();
            this.vfx.spawnShockwave(new THREE.Vector3(-18, 0, -28), 18, 0xffe46b, 0.95);
            this.vfx.spawnShockwave(this.npcs.classic.root.position, 10, 0x46f0a4, 0.78);
            this.player.setCutsceneCamera(new THREE.Vector3(6.0, 7.5, -12.0), new THREE.Vector3(-15.5, 8.5, -28.0));
          }
        },
        {
          speaker: '旁白',
          text: '金碧輝煌的整座阿斯嘉幻象尖塔在荒原拔地而起！阿里奧斯發出震天怒吼，果然轉向撲向那座散發萬丈神光的金色城池！'
        },
        {
          speaker: '經典老年洛基',
          text: '（在漫天紫雲吞沒他的最後一刻，依舊笑得驕傲而無憾，化作無數金綠星光消散，只留下一頂孤獨的大彎角頭盔……）「快動手吧……孩子們……」',
          onEnter: () => {
            this.sound.playAliothRoar();
            this.vfx.spawnBurst(
              new THREE.Vector3(this.npcs.classic.root.position.x, 1.6, this.npcs.classic.root.position.z),
              0xffe46b,
              36,
              1.6
            );
            this.npcs.classic.root.visible = false;
          }
        },
        {
          speaker: '洛基',
          text: '（緊握希爾維的手，雙眼綻放前所未有的翡翠神光）「我們絕不能辜負他的犧牲！希爾維，跟我一起——附身阿里奧斯！」',
          onEnter: () => {
            this.npcs.sylvie.setEnchantAura(1.6);
            this.sound.playMindControl();
            this.sound.playPortalOpen();
            spawnEnergyBeam(
              this.scene,
              this.beams,
              new THREE.Vector3(-0.6, 1.5, -20.8),
              new THREE.Vector3(-12, 10, -32),
              0x46ffaa,
              0.24,
              2.2
            );
            spawnEnergyBeam(
              this.scene,
              this.beams,
              new THREE.Vector3(2.2, 1.5, -21.0),
              new THREE.Vector3(-12, 10, -32),
              0x72ffc8,
              0.24,
              2.2
            );
            this.vfx.spawnShockwave(new THREE.Vector3(0.8, 0, -21.0), 12, 0x46ffaa, 0.85);
            this.player.setCutsceneCamera(new THREE.Vector3(0.8, 3.2, -14.8), new THREE.Vector3(-4, 7.5, -32));
          }
        },
        {
          speaker: '旁白',
          text: '雙人匯聚的翠綠靈光溫柔卻堅定地撫平了狂暴的阿里奧斯——紫霧向兩側轟然分開，雲層背後赫然顯現一座懸浮於無盡星海中的哥德城堡：「時間盡頭城堡」！'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.sound.playQuestComplete();
        this.loadScene(6, true);
      }
    );
  }

  // =========================================================================
  // 場景六：時間盡頭城堡（哥德城堡＋星空＋神聖時間線光環＋遺留之人＋無限分岔視覺）
  // =========================================================================
  _setupScene6Citadel() {
    this.world = buildCitadelWorld(this.scene);
    this.ui.setChapterBadge('第四章 · 終幕：時間盡頭城堡');
    this._initPlayer(this.world.landmarks.lokiSpawn, Math.PI, {
      outfit: 'consultant',
      inTva: false,
      hasPruneStick: true,
      hasTemPad: true
    });

    const sylvie = createSylvieCharacter({ showNameplate: true });
    sylvie.root.position.copy(this.world.landmarks.sylvieSpawn);
    sylvie.root.rotation.y = Math.PI;

    const hwr = createHeWhoRemainsCharacter({ showNameplate: true });
    hwr.root.position.copy(this.world.landmarks.hwrSeatPos);
    hwr.root.rotation.y = 0;
    hwr.setSitting(true);

    this.scene.add(sylvie.root, hwr.root);
    this.npcs = { sylvie, hwr };

    this.subStage = 'citadel_walk';
    this._setWaypoint(new THREE.Vector3(0, 0, -5.2));
    this.ui.setQuest(
      '時間盡頭城堡：面見幕後主宰',
      '沿著黑曜石金繕長廊走向盡頭書桌，按 E 與「遺留之人」對話（窗外即是神聖時間線光環）。',
      0,
      2
    );
  }

  _startCitadelClimax() {
    this.subStage = 'citadel_dialogue';
    this.player.clearKeys();
    this._setWaypoint(null);

    this.player.position.copy(this.world.landmarks.talkLokiPos);
    this.player.facePoint(this.world.landmarks.hwrSeatPos);
    this.npcs.sylvie.root.position.copy(this.world.landmarks.talkSylviePos);
    faceTarget(this.npcs.sylvie.root, this.world.landmarks.hwrSeatPos);

    this.player.setCutsceneCamera(new THREE.Vector3(4.8, 3.0, -1.6), new THREE.Vector3(0, 2.0, -9.8));

    this.ui.openDialogue(
      [
        {
          speaker: '遺留之人',
          text: '（悠閒咬了一口青蘋果，攤手微笑）「終於到了！兩位洛基，一路過關斬將辛苦啦。我被叫過很多名字——征服者、騙子、暴君……但如今，我只是『遺留之人』。」'
        },
        {
          speaker: '希爾維',
          text: '（拔出短刃怒視他）「就是你創造了 TVA！你偷走了我的人生，毀滅了無數個時間線！」'
        },
        {
          speaker: '遺留之人',
          text: '（指向窗外那條流光溢彩的神聖時間線光環）「我並非為了私慾——億萬年前，無數平行宇宙裡的『我』爆發了多元宇宙大戰，差點毀滅一切存在。我馴服了阿里奧斯，隔離出這條神聖時間線，才換來和平。」'
        },
        {
          speaker: '遺留之人',
          text: '（突然停頓微笑，桌上劇本紙頁飄落）「喔——聽見了嗎？我們剛剛越過了『臨界點』。從這一秒開始，我也不知道接下來會發生什麼。現在我把選擇權交給你們：殺了我，讓無數更可怕的我降臨多元宇宙；或者……你們兩位聯手接管 TVA。」',
          choices: [
            {
              label: '【勸阻希爾維】「等等，希爾維！如果他說的是真的，殺了他將釋放毀滅一切的多元宇宙戰爭！請相信我一次！」',
              onSelect: () => {
                this.stats.citadelChoice = '勸阻希爾維守護秩序';
              },
              nextNodes: [
                {
                  speaker: '希爾維',
                  text: '（眼眶泛紅，聲音顫抖）「我為了這一天逃亡了整輩子……洛基，你怎麼能突然相信那個毀掉我們人生的騙子？！」'
                }
              ]
            },
            {
              label: '【思索自由意志】「就算會迎來混亂，難道萬物就該永遠活在一座沒有自由意志的金色牢籠裡嗎？」',
              onSelect: () => {
                this.stats.citadelChoice = '質疑牢籠追問自由意志';
              },
              nextNodes: [
                {
                  speaker: '洛基',
                  text: '「可我們至少得想清楚後果！希爾維，停下來，別讓仇恨吞噬了你！」'
                }
              ]
            },
            {
              label: '【直視王座】「你把整座時間盡頭的王座擺在我面前……但我早已不再想要王座了，我只希望你平安，希爾維！」',
              onSelect: () => {
                this.stats.citadelChoice = '放下王座執念守護希爾維';
              },
              nextNodes: [
                {
                  speaker: '希爾維',
                  text: '（神情微震，卻終究輕聲苦笑）「……但我和你終究不一樣，洛基。」'
                }
              ]
            }
          ]
        },
        {
          speaker: '希爾維',
          text: '（溫柔卻決絕地推開洛基，轉身箭步衝向書桌後的王座，手中附魔短刃寒光一閃！）「這一切，由我親手終結！」',
          onEnter: () => {
            this.sound.playSlash(2);
            this.sound.playHit(true);
            this.ui.triggerScreenFlash();
            this.npcs.sylvie.root.position.set(0.6, 0, -9.2);
            faceTarget(this.npcs.sylvie.root, this.world.landmarks.hwrSeatPos);
            this.npcs.hwr.setFallen(true);
            this.vfx.spawnBurst(new THREE.Vector3(0, 1.4, -10.0), 0xff6b52, 24, 1.3);
            this.player.setCutsceneCamera(new THREE.Vector3(3.6, 2.5, -6.2), new THREE.Vector3(0, 1.5, -10.2));
          }
        },
        {
          speaker: '遺留之人',
          text: '（靠在王座上露出最後一抹詭異而平靜的微笑，輕輕眨眼）「……待會見。（See you soon.）」'
        },
        {
          speaker: '旁白',
          text: '話音未落，城堡巨窗外那圈靜謐的神聖時間線光環轟然爆裂——無數道璀璨的時間分支光線瘋狂分裂、交錯、無限增生向整片宇宙！',
          onEnter: () => {
            this.world.triggerTimelineBranching();
            this.sound.playBranchSplit();
            this.ui.triggerScreenFlash();
            // 壯觀廣角推遠：讓玩家直視神聖時間線裂變為無限多元宇宙分支光線增生！
            this.player.setCutsceneCamera(new THREE.Vector3(0, 5.2, 6.5), new THREE.Vector3(0, 8.2, -24));
          }
        }
      ],
      () => {
        this._beginFinaleSubtitles();
      }
    );
  }

  _beginFinaleSubtitles() {
    this.subStage = 'finale_subtitles';
    this.finaleSubtitleActive = true;
    this.finaleLineIndex = 0;
    this.finaleLineTimer = 0;
    this.ui.showHud(false);
    this.ui.showPrologue(true, '進入第四章結尾');
    const first = CHAPTER4_FINALE_LINES[0];
    this.ui.setPrologueLine(first.tag, first.text);
  }

  advanceFinaleSubtitle() {
    if (!this.finaleSubtitleActive) return;
    this.finaleLineIndex += 1;
    this.finaleLineTimer = 0;
    if (this.finaleLineIndex >= CHAPTER4_FINALE_LINES.length) {
      this.finishFinaleSequence();
      return;
    }
    const line = CHAPTER4_FINALE_LINES[this.finaleLineIndex];
    this.ui.setPrologueLine(line.tag, line.text);
  }

  finishFinaleSequence() {
    if (!this.finaleSubtitleActive) return;
    this.finaleSubtitleActive = false;
    this.ui.showPrologue(false);
    if (this.onChapterComplete) {
      this.onChapterComplete({ ...this.stats });
    }
  }

  // =========================================================================
  // 鍵盤、技能、互動與主更新迴圈
  // =========================================================================
  setKey(code, pressed) {
    if (this.player) this.player.setKey(code, pressed);
  }

  clearKeys() {
    if (this.player) this.player.clearKeys();
  }

  triggerSkill(key) {
    if (!this.active || !this.player || this.ui.dialogueActive || this.ui.elevatorActive || this.finaleSubtitleActive) return;
    if (key === '1') {
      this.player.castSkill1(this.scene);
    } else if (key === '2' || key === 'R' || key === '4') {
      if (this.player.inTva) this.player.triggerMagicFizzle(this.scene, '1');
    } else if (key === '3') {
      this.player.castSkill3(this.scene);
    } else if (key === 'Q') {
      this.player.castSkillQ(this.scene);
    } else if (key === 'F') {
      this.player.castPruneStickAttack();
    } else if (key === 'T') {
      this.player.castTemPadTimedoor(this.scene);
    }
  }

  getNearbyInteractable() {
    if (!this.active || !this.player || this.ui.dialogueActive || this.ui.elevatorActive || this.finaleSubtitleActive) return null;
    if (this.world && this.world.elevator && this.world.elevator.isBusy()) return null;
    const p = this.player.position;

    // 場景一：入境處理主線各站點（優先判定）
    if (this.sceneIndex === 1) {
      if (this.subStage === 'step_ticket' && p.distanceTo(this.world.landmarks.ticketMachinePos) < 3.0) {
        return { label: '領取 TVA 排隊號碼牌', action: () => this._interactTicketMachine() };
      }
      if (this.subStage === 'step_paperwork' && p.distanceTo(this.world.landmarks.paperDeskPos) < 3.4) {
        return { label: '與 TVA 職員簽署一疊逐字稿', action: () => this._interactPaperwork() };
      }
      if (this.subStage === 'step_scanner' && p.distanceTo(this.world.landmarks.scannerGatePos) < 3.2) {
        return { label: '通過時空靈光掃描門', action: () => this._interactScannerGate() };
      }
      if (this.subStage === 'step_uniform' && p.distanceTo(this.world.landmarks.uniformPodPos) < 3.2) {
        return { label: '進入更衣艙換穿 VARIANT 米色囚服', action: () => this._interactUniformPod() };
      }
      if (this.subStage === 'step_magic_test' && this.npcs.b15 && p.distanceTo(this.npcs.b15.root.position) < 3.4) {
        return { label: '當著 B-15 的面試用阿斯嘉魔法', action: () => this.player.triggerMagicFizzle(this.scene, '1') };
      }
      if (this.subStage === 'step_stones' && p.distanceTo(this.world.landmarks.stonesDeskPos) < 3.6) {
        return { label: '特寫檢視辦公桌上的「無限寶石紙鎮」', action: () => this._interactInfinityStonesDesk() };
      }
    }

    // 場景二：站上被告席開庭
    if (this.sceneIndex === 2 && this.subStage === 'walk_to_dock') {
      if (p.distanceTo(this.world.landmarks.defendantPos) < 3.2) {
        return { label: '站上被告席接受拉芙娜法官審判', action: () => this._startCourtroomTrial() };
      }
    }

    // 場景三：時間劇場入座放映 ／ 自由巡覽模式下的出勤時間門
    if (this.sceneIndex === 3 && this.subStage === 'theater_approach') {
      if (p.distanceTo(this.world.landmarks.lokiSeatPos) < 3.2) {
        return { label: '坐到放映桌前觀看洛基的一生', action: () => this._startTimeTheaterScreening() };
      }
    }
    if (this.sceneIndex === 3 && this.subStage === 'tva_freeroam' && this.freeRoamTimedoor) {
      if (p.distanceTo(this.freeRoamTimedoor.pos) < 3.4) {
        return {
          label: '踏入橘色時間門前往末日星球出勤（進入場景四）',
          action: () => {
            this.sound.playTimedoor();
            this.loadScene(4, true);
          }
        };
      }
    }

    // 多層立體 TVA 總部（場景一～三皆可隨時搭乘中央玻璃電梯與探索各樓層房間！）
    if (this.world && this.world.isTvaComplex) {
      const lm = this.world.landmarks;
      const elev = this.world.elevator;
      const curFloorId = this.world.getCurrentFloorId(p.y);

      // 1. 中庭中央玻璃電梯（任一樓層呼叫柱或進入透明玻璃電梯廂內皆可選層！）
      const inOpenCab = Math.hypot(p.x, p.z) < 2.25 && Math.abs(p.y - elev.currentY) < 1.35;
      const nearCallPt = this.world.elevatorCallPoints.some(
        (cp) => Math.abs(p.y - cp.floorY) < 1.65 && p.distanceTo(cp.pos) < 3.55
      );
      if (inOpenCab || nearCallPt) {
        return {
          label: `搭乘中庭中央玻璃電梯（目前 ${curFloorId} · 選擇 B1～3F）`,
          action: () => this._openTvaElevator(curFloorId)
        };
      }

      // 2. 2F 東翼餐廳派房：與莫比烏斯吃青檸派對話
      if (p.distanceTo(lm.mobiusPiePos) < 3.6 || p.distanceTo(lm.pieTablePos) < 3.2) {
        return { label: '與正在吃青檸派的莫比烏斯對話（餐廳派房）', action: () => this._interactMobiusPie() };
      }

      // 3. B1 西翼 O.B. 工作坊：與 O.B. 對話
      if (p.distanceTo(lm.obNpcPos) < 3.8 || p.distanceTo(lm.obWorkshopPos) < 3.4) {
        return { label: '與 O.B.（烏洛波洛斯）對話（維修與研發工作坊）', action: () => this._interactOBWorkshop() };
      }

      // 4. B1 北翼織布機走廊盡頭：發光觀景面板與時間織布機本體預覽
      if (p.distanceTo(lm.loomViewPos) < 5.4) {
        return { label: '貼近發光面板觀察「時間織布機」（終章預告）', action: () => this._interactTemporalLoomPreview() };
      }

      // 5. 3F 南翼城市全景陽台：洛基與莫比烏斯陽台對話點
      if (p.distanceTo(lm.balconyTalkPos) < 3.8 || p.distanceTo(lm.balconyMobiusPos) < 3.6) {
        return { label: '與莫比烏斯並肩眺望 TVA 城市全景（陽台對話）', action: () => this._interactCityBalcony() };
      }

      // 6. 1F 東翼無限檔案走廊
      if (p.distanceTo(lm.archivesInspectPos) < 4.5) {
        return { label: '查閱無限檔案走廊中的 L1130 卷宗', action: () => this._interactArchivesCorridor() };
      }

      // 7. 2F 西翼辦公區上層走道（Mezzanine y=9）
      if (p.distanceTo(lm.officeMezzaninePos) < 3.8) {
        return { label: '從上層走道俯瞰開放辦公區與 CRT 螢幕牆', action: () => this._interactOfficeMezzanine() };
      }

      // 8. 1F 接待大廳 Miss Minutes 隨時可聊天
      if (this.missMinutes && p.distanceTo(lm.missMinutesPos) < 3.8) {
        return {
          label: '與螢幕上的時間小姐 Miss Minutes 對話',
          action: () => {
            this.missMinutes.setTalking(true);
            this.ui.openDialogue(
              [
                {
                  speaker: '時間小姐',
                  text: '「嗨變體 L1130！歡迎參觀全新多層立體 TVA 總部！你可以走進北側挑高中庭搭中央玻璃電梯，或爬西側直梯與東側螺旋梯去逛派房、辦公區、O.B. 工作坊、陽台與織布機走廊喔！為了所有時間，永遠如此！」'
                }
              ],
              () => this.missMinutes.setTalking(false)
            );
          }
        };
      }
    }

    // 場景四：末日星球逃生時間門（支援 E 與 T 雙觸發防卡關）或靠近時間錨點提示
    if (this.sceneIndex === 4) {
      if (this.subStage === 'apoc_escape' && p.distanceTo(this.world.landmarks.extractionPos) < 3.6) {
        return { label: '開啟逃生橘色時間門逃離末日星球！（亦可按 T）', action: () => this.player.castTemPadTimedoor(this.scene) };
      }
      const anc = this.player.getNearestTemPadAnchor(4.0);
      if (anc && !anc.isExtraction) {
        return { label: anc.label, action: () => this.player.castTemPadTimedoor(this.scene) };
      }
    }

    // 場景五：虛空與六大變體全部互動！
    if (this.sceneIndex === 5) {
      // 若正在操控小孩洛基：靠近通道深處虛空金鑰可按 E 拾取！
      if (this.player.controllingKid) {
        if (p.distanceTo(this.world.landmarks.voidKeyPos) < 2.8) {
          return { label: '拾取「虛空金鑰」並交回給成人洛基', action: () => this._pickupVoidKeyAsKid() };
        }
        return null;
      }

      // 總統洛基軍閥戰期間：按 E 再次嘴砲挑撥讓還沒背叛的手下全數內鬨！
      if (this.presidentBoss && this.presidentBoss.active) {
        const unprovoked = this.enemies.filter((e) => !e.dead && !e.pruning && !e.provoked);
        if (unprovoked.length > 0 && p.distanceTo(this.presidentBoss.pos) < 8.5) {
          return {
            label: '嘴砲挑撥總統洛基的手下背叛內鬨！',
            action: () => {
              this.sound.playDialogue();
              unprovoked.forEach((u) => u.setProvokedMutiny());
              this.vfx.spawnFloatingText(this.player.position, '挑撥成功！全面內鬨！', '#ffe46b');
              this.ui.showToast('挑撥成功！', '總統洛基的剩餘手下全數反水內鬨，開始互打並圍攻總統洛基！', 'shard', 3000);
            }
          };
        }
      }

      if (!this.voidProgress.presidentStarted || this.voidProgress.presidentDefeated) {
        if (p.distanceTo(this.npcs.classic.root.position) < 3.4 && !this.voidProgress.climaxStarted) {
          if (this.voidProgress.sylvieGateOpen && p.distanceTo(this.world.landmarks.aliothRidgePos) < 6.0) {
            return { label: '與經典老年洛基、希爾維展開對抗阿里奧斯終戰', action: () => this._startAliothClimax() };
          }
          return { label: '與經典老年洛基對話（學習大範圍幻象）', action: () => this._interactClassicLoki() };
        }
        if (p.distanceTo(this.npcs.kid.root.position) < 3.4) {
          return {
            label: this.voidProgress.kidKeyDone ? '與小孩洛基對話' : '與小孩洛基對話（切換操控鑽通道拿鑰匙）',
            action: () => this._interactKidLoki()
          };
        }
        if (!this.voidProgress.gatorDone && p.distanceTo(this.world.landmarks.waterwayPos) < 3.8) {
          return { label: '派鱷魚洛基鑽入排水道咬斷電纜機關！🐊', action: () => this._interactWaterwayGrate() };
        }
        if (p.distanceTo(this.npcs.boastful.root.position) < 3.4) {
          return {
            label: this.voidProgress.boastfulDone ? '與吹牛洛基對話' : '與吹牛洛基展開「說謊對決」拆穿謊言！',
            action: () => this._interactBoastfulLoki()
          };
        }
        if (p.distanceTo(this.npcs.sylvie.root.position) < 3.8) {
          if (this.voidProgress.sylvieGateOpen) {
            return { label: '與希爾維、經典老年洛基展開阿里奧斯終戰！', action: () => this._startAliothClimax() };
          }
          return { label: '與希爾維對話（附身守衛開門解謎）', action: () => this._interactSylvieInVoid() };
        }
        if (this.voidProgress.sylvieGateOpen && p.distanceTo(this.world.landmarks.aliothRidgePos) < 4.5) {
          return { label: '在山脊面對吞噬獸阿里奧斯（觸發終幕演出）', action: () => this._startAliothClimax() };
        }
      }
    }

    // 場景六：走向遺留之人對話
    if (this.sceneIndex === 6 && this.subStage === 'citadel_walk') {
      if (p.distanceTo(new THREE.Vector3(0, 0, -5.2)) < 4.0) {
        return { label: '與時間盡頭城堡的「遺留之人」對話', action: () => this._startCitadelClimax() };
      }
    }

    return null;
  }

  update(dt) {
    if (!this.active) return;

    // 命中停頓
    if (this.vfx && this.vfx.hitstopTimer > 0) {
      this.vfx.hitstopTimer = Math.max(0, this.vfx.hitstopTimer - dt);
      this.vfx.update(dt * 0.25);
      return;
    }

    this.elapsed += dt;
    if (this.world && this.world.update) this.world.update(dt, this.elapsed, this.player);
    if (this.vfx) this.vfx.update(dt);
    if (this.missMinutes) this.missMinutes.update(this.elapsed);

    for (const td of this.transientTimedoors) {
      td.update(this.elapsed);
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      if (b.age >= b.duration) {
        if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
        this.beams.splice(i, 1);
      } else {
        b.mat.opacity = 1 - b.age / b.duration;
      }
    }

    if (this.waypointGroup && this.waypointGroup.visible) {
      this.waypointDiamond.rotation.y = this.elapsed * 2.4;
      this.waypointDiamond.position.y = 2.9 + Math.sin(this.elapsed * 3.5) * 0.24;
      this.waypointRing.scale.setScalar(1 + Math.sin(this.elapsed * 4.0) * 0.08);
    }

    // 終幕電影字幕自動推進
    if (this.finaleSubtitleActive) {
      this.finaleLineTimer += dt;
      if (this.finaleLineTimer >= this.finaleLineDuration) {
        this.advanceFinaleSubtitle();
      }
      // 緩慢環繞展示時間線無限分岔星海！
      const ang = this.elapsed * 0.14;
      this.camera.position.set(Math.sin(ang) * 9.5, 6.2 + Math.sin(ang * 1.4) * 1.2, 8.5 + Math.cos(ang) * 4.5);
      this.camera.lookAt(0, 8.2, -24);
      return;
    }

    const canMove = !this.ui.dialogueActive && !this.ui.elevatorActive;
    if (this.player) {
      this.player.update(dt, canMove);
      this.ui.updateChapter4Skills(this.player.getSkillUIState());
      // 在多層 TVA 總部內即時同步樓層與房間名稱至頂部徽章
      if (this.world && this.world.isTvaComplex && this.world.getCurrentZoneName) {
        const badge = `第四章 · ${this.world.getCurrentZoneName(this.player.position)}`;
        if (badge !== this.lastZoneBadge) {
          this.lastZoneBadge = badge;
          this.ui.setChapterBadge(badge);
        }
      }
    }

    // 場景四：末日倒數計時＋真實隕石墜落地面預警與衝擊波＋敵人更新
    if (this.sceneIndex === 4 && this.subStage !== 'apoc_intro' && this.subStage !== 'apoc_done') {
      if (canMove) {
        this.apocalypseTimer = Math.max(0, this.apocalypseTimer - dt);
        this.ui.showBossBarCountdown('末日星體撞擊倒數（逃回時間門）', this.apocalypseTimer, this.apocalypseTotal);
        if (this.apocalypseTimer <= 0) {
          this.ui.showToast('星體撞擊！時間回溯', '你在末日爆炸前最後一秒重整時間線，快衝往逃生時間門！', 'alert', 3400);
          this._handlePlayerRespawn();
        }

        // 定期在玩家附近隨機位置降下可閃避的隕石預警圈！
        if (this.pendingMeteor) {
          this.pendingMeteor.timer -= dt;
          if (this.pendingMeteor.timer <= 0) {
            const mp = this.pendingMeteor.pos;
            this.sound.playThunder();
            this.vfx.spawnShockwave(mp, 4.4, 0xff5a18, 0.52);
            this.vfx.spawnBurst(new THREE.Vector3(mp.x, 0.8, mp.z), 0xff8a24, 22, 1.4);
            this.vfx.triggerHitstop(0.03, 0.22);
            if (Math.hypot(this.player.position.x - mp.x, this.player.position.z - mp.z) < 3.1) {
              this.player.takeDamage(14, new THREE.Vector3(this.player.position.x - mp.x, 0, this.player.position.z - mp.z));
            }
            this.pendingMeteor = null;
          }
        } else {
          this.meteorStrikeCd -= dt;
          if (this.meteorStrikeCd <= 0) {
            this.meteorStrikeCd = 5.8 + Math.random() * 2.5;
            const mp = new THREE.Vector3(
              this.player.position.x + (Math.random() - 0.5) * 4.5,
              0,
              this.player.position.z + (Math.random() - 0.5) * 4.5
            );
            this.world.resolveMovement(mp, 0.5);
            this.vfx.spawnCircleWarning(mp, 3.1, 1.85, 0xff5e24);
            this.pendingMeteor = { pos: mp, timer: 1.85 };
          }
        }
      }

      for (const e of this.enemies) {
        if (!e.dead) e.update(dt, this.player, this.enemies, null);
      }
    }

    // 場景五：鱷魚洛基跟隨夥伴＋總統洛基 Boss 與內鬨手下＋阿里奧斯巡邏風暴躲避！
    if (this.sceneIndex === 5) {
      // 鱷魚洛基可愛跟隨成人洛基（非忙碌時）
      if (this.npcs.gator && !this.gatorBusy) {
        const targetFollow = this.player.controllingKid ? this.player.savedAdultPos : this.player.position;
        const toP = new THREE.Vector3().subVectors(targetFollow, this.gatorPos).setY(0);
        const dist = toP.length();
        let gSpd = 0;
        if (dist > 2.6) {
          toP.normalize();
          gSpd = Math.min(4.8, (dist - 2.0) * 2.6);
          this.gatorPos.addScaledVector(toP, gSpd * dt);
          this.gatorYaw = Math.atan2(toP.x, toP.z);
        }
        this.npcs.gator.root.position.copy(this.gatorPos);
        this.npcs.gator.root.rotation.y = this.gatorYaw;
        this.npcs.gator.updateAnimation(dt, gSpd, this.elapsed);
      }

      if (this.presidentBoss && this.presidentBoss.active && canMove) {
        this.presidentBoss.update(dt, this.player);
        for (const e of this.enemies) {
          if (!e.dead) e.update(dt, this.player, this.enemies, this.presidentBoss);
        }
      } else {
        // 即使 Boss 結束，仍在進行橘光剪除消散動畫的單位也要更新完！
        for (const e of this.enemies) {
          if (e.pruning && !e.dead) e.update(dt, this.player, this.enemies, null);
        }
      }

      if (this.aliothHazard) {
        this.aliothHazard.update(dt, this.player, !canMove || (this.presidentBoss && this.presidentBoss.active));
      }
    }

    // 場景六：希爾維與玩家並肩沿長廊前進
    if (this.sceneIndex === 6 && this.subStage === 'citadel_walk' && this.npcs.sylvie) {
      const targetS = new THREE.Vector3(this.player.position.x + 2.1, 0, this.player.position.z + 0.4);
      const toS = new THREE.Vector3().subVectors(targetS, this.npcs.sylvie.root.position).setY(0);
      let sSpd = 0;
      if (toS.length() > 0.6) {
        toS.normalize();
        sSpd = 4.2;
        this.npcs.sylvie.root.position.addScaledVector(toS, sSpd * dt);
        this.npcs.sylvie.root.rotation.y = Math.atan2(toS.x, toS.z);
      }
      animateHumanoidWalk(this.npcs.sylvie, dt, sSpd, this.elapsed);
    }

    // 所有站立中 NPC 輕微自然呼吸待機動畫（坐姿與鱷魚洛基各自處理）
    Object.values(this.npcs).forEach((npc) => {
      if (!npc || !npc.pelvisGroup || !npc.root.visible) return;
      if (this.sceneIndex === 5 && npc === this.npcs.presidentRig && this.presidentBoss && this.presidentBoss.active) return;
      if (this.sceneIndex === 5 && npc === this.npcs.kid && this.player && this.player.controllingKid) return;
      if (this.sceneIndex === 6 && npc === this.npcs.sylvie && this.subStage === 'citadel_walk') return;
      animateHumanoidWalk(npc, dt, 0, this.elapsed);
    });

    // 互動提示更新
    if (canMove) {
      const nearby = this.getNearbyInteractable();
      this.ui.setInteractPrompt(nearby ? nearby.label : null);
    } else {
      this.ui.setInteractPrompt(null);
    }
  }

  render(renderer) {
    renderer.render(this.scene, this.camera);
  }
}
