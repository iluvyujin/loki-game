import * as THREE from 'three';
import { animateHumanoidWalk } from './characters.js';
import { CombatVFX } from './chapter2Combat.js';
import {
  createMobiusCharacter,
  createOBCharacter,
  createSylvieCharacter,
  createTvaLokiCharacter
} from './chapter4Characters.js';
import { Chapter4Player } from './chapter4Combat.js';
import { buildTvaComplexWorld } from './tvaComplexWorld.js';
import { createGodOfTimeLokiCharacter } from './skins.js';
import {
  buildEndOfTimeBranchesWorld,
  buildLoomGangwayWorld
} from './finaleWorlds.js';

function faceTarget(obj, targetPos) {
  const dx = targetPos.x - obj.position.x;
  const dz = targetPos.z - obj.position.z;
  if (dx * dx + dz * dz > 0.0001) {
    obj.rotation.y = Math.atan2(dx, dz);
  }
}

const FINALE_CLOSING_LINES = [
  {
    tag: '終章 · 翡翠世界樹綻放',
    text: '萬千瀕死的時間分支在洛基掌心重新燃起璀璨生機，盤旋向上、舒展枝葉，化作支撐整個多元宇宙的參天「世界樹（Yggdrasil）」。'
  },
  {
    tag: '終章 · 自由的新紀元',
    text: 'TVA 改組為守護萬千分支的守望者；莫比烏斯站在金色夕陽湖畔，望見屬於自己與水上摩托車的新生活；希爾維抬頭仰望星空，露出自由而安定的微笑。'
  },
  {
    tag: '終章 · 時間之神',
    text: '在約頓海姆風雪中被藏起的孩子，走過金宮陰影、王座野心、紐約敗退與數百年重來——此刻他戴上彎角金盔端坐王座，不再為統治任何人，而是親手守護每一個故事。'
  },
  {
    tag: '全劇終 · 榮耀的使命',
    text: '「為了你。為了我們所有人。」——洛基：時間之神，永恆守望。'
  }
];

/**
 * =========================================================================
 * 終章完整管理器：《時間之神（God of Time）》
 * 1. 告別與走出織布機走廊：向莫比烏斯、希爾維、O.B. 道別，推開 B1 防爆氣閘大門，蛻變時間之神長袍＋彎角頭盔！
 * 2. 摧毀時間織布機：獨自迎著時間輻射踏上長天橋，以三段翡翠神力爆發親手震碎旋轉巨環！
 * 3. 親手握住瀕死分支：一條一條走近並握住 6 條瀕死時間分支，分支重綻翡翠金光＋閃回人生片段字幕＋配樂層層推至最高潮！
 * 4. 坐上王座與世界樹綻放：步上星光階梯、坐上時間盡頭王座、世界樹參天綻放、鏡頭莊嚴拉遠、全劇終畫面（銜接世界樹自由模式）！
 * =========================================================================
 */
export class Chapter6Manager {
  constructor({ camera, domElement, ui, sound, music = null, onChapterComplete }) {
    this.camera = camera;
    this.domElement = domElement;
    this.ui = ui;
    this.sound = sound;
    this.music = music;
    this.onChapterComplete = onChapterComplete;

    this.scene = new THREE.Scene();
    this.active = false;
    this.sceneIndex = 1; // 1..4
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

    // 場景二：摧毀織布機蓄力段數 (0..3)
    this.loomStrikeCount = 0;
    this.loomDestroyed = false;

    // 場景三：握住 6 條瀕死分支進度
    this.revivedCount = 0;
    this.branchHoldTimer = 0;

    // 場景四：登基世界樹結尾演出
    this.throneSeated = false;
    this.finaleSubtitleActive = false;
    this.finaleLineIndex = 0;
    this.finaleLineTimer = 0;
    this.finaleLineDuration = 5.4;
    this.cinematicTime = 0;

    this.stats = {
      branchesSaved: 6,
      finalTitle: '時間之神 · 故事守護者',
      farewellQuote: '為了你，為了我們所有人。'
    };
  }

