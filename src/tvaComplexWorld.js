import * as THREE from 'three';

/**
 * =========================================================================
 * 第四章核心場景：《時間變異管理局（TVA）多層立體總部》
 * 以挑高弧形中庭＋中央可動玻璃電梯井為核心，串連四層＋辦公夾層共八大標誌空間：
 * - B1 (y=-6) ：O.B. 工作坊（黃格窗光、書架零件、黃長椅、打字機）＋ 織布機走廊與時間織布機本體
 * - 1F (y=0)  ：接待大廳（巨型橘色碗形櫃檯、蜂巢圓孔天花＋中央圓形燈、深木牆、復古終端機、取號機、TVA金徽、FOR ALL TIME. ALWAYS.）＋ 檔案走廊（無限檔案櫃、弧形混凝土圓燈、綠色地線）
 * - 2F (y=6)  ：多層辦公區（開放隔間 cubicles、整牆 CRT 螢幕、真實可爬樓梯＋上層走道 y=9 俯瞰）＋ 餐廳派房（蜂巢天花、中央大時鐘、綠白棋盤地板、販賣機牆、圓桌椅與派）
 * - 3F (y=12) ：時間審判庭 ＋ 時間劇場（動態生命影帶銀幕）＋ 城市全景陽台（欄杆外巨型 TVA 城市全景：圓盤建築、巨像托平台、懸浮碟形建築、軌道）
 *
 * 效能設計：大量隔間、檔案櫃、蜂巢天花孔、CRT 螢幕牆、走廊鑲板、螺旋梯與城市建築皆採 InstancedMesh，確保流暢 60fps。
 * 碰撞設計：真實 3D 分層可走曲面（平板、圓環、直梯坡道、螺旋梯螺旋面、可動電梯地板）與同樓層障礙物碰撞，絕無假樓梯。
 * =========================================================================
 */

export const TVA_FLOORS = [
  { id: 'B1', code: 'B1', y: -6.0, name: '地下技術層', desc: 'O.B. 工作坊 ／ 織布機走廊與時間織布機' },
  { id: '1F', code: '1F', y: 0.0, name: '接待與檔案層', desc: '接待大廳（入境處理）／ 中庭底座 ／ 檔案走廊' },
  { id: '2F', code: '2F', y: 6.0, name: '辦公與餐廳層', desc: '多層辦公隔間＋CRT 牆 ／ 餐廳派房（莫比烏斯）' },
  { id: '3F', code: '3F', y: 12.0, name: '審判與陽台層', desc: '時間審判庭 ／ 時間劇場 ／ TVA 城市全景陽台' }
];

function makeSeededRandom(seed = 1974) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ==================== 程式繪製復古 TVA 高解析材質貼圖 ====================

function createTvaSignTexture(title, subtitle = '', { bg = '#c95c14', fg = '#fff4df', border = '#ffd078' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 184;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#24150b';
  ctx.beginPath();
  ctx.roundRect(0, 0, 512, 184, 20);
  ctx.fill();

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(10, 10, 492, 164, 16);
  ctx.fill();

  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(18, 18, 476, 148, 12);
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText(title, 256, subtitle ? 72 : 94);

  if (subtitle) {
    ctx.font = '600 22px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    ctx.fillStyle = '#ffebbf';
    ctx.fillText(subtitle, 256, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTvaSignMesh(title, subtitle = '', { w = 3.2, h = 1.15, bg = '#c95c14', fg = '#fff4df' } = {}) {
  const tex = createTvaSignTexture(title, subtitle, { bg, fg });
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
}

/**
 * 圓形 TVA 金徽（TIME VARIANCE AUTHORITY）＋ FOR ALL TIME. ALWAYS. 標語牌
 */
function createTvaEmblemPlaque(radius = 1.65) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 512, 512);
  const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 240);
  grad.addColorStop(0, '#4f2c12');
  grad.addColorStop(0.75, '#2b1709');
  grad.addColorStop(1, '#1a0d05');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(256, 256, 242, 0, Math.PI * 2);
  ctx.fill();

  // 金色外環與齒輪感內環
  ctx.strokeStyle = '#f2be54';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#d98628';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(256, 256, 196, 0, Math.PI * 2);
  ctx.stroke();

  // 中央復古 TVA 大字
  ctx.fillStyle = '#ffd56e';
  ctx.font = '900 132px "Arial Black", "Impact", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TVA', 256, 242);

  // 上下標語
  ctx.fillStyle = '#ffbc52';
  ctx.font = '700 24px monospace';
  ctx.fillText('TIME VARIANCE AUTHORITY', 256, 126);
  ctx.fillStyle = '#ffe5a8';
  ctx.font = '700 22px serif';
  ctx.fillText('FOR ALL TIME. ALWAYS.', 256, 366);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.CircleGeometry(radius, 40),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
}

/**
 * 蜂巢圓孔發光天花板貼圖（refs/tva-reception.jpg & refs/tva-cafeteria.jpg 核心視覺！）
 */
function createHoneycombCeilingTexture(repeatX = 6, repeatY = 6) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#735032';
  ctx.fillRect(0, 0, 512, 512);

  const stepX = 64;
  const stepY = 56;
  for (let row = -1; row <= 10; row++) {
    for (let col = -1; col <= 9; col++) {
      const cx = col * stepX + (row % 2 === 0 ? 0 : stepX * 0.5);
      const cy = row * stepY;
      // 深棕孔壁陰影
      ctx.fillStyle = '#402816';
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
      // 暖白橘黃內部光孔
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 20);
      g.addColorStop(0, '#fff7dc');
      g.addColorStop(0.65, '#f4c772');
      g.addColorStop(1, '#b87630');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * 餐廳派房「綠白斜格棋盤地板」貼圖（refs/tva-cafeteria.jpg）
 */
function createCheckerboardFloorTexture(repeat = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e8ece3';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#4f7a68';
  const s = 64;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if ((x + y) % 2 === 0) {
        ctx.fillRect(x * s, y * s, s, s);
      }
    }
  }
  // 微細拼接紋理
  ctx.strokeStyle = 'rgba(40, 56, 48, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * s, 0);
    ctx.lineTo(i * s, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * s);
    ctx.lineTo(256, i * s);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

/**
 * 深木護牆板＋垂直金色飾條貼圖（refs/tva-reception.jpg）
 */
function createWoodPanelWallTexture(repeatX = 6, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#3a2214');
  grad.addColorStop(0.5, '#4b2d1b');
  grad.addColorStop(1, '#2f1b10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = 'rgba(20, 10, 4, 0.42)';
    ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = 'rgba(218, 162, 68, 0.55)';
    ctx.fillRect(x + 6, 0, 3, 256);
  }
  ctx.fillStyle = '#c98f3a';
  ctx.fillRect(0, 14, 512, 6);
  ctx.fillRect(0, 236, 512, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * 辦公區復古 CRT 螢幕畫面貼圖
 */
function createCrtScreenTexture(variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = variant % 3 === 0 ? '#181006' : variant % 3 === 1 ? '#121810' : '#1b1108';
  ctx.fillRect(0, 0, 256, 192);

  // 模擬掃描線
  ctx.fillStyle = 'rgba(255, 196, 100, 0.06)';
  for (let y = 0; y < 192; y += 6) ctx.fillRect(0, y, 256, 2);

  ctx.strokeStyle = variant % 3 === 1 ? '#6ef09c' : '#ff9c32';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, 96);
  ctx.lineTo(242, 96);
  ctx.stroke();

  // 分支警示波形
  ctx.strokeStyle = variant % 2 === 0 ? '#ffd068' : '#ff5838';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(96, 96);
  ctx.quadraticCurveTo(154, variant % 2 === 0 ? 48 : 144, 232, variant % 2 === 0 ? 34 : 158);
  ctx.stroke();

  ctx.fillStyle = '#ffd782';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  const labels = ['SACRED TIMELINE', 'BRANCH MONITOR', 'NEXUS ALERT 07', 'TEMPORAL AURA'];
  ctx.fillText(labels[variant % labels.length], 128, 30);
  ctx.fillText(`UNIT #${402 + variant * 17}`, 128, 168);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 建立復古奶油黃色弧面 TVA CRT 終端機（refs/tva-reception.jpg 碗形櫃檯上的標誌造型）
 */
function createRetroCreamTerminal(labelText = 'TVA TERMINAL') {
  const g = new THREE.Group();
  const matCream = new THREE.MeshStandardMaterial({ color: 0xdfb96e, roughness: 0.36, metalness: 0.14 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x2c2016, roughness: 0.55 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.24, 20), matCream);
  base.scale.set(1.2, 1, 1.05);
  base.position.y = 0.12;
  g.add(base);

  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), matCream);
  hood.scale.set(1.15, 0.96, 0.92);
  hood.position.set(0, 0.54, -0.04);
  hood.castShadow = true;
  g.add(hood);

  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20), matDark);
  bezel.rotation.x = Math.PI / 2;
  bezel.scale.set(1.18, 1, 0.85);
  bezel.position.set(0, 0.54, 0.31);
  g.add(bezel);

  const tex = createCrtScreenTexture(labelText.length);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.42), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, 0.54, 0.36);
  g.add(screen);

  return g;
}

/**
 * 建築級圓潤樓梯建構器（使用 InstancedMesh 建立真實階梯台階＋兩側扶手，同時註冊可走坡道碰撞！）
 */
function addWalkableStraightStair({
  parent,
  walkSurfaces,
  x0,
  x1,
  z0,
  z1,
  y0,
  y1,
  axis = 'z', // 'z': 沿 Z 軸由 z0(y0) 升至 z1(y1); 'x': 沿 X 軸由 x0(y0) 升至 x1(y1)
  steps = 22,
  matStep,
  matTrim,
  matRail
}) {
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minZ = Math.min(z0, z1);
  const maxZ = Math.max(z0, z1);
  const wX = maxX - minX;
  const wZ = maxZ - minZ;

  // 註冊真實連續可走坡道（略向兩端延伸 0.45m 讓進出樓梯極度滑順不卡腳！）
  const pad = 0.45;
  walkSurfaces.push({
    type: 'ramp',
    minX: axis === 'x' ? minX - pad : minX,
    maxX: axis === 'x' ? maxX + pad : maxX,
    minZ: axis === 'z' ? minZ - pad : minZ,
    maxZ: axis === 'z' ? maxZ + pad : maxZ,
    startCoord: axis === 'z' ? z0 : x0,
    endCoord: axis === 'z' ? z1 : x1,
    y0,
    y1,
    axis
  });

  // 使用 InstancedMesh 繪製所有階梯與暖金踏緣條
  const stepThick = Math.abs(y1 - y0) / steps + 0.14;
  const stepDepth = (axis === 'z' ? wZ : wX) / steps + 0.08;
  const stepWidth = axis === 'z' ? wX : wZ;

  const treadGeo = new THREE.BoxGeometry(
    axis === 'z' ? stepWidth : stepDepth,
    stepThick,
    axis === 'z' ? stepDepth : stepWidth
  );
  const stripGeo = new THREE.BoxGeometry(
    axis === 'z' ? stepWidth * 0.96 : 0.06,
    0.04,
    axis === 'z' ? 0.06 : stepWidth * 0.96
  );

  const treadInst = new THREE.InstancedMesh(treadGeo, matStep, steps);
  const stripInst = new THREE.InstancedMesh(stripGeo, matTrim, steps);
  treadInst.receiveShadow = true;
  treadInst.castShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const cy = y0 + (y1 - y0) * t;
    const cx = axis === 'x' ? x0 + (x1 - x0) * t : (minX + maxX) * 0.5;
    const cz = axis === 'z' ? z0 + (z1 - z0) * t : (minZ + maxZ) * 0.5;

    dummy.position.set(cx, cy - stepThick * 0.46, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    treadInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(cx, cy + 0.02, cz);
    dummy.updateMatrix();
    stripInst.setMatrixAt(i, dummy.matrix);
  }
  treadInst.instanceMatrix.needsUpdate = true;
  stripInst.instanceMatrix.needsUpdate = true;
  parent.add(treadInst, stripInst);

  // 兩側平滑圓管金屬扶手
  for (const side of [-1, 1]) {
    const pStart =
      axis === 'z'
        ? new THREE.Vector3((minX + maxX) * 0.5 + side * (wX * 0.48), y0 + 1.02, z0)
        : new THREE.Vector3(x0, y0 + 1.02, (minZ + maxZ) * 0.5 + side * (wZ * 0.48));
    const pEnd =
      axis === 'z'
        ? new THREE.Vector3((minX + maxX) * 0.5 + side * (wX * 0.48), y1 + 1.02, z1)
        : new THREE.Vector3(x1, y1 + 1.02, (minZ + maxZ) * 0.5 + side * (wZ * 0.48));
    const railCurve = new THREE.LineCurve3(pStart, pEnd);
    const railMesh = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 12, 0.055, 8, false), matRail);
    parent.add(railMesh);
  }
}

/**
 * 真實可走「多層螺旋梯」（連結 B1=-6 ↔ 1F=0 ↔ 2F=6 ↔ 3F=12）
 * 使用 InstancedMesh 繪製 108 級扇形踏板＋圓潤中央承重柱＋連續螺旋扶手管，附真實螺旋曲面高度解析！
 */
function addWalkableSpiralStair({
  parent,
  walkSurfaces,
  cx,
  cz,
  innerR = 0.72,
  outerR = 3.25,
  startY = -6.0,
  endY = 12.0,
  floorStepH = 6.0,
  entryAngle = Math.PI, // 每一樓層都在 -X 側（ang = π）精準開門銜接中庭走廊！
  matStep,
  matPillar,
  matRail,
  matGlow
}) {
  const totalH = endY - startY;
  const turns = totalH / floorStepH; // 3 整圈（B1→1F→2F→3F）
  const stepCount = Math.round(turns * 34);

  // 註冊真實連續螺旋曲面碰撞！
  walkSurfaces.push({
    type: 'spiral',
    cx,
    cz,
    innerR: innerR - 0.1,
    outerR: outerR + 0.15,
    startY,
    endY,
    floorStepH,
    entryAngle
  });

  // 中央粗獷主義圓柱芯
  const coreCol = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR * 0.92, innerR * 0.98, totalH + 3.2, 24),
    matPillar
  );
  coreCol.position.set(cx, (startY + endY) * 0.5 + 1.2, cz);
  coreCol.castShadow = true;
  parent.add(coreCol);

  // InstancedMesh 繪製 102 級螺旋踏板＋外側暖光邊緣與欄杆立柱
  const treadLen = outerR - innerR + 0.18;
  const treadGeo = new THREE.BoxGeometry(treadLen, 0.16, 0.62);
  const postGeo = new THREE.CylinderGeometry(0.032, 0.038, 1.05, 8);
  const treadInst = new THREE.InstancedMesh(treadGeo, matStep, stepCount);
  const postInst = new THREE.InstancedMesh(postGeo, matRail, stepCount);
  treadInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const railPts = [];
  const glowPts = [];

  for (let i = 0; i <= stepCount; i++) {
    const frac = i / stepCount;
    const y = startY + frac * totalH;
    const ang = entryAngle + frac * turns * Math.PI * 2;
    const midR = (innerR + outerR) * 0.5;

    if (i < stepCount) {
      dummy.position.set(cx + Math.cos(ang) * midR, y - 0.08, cz + Math.sin(ang) * midR);
      dummy.rotation.set(0, -ang, 0);
      dummy.updateMatrix();
      treadInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(cx + Math.cos(ang) * (outerR - 0.08), y + 0.52, cz + Math.sin(ang) * (outerR - 0.08));
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      postInst.setMatrixAt(i, dummy.matrix);
    }

    railPts.push(new THREE.Vector3(cx + Math.cos(ang) * (outerR - 0.06), y + 1.04, cz + Math.sin(ang) * (outerR - 0.06)));
    glowPts.push(new THREE.Vector3(cx + Math.cos(ang) * (outerR + 0.04), y - 0.06, cz + Math.sin(ang) * (outerR + 0.04)));
  }

  treadInst.instanceMatrix.needsUpdate = true;
  postInst.instanceMatrix.needsUpdate = true;
  parent.add(treadInst, postInst);

  // 連續平滑螺旋扶手與暖黃燈帶
  const railCurve = new THREE.CatmullRomCurve3(railPts);
  const railTube = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 140, 0.055, 8, false), matRail);
  parent.add(railTube);

  const glowCurve = new THREE.CatmullRomCurve3(glowPts);
  const glowTube = new THREE.Mesh(new THREE.TubeGeometry(glowCurve, 120, 0.045, 6, false), matGlow);
  parent.add(glowTube);

  // 每層螺旋梯入口指示標誌牌
  for (const fl of TVA_FLOORS) {
    const badge = createTvaSignMesh(`螺旋梯 · ${fl.code}`, '可徒步上下各樓層', { w: 2.1, h: 0.7, bg: '#b85c14' });
    badge.position.set(cx - outerR - 0.35, fl.y + 2.8, cz);
    badge.rotation.y = -Math.PI / 2;
    parent.add(badge);
  }
}

