import * as THREE from 'three';

/**
 * 5 個散落於阿斯嘉花園的「故事碎片」設定（位置與劇情文案）
 */
export const STORY_SHARDS_DATA = [
  {
    id: 'shard_palace',
    title: '金宮的低語',
    locationHint: '宮殿階梯前',
    pos: new THREE.Vector3(-6.8, 0, -16.2),
    lore: '侍從們總在背後說，雷霆的繼承人天生耀眼，而安靜的二王子眼底，藏著連奧丁也讀不透的薄霧。'
  },
  {
    id: 'shard_fountain',
    title: '母親的第一道咒語',
    locationHint: '花園噴泉南畔',
    pos: new THREE.Vector3(6.8, 0, 10.6),
    lore: '弗麗嘉教會洛基的第一個幻術並非攻伐之術，而是翩翩起舞的翠綠光蝶——只為讓被兄長嘲笑的小男孩破涕為笑。'
  },
  {
    id: 'shard_colonnade',
    title: '陰影裡的秘密',
    locationHint: '西側大理石柱廊',
    pos: new THREE.Vector3(-19.4, 0, -1.0),
    lore: '洛基很早就懂得了：當阿斯嘉的目光全落在金光之上，每一道石柱後的陰影，便都屬於他一個人。'
  },
  {
    id: 'shard_vault',
    title: '寒冰的微弱呼喚',
    locationHint: '寶庫外廊北角',
    pos: new THREE.Vector3(16.8, 0, -16.8),
    lore: '每當偷偷經過寶庫外牆，洛基總覺得高門深處有某股寒意在低聲喚他——冰冷刺骨，卻又奇異地不曾令他受傷。'
  },
  {
    id: 'shard_training',
    title: '袖中的細刃',
    locationHint: '訓練場旗幟旁',
    pos: new THREE.Vector3(19.2, 0, 21.4),
    lore: '索爾喜歡沉重喧囂的戰錘，而洛基偏愛藏於袖口的細長金匕——無聲、俐落，且總在對手大意時派上用場。'
  }
];

/**
 * 全劇跨章節故事碎片總目錄（供世界樹自由模式故事碑展示與收集）
 */
export const ALL_STORY_SHARDS = [
  ...STORY_SHARDS_DATA.map((s) => ({ ...s, chapter: '第一章 · 童年' })),
  {
    id: 'shard_bifrost',
    chapter: '第二章 · 阿斯嘉',
    title: '彩虹橋的裂痕',
    locationHint: '彩虹橋星海盡頭（世界樹收集）',
    lore: '他曾以為奪下金宮王座就能證明自己配得上父親的目光，直到鬆手墜入虛空才明白，王座從來不是被愛的條件。'
  },
  {
    id: 'shard_newyork',
    chapter: '第三章 · 紐約',
    title: '魔方與藍光權杖',
    locationHint: '曼哈頓傳送門（世界樹收集）',
    lore: '那場降臨中庭的狂妄宣告，讓他第一次輸給一群守護彼此的凡人——而腳邊滾落的魔方，悄然推開了橘色時間門。'
  },
  {
    id: 'shard_tva_stones',
    chapter: '第四章 · TVA',
    title: '抽屜裡的無限寶石',
    locationHint: 'TVA 證物室（世界樹收集）',
    lore: '九界爭奪的無上神石在 TVA 只是一把彩色鎮紙；唯有在魔法失效的地方，洛基才開始看清「沒有光環的自己」。'
  },
  {
    id: 'shard_classic_asgard',
    chapter: '第四章 · 虛空',
    title: '老者的金宮幻象',
    locationHint: '虛空據點（世界樹收集）',
    lore: '經典老年洛基在風暴裡召喚出整座燦爛阿斯嘉——那一刻他證明了：洛基的力量，遠比他們自己以為的更加遼闊。'
  },
  {
    id: 'shard_centuries',
    chapter: '第五章 · 時間滑移',
    title: '幾百年的重來',
    locationHint: '織布機走廊（世界樹收集）',
    lore: '一次又一次倒帶、花上數百年學會時間物理，只為了讓朋友活下去——昔日只想贏的詭計之神，終於學會了守護。'
  },
  {
    id: 'shard_yggdrasil',
    chapter: '終章 · 時間之神',
    title: '榮耀的使命',
    locationHint: '世界樹王座（世界樹收集）',
    lore: '「我知道我需要成為什麼樣的神。為了你，為了我們所有人。」萬千瀕死分支在他掌心重綻翠綠，化作永恆的世界樹。'
  }
];

