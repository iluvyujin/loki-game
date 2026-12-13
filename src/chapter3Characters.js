import * as THREE from 'three';
import {
  buildHumanoid,
  createNameplate,
  createEnemyHealthBar
} from './characters.js';

/**
 * 輔助：收集角色材質以提供受擊閃爍與心靈操控藍光切換
 */
function attachFlashAndMindControl(rig, { bar = null, baseLabel = '' } = {}) {
  const flashMaterials = [];
  const irisClones = [];

  rig.bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      const isIris = obj.material === rig.matIris;
      const m = obj.material.clone();
      obj.material = m;
      if (isIris) irisClones.push(m);
      flashMaterials.push({
        mat: m,
        origEmissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
        origIntensity: m.emissiveIntensity ?? 1,
        origColor: m.color ? m.color.clone() : null
      });
    }
  });

  // 心靈操控腳底藍光環
  const mindRingMat = new THREE.MeshBasicMaterial({
    color: 0x3ad8ff,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const mindRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.66, 32), mindRingMat);
  mindRing.rotation.x = -Math.PI / 2;
  mindRing.position.y = 0.06;
  mindRing.visible = false;
  rig.root.add(mindRing);

  // 頭頂微小藍色心靈光暈
  const mindHaloMat = new THREE.MeshBasicMaterial({
    color: 0x52e4ff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const mindHalo = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.016, 8, 24), mindHaloMat);
  mindHalo.rotation.x = Math.PI / 2;
  mindHalo.position.set(0, rig.cfg.headCenterY + rig.cfg.headRadius * 1.15, 0);
  mindHalo.visible = false;
  rig.headGroup.add(mindHalo);

  const origIrisColor = rig.matIris.color.clone();
  let controlled = false;

  const setHitFlash = (active, hex = 0xffffff) => {
    for (const item of flashMaterials) {
      if (!item.mat.emissive) continue;
      if (active) {
        item.mat.emissive.setHex(hex);
        item.mat.emissiveIntensity = 1.1;
      } else {
        item.mat.emissive.copy(item.origEmissive);
        item.mat.emissiveIntensity = item.origIntensity;
      }
    }
    if (!active && controlled) {
      for (const im of irisClones) {
        im.color.setHex(0x3ce4ff);
        im.emissive.setHex(0x22ccff);
        im.emissiveIntensity = 1.6;
      }
    }
  };

  const setMindControlled = (isCtrl) => {
    controlled = isCtrl;
    mindRing.visible = isCtrl;
    mindHalo.visible = isCtrl;
    for (const im of irisClones) {
      if (isCtrl) {
        im.color.setHex(0x3ce4ff);
        im.emissive.setHex(0x22ccff);
        im.emissiveIntensity = 1.65;
      } else {
        im.color.copy(origIrisColor);
        im.emissive.copy(origIrisColor);
        im.emissiveIntensity = 0.18;
      }
      im.needsUpdate = true;
    }
    if (bar && baseLabel) {
      bar.updateBar(
        1,
        isCtrl ? `${baseLabel}（受控）` : baseLabel,
        isCtrl ? ['#3ce4ff', '#46f0a4'] : ['#4ad6ff', '#ff5b6a']
      );
    }
  };

  return { setHitFlash, setMindControlled, mindRing, mindHalo };
}

/**
 * 1. 鷹眼（Hawkeye）：深紫黑戰術弓手服、反曲弓、背後箭筒，支援心靈權杖操控倒戈
 */
export function createHawkeyeCharacter({ showHealthBar = true, showNameplate = false } = {}) {
  const rig = buildHumanoid({
    scale: 1.0,
    proportion: 'adult',
    bodyWidthScale: 1.03,
    skinColor: 0xf4d6be,
    tunicColor: 0x201d2c,
    trimColor: 0x6f3e8c,
    pantsColor: 0x1a1c24,
    bootColor: 0x18181d,
    gloveColor: 0x1e1e26,
    eyeColor: 0x3b668c,
    browColor: 0x4f3a28,
    expression: 'determined',
    isShortTunic: true,
    armorMetalness: 0.3,
    armorRoughness: 0.45
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  // 俐落褐色短髮
  const matHair = new THREE.MeshStandardMaterial({ color: 0x5c432e, roughness: 0.46 });
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.05, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    matHair
  );
  hair.scale.set(0.95, 1.08, 1.0);
  hair.position.set(0, hcY + R * 0.06, -R * 0.04);
  rig.headGroup.add(hair);

  // 胸前紫色斜帶戰術飾條
  const sash = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.38, 6, 10), rig.matTrim);
  sash.rotation.z = 0.52;
  sash.position.set(0, rig.cfg.torsoY + 0.04, rig.cfg.torsoR * 0.8);
  rig.pelvisGroup.add(sash);

  // 背後箭筒與箭羽
  const quiver = new THREE.Group();
  quiver.position.set(0.08, rig.cfg.torsoY + 0.06, -rig.cfg.torsoR * 1.08);
  quiver.rotation.z = -0.28;
  const qTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.048, 0.52, 14),
    new THREE.MeshStandardMaterial({ color: 0x282634, roughness: 0.5 })
  );
  quiver.add(qTube);
  for (let i = -1; i <= 1; i++) {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0xd0d8e4, metalness: 0.7 })
    );
    shaft.position.set(i * 0.022, 0.32, (i % 2) * 0.015);
    quiver.add(shaft);
    const fletch = new THREE.Mesh(
      new THREE.ConeGeometry(0.018, 0.06, 8),
      new THREE.MeshStandardMaterial({ color: 0x924ec2, roughness: 0.4 })
    );
    fletch.position.set(i * 0.022, 0.42, (i % 2) * 0.015);
    quiver.add(fletch);
  }
  rig.pelvisGroup.add(quiver);

  // 左手平滑現代複合反曲弓
  const bow = new THREE.Group();
  const bowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.58, -0.18),
    new THREE.Vector3(0, -0.32, 0.06),
    new THREE.Vector3(0, 0, 0.14),
    new THREE.Vector3(0, 0.32, 0.06),
    new THREE.Vector3(0, 0.58, -0.18)
  ]);
  const bowLimb = new THREE.Mesh(
    new THREE.TubeGeometry(bowCurve, 22, 0.018, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x2a2d3a, metalness: 0.65, roughness: 0.28 })
  );
  bow.add(bowLimb);
  const bowString = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 1.16, 8),
    new THREE.MeshBasicMaterial({ color: 0xd8e8f8 })
  );
  bowString.position.set(0, 0, -0.18);
  bow.add(bowString);
  rig.attachToLeftHand(bow, 0.04);

  let healthBar = null;
  if (showHealthBar) {
    healthBar = createEnemyHealthBar('鷹眼', '#8a58d8', '#ff6470');
    healthBar.sprite.position.set(0, rig.totalHeight + 0.42, 0);
    rig.root.add(healthBar.sprite);
  }

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('鷹眼', '#9b6ae0');
    nameplate.position.set(0, rig.totalHeight + 0.38, 0);
    rig.root.add(nameplate);
  }

  const ctrl = attachFlashAndMindControl(rig, { bar: healthBar, baseLabel: '鷹眼' });

  return {
    ...rig,
    name: '鷹眼',
    bow,
    healthBar,
    nameplate,
    ...ctrl
  };
}

