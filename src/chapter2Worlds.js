import * as THREE from 'three';
import {
  buildAsgardGrandPanorama,
  buildDenseAsgardCity,
  buildOrganPipePalace,
  buildRainbowBridgeAndObelisks,
  buildAsgardWaterWaterfallMountains,
  createAsgardHeroStatue
} from './asgardBackdrop.js';

/**
 * 建立可供「Q 念力」掀翻與擊飛的圓潤物理裝飾物件
 */
function createFlippableProp(type, x, z, parentGroup, flippableProps) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  if (type === 'urn') {
    const matGold = new THREE.MeshStandardMaterial({ color: 0xe6b84c, metalness: 0.78, roughness: 0.24 });
    const matBand = new THREE.MeshStandardMaterial({ color: 0x1a7852, metalness: 0.35, roughness: 0.32 });
    const pts = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.36, 0.42),
      new THREE.Vector2(0.32, 0.78),
      new THREE.Vector2(0.18, 0.96),
      new THREE.Vector2(0.26, 1.12),
      new THREE.Vector2(0.16, 1.12)
    ];
    const urn = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), matGold);
    urn.castShadow = true;
    urn.receiveShadow = true;
    g.add(urn);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.032, 10, 24), matBand);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.56;
    g.add(band);
  } else if (type === 'stool') {
    const matMarble = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.34, metalness: 0.08 });
    const matGold = new THREE.MeshStandardMaterial({ color: 0xebc050, metalness: 0.8, roughness: 0.22 });
    const matCushion = new THREE.MeshStandardMaterial({ color: 0x9e212a, roughness: 0.58 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.52, 22), matMarble);
    base.position.y = 0.26;
    base.castShadow = true;
    g.add(base);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 10, 24), matGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.52;
    g.add(ring);
    const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 14), matCushion);
    cushion.scale.set(1, 0.42, 1);
    cushion.position.y = 0.6;
    g.add(cushion);
  } else if (type === 'iceRock') {
    const matIce = new THREE.MeshStandardMaterial({
      color: 0x76ccfa,
      emissive: 0x1c6eb0,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.2
    });
    const rock = new THREE.Mesh(new THREE.SphereGeometry(0.54, 18, 16), matIce);
    rock.scale.set(1.1, 0.82, 0.94);
    rock.position.y = 0.42;
    rock.castShadow = true;
    g.add(rock);

    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.82, 12), matIce);
    shard.position.set(0.18, 0.78, 0.05);
    shard.rotation.z = -0.28;
    g.add(shard);
  } else if (type === 'bifrostCrystal') {
    const matPrism = new THREE.MeshStandardMaterial({
      color: 0x8ef7ff,
      emissive: 0x35d6e8,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.35
    });
    const matGold = new THREE.MeshStandardMaterial({ color: 0xf4c856, metalness: 0.82, roughness: 0.2 });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.65, 20), matGold);
    ped.position.y = 0.325;
    g.add(ped);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 1), matPrism);
    gem.scale.set(0.85, 1.35, 0.85);
    gem.position.y = 0.96;
    g.add(gem);
  }

  parentGroup.add(g);
  flippableProps.push({
    group: g,
    homePos: new THREE.Vector3(x, 0, z),
    vel: new THREE.Vector3(),
    angVel: new THREE.Vector3(),
    activePhysics: false,
    radius: 0.45
  });
}

/**
 * 物理更新被念力掀翻的物件（重力、彈地、滾動衰減）
 */
function updateFlippableProps(props, dt) {
  for (const p of props) {
    if (!p.activePhysics) continue;
    p.vel.y -= 18.5 * dt;
    p.group.position.addScaledVector(p.vel, dt);
    p.group.rotation.x += p.angVel.x * dt;
    p.group.rotation.y += p.angVel.y * dt;
    p.group.rotation.z += p.angVel.z * dt;

    if (p.group.position.y < 0.25) {
      p.group.position.y = 0.25;
      p.vel.y = -p.vel.y * 0.42;
      p.vel.x *= 0.74;
      p.vel.z *= 0.74;
      p.angVel.multiplyScalar(0.76);
      if (Math.abs(p.vel.y) < 0.45 && p.vel.lengthSq() < 0.18) {
        p.vel.set(0, 0, 0);
        p.angVel.set(0, 0, 0);
        p.activePhysics = false;
      }
    }
  }
}

/**
 * =========================================================================
 * 第二章 場景一 & 場景三：阿斯嘉王宮大廳（＋加冕典禮用東側寶庫通道與冰霜機關）
 * 特色：金色王座、宏偉柱廊、紅毯、暖金穹頂與光柱、寶庫寒冰寶匣與可互動機關
 * =========================================================================
 */
