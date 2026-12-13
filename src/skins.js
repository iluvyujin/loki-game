import * as THREE from 'three';
import {
  animateHumanoidWalk,
  buildDaggerMesh,
  buildHumanoid,
  buildMindScepterMesh,
  createAdultLokiCharacter
} from './characters.js';
import {
  buildPruneStickMesh,
  buildTemPadMesh,
  createAlligatorLokiCharacter,
  createBoastfulLokiCharacter,
  createClassicLokiCharacter,
  createKidLokiCharacter,
  createPresidentLokiCharacter,
  createSylvieCharacter,
  createTvaLokiCharacter
} from './chapter4Characters.js';

/**
 * =========================================================================
 * 時間之神洛基（God of Time Loki）：正常高瘦 1:7 成人比例，圓潤平滑著色
 * 造型：深綠垂墜長袍＋寬大飄逸綠披風＋鎏金雙彎角頭盔＋雙手翡翠時間神光
 * 支援：走動、時間分支握持舉臂姿勢、王座端坐姿勢、隱形、剪除棒／TemPad 兼容
 * =========================================================================
 */
export function createGodOfTimeLokiCharacter({ showAura = true } = {}) {
  const rig = buildHumanoid({
    scale: 1.04,
    proportion: 'adult',
    bodyWidthScale: 0.96,
    skinColor: 0xf7e1cf,
    tunicColor: 0x0d3f2c, // 深邃翡翠綠長袍
    trimColor: 0xdcb149,  // 古典鎏金滾邊
    pantsColor: 0x09291d,
    bootColor: 0x16221c,
    capeColor: 0x0b3626,  // 飄逸深綠長披風
    eyeColor: 0x3ef5a8,
    browColor: 0x12161e,
    expression: 'noble',
    isShortTunic: false,
    armorMetalness: 0.24,
    armorRoughness: 0.44
  });

  const { headGroup, pelvisGroup, cfg } = rig;
  const R = cfg.headRadius;
  const hcY = cfg.headCenterY;
  const torsoY = cfg.torsoY;
  const torsoR = cfg.torsoR;
  const pelvisY = cfg.pelvisY;
  const chestGroup = pelvisGroup;

  const matRobeDeep = new THREE.MeshStandardMaterial({
    color: 0x0b3827,
    roughness: 0.52,
    metalness: 0.12,
    side: THREE.DoubleSide
  });
  const matRobeInner = new THREE.MeshStandardMaterial({
    color: 0x134e38,
    roughness: 0.46,
    metalness: 0.16
  });
  const matGold = new THREE.MeshStandardMaterial({
    color: 0xf2c652,
    metalness: 0.88,
    roughness: 0.18,
    emissive: 0x6b4b08,
    emissiveIntensity: 0.22
  });
  const matHair = new THREE.MeshStandardMaterial({ color: 0x11151e, roughness: 0.32, metalness: 0.18 });
  const matEmeraldGlow = new THREE.MeshStandardMaterial({
    color: 0x7effc8,
    emissive: 0x26e896,
    emissiveIntensity: 1.5,
    transparent: true,
    opacity: 0.82,
    roughness: 0.12
  });

  // ===== 垂墜長袍下擺（從腰部覆蓋至腳踝的圓潤分層布褶，絕非生硬方塊） =====
  const robeSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoR * 0.94, torsoR * 1.42, 0.88, 24, 1, true),
    matRobeDeep
  );
  robeSkirt.position.set(0, pelvisY - 0.42, 0);
  robeSkirt.castShadow = true;
  rig.pelvisGroup.add(robeSkirt);

  // 長袍前擺交叉金邊飾帶（從左肩斜披至右腰，展現故事之神的厚重神性披掛）
  const sashPts = [
    new THREE.Vector3(-torsoR * 0.72, torsoY + 0.18, torsoR * 0.62),
    new THREE.Vector3(-torsoR * 0.15, torsoY - 0.02, torsoR * 0.84),
    new THREE.Vector3(torsoR * 0.56, pelvisY + 0.06, torsoR * 0.68),
    new THREE.Vector3(torsoR * 0.74, pelvisY - 0.48, torsoR * 0.48)
  ];
  const sashCurve = new THREE.CatmullRomCurve3(sashPts);
  const robeSash = new THREE.Mesh(new THREE.TubeGeometry(sashCurve, 24, 0.048, 10, false), matRobeInner);
  chestGroup.add(robeSash);

  const sashTrim = new THREE.Mesh(new THREE.TubeGeometry(sashCurve, 24, 0.018, 8, false), matGold);
  sashTrim.position.z = 0.028;
  chestGroup.add(sashTrim);

  // 寬大垂墜高領與肩部金扣
  const cowl = new THREE.Mesh(new THREE.TorusGeometry(torsoR * 0.68, 0.055, 12, 24), matRobeInner);
  cowl.rotation.x = Math.PI / 2 - 0.24;
  cowl.position.set(0, torsoY + 0.24, -0.02);
  chestGroup.add(cowl);

  for (const side of [-1, 1]) {
    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), matGold);
    clasp.scale.set(1.1, 0.85, 0.65);
    clasp.position.set(side * torsoR * 0.78, torsoY + 0.18, torsoR * 0.46);
    chestGroup.add(clasp);
  }

  // 加長版飄逸深綠神袍披風（覆蓋原有短披風，呈現時間之神長披風氣勢）
  if (rig.cape) {
    rig.cape.visible = false;
  }
  const godCapePivot = new THREE.Group();
  godCapePivot.position.set(0, torsoY + 0.22, -torsoR * 0.68);
  chestGroup.add(godCapePivot);

  const capeGeo = new THREE.PlaneGeometry(0.86, 1.48, 10, 14);
  const posAttr = capeGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const frac = Math.max(0, Math.min(1, (0.74 - y) / 1.48)); // 0(肩) -> 1(擺)
    const widthMul = 0.64 + frac * 0.72;
    const waveZ = -Math.pow(frac, 1.4) * 0.24 + Math.cos(x * 5.2) * 0.03 * frac;
    posAttr.setXYZ(i, x * widthMul, y - 0.74, waveZ);
  }
  capeGeo.computeVertexNormals();
  const godCapeMesh = new THREE.Mesh(capeGeo, matRobeDeep);
  godCapeMesh.castShadow = true;
  godCapePivot.add(godCapeMesh);

  // 披風底部鎏金細邊
  const capeHem = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.016, 8, 20, Math.PI), matGold);
  capeHem.rotation.x = Math.PI / 2;
  capeHem.position.set(0, -1.44, -0.22);
  godCapePivot.add(capeHem);

  // ===== 烏黑後梳長髮 =====
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.06, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.6),
    matHair
  );
  hairCap.scale.set(0.95, 1.07, 1.0);
  hairCap.position.set(0, hcY + R * 0.06, -R * 0.05);
  hairCap.rotation.x = -0.14;
  headGroup.add(hairCap);

  for (let i = -2; i <= 2; i++) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(R * (0.18 - Math.abs(i) * 0.02), R * 1.46, 8, 12), matHair);
    strand.position.set(i * R * 0.24, hcY - R * 0.48, -R * (0.78 - Math.abs(i) * 0.05));
    strand.rotation.x = 0.16;
    strand.rotation.z = i * -0.06;
    headGroup.add(strand);
  }

  // ===== 標誌性時間之神「鎏金雙彎角王冠頭盔」 =====
  const crownGroup = new THREE.Group();
  headGroup.add(crownGroup);

  const browBand = new THREE.Mesh(
    new THREE.TorusGeometry(R * 1.02, R * 0.12, 12, 28, Math.PI * 1.25),
    matGold
  );
  browBand.rotation.x = Math.PI * 0.48;
  browBand.rotation.z = -Math.PI * 0.125;
  browBand.position.set(0, hcY + R * 0.38, R * 0.14);
  crownGroup.add(browBand);

  // 眉心 V 形冠飾
  const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(R * 0.18, 1), matGold);
  centerGem.scale.set(0.75, 1.45, 0.55);
  centerGem.position.set(0, hcY + R * 0.48, R * 1.02);
  crownGroup.add(centerGem);

  // 優雅上揚後彎雙金角（高貴修長、非笨重粗塊）
  for (const side of [-1, 1]) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * R * 0.56, hcY + R * 0.46, R * 0.78),
      new THREE.Vector3(side * R * 1.15, hcY + R * 1.28, R * 0.84),
      new THREE.Vector3(side * R * 1.38, hcY + R * 2.25, R * 0.32),
      new THREE.Vector3(side * R * 1.12, hcY + R * 2.95, -R * 0.42)
    ]);
    const hornGeo = new THREE.TubeGeometry(hornCurve, 28, R * 0.125, 12, false);
    // 沿曲線漸細角尖
    const hPos = hornGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const y = hPos.getY(i);
      const frac = Math.max(0, Math.min(1, (y - (hcY + R * 0.46)) / (R * 2.5)));
      const center = hornCurve.getPoint(frac);
      const taper = 1 - frac * 0.72;
      hPos.setXYZ(
        i,
        center.x + (hPos.getX(i) - center.x) * taper,
        center.y + (hPos.getY(i) - center.y) * taper,
        center.z + (hPos.getZ(i) - center.z) * taper
      );
    }
    hornGeo.computeVertexNormals();
    const hornMesh = new THREE.Mesh(hornGeo, matGold);
    hornMesh.castShadow = true;
    crownGroup.add(hornMesh);
  }

  // ===== 雙手翡翠神性時間光暈（終章握住分支與神性釋放時大放異彩！） =====
  const leftHandOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), matEmeraldGlow.clone());
  leftHandOrb.position.set(0, -0.34, 0.05);
  leftHandOrb.visible = showAura;
  rig.leftElbow.add(leftHandOrb);

  const rightHandOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), matEmeraldGlow.clone());
  rightHandOrb.position.set(0, -0.34, 0.05);
  rightHandOrb.visible = showAura;
  rig.rightElbow.add(rightHandOrb);

  // 周身微光神聖光環（僅時間輻射／神性爆發時顯現）
  const auraRingMat = new THREE.MeshBasicMaterial({
    color: 0x52ffae,
    transparent: true,
    opacity: showAura ? 0.34 : 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.72, 32), auraRingMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.05;
  rig.root.add(auraRing);

  // 武器掛點（供自由模式跨章節時相容匕首／剪除棒／TemPad）
  const leftDagger = buildDaggerMesh(matGold, 0.95);
  leftDagger.position.set(0, -0.32, 0.04);
  leftDagger.visible = false;
  rig.leftElbow.add(leftDagger);

  const rightDagger = buildDaggerMesh(matGold, 0.95);
  rightDagger.position.set(0, -0.32, 0.04);
  rightDagger.visible = false;
  rig.rightElbow.add(rightDagger);

  const pruneStick = buildPruneStickMesh(0.95);
  pruneStick.position.set(0, -0.32, 0.04);
  pruneStick.visible = false;
  rig.rightElbow.add(pruneStick);

  const tempadMesh = buildTemPadMesh();
  tempadMesh.position.set(0, -0.32, 0.08);
  tempadMesh.visible = false;
  rig.leftElbow.add(tempadMesh);

  const scepterGroup = buildMindScepterMesh(matGold);
  scepterGroup.position.set(0, -0.32, 0.06);
  scepterGroup.visible = false;
  rig.leftElbow.add(scepterGroup);

  // 隱形材質備份
  const origMats = new Map();
  rig.bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      const m = obj.material.clone();
      obj.material = m;
      origMats.set(m, {
        transparent: m.transparent,
        opacity: m.opacity,
        emissive: m.emissive ? m.emissive.clone() : null,
        emissiveIntensity: m.emissiveIntensity ?? 1
      });
    }
  });

  let isSitting = false;
  let branchHoldPose = false;
  let auraIntensity = showAura ? 0.55 : 0;
  let attackAnimTimer = 0;
  let attackComboStep = 0;

  const setInvisible = (inv) => {
    origMats.forEach((orig, m) => {
      if (inv) {
        m.transparent = true;
        m.opacity = 0.24;
        if (m.emissive) {
          m.emissive.setHex(0x36f5a4);
          m.emissiveIntensity = 0.55;
        }
      } else {
        m.transparent = orig.transparent;
        m.opacity = orig.opacity;
        if (m.emissive && orig.emissive) {
          m.emissive.copy(orig.emissive);
          m.emissiveIntensity = orig.emissiveIntensity;
        }
      }
      m.needsUpdate = true;
    });
  };

  const setSitting = (sit) => {
    isSitting = sit;
    if (sit) {
      rig.pelvisGroup.position.y = -0.34;
      rig.leftLeg.rotation.x = -1.42;
      rig.rightLeg.rotation.x = -1.42;
      rig.leftKnee.rotation.x = 1.42;
      rig.rightKnee.rotation.x = 1.42;
      // 雙手自然垂放握緊王座扶手／時間枝條
      rig.leftArm.rotation.set(-0.62, 0, 0.14);
      rig.rightArm.rotation.set(-0.62, 0, -0.14);
      rig.leftElbow.rotation.x = -0.58;
      rig.rightElbow.rotation.x = -0.58;
    } else {
      rig.pelvisGroup.position.y = 0;
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftKnee.rotation.x = 0;
      rig.rightKnee.rotation.x = 0;
      rig.leftArm.rotation.set(0, 0, 0);
      rig.rightArm.rotation.set(0, 0, 0);
      rig.leftElbow.rotation.x = 0;
      rig.rightElbow.rotation.x = 0;
    }
  };

  const setGodAura = (level) => {
    auraIntensity = Math.max(0, Math.min(2, level));
    leftHandOrb.visible = auraIntensity > 0.05;
    rightHandOrb.visible = auraIntensity > 0.05;
    leftHandOrb.material.opacity = Math.min(0.95, 0.3 + auraIntensity * 0.45);
    rightHandOrb.material.opacity = Math.min(0.95, 0.3 + auraIntensity * 0.45);
    leftHandOrb.scale.setScalar(0.75 + auraIntensity * 0.55);
    rightHandOrb.scale.setScalar(0.75 + auraIntensity * 0.55);
    auraRingMat.opacity = Math.min(0.65, auraIntensity * 0.32);
  };

  const setBranchHoldPose = (active) => {
    branchHoldPose = active;
  };

  const playAttackAnim = (step = 0) => {
    attackAnimTimer = 0.28;
    attackComboStep = step % 3;
  };

  const getHandWorldPositions = () => {
    const lp = new THREE.Vector3();
    const rp = new THREE.Vector3();
    leftHandOrb.getWorldPosition(lp);
    rightHandOrb.getWorldPosition(rp);
    return { left: lp, right: rp };
  };

  const updateAnimation = (dt, speed, time) => {
    if (isSitting) {
      rig.headGroup.rotation.y = Math.sin(time * 0.45) * 0.05;
      godCapePivot.rotation.x = 0.12 + Math.sin(time * 1.4) * 0.03;
      const p = 1 + Math.sin(time * 3.8) * 0.14;
      leftHandOrb.scale.setScalar((0.8 + auraIntensity * 0.4) * p);
      rightHandOrb.scale.setScalar((0.8 + auraIntensity * 0.4) * p);
      return;
    }

    animateHumanoidWalk(rig, dt, speed, time);

    // 披風隨風／時間輻射流暢飄動
    const billow = 0.18 + Math.min(0.45, speed * 0.065) + Math.sin(time * 3.2) * 0.06;
    godCapePivot.rotation.x = billow;

    if (branchHoldPose) {
      // 雙手向前伸展握住時間分支並釋放翡翠神力！
      const pulse = Math.sin(time * 6.5) * 0.06;
      rig.leftArm.rotation.x = -1.35 + pulse;
      rig.rightArm.rotation.x = -1.35 - pulse;
      rig.leftArm.rotation.z = 0.24;
      rig.rightArm.rotation.z = -0.24;
      rig.leftElbow.rotation.x = -0.35;
      rig.rightElbow.rotation.x = -0.35;
    } else if (attackAnimTimer > 0) {
      attackAnimTimer = Math.max(0, attackAnimTimer - dt);
      const p = 1 - attackAnimTimer / 0.28;
      const slash = Math.sin(p * Math.PI);
      rig.rightArm.rotation.x = -1.6 * slash;
      rig.rightArm.rotation.z = (attackComboStep === 1 ? 0.55 : -0.55) * slash;
      rig.pelvisGroup.rotation.y = (attackComboStep === 2 ? p * Math.PI * 2 : -0.32 * slash);
    } else {
      rig.pelvisGroup.rotation.y *= Math.max(0, 1 - dt * 10);
    }

    if (auraIntensity > 0.05) {
      const pulse = 1 + Math.sin(time * 4.5) * 0.12;
      leftHandOrb.scale.setScalar((0.7 + auraIntensity * 0.45) * pulse);
      rightHandOrb.scale.setScalar((0.7 + auraIntensity * 0.45) * pulse);
      auraRing.rotation.z = time * 0.85;
    }
  };

  return {
    ...rig,
    cape: godCapePivot,
    crownGroup,
    leftDagger,
    rightDagger,
    daggerMesh: rightDagger,
    pruneStick,
    tempadMesh,
    scepterGroup,
    get isSitting() {
      return isSitting;
    },
    isDisguised: false,
    setDisguised: () => {},
    setOutfit: () => {},
    setSnakeForm: () => {},
    setFrostSkin: () => {},
    setScepterGlow: () => {},
    setScepterVisible: (v) => {
      scepterGroup.visible = v;
    },
    setPruneStickVisible: (v) => {
      pruneStick.visible = v;
    },
    setTemPadVisible: (v) => {
      tempadMesh.visible = v;
    },
    setInvisible,
    setSitting,
    setGodAura,
    setBranchHoldPose,
    getHandWorldPositions,
    playAttackAnim,
    playTemPadAnim: () => {},
    playMagicFizzleAnim: () => {},
    playScepterCastAnim: () => playAttackAnim(0),
    updateAnimation
  };
}

