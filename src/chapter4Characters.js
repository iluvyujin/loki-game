import * as THREE from 'three';
import {
  animateHumanoidWalk,
  buildDaggerMesh,
  buildHumanoid,
  createEnemyHealthBar,
  createNameplate
} from './characters.js';

/**
 * 輔助：建立圓潤發光 TVA 剪除棒（Prune Stick / Time Stick）
 */
export function buildPruneStickMesh(scale = 1.0) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const matShaft = new THREE.MeshStandardMaterial({ color: 0x2d2824, metalness: 0.65, roughness: 0.3 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xb88644, metalness: 0.72, roughness: 0.28 });
  const matTip = new THREE.MeshStandardMaterial({
    color: 0xffb84d,
    emissive: 0xff6a00,
    emissiveIntensity: 1.9,
    roughness: 0.14
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.86, 14), matShaft);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.set(0, 0, 0.34);
  shaft.castShadow = true;
  g.add(shaft);

  const grip = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 8, 16), matBrass);
  grip.position.set(0, 0, 0.04);
  g.add(grip);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.08, 14), matBrass);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0, 0.72);
  g.add(collar);

  const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.3, 10, 14), matTip);
  tip.rotation.x = Math.PI / 2;
  tip.position.set(0, 0, 0.92);
  g.add(tip);

  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xff9228,
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  });
  const aura = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.32, 8, 12), auraMat);
  aura.rotation.x = Math.PI / 2;
  aura.position.set(0, 0, 0.92);
  g.add(aura);

  g.userData.matTip = matTip;
  g.userData.auraMat = auraMat;
  return g;
}

/**
 * 輔助：建立圓潤復古 TVA TemPad 掌上時間儀
 */
export function buildTemPadMesh() {
  const g = new THREE.Group();
  const matCase = new THREE.MeshStandardMaterial({ color: 0x3b3026, metalness: 0.52, roughness: 0.34 });
  const matScreen = new THREE.MeshStandardMaterial({
    color: 0xffc668,
    emissive: 0xff7b14,
    emissiveIntensity: 1.5,
    roughness: 0.16
  });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.11, 8, 12), matCase);
  body.scale.set(1.3, 1, 0.42);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const screen = new THREE.Mesh(new THREE.CircleGeometry(0.042, 18), matScreen);
  screen.rotation.x = -Math.PI / 2;
  screen.position.set(0, 0.024, 0.01);
  g.add(screen);

  g.userData.matScreen = matScreen;
  return g;
}

/**
 * 輔助：在角色背後建立高解析 CanvasTexture「VARIANT」囚服印字牌（弧面貼合背脊）
 */
function createVariantBackPatchMesh(torsoR, torsoY) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // 米色粗布底紋
  ctx.fillStyle = '#c9ae82';
  ctx.fillRect(0, 0, 512, 256);

  // 復古 TVA 上下框線
  ctx.strokeStyle = '#3d2412';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 28, 464, 200);

  ctx.fillStyle = '#d46a18';
  ctx.fillRect(36, 40, 440, 18);
  ctx.fillRect(36, 198, 440, 18);

  // 醒目大字 VARIANT
  ctx.font = '900 88px "Arial Black", "Impact", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#24170e';
  ctx.fillText('VARIANT', 256, 124);

  // 小字編號
  ctx.font = '700 22px monospace';
  ctx.fillStyle = '#5c361a';
  ctx.fillText('TVA · L1130', 256, 178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  // 以弧面圓柱局部片貼合囚服夾克背部（theta 0.68π→1.32π 從背後看正好由左至右正向顯示 VARIANT！）
  const patchGeo = new THREE.CylinderGeometry(
    torsoR * 0.98,
    torsoR * 0.96,
    0.26,
    24,
    1,
    true,
    Math.PI * 0.68,
    Math.PI * 0.64
  );
  const patchMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide
  });
  const patch = new THREE.Mesh(patchGeo, patchMat);
  patch.scale.set(0.98, 1.0, 0.84);
  patch.position.set(0, torsoY + 0.02, -0.01);
  return patch;
}

/**
 * 輔助：打造洛基經典後梳烏黑長髮（供第四章洛基與變體使用）
 */
function attachSleekBlackLokiHair(headGroup, R, hcY, { lengthScale = 1.0, hairColor = 0x131620 } = {}) {
  const matHair = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.34, metalness: 0.18 });
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.05, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    matHair
  );
  hairCap.scale.set(0.95, 1.08, 1.0);
  hairCap.position.set(0, hcY + R * 0.06, -R * 0.05);
  hairCap.rotation.x = -0.15;
  hairCap.castShadow = true;
  hairGroup.add(hairCap);

  const waveOffsets = [-0.46, -0.23, 0, 0.23, 0.46];
  waveOffsets.forEach((ox, idx) => {
    const boost = 1 - Math.abs(ox) * 0.4;
    const wave = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.17 * boost, R * 0.84, 8, 12), matHair);
    wave.position.set(ox * R * 0.86, hcY + R * (0.76 - Math.abs(ox) * 0.22), -R * (0.05 + (idx % 2) * 0.04));
    wave.rotation.x = Math.PI * 0.46;
    wave.rotation.y = ox * -0.3;
    hairGroup.add(wave);
  });

  const backLen = R * 1.38 * lengthScale;
  for (let i = -2; i <= 2; i++) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(R * (0.19 - Math.abs(i) * 0.02), backLen, 8, 12), matHair);
    strand.position.set(i * R * 0.24, hcY - R * 0.45 * lengthScale, -R * (0.78 - Math.abs(i) * 0.06));
    strand.rotation.x = 0.16;
    strand.rotation.z = i * -0.07;
    hairGroup.add(strand);
  }

  for (const side of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.13, R * 0.66 * lengthScale, 8, 12), matHair);
    lock.position.set(side * R * 0.82, hcY - R * 0.18, -R * 0.1);
    lock.rotation.z = side * -0.14;
    lock.rotation.x = 0.18;
    hairGroup.add(lock);
  }
  return hairGroup;
}

/**
 * 輔助：為敵人／NPC 加上受擊閃爍＋被剪除棒命中後橘光消散送進虛空（Pruning Dissolve）
 */
function attachCombatAndPruneEffects(rig, { bar = null, baseLabel = '' } = {}) {
  const mats = [];
  rig.bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      const m = obj.material.clone();
      obj.material = m;
      mats.push({
        mat: m,
        origEmissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
        origIntensity: m.emissiveIntensity ?? 1,
        origOpacity: m.opacity,
        origTransparent: m.transparent
      });
    }
  });

  const setHitFlash = (active, hex = 0xffa038) => {
    for (const item of mats) {
      if (!item.mat.emissive) continue;
      if (active) {
        item.mat.emissive.setHex(hex);
        item.mat.emissiveIntensity = 1.25;
      } else {
        item.mat.emissive.copy(item.origEmissive);
        item.mat.emissiveIntensity = item.origIntensity;
      }
    }
  };

  // ratio: 0 (正常) -> 1 (橘光溶解送進虛空完成)
  const setPruneDissolve = (ratio) => {
    const t = Math.max(0, Math.min(1, ratio));
    for (const item of mats) {
      item.mat.transparent = true;
      item.mat.opacity = Math.max(0, (1 - t) * item.origOpacity);
      if (item.mat.emissive) {
        item.mat.emissive.setHex(0xff7414);
        item.mat.emissiveIntensity = 0.6 + t * 3.2;
      }
      item.mat.needsUpdate = true;
    }
    rig.bodyRoot.scale.setScalar(rig.scale * (1 - t * 0.25));
    rig.bodyRoot.position.y = t * 0.45;
  };

  const resetPruneState = () => {
    for (const item of mats) {
      item.mat.transparent = item.origTransparent;
      item.mat.opacity = item.origOpacity;
      if (item.mat.emissive) {
        item.mat.emissive.copy(item.origEmissive);
        item.mat.emissiveIntensity = item.origIntensity;
      }
      item.mat.needsUpdate = true;
    }
    rig.bodyRoot.scale.setScalar(rig.scale);
    rig.bodyRoot.position.y = 0;
  };

  const setEnchantGlow = (active, colorHex = 0x38f29c) => {
    for (const item of mats) {
      if (!item.mat.emissive) continue;
      if (active) {
        item.mat.emissive.setHex(colorHex);
        item.mat.emissiveIntensity = 0.62;
      } else {
        item.mat.emissive.copy(item.origEmissive);
        item.mat.emissiveIntensity = item.origIntensity;
      }
    }
  };

  return { setHitFlash, setPruneDissolve, resetPruneState, setEnchantGlow, bar, baseLabel };
}

/**
 * =========================================================================
 * 1. 第四章主角：TVA 洛基（正常高瘦 1:7 比例）
 *    支援三套實時造型切換：
 *    - 'asgard'     ：剛被捕時的墨綠戰袍（未換囚服前）
 *    - 'prisoner'   ：米色囚服夾克＋背後 CanvasTexture「VARIANT」字樣
 *    - 'consultant' ：TVA 顧問米白襯衫＋棕橘領帶＋深棕西裝褲造型
 *    支援右手「剪除棒」、左手「TemPad」、魔法失效手部微光、隱形與坐姿
 * =========================================================================
 */
