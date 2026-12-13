import * as THREE from 'three';

/**
 * 輔助：建立圓潤復古 TVA 橘色告示牌（CanvasTexture）
 */
function createTvaSignMesh(title, subtitle = '', { w = 3.2, h = 1.15, bg = '#d66814', fg = '#fff4df' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 184;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#24160c';
  ctx.beginPath();
  ctx.roundRect(0, 0, 512, 184, 24);
  ctx.fill();

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(10, 10, 492, 164, 18);
  ctx.fill();

  ctx.strokeStyle = '#ffcf76';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(18, 18, 476, 148, 14);
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 46px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText(title, 256, subtitle ? 76 : 94);

  if (subtitle) {
    ctx.font = '600 24px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    ctx.fillStyle = '#ffe9bd';
    ctx.fillText(subtitle, 256, 130);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
}

/**
 * 輔助：建立圓潤復古 TVA CRT 顯示器（帶橘色時間線波形畫面）
 */
function createRetroCrtProp(labelText = 'SACRED TIMELINE') {
  const g = new THREE.Group();
  const matCase = new THREE.MeshStandardMaterial({ color: 0x4f3f30, roughness: 0.48, metalness: 0.28 });
  const matBase = new THREE.MeshStandardMaterial({ color: 0x362b22, roughness: 0.52 });

  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.22, 16), matBase);
  stand.position.y = 0.11;
  g.add(stand);

  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), matCase);
  shell.scale.set(1.18, 0.92, 0.85);
  shell.position.set(0, 0.56, -0.05);
  shell.castShadow = true;
  g.add(shell);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1b0f06';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#ff982e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(16, 96);
  ctx.bezierCurveTo(80, 96, 110, 96, 240, 96);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 190, 90, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(118, 96);
  ctx.quadraticCurveTo(155, 62, 220, 52);
  ctx.stroke();
  ctx.fillStyle = '#ffc972';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(labelText, 128, 36);
  ctx.fillText('TVA MONITOR 1974', 128, 166);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.56), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, 0.56, 0.34);
  g.add(screen);

  return g;
}

/**
 * 輔助：通用圓形障礙物＋矩形邊界碰撞解算
 */
function resolveCircleColliders(pos, radius, colliders) {
  for (const c of colliders) {
    const dx = pos.x - c.x;
    const dz = pos.z - c.z;
    const minD = c.radius + radius;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD * minD) {
      const d = Math.sqrt(d2) || 0.001;
      pos.x = c.x + (dx / d) * minD;
      pos.z = c.z + (dz / d) * minD;
    }
  }
}

/**
 * 輔助：建立圓潤可念力掀翻的第四章場景物件
 */
function createCh4FlippableProp(type, x, z, parentGroup, flippableProps) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  if (type === 'rubble') {
    const mat = new THREE.MeshStandardMaterial({ color: 0x5c4b42, roughness: 0.72 });
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), mat);
    rock.scale.set(1.2, 0.72, 1.0);
    rock.position.y = 0.28;
    rock.castShadow = true;
    g.add(rock);
  } else if (type === 'crate') {
    const mat = new THREE.MeshStandardMaterial({ color: 0x7c5534, roughness: 0.52, metalness: 0.2 });
    const matBand = new THREE.MeshStandardMaterial({ color: 0xff8c28, emissive: 0xd95800, emissiveIntensity: 0.4 });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.78, 18), mat);
    barrel.position.y = 0.39;
    barrel.castShadow = true;
    g.add(barrel);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 8, 22), matBand);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.54;
    g.add(band);
  } else if (type === 'tvaCart') {
    const mat = new THREE.MeshStandardMaterial({ color: 0x6b5642, metalness: 0.4, roughness: 0.45 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.76, 20), mat);
    body.position.y = 0.38;
    body.castShadow = true;
    g.add(body);
  }

  parentGroup.add(g);
  flippableProps.push({
    group: g,
    vel: new THREE.Vector3(),
    angVel: new THREE.Vector3(),
    activePhysics: false,
    radius: 0.5
  });
}

