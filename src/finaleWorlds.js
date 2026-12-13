import * as THREE from 'three';
import { ALL_STORY_SHARDS } from './effects.js';

function createCosmosSkyMesh({ tintA = [0.02, 0.08, 0.09], tintB = [0.09, 0.24, 0.18], starBoost = 1.0 } = {}) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTintA: { value: new THREE.Vector3(...tintA) },
      uTintB: { value: new THREE.Vector3(...tintB) },
      uStarBoost: { value: starBoost },
      uBloom: { value: 0 }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTintA;
      uniform vec3 uTintB;
      uniform float uStarBoost;
      uniform float uBloom;
      varying vec3 vDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        float y = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
        float neb = sin(vDir.x * 4.2 + uTime * 0.12) * cos(vDir.z * 3.8 - uTime * 0.09) * 0.5 + 0.5;
        float band = exp(-abs(vDir.y - 0.08 * sin(vDir.x * 3.0)) * 3.6);
        vec3 col = mix(uTintA, uTintB, y * 0.55 + neb * 0.45);
        col += vec3(0.08, 0.52, 0.34) * band * (0.28 + uBloom * 0.55);
        col += vec3(0.45, 0.36, 0.12) * band * neb * (0.14 + uBloom * 0.32);

        // 璀璨星塵
        vec3 cell = floor(vDir * 145.0);
        float s = hash(cell);
        float star = smoothstep(0.992, 1.0, s) * (0.65 + 0.35 * sin(uTime * 3.2 + s * 60.0));
        col += vec3(0.88, 0.98, 0.94) * star * uStarBoost;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(240, 32, 24), mat);
  return { mesh, mat };
}

function createCosmicSignTexture(title, subtitle = '', { accent = '#52ffae', bg = '#0b1e1a' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#070f0e';
  ctx.beginPath();
  ctx.roundRect(0, 0, 512, 176, 20);
  ctx.fill();

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 160, 16);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 148, 12);
  ctx.stroke();

  ctx.fillStyle = '#f8f2dc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText(title, 256, subtitle ? 68 : 88);

  if (subtitle) {
    ctx.font = '600 22px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    ctx.fillStyle = accent;
    ctx.fillText(subtitle, 256, 124);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 打造精緻黑曜金繕「時間之神王座」（Obsidian & Gold Throne at the End of Time）
 */
export function buildTimeGodThroneMesh() {
  const g = new THREE.Group();
  const matObsidian = new THREE.MeshStandardMaterial({ color: 0x161c20, roughness: 0.28, metalness: 0.45 });
  const matGold = new THREE.MeshStandardMaterial({
    color: 0xecc04e,
    roughness: 0.22,
    metalness: 0.86,
    emissive: 0x6b480a,
    emissiveIntensity: 0.24
  });
  const matEmerald = new THREE.MeshStandardMaterial({
    color: 0x62ffba,
    emissive: 0x22d989,
    emissiveIntensity: 1.4,
    roughness: 0.16
  });

  // 圓潤底座階台
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.65, 0.28, 32), matObsidian);
  base1.position.y = 0.14;
  g.add(base1);
  const baseTrim = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.05, 10, 40), matGold);
  baseTrim.rotation.x = Math.PI / 2;
  baseTrim.position.y = 0.28;
  g.add(baseTrim);

  // 王座座體（貼合端坐高度 y ≈ 0.82）
  const seatPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.68, 24), matObsidian);
  seatPedestal.scale.set(1.12, 1, 0.92);
  seatPedestal.position.y = 0.56;
  seatPedestal.castShadow = true;
  g.add(seatPedestal);

  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.9, 0.14, 24), matEmerald);
  cushion.scale.set(1.06, 1, 0.86);
  cushion.position.y = 0.92;
  g.add(cushion);

  // 高聳流線神座靠背（帶金繕脈紋與雙角弧頂）
  const backMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.88, 2.2, 12, 20), matObsidian);
  backMain.scale.set(1.08, 1.0, 0.28);
  backMain.position.set(0, 2.05, -0.78);
  backMain.castShadow = true;
  g.add(backMain);

  const backGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.065, 12, 32, Math.PI), matGold);
  backGoldRim.position.set(0, 2.55, -0.68);
  g.add(backGoldRim);

  // 靠背中央翡翠時間符文線
  const runeVein = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 2.1, 8, 12), matEmerald);
  runeVein.position.set(0, 2.1, -0.52);
  g.add(runeVein);

  // 兩側流線扶手
  for (const side of [-1, 1]) {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.92, 0.72, -0.62),
      new THREE.Vector3(side * 1.04, 1.24, -0.15),
      new THREE.Vector3(side * 0.96, 1.18, 0.56),
      new THREE.Vector3(side * 0.88, 0.62, 0.68)
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 20, 0.11, 10, false), matObsidian);
    g.add(arm);

    const armFinial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), matGold);
    armFinial.position.set(side * 0.96, 1.22, 0.58);
    g.add(armFinial);
  }

  return g;
}

/**
 * 打造參天發光 3D 「翡翠世界樹（Yggdrasil）」結構
 * 支援由 scale 0 → 1 壯麗成長動畫，並能穩定流暢渲染！
 */