export function createTvaLokiCharacter({ initialOutfit = 'prisoner', isClone = false } = {}) {
  const rig = buildHumanoid({
    scale: 1.03,
    proportion: 'adult',
    bodyWidthScale: 0.95,
    skinColor: 0xf7e1cf,
    tunicColor: 0xc9ae82, // 預設米色囚服
    trimColor: 0x5c3c22,
    pantsColor: 0x3d352c,
    bootColor: 0x261d17,
    eyeColor: 0x1ec774,
    browColor: 0x141720,
    expression: 'sly',
    isShortTunic: true,
    armorMetalness: 0.08,
    armorRoughness: 0.58
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  attachSleekBlackLokiHair(rig.headGroup, R, hcY, { lengthScale: 1.02 });

  // ----- 囚服專屬配件：背後 VARIANT CanvasTexture 印字＋胸口翻領＋時間項圈 -----
  const prisonerExtras = new THREE.Group();
  rig.pelvisGroup.add(prisonerExtras);

  const variantPatch = createVariantBackPatchMesh(rig.cfg.torsoR, rig.cfg.torsoY);
  prisonerExtras.add(variantPatch);

  const matCollarDark = new THREE.MeshStandardMaterial({ color: 0x4b3422, roughness: 0.56 });
  for (const side of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.14, 6, 10), matCollarDark);
    lapel.position.set(side * 0.055, rig.cfg.collarY - 0.06, rig.cfg.torsoR * 0.78);
    lapel.rotation.z = side * 0.34;
    prisonerExtras.add(lapel);
  }

  // 時間項圈（入監時微發橘光）
  const timeCollar = new THREE.Mesh(
    new THREE.TorusGeometry(rig.cfg.neckR * 1.48, 0.018, 10, 26),
    new THREE.MeshStandardMaterial({
      color: 0x38322e,
      emissive: 0xff7a18,
      emissiveIntensity: 0.75,
      metalness: 0.65,
      roughness: 0.28
    })
  );
  timeCollar.rotation.x = Math.PI / 2;
  timeCollar.position.y = rig.cfg.collarY + 0.025;
  prisonerExtras.add(timeCollar);

  // ----- TVA 顧問襯衫領帶造型專屬配件：立體領結、深棕橘領帶、TVA 顧問胸牌 -----
  const consultantExtras = new THREE.Group();
  rig.pelvisGroup.add(consultantExtras);

  const matTie = new THREE.MeshStandardMaterial({ color: 0x6e2f1e, roughness: 0.44, metalness: 0.08 });
  const matShirtCollar = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.48 });

  const tieKnot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), matTie);
  tieKnot.scale.set(1.0, 0.9, 0.65);
  tieKnot.position.set(0, rig.cfg.collarY - 0.035, rig.cfg.torsoR * 0.76);
  consultantExtras.add(tieKnot);

  const tieBlade = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.28, 8, 12), matTie);
  tieBlade.scale.set(1.15, 1.0, 0.36);
  tieBlade.position.set(0, rig.cfg.torsoY + 0.05, rig.cfg.torsoR * 0.82);
  consultantExtras.add(tieBlade);

  const tieTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.065, 10), matTie);
  tieTip.scale.set(1.1, 1.0, 0.38);
  tieTip.rotation.x = Math.PI;
  tieTip.position.set(0, rig.cfg.waistY + 0.05, rig.cfg.torsoR * 0.81);
  consultantExtras.add(tieTip);

  for (const side of [-1, 1]) {
    const shirtCollar = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.09, 6, 8), matShirtCollar);
    shirtCollar.position.set(side * 0.048, rig.cfg.collarY - 0.02, rig.cfg.torsoR * 0.72);
    shirtCollar.rotation.z = side * 0.45;
    consultantExtras.add(shirtCollar);
  }

  // TVA 顧問胸前金橘識別牌
  const badge = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.022, 0.045, 6, 8),
    new THREE.MeshStandardMaterial({ color: 0xffa638, emissive: 0xd96814, emissiveIntensity: 0.35, metalness: 0.55 })
  );
  badge.position.set(0.085, rig.cfg.chestY - 0.02, rig.cfg.torsoR * 0.84);
  consultantExtras.add(badge);

  // ----- 阿斯嘉原裝配件（場景一換囚服前短暫呈現） -----
  const asgardExtras = new THREE.Group();
  rig.pelvisGroup.add(asgardExtras);
  const matGold = new THREE.MeshStandardMaterial({ color: 0xeec14e, metalness: 0.82, roughness: 0.22 });
  for (let i = 0; i < 2; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.1 - i * 0.012, 0.013, 10, 22, Math.PI), matGold);
    rib.rotation.z = Math.PI;
    rib.position.set(0, rig.cfg.chestY + 0.02 - i * 0.085, rig.cfg.torsoR * 0.84);
    asgardExtras.add(rib);
  }

  // 右手 TVA 剪除棒（Prune Stick）
  const pruneStick = buildPruneStickMesh(1.0);
  pruneStick.visible = false;
  rig.attachToRightHand(pruneStick, 0.04);

  // 左手 TemPad 時間門裝置
  const tempadMesh = buildTemPadMesh();
  tempadMesh.visible = false;
  rig.attachToLeftHand(tempadMesh, 0.04);

  // 追蹤可切換顏色與隱形材質
  const tunicMats = [];
  const trimMats = [];
  const pantsMats = [];
  const trackedMaterials = new Map();

  rig.bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      if (obj === variantPatch) return; // 保留 CanvasTexture 材質
      const isTunic = obj.material === rig.matTunic;
      const isTrim = obj.material === rig.matTrim;
      const isPants = obj.material.color && obj.material.color.getHex() === 0x3d352c;
      const isStickGlow = obj.material === pruneStick.userData.matTip || obj.material === pruneStick.userData.auraMat;
      const m = isStickGlow ? obj.material : obj.material.clone();
      obj.material = m;
      if (isTunic) tunicMats.push(m);
      if (isTrim) trimMats.push(m);
      if (isPants) pantsMats.push(m);
      if (!isStickGlow) {
        trackedMaterials.set(m, {
          opacity: m.opacity,
          transparent: m.transparent,
          emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: m.emissiveIntensity ?? 1
        });
      }
    }
  });

  let currentOutfit = initialOutfit;
  const setOutfit = (mode) => {
    currentOutfit = mode;
    prisonerExtras.visible = mode === 'prisoner';
    consultantExtras.visible = mode === 'consultant';
    asgardExtras.visible = mode === 'asgard';

    if (mode === 'prisoner') {
      // 米色囚服夾克＋深褐長褲
      tunicMats.forEach((m) => {
        m.color.setHex(0xc9ae82);
        m.roughness = 0.62;
        m.metalness = 0.06;
      });
      trimMats.forEach((m) => {
        m.color.setHex(0x61442a);
        m.metalness = 0.25;
      });
      pantsMats.forEach((m) => m.color.setHex(0x4b3f32));
    } else if (mode === 'consultant') {
      // TVA 顧問：潔淨米白襯衫＋棕橘領帶＋深棕俐落西裝褲
      tunicMats.forEach((m) => {
        m.color.setHex(0xf1eadb);
        m.roughness = 0.46;
        m.metalness = 0.04;
      });
      trimMats.forEach((m) => {
        m.color.setHex(0x4e331e);
        m.metalness = 0.35;
      });
      pantsMats.forEach((m) => m.color.setHex(0x2f251e));
    } else {
      // 阿斯嘉墨綠金紋服裝（場景一開頭換囚服前）
      tunicMats.forEach((m) => {
        m.color.setHex(0x115238);
        m.roughness = 0.34;
        m.metalness = 0.42;
      });
      trimMats.forEach((m) => {
        m.color.setHex(0xeec14e);
        m.metalness = 0.78;
      });
      pantsMats.forEach((m) => m.color.setHex(0x16201c));
    }
  };
  setOutfit(initialOutfit);

  if (isClone) {
    trackedMaterials.forEach((_, mat) => {
      mat.transparent = true;
      mat.opacity = 0.74;
      if (mat.emissive) {
        mat.emissive.setHex(0x32f0a0);
        mat.emissiveIntensity = 0.42;
      }
      mat.needsUpdate = true;
    });
    const cloneRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.58, 28),
      new THREE.MeshBasicMaterial({
        color: 0x46f0a4,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    cloneRing.rotation.x = -Math.PI / 2;
    cloneRing.position.y = 0.05;
    rig.root.add(cloneRing);
  }

  let attackAnimTimer = 0;
  let attackComboStep = 0;
  let tempadAnimTimer = 0;
  let fizzleAnimTimer = 0;

  const setInvisible = (isInvisible) => {
    trackedMaterials.forEach((orig, mat) => {
      if (isInvisible) {
        mat.transparent = true;
        mat.opacity = 0.24;
        if (mat.emissive) {
          mat.emissive.setHex(0x30f0a4);
          mat.emissiveIntensity = 0.55;
        }
      } else {
        mat.transparent = orig.transparent;
        mat.opacity = orig.opacity;
        if (mat.emissive) {
          mat.emissive.copy(orig.emissive);
          mat.emissiveIntensity = orig.emissiveIntensity;
        }
      }
      mat.needsUpdate = true;
    });
  };

  const setSitting = (sitting) => {
    rig.isSitting = sitting;
    if (sitting) {
      rig.pelvisGroup.position.set(0, -0.22, 0.12);
      rig.leftLeg.rotation.x = -1.42;
      rig.rightLeg.rotation.x = -1.42;
      rig.leftKnee.rotation.x = 1.42;
      rig.rightKnee.rotation.x = 1.42;
      rig.leftArm.rotation.set(-0.55, 0, -0.1);
      rig.rightArm.rotation.set(-0.55, 0, 0.1);
      rig.leftElbow.rotation.x = -0.7;
      rig.rightElbow.rotation.x = -0.7;
    } else {
      rig.pelvisGroup.position.set(0, 0, 0);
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

  const playAttackAnim = (step = 0) => {
    attackComboStep = step;
    attackAnimTimer = 0.3;
  };

  const playTemPadAnim = () => {
    tempadAnimTimer = 0.48;
  };

  const playMagicFizzleAnim = () => {
    fizzleAnimTimer = 0.55;
  };

  const updateAnimation = (dt, speed, time) => {
    animateHumanoidWalk(rig, dt, speed, time);

    if (pruneStick.visible) {
      pruneStick.userData.matTip.emissiveIntensity = 1.65 + Math.sin(time * 7.5) * 0.4;
    }

    if (fizzleAnimTimer > 0) {
      fizzleAnimTimer = Math.max(0, fizzleAnimTimer - dt);
      const p = 1 - fizzleAnimTimer / 0.55;
      const lift = Math.sin(p * Math.PI);
      rig.leftArm.rotation.x = -1.15 * lift;
      rig.rightArm.rotation.x = -1.15 * lift;
      rig.leftElbow.rotation.x = -0.55 * lift;
      rig.rightElbow.rotation.x = -0.55 * lift;
      rig.headGroup.rotation.x = 0.24 * lift; // 低頭疑惑看雙手
    } else if (tempadAnimTimer > 0) {
      tempadAnimTimer = Math.max(0, tempadAnimTimer - dt);
      const p = 1 - tempadAnimTimer / 0.48;
      const lift = Math.sin(p * Math.PI);
      rig.leftArm.rotation.x = -1.35 * lift;
      rig.leftElbow.rotation.x = -0.65 * lift;
    } else if (attackAnimTimer > 0) {
      attackAnimTimer = Math.max(0, attackAnimTimer - dt);
      const p = 1 - attackAnimTimer / 0.3;
      const swing = Math.sin(p * Math.PI);
      if (attackComboStep === 0) {
        rig.rightArm.rotation.x = -1.65 * swing;
        rig.rightArm.rotation.z = -0.55 * swing;
        rig.rightElbow.rotation.x = -0.45 * swing;
        rig.pelvisGroup.rotation.y = -0.34 * swing;
      } else if (attackComboStep === 1) {
        rig.rightArm.rotation.x = -1.55 * swing;
        rig.rightArm.rotation.z = 0.65 * swing;
        rig.rightElbow.rotation.x = -0.35 * swing;
        rig.pelvisGroup.rotation.y = 0.36 * swing;
      } else {
        rig.rightArm.rotation.x = -1.85 * swing;
        rig.rightElbow.rotation.x = -0.2 * swing;
        rig.pelvisGroup.rotation.y = p * Math.PI * 2;
      }
    } else {
      rig.pelvisGroup.rotation.y *= Math.max(0, 1 - dt * 12);
      rig.leftArm.rotation.z *= Math.max(0, 1 - dt * 12);
      rig.rightArm.rotation.z *= Math.max(0, 1 - dt * 12);
    }
  };

  return {
    ...rig,
    pruneStick,
    tempadMesh,
    setOutfit,
    get outfit() {
      return currentOutfit;
    },
    setPruneStickVisible: (v) => {
      pruneStick.visible = v;
    },
    setTemPadVisible: (v) => {
      tempadMesh.visible = v;
    },
    setInvisible,
    setSitting,
    setDisguised: () => {},
    isDisguised: false,
    playAttackAnim,
    playTemPadAnim,
    playMagicFizzleAnim,
    updateAnimation
  };
}

/**
 * =========================================================================
 * 2. 莫比烏斯（Mobius M. Mobius）：正常 1:7 成人比例
 *    復古棕色西裝、淺藍白襯衫、經典橘領帶、後梳銀白頭髮與溫和銀小鬍子
 * =========================================================================
 */
export function createMobiusCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 1.0,
    proportion: 'adult',
    bodyWidthScale: 1.0,
    skinColor: 0xf4d7c2,
    tunicColor: 0x5c4230, // 復古棕色西裝
    trimColor: 0xc28a46,
    pantsColor: 0x453226,
    bootColor: 0x2d1e15,
    eyeColor: 0x3b76a8,
    browColor: 0xbab4ab,
    expression: 'gentle',
    isShortTunic: false,
    armorMetalness: 0.08,
    armorRoughness: 0.58
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  // 銀灰微捲後梳髮型
  const matSilver = new THREE.MeshStandardMaterial({ color: 0xd4d0c8, roughness: 0.46 });
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.06, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    matSilver
  );
  hairCap.scale.set(0.96, 1.08, 1.02);
  hairCap.position.set(0, hcY + R * 0.07, -R * 0.04);
  rig.headGroup.add(hairCap);

  for (const ox of [-0.35, 0, 0.35]) {
    const sweep = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.16, R * 0.62, 8, 12), matSilver);
    sweep.position.set(ox * R * 0.85, hcY + R * 0.78, R * 0.06);
    sweep.rotation.x = Math.PI * 0.44;
    rig.headGroup.add(sweep);
  }

  // 招牌銀灰小鬍子
  const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.055, R * 0.32, 8, 12), matSilver);
  mustache.rotation.z = Math.PI / 2;
  mustache.position.set(0, hcY - R * 0.31, R * 0.88);
  rig.headGroup.add(mustache);

  // 胸口淺白襯衫 V 領＋亮橘色 TVA 領帶
  const shirtV = new THREE.Mesh(
    new THREE.ConeGeometry(0.085, 0.24, 14),
    new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.5 })
  );
  shirtV.rotation.x = Math.PI;
  shirtV.scale.set(1.0, 1.0, 0.25);
  shirtV.position.set(0, rig.cfg.chestY + 0.02, rig.cfg.torsoR * 0.81);
  rig.pelvisGroup.add(shirtV);

  const orangeTie = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.024, 0.28, 8, 12),
    new THREE.MeshStandardMaterial({ color: 0xd96a1c, roughness: 0.42 })
  );
  orangeTie.scale.set(1.15, 1, 0.36);
  orangeTie.position.set(0, rig.cfg.torsoY + 0.05, rig.cfg.torsoR * 0.85);
  rig.pelvisGroup.add(orangeTie);

  // 手中 TVA 案件檔案夾
  const folder = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.28, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xd4a45e, roughness: 0.6 })
  );
  folder.rotation.x = -0.35;
  rig.attachToLeftHand(folder, 0.05);

  const setSitting = (sitting) => {
    rig.isSitting = sitting;
    if (sitting) {
      rig.pelvisGroup.position.set(0, -0.22, 0.12);
      rig.leftLeg.rotation.x = -1.42;
      rig.rightLeg.rotation.x = -1.42;
      rig.leftKnee.rotation.x = 1.42;
      rig.rightKnee.rotation.x = 1.42;
      rig.leftArm.rotation.x = -0.5;
      rig.rightArm.rotation.x = -0.45;
      rig.leftElbow.rotation.x = -0.6;
      rig.rightElbow.rotation.x = -0.6;
    } else {
      rig.pelvisGroup.position.set(0, 0, 0);
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftKnee.rotation.x = 0;
      rig.rightKnee.rotation.x = 0;
      rig.leftArm.rotation.x = 0;
      rig.rightArm.rotation.x = 0;
      rig.leftElbow.rotation.x = 0;
      rig.rightElbow.rotation.x = 0;
    }
  };

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('莫比烏斯', '#f0a24a');
    nameplate.position.set(0, rig.totalHeight + 0.36, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, setSitting, nameplate, name: '莫比烏斯' };
}