/**
 * =========================================================================
 * 女版洛基（Lady Loki，漫畫變形形態）：正常修長 1:7 成人比例，圓潤平滑著色
 * 造型：烏黑波浪長髮＋深綠鎏金束腰戰裙＋飄逸綠披風＋細緻雙彎金角冠飾
 * =========================================================================
 */
export function createLadyLokiCharacter() {
  const rig = buildHumanoid({
    scale: 0.99,
    proportion: 'adult',
    bodyWidthScale: 0.86,
    skinColor: 0xfae4d4,
    tunicColor: 0x0f4d34,
    trimColor: 0xe6be54,
    pantsColor: 0x102820,
    bootColor: 0x1a1e1c,
    capeColor: 0x114530,
    eyeColor: 0x35e898,
    browColor: 0x12151e,
    expression: 'confident',
    isShortTunic: false,
    armorMetalness: 0.32,
    armorRoughness: 0.36
  });

  const { headGroup, pelvisGroup, cfg } = rig;
  const R = cfg.headRadius;
  const hcY = cfg.headCenterY;
  const torsoY = cfg.torsoY;
  const torsoR = cfg.torsoR;
  const pelvisY = cfg.pelvisY;
  const chestGroup = pelvisGroup;
  const matHair = new THREE.MeshStandardMaterial({ color: 0x0f1219, roughness: 0.28, metalness: 0.22 });
  const matGold = new THREE.MeshStandardMaterial({
    color: 0xf0c554,
    metalness: 0.88,
    roughness: 0.18,
    emissive: 0x5c3e08,
    emissiveIntensity: 0.16
  });
  const matSkirt = new THREE.MeshStandardMaterial({
    color: 0x0d422d,
    roughness: 0.45,
    metalness: 0.16,
    side: THREE.DoubleSide
  });

  // 優雅長裙擺與金色腰鍊
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoR * 0.88, torsoR * 1.38, 0.72, 22, 1, true),
    matSkirt
  );
  skirt.position.set(0, pelvisY - 0.34, 0);
  skirt.castShadow = true;
  pelvisGroup.add(skirt);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(torsoR * 0.92, 0.032, 10, 24), matGold);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, pelvisY + 0.04, 0);
  pelvisGroup.add(belt);

  // 金色高領護肩
  const collar = new THREE.Mesh(new THREE.TorusGeometry(torsoR * 0.64, 0.038, 10, 24, Math.PI * 1.35), matGold);
  collar.rotation.x = Math.PI / 2 - 0.18;
  collar.rotation.z = Math.PI * 0.82;
  collar.position.set(0, torsoY + 0.22, -0.02);
  chestGroup.add(collar);

  // 烏黑波浪長髮
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.07, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
    matHair
  );
  hairCap.scale.set(0.98, 1.06, 1.02);
  hairCap.position.set(0, hcY + R * 0.05, -R * 0.04);
  headGroup.add(hairCap);

  for (let i = -3; i <= 3; i++) {
    const a = i * 0.38 + Math.PI;
    const len = R * (2.25 - Math.abs(i) * 0.18);
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.16, len, 8, 12), matHair);
    strand.position.set(
      Math.sin(a) * R * 0.88,
      hcY - len * 0.42 - R * 0.14,
      Math.cos(a) * R * 0.84
    );
    strand.rotation.x = 0.12;
    headGroup.add(strand);
  }

  // 精緻雙彎金角頭飾
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(R * 1.0, R * 0.09, 10, 26, Math.PI * 1.2),
    matGold
  );
  band.rotation.x = Math.PI * 0.48;
  band.rotation.z = -Math.PI * 0.1;
  band.position.set(0, hcY + R * 0.36, R * 0.12);
  headGroup.add(band);

  for (const side of [-1, 1]) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * R * 0.52, hcY + R * 0.44, R * 0.72),
      new THREE.Vector3(side * R * 1.05, hcY + R * 1.15, R * 0.65),
      new THREE.Vector3(side * R * 1.16, hcY + R * 1.98, R * 0.05),
      new THREE.Vector3(side * R * 0.92, hcY + R * 2.48, -R * 0.42)
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 22, R * 0.088, 10, false), matGold);
    horn.castShadow = true;
    headGroup.add(horn);
  }

  const leftDagger = buildDaggerMesh(matGold, 0.92);
  leftDagger.position.set(0, -0.32, 0.04);
  leftDagger.visible = false;
  rig.leftElbow.add(leftDagger);

  const rightDagger = buildDaggerMesh(matGold, 0.92);
  rightDagger.position.set(0, -0.32, 0.04);
  rightDagger.visible = false;
  rig.rightElbow.add(rightDagger);

  return {
    ...rig,
    leftDagger,
    rightDagger,
    daggerMesh: rightDagger
  };
}

