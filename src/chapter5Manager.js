import * as THREE from 'three';
import { animateHumanoidWalk } from './characters.js';
import { CombatVFX } from './chapter2Combat.js';
import { createTvaTimedoorMesh } from './chapter3Characters.js';
import {
  createHeWhoRemainsCharacter,
  createMobiusCharacter,
  createOBCharacter,
  createSylvieCharacter,
  createTvaClerkCharacter,
  createTvaLokiCharacter
} from './chapter4Characters.js';
import { buildCitadelWorld } from './chapter4Worlds.js';
import { Chapter4Player } from './chapter4Combat.js';
import { buildTvaComplexWorld } from './tvaComplexWorld.js';
import {
  buildMobiusJetSkiWorld,
  buildSylvieDinerWorld,
  createCasualMobiusCharacter,
  createDinerSylvieCharacter
} from './chapter5Worlds.js';

function faceTarget(obj, targetPos) {
  const dx = targetPos.x - obj.position.x;
  const dz = targetPos.z - obj.position.z;
  if (dx * dx + dz * dz > 0.0001) {
    obj.rotation.y = Math.atan2(dx, dz);
  }
}

/**
 * =========================================================================
 * 第五章完整管理器：《時間滑移（Time Slipping）》
 * 1. 失控滑移教學：TVA 過去／現在／未來被拉扯 → 找 O.B.（過去與現在跨時空悖論）→ 按 X 倒帶穩定自身
 * 2. 織布機危機：與 O.B. 合作在多層 TVA 收集 3 件倍增器零件 → 護送 O.B. 穿越輻射走廊 → 修復織布機控制台（仍超載爆炸）
 * 3. 朋友們的人生：3A 莫比烏斯夕陽湖畔水上摩托車店（chapter5Worlds.js）＋ 3B 希爾維 1982 小鎮復古餐廳，對話喚醒
 * 4. 無數次失敗蒙太奇：嘗試次數計數與加速重做（第 1 次 → 第 128 次 → 第 14,920 次／數百年後），體會「無法為無限擴容」
 * 5. 最後的選擇：回到時間盡頭城堡，拒絕殺死希爾維與奪走自由，打開翡翠時間裂隙走向織布機（銜接終章時間之神）
 * =========================================================================
 */
export class Chapter5Manager {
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
    this.npcs = {};

    this.waypointGroup = null;
    this.waypointRing = null;
    this.waypointDiamond = null;
    this.lastZoneBadge = '';

    // 時間滑移倒帶歷史緩衝（每 0.14s 記錄一次，保留 ~5.5 秒軌跡）
    this.history = [];
    this.historySampleTimer = 0;
    this.rewindCd = 0;
    this.rewindMaxCd = 2.4;
    this.rewindUnlocked = false;
    this.rewindCheckPoint = null;
    this.ghostTrails = [];

    // 場景一：失控時間滑移狀態
    this.currentEra = 'present';
    this.autoSlipTimer = 8.0;
    this.slipWarningShown = false;
    this.slipStabilized = false;

    // 場景二：織布機危機零件收集、輻射衝擊與護送 O.B.
    this.partPickups = [];
    this.partsCollected = 0;
    this.escortActive = false;
    this.obStunTimer = 0;
    this.radiationCd = 5.5;
    this.pendingRadiation = null;
    this.consolesRepaired = { left: false, right: false };

    // 場景三：朋友人生子場景（'mobius' | 'sylvie'）
    this.friendSubScene = 'mobius';
    this.mobiusAwakened = false;
    this.sylvieAwakened = false;

    // 場景四：無數次失敗蒙太奇
    this.montageLoop = 1;
    this.montageAttempts = 1;
    this.montageYearsText = '第 0 年';
    this.montageTimer = 15.0;
    this.montageTotal = 15.0;
    this.montageAwaitingRewind = false;
    this.montageStepDone = { left: false, right: false, airlock: false };
    this.citadelPortalMesh = null;

    // 場景五：最後選擇
    this.citadelRewoundOnce = false;
    this.loomExitPortal = null;