export function buildPalaceHallWorld(scene, mode = 'coronation') {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const circleColliders = [];
  const flippableProps = [];
  const animatedFlames = [];

  const isThroneMode = mode === 'throne';

  // 黃昏金色光暈天空＋完整阿斯嘉黃金城景（透過大廳宏偉開放拱廊可見密集金城、管風琴尖塔群、彩虹橋、雙尖碑、水面、瀑布入星空與遠山雪峰！）
  const asgardPanorama = buildAsgardGrandPanorama(worldGroup, {
    palacePos: new THREE.Vector3(0, -2.5, -62),
    palaceScale: 1.08,
    bridgeStartZ: 21.5,
    bridgeLength: 146,
    bridgeWidth: 9.6,
    obeliskZ: 26,
    cityClearZones: [
      { type: 'box', minX: -18, maxX: 44, minZ: -24, maxZ: 24 } // 保持王宮大廳與東側寶庫通道淨空
    ],
    waterY: -6.0,
    skyRadius: 360,
    withSky: true
  });
  scene.fog = new THREE.FogExp2(isThroneMode ? 0xd9a85a : 0xefc670, 0.0028);

  // 燈光系統（更溫暖金黃夕照灑進開放拱廊大廳）
  const hemi = new THREE.HemisphereLight(
    isThroneMode ? 0xffdb94 : 0xffeaa8,
    isThroneMode ? 0x6b4e2b : 0x8a6938,
    isThroneMode ? 1.08 : 1.24
  );
  worldGroup.add(hemi);

  const sun = new THREE.DirectionalLight(isThroneMode ? 0xffd98a : 0xffebb0, isThroneMode ? 1.75 : 2.15);
  sun.position.set(-22, 34, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 90;
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 28;
  sun.shadow.camera.bottom = -28;
  sun.shadow.bias = -0.0005;
  worldGroup.add(sun);

  const throneSpot = new THREE.PointLight(0xffcf6a, 6.5, 28, 1.3);
  throneSpot.position.set(0, 8.5, -13.5);
  worldGroup.add(throneSpot);

  // 材質
  const matGold = new THREE.MeshStandardMaterial({ color: 0xe6b64c, metalness: 0.78, roughness: 0.24 });
  const matBrightGold = new THREE.MeshStandardMaterial({ color: 0xffda78, metalness: 0.85, roughness: 0.18 });
  const matMarble = new THREE.MeshStandardMaterial({ color: 0xf4eee0, metalness: 0.08, roughness: 0.28 });
  const matWarmStone = new THREE.MeshStandardMaterial({ color: 0xded0b6, metalness: 0.06, roughness: 0.44 });
  const matCarpet = new THREE.MeshStandardMaterial({ color: 0xa61c26, metalness: 0.08, roughness: 0.62 });
  const matWindowGlow = new THREE.MeshStandardMaterial({
    color: 0xffe9a8,
    emissive: 0xffc64b,
    emissiveIntensity: isThroneMode ? 0.75 : 1.15,
    roughness: 0.18
  });

  // 1. 大廳平滑拋光大理石地板
  const hallFloorGeo = new THREE.PlaneGeometry(28, 38);
  hallFloorGeo.rotateX(-Math.PI / 2);
  const hallFloor = new THREE.Mesh(hallFloorGeo, matMarble);
  hallFloor.position.set(0, 0, 1);
  hallFloor.receiveShadow = true;
  worldGroup.add(hallFloor);

  // 地板金紋裝飾圓環
  for (const rz of [-4, 4, 12]) {
    const medallion = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.08, 10, 48), matGold);
    medallion.rotation.x = Math.PI / 2;
    medallion.position.set(0, 0.02, rz);
    worldGroup.add(medallion);
  }

  // 2. 王宮正中紅毯與金邊（一路延伸至王座台階）
  const carpetGeo = new THREE.PlaneGeometry(4.6, 28.5);
  carpetGeo.rotateX(-Math.PI / 2);
  const carpet = new THREE.Mesh(carpetGeo, matCarpet);
  carpet.position.set(0, 0.03, 2.2);
  carpet.receiveShadow = true;
  worldGroup.add(carpet);

  for (const sx of [-2.38, 2.38]) {
    const trim = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 28.4, 8, 12), matBrightGold);
    trim.rotation.x = Math.PI / 2;
    trim.position.set(sx, 0.04, 2.2);
    worldGroup.add(trim);
  }

  // 3. 金色王座與三層圓弧台階（位於北方 z = -15.2）
  const throneGroup = new THREE.Group();
  throneGroup.position.set(0, 0, -15.2);
  worldGroup.add(throneGroup);

  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6 - i * 0.9, 6.0 - i * 0.9, 0.38, 40),
      i === 2 ? matGold : matMarble
    );
    step.position.y = 0.19 + i * 0.36;
    step.receiveShadow = true;
    step.castShadow = true;
    throneGroup.add(step);
  }

  // 王座本體（流線圓潤金座＋高背＋雙扶手＋光環背飾，座面高度配合正常成人比例坐姿）
  const throneDaisY = 1.08;
  const seatBase = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.56, 28), matGold);
  seatBase.position.y = throneDaisY + 0.28;
  seatBase.castShadow = true;
  throneGroup.add(seatBase);

  const seatCushion = new THREE.Mesh(new THREE.SphereGeometry(0.96, 22, 16), matCarpet);
  seatCushion.scale.set(1.0, 0.22, 0.95);
  seatCushion.position.set(0, throneDaisY + 0.58, 0.08);
  throneGroup.add(seatCushion);

  const throneBack = new THREE.Mesh(new THREE.CapsuleGeometry(1.12, 2.8, 14, 24), matBrightGold);
  throneBack.scale.set(1.0, 1.0, 0.34);
  throneBack.position.set(0, throneDaisY + 2.35, -0.78);
  throneBack.castShadow = true;
  throneGroup.add(throneBack);

  for (const side of [-1, 1]) {
    const armrest = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 1.1, 10, 14), matBrightGold);
    armrest.rotation.x = Math.PI / 2;
    armrest.position.set(side * 1.08, throneDaisY + 0.95, 0.02);
    armrest.castShadow = true;
    throneGroup.add(armrest);
  }

  // 王座後方宏偉阿斯嘉金色日輪拱環與管風琴金柱
  const throneHalo = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.26, 16, 44, Math.PI), matBrightGold);
  throneHalo.position.set(0, throneDaisY + 1.8, -1.5);
  throneGroup.add(throneHalo);

  for (let i = -3; i <= 3; i++) {
    const h = 8.2 - Math.abs(i) * 1.1;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, h, 20), matGold);
    pipe.position.set(i * 1.35, h * 0.5, -2.4);
    pipe.castShadow = true;
    throneGroup.add(pipe);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.4, 20), matBrightGold);
    tip.position.set(i * 1.35, h + 0.7, -2.4);
    throneGroup.add(tip);
  }
  circleColliders.push({ x: 0, z: -15.2, radius: 3.1 });

  // 4. 兩側宏偉大理石柱廊、金色拱頂與燃燒火盆
  const createHallPillar = (x, z) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.02, 0.65, 24), matMarble);
    base.position.y = 0.325;
    base.receiveShadow = true;
    g.add(base);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.1, 12, 24), matGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.7;
    g.add(ring);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 9.6, 24), matMarble);
    shaft.position.y = 5.4;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 0.72, 0.75, 24), matBrightGold);
    cap.position.y = 10.2;
    g.add(cap);

    worldGroup.add(g);
    circleColliders.push({ x, z, radius: 1.08 });
  };

  const pillarZs = [-11, -5, 1, 7, 13];
  for (const pz of pillarZs) {
    createHallPillar(-9.8, pz);
    createHallPillar(9.8, pz);

    // 橫跨大廳的高聳金拱樑
    const overheadArch = new THREE.Mesh(new THREE.TorusGeometry(9.8, 0.32, 14, 48, Math.PI), matGold);
    overheadArch.position.set(0, 10.1, pz);
    worldGroup.add(overheadArch);

    // 柱旁金色火盆
    for (const sx of [-7.6, 7.6]) {
      const brazier = new THREE.Group();
      brazier.position.set(sx, 0, pz);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.25, 18), matGold);
      stand.position.y = 0.625;
      brazier.add(stand);
      const bowl = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 18, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
        matBrightGold
      );
      bowl.position.y = 1.45;
      brazier.add(bowl);
      const flameMat = new THREE.MeshStandardMaterial({
        color: 0xffd266,
        emissive: 0xff8c22,
        emissiveIntensity: 1.8,
        roughness: 0.2
      });
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), flameMat);
      flame.scale.set(0.85, 1.45, 0.85);
      flame.position.y = 1.72;
      brazier.add(flame);
      animatedFlames.push({ mesh: flame, baseY: 1.72, phase: Math.random() * 6.28 });
      worldGroup.add(brazier);
      circleColliders.push({ x: sx, z: pz, radius: 0.62 });
    }
  }

  // 宏偉開放式金色拱廊立面（保留矮大理石護欄與拱門，讓玩家與鏡頭直望窗外密集黃金城市、彩虹橋、雙尖碑、瀑布入星空與遠山雪峰！）
  const createOpenColonnadeArch = (x, z, rotY) => {
    const w = new THREE.Group();
    w.position.set(x, 0, z);
    w.rotation.y = rotY;
    // 底部金色大理石矮欄
    const curb = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 5.2, 8, 12), matMarble);
    curb.rotation.z = Math.PI / 2;
    curb.position.set(0, 0.55, 0);
    w.add(curb);
    const rail = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 5.2, 6, 10), matBrightGold);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 1.2, 0);
    w.add(rail);
    // 兩側拱柱與高聳金拱圈
    for (const px of [-2.55, 2.55]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 16), matGold);
      p.position.set(px, 3.1, 0);
      w.add(p);
    }
    const frame = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.32, 12, 28, Math.PI), matBrightGold);
    frame.position.set(0, 6.1, 0);
    w.add(frame);
    worldGroup.add(w);
  };

  for (const wz of [-11, -5, 1, 7, 13]) {
    createOpenColonnadeArch(-13.6, wz, Math.PI / 2);
    if (isThroneMode || wz < -4 || wz > 7) {
      createOpenColonnadeArch(13.6, wz, -Math.PI / 2);
    }
  }

  // 大廳內外金色英雄雕像列（矗立於柱廊外側基台，壯麗威嚴且不佔用戰鬥走道）
  for (let i = 0; i < pillarZs.length; i++) {
    const pz = pillarZs[i];
    const leftSt = createAsgardHeroStatue(1.18, i);
    leftSt.position.set(-12.2, 0, pz);
    leftSt.rotation.y = Math.PI * 0.5;
    worldGroup.add(leftSt);

    if (isThroneMode || pz < -4 || pz > 7) {
      const rightSt = createAsgardHeroStatue(1.18, i + 1);
      rightSt.position.set(12.2, 0, pz);
      rightSt.rotation.y = -Math.PI * 0.5;
      worldGroup.add(rightSt);
    }
  }

  // 南側開放式彩虹橋宏偉凱旋拱門（面向筆直彩虹橋與橋頭雙尖碑塔）
  const southGrandArch = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.52, 14, 40, Math.PI), matBrightGold);
  southGrandArch.position.set(0, 3.6, 19.6);
  worldGroup.add(southGrandArch);
  for (const sx of [-10.2, 10.2]) {
    createOpenColonnadeArch(sx, 19.6, Math.PI);
  }

  // 王座後方宏偉弧形金柱窗廊（透出遠方更高聳的管風琴金宮與雪峰金空）
  for (const nx of [-9.5, -4.8, 4.8, 9.5]) {
    const nCol = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 11.2, 18), matGold);
    nCol.position.set(nx, 5.6, -18.0);
    worldGroup.add(nCol);
  }
  const northArch = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.45, 14, 36, Math.PI), matBrightGold);
  northArch.position.set(0, 6.2, -18.0);
  worldGroup.add(northArch);

  const wallMat = matWarmStone.clone();
  wallMat.side = THREE.DoubleSide;

  // 可被 Q 念力掀翻的金色寶瓶與圓凳（大廳內）
  createFlippableProp('urn', -5.4, -2.2, worldGroup, flippableProps);
  createFlippableProp('urn', 5.4, -2.2, worldGroup, flippableProps);
  createFlippableProp('stool', -5.6, 5.2, worldGroup, flippableProps);
  createFlippableProp('stool', 5.6, 5.2, worldGroup, flippableProps);
  createFlippableProp('urn', -5.4, 10.6, worldGroup, flippableProps);
  createFlippableProp('urn', 5.4, 10.6, worldGroup, flippableProps);

  // ==================== 東側秘密寶庫翼（僅在加冕典禮模式開放） ====================
  let frostRiftGroup = null;
  let mechanismOrb = null;

  if (!isThroneMode) {
    // 東牆於寶庫拱門南北兩側補齊牆面，避免視覺破口
    const eastWallNorth = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 12), wallMat);
    eastWallNorth.rotation.y = -Math.PI / 2;
    eastWallNorth.position.set(13.8, 6, -12.0);
    worldGroup.add(eastWallNorth);

    const eastWallSouth = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 12), wallMat);
    eastWallSouth.rotation.y = -Math.PI / 2;
    eastWallSouth.position.set(13.8, 6, 13.7);
    worldGroup.add(eastWallSouth);

    // 寶庫通道與內室地面
    const vaultFloorGeo = new THREE.PlaneGeometry(28, 14);
    vaultFloorGeo.rotateX(-Math.PI / 2);
    const vaultFloor = new THREE.Mesh(vaultFloorGeo, matMarble);
    vaultFloor.position.set(25.5, 0.01, 1.0);
    vaultFloor.receiveShadow = true;
    worldGroup.add(vaultFloor);

    // 寶庫入口金色大拱門（位於 x = 13.4, z = 1.0）
    const entryArch = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.45, 16, 36, Math.PI), matBrightGold);
    entryArch.rotation.y = Math.PI / 2;
    entryArch.position.set(13.5, 3.6, 1.0);
    worldGroup.add(entryArch);

    // 寶庫走廊與密室側牆
    for (const wz of [-5.8, 7.8]) {
      const corridorWall = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), wallMat);
      corridorWall.position.set(26.2, 5, wz);
      if (wz > 0) corridorWall.rotation.y = Math.PI;
      worldGroup.add(corridorWall);
    }
    const vaultEndWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), wallMat);
    vaultEndWall.rotation.y = -Math.PI / 2;
    vaultEndWall.position.set(38.5, 5, 1.0);
    worldGroup.add(vaultEndWall);

    // 走廊拱樑
    for (const cx of [18, 24, 30, 35]) {
      const vArch = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.24, 12, 32, Math.PI), matGold);
      vArch.rotation.y = Math.PI / 2;
      vArch.position.set(cx, 5.2, 1.0);
      worldGroup.add(vArch);
    }

    // 寶庫中央聖物：寒冰寶匣
    const casketPed = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.45, 24), matGold);
    casketPed.position.set(28.5, 0.725, 1.0);
    casketPed.castShadow = true;
    worldGroup.add(casketPed);

    const casketMat = new THREE.MeshStandardMaterial({
      color: 0x72ddff,
      emissive: 0x26b6ff,
      emissiveIntensity: 1.55,
      roughness: 0.14,
      metalness: 0.4
    });
    const casketMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.42, 12, 20), casketMat);
    casketMesh.rotation.z = Math.PI / 2;
    casketMesh.position.set(28.5, 1.9, 1.0);
    worldGroup.add(casketMesh);
    animatedFlames.push({ mesh: casketMesh, baseY: 1.9, phase: 0.5 });

    const casketLight = new THREE.PointLight(0x52d6ff, 6.2, 18, 1.4);
    casketLight.position.set(28.5, 2.8, 1.0);
    worldGroup.add(casketLight);
    circleColliders.push({ x: 28.5, z: 1.0, radius: 1.1 });

    // 東端互動機關：密道寒冰符文機關（按 E 放冰霜巨人進來！）
    const mechGroup = new THREE.Group();
    mechGroup.position.set(35.8, 0, 1.0);
    worldGroup.add(mechGroup);

    const mechPed = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.25, 22), matBrightGold);
    mechPed.position.y = 0.625;
    mechGroup.add(mechPed);

    mechanismOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 1),
      new THREE.MeshStandardMaterial({
        color: 0x52f2a8,
        emissive: 0x1ed884,
        emissiveIntensity: 1.35,
        roughness: 0.16,
        metalness: 0.4
      })
    );
    mechanismOrb.position.y = 1.68;
    mechGroup.add(mechanismOrb);

    const mechRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.42, 32),
      new THREE.MeshBasicMaterial({
        color: 0x52e8ff,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    mechRing.rotation.x = -Math.PI / 2;
    mechRing.position.y = 0.06;
    mechGroup.add(mechRing);
    circleColliders.push({ x: 35.8, z: 1.0, radius: 0.9 });

    // 冰霜裂隙傳送門（互動機關開啟後浮現！）
    frostRiftGroup = new THREE.Group();
    frostRiftGroup.position.set(37.4, 2.4, 1.0);
    frostRiftGroup.visible = false;
    const riftRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.22, 14, 36),
      new THREE.MeshStandardMaterial({
        color: 0x76e0ff,
        emissive: 0x229eff,
        emissiveIntensity: 1.6,
        roughness: 0.18
      })
    );
    riftRing.rotation.y = Math.PI / 2;
    frostRiftGroup.add(riftRing);

    const riftCore = new THREE.Mesh(
      new THREE.CircleGeometry(2.05, 32),
      new THREE.MeshBasicMaterial({
        color: 0x2688e6,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide
      })
    );
    riftCore.rotation.y = Math.PI / 2;
    frostRiftGroup.add(riftCore);
    worldGroup.add(frostRiftGroup);

    // 寶庫內可供念力掀翻的金瓶
    createFlippableProp('urn', 25.0, -3.6, worldGroup, flippableProps);
    createFlippableProp('urn', 25.0, 5.6, worldGroup, flippableProps);
    createFlippableProp('urn', 32.5, -3.4, worldGroup, flippableProps);
    createFlippableProp('urn', 32.5, 5.4, worldGroup, flippableProps);
  } else {
    // 王座模式：東側同樣為宏偉開放金色拱廊（已於上方建立，直接眺望阿斯嘉黃金城與瀑布星空）
  }

  // 碰撞解析
  const resolveMovement = (pos, radius = 0.5) => {
    const inVaultZ = pos.z >= -4.8 && pos.z <= 6.8;
    if (pos.x < -12.6 + radius) pos.x = -12.6 + radius;
    if (pos.z < -16.2 + radius) pos.z = -16.2 + radius;
    if (pos.z > 18.2 - radius) pos.z = 18.2 - radius;

    if (!isThroneMode && pos.x > 12.2) {
      if (pos.z < -5.0 + radius) pos.z = -5.0 + radius;
      if (pos.z > 7.0 - radius) pos.z = 7.0 - radius;
      if (pos.x > 37.2 - radius) pos.x = 37.2 - radius;
    } else if (!isThroneMode && inVaultZ) {
      // 可通行至東側寶庫拱門
      if (pos.x > 37.2 - radius) pos.x = 37.2 - radius;
    } else {
      if (pos.x > 12.6 - radius) pos.x = 12.6 - radius;
    }

    for (let pass = 0; pass < 2; pass++) {
      for (const c of circleColliders) {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minDist = c.radius + radius;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist) {
          const d = Math.sqrt(dSq) || 0.0001;
          pos.x += (dx / d) * (minDist - d);
          pos.z += (dz / d) * (minDist - d);
        }
      }
    }
    pos.y = 0;
    return pos;
  };

  let t = 0;
  const update = (dt) => {
    t += dt;
    asgardPanorama.update(dt, t);
    for (const f of animatedFlames) {
      f.mesh.position.y = f.baseY + Math.sin(t * 4.5 + f.phase) * 0.06;
      f.mesh.rotation.y += dt * 0.9;
    }
    if (mechanismOrb) {
      mechanismOrb.position.y = 1.68 + Math.sin(t * 3.0) * 0.1;
      mechanismOrb.rotation.y += dt * 1.4;
    }
    if (frostRiftGroup && frostRiftGroup.visible) {
      frostRiftGroup.rotation.x += dt * 0.9;
    }
    updateFlippableProps(flippableProps, dt);
  };

  return {
    group: worldGroup,
    flippableProps,
    resolveMovement,
    update,
    setFrostRiftOpen: (open) => {
      if (frostRiftGroup) frostRiftGroup.visible = open;
    },
    landmarks: {
      lokiStartCoronation: new THREE.Vector3(-3.4, 0, -4.5),
      lokiStartThrone: new THREE.Vector3(0, 0, 8.5),
      vaultResetPos: new THREE.Vector3(9.2, 0, 1.0),
      vaultMechPos: new THREE.Vector3(35.8, 0, 1.0),
      vaultCombatCenter: new THREE.Vector3(28.5, 0, 1.0),
      throneSeatPos: new THREE.Vector3(0, 1.15, -14.95),
      odinCoronationPos: new THREE.Vector3(0, 0, -11.4),
      thorCoronationPos: new THREE.Vector3(0, 0, -7.8),
      friggaPos: new THREE.Vector3(3.6, 0, -10.8)
    }
  };
}

