import * as THREE from 'three';

/**
 * 建立清晰繁體中文懸浮名牌精靈
 */
export function createNameplate(name, accentColor = '#f6d57a') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const x = 16;
  const y = 12;
  const w = 224;
  const h = 48;
  const r = 24;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = 'rgba(12, 16, 22, 0.82)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  ctx.font = 'bold 26px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbf5e6';
  ctx.fillText(name, canvas.width / 2, canvas.height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.45, 0.41, 1);
  return sprite;
}

/**
 * 建立 3D 頭頂血條精靈（供敵人／受控單位使用）
 */
export function createEnemyHealthBar(label = '冰霜巨人', barColorA = '#4ad6ff', barColorB = '#ff5b6a') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 68;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.65, 0.44, 1);

  let currentLabel = label;
  let colA = barColorA;
  let colB = barColorB;

  const updateBar = (ratio, newLabel = null, overrideColors = null) => {
    if (newLabel !== null) currentLabel = newLabel;
    if (overrideColors) {
      colA = overrideColors[0];
      colB = overrideColors[1];
    }
    const pct = Math.max(0, Math.min(1, ratio));
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.font = 'bold 20px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e4f6ff';
    ctx.strokeStyle = 'rgba(8, 14, 24, 0.92)';
    ctx.lineWidth = 4;
    ctx.strokeText(currentLabel, 128, 20);
    ctx.fillText(currentLabel, 128, 20);

    const bx = 28;
    const by = 38;
    const bw = 200;
    const bh = 16;
    ctx.fillStyle = 'rgba(10, 16, 26, 0.85)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.fill();

    if (pct > 0) {
      const grad = ctx.createLinearGradient(bx, by, bx + bw, by);
      grad.addColorStop(0, colA);
      grad.addColorStop(1, colB);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(bx + 2, by + 2, Math.max(6, (bw - 4) * pct), bh - 4, 6);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(170, 225, 255, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.stroke();

    texture.needsUpdate = true;
  };

  updateBar(1);
  return { sprite, updateBar };
}

/**
 * 精緻正常比例圓潤骨架建立器
 * - child: 8-12 歲正常兒童比例（頭身比約 1:5，總高約 1.37m）
 * - adult: 正常成人比例（頭身比約 1:7，高瘦優雅，總高約 1.87m）
 * - hero:  高壯戰士／英雄比例（頭身比約 1:7.2，總高約 1.99m）
 * - giant: 高大巨人比例（冰霜巨人／浩克，頭身比約 1:7.1，總高約 2.64m）
 *
 * 保留圓潤平滑著色、膠囊肢體＋球關節（含髖／膝／肩／肘二段關節），腳底嚴格貼齊 local y = 0。
 */
export function buildHumanoid({
  scale = 1.0,
  proportion = 'adult', // 'child' | 'adult' | 'hero' | 'giant'
  bodyWidthScale = 1.0,
  skinColor = 0xf6dcc6,
  tunicColor = 0x165e40,
  trimColor = 0xe8bc4c,
  pantsColor = 0x1e252c,
  bootColor = 0x261f1a,
  gloveColor = null,
  capeColor = null,
  eyeColor = 0x1ea362,
  browColor = 0x1d1a1a,
  expression = 'gentle', // 'sly' | 'gentle' | 'grin' | 'stern' | 'determined' | 'stoic' | 'fierce'
  isDress = false,
  isShortTunic = false,
  armorMetalness = 0.28,
  armorRoughness = 0.36,
  showCheeks = false,
  isEyepatchRight = false,
  hideEyes = false,
  barefoot = false
} = {}) {
  const presets = {
    child: {
      legPivotY: 0.62,
      thighLen: 0.29,
      kneeY: 0.33,
      bootHeight: 0.085,
      legX: 0.095,
      thighR: 0.056,
      shinR: 0.045,
      pelvisY: 0.65,
      waistY: 0.74,
      torsoY: 0.87,
      torsoR: 0.132,
      torsoLen: 0.20,
      chestY: 0.94,
      collarY: 1.03,
      armPivotY: 0.99,
      armX: 0.18,
      upperArmR: 0.041,
      upperArmLen: 0.19,
      forearmR: 0.035,
      forearmLen: 0.18,
      handR: 0.042,
      headPivotY: 1.045,
      neckLen: 0.082,
      neckR: 0.046,
      headRadius: 0.128,
      headScaleX: 0.92,
      headScaleY: 1.06,
      headScaleZ: 0.96,
      headCenterY: 0.192,
      totalHeight: 1.37
    },
    adult: {
      legPivotY: 0.93,
      thighLen: 0.44,
      kneeY: 0.49,
      bootHeight: 0.10,
      legX: 0.108,
      thighR: 0.068,
      shinR: 0.052,
      pelvisY: 0.96,
      waistY: 1.09,
      torsoY: 1.28,
      torsoR: 0.152,
      torsoLen: 0.29,
      chestY: 1.37,
      collarY: 1.51,
      armPivotY: 1.46,
      armX: 0.215,
      upperArmR: 0.048,
      upperArmLen: 0.28,
      forearmR: 0.040,
      forearmLen: 0.27,
      handR: 0.047,
      headPivotY: 1.53,
      neckLen: 0.105,
      neckR: 0.054,
      headRadius: 0.124,
      headScaleX: 0.90,
      headScaleY: 1.08,
      headScaleZ: 0.95,
      headCenterY: 0.206,
      totalHeight: 1.87
    },
    hero: {
      legPivotY: 0.98,
      thighLen: 0.46,
      kneeY: 0.52,
      bootHeight: 0.11,
      legX: 0.128,
      thighR: 0.082,
      shinR: 0.062,
      pelvisY: 1.02,
      waistY: 1.16,
      torsoY: 1.37,
      torsoR: 0.184,
      torsoLen: 0.32,
      chestY: 1.47,
      collarY: 1.62,
      armPivotY: 1.56,
      armX: 0.262,
      upperArmR: 0.062,
      upperArmLen: 0.30,
      forearmR: 0.051,
      forearmLen: 0.28,
      handR: 0.055,
      headPivotY: 1.64,
      neckLen: 0.11,
      neckR: 0.064,
      headRadius: 0.128,
      headScaleX: 0.92,
      headScaleY: 1.08,
      headScaleZ: 0.96,
      headCenterY: 0.212,
      totalHeight: 1.99
    },
    giant: {
      legPivotY: 1.28,
      thighLen: 0.60,
      kneeY: 0.68,
      bootHeight: 0.14,
      legX: 0.185,
      thighR: 0.122,
      shinR: 0.094,
      pelvisY: 1.33,
      waistY: 1.52,
      torsoY: 1.81,
      torsoR: 0.270,
      torsoLen: 0.42,
      chestY: 1.95,
      collarY: 2.15,
      armPivotY: 2.06,
      armX: 0.385,
      upperArmR: 0.096,
      upperArmLen: 0.42,
      forearmR: 0.082,
      forearmLen: 0.40,
      handR: 0.092,
      headPivotY: 2.18,
      neckLen: 0.13,
      neckR: 0.095,
      headRadius: 0.172,
      headScaleX: 0.93,
      headScaleY: 1.08,
      headScaleZ: 0.97,
      headCenterY: 0.272,
      totalHeight: 2.64
    }
  };

  const baseCfg = presets[proportion] || presets.adult;
  const cfg = {
    ...baseCfg,
    bodyWidthScale,
    armX: baseCfg.armX * (0.6 + 0.4 * bodyWidthScale)
  };

  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(scale);
  root.add(bodyRoot);

  // 平滑精緻 PBR 材質
  const matSkin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.46, metalness: 0.04 });
  const matTunic = new THREE.MeshStandardMaterial({
    color: tunicColor,
    roughness: armorRoughness,
    metalness: armorMetalness
  });
  const matTrim = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.22, metalness: 0.82 });
  const matPants = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.56, metalness: 0.06 });
  const matBoot = new THREE.MeshStandardMaterial({
    color: barefoot ? skinColor : bootColor,
    roughness: barefoot ? 0.48 : 0.38,
    metalness: barefoot ? 0.03 : 0.18
  });
  const matHand = gloveColor !== null
    ? new THREE.MeshStandardMaterial({ color: gloveColor, roughness: 0.42, metalness: 0.22 })
    : matSkin;

  const matEyeWhite = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.18, metalness: 0.04 });
  const matIris = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: eyeColor,
    emissiveIntensity: 0.18,
    roughness: 0.14,
    metalness: 0.14
  });
  const matPupil = new THREE.MeshStandardMaterial({ color: 0x0b1016, roughness: 0.1, metalness: 0.1 });
  const matHighlight = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const matBrow = new THREE.MeshStandardMaterial({ color: browColor, roughness: 0.44, metalness: 0.06 });
  const matMouth = new THREE.MeshStandardMaterial({ color: 0x944848, roughness: 0.42, metalness: 0.04 });
  const matLash = new THREE.MeshStandardMaterial({ color: 0x18151c, roughness: 0.35 });

  const skinMeshes = [];

  const pelvisGroup = new THREE.Group();
  bodyRoot.add(pelvisGroup);

  // ==================== 二段式正常比例雙腿（髖球＋大腿＋膝球＋小腿＋圓潤靴，嚴格貼地 y = 0） ====================
  const bootHalfH = cfg.bootHeight * 0.5;
  const bootCenterLocalY = -cfg.kneeY + bootHalfH;
  const shinSpan = Math.max(0.08, cfg.kneeY - cfg.bootHeight * 0.72);

  const makeLeg = (xOffset) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, cfg.legPivotY, 0);

    // 髖球關節
    const hipBall = new THREE.Mesh(new THREE.SphereGeometry(cfg.thighR * 1.06, 16, 14), matPants);
    hipBall.castShadow = true;
    legPivot.add(hipBall);

    // 大腿膠囊
    const thighCapLen = Math.max(0.02, cfg.thighLen - cfg.thighR * 1.35);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(cfg.thighR, thighCapLen, 10, 18), matPants);
    thigh.position.y = -cfg.thighLen * 0.5;
    thigh.castShadow = true;
    legPivot.add(thigh);

    // 膝關節組
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -cfg.thighLen, 0);
    legPivot.add(kneePivot);

    const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(cfg.shinR * 1.08, 16, 14), matPants);
    kneeBall.castShadow = true;
    kneePivot.add(kneeBall);

    // 小腿膠囊（下半段可做靴筒）
    const shinCapLen = Math.max(0.02, shinSpan - cfg.shinR * 1.3);
    const shinMat = barefoot ? matSkin : matBoot;
    const upperShinLen = shinSpan * 0.42;
    const upperShin = new THREE.Mesh(
      new THREE.CapsuleGeometry(cfg.shinR * 1.02, Math.max(0.02, upperShinLen - cfg.shinR), 8, 16),
      matPants
    );
    upperShin.position.y = -upperShinLen * 0.5;
    upperShin.castShadow = true;
    kneePivot.add(upperShin);

    const lowerShin = new THREE.Mesh(
      new THREE.CapsuleGeometry(cfg.shinR * 0.96, Math.max(0.02, shinCapLen * 0.65), 10, 16),
      shinMat
    );
    lowerShin.position.y = -(upperShinLen * 0.65 + shinSpan * 0.42);
    lowerShin.castShadow = true;
    kneePivot.add(lowerShin);
    if (barefoot) skinMeshes.push(lowerShin);

    // 靴環金飾（若非赤腳）
    if (!barefoot) {
      const bootCuff = new THREE.Mesh(
        new THREE.TorusGeometry(cfg.shinR * 1.05, Math.max(0.01, cfg.shinR * 0.22), 8, 18),
        matTrim
      );
      bootCuff.rotation.x = Math.PI / 2;
      bootCuff.position.y = -upperShinLen * 0.92;
      kneePivot.add(bootCuff);
    }

    // 圓潤流線靴子／腳掌（底部精準貼齊 local y = -cfg.kneeY → world y = 0）
    const footLen = cfg.bootHeight * 2.15;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(bootHalfH, 18, 16), matBoot);
    foot.scale.set(1.12, 1.0, footLen / (bootHalfH * 2));
    foot.position.set(0, bootCenterLocalY, cfg.bootHeight * 0.42);
    foot.castShadow = true;
    foot.receiveShadow = true;
    kneePivot.add(foot);
    if (barefoot) skinMeshes.push(foot);

    legPivot.userData.kneePivot = kneePivot;
    pelvisGroup.add(legPivot);
    return { legPivot, kneePivot };
  };

  const leftLegPack = makeLeg(-cfg.legX);
  const rightLegPack = makeLeg(cfg.legX);
  const leftLeg = leftLegPack.legPivot;
  const rightLeg = rightLegPack.legPivot;
  const leftKnee = leftLegPack.kneePivot;
  const rightKnee = rightLegPack.kneePivot;

  // ==================== 優雅流線軀幹與骨盆 ====================
  const pelvisMesh = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.torsoR * 0.96, 22, 18),
    matPants
  );
  pelvisMesh.scale.set(cfg.bodyWidthScale * 1.02, 0.72, 0.82);
  pelvisMesh.position.y = cfg.pelvisY;
  pelvisMesh.castShadow = true;
  pelvisGroup.add(pelvisMesh);

  // 主軀幹膠囊
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(cfg.torsoR, cfg.torsoLen, 14, 24), matTunic);
  torso.scale.set(cfg.bodyWidthScale, 1.0, 0.78);
  torso.position.y = cfg.torsoY;
  torso.castShadow = true;
  torso.receiveShadow = true;
  pelvisGroup.add(torso);

  // 上胸立體修型（讓身形有自然的肩寬與胸廓）
  const chest = new THREE.Mesh(new THREE.SphereGeometry(cfg.torsoR * 1.08, 22, 18), matTunic);
  chest.scale.set(cfg.bodyWidthScale * 1.12, 0.82, 0.84);
  chest.position.set(0, cfg.chestY, 0.01);
  chest.castShadow = true;
  pelvisGroup.add(chest);

  if (isDress) {
    // 優雅流線長裙（LatheGeometry 垂墜裙擺，下擺貼近地面不漂浮）
    const topY = cfg.waistY + 0.08;
    const hemR = cfg.torsoR * 2.25;
    const dressPoints = [
      new THREE.Vector2(hemR, 0.025),
      new THREE.Vector2(hemR * 0.84, topY * 0.34),
      new THREE.Vector2(hemR * 0.64, topY * 0.68),
      new THREE.Vector2(cfg.torsoR * 1.02, topY * 0.92),
      new THREE.Vector2(cfg.torsoR * 0.94, topY)
    ];
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(dressPoints, 34), matTunic);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    pelvisGroup.add(skirt);

    const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(hemR * 0.99, 0.02, 12, 38), matTrim);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.y = 0.04;
    pelvisGroup.add(hemTrim);
  } else if (!isShortTunic) {
    // 修長戰袍／外套下襬（大腿中上段長度，保留修長腿部視覺）
    const skirtH = cfg.thighLen * 0.74;
    const tunicSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(cfg.torsoR * 0.92, cfg.torsoR * 1.22, skirtH, 28),
      matTunic
    );
    tunicSkirt.position.y = cfg.waistY - skirtH * 0.52;
    tunicSkirt.scale.set(cfg.bodyWidthScale, 1, 0.82);
    tunicSkirt.castShadow = true;
    pelvisGroup.add(tunicSkirt);

    const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(cfg.torsoR * 1.21, 0.014, 10, 30), matTrim);
    skirtTrim.rotation.x = Math.PI / 2;
    skirtTrim.scale.set(cfg.bodyWidthScale, 0.82, 1);
    skirtTrim.position.y = cfg.waistY - skirtH;
    pelvisGroup.add(skirtTrim);
  }

  // 腰帶與圓潤帶扣
  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(cfg.torsoR * 0.99, Math.max(0.018, cfg.torsoR * 0.14), 12, 28),
    matTrim
  );
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(cfg.bodyWidthScale, 0.82, 1);
  belt.position.y = cfg.waistY;
  pelvisGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.SphereGeometry(cfg.torsoR * 0.22, 14, 14), matTrim);
  buckle.scale.set(1.25, 0.95, 0.5);
  buckle.position.set(0, cfg.waistY, cfg.torsoR * 0.82);
  pelvisGroup.add(buckle);

  // 領環
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(cfg.neckR * 1.52, Math.max(0.016, cfg.neckR * 0.28), 12, 26),
    matTrim
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = cfg.collarY;
  pelvisGroup.add(collar);

  // ==================== 二段式正常比例雙臂（肩球＋上臂＋肘球＋前臂＋手掌） ====================
  const makeArm = (xOffset) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, cfg.armPivotY, 0);

    // 圓潤球形肩關節
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(cfg.upperArmR * 1.32, 16, 16), matTunic);
    shoulder.castShadow = true;
    armPivot.add(shoulder);

    // 上臂膠囊
    const uaCapLen = Math.max(0.02, cfg.upperArmLen - cfg.upperArmR * 1.3);
    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(cfg.upperArmR, uaCapLen, 10, 16), matTunic);
    upperArm.position.y = -cfg.upperArmLen * 0.5;
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    // 肘關節組
    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -cfg.upperArmLen, 0);
    armPivot.add(elbowPivot);

    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(cfg.forearmR * 1.08, 14, 14), matTunic);
    elbowBall.castShadow = true;
    elbowPivot.add(elbowBall);

    // 前臂膠囊
    const faCapLen = Math.max(0.02, cfg.forearmLen - cfg.forearmR * 1.3);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(cfg.forearmR, faCapLen, 10, 16), matTunic);
    forearm.position.y = -cfg.forearmLen * 0.5;
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    // 袖口金飾
    const cuffY = -cfg.forearmLen * 0.9;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(cfg.forearmR * 1.08, cfg.forearmR * 0.28, 10, 18), matTrim);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = cuffY;
    elbowPivot.add(cuff);

    // 圓潤手掌
    const localHandY = -(cfg.forearmLen + cfg.handR * 0.7);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(cfg.handR, 16, 16), matHand);
    hand.scale.set(0.82, 1.15, 0.92);
    hand.position.y = localHandY;
    hand.castShadow = true;
    elbowPivot.add(hand);
    if (gloveColor === null) skinMeshes.push(hand);

    elbowPivot.userData.handY = localHandY;
    armPivot.userData.elbowPivot = elbowPivot;
    armPivot.userData.handY = localHandY - cfg.upperArmLen;

    pelvisGroup.add(armPivot);
    return { armPivot, elbowPivot };
  };

  const leftArmPack = makeArm(-cfg.armX);
  const rightArmPack = makeArm(cfg.armX);
  const leftArm = leftArmPack.armPivot;
  const rightArm = rightArmPack.armPivot;
  const leftElbow = leftArmPack.elbowPivot;
  const rightElbow = rightArmPack.elbowPivot;

  const attachToLeftHand = (obj, offsetZ = 0.03) => {
    obj.position.set(0, leftElbow.userData.handY, offsetZ);
    leftElbow.add(obj);
  };
  const attachToRightHand = (obj, offsetZ = 0.03) => {
    obj.position.set(0, rightElbow.userData.handY, offsetZ);
    rightElbow.add(obj);
  };

  // ==================== 飄逸弧面披風（掛於肩領處，繞背垂墜） ====================
  let cape = null;
  if (capeColor !== null) {
    const matCape = new THREE.MeshStandardMaterial({
      color: capeColor,
      roughness: 0.56,
      metalness: 0.08,
      side: THREE.DoubleSide
    });
    const capeGroup = new THREE.Group();
    capeGroup.position.set(0, cfg.collarY - 0.02, -cfg.torsoR * 0.35);

    const dropLen = cfg.collarY - 0.14;
    const capePts = [
      new THREE.Vector2(cfg.torsoR * 0.95, 0),
      new THREE.Vector2(cfg.torsoR * 1.38, -dropLen * 0.32),
      new THREE.Vector2(cfg.torsoR * 1.72, -dropLen * 0.68),
      new THREE.Vector2(cfg.torsoR * 2.02, -dropLen)
    ];
    const capeGeo = new THREE.LatheGeometry(capePts, 20, Math.PI * 0.72, Math.PI * 0.56);
    const capeMesh = new THREE.Mesh(capeGeo, matCape);
    capeMesh.castShadow = true;
    capeGroup.add(capeMesh);
    pelvisGroup.add(capeGroup);
    cape = capeGroup;
  }

  // ==================== 精緻正常比例頭部與五官 ====================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, cfg.headPivotY, 0);
  pelvisGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(cfg.neckR * 0.88, cfg.neckR * 1.04, cfg.neckLen, 18), matSkin);
  neck.position.y = cfg.neckLen * 0.45;
  neck.castShadow = true;
  headGroup.add(neck);
  skinMeshes.push(neck);

  const R = cfg.headRadius;
  const hcY = cfg.headCenterY;
  const head = new THREE.Mesh(new THREE.SphereGeometry(R, 30, 26), matSkin);
  head.scale.set(cfg.headScaleX, cfg.headScaleY, cfg.headScaleZ);
  head.position.y = hcY;
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);
  skinMeshes.push(head);

  // 柔和下巴輪廓修型（消除正圓球感，呈現精緻鵝蛋臉）
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(R * 0.62, 20, 16), matSkin);
  jaw.scale.set(0.84, 0.82, 0.84);
  jaw.position.set(0, hcY - R * 0.52, R * 0.24);
  headGroup.add(jaw);
  skinMeshes.push(jaw);

  // 精緻雙耳
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(R * 0.16, 12, 12), matSkin);
    ear.scale.set(0.52, 1.15, 0.72);
    ear.position.set(side * R * 0.88, hcY - R * 0.02, -R * 0.02);
    headGroup.add(ear);
    skinMeshes.push(ear);
  }

  // 正常比例精緻雙眼（自然杏眼比例，白眼球＋彩色虹膜＋瞳孔＋細緻高光，絕非 Q版大眼）
  const eyeGroups = [];
  if (!hideEyes) {
    for (const side of [-1, 1]) {
      const isRightEye = side === -1; // 面向 +Z，角色右眼於 -X
      if (isEyepatchRight && isRightEye) {
        continue;
      }

      const eyeAnchor = new THREE.Group();
      eyeAnchor.position.set(side * R * 0.34, hcY + R * 0.05, R * 0.86);
      eyeAnchor.rotation.y = side * 0.22;
      headGroup.add(eyeAnchor);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(R * 0.112, 16, 14), matEyeWhite);
      sclera.scale.set(1.24, 0.76, 0.42);
      eyeAnchor.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(R * 0.074, 16, 14), matIris);
      iris.scale.set(1.0, 0.94, 0.36);
      iris.position.set(0, 0, R * 0.028);
      eyeAnchor.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(R * 0.042, 12, 12), matPupil);
      pupil.scale.set(1.0, 0.94, 0.32);
      pupil.position.set(0, 0, R * 0.046);
      eyeAnchor.add(pupil);

      const hl = new THREE.Mesh(new THREE.SphereGeometry(R * 0.018, 8, 8), matHighlight);
      hl.position.set(R * 0.024, R * 0.022, R * 0.058);
      eyeAnchor.add(hl);

      const lash = new THREE.Mesh(
        new THREE.TorusGeometry(R * 0.118, R * 0.013, 8, 18, Math.PI * 0.78),
        matLash
      );
      lash.scale.set(1.12, 0.65, 1);
      lash.rotation.z = Math.PI * 0.11;
      lash.position.set(0, R * 0.02, R * 0.018);
      eyeAnchor.add(lash);

      eyeGroups.push(eyeAnchor);
    }

    // 自然立體眉毛
    for (const side of [-1, 1]) {
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.022, R * 0.17, 6, 10), matBrow);
      brow.rotation.z = Math.PI / 2;
      let browY = hcY + R * 0.21;
      let tilt = 0;

      if (expression === 'sly') {
        browY = side === 1 ? hcY + R * 0.24 : hcY + R * 0.195;
        tilt = side === 1 ? -0.22 : -0.14;
      } else if (expression === 'fierce') {
        browY = hcY + R * 0.19;
        tilt = side * 0.32;
      } else if (expression === 'stern') {
        browY = hcY + R * 0.20;
        tilt = side * 0.18;
      } else if (expression === 'grin' || expression === 'determined') {
        browY = hcY + R * 0.215;
        tilt = side * 0.08;
      } else {
        browY = hcY + R * 0.22;
        tilt = side * -0.06;
      }

      brow.rotation.z += tilt;
      brow.rotation.y = side * 0.22;
      brow.position.set(side * R * 0.34, browY, R * 0.87);
      headGroup.add(brow);
    }
  }

  // 精緻鼻樑與鼻尖
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.042, R * 0.12, 8, 12), matSkin);
  nose.rotation.x = -0.22;
  nose.position.set(0, hcY - R * 0.13, R * 0.92);
  headGroup.add(nose);
  skinMeshes.push(nose);

  if (showCheeks) {
    const matBlush = new THREE.MeshStandardMaterial({
      color: 0xf09292,
      transparent: true,
      opacity: 0.16,
      roughness: 0.65
    });
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(R * 0.085, 10, 10), matBlush);
      cheek.scale.set(1.2, 0.65, 0.3);
      cheek.position.set(side * R * 0.46, hcY - R * 0.17, R * 0.76);
      cheek.rotation.y = side * 0.48;
      headGroup.add(cheek);
    }
  }

  // 嘴巴
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, hcY - R * 0.40, R * 0.855);
  headGroup.add(mouthGroup);

  if (!hideEyes) {
    if (expression === 'sly') {
      const slyCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-R * 0.16, -R * 0.01, -R * 0.02),
        new THREE.Vector3(-R * 0.04, -R * 0.032, 0.01),
        new THREE.Vector3(R * 0.09, -R * 0.005, 0.006),
        new THREE.Vector3(R * 0.19, R * 0.068, -R * 0.02)
      ]);
      mouthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(slyCurve, 16, R * 0.02, 8, false), matMouth));
    } else if (expression === 'grin') {
      const grinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-R * 0.17, R * 0.028, -R * 0.03),
        new THREE.Vector3(0, -R * 0.035, 0.01),
        new THREE.Vector3(R * 0.17, R * 0.028, -R * 0.03)
      ]);
      mouthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(grinCurve, 16, R * 0.022, 8, false), matMouth));
    } else if (expression === 'fierce') {
      const fierceCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-R * 0.19, -R * 0.045, -R * 0.03),
        new THREE.Vector3(0, R * 0.025, 0.01),
        new THREE.Vector3(R * 0.19, -R * 0.045, -R * 0.03)
      ]);
      const fierceMat = new THREE.MeshStandardMaterial({ color: 0x162436, roughness: 0.4 });
      mouthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(fierceCurve, 14, R * 0.028, 8, false), fierceMat));
    } else if (expression === 'stern' || expression === 'stoic') {
      const stoicMouth = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.018, R * 0.18, 6, 10), matMouth);
      stoicMouth.rotation.z = Math.PI / 2;
      mouthGroup.add(stoicMouth);
    } else {
      const smileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-R * 0.14, R * 0.02, -R * 0.02),
        new THREE.Vector3(0, -R * 0.028, 0.008),
        new THREE.Vector3(R * 0.14, R * 0.02, -R * 0.02)
      ]);
      mouthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 14, R * 0.018, 8, false), matMouth));
    }
  }

  const rig = {
    root,
    bodyRoot,
    pelvisGroup,
    headGroup,
    leftArm,
    rightArm,
    leftElbow,
    rightElbow,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    cape,
    scale,
    cfg,
    totalHeight: cfg.totalHeight * scale,
    matSkin,
    matIris,
    matTrim,
    matTunic,
    skinMeshes,
    eyeGroups,
    attachToLeftHand,
    attachToRightHand,
    isSitting: false,
    isKneeling: false,
    isChibi: false
  };

  rig.setKneeling = (kneeling) => {
    rig.isKneeling = kneeling;
    if (kneeling) {
      rig.pelvisGroup.position.set(0, -cfg.kneeY * 0.49, 0);
      rig.pelvisGroup.rotation.set(0.08, 0, 0);
      rig.leftLeg.rotation.x = -1.22;
      rig.leftKnee.rotation.x = 1.32;
      rig.rightLeg.rotation.x = 0.22;
      rig.rightKnee.rotation.x = 1.48;
      rig.leftArm.rotation.set(-0.48, 0, 0.12);
      rig.rightArm.rotation.set(-0.48, 0, -0.12);
      rig.leftElbow.rotation.x = -0.65;
      rig.rightElbow.rotation.x = -0.65;
      rig.headGroup.rotation.x = 0.34;
    } else {
      rig.pelvisGroup.position.set(0, 0, 0);
      rig.pelvisGroup.rotation.set(0, 0, 0);
      rig.leftLeg.rotation.x = 0;
      rig.leftKnee.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.rightKnee.rotation.x = 0;
      rig.leftArm.rotation.set(0, 0, 0);
      rig.rightArm.rotation.set(0, 0, 0);
      rig.leftElbow.rotation.x = 0;
      rig.rightElbow.rotation.x = 0;
      rig.headGroup.rotation.x = 0;
    }
  };

  return rig;
}