/**
 * 2. 神盾局特工（S.H.I.E.L.D. Agent）：深藍黑戰術甲、銀盾胸徽、脈衝步槍，支援心靈操控
 */
export function createShieldAgentCharacter(
  label = '神盾局特工',
  { showHealthBar = true, showNameplate = false } = {}
) {
  const rig = buildHumanoid({
    scale: 0.99,
    proportion: 'adult',
    bodyWidthScale: 1.02,
    skinColor: 0xf1d2ba,
    tunicColor: 0x1a2638,
    trimColor: 0x98b4d0,
    pantsColor: 0x151d2a,
    bootColor: 0x14171e,
    gloveColor: 0x181c24,
    eyeColor: 0x2c4a6b,
    browColor: 0x2a2520,
    expression: 'stoic',
    isShortTunic: true,
    armorMetalness: 0.42,
    armorRoughness: 0.38
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  // 戰術頭盔與護目鏡
  const helmMat = new THREE.MeshStandardMaterial({ color: 0x202b3d, metalness: 0.5, roughness: 0.32 });
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.07, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    helmMat
  );
  helmet.scale.set(0.96, 1.08, 1.0);
  helmet.position.set(0, hcY + R * 0.08, 0);
  rig.headGroup.add(helmet);

  // 銀色神盾胸徽
  const badge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.018, 18),
    new THREE.MeshStandardMaterial({ color: 0xd4e2f2, metalness: 0.85, roughness: 0.2 })
  );
  badge.rotation.x = Math.PI / 2;
  badge.position.set(0, rig.cfg.chestY, rig.cfg.torsoR * 0.85);
  rig.pelvisGroup.add(badge);

  // 右手戰術脈衝槍
  const rifle = new THREE.Group();
  const barrel = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.026, 0.48, 8, 12),
    new THREE.MeshStandardMaterial({ color: 0x2a323f, metalness: 0.72, roughness: 0.28 })
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.02, 0.28);
  rifle.add(barrel);
  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x52d6ff, emissive: 0x26b4ff, emissiveIntensity: 1.0 })
  );
  muzzle.position.set(0, 0.02, 0.54);
  rifle.add(muzzle);
  rig.attachToRightHand(rifle, 0.04);

  let healthBar = null;
  if (showHealthBar) {
    healthBar = createEnemyHealthBar(label, '#4aa4ff', '#ff5b6a');
    healthBar.sprite.position.set(0, rig.totalHeight + 0.4, 0);
    rig.root.add(healthBar.sprite);
  }

  let nameplate = null;
  if (showNameplate && label) {
    nameplate = createNameplate(label, '#7eb8f0');
    nameplate.position.set(0, rig.totalHeight + 0.36, 0);
    rig.root.add(nameplate);
  }

  const ctrl = attachFlashAndMindControl(rig, { bar: healthBar, baseLabel: label });

  return {
    ...rig,
    name: label,
    rifle,
    healthBar,
    nameplate,
    ...ctrl
  };
}

/**
 * 輔助：打造美國隊長經典汎金屬圓盾（紅白紅藍＋銀星）
 */
export function buildCapShieldMesh(radius = 0.44) {
  const g = new THREE.Group();
  const matRed = new THREE.MeshStandardMaterial({ color: 0xc9222b, metalness: 0.74, roughness: 0.2 });
  const matWhite = new THREE.MeshStandardMaterial({ color: 0xeef3fa, metalness: 0.72, roughness: 0.22 });
  const matBlue = new THREE.MeshStandardMaterial({ color: 0x1b4594, metalness: 0.76, roughness: 0.2 });

  const layers = [
    [radius, 0.045, matRed, 0],
    [radius * 0.78, 0.052, matWhite, 0.004],
    [radius * 0.56, 0.058, matRed, 0.008],
    [radius * 0.35, 0.064, matBlue, 0.012]
  ];
  for (const [r, h, mat, yOff] of layers) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), mat);
    disc.position.y = yOff;
    disc.castShadow = true;
    g.add(disc);
  }

  // 中央星徽（精緻五角幾何）
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const rr = i % 2 === 0 ? radius * 0.24 : radius * 0.1;
    const x = Math.cos(ang) * rr;
    const y = Math.sin(ang) * rr;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.018, bevelEnabled: false });
  starGeo.rotateX(-Math.PI / 2);
  const starMesh = new THREE.Mesh(starGeo, matWhite);
  starMesh.position.y = 0.036;
  g.add(starMesh);

  return g;
}

/**
 * 3. 美國隊長（Captain America）：高壯英雄比例、星條藍戰衣、紅靴紅手套、翼盔與汎金屬圓盾
 */
export function createCapCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 1.01,
    proportion: 'hero',
    bodyWidthScale: 1.07,
    skinColor: 0xf6d8c0,
    tunicColor: 0x1e4a96,
    trimColor: 0xd8dce6,
    pantsColor: 0x1b3d7a,
    bootColor: 0xa62028,
    gloveColor: 0xa62028,
    eyeColor: 0x2d74c8,
    browColor: 0xb68a44,
    expression: 'determined',
    isShortTunic: true,
    armorMetalness: 0.34,
    armorRoughness: 0.36
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  // 胸口白星＋腹部紅白條紋
  const matWhite = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.32, metalness: 0.25 });
  const matRed = new THREE.MeshStandardMaterial({ color: 0xc6242c, roughness: 0.36, metalness: 0.22 });
  const matBlueHelm = new THREE.MeshStandardMaterial({ color: 0x1b4594, metalness: 0.45, roughness: 0.32 });

  const chestStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), matWhite);
  chestStar.scale.set(1.0, 1.0, 0.28);
  chestStar.position.set(0, rig.cfg.chestY + 0.02, rig.cfg.torsoR * 0.88);
  rig.pelvisGroup.add(chestStar);

  for (let i = -2; i <= 2; i++) {
    const stripe = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.024, 0.14, 6, 8),
      i % 2 === 0 ? matRed : matWhite
    );
    stripe.position.set(i * 0.052, rig.cfg.waistY + 0.09, rig.cfg.torsoR * 0.8);
    rig.pelvisGroup.add(stripe);
  }

  // 藍色戰術頭盔＋雙側銀翼＋額頭 A 徽
  const helm = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.08, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    matBlueHelm
  );
  helm.scale.set(0.96, 1.08, 1.0);
  helm.position.set(0, hcY + R * 0.06, 0);
  rig.headGroup.add(helm);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.085, 8), matWhite);
    wing.rotation.z = side * -0.95;
    wing.rotation.x = -0.3;
    wing.position.set(side * R * 1.05, hcY + R * 0.35, -R * 0.05);
    rig.headGroup.add(wing);
  }

  // 經典圓盾裝配於左前臂
  const shieldMesh = buildCapShieldMesh(0.42);
  shieldMesh.rotation.z = Math.PI / 2;
  shieldMesh.position.set(-0.08, rig.leftElbow.userData.handY + 0.1, 0.04);
  rig.leftElbow.add(shieldMesh);

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('美國隊長', '#56a8ff');
    nameplate.position.set(0, rig.totalHeight + 0.38, 0);
    rig.root.add(nameplate);
  }

  const ctrl = attachFlashAndMindControl(rig);

  return {
    ...rig,
    name: '美國隊長',
    shieldMesh,
    setShieldVisible: (v) => {
      shieldMesh.visible = v;
    },
    nameplate,
    setHitFlash: ctrl.setHitFlash
  };
}