/**
 * =========================================================================
 * 3. 拉芙娜法官（Judge Ravonna Renslayer）：正常 1:7 女性比例
 *    威嚴紫黑法官長袍、金銅領飾、蓬鬆深色捲髮、法官木槌
 * =========================================================================
 */
export function createRavonnaCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 0.96,
    proportion: 'adult',
    bodyWidthScale: 0.92,
    skinColor: 0x8f5b3c,
    tunicColor: 0x382436,
    trimColor: 0xd69f48,
    pantsColor: 0x261a24,
    bootColor: 0x1e161c,
    capeColor: 0x2c1b2a,
    eyeColor: 0x2a1d18,
    browColor: 0x1a1414,
    expression: 'stern',
    isDress: true,
    armorMetalness: 0.24,
    armorRoughness: 0.42
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matHair = new THREE.MeshStandardMaterial({ color: 0x1c1518, roughness: 0.56 });

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.12, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.64),
    matHair
  );
  hairCap.scale.set(1.04, 1.1, 1.06);
  hairCap.position.set(0, hcY + R * 0.08, -R * 0.06);
  rig.headGroup.add(hairCap);

  // 圓潤蓬鬆捲髮叢
  for (let i = 0; i < 9; i++) {
    const ang = -Math.PI * 0.72 + (i / 8) * Math.PI * 1.44;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(R * 0.34, 14, 12), matHair);
    puff.position.set(Math.sin(ang) * R * 0.88, hcY - R * 0.14 + Math.cos(ang * 2) * 0.02, -Math.cos(ang) * R * 0.78 - 0.02);
    rig.headGroup.add(puff);
  }

  // 右手法官審判槌
  const gavel = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.018, 0.28, 12),
    new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.45 })
  );
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, 0, 0.12);
  gavel.add(handle);
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.14, 14),
    new THREE.MeshStandardMaterial({ color: 0xd69f48, metalness: 0.75, roughness: 0.24 })
  );
  head.rotation.z = Math.PI / 2;
  head.position.set(0, 0, 0.26);
  gavel.add(head);
  rig.attachToRightHand(gavel, 0.04);

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('拉芙娜法官', '#e09a56');
    nameplate.position.set(0, rig.totalHeight + 0.36, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, gavel, nameplate, name: '拉芙娜法官' };
}