/**
 * 輔助：打造洛基經典後梳烏黑秀髮（正常比例流線髮型）
 */
function attachLokiHair(headGroup, R, hcY, isAdult = false) {
  const matHair = new THREE.MeshStandardMaterial({ color: 0x131620, roughness: 0.32, metalness: 0.2 });
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.05, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
    matHair
  );
  hairCap.scale.set(0.95, 1.08, 1.0);
  hairCap.position.set(0, hcY + R * 0.06, -R * 0.06);
  hairCap.rotation.x = -0.16;
  hairCap.castShadow = true;
  hairGroup.add(hairCap);

  // 後梳波浪立體髮絲
  const waveOffsets = [-0.46, -0.23, 0, 0.23, 0.46];
  waveOffsets.forEach((ox, idx) => {
    const centerBoost = 1 - Math.abs(ox) * 0.42;
    const wave = new THREE.Mesh(
      new THREE.CapsuleGeometry(R * 0.175 * centerBoost, R * 0.85, 10, 14),
      matHair
    );
    wave.position.set(
      ox * R * 0.86,
      hcY + R * (0.76 - Math.abs(ox) * 0.24),
      -R * (0.04 + (idx % 2) * 0.04)
    );
    wave.rotation.x = Math.PI * 0.46;
    wave.rotation.y = ox * -0.32;
    wave.castShadow = true;
    hairGroup.add(wave);
  });

  // 後頸及肩優雅烏黑長髮
  const backLen = isAdult ? R * 1.45 : R * 0.92;
  for (let i = -2; i <= 2; i++) {
    const strand = new THREE.Mesh(
      new THREE.CapsuleGeometry(R * (0.20 - Math.abs(i) * 0.022), backLen, 10, 14),
      matHair
    );
    strand.position.set(i * R * 0.24, hcY - R * (isAdult ? 0.48 : 0.28), -R * (0.78 - Math.abs(i) * 0.06));
    strand.rotation.x = 0.18;
    strand.rotation.z = i * -0.08;
    strand.castShadow = true;
    hairGroup.add(strand);
  }

  for (const side of [-1, 1]) {
    const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.13, R * (isAdult ? 0.72 : 0.48), 8, 12), matHair);
    sideLock.position.set(side * R * 0.82, hcY - R * 0.18, -R * 0.12);
    sideLock.rotation.z = side * -0.14;
    sideLock.rotation.x = 0.2;
    hairGroup.add(sideLock);
  }

  return hairGroup;
}