function updateFlippableProps(props, dt) {
  for (const p of props) {
    if (!p.activePhysics) continue;
    p.vel.y -= 18 * dt;
    p.group.position.addScaledVector(p.vel, dt);
    p.group.rotation.x += p.angVel.x * dt;
    p.group.rotation.y += p.angVel.y * dt;
    p.group.rotation.z += p.angVel.z * dt;
    if (p.group.position.y < 0.26) {
      p.group.position.y = 0.26;
      p.vel.y = -p.vel.y * 0.4;
      p.vel.x *= 0.72;
      p.vel.z *= 0.72;
      p.angVel.multiplyScalar(0.75);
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
 * 場景一：TVA 入境處理大廳（橘棕色粗獷主義混凝土大廳）
 *   混凝土巨柱、橘色標誌、CRT 螢幕、排隊欄杆、Miss Minutes 站台、
 *   抽號碼牌機、一疊超高公文桌、發光橘色掃描門、換囚服更衣艙、
 *   以及「無限寶石當紙鎮」辦公桌特寫區！
 * =========================================================================
 */
export function buildTvaLobbyWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  scene.background = new THREE.Color(0x2c1d12);
  scene.fog = new THREE.FogExp2(0x332215, 0.015);

  const circleColliders = [];
  const flippableProps = [];

  // 溫暖橘棕 TVA 粗獷主義照明
  const hemi = new THREE.HemisphereLight(0xffddb0, 0x452d1c, 1.15);
  worldGroup.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe0b2, 1.5);
  keyLight.position.set(10, 22, 12);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -24;
  keyLight.shadow.camera.right = 24;
  keyLight.shadow.camera.top = 24;
  keyLight.shadow.camera.bottom = -24;
  worldGroup.add(keyLight);

  const amberFill = new THREE.PointLight(0xff8e28, 8.0, 28, 1.3);
  amberFill.position.set(0, 8.5, -2);
  worldGroup.add(amberFill);

  const matConcrete = new THREE.MeshStandardMaterial({ color: 0x7a5c44, roughness: 0.72, metalness: 0.08 });
  const matConcreteDark = new THREE.MeshStandardMaterial({ color: 0x4f3a2a, roughness: 0.78, metalness: 0.08 });
  const matFloor = new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.56, metalness: 0.14 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xc98c42, metalness: 0.74, roughness: 0.28 });
  const matOrangeGlow = new THREE.MeshStandardMaterial({
    color: 0xffb24c,
    emissive: 0xff6e0a,
    emissiveIntensity: 1.55,
    roughness: 0.18
  });
  const matWoodDesk = new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.5, metalness: 0.1 });

  // 復古水磨石大廳地板＋橘色導引紋路
  const floorGeo = new THREE.PlaneGeometry(38, 34);
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, matFloor);
  floor.receiveShadow = true;
  worldGroup.add(floor);

  for (const zLine of [-8, 0, 8]) {
    const strip = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 32, 6, 10), matOrangeGlow);
    strip.rotation.z = Math.PI / 2;
    strip.position.set(0, 0.04, zLine);
    worldGroup.add(strip);
  }

  // 四周粗獷主義暖棕混凝土巨牆＋拱頂肋條
  const wallBack = new THREE.Mesh(new THREE.PlaneGeometry(38, 14), matConcreteDark);
  wallBack.position.set(0, 7, -15.5);
  worldGroup.add(wallBack);

  const wallFront = new THREE.Mesh(new THREE.PlaneGeometry(38, 14), matConcreteDark);
  wallFront.rotation.y = Math.PI;
  wallFront.position.set(0, 7, 15.5);
  worldGroup.add(wallFront);

  for (const sx of [-17.5, 17.5]) {
    const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), matConcreteDark);
    sideWall.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    sideWall.position.set(sx, 7, 0);
    worldGroup.add(sideWall);
  }

  // 混凝土巨柱列（圓潤直紋粗獷巨柱＋頂部橘光環）
  for (const px of [-13.5, 13.5]) {
    for (const pz of [-11, -3.5, 4, 11]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.08, 13, 24), matConcrete);
      col.position.set(px, 6.5, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      worldGroup.add(col);

      const band = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.09, 10, 26), matOrangeGlow);
      band.rotation.x = Math.PI / 2;
      band.position.set(px, 10.6, pz);
      worldGroup.add(band);

      circleColliders.push({ x: px, z: pz, radius: 1.25 });
    }
  }

  // 宏偉圓弧混凝土橫樑與天花板暖橘燈帶
  for (const pz of [-11, -3.5, 4, 11]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(13.6, 0.55, 12, 42, Math.PI), matConcrete);
    arch.scale.set(1, 0.32, 1);
    arch.position.set(0, 10.5, pz);
    worldGroup.add(arch);
  }

  // 主牆巨幅橘色 TVA 標誌牌
  const mainSign = createTvaSignMesh('TVA 時間變異管理局', '入境處理大廳 · 為了所有時間，永遠如此', {
    w: 9.6,
    h: 2.5,
    bg: '#d96612'
  });
  mainSign.position.set(0, 7.6, -15.1);
  worldGroup.add(mainSign);

  // 排隊欄杆（金屬圓柱＋發光橘色伸縮帶）
  const stanchionRows = [
    [-7.5, 7.5], [-4.5, 7.5], [-1.5, 7.5],
    [-7.5, 4.2], [-4.5, 4.2], [-1.5, 4.2]
  ];
  for (const [sx, sz] of stanchionRows) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 1.05, 14), matBrass);
    post.position.set(sx, 0.525, sz);
    post.castShadow = true;
    worldGroup.add(post);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), matBrass);
    knob.position.set(sx, 1.08, sz);
    worldGroup.add(knob);
    circleColliders.push({ x: sx, z: sz, radius: 0.25 });
  }
  for (const sz of [7.5, 4.2]) {
    const belt = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 6.0, 6, 10), matOrangeGlow);
    belt.rotation.z = Math.PI / 2;
    belt.position.set(-4.5, 0.92, sz);
    worldGroup.add(belt);
  }

  // ===== 站點 1：抽號碼牌機（(-8.8, 0, 5.8)） =====
  const ticketMachine = new THREE.Group();
  ticketMachine.position.set(-8.8, 0, 5.8);
  const tmPost = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.35, 18), matConcrete);
  tmPost.position.y = 0.675;
  tmPost.castShadow = true;
  ticketMachine.add(tmPost);
  const tmHead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), matOrangeGlow);
  tmHead.scale.set(1.0, 0.85, 0.65);
  tmHead.position.y = 1.5;
  ticketMachine.add(tmHead);
  const tmSign = createTvaSignMesh('① 抽號碼牌', '請領取變體排隊號碼', { w: 2.2, h: 0.78 });
  tmSign.position.set(0, 2.55, 0);
  ticketMachine.add(tmSign);
  worldGroup.add(ticketMachine);
  circleColliders.push({ x: -8.8, z: 5.8, radius: 0.62 });

  // ===== 站點 2：簽文件櫃台與「一疊超高逐字稿紙堆」（(-8.2, 0, -2.2)） =====
  const paperDesk = new THREE.Group();
  paperDesk.position.set(-8.2, 0, -2.2);
  const deskBody = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 1.0, 24), matWoodDesk);
  deskBody.scale.set(1.15, 1, 0.65);
  deskBody.position.y = 0.5;
  deskBody.castShadow = true;
  paperDesk.add(deskBody);

  const crt1 = createRetroCrtProp('TRANSCRIPT LOG');
  crt1.position.set(-0.95, 1.0, -0.1);
  crt1.rotation.y = 0.45;
  paperDesk.add(crt1);

  // 超高一疊紙（荒謬逐字稿：初始 1.1m 高，互動後會再疊上第二疊！）
  const matPaper = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.72 });
  const paperStack1 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 1.05, 18), matPaper);
  paperStack1.position.set(0.38, 1.52, 0.15);
  paperStack1.castShadow = true;
  paperDesk.add(paperStack1);

  const paperStack2 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.85, 18), matPaper);
  paperStack2.position.set(0.38, 2.45, 0.15);
  paperStack2.visible = false;
  paperDesk.add(paperStack2);

  const paperSign = createTvaSignMesh('② 簽署文件', '確認你此生說過的每句話', { w: 2.5, h: 0.82 });
  paperSign.position.set(0, 3.35, 0);
  paperDesk.add(paperSign);
  worldGroup.add(paperDesk);
  circleColliders.push({ x: -8.2, z: -2.2, radius: 1.55 });

  // ===== 站點 3：時空靈光掃描門（(0, 0, -2.5)） =====
  const scannerGate = new THREE.Group();
  scannerGate.position.set(0, 0, -2.5);
  const archFrame = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.24, 14, 32, Math.PI), matConcrete);
  archFrame.position.y = 1.65;
  archFrame.castShadow = true;
  scannerGate.add(archFrame);
  for (const sx of [-1.75, 1.75]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.68, 16), matConcrete);
    leg.position.set(sx, 0.84, 0);
    scannerGate.add(leg);
    circleColliders.push({ x: sx, z: -2.5, radius: 0.42 });
  }
  const scanBeamMat = new THREE.MeshBasicMaterial({
    color: 0xffa638,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const scanBeam = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.2), scanBeamMat);
  scanBeam.position.set(0, 1.65, 0);
  scannerGate.add(scanBeam);

  const scanLine = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 3.0, 6, 10), matOrangeGlow);
  scanLine.rotation.z = Math.PI / 2;
  scanLine.position.set(0, 1.5, 0);
  scannerGate.add(scanLine);

  const scanSign = createTvaSignMesh('③ 時空掃描門', '驗證非機器人時間靈光', { w: 2.6, h: 0.82 });
  scanSign.position.set(0, 4.1, 0);
  scannerGate.add(scanSign);
  worldGroup.add(scannerGate);

  // ===== 站點 4：裝備更換艙（換米色 VARIANT 囚服，(8.2, 0, -2.2)） =====
  const uniformPod = new THREE.Group();
  uniformPod.position.set(8.2, 0, -2.2);
  const podBase = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.28, 28), matBrass);
  podBase.position.y = 0.14;
  uniformPod.add(podBase);
  const podRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.08, 10, 32), matOrangeGlow);
  podRing.rotation.x = Math.PI / 2;
  podRing.position.y = 2.95;
  uniformPod.add(podRing);
  const podCanopy = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.24, 28), matConcrete);
  podCanopy.position.y = 3.15;
  uniformPod.add(podCanopy);
  const podHoloMat = new THREE.MeshBasicMaterial({
    color: 0xffa438,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const podGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 2.75, 24, 1, true), podHoloMat);
  podGlass.position.y = 1.6;
  uniformPod.add(podGlass);
  const podSign = createTvaSignMesh('④ 換發囚服', '領取 VARIANT 米色制服', { w: 2.5, h: 0.82 });
  podSign.position.set(0, 4.0, 0);
  uniformPod.add(podSign);
  worldGroup.add(uniformPod);

  // ===== 站點 5：證物辦公桌（無限寶石當紙鎮特寫區！，(0, 0, -10.5)） =====
  const stonesDesk = new THREE.Group();
  stonesDesk.position.set(0, 0, -10.5);
  const sDeskBody = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.95, 1.02, 28), matWoodDesk);
  sDeskBody.scale.set(1.3, 1, 0.62);
  sDeskBody.position.y = 0.51;
  sDeskBody.castShadow = true;
  sDeskBody.receiveShadow = true;
  stonesDesk.add(sDeskBody);

  // 辦公桌上的成疊公文與開放式證物抽屜托盤
  const tray = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.72, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.45, metalness: 0.3 })
  );
  tray.scale.set(1.35, 1, 0.85);
  tray.position.set(0, 1.06, 0.12);
  stonesDesk.add(tray);

  const paperSheet = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.68), matPaper);
  paperSheet.position.set(-0.65, 1.05, 0.15);
  stonesDesk.add(paperSheet);

  // 六顆發光「無限寶石」隨便當紙鎮散落在桌盤與公文上！
  const infinityStones = [];
  const stoneSpecs = [
    { name: '空間寶石', color: 0x42cfff, pos: [-0.48, 1.15, 0.12], shape: 'cube' }, // 小宇宙魔方
    { name: '時間寶石', color: 0x38f288, pos: [-0.15, 1.14, 0.22], shape: 'gem' },
    { name: '心靈寶石', color: 0xffe042, pos: [0.16, 1.15, 0.08], shape: 'gem' },
    { name: '力量寶石', color: 0xb64cff, pos: [0.45, 1.14, 0.22], shape: 'orb' },
    { name: '現實寶石', color: 0xff3b4a, pos: [0.32, 1.14, -0.14], shape: 'gem' },
    { name: '靈魂寶石', color: 0xff8c24, pos: [-0.08, 1.14, -0.16], shape: 'orb' },
    { name: '額外時間寶石', color: 0x38f288, pos: [0.68, 1.14, -0.02], shape: 'gem' } // 甚至有重複的！
  ];
  for (const st of stoneSpecs) {
    const mat = new THREE.MeshStandardMaterial({
      color: st.color,
      emissive: st.color,
      emissiveIntensity: 1.55,
      roughness: 0.12,
      metalness: 0.25
    });
    const geo =
      st.shape === 'cube'
        ? new THREE.BoxGeometry(0.18, 0.18, 0.18)
        : st.shape === 'orb'
          ? new THREE.SphereGeometry(0.095, 16, 14)
          : new THREE.OctahedronGeometry(0.105, 1);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...st.pos);
    stonesDesk.add(mesh);
    infinityStones.push(mesh);
  }

  const stonesLight = new THREE.PointLight(0xffd896, 4.5, 9, 1.4);
  stonesLight.position.set(0, 1.9, 0.3);
  stonesDesk.add(stonesLight);

  const crt2 = createRetroCrtProp('EVIDENCE DESK');
  crt2.position.set(1.55, 1.02, -0.2);
  crt2.rotation.y = -0.45;
  stonesDesk.add(crt2);

  const stonesSign = createTvaSignMesh('證物檔案辦公桌', '沒收物品與紙鎮抽屜', { w: 2.8, h: 0.84 });
  stonesSign.position.set(0, 3.1, -0.3);
  stonesDesk.add(stonesSign);
  worldGroup.add(stonesDesk);
  circleColliders.push({ x: 0, z: -10.5, radius: 1.75 });

  return {
    worldGroup,
    flippableProps,
    landmarks: {
      lokiSpawn: new THREE.Vector3(0, 0, 10.5),
      b15Pos: new THREE.Vector3(2.8, 0, 8.6),
      missMinutesPos: new THREE.Vector3(8.5, 0, 7.6),
      ticketMachinePos: new THREE.Vector3(-8.8, 0, 5.8),
      paperDeskPos: new THREE.Vector3(-8.2, 0, -2.2),
      clerkPaperPos: new THREE.Vector3(-9.9, 0, -2.2),
      scannerGatePos: new THREE.Vector3(0, 0, -2.5),
      uniformPodPos: new THREE.Vector3(8.2, 0, -2.2),
      stonesDeskPos: new THREE.Vector3(0, 0, -10.5),
      caseyPos: new THREE.Vector3(0, 0, -12.4)
    },
    setExtraPaperVisible: (v) => {
      paperStack2.visible = v;
    },
    triggerScanFlash: () => {
      scanBeamMat.opacity = 0.72;
    },
    resolveMovement: (pos, radius = 0.5) => {
      pos.x = Math.max(-15.8, Math.min(15.8, pos.x));
      pos.z = Math.max(-13.8, Math.min(13.8, pos.z));
      resolveCircleColliders(pos, radius, circleColliders);
    },
    update: (dt, t) => {
      scanLine.position.y = 1.65 + Math.sin(t * 2.6) * 1.15;
      if (scanBeamMat.opacity > 0.28) {
        scanBeamMat.opacity = Math.max(0.28, scanBeamMat.opacity - dt * 0.9);
      }
      infinityStones.forEach((s, idx) => {
        s.rotation.y = t * (0.8 + idx * 0.12);
      });
    }
  };
}

/**
 * =========================================================================
 * 場景二：TVA 審判廳（高台法官 Ravonna、被告席、旁聽席與莫比烏斯進場）
 * =========================================================================
 */