export function buildYggdrasilTreeMesh({ height = 42, branchCount = 26 } = {}) {
  const treeGroup = new THREE.Group();

  const matTrunkCore = new THREE.MeshStandardMaterial({
    color: 0x3ef5a6,
    emissive: 0x16c97a,
    emissiveIntensity: 1.55,
    roughness: 0.2,
    metalness: 0.18
  });
  const matGoldStrand = new THREE.MeshStandardMaterial({
    color: 0xffe488,
    emissive: 0xe6ab2c,
    emissiveIntensity: 1.25,
    roughness: 0.22,
    metalness: 0.45
  });
  const matOuterStrand = new THREE.MeshBasicMaterial({
    color: 0x6effc8,
    transparent: true,
    opacity: 0.84
  });

  const animatedStrands = [];

  // 1. 樹幹核心螺旋交織時間股（12 條從下方根系盤旋收束至王座核心，再向上炸裂成參天巨冠！）
  for (let i = 0; i < 12; i++) {
    const baseAngle = (i / 12) * Math.PI * 2;
    const pts = [];
    for (let k = 0; k <= 16; k++) {
      const f = k / 16; // 0(深根) -> 0.28(樹腰收束) -> 1.0(參天樹冠)
      const y = -14 + f * (height + 14);
      let r;
      if (f < 0.26) {
        const rf = 1 - f / 0.26;
        r = 1.6 + rf * rf * 16.5;
      } else if (f < 0.52) {
        r = 1.45 + Math.sin(((f - 0.26) / 0.26) * Math.PI) * 1.1;
      } else {
        const cf = (f - 0.52) / 0.48;
        r = 1.6 + Math.pow(cf, 1.38) * (20 + (i % 3) * 6.5);
      }
      const twist = baseAngle + f * 3.8 * (i % 2 === 0 ? 1 : -1);
      pts.push(new THREE.Vector3(Math.cos(twist) * r, y, Math.sin(twist) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 52, i % 3 === 0 ? 0.36 : 0.24, 8, false),
      i % 4 === 0 ? matGoldStrand : matTrunkCore
    );
    treeGroup.add(tube);
    animatedStrands.push(tube);
  }

  // 2. 冠層向外舒展的萬千翠綠分支光流
  for (let i = 0; i < branchCount; i++) {
    const ang = (i / branchCount) * Math.PI * 2 + (i % 3) * 0.2;
    const startY = height * (0.42 + (i % 5) * 0.08);
    const reach = 14 + (i % 4) * 6.5;
    const endY = startY + 7 + (i % 3) * 5.2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 1.8, startY, Math.sin(ang) * 1.8),
      new THREE.Vector3(Math.cos(ang + 0.25) * (reach * 0.48), startY + (endY - startY) * 0.55, Math.sin(ang + 0.25) * (reach * 0.48)),
      new THREE.Vector3(Math.cos(ang + 0.52) * reach, endY, Math.sin(ang + 0.52) * reach),
      new THREE.Vector3(Math.cos(ang + 0.7) * (reach * 1.24), endY + 2.2 - (i % 2) * 3.2, Math.sin(ang + 0.7) * (reach * 1.24))
    ]);
    const bMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 26, 0.14 + (i % 3) * 0.04, 6, false),
      i % 5 === 0 ? matGoldStrand : matOuterStrand
    );
    treeGroup.add(bMesh);
  }

  // 3. 樹冠星海微光葉簇（InstancedMesh 高效呈現數百枚發光翡翠光葉）
  const leafCount = 220;
  const leafGeo = new THREE.OctahedronGeometry(0.45, 1);
  const leafMat = new THREE.MeshBasicMaterial({
    color: 0x86ffd0,
    transparent: true,
    opacity: 0.76
  });
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < leafCount; i++) {
    const a = i * 2.39996; // 黃金角分布
    const rad = 4.5 + Math.sqrt(i / leafCount) * 24.0;
    const ly = height * 0.56 + Math.sin(i * 1.7) * 8.5 + (rad * 0.22);
    dummy.position.set(Math.cos(a) * rad, ly, Math.sin(a) * rad);
    dummy.rotation.set(i * 0.5, i * 0.8, 0);
    const sc = 0.65 + (i % 5) * 0.28;
    dummy.scale.set(sc, sc * 0.55, sc);
    dummy.updateMatrix();
    leafInst.setMatrixAt(i, dummy.matrix);
  }
  leafInst.instanceMatrix.needsUpdate = true;
  treeGroup.add(leafInst);

  // 中央樹心柔和光球
  const heartGlow = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0x9bffd4, transparent: true, opacity: 0.34, depthWrite: false })
  );
  heartGlow.position.y = height * 0.32;
  treeGroup.add(heartGlow);

  return {
    group: treeGroup,
    leafInst,
    heartGlow,
    update: (t) => {
      treeGroup.rotation.y = Math.sin(t * 0.18) * 0.08;
      leafInst.rotation.y = t * 0.04;
      heartGlow.scale.setScalar(1 + Math.sin(t * 2.4) * 0.12);
    }
  };
}

/**
 * =========================================================================
 * 終章場景二：織布機走廊外部天橋（Loom Gangway）與可摧毀時間織布機
 * 玩家操控換上時間之神長袍的洛基，迎著時間輻射步步走向旋轉巨環，親手擊碎織布機！
 * =========================================================================
 */