/**
 * 4. 黑寡婦（Black Widow）：俐落黑色緊身戰術服、酒紅波浪中長髮、紅漏斗腰扣、藍光電擊護腕
 */
export function createBlackWidowCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 0.94,
    proportion: 'adult',
    bodyWidthScale: 0.9,
    skinColor: 0xf8dfd0,
    tunicColor: 0x161820,
    trimColor: 0xb8242e,
    pantsColor: 0x14161d,
    bootColor: 0x111318,
    gloveColor: 0x1a1c24,
    eyeColor: 0x2c7d5e,
    browColor: 0x8f2d24,
    expression: 'determined',
    isShortTunic: true,
    armorMetalness: 0.36,
    armorRoughness: 0.34
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  // 標誌性波浪紅棕中長髮
  const matAuburn = new THREE.MeshStandardMaterial({ color: 0xa63322, roughness: 0.36, metalness: 0.16 });
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.07, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
    matAuburn
  );
  hairCap.scale.set(0.96, 1.08, 1.0);
  hairCap.position.set(0, hcY + R * 0.06, -R * 0.03);
  rig.headGroup.add(hairCap);

  for (let i = -2; i <= 2; i++) {
    const wave = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.24, R * 1.05, 10, 14), matAuburn);
    wave.position.set(i * R * 0.27, hcY - R * 0.42, -R * (0.72 - Math.abs(i) * 0.1));
    wave.rotation.z = i * -0.1;
    rig.headGroup.add(wave);
  }
  for (const side of [-1, 1]) {
    const sideCurl = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.16, R * 0.68, 8, 12), matAuburn);
    sideCurl.position.set(side * R * 0.84, hcY - R * 0.24, R * 0.08);
    sideCurl.rotation.z = side * -0.14;
    rig.headGroup.add(sideCurl);
  }

  // 雙腕藍光寡婦螫電擊環
  const biteMat = new THREE.MeshStandardMaterial({
    color: 0x52dcff,
    emissive: 0x22b8ff,
    emissiveIntensity: 1.15,
    roughness: 0.2
  });
  for (const elbow of [rig.leftElbow, rig.rightElbow]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rig.cfg.forearmR * 1.16, 0.015, 8, 18), biteMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = elbow.userData.handY + 0.06;
    elbow.add(ring);
  }

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('黑寡婦', '#e64952');
    nameplate.position.set(0, rig.totalHeight + 0.36, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, nameplate, name: '黑寡婦' };
}

/**
 * 5. 鋼鐵人（Iron Man）：紅金流線高光戰甲、發光藍白胸口方舟反應爐、藍眼面罩、腳底噴射焰
 */
export function createIronManCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 1.02,
    proportion: 'hero',
    bodyWidthScale: 1.05,
    skinColor: 0xb81820,
    tunicColor: 0xb81820,
    trimColor: 0xf2c64b,
    pantsColor: 0xb81820,
    bootColor: 0x9e151c,
    gloveColor: 0xb81820,
    expression: 'stoic',
    isShortTunic: true,
    armorMetalness: 0.86,
    armorRoughness: 0.18,
    hideEyes: true
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matGold = new THREE.MeshStandardMaterial({ color: 0xf2c64b, metalness: 0.88, roughness: 0.16 });
  const matArc = new THREE.MeshStandardMaterial({
    color: 0xd8fbff,
    emissive: 0x48dcff,
    emissiveIntensity: 2.2,
    roughness: 0.1
  });

  // 金色流線面罩
  const faceplate = new THREE.Mesh(new THREE.SphereGeometry(R * 0.96, 22, 18), matGold);
  faceplate.scale.set(0.84, 1.0, 0.56);
  faceplate.position.set(0, hcY - R * 0.04, R * 0.56);
  rig.headGroup.add(faceplate);

  // 雙發光藍白眼縫
  for (const side of [-1, 1]) {
    const eyeSlit = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.055, R * 0.22, 6, 10), matArc);
    eyeSlit.rotation.z = Math.PI / 2 + side * 0.08;
    eyeSlit.position.set(side * R * 0.32, hcY + R * 0.08, R * 0.94);
    rig.headGroup.add(eyeSlit);
  }

  // 胸口圓形發光方舟反應爐
  const arcHousing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 10, 24), matGold);
  arcHousing.position.set(0, rig.cfg.chestY + 0.02, rig.cfg.torsoR * 0.9);
  rig.pelvisGroup.add(arcHousing);

  const arcCore = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.024, 24), matArc);
  arcCore.rotation.x = Math.PI / 2;
  arcCore.position.set(0, rig.cfg.chestY + 0.02, rig.cfg.torsoR * 0.9);
  rig.pelvisGroup.add(arcCore);

  // 金色肩甲與大腿金甲片
  for (const side of [-1, 1]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), matGold);
    sh.scale.set(1.12, 0.72, 1.04);
    sh.position.set(side * (rig.cfg.armX + 0.015), rig.cfg.armPivotY + 0.03, 0);
    rig.pelvisGroup.add(sh);
  }

  // 雙手掌心衝擊炮發光點
  for (const elbow of [rig.leftElbow, rig.rightElbow]) {
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), matArc);
    palm.position.set(0, elbow.userData.handY - 0.02, 0.035);
    elbow.add(palm);
  }

  // 腳底噴射推進火焰（懸空飛行用）
  const thrusterMat = new THREE.MeshBasicMaterial({
    color: 0x70eaff,
    transparent: true,
    opacity: 0.82
  });
  const thrusters = [];
  for (const knee of [rig.leftKnee, rig.rightKnee]) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.55, 12), thrusterMat);
    flame.rotation.x = Math.PI;
    flame.position.set(0, -rig.cfg.kneeY - 0.25, 0);
    flame.visible = false;
    knee.add(flame);
    thrusters.push(flame);
  }

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('鋼鐵人', '#ff7b47');
    nameplate.position.set(0, rig.totalHeight + 0.38, 0);
    rig.root.add(nameplate);
  }

  const ctrl = attachFlashAndMindControl(rig);

  return {
    ...rig,
    name: '鋼鐵人',
    thrusters,
    setHoverThrusters: (active) => {
      thrusters.forEach((f) => {
        f.visible = active;
      });
    },
    nameplate,
    setHitFlash: ctrl.setHitFlash
  };
}