export function buildTvaCourtroomWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  scene.background = new THREE.Color(0x21150e);
  scene.fog = new THREE.FogExp2(0x281a11, 0.018);

  const circleColliders = [];
  const flippableProps = [];

  const hemi = new THREE.HemisphereLight(0xffd7a3, 0x3b2416, 1.1);
  worldGroup.add(hemi);

  const spotJudge = new THREE.SpotLight(0xffe2b0, 18, 36, Math.PI / 3.4, 0.45);
  spotJudge.position.set(0, 14, -2);
  spotJudge.target.position.set(0, 2, -8);
  spotJudge.castShadow = true;
  worldGroup.add(spotJudge, spotJudge.target);

  const dirLight = new THREE.DirectionalLight(0xffc988, 1.1);
  dirLight.position.set(8, 16, 10);
  worldGroup.add(dirLight);

  const matWood = new THREE.MeshStandardMaterial({ color: 0x4f321e, roughness: 0.46, metalness: 0.14 });
  const matWall = new THREE.MeshStandardMaterial({ color: 0x5c422f, roughness: 0.72 });
  const matFloor = new THREE.MeshStandardMaterial({ color: 0x3d2a1c, roughness: 0.52 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xd49c46, metalness: 0.78, roughness: 0.24 });
  const matOrange = new THREE.MeshStandardMaterial({
    color: 0xffb44c,
    emissive: 0xff6e0c,
    emissiveIntensity: 1.5,
    roughness: 0.18
  });

  // 圓形莊嚴審判大廳地板
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 0.2, 48), matFloor);
  floor.position.y = -0.1;
  floor.receiveShadow = true;
  worldGroup.add(floor);

  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.08, 10, 48), matBrass);
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = 0.03;
  worldGroup.add(floorRing);

  // 環形粗獷木紋與混凝土牆壁
  const roomWall = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 16, 13, 40, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x453022, roughness: 0.7, side: THREE.BackSide })
  );
  roomWall.position.y = 6.5;
  worldGroup.add(roomWall);

  // 高聳法官高台（北方 z = -8.6）
  const daisGroup = new THREE.Group();
  daisGroup.position.set(0, 0, -8.6);
  worldGroup.add(daisGroup);

  const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.0, 1.35, 32), matWood);
  daisBase.scale.set(1.25, 1, 0.72);
  daisBase.position.y = 0.675;
  daisBase.receiveShadow = true;
  daisBase.castShadow = true;
  daisGroup.add(daisBase);

  // 法官弧形審判桌（站在高台上 y = 1.35）
  const bench = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 1.15, 28, 1, false, -Math.PI * 0.42, Math.PI * 0.84), matWood);
  bench.position.set(0, 1.92, 0.55);
  bench.castShadow = true;
  daisGroup.add(bench);

  const benchTrim = new THREE.Mesh(new THREE.TorusGeometry(3.46, 0.06, 10, 32, Math.PI * 0.84), matBrass);
  benchTrim.rotation.x = Math.PI / 2;
  benchTrim.rotation.z = Math.PI * 0.08;
  benchTrim.position.set(0, 2.5, 0.55);
  daisGroup.add(benchTrim);

  // 高台後方「時間守護者」三尊浮雕橘光紋章與審判廳橫幅
  const courtSign = createTvaSignMesh('TVA 時間審判庭', '神聖時間線最高仲裁所 · 編號 742', {
    w: 7.4,
    h: 1.95,
    bg: '#b85412'
  });
  courtSign.position.set(0, 6.2, -3.4);
  daisGroup.add(courtSign);

  for (const sx of [-2.4, 0, 2.4]) {
    const emblem = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 10, 28), matOrange);
    emblem.position.set(sx, 4.1, -3.3);
    daisGroup.add(emblem);
  }
  circleColliders.push({ x: 0, z: -8.6, radius: 4.5 });

  // 中央被告席圓台（帶橘色能量欄環）
  const dockGroup = new THREE.Group();
  dockGroup.position.set(0, 0, 1.4);
  worldGroup.add(dockGroup);
  const dockFloor = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.85, 0.14, 28), matBrass);
  dockFloor.position.y = 0.07;
  dockGroup.add(dockFloor);
  const dockGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.055, 10, 36), matOrange);
  dockGlow.rotation.x = Math.PI / 2;
  dockGlow.position.y = 0.16;
  dockGroup.add(dockGlow);

  // 兩側旁聽席圓弧木長椅
  for (const side of [-1, 1]) {
    for (let row = 0; row < 2; row++) {
      const benchSeat = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 3.8, 8, 14), matWood);
      benchSeat.rotation.x = Math.PI / 2;
      benchSeat.position.set(side * (6.8 + row * 2.2), 0.42, 2.2);
      benchSeat.castShadow = true;
      worldGroup.add(benchSeat);
      circleColliders.push({ x: side * (6.8 + row * 2.2), z: 2.2, radius: 1.1 });
    }
  }

  return {
    worldGroup,
    flippableProps,
    landmarks: {
      lokiSpawn: new THREE.Vector3(0, 0, 5.2),
      defendantPos: new THREE.Vector3(0, 0, 1.4),
      ravonnaPos: new THREE.Vector3(0, 1.35, -8.3),
      b15Pos: new THREE.Vector3(-2.8, 0, 0.6),
      hunterPos: new THREE.Vector3(2.8, 0, 0.6),
      mobiusEntryPos: new THREE.Vector3(9.5, 0, 6.2),
      mobiusStandPos: new THREE.Vector3(2.4, 0, 2.6)
    },
    resolveMovement: (pos, radius = 0.5) => {
      const dist = Math.hypot(pos.x, pos.z);
      if (dist > 13.5) {
        pos.x = (pos.x / dist) * 13.5;
        pos.z = (pos.z / dist) * 13.5;
      }
      resolveCircleColliders(pos, radius, circleColliders);
    },
    update: (dt, t) => {
      dockGlow.scale.setScalar(1 + Math.sin(t * 3.0) * 0.025);
    }
  };
}

/**
 * =========================================================================
 * 場景三：時間劇場（安靜沉重的小放映室）
 *   雙人對坐桌椅、復古放映機光束、大型動態剪影與閃回大銀幕！
 * =========================================================================
 */