/**
 * =========================================================================
 * 主建構函式：TVA 多層立體室內總部（以中庭與玻璃電梯為核心）
 * =========================================================================
 */
export function buildTvaComplexWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 溫暖琥珀金棕大氣（陽台外 TVA 城市全景清晰可見！）
  scene.background = new THREE.Color(0x3a2515);
  scene.fog = new THREE.FogExp2(0x3e2817, 0.0046);

  const walkSurfaces = [];
  const circleColliders = []; // { x, y, z, radius } 附帶樓層高度判定！
  const flippableProps = [];
  const animatedFans = [];
  const warningBeacons = [];
  const cityMonorails = [];

  // ==================== 全域燈光系統 ====================
  const hemi = new THREE.HemisphereLight(0xffe6bd, 0x5c3e26, 1.42);
  worldGroup.add(hemi);

  const sunKey = new THREE.DirectionalLight(0xffe3b8, 1.65);
  sunKey.position.set(22, 46, 36);
  sunKey.castShadow = true;
  sunKey.shadow.mapSize.set(2048, 2048);
  sunKey.shadow.camera.near = 4;
  sunKey.shadow.camera.far = 160;
  sunKey.shadow.camera.left = -52;
  sunKey.shadow.camera.right = 52;
  sunKey.shadow.camera.top = 52;
  sunKey.shadow.camera.bottom = -52;
  sunKey.shadow.bias = -0.0006;
  worldGroup.add(sunKey);

  // 各區核心氛圍點光（精控數量顧效能）
  const zoneLights = [];
  const addZoneLight = (x, y, z, color, intensity, dist, decay = 1.2) => {
    const pt = new THREE.PointLight(color, intensity, dist, decay);
    pt.position.set(x, y, z);
    worldGroup.add(pt);
    zoneLights.push({ light: pt, baseColor: color, baseIntensity: intensity });
    return pt;
  };
  addZoneLight(0, 16, 0, 0xffd584, 24, 48, 1.15); // 中庭挑高暖光
  addZoneLight(0, 4.6, 24.5, 0xffd88a, 28, 36, 1.1); // 接待大廳中央圓燈（明亮溫暖）
  addZoneLight(0, 4.6, 33.2, 0xffe0a0, 22, 28, 1.1); // 接待大廳入口補光（確保開場角色與櫃檯清晰明亮）
  addZoneLight(-25, 10.5, 0, 0xffc670, 16, 32, 1.2); // 2F 辦公區暖光
  addZoneLight(24, 10.2, 0, 0xfff0cc, 16, 30, 1.2); // 2F 餐廳派房
  addZoneLight(-23, -1.8, 0, 0xffbe38, 18, 30, 1.2); // B1 O.B. 工作坊黃窗光
  const loomLight = addZoneLight(0, -1.5, -52, 0xffe49c, 26, 44, 1.15); // B1 織布機巨型發光面板
  addZoneLight(0, 18.0, -28, 0xffda9e, 18, 36, 1.2); // 3F 審判庭
  addZoneLight(-23, 16.0, 0, 0xffb45c, 12, 24, 1.2); // 3F 時間劇場

  // ==================== 共用復古 70 年代官僚 × 粗獷主義材質 ====================
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0x876c52, roughness: 0.72, metalness: 0.08 });
  const matConcreteLight = new THREE.MeshStandardMaterial({ color: 0xa4886c, roughness: 0.68, metalness: 0.06 });
  const matConcreteDark = new THREE.MeshStandardMaterial({ color: 0x523c2b, roughness: 0.78, metalness: 0.1 });
  const matFloorWarm = new THREE.MeshStandardMaterial({ color: 0x624834, roughness: 0.52, metalness: 0.16 });
  const matFloorDark = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.36, metalness: 0.24 });
  const matWoodDark = new THREE.MeshStandardMaterial({
    map: createWoodPanelWallTexture(5, 1),
    roughness: 0.48,
    metalness: 0.1
  });
  const matWoodDesk = new THREE.MeshStandardMaterial({ color: 0x6e4424, roughness: 0.46, metalness: 0.12 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xd19846, metalness: 0.78, roughness: 0.26 });
  const matBronze = new THREE.MeshStandardMaterial({ color: 0x4b3828, metalness: 0.64, roughness: 0.36 });
  const matCream = new THREE.MeshStandardMaterial({ color: 0xe6d6bc, roughness: 0.52, metalness: 0.06 });
  const matOrangeBowl = new THREE.MeshStandardMaterial({
    color: 0xd84c18,
    roughness: 0.22,
    metalness: 0.18
  });
  const matWarmStrip = new THREE.MeshStandardMaterial({
    color: 0xffebad,
    emissive: 0xffb846,
    emissiveIntensity: 1.65,
    roughness: 0.18
  });
  const matOrangeGlow = new THREE.MeshStandardMaterial({
    color: 0xffb852,
    emissive: 0xff6e0a,
    emissiveIntensity: 1.7,
    roughness: 0.18
  });
  const matGreenLine = new THREE.MeshStandardMaterial({
    color: 0x44d87c,
    emissive: 0x1eb85c,
    emissiveIntensity: 1.05,
    roughness: 0.28
  });
  const matGlass = new THREE.MeshStandardMaterial({
    color: 0xffe4bc,
    roughness: 0.08,
    metalness: 0.22,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide
  });

  const addRectFloor = (minX, maxX, minZ, maxZ, y, mat = matFloorWarm, thick = 0.34, withWalk = true) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, thick, d), mat);
    m.position.set((minX + maxX) * 0.5, y - thick * 0.5, (minZ + maxZ) * 0.5);
    m.receiveShadow = true;
    worldGroup.add(m);
    if (withWalk) {
      walkSurfaces.push({ type: 'rect', minX, maxX, minZ, maxZ, y });
    }
    return m;
  };

  // =========================================================================
  // 1. 中庭（Grand Atrium，refs/tva-atrium-elevator.jpg）
  //    挑高弧形樓層層層退縮、暖黃燈帶、中央玻璃電梯井、螺旋梯與直梯群
  // =========================================================================
  const atriumGroup = new THREE.Group();
  worldGroup.add(atriumGroup);

  // B1 實心地板（y = -6.0）
  addRectFloor(-13.5, 13.5, -13.5, 13.5, -6.0, matFloorDark, 0.4, true);

  // 各層挑高弧形退縮陽台（1F: inner 6.6 / outer 13.5; 2F: inner 7.9 / outer 14.8; 3F: inner 9.2 / outer 16.0; 加上層裝飾退縮 3 層）
  const atriumTiers = [
    { y: 0.0, innerR: 6.6, outerR: 13.6, walkable: true },
    { y: 6.0, innerR: 7.9, outerR: 14.9, walkable: true },
    { y: 12.0, innerR: 9.2, outerR: 16.2, walkable: true },
    { y: 17.5, innerR: 10.6, outerR: 17.5, walkable: false },
    { y: 22.5, innerR: 12.0, outerR: 18.8, walkable: false },
    { y: 27.2, innerR: 13.4, outerR: 20.0, walkable: false }
  ];

  for (const tier of atriumTiers) {
    // 圓弧形退縮陽台地板（環形扁平盤）
    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, tier.outerR, 0, Math.PI * 2, false);
    const holePath = new THREE.Path();
    holePath.absarc(0, 0, tier.innerR, 0, Math.PI * 2, true);
    ringShape.holes.push(holePath);

    const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: 0.42, bevelEnabled: false, curveSegments: 44 });
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, tier.walkable ? matFloorWarm : matConcreteLight);
    ringMesh.position.y = tier.y;
    ringMesh.receiveShadow = true;
    atriumGroup.add(ringMesh);

    // 經典弧形粗獷混凝土胸牆（Balcony Fascia：可走樓層在 +Z 電梯橋入口留出寬敞拱口！）
    const fascia = new THREE.Mesh(
      tier.walkable
        ? new THREE.CylinderGeometry(tier.innerR, tier.innerR + 0.18, 1.05, 48, 1, true, 0.44, Math.PI * 2 - 0.88)
        : new THREE.CylinderGeometry(tier.innerR, tier.innerR + 0.18, 1.05, 48, 1, true),
      matConcreteLight
    );
    fascia.position.y = tier.y + 0.35;
    atriumGroup.add(fascia);

    // 每一層弧形陽台底緣標誌性「暖黃燈帶」（refs/tva-atrium-elevator.jpg）
    const lightStrip = new THREE.Mesh(new THREE.TorusGeometry(tier.innerR + 0.06, 0.11, 10, 56), matWarmStrip);
    lightStrip.rotation.x = Math.PI / 2;
    lightStrip.position.y = tier.y - 0.24;
    atriumGroup.add(lightStrip);

    // 頂部金屬細欄杆（可走樓層在 +Z 電梯橋處開口不擋視線）
    const topRail = new THREE.Mesh(
      tier.walkable
        ? new THREE.TorusGeometry(tier.innerR + 0.02, 0.05, 8, 52, Math.PI * 2 - 0.88)
        : new THREE.TorusGeometry(tier.innerR + 0.02, 0.05, 8, 52),
      matBronze
    );
    if (tier.walkable) {
      topRail.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.44);
    } else {
      topRail.rotation.x = Math.PI / 2;
    }
    topRail.position.y = tier.y + 1.05;
    atriumGroup.add(topRail);

    if (tier.walkable) {
      walkSurfaces.push({
        type: 'ring',
        cx: 0,
        cz: 0,
        innerR: tier.innerR + 0.35,
        outerR: tier.outerR - 0.2,
        y: tier.y
      });
      // 中庭連接中央玻璃電梯門廳的南向／東西向走道橋（讓每一樓都能輕鬆走進電梯！）
      addRectFloor(-2.8, 2.8, 2.0, tier.innerR + 1.8, tier.y, matFloorWarm, 0.32, true);
      // 走道橋兩側保護細扶手
      for (const sx of [-2.75, 2.75]) {
        const bRail = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, tier.innerR - 0.5, 6, 10), matBronze);
        bRail.rotation.x = Math.PI / 2;
        bRail.position.set(sx, tier.y + 0.96, (2.0 + tier.innerR + 1.2) * 0.5);
        atriumGroup.add(bRail);
      }
      // 東西走道連通圓環（方便前往樓梯、檔案走廊、辦公區與派房）
      addRectFloor(-tier.outerR, -tier.innerR + 0.6, -5.5, 5.5, tier.y, matFloorWarm, 0.3, true);
      addRectFloor(tier.innerR - 0.6, tier.outerR, -5.5, 5.5, tier.y, matFloorWarm, 0.3, true);
    }
  }

  // 中庭四周高聳粗獷主義肋柱（從 B1 貫穿至 31m 天窗）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 38, 18), matConcrete);
    col.position.set(Math.cos(a) * 14.8, 13, Math.sin(a) * 14.8);
    atriumGroup.add(col);
  }

  // 中庭最頂部暖光蜂巢天窗（y = 31.5）
  const atriumRoof = new THREE.Mesh(
    new THREE.CircleGeometry(21, 44),
    new THREE.MeshBasicMaterial({ map: createHoneycombCeilingTexture(5, 5), side: THREE.DoubleSide })
  );
  atriumRoof.rotation.x = Math.PI / 2;
  atriumRoof.position.y = 31.5;
  atriumGroup.add(atriumRoof);

  // ==================== 中央玻璃電梯井＋真實可動玻璃電梯廂 ====================
  const shaftGroup = new THREE.Group();
  atriumGroup.add(shaftGroup);

  const shaftH = 38;
  const shaftCenterY = 12.5;
  // 兩側與後方粗獷混凝土井壁支柱＋密集發光樓層玻璃窗格（還原 refs/tva-atrium-elevator.jpg 中央電梯塔！）
  for (const [px, pz] of [[-2.25, -2.25], [2.25, -2.25], [-2.25, 2.25], [2.25, 2.25]]) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, shaftH, 14), matConcreteLight);
    pier.position.set(px, shaftCenterY, pz);
    shaftGroup.add(pier);
  }
  // 井道透明玻璃外罩（正面 +Z 在各樓層留有門洞，左右與後方透明玻璃外框）
  for (const sx of [-2.18, 2.18]) {
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.2, shaftH), matGlass);
    sideGlass.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    sideGlass.position.set(sx, shaftCenterY, 0);
    shaftGroup.add(sideGlass);
  }
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.2, shaftH), matGlass);
  backGlass.position.set(0, shaftCenterY, -2.18);
  shaftGroup.add(backGlass);

  // 井道外每隔 2.4m 一道暗銅橫肋＋暖光窗框（InstancedMesh）
  const ribCount = 16;
  const ribGeo = new THREE.BoxGeometry(4.6, 0.22, 4.6);
  const ribInst = new THREE.InstancedMesh(ribGeo, matBronze, ribCount);
  const shaftGlowGeo = new THREE.BoxGeometry(3.8, 0.14, 0.18);
  const shaftGlowInst = new THREE.InstancedMesh(shaftGlowGeo, matWarmStrip, ribCount);
  const tmpD = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const ry = -6.0 + i * 2.4;
    tmpD.position.set(0, ry, 0);
    tmpD.updateMatrix();
    ribInst.setMatrixAt(i, tmpD.matrix);

    tmpD.position.set(0, ry + 0.15, 2.24);
    tmpD.updateMatrix();
    shaftGlowInst.setMatrixAt(i, tmpD.matrix);
  }
  ribInst.instanceMatrix.needsUpdate = true;
  shaftGlowInst.instanceMatrix.needsUpdate = true;
  shaftGroup.add(ribInst, shaftGlowInst);

  // 真實可動玻璃電梯廂（預設停在 1F y = 0.0，支援呼叫、開關門與平穩垂直移動演出！）
  const elevatorCab = new THREE.Group();
  elevatorCab.position.set(0, 0, 0);
  shaftGroup.add(elevatorCab);

  const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.26, 3.8), matBrass);
  cabFloor.position.y = -0.13;
  cabFloor.receiveShadow = true;
  elevatorCab.add(cabFloor);

  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.28, 3.9), matBronze);
  cabRoof.position.y = 3.45;
  elevatorCab.add(cabRoof);

  const cabLightPanel = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.08, 24), matWarmStrip);
  cabLightPanel.position.y = 3.28;
  elevatorCab.add(cabLightPanel);

  // 電梯廂透明玻璃雙開滑門（移動時自動滑關，抵達樓層滑開！）
  const cabDoorL = new THREE.Mesh(new THREE.BoxGeometry(1.65, 3.1, 0.08), matGlass);
  cabDoorL.position.set(-1.35, 1.6, 1.92);
  const cabDoorR = new THREE.Mesh(new THREE.BoxGeometry(1.65, 3.1, 0.08), matGlass);
  cabDoorR.position.set(1.35, 1.6, 1.92);
  elevatorCab.add(cabDoorL, cabDoorR);

  // 電梯內發光橘色樓層按鈕板
  const cabPanel = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.1), matOrangeGlow);
  cabPanel.position.set(1.55, 1.45, 1.5);
  elevatorCab.add(cabPanel);

  // 每一樓層的外部電梯呼叫按鈕柱與樓層指示燈牌
  const elevatorCallPoints = [];
  for (const fl of TVA_FLOORS) {
    const callPost = new THREE.Group();
    callPost.position.set(2.45, fl.y, 2.75);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.25, 14), matBronze);
    body.position.y = 0.625;
    callPost.add(body);
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), matOrangeGlow);
    btn.position.set(0, 1.15, 0.14);
    callPost.add(btn);
    atriumGroup.add(callPost);

    const floorSign = createTvaSignMesh(`${fl.code} · ${fl.name}`, fl.desc, { w: 3.4, h: 0.88, bg: '#c95c14' });
    floorSign.position.set(0, fl.y + 4.15, 2.42);
    atriumGroup.add(floorSign);

    elevatorCallPoints.push({
      floorId: fl.id,
      floorY: fl.y,
      pos: new THREE.Vector3(0, fl.y, 3.2)
    });
  }

  // 電梯動態狀態機（支援平穩加減速升降＋門開合動畫＋攜帶玩家與相機同步移動！）
  const elevator = {
    currentFloorId: '1F',
    targetFloorId: '1F',
    currentY: 0.0,
    startY: 0.0,
    targetY: 0.0,
    state: 'open', // 'open' | 'closing' | 'moving' | 'opening'
    timer: 0,
    moveDuration: 2.2,
    doorOpenAmt: 1.0, // 0=閉合, 1=開啟
    carryingPlayer: false,
    onArrive: null,
    isBusy: () => elevator.state !== 'open',
    rideToFloor: (targetFloor, { carryPlayer = true, onArrive = null } = {}) => {
      if (!targetFloor || elevator.state !== 'open') return false;
      if (Math.abs(targetFloor.y - elevator.currentY) < 0.1) {
        if (onArrive) onArrive(targetFloor);
        return true;
      }
      elevator.targetFloorId = targetFloor.id;
      elevator.startY = elevator.currentY;
      elevator.targetY = targetFloor.y;
      const distFloors = Math.abs(targetFloor.y - elevator.currentY) / 6.0;
      elevator.moveDuration = 1.45 + distFloors * 0.85;
      elevator.carryingPlayer = carryPlayer;
      elevator.onArrive = onArrive;
      elevator.state = 'closing';
      elevator.timer = 0;
      return true;
    },
    snapToFloor: (floorId) => {
      const fl = TVA_FLOORS.find((f) => f.id === floorId) || TVA_FLOORS[1];
      elevator.currentFloorId = fl.id;
      elevator.targetFloorId = fl.id;
      elevator.currentY = fl.y;
      elevator.targetY = fl.y;
      elevator.state = 'open';
      elevator.doorOpenAmt = 1.0;
      elevator.carryingPlayer = false;
      elevatorCab.position.y = fl.y;
    },
    update: (dt, player = null) => {
      if (elevator.state === 'closing') {
        elevator.timer += dt;
        const p = Math.min(1, elevator.timer / 0.42);
        elevator.doorOpenAmt = 1 - p;
        if (p >= 1) {
          elevator.state = 'moving';
          elevator.timer = 0;
        }
      } else if (elevator.state === 'moving') {
        elevator.timer += dt;
        const t = Math.min(1, elevator.timer / elevator.moveDuration);
        // 平滑 S 曲線加減速（Smoothstep）
        const ease = t * t * (3 - 2 * t);
        elevator.currentY = elevator.startY + (elevator.targetY - elevator.startY) * ease;
        if (t >= 1) {
          elevator.currentY = elevator.targetY;
          elevator.currentFloorId = elevator.targetFloorId;
          elevator.state = 'opening';
          elevator.timer = 0;
        }
      } else if (elevator.state === 'opening') {
        elevator.timer += dt;
        const p = Math.min(1, elevator.timer / 0.42);
        elevator.doorOpenAmt = p;
        if (p >= 1) {
          elevator.state = 'open';
          elevator.carryingPlayer = false;
          const cb = elevator.onArrive;
          elevator.onArrive = null;
          const fl = TVA_FLOORS.find((f) => f.id === elevator.currentFloorId);
          if (cb) cb(fl);
        }
      }

      elevatorCab.position.y = elevator.currentY;
      cabDoorL.position.x = -0.82 - elevator.doorOpenAmt * 0.72;
      cabDoorR.position.x = 0.82 + elevator.doorOpenAmt * 0.72;

      // 搭乘期間讓洛基穩穩站在透明玻璃電梯內俯瞰中庭層層退縮！
      if (elevator.carryingPlayer && player) {
        player.position.set(0, elevator.currentY, 0.25);
        player.loki.root.position.copy(player.position);
      }
    }
  };

  // ==================== 真實可走樓梯群（東側多層螺旋梯 ＋ 西側三段直梯） ====================
  // A. 中庭東側多層螺旋梯（B1 -6m ↔ 1F 0m ↔ 2F +6m ↔ 3F +12m）
  addWalkableSpiralStair({
    parent: atriumGroup,
    walkSurfaces,
    cx: 10.6,
    cz: -5.8,
    innerR: 0.72,
    outerR: 3.15,
    startY: -6.0,
    endY: 12.0,
    floorStepH: 6.0,
    entryAngle: Math.PI,
    matStep: matConcreteLight,
    matPillar: matConcreteDark,
    matRail: matBrass,
    matGlow: matWarmStrip
  });

  // 螺旋梯入口過渡小平台與每層導引標牌（確保每層圓環與螺旋梯開口 100% 無縫銜接）
  for (const fl of TVA_FLOORS) {
    addRectFloor(6.5, 9.5, -7.8, -3.8, fl.y, matFloorWarm, 0.28, true);
    const spSign = createTvaSignMesh('螺旋梯 ⇅', '可徒步上下 B1～3F', { w: 2.1, h: 0.72, bg: '#8a521e' });
    spSign.rotation.y = -Math.PI * 0.45;
    spSign.position.set(8.2, fl.y + 3.05, -3.9);
    atriumGroup.add(spSign);
  }

  // B. 中庭西側三段互不重疊、依樓層退縮外擴的寬敞粗獷主義直梯（B1→1F、1F→2F、2F→3F，各梯道 X 軸完全獨立！）
  addWalkableStraightStair({
    parent: atriumGroup,
    walkSurfaces,
    x0: -10.0,
    x1: -7.8,
    z0: 5.2,
    z1: -4.8,
    y0: -6.0,
    y1: 0.0,
    axis: 'z',
    steps: 22,
    matStep: matConcrete,
    matTrim: matWarmStrip,
    matRail: matBrass
  });
  addWalkableStraightStair({
    parent: atriumGroup,
    walkSurfaces,
    x0: -12.6,
    x1: -10.4,
    z0: -5.4,
    z1: 4.8,
    y0: 0.0,
    y1: 6.0,
    axis: 'z',
    steps: 22,
    matStep: matConcrete,
    matTrim: matWarmStrip,
    matRail: matBrass
  });
  addWalkableStraightStair({
    parent: atriumGroup,
    walkSurfaces,
    x0: -15.4,
    x1: -13.2,
    z0: 5.2,
    z1: -5.4,
    y0: 6.0,
    y1: 12.0,
    axis: 'z',
    steps: 22,
    matStep: matConcrete,
    matTrim: matWarmStrip,
    matRail: matBrass
  });
  // 直梯上下兩端寬敞連接平台確保 100% 無縫銜接中庭圓環與相鄰梯段
  addRectFloor(-13.2, -7.4, -7.4, -3.6, 0.0, matFloorWarm, 0.28, true);
  addRectFloor(-15.8, -10.0, 3.8, 7.4, 6.0, matFloorWarm, 0.28, true);
  addRectFloor(-16.0, -11.4, -7.4, -4.0, 12.0, matFloorWarm, 0.28, true);

  // =========================================================================
  // 2. 1F 南翼：接待大廳（Reception Lobby，refs/tva-reception.jpg）
  //    巨大橘色碗形櫃檯、蜂巢圓孔天花＋中央圓形燈、深木牆、復古終端機、取號機、TVA金徽、FOR ALL TIME. ALWAYS.
  //    並完整保留第一章（場景一）入境處理六大站點與無限寶石紙鎮辦公桌！
  // =========================================================================
  const lobbyGroup = new THREE.Group();
  worldGroup.add(lobbyGroup);

  addRectFloor(-16.5, 16.5, 13.0, 38.0, 0.0, matFloorWarm, 0.36, true);
  // 接駁通道確保 1F 中庭圓環到接待大廳 100% 暢通
  addRectFloor(-6.5, 6.5, 11.2, 14.5, 0.0, matFloorWarm, 0.34, true);

  // 接待大廳圓弧深木護牆壁與入口紅橘框門（refs/tva-reception.jpg）
  const lobbyWallL = new THREE.Mesh(new THREE.PlaneGeometry(25, 5.8), matWoodDark);
  lobbyWallL.rotation.y = Math.PI / 2;
  lobbyWallL.position.set(-16.5, 2.9, 25.5);
  lobbyGroup.add(lobbyWallL);

  const lobbyWallR = new THREE.Mesh(new THREE.PlaneGeometry(25, 5.8), matWoodDark);
  lobbyWallR.rotation.y = -Math.PI / 2;
  lobbyWallR.position.set(16.5, 2.9, 25.5);
  lobbyGroup.add(lobbyWallR);

  const lobbyWallS = new THREE.Mesh(new THREE.PlaneGeometry(33, 5.8), matWoodDark);
  lobbyWallS.rotation.y = Math.PI;
  lobbyWallS.position.set(0, 2.9, 38.0);
  lobbyGroup.add(lobbyWallS);

  // 接待大廳北牆（兩側深木牆，中央留 11m 宏偉橘框拱口直通挑高中庭！）
  for (const sx of [-11.0, 11.0]) {
    const nw = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 5.8), matWoodDark);
    nw.position.set(sx, 2.9, 13.2);
    lobbyGroup.add(nw);
  }
  const lobbyPortalTop = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.55, 0.5), matOrangeGlow);
  lobbyPortalTop.position.set(0, 5.4, 13.2);
  lobbyGroup.add(lobbyPortalTop);

  // 蜂巢圓孔發光天花板＋中央巨大乳白圓筒垂墜光鼓（refs/tva-reception.jpg 最經典構圖！）
  const lobbyCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(33.2, 25.2),
    new THREE.MeshBasicMaterial({ map: createHoneycombCeilingTexture(7, 5), side: THREE.DoubleSide })
  );
  lobbyCeil.rotation.x = Math.PI / 2;
  lobbyCeil.position.set(0, 5.8, 25.5);
  lobbyGroup.add(lobbyCeil);

  // 接待大廳屋頂外層機械甲板（供 3F 陽台微微俯瞰時顯得自然精緻）
  const lobbyRoofDeck = new THREE.Mesh(new THREE.BoxGeometry(33.4, 0.45, 25.4), matConcreteDark);
  lobbyRoofDeck.position.set(0, 6.1, 25.5);
  lobbyGroup.add(lobbyRoofDeck);

  // 中央白色圓形垂墜大燈筒
  const centerLightDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.4, 1.35, 44, 1, true),
    matCream
  );
  centerLightDrum.position.set(0, 5.1, 24.5);
  lobbyGroup.add(centerLightDrum);
  const centerLightDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.32, 40),
    new THREE.MeshBasicMaterial({ color: 0xfff8e2, side: THREE.DoubleSide })
  );
  centerLightDisc.rotation.x = Math.PI / 2;
  centerLightDisc.position.set(0, 5.35, 24.5);
  lobbyGroup.add(centerLightDisc);

  // 巨大平滑光澤「橘色碗形接待櫃檯」（LatheGeometry，完全對照 refs/tva-reception.jpg！）
  const bowlProfile = [
    new THREE.Vector2(1.85, 0.0),
    new THREE.Vector2(2.65, 0.25),
    new THREE.Vector2(3.25, 0.72),
    new THREE.Vector2(3.45, 1.12),
    new THREE.Vector2(3.36, 1.18),
    new THREE.Vector2(2.85, 1.16),
    new THREE.Vector2(2.72, 0.1),
    new THREE.Vector2(1.85, 0.0)
  ];
  const orangeBowlDesk = new THREE.Mesh(new THREE.LatheGeometry(bowlProfile, 48), matOrangeBowl);
  orangeBowlDesk.position.set(0, 0, 24.5);
  orangeBowlDesk.castShadow = true;
  orangeBowlDesk.receiveShadow = true;
  lobbyGroup.add(orangeBowlDesk);

  // 碗形櫃檯上兩台復古奶油黃色 CRT 終端機
  const recTerm1 = createRetroCreamTerminal('RECEPTION 01');
  recTerm1.position.set(-2.1, 1.14, 26.8);
  recTerm1.rotation.y = 0.55;
  lobbyGroup.add(recTerm1);

  const recTerm2 = createRetroCreamTerminal('RECEPTION 02');
  recTerm2.position.set(2.1, 1.14, 26.8);
  recTerm2.rotation.y = -0.55;
  lobbyGroup.add(recTerm2);
  circleColliders.push({ x: 0, y: 0, z: 24.5, radius: 3.6 });

  // 圓形 TVA 金徽 ＋ FOR ALL TIME. ALWAYS. 牆面主標語牌
  const tvaEmblemMain = createTvaEmblemPlaque(1.75);
  tvaEmblemMain.position.set(-10.8, 3.2, 13.38);
  lobbyGroup.add(tvaEmblemMain);

  const sloganSign = createTvaSignMesh('FOR ALL TIME. ALWAYS.', '為了所有時間，永遠如此 · 時間變異管理局', {
    w: 7.4,
    h: 1.55,
    bg: '#b84f10'
  });
  sloganSign.position.set(10.8, 3.4, 13.38);
  lobbyGroup.add(sloganSign);

  // 接待大廳圓形水磨石地磚環（呼應 refs/tva-reception.jpg）
  const lobbyFloorRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.08, 8, 56), matBrass);
  lobbyFloorRing.rotation.x = Math.PI / 2;
  lobbyFloorRing.position.set(0, 0.03, 24.5);
  lobbyGroup.add(lobbyFloorRing);

  // ----- 入境處理站點 1：取號機（(-9.5, 0, 30.2)） -----
  const ticketMachine = new THREE.Group();
  ticketMachine.position.set(-9.5, 0, 30.2);
  const tmPost = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.35, 18), matConcrete);
  tmPost.position.y = 0.675;
  ticketMachine.add(tmPost);
  const tmHead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), matOrangeGlow);
  tmHead.scale.set(1.0, 0.85, 0.65);
  tmHead.position.y = 1.5;
  ticketMachine.add(tmHead);
  const tmSign = createTvaSignMesh('① 取號機', '領取變體排隊號碼', { w: 2.2, h: 0.78 });
  tmSign.position.set(0, 2.55, 0);
  ticketMachine.add(tmSign);
  lobbyGroup.add(ticketMachine);
  circleColliders.push({ x: -9.5, y: 0, z: 30.2, radius: 0.62 });

  // ----- 入境處理站點 2：簽文件櫃檯與超高紙堆（(-10.8, 0, 21.5)） -----
  const paperDesk = new THREE.Group();
  paperDesk.position.set(-10.8, 0, 21.5);
  const pDeskBody = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 1.0, 24), matWoodDesk);
  pDeskBody.scale.set(1.15, 1, 0.65);
  pDeskBody.position.y = 0.5;
  paperDesk.add(pDeskBody);
  const pCrt = createRetroCreamTerminal('TRANSCRIPT');
  pCrt.position.set(-0.9, 1.0, -0.1);
  pCrt.rotation.y = 0.5;
  paperDesk.add(pCrt);

  const matPaper = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.72 });
  const paperStack1 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 1.05, 18), matPaper);
  paperStack1.position.set(0.38, 1.52, 0.15);
  paperDesk.add(paperStack1);
  const paperStack2 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.85, 18), matPaper);
  paperStack2.position.set(0.38, 2.45, 0.15);
  paperStack2.visible = false;
  paperDesk.add(paperStack2);

  const paperSign = createTvaSignMesh('② 簽署文件', '此生說過的每句話', { w: 2.4, h: 0.8 });
  paperSign.position.set(0, 3.35, 0);
  paperDesk.add(paperSign);
  lobbyGroup.add(paperDesk);
  circleColliders.push({ x: -10.8, y: 0, z: 21.5, radius: 1.55 });

  // ----- 入境處理站點 3：時空靈光掃描門（(0, 0, 17.6)） -----
  const scannerGate = new THREE.Group();
  scannerGate.position.set(0, 0, 17.6);
  const sArch = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.24, 14, 32, Math.PI), matConcrete);
  sArch.position.y = 1.65;
  scannerGate.add(sArch);
  for (const sx of [-1.75, 1.75]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.68, 16), matConcrete);
    leg.position.set(sx, 0.84, 0);
    scannerGate.add(leg);
    circleColliders.push({ x: sx, y: 0, z: 17.6, radius: 0.42 });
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
  const scanSign = createTvaSignMesh('③ 時空掃描門', '非機器人靈光驗證', { w: 2.5, h: 0.8 });
  scanSign.position.set(0, 4.1, 0);
  scannerGate.add(scanSign);
  lobbyGroup.add(scannerGate);

  // ----- 入境處理站點 4：換發 VARIANT 米色囚服艙（(10.8, 0, 21.5)） -----
  const uniformPod = new THREE.Group();
  uniformPod.position.set(10.8, 0, 21.5);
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
  const podGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.32, 1.32, 2.75, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffa438, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
  );
  podGlass.position.y = 1.6;
  uniformPod.add(podGlass);
  const podSign = createTvaSignMesh('④ 換發囚服', '領取 VARIANT 制服', { w: 2.4, h: 0.8 });
  podSign.position.set(0, 4.0, 0);
  uniformPod.add(podSign);
  lobbyGroup.add(uniformPod);

  // ----- 入境處理站點 5：證物辦公桌（無限寶石紙鎮特寫區！(9.8, 0, 15.6)） -----
  const stonesDesk = new THREE.Group();
  stonesDesk.position.set(9.8, 0, 15.6);
  const sDeskBody = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.78, 1.02, 26), matWoodDesk);
  sDeskBody.scale.set(1.25, 1, 0.62);
  sDeskBody.position.y = 0.51;
  stonesDesk.add(sDeskBody);

  const tray = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.72, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.45, metalness: 0.3 })
  );
  tray.scale.set(1.35, 1, 0.85);
  tray.position.set(0, 1.06, 0.12);
  stonesDesk.add(tray);

  const infinityStones = [];
  const stoneSpecs = [
    { color: 0x42cfff, pos: [-0.48, 1.15, 0.12], shape: 'cube' },
    { color: 0x38f288, pos: [-0.15, 1.14, 0.22], shape: 'gem' },
    { color: 0xffe042, pos: [0.16, 1.15, 0.08], shape: 'gem' },
    { color: 0xb64cff, pos: [0.45, 1.14, 0.22], shape: 'orb' },
    { color: 0xff3b4a, pos: [0.32, 1.14, -0.14], shape: 'gem' },
    { color: 0xff8c24, pos: [-0.08, 1.14, -0.16], shape: 'orb' },
    { color: 0x38f288, pos: [0.66, 1.14, -0.02], shape: 'gem' }
  ];
  for (const st of stoneSpecs) {
    const mat = new THREE.MeshStandardMaterial({
      color: st.color,
      emissive: st.color,
      emissiveIntensity: 1.6,
      roughness: 0.12,
      metalness: 0.25
    });
    const geo =
      st.shape === 'cube'
        ? new THREE.BoxGeometry(0.18, 0.18, 0.18)
        : st.shape === 'orb'
          ? new THREE.SphereGeometry(0.095, 14, 12)
          : new THREE.OctahedronGeometry(0.105, 1);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...st.pos);
    stonesDesk.add(m);
    infinityStones.push(m);
  }
  const stonesSign = createTvaSignMesh('證物辦公桌', '沒收物品與紙鎮抽屜', { w: 2.5, h: 0.78 });
  stonesSign.position.set(0, 2.95, -0.2);
  stonesDesk.add(stonesSign);
  lobbyGroup.add(stonesDesk);
  circleColliders.push({ x: 9.8, y: 0, z: 15.6, radius: 1.68 });

  // =========================================================================
  // 3. 1F 東翼：檔案走廊（Archives Corridor）
  //    弧形混凝土走廊、圓形天花燈、深色反光地板、綠色地線、無限檔案櫃列（InstancedMesh）
  // =========================================================================
  const archivesGroup = new THREE.Group();
  worldGroup.add(archivesGroup);

  addRectFloor(12.8, 48.0, -5.2, 5.2, 0.0, matFloorDark, 0.34, true);

  // 標誌性「綠色地線」（TVA 弧形走廊導引線）
  const greenGuideLine = new THREE.Mesh(new THREE.PlaneGeometry(34.5, 0.24), matGreenLine);
  greenGuideLine.rotation.x = -Math.PI / 2;
  greenGuideLine.position.set(30.4, 0.025, 0);
  archivesGroup.add(greenGuideLine);

  // 弧形混凝土半圓拱廊殼體＋肋條
  const archVault = new THREE.Mesh(
    new THREE.CylinderGeometry(5.3, 5.3, 35.0, 28, 1, true, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x6f5742, roughness: 0.72, side: THREE.DoubleSide })
  );
  archVault.rotation.z = Math.PI / 2;
  archVault.rotation.y = Math.PI / 2;
  archVault.position.set(30.5, 0.2, 0);
  archivesGroup.add(archVault);

  // 檔案走廊頂部一排「圓形天花燈」（InstancedMesh）
  const archLightCount = 8;
  const archLightInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 22), matWarmStrip, archLightCount);
  for (let i = 0; i < archLightCount; i++) {
    tmpD.position.set(15.5 + i * 4.2, 5.15, 0);
    tmpD.rotation.set(0, 0, 0);
    tmpD.updateMatrix();
    archLightInst.setMatrixAt(i, tmpD.matrix);
  }
  archLightInst.instanceMatrix.needsUpdate = true;
  archivesGroup.add(archLightInst);

  // 無限檔案櫃列（兩側各 28 座高櫃＝56 座，以 InstancedMesh 繪製機體＋224 個銅拉手！）
  const cabCount = 56;
  const cabGeo = new THREE.BoxGeometry(1.05, 2.75, 1.15);
  const cabMat = new THREE.MeshStandardMaterial({ color: 0x5c5240, roughness: 0.55, metalness: 0.35 });
  const cabInst = new THREE.InstancedMesh(cabGeo, cabMat, cabCount);
  const pullGeo = new THREE.BoxGeometry(0.32, 0.06, 0.08);
  const pullInst = new THREE.InstancedMesh(pullGeo, matBrass, cabCount * 4);

  for (let i = 0; i < 28; i++) {
    const cx = 15.2 + i * 1.16;
    for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
      const idx = i * 2 + sideIdx;
      const side = sideIdx === 0 ? -1 : 1;
      const cz = side * 4.3;
      tmpD.position.set(cx, 1.38, cz);
      tmpD.rotation.set(0, 0, 0);
      tmpD.updateMatrix();
      cabInst.setMatrixAt(idx, tmpD.matrix);

      for (let d = 0; d < 4; d++) {
        tmpD.position.set(cx, 0.45 + d * 0.64, cz - side * 0.6);
        tmpD.updateMatrix();
        pullInst.setMatrixAt(idx * 4 + d, tmpD.matrix);
      }
    }
  }
  cabInst.instanceMatrix.needsUpdate = true;
  pullInst.instanceMatrix.needsUpdate = true;
  archivesGroup.add(cabInst, pullInst);

  // 盡頭「無限檔案走廊」視覺延伸光牆＋標示牌
  const archEndWall = new THREE.Mesh(
    new THREE.PlaneGeometry(10.6, 5.8),
    new THREE.MeshBasicMaterial({ map: createTvaSignTexture('檔案室 · 無限卷宗區', 'ARCHIVES SECTOR ∞ · 沿綠色地線前進', { bg: '#3e5438' }) })
  );
  archEndWall.rotation.y = -Math.PI / 2;
  archEndWall.position.set(47.9, 2.7, 0);
  archivesGroup.add(archEndWall);

  const archEntrySign = createTvaSignMesh('檔案走廊 →', '無限檔案櫃與綠色地線', { w: 2.8, h: 0.85, bg: '#366844' });
  archEntrySign.rotation.y = -Math.PI / 2;
  archEntrySign.position.set(13.6, 3.8, 0);
  archivesGroup.add(archEntrySign);

  // =========================================================================
  // 4. 2F 西翼：多層辦公區（Office Area，refs/tva-office.jpg）
  //    開放式圓角隔間 cubicles、整牆 CRT 螢幕、真實可爬樓梯＋上層走道 (y=9) 可站人俯瞰！
  // =========================================================================
  const officeGroup = new THREE.Group();
  worldGroup.add(officeGroup);

  // 辦公區下層主樓板（y = 6.0）
  addRectFloor(-37.5, -13.5, -12.0, 12.0, 6.0, matFloorWarm, 0.34, true);

  // 辦公區粗獷主義井字格天花板（y = 11.7，留足 y = 9.0 上層走道空間）
  const officeCeil = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.35, 24.4), matConcreteDark);
  officeCeil.position.set(-25.5, 11.82, 0);
  officeGroup.add(officeCeil);

  // 辦公區外牆（北、南、西深木與暖棕牆）
  const offBackW = new THREE.Mesh(new THREE.PlaneGeometry(24.4, 5.8), matWoodDark);
  offBackW.rotation.y = Math.PI / 2;
  offBackW.position.set(-37.4, 8.9, 0);
  officeGroup.add(offBackW);

  for (const sz of [-12.0, 12.0]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(24.2, 5.8), matWoodDark);
    sw.rotation.y = sz < 0 ? 0 : Math.PI;
    sw.position.set(-25.5, 8.9, sz);
    officeGroup.add(sw);
  }

  // 整牆復古 CRT 螢幕牆（西牆 x = -37.1，4 排 × 10 列＝40 台發光 CRT 螢幕＋頂部 3 台巨型主螢幕，對照 refs/tva-office.jpg！）
  const crtCount = 40;
  const crtFrameGeo = new THREE.BoxGeometry(0.32, 0.88, 1.15);
  const crtScrGeo = new THREE.BoxGeometry(0.06, 0.68, 0.94);
  const crtFrameInst = new THREE.InstancedMesh(crtFrameGeo, matBronze, crtCount);
  const crtScrInst = new THREE.InstancedMesh(
    crtScrGeo,
    new THREE.MeshBasicMaterial({ map: createCrtScreenTexture(0) }),
    crtCount
  );
  let cIdx = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 10; col++) {
      const cy = 7.0 + row * 1.12;
      const cz = -9.6 + col * 2.12;
      tmpD.position.set(-37.12, cy, cz);
      tmpD.rotation.set(0, 0, 0);
      tmpD.updateMatrix();
      crtFrameInst.setMatrixAt(cIdx, tmpD.matrix);

      tmpD.position.set(-36.94, cy, cz);
      tmpD.updateMatrix();
      crtScrInst.setMatrixAt(cIdx, tmpD.matrix);
      cIdx++;
    }
  }
  crtFrameInst.instanceMatrix.needsUpdate = true;
  crtScrInst.instanceMatrix.needsUpdate = true;
  officeGroup.add(crtFrameInst, crtScrInst);

  // 上排三台大型曲角主監控螢幕
  for (let i = -1; i <= 1; i++) {
    const bigCrt = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.6),
      new THREE.MeshBasicMaterial({ map: createCrtScreenTexture(i + 2) })
    );
    bigCrt.rotation.y = Math.PI / 2;
    bigCrt.position.set(-36.85, 10.65, i * 4.4);
    officeGroup.add(bigCrt);
  }

  // 開放式圓角隔間 Cubicles（3×3＝9 座隔間，使用 InstancedMesh 建立隔板、木邊、下緣暖燈與辦公桌！）
  const cubicleCoords = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      cubicleCoords.push({ x: -19.2 - c * 4.9, z: -6.8 + r * 5.0 });
    }
  }
  const cubWallGeo = new THREE.BoxGeometry(2.8, 1.25, 0.16);
  const cubDeskGeo = new THREE.BoxGeometry(2.4, 0.78, 1.1);
  const cubWallInst = new THREE.InstancedMesh(cubWallGeo, matCream, cubicleCoords.length * 3);
  const cubDeskInst = new THREE.InstancedMesh(cubDeskGeo, matWoodDesk, cubicleCoords.length);
  const cubTrimInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.85, 0.08, 0.2), matWarmStrip, cubicleCoords.length * 3);

  cubicleCoords.forEach((cb, i) => {
    // 三面低矮隔間牆（左、右、背）
    const panels = [
      [cb.x, 6.62, cb.z - 1.35, 0],
      [cb.x - 1.35, 6.62, cb.z, Math.PI / 2],
      [cb.x + 1.35, 6.62, cb.z, Math.PI / 2]
    ];
    panels.forEach(([px, py, pz, ry], k) => {
      tmpD.position.set(px, py, pz);
      tmpD.rotation.set(0, ry, 0);
      tmpD.updateMatrix();
      cubWallInst.setMatrixAt(i * 3 + k, tmpD.matrix);

      tmpD.position.set(px, 6.1, pz);
      tmpD.updateMatrix();
      cubTrimInst.setMatrixAt(i * 3 + k, tmpD.matrix);
    });
    tmpD.position.set(cb.x, 6.4, cb.z - 0.6);
    tmpD.rotation.set(0, 0, 0);
    tmpD.updateMatrix();
    cubDeskInst.setMatrixAt(i, tmpD.matrix);

    circleColliders.push({ x: cb.x, y: 6.0, z: cb.z, radius: 1.55 });
  });
  cubWallInst.instanceMatrix.needsUpdate = true;
  cubTrimInst.instanceMatrix.needsUpdate = true;
  cubDeskInst.instanceMatrix.needsUpdate = true;
  officeGroup.add(cubWallInst, cubTrimInst, cubDeskInst);

  // 真實可爬樓梯＋「上層走道（Mezzanine y = 9.0）」（可走上去站立俯瞰整個辦公隔間與 CRT 牆！）
  addWalkableStraightStair({
    parent: officeGroup,
    walkSurfaces,
    x0: -16.4,
    x1: -23.6,
    z0: 9.0,
    z1: 11.4,
    y0: 6.0,
    y1: 9.0,
    axis: 'x',
    steps: 14,
    matStep: matWoodDesk,
    matTrim: matWarmStrip,
    matRail: matBrass
  });
  // 上層南側走道（y = 9.0）＋ 俯瞰護欄
  addRectFloor(-36.2, -23.4, 8.2, 11.8, 9.0, matFloorDark, 0.3, true);
  // 上層北側延伸走道（沿西側靠近 CRT 牆，形成 L 型高架走道，俯瞰視角滿分！）
  addRectFloor(-36.2, -32.6, -11.4, 8.6, 9.0, matFloorDark, 0.3, true);

  const mezRailS = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 12.8, 6, 10), matBrass);
  mezRailS.rotation.z = Math.PI / 2;
  mezRailS.position.set(-29.8, 10.0, 8.28);
  officeGroup.add(mezRailS);

  const mezRailW = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 19.6, 6, 10), matBrass);
  mezRailW.rotation.x = Math.PI / 2;
  mezRailW.position.set(-32.68, 10.0, -1.5);
  officeGroup.add(mezRailW);

  const officeSign = createTvaSignMesh('← 多層辦公區', '隔間辦公區 · CRT 牆 · 上層俯瞰走道', { w: 3.1, h: 0.88, bg: '#9e5820' });
  officeSign.rotation.y = Math.PI / 2;
  officeSign.position.set(-14.2, 9.8, 0);
  officeGroup.add(officeSign);

  // =========================================================================
  // 5. 2F 東翼：餐廳派房（Cafeteria / Pie Room，refs/tva-cafeteria.jpg）
  //    蜂巢圓孔天花、中央凹陷圓頂＋懸掛大時鐘、綠白棋盤地板、販賣機牆、圓桌椅與青檸派！
  // =========================================================================
  const cafeGroup = new THREE.Group();
  worldGroup.add(cafeGroup);

  const matChecker = new THREE.MeshStandardMaterial({
    map: createCheckerboardFloorTexture(9),
    roughness: 0.32,
    metalness: 0.12
  });
  addRectFloor(13.5, 36.0, -11.2, 11.2, 6.0, matChecker, 0.34, true);

  // 蜂巢圓孔發光天花板（y = 11.4）＋ 中央白色凹穹頂＋大型復古掛鐘（refs/tva-cafeteria.jpg！）
  const cafeCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(23.0, 22.8),
    new THREE.MeshBasicMaterial({ map: createHoneycombCeilingTexture(6, 6), side: THREE.DoubleSide })
  );
  cafeCeil.rotation.x = Math.PI / 2;
  cafeCeil.position.set(24.8, 11.4, 0);
  cafeGroup.add(cafeCeil);

  const clockWell = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.5, 36, 1, true), matCream);
  clockWell.position.set(24.8, 11.15, 0);
  cafeGroup.add(clockWell);

  // 中央懸掛雙面大時鐘（附動態轉動指針！）
  const clockGroup = new THREE.Group();
  clockGroup.position.set(24.8, 10.1, 0);
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.36, 32), matBronze);
  clockRim.rotation.z = Math.PI / 2;
  clockGroup.add(clockRim);
  const clockFaceMat = new THREE.MeshBasicMaterial({ color: 0xf6ebd4 });
  for (const sx of [-0.2, 0.2]) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(1.02, 28), clockFaceMat);
    face.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    face.position.x = sx;
    clockGroup.add(face);
  }
  const clockHandMin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.06), matConcreteDark);
  clockHandMin.position.y = 0.24;
  clockGroup.add(clockHandMin);
  const clockHandHr = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.08), matOrangeBowl);
  clockHandHr.position.y = 0.14;
  clockGroup.add(clockHandHr);
  cafeGroup.add(clockGroup);

  // 餐廳淡綠與奶油牆面
  const matCafeWall = new THREE.MeshStandardMaterial({ color: 0x3f695a, roughness: 0.56 });
  for (const sz of [-11.2, 11.2]) {
    const cw = new THREE.Mesh(new THREE.PlaneGeometry(22.6, 5.4), matCafeWall);
    cw.rotation.y = sz < 0 ? 0 : Math.PI;
    cw.position.set(24.8, 8.7, sz);
    cafeGroup.add(cw);
  }
  const cafeEastWall = new THREE.Mesh(new THREE.PlaneGeometry(22.6, 5.4), matCream);
  cafeEastWall.rotation.y = -Math.PI / 2;
  cafeEastWall.position.set(35.9, 8.7, 0);
  cafeGroup.add(cafeEastWall);

  // 整排復古自助販賣機牆（Automat Wall：InstancedMesh 60 格發光透明格子＋上方「PIES」燈箱！）
  const autoCount = 60;
  const autoFrameInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.52, 0.72), matCream, autoCount);
  const autoGlowInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.36, 0.54), matWarmStrip, autoCount);
  let aIdx = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 15; c++) {
      const ay = 7.2 + r * 0.62;
      const az = -8.4 + c * 1.2;
      tmpD.position.set(35.55, ay, az);
      tmpD.rotation.set(0, 0, 0);
      tmpD.updateMatrix();
      autoFrameInst.setMatrixAt(aIdx, tmpD.matrix);

      tmpD.position.set(35.26, ay, az);
      tmpD.updateMatrix();
      autoGlowInst.setMatrixAt(aIdx, tmpD.matrix);
      aIdx++;
    }
  }
  autoFrameInst.instanceMatrix.needsUpdate = true;
  autoGlowInst.instanceMatrix.needsUpdate = true;
  cafeGroup.add(autoFrameInst, autoGlowInst);

  for (const pz of [-5.5, 0, 5.5]) {
    const pieBanner = createTvaSignMesh('PIES · 青檸派販賣機', 'KEY LIME PIE · TVA 餐廳', {
      w: 4.0,
      h: 0.72,
      bg: '#ece8dc',
      fg: '#2e5948'
    });
    pieBanner.rotation.y = -Math.PI / 2;
    pieBanner.position.set(35.5, 10.2, pz);
    cafeGroup.add(pieBanner);
  }

  // 餐廳圓桌與圓椅群（InstancedMesh）＋ 莫比烏斯桌上的青檸派盤！
  const tableCoords = [
    [20.5, -5.8], [20.5, 5.8],
    [25.2, 0.0], // 莫比烏斯吃派主桌！
    [29.5, -5.4], [29.5, 5.4],
    [25.2, -7.2], [25.2, 7.2]
  ];
  const tblTopInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 22), matCream, tableCoords.length);
  const tblLegInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.34, 0.85, 14), matBronze, tableCoords.length);
  const chrSeatInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), matCafeWall, tableCoords.length * 2);

  tableCoords.forEach(([tx, tz], i) => {
    tmpD.position.set(tx, 6.86, tz);
    tmpD.rotation.set(0, 0, 0);
    tmpD.updateMatrix();
    tblTopInst.setMatrixAt(i, tmpD.matrix);

    tmpD.position.set(tx, 6.42, tz);
    tmpD.updateMatrix();
    tblLegInst.setMatrixAt(i, tmpD.matrix);

    for (let k = 0; k < 2; k++) {
      tmpD.position.set(tx + (k === 0 ? -1.25 : 1.25), 6.48, tz);
      tmpD.updateMatrix();
      chrSeatInst.setMatrixAt(i * 2 + k, tmpD.matrix);
    }
    circleColliders.push({ x: tx, y: 6.0, z: tz, radius: 1.05 });
  });
  tblTopInst.instanceMatrix.needsUpdate = true;
  tblLegInst.instanceMatrix.needsUpdate = true;
  chrSeatInst.instanceMatrix.needsUpdate = true;
  cafeGroup.add(tblTopInst, tblLegInst, chrSeatInst);

  // 莫比烏斯桌上的青檸派（Key Lime Pie）＋ 瓷盤
  const piePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.04, 18), matCream);
  piePlate.position.set(25.2, 6.92, 0.15);
  cafeGroup.add(piePlate);
  const limePie = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.14, 3),
    new THREE.MeshStandardMaterial({ color: 0xa2dc6c, roughness: 0.45 })
  );
  limePie.position.set(25.2, 6.99, 0.15);
  cafeGroup.add(limePie);

  const cafeSign = createTvaSignMesh('餐廳派房 →', '青檸派 · 販賣機牆 · 莫比烏斯', { w: 2.9, h: 0.85, bg: '#3e725c' });
  cafeSign.rotation.y = -Math.PI / 2;
  cafeSign.position.set(14.6, 9.8, 0);
  cafeGroup.add(cafeSign);

  // =========================================================================
  // 6. B1 西翼：O.B. 工作坊（O.B.'s Repairs & Advancement，refs/tva-ob-workshop.jpg）
  //    濃烈黃色格窗光、頂部旋轉排風扇、雜亂零件書架、中央黃色長椅、復古打字機！
  // =========================================================================
  const obGroup = new THREE.Group();
  worldGroup.add(obGroup);

  addRectFloor(-31.0, -11.5, -9.2, 9.2, -6.0, matFloorDark, 0.36, true);

  // 工作坊天花板與側牆
  const obCeil = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.35, 19.0), matConcreteDark);
  obCeil.position.set(-21.2, -0.45, 0);
  obGroup.add(obCeil);

  for (const sz of [-9.2, 9.2]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(19.8, 5.6), matConcreteDark);
    sw.rotation.y = sz < 0 ? 0 : Math.PI;
    sw.position.set(-21.2, -3.2, sz);
    obGroup.add(sw);
  }

  // 標誌性西側整面「黃色格窗光牆」＋ 雙圓形旋轉排風扇（refs/tva-ob-workshop.jpg！）
  const yellowWinMat = new THREE.MeshStandardMaterial({
    color: 0xffd24c,
    emissive: 0xffa614,
    emissiveIntensity: 1.9,
    roughness: 0.25
  });
  const yellowWinWall = new THREE.Mesh(new THREE.PlaneGeometry(18.0, 5.2), yellowWinMat);
  yellowWinWall.rotation.y = Math.PI / 2;
  yellowWinWall.position.set(-30.9, -3.3, 0);
  obGroup.add(yellowWinWall);

  // 格窗深色金屬直橫窗欞（InstancedMesh）
  const mullionV = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 5.2, 0.12), matBronze, 13);
  for (let i = 0; i < 13; i++) {
    tmpD.position.set(-30.8, -3.3, -8.4 + i * 1.4);
    tmpD.rotation.set(0, 0, 0);
    tmpD.updateMatrix();
    mullionV.setMatrixAt(i, tmpD.matrix);
  }
  mullionV.instanceMatrix.needsUpdate = true;
  obGroup.add(mullionV);

  const mullionH = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.12, 18.0), matBronze, 6);
  for (let i = 0; i < 6; i++) {
    tmpD.position.set(-30.8, -5.6 + i * 0.95, 0);
    tmpD.updateMatrix();
    mullionH.setMatrixAt(i, tmpD.matrix);
  }
  mullionH.instanceMatrix.needsUpdate = true;
  obGroup.add(mullionH);

  // 兩具背光旋轉圓形排風扇（refs/tva-ob-workshop.jpg 上方經典視覺）
  for (const fz of [-4.2, 4.2]) {
    const fanG = new THREE.Group();
    fanG.position.set(-30.65, -1.75, fz);
    const fanRim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 10, 24), matBronze);
    fanRim.rotation.y = Math.PI / 2;
    fanG.add(fanRim);

    const blades = new THREE.Group();
    for (let b = 0; b < 5; b++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.24), matBronze);
      bl.rotation.x = (b / 5) * Math.PI * 2;
      bl.position.set(0, Math.cos((b / 5) * Math.PI * 2) * 0.42, Math.sin((b / 5) * Math.PI * 2) * 0.42);
      blades.add(bl);
    }
    fanG.add(blades);
    obGroup.add(fanG);
    animatedFans.push(blades);
  }

  // 兩側傾斜／雜亂零件與手冊書架群（InstancedMesh 呈現滿牆零件箱與 TVA 手冊！）
  const shelfCount = 12;
  const shelfInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 3.8, 0.95), matWoodDesk, shelfCount);
  const clutterCount = 72;
  const clutterInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.36, 0.3, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xd9a852, roughness: 0.55 }),
    clutterCount
  );
  const obRand = makeSeededRandom(2099);
  const colTmp = new THREE.Color();
  for (let i = 0; i < 6; i++) {
    const sx = -15.5 - i * 2.75;
    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const side = sIdx === 0 ? -1 : 1;
      const idx = i * 2 + sIdx;
      tmpD.position.set(sx, -4.1, side * 8.4);
      tmpD.rotation.set(side * 0.08, 0, 0);
      tmpD.updateMatrix();
      shelfInst.setMatrixAt(idx, tmpD.matrix);

      for (let k = 0; k < 6; k++) {
        const ci = idx * 6 + k;
        tmpD.position.set(
          sx + (obRand() - 0.5) * 2.1,
          -5.2 + (k % 3) * 1.15,
          side * 7.85
        );
        tmpD.rotation.set(0, (obRand() - 0.5) * 0.4, 0);
        tmpD.updateMatrix();
        clutterInst.setMatrixAt(ci, tmpD.matrix);
        colTmp.setHSL(0.08 + obRand() * 0.08, 0.55, 0.35 + obRand() * 0.3);
        clutterInst.setColorAt(ci, colTmp);
      }
    }
  }
  shelfInst.instanceMatrix.needsUpdate = true;
  clutterInst.instanceMatrix.needsUpdate = true;
  if (clutterInst.instanceColor) clutterInst.instanceColor.needsUpdate = true;
  obGroup.add(shelfInst, clutterInst);

  // 中央標誌性「黃色軟墊長椅」（refs/tva-ob-workshop.jpg 洛基與 O.B. 坐的那張！）
  const yellowBench = new THREE.Group();
  yellowBench.position.set(-21.2, -6.0, 2.4);
  const benchMat = new THREE.MeshStandardMaterial({ color: 0xe6ad24, roughness: 0.48, metalness: 0.06 });
  const cushion = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 3.2, 10, 18), benchMat);
  cushion.rotation.z = Math.PI / 2;
  cushion.scale.set(1, 1, 1.35);
  cushion.position.y = 0.52;
  yellowBench.add(cushion);
  for (const lx of [-1.45, 1.45]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.45, 10), matBronze);
    leg.position.set(lx, 0.22, 0);
    yellowBench.add(leg);
  }
  obGroup.add(yellowBench);
  circleColliders.push({ x: -21.2, y: -6.0, z: 2.4, radius: 1.5 });

  // O.B. 維修工作台與復古打字機（Typewriter）
  const obDesk = new THREE.Group();
  obDesk.position.set(-25.8, -6.0, -2.2);
  const obTable = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.96, 4.2), matWoodDesk);
  obTable.position.y = 0.48;
  obDesk.add(obTable);

  // 復古打字機模型（圓潤外殼＋滾軸＋紙張）
  const typewriter = new THREE.Group();
  typewriter.position.set(0.35, 1.0, 0.4);
  typewriter.rotation.y = Math.PI / 2;
  const twMat = new THREE.MeshStandardMaterial({ color: 0x3b4e42, roughness: 0.38, metalness: 0.45 });
  const twBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.32, 8, 14), twMat);
  twBody.rotation.z = Math.PI / 2;
  twBody.scale.set(1, 0.72, 1.25);
  twBody.position.y = 0.14;
  typewriter.add(twBody);
  const twRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 14), matConcreteDark);
  twRoller.rotation.z = Math.PI / 2;
  twRoller.position.set(0, 0.28, -0.14);
  typewriter.add(twRoller);
  const twPaper = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.36), matPaper);
  twPaper.position.set(0, 0.44, -0.16);
  twPaper.rotation.x = -0.22;
  typewriter.add(twPaper);
  obDesk.add(typewriter);

  const obTerm = createRetroCreamTerminal('LOOM MANUAL');
  obTerm.position.set(0.2, 0.96, -1.15);
  obTerm.rotation.y = Math.PI / 2;
  obDesk.add(obTerm);
  obGroup.add(obDesk);
  circleColliders.push({ x: -25.8, y: -6.0, z: -2.2, radius: 1.9 });

  const obSign = createTvaSignMesh('← O.B. 工作坊', '維修與研發部 · 烏洛波洛斯', { w: 2.9, h: 0.85, bg: '#b87c14' });
  obSign.rotation.y = Math.PI / 2;
  obSign.position.set(-12.2, -2.2, 0);
  obGroup.add(obSign);

  // =========================================================================
  // 7. B1 北翼（最重要！）：織布機走廊 ＋ 發光控制面板 ＋ 時間織布機本體
  //    長走廊、橘色緊急燈、紅色警示燈閃爍、牆面鑲板、盡頭大片發光面板＋巨型環形時間織布機與時間線光束！
  // =========================================================================
  const loomGroup = new THREE.Group();
  worldGroup.add(loomGroup);

  // 織布機長走廊（z = -12 → -48, y = -6.0）＋ 盡頭觀察控制室（z = -48 → -57.5, x ∈ [-9.5, +9.5]）
  addRectFloor(-4.6, 4.6, -48.5, -11.5, -6.0, matFloorDark, 0.36, true);
  addRectFloor(-9.5, 9.5, -57.2, -48.0, -6.0, matFloorDark, 0.36, true);

  // 走廊頂棚與牆面結構框架
  const loomCorridorCeil = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.4, 37.0), matConcreteDark);
  loomCorridorCeil.position.set(0, -0.8, -30.0);
  loomGroup.add(loomCorridorCeil);

  const loomChamberCeil = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.45, 9.8), matConcreteDark);
  loomChamberCeil.position.set(0, 1.4, -52.6);
  loomGroup.add(loomChamberCeil);

  // 走廊牆面重裝金屬鑲板與結構肋拱（InstancedMesh 維持高幀率！）
  const panelPairs = 12;
  const panelGeo = new THREE.BoxGeometry(0.42, 4.6, 2.75);
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x4b3b30, roughness: 0.56, metalness: 0.38 });
  const panelInst = new THREE.InstancedMesh(panelGeo, panelMat, panelPairs * 2);

  const emergLightGeo = new THREE.BoxGeometry(0.16, 0.24, 2.2);
  const emergLightInst = new THREE.InstancedMesh(emergLightGeo, matOrangeGlow, panelPairs * 2);

  const ribArchGeo = new THREE.BoxGeometry(9.4, 0.35, 0.42);
  const ribArchInst = new THREE.InstancedMesh(ribArchGeo, matBronze, panelPairs);

  for (let i = 0; i < panelPairs; i++) {
    const lz = -13.5 - i * 3.05;
    for (let s = 0; s < 2; s++) {
      const side = s === 0 ? -1 : 1;
      const idx = i * 2 + s;
      tmpD.position.set(side * 4.75, -3.5, lz);
      tmpD.rotation.set(0, 0, 0);
      tmpD.updateMatrix();
      panelInst.setMatrixAt(idx, tmpD.matrix);

      // 橘色緊急燈條（沿走廊左右牆壁上方貫穿）
      tmpD.position.set(side * 4.5, -1.6, lz);
      tmpD.updateMatrix();
      emergLightInst.setMatrixAt(idx, tmpD.matrix);
    }
    tmpD.position.set(0, -1.05, lz);
    tmpD.updateMatrix();
    ribArchInst.setMatrixAt(i, tmpD.matrix);

    // 紅色閃爍警示燈（每兩格一組，交錯閃爍製造劇照般的緊迫危機感！）
    if (i % 2 === 0) {
      for (const side of [-1, 1]) {
        const bMat = new THREE.MeshStandardMaterial({
          color: 0xff3b28,
          emissive: 0xff1c08,
          emissiveIntensity: 2.2,
          roughness: 0.2
        });
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), bMat);
        beacon.position.set(side * 4.46, -2.5, lz);
        loomGroup.add(beacon);
        warningBeacons.push({ mat: bMat, phase: i * 0.8 + (side > 0 ? 1.2 : 0) });
      }
    }
  }
  panelInst.instanceMatrix.needsUpdate = true;
  emergLightInst.instanceMatrix.needsUpdate = true;
  ribArchInst.instanceMatrix.needsUpdate = true;
  loomGroup.add(panelInst, emergLightInst, ribArchInst);

  // 走廊地面中央橘色緊急導引燈帶
  const loomFloorStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 36.5), matOrangeGlow);
  loomFloorStrip.rotation.x = -Math.PI / 2;
  loomFloorStrip.position.set(0, -5.97, -30.0);
  loomGroup.add(loomFloorStrip);

  const loomEntrySign = createTvaSignMesh('↑ 織布機走廊 · 警戒區', 'TEMPORAL LOOM CORRIDOR · 終章核心預覽', {
    w: 4.8,
    h: 1.05,
    bg: '#b83214'
  });
  loomEntrySign.position.set(0, -1.9, -12.4);
  loomGroup.add(loomEntrySign);

  // 控制室左右側牆與操作台
  for (const sx of [-9.5, 9.5]) {
    const cw = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 7.6), panelMat);
    cw.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    cw.position.set(sx, -2.2, -52.6);
    loomGroup.add(cw);
  }

  // 控制室「終章走出去的氣閘防爆門框」（位於發光觀景窗正中下方）
  const blastDoorFrame = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.26, 12, 28, Math.PI), matBronze);
  blastDoorFrame.position.set(0, -4.1, -56.9);
  loomGroup.add(blastDoorFrame);

  // 盡頭「大片發光面板」（觀察窗＋劇照經典熾亮橘金發光玻璃牆！）
  const loomWindowMat = new THREE.ShaderMaterial({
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
        float glow = smoothstep(1.25, 0.1, r);
        float scan = 0.92 + 0.08 * sin(vUv.y * 80.0 - uTime * 3.0);
        // 格狀防護光幕微紋
        float grid = max(smoothstep(0.96, 1.0, abs(sin(vUv.x * 25.0))), smoothstep(0.96, 1.0, abs(sin(vUv.y * 14.0))));
        vec3 col = mix(vec3(1.0, 0.62, 0.16), vec3(1.0, 0.95, 0.72), glow) * scan;
        col += vec3(1.0, 0.8, 0.4) * grid * 0.18;
        gl_FragColor = vec4(col, 0.34 + glow * 0.2);
      }
    `
  });
  const giantGlowPanel = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 7.2), loomWindowMat);
  giantGlowPanel.position.set(0, -2.4, -57.1);
  loomGroup.add(giantGlowPanel);

  // 控制室左右防輻射控制台
  for (const sx of [-5.2, 5.2]) {
    const ctrl = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.2), matBronze);
    ctrl.position.set(sx, -5.45, -54.8);
    loomGroup.add(ctrl);
    const term = createRetroCreamTerminal('LOOM CTRL');
    term.position.set(sx, -4.9, -54.8);
    loomGroup.add(term);
    circleColliders.push({ x: sx, y: -6.0, z: -54.8, radius: 1.35 });
  }

  // ===== 時間織布機本體（位於發光面板外 z = -74，巨大旋轉多層環形結構＋奔湧時間線光束！） =====
  const loomMachine = new THREE.Group();
  loomMachine.position.set(0, -1.8, -74.0);
  loomGroup.add(loomMachine);

  // 深邃宇宙時間腔外罩
  const loomBackGlow = new THREE.Mesh(
    new THREE.SphereGeometry(32, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0x24130a, side: THREE.BackSide })
  );
  loomMachine.add(loomBackGlow);

  const loomOuterRing = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.92, 16, 64), matBrass);
  loomMachine.add(loomOuterRing);

  const loomMidRing = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.62, 14, 56), matBronze);
  loomMachine.add(loomMidRing);

  const loomInnerRing = new THREE.Mesh(new THREE.TorusGeometry(7.0, 0.42, 14, 48), matOrangeGlow);
  loomMachine.add(loomInnerRing);

  // 織布機輻條與聚能機臂
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 13.5, 10), matBrass);
    arm.rotation.z = a + Math.PI / 2;
    arm.position.set(Math.cos(a) * 6.8, Math.sin(a) * 6.8, 0);
    loomOuterRing.add(arm);
  }

  // 奔湧穿過織布機核心的「原始時間線光束群」（Shader 光流＋多道金白／電藍時間絲帶！）
  const timelineBeamMat = new THREE.ShaderMaterial({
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
        float flow = sin(vUv.y * 28.0 - uTime * 6.5) * 0.5 + 0.5;
        float core = exp(-abs(vUv.x - 0.5) * 6.0);
        vec3 col = mix(vec3(1.0, 0.58, 0.12), vec3(0.96, 0.99, 1.0), core * 0.8 + flow * 0.25);
        gl_FragColor = vec4(col, 0.85 * (0.45 + core * 0.55));
      }
    `
  });
  const mainTimelineBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 48, 24, 1, true), timelineBeamMat);
  mainTimelineBeam.rotation.z = Math.PI / 2;
  loomMachine.add(mainTimelineBeam);

  // 多條環繞織布機的分支時間線光弧
  const loomStrands = [];
  for (let i = 0; i < 6; i++) {
    const pts = [];
    for (let k = 0; k <= 12; k++) {
      const f = k / 12;
      const lx = -22 + f * 44;
      const spread = Math.abs(f - 0.5) * 2;
      const ang = i * 1.05 + f * 5.2;
      const rad = 1.2 + spread * (5.5 + (i % 3) * 2.2);
      pts.push(new THREE.Vector3(lx, Math.sin(ang) * rad, Math.cos(ang) * rad * 0.6));
    }
    const strand = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, 0.16, 8, false),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffd778 : 0x72eeff,
        transparent: true,
        opacity: 0.78
      })
    );
    loomMachine.add(strand);
    loomStrands.push(strand);
  }

  // 中央發光熾熱能量核
  const loomCoreOrb = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 24, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: 0.92 })
  );
  loomMachine.add(loomCoreOrb);

  // =========================================================================
  // 8. 3F 北翼：時間審判庭（Time Courtroom，y = 12.0，保留場景二完整判定！）
  // =========================================================================
  const courtGroup = new THREE.Group();
  courtGroup.position.set(0, 12.0, -25.0);
  worldGroup.add(courtGroup);

  addRectFloor(-13.5, 13.5, -38.5, -14.5, 12.0, matFloorDark, 0.36, true);
  // 連通 3F 中庭北側開口
  addRectFloor(-6.5, 6.5, -16.5, -11.0, 12.0, matFloorWarm, 0.34, true);

  const courtRing = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.08, 10, 48), matBrass);
  courtRing.rotation.x = Math.PI / 2;
  courtRing.position.y = 0.03;
  courtGroup.add(courtRing);

  const courtWall = new THREE.Mesh(
    new THREE.CylinderGeometry(14.5, 14.5, 9.2, 36, 1, true, Math.PI * 0.16, Math.PI * 1.68),
    new THREE.MeshStandardMaterial({ color: 0x453022, roughness: 0.7, side: THREE.DoubleSide })
  );
  courtWall.rotation.y = Math.PI;
  courtWall.position.y = 4.6;
  courtGroup.add(courtWall);

  // 拉芙娜法官高台（本地 z = -8.6 → 世界 (0, 12, -33.6)）
  const daisGroup = new THREE.Group();
  daisGroup.position.set(0, 0, -8.6);
  courtGroup.add(daisGroup);
  const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.0, 1.35, 32), matWoodDesk);
  daisBase.scale.set(1.25, 1, 0.72);
  daisBase.position.y = 0.675;
  daisGroup.add(daisBase);
  const bench = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.6, 1.15, 28, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
    matWoodDesk
  );
  bench.position.set(0, 1.92, 0.55);
  daisGroup.add(bench);
  const courtSign = createTvaSignMesh('TVA 時間審判庭', '神聖時間線最高仲裁所 · 編號 742', {
    w: 7.4,
    h: 1.85,
    bg: '#b85412'
  });
  courtSign.position.set(0, 6.0, -3.4);
  daisGroup.add(courtSign);
  for (const sx of [-2.4, 0, 2.4]) {
    const emb = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 10, 28), matOrangeGlow);
    emb.position.set(sx, 4.0, -3.3);
    daisGroup.add(emb);
  }
  circleColliders.push({ x: 0, y: 12.0, z: -33.6, radius: 4.4 });

  // 中央被告席圓台（世界 (0, 12, -23.6)）
  const dockGroup = new THREE.Group();
  dockGroup.position.set(0, 0, 1.4);
  courtGroup.add(dockGroup);
  const dockFloor = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.85, 0.14, 28), matBrass);
  dockFloor.position.y = 0.07;
  dockGroup.add(dockFloor);
  const dockGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.055, 10, 36), matOrangeGlow);
  dockGlow.rotation.x = Math.PI / 2;
  dockGlow.position.y = 0.16;
  dockGroup.add(dockGlow);

  // =========================================================================
  // 9. 3F 西翼：時間劇場（Time Theater，y = 12.0，完整保留場景三動態生命影帶銀幕！）
  // =========================================================================
  const theaterGroup = new THREE.Group();
  theaterGroup.position.set(-24.0, 12.0, 0);
  worldGroup.add(theaterGroup);

  addRectFloor(-32.0, -15.0, -7.8, 7.8, 12.0, matFloorDark, 0.34, true);

  const thWallBack = new THREE.Mesh(new THREE.PlaneGeometry(16, 7.2), matWoodDark);
  thWallBack.rotation.y = Math.PI / 2;
  thWallBack.position.set(-7.8, 3.6, 0);
  theaterGroup.add(thWallBack);

  for (const sz of [-7.8, 7.8]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 7.2), matWoodDark);
    sw.rotation.y = sz < 0 ? 0 : Math.PI;
    sw.position.set(0.8, 3.6, sz);
    theaterGroup.add(sw);
  }
  const thCeil = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.35, 16.0), matConcreteDark);
  thCeil.position.set(0.8, 7.2, 0);
  theaterGroup.add(thCeil);

  // 圓桌、兩張椅子與懷舊膠捲放映機
  const thTable = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.09, 28), matWoodDesk);
  thTable.position.set(1.2, 0.88, 0);
  theaterGroup.add(thTable);
  const thLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.36, 0.86, 18), matBrass);
  thLeg.position.set(1.2, 0.43, 0);
  theaterGroup.add(thLeg);

  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 7.8, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd288, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
  );
  beamCone.rotation.z = Math.PI / 2 - 0.22;
  beamCone.position.set(-2.6, 2.35, 0);
  theaterGroup.add(beamCone);

  for (const [cx, cz] of [[1.2, 1.65], [1.2, -1.65]]) {
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.48, 18), matWoodDesk);
    ch.position.set(cx, 0.24, cz);
    theaterGroup.add(ch);
  }
  circleColliders.push({ x: -22.8, y: 12.0, z: 0, radius: 1.25 });

  // 時間劇場動態閃回大銀幕（完整繪製童年／紐約／弗麗嘉／死亡／靜電五幕！）
  const reelCanvas = document.createElement('canvas');
  reelCanvas.width = 768;
  reelCanvas.height = 432;
  const rCtx = reelCanvas.getContext('2d');
  const reelTex = new THREE.CanvasTexture(reelCanvas);
  reelTex.colorSpace = THREE.SRGBColorSpace;
  let currentSlide = 'standby';

  const drawReelSlide = (slideKey, time) => {
    const flicker = 0.94 + Math.sin(time * 24) * 0.04;
    rCtx.fillStyle = '#0c0907';
    rCtx.fillRect(0, 0, 768, 432);

    if (slideKey === 'standby') {
      const g = rCtx.createRadialGradient(384, 216, 20, 384, 216, 360);
      g.addColorStop(0, '#4a2b12');
      g.addColorStop(1, '#120a05');
      rCtx.fillStyle = g;
      rCtx.fillRect(0, 0, 768, 432);
      rCtx.strokeStyle = 'rgba(255, 186, 86, 0.5)';
      rCtx.lineWidth = 4;
      rCtx.beginPath();
      rCtx.arc(384, 216, 110, 0, Math.PI * 2);
      rCtx.stroke();
      rCtx.fillStyle = '#ffd694';
      rCtx.font = 'bold 34px "Noto Serif TC", serif';
      rCtx.textAlign = 'center';
      rCtx.fillText('TVA 時間劇場 · 檔案編號 L1130', 384, 204);
      rCtx.font = '22px "Noto Sans TC", sans-serif';
      rCtx.fillStyle = '#d8b47c';
      rCtx.fillText('準備放映：洛基·勞菲森的一生', 384, 250);
    } else if (slideKey === 'childhood') {
      const g = rCtx.createLinearGradient(0, 0, 0, 432);
      g.addColorStop(0, '#4f3812');
      g.addColorStop(0.65, '#c28b2c');
      g.addColorStop(1, '#261a08');
      rCtx.fillStyle = g;
      rCtx.fillRect(0, 0, 768, 432);
      rCtx.fillStyle = 'rgba(28, 18, 6, 0.85)';
      rCtx.beginPath();
      rCtx.moveTo(260, 340);
      rCtx.lineTo(310, 120);
      rCtx.lineTo(360, 340);
      rCtx.moveTo(350, 340);
      rCtx.lineTo(390, 75);
      rCtx.lineTo(430, 340);
      rCtx.fill();
      rCtx.fillStyle = '#52ffba';
      for (let i = 0; i < 6; i++) {
        rCtx.beginPath();
        rCtx.arc(285 + Math.sin(time * 2 + i) * 35, 240 + Math.cos(time * 2.5 + i * 1.4) * 24, 5, 0, Math.PI * 2);
        rCtx.fill();
      }
      rCtx.fillStyle = '#fff0cc';
      rCtx.font = 'bold 28px "Noto Serif TC", serif';
      rCtx.textAlign = 'center';
      rCtx.fillText('記憶片段 I · 阿斯嘉的童年與陰影', 384, 52);
    } else if (slideKey === 'newyork') {
      const g = rCtx.createLinearGradient(0, 0, 0, 432);
      g.addColorStop(0, '#10243d');
      g.addColorStop(0.6, '#2e5888');
      g.addColorStop(1, '#121822');
      rCtx.fillStyle = g;
      rCtx.fillRect(0, 0, 768, 432);
      rCtx.fillStyle = 'rgba(82, 220, 255, 0.35)';
      rCtx.fillRect(354, 40, 60, 320);
      rCtx.fillStyle = '#dff6ff';
      rCtx.font = 'bold 28px "Noto Serif TC", serif';
      rCtx.textAlign = 'center';
      rCtx.fillText('記憶片段 II · 王座執念與紐約之戰', 384, 52);
    } else if (slideKey === 'frigga') {
      const g = rCtx.createLinearGradient(0, 0, 0, 432);
      g.addColorStop(0, '#16101c');
      g.addColorStop(0.55, '#4c2620');
      g.addColorStop(1, '#1c0f0d');
      rCtx.fillStyle = g;
      rCtx.fillRect(0, 0, 768, 432);
      for (let i = 0; i < 18; i++) {
        rCtx.fillStyle = 'rgba(255, 215, 118, 0.78)';
        rCtx.beginPath();
        rCtx.arc(240 + ((i * 53) % 290), 290 - ((time * 28 + i * 24) % 190), 3.2, 0, Math.PI * 2);
        rCtx.fill();
      }
      rCtx.fillStyle = '#ffe2b4';
      rCtx.font = 'bold 28px "Noto Serif TC", serif';
      rCtx.textAlign = 'center';
      rCtx.fillText('未來片段 III · 母親弗麗嘉的殞落', 384, 52);
    } else if (slideKey === 'death') {
      const g = rCtx.createRadialGradient(384, 216, 30, 384, 216, 360);
      g.addColorStop(0, '#361c3d');
      g.addColorStop(1, '#08060c');
      rCtx.fillStyle = g;
      rCtx.fillRect(0, 0, 768, 432);
      rCtx.fillStyle = '#e8d4ff';
      rCtx.font = 'bold 28px "Noto Serif TC", serif';
      rCtx.textAlign = 'center';
      rCtx.fillText('未來終幕 IV · 「太陽終會再次照耀我們，哥哥。」', 384, 52);
    } else {
      rCtx.fillStyle = '#161210';
      rCtx.fillRect(0, 0, 768, 432);
      rCtx.fillStyle = '#ffbc66';
      rCtx.font = 'bold 34px monospace';
      rCtx.textAlign = 'center';
      rCtx.fillText('— END OF FILE · 生命影帶結束 —', 384, 216);
    }

    rCtx.strokeStyle = `rgba(255, 210, 140, ${0.14 * flicker})`;
    rCtx.lineWidth = 2;
    const sx = (time * 130) % 768;
    rCtx.beginPath();
    rCtx.moveTo(sx, 0);
    rCtx.lineTo(sx, 432);
    rCtx.stroke();
    rCtx.strokeStyle = '#7c5634';
    rCtx.lineWidth = 14;
    rCtx.strokeRect(7, 7, 754, 418);
    reelTex.needsUpdate = true;
  };
  drawReelSlide('standby', 0);

  const theaterScreen = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.85), new THREE.MeshBasicMaterial({ map: reelTex }));
  theaterScreen.rotation.y = Math.PI / 2;
  theaterScreen.position.set(-7.55, 3.5, 0);
  theaterGroup.add(theaterScreen);

  const thSign = createTvaSignMesh('← 時間劇場', '放映生命影帶 · 莫比烏斯談話室', { w: 2.8, h: 0.85, bg: '#8a481c' });
  thSign.rotation.y = Math.PI / 2;
  thSign.position.set(8.6, 3.8, 0);
  theaterGroup.add(thSign);

  // =========================================================================
  // 10. 3F 南翼：TVA 城市全景陽台（refs/tva-balcony.jpg & refs/tva-city.jpg！）
  //     欄杆外壯闊 TVA 城市全景：圓盤建築、巨像托平台、懸浮碟形建築、軌道與穿梭飛軌！
  // =========================================================================
  const balconyGroup = new THREE.Group();
  worldGroup.add(balconyGroup);

  addRectFloor(-15.0, 15.0, 15.0, 25.5, 12.0, matConcreteLight, 0.36, true);
  addRectFloor(-6.5, 6.5, 11.5, 15.8, 12.0, matFloorWarm, 0.34, true);

  // 陽台粗獷混凝土低牆＋雙層拋光不鏽鋼圓管欄杆（refs/tva-balcony.jpg！）
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.92, 0.45), matConcrete);
  parapet.position.set(0, 12.46, 25.4);
  balconyGroup.add(parapet);

  const matSteelRail = new THREE.MeshStandardMaterial({ color: 0xd6d2c8, metalness: 0.85, roughness: 0.2 });
  for (const ry of [13.15, 13.48]) {
    const rail = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 30.2, 6, 12), matSteelRail);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, ry, 25.4);
    balconyGroup.add(rail);
  }
  const balSign = createTvaSignMesh('↓ 觀景陽台 · TVA 城市全景', '莫比烏斯與洛基對話點', {
    w: 3.6,
    h: 0.88,
    bg: '#b8621a'
  });
  balSign.rotation.y = Math.PI;
  balSign.position.set(0, 15.8, 15.2);
  balconyGroup.add(balSign);

  // ----- 陽台外：浩瀚 TVA 城市全景（InstancedMesh 呈現無盡圓盤建築、巨像托平台、懸浮碟形建築與軌道！） -----
  const tvaCityGroup = new THREE.Group();
  worldGroup.add(tvaCityGroup);

  // 溫暖復古金棕城市穹頂背景
  const citySky = new THREE.Mesh(
    new THREE.SphereGeometry(280, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topCol: { value: new THREE.Color(0x2d1b0e) },
        midCol: { value: new THREE.Color(0x6e4422) },
        glowCol: { value: new THREE.Color(0xd99242) }
      },
      vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 topCol, midCol, glowCol;
        varying vec3 vD;
        void main() {
          float h = clamp(vD.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 c = mix(topCol, midCol, smoothstep(0.15, 0.55, h));
          c += glowCol * exp(-abs(vD.y) * 5.2) * 0.48;
          gl_FragColor = vec4(c, 1.0);
        }
      `
    })
  );
  tvaCityGroup.add(citySky);

  // InstancedMesh 1：無盡圓盤／碟形建築群與支柱塔（220 座，僅 3 次 Draw Call！）
  const cRand = makeSeededRandom(31415);
  const discCount = 220;
  const spireInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.1, 1.8, 1.0, 12), matConcrete, discCount);
  const saucerInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.0, 0.72, 0.34, 18), matBronze, discCount);
  const saucerGlowInst = new THREE.InstancedMesh(new THREE.TorusGeometry(0.96, 0.06, 6, 18), matOrangeGlow, discCount);

  for (let i = 0; i < discCount; i++) {
    const cx = (cRand() - 0.5) * 320;
    const cz = 54 + cRand() * 185;
    const cy = -48 + cRand() * 105;
    const rad = 4.2 + cRand() * 13.5;
    const h = 38 + cRand() * 95;
    const isFloating = cRand() < 0.26;

    // 若非懸浮碟形建築，則配細長粗獷巨柱支撐
    tmpD.position.set(cx, isFloating ? -999 : cy - h * 0.5, cz);
    tmpD.rotation.set(0, 0, 0);
    tmpD.scale.set(rad * 0.24, isFloating ? 0.001 : h, rad * 0.24);
    tmpD.updateMatrix();
    spireInst.setMatrixAt(i, tmpD.matrix);

    tmpD.position.set(cx, cy, cz);
    tmpD.scale.set(rad, rad * 0.85, rad);
    tmpD.updateMatrix();
    saucerInst.setMatrixAt(i, tmpD.matrix);

    tmpD.position.set(cx, cy, cz);
    tmpD.rotation.set(Math.PI / 2, 0, 0);
    tmpD.scale.set(rad, rad, rad);
    tmpD.updateMatrix();
    saucerGlowInst.setMatrixAt(i, tmpD.matrix);
  }
  spireInst.instanceMatrix.needsUpdate = true;
  saucerInst.instanceMatrix.needsUpdate = true;
  saucerGlowInst.instanceMatrix.needsUpdate = true;
  tvaCityGroup.add(spireInst, saucerInst, saucerGlowInst);

  // 巨型雕像托舉發光圓盤平台（refs/tva-city.jpg 最震撼地標：成對巨像雙手高舉托起發光圓環平台！）
  const createTitanPlatformStatue = (x, y, z, scale = 1.0) => {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.scale.setScalar(scale);

    const matStatue = new THREE.MeshStandardMaterial({ color: 0xbba482, roughness: 0.62, metalness: 0.14 });
    // 三尊並立長袍巨像（雙臂高舉托起頂部發光圓盤）
    for (const sx of [-4.2, 0, 4.2]) {
      const robe = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.5, 22, 16), matStatue);
      robe.position.set(sx, 11, sx === 0 ? -1.8 : 0.8);
      sg.add(robe);
      const head = new THREE.Mesh(new THREE.SphereGeometry(1.45, 14, 12), matStatue);
      head.position.set(sx, 23.2, sx === 0 ? -1.8 : 0.8);
      sg.add(head);
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 6.2, 6, 10), matStatue);
        arm.position.set(sx + side * 1.8, 25.0, sx === 0 ? -1.8 : 0.8);
        arm.rotation.z = side * -0.32;
        sg.add(arm);
      }
    }
    // 被巨像托舉的巨大發光圓盤建築平台
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 9.8, 3.6, 32), matBronze);
    plat.position.y = 29.8;
    sg.add(plat);
    const platGlow = new THREE.Mesh(new THREE.TorusGeometry(11.4, 0.45, 10, 40), matOrangeGlow);
    platGlow.rotation.x = Math.PI / 2;
    platGlow.position.y = 29.8;
    sg.add(platGlow);

    return sg;
  };
  tvaCityGroup.add(createTitanPlatformStatue(-24, -18, 92, 1.25));
  tvaCityGroup.add(createTitanPlatformStatue(38, -24, 124, 1.45));
  tvaCityGroup.add(createTitanPlatformStatue(-52, -14, 148, 1.35));

  // 橫越 TVA 城市天際線的優美曲線高架軌道與發光穿梭列車！
  const railCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-140, 8, 72),
      new THREE.Vector3(-42, 12, 64),
      new THREE.Vector3(38, 10, 74),
      new THREE.Vector3(140, 14, 62)
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(150, 22, 108),
      new THREE.Vector3(24, 18, 96),
      new THREE.Vector3(-60, 24, 114),
      new THREE.Vector3(-155, 20, 102)
    ])
  ];
  railCurves.forEach((rc, idx) => {
    const track = new THREE.Mesh(new THREE.TubeGeometry(rc, 64, 0.42, 8, false), matBrass);
    tvaCityGroup.add(track);
    for (let k = 0; k < 2; k++) {
      const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.65, 3.8, 6, 10), matWarmStrip);
      tvaCityGroup.add(pod);
      cityMonorails.push({ curve: rc, pod, u: k * 0.5 + idx * 0.25, speed: 0.045 + idx * 0.015 });
    }
  });

  // =========================================================================
  // 真實多層 3D 步行、樓梯、螺旋梯與電梯碰撞解析器
  // =========================================================================
  const evaluateSurfaceY = (surf, x, z, curY) => {
    if (surf.type === 'rect') {
      if (x >= surf.minX && x <= surf.maxX && z >= surf.minZ && z <= surf.maxZ) {
        return surf.y;
      }
      return null;
    }
    if (surf.type === 'ring') {
      const r = Math.hypot(x - surf.cx, z - surf.cz);
      if (r >= surf.innerR && r <= surf.outerR) return surf.y;
      return null;
    }
    if (surf.type === 'ramp') {
      if (x >= surf.minX && x <= surf.maxX && z >= surf.minZ && z <= surf.maxZ) {
        const coord = surf.axis === 'z' ? z : x;
        const denom = surf.endCoord - surf.startCoord || 1;
        const t = Math.max(0, Math.min(1, (coord - surf.startCoord) / denom));
        return surf.y0 + (surf.y1 - surf.y0) * t;
      }
      return null;
    }
    if (surf.type === 'spiral') {
      const dx = x - surf.cx;
      const dz = z - surf.cz;
      const r = Math.hypot(dx, dz);
      if (r < surf.innerR || r > surf.outerR) return null;

      // 計算相對入口角的正規化角度 [0, 1)
      let rel = Math.atan2(dz, dx) - surf.entryAngle;
      while (rel < 0) rel += Math.PI * 2;
      while (rel >= Math.PI * 2) rel -= Math.PI * 2;
      const frac = rel / (Math.PI * 2);

      // 檢查所有圈數（包含邊界 k=3 處 frac≈0）中離玩家目前高度最接近的階面！
      let bestY = null;
      let bestDiff = 1.65;
      for (let k = -1; k <= 3; k++) {
        const candY = surf.startY + (k + frac) * surf.floorStepH;
        if (candY < surf.startY - 0.35 || candY > surf.endY + 0.35) continue;
        const diff = Math.abs(candY - curY);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestY = Math.max(surf.startY, Math.min(surf.endY, candY));
        }
      }
      return bestY;
    }
    return null;
  };

  const findBestReachableY = (x, z, curY) => {
    let bestFlatY = null;
    let bestFlatDiff = 1.45;
    let bestStairY = null;
    let bestStairDiff = 1.12;

    // 1. 若電梯開啟停靠在當前樓層，允許自由走進電梯廂內！
    if (elevator.state === 'open' && Math.abs(elevator.currentY - curY) < 1.2) {
      if (x >= -1.68 && x <= 1.68 && z >= -1.68 && z <= 2.4) {
        const diff = Math.abs(elevator.currentY - curY);
        if (diff < bestFlatDiff) {
          bestFlatDiff = diff;
          bestFlatY = elevator.currentY;
        }
      }
    }

    // 2. 掃描所有靜態多層地板、圓環、直梯坡道與螺旋梯
    //    直梯（ramp）與螺旋梯（spiral）在可踏及高度差內（<= 1.02m）優先於同位置下方平地，確保每座樓梯都能真實爬上爬下！
    for (const s of walkSurfaces) {
      const sy = evaluateSurfaceY(s, x, z, curY);
      if (sy === null) continue;
      const diff = Math.abs(sy - curY);
      if (s.type === 'ramp' || s.type === 'spiral') {
        if (diff < bestStairDiff) {
          bestStairDiff = diff;
          bestStairY = sy;
        }
      } else if (diff < bestFlatDiff) {
        bestFlatDiff = diff;
        bestFlatY = sy;
      }
    }

    if (bestStairY !== null && bestStairDiff <= 1.02) {
      return bestStairY;
    }
    return bestFlatY;
  };

  let lastValidPos = new THREE.Vector3(0, 0, 34.5);

  const setSafeReferencePos = (pos) => {
    lastValidPos.copy(pos);
  };

  const resolveMovement = (pos, radius = 0.45) => {
    // 搭乘電梯運行期間鎖定在電梯廂內
    if (elevator.carryingPlayer) {
      pos.set(0, elevator.currentY, 0.25);
      lastValidPos.copy(pos);
      return pos;
    }

    // 若與前次安全位置距離過大（如程式傳送或場景重置），先更新基準點
    if (Math.hypot(pos.x - lastValidPos.x, pos.z - lastValidPos.z) > 4.5 || Math.abs(pos.y - lastValidPos.y) > 3.5) {
      const snapY = findBestReachableY(pos.x, pos.z, pos.y);
      if (snapY !== null) pos.y = snapY;
      lastValidPos.copy(pos);
    }

    // 先檢查目標 (pos.x, pos.z) 是否在任何可達樓層／樓梯／螺旋梯上
    let nextY = findBestReachableY(pos.x, pos.z, lastValidPos.y);
    if (nextY !== null) {
      pos.y = nextY;
    } else {
      // 貼牆滑動嘗試 X 軸或 Z 軸單向移動（沿著弧形欄杆與牆壁絲滑滑動！）
      const tryX = findBestReachableY(pos.x, lastValidPos.z, lastValidPos.y);
      const tryZ = findBestReachableY(lastValidPos.x, pos.z, lastValidPos.y);
      if (tryX !== null) {
        pos.z = lastValidPos.z;
        pos.y = tryX;
      } else if (tryZ !== null) {
        pos.x = lastValidPos.x;
        pos.y = tryZ;
      } else {
        pos.x = lastValidPos.x;
        pos.z = lastValidPos.z;
        pos.y = lastValidPos.y;
      }
    }

    // 同樓層圓形障礙物推開（僅比對高度差 < 2.2m 的物件，不會跨樓層誤擋！）
    for (const c of circleColliders) {
      if (Math.abs(c.y - pos.y) > 2.2) continue;
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const minD = c.radius + radius;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD) {
        const d = Math.sqrt(d2) || 0.001;
        const pushedX = c.x + (dx / d) * minD;
        const pushedZ = c.z + (dz / d) * minD;
        const checkY = findBestReachableY(pushedX, pushedZ, pos.y);
        if (checkY !== null) {
          pos.x = pushedX;
          pos.z = pushedZ;
          pos.y = checkY;
        }
      }
    }

    // 防止穿透中央玻璃電梯井側壁／背壁（當電梯不在此樓或門未開時也不可進入井道內，四面皆可自然貼牆滑動！）
    const isInsideShaft = (px, pz) => px > -2.42 && px < 2.42 && pz > -2.42 && pz < 2.28;
    const canEnterCab = elevator.state === 'open' && Math.abs(elevator.currentY - pos.y) < 1.0;
    if (isInsideShaft(pos.x, pos.z) && !canEnterCab) {
      if (!isInsideShaft(pos.x, lastValidPos.z)) {
        pos.z = lastValidPos.z;
      } else if (!isInsideShaft(lastValidPos.x, pos.z)) {
        pos.x = lastValidPos.x;
      } else {
        pos.x = lastValidPos.x;
        pos.z = lastValidPos.z;
      }
    }

    lastValidPos.copy(pos);
    return pos;
  };

  // 依玩家目前座標判斷所在樓層與區域名稱（動態更新 HUD 徽章！）
  const getCurrentFloorId = (y) => {
    if (y < -3.0) return 'B1';
    if (y < 3.0) return '1F';
    if (y < 10.2) return '2F';
    return '3F';
  };

  const getCurrentZoneName = (pos) => {
    const y = pos.y;
    if (y < -3.0) {
      if (pos.z < -13.0) return 'B1 · 織布機走廊與時間織布機';
      if (pos.x < -12.0) return 'B1 · O.B. 工作坊';
      return 'B1 · 地下技術中庭';
    }
    if (y < 3.0) {
      if (pos.z > 13.5) return '1F · TVA 接待大廳';
      if (pos.x > 13.5) return '1F · 無限檔案走廊';
      return '1F · 挑高中庭與電梯廳';
    }
    if (y < 10.5) {
      if (y > 7.8 && pos.x < -15) return '2F 夾層 · 辦公區上層俯瞰走道';
      if (pos.x < -13.5) return '2F · 多層開放辦公區與 CRT 牆';
      if (pos.x > 13.5) return '2F · 餐廳派房（青檸派）';
      return '2F · 挑高中庭二樓';
    }
    if (pos.z < -15.5) return '3F · TVA 時間審判庭';
    if (pos.x < -15.0) return '3F · 時間劇場放映室';
    if (pos.z > 15.2) return '3F · TVA 城市全景陽台';
    return '3F · 挑高中庭三樓';
  };

  // ==================== 第五章專用：過去／未來／過載時代佈置層（預設隱藏，不影響第四章） ====================
  const eraPropsPast = new THREE.Group();
  eraPropsPast.visible = false;
  worldGroup.add(eraPropsPast);

  // 過去的 TVA：古銅征服者浮雕橫幅、無損舊式檔案架與懷舊琥珀掛燈
  const pastBanner = createTvaSignMesh('過去的 TVA · 征服者紀元', 'PAST TVA · 舊檔案未裂時期', {
    w: 5.4,
    h: 1.35,
    bg: '#6e4516',
    fg: '#ffe8a8'
  });
  pastBanner.position.set(0, 4.6, 13.6);
  eraPropsPast.add(pastBanner);

  const pastWorkshopSign = createTvaSignMesh('四百年前 · 維修部剛啟用', 'PAST O.B. WORKSHOP', {
    w: 4.0,
    h: 0.95,
    bg: '#7d5418',
    fg: '#ffecb8'
  });
  pastWorkshopSign.position.set(-22.5, -2.0, -8.5);
  eraPropsPast.add(pastWorkshopSign);

  // 過去版古銅柱飾（位於中庭與 O.B. 工作坊旁）
  const matAntiqueBronze = new THREE.MeshStandardMaterial({ color: 0xa87c38, metalness: 0.82, roughness: 0.28 });
  for (const pos of [
    [-6.2, 0, 18.0],
    [6.2, 0, 18.0],
    [-19.5, -6.0, 4.8],
    [-19.5, -6.0, -5.2]
  ]) {
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.35, 16), matAntiqueBronze);
    pedestal.position.set(pos[0], pos[1] + 0.68, pos[2]);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xd98a1e, emissiveIntensity: 0.95 })
    );
    orb.position.set(pos[0], pos[1] + 1.65, pos[2]);
    eraPropsPast.add(pedestal, orb);
  }

  const eraPropsFuture = new THREE.Group();
  eraPropsFuture.visible = false;
  worldGroup.add(eraPropsFuture);

  // 未來的 TVA：斷電撤離警示立牌、閃爍青綠全息緊急標語與地面散落紅警報筒
  const futureBanner = createTvaSignMesh('未來的 TVA · 緊急全面撤離', 'FUTURE TVA · LOOM CRITICAL FAILURE', {
    w: 5.8,
    h: 1.4,
    bg: '#1c3e45',
    fg: '#8cf5e8'
  });
  futureBanner.position.set(0, 4.6, 13.6);
  eraPropsFuture.add(futureBanner);

  const futureCorridorSign = createTvaSignMesh('⚠ 警告：前方時間輻射外洩', 'EVACUATE IMMEDIATELY · FUTURE TIMELINE', {
    w: 4.8,
    h: 1.05,
    bg: '#6a1818',
    fg: '#ffb8a8'
  });
  futureCorridorSign.position.set(0, -1.9, -18.5);
  eraPropsFuture.add(futureCorridorSign);

  const futureHoloMat = new THREE.MeshBasicMaterial({
    color: 0x3ef2cf,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide
  });
  for (const pos of [
    [-4.8, 0, 20.5],
    [4.8, 0, 20.5],
    [-20.5, -6.0, 2.2],
    [0, -6.0, -32.0]
  ]) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 0.72, 14), matOrangeBowl);
    cone.position.set(pos[0], pos[1] + 0.36, pos[2]);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.85, 24), futureHoloMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos[0], pos[1] + 0.08, pos[2]);
    eraPropsFuture.add(cone, ring);
  }

  // 過載警報額外橘紅應急旋轉燈（第五章場景二與四啟用）
  const overloadLights = [];
  const overloadPositions = [
    [0, 12.5, 0],
    [0, 4.2, 24],
    [0, -1.8, -26],
    [0, -1.8, -46],
    [-22, -2.0, 0]
  ];
  overloadPositions.forEach((p, idx) => {
    const pt = new THREE.PointLight(0xff3d12, 0, 34, 1.4);
    pt.position.set(p[0], p[1], p[2]);
    worldGroup.add(pt);
    overloadLights.push({ light: pt, phase: idx * 1.15 });
  });

  let currentEraMode = 'present';
  let loomOverloadLevel = 0; // 0(正常第四章) .. 2.0(危機爆走)
  let loomExplosionFlash = 0;

  const setEraMode = (mode = 'present') => {
    currentEraMode = mode;
    eraPropsPast.visible = mode === 'past';
    eraPropsFuture.visible = mode === 'future';

    if (mode === 'past') {
      scene.background = new THREE.Color(0x452d14);
      scene.fog = new THREE.FogExp2(0x4a3116, 0.0044);
      hemi.color.setHex(0xffe4a0);
      hemi.groundColor.setHex(0x523618);
      hemi.intensity = 1.24;
      sunKey.color.setHex(0xffd27d);
      sunKey.intensity = 1.5;
      zoneLights.forEach((z) => {
        z.light.color.setHex(0xffcb66);
        z.light.intensity = z.baseIntensity * 1.05;
      });
      loomOverloadLevel = 0;
    } else if (mode === 'future') {
      scene.background = new THREE.Color(0x0f1f24);
      scene.fog = new THREE.FogExp2(0x12262b, 0.0072);
      hemi.color.setHex(0x88d4cc);
      hemi.groundColor.setHex(0x162428);
      hemi.intensity = 0.82;
      sunKey.color.setHex(0x98dfd6);
      sunKey.intensity = 0.85;
      zoneLights.forEach((z) => {
        z.light.color.setHex(0x52c4b4);
        z.light.intensity = z.baseIntensity * 0.65;
      });
      loomOverloadLevel = 0.65;
    } else if (mode === 'overload') {
      scene.background = new THREE.Color(0x3a140a);
      scene.fog = new THREE.FogExp2(0x42160c, 0.0058);
      hemi.color.setHex(0xffa470);
      hemi.groundColor.setHex(0x3c140a);
      hemi.intensity = 1.05;
      sunKey.color.setHex(0xff9258);
      sunKey.intensity = 1.25;
      zoneLights.forEach((z) => {
        z.light.color.setHex(0xff7d3a);
        z.light.intensity = z.baseIntensity * 0.92;
      });
      loomOverloadLevel = 1.65;
    } else {
      // 'present' 預設第四章原貌
      scene.background = new THREE.Color(0x3a2515);
      scene.fog = new THREE.FogExp2(0x3e2817, 0.0046);
      hemi.color.setHex(0xffe6bd);
      hemi.groundColor.setHex(0x5c3e26);
      hemi.intensity = 1.42;
      sunKey.color.setHex(0xffe3b8);
      sunKey.intensity = 1.65;
      zoneLights.forEach((z) => {
        z.light.color.setHex(z.baseColor);
        z.light.intensity = z.baseIntensity;
      });
      loomOverloadLevel = 0;
    }
  };

  // ==================== 每幀動畫更新 ====================
  let lastReelDraw = -1;
  const tmpRailP = new THREE.Vector3();
  const tmpRailN = new THREE.Vector3();

  const update = (dt, t, player = null) => {
    elevator.update(dt, player);

    // 接待大廳掃描門與無限寶石旋轉
    scanLine.position.y = 1.65 + Math.sin(t * 2.6) * 1.15;
    if (scanBeamMat.opacity > 0.28) {
      scanBeamMat.opacity = Math.max(0.28, scanBeamMat.opacity - dt * 0.9);
    }
    infinityStones.forEach((s, idx) => {
      s.rotation.y = t * (0.8 + idx * 0.12);
    });

    // 餐廳大時鐘指針運轉
    clockHandMin.rotation.x = -t * 0.35;
    clockHandHr.rotation.x = -t * 0.05;

    // O.B. 工作坊排風扇旋轉
    for (const fan of animatedFans) {
      fan.rotation.x += dt * 2.4;
    }

    // 織布機走廊紅色警示燈閃爍＋時間織布機巨環旋轉與光束脈動！
    const alertMult = 1 + loomOverloadLevel * 1.1;
    for (const wb of warningBeacons) {
      const pulse = Math.sin(t * (6.5 * alertMult) + wb.phase) * 0.5 + 0.5;
      wb.mat.emissiveIntensity = 0.25 + pulse * (3.0 + loomOverloadLevel * 2.4);
    }
    for (const ol of overloadLights) {
      if (loomOverloadLevel > 0.1) {
        const pulse = Math.sin(t * 7.8 + ol.phase) * 0.5 + 0.5;
        ol.light.intensity = pulse * 18 * Math.min(1.6, loomOverloadLevel);
        ol.light.color.setHex(currentEraMode === 'future' ? 0xff2b22 : 0xff4c18);
      } else {
        ol.light.intensity = 0;
      }
    }

    if (loomExplosionFlash > 0) {
      loomExplosionFlash = Math.max(0, loomExplosionFlash - dt * 1.4);
      loomLight.intensity = 22 + loomExplosionFlash * 90;
      loomLight.color.setHex(0xfff4d6);
    } else if (loomOverloadLevel > 0.5) {
      loomLight.intensity = 24 + Math.sin(t * 14) * 10;
    }

    const spinMul = 1 + loomOverloadLevel * 1.65;
    loomWindowMat.uniforms.uTime.value = t * spinMul;
    timelineBeamMat.uniforms.uTime.value = t * spinMul;
    loomOuterRing.rotation.z = t * 0.22 * spinMul;
    loomMidRing.rotation.z = -t * 0.38 * spinMul;
    loomMidRing.rotation.x = Math.sin(t * 0.45 * spinMul) * (0.22 + loomOverloadLevel * 0.12);
    loomInnerRing.rotation.y = t * 0.55 * spinMul;
    loomCoreOrb.scale.setScalar(1 + Math.sin(t * 4.2 * spinMul) * (0.08 + loomOverloadLevel * 0.14) + loomExplosionFlash * 2.4);
    loomStrands.forEach((st, idx) => {
      st.rotation.x = t * (0.28 + idx * 0.06) * spinMul * (idx % 2 === 0 ? 1 : -1);
    });

    // 審判庭被告席脈動與時間劇場銀幕重繪
    dockGlow.scale.setScalar(1 + Math.sin(t * 3.0) * 0.025);
    if (t - lastReelDraw > 0.08) {
      lastReelDraw = t;
      drawReelSlide(currentSlide, t);
    }

    // 陽台外 TVA 城市軌道列車穿梭
    for (const mr of cityMonorails) {
      mr.u = (mr.u + dt * mr.speed) % 1;
      mr.curve.getPointAt(mr.u, tmpRailP);
      mr.curve.getPointAt((mr.u + 0.01) % 1, tmpRailN);
      mr.pod.position.copy(tmpRailP);
      mr.pod.lookAt(tmpRailN);
      mr.pod.rotateX(Math.PI / 2);
    }
  };

  return {
    worldGroup,
    flippableProps,
    isTvaComplex: true,
    floors: TVA_FLOORS,
    elevator,
    elevatorCallPoints,
    getCurrentFloorId,
    getCurrentZoneName,
    setSafeReferencePos,
    resolveMovement,
    update,
    setEraMode,
    setLoomOverload: (lvl) => {
      loomOverloadLevel = Math.max(0, Math.min(2.5, lvl));
    },
    triggerLoomExplosionFlash: (strength = 1.5) => {
      loomExplosionFlash = strength;
    },
    setExtraPaperVisible: (v) => {
      paperStack2.visible = v;
    },
    triggerScanFlash: () => {
      scanBeamMat.opacity = 0.72;
    },
    setReelSlide: (key) => {
      currentSlide = key;
      drawReelSlide(key, performance.now() * 0.001);
    },
    landmarks: {
      // 1F 接待大廳（入境處理六幕全數保留）
      lokiSpawn: new THREE.Vector3(0, 0, 34.2),
      receptionClerkPos: new THREE.Vector3(0, 0, 24.5),
      b15Pos: new THREE.Vector3(3.4, 0, 31.8),
      missMinutesPos: new THREE.Vector3(10.2, 0, 31.0),
      ticketMachinePos: new THREE.Vector3(-9.5, 0, 30.2),
      paperDeskPos: new THREE.Vector3(-10.8, 0, 21.5),
      clerkPaperPos: new THREE.Vector3(-12.6, 0, 21.5),
      scannerGatePos: new THREE.Vector3(0, 0, 17.6),
      uniformPodPos: new THREE.Vector3(10.8, 0, 21.5),
      stonesDeskPos: new THREE.Vector3(9.8, 0, 15.6),
      caseyPos: new THREE.Vector3(9.8, 0, 14.0),

      // 1F 東翼檔案走廊
      archivesInspectPos: new THREE.Vector3(34.0, 0, 0),

      // 2F 辦公區與餐廳派房
      officeMezzaninePos: new THREE.Vector3(-29.5, 9.0, 9.8),
      pieTablePos: new THREE.Vector3(25.2, 6.0, 0),
      mobiusPiePos: new THREE.Vector3(26.5, 6.0, 0),

      // B1 O.B. 工作坊與織布機走廊
      obWorkshopPos: new THREE.Vector3(-23.2, -6.0, -1.8),
      obNpcPos: new THREE.Vector3(-24.2, -6.0, -2.0),
      loomViewPos: new THREE.Vector3(0, -6.0, -54.2),

      // 3F 審判庭（場景二）
      courtLokiSpawn: new THREE.Vector3(0, 12.0, -19.8),
      defendantPos: new THREE.Vector3(0, 12.0, -23.6),
      ravonnaPos: new THREE.Vector3(0, 13.35, -33.3),
      courtB15Pos: new THREE.Vector3(-2.8, 12.0, -24.4),
      courtHunterPos: new THREE.Vector3(2.8, 12.0, -24.4),
      mobiusEntryPos: new THREE.Vector3(8.5, 12.0, -19.5),
      mobiusStandPos: new THREE.Vector3(2.4, 12.0, -22.4),

      // 3F 時間劇場（場景三）
      theaterLokiSpawn: new THREE.Vector3(-18.2, 12.0, 0),
      lokiSeatPos: new THREE.Vector3(-22.8, 12.0, 1.65),
      mobiusSeatPos: new THREE.Vector3(-22.8, 12.0, -1.65),
      tableCenter: new THREE.Vector3(-22.8, 13.1, 0),

      // 3F 城市全景陽台（洛基與莫比烏斯對話點）
      balconyMobiusPos: new THREE.Vector3(2.2, 12.0, 23.8),
      balconyTalkPos: new THREE.Vector3(0, 12.0, 23.6)
    }
  };
}