const SHARD_STORE_KEY = 'loki_game_collected_shards_v1';

export function getPersistedShardIds() {
  try {
    const raw = localStorage.getItem(SHARD_STORE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function persistShardId(id) {
  if (!id) return [];
  const cur = new Set(getPersistedShardIds());
  cur.add(id);
  const next = Array.from(cur);
  try {
    localStorage.setItem(SHARD_STORE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

/**
 * 視覺特效與收集品管理器（幻術蝴蝶群、變身／隱形粒子、剪髮金絲、故事碎片、任務光標）
 */
export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.butterflySwarms = [];
    this.bursts = [];
    this.shards = [];
    this.elapsed = 0;

    this._createWaypointBeacon();
    this._createStoryShards();
  }

  _createWaypointBeacon() {
    this.beaconGroup = new THREE.Group();

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe07d,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.beaconRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.02, 32), ringMat);
    this.beaconRing.rotation.x = -Math.PI / 2;
    this.beaconRing.position.y = 0.08;
    this.beaconGroup.add(this.beaconRing);

    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xffe680,
      emissive: 0xffbd38,
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.6
    });
    this.beaconDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), gemMat);
    this.beaconDiamond.position.y = 2.95;
    this.beaconGroup.add(this.beaconDiamond);

    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);
  }

  setWaypoint(pos) {
    if (!pos) {
      this.beaconGroup.visible = false;
      return;
    }
    this.beaconGroup.visible = true;
    this.beaconGroup.position.set(pos.x, 0, pos.z);
  }

  _createStoryShards() {
    const coreMatBase = new THREE.MeshStandardMaterial({
      color: 0x5ff5b0,
      emissive: 0x26d68c,
      emissiveIntensity: 1.15,
      roughness: 0.15,
      metalness: 0.35
    });
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xffda6b,
      emissive: 0xe6a832,
      emissiveIntensity: 0.75,
      roughness: 0.22,
      metalness: 0.8
    });

    STORY_SHARDS_DATA.forEach((data, idx) => {
      const group = new THREE.Group();
      group.position.set(data.pos.x, 1.15, data.pos.z);

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), coreMatBase.clone());
      core.scale.set(0.82, 1.35, 0.82);
      group.add(core);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.036, 10, 28), haloMat);
      halo.rotation.x = Math.PI * 0.36;
      group.add(halo);

      const groundGlow = new THREE.Mesh(
        new THREE.CircleGeometry(0.68, 24),
        new THREE.MeshBasicMaterial({
          color: 0x46e09c,
          transparent: true,
          opacity: 0.28,
          depthWrite: false
        })
      );
      groundGlow.rotation.x = -Math.PI / 2;
      groundGlow.position.y = -1.08;
      group.add(groundGlow);

      this.scene.add(group);
      this.shards.push({
        data,
        group,
        core,
        halo,
        collected: false,
        phase: idx * 1.1
      });
    });
  }

  resetShards() {
    this.shards.forEach((s) => {
      s.collected = false;
      s.group.visible = true;
    });
  }

  checkShardCollection(playerPos, onCollect) {
    for (const s of this.shards) {
      if (s.collected) continue;
      const dx = playerPos.x - s.data.pos.x;
      const dz = playerPos.z - s.data.pos.z;
      if (dx * dx + dz * dz < 1.75 * 1.75) {
        s.collected = true;
        s.group.visible = false;
        persistShardId(s.data.id);
        this.spawnMagicBurst(new THREE.Vector3(s.data.pos.x, 1.15, s.data.pos.z), 0x46e09c, 18);
        if (onCollect) onCollect(s.data);
      }
    }
  }

  getCollectedIds() {
    return this.shards.filter((s) => s.collected).map((s) => s.data.id);
  }

  /**
   * 召喚幻術蝴蝶（小幻術或終幕失控大蝴蝶風暴）
   */
  spawnButterflies(origin, { count = 14, duration = 5.8, radius = 1.8, isChaosStorm = false } = {}) {
    const swarmGroup = new THREE.Group();
    swarmGroup.position.set(origin.x, 0, origin.z);
    this.scene.add(swarmGroup);

    const wingGeo = new THREE.CircleGeometry(isChaosStorm ? 0.24 : 0.16, 12);
    const matGreenWing = new THREE.MeshBasicMaterial({
      color: 0x52f2a8,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    });
    const matGoldWing = new THREE.MeshBasicMaterial({
      color: 0xffe074,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    });

    const butterflies = [];
    for (let i = 0; i < count; i++) {
      const bf = new THREE.Group();
      const wingMat = i % 2 === 0 ? matGreenWing : matGoldWing;

      const leftWing = new THREE.Mesh(wingGeo, wingMat);
      leftWing.position.x = -0.11;
      bf.add(leftWing);

      const rightWing = new THREE.Mesh(wingGeo, wingMat);
      rightWing.position.x = 0.11;
      bf.add(rightWing);

      swarmGroup.add(bf);
      butterflies.push({
        group: bf,
        leftWing,
        rightWing,
        angle: Math.random() * Math.PI * 2,
        orbitR: (0.35 + Math.random() * 0.85) * radius,
        height: 0.8 + Math.random() * (isChaosStorm ? 4.8 : 1.6),
        speed: (1.4 + Math.random() * 1.9) * (Math.random() < 0.5 ? 1 : -1),
        flapPhase: Math.random() * Math.PI * 2
      });
    }

    // 地面誘餌光環（顯示假聲音與幻術吸引範圍）
    const ringMat = new THREE.MeshBasicMaterial({
      color: isChaosStorm ? 0x52f2a8 : 0xffe074,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const decoyRing = new THREE.Mesh(new THREE.RingGeometry(0.3, isChaosStorm ? 4.8 : 1.35, 32), ringMat);
    decoyRing.rotation.x = -Math.PI / 2;
    decoyRing.position.y = 0.07;
    swarmGroup.add(decoyRing);

    this.butterflySwarms.push({
      group: swarmGroup,
      butterflies,
      decoyRing,
      ringMat,
      age: 0,
      duration,
      isChaosStorm
    });
  }

  /**
   * 魔法爆散微光（變蛇、隱形、拾取碎片等）
   */
  spawnMagicBurst(pos, colorHex = 0x46e09c, count = 14) {
    const group = new THREE.Group();
    group.position.copy(pos);
    this.scene.add(group);

    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92
    });
    const particles = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.08 + Math.random() * 0.05, 10, 10), mat);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.4;
      const vy = 0.8 + Math.random() * 2.2;
      group.add(m);
      particles.push({ mesh: m, vx: Math.cos(a) * spd, vy, vz: Math.sin(a) * spd });
    }
    this.bursts.push({ group, mat, particles, age: 0, duration: 0.85 });
  }

  /**
   * 剪掉希芙金髮時的散落金絲特效
   */
  spawnHairScatter(pos) {
    const group = new THREE.Group();
    group.position.copy(pos);
    this.scene.add(group);

    const mat = new THREE.MeshStandardMaterial({
      color: 0xf7cf54,
      emissive: 0xd9a126,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 1,
      roughness: 0.35
    });
    const particles = [];
    for (let i = 0; i < 18; i++) {
      const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.24, 6, 8), mat);
      strand.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.9 + Math.random() * 1.9;
      group.add(strand);
      particles.push({
        mesh: strand,
        vx: Math.cos(a) * spd,
        vy: 1.5 + Math.random() * 1.6,
        vz: Math.sin(a) * spd,
        gravity: 4.2
      });
    }
    this.bursts.push({ group, mat, particles, age: 0, duration: 1.35 });
  }

  clearTransients() {
    for (const s of this.butterflySwarms) {
      this.scene.remove(s.group);
    }
    this.butterflySwarms = [];
    for (const b of this.bursts) {
      this.scene.remove(b.group);
    }
    this.bursts = [];
  }

  update(dt) {
    this.elapsed += dt;

    // 任務指引光標動畫
    if (this.beaconGroup.visible) {
      const pulse = 1 + Math.sin(this.elapsed * 3.6) * 0.14;
      this.beaconRing.scale.set(pulse, pulse, 1);
      this.beaconDiamond.position.y = 2.95 + Math.sin(this.elapsed * 2.8) * 0.22;
      this.beaconDiamond.rotation.y += dt * 1.8;
    }

    // 故事碎片漂浮與旋轉
    for (const s of this.shards) {
      if (s.collected) continue;
      s.group.position.y = 1.15 + Math.sin(this.elapsed * 2.3 + s.phase) * 0.18;
      s.core.rotation.y += dt * 1.6;
      s.halo.rotation.z += dt * 1.1;
      s.halo.rotation.y += dt * 0.7;
    }

    // 幻術蝴蝶群更新
    for (let i = this.butterflySwarms.length - 1; i >= 0; i--) {
      const swarm = this.butterflySwarms[i];
      swarm.age += dt;
      const lifeLeft = 1 - swarm.age / swarm.duration;

      if (lifeLeft <= 0) {
        this.scene.remove(swarm.group);
        this.butterflySwarms.splice(i, 1);
        continue;
      }

      const ringPulse = 0.85 + Math.sin(swarm.age * 5.2) * 0.18;
      swarm.decoyRing.scale.set(ringPulse, ringPulse, 1);
      swarm.ringMat.opacity = Math.min(0.48, lifeLeft * 1.2);

      for (const bf of swarm.butterflies) {
        bf.angle += bf.speed * dt;
        const r = swarm.isChaosStorm
          ? bf.orbitR * (0.75 + Math.sin(swarm.age * 1.4 + bf.flapPhase) * 0.35)
          : bf.orbitR;
        const rise = swarm.isChaosStorm ? Math.sin(swarm.age * 2.1 + bf.flapPhase) * 0.85 : Math.sin(swarm.age * 3.0 + bf.flapPhase) * 0.25;
        bf.group.position.set(
          Math.cos(bf.angle) * r,
          Math.max(0.45, bf.height + rise),
          Math.sin(bf.angle) * r
        );
        bf.group.rotation.y = -bf.angle;
        const flap = Math.sin(this.elapsed * 22 + bf.flapPhase) * 0.85;
        bf.leftWing.rotation.y = flap;
        bf.rightWing.rotation.y = -flap;
        const fadeScale = Math.min(1, lifeLeft * 3);
        bf.group.scale.setScalar(fadeScale);
      }
    }

    // 爆散特效更新
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      const t = b.age / b.duration;
      if (t >= 1) {
        this.scene.remove(b.group);
        this.bursts.splice(i, 1);
        continue;
      }
      b.mat.opacity = 1 - t;
      for (const p of b.particles) {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy -= (p.gravity || 2.1) * dt;
        p.mesh.rotation.x += dt * 3.2;
        p.mesh.rotation.y += dt * 2.4;
      }
    }
  }
}