/**
 * 6. 浩克（Hulk）：2.85m 魁梧壯碩正常巨人比例、鮮綠巨肌、紫色破褲、濃黑亂髮、怒眉巨拳
 */
export function createHulkCharacter({ showNameplate = true } = {}) {
  const hulkGreen = 0x459448;
  const rig = buildHumanoid({
    scale: 1.08,
    proportion: 'giant',
    bodyWidthScale: 1.24,
    skinColor: hulkGreen,
    tunicColor: hulkGreen,
    trimColor: 0x4a2c5c,
    pantsColor: 0x5c3670,
    bootColor: hulkGreen,
    eyeColor: 0x62f26e,
    browColor: 0x162418,
    expression: 'fierce',
    isShortTunic: true,
    armorMetalness: 0.04,
    armorRoughness: 0.52,
    barefoot: true
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matSkin = rig.matSkin;

  // 圓潤發達胸肌與斜方肌強化輪廓
  for (const side of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 16), matSkin);
    pec.scale.set(1.12, 0.82, 0.72);
    pec.position.set(side * 0.16, rig.cfg.chestY + 0.02, rig.cfg.torsoR * 0.62);
    rig.pelvisGroup.add(pec);

    const trap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), matSkin);
    trap.scale.set(1.25, 0.75, 0.9);
    trap.position.set(side * 0.24, rig.cfg.collarY + 0.02, -0.02);
    rig.pelvisGroup.add(trap);
  }

  // 濃密凌亂黑髮
  const matHair = new THREE.MeshStandardMaterial({ color: 0x151a17, roughness: 0.6 });
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.09, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    matHair
  );
  hairCap.scale.set(0.98, 1.08, 1.02);
  hairCap.position.set(0, hcY + R * 0.09, -R * 0.04);
  rig.headGroup.add(hairCap);

  for (let i = -2; i <= 2; i++) {
    const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.18, R * 0.34, 6, 10), matHair);
    tuft.position.set(i * R * 0.3, hcY + R * 0.85, R * (0.38 - Math.abs(i) * 0.14));
    tuft.rotation.x = 0.5;
    rig.headGroup.add(tuft);
  }

  // 放大拳頭比例凸顯破壞力
  for (const elbow of [rig.leftElbow, rig.rightElbow]) {
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), matSkin);
    fist.position.set(0, elbow.userData.handY - 0.02, 0.02);
    fist.castShadow = true;
    elbow.add(fist);
  }

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('浩克', '#5ce668');
    nameplate.position.set(0, rig.totalHeight + 0.45, 0);
    rig.root.add(nameplate);
  }

  const ctrl = attachFlashAndMindControl(rig);

  return {
    ...rig,
    name: '浩克',
    nameplate,
    setHitFlash: ctrl.setHitFlash
  };
}

/**
 * 7. 現代群眾／紐約行人（支援德國廣場跪下與紐約街頭逃散）
 */
