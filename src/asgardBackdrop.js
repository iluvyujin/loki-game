import * as THREE from 'three';

/**
 * 共享阿斯嘉宏偉黃金背景與周邊場景建構器（供第一章王宮花園、第二章王宮大廳與彩虹橋共用）
 * 視覺基準：refs/asgard-city.jpg & refs/asgard-bifrost.jpg
 * 包含：
 * - 黃昏金色光暈天空球＋金色雲海＋星海深淵
 * - 中央巨大管風琴式金柱群宮殿（InstancedMesh 層疊尖塔）
 * - 周圍密集金銅色城市建築與尖塔群（InstancedMesh 340+ 棟顧效能）
 * - 金色英雄雕像列（圓潤精緻正常比例）
 * - 筆直彩虹光譜橋面（Rainbow Bridge）＋ 橋頭雙尖碑塔
 * - 兩側水面＋阿斯嘉邊緣瀑布流入星空＋遠山雪峰
 */

function makeSeededRandom(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 黃昏金色光暈天空球（含下方宇宙星空過渡，襯托瀑布流入星空）
 */
export function createAsgardDuskSky(radius = 340, { cosmosBelow = true } = {}) {
  const skyGeo = new THREE.SphereGeometry(radius, 48, 36);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      topColor: { value: new THREE.Color(0x9a5d1c) },
      midColor: { value: new THREE.Color(0xe9a845) },
      horizonColor: { value: new THREE.Color(0xffe69c) },
      glowBandColor: { value: new THREE.Color(0xffc75c) },
      abyssColor: { value: new THREE.Color(cosmosBelow ? 0x070a1c : 0x6b451a) },
      sunDir: { value: new THREE.Vector3(-0.24, 0.21, -0.95).normalize() }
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
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 glowBandColor;
      uniform vec3 abyssColor;
      uniform vec3 sunDir;
      varying vec3 vDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        float h = vDir.y;
        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.22, h);
          float t2 = smoothstep(0.18, 0.78, h);
          col = mix(horizonColor, midColor, t1);
          col = mix(col, topColor, t2);
          // 黃昏溫暖地平金暈帶
          float duskBand = exp(-abs(h - 0.06) * 9.5);
          col += glowBandColor * duskBand * 0.28;
        } else {
          // 地平線以下漸入宇宙星空深淵（讓瀑布流入星空更有張力）
          float tDown = smoothstep(0.0, -0.34, h);
          col = mix(horizonColor * 0.85, abyssColor, tDown);
          float nebula = sin(vDir.x * 5.0 + vDir.z * 3.0 + uTime * 0.05) * 0.5 + 0.5;
          col += vec3(0.14, 0.10, 0.28) * tDown * nebula * 0.45;
          if (tDown > 0.25) {
            float starVal = hash(floor(vDir * 190.0));
            if (starVal > 0.992) {
              float tw = 0.65 + 0.35 * sin(uTime * 2.5 + starVal * 120.0);
              col += vec3(0.92, 0.96, 1.0) * tw * tDown;
            }
          }
        }

        // 黃昏烈日核心＋大範圍金暈
        float sunAmt = max(dot(vDir, sunDir), 0.0);
        col += vec3(1.0, 0.84, 0.46) * pow(sunAmt, 5.5) * 0.45;
        col += vec3(1.0, 0.92, 0.68) * pow(sunAmt, 24.0) * 0.55;
        col += vec3(1.0, 0.99, 0.90) * pow(sunAmt, 180.0) * 1.15;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(skyGeo, skyMat);
  return { mesh, material: skyMat };
}

/**
 * 精緻圓潤「金色阿斯嘉英雄雕像」（正常英雄比例，非積木非 Q 版）
 */