/**
 * =========================================================================
 * 4. 獵人 B-15（Hunter B-15）：正常 1:7 女性戰士比例
 *    不戴全罩頭盔露面辨識度高、深炭 TVA 戰甲、發光橘徽、手持剪除棒
 * =========================================================================
 */
export function createHunterB15Character({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 0.98,
    proportion: 'adult',
    bodyWidthScale: 1.0,
    skinColor: 0x6f432b,
    tunicColor: 0x26211e,
    trimColor: 0xff8c28,
    pantsColor: 0x1d1a18,
    bootColor: 0x151311,
    gloveColor: 0x1c1917,
    eyeColor: 0x2a1a12,
    browColor: 0x161210,
    expression: 'determined',
    isShortTunic: true,
    armorMetalness: 0.48,
    armorRoughness: 0.36
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matHair = new THREE.MeshStandardMaterial({ color: 0x161314, roughness: 0.58 });
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.05, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    matHair
  );
  hair.scale.set(0.96, 1.08, 1.0);
  hair.position.set(0, hcY + R * 0.06, -R * 0.04);
  rig.headGroup.add(hair);

  // TVA 胸前發光橘色識別徽章與圓潤護肩
  const matOrange = new THREE.MeshStandardMaterial({
    color: 0xffa838,
    emissive: 0xff6a00,
    emissiveIntensity: 1.5,
    roughness: 0.18
  });
  const chestBadge = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.09, 6, 10), matOrange);
  chestBadge.rotation.z = Math.PI / 2;
  chestBadge.position.set(0, rig.cfg.chestY + 0.02, rig.cfg.torsoR * 0.85);
  rig.pelvisGroup.add(chestBadge);

  const stick = buildPruneStickMesh(0.95);
  rig.attachToRightHand(stick, 0.04);

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('TVA 獵人 B-15', '#ff9832');
    nameplate.position.set(0, rig.totalHeight + 0.38, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, stick, nameplate, name: 'TVA 獵人 B-15' };
}

/**
 * =========================================================================
 * 5. 時間小姐（Miss Minutes）：復古 CRT 螢幕＋動態卡通橘色時鐘精靈 NPC
 *    即時 CanvasTexture 繪製會眨眼、微笑、說話張嘴與走動指針的卡通時鐘！
 * =========================================================================
 */
export function createMissMinutesStation(position = new THREE.Vector3()) {
  const group = new THREE.Group();
  group.position.copy(position);

  const matWood = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.52, metalness: 0.12 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xc28a42, metalness: 0.68, roughness: 0.28 });
  const matCase = new THREE.MeshStandardMaterial({ color: 0x453629, roughness: 0.44, metalness: 0.35 });

  // 復古底座圓柱台座
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.82, 1.25, 24), matWood);
  pedestal.position.y = 0.625;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  group.add(pedestal);

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 10, 28), matBrass);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 1.24;
  group.add(collarRing);

  // 圓潤復古 CRT 外殼（厚實圓角球柱組合，絕不尖銳方塊）
  const crtBody = new THREE.Mesh(new THREE.SphereGeometry(1.18, 28, 22), matCase);
  crtBody.scale.set(1.22, 0.96, 0.78);
  crtBody.position.set(0, 2.28, -0.12);
  crtBody.castShadow = true;
  group.add(crtBody);

  // 動態 CanvasTexture 繪製 Miss Minutes 卡通橘色時鐘臉
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(canvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;

  const drawMissMinutes = (time, talking = false) => {
    // 復古琥珀 CRT 背景與掃描線
    const bg = ctx.createRadialGradient(256, 192, 24, 256, 192, 270);
    bg.addColorStop(0, '#3a1e08');
    bg.addColorStop(1, '#120804');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 384);

    // 底部 TVA 字標
    ctx.font = 'bold 20px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 190, 96, 0.72)';
    ctx.fillText('TVA 時間引導系統 · MISS MINUTES', 256, 358);

    const cx = 256;
    const cy = 182 + Math.sin(time * 3.2) * 6;
    const rad = 114;

    // 橘色發光外圈與卡通時鐘本體
    ctx.save();
    ctx.shadowColor = '#ff8818';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fillStyle = '#ff8c20';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ffcf66';
    ctx.stroke();
    ctx.restore();

    // 內盤面
    ctx.beginPath();
    ctx.arc(cx, cy, rad - 14, 0, Math.PI * 2);
    ctx.fillStyle = '#ffa438';
    ctx.fill();

    // 12 刻度
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.strokeStyle = '#6b2806';
      ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (rad - 28), cy + Math.sin(a) * (rad - 28));
      ctx.lineTo(cx + Math.cos(a) * (rad - 17), cy + Math.sin(a) * (rad - 17));
      ctx.stroke();
    }

    // 卡通睫毛與雙眼（會自然眨眼）
    const blinkCycle = time % 3.6;
    const blinking = blinkCycle > 3.45;
    for (const sx of [-36, 36]) {
      ctx.fillStyle = '#fff9eb';
      ctx.beginPath();
      ctx.ellipse(cx + sx, cy - 18, 22, blinking ? 3 : 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#4a1b04';
      ctx.stroke();

      if (!blinking) {
        const lookX = Math.sin(time * 1.4) * 4;
        ctx.fillStyle = '#241106';
        ctx.beginPath();
        ctx.arc(cx + sx + lookX, cy - 16, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx + sx + lookX + 4, cy - 22, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 鼻尖＋旋轉時鐘指針當小眉毛/手勢感
    ctx.strokeStyle = '#3c1604';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const minAng = time * 0.9 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 4);
    ctx.lineTo(cx + Math.cos(minAng) * 46, cy + 4 + Math.sin(minAng) * 46);
    ctx.stroke();

    // 開朗卡通大笑嘴（說話時會一張一合！）
    const mouthOpen = talking ? 12 + Math.abs(Math.sin(time * 14)) * 16 : 10;
    ctx.fillStyle = '#6b180a';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 42, 34, mouthOpen, 0, 0, Math.PI);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#3c1604';
    ctx.stroke();

    // 可愛卡通白手套揮手
    const wave = Math.sin(time * 5.2) * 14;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fff5df';
      ctx.strokeStyle = '#4a1b04';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx + side * (rad + 24), cy + 12 + (side === 1 ? wave : -wave * 0.5), 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 復古 CRT 微弱掃描線
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let y = 0; y < 384; y += 6) {
      ctx.fillRect(0, y, 512, 2);
    }

    screenTex.needsUpdate = true;
  };
  drawMissMinutes(0, false);

  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.56), screenMat);
  screenPlane.position.set(0, 2.28, 0.8);
  group.add(screenPlane);

  // 螢幕前懸浮全息立體橘色小精靈光環
  const holoMat = new THREE.MeshStandardMaterial({
    color: 0xffa638,
    emissive: 0xff6e0a,
    emissiveIntensity: 1.35,
    transparent: true,
    opacity: 0.82
  });
  const holoDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 24), holoMat);
  holoDisc.rotation.x = Math.PI / 2;
  holoDisc.position.set(1.25, 2.35, 0.95);
  group.add(holoDisc);

  const crtLight = new THREE.PointLight(0xff8e24, 5.5, 11, 1.5);
  crtLight.position.set(0, 2.35, 1.6);
  group.add(crtLight);

  const nameplate = createNameplate('時間小姐 Miss Minutes', '#ffab42');
  nameplate.position.set(0, 3.68, 0.2);
  group.add(nameplate);

  let isTalking = false;
  let lastDraw = -1;

  return {
    root: group,
    setTalking: (v) => {
      isTalking = v;
    },
    update: (time) => {
      holoDisc.position.y = 2.35 + Math.sin(time * 3.0) * 0.14;
      holoDisc.rotation.z = Math.sin(time * 2.2) * 0.16;
      if (time - lastDraw > 0.07) {
        lastDraw = time;
        drawMissMinutes(time, isTalking);
      }
    }
  };
}