export function createCivilianCharacter(variant = 0, { label = null } = {}) {
  const palettes = [
    { tunic: 0x3b4d66, trim: 0x9aa6b8, pants: 0x242830, hair: 0x3b2c20, isDress: false, scale: 0.98 },
    { tunic: 0x7c3442, trim: 0xd8b47c, pants: 0x26242c, hair: 0x6e4728, isDress: true, scale: 0.93 },
    { tunic: 0x4b5e4c, trim: 0xc2b698, pants: 0x2b2d34, hair: 0x1c1c20, isDress: false, scale: 0.99 },
    { tunic: 0x8a6d48, trim: 0xe2cfad, pants: 0x2c2824, hair: 0xb68b44, isDress: false, scale: 0.96 },
    { tunic: 0x2e3b4e, trim: 0xc2c9d6, pants: 0x1f222a, hair: 0xc8c4bc, isDress: false, scale: 0.95 }, // 廣場長者
    { tunic: 0x5c3c68, trim: 0xe6c89c, pants: 0x24202c, hair: 0x422a1e, isDress: true, scale: 0.92 }
  ];
  const p = palettes[variant % palettes.length];
  const rig = buildHumanoid({
    scale: p.scale,
    proportion: 'adult',
    bodyWidthScale: p.isDress ? 0.92 : 0.98,
    skinColor: variant % 3 === 0 ? 0xf5d9c2 : variant % 3 === 1 ? 0xe8c4a6 : 0xf9e2d2,
    tunicColor: p.tunic,
    trimColor: p.trim,
    pantsColor: p.pants,
    bootColor: 0x221f1d,
    eyeColor: 0x385470,
    browColor: p.hair,
    expression: 'gentle',
    isDress: p.isDress,
    isShortTunic: !p.isDress,
    armorMetalness: 0.06,
    armorRoughness: 0.62
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matHair = new THREE.MeshStandardMaterial({ color: p.hair, roughness: 0.52 });
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.05, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    matHair
  );
  hair.scale.set(0.96, 1.08, 1.0);
  hair.position.set(0, hcY + R * 0.05, -R * 0.03);
  rig.headGroup.add(hair);

  let nameplate = null;
  if (label) {
    nameplate = createNameplate(label, '#d8c8a0');
    nameplate.position.set(0, rig.totalHeight + 0.34, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, nameplate, name: label || '群眾' };
}

/**
 * 8. 奇塔瑞步兵（Chitauri Footsoldier，參照 refs/ny-chitauri-soldier.jpg）：
 *    正常高瘦外星生物機械比例、灰銀裝甲與深炭肌理骨架、金色面甲額冠＋頸後編織條紋、
 *    爪形外星能量武器、棕色腰布＋金邊前護甲片（絕非積木，圓潤平滑著色）。
 */
export function createChitauriWarriorCharacter({ showNameplate = true, scale = 1.0 } = {}) {
  const rig = buildHumanoid({
    scale,
    proportion: 'adult',
    bodyWidthScale: 1.02,
    skinColor: 0x6f757c, // 灰銀生物機械肌理
    tunicColor: 0x878e96, // 灰銀生物機械胸甲
    trimColor: 0xd4ad4a, // 金色飾邊
    pantsColor: 0x5c626a, // 灰銀裝甲腿部
    bootColor: 0x2c2e34, // 深炭金屬戰靴
    gloveColor: 0x3b3f47, // 灰黑機械臂甲
    eyeColor: 0x58eaff,
    browColor: 0xcfa744,
    expression: 'fierce',
    isShortTunic: true,
    armorMetalness: 0.72,
    armorRoughness: 0.28,
    hideEyes: true
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  const matSilverArmor = new THREE.MeshStandardMaterial({
    color: 0x9aa2ab,
    metalness: 0.78,
    roughness: 0.24
  });
  const matDarkBio = new THREE.MeshStandardMaterial({
    color: 0x2c3038,
    metalness: 0.56,
    roughness: 0.38
  });
  const matGoldMask = new THREE.MeshStandardMaterial({
    color: 0xdab44e,
    metalness: 0.84,
    roughness: 0.22
  });
  const matLoincloth = new THREE.MeshStandardMaterial({
    color: 0x5e341e, // 棕色腰布（對照參考圖）
    roughness: 0.72,
    metalness: 0.06,
    side: THREE.DoubleSide
  });
  const matCyanCore = new THREE.MeshStandardMaterial({
    color: 0x76f2ff,
    emissive: 0x22c8ff,
    emissiveIntensity: 1.75,
    roughness: 0.14
  });

  // 頭部灰銀生物機械顱殼＋金色面甲額冠＋暗灰張嘴紋理與頸後機械辮紋
  const skullDome = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.06, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    matSilverArmor
  );
  skullDome.scale.set(0.94, 1.08, 1.04);
  skullDome.position.set(0, hcY + R * 0.08, -R * 0.02);
  rig.headGroup.add(skullDome);

  // 標誌性金色額冠面甲（refs/ny-chitauri-soldier.jpg 眉骨弧形金甲）
  const browMask = new THREE.Mesh(
    new THREE.TorusGeometry(R * 0.94, R * 0.14, 10, 22, Math.PI * 0.82),
    matGoldMask
  );
  browMask.rotation.x = Math.PI / 2 + 0.14;
  browMask.rotation.z = -Math.PI * 0.91;
  browMask.position.set(0, hcY + R * 0.28, R * 0.14);
  rig.headGroup.add(browMask);

  // 金色中央鼻樑甲片與發光藍眼點
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.11, R * 0.34, 6, 10), matGoldMask);
  noseBridge.position.set(0, hcY + R * 0.06, R * 0.95);
  rig.headGroup.add(noseBridge);

  for (const side of [-1, 1]) {
    const eyeGlow = new THREE.Mesh(new THREE.SphereGeometry(R * 0.085, 10, 8), matCyanCore);
    eyeGlow.position.set(side * R * 0.34, hcY + R * 0.08, R * 0.9);
    rig.headGroup.add(eyeGlow);

    // 頸側至後腦之生物機械紋理垂條
    for (let k = 0; k < 2; k++) {
      const tendril = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.11, R * 0.72, 6, 10), matDarkBio);
      tendril.position.set(side * R * (0.64 + k * 0.18), hcY - R * 0.44, -R * (0.18 + k * 0.24));
      tendril.rotation.z = side * -0.14;
      rig.headGroup.add(tendril);
    }
  }

  // 下顎生物機械齒甲面具
  const jawPlate = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.42, R * 0.32, 8, 12), matDarkBio);
  jawPlate.scale.set(0.95, 1, 0.72);
  jawPlate.position.set(0, hcY - R * 0.38, R * 0.56);
  rig.headGroup.add(jawPlate);

  // 胸口生物機械肋甲與兩側發光能量孔
  const chestPlate = new THREE.Mesh(new THREE.SphereGeometry(rig.cfg.torsoR * 1.04, 18, 14), matSilverArmor);
  chestPlate.scale.set(1.12, 0.84, 0.85);
  chestPlate.position.set(0, rig.cfg.chestY + 0.01, rig.cfg.torsoR * 0.26);
  rig.pelvisGroup.add(chestPlate);

  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), matSilverArmor);
    pauldron.scale.set(1.15, 0.72, 1.05);
    pauldron.position.set(side * (rig.cfg.armX + 0.02), rig.cfg.armPivotY + 0.04, 0);
    rig.pelvisGroup.add(pauldron);

    const seamGlow = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), matCyanCore);
    seamGlow.position.set(side * 0.095, rig.cfg.chestY + 0.1, rig.cfg.torsoR * 0.86);
    rig.pelvisGroup.add(seamGlow);
  }

  // 棕色腰布（環繞腰胯）＋ 前側金邊灰銀護襠甲片
  const loincloth = new THREE.Mesh(
    new THREE.CylinderGeometry(rig.cfg.hipR * 1.12, rig.cfg.hipR * 1.26, 0.34, 22, 1, true),
    matLoincloth
  );
  loincloth.position.set(0, rig.cfg.waistY - 0.12, 0);
  rig.pelvisGroup.add(loincloth);

  const frontFlap = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 8, 12), matSilverArmor);
  frontFlap.scale.set(1.08, 1.0, 0.34);
  frontFlap.position.set(0, rig.cfg.waistY - 0.15, rig.cfg.hipR * 1.08);
  rig.pelvisGroup.add(frontFlap);

  for (const side of [-1, 1]) {
    const flapGold = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.2, 6, 8), matGoldMask);
    flapGold.position.set(side * 0.088, rig.cfg.waistY - 0.13, rig.cfg.hipR * 1.1);
    flapGold.rotation.z = side * 0.14;
    rig.pelvisGroup.add(flapGold);
  }

  // 右前臂爪形外星武器（三道彎曲金屬爪刃＋中央發光藍電漿核心）
  const clawWeapon = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.38, 8, 12), matDarkBio);
  housing.rotation.x = Math.PI / 2;
  housing.position.set(0, 0.02, 0.2);
  clawWeapon.add(housing);

  const goldGuard = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 8, 16), matGoldMask);
  goldGuard.position.set(0, 0.02, 0.32);
  clawWeapon.add(goldGuard);

  // 三道弧形爪刃
  const prongAngles = [-0.55, 0, 0.55];
  prongAngles.forEach((ang, idx) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.sin(ang) * 0.04, idx === 1 ? 0.065 : -0.01, 0.32),
      new THREE.Vector3(Math.sin(ang) * 0.075, idx === 1 ? 0.09 : -0.025, 0.48),
      new THREE.Vector3(Math.sin(ang) * 0.022, idx === 1 ? 0.035 : 0.005, 0.64)
    ]);
    const prong = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.013, 8, false),
      idx === 1 ? matGoldMask : matSilverArmor
    );
    clawWeapon.add(prong);
  });

  const clawCore = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), matCyanCore);
  clawCore.position.set(0, 0.025, 0.48);
  clawWeapon.add(clawCore);
  rig.attachToRightHand(clawWeapon, 0.04);

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('奇塔瑞步兵', '#52e4ff');
    nameplate.position.set(0, rig.totalHeight + 0.36, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, nameplate, clawWeapon, name: '奇塔瑞步兵' };
}