export function createAsgardHeroStatue(scale = 1.0, variant = 0) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const matGold = new THREE.MeshStandardMaterial({
    color: 0xf2c652,
    metalness: 0.86,
    roughness: 0.22
  });
  const matBrightGold = new THREE.MeshStandardMaterial({
    color: 0xffe184,
    metalness: 0.9,
    roughness: 0.16
  });
  const matPedestal = new THREE.MeshStandardMaterial({
    color: 0xd9c6a2,
    metalness: 0.16,
    roughness: 0.42
  });

  // 階梯式圓柱大理石與金邊底座
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.02, 0.42, 22), matPedestal);
  base1.position.y = 0.21;
  base1.castShadow = true;
  base1.receiveShadow = true;
  g.add(base1);

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 1.15, 22), matPedestal);
  base2.position.y = 0.98;
  base2.castShadow = true;
  base2.receiveShadow = true;
  g.add(base2);

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.065, 10, 24), matBrightGold);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 1.56;
  g.add(baseRing);

  const heroY = 1.58;
  // 英雄長袍下身（流暢 Lathe 曲面）
  const robePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.42, 0),
    new THREE.Vector2(0.35, 0.48),
    new THREE.Vector2(0.28, 0.96),
    new THREE.Vector2(0.24, 1.25)
  ];
  const robe = new THREE.Mesh(new THREE.LatheGeometry(robePts, 20), matGold);
  robe.position.y = heroY;
  robe.castShadow = true;
  g.add(robe);

  // 健碩胸甲與肩甲
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.48, 10, 16), matBrightGold);
  torso.scale.set(1.12, 1, 0.78);
  torso.position.y = heroY + 1.56;
  torso.castShadow = true;
  g.add(torso);

  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), matBrightGold);
    pauldron.scale.set(1.15, 0.75, 1.0);
    pauldron.position.set(side * 0.34, heroY + 1.82, 0);
    g.add(pauldron);
  }

  // 圓潤頭雕與阿斯嘉雙翼戰盔
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), matGold);
  head.position.y = heroY + 2.18;
  head.castShadow = true;
  g.add(head);

  const helmCrest = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 18, Math.PI), matBrightGold);
  helmCrest.rotation.y = Math.PI / 2;
  helmCrest.position.set(0, heroY + 2.26, 0);
  g.add(helmCrest);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 10), matBrightGold);
    wing.position.set(side * 0.21, heroY + 2.34, -0.02);
    wing.rotation.z = side * -0.45;
    wing.rotation.x = -0.25;
    g.add(wing);
  }

  // 披風垂墜曲面
  const cape = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.38, 8, 14), matGold);
  cape.scale.set(1.15, 1, 0.24);
  cape.position.set(0, heroY + 1.05, -0.22);
  cape.rotation.x = 0.14;
  g.add(cape);

  // 雙臂與武器（變體 0：舉矛持盾；變體 1：雙手駐劍）
  const rArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.54, 8, 12), matGold);
  const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.54, 8, 12), matGold);

  if (variant % 2 === 0) {
    rArm.position.set(0.38, heroY + 1.66, 0.14);
    rArm.rotation.x = -0.95;
    rArm.rotation.z = -0.15;
    g.add(rArm);

    // 高舉金色長槍
    const spearShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 3.1, 10), matBrightGold);
    spearShaft.position.set(0.46, heroY + 1.72, 0.34);
    g.add(spearShaft);
    const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.42, 12), matBrightGold);
    spearTip.position.set(0.46, heroY + 3.45, 0.34);
    g.add(spearTip);

    lArm.position.set(-0.36, heroY + 1.48, 0.12);
    lArm.rotation.x = -0.35;
    lArm.rotation.z = 0.22;
    g.add(lArm);

    // 阿斯嘉金色圓盾
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.07, 22), matBrightGold);
    shield.rotation.x = Math.PI / 2 - 0.12;
    shield.rotation.z = 0.35;
    shield.position.set(-0.46, heroY + 1.32, 0.28);
    g.add(shield);
  } else {
    rArm.position.set(0.28, heroY + 1.46, 0.22);
    rArm.rotation.x = -0.68;
    rArm.rotation.z = 0.36;
    g.add(rArm);

    lArm.position.set(-0.28, heroY + 1.46, 0.22);
    lArm.rotation.x = -0.68;
    lArm.rotation.z = -0.36;
    g.add(lArm);

    // 雙手扶駐的金色長劍
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.018, 1.55, 10), matBrightGold);
    blade.position.set(0, heroY + 0.85, 0.38);
    g.add(blade);
    const guard = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.38, 6, 10), matBrightGold);
    guard.rotation.z = Math.PI / 2;
    guard.position.set(0, heroY + 1.58, 0.38);
    g.add(guard);
  }

  return g;
}

/**
 * 建立阿斯嘉管風琴式中央巨型金宮（使用 InstancedMesh 渲染 170+ 根高低層疊金柱＋尖頂＋金窗）
 */