/**
 * =========================================================================
 * 6. 希爾維（Sylvie）：正常 1:7 女性比例
 *    微亂齊肩金髮、深綠黑戰裝＋暗黑披風、不對稱斷角金頭環、附身翠綠手部靈光與短刃
 * =========================================================================
 */
export function createSylvieCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 0.96,
    proportion: 'adult',
    bodyWidthScale: 0.9,
    skinColor: 0xf9e2d0,
    tunicColor: 0x163829,
    trimColor: 0xc29e48,
    pantsColor: 0x151918,
    bootColor: 0x161412,
    gloveColor: 0x1a201c,
    capeColor: 0x13241c,
    eyeColor: 0x26ba78,
    browColor: 0xa68238,
    expression: 'determined',
    isShortTunic: false,
    armorMetalness: 0.36,
    armorRoughness: 0.38
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matBlonde = new THREE.MeshStandardMaterial({ color: 0xe6c366, roughness: 0.4, metalness: 0.12 });

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.07, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
    matBlonde
  );
  hairCap.scale.set(0.96, 1.08, 1.02);
  hairCap.position.set(0, hcY + R * 0.06, -R * 0.03);
  rig.headGroup.add(hairCap);

  // 齊肩微亂金髮絲
  for (let i = -2; i <= 2; i++) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.21, R * 1.12, 8, 12), matBlonde);
    lock.position.set(i * R * 0.26, hcY - R * 0.44, -R * (0.76 - Math.abs(i) * 0.08));
    lock.rotation.z = i * -0.11;
    rig.headGroup.add(lock);
  }
  for (const side of [-1, 1]) {
    const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.15, R * 0.72, 8, 12), matBlonde);
    sideLock.position.set(side * R * 0.84, hcY - R * 0.22, R * 0.12);
    sideLock.rotation.z = side * -0.16;
    rig.headGroup.add(sideLock);
  }

  // 標誌性不對稱「單側斷角」金頭環（左側完整彎角，右側斷裂短角！）
  const matCrown = new THREE.MeshStandardMaterial({ color: 0xdab24c, metalness: 0.82, roughness: 0.24 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(R * 1.02, 0.015, 10, 28), matCrown);
  band.rotation.x = Math.PI / 2 - 0.12;
  band.position.set(0, hcY + R * 0.46, 0);
  rig.headGroup.add(band);

  // 左側完整小彎角
  const fullHornCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(R * 0.42, hcY + R * 0.52, R * 0.62),
    new THREE.Vector3(R * 0.72, hcY + R * 0.96, R * 0.85),
    new THREE.Vector3(R * 0.65, hcY + R * 1.52, R * 0.52)
  ]);
  rig.headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(fullHornCurve, 18, 0.02, 10, false), matCrown));

  // 右側斷角（短截！）
  const brokenHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.085, 10), matCrown);
  brokenHorn.position.set(-R * 0.54, hcY + R * 0.76, R * 0.68);
  brokenHorn.rotation.set(0.35, 0, 0.45);
  rig.headGroup.add(brokenHorn);

  // 右手附魔長刃
  const sword = buildDaggerMesh(matCrown, 1.35, 0xcff8e2);
  rig.attachToRightHand(sword, 0.04);

  // 左手附身翠綠魔法光球（施展附身時發亮！）
  const enchantMat = new THREE.MeshBasicMaterial({
    color: 0x46ffaa,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const enchantOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), enchantMat);
  rig.attachToLeftHand(enchantOrb, 0.03);

  const setEnchantAura = (intensity) => {
    enchantMat.opacity = Math.max(0, Math.min(0.9, intensity));
    enchantOrb.scale.setScalar(0.8 + intensity * 0.9);
  };

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('希爾維', '#48f0a4');
    nameplate.position.set(0, rig.totalHeight + 0.38, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, sword, setEnchantAura, nameplate, name: '希爾維' };
}

/**
 * =========================================================================
 * 7. Classic 老年洛基（Classic Loki）：正常 1:7 成人比例
 *    1962 經典鮮綠＋明黃緊身戰衣、黃色披風與圓潤鋸齒衣領、誇張修長大彎金角
 * =========================================================================
 */
export function createClassicLokiCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 1.0,
    proportion: 'adult',
    bodyWidthScale: 0.96,
    skinColor: 0xf2d3ba,
    tunicColor: 0x1c7840, // 1962 鮮綠經典色
    trimColor: 0xf6c92c, // 明黃經典色
    pantsColor: 0x196b38,
    bootColor: 0xeeb922, // 黃色長靴
    gloveColor: 0xeeb922, // 黃色手套
    capeColor: 0xf2c226, // 明黃披風
    eyeColor: 0x269e66,
    browColor: 0x8a8a90,
    expression: 'sly',
    isShortTunic: true,
    armorMetalness: 0.14,
    armorRoughness: 0.46
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matYellow = new THREE.MeshStandardMaterial({ color: 0xf5c828, roughness: 0.36, metalness: 0.25 });
  const matGoldHorn = new THREE.MeshStandardMaterial({ color: 0xfad348, roughness: 0.22, metalness: 0.78 });

  // 1962 經典黃色環肩大領片
  const yoke = new THREE.Mesh(new THREE.TorusGeometry(rig.cfg.torsoR * 1.18, 0.048, 12, 28), matYellow);
  yoke.rotation.x = Math.PI / 2;
  yoke.position.set(0, rig.cfg.collarY - 0.04, 0);
  rig.pelvisGroup.add(yoke);

  // 經典緊貼頭罩＋超壯觀 1962 大彎角！
  const cowl = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.08, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    matYellow
  );
  cowl.scale.set(0.96, 1.08, 1.02);
  cowl.position.set(0, hcY + R * 0.08, -R * 0.04);
  rig.headGroup.add(cowl);

  for (const side of [-1, 1]) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * R * 0.48, hcY + R * 0.56, R * 0.45),
      new THREE.Vector3(side * R * 1.15, hcY + R * 1.18, R * 0.82),
      new THREE.Vector3(side * R * 1.62, hcY + R * 2.15, R * 0.42),
      new THREE.Vector3(side * R * 1.25, hcY + R * 2.95, -R * 0.15)
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 26, 0.032, 14, false), matGoldHorn);
    horn.castShadow = true;
    rig.headGroup.add(horn);
  }

  // 施法翠綠雙手光球（召喚整座阿斯嘉幻象時爆亮）
  const castMat = new THREE.MeshBasicMaterial({
    color: 0x52ffaa,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const castOrbs = [];
  for (const elbow of [rig.leftElbow, rig.rightElbow]) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), castMat);
    orb.position.set(0, elbow.userData.handY, 0.04);
    elbow.add(orb);
    castOrbs.push(orb);
  }

  const setCastingGlow = (intensity) => {
    castMat.opacity = Math.max(0, Math.min(0.95, intensity));
    castOrbs.forEach((o) => o.scale.setScalar(0.8 + intensity * 1.4));
  };

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('經典老年洛基', '#f8d24c');
    nameplate.position.set(0, rig.totalHeight + 0.56, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, setCastingGlow, nameplate, name: '經典老年洛基' };
}

/**
 * =========================================================================
 * 8. Kid 小孩洛基（Kid Loki）：嚴格 1:5 兒童正常比例（絕不 Q 版大頭！）
 *    虛空之王：墨綠連帽夾克＋金邊、小小雙角金王冠、冷靜早熟神情、可短暫由玩家直接操控！
 * =========================================================================
 */
export function createKidLokiCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 1.0,
    proportion: 'child', // 嚴格 1:5 正常兒童比例
    bodyWidthScale: 0.96,
    skinColor: 0xf8e0ce,
    tunicColor: 0x165e3d,
    trimColor: 0xeec04c,
    pantsColor: 0x1e2420,
    bootColor: 0x26201a,
    capeColor: 0x0f402a,
    eyeColor: 0x1eb86a,
    browColor: 0x181a22,
    expression: 'stoic',
    isShortTunic: true,
    armorMetalness: 0.2,
    armorRoughness: 0.44,
    showCheeks: true
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  attachSleekBlackLokiHair(rig.headGroup, R, hcY, { lengthScale: 0.72 });

  // 虛空之王小金角王冠
  const matGold = new THREE.MeshStandardMaterial({ color: 0xf2c852, metalness: 0.8, roughness: 0.22 });
  const crown = new THREE.Mesh(new THREE.TorusGeometry(R * 1.02, 0.015, 10, 26), matGold);
  crown.rotation.x = Math.PI / 2 - 0.12;
  crown.position.set(0, hcY + R * 0.48, 0);
  rig.headGroup.add(crown);

  for (const side of [-1, 1]) {
    const miniHorn = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * R * 0.4, hcY + R * 0.56, R * 0.58),
      new THREE.Vector3(side * R * 0.68, hcY + R * 1.02, R * 0.72),
      new THREE.Vector3(side * R * 0.56, hcY + R * 1.48, R * 0.36)
    ]);
    rig.headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(miniHorn, 16, 0.018, 10, false), matGold));
  }

  // 腰間黃金短劍（拉瓦汀）
  const sword = buildDaggerMesh(matGold, 0.95, 0xffe48a);
  sword.position.set(-0.15, rig.cfg.waistY - 0.02, 0.05);
  sword.rotation.set(0.65, 0.4, -0.32);
  rig.pelvisGroup.add(sword);

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('小孩洛基', '#52f0a8');
    nameplate.position.set(0, rig.totalHeight + 0.38, 0);
    rig.root.add(nameplate);
  }

  return {
    ...rig,
    nameplate,
    name: '小孩洛基',
    updateAnimation: (dt, speed, time) => {
      animateHumanoidWalk(rig, dt, speed, time);
    }
  };
}

