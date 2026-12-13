import * as THREE from 'three';
import {
  buildAsgardGrandPanorama,
  createAsgardHeroStatue
} from './asgardBackdrop.js';

/**
 * 第一章場景：阿斯嘉王宮花園
 * 雷神電影風格——固定金色天空、華麗金色宮殿與尖塔、大理石柱廊、噴泉、花園、石板路、寶庫入口與訓練場。
 * 內含邊界與障礙物碰撞檢測，確保角色穩妥貼地且不可穿牆或掉落。
 */
export function buildAsgardWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const circleColliders = [];
  const boxColliders = [];
  const animatedBanners = [];
  const pulsingGlows = [];

  const addCircleCollider = (x, z, radius) => {
    circleColliders.push({ x, z, radius });
  };

  const addBoxCollider = (minX, maxX, minZ, maxZ) => {
    boxColliders.push({ minX, maxX, minZ, maxZ });
  };

  // ==================== 1. 黃昏金色光暈天空與阿斯嘉宏偉黃金全景 ====================
  // 含管風琴式中央巨型金宮、周圍密集金銅城市尖塔群（InstancedMesh）、筆直彩虹橋、橋頭雙尖碑、兩側水面、瀑布流入星空、遠山雪峰
  const asgardPanorama = buildAsgardGrandPanorama(worldGroup, {
    palacePos: new THREE.Vector3(0, -1.2, -58),
    palaceScale: 1.04,
    bridgeStartZ: 24.4,
    bridgeLength: 148,
    bridgeWidth: 9.6,
    obeliskZ: 26,
    cityClearZones: [
      { type: 'box', minX: 16, maxX: 38, minZ: -20, maxZ: 2 } // 保留東側寶庫區域不重疊
    ],
    waterY: -5.2,
    skyRadius: 360,
    withSky: true
  });
  scene.fog = new THREE.FogExp2(0xefc56e, 0.0026);

  // ==================== 2. 燈光與柔和陰影（更濃郁金黃夕照） ====================
  const hemiLight = new THREE.HemisphereLight(0xffe69c, 0x8f6b36, 1.18);
  hemiLight.position.set(0, 50, 0);
  worldGroup.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe49c, 2.2);
  sunLight.position.set(-28, 38, -32);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 125;
  sunLight.shadow.camera.left = -42;
  sunLight.shadow.camera.right = 42;
  sunLight.shadow.camera.top = 42;
  sunLight.shadow.camera.bottom = -42;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.02;
  worldGroup.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0xffcb66, 0.72);
  fillLight.position.set(26, 20, 28);
  worldGroup.add(fillLight);

  // ==================== 共用精緻圓潤材質 ====================
  const matGold = new THREE.MeshStandardMaterial({
    color: 0xe6b64c,
    metalness: 0.78,
    roughness: 0.24
  });
  const matBrightGold = new THREE.MeshStandardMaterial({
    color: 0xffd773,
    metalness: 0.84,
    roughness: 0.18
  });
  const matAntiqueGold = new THREE.MeshStandardMaterial({
    color: 0xb98932,
    metalness: 0.68,
    roughness: 0.36
  });
  const matMarble = new THREE.MeshStandardMaterial({
    color: 0xf4eee0,
    metalness: 0.06,
    roughness: 0.34
  });
  const matWarmStone = new THREE.MeshStandardMaterial({
    color: 0xe3d6bc,
    metalness: 0.05,
    roughness: 0.55
  });
  const matPathStone = new THREE.MeshStandardMaterial({
    color: 0xeee5d2,
    metalness: 0.08,
    roughness: 0.42
  });
  const matGrass = new THREE.MeshStandardMaterial({
    color: 0x4b8f54,
    metalness: 0.02,
    roughness: 0.82
  });
  const matHedge = new THREE.MeshStandardMaterial({
    color: 0x2f6f3e,
    metalness: 0.04,
    roughness: 0.75
  });
  const matCrimson = new THREE.MeshStandardMaterial({
    color: 0x9e2329,
    metalness: 0.12,
    roughness: 0.58,
    side: THREE.DoubleSide
  });
  const matWood = new THREE.MeshStandardMaterial({
    color: 0x6f4b2d,
    metalness: 0.08,
    roughness: 0.68
  });
  const matWindowGlow = new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: 0xffc857,
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.3
  });

  // ==================== 3. 地面：花園草皮與大理石平台 ====================
  const terraceBase = new THREE.Mesh(
    new THREE.CylinderGeometry(42, 36, 4.5, 48),
    matWarmStone
  );
  terraceBase.position.set(2, -2.26, 0);
  terraceBase.receiveShadow = true;
  worldGroup.add(terraceBase);

  const lawnGeo = new THREE.PlaneGeometry(58, 52);
  lawnGeo.rotateX(-Math.PI / 2);
  const lawn = new THREE.Mesh(lawnGeo, matGrass);
  lawn.position.set(0, 0, 2);
  lawn.receiveShadow = true;
  worldGroup.add(lawn);

  // 寶庫側石板延伸底板
  const vaultFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(7.8, 7.8, 0.08, 32),
    matMarble
  );
  vaultFloor.scale.set(1.2, 1, 0.85);
  vaultFloor.position.set(25.5, 0.0, -10);
  vaultFloor.receiveShadow = true;
  worldGroup.add(vaultFloor);

  // 中央噴泉圓形石板廣場
  const centralPlaza = new THREE.Mesh(
    new THREE.CylinderGeometry(8.8, 9.0, 0.04, 48),
    matPathStone
  );
  centralPlaza.position.set(0, 0.01, 0);
  centralPlaza.receiveShadow = true;
  worldGroup.add(centralPlaza);

  const plazaRim = new THREE.Mesh(
    new THREE.TorusGeometry(8.85, 0.12, 12, 64),
    matGold
  );
  plazaRim.rotation.x = Math.PI / 2;
  plazaRim.position.y = 0.04;
  worldGroup.add(plazaRim);

  // 石板路（以圓角扁長石板段拼接，平滑自然）
  const createStonePath = (x1, z1, x2, z2, width = 3.2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const dist = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const steps = Math.max(3, Math.floor(dist / 2.2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + dx * t;
      const pz = z1 + dz * t;
      const slab = new THREE.Mesh(
        new THREE.CylinderGeometry(width * 0.54, width * 0.58, 0.05, 24),
        matPathStone
      );
      slab.scale.set(1, 1, 0.72);
      slab.rotation.y = angle;
      slab.position.set(px, 0.015, pz);
      slab.receiveShadow = true;
      worldGroup.add(slab);
    }
  };

  // 四條主石板路：噴泉→宮殿、噴泉→西柱廊長椅、噴泉→寶庫入口、噴泉→訓練場
  createStonePath(0, -8.2, 0, -19.5, 4.4);
  createStonePath(-8.2, 0.8, -16.2, 2.0, 3.0);
  createStonePath(7.6, -3.4, 21.5, -10.0, 3.4);
  createStonePath(6.0, 6.0, 15.2, 13.0, 3.4);
  createStonePath(0, 8.2, 0, 21.5, 3.2);

  // ==================== 4. 中央華麗大理石噴泉 ====================
  const fountainGroup = new THREE.Group();
  worldGroup.add(fountainGroup);

  // 圓潤弧形大理石噴泉池（LatheGeometry）
  const basinProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(3.3, 0),
    new THREE.Vector2(3.45, 0.35),
    new THREE.Vector2(3.15, 0.85),
    new THREE.Vector2(3.32, 0.96),
    new THREE.Vector2(2.85, 0.96),
    new THREE.Vector2(2.75, 0.35),
    new THREE.Vector2(0.01, 0.35)
  ];
  const basinMesh = new THREE.Mesh(new THREE.LatheGeometry(basinProfile, 40), matMarble);
  basinMesh.castShadow = true;
  basinMesh.receiveShadow = true;
  fountainGroup.add(basinMesh);

  const basinGoldRing = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.08, 14, 48), matGold);
  basinGoldRing.rotation.x = Math.PI / 2;
  basinGoldRing.position.y = 0.96;
  fountainGroup.add(basinGoldRing);

  // 噴泉水面
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x5fd0d8,
    emissive: 0x1a5a68,
    emissiveIntensity: 0.3,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88
  });
  const waterSurface = new THREE.Mesh(new THREE.CylinderGeometry(2.82, 2.82, 0.12, 36), waterMat);
  waterSurface.position.y = 0.74;
  fountainGroup.add(waterSurface);

  // 雙層金色雕塑噴泉柱
  const pedestalProfile = [
    new THREE.Vector2(0.01, 0.35),
    new THREE.Vector2(0.95, 0.35),
    new THREE.Vector2(0.6, 1.05),
    new THREE.Vector2(1.45, 1.55),
    new THREE.Vector2(1.52, 1.75),
    new THREE.Vector2(0.45, 1.65),
    new THREE.Vector2(0.32, 2.55),
    new THREE.Vector2(0.85, 2.85),
    new THREE.Vector2(0.3, 3.05),
    new THREE.Vector2(0.14, 3.75),
    new THREE.Vector2(0.01, 4.1)
  ];
  const fountainSpire = new THREE.Mesh(new THREE.LatheGeometry(pedestalProfile, 32), matGold);
  fountainSpire.castShadow = true;
  fountainGroup.add(fountainSpire);

  const fountainOrb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), matBrightGold);
  fountainOrb.position.y = 4.18;
  fountainGroup.add(fountainOrb);

  // 噴泉水珠粒子動畫
  const dropletCount = 72;
  const dropletPos = new Float32Array(dropletCount * 3);
  const dropletMeta = [];
  for (let i = 0; i < dropletCount; i++) {
    const angle = (i / dropletCount) * Math.PI * 2 + Math.random() * 0.2;
    const phase = Math.random();
    const radiusScale = 0.9 + Math.random() * 1.4;
    dropletMeta.push({ angle, phase, radiusScale });
  }
  const dropletGeo = new THREE.BufferGeometry();
  dropletGeo.setAttribute('position', new THREE.BufferAttribute(dropletPos, 3));
  const dropletMat = new THREE.PointsMaterial({
    color: 0xdffbff,
    size: 0.14,
    transparent: true,
    opacity: 0.82
  });
  const fountainDroplets = new THREE.Points(dropletGeo, dropletMat);
  fountainGroup.add(fountainDroplets);

  addCircleCollider(0, 0, 3.45);

  // ==================== 5. 阿斯嘉金色宮殿主體與尖塔（北方） ====================
  const palaceGroup = new THREE.Group();
  palaceGroup.position.set(0, 0, -26.5);
  worldGroup.add(palaceGroup);

  // 華麗半圓階梯基座
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5 - i * 0.7, 12.0 - i * 0.7, 0.35, 36, 1, false, -Math.PI * 0.5, Math.PI),
      matMarble
    );
    step.position.set(0, 0.175 + i * 0.32, 4.8);
    step.receiveShadow = true;
    step.castShadow = true;
    palaceGroup.add(step);
  }

  // 主殿大基座
  const palaceBase = new THREE.Mesh(
    new THREE.CylinderGeometry(15.5, 16.5, 5.2, 36),
    matWarmStone
  );
  palaceBase.scale.set(1.35, 1, 0.65);
  palaceBase.position.set(0, 2.6, -2.2);
  palaceBase.castShadow = true;
  palaceBase.receiveShadow = true;
  palaceGroup.add(palaceBase);

  // 宮殿大門金色圓拱
  const gateArch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.45, 18, 36, Math.PI), matBrightGold);
  gateArch.position.set(0, 1.8, 3.6);
  gateArch.castShadow = true;
  palaceGroup.add(gateArch);

  const gateGlow = new THREE.Mesh(
    new THREE.CircleGeometry(3.15, 32, 0, Math.PI),
    matWindowGlow
  );
  gateGlow.position.set(0, 1.8, 3.52);
  palaceGroup.add(gateGlow);

  // 雷神電影風「管風琴式」層疊金色尖塔群
  const createAsgardSpire = (x, z, baseR, height, withDome = false) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(baseR * 0.76, baseR, height, 28),
      matGold
    );
    shaft.position.y = height * 0.5;
    shaft.castShadow = true;
    g.add(shaft);

    // 金色裝飾環
    for (let h = 0.25; h <= 0.85; h += 0.3) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(baseR * (1 - h * 0.2), 0.14, 12, 32),
        matBrightGold
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = height * h;
      g.add(ring);
    }

    // 細長圓錐頂尖
    const tipHeight = height * 0.45;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(baseR * 0.76, tipHeight, 28),
      matBrightGold
    );
    tip.position.y = height + tipHeight * 0.5;
    tip.castShadow = true;
    g.add(tip);

    // 塔身發光窄窗
    const win = new THREE.Mesh(
      new THREE.CapsuleGeometry(baseR * 0.16, height * 0.36, 8, 12),
      matWindowGlow
    );
    win.position.set(0, height * 0.56, baseR * 0.82);
    g.add(win);

    if (withDome) {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(baseR * 1.15, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55),
        matBrightGold
      );
      dome.position.y = height * 0.65;
      g.add(dome);
    }

    palaceGroup.add(g);
  };

  // 中央主尖塔（最高聳）
  createAsgardSpire(0, -4.0, 4.4, 24, true);
  // 兩側對稱層疊管風琴尖塔
  createAsgardSpire(-5.6, -3.2, 2.7, 19);
  createAsgardSpire(5.6, -3.2, 2.7, 19);
  createAsgardSpire(-9.6, -1.8, 2.2, 15.5);
  createAsgardSpire(9.6, -1.8, 2.2, 15.5);
  createAsgardSpire(-13.8, -0.4, 2.0, 12.5);
  createAsgardSpire(13.8, -0.4, 2.0, 12.5);
  createAsgardSpire(-17.8, 1.4, 1.7, 10);
  createAsgardSpire(17.8, 1.4, 1.7, 10);

  // 宮殿立面大型裝飾圓拱柱
  for (const sx of [-6.2, -3.6, 3.6, 6.2]) {
    const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 8.2, 20), matMarble);
    pCol.position.set(sx, 4.1, 4.0);
    pCol.castShadow = true;
    palaceGroup.add(pCol);
  }

  // ==================== 6. 西側大理石柱廊與希芙休息長椅 ====================
  const createMarbleColumn = (x, z, height = 6.2, radius = 0.52) => {
    const colGroup = new THREE.Group();
    colGroup.position.set(x, 0, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.25, radius * 1.38, 0.5, 24), matMarble);
    base.position.y = 0.25;
    base.receiveShadow = true;
    colGroup.add(base);

    const goldRingBottom = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.05, 0.08, 12, 24), matGold);
    goldRingBottom.rotation.x = Math.PI / 2;
    goldRingBottom.position.y = 0.54;
    colGroup.add(goldRingBottom);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.9, radius, height - 1.0, 24), matMarble);
    shaft.position.y = height * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    colGroup.add(shaft);

    const capital = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.45, radius * 0.92, 0.58, 24), matGold);
    capital.position.y = height - 0.29;
    capital.castShadow = true;
    colGroup.add(capital);

    worldGroup.add(colGroup);
    addCircleCollider(x, z, radius * 1.45);
  };

  const colonnadeZ = [-10, -4, 2, 8, 14];
  colonnadeZ.forEach((z) => {
    createMarbleColumn(-21.2, z, 6.4, 0.52);
  });

  // 柱廊頂部橫樑與金飾弧拱
  const beam = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 25.5, 10, 20), matMarble);
  beam.rotation.x = Math.PI / 2;
  beam.position.set(-21.2, 6.75, 2);
  beam.castShadow = true;
  worldGroup.add(beam);

  const goldTrim = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 25.6, 8, 16), matBrightGold);
  goldTrim.rotation.x = Math.PI / 2;
  goldTrim.position.set(-21.2, 7.25, 2);
  worldGroup.add(goldTrim);

  for (let i = 0; i < colonnadeZ.length - 1; i++) {
    const midZ = (colonnadeZ[i] + colonnadeZ[i + 1]) * 0.5;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.22, 12, 28, Math.PI), matGold);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(-21.2, 3.8, midZ);
    worldGroup.add(arch);
  }

  // 希芙休息的花園大理石長椅（位於西側 (-16.2, 0, 2.0)，面向東方噴泉）
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-16.2, 0, 2.0);
  worldGroup.add(benchGroup);

  const benchSeat = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 2.4, 12, 20), matMarble);
  benchSeat.rotation.x = Math.PI / 2;
  benchSeat.scale.set(1.25, 0.45, 1);
  benchSeat.position.set(0, 0.58, 0);
  benchSeat.castShadow = true;
  benchSeat.receiveShadow = true;
  benchGroup.add(benchSeat);

  const benchBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 2.3, 10, 18), matMarble);
  benchBack.rotation.x = Math.PI / 2;
  benchBack.scale.set(0.45, 1.3, 1);
  benchBack.position.set(-0.48, 1.02, 0);
  benchBack.castShadow = true;
  benchGroup.add(benchBack);

  const benchGoldRail = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 2.45, 8, 12), matGold);
  benchGoldRail.rotation.x = Math.PI / 2;
  benchGoldRail.position.set(-0.48, 1.42, 0);
  benchGroup.add(benchGoldRail);

  for (const lz of [-1.05, 1.05]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.55, 16), matGold);
    leg.position.set(0, 0.275, lz);
    leg.castShadow = true;
    benchGroup.add(leg);
  }
  addBoxCollider(-17.1, -15.3, 0.3, 3.7);

  // ==================== 7. 寶庫入口與寶物殿堂（東側 x = 21~31, z = -15~-5） ====================
  const vaultGroup = new THREE.Group();
  vaultGroup.position.set(21.6, 0, -10.0);
  worldGroup.add(vaultGroup);

  // 寶庫巨型金色拱門
  const vaultArchOuter = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.52, 18, 36, Math.PI), matBrightGold);
  vaultArchOuter.rotation.y = Math.PI / 2;
  vaultArchOuter.position.set(0, 3.8, 0);
  vaultArchOuter.castShadow = true;
  vaultGroup.add(vaultArchOuter);

  const vaultArchInner = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.22, 14, 32, Math.PI), matWindowGlow);
  vaultArchInner.rotation.y = Math.PI / 2;
  vaultArchInner.position.set(0, 3.8, 0);
  vaultGroup.add(vaultArchInner);

  for (const side of [-3.5, 3.5]) {
    const gatePillar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.84, 5.2, 24), matGold);
    gatePillar.position.set(0, 2.6, side);
    gatePillar.castShadow = true;
    vaultGroup.add(gatePillar);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.68, 20, 20), matBrightGold);
    finial.position.set(0, 5.55, side);
    vaultGroup.add(finial);
    addCircleCollider(21.6, -10.0 + side, 1.05);
  }

  // 寶庫入口頂部金色圓頂尖頂
  const vaultDome = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55),
    matGold
  );
  vaultDome.scale.set(1.6, 0.9, 1.2);
  vaultDome.position.set(4.5, 5.6, 0);
  vaultDome.castShadow = true;
  vaultGroup.add(vaultDome);

  const vaultSpire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5.2, 24), matBrightGold);
  vaultSpire.position.set(4.5, 11.4, 0);
  vaultGroup.add(vaultSpire);

  // 寶庫側牆與後牆（圓角柱壁）
  const matVaultWall = matWarmStone.clone();
  matVaultWall.side = THREE.DoubleSide;
  for (const side of [-4.6, 4.6]) {
    const wall = new THREE.Mesh(new THREE.CapsuleGeometry(0.68, 7.6, 10, 16), matVaultWall);
    wall.rotation.set(0, 0, Math.PI / 2);
    wall.scale.set(4.2, 1, 0.85);
    wall.position.set(4.6, 2.8, side);
    wall.castShadow = true;
    wall.receiveShadow = true;
    vaultGroup.add(wall);
  }

  const backWall = new THREE.Mesh(
    new THREE.CylinderGeometry(5.1, 5.3, 6.2, 32, 1, true, -Math.PI * 0.5, Math.PI),
    matVaultWall
  );
  backWall.rotation.y = Math.PI / 2;
  backWall.position.set(4.8, 3.1, 0);
  backWall.receiveShadow = true;
  vaultGroup.add(backWall);

  // 寶庫內部：奧丁儀式金王座（面向西）
  const throneGroup = new THREE.Group();
  throneGroup.position.set(7.4, 0, 0);
  vaultGroup.add(throneGroup);

  const throneDais = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.2, 0.45, 28), matMarble);
  throneDais.position.y = 0.225;
  throneDais.receiveShadow = true;
  throneGroup.add(throneDais);

  const throneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.95, 24), matGold);
  throneBase.position.y = 0.9;
  throneBase.castShadow = true;
  throneGroup.add(throneBase);

  const throneBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 2.2, 12, 20), matBrightGold);
  throneBack.scale.set(0.35, 1, 1);
  throneBack.position.set(0.65, 2.3, 0);
  throneBack.castShadow = true;
  throneGroup.add(throneBack);

  const throneHalo = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.12, 12, 32), matBrightGold);
  throneHalo.rotation.y = Math.PI / 2;
  throneHalo.position.set(0.75, 2.85, 0);
  throneGroup.add(throneHalo);
  addCircleCollider(29.0, -10.0, 1.6);

  // 寶庫內部：寒冰寶匣（Casket of Ancient Winters，與洛基身世呼應）
  const casketPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.35, 24), matGold);
  casketPedestal.position.set(5.2, 0.675, -2.5);
  casketPedestal.castShadow = true;
  vaultGroup.add(casketPedestal);

  const casketMat = new THREE.MeshStandardMaterial({
    color: 0x70d8ff,
    emissive: 0x2cb8ff,
    emissiveIntensity: 1.5,
    roughness: 0.15,
    metalness: 0.45
  });
  const casketOrb = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.34, 12, 20), casketMat);
  casketOrb.rotation.z = Math.PI / 2;
  casketOrb.position.set(5.2, 1.72, -2.5);
  vaultGroup.add(casketOrb);
  pulsingGlows.push({ mesh: casketOrb, baseY: 1.72, speed: 2.2, amp: 0.08 });

  const casketLight = new THREE.PointLight(0x52d4ff, 4.5, 11, 1.6);
  casketLight.position.set(26.8, 2.1, -12.5);
  worldGroup.add(casketLight);
  addCircleCollider(26.8, -12.5, 0.85);

  // 寶庫內部：永恆聖焰金杯
  const flamePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.35, 24), matGold);
  flamePedestal.position.set(5.2, 0.675, 2.5);
  flamePedestal.castShadow = true;
  vaultGroup.add(flamePedestal);

  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xff8c2b,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.3
  });
  const flameOrb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 20), flameMat);
  flameOrb.position.set(5.2, 1.75, 2.5);
  vaultGroup.add(flameOrb);
  pulsingGlows.push({ mesh: flameOrb, baseY: 1.75, speed: 3.1, amp: 0.07 });

  const vaultWarmLight = new THREE.PointLight(0xffbe55, 5.2, 14, 1.4);
  vaultWarmLight.position.set(26.8, 3.2, -7.8);
  worldGroup.add(vaultWarmLight);
  addCircleCollider(26.8, -7.5, 0.85);

  // ==================== 8. 訓練場一角（東南方 (17.5, 0, 15.0)） ====================
  const trainGroup = new THREE.Group();
  trainGroup.position.set(17.2, 0, 14.8);
  worldGroup.add(trainGroup);

  // 圓形比武場地
  const arenaFloor = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.5, 0.06, 44), matWarmStone);
  arenaFloor.position.y = 0.02;
  arenaFloor.receiveShadow = true;
  trainGroup.add(arenaFloor);

  const arenaOuterRing = new THREE.Mesh(new THREE.TorusGeometry(6.25, 0.14, 12, 56), matGold);
  arenaOuterRing.rotation.x = Math.PI / 2;
  arenaOuterRing.position.y = 0.08;
  trainGroup.add(arenaOuterRing);

  const arenaInnerRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.08, 10, 44), matAntiqueGold);
  arenaInnerRing.rotation.x = Math.PI / 2;
  arenaInnerRing.position.y = 0.07;
  trainGroup.add(arenaInnerRing);

  // 圓潤假人訓練樁 x2
  const createTrainingDummy = (lx, lz) => {
    const d = new THREE.Group();
    d.position.set(lx, 0, lz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.55, 16), matWood);
    post.position.y = 0.775;
    post.castShadow = true;
    d.add(post);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.52, 12, 18), matWarmStone);
    torso.position.y = 1.25;
    torso.castShadow = true;
    d.add(torso);

    const arms = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 1.05, 8, 12), matWood);
    arms.rotation.z = Math.PI / 2;
    arms.position.y = 1.36;
    d.add(arms);

    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 18), matAntiqueGold);
    helm.position.y = 1.88;
    helm.castShadow = true;
    d.add(helm);

    trainGroup.add(d);
    addCircleCollider(17.2 + lx, 14.8 + lz, 0.65);
  };
  createTrainingDummy(-5.4, 4.6);
  createTrainingDummy(-2.2, 6.2);

  // 武器盾牌架
  const createWeaponRack = (lx, lz, rotY) => {
    const rack = new THREE.Group();
    rack.position.set(lx, 0, lz);
    rack.rotation.y = rotY;

    for (const sx of [-0.95, 0.95]) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.8, 14), matWood);
      stand.position.set(sx, 0.9, 0);
      stand.castShadow = true;
      rack.add(stand);
    }
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 2.0, 8, 12), matGold);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 1.42;
    rack.add(bar);

    // 三面阿斯嘉圓盾
    for (const sx of [-0.62, 0, 0.62]) {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24), matGold);
      shield.rotation.x = Math.PI / 2 - 0.18;
      shield.position.set(sx, 0.92, 0.22);
      shield.castShadow = true;
      rack.add(shield);

      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), matCrimson);
      boss.position.set(sx, 0.92, 0.28);
      rack.add(boss);
    }
    trainGroup.add(rack);
    addCircleCollider(17.2 + lx, 14.8 + lz, 1.15);
  };
  createWeaponRack(5.2, -3.5, -0.5);
  createWeaponRack(5.4, 3.2, -2.5);

  // 阿斯嘉紅金旗幟（會隨風輕擺）
  const createBanner = (x, z) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 16), matGold);
    pole.position.y = 2.6;
    pole.castShadow = true;
    g.add(pole);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), matBrightGold);
    tip.position.y = 5.3;
    g.add(tip);

    const cross = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 1.25, 8, 12), matGold);
    cross.rotation.z = Math.PI / 2;
    cross.position.y = 4.65;
    g.add(cross);

    const clothGeo = new THREE.PlaneGeometry(1.15, 2.55, 4, 8);
    const cloth = new THREE.Mesh(clothGeo, matCrimson);
    cloth.position.set(0, 3.32, 0.14);
    cloth.castShadow = true;
    g.add(cloth);
    animatedBanners.push({ mesh: cloth, phase: Math.random() * Math.PI * 2 });

    worldGroup.add(g);
    addCircleCollider(x, z, 0.35);
  };

  createBanner(11.4, 10.6);
  createBanner(23.0, 9.8);
  createBanner(12.2, 20.6);
  createBanner(23.0, 20.2);

  // ==================== 9. 花園綠植、圓潤樹冠、修剪灌木與花叢 ====================
  const createAsgardTree = (x, z, scale = 1.0) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    t.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 2.7, 18), matWood);
    trunk.position.y = 1.35;
    trunk.castShadow = true;
    t.add(trunk);

    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x3b8a4b, roughness: 0.72 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x5ea64e, roughness: 0.7 });
    const goldLeafMat = new THREE.MeshStandardMaterial({ color: 0xc9a844, roughness: 0.58 });

    const puffs = [
      [0, 3.35, 0, 1.48, leafMat1],
      [-0.85, 2.85, 0.45, 1.05, leafMat2],
      [0.85, 2.95, -0.35, 1.08, leafMat2],
      [0.25, 4.1, 0.15, 0.96, goldLeafMat],
      [-0.35, 3.1, -0.82, 0.92, leafMat1]
    ];
    puffs.forEach(([px, py, pz, r, m]) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), m);
      s.position.set(px, py, pz);
      s.castShadow = true;
      s.receiveShadow = true;
      t.add(s);
    });

    worldGroup.add(t);
    addCircleCollider(x, z, 0.65 * scale);
  };

  createAsgardTree(-13.5, -13.8, 1.12);
  createAsgardTree(-15.5, 14.5, 1.15);
  createAsgardTree(-7.8, 17.8, 1.0);
  createAsgardTree(8.5, -17.2, 1.05);
  createAsgardTree(6.2, 19.6, 1.08);
  createAsgardTree(-18.5, -6.5, 0.92);

  // 修剪圓潤灌木叢與花圃
  const flowerColors = [0xffd24c, 0xf26b8a, 0xfff3d4, 0xb98bff];
  const flowerMats = flowerColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.05 })
  );

  const createFlowerBed = (x, z, radius = 1.65) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.16, 12, 28), matMarble);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.16;
    rim.receiveShadow = true;
    g.add(rim);

    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.86, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      matHedge
    );
    bush.scale.set(1, 0.65, 1);
    bush.position.y = 0.08;
    bush.receiveShadow = true;
    bush.castShadow = true;
    g.add(bush);

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const rr = radius * (0.25 + Math.random() * 0.52);
      const blossom = new THREE.Mesh(
        new THREE.SphereGeometry(0.14 + Math.random() * 0.06, 12, 12),
        flowerMats[i % flowerMats.length]
      );
      blossom.position.set(Math.cos(a) * rr, 0.48 + (1 - rr / radius) * 0.35, Math.sin(a) * rr);
      g.add(blossom);
    }

    worldGroup.add(g);
    addCircleCollider(x, z, radius + 0.1);
  };

  createFlowerBed(-8.6, -7.8, 1.75);
  createFlowerBed(8.4, -7.8, 1.65);
  createFlowerBed(-8.8, 9.2, 1.75);
  createFlowerBed(-15.8, -1.8, 1.35);
  createFlowerBed(-15.8, 6.2, 1.35);
  createFlowerBed(4.2, 13.8, 1.5);

  // ==================== 10. 庭園邊界大理石欄杆與遠景金塔 ====================
  const createBalustradeSegment = (x1, z1, x2, z2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const midX = (x1 + x2) * 0.5;
    const midZ = (z1 + z2) * 0.5;

    const g = new THREE.Group();
    g.position.set(midX, 0, midZ);
    g.rotation.y = angle;

    const topRail = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, len, 8, 14), matMarble);
    topRail.rotation.x = Math.PI / 2;
    topRail.position.y = 1.25;
    topRail.castShadow = true;
    g.add(topRail);

    const goldTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, len, 6, 12), matGold);
    goldTop.rotation.x = Math.PI / 2;
    goldTop.position.y = 1.42;
    g.add(goldTop);

    const baseCurb = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, len, 8, 12), matWarmStone);
    baseCurb.rotation.x = Math.PI / 2;
    baseCurb.position.y = 0.2;
    g.add(baseCurb);

    const postCount = Math.max(2, Math.floor(len / 2.6));
    for (let i = 0; i <= postCount; i++) {
      const pz = -len * 0.5 + (i / postCount) * len;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.15, 14), matMarble);
      post.position.set(0, 0.65, pz);
      post.castShadow = true;
      g.add(post);
    }

    worldGroup.add(g);
  };

  // 南側與東西外側欄杆
  createBalustradeSegment(-24.8, 24.0, 24.0, 24.0);
  createBalustradeSegment(-24.8, -19.8, -24.8, 24.0);
  createBalustradeSegment(24.0, -4.5, 24.0, 24.0);
  createBalustradeSegment(24.0, -19.8, 24.0, -15.5);
  createBalustradeSegment(-24.8, -19.8, -12.0, -19.8);
  createBalustradeSegment(12.0, -19.8, 24.0, -19.8);

  // 金色英雄雕像列（沿宮殿大道兩側與南側彩虹橋觀景台外緣矗立，不干擾既有任務與碰撞動線）
  const statueSpots = [
    // 北側宮殿台階兩翼雕像列（面向中央大道）
    { x: -11.4, z: -20.5, rotY: Math.PI * 0.35, scale: 1.22, variant: 0 },
    { x: 11.4, z: -20.5, rotY: -Math.PI * 0.35, scale: 1.22, variant: 1 },
    { x: -15.8, z: -20.5, rotY: Math.PI * 0.12, scale: 1.16, variant: 1 },
    { x: 15.8, z: -20.5, rotY: -Math.PI * 0.12, scale: 1.16, variant: 0 },
    // 南側彩虹橋入口觀景露台兩翼雕像列（面向北方金宮，與彩虹橋直軸呼應）
    { x: -6.4, z: 24.8, rotY: Math.PI * 0.85, scale: 1.24, variant: 0 },
    { x: 6.4, z: 24.8, rotY: -Math.PI * 0.85, scale: 1.24, variant: 1 },
    { x: -13.8, z: 24.8, rotY: Math.PI, scale: 1.12, variant: 1 },
    { x: 13.8, z: 24.8, rotY: Math.PI, scale: 1.12, variant: 0 },
    // 西側柱廊外遠眺金色衛士雕像
    { x: -26.2, z: -6.5, rotY: Math.PI * 0.5, scale: 1.28, variant: 0 },
    { x: -26.2, z: 10.5, rotY: Math.PI * 0.5, scale: 1.28, variant: 1 }
  ];
  statueSpots.forEach((st) => {
    const statue = createAsgardHeroStatue(st.scale, st.variant);
    statue.position.set(st.x, 0, st.z);
    statue.rotation.y = st.rotY;
    worldGroup.add(statue);
  });

  // 南側展望彩虹橋之金色拱門框（不阻擋花園活動，凸顯筆直彩虹橋軸線）
  const southBridgeArch = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.36, 14, 36, Math.PI), matBrightGold);
  southBridgeArch.position.set(0, 1.2, 24.2);
  worldGroup.add(southBridgeArch);

  // 金色陽光微塵粒子（提升阿斯嘉夢幻氛圍）
  const moteCount = 140;
  const motePos = new Float32Array(moteCount * 3);
  const moteBase = [];
  for (let i = 0; i < moteCount; i++) {
    const x = (Math.random() - 0.5) * 48;
    const y = 0.8 + Math.random() * 8.5;
    const z = (Math.random() - 0.5) * 42;
    motePos[i * 3] = x;
    motePos[i * 3 + 1] = y;
    motePos[i * 3 + 2] = z;
    moteBase.push({ x, y, z, phase: Math.random() * Math.PI * 2 });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffeaa0,
    size: 0.14,
    transparent: true,
    opacity: 0.65,
    depthWrite: false
  });
  const goldenMotes = new THREE.Points(moteGeo, moteMat);
  worldGroup.add(goldenMotes);

  // ==================== 碰撞解析與地形高度查詢 ====================
  const getGroundHeight = () => 0;

  const resolveMovement = (pos, radius = 0.45) => {
    // 外圍邊界（含寶庫入口凹室通道）
    const inVaultCorridorZ = pos.z >= -13.1 && pos.z <= -6.9;

    if (pos.x < -23.9 + radius) pos.x = -23.9 + radius;
    if (pos.z < -19.0 + radius) pos.z = -19.0 + radius;
    if (pos.z > 23.1 - radius) pos.z = 23.1 - radius;

    if (pos.x > 21.3) {
      // 在寶庫內室範圍內限制南北牆與東側王座後牆
      if (pos.z < -13.3 + radius) pos.z = -13.3 + radius;
      if (pos.z > -6.7 - radius) pos.z = -6.7 - radius;
      if (pos.x > 27.6 - radius) pos.x = 27.6 - radius;
    } else if (!inVaultCorridorZ && pos.x > 23.1 - radius) {
      pos.x = 23.1 - radius;
    } else if (!inVaultCorridorZ && pos.x > 21.0 - radius && pos.z >= -15.2 && pos.z <= -4.8) {
      // 防止從寶庫側牆穿入
      pos.x = 21.0 - radius;
    }

    // 圓形障礙物碰撞（噴泉、柱子、樹幹、花圃、寶物台座等）
    for (let pass = 0; pass < 2; pass++) {
      for (const c of circleColliders) {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minDist = c.radius + radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.0001;
          const push = minDist - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        }
      }

      // 矩形障礙物碰撞（長椅等）
      for (const b of boxColliders) {
        const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            // 若在矩形內部則往最近邊推出
            const left = Math.abs(pos.x - b.minX);
            const right = Math.abs(b.maxX - pos.x);
            const top = Math.abs(pos.z - b.minZ);
            const bottom = Math.abs(b.maxZ - pos.z);
            const minEdge = Math.min(left, right, top, bottom);
            if (minEdge === left) pos.x = b.minX - radius;
            else if (minEdge === right) pos.x = b.maxX + radius;
            else if (minEdge === top) pos.z = b.minZ - radius;
            else pos.z = b.maxZ + radius;
          }
        }
      }
    }

    pos.y = getGroundHeight(pos.x, pos.z);
    return pos;
  };

  // ==================== 世界動畫更新 ====================
  let worldTime = 0;
  const update = (dt) => {
    worldTime += dt;
    asgardPanorama.update(dt, worldTime);

    // 噴泉水花拋物線循環
    const dAttr = fountainDroplets.geometry.getAttribute('position');
    const arr = dAttr.array;
    for (let i = 0; i < dropletCount; i++) {
      const m = dropletMeta[i];
      const t = (m.phase + worldTime * 0.72) % 1;
      const r = t * m.radiusScale * 1.15;
      const y = 3.85 + Math.sin(t * Math.PI) * 0.9 - t * t * 3.1;
      arr[i * 3] = Math.cos(m.angle) * r;
      arr[i * 3 + 1] = Math.max(0.75, y);
      arr[i * 3 + 2] = Math.sin(m.angle) * r;
    }
    dAttr.needsUpdate = true;

    // 旗幟微風擺動
    for (const b of animatedBanners) {
      b.mesh.rotation.x = Math.sin(worldTime * 2.3 + b.phase) * 0.09;
    }

    // 寶庫聖物漂浮脈動
    for (const g of pulsingGlows) {
      g.mesh.position.y = g.baseY + Math.sin(worldTime * g.speed) * g.amp;
      g.mesh.rotation.y += dt * 0.6;
    }

    // 金色光點漂浮
    const mAttr = goldenMotes.geometry.getAttribute('position');
    const marr = mAttr.array;
    for (let i = 0; i < moteCount; i++) {
      const mb = moteBase[i];
      marr[i * 3] = mb.x + Math.sin(worldTime * 0.5 + mb.phase) * 0.65;
      marr[i * 3 + 1] = mb.y + Math.cos(worldTime * 0.7 + mb.phase) * 0.4;
      marr[i * 3 + 2] = mb.z + Math.cos(worldTime * 0.45 + mb.phase) * 0.65;
    }
    mAttr.needsUpdate = true;
  };

  return {
    group: worldGroup,
    resolveMovement,
    getGroundHeight,
    update,
    landmarks: {
      fountain: new THREE.Vector3(0, 0, 0),
      lokiSpawn: new THREE.Vector3(0, 0, 10.5),
      friggaPos: new THREE.Vector3(-4.2, 0, -10.8),
      thorGardenPos: new THREE.Vector3(7.6, 0, 6.2),
      thorTrainingPos: new THREE.Vector3(16.2, 0, 14.5),
      odinTrainingPos: new THREE.Vector3(19.2, 0, 14.8),
      sifBenchPos: new THREE.Vector3(-15.5, 0, 2.0),
      vaultInspectPos: new THREE.Vector3(25.2, 0, -10.0),
      gardenResetPos: new THREE.Vector3(2.8, 0, 6.5)
    }
  };
}