/**
 * 9. 奇塔瑞懸浮飛艇（Chitauri Chariot）：流線圓潤青銅金生物機械飛行艇＋動態雙尾推進焰
 *    可掛載奇塔瑞步兵騎士（withRider = true），亦可供玩家洛基站立騎乘。
 */
export function createChitauriChariotMesh(scale = 1.0, { withRider = false } = {}) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const matBronze = new THREE.MeshStandardMaterial({ color: 0xc2984e, metalness: 0.82, roughness: 0.24 });
  const matSilver = new THREE.MeshStandardMaterial({ color: 0x7c848e, metalness: 0.74, roughness: 0.28 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x262a33, metalness: 0.68, roughness: 0.32 });
  const matEnergy = new THREE.MeshStandardMaterial({
    color: 0x8ef6ff,
    emissive: 0x26baff,
    emissiveIntensity: 2.0,
    roughness: 0.1
  });
  const matFlameOuter = new THREE.MeshBasicMaterial({
    color: 0x3ad2ff,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });
  const matFlameCore = new THREE.MeshBasicMaterial({
    color: 0xe6fbff,
    transparent: true,
    opacity: 0.92,
    depthWrite: false
  });

  // 中央流線主船體與站立甲板
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 2.5, 12, 22), matDark);
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.28, 1.0, 0.42);
  hull.castShadow = true;
  g.add(hull);

  const deckPad = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.64, 0.1, 20), matSilver);
  deckPad.scale.set(1.05, 1, 1.75);
  deckPad.position.set(0, 0.2, -0.1);
  g.add(deckPad);

  // 前緣雙層彎月青銅金護盾＋前操控扶欄
  const prow = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.145, 12, 28, Math.PI), matBronze);
  prow.rotation.x = Math.PI / 2;
  prow.position.set(0, 0.28, 1.18);
  prow.castShadow = true;
  g.add(prow);

  const prowCrest = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.08, 10, 24, Math.PI), matSilver);
  prowCrest.rotation.x = Math.PI / 2 - 0.35;
  prowCrest.position.set(0, 0.54, 1.12);
  g.add(prowCrest);

  // 兩側流線翼鰭與雙尾推進噴口
  const thrusters = [];
  for (const side of [-1, 1]) {
    const wingCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.45, 0.04, 0.95),
      new THREE.Vector3(side * 1.28, 0.18, 0.1),
      new THREE.Vector3(side * 1.72, 0.06, -0.88),
      new THREE.Vector3(side * 1.12, -0.05, -1.55)
    ]);
    const wing = new THREE.Mesh(new THREE.TubeGeometry(wingCurve, 20, 0.13, 12, false), matBronze);
    wing.scale.set(1, 0.48, 1);
    wing.castShadow = true;
    g.add(wing);

    // 推進器金屬噴嘴
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 14), matSilver);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(side * 0.58, 0.04, -1.52);
    g.add(nozzle);

    // 動態尾焰組（速度／加速時拉長發光！）
    const flameGroup = new THREE.Group();
    flameGroup.position.set(side * 0.58, 0.04, -1.72);
    const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.35, 14), matFlameOuter);
    outerCone.rotation.x = -Math.PI / 2;
    outerCone.position.z = -0.68;
    flameGroup.add(outerCone);

    const coreCone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.92, 12), matFlameCore);
    coreCone.rotation.x = -Math.PI / 2;
    coreCone.position.z = -0.46;
    flameGroup.add(coreCone);

    g.add(flameGroup);
    thrusters.push(flameGroup);
  }

  // 底部反重力藍光環
  const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.06, 10, 28), matEnergy);
  hoverRing.rotation.x = Math.PI / 2;
  hoverRing.position.y = -0.22;
  g.add(hoverRing);

  g.userData.thrusters = thrusters;
  g.userData.hoverRing = hoverRing;

  // 若為友軍盤旋飛艇，站上一名奇塔瑞步兵騎士！
  if (withRider) {
    const rider = createChitauriWarriorCharacter({ showNameplate: false, scale: 0.96 });
    rider.root.position.set(0, 0.24, -0.15);
    rider.root.rotation.y = 0; // 面向飛艇前方 (+Z)
    g.add(rider.root);
    g.userData.rider = rider;
  }

  return g;
}

/**
 * 9B. 奇塔瑞利維坦巨獸（Leviathan，參照 refs/ny-leviathan.jpg）：
 *     巨大生物機械鯨魚艦（長 ~30m），具層疊青銅灰銀重裝外殼、鰭狀側翼、巨齒巨口、發光藍眼、
 *     動態擺動長尾、可站立的背部裝甲甲板，以及 4 處可供權杖射擊冒火花過載的「裝甲節點」！
 */