/**
 * =========================================================================
 * 9. 鱷魚洛基（Alligator Loki）：圓潤平滑雕塑翡翠小鱷魚＋迷你雙角金皇冠！
 *    支援行走擺尾、張嘴大咬（咬斷機關與咬總統洛基的手！）
 * =========================================================================
 */
export function createAlligatorLokiCharacter({ showNameplate = true } = {}) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const matScale = new THREE.MeshStandardMaterial({ color: 0x266e3c, roughness: 0.42, metalness: 0.14 });
  const matBelly = new THREE.MeshStandardMaterial({ color: 0x8fb076, roughness: 0.56 });
  const matRidge = new THREE.MeshStandardMaterial({ color: 0x1a502a, roughness: 0.4 });
  const matGold = new THREE.MeshStandardMaterial({ color: 0xf6ca4c, metalness: 0.84, roughness: 0.2 });
  const matEye = new THREE.MeshStandardMaterial({ color: 0xffe042, emissive: 0xd99e14, emissiveIntensity: 0.4 });
  const matPupil = new THREE.MeshStandardMaterial({ color: 0x0a0d0a, roughness: 0.1 });
  const matTooth = new THREE.MeshStandardMaterial({ color: 0xfaf7ee, roughness: 0.22 });

  // 圓潤身軀（貼近地面 y = 0.24）
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.62, 12, 18), matScale);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(1.18, 1.0, 0.68);
  torso.position.set(0, 0.22, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.56, 8, 14), matBelly);
  belly.rotation.x = Math.PI / 2;
  belly.scale.set(1.1, 1.0, 0.52);
  belly.position.set(0, 0.16, 0);
  bodyGroup.add(belly);

  // 背部圓潤鱗棘
  for (let i = -3; i <= 3; i++) {
    const scute = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), matRidge);
    scute.scale.set(0.85, 0.72, 1.25);
    scute.position.set(0, 0.34, i * 0.11);
    bodyGroup.add(scute);
  }

  // 頭部與可動上下顎（大咬演出！）
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.25, 0.42);
  bodyGroup.add(headPivot);

  const upperJaw = new THREE.Group();
  headPivot.add(upperJaw);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), matScale);
  skull.scale.set(1.15, 0.72, 1.15);
  skull.position.set(0, 0.04, 0.04);
  upperJaw.add(skull);

  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 10, 14), matScale);
  snout.rotation.x = Math.PI / 2;
  snout.scale.set(1.24, 1.0, 0.56);
  snout.position.set(0, 0.015, 0.26);
  snout.castShadow = true;
  upperJaw.add(snout);

  // 黃色鱷魚雙眼
  for (const side of [-1, 1]) {
    const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), matScale);
    eyeSocket.position.set(side * 0.095, 0.11, 0.08);
    upperJaw.add(eyeSocket);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), matEye);
    eye.position.set(side * 0.105, 0.115, 0.1);
    upperJaw.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), matPupil);
    pupil.scale.set(0.5, 1.2, 0.8);
    pupil.position.set(side * 0.115, 0.115, 0.125);
    upperJaw.add(pupil);

    // 可愛銳利小尖牙
    for (let t = 0; t < 3; t++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.036, 8), matTooth);
      tooth.rotation.x = Math.PI;
      tooth.position.set(side * 0.082, -0.025, 0.18 + t * 0.09);
      upperJaw.add(tooth);
    }
  }

  // 迷你雙彎角黃金洛基皇冠！
  const miniCrown = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 22), matGold);
  miniCrown.rotation.x = Math.PI / 2 - 0.1;
  miniCrown.position.set(0, 0.145, 0.04);
  upperJaw.add(miniCrown);
  for (const side of [-1, 1]) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.055, 0.15, 0.08),
      new THREE.Vector3(side * 0.11, 0.25, 0.12),
      new THREE.Vector3(side * 0.085, 0.34, 0.05)
    ]);
    upperJaw.add(new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 14, 0.014, 8, false), matGold));
  }

  const lowerJaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.26, 8, 12), matBelly);
  lowerJaw.rotation.x = Math.PI / 2;
  lowerJaw.scale.set(1.15, 1.0, 0.45);
  lowerJaw.position.set(0, -0.042, 0.24);
  headPivot.add(lowerJaw);

  // 四條圓潤短腿
  const legs = [];
  for (const [lx, lz] of [[-0.2, 0.22], [0.2, 0.22], [-0.21, -0.22], [0.21, -0.22]]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.14, 8, 12), matScale);
    leg.position.set(lx, 0.11, lz);
    leg.rotation.z = lx < 0 ? 0.35 : -0.35;
    leg.castShadow = true;
    bodyGroup.add(leg);
    legs.push(leg);
  }

  // 三段式圓潤長尾（行走時擺動）
  const tailSegs = [];
  let prevParent = bodyGroup;
  for (let i = 0; i < 4; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(0, i === 0 ? 0.2 : 0, i === 0 ? -0.44 : -0.22);
    const r = 0.115 - i * 0.022;
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(r, 0.16, 8, 12), matScale);
    seg.rotation.x = Math.PI / 2;
    seg.position.z = -0.11;
    seg.castShadow = true;
    pivot.add(seg);
    prevParent.add(pivot);
    tailSegs.push(pivot);
    prevParent = pivot;
  }

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('鱷魚洛基 🐊', '#56f28a');
    nameplate.position.set(0, 1.05, 0);
    root.add(nameplate);
  }

  let chompTimer = 0;
  const triggerChomp = () => {
    chompTimer = 0.45;
  };

  const updateAnimation = (dt, speed, time) => {
    const moving = speed > 0.15;
    const wagFreq = moving ? 10.5 : 3.2;
    const wagAmp = moving ? 0.32 : 0.12;
    tailSegs.forEach((seg, idx) => {
      seg.rotation.y = Math.sin(time * wagFreq - idx * 0.75) * wagAmp;
    });

    legs.forEach((leg, idx) => {
      leg.rotation.x = moving ? Math.sin(time * 9.5 + idx * Math.PI * 0.5) * 0.42 : 0;
    });

    if (chompTimer > 0) {
      chompTimer = Math.max(0, chompTimer - dt);
      const open = Math.sin((1 - chompTimer / 0.45) * Math.PI * 2);
      upperJaw.rotation.x = -Math.max(0, open) * 0.58;
    } else {
      upperJaw.rotation.x *= Math.max(0, 1 - dt * 10);
    }
  };

  return {
    root,
    bodyGroup,
    nameplate,
    name: '鱷魚洛基',
    triggerChomp,
    updateAnimation
  };
}

/**
 * =========================================================================
 * 10. 總統洛基（President Loki）：正常 1:7 高瘦成人比例
 *     深墨綠剪裁西裝、白襯衫綠領帶、胸前「VOTE LOKI」黃色徽章（CanvasTexture）、雙彎角金皇冠
 * =========================================================================
 */