/**
 * 輔助：打造精巧匕首（腰間或手持）
 */
export function buildDaggerMesh(matTrim, scale = 1.0, bladeTint = 0xdff2f6) {
  const g = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: bladeTint,
    emissive: 0x165e40,
    emissiveIntensity: 0.18,
    metalness: 0.88,
    roughness: 0.16
  });

  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.032 * scale, 0.34 * scale, 14), bladeMat);
  blade.scale.set(0.42, 1, 1.15);
  blade.rotation.x = Math.PI / 2;
  blade.position.set(0, 0, 0.22 * scale);
  g.add(blade);

  const guard = new THREE.Mesh(new THREE.CapsuleGeometry(0.016 * scale, 0.11 * scale, 6, 10), matTrim);
  guard.rotation.z = Math.PI / 2;
  guard.position.set(0, 0, 0.06 * scale);
  g.add(guard);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * scale, 0.02 * scale, 0.12 * scale, 12), matTrim);
  hilt.rotation.x = Math.PI / 2;
  hilt.position.set(0, 0, -0.01 * scale);
  g.add(hilt);

  const pommel = new THREE.Mesh(
    new THREE.SphereGeometry(0.025 * scale, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x3be096, emissive: 0x1ea866, emissiveIntensity: 0.45, roughness: 0.2 })
  );
  pommel.position.set(0, 0, -0.08 * scale);
  g.add(pommel);

  return g;
}