/**
 * =========================================================================
 * 全部 9 套可切換洛基變體皮膚目錄（繁體中文）
 * =========================================================================
 */
export const SKIN_CATALOG = [
  {
    id: 'god_of_time',
    name: '時間之神長袍',
    subtitle: '深綠長袍・綠披風・金彎角頭盔',
    badge: '終章覺醒',
    color: '#2fe696',
    desc: '坐上時間盡頭王座、親手守護世界樹萬千分支的永恆之神造型。'
  },
  {
    id: 'adult_armor',
    name: '成人戰甲',
    subtitle: '阿斯嘉綠金戰甲・彎角金盔',
    badge: '經典造型',
    color: '#d9b24c',
    desc: '阿斯嘉二王子時期的綠金雕紋戰甲與雙匕首，威嚴又銳利。'
  },
  {
    id: 'tva_prisoner',
    name: 'TVA 囚服',
    subtitle: '米色夾克・背後 VARIANT 印字',
    badge: 'L1130',
    color: '#e59238',
    desc: '剛落入時間變異管理局時換上的復古粗布夾克與囚犯標誌。'
  },
  {
    id: 'lady_loki',
    name: '女版洛基（Lady Loki）',
    subtitle: '漫畫變形形態・長髮金角戰裙',
    badge: '漫畫形態',
    color: '#34e098',
    desc: '源自漫威漫畫諸神黃昏後重生的洛基本人女性變形形態，高雅狡黠且充滿神威。'
  },
  {
    id: 'sylvie',
    name: 'Sylvie（希爾維）',
    subtitle: '金短髮・綠黑戰裝・單邊斷角',
    badge: '變體夥伴',
    color: '#3bd689',
    desc: '在末日夾縫中獨自長大、以附身與利劍斬斷命運的女性洛基變體。'
  },
  {
    id: 'classic',
    name: '老年洛基（Classic）',
    subtitle: '1962 黃綠緊身戰衣・大彎金角',
    badge: '傳奇導師',
    color: '#f2d044',
    desc: '以一己之力幻化整座阿斯嘉金宮牽制阿里奧斯的傳奇經典變體。'
  },
  {
    id: 'kid',
    name: '小孩洛基（Kid）',
    subtitle: '虛空之王・綠金小王子裝',
    badge: '虛空之王',
    color: '#46cf95',
    desc: '冷靜早熟的虛空統治者，能靈巧穿行於每個時代的縫隙。'
  },
  {
    id: 'alligator',
    name: '鱷魚洛基',
    subtitle: '真鱷魚戴小彎角金頭盔 🐊',
    badge: '人氣王',
    color: '#57c852',
    desc: '脾氣火爆、最愛咬人手臂卻始終最忠誠的鱷魚變體！（支援爬行與咬合動畫）'
  },
  {
    id: 'president',
    name: '總統洛基',
    subtitle: '深色西裝・綠背心・競選徽章',
    badge: '競選變體',
    color: '#348a5b',
    desc: '高喊「相信我，投我一票」的虛空軍閥，優雅西裝下藏著滿滿野心。'
  },
  {
    id: 'boastful',
    name: '吹牛洛基',
    subtitle: '高大壯碩・金綠戰甲・大戰錘',
    badge: '誇張戰錘',
    color: '#c99736',
    desc: '自稱擊敗過鋼鐵人與美國隊長、集齊無限寶石的自信戰錘變體。'
  }
];