export function buildOrganPipePalace({ scale = 1.0, heightScale = 1.0 } = {}) {
  const palace = new THREE.Group();
  palace.scale.set(scale, scale * heightScale, scale);

  const matBrightGold = new THREE.MeshStandardMaterial({
    color: 0xffd76c,
    metalness: 0.86,
    roughness: 0.2
  });
  const matRichGold = new THREE.MeshStandardMaterial({
    color: 0xe8b546,
    metalness: 0.82,
    roughness: 0.26
  });
  const matBronze = new THREE.MeshStandardMaterial({
    color: 0xc28a34,
    metalness: 0.74,
    roughness: 0.34
  });
  const matWindowGlow = new THREE.MeshStandardMaterial({
    color: 0xfff0b2,
    emissive: 0xffc64b,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.25
  });

  // 巨型宮殿基座階台
  const baseTier1 = new THREE.Mesh(new THREE.CylinderGeometry(34, 39, 9, 44), matBronze);
  baseTier1.scale.set(1.22, 1, 0.78);
  baseTier1.position.y = 4.5;
  palace.add(baseTier1);

  const baseTier2 = new THREE.Mesh(new THREE.CylinderGeometry(26, 30, 12, 40), matRichGold);
  baseTier2.scale.set(1.2, 1, 0.75);
  baseTier2.position.y = 14;
  palace.add(baseTier2);

  // 管風琴式金柱群座標生成：對稱階梯狀聳入雲霄（最高 ~88m）
  const pipes = [];
  const rand = makeSeededRandom(4242);

  // 中央最高主尖塔核心（緊密環抱 12 根超長金管）
  pipes.push({ x: 0, z: 0, r: 3.1, h: 86, tone: 1.0 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    pipes.push({
      x: Math.cos(a) * 3.8,
      z: Math.sin(a) * 2.9,
      r: 1.45,
      h: 72 + (i % 2) * 5,
      tone: 0.96
    });
  }

  // 對稱展開的管風琴階梯翼（左右 14 排，前後多層，形成如電影劇照般的密集金管山峰！）
  for (let side of [-1, 1]) {
    for (let col = 1; col <= 15; col++) {
      const x = side * (3.2 + col * 2.15);
      const decay = Math.exp(-col * 0.145);
      const baseH = 16 + 64 * decay;
      const rows = col <= 5 ? 4 : col <= 10 ? 3 : 2;
      for (let row = 0; row < rows; row++) {
        const zOff = (row - (rows - 1) * 0.5) * 4.4 + (col % 2) * 0.9;
        const rowDecay = 1 - Math.abs(zOff) * 0.032;
        const h = Math.max(12, baseH * rowDecay * (0.9 + rand() * 0.18));
        const r = Math.max(0.75, (1.65 - col * 0.055) * (0.85 + rand() * 0.25));
        pipes.push({ x, z: zOff, r, h, tone: 0.8 + rand() * 0.24 });
      }
    }
  }

  // 前緣與後緣輔助金柱簇
  for (let i = -9; i <= 9; i++) {
    const x = i * 2.35;
    const falloff = Math.exp(-Math.abs(i) * 0.18);
    pipes.push({
      x,
      z: 10.5 - Math.abs(i) * 0.4,
      r: 1.05 + falloff * 0.55,
      h: 16 + falloff * 38,
      tone: 0.92
    });
    pipes.push({
      x,
      z: -10.5 + Math.abs(i) * 0.35,
      r: 1.1 + falloff * 0.5,
      h: 18 + falloff * 44,
      tone: 0.84
    });
  }

  const count = pipes.length;
  const shaftGeo = new THREE.CylinderGeometry(0.78, 1.0, 1.0, 16);
  const tipGeo = new THREE.ConeGeometry(0.78, 1.0, 16);
  const ringGeo = new THREE.TorusGeometry(0.95, 0.12, 8, 18);
  ringGeo.rotateX(Math.PI / 2);
  const winGeo = new THREE.CapsuleGeometry(0.18, 0.55, 4, 8);

  const shaftInst = new THREE.InstancedMesh(shaftGeo, matRichGold, count);
  const tipInst = new THREE.InstancedMesh(tipGeo, matBrightGold, count);
  const ringInst = new THREE.InstancedMesh(ringGeo, matBrightGold, count * 2);
  const winInst = new THREE.InstancedMesh(winGeo, matWindowGlow, count);

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  pipes.forEach((p, idx) => {
    // 金柱本體
    dummy.position.set(p.x, p.h * 0.5 + 4, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(p.r, p.h, p.r);
    dummy.updateMatrix();
    shaftInst.setMatrixAt(idx, dummy.matrix);

    cTmp.setHSL(0.112 + (p.tone - 0.9) * 0.02, 0.78, 0.5 + (p.tone - 0.85) * 0.16);
    shaftInst.setColorAt(idx, cTmp);

    // 細長圓錐尖頂
    const tipH = p.h * 0.24 + 2.8;
    dummy.position.set(p.x, p.h + 4 + tipH * 0.5, p.z);
    dummy.scale.set(p.r, tipH, p.r);
    dummy.updateMatrix();
    tipInst.setMatrixAt(idx, dummy.matrix);

    // 柱身兩道金色裝飾環
    for (let k = 0; k < 2; k++) {
      const f = k === 0 ? 0.52 : 0.84;
      dummy.position.set(p.x, 4 + p.h * f, p.z);
      dummy.scale.set(p.r * (1 - f * 0.18), p.r * 0.9, p.r * (1 - f * 0.18));
      dummy.updateMatrix();
      ringInst.setMatrixAt(idx * 2 + k, dummy.matrix);
    }

    // 面向南側的發光豎窗
    dummy.position.set(p.x, 4 + p.h * 0.62, p.z + p.r * 0.85);
    dummy.scale.set(p.r * 0.85, p.h * 0.26, p.r * 0.5);
    dummy.updateMatrix();
    winInst.setMatrixAt(idx, dummy.matrix);
  });

  shaftInst.instanceMatrix.needsUpdate = true;
  if (shaftInst.instanceColor) shaftInst.instanceColor.needsUpdate = true;
  tipInst.instanceMatrix.needsUpdate = true;
  ringInst.instanceMatrix.needsUpdate = true;
  winInst.instanceMatrix.needsUpdate = true;

  palace.add(shaftInst, tipInst, ringInst, winInst);

  // 宮殿正面發光拱門與宏偉日輪光環
  const grandArch = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.85, 16, 40, Math.PI), matBrightGold);
  grandArch.position.set(0, 9.5, 14.5);
  palace.add(grandArch);

  const archGlow = new THREE.Mesh(new THREE.CircleGeometry(6.6, 32, 0, Math.PI), matWindowGlow);
  archGlow.position.set(0, 9.5, 14.2);
  palace.add(archGlow);

  return palace;
}

/**
 * 彩虹橋（彩虹光譜流動 Shader＋兩側發光晶軌）與橋頭雙尖碑塔（refs/asgard-bifrost.jpg）
 */