/**
 * 輔助：打造第三章奇塔瑞心靈權杖（Chitauri Scepter，鑲嵌發光藍色心靈寶石）
 */
export function buildMindScepterMesh(matGold) {
  const g = new THREE.Group();
  const matSteel = new THREE.MeshStandardMaterial({ color: 0xaab6c6, metalness: 0.86, roughness: 0.22 });
  const matGem = new THREE.MeshStandardMaterial({
    color: 0x6ae2ff,
    emissive: 0x1ea8ff,
    emissiveIntensity: 1.55,
    roughness: 0.1,
    metalness: 0.25
  });

  // 細長金屬長杖（沿 Z 軸略前傾方便持握）
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.52, 14), matGold);
  shaft.position.y = 0.18;
  shaft.castShadow = true;
  g.add(shaft);

  // 權杖尾端金飾尖
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.16, 12), matGold);
  tail.rotation.x = Math.PI;
  tail.position.y = -0.64;
  g.add(tail);

  // 權杖頂部彎月形銀金雙刃框
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.02;
  g.add(headGroup);

  const bladeCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.1, 0),
    new THREE.Vector3(0, 0.06, 0.12),
    new THREE.Vector3(0, 0.28, 0.18),
    new THREE.Vector3(0, 0.48, 0.05)
  ]);
  const blade1 = new THREE.Mesh(new THREE.TubeGeometry(bladeCurve1, 18, 0.024, 10, false), matSteel);
  headGroup.add(blade1);

  const bladeCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.06, 0),
    new THREE.Vector3(0, 0.1, -0.09),
    new THREE.Vector3(0, 0.34, -0.14),
    new THREE.Vector3(0, 0.56, -0.02)
  ]);
  const blade2 = new THREE.Mesh(new THREE.TubeGeometry(bladeCurve2, 18, 0.022, 10, false), matGold);
  headGroup.add(blade2);

  // 雙側弧形護爪
  for (const sx of [-1, 1]) {
    const prong = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 8, 18, Math.PI), matGold);
    prong.rotation.y = Math.PI / 2;
    prong.position.set(sx * 0.055, 0.12, 0.02);
    headGroup.add(prong);
  }

  // 發光心靈寶石（水滴藍寶石核心＋光暈）
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 2), matGem);
  gem.scale.set(0.75, 1.32, 0.75);
  gem.position.set(0, 0.14, 0.02);
  headGroup.add(gem);

  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x52d8ff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });
  const gemAura = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), auraMat);
  gemAura.position.copy(gem.position);
  headGroup.add(gemAura);

  g.userData.matGem = matGem;
  g.userData.auraMat = auraMat;
  g.userData.gemAura = gemAura;
  return g;
}

/**
 * 1. 小洛基（第一章主角：8-12 歲正常兒童比例、頭身比約 1:5、黑髮後梳、
 *    正常大小綠眼睛、狡猾笑容、綠小王子服＋金飾邊＋深綠披風＋小金頭環＋腰間小匕首）
 */