/**
 * =========================================================================
 * 第二章 場景二：約頓海姆（冰雪荒原、藍色冰柱、雪地、寒冰王座、極光與漫天飛雪）
 * =========================================================================
 */
export function buildJotunheimWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const circleColliders = [];
  const flippableProps = [];

  scene.background = new THREE.Color(0x061224);
  scene.fog = new THREE.FogExp2(0x0b1f3a, 0.018);

  // 極光星夜天空球
  const skyGeo = new THREE.SphereGeometry(180, 40, 28);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x040b18) },
      horizonColor: { value: new THREE.Color(0x133256) }
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vPos;
      void main() {
        float h = clamp(normalize(vPos).y, 0.0, 1.0);
        vec3 col = mix(horizonColor, topColor, pow(h, 0.55));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  worldGroup.add(new THREE.Mesh(skyGeo, skyMat));

  // 寒冰冷調燈光
  const hemi = new THREE.HemisphereLight(0x88ccff, 0x162944, 1.05);
  worldGroup.add(hemi);

  const moon = new THREE.DirectionalLight(0xbbe6ff, 1.65);
  moon.position.set(-18, 32, 16);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.near = 4;
  moon.shadow.camera.far = 100;
  moon.shadow.camera.left = -32;
  moon.shadow.camera.right = 32;
  moon.shadow.camera.top = 32;
  moon.shadow.camera.bottom = -32;
  worldGroup.add(moon);

  const throneGlow = new THREE.PointLight(0x4ad6ff, 6.5, 28, 1.4);
  throneGlow.position.set(0, 5.2, -17.5);
  worldGroup.add(throneGlow);

  // 材質
  const matSnow = new THREE.MeshStandardMaterial({ color: 0xcbe3f7, roughness: 0.68, metalness: 0.08 });
  const matIce = new THREE.MeshStandardMaterial({
    color: 0x56ace8,
    emissive: 0x16538a,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.25
  });
  const matDeepIce = new THREE.MeshStandardMaterial({
    color: 0x224c78,
    roughness: 0.3,
    metalness: 0.24
  });

  // 平滑雪地戰場
  const groundGeo = new THREE.CircleGeometry(65, 56);
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, matSnow);
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // 中央寒冰圓形競技紋路
  const arenaRing = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.16, 12, 56), matIce);
  arenaRing.rotation.x = Math.PI / 2;
  arenaRing.position.y = 0.04;
  worldGroup.add(arenaRing);

  // 北側宏偉「寒冰王座」（Frozen Ice Throne）
  const iceThroneGroup = new THREE.Group();
  iceThroneGroup.position.set(0, 0, -18.5);
  worldGroup.add(iceThroneGroup);

  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8 - i * 1.2, 7.2 - i * 1.2, 0.5, 32),
      i === 2 ? matIce : matDeepIce
    );
    step.position.y = 0.25 + i * 0.45;
    step.receiveShadow = true;
    step.castShadow = true;
    iceThroneGroup.add(step);
  }

  // 王座冰椅與背後放射狀高聳冰晶拱扇
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 1.1, 24), matDeepIce);
  seat.position.y = 1.9;
  seat.castShadow = true;
  iceThroneGroup.add(seat);

  const fanSpecs = [
    [-2.4, 5.2, 0.36, 0.22],
    [-1.2, 6.8, 0.44, 0.11],
    [0, 8.2, 0.52, 0],
    [1.2, 6.8, 0.44, -0.11],
    [2.4, 5.2, 0.36, -0.22]
  ];
  for (const [fx, fh, fr, tilt] of fanSpecs) {
    const crystal = new THREE.Mesh(new THREE.CapsuleGeometry(fr, fh, 10, 16), matIce);
    crystal.position.set(fx, 1.6 + fh * 0.48, -1.6);
    crystal.rotation.z = tilt;
    crystal.castShadow = true;
    iceThroneGroup.add(crystal);
  }
  circleColliders.push({ x: 0, z: -18.5, radius: 5.2 });

  // 周圍圓潤巨型藍色冰柱（藍色冰柱環陣）
  const pillarCoords = [
    [-12, -12, 11.5, 1.25, 0.08],
    [12, -12, 12.2, 1.3, -0.09],
    [-15.5, -2, 10.2, 1.35, 0.12],
    [15.5, -2, 10.8, 1.3, -0.1],
    [-13.5, 9, 9.8, 1.2, 0.07],
    [13.5, 9, 10.0, 1.25, -0.08],
    [-8.5, 15.5, 8.8, 1.15, 0.06],
    [8.5, 15.5, 9.2, 1.15, -0.06],
    // 戰場內掩體冰柱
    [-7.5, -6.2, 5.4, 0.85, 0.06],
    [7.5, -6.2, 5.8, 0.85, -0.07],
    [-8.2, 4.2, 5.2, 0.82, 0.05],
    [8.2, 4.2, 5.5, 0.82, -0.05]
  ];

  for (const [px, pz, h, r, tilt] of pillarCoords) {
    const col = new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 10, 18), matIce);
    col.position.set(px, h * 0.44, pz);
    col.rotation.z = tilt;
    col.castShadow = true;
    col.receiveShadow = true;
    worldGroup.add(col);

    const baseDrift = new THREE.Mesh(new THREE.SphereGeometry(r * 1.45, 16, 12), matSnow);
    baseDrift.scale.set(1, 0.42, 1);
    baseDrift.position.set(px, 0.12, pz);
    worldGroup.add(baseDrift);

    circleColliders.push({ x: px, z: pz, radius: r * 1.2 });
  }

  // 遠景極光絲帶
  const aurora1 = new THREE.Mesh(
    new THREE.TorusGeometry(42, 2.2, 14, 64, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x3ef0d0, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  aurora1.position.set(0, 14, -36);
  worldGroup.add(aurora1);

  const aurora2 = new THREE.Mesh(
    new THREE.TorusGeometry(34, 1.6, 14, 56, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x7b68ff, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
  );
  aurora2.position.set(6, 18, -30);
  aurora2.rotation.y = 0.25;
  worldGroup.add(aurora2);

  // 可供 Q 念力掀飛的冰晶石塊
  createFlippableProp('iceRock', -4.2, 2.2, worldGroup, flippableProps);
  createFlippableProp('iceRock', 4.6, 1.6, worldGroup, flippableProps);
  createFlippableProp('iceRock', -3.8, -5.8, worldGroup, flippableProps);
  createFlippableProp('iceRock', 4.4, -5.5, worldGroup, flippableProps);
  createFlippableProp('iceRock', 0.2, 6.2, worldGroup, flippableProps);

  // 奧丁彩虹橋降臨光柱（預設隱藏，劇情觸發時綻放！）
  const bifrostBeamGroup = new THREE.Group();
  bifrostBeamGroup.position.set(0, 0, -5.5);
  bifrostBeamGroup.visible = false;
  const beamCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.9, 44, 32, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe494,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  beamCyl.position.y = 22;
  bifrostBeamGroup.add(beamCyl);

  const beamRune = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 3.8, 36),
    new THREE.MeshBasicMaterial({
      color: 0xffd56e,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  beamRune.rotation.x = -Math.PI / 2;
  beamRune.position.y = 0.08;
  bifrostBeamGroup.add(beamRune);
  worldGroup.add(bifrostBeamGroup);

  // 漫天細雪
  const snowCount = 750;
  const snowPos = new Float32Array(snowCount * 3);
  const snowSpd = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 48;
    snowPos[i * 3 + 1] = Math.random() * 20;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 48;
    snowSpd[i] = 1.4 + Math.random() * 2.0;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: 0xe6f6ff, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false })
  );
  worldGroup.add(snowPoints);

  const resolveMovement = (pos, radius = 0.5) => {
    const r = Math.hypot(pos.x, pos.z);
    const maxR = 17.5 - radius;
    if (r > maxR) {
      pos.x = (pos.x / r) * maxR;
      pos.z = (pos.z / r) * maxR;
    }
    for (let pass = 0; pass < 2; pass++) {
      for (const c of circleColliders) {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minDist = c.radius + radius;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist) {
          const d = Math.sqrt(dSq) || 0.0001;
          pos.x += (dx / d) * (minDist - d);
          pos.z += (dz / d) * (minDist - d);
        }
      }
    }
    pos.y = 0;
    return pos;
  };

  let t = 0;
  const update = (dt) => {
    t += dt;
    aurora1.rotation.y = Math.sin(t * 0.22) * 0.14;
    aurora2.rotation.y = 0.25 + Math.cos(t * 0.18) * 0.12;
    if (bifrostBeamGroup.visible) {
      beamRune.rotation.z += dt * 1.4;
      beamCyl.rotation.y -= dt * 1.2;
    }

    const posAttr = snowPoints.geometry.getAttribute('position');
    const arr = posAttr.array;
    for (let i = 0; i < snowCount; i++) {
      const idx = i * 3;
      arr[idx] += Math.sin(t * 0.9 + i) * 0.65 * dt;
      arr[idx + 1] -= snowSpd[i] * dt;
      if (arr[idx + 1] < 0) {
        arr[idx + 1] = 19 + Math.random() * 2;
        arr[idx] = (Math.random() - 0.5) * 48;
      }
    }
    posAttr.needsUpdate = true;

    updateFlippableProps(flippableProps, dt);
  };

  return {
    group: worldGroup,
    flippableProps,
    resolveMovement,
    update,
    setBifrostBeam: (visible) => {
      bifrostBeamGroup.visible = visible;
    },
    landmarks: {
      lokiStart: new THREE.Vector3(0, 0, 11.5),
      thorStart: new THREE.Vector3(-2.6, 0, 10.0),
      sifStart: new THREE.Vector3(2.6, 0, 10.0),
      odinRescuePos: new THREE.Vector3(0, 0, -5.5),
      throneCenter: new THREE.Vector3(0, 0, -18.5)
    }
  };
}