const SKIN_STORAGE_KEY = 'loki_game_active_skin_v1';

/**
 * 將任意變體角色模型包裝成所有章節（第 1～7 章）100% 相容的統一洛基控制器介面
 */
function wrapSkinAsUniversalLoki(skinId, rawRig, { withScepter = false } = {}) {
  if (!rawRig) return createGodOfTimeLokiCharacter();
  // 隱藏玩家自身頭頂名牌（避免擋住第三人稱視角）
  if (rawRig.nameplate) {
    rawRig.nameplate.visible = false;
  }

  // 若已是完整主角介面（adult_armor / tva_prisoner / god_of_time），僅補齊缺少的方法
  const isAlligator = skinId === 'alligator';
  const origMats = new Map();
  if (!rawRig.setInvisible) {
    const rootObj = rawRig.bodyRoot || rawRig.bodyGroup || rawRig.root;
    rootObj.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const m = obj.material.clone();
        obj.material = m;
        origMats.set(m, {
          transparent: m.transparent,
          opacity: m.opacity,
          emissive: m.emissive ? m.emissive.clone() : null,
          emissiveIntensity: m.emissiveIntensity ?? 1
        });
      }
    });
  }

  // 掛載通用隱形／武器／動作
  const dummyDagger = new THREE.Group();
  dummyDagger.visible = false;
  const dummyStick = buildPruneStickMesh(0.85);
  dummyStick.visible = false;
  const dummyTemPad = buildTemPadMesh();
  dummyTemPad.visible = false;
  const dummyScepter = withScepter ? buildMindScepterMesh(new THREE.MeshStandardMaterial({ color: 0xf2c652, metalness: 0.82, roughness: 0.22 })) : new THREE.Group();
  dummyScepter.visible = withScepter;

  if (!rawRig.pruneStick && rawRig.rightElbow) {
    dummyStick.position.set(0, -0.3, 0.04);
    rawRig.rightElbow.add(dummyStick);
  }
  if (!rawRig.tempadMesh && rawRig.leftElbow) {
    dummyTemPad.position.set(0, -0.3, 0.08);
    rawRig.leftElbow.add(dummyTemPad);
  }
  if (!rawRig.scepterGroup && rawRig.leftElbow && withScepter) {
    dummyScepter.position.set(0, -0.32, 0.06);
    rawRig.leftElbow.add(dummyScepter);
  }

  let isSitting = false;
  let attackTimer = 0;
  let attackStep = 0;

  const setInvisible = rawRig.setInvisible || ((inv) => {
    origMats.forEach((orig, m) => {
      if (inv) {
        m.transparent = true;
        m.opacity = 0.25;
        if (m.emissive) {
          m.emissive.setHex(0x36f5a4);
          m.emissiveIntensity = 0.5;
        }
      } else {
        m.transparent = orig.transparent;
        m.opacity = orig.opacity;
        if (m.emissive && orig.emissive) {
          m.emissive.copy(orig.emissive);
          m.emissiveIntensity = orig.emissiveIntensity;
        }
      }
      m.needsUpdate = true;
    });
  });

  const setSitting = rawRig.setSitting || ((sit) => {
    isSitting = sit;
    if (isAlligator) return;
    if (rawRig.pelvisGroup && rawRig.leftLeg && rawRig.rightLeg) {
      if (sit) {
        rawRig.pelvisGroup.position.y = -0.34;
        rawRig.leftLeg.rotation.x = -1.4;
        rawRig.rightLeg.rotation.x = -1.4;
        if (rawRig.leftKnee) rawRig.leftKnee.rotation.x = 1.4;
        if (rawRig.rightKnee) rawRig.rightKnee.rotation.x = 1.4;
      } else {
        rawRig.pelvisGroup.position.y = 0;
        rawRig.leftLeg.rotation.x = 0;
        rawRig.rightLeg.rotation.x = 0;
        if (rawRig.leftKnee) rawRig.leftKnee.rotation.x = 0;
        if (rawRig.rightKnee) rawRig.rightKnee.rotation.x = 0;
      }
    }
  });

  const playAttackAnim = rawRig.playAttackAnim || ((step = 0) => {
    if (isAlligator && rawRig.triggerChomp) {
      rawRig.triggerChomp();
      return;
    }
    attackTimer = 0.28;
    attackStep = step % 3;
  });

  const baseUpdate = rawRig.updateAnimation;
  const updateAnimation = (dt, speed, arg3, arg4) => {
    // 兼容第一章簽名 updateAnimation(dt, speed, isSnake, time) 與第 2~7 章 updateAnimation(dt, speed, time)
    const time = typeof arg4 === 'number' ? arg4 : (typeof arg3 === 'number' ? arg3 : performance.now() * 0.001);
    const isSnakeArg = typeof arg3 === 'boolean' ? arg3 : false;

    if (baseUpdate) {
      if (skinId === 'tva_prisoner' || skinId === 'adult_armor' || skinId === 'god_of_time' || isAlligator) {
        baseUpdate(dt, speed, time);
      } else {
        baseUpdate(dt, speed, isSnakeArg ? time : time);
      }
    } else if (rawRig.pelvisGroup) {
      if (!isSitting) {
        animateHumanoidWalk(rawRig, dt, speed, time);
      }
    }

    if (attackTimer > 0 && rawRig.rightArm) {
      attackTimer = Math.max(0, attackTimer - dt);
      const p = 1 - attackTimer / 0.28;
      const swing = Math.sin(p * Math.PI);
      rawRig.rightArm.rotation.x = -1.55 * swing;
      rawRig.rightArm.rotation.z = (attackStep === 1 ? 0.55 : -0.55) * swing;
      if (rawRig.pelvisGroup) {
        rawRig.pelvisGroup.rotation.y = attackStep === 2 ? p * Math.PI * 2 : -0.3 * swing;
      }
    }
  };

  return {
    ...rawRig,
    skinId,
    daggerMesh: rawRig.daggerMesh || rawRig.rightDagger || dummyDagger,
    leftDagger: rawRig.leftDagger || dummyDagger,
    rightDagger: rawRig.rightDagger || dummyDagger,
    pruneStick: rawRig.pruneStick || dummyStick,
    tempadMesh: rawRig.tempadMesh || dummyTemPad,
    scepterGroup: rawRig.scepterGroup || dummyScepter,
    get isSitting() {
      return rawRig.isSitting ?? isSitting;
    },
    get isDisguised() {
      return rawRig.isDisguised ?? false;
    },
    setDisguised: rawRig.setDisguised || (() => {}),
    setSnakeForm: rawRig.setSnakeForm || (() => {}),
    setOutfit: rawRig.setOutfit || (() => {}),
    setFrostSkin: rawRig.setFrostSkin || (() => {}),
    setScepterGlow: rawRig.setScepterGlow || (() => {}),
    setScepterVisible: rawRig.setScepterVisible || ((v) => {
      dummyScepter.visible = v;
    }),
    setPruneStickVisible: rawRig.setPruneStickVisible || ((v) => {
      dummyStick.visible = v;
    }),
    setTemPadVisible: rawRig.setTemPadVisible || ((v) => {
      dummyTemPad.visible = v;
    }),
    setGodAura: rawRig.setGodAura || (() => {}),
    setBranchHoldPose: rawRig.setBranchHoldPose || (() => {}),
    getHandWorldPositions: rawRig.getHandWorldPositions || (() => {
      const p = new THREE.Vector3();
      rawRig.root.getWorldPosition(p);
      return {
        left: p.clone().add(new THREE.Vector3(-0.35, isAlligator ? 0.35 : 1.18, 0.25)),
        right: p.clone().add(new THREE.Vector3(0.35, isAlligator ? 0.35 : 1.18, 0.25))
      };
    }),
    setInvisible,
    setSitting,
    playAttackAnim,
    playTemPadAnim: rawRig.playTemPadAnim || (() => {}),
    playMagicFizzleAnim: rawRig.playMagicFizzleAnim || (() => {}),
    playScepterCastAnim: rawRig.playScepterCastAnim || (() => playAttackAnim(0)),
    updateAnimation
  };
}