export function createLokiCharacter() {
  const rig = buildHumanoid({
    scale: 1.0,
    proportion: 'child',
    bodyWidthScale: 0.96,
    skinColor: 0xf9e3d2,
    tunicColor: 0x146444,
    trimColor: 0xedc050,
    pantsColor: 0x172420,
    bootColor: 0x1e2022,
    capeColor: 0x0b422b,
    eyeColor: 0x1eb86a,
    browColor: 0x151822,
    expression: 'sly',
    armorMetalness: 0.26,
    armorRoughness: 0.36,
    showCheeks: true
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  attachLokiHair(rig.headGroup, R, hcY, false);

  // 小金色頭環＋額心翡翠寶石（不戴大彎角頭盔）
  const circlet = new THREE.Mesh(new THREE.TorusGeometry(R * 1.02, 0.014, 10, 32), rig.matTrim);
  circlet.scale.set(0.95, 1.0, 1.0);
  circlet.rotation.x = Math.PI / 2 - 0.14;
  circlet.position.set(0, hcY + R * 0.46, -R * 0.01);
  rig.headGroup.add(circlet);

  const circletGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.026, 1),
    new THREE.MeshStandardMaterial({
      color: 0x45f2a2,
      emissive: 0x1bb872,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.3
    })
  );
  circletGem.scale.set(0.85, 1.25, 0.55);
  circletGem.position.set(0, hcY + R * 0.42, R * 0.99);
  rig.headGroup.add(circletGem);

  // 小王子服胸飾 V 紋與披風金扣
  const chestV = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 10, 22, Math.PI), rig.matTrim);
  chestV.rotation.z = Math.PI;
  chestV.position.set(0, rig.cfg.chestY - 0.02, rig.cfg.torsoR * 0.85);
  rig.pelvisGroup.add(chestV);

  const capeClasp = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), rig.matTrim);
  capeClasp.position.set(0, rig.cfg.collarY - 0.02, rig.cfg.torsoR * 0.68);
  rig.pelvisGroup.add(capeClasp);

  // 腰間常駐小匕首
  const waistDagger = buildDaggerMesh(rig.matTrim, 0.72, 0xd8ecee);
  waistDagger.position.set(-0.14, rig.cfg.waistY - 0.02, 0.06);
  waistDagger.rotation.set(0.65, 0.45, -0.35);
  rig.pelvisGroup.add(waistDagger);

  // 手持惡作劇小匕首（變蛇捅索爾時亮出）
  const daggerGroup = buildDaggerMesh(rig.matTrim, 0.9, 0xe2f5f7);
  daggerGroup.visible = false;
  rig.attachToRightHand(daggerGroup, 0.03);

  // 變蛇型態（圓潤流線翡翠金蛇，貼地扭動滑行）
  const snakeGroup = new THREE.Group();
  snakeGroup.visible = false;
  rig.root.add(snakeGroup);

  const matSnakeGreen = new THREE.MeshStandardMaterial({ color: 0x1ea86a, roughness: 0.28, metalness: 0.22 });
  const matSnakeGold = new THREE.MeshStandardMaterial({ color: 0xedc050, roughness: 0.26, metalness: 0.68 });
  const matSnakeEye = new THREE.MeshStandardMaterial({
    color: 0xffe45e,
    emissive: 0xffb822,
    emissiveIntensity: 0.85,
    roughness: 0.14
  });
  const matTongue = new THREE.MeshStandardMaterial({ color: 0xd93848, roughness: 0.4 });

  const snakeSegments = [];
  const segCount = 8;
  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1);
    const radius = i === 0 ? 0.145 : 0.12 * (1 - t * 0.65);
    const seg = new THREE.Group();
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 18, 16),
      i % 2 === 0 ? matSnakeGreen : matSnakeGold
    );
    sphere.scale.set(1.06, 0.84, i === 0 ? 1.38 : 1.35);
    sphere.castShadow = true;
    seg.add(sphere);

    if (i === 0) {
      for (const sx of [-0.075, 0.075]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), matSnakeEye);
        eye.position.set(sx, 0.04, 0.115);
        seg.add(eye);
      }
      const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.1, 6, 8), matTongue);
      tongue.rotation.x = Math.PI / 2;
      tongue.position.set(0, -0.01, 0.23);
      seg.add(tongue);
    }

    seg.position.set(0, radius * 0.84, 0.34 - i * 0.16);
    snakeGroup.add(seg);
    snakeSegments.push(seg);
  }

  // 隱形材質追蹤
  const trackedMaterials = new Map();
  rig.root.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      const m = obj.material.clone();
      obj.material = m;
      trackedMaterials.set(m, {
        opacity: m.opacity,
        transparent: m.transparent,
        emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
        emissiveIntensity: m.emissiveIntensity ?? 1
      });
    }
  });

  const setInvisible = (isInvisible) => {
    trackedMaterials.forEach((orig, mat) => {
      if (isInvisible) {
        mat.transparent = true;
        mat.opacity = 0.25;
        if (mat.emissive) {
          mat.emissive.setHex(0x2ce098);
          mat.emissiveIntensity = 0.45;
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

  const setSnakeForm = (isSnake) => {
    rig.bodyRoot.visible = !isSnake;
    snakeGroup.visible = isSnake;
  };

  const updateAnimation = (dt, speed, isSnake, time) => {
    if (isSnake) {
      const waveSpeed = speed > 0.2 ? 12 : 3.2;
      const amp = speed > 0.2 ? 0.14 : 0.04;
      for (let i = 0; i < snakeSegments.length; i++) {
        const seg = snakeSegments[i];
        seg.position.x = Math.sin(time * waveSpeed - i * 0.72) * amp * (0.35 + i * 0.14);
        seg.rotation.y = Math.cos(time * waveSpeed - i * 0.72) * amp * 1.4;
      }
      return;
    }

    animateHumanoidWalk(rig, dt, speed, time);
  };

  return {
    ...rig,
    snakeGroup,
    daggerMesh: daggerGroup,
    waistDagger,
    setInvisible,
    setSnakeForm,
    updateAnimation
  };
}

/**
 * 1B. 成人洛基（第二章／第三章主角：高瘦優雅、頭身比約 1:7、綠金戰甲、
 *     標誌性彎角金頭盔、雙匕首，可選第三章心靈權杖、支援隱形／變形偽裝／冰霜藍膚變色／王座坐姿）
 */
export function createAdultLokiCharacter({ isClone = false, withScepter = false, customDisguiseRig = null } = {}) {
  const rig = buildHumanoid({
    scale: 1.03,
    proportion: 'adult',
    bodyWidthScale: 0.96,
    skinColor: 0xf7e1cf,
    tunicColor: 0x0e4d34,
    trimColor: 0xf0c24d,
    pantsColor: 0x131d19,
    bootColor: 0x1a1d1f,
    gloveColor: 0x16241d,
    capeColor: 0x093a24,
    eyeColor: 0x1ec774,
    browColor: 0x141720,
    expression: 'sly',
    armorMetalness: 0.48,
    armorRoughness: 0.28,
    showCheeks: false
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  attachLokiHair(rig.headGroup, R, hcY, true);

  // 綠金戰甲強化：流線金肩甲＋胸甲金紋
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 16), rig.matTrim);
    pauldron.scale.set(1.18, 0.68, 1.05);
    pauldron.position.set(side * (rig.cfg.armX + 0.015), rig.cfg.armPivotY + 0.045, 0);
    pauldron.castShadow = true;
    rig.pelvisGroup.add(pauldron);
  }

  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.105 - i * 0.012, 0.013, 10, 22, Math.PI), rig.matTrim);
    rib.rotation.z = Math.PI;
    rib.position.set(0, rig.cfg.chestY + 0.04 - i * 0.085, rig.cfg.torsoR * 0.84);
    rig.pelvisGroup.add(rib);
  }

  // 標誌性彎角金頭盔（平滑頭冠＋優雅彎曲雙金角）
  const helmetGroup = new THREE.Group();
  rig.headGroup.add(helmetGroup);

  const helmCrown = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.08, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.45),
    rig.matTrim
  );
  helmCrown.scale.set(0.94, 1.06, 0.98);
  helmCrown.position.set(0, hcY + R * 0.16, 0.01);
  helmCrown.rotation.x = -0.1;
  helmCrown.castShadow = true;
  helmetGroup.add(helmCrown);

  const noseGuard = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.095, 12), rig.matTrim);
  noseGuard.rotation.x = Math.PI;
  noseGuard.position.set(0, hcY + R * 0.36, R * 0.98);
  helmetGroup.add(noseGuard);

  // 雙彎角（依正常頭圍比例優雅展開）
  for (const side of [-1, 1]) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * R * 0.45, hcY + R * 0.62, R * 0.56),
      new THREE.Vector3(side * R * 0.88, hcY + R * 1.15, R * 0.92),
      new THREE.Vector3(side * R * 1.15, hcY + R * 1.95, R * 0.55),
      new THREE.Vector3(side * R * 0.82, hcY + R * 2.55, -R * 0.05)
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 26, 0.026, 14, false), rig.matTrim);
    horn.castShadow = true;
    helmetGroup.add(horn);

    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.095, 14), rig.matTrim);
    hornTip.position.set(side * R * 0.77, hcY + R * 2.66, -R * 0.14);
    hornTip.rotation.set(-0.55, 0, side * 0.42);
    helmetGroup.add(hornTip);
  }

  // 雙匕首（第三章時左手可換持心靈權杖，雙匕首仍保留以供近身連段！）
  const leftDagger = buildDaggerMesh(rig.matTrim, 1.05, 0xcffae8);
  rig.attachToLeftHand(leftDagger, 0.03);

  const rightDagger = buildDaggerMesh(rig.matTrim, 1.05, 0xcffae8);
  rig.attachToRightHand(rightDagger, 0.03);

  let scepterGroup = null;
  if (withScepter) {
    scepterGroup = buildMindScepterMesh(rig.matTrim);
    scepterGroup.rotation.x = 0.28;
    rig.attachToLeftHand(scepterGroup, 0.05);
    leftDagger.visible = false;
  }

  // 冰霜巨人額紋（約頓海姆藍膚劇情用）
  const frostMarkMat = new THREE.MeshStandardMaterial({
    color: 0x164a85,
    emissive: 0x2ca2ff,
    emissiveIntensity: 0.4,
    transparent: true,
    opacity: 0,
    roughness: 0.35
  });
  const frostMarksGroup = new THREE.Group();
  rig.headGroup.add(frostMarksGroup);
  for (const side of [-1, 1]) {
    const mark1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.06, 6, 8), frostMarkMat);
    mark1.position.set(side * R * 0.48, hcY - R * 0.16, R * 0.76);
    mark1.rotation.z = side * 0.55;
    mark1.rotation.y = side * 0.45;
    frostMarksGroup.add(mark1);

    const mark2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.05, 6, 8), frostMarkMat);
    mark2.position.set(side * R * 0.22, hcY + R * 0.36, R * 0.86);
    mark2.rotation.z = side * -0.25;
    frostMarksGroup.add(mark2);
  }

  // 內建偽裝模型（第二章預設阿斯嘉守衛；第三章可注入神盾局特工）
  let disguiseRig = null;
  if (!isClone) {
    disguiseRig = customDisguiseRig || createGuardCharacter('', [], { showVisionCone: false, showNameplate: false });
    disguiseRig.root.visible = false;
    rig.root.add(disguiseRig.root);
  }

  const skinMatClones = [];
  const irisMatClones = [];
  const trackedMaterials = new Map();

  rig.bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      const isSkin = rig.skinMeshes.includes(obj);
      const isIris = obj.material === rig.matIris;
      const isMark = obj.material === frostMarkMat;
      const isScepterAura = scepterGroup && obj.material === scepterGroup.userData.auraMat;
      const isScepterGem = scepterGroup && obj.material === scepterGroup.userData.matGem;
      const m = isMark || isScepterAura || isScepterGem ? obj.material : obj.material.clone();
      obj.material = m;
      if (isSkin) skinMatClones.push(m);
      if (isIris) irisMatClones.push(m);
      if (!isMark && !isScepterAura) {
        trackedMaterials.set(m, {
          opacity: m.opacity,
          transparent: m.transparent,
          emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: m.emissiveIntensity ?? 1
        });
      }
    }
  });

  if (isClone) {
    trackedMaterials.forEach((_, mat) => {
      mat.transparent = true;
      mat.opacity = 0.76;
      if (mat.emissive) {
        mat.emissive.setHex(0x28e090);
        mat.emissiveIntensity = 0.38;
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

  const normalSkinColor = new THREE.Color(0xf7e1cf);
  const frostSkinColor = new THREE.Color(0x4b95d8);
  const normalIrisColor = new THREE.Color(0x1ec774);
  const frostIrisColor = new THREE.Color(0xe6293c);
  const tmpColor = new THREE.Color();

  let frostAmount = 0;
  let isDisguised = false;
  let attackAnimTimer = 0;
  let attackComboStep = 0;
  let scepterAnimTimer = 0;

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

  const setDisguised = (disguised) => {
    if (!disguiseRig) return;
    isDisguised = disguised;
    rig.bodyRoot.visible = !disguised;
    disguiseRig.root.visible = disguised;
  };

  const setFrostSkin = (ratio) => {
    frostAmount = Math.max(0, Math.min(1, ratio));
    tmpColor.copy(normalSkinColor).lerp(frostSkinColor, frostAmount);
    skinMatClones.forEach((m) => {
      m.color.copy(tmpColor);
      m.emissive.setHex(0x185fa8);
      m.emissiveIntensity = frostAmount * 0.25;
      m.needsUpdate = true;
    });
    tmpColor.copy(normalIrisColor).lerp(frostIrisColor, frostAmount);
    irisMatClones.forEach((m) => {
      m.color.copy(tmpColor);
      m.emissive.copy(tmpColor);
      m.emissiveIntensity = 0.2 + frostAmount * 0.85;
      m.needsUpdate = true;
    });
    frostMarkMat.opacity = frostAmount * 0.92;
  };

  const setSitting = (sitting) => {
    rig.isSitting = sitting;
    if (sitting) {
      // 雙腿自然曲膝坐於阿斯嘉金王座，雙腳精準踏在金色台階上
      rig.pelvisGroup.position.set(0, -0.19, 0.14);
      rig.pelvisGroup.rotation.set(0, 0, 0);
      rig.leftLeg.rotation.x = -1.42;
      rig.rightLeg.rotation.x = -1.42;
      rig.leftKnee.rotation.x = 1.42;
      rig.rightKnee.rotation.x = 1.42;
      rig.leftArm.rotation.set(-0.45, 0, -0.15);
      rig.rightArm.rotation.set(-0.45, 0, 0.15);
      rig.leftElbow.rotation.x = -0.65;
      rig.rightElbow.rotation.x = -0.65;
      leftDagger.visible = false;
      rightDagger.visible = false;
      if (scepterGroup) scepterGroup.visible = false;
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
      leftDagger.visible = !withScepter;
      rightDagger.visible = true;
      if (scepterGroup) scepterGroup.visible = true;
    }
  };

  const setScepterGlow = (intensity = 1.0) => {
    if (!scepterGroup) return;
    scepterGroup.userData.matGem.emissiveIntensity = 1.2 + intensity * 2.2;
    scepterGroup.userData.auraMat.opacity = 0.28 + Math.min(0.65, intensity * 0.55);
    scepterGroup.userData.gemAura.scale.setScalar(1 + intensity * 0.55);
  };

  const setScepterVisible = (visible) => {
    if (scepterGroup) scepterGroup.visible = visible;
    leftDagger.visible = !visible;
  };

  const playAttackAnim = (comboStep = 0) => {
    attackComboStep = comboStep;
    attackAnimTimer = 0.28;
  };

  const playScepterCastAnim = () => {
    scepterAnimTimer = 0.42;
    setScepterGlow(1.4);
  };

  const updateAnimation = (dt, speed, time) => {
    if (isDisguised && disguiseRig) {
      animateHumanoidWalk(disguiseRig, dt, speed, time);
      return;
    }

    animateHumanoidWalk(rig, dt, speed, time);

    if (scepterAnimTimer > 0) {
      scepterAnimTimer = Math.max(0, scepterAnimTimer - dt);
      const p = 1 - scepterAnimTimer / 0.42;
      const thrust = Math.sin(p * Math.PI);
      rig.leftArm.rotation.x = -1.45 * thrust;
      rig.leftElbow.rotation.x = -0.25 * thrust;
      setScepterGlow(0.35 + thrust * 1.4);
      if (scepterAnimTimer === 0) setScepterGlow(0.35);
    } else if (scepterGroup) {
      const pulse = 0.35 + Math.sin(time * 3.2) * 0.14;
      setScepterGlow(pulse);
    }

    if (attackAnimTimer > 0) {
      attackAnimTimer = Math.max(0, attackAnimTimer - dt);
      const p = 1 - attackAnimTimer / 0.28;
      const slash = Math.sin(p * Math.PI);
      if (attackComboStep === 0) {
        rig.rightArm.rotation.x = -1.55 * slash;
        rig.rightArm.rotation.z = -0.55 * slash;
        rig.rightElbow.rotation.x = -0.5 * slash;
        rig.pelvisGroup.rotation.y = -0.32 * slash;
      } else if (attackComboStep === 1) {
        rig.leftArm.rotation.x = -1.55 * slash;
        rig.leftArm.rotation.z = 0.55 * slash;
        rig.leftElbow.rotation.x = -0.5 * slash;
        rig.pelvisGroup.rotation.y = 0.32 * slash;
      } else {
        rig.leftArm.rotation.x = -1.6 * slash;
        rig.rightArm.rotation.x = -1.6 * slash;
        rig.leftArm.rotation.z = 0.65 * slash;
        rig.rightArm.rotation.z = -0.65 * slash;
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
    helmetGroup,
    leftDagger,
    rightDagger,
    scepterGroup,
    disguiseRig,
    setInvisible,
    setDisguised,
    setFrostSkin,
    setSitting,
    setScepterGlow,
    setScepterVisible,
    playAttackAnim,
    playScepterCastAnim,
    updateAnimation,
    get isDisguised() {
      return isDisguised;
    },
    get frostAmount() {
      return frostAmount;
    }
  };
}

/**
 * 2. 索爾（正常高壯比例：第一章少年略高壯於小洛基，第二章／第三章高大魁梧雷神，金髮、紅披風、銀圓甲、妙爾尼爾）
 */
export function createThorCharacter({ isAdult = false, showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: isAdult ? 1.03 : 1.08,
    proportion: isAdult ? 'hero' : 'child',
    bodyWidthScale: isAdult ? 1.14 : 1.08,
    skinColor: 0xf7d8be,
    tunicColor: 0x354050,
    trimColor: 0xedc050,
    pantsColor: 0x232936,
    bootColor: 0x4b3120,
    capeColor: 0xc21e28,
    eyeColor: 0x2d7fd6,
    browColor: 0xc8952e,
    expression: 'grin',
    armorMetalness: 0.6,
    armorRoughness: 0.3,
    showCheeks: !isAdult
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  // 胸前招牌銀色圓甲片
  const matSilver = new THREE.MeshStandardMaterial({ color: 0xd2dce8, metalness: 0.85, roughness: 0.2 });
  const discZ = rig.cfg.torsoR * 0.86;
  const discSpacingX = isAdult ? 0.092 : 0.062;
  const topDiscY = rig.cfg.chestY + (isAdult ? 0.04 : 0.01);
  const botDiscY = rig.cfg.chestY - (isAdult ? 0.13 : 0.095);
  const discR = isAdult ? 0.046 : 0.032;
  for (const [cx, cy] of [
    [-discSpacingX, topDiscY],
    [discSpacingX, topDiscY],
    [-discSpacingX, botDiscY],
    [discSpacingX, botDiscY]
  ]) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(discR, discR, 0.025, 18), matSilver);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(cx, cy, discZ);
    rig.pelvisGroup.add(disc);
  }

  // 圓潤金色長髮
  const matBlonde = new THREE.MeshStandardMaterial({ color: 0xf4c64e, roughness: 0.4, metalness: 0.14 });
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.06, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.6),
    matBlonde
  );
  hairTop.scale.set(0.96, 1.08, 1.0);
  hairTop.position.set(0, hcY + R * 0.06, -R * 0.04);
  hairTop.castShadow = true;
  rig.headGroup.add(hairTop);

  for (let i = -2; i <= 2; i++) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.22, R * (isAdult ? 1.35 : 0.95), 10, 14), matBlonde);
    lock.position.set(i * R * 0.25, hcY - R * (isAdult ? 0.45 : 0.28), -R * (0.76 - Math.abs(i) * 0.08));
    lock.rotation.x = 0.14;
    lock.castShadow = true;
    rig.headGroup.add(lock);
  }

  const frontTuft = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.13, R * 0.34, 8, 12), matBlonde);
  frontTuft.rotation.z = Math.PI / 2 - 0.16;
  frontTuft.position.set(R * 0.08, hcY + R * 0.72, R * 0.62);
  rig.headGroup.add(frontTuft);

  if (isAdult) {
    // 成人索爾短金鬍鬚＋銀肩甲
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(R * 0.46, 16, 14, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58),
      matBlonde
    );
    beard.scale.set(1.02, 0.76, 0.72);
    beard.position.set(0, hcY - R * 0.48, R * 0.54);
    rig.headGroup.add(beard);

    for (const side of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), matSilver);
      sh.scale.set(1.15, 0.72, 1.02);
      sh.position.set(side * (rig.cfg.armX + 0.02), rig.cfg.armPivotY + 0.04, 0);
      rig.pelvisGroup.add(sh);
    }
  }

  // 雷神之錘（妙爾尼爾）
  const hammerGroup = new THREE.Group();
  const handleLen = isAdult ? 0.44 : 0.34;
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.03, handleLen, 14),
    new THREE.MeshStandardMaterial({ color: 0x6f4828, roughness: 0.62 })
  );
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, 0, handleLen * 0.35);
  hammerGroup.add(handle);

  const headHammerMat = matSilver.clone();
  const headHammer = new THREE.Mesh(
    new THREE.CapsuleGeometry(isAdult ? 0.11 : 0.085, isAdult ? 0.2 : 0.14, 12, 18),
    headHammerMat
  );
  headHammer.rotation.z = Math.PI / 2;
  headHammer.position.set(0, 0, handleLen * 0.86);
  headHammer.castShadow = true;
  hammerGroup.add(headHammer);
  rig.attachToRightHand(hammerGroup, 0.04);

  // 雷電蓄力光環
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x68d8ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide
  });
  const lightningRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.045, 10, 32), auraMat);
  lightningRing.rotation.x = Math.PI / 2;
  lightningRing.position.y = 1.1;
  rig.root.add(lightningRing);

  const setLightningAura = (intensity) => {
    auraMat.opacity = Math.min(0.85, intensity * 0.85);
    headHammerMat.emissive.setHex(0x4ac8ff);
    headHammerMat.emissiveIntensity = intensity * 1.4;
  };

  const thorFlashMats = [];
  rig.bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj.material && obj.material !== headHammerMat) {
      const m = obj.material.clone();
      obj.material = m;
      thorFlashMats.push({
        mat: m,
        origEmissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
        origIntensity: m.emissiveIntensity ?? 1
      });
    }
  });

  const setHitFlash = (active, colorHex = 0x52ffbb) => {
    for (const item of thorFlashMats) {
      if (!item.mat.emissive) continue;
      if (active) {
        item.mat.emissive.setHex(colorHex);
        item.mat.emissiveIntensity = 0.95;
      } else {
        item.mat.emissive.copy(item.origEmissive);
        item.mat.emissiveIntensity = item.origIntensity;
      }
    }
  };

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('索爾', '#e85a50');
    nameplate.position.set(0, rig.totalHeight + 0.36, 0);
    rig.root.add(nameplate);
  }

  return {
    ...rig,
    hammerGroup,
    lightningRing,
    setLightningAura,
    setHitFlash,
    nameplate,
    name: '索爾'
  };
}

