import * as THREE from 'three';
import {
  animateHumanoidWalk,
  createAdultLokiCharacter,
  createFriggaCharacter,
  createFrostGiantCharacter,
  createGuardCharacter,
  createNobleCharacter,
  createOdinCharacter,
  createSifCharacter,
  createThorCharacter
} from './characters.js';
import {
  buildBifrostWorld,
  buildJotunheimWorld,
  buildPalaceHallWorld
} from './chapter2Worlds.js';
import {
  AllyFighter,
  Chapter2Player,
  CombatVFX,
  FrostGiantEnemy,
  ThorBoss
} from './chapter2Combat.js';

function faceTarget(obj, targetPos) {
  const dx = targetPos.x - obj.position.x;
  const dz = targetPos.z - obj.position.z;
  if (dx * dx + dz * dz > 0.0001) {
    obj.rotation.y = Math.atan2(dx, dz);
  }
}

const VOID_FALL_LINES = [
  {
    tag: '第二章終幕 · 虛空墜落',
    text: '洛基鬆開了手。彩虹橋的微光在上方迅速遠去，化作浩瀚星海裡一粒遙不可及的金塵。'
  },
  {
    tag: '第二章終幕 · 無盡深淵',
    text: '他本以為墜落會迎來終結，卻在宇宙最幽暗的裂縫裡，聽見了低沉而冰冷的召喚。'
  },
  {
    tag: '第二章終幕 · 暗影交易',
    text: '在星雲深處，一支鑲嵌幽藍寶石的權杖落入他掌心，為他揭開通往九界之外的大軍與秘辛。'
  },
  {
    tag: '第二章終幕 · 凝視中庭',
    text: '「阿斯嘉不願承認我，索爾又鍾愛那顆凡人星球……那麼，就從中庭開始吧。」'
  },
  {
    tag: '未完待續 · 第三章預告',
    text: '空間魔方在地球的夜空下悄然甦醒——紐約的上空，即將迎來惡作劇之神的降臨。'
  }
];

/**
 * 第二章完整管理器（四個完整場景＋劇情過場＋潛行＋波次戰鬥＋索爾 Boss 戰＋虛空墜落字幕結尾）
 */
export class Chapter2Manager {
  constructor({ camera, domElement, ui, sound, skinManager = null, onChapterComplete }) {
    this.camera = camera;
    this.domElement = domElement;
    this.ui = ui;
    this.sound = sound;
    this.skinManager = skinManager;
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
    this.waypointGroup = null;
    this.waypointDiamond = null;
    this.waypointRing = null;

    // 場景內 NPC 與敵人容器
    this.npcs = {};
    this.guards = [];
    this.enemies = [];
    this.allies = [];
    this.boss = null;
    this.caughtCooldown = 0;
    this.disguiseTipShown = false;

    // 劇情動畫狀態
    this.frostSkinTarget = 0;
    this.frostSkinCurrent = 0;
    this.voidFallActive = false;
    this.voidLineIndex = 0;
    this.voidLineTimer = 0;
    this.voidLineDuration = 4.6;

    // 統計資料（用於第二章結尾畫面）
    this.stats = {
      vaultMethod: '潛行滲透',
      odinAttitude: '質問真相',
      backstabs: 0,
      cloneSwaps: 0
    };
  }

  start(startScene = 1) {
    this.active = true;
    this.voidFallActive = false;
    this.stats = {
      vaultMethod: '潛行滲透',
      odinAttitude: '質問真相',
      backstabs: 0,
      cloneSwaps: 0
    };
    this.ui.setChapterMode(2);
    this.ui.showHud(true);
    this.ui.showBossBar(false);
    this.loadScene(Math.max(1, Math.min(4, startScene)), false);
  }

  stop() {
    this.active = false;
    this.voidFallActive = false;
    this.ui.showPrologue(false);
    this.ui.showBossBar(false);
    this._teardownScene();
  }