export function createLeviathanMesh(scale = 1.0) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const matArmorBronze = new THREE.MeshStandardMaterial({
    color: 0x6f624c,
    metalness: 0.72,
    roughness: 0.34
  });
  const matArmorSteel = new THREE.MeshStandardMaterial({
    color: 0x454a54,
    metalness: 0.76,
    roughness: 0.32
  });
  const matFleshDark = new THREE.MeshStandardMaterial({
    color: 0x262830,
    metalness: 0.34,
    roughness: 0.62
  });
  const matTeeth = new THREE.MeshStandardMaterial({
    color: 0xb8b4a6,
    metalness: 0.45,
    roughness: 0.36
  });
  const matEyeGlow = new THREE.MeshStandardMaterial({
    color: 0x8ef6ff,
    emissive: 0x22c8ff,
    emissiveIntensity: 2.4,
    roughness: 0.1
  });
  const matThroatGlow = new THREE.MeshStandardMaterial({
    color: 0x62d8ff,
    emissive: 0x1e88ff,
    emissiveIntensity: 1.5,
    roughness: 0.2
  });

  // 1. 巨型生物機械鯨魚主軀體（沿 +Z 朝前，中心位於 0）
  const mainBody = new THREE.Mesh(new THREE.CapsuleGeometry(3.15, 14.5, 16, 28), matFleshDark);
  mainBody.rotation.x = Math.PI / 2;
  mainBody.scale.set(1.18, 1.0, 0.86);
  mainBody.position.set(0, 0, 1.0);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  root.add(mainBody);

  // 2. 寬闊弧形裝甲頭冠（refs/ny-leviathan.jpg 標誌性寬扁弧形重甲頭罩）
  const headHood = new THREE.Mesh(
    new THREE.SphereGeometry(4.8, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
    matArmorBronze
  );
  headHood.scale.set(1.18, 0.56, 1.38);
  headHood.position.set(0, 1.15, 8.2);
  headHood.castShadow = true;
  root.add(headHood);

  // 頭罩前緣厚重金屬眉骨弧環
  const browRim = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.52, 12, 32, Math.PI), matArmorSteel);
  browRim.rotation.x = Math.PI / 2 + 0.12;
  browRim.position.set(0, 1.1, 8.8);
  root.add(browRim);

  // 3. 巨口與下顎（圓弧齒列＋發光藍喉核心）
  const snoutUpper = new THREE.Mesh(new THREE.CapsuleGeometry(2.35, 3.6, 12, 20), matArmorSteel);
  snoutUpper.rotation.x = Math.PI / 2;
  snoutUpper.scale.set(1.08, 1.0, 0.72);
  snoutUpper.position.set(0, 0.35, 10.6);
  root.add(snoutUpper);

  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -1.25, 8.6);
  const lowerJaw = new THREE.Mesh(new THREE.CapsuleGeometry(1.95, 3.8, 12, 18), matArmorSteel);
  lowerJaw.rotation.x = Math.PI / 2;
  lowerJaw.scale.set(1.02, 1.0, 0.62);
  lowerJaw.position.set(0, -0.35, 2.2);
  jawGroup.add(lowerJaw);

  // 密集金屬尖牙
  for (let i = -5; i <= 5; i++) {
    const tAng = (i / 5) * 1.15;
    const tx = Math.sin(tAng) * 1.85;
    const tz = 2.6 + Math.cos(tAng) * 2.1;
    const toothUp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 8), matTeeth);
    toothUp.rotation.x = Math.PI;
    toothUp.position.set(tx, -0.45, 9.6 + Math.cos(tAng) * 2.3);
    root.add(toothUp);

    const toothLow = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.66, 8), matTeeth);
    toothLow.position.set(tx * 0.92, 0.25, tz);
    jawGroup.add(toothLow);
  }
  root.add(jawGroup);

  const throatCore = new THREE.Mesh(new THREE.SphereGeometry(1.65, 18, 14), matThroatGlow);
  throatCore.position.set(0, -0.55, 10.2);
  root.add(throatCore);

  // 兩對發光藍眼（嵌於裝甲眉骨兩側下緣）
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.42 - k * 0.1, 14, 12), matEyeGlow);
      eye.scale.set(0.85, 0.65, 1.35);
      eye.position.set(side * (2.65 + k * 0.75), 0.72 + k * 0.18, 11.1 - k * 1.35);
      root.add(eye);
    }
  }

  // 4. 層疊裝甲外殼（7 塊大型弧面青銅鋼背甲，構成可供洛基站立行走的寬闊背部平台！）
  for (let i = 0; i < 7; i++) {
    const pz = 7.2 - i * 2.75;
    const wScale = 1.18 - Math.abs(i - 2.2) * 0.08;
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4 * wScale, 3.8 * wScale, 2.55, 22, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
      i % 2 === 0 ? matArmorBronze : matArmorSteel
    );
    plate.rotation.x = Math.PI / 2;
    plate.rotation.z = Math.PI;
    plate.scale.set(1.06, 1.0, 0.56);
    plate.position.set(0, 1.48, pz);
    plate.castShadow = true;
    plate.receiveShadow = true;
    root.add(plate);

    // 側腹機械肋鰭
    for (const side of [-1, 1]) {
      const rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 2.2, 6, 10), matArmorSteel);
      rib.position.set(side * (3.55 * wScale), -0.45, pz);
      rib.rotation.z = side * 0.48;
      rib.rotation.x = 0.22;
      root.add(rib);
    }
  }

  // 背部防滑中脊走道視覺飾條（清楚提示可飛上去站立！）
  const dorsalDeck = new THREE.Mesh(
    new THREE.CapsuleGeometry(2.1, 13.8, 10, 20),
    matArmorSteel
  );
  dorsalDeck.rotation.x = Math.PI / 2;
  dorsalDeck.scale.set(1.22, 1.0, 0.24);
  dorsalDeck.position.set(0, 2.72, 0.2);
  dorsalDeck.receiveShadow = true;
  root.add(dorsalDeck);

  // 5. 兩對大型鰭狀側翼（refs/ny-leviathan.jpg 後掠機械翼鰭，飛行時柔和律動）
  const wings = [];
  const wingSpecs = [
    { z: 4.5, len: 9.8, sweep: 5.5, y: -0.2 },
    { z: -2.2, len: 7.4, sweep: 4.6, y: -0.5 }
  ];
  wingSpecs.forEach((ws, wi) => {
    for (const side of [-1, 1]) {
      const wingGroup = new THREE.Group();
      wingGroup.position.set(side * 3.3, ws.y, ws.z);

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * ws.len * 0.48, 0.35, -ws.sweep * 0.38),
        new THREE.Vector3(side * ws.len, -0.35, -ws.sweep)
      ]);
      const mainSpar = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.52 - wi * 0.1, 12, false), matArmorBronze);
      mainSpar.scale.set(1, 0.45, 1.35);
      wingGroup.add(mainSpar);

      const finBlade = new THREE.Mesh(new THREE.ConeGeometry(1.15 - wi * 0.2, ws.len * 0.92, 10), matArmorSteel);
      finBlade.scale.set(1.0, 1.0, 0.25);
      finBlade.rotation.z = side * -Math.PI * 0.46;
      finBlade.rotation.y = side * 0.42;
      finBlade.position.set(side * ws.len * 0.48, -0.1, -ws.sweep * 0.45);
      wingGroup.add(finBlade);

      root.add(wingGroup);
      wings.push({ group: wingGroup, side, idx: wi });
    }
  });

  // 6. 動態擺動分段長尾（5 節漸細裝甲尾椎＋尾鰭）
  const tailSegments = [];
  let prevTail = root;
  for (let i = 0; i < 5; i++) {
    const segGroup = new THREE.Group();
    segGroup.position.set(0, i === 0 ? 0.1 : 0, i === 0 ? -9.5 : -2.6);
    const r = 2.4 - i * 0.38;
    const segMesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, 2.1, 8, 16), i % 2 === 0 ? matArmorBronze : matArmorSteel);
    segMesh.rotation.x = Math.PI / 2;
    segMesh.scale.set(1.05, 1, 0.78);
    segMesh.position.z = -1.2;
    segGroup.add(segMesh);

    if (i === 4) {
      for (const side of [-1, 1]) {
        const fluke = new THREE.Mesh(new THREE.ConeGeometry(1.3, 4.6, 10), matArmorBronze);
        fluke.scale.set(1, 1, 0.24);
        fluke.rotation.z = side * -1.25;
        fluke.rotation.y = side * 0.35;
        fluke.position.set(side * 1.9, 0, -2.6);
        segGroup.add(fluke);
      }
    }
    prevTail.add(segGroup);
    tailSegments.push(segGroup);
    prevTail = segGroup;
  }

  // 7. 背部 4 個可互動發光「裝甲節點」（站上背部或空戰時用權杖射擊會爆出熾烈火花！）
  const armorNodes = [];
  const nodePositions = [
    new THREE.Vector3(0, 3.35, 5.4),
    new THREE.Vector3(-1.35, 3.25, 1.6),
    new THREE.Vector3(1.35, 3.25, -2.0),
    new THREE.Vector3(0, 3.18, -5.8)
  ];
  nodePositions.forEach((np, idx) => {
    const nodeGroup = new THREE.Group();
    nodeGroup.position.copy(np);

    const socket = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.16, 10, 22), matArmorSteel);
    socket.rotation.x = Math.PI / 2;
    nodeGroup.add(socket);

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x76f2ff,
      emissive: 0x26c6ff,
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.3
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 14), coreMat);
    core.scale.set(1, 0.72, 1);
    core.position.y = 0.18;
    nodeGroup.add(core);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffa838,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.98, 24), ringMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.08;
    nodeGroup.add(halo);

    root.add(nodeGroup);
    armorNodes.push({
      id: idx,
      group: nodeGroup,
      localPos: np.clone(),
      coreMat,
      ringMat,
      halo,
      hp: 45,
      maxHp: 45,
      overloaded: false,
      flashTimer: 0
    });
  });

  root.userData.jawGroup = jawGroup;
  root.userData.wings = wings;
  root.userData.tailSegments = tailSegments;
  root.userData.armorNodes = armorNodes;
  root.userData.deckHeight = 3.22; // 玩家站立背部甲板的本地高度
  root.userData.deckHalfWidth = 2.95;
  root.userData.deckMinZ = -8.4;
  root.userData.deckMaxZ = 8.4;

  return root;
}