/**
 * 3. 弗麗嘉（正常優雅比例：金白長裙、高雅盤髮髻、金頭環）
 */
export function createFriggaCharacter() {
  const rig = buildHumanoid({
    scale: 0.96,
    proportion: 'adult',
    bodyWidthScale: 0.92,
    skinColor: 0xfbe2ce,
    tunicColor: 0xf6eedb,
    trimColor: 0xebc04e,
    pantsColor: 0xded2b2,
    bootColor: 0xc8a24a,
    capeColor: 0xd9ba6c,
    eyeColor: 0x2e8c78,
    browColor: 0xb68d3a,
    expression: 'gentle',
    isDress: true,
    armorMetalness: 0.16,
    armorRoughness: 0.38,
    showCheeks: false
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  const matHair = new THREE.MeshStandardMaterial({ color: 0xe8c266, roughness: 0.38, metalness: 0.16 });
  const hairBase = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.06, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
    matHair
  );
  hairBase.scale.set(0.95, 1.08, 1.0);
  hairBase.position.set(0, hcY + R * 0.05, -R * 0.04);
  hairBase.castShadow = true;
  rig.headGroup.add(hairBase);

  const hairBun = new THREE.Mesh(new THREE.SphereGeometry(R * 0.5, 18, 16), matHair);
  hairBun.position.set(0, hcY + R * 0.25, -R * 0.92);
  hairBun.castShadow = true;
  rig.headGroup.add(hairBun);

  const braid = new THREE.Mesh(new THREE.TorusGeometry(R * 0.88, R * 0.15, 12, 26), matHair);
  braid.rotation.x = Math.PI / 2 - 0.18;
  braid.position.set(0, hcY + R * 0.64, -R * 0.06);
  rig.headGroup.add(braid);

  const circlet = new THREE.Mesh(new THREE.TorusGeometry(R * 0.96, 0.015, 10, 28), rig.matTrim);
  circlet.rotation.x = Math.PI / 2 - 0.1;
  circlet.position.set(0, hcY + R * 0.72, R * 0.02);
  rig.headGroup.add(circlet);

  const nameplate = createNameplate('弗麗嘉', '#f6d57a');
  nameplate.position.set(0, rig.totalHeight + 0.36, 0);
  rig.root.add(nameplate);

  return { ...rig, nameplate, name: '弗麗嘉' };
}

/**
 * 4. 希芙（正常俐落女戰士比例——支援長金髮／短髮／幻術假金髮、坐姿、第二章佩劍持盾）
 */
export function createSifCharacter({ armed = false, isAdult = false } = {}) {
  const rig = buildHumanoid({
    scale: isAdult ? 0.96 : 1.04,
    proportion: isAdult ? 'adult' : 'child',
    bodyWidthScale: 0.94,
    skinColor: 0xf7dac3,
    tunicColor: 0x76202e,
    trimColor: 0xe2af46,
    pantsColor: 0x2c272e,
    bootColor: 0x3b261d,
    capeColor: 0x521723,
    eyeColor: 0x327696,
    browColor: 0xb88c34,
    expression: 'determined',
    armorMetalness: 0.46,
    armorRoughness: 0.34,
    showCheeks: false
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  const matLongGold = new THREE.MeshStandardMaterial({ color: 0xf7cc52, roughness: 0.34, metalness: 0.2 });
  const matCropped = new THREE.MeshStandardMaterial({ color: 0xbe9438, roughness: 0.56, metalness: 0.1 });
  const matIllusionGold = new THREE.MeshStandardMaterial({
    color: 0xffe478,
    emissive: 0x46e09c,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.74,
    roughness: 0.2
  });

  // 狀態 A：美麗長金髮
  const longHairGroup = new THREE.Group();
  const longCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.06, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
    matLongGold
  );
  longCap.scale.set(0.95, 1.08, 1.0);
  longCap.position.set(0, hcY + R * 0.05, -R * 0.03);
  longCap.castShadow = true;
  longHairGroup.add(longCap);

  for (let i = -2; i <= 2; i++) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.22, R * 1.65, 10, 14), matLongGold);
    strand.position.set(i * R * 0.25, hcY - R * 0.72, -R * (0.76 - Math.abs(i) * 0.08));
    strand.rotation.x = 0.12;
    strand.castShadow = true;
    longHairGroup.add(strand);
  }
  rig.headGroup.add(longHairGroup);

  // 狀態 B：被剪短的凌亂短髮
  const cutHairGroup = new THREE.Group();
  cutHairGroup.visible = false;
  const cutCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.04, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    matCropped
  );
  cutCap.scale.set(0.95, 1.06, 1.0);
  cutCap.position.set(0, hcY + R * 0.05, -R * 0.02);
  cutHairGroup.add(cutCap);
  for (let i = -1; i <= 1; i++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(R * 0.22, R * 0.42, 12), matCropped);
    tuft.position.set(i * R * 0.34, hcY + R * 1.02, -R * 0.05 + Math.abs(i) * 0.03);
    tuft.rotation.z = i * -0.45;
    cutHairGroup.add(tuft);
  }
  rig.headGroup.add(cutHairGroup);

  // 狀態 C：幻術發光假金髮
  const illusionHairGroup = new THREE.Group();
  illusionHairGroup.visible = false;
  const illCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.08, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.64),
    matIllusionGold
  );
  illCap.scale.set(0.95, 1.08, 1.0);
  illCap.position.set(0, hcY + R * 0.05, -R * 0.03);
  illusionHairGroup.add(illCap);
  for (let i = -2; i <= 2; i++) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.22, R * 1.7, 10, 14), matIllusionGold);
    strand.position.set(i * R * 0.25, hcY - R * 0.72, -R * (0.76 - Math.abs(i) * 0.08));
    strand.rotation.x = 0.12;
    illusionHairGroup.add(strand);
  }
  rig.headGroup.add(illusionHairGroup);

  // 第二章約頓海姆佩劍與圓盾
  if (armed) {
    const sword = new THREE.Group();
    const blade = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.024, 0.78, 8, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2ecf5, metalness: 0.88, roughness: 0.16 })
    );
    blade.rotation.x = Math.PI / 2;
    blade.position.set(0, 0, 0.46);
    sword.add(blade);
    const hilt = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.16, 6, 10), rig.matTrim);
    hilt.rotation.z = Math.PI / 2;
    hilt.position.set(0, 0, 0.07);
    sword.add(hilt);
    rig.attachToRightHand(sword, 0.03);

    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 24), rig.matTrim);
    shield.rotation.z = Math.PI / 2;
    shield.position.set(-0.07, rig.leftElbow.userData.handY + 0.1, 0.05);
    rig.leftElbow.add(shield);
  }

  const setHairState = (mode) => {
    longHairGroup.visible = mode === 'long';
    cutHairGroup.visible = mode === 'cut';
    illusionHairGroup.visible = mode === 'illusion';
    rig.hairState = mode;
  };
  setHairState('long');

  const setSitting = (sitting) => {
    rig.isSitting = sitting;
    if (sitting) {
      // 貼坐於花園大理石長椅，雙膝自然彎曲、雙腳輕觸地面
      rig.pelvisGroup.position.set(0, -0.1, 0.12);
      rig.leftLeg.rotation.x = -1.32;
      rig.rightLeg.rotation.x = -1.32;
      rig.leftKnee.rotation.x = 1.32;
      rig.rightKnee.rotation.x = 1.32;
      rig.leftArm.rotation.x = -0.35;
      rig.rightArm.rotation.x = -0.35;
      rig.leftElbow.rotation.x = -0.5;
      rig.rightElbow.rotation.x = -0.5;
      rig.headGroup.rotation.x = 0.22;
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
      rig.headGroup.rotation.x = 0;
    }
  };

  const nameplate = createNameplate('希芙', '#f4c855');
  nameplate.position.set(0, rig.totalHeight + 0.36, 0);
  rig.root.add(nameplate);

  return {
    ...rig,
    nameplate,
    name: '希芙',
    matIllusionGold,
    setHairState,
    setSitting
  };
}