export function buildLoomGangwayWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  scene.background = new THREE.Color(0x160e08);
  scene.fog = new THREE.FogExp2(0x1f1208, 0.0085);

  const sky = createCosmosSkyMesh({ tintA: [0.16, 0.07, 0.03], tintB: [0.28, 0.14, 0.05], starBoost: 0.7 });
  worldGroup.add(sky.mesh);

  const hemi = new THREE.HemisphereLight(0xffdca0, 0x26382e, 1.35);
  worldGroup.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffd288, 1.7);
  keyLight.position.set(16, 28, 18);
  keyLight.castShadow = true;
  worldGroup.add(keyLight);

  const loomCoreLight = new THREE.PointLight(0xffa438, 42, 70, 1.15);
  loomCoreLight.position.set(0, 5.2, -46);
  worldGroup.add(loomCoreLight);

  const emeraldPlayerLight = new THREE.PointLight(0x46ffaa, 16, 26, 1.2);
  emeraldPlayerLight.position.set(0, 3.0, 0);
  worldGroup.add(emeraldPlayerLight);

  const matDeck = new THREE.MeshStandardMaterial({ color: 0x382a20, roughness: 0.5, metalness: 0.42 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xd99f42, roughness: 0.25, metalness: 0.82 });
  const matBronze = new THREE.MeshStandardMaterial({ color: 0x563c24, roughness: 0.38, metalness: 0.68 });
  const matOrangeGlow = new THREE.MeshStandardMaterial({
    color: 0xffc668,
    emissive: 0xff7a14,
    emissiveIntensity: 1.8
  });

  // 身後 TVA 巨型發光防爆氣閘大門（剛踏出的起點！）
  const airlockBack = new THREE.Group();
  airlockBack.position.set(0, 0, 14.5);
  const airlockWall = new THREE.Mesh(new THREE.BoxGeometry(16, 9, 1.4), matBronze);
  airlockWall.position.y = 4.5;
  airlockBack.add(airlockWall);
  const airlockArch = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.32, 12, 32, Math.PI), matBrass);
  airlockArch.position.set(0, 2.4, -0.75);
  airlockBack.add(airlockArch);
  const airlockGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 4.6),
    new THREE.MeshBasicMaterial({ color: 0xffcf78, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  airlockGlow.position.set(0, 2.3, -0.76);
  airlockBack.add(airlockGlow);
  worldGroup.add(airlockBack);

  // 筆直伸向時間織布機的長金屬防輻射天橋（z ∈ [-34, 14]）
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, 50), matDeck);
  walkway.position.set(0, -0.18, -10);
  walkway.receiveShadow = true;
  worldGroup.add(walkway);

  // 天橋末端八角操作平台（近距離面向時間織布機）
  const endDeck = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 0.42, 24), matDeck);
  endDeck.position.set(0, -0.21, -34.5);
  endDeck.receiveShadow = true;
  worldGroup.add(endDeck);

  const endRim = new THREE.Mesh(new THREE.TorusGeometry(6.9, 0.14, 10, 40), matBrass);
  endRim.rotation.x = Math.PI / 2;
  endRim.position.set(0, 0.04, -34.5);
  worldGroup.add(endRim);

  // 天橋兩側扶手與發光導引條
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 46), matOrangeGlow);
    strip.position.set(side * 2.55, 0.04, -9);
    worldGroup.add(strip);

    for (let z = 12; z >= -28; z -= 4.5) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 10), matBrass);
      post.position.set(side * 2.7, 0.55, z);
      worldGroup.add(post);
    }
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 42, 10), matBrass);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * 2.7, 1.1, -8);
    worldGroup.add(rail);
  }

  // ===== 巨型時間織布機（位於天橋盡頭前方 z = -47，可被玩家親手擊碎！） =====
  const loomGroup = new THREE.Group();
  loomGroup.position.set(0, 4.6, -47);
  worldGroup.add(loomGroup);

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(13.2, 0.88, 16, 64), matBrass);
  const ringMid = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.58, 14, 52), matBronze);
  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.38, 12, 44), matOrangeGlow);
  const coreOrb = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 24, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff4cc, transparent: true, opacity: 0.94 })
  );
  loomGroup.add(ringOuter, ringMid, ringInner, coreOrb);

  // 奔湧橫貫的時間線光流
  const strandList = [];
  for (let i = 0; i < 10; i++) {
    const pts = [];
    for (let k = 0; k <= 12; k++) {
      const f = k / 12;
      const lx = -38 + f * 76;
      const spread = Math.abs(f - 0.5) * 2;
      const ang = i * 0.68 + f * 4.4;
      const rad = 1.4 + spread * (6.2 + (i % 3) * 3.0);
      pts.push(new THREE.Vector3(lx, Math.sin(ang) * rad, Math.cos(ang) * rad * 0.55));
    }
    const stMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xffd26e : 0x76f0ff,
      transparent: true,
      opacity: 0.85
    });
    const st = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, 0.16, 8, false), stMat);
    loomGroup.add(st);
    strandList.push({ mesh: st, mat: stMat });
  }

  // 時間輻射逆風粒子流
  const windMotes = [];
  const windMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.85, 4, 6), windMat);
    m.rotation.x = Math.PI / 2;
    m.position.set((Math.random() - 0.5) * 14, 0.6 + Math.random() * 6.5, -42 + Math.random() * 56);
    worldGroup.add(m);
    windMotes.push({ mesh: m, spd: 12 + Math.random() * 14 });
  }

  // 織布機碎裂片（摧毀時向宇宙四散！）
  const shatterShards = [];
  let shattered = false;
  let shatterAge = 0;

  const shatterLoom = () => {
    if (shattered) return;
    shattered = true;
    shatterAge = 0;
    ringOuter.visible = false;
    ringMid.visible = false;
    ringInner.visible = false;
    coreOrb.visible = false;

    // 時間線瞬間褪為瀕死灰白色，氣氛沉靜下來！
    strandList.forEach((s) => {
      s.mat.color.setHex(0xb8c4cc);
      s.mat.opacity = 0.42;
    });
    sky.mat.uniforms.uTintA.value.set(0.02, 0.05, 0.06);
    sky.mat.uniforms.uTintB.value.set(0.05, 0.14, 0.12);
    scene.background.setHex(0x071012);
    scene.fog.color.setHex(0x091618);
    loomCoreLight.color.setHex(0x52ffaa);
    loomCoreLight.intensity = 24;

    for (let i = 0; i < 44; i++) {
      const shard = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45 + Math.random() * 0.75, 0),
        i % 3 === 0 ? matOrangeGlow : matBrass
      );
      const a = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 9;
      shard.position.set(Math.cos(a) * r, 4.6 + Math.sin(a) * r, -47 + (Math.random() - 0.5) * 3);
      worldGroup.add(shard);
      shatterShards.push({
        mesh: shard,
        vel: new THREE.Vector3(Math.cos(a) * (6 + Math.random() * 10), Math.sin(a) * (6 + Math.random() * 10), (Math.random() - 0.3) * 8),
        rot: new THREE.Vector3(Math.random() * 3, Math.random() * 3, Math.random() * 3)
      });
    }
  };

  const resolveMovement = (pos) => {
    if (pos.z < -28.5) {
      const dx = pos.x;
      const dz = pos.z + 34.5;
      const d = Math.hypot(dx, dz);
      if (d > 6.1) {
        pos.x = (dx / d) * 6.1;
        pos.z = -34.5 + (dz / d) * 6.1;
      }
    } else {
      pos.x = Math.max(-2.25, Math.min(2.25, pos.x));
      pos.z = Math.min(12.2, pos.z);
    }
    pos.y = 0;
    return pos;
  };

  const update = (dt, t, playerPos = null) => {
    sky.mat.uniforms.uTime.value = t;
    if (playerPos) {
      emeraldPlayerLight.position.set(playerPos.x, playerPos.y + 2.6, playerPos.z);
    }

    if (!shattered) {
      ringOuter.rotation.z = t * 0.55;
      ringMid.rotation.z = -t * 0.85;
      ringMid.rotation.x = Math.sin(t * 1.2) * 0.25;
      ringInner.rotation.y = t * 1.4;
      coreOrb.scale.setScalar(1 + Math.sin(t * 9) * 0.14);
      loomCoreLight.intensity = 38 + Math.sin(t * 11) * 10;
      for (const wm of windMotes) {
        wm.mesh.position.z += wm.spd * dt;
        if (wm.mesh.position.z > 15) {
          wm.mesh.position.z = -46;
          wm.mesh.position.x = (Math.random() - 0.5) * 14;
        }
      }
    } else {
      shatterAge += dt;
      windMat.opacity = Math.max(0.08, windMat.opacity - dt * 0.5);
      for (const sh of shatterShards) {
        sh.mesh.position.addScaledVector(sh.vel, dt);
        sh.vel.multiplyScalar(Math.max(0.92, 1 - dt * 0.45));
        sh.mesh.rotation.x += sh.rot.x * dt;
        sh.mesh.rotation.y += sh.rot.y * dt;
        if (shatterAge > 2.5) {
          sh.mesh.scale.multiplyScalar(Math.max(0, 1 - dt * 0.45));
        }
      }
    }

    strandList.forEach((s, idx) => {
      s.mesh.rotation.x = t * (shattered ? 0.08 : 0.45) * (idx % 2 === 0 ? 1 : -1);
    });
  };

  return {
    worldGroup,
    shatterLoom,
    resolveMovement,
    update,
    landmarks: {
      lokiSpawn: new THREE.Vector3(0, 0, 11.2),
      loomTargetPos: new THREE.Vector3(0, 0, -34.2)
    }
  };
}