/**
 * 依皮膚 ID 建立精細 3D 洛基模型
 */
export function createSkinCharacter(skinId, opts = {}) {
  let raw = null;
  switch (skinId) {
    case 'god_of_time':
      raw = createGodOfTimeLokiCharacter({ showAura: opts.showAura ?? true });
      break;
    case 'adult_armor':
      raw = createAdultLokiCharacter({
        isClone: false,
        withScepter: Boolean(opts.withScepter),
        customDisguiseRig: opts.customDisguiseRig || null
      });
      break;
    case 'tva_prisoner':
      raw = createTvaLokiCharacter({ initialOutfit: 'prisoner' });
      break;
    case 'lady_loki':
      raw = createLadyLokiCharacter();
      break;
    case 'sylvie':
      raw = createSylvieCharacter({ showNameplate: false });
      break;
    case 'classic':
      raw = createClassicLokiCharacter({ showNameplate: false });
      break;
    case 'kid':
      raw = createKidLokiCharacter({ showNameplate: false });
      break;
    case 'alligator':
      raw = createAlligatorLokiCharacter({ showNameplate: false });
      break;
    case 'president':
      raw = createPresidentLokiCharacter({ showNameplate: false });
      break;
    case 'boastful':
      raw = createBoastfulLokiCharacter({ showNameplate: false });
      break;
    default:
      raw = createGodOfTimeLokiCharacter({ showAura: opts.showAura ?? true });
      break;
  }
  return wrapSkinAsUniversalLoki(skinId, raw, opts);
}