/**
 * 10. TVA 獵人（TVA Hunter / Minuteman）：深炭戰術甲、發光橘徽、面罩頭盔、發光橘色時間棍
 */
export function createTvaHunterCharacter(label = 'TVA 獵人') {
  const rig = buildHumanoid({
    scale: 1.0,
    proportion: 'adult',
    bodyWidthScale: 1.04,
    skinColor: 0x322c28,
    tunicColor: 0x262220,
    trimColor: 0xff8c28,
    pantsColor: 0x1e1c1a,
    bootColor: 0x161412,
    gloveColor: 0x1a1816,
    expression: 'stoic',
    isShortTunic: true,
    armorMetalness: 0.48,
    armorRoughness: 0.36,
    hideEyes: true
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matArmor = new THREE.MeshStandardMaterial({ color: 0x2c2724, metalness: 0.55, roughness: 0.32 });
  const matOrange = new THREE.MeshStandardMaterial({
    color: 0xffa838,
    emissive: 0xff6a00,
    emissiveIntensity: 1.65,
    roughness: 0.18
  });

  // 全罩圓潤 TVA 戰術頭盔與橘光護目鏡
  const helm = new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 22, 18), matArmor);
  helm.scale.set(0.96, 1.08, 1.02);
  helm.position.set(0, hcY, 0);
  rig.headGroup.add(helm);

  const visor = new THREE.Mesh(new THREE.TorusGeometry(R * 0.96, R * 0.14, 10, 24, Math.PI * 0.65), matOrange);
  visor.rotation.x = Math.PI / 2;
  visor.rotation.z = -Math.PI * 0.825;
  visor.position.set(0, hcY + R * 0.08, R * 0.12);
  rig.headGroup.add(visor);

  // 胸口發光 TVA 橘色徽記
  const chestBadge = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.09, 6, 10), matOrange);
  chestBadge.rotation.z = Math.PI / 2;
  chestBadge.position.set(0, rig.cfg.chestY + 0.02, rig.cfg.torsoR * 0.86);
  rig.pelvisGroup.add(chestBadge);

  // 右手發光橘色「時間棍」（Time Stick）
  const stick = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.72, 12), matArmor);
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, 0, 0.3);
  stick.add(handle);
  const tipGlow = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.28, 8, 12), matOrange);
  tipGlow.rotation.x = Math.PI / 2;
  tipGlow.position.set(0, 0, 0.72);
  stick.add(tipGlow);
  rig.attachToRightHand(stick, 0.04);

  const nameplate = createNameplate(label, '#ff9832');
  nameplate.position.set(0, rig.totalHeight + 0.38, 0);
  rig.root.add(nameplate);

  return { ...rig, stick, nameplate, name: label };
}

/**
 * 11. 橘色時間門（TVA Timedoor）：經典圓角發光橘色矩形傳送門＋流動琥珀能量 Shader
 */
export function createTvaTimedoorMesh() {
  const group = new THREE.Group();

  const w = 2.6;
  const h = 3.8;
  const r = 0.22;

  // 圓角矩形門框（由平滑膠囊邊框拼接）
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xffb84d,
    emissive: 0xff6e08,
    emissiveIntensity: 2.0,
    roughness: 0.16,
    metalness: 0.3
  });

  const leftBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, h - r * 2, 8, 12), frameMat);
  leftBar.position.set(-w * 0.5, h * 0.5, 0);
  group.add(leftBar);

  const rightBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, h - r * 2, 8, 12), frameMat);
  rightBar.position.set(w * 0.5, h * 0.5, 0);
  group.add(rightBar);

  const topBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, w - r * 2, 8, 12), frameMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(0, h, 0);
  group.add(topBar);

  const botBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, w - r * 2, 8, 12), frameMat);
  botBar.rotation.z = Math.PI / 2;
  botBar.position.set(0, 0.06, 0);
  group.add(botBar);

  // 流動琥珀時間能量門面 Shader
  const doorMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float wave = sin(vUv.y * 18.0 - uTime * 5.2 + sin(vUv.x * 8.0) * 1.4) * 0.5 + 0.5;
        float edge = max(abs(p.x), abs(p.y));
        float rim = smoothstep(0.62, 1.0, edge);
        vec3 core = mix(vec3(1.0, 0.42, 0.04), vec3(1.0, 0.78, 0.24), wave);
        vec3 col = mix(core, vec3(1.0, 0.94, 0.65), rim * 0.85);
        float alpha = 0.72 + rim * 0.26;
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const doorPlane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), doorMat);
  doorPlane.position.set(0, h * 0.5, 0);
  group.add(doorPlane);

  const doorLight = new THREE.PointLight(0xff8418, 9.5, 18, 1.4);
  doorLight.position.set(0, 2.0, 1.4);
  group.add(doorLight);

  return {
    group,
    update: (t) => {
      doorMat.uniforms.uTime.value = t;
      doorLight.intensity = 8.5 + Math.sin(t * 7.5) * 1.4;
    }
  };
}