export function buildRainbowBridgeAndObelisks({
  bridgeLength = 148,
  bridgeWidth = 9.4,
  obeliskZ = 22,
  withObelisks = true
} = {}) {
  const group = new THREE.Group();

  const rainbowMat = new THREE.ShaderMaterial({
    transparent: true,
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

      vec3 spectrum(float t) {
        vec3 a = vec3(0.56, 0.54, 0.58);
        vec3 b = vec3(0.44, 0.44, 0.42);
        vec3 c = vec3(1.0, 1.0, 1.0);
        vec3 d = vec3(0.00, 0.33, 0.67);
        return a + b * cos(6.28318 * (c * t + d));
      }

      void main() {
        float x = vUv.x;
        float y = vUv.y;
        float ripple = sin(y * 28.0 - uTime * 2.2) * 0.045;
        vec3 prism = spectrum(x * 1.18 + ripple + uTime * 0.05);
        float glint = 0.82 + 0.18 * sin(y * 62.0 - uTime * 4.2 + x * 12.0);
        float centerShimmer = exp(-abs(x - 0.5) * 6.0) * 0.25;
        float edgeMask = smoothstep(0.0, 0.08, x) * smoothstep(1.0, 0.92, x);
        vec3 col = mix(vec3(1.0, 0.88, 0.52), prism * glint + vec3(0.95, 0.92, 0.82) * centerShimmer, edgeMask);
        gl_FragColor = vec4(col, 0.94);
      }
    `
  });

  const deckGeo = new THREE.PlaneGeometry(bridgeWidth, bridgeLength, 12, 48);
  deckGeo.rotateX(-Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, rainbowMat);
  deck.position.set(0, 0.05, bridgeLength * 0.5);
  group.add(deck);

  const matGold = new THREE.MeshStandardMaterial({ color: 0xedb847, metalness: 0.82, roughness: 0.24 });
  const matBrightGold = new THREE.MeshStandardMaterial({ color: 0xffdf7a, metalness: 0.88, roughness: 0.18 });
  const matBronze = new THREE.MeshStandardMaterial({ color: 0x9b7132, metalness: 0.72, roughness: 0.36 });
  const matRailGlow = new THREE.MeshStandardMaterial({
    color: 0xd6f7ff,
    emissive: 0x5ce0ff,
    emissiveIntensity: 0.95,
    roughness: 0.16
  });

  // 橋面兩側金色與光譜導軌
  for (const sx of [-bridgeWidth * 0.52, bridgeWidth * 0.52]) {
    const rail = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, bridgeLength, 8, 14), matGold);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx, 0.25, bridgeLength * 0.5);
    group.add(rail);

    const glowStrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, bridgeLength, 6, 10), matRailGlow);
    glowStrip.rotation.x = Math.PI / 2;
    glowStrip.position.set(sx, 0.5, bridgeLength * 0.5);
    group.add(glowStrip);
  }

  // 橋頭雙尖碑塔（refs/asgard-bifrost.jpg 標誌性一對細長金銅銳角巨塔＋環港基座）
  if (withObelisks) {
    const createObelisk = (side) => {
      const ob = new THREE.Group();
      ob.position.set(side * (bridgeWidth * 0.5 + 8.8), -3.5, obeliskZ);

      // 層疊海港基座
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.8, 5.5, 24), matBronze);
      plinth.position.y = 2.75;
      ob.add(plinth);

      // 斜削翼扶壁（如劇照中向內外收束的華麗階梯金基）
      const wing1 = new THREE.Mesh(new THREE.ConeGeometry(4.6, 15, 8), matBronze);
      wing1.scale.set(1.25, 1, 0.65);
      wing1.position.set(side * 1.4, 10.5, 0);
      ob.add(wing1);

      // 高聳細長金銅尖碑塔身（總高 ~46m）
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, 44, 12), matGold);
      spire.scale.set(0.95, 1, 0.68);
      spire.position.y = 24.5;
      ob.add(spire);

      // 亮金縱脊飾條與發光紋帶
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.9, 45.5, 10), matBrightGold);
      crest.position.set(-side * 0.5, 25.0, 0.85);
      ob.add(crest);

      for (const ry of [12, 20, 29]) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(2.4 - ry * 0.055, 0.14, 8, 20), matBrightGold);
        band.rotation.x = Math.PI / 2;
        band.position.y = ry;
        ob.add(band);
      }

      return ob;
    };

    group.add(createObelisk(-1), createObelisk(1));

    // 橋頭環形海港弧形石堤（包圍兩側水面，呼應劇照構圖）
    const harborRing = new THREE.Mesh(
      new THREE.TorusGeometry(bridgeWidth * 0.5 + 9.2, 1.8, 12, 48, Math.PI * 1.65),
      matBronze
    );
    harborRing.rotation.x = Math.PI / 2;
    harborRing.rotation.z = Math.PI * 0.68;
    harborRing.position.set(0, -3.2, obeliskZ);
    group.add(harborRing);
  }

  return { group, rainbowMat };
}

/**
 * 密集金銅色阿斯嘉城市建築與尖塔群（使用 InstancedMesh 顧效能：360+ 棟建築僅 6 次 Draw Call）
 */
export function buildDenseAsgardCity({
  clearZones = [],
  seed = 9001,
  innerRadius = 38,
  outerRadius = 158,
  count = 360,
  baseY = -5.5
} = {}) {
  const group = new THREE.Group();
  const rand = makeSeededRandom(seed);

  const matBronzeCity = new THREE.MeshStandardMaterial({
    color: 0xdfb152,
    metalness: 0.72,
    roughness: 0.34
  });
  const matBrightGold = new THREE.MeshStandardMaterial({
    color: 0xffd76e,
    metalness: 0.84,
    roughness: 0.22
  });
  const matWarmStone = new THREE.MeshStandardMaterial({
    color: 0xd6b472,
    metalness: 0.38,
    roughness: 0.48
  });
  const matWinGlow = new THREE.MeshStandardMaterial({
    color: 0xffeaa2,
    emissive: 0xffbf48,
    emissiveIntensity: 1.05,
    roughness: 0.25
  });

  const placements = [];
  let attempts = 0;
  while (placements.length < count && attempts < count * 8) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    // 更集中在宮殿周圍與左右岸線
    const r = innerRadius + Math.pow(rand(), 0.85) * (outerRadius - innerRadius);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;

    // 避開指定清空區域（花園、彩虹橋通道、兩側水面水道等）
    let blocked = false;
    for (const cz of clearZones) {
      if (cz.type === 'box') {
        if (x >= cz.minX && x <= cz.maxX && z >= cz.minZ && z <= cz.maxZ) {
          blocked = true;
          break;
        }
      } else if (cz.type === 'circle') {
        const dx = x - cz.x;
        const dz = z - cz.z;
        if (dx * dx + dz * dz < cz.r * cz.r) {
          blocked = true;
          break;
        }
      }
    }
    if (blocked) continue;

    // 靠近宮殿與核心區越高大密集，外緣漸矮形成自然城市天際線
    const distNorm = Math.max(0, 1 - (r - innerRadius) / (outerRadius - innerRadius));
    const isTallSpire = rand() < 0.34 + distNorm * 0.25;
    const h = isTallSpire
      ? 14 + rand() * 24 + distNorm * 16
      : 6 + rand() * 11 + distNorm * 7;
    const rad = isTallSpire ? 1.3 + rand() * 1.9 : 2.0 + rand() * 2.8;
    const hillLift = Math.max(0, Math.sin(x * 0.032) * Math.cos(z * 0.028) * 4.5 + distNorm * 3.0);

    placements.push({
      x,
      z,
      y: baseY + hillLift,
      r: rad,
      h,
      kind: isTallSpire ? 0 : rand() < 0.55 ? 1 : 2,
      rotY: rand() * Math.PI * 2,
      hueShift: (rand() - 0.5) * 0.035,
      lightShift: (rand() - 0.5) * 0.14
    });
  }

  const spireList = placements.filter((p) => p.kind === 0);
  const villaList = placements.filter((p) => p.kind === 1);
  const terraceList = placements.filter((p) => p.kind === 2);

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  // 批次 1：高聳金銅色尖塔群（圓潤塔身＋尖頂＋暖金窗）
  if (spireList.length > 0) {
    const bodyGeo = new THREE.CylinderGeometry(0.62, 1.0, 1.0, 12);
    const tipGeo = new THREE.ConeGeometry(0.66, 1.0, 12);
    const winGeo = new THREE.CylinderGeometry(0.86, 0.92, 0.22, 12);

    const bodyInst = new THREE.InstancedMesh(bodyGeo, matBronzeCity, spireList.length);
    const tipInst = new THREE.InstancedMesh(tipGeo, matBrightGold, spireList.length);
    const winInst = new THREE.InstancedMesh(winGeo, matWinGlow, spireList.length);

    spireList.forEach((p, i) => {
      dummy.position.set(p.x, p.y + p.h * 0.5, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.set(p.r, p.h, p.r);
      dummy.updateMatrix();
      bodyInst.setMatrixAt(i, dummy.matrix);

      cTmp.setHSL(0.105 + p.hueShift, 0.68, 0.47 + p.lightShift);
      bodyInst.setColorAt(i, cTmp);

      const tipH = p.h * 0.36 + 2.5;
      dummy.position.set(p.x, p.y + p.h + tipH * 0.5, p.z);
      dummy.scale.set(p.r, tipH, p.r);
      dummy.updateMatrix();
      tipInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + p.h * 0.72, p.z);
      dummy.scale.set(p.r, p.h * 0.18, p.r);
      dummy.updateMatrix();
      winInst.setMatrixAt(i, dummy.matrix);
    });

    bodyInst.instanceMatrix.needsUpdate = true;
    if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
    tipInst.instanceMatrix.needsUpdate = true;
    winInst.instanceMatrix.needsUpdate = true;
    group.add(bodyInst, tipInst, winInst);
  }

  // 批次 2：圓頂金殿別墅（優雅半球金頂＋大理石金柱體）
  if (villaList.length > 0) {
    const baseGeo = new THREE.CylinderGeometry(0.95, 1.08, 1.0, 14);
    const domeGeo = new THREE.SphereGeometry(0.98, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);

    const baseInst = new THREE.InstancedMesh(baseGeo, matWarmStone, villaList.length);
    const domeInst = new THREE.InstancedMesh(domeGeo, matBrightGold, villaList.length);

    villaList.forEach((p, i) => {
      dummy.position.set(p.x, p.y + p.h * 0.5, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.set(p.r, p.h, p.r * 0.9);
      dummy.updateMatrix();
      baseInst.setMatrixAt(i, dummy.matrix);

      cTmp.setHSL(0.108 + p.hueShift, 0.52, 0.52 + p.lightShift);
      baseInst.setColorAt(i, cTmp);

      dummy.position.set(p.x, p.y + p.h, p.z);
      dummy.scale.set(p.r * 0.96, p.r * 0.78, p.r * 0.88);
      dummy.updateMatrix();
      domeInst.setMatrixAt(i, dummy.matrix);
    });

    baseInst.instanceMatrix.needsUpdate = true;
    if (baseInst.instanceColor) baseInst.instanceColor.needsUpdate = true;
    domeInst.instanceMatrix.needsUpdate = true;
    group.add(baseInst, domeInst);
  }

  // 批次 3：層疊圓潤階梯殿閣
  if (terraceList.length > 0) {
    const lowGeo = new THREE.CylinderGeometry(1.0, 1.15, 1.0, 10);
    const capGeo = new THREE.CylinderGeometry(0.65, 0.85, 0.65, 10);

    const lowInst = new THREE.InstancedMesh(lowGeo, matBronzeCity, terraceList.length);
    const capInst = new THREE.InstancedMesh(capGeo, matBrightGold, terraceList.length);

    terraceList.forEach((p, i) => {
      dummy.position.set(p.x, p.y + p.h * 0.45, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.set(p.r * 1.15, p.h * 0.9, p.r * 0.95);
      dummy.updateMatrix();
      lowInst.setMatrixAt(i, dummy.matrix);

      cTmp.setHSL(0.1 + p.hueShift, 0.62, 0.44 + p.lightShift);
      lowInst.setColorAt(i, cTmp);

      dummy.position.set(p.x, p.y + p.h * 1.08, p.z);
      dummy.scale.set(p.r * 0.92, p.h * 0.52, p.r * 0.78);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);
    });

    lowInst.instanceMatrix.needsUpdate = true;
    if (lowInst.instanceColor) lowInst.instanceColor.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    group.add(lowInst, capInst);
  }

  // 城市基座綠意山丘與金銅護岸（平滑環狀地貌）
  const landMat = new THREE.MeshStandardMaterial({ color: 0x3b6c40, roughness: 0.82, metalness: 0.04 });
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x8a6d42, roughness: 0.68, metalness: 0.22 });

  const landDisks = [
    [-68, -28, 48, 8],
    [68, -28, 48, 8],
    [0, -78, 62, 11],
    [-82, 34, 44, 7],
    [82, 34, 44, 7]
  ];
  for (const [lx, lz, lr, lh] of landDisks) {
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(lr, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      landMat
    );
    mound.scale.set(1.1, lh / lr, 1.0);
    mound.position.set(lx, baseY - 2.2, lz);
    group.add(mound);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(lr * 0.98, lr * 0.82, 10, 24), cliffMat);
    skirt.position.set(lx, baseY - 7.0, lz);
    group.add(skirt);
  }

  return group;
}

/**
 * 兩側閃耀水面 ＋ 阿斯嘉邊緣巨型瀑布直瀉流入星空 ＋ 遠山雪峰 ＋ 金色雲海
 */
export function buildAsgardWaterWaterfallMountains({
  waterY = -5.2,
  seaRadius = 175,
  mountainCenterZ = -18,
  mountainRadius = 195
} = {}) {
  const group = new THREE.Group();

  // 1. 兩側波光粼粼的阿斯嘉金碧水面（ShaderMaterial）
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      deepColor: { value: new THREE.Color(0x164a5c) },
      shallowColor: { value: new THREE.Color(0x3a8d96) },
      goldReflect: { value: new THREE.Color(0xffd778) }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 deepColor;
      uniform vec3 shallowColor;
      uniform vec3 goldReflect;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        float dist = length(vWorldPos.xz);
        float w1 = sin(vWorldPos.x * 0.16 + uTime * 1.4 + sin(vWorldPos.z * 0.09) * 2.0);
        float w2 = cos(vWorldPos.z * 0.19 - uTime * 1.15 + vWorldPos.x * 0.07);
        float wave = (w1 + w2) * 0.25 + 0.5;
        vec3 col = mix(deepColor, shallowColor, wave * 0.65);

        // 黃昏金色陽光水波反光
        float sunGlint = pow(max(0.0, wave), 4.0) * 0.55;
        col = mix(col, goldReflect, sunGlint);

        // 邊緣瀑布溢流白沫帶
        float edgeFoam = smoothstep(148.0, 175.0, dist);
        col = mix(col, vec3(0.95, 0.96, 1.0), edgeFoam * (0.55 + 0.25 * sin(dist * 0.9 - uTime * 4.0)));

        gl_FragColor = vec4(col, 0.92);
      }
    `
  });

  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(seaRadius, 64), waterMat);
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.y = waterY;
  group.add(waterDisc);

  // 2. 阿斯嘉邊緣「瀑布流入星空」巨型水幕（沿外圍圓弧傾瀉而下，帶動態水流與星海光霧）
  const waterfallMat = new THREE.ShaderMaterial({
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
        // vUv.y = 1（頂部水面溢口）-> 0（墜入星空深淵消散）
        float flow1 = sin(vUv.x * 95.0 + sin(vUv.y * 12.0 + uTime * 3.4)) * 0.5 + 0.5;
        float flow2 = sin(vUv.x * 165.0 - uTime * 1.2) * 0.5 + 0.5;
        float streak = sin(vUv.y * 22.0 + uTime * 5.2 + vUv.x * 35.0) * 0.5 + 0.5;
        float foam = (flow1 * 0.55 + flow2 * 0.45) * (0.6 + streak * 0.4);

        vec3 topCol = vec3(0.96, 0.94, 0.88);
        vec3 midCol = vec3(0.55, 0.88, 1.0);
        vec3 deepCol = vec3(0.45, 0.62, 1.0);
        vec3 col = mix(deepCol, midCol, smoothstep(0.0, 0.65, vUv.y));
        col = mix(col, topCol, smoothstep(0.65, 1.0, vUv.y) * 0.75 + foam * 0.35);

        float alpha = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.94, vUv.y) * (0.42 + foam * 0.48);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const fallHeight = 76;
  const waterfallCurtain = new THREE.Mesh(
    new THREE.CylinderGeometry(seaRadius, seaRadius * 1.06, fallHeight, 72, 1, true),
    waterfallMat
  );
  waterfallCurtain.position.y = waterY - fallHeight * 0.5;
  group.add(waterfallCurtain);

  // 瀑布頂緣水霧發光環
  const mistRing = new THREE.Mesh(
    new THREE.TorusGeometry(seaRadius - 0.8, 3.2, 10, 72),
    new THREE.MeshBasicMaterial({
      color: 0xeaf6ff,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    })
  );
  mistRing.rotation.x = Math.PI / 2;
  mistRing.position.y = waterY + 0.4;
  group.add(mistRing);

  // 瀑布下方宇宙深淵閃爍星海（讓從欄杆／陽台往下看時清晰見到瀑布奔湧入星空！）
  const abyssStarCount = 700;
  const abyssPos = new Float32Array(abyssStarCount * 3);
  const abyssCol = new Float32Array(abyssStarCount * 3);
  const sRand = makeSeededRandom(7788);
  const starPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xa8e2ff),
    new THREE.Color(0xffe59c),
    new THREE.Color(0xd2b8ff)
  ];
  for (let i = 0; i < abyssStarCount; i++) {
    const a = sRand() * Math.PI * 2;
    const rr = 140 + sRand() * 145;
    abyssPos[i * 3] = Math.cos(a) * rr;
    abyssPos[i * 3 + 1] = waterY - 12 - sRand() * 95;
    abyssPos[i * 3 + 2] = Math.sin(a) * rr;
    const c = starPalette[i % starPalette.length];
    abyssCol[i * 3] = c.r;
    abyssCol[i * 3 + 1] = c.g;
    abyssCol[i * 3 + 2] = c.b;
  }
  const abyssStarGeo = new THREE.BufferGeometry();
  abyssStarGeo.setAttribute('position', new THREE.BufferAttribute(abyssPos, 3));
  abyssStarGeo.setAttribute('color', new THREE.BufferAttribute(abyssCol, 3));
  const abyssStars = new THREE.Points(
    abyssStarGeo,
    new THREE.PointsMaterial({ size: 1.5, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false })
  );
  group.add(abyssStars);

  // 3. 遠山雪峰（北側與東西兩翼連綿雪峰，帶平滑頂點著色雪頂與暖金夕照山體）
  const mountainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.06
  });

  const makeSnowPeakGeo = (radius, height, radialSegs = 14, heightSegs = 6, seedVal = 1) => {
    const geo = new THREE.ConeGeometry(radius, height, radialSegs, heightSegs);
    const posAttr = geo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const rGen = makeSeededRandom(seedVal);
    const rockDark = new THREE.Color(0x4b5563);
    const rockGold = new THREE.Color(0x8c7758);
    const snowCol = new THREE.Color(0xf6f8fc);
    const tmp = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      let vx = posAttr.getX(i);
      let vy = posAttr.getY(i);
      let vz = posAttr.getZ(i);
      const hNorm = (vy + height * 0.5) / height; // 0 bottom -> 1 peak
      // 溫和自然的山脊起伏（平滑不鋸齒）
      const ang = Math.atan2(vz, vx);
      const ridge = 1 + Math.sin(ang * 3 + seedVal) * 0.14 + Math.cos(ang * 5 - seedVal * 0.5) * 0.08;
      if (hNorm < 0.96) {
        vx *= ridge;
        vz *= ridge;
        posAttr.setXYZ(i, vx, vy, vz);
      }

      const snowLine = 0.58 + Math.sin(ang * 4 + seedVal) * 0.07;
      if (hNorm > snowLine) {
        const sMix = Math.min(1, (hNorm - snowLine) / 0.18);
        tmp.copy(rockGold).lerp(snowCol, sMix);
      } else {
        const rMix = Math.min(1, hNorm / snowLine);
        tmp.copy(rockDark).lerp(rockGold, rMix * 0.72 + rGen() * 0.06);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  };

  // 圍繞阿斯嘉北方與側翼的壯麗雪峰群（南側留給瀑布與星空地平線）
  const mRand = makeSeededRandom(5151);
  const peakCount = 24;
  for (let i = 0; i < peakCount; i++) {
    // 涵蓋東北 → 正北 → 西北 → 東西翼（-1.15π 到 +0.15π）
    const frac = i / (peakCount - 1);
    const ang = -Math.PI * 1.12 + frac * Math.PI * 1.24;
    const dist = mountainRadius * (0.88 + mRand() * 0.22);
    const px = Math.cos(ang) * dist;
    const pz = mountainCenterZ + Math.sin(ang) * dist;
    const ph = 52 + mRand() * 54 + (Math.abs(frac - 0.5) < 0.28 ? 16 : 0);
    const pr = 26 + mRand() * 22;
    const peak = new THREE.Mesh(makeSnowPeakGeo(pr, ph, 14, 6, 100 + i * 37), mountainMat);
    peak.position.set(px, waterY + ph * 0.44 - 4, pz);
    peak.rotation.y = mRand() * Math.PI * 2;
    group.add(peak);
  }

  // 4. 黃昏金色柔雲層（InstancedMesh 圓潤雲朵）
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0xd6963c,
    emissiveIntensity: 0.22,
    roughness: 0.92,
    transparent: true,
    opacity: 0.76
  });
  const cloudGeo = new THREE.SphereGeometry(1, 14, 10);
  const cloudPuffs = 96;
  const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudPuffs);
  const cRand = makeSeededRandom(6262);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2 + cRand() * 0.2;
    const rr = 125 + cRand() * 115;
    const cx = Math.cos(ang) * rr;
    const cy = 62 + cRand() * 44;
    const cz = Math.sin(ang) * rr;
    for (let k = 0; k < 4; k++) {
      const idx = i * 4 + k;
      dummy.position.set(cx + (k - 1.5) * 9, cy + (k % 2) * 3.5, cz + (cRand() - 0.5) * 8);
      dummy.scale.set(14 + cRand() * 9, 4.5 + cRand() * 3.5, 9 + cRand() * 6);
      dummy.updateMatrix();
      cloudInst.setMatrixAt(idx, dummy.matrix);
    }
  }
  cloudInst.instanceMatrix.needsUpdate = true;
  group.add(cloudInst);

  const update = (dt, elapsed) => {
    waterMat.uniforms.uTime.value = elapsed;
    waterfallMat.uniforms.uTime.value = elapsed;
    abyssStars.rotation.y = elapsed * 0.005;
    cloudInst.rotation.y = elapsed * 0.003;
  };

  return { group, waterMat, waterfallMat, update };
}