  _teardownScene() {
    if (this.player) {
      this.player.dispose();
      this.player = null;
    }
    if (this.boss) {
      this.boss.stopFight();
      this.boss = null;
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
    this.guards = [];
    this.enemies = [];
    this.allies = [];
    this.waypointGroup = null;
  }

  _createWaypointBeacon() {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 32),
      new THREE.MeshBasicMaterial({
        color: 0x52ffbc,
        transparent: true,
        opacity: 0.72,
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
        color: 0xffe074,
        emissive: 0x46e09c,
        emissiveIntensity: 1.0,
        roughness: 0.2,
        metalness: 0.5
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

  loadScene(index, withTransition = true) {
    const titles = {
      1: { sub: '第二章 · 場景一', main: '加冕典禮與寶庫陰謀' },
      2: { sub: '第二章 · 場景二', main: '冰封之境：約頓海姆' },
      3: { sub: '第二章 · 場景三', main: '真相與阿斯嘉王座' },
      4: { sub: '第二章 · 場景四', main: '彩虹橋最終決戰' }
    };
    const info = titles[index] || titles[1];

    const doLoad = () => {
      this._teardownScene();
      this.sceneIndex = index;
      this.elapsed = 0;
      this.caughtCooldown = 0;
      this.frostSkinCurrent = 0;
      this.frostSkinTarget = 0;
      this.voidFallActive = false;

      this.vfx = new CombatVFX(this.scene);
      this._createWaypointBeacon();

      this.loki = this.skinManager
        ? this.skinManager.createPlayerRig(() => createAdultLokiCharacter({ isClone: false }))
        : createAdultLokiCharacter({ isClone: false });
      this.scene.add(this.loki.root);

      if (index === 1) this._setupScene1Coronation();
      else if (index === 2) this._setupScene2Jotunheim();
      else if (index === 3) this._setupScene3Throne();
      else if (index === 4) this._setupScene4Bifrost();

      this.ui.updatePlayerHp(this.player.hp, this.player.maxHp);
    };

    if (withTransition) {
      this.ui.playSceneTransition(info.sub, info.main, doLoad);
    } else {
      doLoad();
      this.ui.showToast(`${info.sub}：${info.main}`, '成人洛基已就緒——技能列全面升級！', 'normal', 3600);
    }
  }

  _initPlayer(spawnPos, yaw) {
    this.player = new Chapter2Player(
      this.loki,
      this.camera,
      this.domElement,
      this.world,
      this.vfx,
      this.sound,
      this.ui
    );
    this.player.reset(spawnPos, yaw);
    this.player.getEnemies = () => this.enemies;
    this.player.getBoss = () => this.boss;
    this.player.onBackstab = () => {
      this.stats.backstabs += 1;
    };
    this.player.onCloneSwap = () => {
      this.stats.cloneSwaps += 1;
    };
    this.player.onPlayerDeath = () => this._handlePlayerRespawn();
  }

  _handlePlayerRespawn() {
    this.sound.playRespawn();
    this.vfx.clearAll();
    let respawnPos = new THREE.Vector3(0, 0, 8);
    let respawnYaw = Math.PI;

    if (this.sceneIndex === 1) {
      respawnPos = new THREE.Vector3(17.5, 0, 1.0);
      respawnYaw = Math.PI * 0.5;
    } else if (this.sceneIndex === 2) {
      respawnPos = this.world.landmarks.lokiStart.clone();
      respawnYaw = Math.PI;
    } else if (this.sceneIndex === 3) {
      respawnPos = this.world.landmarks.lokiStartThrone.clone();
      respawnYaw = Math.PI;
    } else if (this.sceneIndex === 4) {
      respawnPos = this.world.landmarks.lokiStart.clone();
      respawnYaw = Math.PI;
      if (this.boss && this.boss.active) {
        this.boss.startFight(this.world.landmarks.thorStart);
      }
    }

    this.player.reset(respawnPos, respawnYaw);
    this.ui.updatePlayerHp(this.player.hp, this.player.maxHp);
    this.vfx.spawnShockwave(respawnPos, 3.0, 0x46f0a4, 0.45);
    this.ui.showToast('幻影重組', '洛基已無懲罰重生於場景起點，重整態勢再戰！', 'normal', 3200);
  }

  // =========================================================================
  // 場景一：加冕典禮（索爾登基過場 → 變形/隱形潛入寶庫 → 啟動機關放冰霜巨人 → 3人教學戰 → 典禮中斷）
  // =========================================================================
  _setupScene1Coronation() {
    this.world = buildPalaceHallWorld(this.scene, 'coronation');
    this.ui.setChapterBadge('第二章 · 場景一：加冕典禮');
    this.ui.setQuest('索爾加冕典禮', '觀看王宮大廳的加冕典禮，伺機展開寶庫陰謀。', 0, 4);
    this._initPlayer(this.world.landmarks.lokiStartCoronation, 0.35);

    const odin = createOdinCharacter();
    odin.root.position.copy(this.world.landmarks.odinCoronationPos);
    odin.root.rotation.y = 0;

    const thor = createThorCharacter({ isAdult: true });
    thor.root.position.copy(this.world.landmarks.thorCoronationPos);
    thor.root.rotation.y = Math.PI;

    const frigga = createFriggaCharacter();
    frigga.root.position.copy(this.world.landmarks.friggaPos);
    frigga.root.rotation.y = -0.3;

    const nobles = [
      createNobleCharacter('阿斯嘉貴族', 0),
      createNobleCharacter('阿斯嘉長老', 1),
      createNobleCharacter('宮廷侍臣', 2),
      createNobleCharacter('阿斯嘉貴族', 0)
    ];
    const nobleCoords = [
      [-4.8, -2.2, Math.PI * 0.42],
      [4.8, -2.2, -Math.PI * 0.42],
      [-4.8, 3.0, Math.PI * 0.45],
      [4.8, 3.0, -Math.PI * 0.45]
    ];
    nobles.forEach((n, i) => {
      n.root.position.set(nobleCoords[i][0], 0, nobleCoords[i][1]);
      n.root.rotation.y = nobleCoords[i][2];
      this.scene.add(n.root);
    });

    // 寶庫巡邏守衛 x2
    const g1 = createGuardCharacter('寶庫守衛', [
      new THREE.Vector3(17.8, 0, -3.5),
      new THREE.Vector3(17.8, 0, 5.5)
    ]);
    g1.root.position.copy(g1.patrolPoints[0]);

    const g2 = createGuardCharacter('金宮衛兵', [
      new THREE.Vector3(23.0, 0, -2.8),
      new THREE.Vector3(31.8, 0, 4.6)
    ]);
    g2.root.position.copy(g2.patrolPoints[0]);

    this.guards = [g1, g2];
    this.npcs = { odin, thor, frigga, nobles };
    this.scene.add(odin.root, thor.root, frigga.root, g1.root, g2.root);

    this.disguiseTipShown = false;
    this.subStage = 'coronation_cutscene';
    this.player.setCutsceneCamera(new THREE.Vector3(5.2, 4.2, -1.6), new THREE.Vector3(0, 2.1, -11.8));
    this.player.facePoint(thor.root.position);

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '多年過去，少年已成長為戴上彎角金盔的詭計之神。今日，阿斯嘉王宮大廳正為索爾舉行盛大的加冕典禮。'
        },
        {
          speaker: '奧丁',
          text: '索爾·奧丁森，我的長子——你是否誓言守護九界和平，以智慧與勇氣承擔阿斯嘉的王權？'
        },
        {
          speaker: '索爾',
          text: '（高舉雷神之錘，全場歡呼）我發誓，父王！今日起，阿斯嘉將見證雷霆的榮耀！'
        },
        {
          speaker: '洛基',
          text: '（站在紅毯側邊，嘴角勾起冰冷弧線）魯莽自大的傢伙也配坐上金王座？……看來，我得送兄長一份「難忘的賀禮」。'
        },
        {
          speaker: '洛基',
          text: '東側寶庫裡藏著我悄悄打開過的密道機關。按「2」變形為守衛混入，或按「3」隱形避開巡邏，放幾位約頓海姆的客人進來熱鬧熱鬧吧！'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'infiltrate_vault';
        this._setWaypoint(this.world.landmarks.vaultMechPos);
        this.ui.setQuest(
          '潛入寶庫破壞典禮',
          '按 2 變形守衛混入（或按 3 隱形），前往東側寶庫盡頭按 E 啟動寒冰機關',
          0,
          4
        );
        this.ui.showToast('技能升級提示', '按 2 可變形守衛讓衛兵不警戒！按 Q 可用念力掀翻物品與推開敵人！', 'normal', 4200);
      }
    );
  }

  _triggerVaultMechanism() {
    this.subStage = 'vault_combat_intro';
    this.player.clearKeys();
    this._setWaypoint(null);
    this.stats.vaultMethod = this.player.isDisguised
      ? '變形守衛混入'
      : this.player.isInvisible
        ? '隱形潛行滲透'
        : '巧妙繞行潛入';

    this.player.toggleDisguise(true);
    this.world.setFrostRiftOpen(true);
    this.sound.playBifrostBeam();
    this.vfx.spawnShockwave(this.world.landmarks.vaultMechPos, 5.5, 0x52d6ff, 0.55);

    // 隱藏巡邏警戒扇區（進入戰鬥教學）
    this.guards.forEach((g) => {
      if (g.visionCone) g.visionCone.visible = false;
      g.root.position.set(11.5, 0, g === this.guards[0] ? -4.5 : 6.5);
    });

    // 生成 3 名冰霜巨人
    const spawnCoords = [
      new THREE.Vector3(33.5, 0, -2.4),
      new THREE.Vector3(34.2, 0, 1.0),
      new THREE.Vector3(33.5, 0, 4.2)
    ];
    this.enemies = spawnCoords.map(
      (p, idx) =>
        new FrostGiantEnemy(this.scene, this.world, this.vfx, this.sound, {
          pos: p,
          hp: 85,
          label: `入侵冰霜巨人 ${idx + 1}`
        })
    );

    // 讓洛基退開幾步方便迎戰
    this.player.position.set(24.5, 0, 1.0);
    this.player.facePoint(new THREE.Vector3(34, 0, 1));
    this.player.setCutsceneCamera(new THREE.Vector3(21.5, 3.8, 5.4), new THREE.Vector3(33.0, 1.5, 1.0));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '隨著符文機關啟動，寒冰裂隙在寶庫深處驟然撕開，三名冰霜巨人踏著寒霧闖入阿斯嘉！'
        },
        {
          speaker: '洛基',
          text: '很好，這下加冕典禮肯定泡湯了……不過，為了讓父王深信我拼死守護寶庫，這三個不長眼的傢伙還是由我親手解決吧！'
        },
        {
          speaker: '旁白',
          text: '【戰鬥教學：分身換位背刺】按「1」放出會走動的分身吸引冰霜巨人轉身，再按「1」換位（或按「3」隱形）繞背，按「F」施展匕首連段觸發高額背刺！按「Q」可用念力震飛敵人與物件！'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'vault_combat';
        this.ui.setQuest(
          '寶庫激戰（分身背刺教學）',
          '擊敗 3 名入侵的冰霜巨人（按 1 分身/換位、3 隱形、Q 念力、F 匕首連段）',
          0,
          4
        );
      }
    );
  }

  _triggerCoronationInterrupted() {
    this.subStage = 'coronation_interrupted';
    this.player.clearKeys();
    this.player.clearClone();
    this.world.setFrostRiftOpen(false);

    // 切回王宮大廳，奧丁與索爾震怒中斷典禮
    this.player.position.set(-2.6, 0, -5.8);
    this.player.facePoint(this.npcs.odin.root.position);
    this.npcs.thor.root.position.set(2.2, 0, -6.2);
    faceTarget(this.npcs.thor.root, this.npcs.odin.root.position);
    this.player.setCutsceneCamera(new THREE.Vector3(-5.8, 3.8, -0.4), new THREE.Vector3(0, 1.8, -9.2));

    this.sound.playGuardAlert();
    this.ui.openDialogue(
      [
        {
          speaker: '奧丁',
          text: '（以永恆之槍重擊地面，聲音迴盪大廳）冰霜巨人竟能突破阿斯嘉防線潛入寶庫……今日的加冕典禮，即刻中止！'
        },
        {
          speaker: '索爾',
          text: '（雙拳緊握戰錘，怒火中燒）他們竟敢在我的加冕之日踏進寶庫！我這就殺去約頓海姆，讓勞菲付出代價！'
        },
        {
          speaker: '奧丁',
          text: '住手，索爾！你這是想挑起沉寂千年的戰爭嗎？給我冷靜下來！'
        },
        {
          speaker: '洛基',
          text: '（走近索爾身旁，語氣看似擔憂實則煽風點火）兄長，父王說得沒錯……雖然冰霜巨人今天能溜進來一次，誰知道下次他們會不會趁你睡著時再來呢？'
        },
        {
          speaker: '索爾',
          text: '（眼神一凜）你說得對，洛基！走，帶上希芙，我們這就前往約頓海姆問個清楚！'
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
  // 場景二：約頓海姆（與索爾、希芙並肩對抗冰霜巨人波次 → 皮膚變藍事件 → 奧丁降臨救場）
  // =========================================================================
  _setupScene2Jotunheim() {
    this.world = buildJotunheimWorld(this.scene);
    this.ui.setChapterBadge('第二章 · 場景二：約頓海姆');
    this._initPlayer(this.world.landmarks.lokiStart, Math.PI);

    const thorRig = createThorCharacter({ isAdult: true });
    const sifRig = createSifCharacter({ armed: true, isAdult: true });
    const odinRig = createOdinCharacter();
    odinRig.root.position.copy(this.world.landmarks.odinRescuePos);
    odinRig.root.visible = false;

    this.scene.add(thorRig.root, sifRig.root, odinRig.root);

    const thorAlly = new AllyFighter(thorRig, this.world, this.vfx, this.sound, {
      pos: this.world.landmarks.thorStart,
      isThor: true
    });
    const sifAlly = new AllyFighter(sifRig, this.world, this.vfx, this.sound, {
      pos: this.world.landmarks.sifStart,
      isThor: false
    });
    this.allies = [thorAlly, sifAlly];
    this.npcs = { thor: thorRig, sif: sifRig, odin: odinRig, grabber: null };

    this.subStage = 'jotun_intro';
    this.player.setCutsceneCamera(new THREE.Vector3(6.8, 4.6, 15.8), new THREE.Vector3(0, 2.2, -10));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '寒風呼嘯的約頓海姆。高聳的藍色冰柱包圍著空曠雪原，遠方寒冰王座散發著刺骨幽光。'
        },
        {
          speaker: '索爾',
          text: '哈！果然埋伏了這麼多冰霜巨人！希芙、洛基，跟我並肩殺出一條血路！'
        },
        {
          speaker: '希芙',
          text: '（舉盾警戒）別太冒進了索爾，四面八方全是敵人！洛基，靠你的幻術牽制他們！'
        },
        {
          speaker: '洛基',
          text: '（望著飄落的冰雪，眉頭微蹙）奇怪……這片冰原冷得連希芙都在發抖，我卻覺得異常熟悉……先應付眼前這批巨人吧！'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this._spawnJotunWave(1);
      }
    );
  }

  _spawnJotunWave(waveNum) {
    this.subStage = waveNum === 1 ? 'wave_1' : 'wave_2';
    const configs =
      waveNum === 1
        ? [
            { pos: new THREE.Vector3(-6.2, 0, -4.5), hp: 90, label: '約頓戰士' },
            { pos: new THREE.Vector3(0.0, 0, -7.2), hp: 95, label: '約頓戰士' },
            { pos: new THREE.Vector3(6.2, 0, -4.5), hp: 90, label: '約頓戰士' }
          ]
        : [
            { pos: new THREE.Vector3(-7.4, 0, -2.5), hp: 95, label: '寒冰掠奪者' },
            { pos: new THREE.Vector3(7.4, 0, -2.5), hp: 95, label: '寒冰掠奪者' },
            { pos: new THREE.Vector3(0.0, 0, -9.8), hp: 140, isCaptain: true, label: '冰霜巨人統領' }
          ];

    this.enemies = configs.map((c) => {
      this.vfx.spawnBurst(new THREE.Vector3(c.pos.x, 1.2, c.pos.z), 0x76e0ff, 14);
      return new FrostGiantEnemy(this.scene, this.world, this.vfx, this.sound, c);
    });

    this.ui.setQuest(
      `約頓海姆激戰（第 ${waveNum} / 2 波）`,
      '與索爾、希芙並肩擊退冰霜巨人波次！（善用 1 分身換位、3 隱形背刺、Q 念力）',
      1,
      4
    );
    this.ui.showToast(
      waveNum === 1 ? '第一波冰霜巨人逼近！' : '第二波：冰霜統領現身！',
      '索爾與希芙正在前線作戰，快施展分身換位與背刺殲滅敵人！',
      'normal',
      3200
    );
  }

  _triggerBlueSkinAndOdinRescue() {
    this.subStage = 'blue_skin_event';
    this.player.clearKeys();
    this.player.clearClone();
    this.player.toggleDisguise(true);
    if (this.player.isInvisible) {
      this.player.invisTimer = 0;
      this.loki.setInvisible(false);
    }

    // 擺放劇情用冰霜巨人撲向並抓住洛基手臂（鏡頭取正面 3/4 特寫，清楚展現洛基臉與手臂變藍！）
    this.player.position.set(0.35, 0, 2.2);
    this.player.yaw = -0.35;
    this.loki.root.position.copy(this.player.position);
    this.loki.root.rotation.y = this.player.yaw;

    const grabber = createFrostGiantCharacter({ label: '冰霜伏兵', scale: 1.0 });
    grabber.healthBar.sprite.visible = false;
    grabber.root.position.set(-1.35, 0, 1.85);
    grabber.root.rotation.y = Math.PI * 0.42;
    grabber.leftArm.rotation.x = -1.35;
    grabber.rightArm.rotation.x = -1.35;
    this.scene.add(grabber.root);
    this.npcs.grabber = grabber;

    // 索爾與希芙在後方驚訝觀望
    this.allies[0].pos.set(-4.2, 0, -1.2);
    this.allies[0].rig.root.position.copy(this.allies[0].pos);
    faceTarget(this.allies[0].rig.root, this.player.position);
    this.allies[1].pos.set(4.2, 0, -1.2);
    this.allies[1].rig.root.position.copy(this.allies[1].pos);
    faceTarget(this.allies[1].rig.root, this.player.position);

    // 正面特寫鏡頭拍向成人洛基臉部與手臂，清楚看見材質變為冰霜藍＋冰紋＋紅眼！
    this.player.setCutsceneCamera(new THREE.Vector3(1.5, 2.08, 4.75), new THREE.Vector3(-0.05, 1.62, 2.08));

    this.sound.playFrostShatter();
    this.vfx.spawnBurst(new THREE.Vector3(0, 1.3, 1.6), 0x4ad6ff, 26, 1.1);
    this.frostSkinTarget = 1.0; // 平滑變藍！

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '一名殘存的冰霜巨人突襲撲上，冰冷刺骨的巨掌死死扣住洛基的手臂！'
        },
        {
          speaker: '旁白',
          text: '然而預料中的凍傷並未出現——一陣幽藍寒光自接觸處蔓延全身，洛基的肌膚竟化作冰霜巨人的湛藍，雙瞳映出赤紅光芒！'
        },
        {
          speaker: '洛基',
          text: '（震驚地低頭凝視自己化為冰藍的手臂，聲音顫抖）這……這是什麼？！為什麼他的寒氣沒有傷到我……我的皮膚……怎麼會變成約頓海姆的顏色？！'
        },
        {
          speaker: '旁白',
          text: '就在此時，無數冰霜巨人從冰柱群中蜂擁而出，將眾人團團圍困——天空驟然劈下一道璀璨金光！',
          onEnter: () => {
            this._triggerOdinBifrostArrival();
          }
        },
        {
          speaker: '奧丁',
          text: '（威嚴降臨，以永恆之槍震散寒霧，救下眾人）夠了！索爾，你竟敢違抗命令擅闖約頓海姆、重燃九界戰火！'
        },
        {
          speaker: '索爾',
          text: '父王！是冰霜巨人先闖進寶庫的，他們必須付出代價！'
        },
        {
          speaker: '奧丁',
          text: '（冷喝一聲）閉嘴！立刻隨我返回阿斯嘉！你還遠遠配不上那座王座！',
          onEnter: () => {
            this.frostSkinTarget = 0; // 返回阿斯嘉時恢復阿斯嘉膚色
          }
        },
        {
          speaker: '洛基',
          text: '（緊緊按住剛恢復原色的手腕，眼神深沉而冰冷）……父王。回到金宮之後，你欠我一個真正的答案。'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.sound.playQuestComplete();
        this.loadScene(3, true);
      }
    );
  }

  _triggerOdinBifrostArrival() {
    this.sound.playBifrostBeam();
    this.world.setBifrostBeam(true);
    this.vfx.spawnShockwave(this.world.landmarks.odinRescuePos, 9.0, 0xffe074, 0.75);
    this.vfx.triggerHitstop(0.04, 0.35);

    if (this.npcs.grabber) {
      const gp = this.npcs.grabber.root.position;
      this.vfx.spawnBurst(new THREE.Vector3(gp.x, 1.3, gp.z), 0x76e0ff, 22, 1.4);
      this.scene.remove(this.npcs.grabber.root);
      this.npcs.grabber = null;
    }

    this.npcs.odin.root.visible = true;
    faceTarget(this.npcs.odin.root, this.player.position);
    this.player.setCutsceneCamera(new THREE.Vector3(-4.6, 3.4, 6.2), new THREE.Vector3(0, 1.7, -4.5));
  }

  // =========================================================================
  // 場景三：真相與王座（回王宮大廳 → 質問奧丁三分支 → 奧丁倒下 → 洛基坐王座 → 守衛貴族不臣服）
  // =========================================================================
  _setupScene3Throne() {
    this.world = buildPalaceHallWorld(this.scene, 'throne');
    this.ui.setChapterBadge('第二章 · 場景三：真相與王座');
    this._initPlayer(this.world.landmarks.lokiStartThrone, Math.PI);

    const odin = createOdinCharacter();
    odin.root.position.copy(this.world.landmarks.odinCoronationPos);
    odin.root.rotation.y = 0;

    const frigga = createFriggaCharacter();
    frigga.root.position.set(4.0, 0, -10.8);
    frigga.root.rotation.y = -0.35;

    const sif = createSifCharacter({ armed: true, isAdult: true });
    sif.root.position.set(-4.6, 0, -5.2);
    sif.root.rotation.y = 0.55;

    const guards = [
      createGuardCharacter('禁衛隊長', [], { showVisionCone: false }),
      createGuardCharacter('宮廷守衛', [], { showVisionCone: false })
    ];
    guards[0].root.position.set(-5.2, 0, 1.2);
    guards[0].root.rotation.y = Math.PI * 0.45;
    guards[1].root.position.set(5.2, 0, 1.2);
    guards[1].root.rotation.y = -Math.PI * 0.45;

    const nobles = [
      createNobleCharacter('阿斯嘉大貴族', 0),
      createNobleCharacter('王廷長老', 1),
      createNobleCharacter('金宮貴族', 2)
    ];
    nobles[0].root.position.set(4.8, 0, -4.6);
    nobles[0].root.rotation.y = -0.65;
    nobles[1].root.position.set(-5.0, 0, 5.4);
    nobles[1].root.rotation.y = 0.9;
    nobles[2].root.position.set(5.0, 0, 5.4);
    nobles[2].root.rotation.y = -0.9;

    this.npcs = { odin, frigga, sif, guards, nobles };
    this.scene.add(odin.root, frigga.root, sif.root);
    guards.forEach((g) => this.scene.add(g.root));
    nobles.forEach((n) => this.scene.add(n.root));

    this.subStage = 'approach_odin';
    this._setWaypoint(new THREE.Vector3(0, 0, -9.2));
    this.ui.setQuest(
      '質問眾神之父',
      '索爾已被放逐中庭。沿紅毯走向王座前的奧丁，按 E 質問你的身世真相',
      2,
      4
    );
  }

  _triggerOdinConfrontation() {
    this.subStage = 'confront_odin';
    this.player.clearKeys();
    this._setWaypoint(null);
    this.player.position.set(0, 0, -7.8);
    this.player.facePoint(this.npcs.odin.root.position);
    this.player.setCutsceneCamera(new THREE.Vector3(4.2, 3.2, -5.2), new THREE.Vector3(0, 1.6, -11.4));

    this.ui.openDialogue(
      [
        {
          speaker: '洛基',
          text: '（緩步逼近王座台階，聲音壓抑著顫抖）在約頓海姆，冰霜巨人抓住了我的手臂……我的皮膚變成了藍色，卻絲毫未受寒傷。'
        },
        {
          speaker: '洛基',
          text: '父王，告訴我——我究竟是什麼人？'
        },
        {
          speaker: '奧丁',
          text: '（身軀微微一震，長嘆一聲）……千年前戰事落幕，我在約頓海姆的寒冰神殿裡撿到了被勞菲遺棄的你。'
        },
        {
          speaker: '奧丁',
          text: '你本是冰霜巨人王的血脈。我將你帶回阿斯嘉，原是盼望有朝一日，你能成為連結兩界的橋樑。',
          choices: [
            {
              label: '【憤怒】「你把我當成戰利品偷回來！你從來就沒打算讓我繼承王位！」',
              onSelect: () => {
                this.stats.odinAttitude = '憤怒控訴';
                this.vfx.spawnShockwave(this.player.position, 4.2, 0x46f0a4, 0.45);
                this.sound.playTelekinesis();
              },
              nextNodes: [
                {
                  speaker: '洛基',
                  text: '（魔力震盪，怒吼迴盪金殿）不過又是一件鎖在寶庫裡的戰利品罷了！你嘴上說一視同仁，心裡卻從頭到尾只把怪物當籌碼！'
                },
                {
                  speaker: '奧丁',
                  text: '（神情痛苦，扶著永恆之槍微微踉蹌）不……洛基，我把你當作親生兒子撫養長大……'
                }
              ]
            },
            {
              label: '【質問】「為什麼瞞了我一千年？難道這些年的父愛與教誨，全都是謊言嗎？」',
              onSelect: () => {
                this.stats.odinAttitude = '含淚質問';
              },
              nextNodes: [
                {
                  speaker: '洛基',
                  text: '（眼底泛光，逼問奧丁）如果我真的是你的兒子，為什麼從不告訴我真相？是因為連你自己都覺得，冰霜之子是阿斯嘉的恥辱嗎？'
                },
                {
                  speaker: '奧丁',
                  text: '（聲音沙啞低沉）我是怕真相傷了你……我只想保護你免受九界的偏見，卻反倒讓你活在陰影裡……'
                }
              ]
            },
            {
              label: '【沉默】緊握雙拳冷冷凝視奧丁，沉默許久後只吐出一句冰冷低語。',
              onSelect: () => {
                this.stats.odinAttitude = '冷峻沉默';
              },
              nextNodes: [
                {
                  speaker: '旁白',
                  text: '大廳陷入令人窒息的寂靜。洛基一語不發，冰冷的綠瞳靜靜穿透眾神之父疲憊的雙眼。'
                },
                {
                  speaker: '洛基',
                  text: '……原來如此。難怪從小到大，無論我再怎麼努力，你的目光永遠只停在索爾身上。'
                },
                {
                  speaker: '奧丁',
                  text: '（滿臉悔意，呼吸急促）洛基……對不起，孩子……'
                }
              ]
            }
          ]
        },
        {
          speaker: '旁白',
          text: '情緒劇烈衝擊與千年重擔同時襲來——奧丁猛地按住胸口，永恆之槍脫手，整個人重重倒在金色台階上！',
          onEnter: () => {
            this.sound.playGuardAlert();
            this.npcs.odin.setCollapsed(true);
            this.vfx.triggerHitstop(0.05, 0.25);
            this.npcs.frigga.root.position.set(1.6, 0, -10.8);
            faceTarget(this.npcs.frigga.root, this.npcs.odin.root.position);
          }
        },
        {
          speaker: '弗麗嘉',
          text: '（驚呼跪在奧丁身旁）奧丁！快傳醫官——陛下陷入「奧丁之眠」了！'
        },
        {
          speaker: '洛基',
          text: '（望著昏迷的眾神之父，緩緩抬頭望向空蕩蕩的金色王座）……索爾被放逐了，父王陷入沉眠。那麼現在，阿斯嘉的王——是我。'
        }
      ],
      () => {
        this._triggerLokiOnThroneCutscene();
      }
    );
  }

  _triggerLokiOnThroneCutscene() {
    this.subStage = 'loki_throne';

    // 奧丁與弗麗嘉退下休養，洛基正式坐上阿斯嘉金色王座！
    this.npcs.odin.root.visible = false;
    this.npcs.frigga.root.visible = false;

    this.loki.setSitting(true);
    this.loki.root.position.copy(this.world.landmarks.throneSeatPos);
    this.loki.root.rotation.y = 0;

    // 守衛、貴族與希芙聚攏至紅毯下方，卻無人下跪臣服
    this.npcs.sif.root.position.set(0, 0, -6.2);
    this.npcs.sif.root.rotation.y = Math.PI;
    this.npcs.guards[0].root.position.set(-3.2, 0, -5.0);
    this.npcs.guards[0].root.rotation.y = Math.PI - 0.25;
    this.npcs.guards[1].root.position.set(3.2, 0, -5.0);
    this.npcs.guards[1].root.rotation.y = Math.PI + 0.25;
    this.npcs.nobles[0].root.position.set(-2.4, 0, -2.5);
    this.npcs.nobles[0].root.rotation.y = Math.PI - 0.15;
    this.npcs.nobles[1].root.position.set(2.4, 0, -2.5);
    this.npcs.nobles[1].root.rotation.y = Math.PI + 0.15;

    this.player.setCutsceneCamera(new THREE.Vector3(3.6, 3.6, -9.8), new THREE.Vector3(0, 2.4, -15.2));
    this.ui.setQuest('孤獨的王座', '傾聽王宮大廳中守衛與貴族的質疑', 2, 4);

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '洛基踏上三層金階，端坐於阿斯嘉的金色王座之上。然而整座宏偉大廳裡，卻沒有半個人真正屈膝行禮。'
        },
        {
          speaker: '阿斯嘉貴族',
          text: '（壓低聲音與身旁長老耳語）奧丁陛下才剛倒下，他就迫不及待坐上王座……他終究不是眾望所歸的雷神啊。'
        },
        {
          speaker: '阿斯嘉守衛',
          text: '（握緊長矛，神色僵硬冷淡）殿下，禁衛軍只效忠奧丁血脈與正統繼承人。在陛下甦醒前，我們請求迎回索爾王子！'
        },
        {
          speaker: '希芙',
          text: '（昂首直視王座上的洛基，毫不退讓）洛基，你心裡最清楚大家在懷疑什麼。解除對索爾的放逐吧，阿斯嘉需要他！'
        },
        {
          speaker: '洛基',
          text: '（手掌緊扣金色扶手，冷笑響徹大廳）你們全都看不起我……都認定我只配活在索爾的影子裡！',
          onEnter: () => {
            this.player.setCutsceneCamera(new THREE.Vector3(-4.5, 3.4, -8.5), new THREE.Vector3(0, 2.3, -15.2));
          }
        },
        {
          speaker: '洛基',
          text: '既然如此，我就用彩虹橋徹底抹平約頓海姆——等我親手終結阿斯嘉千年的宿敵，看這座金宮還有誰敢不臣服於我！'
        },
        {
          speaker: '旁白',
          text: '遠方天際忽見雷霆閃動——重獲力量的索爾已趕回彩虹橋。一場命中注定的兄弟對決，就此展開！'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.sound.playQuestComplete();
        this.loadScene(4, true);
      }
    );
  }

  // =========================================================================
  // 場景四：彩虹橋決戰（索爾 Boss 戰打空專注值 → 墜落虛空過場字幕 → 第二章結尾畫面）
  // =========================================================================
  _setupScene4Bifrost() {
    this.world = buildBifrostWorld(this.scene);
    this.ui.setChapterBadge('第二章 · 場景四：彩虹橋決戰');
    this._initPlayer(this.world.landmarks.lokiStart, Math.PI);

    const thorRig = createThorCharacter({ isAdult: true, showNameplate: false });
    this.scene.add(thorRig.root);
    this.npcs = { thor: thorRig };

    this.boss = new ThorBoss(this.scene, thorRig, this.world, this.vfx, this.sound, this.ui, {
      startPos: this.world.landmarks.thorStart,
      onFocusBroken: () => this._triggerBifrostClimax()
    });

    this.subStage = 'bifrost_intro';
    this.player.setCutsceneCamera(new THREE.Vector3(6.8, 4.8, 8.2), new THREE.Vector3(0, 2.8, -14.5));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '無垠星空之下，彩虹橋閃耀著炫目光芒，盡頭的圓形金宮傳送門正傾瀉著足以毀滅約頓海姆的狂暴能量。'
        },
        {
          speaker: '索爾',
          text: '（緊握雷神之錘擋在傳送門前，神情悲痛而堅定）住手吧，洛基！你摧毀整個約頓海姆，只會讓自己徹底墮入深淵！'
        },
        {
          speaker: '洛基',
          text: '（抽出雙匕首，眼中燃起倔強與不甘的翠綠火焰）你根本不懂！我做這一切，只是想向父王證明我絕不輸給你！'
        },
        {
          speaker: '索爾',
          text: '（雷電纏繞妙爾尼爾）我不想傷害你，弟弟……但若這是阻止你的唯一方法，就接下雷霆之力吧！'
        },
        {
          speaker: '旁白',
          text: '【Boss 戰提示】索爾正面力量極強且無法被殺死！閃避他的「錘子投擲」與「雷電預警圈」，利用按 1 分身換位或按 3 隱形繞背，按 F 背刺打空他的「專注值」！'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'thor_boss';
        this.boss.startFight(this.world.landmarks.thorStart);
        this.ui.setQuest(
          '彩虹橋決戰：動搖雷神',
          '閃避飛錘與雷電預警圈，用分身換位(1)與隱形背刺(3+F)打空索爾的專注值！',
          3,
          4
        );
      }
    );
  }

  _triggerBifrostClimax() {
    this.subStage = 'bifrost_climax';
    this.player.clearKeys();
    this.player.clearClone();
    this.player.toggleDisguise(true);
    if (this.player.isInvisible) {
      this.player.invisTimer = 0;
      this.loki.setInvisible(false);
    }

    this.world.setBridgeCrack(1.0);
    this.sound.playThunder();
    this.vfx.spawnShockwave(new THREE.Vector3(0, 0, -4), 10.5, 0xffe488, 0.85);
    this.vfx.triggerHitstop(0.06, 0.42);

    this.player.position.set(0, 0, -2.5);
    this.player.facePoint(new THREE.Vector3(0, 0, -7));
    this.npcs.thor.root.position.set(0, 0, -6.4);
    faceTarget(this.npcs.thor.root, this.player.position);

    this.player.setCutsceneCamera(new THREE.Vector3(5.6, 3.6, 1.2), new THREE.Vector3(0, 1.8, -5.0));

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '在洛基連綿不絕的分身幻影與背刺牽制下，索爾的專注徹底動搖——過載的彩虹橋不堪負荷，在劇烈雷鳴中轟然龜裂！'
        },
        {
          speaker: '索爾',
          text: '（伸手疾呼，神色滿是焦急）洛基！橋要斷了，快抓緊我！別放手！'
        },
        {
          speaker: '洛基',
          text: '（望向斷橋上方浮現的眾神之父身影，眼角含淚卻露出一抹蒼涼苦笑）我本可以做到的，父親……我本可以為你做到這一切……'
        },
        {
          speaker: '奧丁',
          text: '（悲痛低語）……不，洛基。'
        },
        {
          speaker: '旁白',
          text: '一陣沉默之後，洛基輕輕鬆開了手，向著彩虹橋下無邊無際的漆黑星淵墜落而去……'
        }
      ],
      () => {
        this._startVoidFallSequence();
      }
    );
  }

  _startVoidFallSequence() {
    this.subStage = 'void_fall';
    this.voidFallActive = true;
    this.voidLineIndex = 0;
    this.voidLineTimer = 0;

    this.ui.showHud(false);
    this.ui.showBossBar(false);
    this.world.setVoidFallMode(true);
    this.vfx.clearAll();
    this.npcs.thor.root.visible = false;

    this.loki.setSitting(false);
    this.loki.root.position.set(0, 0, 0);
    this.loki.root.rotation.set(0.55, 0, 0.25);

    this.ui.showPrologue(true, '跳過過場');
    this._showVoidLine();
  }

  _showVoidLine() {
    const entry = VOID_FALL_LINES[this.voidLineIndex];
    this.ui.setPrologueLine(entry.tag, entry.text);
  }

  advanceVoidSubtitle() {
    if (!this.voidFallActive) return;
    this.voidLineIndex += 1;
    this.voidLineTimer = 0;
    if (this.voidLineIndex >= VOID_FALL_LINES.length) {
      this.finishVoidSequence();
    } else {
      this._showVoidLine();
    }
  }

  finishVoidSequence() {
    if (!this.voidFallActive) return;
    this.voidFallActive = false;
    this.ui.showPrologue(false);
    this.sound.playQuestComplete();
    if (this.onChapterComplete) {
      this.onChapterComplete({ ...this.stats });
    }
  }

  // =========================================================================
  // 互動與技能輸入路由
  // =========================================================================
  getNearbyInteractable() {
    if (!this.active || !this.player || this.ui.dialogueActive || this.voidFallActive) return null;
    const p = this.player.position;

    if (this.sceneIndex === 1 && this.subStage === 'infiltrate_vault') {
      if (p.distanceTo(this.world.landmarks.vaultMechPos) < 3.4) {
        return {
          label: '啟動寒冰密道機關，放冰霜巨人進來',
          action: () => this._triggerVaultMechanism()
        };
      }
    }

    if (this.sceneIndex === 3 && this.subStage === 'approach_odin') {
      if (p.distanceTo(this.npcs.odin.root.position) < 4.4) {
        return {
          label: '質問奧丁關於你的身世真相',
          action: () => this._triggerOdinConfrontation()
        };
      }
    }

    return null;
  }

  triggerSkill(key) {
    if (!this.active || !this.player || this.ui.dialogueActive || this.voidFallActive) return;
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
    }
  }

  setKey(code, pressed) {
    if (this.player) this.player.setKey(code, pressed);
  }

  clearKeys() {
    if (this.player) this.player.clearKeys();
  }

  // =========================================================================
  // 每幀更新與渲染
  // =========================================================================
  _updateVaultGuards(dt) {
    if (this.caughtCooldown > 0) {
      this.caughtCooldown = Math.max(0, this.caughtCooldown - dt);
    }
    const stealthCheck = this.sceneIndex === 1 && this.subStage === 'infiltrate_vault' && !this.ui.dialogueActive;

    for (const guard of this.guards) {
      if (guard.visionCone) {
        guard.visionCone.visible = this.subStage === 'infiltrate_vault';
        if (guard.alertFlash > 0) {
          guard.alertFlash = Math.max(0, guard.alertFlash - dt);
          guard.visionCone.material.color.setHex(0xff3b3b);
          guard.visionCone.material.opacity = 0.42;
        } else if (this.player.isDisguised) {
          // 變形守衛中：警戒區呈現柔和翠藍，提示守衛完全不會警戒！
          guard.visionCone.material.color.setHex(0x46e09c);
          guard.visionCone.material.opacity = 0.16;
        } else {
          guard.visionCone.material.color.setHex(0xffc84d);
          guard.visionCone.material.opacity = 0.22;
        }
      }

      let moveSpd = 0;
      if (this.subStage === 'infiltrate_vault' && guard.patrolPoints.length >= 2) {
        if (guard.waitTimer > 0) {
          guard.waitTimer -= dt;
        } else {
          const target = guard.patrolPoints[guard.patrolIndex];
          const toT = new THREE.Vector3().subVectors(target, guard.root.position).setY(0);
          if (toT.length() < 0.35) {
            guard.patrolIndex = (guard.patrolIndex + 1) % guard.patrolPoints.length;
            guard.waitTimer = 1.0;
          } else {
            toT.normalize();
            moveSpd = 2.4;
            guard.root.position.addScaledVector(toT, moveSpd * dt);
            guard.root.rotation.y = Math.atan2(toT.x, toT.z);
          }
        }
      }
      animateHumanoidWalk(guard, dt, moveSpd, this.elapsed);

      if (stealthCheck && this.caughtCooldown === 0) {
        const toP = new THREE.Vector3().subVectors(this.player.position, guard.root.position).setY(0);
        const dist = toP.length();
        if (dist < guard.visionRange) {
          const fwd = new THREE.Vector3(Math.sin(guard.root.rotation.y), 0, Math.cos(guard.root.rotation.y));
          toP.normalize();
          const angle = Math.acos(Math.max(-1, Math.min(1, fwd.dot(toP))));
          if (angle < guard.visionHalfAngle || dist < 1.35) {
            if (this.player.isDisguised) {
              if (!this.disguiseTipShown) {
                this.disguiseTipShown = true;
                this.ui.showToast('變形混入成功', '守衛對偽裝成同袍的洛基毫無戒心！繼續深入寶庫吧。', 'shard', 3000);
              }
            } else if (!this.player.isInvisible) {
              guard.alertFlash = 1.2;
              this.caughtCooldown = 2.0;
              this.sound.playGuardAlert();
              this.ui.triggerScreenFlash();
              this.player.position.copy(this.world.landmarks.vaultResetPos);
              this.player.yaw = Math.PI * 0.5;
              this.ui.showToast(
                '被寶庫守衛攔截！',
                '「二王子，典禮期間禁止擅入寶庫！」按 2 變形守衛混入，或按 3 隱形潛入！',
                'alert',
                3800
              );
              break;
            }
          }
        }
      }
    }
  }

  update(dt) {
    if (!this.active || !this.world) return;
    this.elapsed += dt;

    // 虛空墜落電影過場模式
    if (this.voidFallActive) {
      this.world.update(dt);
      this.voidLineTimer += dt;
      if (this.voidLineTimer >= this.voidLineDuration) {
        this.advanceVoidSubtitle();
        if (!this.voidFallActive) return;
      }

      // 洛基在浩瀚星海中優雅失重翻轉墜落
      this.loki.root.position.y = Math.sin(this.elapsed * 0.9) * 0.35;
      this.loki.root.rotation.x = 0.65 + Math.sin(this.elapsed * 0.5) * 0.25;
      this.loki.root.rotation.y += dt * 0.35;
      this.loki.root.rotation.z = 0.22 + Math.cos(this.elapsed * 0.6) * 0.18;
      if (this.loki.cape) {
        this.loki.cape.rotation.x = 0.45 + Math.sin(this.elapsed * 4.5) * 0.16;
      }

      const ang = this.elapsed * 0.22;
      this.camera.position.set(Math.sin(ang) * 4.8, 1.4 + Math.cos(ang * 0.7) * 0.6, Math.cos(ang) * 4.8);
      this.camera.lookAt(0, 0.8, 0);
      return;
    }

    // 命中停頓（打擊感關鍵：短暫凍結戰鬥物理但仍更新特效）
    if (this.vfx.hitstopTimer > 0) {
      this.vfx.hitstopTimer = Math.max(0, this.vfx.hitstopTimer - dt);
      this.vfx.update(dt * 0.35);
      return;
    }

    // 冰霜巨人藍膚平滑過渡
    if (Math.abs(this.frostSkinCurrent - this.frostSkinTarget) > 0.005) {
      const step = dt * 1.15;
      if (this.frostSkinCurrent < this.frostSkinTarget) {
        this.frostSkinCurrent = Math.min(this.frostSkinTarget, this.frostSkinCurrent + step);
      } else {
        this.frostSkinCurrent = Math.max(this.frostSkinTarget, this.frostSkinCurrent - step);
      }
      this.loki.setFrostSkin(this.frostSkinCurrent);
    }

    this.world.update(dt);
    this.vfx.update(dt);

    // 任務光標動畫
    if (this.waypointGroup && this.waypointGroup.visible) {
      const p = 1 + Math.sin(this.elapsed * 3.8) * 0.14;
      this.waypointRing.scale.set(p, p, 1);
      this.waypointDiamond.position.y = 3.05 + Math.sin(this.elapsed * 2.8) * 0.2;
      this.waypointDiamond.rotation.y += dt * 1.9;
    }

    const canMove = !this.ui.dialogueActive;
    this.player.update(dt, canMove);

    // 場景內 NPC 待機動畫
    if (this.sceneIndex === 1) {
      this._updateVaultGuards(dt);
      animateHumanoidWalk(this.npcs.odin, dt, 0, this.elapsed);
      animateHumanoidWalk(this.npcs.thor, dt, 0, this.elapsed);
      animateHumanoidWalk(this.npcs.frigga, dt, 0, this.elapsed);
      this.npcs.nobles.forEach((n) => animateHumanoidWalk(n, dt, 0, this.elapsed));
    } else if (this.sceneIndex === 3) {
      animateHumanoidWalk(this.npcs.odin, dt, 0, this.elapsed);
      animateHumanoidWalk(this.npcs.frigga, dt, 0, this.elapsed);
      animateHumanoidWalk(this.npcs.sif, dt, 0, this.elapsed);
      this.npcs.guards.forEach((g) => animateHumanoidWalk(g, dt, 0, this.elapsed));
      this.npcs.nobles.forEach((n) => animateHumanoidWalk(n, dt, 0, this.elapsed));
    }

    // 敵人、隊友與 Boss 更新
    if (canMove) {
      for (const e of this.enemies) {
        e.update(dt, this.player, this.allies);
      }
      for (const ally of this.allies) {
        ally.update(dt, this.enemies, this.player.position);
      }
      if (this.boss && this.boss.active) {
        this.boss.update(dt, this.player);
      }
    } else {
      for (const ally of this.allies) {
        animateHumanoidWalk(ally.rig, dt, 0, this.elapsed);
      }
      if (this.npcs.odin && this.npcs.odin.root.visible) {
        animateHumanoidWalk(this.npcs.odin, dt, 0, this.elapsed);
      }
      if (this.npcs.thor && this.sceneIndex === 4 && !this.boss?.active) {
        animateHumanoidWalk(this.npcs.thor, dt, 0, this.elapsed);
      }
    }

    // 更新戰鬥進度與自動觸發劇情點
    if (canMove) {
      const aliveEnemies = this.enemies.filter((e) => !e.dead).length;

      if (this.sceneIndex === 1 && this.subStage === 'vault_combat') {
        this.ui.setQuest(
          `寶庫激戰（剩餘 ${aliveEnemies} / 3 名冰霜巨人）`,
          '按 1 召喚分身／再按 1 換位繞背，按 3 隱形、Q 念力、F 匕首連段背刺！',
          0,
          4
        );
        if (aliveEnemies === 0) {
          this._triggerCoronationInterrupted();
        }
      } else if (this.sceneIndex === 2 && this.subStage === 'wave_1') {
        this.ui.setQuest(
          `約頓海姆激戰 第 1 波（剩餘 ${aliveEnemies} 名）`,
          '與索爾、希芙並肩擊退冰霜巨人！',
          1,
          4
        );
        if (aliveEnemies === 0) {
          this._spawnJotunWave(2);
        }
      } else if (this.sceneIndex === 2 && this.subStage === 'wave_2') {
        this.ui.setQuest(
          `約頓海姆激戰 第 2 波（剩餘 ${aliveEnemies} 名）`,
          '擊倒冰霜巨人統領與寒冰掠奪者！',
          1,
          4
        );
        if (aliveEnemies === 0) {
          this._triggerBlueSkinAndOdinRescue();
        }
      } else if (this.sceneIndex === 3 && this.subStage === 'approach_odin') {
        if (this.player.position.distanceTo(this.npcs.odin.root.position) < 3.5) {
          this._triggerOdinConfrontation();
        }
      }
    }

    // 同步 HUD 血量、互動提示與技能列
    this.ui.updatePlayerHp(this.player.hp, this.player.maxHp);
    this.ui.updateChapter2Skills(this.player.getSkillUIState());
    if (canMove) {
      const nearby = this.getNearbyInteractable();
      this.ui.setInteractPrompt(nearby ? nearby.label : null);
    } else {
      this.ui.setInteractPrompt(null);
    }
  }

  render(renderer) {
    if (!this.active) return;
    renderer.render(this.scene, this.camera);
  }
}