/**
 * 全域變體皮膚狀態管理器（持久化至 localStorage，支援跨全章節即時套用！）
 */
export class SkinManager {
  constructor() {
    this.activeSkinId = null; // null 表示跟隨各章劇本預設；設為任一 skinId 則在全章節自由套用！
    this.freeRoamFromWorldTree = false;
    this.listeners = new Set();

    try {
      const saved = localStorage.getItem(SKIN_STORAGE_KEY);
      if (saved && SKIN_CATALOG.some((s) => s.id === saved)) {
        this.activeSkinId = saved;
      }
    } catch {
      // ignore storage errors
    }
  }

  getActiveSkin() {
    if (!this.activeSkinId) return null;
    return SKIN_CATALOG.find((s) => s.id === this.activeSkinId) || null;
  }

  getEffectiveSkinId(fallbackId = 'god_of_time') {
    return this.activeSkinId || fallbackId;
  }

  setSkin(skinId) {
    if (skinId !== null && !SKIN_CATALOG.some((s) => s.id === skinId)) return;
    this.activeSkinId = skinId;
    try {
      if (skinId) {
        localStorage.setItem(SKIN_STORAGE_KEY, skinId);
      } else {
        localStorage.removeItem(SKIN_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
    for (const fn of this.listeners) {
      fn(this.activeSkinId);
    }
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /**
   * 給各章節建立玩家模型時呼叫：若使用者已切換自訂變體皮膚，直接回傳該皮膚的通用模型！
   */
  createPlayerRig(defaultFactory, opts = {}) {
    if (this.activeSkinId) {
      return createSkinCharacter(this.activeSkinId, opts);
    }
    return defaultFactory();
  }
}