export function buildTimeTheaterWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  scene.background = new THREE.Color(0x130e0b);
  scene.fog = new THREE.FogExp2(0x18110c, 0.026);

  const circleColliders = [];
  const flippableProps = [];

  const hemi = new THREE.HemisphereLight(0xffd2a4, 0x241710, 0.88);
  worldGroup.add(hemi);

  const tableLight = new THREE.PointLight(0xffad58, 6.8, 16, 1.4);
  tableLight.position.set(0, 4.4, 1.2);
  worldGroup.add(tableLight);

  const screenLight = new THREE.PointLight(0xffbe72, 5.2, 18, 1.3);
  screenLight.position.set(0, 3.6, -4.5);
  worldGroup.add(screenLight);

  const matWall = new THREE.MeshStandardMaterial({ color: 0x3b2a1f, roughness: 0.76 });
  const matFloor = new THREE.MeshStandardMaterial({ color: 0x2a1d15, roughness: 0.62 });
  const matTable = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.44, metalness: 0.14 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xc28a42, metalness: 0.72, roughness: 0.28 });

  // 密閉溫潤小放映室空間
  const floorGeo = new THREE.PlaneGeometry(18, 18);
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, matFloor);
  floor.receiveShadow = true;
  worldGroup.add(floor);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), matWall);
  backWall.position.set(0, 4.5, -7.8);
  worldGroup.add(backWall);

  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), matWall);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0, 4.5, 7.8);
  worldGroup.add(frontWall);

  for (const sx of [-8.2, 8.2]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), matWall);
    sw.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    sw.position.set(sx, 4.5, 0);
    worldGroup.add(sw);
  }

  // 中央審訊／談話小圓桌與兩張圓潤座椅
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.09, 28), matTable);
  tableTop.position.set(0, 0.88, 1.2);
  tableTop.castShadow = true;
  worldGroup.add(tableTop);

  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.36, 0.86, 18), matBrass);
  tableLeg.position.set(0, 0.43, 1.2);
  worldGroup.add(tableLeg);

  // 桌上的懷舊時間膠捲放映機
  const projector = new THREE.Group();
  projector.position.set(0, 1.06, 0.85);
  const projBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.24, 8, 12), matBrass);
  projBody.rotation.x = Math.PI / 2;
  projector.add(projBody);
  for (const rz of [-0.08, 0.1]) {
    const reel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 18), matBrass);
    reel.rotation.y = Math.PI / 2;
    reel.position.set(0, 0.18, rz);
    projector.add(reel);
  }
  worldGroup.add(projector);

  // 放映機投射錐形暖金光束（指向前方大銀幕！）
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffd288,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(3.4, 8.2, 24, 1, true), beamMat);
  beamCone.rotation.x = -Math.PI / 2 + 0.25;
  beamCone.position.set(0, 2.25, -3.0);
  worldGroup.add(beamCone);

  for (const [cx, cz] of [[-1.65, 1.2], [1.65, 1.2]]) {
    const chair = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.48, 18), matTable);
    chair.position.set(cx, 0.24, cz);
    worldGroup.add(chair);
  }
  circleColliders.push({ x: 0, z: 1.2, radius: 1.25 });

  // ===== 大型動態時間劇場銀幕（CanvasTexture：繪製童年／紐約／母親／死亡剪影閃回！） =====
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 432;
  const ctx = canvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(canvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;

  let currentSlide = 'standby';

  const drawSlide = (slideKey, time) => {
    const flicker = 0.94 + Math.sin(time * 24) * 0.04;
    ctx.fillStyle = '#0c0907';
    ctx.fillRect(0, 0, 768, 432);

    if (slideKey === 'standby') {
      const grad = ctx.createRadialGradient(384, 216, 20, 384, 216, 360);
      grad.addColorStop(0, '#4a2b12');
      grad.addColorStop(1, '#120a05');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 768, 432);
      ctx.strokeStyle = 'rgba(255, 186, 86, 0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(384, 216, 110, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd694';
      ctx.font = 'bold 34px "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('TVA 時間劇場 · 檔案編號 L1130', 384, 204);
      ctx.font = '22px "Noto Sans TC", sans-serif';
      ctx.fillStyle = '#d8b47c';
      ctx.fillText('準備放映：洛基·勞菲森的一生', 384, 250);
    } else if (slideKey === 'childhood') {
      // 閃回一：第一章阿斯嘉童年剪影（金宮尖塔、弗麗嘉與小洛基、遠方高大索爾）
      const grad = ctx.createLinearGradient(0, 0, 0, 432);
      grad.addColorStop(0, '#4f3812');
      grad.addColorStop(0.65, '#c28b2c');
      grad.addColorStop(1, '#261a08');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 768, 432);
      // 阿斯嘉金宮尖塔剪影
      ctx.fillStyle = 'rgba(28, 18, 6, 0.85)';
      ctx.beginPath();
      ctx.moveTo(260, 340);
      ctx.lineTo(310, 120);
      ctx.lineTo(360, 340);
      ctx.moveTo(350, 340);
      ctx.lineTo(390, 75);
      ctx.lineTo(430, 340);
      ctx.moveTo(420, 340);
      ctx.lineTo(470, 130);
      ctx.lineTo(520, 340);
      ctx.fill();
      // 弗麗嘉與小洛基剪影（牽手學翡翠蝴蝶魔法）
      ctx.fillStyle = '#140d06';
      ctx.beginPath();
      ctx.ellipse(250, 325, 22, 65, 0, 0, Math.PI * 2);
      ctx.arc(250, 245, 20, 0, Math.PI * 2);
      ctx.ellipse(315, 345, 16, 42, 0, 0, Math.PI * 2);
      ctx.arc(315, 294, 15, 0, Math.PI * 2);
      ctx.fill();
      // 翡翠蝴蝶光點
      ctx.fillStyle = '#52ffba';
      for (let i = 0; i < 6; i++) {
        const bx = 285 + Math.sin(time * 2 + i) * 35;
        const by = 240 + Math.cos(time * 2.5 + i * 1.4) * 24;
        ctx.beginPath();
        ctx.arc(bx, by, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff0cc';
      ctx.font = 'bold 28px "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('記憶片段 I · 阿斯嘉的童年與陰影', 384, 52);
    } else if (slideKey === 'newyork') {
      // 閃回二：第二三章 紐約大戰與史塔克大樓（彎角剪影＋藍光天洞）
      const grad = ctx.createLinearGradient(0, 0, 0, 432);
      grad.addColorStop(0, '#10243d');
      grad.addColorStop(0.6, '#2e5888');
      grad.addColorStop(1, '#121822');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 768, 432);
      // 天空傳送門藍光柱
      ctx.fillStyle = 'rgba(82, 220, 255, 0.35)';
      ctx.fillRect(354, 40, 60, 320);
      ctx.fillStyle = '#0c121b';
      // 曼哈頓高樓剪影
      for (const [bx, bw, bh] of [[60, 75, 210], [160, 90, 260], [280, 65, 190], [450, 80, 280], [560, 70, 220], [650, 80, 180]]) {
        ctx.fillRect(bx, 400 - bh, bw, bh);
      }
      // 中央洛基彎角頭盔剪影
      ctx.beginPath();
      ctx.arc(384, 295, 26, 0, Math.PI * 2);
      ctx.ellipse(384, 365, 32, 58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd562';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(368, 275);
      ctx.quadraticCurveTo(332, 230, 355, 195);
      ctx.moveTo(400, 275);
      ctx.quadraticCurveTo(436, 230, 413, 195);
      ctx.stroke();

      ctx.fillStyle = '#dff6ff';
      ctx.font = 'bold 28px "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('記憶片段 II · 王座執念與紐約之戰', 384, 52);
    } else if (slideKey === 'frigga') {
      // 閃回三：母親弗麗嘉的犧牲與葬禮船火光（溫暖卻哀傷的暗金色）
      const grad = ctx.createLinearGradient(0, 0, 0, 432);
      grad.addColorStop(0, '#16101c');
      grad.addColorStop(0.55, '#4c2620');
      grad.addColorStop(1, '#1c0f0d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 768, 432);
      // 阿斯嘉葬禮金船與漂浮星火
      ctx.fillStyle = 'rgba(255, 168, 62, 0.25)';
      ctx.beginPath();
      ctx.ellipse(384, 305, 180, 45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#120a09';
      ctx.beginPath();
      ctx.moveTo(250, 295);
      ctx.quadraticCurveTo(384, 345, 518, 295);
      ctx.lineTo(480, 272);
      ctx.lineTo(288, 272);
      ctx.closePath();
      ctx.fill();
      // 飄升金色星塵
      for (let i = 0; i < 18; i++) {
        const sx = 240 + ((i * 53) % 290);
        const sy = 290 - ((time * 28 + i * 24) % 190);
        ctx.fillStyle = 'rgba(255, 215, 118, 0.78)';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe2b4';
      ctx.font = 'bold 28px "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('未來片段 III · 母親弗麗嘉的殞落', 384, 52);
    } else if (slideKey === 'death') {
      // 閃回四：洛基自己的死亡——面對薩諾斯、與索爾最後的微笑
      const grad = ctx.createRadialGradient(384, 216, 30, 384, 216, 360);
      grad.addColorStop(0, '#361c3d');
      grad.addColorStop(0.65, '#190f24');
      grad.addColorStop(1, '#08060c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 768, 432);
      // 遠處巨大壓迫剪影與挺身直立的洛基
      ctx.fillStyle = '#07050a';
      ctx.beginPath();
      ctx.ellipse(275, 295, 78, 128, 0, 0, Math.PI * 2);
      ctx.arc(275, 148, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18362a';
      ctx.beginPath();
      ctx.ellipse(495, 325, 24, 64, 0, 0, Math.PI * 2);
      ctx.arc(495, 246, 18, 0, Math.PI * 2);
      ctx.fill();
      // 微弱綠光匕首反光
      ctx.strokeStyle = '#62ffba';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(465, 315);
      ctx.lineTo(432, 290);
      ctx.stroke();

      ctx.fillStyle = '#e8d4ff';
      ctx.font = 'bold 28px "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('未來終幕 IV · 「太陽終會再次照耀我們，哥哥。」', 384, 52);
    } else {
      // 影帶盡頭：復古靜電雪花＋「END OF TAPE」
      ctx.fillStyle = '#161210';
      ctx.fillRect(0, 0, 768, 432);
      for (let i = 0; i < 240; i++) {
        const x = (Math.sin(i * 12.9 + time * 19) * 0.5 + 0.5) * 768;
        const y = (Math.cos(i * 7.3 + time * 23) * 0.5 + 0.5) * 432;
        ctx.fillStyle = 'rgba(255, 224, 172, 0.22)';
        ctx.fillRect(x, y, 4, 2);
      }
      ctx.fillStyle = '#ffbc66';
      ctx.font = 'bold 34px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('— END OF FILE · 生命影帶結束 —', 384, 216);
    }

    // 復古底片刮痕與暗角邊框
    ctx.strokeStyle = `rgba(255, 210, 140, ${0.14 * flicker})`;
    ctx.lineWidth = 2;
    const scratchX = ((time * 130) % 768);
    ctx.beginPath();
    ctx.moveTo(scratchX, 0);
    ctx.lineTo(scratchX, 432);
    ctx.stroke();

    ctx.strokeStyle = '#7c5634';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 754, 418);

    screenTex.needsUpdate = true;
  };
  drawSlide('standby', 0);

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 4.95),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screenMesh.position.set(0, 3.65, -7.45);
  worldGroup.add(screenMesh);

  let lastDraw = -1;

  return {
    worldGroup,
    flippableProps,
    landmarks: {
      lokiSpawn: new THREE.Vector3(-1.65, 0, 4.6),
      lokiSeatPos: new THREE.Vector3(-1.65, 0, 1.2),
      mobiusSeatPos: new THREE.Vector3(1.65, 0, 1.2),
      tableCenter: new THREE.Vector3(0, 1.1, 1.2)
    },
    setReelSlide: (key) => {
      currentSlide = key;
      drawSlide(key, performance.now() * 0.001);
    },
    resolveMovement: (pos, radius = 0.5) => {
      pos.x = Math.max(-7.2, Math.min(7.2, pos.x));
      pos.z = Math.max(-5.5, Math.min(6.6, pos.z));
      resolveCircleColliders(pos, radius, circleColliders);
    },
    update: (dt, t) => {
      beamMat.opacity = 0.11 + Math.sin(t * 9.5) * 0.025;
      if (t - lastDraw > 0.09) {
        lastDraw = t;
        drawSlide(currentSlide, t);
      }
    }
  };
}

/**
 * =========================================================================
 * 場景四：末日星球（顧問任務／末日躲藏 · Lamentis-1 隕石墜落廢墟）
 *   燃燒橘紫天空、巨型碎裂行星、三座被岩漿裂谷分隔的廢墟高地、
 *   指定 TemPad 橘色傳送錨點（按 T 開橘色時間門跨谷追捕希爾維）、
 *   即時墜落隕石火球與逃生時間門平台！
 * =========================================================================
 */
export function buildApocalypseWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  scene.background = new THREE.Color(0x2e101c);
  scene.fog = new THREE.FogExp2(0x3a1520, 0.011);

  const circleColliders = [];
  const flippableProps = [];

  // 燃燒末日天空球 Shader（烈火橘紅＋紫羅蘭風暴）
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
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
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 horizon = vec3(0.95, 0.34, 0.12);
        vec3 mid = vec3(0.46, 0.12, 0.34);
        vec3 top = vec3(0.11, 0.05, 0.18);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.36, h));
        col = mix(col, top, smoothstep(0.3, 0.85, h));
        float wave = sin(vDir.x * 12.0 + uTime * 0.7) * sin(vDir.z * 10.0 - uTime * 0.5);
        col += vec3(0.85, 0.28, 0.1) * max(0.0, wave) * (1.0 - h) * 0.22;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  worldGroup.add(new THREE.Mesh(new THREE.SphereGeometry(260, 40, 28), skyMat));

  // 懸掛於末日天際的巨型碎裂星球（視覺奇觀！）
  const planetGroup = new THREE.Group();
  planetGroup.position.set(0, 56, -125);
  const planetMat = new THREE.MeshStandardMaterial({
    color: 0x62344d,
    emissive: 0xff4c18,
    emissiveIntensity: 0.42,
    roughness: 0.72
  });
  const planetCore = new THREE.Mesh(new THREE.SphereGeometry(32, 32, 24), planetMat);
  planetGroup.add(planetCore);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.DodecahedronGeometry(3.5 + (i % 3) * 1.8, 1), planetMat);
    shard.position.set(Math.cos(a) * 42, Math.sin(a) * 16 - 12, Math.sin(a * 2) * 10);
    planetGroup.add(shard);
  }
  worldGroup.add(planetGroup);

  const hemi = new THREE.HemisphereLight(0xff925c, 0x2c1428, 1.15);
  worldGroup.add(hemi);

  const sunLight = new THREE.DirectionalLight(0xffb474, 1.65);
  sunLight.position.set(16, 26, -14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -30;
  sunLight.shadow.camera.right = 30;
  sunLight.shadow.camera.top = 34;
  sunLight.shadow.camera.bottom = -34;
  worldGroup.add(sunLight);

  const matGround = new THREE.MeshStandardMaterial({ color: 0x3b2c36, roughness: 0.78, metalness: 0.12 });
  const matRuin = new THREE.MeshStandardMaterial({ color: 0x56434f, roughness: 0.68, metalness: 0.18 });
  const matLava = new THREE.MeshStandardMaterial({
    color: 0xff6e1a,
    emissive: 0xff3b08,
    emissiveIntensity: 1.6,
    roughness: 0.25
  });
  const matAnchor = new THREE.MeshStandardMaterial({
    color: 0xffbc4c,
    emissive: 0xff7208,
    emissiveIntensity: 1.8,
    roughness: 0.18
  });

  // 底部燃燒岩漿裂谷底層
  const lavaGeo = new THREE.PlaneGeometry(140, 140);
  lavaGeo.rotateX(-Math.PI / 2);
  const lavaFloor = new THREE.Mesh(lavaGeo, matLava);
  lavaFloor.position.y = -1.65;
  worldGroup.add(lavaFloor);

  // 三座由岩漿裂谷隔開的廢墟高地平台（玩家必須使用 T 鍵 TemPad 時間門跳躍追捕希爾維！）
  const zones = [
    { id: 0, name: '降落廢墟廣場', minX: -12.5, maxX: 12.5, minZ: 10.0, maxZ: 24.0 },
    { id: 1, name: '崩塌中庭廣場', minX: -12.5, maxX: 12.5, minZ: -7.5, maxZ: 5.0 },
    { id: 2, name: '隕石山脊逃生點', minX: -12.5, maxX: 12.5, minZ: -25.0, maxZ: -12.5 }
  ];

  for (const z of zones) {
    const w = z.maxX - z.minX;
    const d = z.maxZ - z.minZ;
    const cx = (z.minX + z.maxX) * 0.5;
    const cz = (z.minZ + z.maxZ) * 0.5;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 1.8, d + 1.6), matGround);
    slab.position.set(cx, -0.9, cz);
    slab.receiveShadow = true;
    worldGroup.add(slab);

    // 圓潤廢墟殘柱與傾倒圓拱裝飾
    for (const sx of [-9.2, 9.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.82, 4.4 + (z.id % 2) * 1.4, 18), matRuin);
      col.position.set(sx, 2.2, cz);
      col.rotation.z = sx < 0 ? 0.1 : -0.12;
      col.castShadow = true;
      worldGroup.add(col);
      circleColliders.push({ x: sx, z: cz, radius: 1.0 });
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.48, 12, 28, Math.PI * 0.72), matRuin);
    arch.position.set(z.id === 1 ? -4.5 : 4.5, 0.5, cz - 2.0);
    arch.rotation.y = z.id * 0.8;
    worldGroup.add(arch);

    createCh4FlippableProp('rubble', -4.2, cz + 1.2, worldGroup, flippableProps);
    createCh4FlippableProp('crate', 4.5, cz - 1.2, worldGroup, flippableProps);
  }

  // TemPad 指定橘色時間錨點（玩家靠近按 T 開橘色傳送門傳送到下一高地！）
  const tempadAnchors = [
    {
      id: 'zone0_fwd',
      pos: new THREE.Vector3(0, 0, 11.4),
      targetPos: new THREE.Vector3(0, 0, 3.6),
      targetYaw: Math.PI,
      label: '按 T 開時間門 → 躍過裂谷前往「崩塌中庭」'
    },
    {
      id: 'zone1_fwd',
      pos: new THREE.Vector3(0, 0, -6.2),
      targetPos: new THREE.Vector3(0, 0, -14.0),
      targetYaw: Math.PI,
      label: '按 T 開時間門 → 躍過裂谷追上「希爾維」'
    },
    {
      id: 'zone2_escape',
      pos: new THREE.Vector3(0, 0, -22.2),
      targetPos: new THREE.Vector3(0, 0, -22.2),
      targetYaw: 0,
      isExtraction: true,
      label: '按 T 開啟逃生橘色時間門逃離末日星球！'
    }
  ];

  const anchorMeshes = [];
  for (const anc of tempadAnchors) {
    const ag = new THREE.Group();
    ag.position.copy(anc.pos);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 10, 32), matAnchor);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    ag.add(ring);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 2.2, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xff8c24,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    pillar.position.y = 1.1;
    ag.add(pillar);

    worldGroup.add(ag);
    anchorMeshes.push({ group: ag, ring, anchor: anc });
  }

  // 背景即時墜落隕石火球群（純視覺＋地面爆炸點可由 Manager 配合警告）
  const skyMeteors = [];
  const matMeteor = new THREE.MeshStandardMaterial({
    color: 0x3b2220,
    emissive: 0xff5a14,
    emissiveIntensity: 1.8,
    roughness: 0.4
  });
  const matTail = new THREE.MeshBasicMaterial({
    color: 0xff942e,
    transparent: true,
    opacity: 0.68
  });
  for (let i = 0; i < 8; i++) {
    const mg = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + (i % 3) * 0.25, 1), matMeteor);
    mg.add(rock);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.55, 4.6, 10), matTail);
    tail.position.y = 2.6;
    mg.add(tail);
    mg.rotation.z = -0.45;
    mg.rotation.x = 0.28;
    worldGroup.add(mg);
    skyMeteors.push({
      group: mg,
      start: new THREE.Vector3((i - 3.5) * 14, 46 + (i % 3) * 12, -35 + (i % 4) * 14),
      speed: 18 + (i % 4) * 5,
      progress: Math.random()
    });
  }

  return {
    worldGroup,
    flippableProps,
    tempadAnchors,
    zones,
    landmarks: {
      lokiSpawn: new THREE.Vector3(0, 0, 20.5),
      mobiusPos: new THREE.Vector3(-3.2, 0, 19.2),
      hunter1Pos: new THREE.Vector3(3.2, 0, 18.8),
      sylvieIntroPos: new THREE.Vector3(0, 0, 13.8),
      sylvieMidPos: new THREE.Vector3(0, 0, -2.5),
      sylvieRidgePos: new THREE.Vector3(0, 0, -18.5),
      extractionPos: new THREE.Vector3(0, 0, -22.2)
    },
    resolveMovement: (pos, radius = 0.5) => {
      // 根據當前 Z 所屬平台夾住邊界，防止掉入岩漿裂谷（強制使用 TemPad 跨越裂谷！）
      let activeZone = zones[0];
      let bestDist = Infinity;
      for (const z of zones) {
        const cz = (z.minZ + z.maxZ) * 0.5;
        const d = Math.abs(pos.z - cz);
        if (d < bestDist) {
          bestDist = d;
          activeZone = z;
        }
      }
      pos.x = Math.max(activeZone.minX + radius, Math.min(activeZone.maxX - radius, pos.x));
      pos.z = Math.max(activeZone.minZ + radius, Math.min(activeZone.maxZ - radius, pos.z));
      resolveCircleColliders(pos, radius, circleColliders);
    },
    update: (dt, t) => {
      skyMat.uniforms.uTime.value = t;
      planetGroup.rotation.y = t * 0.04;
      updateFlippableProps(flippableProps, dt);

      anchorMeshes.forEach((a, idx) => {
        a.ring.scale.setScalar(1 + Math.sin(t * 4 + idx) * 0.06);
      });

      for (const m of skyMeteors) {
        m.progress += (dt * m.speed) / 55;
        if (m.progress >= 1) {
          m.progress = 0;
          m.start.x = (Math.random() - 0.5) * 84;
          m.start.z = (Math.random() - 0.5) * 70 - 10;
        }
        const p = m.progress;
        m.group.position.set(
          m.start.x + p * 22,
          m.start.y * (1 - p) - 4 * p,
          m.start.z + p * 14
        );
      }
    }
  };
}