/**
 * =========================================================================
 * 終章場景三／四：親手握住 6 條瀕死時間分支 → 登階坐上時間之神王座 → 綻放翡翠世界樹！
 * =========================================================================
 */
export function buildEndOfTimeBranchesWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  scene.background = new THREE.Color(0x050b0e);
  scene.fog = new THREE.FogExp2(0x071315, 0.0062);

  const sky = createCosmosSkyMesh({ tintA: [0.02, 0.06, 0.08], tintB: [0.07, 0.22, 0.16], starBoost: 1.15 });
  worldGroup.add(sky.mesh);

  const hemi = new THREE.HemisphereLight(0xb8ffe0, 0x182628, 1.32);
  worldGroup.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xd8ffeb, 1.45);
  keyLight.position.set(14, 34, 20);
  worldGroup.add(keyLight);

  const throneLight = new THREE.PointLight(0x46ffaa, 24, 48, 1.15);
  throneLight.position.set(0, 8.5, -38);
  worldGroup.add(throneLight);

  const matStarStone = new THREE.MeshStandardMaterial({
    color: 0x162224,
    roughness: 0.32,
    metalness: 0.48
  });
  const matGoldTrim = new THREE.MeshStandardMaterial({
    color: 0xedc254,
    roughness: 0.24,
    metalness: 0.85,
    emissive: 0x5c3e08,
    emissiveIntensity: 0.25
  });

  // 1. 寬敞星海大道（z ∈ [-26, 20], y = 0）
  const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.36, 48), matStarStone);
  mainRoad.position.set(0, -0.18, -3);
  mainRoad.receiveShadow = true;
  worldGroup.add(mainRoad);

  for (const sx of [-5.25, 5.25]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 48), matGoldTrim);
    trim.position.set(sx, 0.05, -3);
    worldGroup.add(trim);
  }

  // 2. 通往王座的黃金星光階梯（z = -26 -> -33, y = 0 -> 2.8）
  const stepCount = 14;
  for (let i = 0; i < stepCount; i++) {
    const f = i / stepCount;
    const step = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 0.56), matStarStone);
    step.position.set(0, f * 2.8 + 0.08, -26.2 - f * 6.8);
    worldGroup.add(step);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.05, 0.08), matGoldTrim);
    edge.position.set(0, f * 2.8 + 0.2, -25.95 - f * 6.8);
    worldGroup.add(edge);
  }

  // 3. 王座聖壇圓台（z = -38, y = 2.8）
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 0.44, 36), matStarStone);
  dais.position.set(0, 2.58, -38.5);
  worldGroup.add(dais);
  const daisRing = new THREE.Mesh(new THREE.TorusGeometry(8.55, 0.12, 10, 48), matGoldTrim);
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.set(0, 2.82, -38.5);
  worldGroup.add(daisRing);

  // 時間之神王座（面朝南方星海大道，供洛基端坐！）
  const throne = buildTimeGodThroneMesh();
  throne.position.set(0, 2.8, -39.2);
  worldGroup.add(throne);

  // 4. 6 條可互動「瀕死時間分支」（左右交錯分布於大道兩側，灰白黯淡 → 握住後轉為璀璨翡翠金光！）
  const branchSpecs = [
    {
      id: 0,
      pos: new THREE.Vector3(-3.6, 0, 12.5),
      side: -1,
      title: '分支 I · 約頓海姆與金宮童年',
      flashback: '「冰霜裡的哭聲、花園裡翩翩起舞的翠綠蝴蝶，與母親弗麗嘉溫柔的微笑——每一次頑皮，都是渴望被看見的證明。」'
    },
    {
      id: 1,
      pos: new THREE.Vector3(3.6, 0, 6.2),
      side: 1,
      title: '分支 II · 阿斯嘉與雷霆兄弟',
      flashback: '「彩虹橋畔未曾說出口的和解，與九界之上屬於索爾、希芙與阿斯嘉百姓的燦爛明天。」'
    },
    {
      id: 2,
      pos: new THREE.Vector3(-3.6, 0, -0.5),
      side: -1,
      title: '分支 III · 中庭與紐約晴空',
      flashback: '「那群曾經擊敗他的凡人英雄，在自由的陽光下抬起頭，繼續守護屬於地球人的選擇。」'
    },
    {
      id: 3,
      pos: new THREE.Vector3(3.6, 0, -7.2),
      side: 1,
      title: '分支 IV · 莫比烏斯的夕陽湖畔',
      flashback: '「金色夕陽灑滿平靜湖面——老朋友終於不再只翻著雜誌，而是親手跨上夢寐以求的水上摩托車！」'
    },
    {
      id: 4,
      pos: new THREE.Vector3(-3.6, 0, -14.0),
      side: -1,
      title: '分支 V · 1982 小鎮與希爾維的自由',
      flashback: '「復古餐廳的霓虹在暮色中亮起，她終於不必再躲藏在末日縫隙裡，而是自由書寫自己的人生。」'
    },
    {
      id: 5,
      pos: new THREE.Vector3(3.6, 0, -20.6),
      side: 1,
      title: '分支 VI · 虛空變體與萬千多元宇宙',
      flashback: '「老年洛基的燦爛金宮、小孩洛基的王冠、鱷魚洛基的倔強——無數條瀕死時間線，此刻全都重獲生命與呼吸！」'
    }
  ];

  const branches = branchSpecs.map((spec) => {
    const group = new THREE.Group();
    worldGroup.add(group);

    // 從大道旁向深空蜿蜒伸展的巨大時間線絲帶
    const s = spec.side;
    const basePts = [
      new THREE.Vector3(spec.pos.x, 1.35, spec.pos.z),
      new THREE.Vector3(spec.pos.x + s * 6.5, 3.8, spec.pos.z - 4.0),
      new THREE.Vector3(spec.pos.x + s * 15.0, 9.5, spec.pos.z - 12.0),
      new THREE.Vector3(spec.pos.x + s * 22.0, 18.0, spec.pos.z - 22.0)
    ];
    const mainStrandMat = new THREE.MeshBasicMaterial({
      color: 0x9aa6ad, // 瀕死灰白
      transparent: true,
      opacity: 0.45
    });
    const mainStrand = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(basePts), 36, 0.24, 8, false),
      mainStrandMat
    );
    group.add(mainStrand);

    // 供玩家走近握住的互動能量節點
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xcfdbe0,
      emissive: 0x7c9099,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0.9
    });
    const nodeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 14), nodeMat);
    nodeOrb.position.set(spec.pos.x, 1.35, spec.pos.z);
    group.add(nodeOrb);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd0dce2,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const groundRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.15, 28), ringMat);
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.set(spec.pos.x, 0.06, spec.pos.z);
    group.add(groundRing);

    // 握住後連接至洛基掌心的動態翡翠神光束（初始隱藏）
    const tetherMat = new THREE.MeshBasicMaterial({
      color: 0x52ffae,
      transparent: true,
      opacity: 0.85
    });
    const tetherMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 1, 8), tetherMat);
    tetherMesh.visible = false;
    worldGroup.add(tetherMesh);

    return {
      ...spec,
      revived: false,
      group,
      mainStrand,
      mainStrandMat,
      nodeOrb,
      nodeMat,
      groundRing,
      ringMat,
      tetherMesh,
      tetherMat
    };
  });

  // 5. 隱藏的參天世界樹（待 6 條分支全數復活＋洛基坐上王座時宏偉綻放！）
  const yggdrasil = buildYggdrasilTreeMesh({ height: 50, branchCount: 30 });
  yggdrasil.group.position.set(0, 2.0, -40.5);
  yggdrasil.group.scale.setScalar(0.001);
  yggdrasil.group.visible = false;
  worldGroup.add(yggdrasil.group);

  let treeBlooming = false;
  let treeGrowth = 0;
  let revivedCount = 0;

  const reviveBranch = (idx) => {
    const b = branches[idx];
    if (!b || b.revived) return false;
    b.revived = true;
    revivedCount += 1;

    b.mainStrandMat.color.setHex(0x4effac);
    b.mainStrandMat.opacity = 0.96;
    b.nodeMat.color.setHex(0x88ffd0);
    b.nodeMat.emissive.setHex(0x20e88e);
    b.nodeMat.emissiveIntensity = 1.9;
    b.ringMat.color.setHex(0x52ffae);
    b.ringMat.opacity = 0.85;
    b.tetherMesh.visible = true;

    sky.mat.uniforms.uBloom.value = Math.min(1, revivedCount / branches.length);
    throneLight.intensity = 24 + revivedCount * 6;
    return true;
  };

  const bloomWorldTree = () => {
    treeBlooming = true;
    yggdrasil.group.visible = true;
    sky.mat.uniforms.uBloom.value = 1.2;
    throneLight.intensity = 65;
  };

  const resolveMovement = (pos) => {
    // 大道 (z ∈ [-26, 19]) + 階梯 (z ∈ [-33, -26]) + 王座圓台 (z ∈ [-45.5, -33])
    if (pos.z <= -33.0) {
      const dx = pos.x;
      const dz = pos.z + 38.5;
      const d = Math.hypot(dx, dz);
      if (d > 7.6) {
        pos.x = (dx / d) * 7.6;
        pos.z = -38.5 + (dz / d) * 7.6;
      }
      pos.y = 2.8;
    } else if (pos.z < -26.0) {
      pos.x = Math.max(-3.1, Math.min(3.1, pos.x));
      const f = (-26.0 - pos.z) / 7.0;
      pos.y = Math.max(0, Math.min(2.8, f * 2.8));
    } else {
      pos.x = Math.max(-4.6, Math.min(4.6, pos.x));
      pos.z = Math.min(18.5, pos.z);
      pos.y = 0;
    }
    return pos;
  };

  const tmpMid = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);

  const update = (dt, t, handPositions = null) => {
    sky.mat.uniforms.uTime.value = t;

    branches.forEach((b, idx) => {
      if (!b.revived) {
        // 瀕死閃爍微弱灰光
        const flicker = 0.28 + Math.max(0, Math.sin(t * 7.5 + idx * 1.9)) * 0.35;
        b.mainStrandMat.opacity = flicker;
        b.nodeOrb.scale.setScalar(0.88 + Math.sin(t * 5 + idx) * 0.12);
      } else {
        b.nodeOrb.scale.setScalar(1.12 + Math.sin(t * 3.6 + idx) * 0.14);
        b.groundRing.rotation.z = t * 0.9;

        // 動態將已握住的翡翠分支光流牽引至洛基雙手！
        if (handPositions) {
          const anchor = b.side < 0 ? handPositions.left : handPositions.right;
          const origin = b.nodeOrb.position;
          tmpMid.addVectors(origin, anchor).multiplyScalar(0.5);
          tmpDir.subVectors(anchor, origin);
          const len = tmpDir.length();
          if (len > 0.05) {
            b.tetherMesh.position.copy(tmpMid);
            b.tetherMesh.scale.set(1, len, 1);
            b.tetherMesh.quaternion.setFromUnitVectors(upVec, tmpDir.normalize());
          }
        }
      }
    });

    if (treeBlooming) {
      treeGrowth = Math.min(1, treeGrowth + dt * 0.42);
      // 彈性舒展曲線
      const eased = 1 - Math.pow(1 - treeGrowth, 3);
      yggdrasil.group.scale.setScalar(Math.max(0.001, eased));
      yggdrasil.update(t);
    }
  };

  return {
    worldGroup,
    branches,
    throne,
    yggdrasil,
    reviveBranch,
    bloomWorldTree,
    resolveMovement,
    update,
    landmarks: {
      lokiSpawn: new THREE.Vector3(0, 0, 16.8),
      throneInteractPos: new THREE.Vector3(0, 2.8, -37.2),
      throneSeatPos: new THREE.Vector3(0, 2.8, -39.0)
    }
  };
}