/**
 * 5. 奧丁（威嚴正常高大比例：白鬚、金眼罩、華麗金甲、岡格尼爾，支援奧丁之眠倒下姿勢）
 */
export function createOdinCharacter() {
  const rig = buildHumanoid({
    scale: 1.0,
    proportion: 'hero',
    bodyWidthScale: 1.1,
    skinColor: 0xf3d4b8,
    tunicColor: 0xdea83c,
    trimColor: 0xffe288,
    pantsColor: 0x3b2c22,
    bootColor: 0x6b4b22,
    capeColor: 0x941a22,
    eyeColor: 0x2c5c8a,
    browColor: 0xefede6,
    expression: 'stern',
    armorMetalness: 0.76,
    armorRoughness: 0.24,
    showCheeks: false,
    isEyepatchRight: true
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 16), rig.matTrim);
    pauldron.scale.set(1.22, 0.74, 1.1);
    pauldron.position.set(side * (rig.cfg.armX + 0.025), rig.cfg.armPivotY + 0.05, 0);
    pauldron.castShadow = true;
    rig.pelvisGroup.add(pauldron);
  }

  const matWhiteHair = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.48 });
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.05, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    matWhiteHair
  );
  hair.scale.set(0.95, 1.08, 1.0);
  hair.position.set(0, hcY + R * 0.06, -R * 0.03);
  rig.headGroup.add(hair);

  const beard = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.48, R * 0.62, 12, 18), matWhiteHair);
  beard.scale.set(1.02, 1.0, 0.68);
  beard.position.set(0, hcY - R * 0.72, R * 0.48);
  beard.castShadow = true;
  rig.headGroup.add(beard);

  const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.11, R * 0.46, 8, 14), matWhiteHair);
  mustache.rotation.z = Math.PI / 2;
  mustache.position.set(0, hcY - R * 0.34, R * 0.84);
  rig.headGroup.add(mustache);

  // 右眼金色眼罩與細綁帶
  const eyepatch = new THREE.Mesh(new THREE.SphereGeometry(R * 0.16, 16, 14), rig.matTrim);
  eyepatch.scale.set(1.15, 0.86, 0.44);
  eyepatch.position.set(-R * 0.34, hcY + R * 0.05, R * 0.88);
  eyepatch.rotation.y = -0.22;
  rig.headGroup.add(eyepatch);

  const strap = new THREE.Mesh(new THREE.TorusGeometry(R * 0.96, 0.011, 10, 30), rig.matTrim);
  strap.rotation.x = Math.PI / 2;
  strap.rotation.y = 0.22;
  strap.position.set(0, hcY + R * 0.06, 0);
  rig.headGroup.add(strap);

  const crown = new THREE.Mesh(new THREE.TorusGeometry(R * 0.96, 0.02, 12, 30), rig.matTrim);
  crown.rotation.x = Math.PI / 2;
  crown.position.set(0, hcY + R * 0.66, 0);
  rig.headGroup.add(crown);

  // 永恆之槍岡格尼爾
  const spear = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 2.45, 14), rig.matTrim);
  shaft.position.y = 0.34;
  shaft.castShadow = true;
  spear.add(shaft);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.38, 14),
    new THREE.MeshStandardMaterial({
      color: 0xfff0a8,
      emissive: 0xffc64b,
      emissiveIntensity: 0.5,
      metalness: 0.85,
      roughness: 0.18
    })
  );
  tip.position.y = 1.7;
  spear.add(tip);

  spear.rotation.x = 0.1;
  rig.attachToRightHand(spear, 0.08);

  const setCollapsed = (collapsed) => {
    rig.isSitting = collapsed;
    if (collapsed) {
      rig.pelvisGroup.rotation.x = -Math.PI * 0.48;
      rig.pelvisGroup.position.set(0, 0.18, 0.35);
      rig.leftArm.rotation.x = -0.65;
      rig.rightArm.rotation.x = -0.4;
      rig.leftElbow.rotation.x = -0.5;
      rig.rightElbow.rotation.x = -0.4;
    } else {
      rig.pelvisGroup.rotation.x = 0;
      rig.pelvisGroup.position.set(0, 0, 0);
      rig.leftArm.rotation.x = 0;
      rig.rightArm.rotation.x = 0;
      rig.leftElbow.rotation.x = 0;
      rig.rightElbow.rotation.x = 0;
    }
  };

  const nameplate = createNameplate('奧丁', '#ffd466');
  nameplate.position.set(0, rig.totalHeight + 0.38, 0);
  rig.root.add(nameplate);

  return { ...rig, spear, setCollapsed, nameplate, name: '奧丁' };
}

/**
 * 6. 阿斯嘉守衛（正常比例金甲、羽飾金頭盔、長矛＋可選警戒視野扇形）
 */
export function createGuardCharacter(
  label = '阿斯嘉守衛',
  patrolPoints = [],
  { showVisionCone = true, showNameplate = true } = {}
) {
  const rig = buildHumanoid({
    scale: 1.0,
    proportion: 'adult',
    bodyWidthScale: 1.05,
    skinColor: 0xf1d3b9,
    tunicColor: 0xd8a53a,
    trimColor: 0xf9d66e,
    pantsColor: 0x452226,
    bootColor: 0x54381e,
    capeColor: 0x9c1e24,
    eyeColor: 0x26323d,
    browColor: 0x3b2c20,
    expression: 'stoic',
    armorMetalness: 0.72,
    armorRoughness: 0.26,
    showCheeks: false
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.08, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    rig.matTrim
  );
  helmet.scale.set(0.96, 1.08, 1.0);
  helmet.position.set(0, hcY + R * 0.08, 0);
  helmet.castShadow = true;
  rig.headGroup.add(helmet);

  const crest = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.036, 0.22, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0xc2222c, roughness: 0.48 })
  );
  crest.rotation.x = Math.PI / 2 - 0.2;
  crest.position.set(0, hcY + R * 1.24, -0.02);
  rig.headGroup.add(crest);

  // 長矛
  const spear = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 2.25, 12), rig.matTrim);
  shaft.position.y = 0.34;
  shaft.castShadow = true;
  spear.add(shaft);
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.056, 0.3, 12),
    new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.86, roughness: 0.2 })
  );
  tip.position.y = 1.56;
  spear.add(tip);
  spear.rotation.x = 0.12;
  rig.attachToRightHand(spear, 0.07);

  const visionRange = 6.8;
  const visionHalfAngle = Math.PI / 5.2;
  let visionCone = null;
  if (showVisionCone) {
    const coneGeo = new THREE.CircleGeometry(visionRange, 28, Math.PI / 2 - visionHalfAngle, visionHalfAngle * 2);
    coneGeo.rotateX(-Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xffc84d,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    visionCone = new THREE.Mesh(coneGeo, coneMat);
    visionCone.position.y = 0.05;
    visionCone.rotation.y = Math.PI;
    rig.root.add(visionCone);
  }

  let nameplate = null;
  if (showNameplate && label) {
    nameplate = createNameplate(label, '#f0b84c');
    nameplate.position.set(0, rig.totalHeight + 0.42, 0);
    rig.root.add(nameplate);
  }

  return {
    ...rig,
    nameplate,
    name: label,
    visionCone,
    visionRange,
    visionHalfAngle,
    patrolPoints: patrolPoints.map((p) => p.clone()),
    patrolIndex: 0,
    waitTimer: 0,
    distractTarget: null,
    distractTimer: 0,
    alertFlash: 0
  };
}