export function createPresidentLokiCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 1.03,
    proportion: 'adult',
    bodyWidthScale: 0.96,
    skinColor: 0xf6dfcd,
    tunicColor: 0x1e382a, // 總統墨綠西裝
    trimColor: 0xedc04a,
    pantsColor: 0x182820,
    bootColor: 0x1b1714,
    eyeColor: 0x1fc774,
    browColor: 0x141720,
    expression: 'grin',
    isShortTunic: false,
    armorMetalness: 0.12,
    armorRoughness: 0.48
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  attachSleekBlackLokiHair(rig.headGroup, R, hcY, { lengthScale: 1.0 });

  // 白襯衫領口＋綠領帶
  const shirt = new THREE.Mesh(
    new THREE.ConeGeometry(0.088, 0.25, 14),
    new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.44 })
  );
  shirt.rotation.x = Math.PI;
  shirt.scale.set(1, 1, 0.26);
  shirt.position.set(0, rig.cfg.chestY + 0.02, rig.cfg.torsoR * 0.81);
  rig.pelvisGroup.add(shirt);

  const tie = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.024, 0.28, 8, 10),
    new THREE.MeshStandardMaterial({ color: 0x197a4a, roughness: 0.4 })
  );
  tie.scale.set(1.15, 1, 0.36);
  tie.position.set(0, rig.cfg.torsoY + 0.05, rig.cfg.torsoR * 0.85);
  rig.pelvisGroup.add(tie);

  // CanvasTexture「VOTE LOKI」亮黃色競選徽章！
  const bc = document.createElement('canvas');
  bc.width = 128;
  bc.height = 128;
  const bctx = bc.getContext('2d');
  bctx.fillStyle = '#f6d238';
  bctx.beginPath();
  bctx.arc(64, 64, 60, 0, Math.PI * 2);
  bctx.fill();
  bctx.lineWidth = 6;
  bctx.strokeStyle = '#144428';
  bctx.stroke();
  bctx.fillStyle = '#12301e';
  bctx.font = '900 26px sans-serif';
  bctx.textAlign = 'center';
  bctx.fillText('VOTE', 64, 54);
  bctx.font = '900 30px sans-serif';
  bctx.fillText('LOKI', 64, 88);
  const badgeTex = new THREE.CanvasTexture(bc);
  badgeTex.colorSpace = THREE.SRGBColorSpace;
  const badgeMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.056, 20),
    new THREE.MeshBasicMaterial({ map: badgeTex })
  );
  badgeMesh.position.set(0.095, rig.cfg.chestY + 0.01, rig.cfg.torsoR * 0.87);
  rig.pelvisGroup.add(badgeMesh);

  // 華麗雙彎角金皇冠
  const matGold = new THREE.MeshStandardMaterial({ color: 0xf4ca4c, metalness: 0.84, roughness: 0.2 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(R * 1.03, 0.018, 10, 28), matGold);
  band.rotation.x = Math.PI / 2 - 0.1;
  band.position.set(0, hcY + R * 0.48, 0);
  rig.headGroup.add(band);
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * R * 0.44, hcY + R * 0.56, R * 0.54),
      new THREE.Vector3(side * R * 0.9, hcY + R * 1.18, R * 0.84),
      new THREE.Vector3(side * R * 1.02, hcY + R * 2.15, R * 0.36)
    ]);
    rig.headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.024, 12, false), matGold));
  }

  // 右手武器（虛空廢土棍刃）＋被鱷魚咬手後的紅腫驚恐特效
  const weapon = buildDaggerMesh(matGold, 1.25, 0xd8f2e0);
  rig.attachToRightHand(weapon, 0.04);

  const biteRing = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xff4242, emissive: 0xd91818, emissiveIntensity: 0.85 })
  );
  biteRing.visible = false;
  rig.attachToRightHand(biteRing, 0.0);

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('總統洛基', '#f6d238');
    nameplate.position.set(0, rig.totalHeight + 0.46, 0);
    rig.root.add(nameplate);
  }

  const fx = attachCombatAndPruneEffects(rig);

  return {
    ...rig,
    weapon,
    nameplate,
    name: '總統洛基',
    setHandBitten: (bitten) => {
      biteRing.visible = bitten;
      weapon.visible = !bitten;
    },
    ...fx
  };
}

/**
 * =========================================================================
 * 11. 吹牛洛基（Boastful Loki）：正常 1:7.2 高壯英雄比例
 *     深色肌膚、綠金戰術背心、金角頭環、炫耀用大金戰錘
 * =========================================================================
 */
export function createBoastfulLokiCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 1.02,
    proportion: 'hero',
    bodyWidthScale: 1.08,
    skinColor: 0x6b3e26,
    tunicColor: 0x1b5c3a,
    trimColor: 0xf2c244,
    pantsColor: 0x262822,
    bootColor: 0x3b2a1c,
    eyeColor: 0x22a866,
    browColor: 0x161210,
    expression: 'grin',
    isShortTunic: true,
    armorMetalness: 0.42,
    armorRoughness: 0.34
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matHair = new THREE.MeshStandardMaterial({ color: 0x161314, roughness: 0.58 });
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.05, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    matHair
  );
  hair.scale.set(0.96, 1.06, 1.0);
  hair.position.set(0, hcY + R * 0.08, -R * 0.03);
  rig.headGroup.add(hair);

  // 金色雙角戰冠
  const matGold = new THREE.MeshStandardMaterial({ color: 0xf4c848, metalness: 0.85, roughness: 0.22 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(R * 1.03, 0.018, 10, 26), matGold);
  band.rotation.x = Math.PI / 2 - 0.1;
  band.position.set(0, hcY + R * 0.48, 0);
  rig.headGroup.add(band);
  for (const side of [-1, 1]) {
    const horn = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * R * 0.44, hcY + R * 0.56, R * 0.52),
      new THREE.Vector3(side * R * 0.82, hcY + R * 1.05, R * 0.72),
      new THREE.Vector3(side * R * 0.78, hcY + R * 1.72, R * 0.35)
    ]);
    rig.headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(horn, 18, 0.024, 10, false), matGold));
  }

  // 右手華麗大金戰錘（他自稱打倒鋼鐵人與美國隊長的道具）
  const hammer = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.03, 0.62, 12),
    new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.55 })
  );
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, 0, 0.28);
  hammer.add(handle);
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.24, 12, 16), matGold);
  head.rotation.z = Math.PI / 2;
  head.position.set(0, 0, 0.6);
  head.castShadow = true;
  hammer.add(head);
  rig.attachToRightHand(hammer, 0.04);

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('吹牛洛基', '#f2be42');
    nameplate.position.set(0, rig.totalHeight + 0.44, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, hammer, nameplate, name: '吹牛洛基' };
}

/**
 * =========================================================================
 * 12. 遺留之人（He Who Remains）：正常 1:7 成人比例
 *     深紫＋古金寬鬆多層長袍、神秘瀟灑微笑、掌心黃金 TemPad 與青蘋果
 * =========================================================================
 */
export function createHeWhoRemainsCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 1.01,
    proportion: 'adult',
    bodyWidthScale: 1.02,
    skinColor: 0x74472c,
    tunicColor: 0x3f244f, // 帝王紫古袍
    trimColor: 0xdca846,
    pantsColor: 0x261a2e,
    bootColor: 0x241816,
    capeColor: 0x291836,
    eyeColor: 0x3b281c,
    browColor: 0x161210,
    expression: 'grin',
    isShortTunic: false,
    armorMetalness: 0.26,
    armorRoughness: 0.42
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matHair = new THREE.MeshStandardMaterial({ color: 0x171416, roughness: 0.54 });

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.06, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    matHair
  );
  hair.scale.set(0.97, 1.08, 1.02);
  hair.position.set(0, hcY + R * 0.08, -R * 0.04);
  rig.headGroup.add(hair);

  // 俐落山羊鬍
  const goatee = new THREE.Mesh(new THREE.SphereGeometry(R * 0.28, 12, 10), matHair);
  goatee.scale.set(0.95, 0.85, 0.55);
  goatee.position.set(0, hcY - R * 0.54, R * 0.66);
  rig.headGroup.add(goatee);

  // 胸口古金綠寶石徽飾
  const brooch = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.05, 1),
    new THREE.MeshStandardMaterial({ color: 0x46e09c, emissive: 0x1ca66c, emissiveIntensity: 0.7, roughness: 0.2 })
  );
  brooch.position.set(0, rig.cfg.chestY + 0.04, rig.cfg.torsoR * 0.85);
  rig.pelvisGroup.add(brooch);

  // 右手青蘋果（名場面道具！）
  const apple = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x62cc46, roughness: 0.28 })
  );
  rig.attachToRightHand(apple, 0.03);

  // 左腕發光黃金超級 TemPad
  const masterTempad = buildTemPadMesh();
  rig.attachToLeftHand(masterTempad, 0.03);

  const setSitting = (sitting) => {
    rig.isSitting = sitting;
    if (sitting) {
      rig.pelvisGroup.position.set(0, -0.22, 0.14);
      rig.leftLeg.rotation.x = -1.42;
      rig.rightLeg.rotation.x = -1.42;
      rig.leftKnee.rotation.x = 1.42;
      rig.rightKnee.rotation.x = 1.42;
      rig.leftArm.rotation.x = -0.5;
      rig.rightArm.rotation.x = -0.6;
      rig.leftElbow.rotation.x = -0.6;
      rig.rightElbow.rotation.x = -0.7;
    } else {
      rig.pelvisGroup.position.set(0, 0, 0);
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftKnee.rotation.x = 0;
      rig.rightKnee.rotation.x = 0;
      rig.leftArm.rotation.x = 0;
      rig.rightArm.rotation.x = 0;
      rig.leftElbow.rotation.x = 0;
      rig.rightElbow.rotation.x = 0;
    }
  };

  const setFallen = (fallen) => {
    rig.isSitting = fallen;
    if (fallen) {
      rig.pelvisGroup.rotation.x = -Math.PI * 0.22;
      rig.pelvisGroup.position.set(0, -0.26, -0.05);
      rig.headGroup.rotation.x = 0.35;
      rig.leftArm.rotation.x = -0.2;
      rig.rightArm.rotation.x = -0.2;
    }
  };

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('遺留之人', '#b488ff');
    nameplate.position.set(0, rig.totalHeight + 0.38, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, setSitting, setFallen, nameplate, name: '遺留之人' };
}

/**
 * =========================================================================
 * 13. TVA 職員（凱西與行政科職員）：正常 1:7 比例、復古 70 年代棕黃辦公西裝
 * =========================================================================
 */