/**
 * =========================================================================
 * 場景五：虛空與變體們（The Void · 可探索廢墟據點）
 *   紫色風暴天空、被剪除的建築拼貼（傾倒阿斯嘉尖塔、斷裂 QENG 摩天樓、
 *   斜插郵輪船頭、地下據點遮蔽物）、遠景巡邏巨獸阿里奧斯（Alioth）與躲避風暴掩體、
 *   小孩洛基低矮通道解謎、鱷魚洛基水道機關、希爾維附身守衛開門、總統洛基軍閥戰場、
 *   以及老年洛基結尾召喚的「整座黃金阿斯嘉幻象」！
 * =========================================================================
 */
export function buildVoidWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  scene.background = new THREE.Color(0x1f1430);
  scene.fog = new THREE.FogExp2(0x281a3d, 0.0085);

  const circleColliders = [];
  const flippableProps = [];

  // 紫色風暴天空球 Shader
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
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
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 horizon = vec3(0.46, 0.34, 0.52);
        vec3 mid = vec3(0.24, 0.14, 0.38);
        vec3 top = vec3(0.09, 0.06, 0.18);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.34, h));
        col = mix(col, top, smoothstep(0.28, 0.88, h));
        float swirl = sin(vDir.x * 9.0 + uTime * 0.45) * cos(vDir.z * 9.0 - uTime * 0.35);
        col += vec3(0.42, 0.18, 0.65) * max(0.0, swirl) * 0.24;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  worldGroup.add(new THREE.Mesh(new THREE.SphereGeometry(280, 42, 28), skyMat));

  const hemi = new THREE.HemisphereLight(0xd4b6ff, 0x3b352e, 1.15);
  worldGroup.add(hemi);

  const dirLight = new THREE.DirectionalLight(0xf0dcff, 1.35);
  dirLight.position.set(18, 30, 16);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.left = -36;
  dirLight.shadow.camera.right = 36;
  dirLight.shadow.camera.top = 36;
  dirLight.shadow.camera.bottom = -36;
  worldGroup.add(dirLight);

  // 虛空荒原大地
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x4b4642, roughness: 0.84, metalness: 0.06 });
  const groundGeo = new THREE.PlaneGeometry(140, 140);
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  worldGroup.add(ground);

  const matConcrete = new THREE.MeshStandardMaterial({ color: 0x645c56, roughness: 0.72, metalness: 0.12 });
  const matRust = new THREE.MeshStandardMaterial({ color: 0x6f4432, roughness: 0.66, metalness: 0.32 });
  const matGoldRuin = new THREE.MeshStandardMaterial({ color: 0xc29a42, roughness: 0.38, metalness: 0.62 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x3b4d5e, roughness: 0.26, metalness: 0.74 });
  const matOrangeGlow = new THREE.MeshStandardMaterial({
    color: 0xffb24c,
    emissive: 0xff6e0a,
    emissiveIntensity: 1.5
  });

  // ===== 被剪除的建築拼貼奇觀 =====
  // 1) 東南傾倒的阿斯嘉金色尖塔殘骸
  const asgardSpire = new THREE.Group();
  asgardSpire.position.set(22, 0, 16);
  asgardSpire.rotation.z = 0.42;
  const spireShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.8, 16, 22), matGoldRuin);
  spireShaft.position.y = 6.5;
  spireShaft.castShadow = true;
  asgardSpire.add(spireShaft);
  const spireTip = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5.5, 20), matGoldRuin);
  spireTip.position.y = 17.0;
  asgardSpire.add(spireTip);
  worldGroup.add(asgardSpire);
  circleColliders.push({ x: 22, z: 16, radius: 3.2 });

  // 2) 西北半埋斷裂「QENG」摩天樓（彩蛋！）
  const qengTower = new THREE.Group();
  qengTower.position.set(-23, 0, -16);
  qengTower.rotation.set(0.18, 0.4, -0.22);
  const towerBody = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.2, 22, 24), matGlass);
  towerBody.position.y = 9.5;
  towerBody.castShadow = true;
  qengTower.add(towerBody);
  const qengSign = createTvaSignMesh('QENG', 'PRUNED TOWER · VOID', { w: 4.4, h: 1.4, bg: '#26425c', fg: '#9ce6ff' });
  qengSign.position.set(0, 15.5, 3.8);
  qengTower.add(qengSign);
  worldGroup.add(qengTower);
  circleColliders.push({ x: -23, z: -16, radius: 4.5 });

  // 3) 東北斜插荒原的廢棄巨輪船頭
  const shipProw = new THREE.Group();
  shipProw.position.set(24, 0, -14);
  shipProw.rotation.set(-0.25, -0.6, 0.2);
  const hull = new THREE.Mesh(new THREE.ConeGeometry(4.5, 16, 18), matRust);
  hull.rotation.x = Math.PI * 0.42;
  hull.position.y = 4.6;
  hull.castShadow = true;
  shipProw.add(hull);
  worldGroup.add(shipProw);
  circleColliders.push({ x: 24, z: -14, radius: 4.2 });

  // 4) 中央廢墟據點與 Alioth 風暴躲避掩體（3 座圓弧混凝土掩體亭，風暴來襲時躲進去不受傷害！）
  const shelterSpots = [
    new THREE.Vector3(-4.5, 0, 7.5),
    new THREE.Vector3(6.5, 0, 2.5),
    new THREE.Vector3(-5.5, 0, -8.5)
  ];
  for (const sp of shelterSpots) {
    const sg = new THREE.Group();
    sg.position.copy(sp);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.45, 24), matConcrete);
    roof.position.y = 3.1;
    roof.castShadow = true;
    sg.add(roof);
    for (const a of [0.6, 2.5, 4.4]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.1, 14), matConcrete);
      p.position.set(Math.cos(a) * 2.1, 1.55, Math.sin(a) * 2.1);
      sg.add(p);
    }
    const safeRing = new THREE.Mesh(
      new THREE.RingGeometry(2.15, 2.45, 32),
      new THREE.MeshBasicMaterial({ color: 0x52ffbc, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    safeRing.rotation.x = -Math.PI / 2;
    safeRing.position.y = 0.06;
    sg.add(safeRing);
    worldGroup.add(sg);
  }

  // ===== 解謎區 A：小孩洛基專屬低矮崩塌通道（西側 x: -13..-22, z: 7..11） =====
  const tunnelGroup = new THREE.Group();
  tunnelGroup.position.set(-16.5, 0, 9.0);
  worldGroup.add(tunnelGroup);
  // 圓弧混凝土低頂管道（成人太高進不去，1:5 小孩洛基輕鬆鑽進去拿虛空鑰匙！）
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.36, 12, 24, Math.PI), matConcrete);
    seg.rotation.y = Math.PI / 2;
    seg.scale.set(1, 0.92, 1);
    seg.position.set(-i * 1.8, 0.25, 0);
    seg.castShadow = true;
    tunnelGroup.add(seg);
  }
  const tunnelSign = createTvaSignMesh('低矮坍塌通道', '僅兒童身形（小孩洛基）可鑽入取鑰匙', {
    w: 3.1,
    h: 0.92,
    bg: '#1c6b48'
  });
  tunnelSign.position.set(1.8, 2.8, 0);
  tunnelSign.rotation.y = Math.PI / 2;
  tunnelGroup.add(tunnelSign);

  // 通道深處發光「虛空金鑰」
  const voidKeyGroup = new THREE.Group();
  voidKeyGroup.position.set(-22.2, 0.85, 9.0);
  const keyMat = new THREE.MeshStandardMaterial({
    color: 0xffe46b,
    emissive: 0xffb822,
    emissiveIntensity: 1.5,
    metalness: 0.8,
    roughness: 0.18
  });
  const keyHead = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 10, 22), keyMat);
  voidKeyGroup.add(keyHead);
  const keyBlade = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.42, 6, 10), keyMat);
  keyBlade.position.y = -0.35;
  voidKeyGroup.add(keyBlade);
  worldGroup.add(voidKeyGroup);

  // ===== 解謎區 B：鱷魚洛基排水道與橘色電源電纜機關（東側 x: 14, z: 8.5） =====
  const waterwayGroup = new THREE.Group();
  waterwayGroup.position.set(14.5, 0, 8.5);
  worldGroup.add(waterwayGroup);
  const pipeRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.22, 12, 24), matRust);
  pipeRing.rotation.y = Math.PI / 2;
  pipeRing.position.y = 1.0;
  waterwayGroup.add(pipeRing);
  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(2.1, 24),
    new THREE.MeshStandardMaterial({ color: 0x264852, roughness: 0.16, metalness: 0.45 })
  );
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.set(-0.8, 0.04, 0);
  waterwayGroup.add(puddle);
  const cableMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 1.5, 8, 12), matOrangeGlow);
  cableMesh.position.set(0.15, 0.85, 0);
  waterwayGroup.add(cableMesh);
  const wwSign = createTvaSignMesh('排水道電纜機關', '派鱷魚洛基鑽入咬斷電源！', {
    w: 2.8,
    h: 0.86,
    bg: '#246e3c'
  });
  wwSign.position.set(0, 2.75, 0);
  wwSign.rotation.y = -Math.PI / 2;
  waterwayGroup.add(wwSign);

  // ===== 解謎區 C：希爾維附身守衛開門的 TVA 封鎖閘門（北側 x: 0, z: -13.5） =====
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, -13.5);
  worldGroup.add(gateGroup);
  for (const sx of [-3.4, 3.4]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 5.2, 18), matConcrete);
    pillar.position.set(sx, 2.6, 0);
    pillar.castShadow = true;
    gateGroup.add(pillar);
    circleColliders.push({ x: sx, z: -13.5, radius: 0.9 });
  }
  const gateTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 6.8, 8, 16), matConcrete);
  gateTop.rotation.z = Math.PI / 2;
  gateTop.position.set(0, 5.2, 0);
  gateGroup.add(gateTop);

  // 可開啟的能量閘門面板
  const gateDoorMat = new THREE.MeshStandardMaterial({
    color: 0xff9a38,
    emissive: 0xff6208,
    emissiveIntensity: 1.35,
    transparent: true,
    opacity: 0.72
  });
  const gateDoor = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.6), gateDoorMat);
  gateDoor.position.set(0, 2.3, 0);
  gateGroup.add(gateDoor);

  // 閘門右側強化玻璃控制亭（裡面站著一名不肯開門的 TVA 閘門守衛，需要希爾維附身他來開門！）
  const booth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, 3.2, 22, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x8ad4ff,
      transparent: true,
      opacity: 0.34,
      roughness: 0.14,
      side: THREE.DoubleSide
    })
  );
  booth.position.set(4.8, 1.6, 0.8);
  gateGroup.add(booth);

  const gateSign = createTvaSignMesh('通往阿里奧斯山脊閘門', '與希爾維合作：附身守衛解除封鎖', {
    w: 4.4,
    h: 1.15,
    bg: '#8a3e16'
  });
  gateSign.position.set(0, 6.3, 0.3);
  gateGroup.add(gateSign);

  let bunkerGateOpen = false;

  // ===== 遠景巨型吞噬獸阿里奧斯（Alioth：翻騰紫黑風暴巨雲＋雙發光紫眼！） =====
  const aliothGroup = new THREE.Group();
  aliothGroup.position.set(0, 12, -38);
  worldGroup.add(aliothGroup);

  const matCloudDark = new THREE.MeshStandardMaterial({
    color: 0x1d112b,
    emissive: 0x5c2294,
    emissiveIntensity: 0.65,
    roughness: 0.9,
    transparent: true,
    opacity: 0.88
  });
  const matCloudGlow = new THREE.MeshStandardMaterial({
    color: 0x9b54ff,
    emissive: 0x8a38ff,
    emissiveIntensity: 1.8,
    transparent: true,
    opacity: 0.62
  });

  const aliothPuffs = [];
  const puffSpecs = [
    [0, 0, 0, 8.5], [-7.5, -1.2, 2.2, 6.4], [7.5, -1.0, 2.0, 6.4],
    [-4.2, 4.5, -1.5, 5.8], [4.5, 4.8, -1.2, 5.8], [0, -3.5, 4.2, 5.5],
    [-11, 2.0, -2.0, 5.0], [11, 2.2, -2.0, 5.0]
  ];
  for (const [px, py, pz, pr] of puffSpecs) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 18, 16), matCloudDark);
    puff.position.set(px, py, pz);
    aliothGroup.add(puff);
    aliothPuffs.push({ mesh: puff, base: new THREE.Vector3(px, py, pz) });
  }
  for (const sx of [-2.8, 2.8]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12), matCloudGlow);
    eye.scale.set(1.4, 0.75, 0.8);
    eye.position.set(sx, 1.4, 7.6);
    aliothGroup.add(eye);
  }
  const aliothLight = new THREE.PointLight(0x9b48ff, 18, 65, 1.2);
  aliothLight.position.set(0, 2, 10);
  aliothGroup.add(aliothLight);

  // ===== 老年洛基終幕召喚：「整座黃金阿斯嘉幻象城」（初始隱藏，犧牲演出時華麗升起！） =====
  const asgardMirageGroup = new THREE.Group();
  asgardMirageGroup.position.set(-18, 0, -28);
  asgardMirageGroup.visible = false;
  worldGroup.add(asgardMirageGroup);

  const matMirageGold = new THREE.MeshStandardMaterial({
    color: 0xffe478,
    emissive: 0x38f29c,
    emissiveIntensity: 1.15,
    transparent: true,
    opacity: 0.84,
    roughness: 0.18,
    metalness: 0.65
  });

  const mirageBase = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 10.5, 2.2, 32), matMirageGold);
  mirageBase.position.y = 1.1;
  asgardMirageGroup.add(mirageBase);

  const spireLayouts = [
    [0, 18, 0, 1.4, 3.2, 18],
    [-4.2, 11.5, 2.2, 0.9, 1.9, 11.5],
    [4.2, 11.5, 2.2, 0.9, 1.9, 11.5],
    [-3.2, 13.5, -3.2, 1.0, 2.0, 13.5],
    [3.2, 13.5, -3.2, 1.0, 2.0, 13.5]
  ];
  for (const [sx, sy, sz, rt, rb, sh] of spireLayouts) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, sh, 20), matMirageGold);
    tower.position.set(sx, sy * 0.5 + 1.8, sz);
    asgardMirageGroup.add(tower);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(rt * 1.15, sh * 0.35, 18), matMirageGold);
    tip.position.set(sx, sy + 1.8 + sh * 0.17, sz);
    asgardMirageGroup.add(tip);
  }
  const mirageLight = new THREE.PointLight(0xffe066, 20, 48, 1.2);
  mirageLight.position.set(0, 12, 4);
  asgardMirageGroup.add(mirageLight);

  // 虛空可念力掀翻廢墟雜物
  for (const [px, pz] of [[-2, 4], [3, -2], [-7, -2], [8, -4], [0, -7]]) {
    createCh4FlippableProp(px % 2 === 0 ? 'rubble' : 'crate', px, pz, worldGroup, flippableProps);
  }

  // TemPad 虛空快速傳送錨點（按 T 在據點中心、西側通道口與北方閘門前跳躍！）
  const tempadAnchors = [
    {
      id: 'void_hub',
      pos: new THREE.Vector3(0, 0, 14.5),
      targetPos: new THREE.Vector3(-9.5, 0, 8.8),
      targetYaw: -Math.PI * 0.5,
      label: '按 T 開時間門 → 傳送至「西側通道區」'
    },
    {
      id: 'void_west',
      pos: new THREE.Vector3(-9.5, 0, 11.5),
      targetPos: new THREE.Vector3(9.5, 0, 8.5),
      targetYaw: Math.PI * 0.5,
      label: '按 T 開時間門 → 傳送至「東側排水道區」'
    },
    {
      id: 'void_east',
      pos: new THREE.Vector3(9.5, 0, 11.5),
      targetPos: new THREE.Vector3(0, 0, -9.2),
      targetYaw: Math.PI,
      label: '按 T 開時間門 → 傳送至「北方封鎖閘門前」'
    },
    {
      id: 'void_north',
      pos: new THREE.Vector3(0, 0, -9.2),
      targetPos: new THREE.Vector3(0, 0, 14.5),
      targetYaw: Math.PI,
      label: '按 T 開時間門 → 返回「虛空據點中心」'
    }
  ];
  const anchorRings = [];
  for (const anc of tempadAnchors) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 10, 28), matOrangeGlow);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(anc.pos.x, 0.08, anc.pos.z);
    worldGroup.add(ring);
    anchorRings.push(ring);
  }

  let mirageScale = 0;
  let mirageActive = false;
  let aliothDistracted = false;

  return {
    worldGroup,
    flippableProps,
    tempadAnchors,
    shelterSpots,
    aliothGroup,
    voidKeyGroup,
    landmarks: {
      lokiSpawn: new THREE.Vector3(0, 0, 16.5),
      classicPos: new THREE.Vector3(-3.8, 0, 12.2),
      kidPos: new THREE.Vector3(-11.8, 0, 9.0),
      gatorStartPos: new THREE.Vector3(-1.8, 0, 14.2),
      boastfulPos: new THREE.Vector3(5.8, 0, 11.8),
      sylviePos: new THREE.Vector3(2.4, 0, -9.8),
      gateGuardPos: new THREE.Vector3(4.8, 0, -12.7),
      bunkerGatePos: new THREE.Vector3(0, 0, -13.5),
      waterwayPos: new THREE.Vector3(14.5, 0, 8.5),
      tunnelEntryPos: new THREE.Vector3(-13.8, 0, 9.0),
      voidKeyPos: new THREE.Vector3(-22.2, 0, 9.0),
      warlordArenaPos: new THREE.Vector3(0, 0, -1.5),
      aliothRidgePos: new THREE.Vector3(0, 0, -21.5)
    },
    setVoidKeyVisible: (v) => {
      voidKeyGroup.visible = v;
    },
    setWaterwayBroken: () => {
      cableMesh.visible = false;
    },
    openBunkerGate: () => {
      bunkerGateOpen = true;
      gateDoor.visible = false;
    },
    summonAsgardMirage: () => {
      mirageActive = true;
      asgardMirageGroup.visible = true;
      mirageScale = 0.05;
      asgardMirageGroup.scale.setScalar(mirageScale);
    },
    setAliothDistracted: (v) => {
      aliothDistracted = v;
    },
    resolveMovement: (pos, radius = 0.5, { isKidLoki = false } = {}) => {
      // 低矮坍塌通道：成人洛基無法進入 x < -14.2 的通道，小孩洛基可順利鑽至 x = -23.2 取鑰匙！
      const minX = isKidLoki && pos.z > 6.6 && pos.z < 11.4 ? -23.4 : -14.2;
      pos.x = Math.max(minX, Math.min(18.5, pos.x));

      const minZ = bunkerGateOpen ? -24.5 : -12.2;
      pos.z = Math.max(minZ, Math.min(20.5, pos.z));

      if (isKidLoki && pos.x < -14.0) {
        pos.z = Math.max(7.6, Math.min(10.4, pos.z));
      }
      resolveCircleColliders(pos, radius, circleColliders);
    },
    update: (dt, t) => {
      skyMat.uniforms.uTime.value = t;
      updateFlippableProps(flippableProps, dt);

      voidKeyGroup.rotation.y = t * 2.2;
      voidKeyGroup.position.y = 0.92 + Math.sin(t * 3.0) * 0.14;

      anchorRings.forEach((r, i) => {
        r.scale.setScalar(1 + Math.sin(t * 3.6 + i) * 0.05);
      });

      // 阿里奧斯在遠方緩慢巡邏，若老年洛基召喚了阿斯嘉幻象則被吸引轉向幻象城！
      const targetAliothX = aliothDistracted ? -16.5 : Math.sin(t * 0.32) * 20;
      const targetAliothZ = aliothDistracted ? -30.0 : -36.5 + Math.cos(t * 0.24) * 3.5;
      aliothGroup.position.x += (targetAliothX - aliothGroup.position.x) * Math.min(1, dt * 1.4);
      aliothGroup.position.z += (targetAliothZ - aliothGroup.position.z) * Math.min(1, dt * 1.4);
      aliothGroup.position.y = 11.5 + Math.sin(t * 1.1) * 1.4;

      aliothPuffs.forEach((p, idx) => {
        p.mesh.position.x = p.base.x + Math.sin(t * 1.3 + idx) * 0.85;
        p.mesh.position.y = p.base.y + Math.cos(t * 1.6 + idx * 0.7) * 0.65;
      });

      if (mirageActive && mirageScale < 1) {
        mirageScale = Math.min(1, mirageScale + dt * 0.75);
        asgardMirageGroup.scale.setScalar(mirageScale);
      }
      if (mirageActive) {
        asgardMirageGroup.rotation.y = Math.sin(t * 0.2) * 0.08;
      }
    }
  };
}