    // 統計資料（結尾畫面用）
    this.stats = {
      rewindsUsed: 0,
      attemptsReached: '14,920 次（數百年）',
      finalChoice: '拒絕奪走自由・走向織布機'
    };
  }

  start(startScene = 1) {
    this.active = true;
    this.stats = {
      rewindsUsed: 0,
      attemptsReached: '14,920 次（數百年）',
      finalChoice: '拒絕奪走自由・走向織布機'
    };
    this.ui.setChapterMode(5);
    this.ui.showHud(true);
    this.ui.showBossBar(false);
    this.ui.showFlightHud(false);
    const target = Math.max(1, Math.min(5, startScene));
    this.loadScene(target, false);
  }

  stop() {
    this.active = false;
    this.ui.closeElevatorModal();
    this.ui.showBossBar(false);
    this.ui.showTimeSlipCounter(false);
    this.ui.setSkillBarVisible(true);
    this._teardownScene();
  }

  _teardownScene() {
    this.ui.closeElevatorModal();
    this.ui.showBossBar(false);
    this.ui.showTimeSlipCounter(false);
    if (this.player) {
      this.player.dispose();
      this.player = null;
    }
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
    this.history = [];
    this.ghostTrails = [];
    this.partPickups = [];
    this.pendingRadiation = null;
    this.citadelPortalMesh = null;
    this.loomExitPortal = null;
    this.waypointGroup = null;
    this.lastZoneBadge = '';
    this.escortActive = false;
    this.montageAwaitingRewind = false;
  }

  _createWaypointBeacon(colorHex = 0x52ffae) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.18, 32),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.3, 1),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 1.35,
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

  _initPlayer(spawnPos, yaw, { outfit = 'agent' } = {}) {
    this.loki = this.skinManager
      ? this.skinManager.createPlayerRig(() => createTvaLokiCharacter({ initialOutfit: outfit }))
      : createTvaLokiCharacter({ initialOutfit: outfit });
    this.loki.setPruneStickVisible(false);
    this.loki.setTemPadVisible(true);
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
    this.player.inTva = false;
    this.player.hasPruneStick = false;
    this.player.hasTemPad = false;
    this.player.onPlayerDeath = () => {
      this.ui.showToast('時間線不穩！自動倒帶', '洛基利用時間滑移退回數秒前的安全檢查點！', 'shard', 2800);
      this.triggerTimeSlipRewind(true);
    };

    this.history = [];
    this.rewindCheckPoint = { pos: spawnPos.clone(), yaw, era: this.currentEra };
    this.ui.updatePlayerHp(this.player.hp, this.player.maxHp);
  }

  _recordHistorySnapshot() {
    if (!this.player) return;
    this.history.push({
      pos: this.player.position.clone(),
      yaw: this.player.yaw,
      hp: this.player.hp,
      era: this.currentEra
    });
    if (this.history.length > 40) {
      this.history.shift();
    }
  }

  _spawnRewindAfterimages(fromPos, toPos) {
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      const p = new THREE.Vector3().lerpVectors(fromPos, toPos, f);
      const orb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, 1.55, 14),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x52ffae : 0xffe074,
          transparent: true,
          opacity: 0.65 - f * 0.28,
          depthWrite: false
        })
      );
      orb.position.set(p.x, p.y + 0.85, p.z);
      this.scene.add(orb);
      this.ghostTrails.push({ mesh: orb, age: 0, duration: 0.55 + i * 0.06 });
    }
  }

  /**
   * 核心操作：按 X 鍵主動時間滑移倒帶！
   */
  triggerTimeSlipRewind(force = false) {
    if (!this.player) return false;
    if (!force && !this.rewindUnlocked) {
      this.sound.playTimeSlip();
      this.ui.triggerTimeSlipFlash('glitch');
      this.vfx.spawnFloatingText(this.player.position, '尚未掌控滑移！', '#ffae42');
      this.ui.showToast('時間滑移尚在失控中', '先到 B1 找 O.B. 了解原理，才能學會用 X 鍵主動倒帶！', 'tva', 2800);
      return false;
    }
    if (!force && this.rewindCd > 0 && !this.montageAwaitingRewind && this.subStage !== 's1_future_practice') {
      return false;
    }

    this.stats.rewindsUsed += 1;
    this.rewindCd = this.rewindMaxCd;
    this.sound.playRewind();
    this.ui.triggerTimeSlipFlash('rewind');

    // 場景一教學關卡：在未來斷電走廊按下 X → 穩定掌握滑移，成功回到現在！
    if (this.sceneIndex === 1 && this.subStage === 's1_future_practice') {
      this._completeScene1Stabilize();
      return true;
    }

    // 場景四蒙太奇：織布機爆炸後按 X → 立刻加速進入下一次百年嘗試迴圈！
    if (this.sceneIndex === 4 && this.montageAwaitingRewind) {
      this._advanceMontageLoop();
      return true;
    }

    // 場景四最終：第 14,920 次體悟後按 X → 滑移回時間盡頭城堡！
    if (this.sceneIndex === 4 && this.subStage === 's4_ready_citadel') {
      this.loadScene(5, true);
      return true;
    }

    // 場景五：在城堡試著按 X 倒帶阻止希爾維一次，引出遺留之人的時間凍結對話！
    if (this.sceneIndex === 5 && this.subStage === 's5_intervene') {
      this._triggerCitadelFreezeDialogue();
      return true;
    }

    // 場景二護送模式：若 O.B. 被輻射擊中或玩家想重來，倒帶回最近檢查點與滿血！
    const oldPos = this.player.position.clone();
    let targetPos = this.rewindCheckPoint ? this.rewindCheckPoint.pos.clone() : oldPos.clone();
    let targetYaw = this.rewindCheckPoint ? this.rewindCheckPoint.yaw : this.player.yaw;

    if (this.history.length >= 10 && !(this.escortActive && this.obStunTimer > 0)) {
      const snapIdx = Math.max(0, this.history.length - 18); // 約倒退 2.5~3 秒
      const snap = this.history[snapIdx];
      targetPos = snap.pos.clone();
      targetYaw = snap.yaw;
      this.history = this.history.slice(0, snapIdx + 1);
    }

    this._spawnRewindAfterimages(oldPos, targetPos);
    this.player.position.copy(targetPos);
    this.player.yaw = targetYaw;
    this.player.hp = this.player.maxHp;
    this.player.invulnTimer = 1.1;
    this.player.knockVel.set(0, 0, 0);
    if (this.world && this.world.setSafeReferencePos) {
      this.world.setSafeReferencePos(this.player.position);
    }
    this.loki.root.position.copy(this.player.position);
    this.loki.root.rotation.y = this.player.yaw;
    this.ui.updatePlayerHp(this.player.hp, this.player.maxHp);
    this.vfx.spawnShockwave(targetPos, 3.4, 0x52ffae, 0.5);
    this.vfx.spawnFloatingText(targetPos, '⏪ 時間滑移倒帶！', '#52ffae');

    if (this.escortActive && this.npcs.ob) {
      this.obStunTimer = 0;
      this.npcs.ob.root.position.set(targetPos.x, targetPos.y, targetPos.z + 2.0);
      this.ui.showToast('⏪ 倒帶重做成功！', '你與 O.B. 回到輻射波爆發前，重新抓準空檔穿越織布機走廊！', 'shard', 2800);
    } else if (this.sceneIndex === 2) {
      this.ui.showToast('⏪ 時間滑移倒帶', '已回到數秒前並恢復狀態，閃開時間輻射繼續修復織布機！', 'shard', 2500);
    } else {
      this.ui.showToast('⏪ 時間滑移倒帶', '已回溯數秒前的時間點。', 'shard', 2200);
    }
    return true;
  }

  loadScene(index, withTransition = true) {
    const titles = {
      1: { sub: '第五章 · 場景一', main: '失控時間滑移：過去、現在與未來' },
      2: { sub: '第五章 · 場景二', main: '織布機危機：找零件、護送 O.B. 與修復' },
      3: { sub: '第五章 · 場景三', main: '朋友們的人生：湖畔與 1982 小鎮' },
      4: { sub: '第五章 · 場景四', main: '無數次失敗蒙太奇：幾百年的重來' },
      5: { sub: '第五章 · 終幕', main: '最後的選擇：拒絕奪走自由，走向織布機' }
    };
    const info = titles[index] || titles[1];

    const doLoad = () => {
      if (!this.active) return;
      this._teardownScene();
      this.sceneIndex = index;
      this.elapsed = 0;

      this.vfx = new CombatVFX(this.scene);
      this._createWaypointBeacon(0x52ffae);

      this.ui.setChapterMode(5);
      this.ui.showHud(true);
      this.ui.setSkillBarVisible(true);

      if (index === 1) this._setupScene1UncontrolledSlip();
      else if (index === 2) this._setupScene2LoomCrisis();
      else if (index === 3) this._setupScene3MobiusJetSki();
      else if (index === 4) this._setupScene4Montage();
      else if (index === 5) this._setupScene5FinalChoice();
    };

    if (withTransition) {
      this.ui.playSceneTransition(info.sub, info.main, doLoad);
    } else {
      doLoad();
      this.ui.showToast(`${info.sub}：${info.main}`, '第五章《時間滑移》展開——學會用 X 鍵倒帶救人！', 'shard', 3600);
    }
  }

  // =========================================================================
  // 場景一：失控時間滑移（過去／現在／未來 TVA 拉扯教學 + O.B. 悖論 + X 倒帶解鎖）
  // =========================================================================
  _setupScene1UncontrolledSlip() {
    this.world = buildTvaComplexWorld(this.scene);
    this.world.elevator.snapToFloor('1F');
    this.currentEra = 'present';
    this.world.setEraMode('present');
    this.rewindUnlocked = false;
    this.slipStabilized = false;
    this.autoSlipTimer = 8.5;
    this.slipWarningShown = false;

    this.ui.setChapterBadge('第五章 · 1F TVA 接待大廳（失控滑移）');
    this.ui.setQuest(
      '失控的時間滑移',
      '在 1F 接待大廳與莫比烏斯對話，設法解決不斷被拉往過去與未來的異常！',
      0,
      5
    );

    this._initPlayer(new THREE.Vector3(0, 0, 32.0), Math.PI, { outfit: 'agent' });

    const mobius = createMobiusCharacter({ showNameplate: true });
    mobius.root.position.set(2.2, 0, 27.6);
    faceTarget(mobius.root, this.player.position);

    const ob = createOBCharacter({ showNameplate: true });
    ob.root.position.copy(this.world.landmarks.obNpcPos);
    ob.root.rotation.y = Math.PI * 0.45;

    const clerk = createTvaClerkCharacter('驚慌的 TVA 職員', 0);
    clerk.root.position.set(-4.5, 0, 25.5);

    this.scene.add(mobius.root, ob.root, clerk.root);
    this.npcs = { mobius, ob, clerk };

    this.subStage = 's1_intro';
    this.player.setCutsceneCamera(new THREE.Vector3(5.8, 3.0, 34.4), new THREE.Vector3(1.0, 1.7, 26.8), true);

    // 開場即演示一次失控滑移到過去再彈回！
    setTimeout(() => {
      if (!this.active || this.sceneIndex !== 1) return;
      this._triggerInvoluntarySlip('past', '你瞬間被拉進數百年前的「過去 TVA」！');
    }, 650);

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '【第五章 · 時間滑移】遺留之人死後，神聖時間線失控分岔。跌回 TVA 的洛基突然全身一陣劇烈扯動——眼前的牆壁與燈光瞬間切換成古銅色的過去紀元，下一秒又猛地彈回現在！'
        },
        {
          speaker: '莫比烏斯',
          text: '（瞪大雙眼差點摔掉手裡的卷宗）「洛基？！你剛才是不是整個人像壞掉的錄影帶一樣，憑空消失又閃現回來了？！」',
          onEnter: () => {
            if (this.world) {
              this.currentEra = 'present';
              this.world.setEraMode('present');
            }
          }
        },
        {
          speaker: '洛基',
          text: '（扶著胸口喘息，手掌冒出不穩定的翠綠殘影）「我控制不了！剛才有一瞬間，我被硬生生拉進了幾百年前的 TVA……莫比烏斯，這到底是什麼現象？」'
        },
        {
          speaker: '莫比烏斯',
          text: '「別慌！全 TVA 只有一個人能搞懂這種時間異常——地下 B1 維修研發部的 O.B.！快跟我穿過中庭搭中央玻璃電梯（或走樓梯）下到 B1 去找 O.B.！」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 's1_find_ob';
        this._setWaypoint(new THREE.Vector3(0, 0, 3.6)); // 先指向中庭電梯，到了 B1 再指 O.B.
        this.ui.setQuest(
          '前往 B1 找 O.B.（失控滑移中）',
          '從中庭搭中央玻璃電梯（按 E 選 B1）或走樓梯下到 B1 西翼「O.B. 工作坊」對話！（移動時仍會不定期在過去／未來間滑移）',
          0,
          5
        );
      }
    );
  }

  _triggerInvoluntarySlip(targetEra, message) {
    if (!this.world || !this.world.setEraMode) return;
    this.currentEra = targetEra;
    this.world.setEraMode(targetEra);
    this.sound.playTimeSlip();
    this.ui.triggerTimeSlipFlash('glitch');
    this.vfx.spawnShockwave(this.player.position, 3.6, targetEra === 'past' ? 0xffc852 : 0x42ffe0, 0.55);
    this.vfx.spawnFloatingText(
      this.player.position,
      targetEra === 'past' ? '⏳ 失控滑移 → 過去 TVA！' : targetEra === 'future' ? '⚠ 失控滑移 → 未來 TVA！' : '⚡ 彈回現在 TVA',
      targetEra === 'past' ? '#ffd666' : '#52ffdd'
    );
    if (message) {
      this.ui.showToast('失控時間滑移！', message, 'tva', 2800);
    }
  }

  _interactScene1OB() {
    this.player.clearKeys();
    this.player.facePoint(this.world.landmarks.obNpcPos);
    faceTarget(this.npcs.ob.root, this.player.position);

    if (this.subStage === 's1_find_ob') {
      // 強制切回現在再於對話中滑進過去，完美重現影集經典「O.B. 即時長出記憶」名場面！
      this.currentEra = 'present';
      this.world.setEraMode('present');
      this.autoSlipTimer = 999;

      this.ui.openDialogue(
        [
          {
            speaker: 'O.B.',
            text: '（放下扳手推了推眼鏡，盯著閃爍綠光的洛基）「噢！你在『時間滑移（Time Slipping）』！不，等等——在 TVA 裡時間滑移是不可能的啊！」'
          },
          {
            speaker: '洛基',
            text: '「顯然它正在發生！而且我感覺每次拉扯都快把我撕成兩半——你有辦法把我拉回現在的時間線嗎？」'
          },
          {
            speaker: 'O.B.',
            text: '「如果我有一台『時間氣場萃取器』就能把你錨定……可惜我根本沒造過那東西，從零研發至少要花幾十年——」'
          },
          {
            speaker: '旁白',
            text: '話音未落，一陣劇烈時空扭曲猛然將洛基吞沒！工作坊瞬間染上古銅琥珀色——洛基滑移到了「四百年前的過去 O.B. 工作坊」！',
            onEnter: () => {
              this._triggerInvoluntarySlip('past', '你滑移到了 400 年前的「過去 O.B. 工作坊」！');
            }
          }
        ],
        () => {
          this.subStage = 's1_past_ob';
          this._setWaypoint(this.world.landmarks.obNpcPos);
          this.ui.setQuest(
            '跨時空悖論：拜託過去的 O.B.',
            '你正身處「過去的 TVA」！快趁滑走前按 E 與 400 年前的 O.B. 對話，請他現在就開始製造萃取器！',
            1,
            5
          );
        }
      );
      return;
    }

    if (this.subStage === 's1_past_ob') {
      this.ui.openDialogue(
        [
          {
            speaker: 'O.B.',
            text: '（一臉疑惑地看著憑空出現的洛基）「呃……請問你是哪個部門的新同事？我剛搬進地下室沒多久呢！」'
          },
          {
            speaker: '洛基',
            text: '（急切抓住工作台邊緣）「聽我說，O.B.！四百年後我會來找你救命，但我現在需要你立刻動手設計一台『時間氣場萃取器』——把它收在桌子下方！」'
          },
          {
            speaker: 'O.B.',
            text: '（眼睛瞬間發亮，飛快在筆記本上畫起草圖）「時間氣場萃取器？！太酷的點子了！我馬上就去設計並造一台收好——」'
          },
          {
            speaker: '旁白',
            text: '一陣刺骨青綠電光炸裂——洛基還沒來得及道謝，又被猛然拽進「未來的 TVA」！警報淒厲，整座地下層陷入斷電緊急撤離！',
            onEnter: () => {
              this._triggerInvoluntarySlip('future', '警報！你被拉進了正在崩潰的「未來 TVA」織布機走廊！');
              this.player.position.set(0, -6.0, -18.5);
              this.player.yaw = Math.PI;
              this.world.setSafeReferencePos(this.player.position);
              this.loki.root.position.copy(this.player.position);
              this.loki.root.rotation.y = Math.PI;
            }
          },
          {
            speaker: '洛基',
            text: '（凝視著前方走廊盡頭狂暴閃爍、瀕臨爆炸的時間織布機）「……這就是未來！如果我現在不學會掌控時間滑移，所有人都會死在這裡！集中精神……倒回我剛才來的那一刻！」'
          }
        ],
        () => {
          this.subStage = 's1_future_practice';
          this.rewindUnlocked = true;
          this.rewindCd = 0;
          this._setWaypoint(new THREE.Vector3(0, -6.0, -32.0));
          this.ui.showToast('新技能解鎖：X 鍵時間滑移倒帶！', '深吸一口氣，按下【X 鍵】主動將自己倒帶回現在的 TVA！', 'shard', 5000);
          this.ui.setQuest(
            '掌握時間滑移（按 X 鍵倒帶）',
            '正處於即將毀滅的未來 TVA！按下【X 鍵】（或點擊底部 X 技能格）主動倒帶回現在的 O.B. 工作坊！',
            1,
            5
          );
        }
      );
    }
  }

  _completeScene1Stabilize() {
    this.slipStabilized = true;
    this.currentEra = 'present';
    this.world.setEraMode('present');
    const targetPos = new THREE.Vector3(-21.2, -6.0, -1.8);
    this._spawnRewindAfterimages(this.player.position.clone(), targetPos);
    this.player.position.copy(targetPos);
    this.player.yaw = -Math.PI * 0.5;
    this.world.setSafeReferencePos(this.player.position);
    this.loki.root.position.copy(targetPos);
    this.loki.root.rotation.y = this.player.yaw;
    this.vfx.spawnShockwave(targetPos, 4.2, 0x52ffae, 0.65);

    this.subStage = 's1_done';
    this.ui.openDialogue(
      [
        {
          speaker: 'O.B.',
          text: '（猛然拍額頭，從桌下抱出一個閃亮的復古橘金裝置）「哇噢！！我剛才腦海裡突然浮現四百年前的記憶——我早就做好時間氣場萃取器了！而且洛基，你剛才竟然是靠自己的意志滑回來的？！」'
        },
        {
          speaker: '洛基',
          text: '（握緊閃耀淡綠微光的掌心）「我剛才在未來看見了……時間織布機即將因為過載爆炸！我們必須立刻去 B1 織布機控制室修好它！」'
        }
      ],
      () => {
        this.loadScene(2, true);
      }
    );
  }

  // =========================================================================
  // 場景二：織布機危機（收集 3 件零件 → 護送 O.B. 穿過輻射走廊 → 修復控制台 → 超載爆炸）
  // =========================================================================
  _setupScene2LoomCrisis() {
    this.world = buildTvaComplexWorld(this.scene);
    this.world.elevator.snapToFloor('B1');
    this.currentEra = 'overload';
    this.world.setEraMode('overload');
    this.world.setLoomOverload(1.35);
    this.rewindUnlocked = true;
    this.partsCollected = 0;
    this.escortActive = false;
    this.obStunTimer = 0;
    this.consolesRepaired = { left: false, right: false };
    this.radiationCd = 6.2;
    this.pendingRadiation = null;

    this.ui.setChapterBadge('第五章 · B1 織布機控制室（過載危機）');
    this.ui.setQuest(
      '織布機危機：與 O.B. 會合',
      '查看前方瀕臨超載的時間織布機，與 O.B. 對話展開搶修任務！',
      1,
      5
    );

    this._initPlayer(new THREE.Vector3(0, -6.0, -49.2), Math.PI, { outfit: 'agent' });

    const ob = createOBCharacter({ showNameplate: true });
    ob.root.position.set(-2.6, -6.0, -52.5);
    ob.root.rotation.y = 0.25;

    const mobius = createMobiusCharacter({ showNameplate: true });
    mobius.root.position.set(2.8, -6.0, -52.2);
    mobius.root.rotation.y = -0.35;

    this.scene.add(ob.root, mobius.root);
    this.npcs = { ob, mobius };

    // 在多層 TVA 總部設置 3 件閃耀發光的搶修零件！
    const partSpecs = [
      { id: 'core', name: '吞吐量倍增器核心', floor: 'B1', hint: 'B1 西翼 O.B. 工作坊', pos: new THREE.Vector3(-21.2, -6.0, -4.6) },
      { id: 'coil', name: '時間線冷卻線圈', floor: '1F', hint: '1F 東翼檔案走廊', pos: new THREE.Vector3(24.5, 0.0, 0.0) },
      { id: 'chip', name: '輻射穩定晶片', floor: '2F', hint: '2F 東翼餐廳派房', pos: new THREE.Vector3(21.5, 6.0, 1.8) }
    ];
    this.partPickups = partSpecs.map((sp) => {
      const g = new THREE.Group();
      g.position.set(sp.pos.x, sp.pos.y + 1.05, sp.pos.z);
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.38, 1),
        new THREE.MeshStandardMaterial({ color: 0xffe478, emissive: 0xffa024, emissiveIntensity: 1.5, roughness: 0.16 })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.05, 10, 24),
        new THREE.MeshBasicMaterial({ color: 0x52ffae })
      );
      ring.rotation.x = Math.PI * 0.4;
      g.add(core, ring);
      this.scene.add(g);
      return { ...sp, group: g, core, ring, collected: false };
    });

    this.subStage = 's2_intro';
    this.player.setCutsceneCamera(new THREE.Vector3(0, -2.5, -44.0), new THREE.Vector3(0, -2.2, -70.0), true);

    this.ui.openDialogue(
      [
        {
          speaker: 'O.B.',
          text: '（指著熾熱面板外狂暴旋轉的時間織布機）「糟透了！分支時間線以幾何級數暴增，織布機的進氣環徹底塞爆了！要擴大容量，必須立刻裝上『吞吐量倍增器』！」'
        },
        {
          speaker: '莫比烏斯',
          text: '「零件全散落在 TVA 各樓層，而且整棟大樓已經開始出現週期性『時間輻射震盪波』！」'
        },
        {
          speaker: 'O.B.',
          text: '「洛基，拜託你幫我收集這 3 件零件：B1 工作坊的【倍增器核心】、1F 檔案走廊的【冷卻線圈】、還有 2F 餐廳派房的【穩定晶片】！集齊後回到 B1 中庭入口，由你護送我衝過輻射走廊完成安裝！」'
        },
        {
          speaker: '洛基',
          text: '「放心，就算被時間輻射打中或出差錯——我隨時能按【X 鍵】倒帶重來！」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 's2_collect_parts';
        this.rewindCheckPoint = { pos: this.player.position.clone(), yaw: 0, era: 'overload' };
        this._updateScene2PartQuest();
      }
    );
  }

  _updateScene2PartQuest() {
    const remaining = this.partPickups.filter((p) => !p.collected);
    if (remaining.length > 0) {
      const next = remaining[0];
      this._setWaypoint(next.pos);
      this.ui.setQuest(
        `織布機搶修：收集零件（${this.partsCollected} / 3）`,
        `前往【${next.hint}】拾取「${next.name}」（搭中央電梯或爬樓梯，被輻射波打到可按 X 倒帶！）。`,
        1,
        5
      );
    } else {
      // 零件收齊！把 O.B. 移到 B1 織布機走廊入口準備護送！
      this.subStage = 's2_meet_ob_escort';
      const meetPos = new THREE.Vector3(0, -6.0, -14.2);
      this.npcs.ob.root.position.set(1.4, -6.0, -14.2);
      this.npcs.ob.root.rotation.y = 0;
      this._setWaypoint(meetPos);
      this.sound.playQuestComplete();
      this.ui.showToast('3 件零件全數集齊！', '回到 B1 織布機走廊入口（中庭北側）與 O.B. 會合展開護送！', 'shard', 4200);
      this.ui.setQuest(
        '零件集齊：前往 B1 護送 O.B.',
        '搭電梯回 B1，前往北側「織布機走廊入口」按 E 與 O.B. 會合，護送他穿越輻射走廊！',
        1,
        5
      );
    }
  }

  _startOBEscort() {
    this.player.clearKeys();
    this.escortActive = true;
    this.obStunTimer = 0;
    this.subStage = 's2_escort_ob';
    this.history = [];
    this.rewindCheckPoint = { pos: new THREE.Vector3(0, -6.0, -14.5), yaw: Math.PI, era: 'overload' };
    this._setWaypoint(new THREE.Vector3(0, -6.0, -51.8));
    this.radiationCd = 2.4;
    this.sound.playWarningBeep();
    this.ui.showToast('護送 O.B. 穿越織布機走廊！', '帶領 O.B. 沿走廊走到盡頭控制室；閃開橘紅地面輻射圈，若被擊中立即按 X 倒帶重試！', 'tva', 4400);
    this.ui.setQuest(
      '護送 O.B. 前往控制室',
      '帶領身後的 O.B. 穿過 B1 織布機走廊抵達盡頭控制室（遇輻射預警圈閃開或按 X 倒帶重做！）。',
      1,
      5
    );
  }

  _interactScene2Console(side) {
    if (this.consolesRepaired[side]) return;
    this.consolesRepaired[side] = true;
    this.sound.playStamp();
    const cx = side === 'left' ? -5.2 : 5.2;
    this.vfx.spawnBurst(new THREE.Vector3(cx, -4.6, -54.8), 0x52ffae, 18);
    this.vfx.spawnFloatingText(new THREE.Vector3(cx, -4.2, -54.8), side === 'left' ? '左側倍增器已鎖定！' : '右側防護閘已啟動！', '#52ffae');

    if (this.consolesRepaired.left && this.consolesRepaired.right) {
      this._triggerScene2LoomExplosion();
    } else {
      const otherX = side === 'left' ? 5.2 : -5.2;
      this._setWaypoint(new THREE.Vector3(otherX, -6.0, -53.2));
      this.ui.setQuest(
        '修復織布機控制台（1 / 2）',
        `再前往${side === 'left' ? '右側' : '左側'}控制台按 E 完成吞吐量倍增器啟動！`,
        1,
        5
      );
    }
  }

  _triggerScene2LoomExplosion() {
    this.subStage = 's2_explosion';
    this.escortActive = false;
    this._setWaypoint(null);
    this.player.clearKeys();
    this.world.setLoomOverload(2.4);
    this.world.triggerLoomExplosionFlash(2.2);
    this.sound.playLoomExplosion();
    this.ui.triggerScreenFlash();
    this.vfx.triggerHitstop(0.08, 0.65);
    this.player.setCutsceneCamera(new THREE.Vector3(0, -2.1, -46.5), new THREE.Vector3(0, -1.8, -74.0), true);

    this.ui.openDialogue(
      [
        {
          speaker: 'O.B.',
          text: '（盯著瘋狂爆表的指針驚呼）「倍增器啟動了——不，等等！新的分支生成速度比擴容快了十萬倍！防護罩撐不住了！！」'
        },
        {
          speaker: '莫比烏斯',
          text: '（轉頭對洛基大喊）「洛基！！光流正在把整座 TVA 扯成碎片——快抓住我們！！」'
        },
        {
          speaker: '旁白',
          text: '刺目的橘白強光席捲整座地下層！時間織布機徹底超載爆裂，莫比烏斯與 O.B. 化作漫天紛飛的時間絲線消散……唯獨洛基憑藉時間滑移被拋往未知的分支時間線。'
        }
      ],
      () => {
        this.loadScene(3, true);
      }
    );
  }

  // =========================================================================
  // 場景三：朋友們的人生（3A 莫比烏斯水上摩托車店 → 3B 希爾維 1982 小鎮餐廳）
  // =========================================================================
  _setupScene3MobiusJetSki() {
    this.friendSubScene = 'mobius';
    this.mobiusAwakened = false;
    this.sylvieAwakened = false;
    this.rewindUnlocked = true;

    this.world = buildMobiusJetSkiWorld(this.scene);
    this.ui.setChapterBadge('第五章 · 分支時間線：夕陽湖畔水上摩托車店');
    this.ui.setQuest(
      '尋找失散的朋友：莫比烏斯',
      '這條分支時間線裡，莫比烏斯正過著平凡人生！走向展示店與他對話並喚醒他的記憶（也可走到湖畔木棧碼頭欣賞水上摩托車）。',
      2,
      5
    );

    this._initPlayer(this.world.landmarks.lokiSpawn, 0, { outfit: 'agent' });

    const casualMobius = createCasualMobiusCharacter({ showNameplate: true });
    casualMobius.root.position.copy(this.world.landmarks.mobiusPos);
    casualMobius.root.rotation.y = Math.PI;
    this.scene.add(casualMobius.root);
    this.npcs = { casualMobius };

    this._setWaypoint(this.world.landmarks.mobiusPos);
    this.subStage = 's3_mobius_explore';
    this.ui.showToast('分支時間線 · 俄亥俄州克利夫蘭', '夕陽湖畔的食人魚水上摩托車專賣店——去找「唐（莫比烏斯）」對話！', 'normal', 4200);
  }

  _interactCasualMobius() {
    this.player.clearKeys();
    this.player.facePoint(this.world.landmarks.mobiusPos);
    faceTarget(this.npcs.casualMobius.root, this.player.position);
    this.player.setCutsceneCamera(new THREE.Vector3(-2.6, 2.3, 4.2), new THREE.Vector3(1.5, 1.5, 7.6), false);

    this.ui.openDialogue(
      [
        {
          speaker: '莫比烏斯',
          text: '（熱情迎上前，指了指身旁閃亮的水上摩托車）「歡迎光臨食人魚水上摩托車專賣店！我是唐——你看起來像個識貨的買家，想看看這台紅色流線款嗎？」'
        },
        {
          speaker: '洛基',
          text: '（看著完全不認得自己的摯友，眼底浮現一絲苦澀與溫柔）「……你真的在賣水上摩托車。而且還是離湖畔這麼近的地方。」',
          choices: [
            {
              label: '【訴說過去】「聽著，唐——在另一個世界裡，你叫莫比烏斯。你總是愛吃青檸派，桌裡藏滿水上摩托車雜誌，是我這輩子第一個真正的朋友。」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（愣了幾秒，眼神微微閃動）「莫比烏斯……奇怪，我不知道為什麼聽見『青檸派』時心口忽然一暖。你說的所有時間線……連這片夕陽湖畔都會一起消失嗎？」'
                }
              ]
            },
            {
              label: '【誠懇請求】「我從沒想過會拜託別人——但我救不了大家，需要把你們的時間氣場聚在一起。請你再相信我這一次。」',
              nextNodes: [
                {
                  speaker: '莫比烏斯',
                  text: '（靜靜盯著洛基真誠的雙眼，忽然笑出聲）「你這個人說話真奇怪……但我總覺得我以前早就答應過你無數次了。好吧，我跟你走一趟！」'
                }
              ]
            }
          ]
        },
        {
          speaker: '洛基',
          text: '（露出釋然微笑）「謝謝你，老朋友。接下來，我得去 1982 年的布羅克斯頓小鎮——找回唯一還記得這一切的人：希爾維！」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.mobiusAwakened = true;
        this.sound.playQuestComplete();
        this.ui.playSceneTransition('第五章 · 朋友人生（二）', '1982 布羅克斯頓小鎮：希爾維的復古餐廳', () => {
          if (!this.active || this.sceneIndex !== 3) return;
          this._setupScene3SylvieDiner();
        });
      }
    );
  }

  _setupScene3SylvieDiner() {
    this._teardownScene();
    this.sceneIndex = 3;
    this.friendSubScene = 'sylvie';
    this.vfx = new CombatVFX(this.scene);
    this._createWaypointBeacon(0x66f0a8);

    this.world = buildSylvieDinerWorld(this.scene);
    this.ui.setChapterMode(5);
    this.ui.setChapterBadge('第五章 · 1982 布羅克斯頓小鎮復古餐廳');
    this.ui.setQuest(
      '尋找希爾維：1982 小鎮餐廳',
      '走進溫馨的復古餐廳吧台前，按 E 與店員「希爾維」對話（也可欣賞左側發光點唱機）。',
      2,
      5
    );

    this._initPlayer(this.world.landmarks.lokiSpawn, Math.PI, { outfit: 'agent' });

    const dinerSylvie = createDinerSylvieCharacter({ showNameplate: true });
    dinerSylvie.root.position.copy(this.world.landmarks.sylviePos);
    dinerSylvie.root.rotation.y = 0;
    this.scene.add(dinerSylvie.root);
    this.npcs = { dinerSylvie };

    this._setWaypoint(this.world.landmarks.counterTalkPos);
    this.subStage = 's3_sylvie_explore';
  }

  _interactDinerSylvie() {
    this.player.clearKeys();
    this.player.facePoint(this.world.landmarks.sylviePos);
    faceTarget(this.npcs.dinerSylvie.root, this.player.position);
    this.player.setCutsceneCamera(new THREE.Vector3(3.4, 2.2, -1.6), new THREE.Vector3(0, 1.5, -6.5), false);

    this.ui.openDialogue(
      [
        {
          speaker: '希爾維',
          text: '（將點餐盤放下，抬頭看著推門而入的洛基，微微一笑）「終於找到這裡了啊，洛基。放心，跟莫比烏斯不一樣——我全都記得。點唱機裡還放著我最喜歡的歌。」'
        },
        {
          speaker: '洛基',
          text: '「希爾維，時間織布機炸毀後，所有的分支都開始枯萎消亡——包括這家小鎮餐廳！我需要你的力量，跟莫比烏斯和 O.B. 一起回到織布機爆炸前的那一刻！」'
        },
        {
          speaker: '希爾維',
          text: '（雙手撐在白色吧台上直視洛基）「先回答我一個問題，洛基。你拼了命穿越一條又一條時間線，究竟是為了拯救多元宇宙，還是……你只是無法忍受回到一個人？」',
          choices: [
            {
              label: '【坦白真心】「我承認！我不想再孤單一人……我想讓我的朋友們全都活下去，哪怕要我一次次重來！」',
              nextNodes: [
                {
                  speaker: '希爾維',
                  text: '（眼神徹底柔和下來，點頭微笑）「……這才是真正的你，洛基。不是為了王座，而是為了在乎的人。走吧，我們回去改寫這場結局。」'
                }
              ]
            },
            {
              label: '【守護承諾】「因為你教會我，每個人的選擇都值得被保護——這家餐廳、莫比烏斯的湖畔，我一個都不會放棄！」',
              nextNodes: [
                {
                  speaker: '希爾維',
                  text: '（解下黃色圍裙，眼裡閃過熟悉的碧綠堅定光芒）「好。既然你終於懂得守護比統治更難也更重要——那我陪你再戰一次。」'
                }
              ]
            }
          ]
        },
        {
          speaker: '旁白',
          text: '在這一刻，洛基徹底領悟了時間滑移的真諦：重點從來不是「哪個時間或地點」，而是「誰」在他心裡！翡翠光芒奔湧而出——洛基完全掌控了穿越時空的能力，帶著眾人回到織布機爆炸前！',
          onEnter: () => {
            this.sound.playBranchSplit();
            this.ui.triggerTimeSlipFlash('rewind');
          }
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.sylvieAwakened = true;
        this.loadScene(4, true);
      }
    );
  }

  // =========================================================================
  // 場景四：無數次失敗蒙太奇（重做加速、嘗試計數、數百年學習 → 無法為無限擴容）
  // =========================================================================
  _setupScene4Montage() {
    this.world = buildTvaComplexWorld(this.scene);
    this.world.elevator.snapToFloor('B1');
    this.currentEra = 'overload';
    this.world.setEraMode('overload');
    this.world.setLoomOverload(1.75);
    this.rewindUnlocked = true;

    this.montageLoop = 1;
    this.montageAttempts = 1;
    this.montageYearsText = '第 0 年 · 初次重來';
    this.montageAwaitingRewind = false;

    this.ui.setChapterBadge('第五章 · 無數次失敗蒙太奇（織布機控制室）');
    this._initPlayer(new THREE.Vector3(0, -6.0, -48.5), Math.PI, { outfit: 'agent' });

    const ob = createOBCharacter({ showNameplate: true });
    ob.root.position.set(-3.2, -6.0, -51.2);
    const mobius = createMobiusCharacter({ showNameplate: true });
    mobius.root.position.set(3.4, -6.0, -51.0);
    const sylvie = createSylvieCharacter({ showNameplate: true });
    sylvie.root.position.set(2.2, -6.0, -47.2);
    this.scene.add(ob.root, mobius.root, sylvie.root);
    this.npcs = { ob, mobius, sylvie };

    this._startMontageRound(1);
  }

  _startMontageRound(roundNum) {
    this.montageLoop = roundNum;
    this.montageAwaitingRewind = false;
    this.montageStepDone = { left: false, right: false, airlock: false };

    this.player.position.set(0, -6.0, -48.2);
    this.player.yaw = Math.PI;
    this.history = [];
    this.rewindCheckPoint = { pos: this.player.position.clone(), yaw: Math.PI, era: 'overload' };
    this.world.setSafeReferencePos(this.player.position);
    this.loki.root.position.copy(this.player.position);
    this.loki.root.rotation.y = Math.PI;
    this.world.setLoomOverload(1.5 + roundNum * 0.25);

    if (roundNum === 1) {
      this.montageAttempts = 1;
      this.montageYearsText = '第 0 年 · 初次重來';
      this.montageTimer = 15.0;
      this.montageTotal = 15.0;
      this.subStage = 's4_loop_active';
      this.ui.showTimeSlipCounter(true, {
        attempt: '第 1 次嘗試',
        years: '經過時間：0 年',
        status: '手忙腳亂校準倍增器中……'
      });
      this._setWaypoint(new THREE.Vector3(-5.2, -6.0, -53.2));
      this.ui.setQuest(
        '蒙太奇迴圈 1：啟動織布機倍增器',
        '倒數歸零前分別到左側、右側控制台按 E 啟動倍增器！',
        3,
        5
      );
      this.ui.showToast('第 1 次嘗試 · 倒數開始！', '快衝向左右兩側控制台按 E 校準吞吐量倍增器！', 'tva', 3200);
    } else if (roundNum === 2) {
      this.montageAttempts = 128;
      this.montageYearsText = '經過 14 年 · 熟記所有步驟';
      this.montageTimer = 13.0;
      this.montageTotal = 13.0;
      this.subStage = 's4_loop_active';
      this.ui.showTimeSlipCounter(true, {
        attempt: '第 128 次嘗試',
        years: '經過時間：14 年（動作加速！）',
        status: 'O.B.：「你怎麼背下了我整本技術手冊？！」'
      });
      this._setWaypoint(new THREE.Vector3(-5.2, -6.0, -53.2));
      this.ui.setQuest(
        '蒙太奇迴圈 2（第 128 次）：加速修復',
        '速度大幅提升！依序校準左台 → 右台 → 中央氣閘開關！',
        3,
        5
      );
      this.ui.showToast('第 128 次嘗試 · 經過 14 年！', '洛基已熟記每個按鈕與方程式，移動速度大幅提升！', 'shard', 3400);
    } else {
      this.montageAttempts = 14920;
      this.montageYearsText = '經過數百年 · 時間物理大師';
      this.montageTimer = 16.0;
      this.montageTotal = 16.0;
      this.subStage = 's4_loop_active';
      this.ui.showTimeSlipCounter(true, {
        attempt: '第 14,920 次嘗試',
        years: '經過時間：數百年後（完美精通）',
        status: '一氣呵成完成全部量子校準！'
      });
      this._setWaypoint(new THREE.Vector3(0, -6.0, -55.2));
      this.ui.setQuest(
        '蒙太奇迴圈 3（第 14,920 次）：完美啟動',
        '花上數百年精通一切力學！直奔前方中央氣閘開關按 E 一次完成完美發射！',
        3,
        5
      );
      this.ui.showToast('第 14,920 次嘗試 · 數百年後！', '數百年的反覆重來，你已能閉著眼完成這台機器——前往中央開關按 E！', 'shard', 3800);
    }
  }

  _triggerMontageExplosion(reasonText) {
    if (this.montageAwaitingRewind) return;
    this.montageAwaitingRewind = true;
    this.subStage = 's4_wait_rewind';
    this.world.triggerLoomExplosionFlash(2.0);
    this.sound.playLoomExplosion();
    this.ui.triggerScreenFlash();
    this.vfx.triggerHitstop(0.06, 0.45);
    this.ui.showBossBar(false);
    this.ui.showTimeSlipCounter(true, {
      attempt: `第 ${this.montageAttempts.toLocaleString()} 次嘗試 — 失敗`,
      years: this.montageYearsText,
      status: '💥 織布機超載爆炸！請按【X 鍵】倒帶重來！'
    });
    this.ui.showToast('💥 織布機再次爆炸！', `${reasonText} 快按下【X 鍵】倒帶回幾秒前，再試一次！`, 'alert', 5200);
    this.ui.setQuest(
      '失敗——按 X 鍵倒帶重來！',
      '按下【X 鍵】（或點擊底部 X 鍵格）時間滑移回幾秒前加速重做！',
      3,
      5
    );
  }

  _advanceMontageLoop() {
    this.montageAwaitingRewind = false;
    if (this.montageLoop === 1) {
      this._startMontageRound(2);
    } else if (this.montageLoop === 2) {
      this._startMontageRound(3);
    } else {
      this._startMontageRound(3);
    }
  }

  _completeMontageRealization() {
    this.subStage = 's4_realization';
    this.ui.showBossBar(false);
    this.player.clearKeys();
    this.world.triggerLoomExplosionFlash(1.6);
    this.sound.playLoomExplosion();
    this.ui.triggerScreenFlash();

    this.ui.showTimeSlipCounter(true, {
      attempt: '第 14,920 次嘗試 · 完美運作卻仍爆裂',
      years: '分支數：∞ ／ 倍增器上限：100%',
      status: '「你無法按比例放大無限（You can’t scale for infinity）」'
    });

    this.ui.openDialogue(
      [
        {
          speaker: 'O.B.',
          text: '（震驚得說不出話）「你只花三秒就把幾百年的時間力學方程全都校正完美了……機器完美啟動了！可是……為什麼織布機還是爆了？！」'
        },
        {
          speaker: 'O.B.',
          text: '（盯著跳出無限大符號 ∞ 的螢幕，聲音顫抖）「……天啊。問題不在機器，也不在你。當分支變成『無限多』時，沒有任何擴容裝置裝得下無限！不管你重來幾百萬次、花上幾千年，結果永遠都會爆炸！」'
        },
        {
          speaker: '莫比烏斯',
          text: '（看著滿眼疲憊卻依然站得筆直的洛基）「洛基……你到底重來了幾次？你在這裡困了幾百年嗎？」'
        },
        {
          speaker: '洛基',
          text: '（低頭凝視掌心流轉的翠綠光華，終於明白真正的答案）「……不是織布機壞了，是這個設計本身就逼我們在毀滅與囚籠之間二選一。如果要改變結局，我得滑移得更早——回到時間盡頭城堡的那一晚！」'
        }
      ],
      () => {
        this.subStage = 's4_ready_citadel';
        const portalPos = new THREE.Vector3(0, -6.0, -51.5);
        this.citadelPortalMesh = createTvaTimedoorMesh();
        this.citadelPortalMesh.group.position.copy(portalPos);
        this.scene.add(this.citadelPortalMesh.group);
        this._setWaypoint(portalPos);
        this.sound.playTimedoor();
        this.ui.showToast('翡翠時間裂隙已開啟！', '按【X 鍵】或走進前方時間門按【E】，滑移回「時間盡頭城堡」！', 'shard', 4600);
        this.ui.setQuest(
          '滑移回時間盡頭城堡',
          '按下【X 鍵】或靠近中央時間門按【E】，回到希爾維動手前的那一瞬間！',
          3,
          5
        );
      }
    );
  }

  // =========================================================================
  // 場景五：最後的選擇（時間盡頭城堡 — 拒絕奪走自由，走向織布機！）
  // =========================================================================
  _setupScene5FinalChoice() {
    this.world = buildCitadelWorld(this.scene);
    this.rewindUnlocked = true;
    this.citadelRewoundOnce = false;

    this.ui.setChapterBadge('第五章 · 終幕：時間盡頭城堡（最後的選擇）');
    this.ui.setQuest(
      '最後的選擇：回到原點',
      '走上前面對希爾維與遺留之人（可按 X 倒帶或按 E 介入），做出決定所有宇宙命運的抉擇！',
      4,
      5
    );

    this._initPlayer(new THREE.Vector3(0, 0, 8.2), Math.PI, { outfit: 'agent' });

    const sylvie = createSylvieCharacter({ showNameplate: true });
    sylvie.root.position.set(1.8, 0, -5.2);
    sylvie.root.rotation.y = Math.PI + 0.35;

    const hwr = createHeWhoRemainsCharacter({ showNameplate: true });
    hwr.root.position.copy(this.world.landmarks.hwrSeatPos);
    hwr.setSitting(true);

    this.scene.add(sylvie.root, hwr.root);
    this.npcs = { sylvie, hwr };

    this._setWaypoint(new THREE.Vector3(0, 0, -4.8));
    this.subStage = 's5_intervene';
    this.ui.showToast('已滑移回「時間盡頭城堡」！', '希爾維正要刺向遺留之人——走上前按 E 或直接按 X 倒帶介入！', 'shard', 4400);
  }

  _triggerCitadelFreezeDialogue() {
    this.player.clearKeys();
    this.subStage = 's5_dialogue';
    this.sound.playBranchSplit();
    this.vfx.spawnShockwave(new THREE.Vector3(0, 0.8, -6.5), 6.2, 0xffd268, 0.6);
    this.player.setCutsceneCamera(new THREE.Vector3(-4.2, 2.5, -0.8), new THREE.Vector3(0, 1.6, -9.5), false);

    this.ui.openDialogue(
      [
        {
          speaker: '遺留之人',
          text: '（輕輕彈指，金光將希爾維凝滯在原地，微笑望向喘息的洛基）「噢，太精彩了！你真的花了數百年學會時間滑移，一次又一次試著修好我設計好的保險裝置——『時間織布機』。」'
        },
        {
          speaker: '洛基',
          text: '（目光銳利如刃）「那台織布機根本不是用來容納多元宇宙的！它是一個保險絲——只要分支出現，它就故意超載、毀掉一切分支，強迫只剩你的神聖時間線！」'
        },
        {
          speaker: '遺留之人',
          text: '（攤開雙手，語氣冰冷卻帶著挑釁）「沒錯。現在方程式只剩最後一個解：親手殺死希爾維，讓我活著維持秩序——否則一切都會灰飛煙滅。你不是一直想要王座嗎？選吧，洛基！」',
          choices: [
            {
              label: '【拒絕奪走自由】「我不會殺死希爾維，也不會毀掉所有人的自由意志！如果方程式是錯的——我就親手打破方程式、摧毀織布機！」',
              onSelect: () => {
                this.stats.finalChoice = '打破方程式・摧毀織布機';
              },
              nextNodes: [
                {
                  speaker: '遺留之人',
                  text: '（笑容瞬間收斂，眼神閃過一絲真正的震驚）「……打破織布機？那樣所有失去支撐的分支都會瞬間枯萎死去！沒有神能獨自扛起無限的時間線！」'
                }
              ]
            },
            {
              label: '【承擔神之重任】「你說沒有第三條路？錯了——我曾經只想搶王座，如今我知道真正的王座是什麼。讓我來代替織布機！」',
              onSelect: () => {
                this.stats.finalChoice = '代替織布機・守護所有人';
              },
              nextNodes: [
                {
                  speaker: '遺留之人',
                  text: '（緩緩靠回椅背，輕嘆一聲）「……以你自己的自由，換取所有人的自由？惡作劇之神，這可是一條永遠無法回頭的孤獨王座啊。」'
                }
              ]
            }
          ]
        },
        {
          speaker: '洛基',
          text: '（站起身，翠綠神光在掌心溫柔卻無比堅定地燃起）「我知道。大多數的使命都是沉重的負擔——但我早已做出選擇。我要回到織布機走廊，向朋友們告別。」'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 's5_walk_loom';
        const portalPos = new THREE.Vector3(0, 0, -1.2);
        this.loomExitPortal = createTvaTimedoorMesh();
        this.loomExitPortal.group.position.copy(portalPos);
        this.scene.add(this.loomExitPortal.group);
        this._setWaypoint(portalPos);
        this.sound.playTimedoor();
        this.ui.showToast('命運已定：走向織布機！', '走向中央發光時間門按【E】，踏向終章《時間之神》！', 'shard', 4600);
        this.ui.setQuest(
          '走向時間織布機（銜接終章）',
          '走進城堡大廳中央的發光時間門按 E，回到織布機走廊迎向最終抉擇！',
          4,
          5
        );
      }
    );
  }

  // =========================================================================
  // 鍵盤、技能與互動接口（與 Chapter4Manager 完全一致）
  // =========================================================================
  setKey(code, pressed) {
    if (this.player) this.player.setKey(code, pressed);
  }

  clearKeys() {
    if (this.player) this.player.clearKeys();
  }

  triggerSkill(key) {
    if (!this.active || !this.player) return;
    if (key === 'X') {
      this.triggerTimeSlipRewind(false);
    } else if (key === '1') {
      this.player.castCloneOrSwap(this.scene);
    } else if (key === '3') {
      this.player.castInvisibility();
    } else if (key === 'Q') {
      this.player.castTelekinesis();
    }
  }

  _openTvaElevator(playerFloorId) {
    if (!this.world || !this.world.elevator) return;
    const elev = this.world.elevator;
    if (elev.isBusy()) return;

    this.player.clearKeys();
    this.ui.openElevatorModal(this.world.floors, playerFloorId, (targetFloor) => {
      if (!targetFloor || !this.world || !this.world.elevator) return;
      if (targetFloor.id === playerFloorId) return;

      const curFloorObj = this.world.floors.find((f) => f.id === playerFloorId) || this.world.floors[1];
      if (elev.currentFloorId !== playerFloorId) elev.snapToFloor(playerFloorId);

      this.player.clearKeys();
      this.player.position.set(0, curFloorObj.y, 0.25);
      this.player.yaw = 0;
      this.loki.root.position.copy(this.player.position);
      this.world.setSafeReferencePos(this.player.position);

      this.sound.playElevatorMove();
      elev.rideToFloor(targetFloor, {
        carryPlayer: true,
        onArrive: (fl) => {
          this.sound.playElevatorChime();
          this.player.position.set(0, fl.y, 2.95);
          this.loki.root.position.copy(this.player.position);
          this.world.setSafeReferencePos(this.player.position);
          this.history = [];
          this.rewindCheckPoint = { pos: this.player.position.clone(), yaw: this.player.yaw, era: this.currentEra };
          this.ui.showToast(`已抵達 ${fl.code} · ${fl.name}`, fl.desc, 'tva', 2600);
        }
      });
    });
  }

  getNearbyInteractable() {
    if (!this.active || !this.player) return null;
    const p = this.player.position;

    // 多層 TVA 總部中央玻璃電梯（場景一、二、四通用）
    if (this.world && this.world.isTvaComplex && this.world.elevator && !this.world.elevator.isBusy()) {
      const floorId = this.world.getCurrentFloorId(p.y);
      const callPt = this.world.elevatorCallPoints.find((c) => c.floorId === floorId);
      if (callPt && Math.hypot(p.x - callPt.pos.x, p.z - callPt.pos.z) < 3.4) {
        return {
          label: `搭乘 TVA 中央玻璃電梯（目前 ${floorId}，可前往 B1 / 1F / 2F / 3F）`,
          action: () => this._openTvaElevator(floorId)
        };
      }
    }

    // 場景一互動
    if (this.sceneIndex === 1) {
      if ((this.subStage === 's1_find_ob' || this.subStage === 's1_past_ob') && p.distanceTo(this.world.landmarks.obNpcPos) < 4.2) {
        return {
          label: this.subStage === 's1_past_ob' ? '與 400 年前的過去 O.B. 對話（時間悖論）' : '與 B1 工作坊的 O.B. 對話',
          action: () => this._interactScene1OB()
        };
      }
      if (this.subStage === 's1_future_practice') {
        return {
          label: '按 X 鍵（或按 E）發動主動時間滑移倒帶，返回現在的 TVA！',
          action: () => this.triggerTimeSlipRewind(false)
        };
      }
    }

    // 場景二互動
    if (this.sceneIndex === 2) {
      if (this.subStage === 's2_collect_parts') {
        for (const pk of this.partPickups) {
          if (pk.collected) continue;
          if (p.distanceTo(pk.pos) < 3.4) {
            return {
              label: `拾取搶修零件：${pk.name}`,
              action: () => {
                pk.collected = true;
                pk.group.visible = false;
                this.partsCollected += 1;
                this.sound.playShardCollect();
                this.vfx.spawnBurst(new THREE.Vector3(pk.pos.x, pk.pos.y + 1.0, pk.pos.z), 0x52ffae, 18);
                this.ui.showToast(`已取得：${pk.name}（${this.partsCollected} / 3）`, '繼續收集其餘零件！', 'shard', 2800);
                this._updateScene2PartQuest();
              }
            };
          }
        }
      }
      if (this.subStage === 's2_meet_ob_escort' && p.distanceTo(this.npcs.ob.root.position) < 4.2) {
        return {
          label: '與 O.B. 會合，展開穿越輻射走廊的護送任務！',
          action: () => this._startOBEscort()
        };
      }
      if (this.subStage === 's2_repair_consoles') {
        if (!this.consolesRepaired.left && Math.hypot(p.x + 5.2, p.z + 54.8) < 3.5 && Math.abs(p.y + 6.0) < 1.5) {
          return { label: '安裝並校準左側「吞吐量倍增器控制台」', action: () => this._interactScene2Console('left') };
        }
        if (!this.consolesRepaired.right && Math.hypot(p.x - 5.2, p.z + 54.8) < 3.5 && Math.abs(p.y + 6.0) < 1.5) {
          return { label: '啟動右側「防爆氣閘與能量分流台」', action: () => this._interactScene2Console('right') };
        }
      }
    }

    // 場景三互動
    if (this.sceneIndex === 3) {
      if (this.friendSubScene === 'mobius') {
        if (p.distanceTo(this.world.landmarks.mobiusPos) < 4.2) {
          return { label: '與「唐（莫比烏斯）」對話，喚醒老友記憶', action: () => this._interactCasualMobius() };
        }
        if (p.z < -16.5) {
          return {
            label: '欣賞湖畔夕陽與漂浮的水上摩托車',
            action: () => {
              this.ui.showToast('莫比烏斯的夢想', '「他一輩子都盯著水上摩托車雜誌，終於在這條時間線親眼看見了湖面上的夕陽。」', 'normal', 3800);
            }
          };
        }
      } else if (this.friendSubScene === 'sylvie') {
        if (p.distanceTo(this.world.landmarks.counterTalkPos) < 4.0) {
          return { label: '在吧台前與「希爾維（店員）」對話', action: () => this._interactDinerSylvie() };
        }
        if (Math.hypot(p.x + 9.0, p.z + 4.0) < 3.2) {
          return {
            label: '聆聽復古發光點唱機',
            action: () => {
              this.sound.playClick();
              this.ui.showToast('1982 布羅克斯頓小鎮點唱機', '暖黃的燈管閃爍著，這份平凡而自由的安寧，正是希爾維努力爭取的人生。', 'normal', 3400);
            }
          };
        }
      }
    }

    // 場景四蒙太奇互動
    if (this.sceneIndex === 4) {
      if (this.subStage === 's4_loop_active') {
        if (this.montageLoop < 3) {
          if (!this.montageStepDone.left && Math.hypot(p.x + 5.2, p.z + 54.8) < 3.6) {
            return {
              label: `校準左側控制台（第 ${this.montageAttempts} 次嘗試）`,
              action: () => {
                this.montageStepDone.left = true;
                this.sound.playStamp();
                this.vfx.spawnBurst(new THREE.Vector3(-5.2, -4.6, -54.8), 0x52ffae, 16);
                this._setWaypoint(new THREE.Vector3(5.2, -6.0, -53.2));
              }
            };
          }
          if (this.montageStepDone.left && !this.montageStepDone.right && Math.hypot(p.x - 5.2, p.z + 54.8) < 3.6) {
            return {
              label: `校準右側控制台（第 ${this.montageAttempts} 次嘗試）`,
              action: () => {
                this.montageStepDone.right = true;
                this.sound.playStamp();
                this.vfx.spawnBurst(new THREE.Vector3(5.2, -4.6, -54.8), 0x52ffae, 16);
                if (this.montageLoop === 1) {
                  this._triggerMontageExplosion('時間倍增器來不及同步！');
                } else {
                  this._setWaypoint(new THREE.Vector3(0, -6.0, -55.2));
                }
              }
            };
          }
          if (this.montageLoop === 2 && this.montageStepDone.right && Math.hypot(p.x, p.z + 55.2) < 3.4) {
            return {
              label: '啟動中央防爆氣閘發射倍增器！',
              action: () => {
                this.montageStepDone.airlock = true;
                this.sound.playStamp();
                this._triggerMontageExplosion('分支數量瞬間突破無限大上限！');
              }
            };
          }
        } else if (Math.hypot(p.x, p.z + 55.2) < 3.8) {
          return {
            label: '【數百年精通】一鍵完成全系統量子校準並啟動織布機！',
            action: () => this._completeMontageRealization()
          };
        }
      } else if (this.subStage === 's4_wait_rewind') {
        return {
          label: '按【X 鍵】（或按 E）發動時間滑移倒帶重做！',
          action: () => this.triggerTimeSlipRewind(false)
        };
      } else if (this.subStage === 's4_ready_citadel' && Math.hypot(p.x, p.z + 51.5) < 3.6) {
        return {
          label: '踏入翡翠時間門，滑移回「時間盡頭城堡」！',
          action: () => this.loadScene(5, true)
        };
      }
    }

    // 場景五最後選擇互動
    if (this.sceneIndex === 5) {
      if (this.subStage === 's5_intervene' && p.distanceTo(new THREE.Vector3(0, 0, -5.2)) < 4.5) {
        return {
          label: '介入希爾維與遺留之人的對峙（做出最後選擇）',
          action: () => this._triggerCitadelFreezeDialogue()
        };
      }
      if (this.subStage === 's5_walk_loom' && p.distanceTo(new THREE.Vector3(0, 0, -1.2)) < 3.6) {
        return {
          label: '踏入時間門，走向織布機走廊（完成第五章，迎向終章！）',
          action: () => {
            this.sound.playTimedoor();
            if (this.onChapterComplete) this.onChapterComplete(this.stats);
          }
        };
      }
    }

    return null;
  }

  update(dt) {
    if (!this.active) return;

    if (this.vfx && this.vfx.hitstopTimer > 0) {
      this.vfx.hitstopTimer = Math.max(0, this.vfx.hitstopTimer - dt);
      this.vfx.update(dt * 0.25);
      return;
    }

    this.elapsed += dt;
    if (this.rewindCd > 0) this.rewindCd = Math.max(0, this.rewindCd - dt);
    if (this.world && this.world.update) this.world.update(dt, this.elapsed, this.player);
    if (this.vfx) this.vfx.update(dt);

    if (this.citadelPortalMesh) this.citadelPortalMesh.update(this.elapsed);
    if (this.loomExitPortal) this.loomExitPortal.update(this.elapsed);

    // 倒帶殘影淡出
    for (let i = this.ghostTrails.length - 1; i >= 0; i--) {
      const gt = this.ghostTrails[i];
      gt.age += dt;
      if (gt.age >= gt.duration) {
        if (gt.mesh.parent) gt.mesh.parent.remove(gt.mesh);
        this.ghostTrails.splice(i, 1);
      } else {
        gt.mesh.material.opacity = (1 - gt.age / gt.duration) * 0.65;
        gt.mesh.scale.y = 1 + (gt.age / gt.duration) * 0.3;
      }
    }

    if (this.waypointGroup && this.waypointGroup.visible) {
      this.waypointDiamond.rotation.y = this.elapsed * 2.5;
      this.waypointDiamond.position.y = 2.9 + Math.sin(this.elapsed * 3.6) * 0.22;
      this.waypointRing.scale.setScalar(1 + Math.sin(this.elapsed * 4.2) * 0.08);
    }

    const canMove = !this.ui.dialogueActive && !this.ui.elevatorActive;
    if (this.player) {
      // 場景四蒙太奇加速重做感受（第 2、3 輪移動更快！）
      const speedMul = this.sceneIndex === 4 && this.subStage === 's4_loop_active'
        ? (this.montageLoop === 3 ? 1.48 : this.montageLoop === 2 ? 1.28 : 1.0)
        : 1.0;
      this.player.update(dt * speedMul, canMove);

      // 記錄歷史軌跡供 X 鍵倒帶使用
      if (canMove) {
        this.historySampleTimer += dt;
        if (this.historySampleTimer >= 0.14) {
          this.historySampleTimer = 0;
          this._recordHistorySnapshot();
        }
      }

      this.ui.updateChapter5Skills({
        rewindUnlocked: this.rewindUnlocked,
        rewindCd: this.rewindCd,
        rewindMaxCd: this.rewindMaxCd,
        rewindUrgent: this.montageAwaitingRewind || this.subStage === 's1_future_practice',
        cloneActive: Boolean(this.player.clone),
        cloneTimer: this.player.clone ? this.player.clone.timer : 0,
        cloneCd: this.player.cloneCd,
        cloneMaxCd: this.player.cloneMaxCd,
        invisTimer: this.player.invisTimer,
        invisCd: this.player.invisCd,
        invisMaxCd: this.player.invisMaxCd,
        tkCd: this.player.tkCd,
        tkMaxCd: this.player.tkMaxCd
      });

      if (this.world && this.world.isTvaComplex && this.world.getCurrentZoneName) {
        const eraLabel = this.currentEra === 'past'
          ? '過去 TVA'
          : this.currentEra === 'future'
            ? '未來 TVA'
            : this.currentEra === 'overload'
              ? '織布機警報'
              : '現在 TVA';
        const badge = `第五章（${eraLabel}）· ${this.world.getCurrentZoneName(this.player.position)}`;
        if (badge !== this.lastZoneBadge) {
          this.lastZoneBadge = badge;
          this.ui.setChapterBadge(badge);
        }
      }
    }

    // 場景一：前往 B1 找 O.B. 途中持續失控在過去／現在之間拉扯！
    if (this.sceneIndex === 1 && this.subStage === 's1_find_ob' && canMove) {
      if (this.player.position.y < -3.0) {
        this._setWaypoint(this.world.landmarks.obNpcPos);
      }
      this.autoSlipTimer -= dt;
      if (this.autoSlipTimer <= 1.4 && !this.slipWarningShown) {
        this.slipWarningShown = true;
        this.sound.playWarningBeep();
        this.vfx.spawnFloatingText(this.player.position, '⚠ 時空拉扯感襲來……', '#ffd666');
      }
      if (this.autoSlipTimer <= 0) {
        this.autoSlipTimer = 8.5;
        this.slipWarningShown = false;
        const nextEra = this.currentEra === 'present' ? 'past' : 'present';
        this._triggerInvoluntarySlip(
          nextEra,
          nextEra === 'past' ? '時空劇烈震盪，你被拉回過去的 TVA！' : '一陣反彈將你拽回現在的 TVA！'
        );
      }
    }

    // 場景二：零件動畫、時間輻射衝擊波預警、與 O.B. 護送跟隨！
    if (this.sceneIndex === 2) {
      for (const pk of this.partPickups) {
        if (pk.collected) continue;
        pk.group.position.y = pk.pos.y + 1.05 + Math.sin(this.elapsed * 3.0) * 0.18;
        pk.core.rotation.y += dt * 2.2;
        pk.ring.rotation.z += dt * 1.6;
      }

      if (canMove && (this.subStage === 's2_collect_parts' || this.subStage === 's2_escort_ob')) {
        if (this.pendingRadiation) {
          this.pendingRadiation.timer -= dt;
          if (this.pendingRadiation.timer <= 0) {
            const rp = this.pendingRadiation.pos;
            this.sound.playThunder();
            this.vfx.spawnShockwave(rp, 3.8, 0xff6b24, 0.5);
            this.vfx.spawnBurst(new THREE.Vector3(rp.x, rp.y + 0.6, rp.z), 0xffa038, 16);
            if (Math.hypot(this.player.position.x - rp.x, this.player.position.z - rp.z) < 2.9 && Math.abs(this.player.position.y - rp.y) < 2.2) {
              this.player.takeDamage(22, new THREE.Vector3(this.player.position.x - rp.x, 0, this.player.position.z - rp.z));
              this.ui.showToast('遭到時間輻射震盪波！', '可按【X 鍵】立即倒帶回到衝擊前並恢復生命值！', 'alert', 2800);
            }
            if (this.escortActive && this.npcs.ob && Math.hypot(this.npcs.ob.root.position.x - rp.x, this.npcs.ob.root.position.z - rp.z) < 3.0) {
              this.obStunTimer = 3.2;
              this.vfx.spawnFloatingText(this.npcs.ob.root.position, 'O.B. 被震暈！按 X 倒帶！', '#ff8040');
              this.ui.showToast('O.B. 遭到輻射波震擊！', '按【X 鍵】倒帶重來這段走廊，或稍等 O.B. 恢復！', 'alert', 3200);
            }
            this.pendingRadiation = null;
          }
        } else {
          this.radiationCd -= dt;
          if (this.radiationCd <= 0) {
            this.radiationCd = this.escortActive ? 4.4 : 7.8;
            const rp = new THREE.Vector3(
              this.player.position.x + (Math.random() - 0.5) * (this.escortActive ? 1.8 : 4.2),
              this.player.position.y,
              this.player.position.z + (this.escortActive ? -2.2 : (Math.random() - 0.5) * 4.2)
            );
            this.vfx.spawnCircleWarning(rp, 2.9, 1.9, 0xff6218);
            this.pendingRadiation = { pos: rp, timer: 1.9 };
          }
        }
      }

      // 護送 O.B. 跟隨移動邏輯
      if (this.escortActive && this.npcs.ob && canMove) {
        if (this.obStunTimer > 0) {
          this.obStunTimer = Math.max(0, this.obStunTimer - dt);
        } else {
          const targetOb = new THREE.Vector3(this.player.position.x, -6.0, Math.min(-14.0, this.player.position.z + 2.1));
          const toOb = new THREE.Vector3().subVectors(targetOb, this.npcs.ob.root.position).setY(0);
          const d = toOb.length();
          let spd = 0;
          if (d > 0.7) {
            toOb.normalize();
            spd = Math.min(5.2, d * 2.4);
            this.npcs.ob.root.position.addScaledVector(toOb, spd * dt);
            this.npcs.ob.root.rotation.y = Math.atan2(toOb.x, toOb.z);
          }
          animateHumanoidWalk(this.npcs.ob, dt, spd, this.elapsed);

          // 抵達織布機控制室！
          if (this.player.position.z <= -50.2 && this.npcs.ob.root.position.z <= -47.5) {
            this.escortActive = false;
            this.subStage = 's2_repair_consoles';
            this.sound.playQuestComplete();
            this._setWaypoint(new THREE.Vector3(-5.2, -6.0, -53.2));
            this.ui.showToast('成功護送 O.B. 抵達控制室！', '立刻操作左右兩側控制台（按 E）啟動吞吐量倍增器！', 'shard', 4000);
            this.ui.setQuest(
              '修復織布機控制台（0 / 2）',
              '分別前往控制室左側與右側控制台按 E，安裝倍增器並開啟氣閘！',
              1,
              5
            );
          }
        }
      }
    }

    // 場景四蒙太奇倒數計時
    if (this.sceneIndex === 4 && this.subStage === 's4_loop_active' && canMove) {
      this.montageTimer = Math.max(0, this.montageTimer - dt);
      this.ui.showBossBarCountdown(
        `織布機超載倒數（第 ${this.montageAttempts.toLocaleString()} 次嘗試）`,
        this.montageTimer,
        this.montageTotal
      );
      if (this.montageTimer <= 0) {
        this._triggerMontageExplosion('時間歸零，來不及完成校準！');
      }
    }

    // 待機動畫
    Object.values(this.npcs).forEach((npc) => {
      if (!npc || !npc.pelvisGroup || npc.isSitting) return;
      if (this.escortActive && npc === this.npcs.ob) return;
      animateHumanoidWalk(npc, dt, 0, this.elapsed);
    });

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