/**
 * 7. 冰霜巨人（第二章敵人：高大魁梧正常巨人比例、冰藍肌膚、赤紅雙眼、冰刃、頭頂血條）
 */
export function createFrostGiantCharacter({ label = '冰霜巨人', scale = 1.0, isCaptain = false } = {}) {
  const rig = buildHumanoid({
    scale,
    proportion: 'giant',
    bodyWidthScale: isCaptain ? 1.14 : 1.06,
    skinColor: isCaptain ? 0x3b7bc4 : 0x5295db,
    tunicColor: isCaptain ? 0x1c314e : 0x264468,
    trimColor: 0x7fd8ff,
    pantsColor: 0x1a2c44,
    bootColor: 0x162438,
    capeColor: isCaptain ? 0x1d3f6b : null,
    eyeColor: 0xff2a3c,
    browColor: 0x1c4578,
    expression: 'fierce',
    armorMetalness: 0.35,
    armorRoughness: 0.28,
    showCheeks: false
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;

  const matIceCrystal = new THREE.MeshStandardMaterial({
    color: 0x8be2ff,
    emissive: 0x2490d8,
    emissiveIntensity: 0.42,
    roughness: 0.16,
    metalness: 0.35
  });

  for (let i = -1; i <= 1; i++) {
    const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.18, 8, 12), matIceCrystal);
    ridge.position.set(i * 0.085, hcY + R * 0.94, R * 0.05);
    ridge.rotation.x = -0.32;
    ridge.rotation.z = i * -0.22;
    rig.headGroup.add(ridge);
  }

  for (const side of [-1, 1]) {
    const iceShoulder = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 14), matIceCrystal);
    iceShoulder.position.set(side * (rig.cfg.armX + 0.04), rig.cfg.armPivotY + 0.1, 0);
    iceShoulder.rotation.z = side * -0.48;
    rig.pelvisGroup.add(iceShoulder);
  }

  const weaponGroup = new THREE.Group();
  const iceBlade = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.92, 10, 14), matIceCrystal);
  iceBlade.rotation.x = Math.PI / 2;
  iceBlade.position.set(0, 0, 0.52);
  iceBlade.castShadow = true;
  weaponGroup.add(iceBlade);
  rig.attachToRightHand(weaponGroup, 0.05);

  const healthBar = createEnemyHealthBar(label);
  healthBar.sprite.position.set(0, rig.totalHeight + 0.46, 0);
  rig.root.add(healthBar.sprite);

  const flashMaterials = [];
  const iceCrystalClones = [];
  rig.bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      const isIce = obj.material === matIceCrystal;
      const m = obj.material.clone();
      obj.material = m;
      if (isIce) iceCrystalClones.push(m);
      flashMaterials.push({
        mat: m,
        origEmissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
        origIntensity: m.emissiveIntensity ?? 1
      });
    }
  });

  const setHitFlash = (active) => {
    for (const item of flashMaterials) {
      if (!item.mat.emissive) continue;
      if (active) {
        item.mat.emissive.setHex(0xffffff);
        item.mat.emissiveIntensity = 1.25;
      } else {
        item.mat.emissive.copy(item.origEmissive);
        item.mat.emissiveIntensity = item.origIntensity;
      }
    }
  };

  const setWindupGlow = (ratio) => {
    for (const m of iceCrystalClones) {
      m.emissive.setHex(ratio > 0 ? 0xff4c5b : 0x2490d8);
      m.emissiveIntensity = 0.42 + ratio * 1.4;
    }
  };

  return {
    ...rig,
    name: label,
    weaponGroup,
    healthBar,
    setHitFlash,
    setWindupGlow
  };
}

/**
 * 8. 阿斯嘉王宮貴族（正常成人優雅比例）
 */
export function createNobleCharacter(name = '阿斯嘉貴族', variant = 0) {
  const palettes = [
    { tunic: 0x5c2b4a, trim: 0xe6bc52, hair: 0xc29246, isDress: true },
    { tunic: 0x264463, trim: 0xead078, hair: 0x4b3526, isDress: false },
    { tunic: 0x7c3e26, trim: 0xf0c85c, hair: 0x8d5b34, isDress: false }
  ];
  const p = palettes[variant % palettes.length];
  const rig = buildHumanoid({
    scale: p.isDress ? 0.94 : 0.98,
    proportion: 'adult',
    bodyWidthScale: p.isDress ? 0.92 : 1.0,
    skinColor: 0xf6dac4,
    tunicColor: p.tunic,
    trimColor: p.trim,
    pantsColor: 0x24262e,
    bootColor: 0x3b2a20,
    capeColor: p.tunic,
    eyeColor: 0x365c78,
    browColor: p.hair,
    expression: 'stern',
    isDress: p.isDress,
    armorMetalness: 0.25,
    armorRoughness: 0.4
  });

  const R = rig.cfg.headRadius;
  const hcY = rig.cfg.headCenterY;
  const matHair = new THREE.MeshStandardMaterial({ color: p.hair, roughness: 0.44 });
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.05, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.6),
    matHair
  );
  hair.scale.set(0.95, 1.08, 1.0);
  hair.position.set(0, hcY + R * 0.05, -R * 0.03);
  rig.headGroup.add(hair);

  const nameplate = createNameplate(name, '#d8be7c');
  nameplate.position.set(0, rig.totalHeight + 0.35, 0);
  rig.root.add(nameplate);

  return { ...rig, nameplate, name };
}

/**
 * 正常自然人類步態動畫（修長肢體自然邁步＋膝／肘屈伸＋輕微重心起伏，取消短腿彈跳搖擺）
 */
export function animateHumanoidWalk(rig, dt, speed, time) {
  if (rig.isSitting || rig.isKneeling) {
    rig.headGroup.rotation.y = Math.sin(time * 0.8) * 0.06;
    return;
  }

  const normalized = Math.min(1, speed / 5.2);
  // 自然步頻（走路約 6.8，奔跑約 9.6，不急促短腿碎步）
  const freq = speed > 5.2 ? 9.6 : 6.8;

  if (normalized > 0.05) {
    const phase = time * freq;
    const strideAmp = (speed > 5.2 ? 0.64 : 0.48) * normalized;
    const legSwingL = Math.sin(phase) * strideAmp;
    const legSwingR = -legSwingL;

    rig.leftLeg.rotation.x = legSwingL;
    rig.rightLeg.rotation.x = legSwingR;

    // 膝關節自然彎曲（抬腿向後收腿時屈膝，支撐腿伸直）
    if (rig.leftKnee && rig.rightKnee) {
      rig.leftKnee.rotation.x = Math.max(0, -Math.cos(phase)) * 0.68 * normalized + 0.08 * normalized;
      rig.rightKnee.rotation.x = Math.max(0, Math.cos(phase)) * 0.68 * normalized + 0.08 * normalized;
    }

    // 自然對側擺臂與手肘微曲
    const armAmp = (speed > 5.2 ? 0.56 : 0.38) * normalized;
    rig.leftArm.rotation.x = -Math.sin(phase) * armAmp;
    rig.rightArm.rotation.x = Math.sin(phase) * armAmp;

    if (rig.leftElbow && rig.rightElbow) {
      rig.leftElbow.rotation.x = -(0.18 + Math.max(0, -Math.sin(phase)) * 0.42) * normalized;
      rig.rightElbow.rotation.x = -(0.18 + Math.max(0, Math.sin(phase)) * 0.42) * normalized;
    }

    // 極自然微幅雙倍頻重心起伏（無短腿彈跳與左右搖擺）
    rig.pelvisGroup.position.y = (1 - Math.abs(Math.sin(phase))) * 0.026 * normalized;
    rig.pelvisGroup.rotation.z = Math.sin(phase) * 0.014 * normalized;
    rig.pelvisGroup.rotation.x = (speed > 5.2 ? 0.08 : 0.03) * normalized;
    rig.headGroup.rotation.z = -Math.sin(phase) * 0.01 * normalized;

    if (rig.cape) {
      rig.cape.rotation.x = 0.14 * normalized + Math.sin(phase * 0.5) * 0.05;
    }
  } else {
    const lerpK = Math.min(1, dt * 10);
    rig.leftLeg.rotation.x *= 1 - lerpK;
    rig.rightLeg.rotation.x *= 1 - lerpK;
    if (rig.leftKnee && rig.rightKnee) {
      rig.leftKnee.rotation.x *= 1 - lerpK;
      rig.rightKnee.rotation.x *= 1 - lerpK;
    }
    rig.leftArm.rotation.x *= 1 - lerpK;
    rig.rightArm.rotation.x *= 1 - lerpK;
    if (rig.leftElbow && rig.rightElbow) {
      rig.leftElbow.rotation.x += (-0.1 - rig.leftElbow.rotation.x) * lerpK;
      rig.rightElbow.rotation.x += (-0.1 - rig.rightElbow.rotation.x) * lerpK;
    }
    rig.pelvisGroup.rotation.z *= 1 - lerpK;
    rig.pelvisGroup.rotation.x *= 1 - lerpK;
    rig.headGroup.rotation.z *= 1 - lerpK;
    rig.pelvisGroup.position.y *= 1 - lerpK;
    rig.headGroup.position.y = rig.cfg.headPivotY + Math.sin(time * 2.1) * 0.007;
    if (rig.cape) {
      rig.cape.rotation.x = Math.sin(time * 1.8) * 0.025;
    }
  }
}