/**
 * =========================================================================
 * 場景六：時間盡頭城堡（Citadel at the End of Time）
 *   黑曜石與金繕裂紋哥德大殿、浩瀚星空宇宙天空球、窗外環繞的「神聖時間線光環」、
 *   遺留之人古雅書房與王座，以及希爾維殺死遺留之人後「時間線無限分岔視覺（分支光線增生）」！
 * =========================================================================
 */
export function buildCitadelWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  scene.background = new THREE.Color(0x060711);
  scene.fog = new THREE.FogExp2(0x0a0b1a, 0.008);

  const circleColliders = [];
  const flippableProps = [];

  // 浩瀚星雲與深空星海天空球
  const cosmosMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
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
        float neb = sin(vDir.x * 7.0 + uTime * 0.15) * cos(vDir.y * 8.0 - uTime * 0.1) * sin(vDir.z * 6.0);
        vec3 base = vec3(0.025, 0.03, 0.08);
        vec3 purple = vec3(0.24, 0.12, 0.42);
        vec3 teal = vec3(0.06, 0.28, 0.34);
        vec3 col = base + purple * max(0.0, neb) * 0.65 + teal * max(0.0, -neb) * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  worldGroup.add(new THREE.Mesh(new THREE.SphereGeometry(280, 44, 30), cosmosMat));

  // 閃爍宇宙繁星點雲
  const starCount = 1200;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 95 + Math.random() * 140;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xeaf4ff, size: 0.72, transparent: true, opacity: 0.88 })
  );
  worldGroup.add(stars);

  // 溫暖古金城堡燭光＋宇宙冷藍星光對比
  const hemi = new THREE.HemisphereLight(0xaad6ff, 0x3b2c1a, 0.95);
  worldGroup.add(hemi);

  const warmSpot = new THREE.PointLight(0xffcb78, 12, 30, 1.25);
  warmSpot.position.set(0, 7.5, -5.5);
  warmSpot.castShadow = true;
  worldGroup.add(warmSpot);

  const cosmicLight = new THREE.DirectionalLight(0xbce8ff, 1.15);
  cosmicLight.position.set(0, 18, -32);
  worldGroup.add(cosmicLight);

  // 黑曜石金繕（Kintsugi）地板紋理
  const kCanvas = document.createElement('canvas');
  kCanvas.width = 512;
  kCanvas.height = 512;
  const kctx = kCanvas.getContext('2d');
  kctx.fillStyle = '#181a24';
  kctx.fillRect(0, 0, 512, 512);
  kctx.strokeStyle = '#d8a644';
  kctx.lineWidth = 3.5;
  for (let i = 0; i < 16; i++) {
    kctx.beginPath();
    let x = (i * 83) % 512;
    let y = (i * 59) % 512;
    kctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += ((i * 19 + s * 37) % 120) - 55;
      y += ((i * 29 + s * 41) % 120) - 55;
      kctx.lineTo(x, y);
    }
    kctx.stroke();
  }
  const kTex = new THREE.CanvasTexture(kCanvas);
  kTex.colorSpace = THREE.SRGBColorSpace;
  kTex.wrapS = THREE.RepeatWrapping;
  kTex.wrapT = THREE.RepeatWrapping;
  kTex.repeat.set(3, 4);

  const matObsidian = new THREE.MeshStandardMaterial({ map: kTex, roughness: 0.34, metalness: 0.42 });
  const matGothicStone = new THREE.MeshStandardMaterial({ color: 0x20222e, roughness: 0.56, metalness: 0.32 });
  const matGold = new THREE.MeshStandardMaterial({ color: 0xe6ba56, metalness: 0.84, roughness: 0.22 });
  const matTimeline = new THREE.MeshStandardMaterial({
    color: 0xeefbff,
    emissive: 0x8ae2ff,
    emissiveIntensity: 2.0,
    roughness: 0.1
  });

  // 哥德大殿黑曜石長廊與圓形書房露台
  const hallFloor = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 15.2, 0.5, 42), matObsidian);
  hallFloor.scale.set(0.92, 1, 1.35);
  hallFloor.position.set(0, -0.25, -1.0);
  hallFloor.receiveShadow = true;
  worldGroup.add(hallFloor);

  const floorRim = new THREE.Mesh(new THREE.TorusGeometry(14.2, 0.16, 12, 56), matGold);
  floorRim.rotation.x = Math.PI / 2;
  floorRim.scale.set(0.92, 1.35, 1);
  floorRim.position.set(0, 0.05, -1.0);
  worldGroup.add(floorRim);

  // 哥德式尖拱石柱與高聳拱肋（敞開面向宇宙與神聖時間線的巨型觀景窗！）
  for (let i = 0; i < 6; i++) {
    const z = 11 - i * 4.6;
    for (const sx of [-9.4, 9.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 13.5, 18), matGothicStone);
      col.position.set(sx, 6.75, z);
      col.castShadow = true;
      worldGroup.add(col);

      const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.07, 10, 22), matGold);
      goldRing.rotation.x = Math.PI / 2;
      goldRing.position.set(sx, 4.2, z);
      worldGroup.add(goldRing);
      circleColliders.push({ x: sx, z, radius: 0.95 });
    }
    const gothicRib = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.36, 12, 36, Math.PI), matGothicStone);
    gothicRib.scale.set(1, 1.28, 1);
    gothicRib.position.set(0, 6.6, z);
    worldGroup.add(gothicRib);
  }

  // 遺留之人的古典金邊大書桌與高背椅（位於大殿盡頭 z = -8.5）
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 0, -7.8);
  const desk = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.15, 0.96, 28), matGothicStone);
  desk.scale.set(1.35, 1, 0.58);
  desk.position.y = 0.48;
  desk.castShadow = true;
  deskGroup.add(desk);
  const deskTrim = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.05, 8, 36), matGold);
  deskTrim.rotation.x = Math.PI / 2;
  deskTrim.scale.set(1.35, 0.58, 1);
  deskTrim.position.y = 0.96;
  deskGroup.add(deskTrim);
  worldGroup.add(deskGroup);
  circleColliders.push({ x: 0, z: -7.8, radius: 1.95 });

  // 遺留之人高背王座
  const throneSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.55, 20), matGothicStone);
  throneSeat.position.set(0, 0.275, -10.2);
  worldGroup.add(throneSeat);
  const throneBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.6, 10, 16), matGold);
  throneBack.scale.set(1.15, 1, 0.25);
  throneBack.position.set(0, 1.45, -10.75);
  worldGroup.add(throneBack);

  // ===== 窗外奇觀：巨大環繞城堡的「神聖時間線光環（Sacred Timeline）」 =====
  const timelineGroup = new THREE.Group();
  timelineGroup.position.set(0, 8.5, -24);
  timelineGroup.rotation.x = 0.26;
  worldGroup.add(timelineGroup);

  const mainRing = new THREE.Mesh(new THREE.TorusGeometry(32, 0.42, 16, 120), matTimeline);
  timelineGroup.add(mainRing);

  const ringHaloMat = new THREE.MeshBasicMaterial({
    color: 0x72d8ff,
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  });
  const mainRingHalo = new THREE.Mesh(new THREE.TorusGeometry(32, 1.35, 12, 96), ringHaloMat);
  timelineGroup.add(mainRingHalo);

  // ===== 時間線無限分岔視覺系統（希爾維殺了遺留之人後：分支光線不斷分裂增生！） =====
  const branchContainer = new THREE.Group();
  timelineGroup.add(branchContainer);

  const branchEntries = [];
  const branchColors = [0x6cf2ff, 0x52ffbc, 0xffe478, 0xb886ff, 0xff9a52];
  let branchingActive = false;
  let branchTime = 0;

  const spawnBranchWave = (count = 54) => {
    for (let i = 0; i < count; i++) {
      const baseAngle = -Math.PI * 0.45 + (i / count) * Math.PI * 0.9 + (Math.random() - 0.5) * 0.18;
      const startR = 32;
      const startPt = new THREE.Vector3(Math.cos(baseAngle) * startR, Math.sin(baseAngle) * startR, 0);

      // 朝四面八方分岔與二階分裂的曲線路徑
      const spreadDir = new THREE.Vector3(
        Math.cos(baseAngle) * (0.4 + Math.random() * 0.8),
        (Math.random() - 0.5) * 1.4,
        (Math.random() - 0.5) * 1.35
      ).normalize();

      const pts = [startPt];
      let cur = startPt.clone();
      const segs = 5;
      for (let s = 1; s <= segs; s++) {
        cur = cur
          .clone()
          .addScaledVector(spreadDir, 4.2 + Math.random() * 4.5)
          .add(new THREE.Vector3((Math.random() - 0.5) * 3.8, (Math.random() - 0.5) * 4.2, (Math.random() - 0.5) * 3.4));
        pts.push(cur);
      }

      const curve = new THREE.CatmullRomCurve3(pts);
      const col = branchColors[i % branchColors.length];
      const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.14 + Math.random() * 0.12, 8, false);
      const totalIndices = tubeGeo.index ? tubeGeo.index.count : 0;
      tubeGeo.setDrawRange(0, 0);

      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.92
      });
      const mesh = new THREE.Mesh(tubeGeo, mat);
      branchContainer.add(mesh);

      branchEntries.push({
        mesh,
        geo: tubeGeo,
        mat,
        totalIndices,
        delay: (i % 14) * 0.22 + Math.random() * 0.35,
        speed: 0.32 + Math.random() * 0.35
      });
    }
  };

  return {
    worldGroup,
    flippableProps,
    landmarks: {
      lokiSpawn: new THREE.Vector3(-1.4, 0, 10.5),
      sylvieSpawn: new THREE.Vector3(1.4, 0, 10.5),
      talkLokiPos: new THREE.Vector3(-2.1, 0, -4.6),
      talkSylviePos: new THREE.Vector3(2.1, 0, -4.6),
      hwrSeatPos: new THREE.Vector3(0, 0, -10.2),
      windowLookPos: new THREE.Vector3(0, 8.5, -24)
    },
    triggerTimelineBranching: () => {
      if (branchingActive) return;
      branchingActive = true;
      branchTime = 0;
      spawnBranchWave(64);
    },
    resolveMovement: (pos, radius = 0.5) => {
      pos.x = Math.max(-8.2, Math.min(8.2, pos.x));
      pos.z = Math.max(-6.2, Math.min(13.2, pos.z));
      resolveCircleColliders(pos, radius, circleColliders);
    },
    update: (dt, t) => {
      cosmosMat.uniforms.uTime.value = t;
      stars.rotation.y = t * 0.008;
      mainRing.rotation.z = t * 0.06;
      ringHaloMat.opacity = 0.28 + Math.sin(t * 2.5) * 0.08;

      if (branchingActive) {
        branchTime += dt;
        mainRing.material.emissive.setHex(0xb878ff);
        for (const b of branchEntries) {
          if (branchTime > b.delay) {
            const p = Math.min(1, (branchTime - b.delay) * b.speed);
            b.geo.setDrawRange(0, Math.floor(b.totalIndices * p));
            b.mat.opacity = 0.68 + Math.sin(t * 6.5 + b.delay * 4) * 0.24;
          }
        }
      }
    }
  };
}