/**
 * =========================================================================
 * 第七章／通關後：世界樹自由模式聖殿（Yggdrasil Sanctuary Hub）
 * - 巨型參天翡翠世界樹矗立星海中央，王座聖壇可自由走上端坐合影！
 * - 7 條發光時間分支通道對應：序章 / 第一章 / 第二章 / 第三章 / 第四章 / 第五章 / 終章
 * - 變體皮膚聖壇（切換全 10 套皮膚）、故事碑（瀏覽全部 11 枚跨章節故事碎片）
 * - 散落於各分支旁的 6 枚世界樹限定故事碎片可直接拾取收集！
 * =========================================================================
 */
export const WORLD_TREE_PORTALS = [
  { id: 'prologue', chapterNum: 0, title: '序章 · 約頓海姆', subtitle: '被藏起的冰霜之子', color: '#7ad8ff', angle: -Math.PI * 0.72 },
  { id: 'ch1', chapterNum: 1, title: '第一章 · 童年阿斯嘉', subtitle: '金宮花園惡作劇解謎', color: '#ffd966', angle: -Math.PI * 0.48 },
  { id: 'ch2', chapterNum: 2, title: '第二章 · 王座與霜寒', subtitle: '成人洛基・約頓海姆與彩虹橋', color: '#56e8a4', angle: -Math.PI * 0.24 },
  { id: 'ch3', chapterNum: 3, title: '第三章 · 攻擊紐約', subtitle: '權杖・奇塔瑞飛艇・復仇者大戰', color: '#58c4ff', angle: 0.0 },
  { id: 'ch4', chapterNum: 4, title: '第四章 · TVA 與虛空', subtitle: '四層總部・變體大亂鬥・城堡', color: '#ff9b42', angle: Math.PI * 0.24 },
  { id: 'ch5', chapterNum: 5, title: '第五章 · 時間滑移', subtitle: 'X 倒帶・織布機危機・朋友人生', color: '#42f59e', angle: Math.PI * 0.48 },
  { id: 'ch6', chapterNum: 6, title: '終章 · 時間之神', subtitle: '告別・摧毀織布機・握住分支登基', color: '#f8d262', angle: Math.PI * 0.72 }
];