/**
 * =========================================================================
 * 第二章 場景四：彩虹橋決戰（彩虹光橋、浩瀚星空星雲、盡頭圓形金宮傳送門建築）
 * =========================================================================
 */
export function buildBifrostWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const flippableProps = [];
  scene.background = new THREE.Color(0x040612);
  scene.fog = new THREE.FogExp2(0x070a1c, 0.0055);

  // 1. 深空星雲天空球（平滑星雲漸層）
  const skyGeo = new THREE.SphereGeometry(220, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 }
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
      varying vec3 vDir;
      void main() {
        float y = vDir.y;
        vec3 deep = vec3(0.02, 0.03, 0.09);
        vec3 nebula1 = vec3(0.16, 0.06, 0.28);
        vec3 nebula2 = vec3(0.05, 0.22, 0.36);
        float band1 = smoothstep(-0.35, 0.45, sin(vDir.x * 3.2 + vDir.z * 2.1 + uTime * 0.04));
        float band2 = smoothstep(-0.2, 0.6, cos(vDir.y * 4.0 - vDir.x * 2.4));
        vec3 col = mix(deep, nebula1, band1 * 0.55);
        col = mix(col, nebula2, band2 * 0.45);
        col *= 0.85 + 0.15 * smoothstep(-0.8, 0.6, y);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  worldGroup.add(new THREE.Mesh(skyGeo, skyMat));

  // 浩瀚閃爍星空點陣
  const starCount = 1400;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xbce4ff),
    new THREE.Color(0xffe6a8),
    new THREE.Color(0xdcb8ff)
  ];
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 95 + Math.random() * 90;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = palette[i % palette.length];
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ size: 0.72, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false })
  );
  worldGroup.add(starField);

  // 星空環境光與戲劇主光
  const hemi = new THREE.HemisphereLight(0xbce8ff, 0x261d46, 1.15);
  worldGroup.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1d4, 1.85);
  keyLight.position.set(16, 26, 12);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 90;
  keyLight.shadow.camera.left = -22;
  keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 34;
  keyLight.shadow.camera.bottom = -34;
  worldGroup.add(keyLight);

  const portalLight = new THREE.PointLight(0x52e8ff, 8.5, 34, 1.3);
  portalLight.position.set(0, 6.2, -25.5);
  worldGroup.add(portalLight);

  // 2. 彩虹橋主橋面（流動炫彩彩虹光譜 Shader，平滑不積木）
  const bridgeGroup = new THREE.Group();
  worldGroup.add(bridgeGroup);

  const rainbowMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCrack: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uCrack;
      varying vec2 vUv;

      vec3 rainbow(float t) {
        vec3 a = vec3(0.55, 0.55, 0.58);
        vec3 b = vec3(0.45, 0.45, 0.42);
        vec3 c = vec3(1.0, 1.0, 1.0);
        vec3 d = vec3(0.00, 0.33, 0.67);
        return a + b * cos(6.28318 * (c * t + d));
      }

      void main() {
        float across = vUv.x;
        float along = vUv.y;
        float wave = sin(along * 18.0 - uTime * 2.4) * 0.04;
        vec3 prism = rainbow(across * 1.12 + wave + uTime * 0.06);

        // 細緻光暈流脈與晶體邊框
        float shimmer = 0.82 + 0.18 * sin(along * 42.0 - uTime * 4.5 + across * 8.0);
        float edgeGlow = smoothstep(0.0, 0.09, across) * smoothstep(1.0, 0.91, across);
        vec3 col = mix(vec3(0.95, 0.88, 0.62), prism * shimmer, edgeGlow);

        // 結尾裂痕能量爆發效果
        if (uCrack > 0.01) {
          float crackLine = smoothstep(0.04, 0.0, abs(along - 0.72 + sin(across * 16.0) * 0.03));
          col = mix(col, vec3(1.0, 0.98, 0.88) * 1.8, crackLine * uCrack);
        }
        gl_FragColor = vec4(col, 0.96);
      }
    `,
    transparent: true
  });

  const bridgeDeckGeo = new THREE.PlaneGeometry(11.6, 54, 16, 48);
  bridgeDeckGeo.rotateX(-Math.PI / 2);
  const bridgeDeck = new THREE.Mesh(bridgeDeckGeo, rainbowMat);
  bridgeDeck.position.set(0, 0, -1);
  bridgeDeck.receiveShadow = true;
  bridgeGroup.add(bridgeDeck);

  // 橋底平滑弧形能量龍骨
  const matGold = new THREE.MeshStandardMaterial({ color: 0xeec052, metalness: 0.82, roughness: 0.22 });
  const matBrightGold = new THREE.MeshStandardMaterial({ color: 0xffe082, metalness: 0.88, roughness: 0.16 });
  const underKeel = new THREE.Mesh(
    new THREE.CapsuleGeometry(4.2, 50, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0x1a2848, metalness: 0.55, roughness: 0.35 })
  );
  underKeel.rotation.x = Math.PI / 2;
  underKeel.scale.set(1.32, 0.16, 1);
  underKeel.position.set(0, -0.68, -1);
  bridgeGroup.add(underKeel);

  // 彩虹橋兩側平滑光軌與金色導能柱
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xa6f2ff,
    emissive: 0x3ac4ff,
    emissiveIntensity: 0.65,
    roughness: 0.18,
    metalness: 0.35,
    transparent: true,
    opacity: 0.82
  });
  for (const sx of [-5.85, 5.85]) {
    const rail = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 52, 10, 16), railMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx, 0.32, -1);
    bridgeGroup.add(rail);

    for (let pz = -22; pz <= 22; pz += 8.8) {
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.35, 18), matGold);
      pylon.position.set(sx, 0.65, pz);
      bridgeGroup.add(pylon);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), railMat);
      orb.position.set(sx, 1.48, pz);
      bridgeGroup.add(orb);
    }
  }

  // 可被 Q 念力掀翻飛射的彩虹橋稜鏡晶柱
  createFlippableProp('bifrostCrystal', -4.2, 4.5, bridgeGroup, flippableProps);
  createFlippableProp('bifrostCrystal', 4.2, 4.5, bridgeGroup, flippableProps);
  createFlippableProp('bifrostCrystal', -4.2, -7.5, bridgeGroup, flippableProps);
  createFlippableProp('bifrostCrystal', 4.2, -7.5, bridgeGroup, flippableProps);
  createFlippableProp('bifrostCrystal', -4.2, -16.5, bridgeGroup, flippableProps);
  createFlippableProp('bifrostCrystal', 4.2, -16.5, bridgeGroup, flippableProps);

  // 3. 盡頭圓形金色傳送門建築（海姆達爾觀測台 / 彩虹橋傳送圓頂）
  const observatoryGroup = new THREE.Group();
  observatoryGroup.position.set(0, 0, -29.5);
  bridgeGroup.add(observatoryGroup);

  // 圓形平台基座
  const obsBase = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 10.2, 1.6, 48), matGold);
  obsBase.position.y = -0.82;
  obsBase.receiveShadow = true;
  observatoryGroup.add(obsBase);

  const obsFloor = new THREE.Mesh(new THREE.CylinderGeometry(11.2, 11.2, 0.08, 48), rainbowMat);
  obsFloor.position.y = 0.01;
  observatoryGroup.add(obsFloor);

  // 宏偉圓形金色穹頂（後方開放式觀測穹頂）
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(11.2, 40, 28, Math.PI * 0.2, Math.PI * 1.6, 0, Math.PI * 0.56),
    matGold
  );
  dome.rotation.y = Math.PI * 0.5;
  dome.position.y = 0.2;
  observatoryGroup.add(dome);

  // 觀測台正面巨型圓形金色傳送拱門
  const portalArch = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.58, 18, 48), matBrightGold);
  portalArch.position.set(0, 6.2, 3.2);
  observatoryGroup.add(portalArch);

  // 三層同心旋轉金色星盤環
  const spinRing1 = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.16, 12, 48), matBrightGold);
  spinRing1.position.set(0, 6.2, 2.2);
  observatoryGroup.add(spinRing1);

  const spinRing2 = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.14, 12, 44), railMat);
  spinRing2.position.set(0, 6.2, 2.0);
  observatoryGroup.add(spinRing2);

  const spinRing3 = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.12, 12, 36), matBrightGold);
  spinRing3.position.set(0, 6.2, 1.8);
  observatoryGroup.add(spinRing3);

  // 傳送門中央漩渦能量光盤
  const vortexMat = new THREE.ShaderMaterial({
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
        float r = length(p);
        float a = atan(p.y, p.x);
        float swirl = sin(a * 6.0 - r * 12.0 + uTime * 3.5) * 0.5 + 0.5;
        vec3 inner = vec3(0.85, 0.98, 1.0);
        vec3 outer = vec3(0.22, 0.72, 1.0);
        vec3 edge = vec3(0.55, 0.35, 1.0);
        vec3 col = mix(inner, outer, smoothstep(0.0, 0.65, r));
        col = mix(col, edge, swirl * r * 0.7);
        float alpha = smoothstep(1.0, 0.15, r) * (0.65 + swirl * 0.3);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  const portalVortex = new THREE.Mesh(new THREE.CircleGeometry(4.8, 40), vortexMat);
  portalVortex.position.set(0, 6.2, 1.6);
  observatoryGroup.add(portalVortex);

  // 遠方阿斯嘉宏偉全景（南端正對彩虹橋：橋頭雙尖碑塔＋中央管風琴金宮＋密集金銅城市＋兩側水面＋瀑布流入星空＋雪山）
  const asgardFar = new THREE.Group();
  asgardFar.position.set(0, -1.5, 118);

  const farPalace = buildOrganPipePalace({ scale: 1.05 });
  farPalace.position.set(0, -1.5, 0);
  asgardFar.add(farPalace);

  const farCity = buildDenseAsgardCity({
    clearZones: [
      { type: 'circle', x: 0, z: 0, r: 38 },
      { type: 'box', minX: -20, maxX: 20, minZ: -110, maxZ: -12 }
    ],
    seed: 2026,
    innerRadius: 36,
    outerRadius: 120,
    count: 240,
    baseY: -4.8
  });
  asgardFar.add(farCity);

  // 連接彩虹橋南端的雙尖碑塔與海港水面
  const farObelisks = buildRainbowBridgeAndObelisks({
    bridgeLength: 74,
    bridgeWidth: 11.4,
    obeliskZ: 32,
    withObelisks: true
  });
  farObelisks.group.rotation.y = Math.PI; // 由遠景朝向北方彩虹橋戰場延伸
  farObelisks.group.position.set(0, 1.5, -14);
  asgardFar.add(farObelisks.group);

  // 遠方阿斯嘉海港水面與雪山瀑布（旋轉讓雪山矗立在金宮後方）
  const farLandscape = buildAsgardWaterWaterfallMountains({
    waterY: -5.2,
    seaRadius: 138,
    mountainCenterZ: 12,
    mountainRadius: 150
  });
  farLandscape.group.rotation.y = Math.PI;
  asgardFar.add(farLandscape.group);

  // 彩虹橋南端入口兩尊金色守護雕像
  for (const side of [-1, 1]) {
    const st = createAsgardHeroStatue(1.5, side < 0 ? 0 : 1);
    st.position.set(side * 7.8, 0.2, -92);
    st.rotation.y = Math.PI;
    asgardFar.add(st);
  }
  worldGroup.add(asgardFar);

  const resolveMovement = (pos, radius = 0.5) => {
    const maxX = 5.3 - radius;
    if (pos.x < -maxX) pos.x = -maxX;
    if (pos.x > maxX) pos.x = maxX;
    if (pos.z < -23.5 + radius) pos.z = -23.5 + radius;
    if (pos.z > 21.5 - radius) pos.z = 21.5 - radius;
    pos.y = 0;
    return pos;
  };

  let t = 0;
  const update = (dt) => {
    t += dt;
    skyMat.uniforms.uTime.value = t;
    rainbowMat.uniforms.uTime.value = t;
    vortexMat.uniforms.uTime.value = t;
    farObelisks.rainbowMat.uniforms.uTime.value = t;
    farLandscape.update(dt, t);
    starField.rotation.y += dt * 0.008;

    spinRing1.rotation.z = t * 0.65;
    spinRing2.rotation.z = -t * 0.95;
    spinRing2.rotation.x = Math.sin(t * 0.7) * 0.35;
    spinRing3.rotation.y = t * 1.15;

    updateFlippableProps(flippableProps, dt);
  };

  return {
    group: worldGroup,
    bridgeGroup,
    flippableProps,
    resolveMovement,
    update,
    setBridgeCrack: (amount) => {
      rainbowMat.uniforms.uCrack.value = amount;
    },
    setVoidFallMode: (isVoid) => {
      bridgeGroup.visible = !isVoid;
      asgardFar.visible = !isVoid;
    },
    landmarks: {
      lokiStart: new THREE.Vector3(0, 0, 12.5),
      thorStart: new THREE.Vector3(0, 0, -10.5),
      portalFocus: new THREE.Vector3(0, 5.2, -26.5)
    }
  };
}