/**
 * 一站式完整阿斯嘉黃金全景組裝（供第一章王宮花園 & 第二章王宮大廳直接掛載）
 */
export function buildAsgardGrandPanorama(
  scene,
  {
    palacePos = new THREE.Vector3(0, -1.5, -62),
    palaceScale = 1.0,
    bridgeStartZ = 25.5,
    bridgeLength = 148,
    bridgeWidth = 9.4,
    obeliskZ = 28,
    cityClearZones = [],
    waterY = -5.2,
    skyRadius = 350,
    withSky = true
  } = {}
) {
  const root = new THREE.Group();
  scene.add(root);

  let duskSky = null;
  if (withSky) {
    duskSky = createAsgardDuskSky(skyRadius, { cosmosBelow: true });
    root.add(duskSky.mesh);
  }

  // 1. 中央巨型管風琴式黃金宮殿群
  const organPalace = buildOrganPipePalace({ scale: palaceScale });
  organPalace.position.copy(palacePos);
  root.add(organPalace);

  // 2. 周圍密集金銅色阿斯嘉城市與尖塔群
  const defaultClears = [
    { type: 'circle', x: 0, z: 0, r: 36 }, // 中央花園／大廳活動區
    { type: 'circle', x: palacePos.x, z: palacePos.z, r: 39 * palaceScale }, // 主宮殿佔地
    { type: 'box', minX: -22, maxX: 22, minZ: bridgeStartZ - 8, maxZ: bridgeStartZ + bridgeLength + 10 }, // 彩虹橋與海港水面走廊
    ...cityClearZones
  ];
  const city = buildDenseAsgardCity({
    clearZones: defaultClears,
    innerRadius: 37,
    outerRadius: 158,
    count: 370,
    baseY: waterY + 0.4
  });
  root.add(city);

  // 3. 筆直通往宮殿的彩虹橋＋橋頭雙尖碑塔
  const bifrost = buildRainbowBridgeAndObelisks({
    bridgeLength,
    bridgeWidth,
    obeliskZ,
    withObelisks: true
  });
  bifrost.group.position.set(0, -0.35, bridgeStartZ);
  root.add(bifrost.group);

  // 4. 兩側水面＋阿斯嘉外緣瀑布流入星空＋遠山雪峰＋金色雲海
  const landscape = buildAsgardWaterWaterfallMountains({
    waterY,
    seaRadius: 176,
    mountainCenterZ: -20,
    mountainRadius: 205
  });
  root.add(landscape.group);

  const update = (dt, elapsed) => {
    if (duskSky) duskSky.material.uniforms.uTime.value = elapsed;
    bifrost.rainbowMat.uniforms.uTime.value = elapsed;
    landscape.update(dt, elapsed);
  };

  return {
    root,
    organPalace,
    city,
    bifrost,
    landscape,
    update
  };
}