export function createTvaClerkCharacter(label = 'TVA 職員', variant = 0) {
  const palettes = [
    { tunic: 0x8a6d48, pants: 0x3b2f24, skin: 0xf1d2b6, hair: 0x1a1818 }, // 凱西
    { tunic: 0x6f553c, pants: 0x2e261f, skin: 0xf6dac4, hair: 0x5c422c },
    { tunic: 0x947952, pants: 0x3a3228, skin: 0x8f5b3c, hair: 0x181414 }
  ];
  const p = palettes[variant % palettes.length];

  const rig = buildHumanoid({
    scale: 0.98,
    proportion: 'adult',
    bodyWidthScale: 0.98,
    skinColor: p.skin,
    tunicColor: p.tunic,
    trimColor: 0xd47624,
    pantsColor: p.pants,
    bootColor: 0x261d17,
    eyeColor: 0x2c2420,
    browColor: p.hair,
    expression: 'gentle',
    isShortTunic: true,
    armorMetalness: 0.05,
    armorRoughness: 0.62
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matHair = new THREE.MeshStandardMaterial({ color: p.hair, roughness: 0.5 });
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.05, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    matHair
  );
  hair.scale.set(0.96, 1.08, 1.0);
  hair.position.set(0, hcY + R * 0.06, -R * 0.03);
  rig.headGroup.add(hair);

  // 棕橘領帶
  const tie = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.022, 0.24, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0xb8581a, roughness: 0.45 })
  );
  tie.scale.set(1.1, 1, 0.35);
  tie.position.set(0, rig.cfg.torsoY + 0.05, rig.cfg.torsoR * 0.83);
  rig.pelvisGroup.add(tie);

  let nameplate = null;
  if (label) {
    nameplate = createNameplate(label, '#e0a85c');
    nameplate.position.set(0, rig.totalHeight + 0.34, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, nameplate, name: label };
}

/**
 * =========================================================================
 * 14. 可剪除戰鬥變體敵人（場景四失控變體／被附身獵人 & 場景五總統洛基手下）
 *     支援血條、受擊閃爍、被挑撥內鬨變色、被剪除棒命中後橘光消散送進虛空！
 * =========================================================================
 */
export function createPrunableVariantEnemy(label = '失控變體', { variant = 0, isHunter = false } = {}) {
  const palettes = [
    { tunic: 0x2d4a3a, trim: 0xd9a838, pants: 0x202622, skin: 0xf0d2bc },
    { tunic: 0x423828, trim: 0xc28c38, pants: 0x24201c, skin: 0xdcb494 },
    { tunic: 0x263844, trim: 0x52c890, pants: 0x1b2228, skin: 0xf4dac6 },
    { tunic: 0x3b2c2a, trim: 0xd4943a, pants: 0x1e1c1a, skin: 0x8f5b3c }
  ];
  const p = palettes[variant % palettes.length];

  const rig = buildHumanoid({
    scale: 1.0,
    proportion: 'adult',
    bodyWidthScale: 1.03,
    skinColor: isHunter ? 0x322c28 : p.skin,
    tunicColor: isHunter ? 0x262220 : p.tunic,
    trimColor: isHunter ? 0x46f0a4 : p.trim,
    pantsColor: isHunter ? 0x1c1a18 : p.pants,
    bootColor: 0x1a1715,
    gloveColor: 0x1e1b18,
    eyeColor: isHunter ? 0x46ff9c : 0x28b874,
    browColor: 0x1c1816,
    expression: 'fierce',
    isShortTunic: true,
    armorMetalness: isHunter ? 0.5 : 0.28,
    armorRoughness: 0.38,
    hideEyes: isHunter
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  if (isHunter) {
    // 被希爾維附身的 TVA 獵人（綠光護目鏡！）
    const matArmor = new THREE.MeshStandardMaterial({ color: 0x2c2724, metalness: 0.55, roughness: 0.32 });
    const helm = new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 20, 16), matArmor);
    helm.scale.set(0.96, 1.08, 1.02);
    helm.position.set(0, hcY, 0);
    rig.headGroup.add(helm);

    const visor = new THREE.Mesh(
      new THREE.TorusGeometry(R * 0.96, R * 0.14, 10, 22, Math.PI * 0.65),
      new THREE.MeshStandardMaterial({ color: 0x62ffb2, emissive: 0x1ee880, emissiveIntensity: 1.8 })
    );
    visor.rotation.x = Math.PI / 2;
    visor.rotation.z = -Math.PI * 0.825;
    visor.position.set(0, hcY + R * 0.08, R * 0.12);
    rig.headGroup.add(visor);

    const stick = buildPruneStickMesh(0.92);
    rig.attachToRightHand(stick, 0.04);
  } else {
    // 虛空廢土洛基變體手下（各種克難金角頭環＋武器）
    const matHair = new THREE.MeshStandardMaterial({ color: 0x181920, roughness: 0.45 });
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(R * 1.05, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      matHair
    );
    hair.scale.set(0.96, 1.08, 1.0);
    hair.position.set(0, hcY + R * 0.06, -R * 0.04);
    rig.headGroup.add(hair);

    const matHorn = new THREE.MeshStandardMaterial({ color: 0xcfa43c, metalness: 0.72, roughness: 0.3 });
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.16, 10), matHorn);
      horn.position.set(side * R * 0.56, hcY + R * 0.96, R * 0.32);
      horn.rotation.z = side * -0.45;
      rig.headGroup.add(horn);
    }

    const blade = buildDaggerMesh(matHorn, 1.12, 0xdce4e6);
    rig.attachToRightHand(blade, 0.04);
  }

  const healthBar = createEnemyHealthBar(label, '#ff9c38', '#ff4d58');
  healthBar.sprite.position.set(0, rig.totalHeight + 0.42, 0);
  rig.root.add(healthBar.sprite);

  const fx = attachCombatAndPruneEffects(rig, { bar: healthBar, baseLabel: label });

  return {
    ...rig,
    name: label,
    healthBar,
    ...fx
  };
}

/**
 * 13. O.B.（烏洛波洛斯 / Ouroboros，參照 refs/tva-ob-workshop.jpg）：
 *     TVA 維修與研發部獨自堅守數百年的天才工程師——深棕工裝外套、格紋淺色襯衫、
 *     復古圓框眼鏡、蓬鬆黑棕短髮與溫和熱心神情（正常成人比例、圓潤精緻）。
 */
export function createOBCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 0.95,
    proportion: 'adult',
    bodyWidthScale: 0.96,
    skinColor: 0xf1d1b2,
    tunicColor: 0x6b3d22, // 暖深棕工裝維修外套
    trimColor: 0xd8c8a8, // 內搭淺色襯衫領
    pantsColor: 0x4b4236, // 復古卡其棕工裝褲
    bootColor: 0x2e231a,
    eyeColor: 0x2a1f18,
    browColor: 0x1c1814,
    expression: 'gentle',
    isShortTunic: true,
    armorMetalness: 0.06,
    armorRoughness: 0.62
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  // 復古蓬鬆黑棕中分微捲短髮
  const matHair = new THREE.MeshStandardMaterial({ color: 0x1d1916, roughness: 0.56 });
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.07, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    matHair
  );
  hairCap.scale.set(1.0, 1.08, 1.04);
  hairCap.position.set(0, hcY + R * 0.08, -R * 0.04);
  rig.headGroup.add(hairCap);

  for (const side of [-1, 1]) {
    const fluff = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.24, R * 0.42, 8, 12), matHair);
    fluff.position.set(side * R * 0.68, hcY + R * 0.55, R * 0.34);
    fluff.rotation.z = side * -0.55;
    fluff.rotation.x = 0.22;
    rig.headGroup.add(fluff);
  }

  // 標誌性復古圓框眼鏡
  const matFrame = new THREE.MeshStandardMaterial({ color: 0x2b2016, metalness: 0.48, roughness: 0.3 });
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.25, R * 0.032, 8, 18), matFrame);
    rim.position.set(side * R * 0.34, hcY + R * 0.05, R * 0.98);
    rig.headGroup.add(rim);
  }
  const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.025, R * 0.22, 4, 8), matFrame);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, hcY + R * 0.07, R * 0.99);
  rig.headGroup.add(bridge);

  // 胸口淺色襯衫領片與維修手冊胸袋筆
  const matShirt = new THREE.MeshStandardMaterial({ color: 0xefe6d2, roughness: 0.5 });
  const shirtV = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 6, 10), matShirt);
  shirtV.scale.set(1.1, 1, 0.35);
  shirtV.position.set(0, rig.cfg.chestY + 0.02, rig.cfg.torsoR * 0.78);
  rig.pelvisGroup.add(shirtV);

  const badge = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.024, 0.05, 6, 8),
    new THREE.MeshStandardMaterial({ color: 0xffb84d, emissive: 0xd97414, emissiveIntensity: 0.4 })
  );
  badge.position.set(-0.095, rig.cfg.chestY - 0.02, rig.cfg.torsoR * 0.85);
  rig.pelvisGroup.add(badge);

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('O.B.（維修與研發部）', '#ffc45c');
    nameplate.position.set(0, rig.totalHeight + 0.38, 0);
    rig.root.add(nameplate);
  }

  return { ...rig, nameplate, name: 'O.B.' };
}