export function buildWorldTreeHubWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  scene.background = new THREE.Color(0x051012);
  scene.fog = new THREE.FogExp2(0x07171a, 0.0048);

  const sky = createCosmosSkyMesh({ tintA: [0.02, 0.09, 0.1], tintB: [0.08, 0.26, 0.19], starBoost: 1.25 });
  sky.mat.uniforms.uBloom.value = 0.95;
  worldGroup.add(sky.mesh);

  const hemi = new THREE.HemisphereLight(0xd2ffea, 0x1e322e, 1.48);
  worldGroup.add(hemi);

  const sun = new THREE.DirectionalLight(0xf6ffe8, 1.55);
  sun.position.set(18, 38, 22);
  sun.castShadow = true;
  worldGroup.add(sun);

  const coreLight = new THREE.PointLight(0x52ffae, 34, 64, 1.1);
  coreLight.position.set(0, 10, -4);
  worldGroup.add(coreLight);

  const matPlaza = new THREE.MeshStandardMaterial({ color: 0x152526, roughness: 0.34, metalness: 0.42 });
  const matGold = new THREE.MeshStandardMaterial({
    color: 0xecc254,
    roughness: 0.24,
    metalness: 0.84,
    emissive: 0x5c3e08,
    emissiveIntensity: 0.24
  });
  const matEmeraldStrip = new THREE.MeshStandardMaterial({
    color: 0x72ffc4,
    emissive: 0x1fe08a,
    emissiveIntensity: 1.35
  });

  // 1. 中央世界樹星石圓形廣場（半徑 19.5m, y = 0）
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(19.5, 20.5, 0.52, 48), matPlaza);
  plaza.position.y = -0.26;
  plaza.receiveShadow = true;
  worldGroup.add(plaza);

  for (const r of [9.5, 19.2]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 10, 64), matGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.04;
    worldGroup.add(ring);
  }

  // 2. 宏偉世界樹矗立於廣場正北中心 (0, -0.5, -5.5) + 可登上的時間之神王座高台 (0, 2.2, -3.5)
  const yggdrasil = buildYggdrasilTreeMesh({ height: 48, branchCount: 30 });
  yggdrasil.group.position.set(0, -0.2, -7.2);
  worldGroup.add(yggdrasil.group);

  // 王座高台與南向平緩坡道（z: 5.5 -> -1.5, y: 0 -> 2.0）
  const throneDais = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.0, 2.0, 32), matPlaza);
  throneDais.position.set(0, 1.0, -3.5);
  worldGroup.add(throneDais);
  const throneRim = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.08, 10, 40), matGold);
  throneRim.rotation.x = Math.PI / 2;
  throneRim.position.set(0, 2.02, -3.5);
  worldGroup.add(throneRim);

  for (let i = 0; i < 10; i++) {
    const f = i / 10;
    const st = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 0.6), matPlaza);
    st.position.set(0, f * 2.0 + 0.08, 5.2 - f * 5.2);
    worldGroup.add(st);
  }

  const throne = buildTimeGodThroneMesh();
  throne.position.set(0, 2.0, -4.6);
  worldGroup.add(throne);

  // 3. 7 條發光主時間分支入口步道（從圓心沿半徑延伸至 r = 27.5m！）
  const portalEntries = [];
  WORLD_TREE_PORTALS.forEach((pCfg) => {
    const sinA = Math.sin(pCfg.angle);
    const cosA = Math.cos(pCfg.angle);

    // 步道橋面（r ∈ [18.5, 29.0]）
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.3, 11.2), matPlaza);
    bridge.position.set(sinA * 23.6, -0.15, cosA * 23.6);
    bridge.rotation.y = pCfg.angle;
    worldGroup.add(bridge);

    const glowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.06, 10.6),
      new THREE.MeshBasicMaterial({ color: pCfg.color })
    );
    glowStrip.position.set(sinA * 23.6, 0.03, cosA * 23.6);
    glowStrip.rotation.y = pCfg.angle;
    worldGroup.add(glowStrip);

    // 末端發光分支入口拱門＋立牌
    const gateGroup = new THREE.Group();
    const gx = sinA * 27.6;
    const gz = cosA * 27.6;
    gateGroup.position.set(gx, 0, gz);
    gateGroup.rotation.y = pCfg.angle + Math.PI;
    worldGroup.add(gateGroup);

    const archMat = new THREE.MeshStandardMaterial({
      color: pCfg.color,
      emissive: pCfg.color,
      emissiveIntensity: 1.25,
      roughness: 0.2
    });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.14, 12, 32, Math.PI), archMat);
    arch.position.y = 1.9;
    gateGroup.add(arch);

    for (const sx of [-1.75, 1.75]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.95, 12), matGold);
      col.position.set(sx, 0.98, 0);
      gateGroup.add(col);
    }

    const portalFillMat = new THREE.MeshBasicMaterial({
      color: pCfg.color,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const portalFill = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.4), portalFillMat);
    portalFill.position.y = 1.75;
    gateGroup.add(portalFill);

    const signTex = createCosmicSignTexture(pCfg.title, pCfg.subtitle, { accent: pCfg.color });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.45),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    sign.position.set(0, 4.55, 0);
    gateGroup.add(sign);

    // 向下與向上蔓延的分支光流連接世界樹
    const linkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(gx, 3.6, gz),
      new THREE.Vector3(gx * 0.55, 11.5, gz * 0.55),
      new THREE.Vector3(0, 18.0, -7.2)
    ]);
    const linkTube = new THREE.Mesh(
      new THREE.TubeGeometry(linkCurve, 26, 0.14, 6, false),
      new THREE.MeshBasicMaterial({ color: pCfg.color, transparent: true, opacity: 0.62 })
    );
    worldGroup.add(linkTube);

    portalEntries.push({
      ...pCfg,
      pos: new THREE.Vector3(sinA * 26.2, 0, cosA * 26.2),
      portalFillMat
    });
  });

  // 4. 變體皮膚聖壇（左側 (-11.5, 0, 8.2)）與故事石碑（右側 (11.5, 0, 8.2)）
  const wardrobePos = new THREE.Vector3(-11.5, 0, 8.2);
  const wardrobeGroup = new THREE.Group();
  wardrobeGroup.position.copy(wardrobePos);
  const wPed = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.36, 24), matGold);
  wPed.position.y = 0.18;
  const wMirrorRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.11, 12, 32), matEmeraldStrip);
  wMirrorRing.position.y = 2.0;
  const wSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 1.3),
    new THREE.MeshBasicMaterial({
      map: createCosmicSignTexture('變體皮膚聖壇', '按 E 或 C 切換 10 套洛基造型', { accent: '#52ffae' }),
      side: THREE.DoubleSide
    })
  );
  wSign.position.set(0, 4.1, 0);
  wardrobeGroup.add(wPed, wMirrorRing, wSign);
  wardrobeGroup.rotation.y = 0.65;
  worldGroup.add(wardrobeGroup);

  const monolithPos = new THREE.Vector3(11.5, 0, 8.2);
  const monolithGroup = new THREE.Group();
  monolithGroup.position.copy(monolithPos);
  const mBase = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.36, 24), matGold);
  mBase.position.y = 0.18;
  const mPillar = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), matEmeraldStrip);
  mPillar.scale.set(0.75, 1.75, 0.75);
  mPillar.position.y = 2.15;
  const mSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 1.3),
    new THREE.MeshBasicMaterial({
      map: createCosmicSignTexture('故事之神石碑', '瀏覽全部 11 枚跨章節故事碎片', { accent: '#ffd966' }),
      side: THREE.DoubleSide
    })
  );
  mSign.position.set(0, 4.2, 0);
  monolithGroup.add(mBase, mPillar, mSign);
  monolithGroup.rotation.y = -0.65;
  worldGroup.add(monolithGroup);

  // 5. 6 枚世界樹限定跨章節故事碎片（可靠近直接拾取！）
  const wtShardData = ALL_STORY_SHARDS.slice(5); // shard_bifrost .. shard_yggdrasil
  const shardAngles = [-2.55, -1.65, -0.78, 0.78, 1.65, 2.55];
  const worldTreeShards = wtShardData.map((data, idx) => {
    const a = shardAngles[idx % shardAngles.length];
    const r = 15.8;
    const pos = new THREE.Vector3(Math.sin(a) * r, 1.2, Math.cos(a) * r);
    const sg = new THREE.Group();
    sg.position.copy(pos);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.35, 1),
      new THREE.MeshStandardMaterial({ color: 0x6bffbe, emissive: 0x20e28c, emissiveIntensity: 1.4, roughness: 0.15 })
    );
    core.scale.set(0.82, 1.38, 0.82);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 10, 26), matGold);
    halo.rotation.x = Math.PI * 0.36;
    sg.add(core, halo);
    worldGroup.add(sg);

    return { data, group: sg, core, halo, pos, collected: false, phase: idx * 1.1 };
  });

  // 碰撞與高度解析（圓形主廣場 + 7 條分支橋面 + 中央王座坡道與圓台）
  const isOnPortalBridge = (x, z) => {
    for (const p of WORLD_TREE_PORTALS) {
      const sinA = Math.sin(p.angle);
      const cosA = Math.cos(p.angle);
      // 投影到該分支的方向軸
      const along = x * sinA + z * cosA;
      const perp = Math.abs(x * cosA - z * sinA);
      if (along >= 17.5 && along <= 27.2 && perp <= 1.85) {
        return true;
      }
    }
    return false;
  };

  let lastSafe = new THREE.Vector3(0, 0, 12.2);

  const resolveMovement = (pos) => {
    // 檢查是否位於中央王座高台或南向階梯上
    const dThrone = Math.hypot(pos.x, pos.z + 3.5);
    if (dThrone < 4.35) {
      // 防止穿入巨型世界樹幹核心 (0, -7.2)
      const dTree = Math.hypot(pos.x, pos.z + 7.2);
      if (dTree < 2.2) {
        pos.x = lastSafe.x;
        pos.z = lastSafe.z;
        pos.y = lastSafe.y;
        return pos;
      }
      pos.y = 2.0;
      lastSafe.copy(pos);
      return pos;
    }
    if (Math.abs(pos.x) <= 1.85 && pos.z >= 0.0 && pos.z <= 5.4) {
      const f = Math.max(0, Math.min(1, (5.2 - pos.z) / 4.35));
      pos.y = f * 2.0;
      lastSafe.copy(pos);
      return pos;
    }

    const r = Math.hypot(pos.x, pos.z);
    if (r <= 18.8 || isOnPortalBridge(pos.x, pos.z)) {
      // 避開樹幹後方區與兩個聖壇底座中心
      const dTree = Math.hypot(pos.x, pos.z + 7.2);
      if (dTree < 2.5) {
        const inv = 1 / (dTree || 0.001);
        pos.x = (pos.x * inv) * 2.5;
        pos.z = -7.2 + ((pos.z + 7.2) * inv) * 2.5;
      }
      pos.y = 0;
      lastSafe.copy(pos);
      return pos;
    }

    // 超出邊界則拉回最近合法點
    if (r > 18.8) {
      pos.x = lastSafe.x;
      pos.z = lastSafe.z;
      pos.y = lastSafe.y;
    }
    return pos;
  };

  const update = (dt, t) => {
    sky.mat.uniforms.uTime.value = t;
    yggdrasil.update(t);
    mPillar.rotation.y = t * 0.9;
    wMirrorRing.rotation.y = Math.sin(t * 0.8) * 0.18;

    portalEntries.forEach((pe, i) => {
      pe.portalFillMat.opacity = 0.22 + Math.sin(t * 2.6 + i) * 0.1;
    });

    for (const s of worldTreeShards) {
      if (s.collected) continue;
      s.group.position.y = 1.2 + Math.sin(t * 2.4 + s.phase) * 0.18;
      s.core.rotation.y += dt * 1.5;
      s.halo.rotation.z += dt * 1.1;
    }
  };

  return {
    worldGroup,
    portalEntries,
    worldTreeShards,
    yggdrasil,
    throne,
    resolveMovement,
    update,
    landmarks: {
      lokiSpawn: new THREE.Vector3(0, 0, 12.2),
      throneInteractPos: new THREE.Vector3(0, 2.0, -2.5),
      throneSeatPos: new THREE.Vector3(0, 2.0, -4.4),
      wardrobePos,
      monolithPos,
      mobiusPos: new THREE.Vector3(-7.6, 0, 11.4),
      sylviePos: new THREE.Vector3(7.6, 0, 11.4),
      obPos: new THREE.Vector3(-13.8, 0, -2.2),
      classicPos: new THREE.Vector3(13.8, 0, -2.2),
      kidPos: new THREE.Vector3(-10.2, 0, -10.8),
      gatorPos: new THREE.Vector3(-8.4, 0, -10.4)
    }
  };
}