  start(startScene = 1) {
    this.active = true;
    this.finaleSubtitleActive = false;
    this.throneSeated = false;
    this.revivedCount = 0;
    this.loomStrikeCount = 0;
    this.loomDestroyed = false;

    if (this.music) {
      this.music.setClimaxLevel(0.25);
    }

    this.ui.setChapterMode(6);
    this.ui.showHud(true);
    this.ui.showBossBar(false);
    this.ui.showFlightHud(false);
    const target = Math.max(1, Math.min(4, startScene));
    this.loadScene(target, false);
  }

  stop() {
    this.active = false;
    this.finaleSubtitleActive = false;
    this.ui.showPrologue(false);
    this.ui.showBossBar(false);
    this.ui.showFlashbackBanner(false);
    this.ui.setSkillBarVisible(true);
    this._teardownScene();
  }

  _teardownScene() {
    this.ui.showBossBar(false);
    this.ui.showFlashbackBanner(false);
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
    this.waypointGroup = null;
  }

  _createWaypointBeacon(colorHex = 0x52ffae) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.24, 32),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 1),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 1.45,
        roughness: 0.14
      })
    );
    diamond.position.y = 3.1;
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

  _initPlayer(spawnPos, yaw, { useGodOfTime = false, auraLevel = 0.7 } = {}) {
    if (useGodOfTime) {
      this.loki = createGodOfTimeLokiCharacter({ showAura: true });
      this.loki.setGodAura(auraLevel);
    } else {
      this.loki = createTvaLokiCharacter({ initialOutfit: 'agent' });
    }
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
  }

  loadScene(index, withTransition = true) {
    const titles = {
      1: { sub: '終章 · 第一幕', main: '最後的告別：走向織布機走廊' },
      2: { sub: '終章 · 第二幕', main: '時間輻射天橋：親手摧毀織布機' },
      3: { sub: '終章 · 第三幕', main: '翡翠神力：親手握住萬千瀕死分支' },
      4: { sub: '終章 · 登基', main: '世界樹綻放：時間之神王座' }
    };
    const info = titles[index] || titles[1];

    const doLoad = () => {
      if (!this.active) return;
      this._teardownScene();
      this.sceneIndex = index;
      this.elapsed = 0;
      this.finaleSubtitleActive = false;

      this.vfx = new CombatVFX(this.scene);
      this._createWaypointBeacon(0x52ffae);

      this.ui.setChapterMode(6);
      this.ui.showHud(true);
      this.ui.setSkillBarVisible(index === 2 || index === 3);

      if (index === 1) this._setupScene1Farewell();
      else if (index === 2) this._setupScene2DestroyLoom();
      else if (index === 3) this._setupScene3HoldBranches();
      else if (index === 4) this._setupScene3HoldBranches(true);
    };

    if (withTransition) {
      this.ui.playSceneTransition(info.sub, info.main, doLoad);
    } else {
      doLoad();
      this.ui.showToast(`${info.sub}：${info.main}`, '終章《時間之神》——親手書寫洛基最後一步！', 'shard', 3800);
    }
  }

  // =========================================================================
  // 終章第一幕：告別莫比烏斯與希爾維，走出織布機走廊氣閘門
  // =========================================================================
  _setupScene1Farewell() {
    this.world = buildTvaComplexWorld(this.scene);
    this.world.elevator.snapToFloor('B1');
    this.world.setEraMode('overload');
    this.world.setLoomOverload(1.45);
    if (this.music) this.music.setClimaxLevel(0.28);

    this.ui.setChapterBadge('終章 · B1 織布機控制室（最後的告別）');
    this.ui.setQuest(
      '向莫比烏斯與希爾維告別',
      '走向站在織布機觀景面板前的莫比烏斯與希爾維，按 E 說出最後一句話。',
      0,
      4
    );

    this._initPlayer(new THREE.Vector3(0, -6.0, -45.5), Math.PI, { useGodOfTime: false });

    const mobius = createMobiusCharacter({ showNameplate: true });
    mobius.root.position.set(-2.4, -6.0, -51.6);
    faceTarget(mobius.root, this.player.position);

    const sylvie = createSylvieCharacter({ showNameplate: true });
    sylvie.root.position.set(2.4, -6.0, -51.6);
    faceTarget(sylvie.root, this.player.position);

    const ob = createOBCharacter({ showNameplate: true });
    ob.root.position.set(-4.6, -6.0, -53.2);
    faceTarget(ob.root, this.player.position);

    this.scene.add(mobius.root, sylvie.root, ob.root);
    this.npcs = { mobius, sylvie, ob };

    this.subStage = 'f1_talk_friends';
    this._setWaypoint(new THREE.Vector3(0, -6.0, -51.4));
  }

  _interactScene1Farewell() {
    this.player.clearKeys();
    this.player.facePoint(new THREE.Vector3(0, -6.0, -52.0));
    this.player.setCutsceneCamera(new THREE.Vector3(-4.2, -3.5, -47.2), new THREE.Vector3(0.4, -4.4, -52.5), false);

    this.ui.openDialogue(
      [
        {
          speaker: '莫比烏斯',
          text: '（望見洛基平靜而篤定的眼神，瞬間明白了他要做什麼）「……洛基，你要走出去？外面的時間輻射沒有防護衣根本撐不過一秒鐘！」'
        },
        {
          speaker: '希爾維',
          text: '（眼中閃動淚光與敬意，緊緊盯著他）「你找到第三條路了，對嗎？……可是那條路，只有你自己一個人能走。」'
        },
        {
          speaker: 'O.B.',
          text: '（聲音發顫卻充滿震撼）「洛基，你要用自己的阿斯嘉神力代替整個時間織布機？！歷史上從來沒有任何神做過這種事……」'
        },
        {
          speaker: '洛基',
          text: '（轉過身，最後一次溫柔望向莫比烏斯、希爾維與 O.B.，唇角揚起莊嚴而無悔的微笑）「我知道我需要成為什麼樣的神。」'
        },
        {
          speaker: '洛基',
          text: '「為了你。為了我們所有人。」',
          onEnter: () => {
            this.sound.playBranchRevive(2);
            this.vfx.spawnShockwave(this.player.position, 4.5, 0x52ffae, 0.7);
            if (this.music) this.music.setClimaxLevel(0.42);
          }
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'f1_walk_airlock';
        this._setWaypoint(new THREE.Vector3(0, -6.0, -55.8));
        this.ui.setQuest(
          '走出織布機走廊氣閘大門',
          '獨自走向前方發光面板正下方的「防爆氣閘大門」按 E，步入時間輻射之中！',
          0,
          4
        );
      }
    );
  }

  // =========================================================================
  // 終章第二幕：時間輻射天橋 → 蛻變時間之神長袍＋彎角金盔 → 親手摧毀時間織布機！
  // =========================================================================
  _setupScene2DestroyLoom() {
    this.world = buildLoomGangwayWorld(this.scene);
    this.loomStrikeCount = 0;
    this.loomDestroyed = false;
    if (this.music) this.music.setClimaxLevel(0.48);

    this.ui.setChapterBadge('終章 · 織布機外部天橋（時間之神覺醒）');
    this.ui.setQuest(
      '迎向時間輻射，走向時間織布機',
      '翡翠神焰已將你重塑為「時間之神」造型（深綠長袍＋彎角金盔）！沿長天橋堅定走向前方的時間織布機！',
      1,
      4
    );

    this._initPlayer(this.world.landmarks.lokiSpawn, Math.PI, { useGodOfTime: true, auraLevel: 1.0 });
    this.vfx.spawnShockwave(this.player.position, 5.2, 0x52ffae, 0.8);
    this.sound.playBranchSplit();
    this.ui.showToast(
      '✨ 造型蛻變：時間之神長袍！',
      '時間輻射燒盡過往囚服，深綠長袍、飄逸披風與鎏金彎角頭盔在翡翠神光中顯現！',
      'shard',
      4600
    );

    this.subStage = 'f2_walk_loom';
    this._setWaypoint(this.world.landmarks.loomTargetPos);
  }

  _strikeTemporalLoom() {
    if (this.loomDestroyed) return;
    this.loomStrikeCount += 1;
    this.loki.playAttackAnim(this.loomStrikeCount - 1);
    this.loki.setBranchHoldPose(true);
    setTimeout(() => {
      if (this.loki && !this.throneSeated) this.loki.setBranchHoldPose(false);
    }, 420);

    const blastPos = new THREE.Vector3(0, 3.2, -43.0);
    this.vfx.spawnShockwave(this.player.position, 5.5, 0x52ffae, 0.55);
    this.vfx.spawnBurst(blastPos, 0x6bffc4, 28, 1.5);
    this.ui.triggerScreenFlash();

    if (this.loomStrikeCount < 3) {
      this.sound.playBranchHold();
      const left = 3 - this.loomStrikeCount;
      this.vfx.spawnFloatingText(this.player.position, `翡翠神力衝擊！(${this.loomStrikeCount} / 3)`, '#6bffc4');
      this.ui.showBossBar(true, '時間織布機外環結構完整性', left / 3);
      this.ui.setQuest(
        `親手摧毀時間織布機（${this.loomStrikeCount} / 3）`,
        `再次按下【E】或【F】釋放翡翠神力，徹底粉碎時間織布機！`,
        1,
        4
      );
      return;
    }

    // 第 3 擊：徹底震碎時間織布機！
    this.loomDestroyed = true;
    this.subStage = 'f2_shattered';
    this._setWaypoint(null);
    this.ui.showBossBar(false);
    this.world.shatterLoom();
    this.sound.playLoomShatter();
    this.vfx.triggerHitstop(0.1, 0.7);
    this.vfx.spawnShockwave(new THREE.Vector3(0, 3.8, -46.0), 16.0, 0x6bffc4, 1.1);
    this.loki.setGodAura(1.4);

    setTimeout(() => {
      if (!this.active || this.sceneIndex !== 2) return;
      this.player.clearKeys();
      this.ui.openDialogue(
        [
          {
            speaker: '旁白',
            text: '轟然巨響化作宇宙深處的絕對寂靜！囚禁多元宇宙億萬年的「時間織布機」在翡翠神焰中徹底碎裂消散。'
          },
          {
            speaker: '旁白',
            text: '然而失去支撐的無數條時間分支瞬間褪去光澤，變得灰白而脆弱，正在冰冷的星海裡一條條枯萎瀕死……'
          },
          {
            speaker: '洛基',
            text: '（平靜地張開雙臂，掌心綻放出前所未有的璀璨翡翠神光）「別怕……這一次，換我親手接住你們每一條生命。」'
          }
        ],
        () => {
          this.loadScene(3, true);
        }
      );
    }, 1500);
  }

  // =========================================================================
  // 終章第三／四幕：親手一條條握住 6 條瀕死分支 → 登階坐上王座 → 世界樹綻放！
  // =========================================================================
  _setupScene3HoldBranches(skipToThrone = false) {
    this.world = buildEndOfTimeBranchesWorld(this.scene);
    this.revivedCount = 0;
    this.throneSeated = false;

    this.ui.setChapterBadge('終章 · 時間盡頭星海（握住瀕死分支）');
    this._initPlayer(
      skipToThrone ? new THREE.Vector3(0, 0, -24.5) : this.world.landmarks.lokiSpawn,
      Math.PI,
      { useGodOfTime: true, auraLevel: 1.15 }
    );

    if (skipToThrone) {
      for (let i = 0; i < this.world.branches.length; i++) {
        this.world.reviveBranch(i);
      }
      this.revivedCount = this.world.branches.length;
      if (this.music) this.music.setClimaxLevel(0.95);
      this._enterThroneApproach();
    } else {
      if (this.music) this.music.setClimaxLevel(0.45);
      this.subStage = 'f3_grab_branches';
      this._setWaypoint(this.world.branches[0].pos);
      this.ui.showBossBar(true, '以翡翠神力重燃瀕死時間分支（0 / 6）', 0);
      this.ui.setQuest(
        '親手握住瀕死的時間分支（0 / 6）',
        '沿星海大道走向兩側灰白閃爍的瀕死分支，按【E】（或【F】）一條條親手握住並注入生命！',
        2,
        4
      );
    }
  }

  _grabBranch(branch) {
    if (!branch || branch.revived) return;
    const ok = this.world.reviveBranch(branch.id);
    if (!ok) return;

    this.revivedCount += 1;
    this.branchHoldTimer = 1.25;
    this.loki.setBranchHoldPose(true);
    this.loki.setGodAura(1.1 + this.revivedCount * 0.14);

    // 配樂層層堆疊推至莊嚴光明最高潮！（絕不悲傷！）
    const ratio = this.revivedCount / this.world.branches.length;
    if (this.music) {
      this.music.setClimaxLevel(0.45 + ratio * 0.55);
    }

    this.sound.playBranchRevive(this.revivedCount - 1);
    this.vfx.spawnShockwave(branch.pos, 5.2, 0x52ffae, 0.72);
    this.vfx.spawnBurst(new THREE.Vector3(branch.pos.x, 1.4, branch.pos.z), 0xffe488, 24, 1.3);
    this.ui.showFlashbackBanner(true, branch.title, branch.flashback, 5600);
    this.ui.showBossBar(
      true,
      `以翡翠神力重燃瀕死時間分支（${this.revivedCount} / ${this.world.branches.length}）`,
      ratio
    );

    // 指向下一條尚未握住的分支，或全數亮起後迎向王座！
    const nextUnrevived = this.world.branches.find((b) => !b.revived);
    if (nextUnrevived) {
      this._setWaypoint(nextUnrevived.pos);
      this.ui.setQuest(
        `親手握住瀕死的時間分支（${this.revivedCount} / 6）`,
        `「${branch.title}」已重綻生機！繼續走向下一條瀕死分支按 E 握住它！`,
        2,
        4
      );
    } else {
      this._enterThroneApproach();
    }
  }

  _enterThroneApproach() {
    this.subStage = 'f4_climb_throne';
    this._setWaypoint(this.world.landmarks.throneInteractPos);
    this.ui.showBossBar(false);
    this.sound.playQuestComplete();
    this.ui.setChapterBadge('終章 · 時間盡頭王座（登基時刻）');
    this.ui.showToast(
      '✨ 萬千分支全數重燃生機！',
      '帶著手中緊握的無盡翠綠時間流，踏上星光階梯，坐上「時間之神王座」！',
      'shard',
      5200
    );
    this.ui.setQuest(
      '登階坐上時間之神王座',
      '手握全部璀璨時間分支，沿北方黃金星光階梯登上聖壇，在王座前按 E 坐上王座！',
      3,
      4
    );
  }

  _ascendThroneAndBloom() {
    if (this.throneSeated) return;
    this.throneSeated = true;
    this.subStage = 'f4_yggdrasil_finale';
    this._setWaypoint(null);
    this.player.clearKeys();
    this.ui.setInteractPrompt(null);
    this.ui.setSkillBarVisible(false);
    this.ui.showFlashbackBanner(false);

    // 洛基端坐於時間盡頭王座之上，頭戴鎏金彎角頭盔，雙手緊握翡翠時間流！
    const seatPos = this.world.landmarks.throneSeatPos;
    this.player.position.copy(seatPos);
    this.player.yaw = 0; // 面朝南方萬千分支與玩家鏡頭
    this.loki.root.position.set(seatPos.x, seatPos.y + 0.12, seatPos.z);
    this.loki.root.rotation.y = 0;
    this.loki.setBranchHoldPose(false);
    this.loki.setSitting(true);
    this.loki.setGodAura(1.9);

    // 參天翡翠世界樹（Yggdrasil）宏偉綻放！配樂推至最高潮！
    this.world.bloomWorldTree();
    this.sound.playWorldTreeGrow();
    if (this.music) this.music.setClimaxLevel(1.0);
    this.ui.triggerScreenFlash();
    this.vfx.spawnShockwave(seatPos, 18.0, 0x52ffae, 1.4);

    // 啟動莊嚴電影拉遠運鏡與全劇終字幕
    this.cinematicTime = 0;
    this.finaleSubtitleActive = true;
    this.finaleLineIndex = 0;
    this.finaleLineTimer = 0;
    this.ui.showHud(false);
    this.ui.showPrologue(true, '進入全劇終畫面');
    const first = FINALE_CLOSING_LINES[0];
    this.ui.setPrologueLine(first.tag, first.text);
  }

  advanceFinaleSubtitle() {
    if (!this.finaleSubtitleActive) return;
    this.finaleLineIndex += 1;
    this.finaleLineTimer = 0;
    if (this.finaleLineIndex >= FINALE_CLOSING_LINES.length) {
      this.finishFinaleSequence();
      return;
    }
    const line = FINALE_CLOSING_LINES[this.finaleLineIndex];
    this.ui.setPrologueLine(line.tag, line.text);
  }

  finishFinaleSequence() {
    this.finaleSubtitleActive = false;
    this.ui.showPrologue(false);
    if (this.onChapterComplete) {
      this.onChapterComplete(this.stats);
    }
  }

  // =========================================================================
  // 鍵盤、技能與互動接口
  // =========================================================================
  setKey(code, pressed) {
    if (this.player) this.player.setKey(code, pressed);
  }

  clearKeys() {
    if (this.player) this.player.clearKeys();
  }

  triggerSkill(key) {
    if (!this.active || !this.player) return;
    if (key === 'F' || key === 'E') {
      if (this.sceneIndex === 2 && !this.loomDestroyed && this.player.position.distanceTo(this.world.landmarks.loomTargetPos) < 6.8) {
        this._strikeTemporalLoom();
        return;
      }
      if ((this.sceneIndex === 3 || this.sceneIndex === 4) && this.subStage === 'f3_grab_branches') {
        const near = this.world.branches.find((b) => !b.revived && this.player.position.distanceTo(b.pos) < 4.5);
        if (near) {
          this._grabBranch(near);
        }
      }
    }
  }

  getNearbyInteractable() {
    if (!this.active || !this.player || this.throneSeated) return null;
    const p = this.player.position;

    if (this.sceneIndex === 1) {
      if (this.subStage === 'f1_talk_friends' && Math.hypot(p.x, p.z + 51.6) < 4.5) {
        return {
          label: '向莫比烏斯、希爾維與 O.B. 說出最後的告別',
          action: () => this._interactScene1Farewell()
        };
      }
      if (this.subStage === 'f1_walk_airlock' && Math.hypot(p.x, p.z + 55.6) < 4.2) {
        return {
          label: '推開防爆氣閘大門，獨自步入時間輻射！（蛻變時間之神）',
          action: () => {
            this.sound.playPortalOpen();
            this.loadScene(2, true);
          }
        };
      }
    }

    if (this.sceneIndex === 2 && !this.loomDestroyed) {
      if (p.distanceTo(this.world.landmarks.loomTargetPos) < 6.6) {
        return {
          label: `釋放翡翠神力，親手摧毀時間織布機（${this.loomStrikeCount} / 3）`,
          action: () => this._strikeTemporalLoom()
        };
      }
    }

    if (this.sceneIndex === 3 || this.sceneIndex === 4) {
      if (this.subStage === 'f3_grab_branches') {
        for (const b of this.world.branches) {
          if (b.revived) continue;
          if (p.distanceTo(b.pos) < 4.2) {
            return {
              label: `親手握住【${b.title}】，注入翡翠生命！`,
              action: () => this._grabBranch(b)
            };
          }
        }
      } else if (this.subStage === 'f4_climb_throne') {
        if (p.distanceTo(this.world.landmarks.throneInteractPos) < 4.4) {
          return {
            label: '坐上時間盡頭王座，綻放永恆世界樹！（成為時間之神）',
            action: () => this._ascendThroneAndBloom()
          };
        }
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
    if (this.vfx) this.vfx.update(dt);

    if (this.branchHoldTimer > 0) {
      this.branchHoldTimer = Math.max(0, this.branchHoldTimer - dt);
      if (this.branchHoldTimer === 0 && this.loki && this.loki.setBranchHoldPose && !this.throneSeated) {
        this.loki.setBranchHoldPose(false);
      }
    }

    if (this.world && this.world.update) {
      if (this.sceneIndex === 2) {
        this.world.update(dt, this.elapsed, this.player ? this.player.position : null);
      } else if (this.sceneIndex === 3 || this.sceneIndex === 4) {
        const hands = this.loki && this.loki.getHandWorldPositions ? this.loki.getHandWorldPositions() : null;
        this.world.update(dt, this.elapsed, hands);
      } else {
        this.world.update(dt, this.elapsed, this.player);
      }
    }

    if (this.waypointGroup && this.waypointGroup.visible) {
      this.waypointDiamond.rotation.y = this.elapsed * 2.5;
      this.waypointDiamond.position.y = 3.0 + Math.sin(this.elapsed * 3.4) * 0.22;
      this.waypointRing.scale.setScalar(1 + Math.sin(this.elapsed * 4.0) * 0.08);
    }

    // 登基世界樹結尾電影拉遠鏡頭與字幕自動推進
    if (this.throneSeated) {
      this.cinematicTime += dt;
      if (this.loki) {
        this.loki.updateAnimation(dt, 0, this.elapsed);
      }

      // 從近距離王座緩緩宏偉拉遠，展現整棵參天翡翠世界樹與王座上的時間之神！
      const pull = Math.min(1, this.cinematicTime / 16.0);
      const eased = 1 - Math.pow(1 - pull, 2.2);
      const orbitA = Math.sin(this.cinematicTime * 0.14) * 0.42;
      const dist = 8.5 + eased * 44.0;
      const camY = 5.4 + eased * 21.0;
      const centerZ = -39.0;
      this.camera.position.set(Math.sin(orbitA) * dist, camY, centerZ + Math.cos(orbitA) * dist);
      this.camera.lookAt(0, 4.5 + eased * 14.5, -40.0);

      if (this.finaleSubtitleActive) {
        this.finaleLineTimer += dt;
        if (this.finaleLineTimer >= this.finaleLineDuration) {
          this.advanceFinaleSubtitle();
        }
      }
      return;
    }

    const canMove = !this.ui.dialogueActive;
    if (this.player) {
      this.player.update(dt, canMove);
      if (this.sceneIndex === 2 || this.sceneIndex === 3 || this.sceneIndex === 4) {
        this.ui.updateChapter6Skills({
          canStrikeLoom: this.sceneIndex === 2 && !this.loomDestroyed,
          canGrabBranch: (this.sceneIndex === 3 || this.sceneIndex === 4) && this.subStage === 'f3_grab_branches',
          revivedCount: this.revivedCount
        });
      }
    }

    Object.values(this.npcs).forEach((npc) => {
      if (npc && npc.pelvisGroup) {
        animateHumanoidWalk(npc, dt, 0, this.elapsed);
      }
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
