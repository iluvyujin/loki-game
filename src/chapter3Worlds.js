import * as THREE from 'three';
import {
  createChitauriChariotMesh,
  createLeviathanMesh
} from './chapter3Characters.js';

/**
 * 輔助：建立現代圓潤可念力掀翻道具（實驗室箱、咖啡桌、路障、計程車等）
 */
function createModernFlippableProp(type, x, z, parentGroup, flippableProps) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  if (type === 'labCrate') {
    const matBody = new THREE.MeshStandardMaterial({ color: 0x3b4a5e, metalness: 0.62, roughness: 0.3 });
    const matGlow = new THREE.MeshStandardMaterial({
      color: 0x52d6ff,
      emissive: 0x1ea8ff,
      emissiveIntensity: 0.9,
      roughness: 0.2
    });
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.92, 20), matBody);
    pod.position.y = 0.46;
    pod.castShadow = true;
    g.add(pod);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 10, 24), matGlow);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.65;
    g.add(band);
  } else if (type === 'cafeTable') {
    const matMetal = new THREE.MeshStandardMaterial({ color: 0x2c3038, metalness: 0.65, roughness: 0.3 });
    const matTop = new THREE.MeshStandardMaterial({ color: 0xf2ebe0, roughness: 0.34, metalness: 0.08 });
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.28, 0.82, 16), matMetal);
    leg.position.y = 0.41;
    leg.castShadow = true;
    g.add(leg);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.6, 0.08, 24), matTop);
    top.position.y = 0.84;
    top.castShadow = true;
    g.add(top);
  } else if (type === 'barricade') {
    const matOrange = new THREE.MeshStandardMaterial({ color: 0xe66824, roughness: 0.44, metalness: 0.14 });
    const matStripe = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.36 });
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.35, 8, 14), matOrange);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 0.72;
    bar.castShadow = true;
    g.add(bar);
    const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.168, 0.48, 8, 12), matStripe);
    stripe.rotation.z = Math.PI / 2;
    stripe.position.y = 0.72;
    g.add(stripe);
    for (const sx of [-0.55, 0.55]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.72, 12), matOrange);
      leg.position.set(sx, 0.36, 0);
      g.add(leg);
    }
  } else if (type === 'hydrant') {
    const matRed = new THREE.MeshStandardMaterial({ color: 0xc92a2a, metalness: 0.42, roughness: 0.34 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.72, 18), matRed);
    body.position.y = 0.36;
    body.castShadow = true;
    g.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), matRed);
    dome.position.y = 0.72;
    g.add(dome);
  } else if (type === 'taxiProp') {
    const car = createSleekCarMesh(0xf2be2c, 0.72);
    g.add(car);
  }

  parentGroup.add(g);
  flippableProps.push({
    group: g,
    homePos: new THREE.Vector3(x, 0, z),
    vel: new THREE.Vector3(),
    angVel: new THREE.Vector3(),
    activePhysics: false,
    radius: 0.55
  });
}

function updateFlippableProps(props, dt) {
  for (const p of props) {
    if (!p.activePhysics) continue;
    p.vel.y -= 18.5 * dt;
    p.group.position.addScaledVector(p.vel, dt);
    p.group.rotation.x += p.angVel.x * dt;
    p.group.rotation.y += p.angVel.y * dt;
    p.group.rotation.z += p.angVel.z * dt;

    if (p.group.position.y < 0.28) {
      p.group.position.y = 0.28;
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
 * 輔助：建立圓潤流線現代轎車／紐約計程車模型（絕不積木方塊）
 */
export function createSleekCarMesh(bodyColor = 0xf4c22e, scale = 1.0) {
  const car = new THREE.Group();
  car.scale.setScalar(scale);

  const matPaint = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.62, roughness: 0.24 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x26384a, metalness: 0.85, roughness: 0.14 });
  const matTire = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.72 });
  const matHead = new THREE.MeshStandardMaterial({
    color: 0xfff4c2,
    emissive: 0xffe494,
    emissiveIntensity: 0.9
  });
  const matTail = new THREE.MeshStandardMaterial({
    color: 0xff3b3b,
    emissive: 0xd92020,
    emissiveIntensity: 0.85
  });

  // 圓滑車身下體
  const chassis = new THREE.Mesh(new THREE.CapsuleGeometry(0.68, 2.35, 10, 18), matPaint);
  chassis.rotation.x = Math.PI / 2;
  chassis.scale.set(1.22, 1.0, 0.52);
  chassis.position.y = 0.56;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  car.add(chassis);

  // 流線車頂與玻璃艙
  const cabin = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 1.05, 10, 18), matGlass);
  cabin.rotation.x = Math.PI / 2;
  cabin.scale.set(1.16, 1.0, 0.58);
  cabin.position.set(0, 0.95, -0.08);
  cabin.castShadow = true;
  car.add(cabin);

  // 四顆圓潤車輪
  for (const wx of [-0.76, 0.76]) {
    for (const wz of [-0.95, 0.95]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 18), matTire);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.32, wz);
      wheel.castShadow = true;
      car.add(wheel);
    }
  }

  // 頭燈與尾燈
  for (const lx of [-0.48, 0.48]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), matHead);
    hl.position.set(lx, 0.58, 1.78);
    car.add(hl);
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), matTail);
    tl.position.set(lx, 0.58, -1.78);
    car.add(tl);
  }

  return car;
}

/**
 * 輔助：生成現代高樓平滑玻璃帷幕 CanvasTexture（自然日光反射質感）
 */
function createGlassBuildingTexture(baseHex = '#52708f', windowHex = '#a8d4f2') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(1, '#314459');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // 水平柔光玻璃帷幕帶
  for (let y = 12; y < 500; y += 22) {
    ctx.fillStyle = 'rgba(20, 32, 48, 0.35)';
    ctx.fillRect(0, y - 3, 256, 4);
    for (let x = 10; x < 246; x += 28) {
      const bright = 0.45 + ((x * 13 + y * 7) % 10) * 0.045;
      ctx.fillStyle = windowHex;
      ctx.globalAlpha = bright;
      ctx.beginPath();
      ctx.roundRect(x, y, 20, 14, 3);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * 輔助：打造發光「宇宙魔方（Tesseract）」物件（流光藍晶核心＋光環）
 */
export function createTesseractMesh(scale = 1.0) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const outerMat = new THREE.MeshStandardMaterial({
    color: 0x7aeaff,
    emissive: 0x1eb4ff,
    emissiveIntensity: 1.5,
    transparent: true,
    opacity: 0.78,
    roughness: 0.1,
    metalness: 0.25
  });
  // 平滑晶體外殼（柔和倒角光感）
  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), outerMat);
  g.add(cube);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 18, 16),
    new THREE.MeshBasicMaterial({ color: 0xe8fbff })
  );
  g.add(core);

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 20, 16),
    new THREE.MeshBasicMaterial({
      color: 0x42cfff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    })
  );
  g.add(glow);

  g.userData.cube = cube;
  g.userData.glow = glow;
  return g;
}

/**
 * 輔助：建立明亮紐約白天晴空天空球＋柔雲
 */
function buildDaytimeNewYorkSky(worldGroup, scene) {
  scene.background = new THREE.Color(0x7cc0f5);
  scene.fog = new THREE.FogExp2(0xbadcf7, 0.0038);

  const skyGeo = new THREE.SphereGeometry(320, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2874cc) },
      midColor: { value: new THREE.Color(0x78bef5) },
      horizonColor: { value: new THREE.Color(0xdceeff) },
      sunDir: { value: new THREE.Vector3(0.45, 0.62, 0.64).normalize() }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.3, h));
        col = mix(col, topColor, smoothstep(0.25, 0.85, h));
        float sunAmt = max(dot(vDir, sunDir), 0.0);
        col += vec3(1.0, 0.96, 0.85) * pow(sunAmt, 20.0) * 0.35;
        col += vec3(1.0, 0.99, 0.94) * pow(sunAmt, 160.0) * 0.75;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  worldGroup.add(new THREE.Mesh(skyGeo, skyMat));

  // 白天蓬鬆圓潤白雲群
  const matCloud = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.86
  });
  const cloudSpots = [
    [-65, 68, -75, 1.4],
    [72, 74, -85, 1.5],
    [-85, 62, 20, 1.25],
    [82, 66, 35, 1.3],
    [15, 82, 95, 1.5],
    [-40, 78, -140, 1.6]
  ];
  for (const [cx, cy, cz, cs] of cloudSpots) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(cs);
    for (const [ox, oy, oz, r] of [
      [0, 0, 0, 7],
      [-6, -1.2, 1.5, 5.2],
      [6.2, -1, -1.2, 5.5],
      [2, 2.6, 0.5, 4.8]
    ]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), matCloud);
      puff.scale.set(1.2, 0.65, 0.9);
      puff.position.set(ox, oy, oz);
      cg.add(puff);
    }
    worldGroup.add(cg);
  }
}

/**
 * 輔助：打造史塔克大樓地標（Stark Tower）：流線圓潤玻璃高塔＋懸臂圓形停機坪＋發光 STARK 標誌
 */
function buildStarkTowerLandmark(x, z, scale = 1.0) {
  const tower = new THREE.Group();
  tower.position.set(x, 0, z);
  tower.scale.setScalar(scale);

  const glassTex = createGlassBuildingTexture('#3a5f8a', '#b6e4ff');
  glassTex.repeat.set(3, 5);
  const matTowerGlass = new THREE.MeshStandardMaterial({
    map: glassTex,
    metalness: 0.72,
    roughness: 0.18
  });
  const matSilver = new THREE.MeshStandardMaterial({ color: 0xd6e2f0, metalness: 0.84, roughness: 0.22 });
  const matCyanGlow = new THREE.MeshStandardMaterial({
    color: 0x76eeff,
    emissive: 0x26baff,
    emissiveIntensity: 1.5,
    roughness: 0.12
  });

  // 下半部流線橢圓玻璃主塔（平滑圓角多面柱）
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.6, 36, 32), matTowerGlass);
  lower.scale.set(1.22, 1, 0.88);
  lower.position.y = 18;
  lower.castShadow = true;
  lower.receiveShadow = true;
  tower.add(lower);

  // 上半部收束斜頂玻璃高塔
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 8.0, 26, 32), matTowerGlass);
  upper.scale.set(1.18, 1, 0.84);
  upper.position.y = 49;
  upper.castShadow = true;
  tower.add(upper);

  // 頂部流線斜冠銀翼裝飾
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 5.2, 9, 28), matSilver);
  crown.scale.set(1.1, 1, 0.75);
  crown.position.y = 66;
  tower.add(crown);

  // 標誌性懸臂圓形停機坪平台（y = 38，突出朝向街道）
  const padArm = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 5.2, 1.5, 36), matSilver);
  padArm.position.set(0, 38, 8.6);
  tower.add(padArm);

  const padRing = new THREE.Mesh(new THREE.TorusGeometry(6.7, 0.24, 12, 40), matCyanGlow);
  padRing.rotation.x = Math.PI / 2;
  padRing.position.set(0, 38.8, 8.6);
  tower.add(padRing);

  // 高解析發光 STARK 標誌招牌
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 128;
  const ctx = signCanvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);
  ctx.font = '900 84px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#38d8ff';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#e8fbff';
  ctx.fillText('STARK', 256, 68);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(11.8, 3.0),
    new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide })
  );
  signMesh.position.set(0, 54.5, 6.9);
  tower.add(signMesh);

  return tower;
}

/**
 * 輔助：建立天空大洞傳送門與宇宙魔方沖天光束
 */
function buildSkyPortalRig(x, y, z, beamBaseY = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  // 巨型天空漩渦大洞 Shader
  const portalMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uOpen: { value: 1.0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpen;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float swirl = sin(a * 7.0 - r * 14.0 + uTime * 3.2) * 0.5 + 0.5;
        vec3 deepSpace = vec3(0.03, 0.05, 0.16);
        vec3 plasmaBlue = vec3(0.22, 0.78, 1.0);
        vec3 cloudRim = vec3(0.82, 0.95, 1.0);
        vec3 col = mix(deepSpace, plasmaBlue, smoothstep(0.28, 0.72, r) * (0.65 + swirl * 0.35));
        col = mix(col, cloudRim, smoothstep(0.75, 0.94, r));
        float alpha = smoothstep(1.0, 0.72, r) * uOpen;
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const portalDisc = new THREE.Mesh(new THREE.CircleGeometry(28, 48), portalMat);
  portalDisc.rotation.x = Math.PI / 2;
  group.add(portalDisc);

  // 外圈發光雲環
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(24, 1.6, 14, 48),
    new THREE.MeshBasicMaterial({ color: 0x7ee8ff, transparent: true, opacity: 0.45, depthWrite: false })
  );
  outerRing.rotation.x = Math.PI / 2;
  group.add(outerRing);

  // 沖天宇宙魔方藍光柱（從史塔克大樓頂直通天空大洞）
  const beamHeight = Math.max(8, y - beamBaseY);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x5ae0ff,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, beamHeight, 24, 1, true), beamMat);
  beam.position.y = -beamHeight * 0.5;
  group.add(beam);

  return {
    group,
    portalMat,
    beam,
    setOpen: (val) => {
      const clamped = Math.max(0, Math.min(1, val));
      portalMat.uniforms.uOpen.value = clamped;
      group.visible = clamped > 0.01;
      group.scale.setScalar(0.25 + clamped * 0.75);
    },
    update: (t) => {
      portalMat.uniforms.uTime.value = t;
      outerRing.rotation.z = t * 0.35;
    }
  };
}

/**
 * =========================================================================
 * 第三章 場景一：神盾局基地（室內大廳）
 * =========================================================================
 */
export function buildShieldBaseWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const circleColliders = [];
  const flippableProps = [];

  scene.background = new THREE.Color(0x0c1420);
  scene.fog = new THREE.FogExp2(0x101c2c, 0.016);

  const hemi = new THREE.HemisphereLight(0xaad8ff, 0x1e2c3e, 1.05);
  worldGroup.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xdff2ff, 1.6);
  keyLight.position.set(12, 24, 14);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -26;
  keyLight.shadow.camera.right = 26;
  keyLight.shadow.camera.top = 26;
  keyLight.shadow.camera.bottom = -26;
  worldGroup.add(keyLight);

  const tesseractLight = new THREE.PointLight(0x3ec8ff, 9.0, 26, 1.35);
  tesseractLight.position.set(0, 3.2, -9.5);
  worldGroup.add(tesseractLight);

  const matFloor = new THREE.MeshStandardMaterial({ color: 0x263242, metalness: 0.42, roughness: 0.32 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x3a485c, metalness: 0.72, roughness: 0.28 });
  const matSilver = new THREE.MeshStandardMaterial({ color: 0x8ea4bc, metalness: 0.78, roughness: 0.22 });
  const matCyan = new THREE.MeshStandardMaterial({
    color: 0x6ce8ff,
    emissive: 0x22b4ff,
    emissiveIntensity: 1.3,
    roughness: 0.16
  });

  // 光滑金屬實驗室大廳地板
  const floorGeo = new THREE.PlaneGeometry(34, 34);
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, matFloor);
  floor.receiveShadow = true;
  worldGroup.add(floor);

  // 地板藍光能量圓環與科技導引道
  for (const r of [4.2, 9.5]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 10, 48), matCyan);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.03, -9.5);
    worldGroup.add(ring);
  }
  for (const sx of [-2.6, 2.6]) {
    const strip = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 22, 6, 10), matCyan);
    strip.rotation.x = Math.PI / 2;
    strip.position.set(sx, 0.04, 2.0);
    worldGroup.add(strip);
  }

  // 宏偉圓弧鋼拱大廳結構
  for (let z = -12; z <= 12; z += 6) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(15.2, 0.45, 14, 48, Math.PI), matSteel);
    rib.position.set(0, 0.2, z);
    worldGroup.add(rib);

    for (const sx of [-12.5, 12.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 9.2, 20), matSteel);
      col.position.set(sx, 4.6, z);
      col.castShadow = true;
      worldGroup.add(col);
      circleColliders.push({ x: sx, z, radius: 0.95 });
    }
  }

  // 四周圓弧科技牆壁
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1b2636, metalness: 0.48, roughness: 0.44, side: THREE.DoubleSide });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 13), wallMat);
  backWall.position.set(0, 6.5, -16.2);
  worldGroup.add(backWall);

  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 13), wallMat);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0, 6.5, 16.2);
  worldGroup.add(frontWall);

  for (const sx of [-16.2, 16.2]) {
    const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 13), wallMat);
    sideWall.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    sideWall.position.set(sx, 6.5, 0);
    worldGroup.add(sideWall);
  }

  // 宇宙魔方核心反應台座（位於北方 z = -9.5）
  const dais = new THREE.Group();
  dais.position.set(0, 0, -9.5);
  worldGroup.add(dais);

  const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.2, 0.42, 36), matSteel);
  daisBase.position.y = 0.21;
  daisBase.receiveShadow = true;
  dais.add(daisBase);

  const cradle = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 1.3, 24), matSilver);
  cradle.position.y = 0.95;
  cradle.castShadow = true;
  dais.add(cradle);

  const gyro1 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.055, 10, 36), matSilver);
  gyro1.position.y = 2.05;
  dais.add(gyro1);

  const gyro2 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.045, 10, 32), matCyan);
  gyro2.position.y = 2.05;
  dais.add(gyro2);

  const tesseract = createTesseractMesh(1.1);
  tesseract.position.y = 2.05;
  dais.add(tesseract);
  circleColliders.push({ x: 0, z: -9.5, radius: 1.55 });

  // 洛基傳送登場藍色空間漩渦（開場過場顯示）
  const arrivalPortal = new THREE.Group();
  arrivalPortal.position.set(0, 2.1, 7.5);
  const pRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.16, 12, 36), matCyan);
  arrivalPortal.add(pRing);
  const pDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.98, 32),
    new THREE.MeshBasicMaterial({ color: 0x30b8ff, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
  );
  arrivalPortal.add(pDisc);
  worldGroup.add(arrivalPortal);

  // 兩側實驗室儀器控制台與可念力掀翻裝備箱
  for (const [cx, cz] of [[-7.2, -5.5], [7.2, -5.5], [-7.2, 4.5], [7.2, 4.5]]) {
    const consoleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.95, 1.15, 22), matSteel);
    consoleMesh.position.set(cx, 0.575, cz);
    consoleMesh.castShadow = true;
    worldGroup.add(consoleMesh);
    const screen = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 20), matCyan);
    screen.position.set(cx, 1.22, cz);
    worldGroup.add(screen);
    circleColliders.push({ x: cx, z: cz, radius: 1.05 });
  }

  createModernFlippableProp('labCrate', -4.2, -1.5, worldGroup, flippableProps);
  createModernFlippableProp('labCrate', 4.2, -1.5, worldGroup, flippableProps);
  createModernFlippableProp('labCrate', -5.2, 7.5, worldGroup, flippableProps);
  createModernFlippableProp('labCrate', 5.2, 7.5, worldGroup, flippableProps);

  const resolveMovement = (pos, radius = 0.5) => {
    pos.x = Math.max(-14.6 + radius, Math.min(14.6 - radius, pos.x));
    pos.z = Math.max(-14.8 + radius, Math.min(14.8 - radius, pos.z));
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
    gyro1.rotation.x = t * 0.85;
    gyro1.rotation.y = t * 0.55;
    gyro2.rotation.y = -t * 1.15;
    gyro2.rotation.z = t * 0.7;
    if (tesseract.visible) {
      tesseract.position.y = 2.05 + Math.sin(t * 2.5) * 0.12;
      tesseract.userData.cube.rotation.y += dt * 1.1;
      tesseract.userData.cube.rotation.x += dt * 0.7;
    }
    if (arrivalPortal.visible) {
      arrivalPortal.rotation.z += dt * 1.8;
    }
    updateFlippableProps(flippableProps, dt);
  };

  return {
    group: worldGroup,
    flippableProps,
    resolveMovement,
    update,
    setTesseractVisible: (v) => {
      tesseract.visible = v;
      tesseractLight.intensity = v ? 9.0 : 2.2;
    },
    setArrivalPortalVisible: (v) => {
      arrivalPortal.visible = v;
    },
    landmarks: {
      lokiSpawn: new THREE.Vector3(0, 0, 7.5),
      hawkeyePos: new THREE.Vector3(-2.4, 0, -2.5),
      tesseractPos: new THREE.Vector3(0, 0, -9.5)
    }
  };
}

/**
 * =========================================================================
 * 第三章 場景二：德國斯圖加特廣場「跪下」（歐式石造廣場、古典柱廊、街燈、車流裝飾）
 * =========================================================================
 */
export function buildGermanyPlazaWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const circleColliders = [];
  const flippableProps = [];

  // 歐式傍晚暖金微暮天空
  scene.background = new THREE.Color(0x28354e);
  scene.fog = new THREE.FogExp2(0x313e58, 0.0085);

  const skyGeo = new THREE.SphereGeometry(200, 40, 28);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x18253e) },
      horizonColor: { value: new THREE.Color(0x6b6074) }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        gl_FragColor = vec4(mix(horizonColor, topColor, smoothstep(0.0, 0.55, h)), 1.0);
      }
    `
  });
  worldGroup.add(new THREE.Mesh(skyGeo, skyMat));

  const hemi = new THREE.HemisphereLight(0xc8d8f6, 0x4b4238, 1.05);
  worldGroup.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe0b2, 1.65);
  keyLight.position.set(18, 28, 20);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -30;
  keyLight.shadow.camera.right = 30;
  keyLight.shadow.camera.top = 30;
  keyLight.shadow.camera.bottom = -30;
  worldGroup.add(keyLight);

  const matStone = new THREE.MeshStandardMaterial({ color: 0xb8b2a6, roughness: 0.62, metalness: 0.06 });
  const matMarble = new THREE.MeshStandardMaterial({ color: 0xeae2d2, roughness: 0.38, metalness: 0.06 });
  const matGold = new THREE.MeshStandardMaterial({ color: 0xdcb45c, metalness: 0.72, roughness: 0.28 });
  const matLamp = new THREE.MeshStandardMaterial({
    color: 0xffefc2,
    emissive: 0xffc864,
    emissiveIntensity: 1.6,
    roughness: 0.18
  });

  // 圓形歐式廣場地坪與同心石環
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(36, 56), matStone);
  plaza.rotation.x = -Math.PI / 2;
  plaza.receiveShadow = true;
  worldGroup.add(plaza);

  for (const r of [6.5, 13.5, 19.5]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 10, 56), matMarble);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.02;
    worldGroup.add(ring);
  }

  // 北側古典歐式美術館柱廊立面
  const facadeGroup = new THREE.Group();
  facadeGroup.position.set(0, 0, -21);
  worldGroup.add(facadeGroup);

  const steps = new THREE.Mesh(new THREE.CylinderGeometry(16, 17, 0.9, 36, 1, false, -Math.PI * 0.5, Math.PI), matMarble);
  steps.scale.set(1.15, 1, 0.32);
  steps.position.set(0, 0.45, 2.5);
  facadeGroup.add(steps);

  for (let i = -4; i <= 4; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.64, 9.2, 20), matMarble);
    col.position.set(i * 3.4, 5.0, 0.8);
    col.castShadow = true;
    facadeGroup.add(col);
  }
  const entablature = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 29, 10, 18), matMarble);
  entablature.rotation.z = Math.PI / 2;
  entablature.position.set(0, 10.1, 0.8);
  facadeGroup.add(entablature);

  const museumBack = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 11),
    new THREE.MeshStandardMaterial({ color: 0xc8beac, roughness: 0.55 })
  );
  museumBack.position.set(0, 5.5, -1.8);
  facadeGroup.add(museumBack);

  // 廣場歐式暖光路燈圈
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.35;
    const lx = Math.cos(a) * 16.5;
    const lz = Math.sin(a) * 16.5;
    if (lz < -14) continue;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.14, 4.6, 12),
      new THREE.MeshStandardMaterial({ color: 0x262c34, metalness: 0.65, roughness: 0.32 })
    );
    pole.position.set(lx, 2.3, lz);
    pole.castShadow = true;
    worldGroup.add(pole);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), matLamp);
    globe.position.set(lx, 4.75, lz);
    worldGroup.add(globe);

    const pt = new THREE.PointLight(0xffd284, 3.2, 14, 1.5);
    pt.position.set(lx, 4.5, lz);
    worldGroup.add(pt);
    circleColliders.push({ x: lx, z: lz, radius: 0.45 });
  }

  // 外圍歐式石雕花台與停放轎車裝飾
  const car1 = createSleekCarMesh(0x222c3c, 1.0);
  car1.position.set(-16.5, 0, 13.5);
  car1.rotation.y = 0.65;
  worldGroup.add(car1);

  const car2 = createSleekCarMesh(0x8c2832, 1.0);
  car2.position.set(16.8, 0, 12.2);
  car2.rotation.y = -0.82;
  worldGroup.add(car2);

  // 可念力掀翻的露天咖啡桌
  createModernFlippableProp('cafeTable', -8.8, 3.2, worldGroup, flippableProps);
  createModernFlippableProp('cafeTable', 8.8, 3.2, worldGroup, flippableProps);
  createModernFlippableProp('cafeTable', -8.5, -5.8, worldGroup, flippableProps);
  createModernFlippableProp('cafeTable', 8.5, -5.8, worldGroup, flippableProps);

  // 廣場中央地面金紋台座裝飾（扁平無阻礙，讓洛基演講更具氣場）
  const centerpiece = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.08, 10, 40), matGold);
  centerpiece.rotation.x = Math.PI / 2;
  centerpiece.position.set(0, 0.04, -3.5);
  worldGroup.add(centerpiece);

  const resolveMovement = (pos, radius = 0.5) => {
    const r = Math.hypot(pos.x, pos.z);
    const maxR = 17.5 - radius;
    if (r > maxR) {
      pos.x = (pos.x / r) * maxR;
      pos.z = (pos.z / r) * maxR;
    }
    if (pos.z < -15.5 + radius) pos.z = -15.5 + radius;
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

  const update = (dt) => {
    updateFlippableProps(flippableProps, dt);
  };

  return {
    group: worldGroup,
    flippableProps,
    resolveMovement,
    update,
    landmarks: {
      lokiSpeechPos: new THREE.Vector3(0, 0, -3.5),
      capSpawnPos: new THREE.Vector3(0, 0, 8.2),
      elderPos: new THREE.Vector3(0, 0, 3.8)
    }
  };
}

/**
 * =========================================================================
 * 第三章 場景三：空天母艦牢房（圓形透明玻璃囚室、環形金屬走道、警報紅燈、可開啟玻璃門）
 * =========================================================================
 */
export function buildHelicarrierCellWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  scene.background = new THREE.Color(0x0c131d);
  scene.fog = new THREE.FogExp2(0x101926, 0.02);

  const hemi = new THREE.HemisphereLight(0xaad2f2, 0x1c2530, 1.0);
  worldGroup.add(hemi);

  const topSpot = new THREE.SpotLight(0xdff4ff, 12, 30, Math.PI / 3.4, 0.45, 1.1);
  topSpot.position.set(0, 11.5, 0);
  topSpot.castShadow = true;
  worldGroup.add(topSpot);

  const alarmLight = new THREE.PointLight(0xff2c2c, 0, 32, 1.2);
  alarmLight.position.set(0, 7.5, 4.5);
  worldGroup.add(alarmLight);

  const matDeck = new THREE.MeshStandardMaterial({ color: 0x26313e, metalness: 0.56, roughness: 0.32 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x3b4858, metalness: 0.72, roughness: 0.28 });
  const matGlow = new THREE.MeshStandardMaterial({
    color: 0x62d8ff,
    emissive: 0x229eff,
    emissiveIntensity: 1.1,
    roughness: 0.2
  });

  // 圓形拘留艙大平台
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 14.5, 0.4, 48), matDeck);
  deck.position.y = -0.2;
  deck.receiveShadow = true;
  worldGroup.add(deck);

  // 外環重裝金屬艙壁
  const wallCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(14.5, 14.5, 10.5, 44, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x1e2836, metalness: 0.62, roughness: 0.36, side: THREE.BackSide })
  );
  wallCyl.position.y = 5.25;
  worldGroup.add(wallCyl);

  // 艙內科技光條與控制台
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 9.6, 16), matSteel);
    pillar.position.set(Math.cos(a) * 12.2, 4.8, Math.sin(a) * 12.2);
    worldGroup.add(pillar);
  }

  // 中央圓柱形透明防彈玻璃牢房（半徑 2.85m，正面 +Z 留出可滑開玻璃門！）
  const cellRadius = 2.85;
  const cellGroup = new THREE.Group();
  worldGroup.add(cellGroup);

  const cellFloor = new THREE.Mesh(new THREE.CylinderGeometry(cellRadius, cellRadius + 0.15, 0.08, 40), matSteel);
  cellFloor.position.y = 0.02;
  cellFloor.receiveShadow = true;
  cellGroup.add(cellFloor);

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(cellRadius, 0.12, 12, 44), matGlow);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.1;
  cellGroup.add(baseRing);

  const topRing = new THREE.Mesh(new THREE.TorusGeometry(cellRadius, 0.18, 12, 44), matSteel);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 4.35;
  cellGroup.add(topRing);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xa8e2ff,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide
  });

  // 固定弧形玻璃壁（留出正面約 65° 門洞）
  const fixedGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(cellRadius, cellRadius, 4.2, 40, 1, true, 0.56, Math.PI * 2 - 1.12),
    glassMat
  );
  fixedGlass.position.y = 2.2;
  cellGroup.add(fixedGlass);

  // 可滑動開啟的正面玻璃門
  const slidingDoorGroup = new THREE.Group();
  const doorGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(cellRadius + 0.04, cellRadius + 0.04, 4.15, 16, 1, true, -0.56, 1.12),
    new THREE.MeshStandardMaterial({
      color: 0x76dcff,
      emissive: 0x1e88cc,
      emissiveIntensity: 0.22,
      roughness: 0.08,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide
    })
  );
  doorGlass.position.y = 2.2;
  slidingDoorGroup.add(doorGlass);
  cellGroup.add(slidingDoorGroup);

  // 外部釋放控制台（位於 +X +Z）與南側逃脫氣閘門
  const lockConsole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 1.15, 18), matSteel);
  lockConsole.position.set(3.8, 0.575, 2.6);
  worldGroup.add(lockConsole);

  const lockLightMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5a,
    emissive: 0xff2222,
    emissiveIntensity: 1.4
  });
  const lockIndicator = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), lockLightMat);
  lockIndicator.position.set(3.8, 1.24, 2.6);
  worldGroup.add(lockIndicator);

  // 出口氣閘發光拱門（位於南方 z = 11.8）
  const exitArch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.24, 12, 32, Math.PI), matGlow);
  exitArch.position.set(0, 1.2, 12.2);
  worldGroup.add(exitArch);

  let doorOpen = false;
  let doorSlideProgress = 0;
  let alarmActive = false;

  const resolveMovement = (pos, radius = 0.48) => {
    const r = Math.hypot(pos.x, pos.z);
    if (!doorOpen) {
      // 牢房上鎖時限制洛基只能在透明圓柱玻璃內踱步
      const maxCellR = cellRadius - radius - 0.15;
      if (r > maxCellR) {
        pos.x = (pos.x / r) * maxCellR;
        pos.z = (pos.z / r) * maxCellR;
      }
    } else {
      const maxChamberR = 12.2 - radius;
      if (r > maxChamberR) {
        pos.x = (pos.x / r) * maxChamberR;
        pos.z = (pos.z / r) * maxChamberR;
      }
    }
    pos.y = 0;
    return pos;
  };

  let t = 0;
  const update = (dt) => {
    t += dt;
    const targetSlide = doorOpen ? 1 : 0;
    doorSlideProgress += (targetSlide - doorSlideProgress) * Math.min(1, dt * 4.5);
    slidingDoorGroup.rotation.y = doorSlideProgress * 1.18;

    if (alarmActive) {
      const flash = Math.sin(t * 7.5) * 0.5 + 0.5;
      alarmLight.intensity = 2.0 + flash * 10.5;
      baseRing.material.emissive.setHex(doorOpen ? 0x26e896 : 0xff3030);
    } else {
      alarmLight.intensity = 0;
      baseRing.material.emissive.setHex(0x229eff);
    }
  };

  return {
    group: worldGroup,
    flippableProps: [],
    resolveMovement,
    update,
    setCellDoorOpen: (open) => {
      doorOpen = open;
      lockLightMat.color.setHex(open ? 0x46f0a4 : 0xff5a5a);
      lockLightMat.emissive.setHex(open ? 0x1fd882 : 0xff2222);
    },
    setAlarmActive: (active) => {
      alarmActive = active;
    },
    landmarks: {
      lokiCellStart: new THREE.Vector3(0, 0, 0),
      widowPos: new THREE.Vector3(0, 0, 4.35),
      guard1Pos: new THREE.Vector3(-4.2, 0, 5.2),
      guard2Pos: new THREE.Vector3(4.2, 0, 5.2),
      cellDoorPos: new THREE.Vector3(0, 0, 2.4),
      escapeExitPos: new THREE.Vector3(0, 0, 10.8)
    }
  };
}

/**
 * =========================================================================
 * 第三章 場景四 & 五：紐約白天現代城市（rooftop / flight / street / finale+desert）
 * =========================================================================
 */
export function buildNewYorkWorld(scene, mode = 'street') {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const circleColliders = [];
  const flippableProps = [];
  const movingCars = [];
  const circlingChariots = [];
  const leviathans = [];
  const buildingObstacles = []; // 飛行模式與街頭騎乘飛艇避障用

  /**
   * 輔助：建立在曼哈頓高樓間緩慢巡游的利維坦巨獸（2 隻不同 3D 路線、背部甲板平台碰撞與 4 處可射擊裝甲節點）
   */
  const createLeviathanPatrol = (name, waypoints, { scale = 1.0, cycleSpeed = 0.024, startU = 0 } = {}) => {
    const mesh = createLeviathanMesh(scale);
    cityRoot.add(mesh);

    const curve = new THREE.CatmullRomCurve3(waypoints, true, 'catmullrom', 0.5);
    const pos = new THREE.Vector3();
    const nextPos = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const tmpWorld = new THREE.Vector3();

    const entry = {
      name,
      mesh,
      scale,
      curve,
      u: startU,
      cycleSpeed,
      pos,
      yaw: 0,
      pitch: 0,
      deckHeight: mesh.userData.deckHeight * scale,
      deckHalfWidth: mesh.userData.deckHalfWidth * scale,
      deckMinZ: mesh.userData.deckMinZ * scale,
      deckMaxZ: mesh.userData.deckMaxZ * scale,
      armorNodes: mesh.userData.armorNodes,
      update: (dt, elapsed) => {
        entry.u = (entry.u + dt * entry.cycleSpeed) % 1;
        curve.getPointAt(entry.u, pos);
        curve.getPointAt((entry.u + 0.004) % 1, nextPos);
        tangent.subVectors(nextPos, pos).normalize();

        // 巨獸輕微浮游起伏與緩慢轉向（高壓迫感！）
        const bobY = Math.sin(elapsed * 0.95 + startU * 6.28) * 0.55;
        mesh.position.set(pos.x, pos.y + bobY, pos.z);
        entry.yaw = Math.atan2(tangent.x, tangent.z);
        entry.pitch = -Math.asin(Math.max(-0.35, Math.min(0.35, tangent.y)));
        mesh.rotation.set(entry.pitch, entry.yaw, 0);
        mesh.updateMatrixWorld(true);

        // 鰭狀側翼律動、巨口微開吐息、長尾柔順擺動
        const jaw = mesh.userData.jawGroup;
        if (jaw) jaw.rotation.x = 0.14 + Math.sin(elapsed * 1.3 + startU * 5) * 0.1;
        for (const w of mesh.userData.wings || []) {
          w.group.rotation.z = Math.sin(elapsed * 1.45 + w.idx * 0.9 + startU * 4) * 0.14 * w.side;
        }
        const tail = mesh.userData.tailSegments || [];
        for (let i = 0; i < tail.length; i++) {
          tail[i].rotation.y = Math.sin(elapsed * 1.8 - i * 0.65 + startU * 6) * 0.14;
        }

        // 背部裝甲節點脈動與受擊閃爍衰減
        for (const node of entry.armorNodes) {
          node.halo.rotation.z += dt * (node.overloaded ? 0.4 : 1.8);
          if (node.flashTimer > 0) {
            node.flashTimer = Math.max(0, node.flashTimer - dt);
            node.coreMat.emissiveIntensity = 4.2;
          } else if (node.overloaded) {
            node.coreMat.color.setHex(0xff7224);
            node.coreMat.emissive.setHex(0xff3800);
            node.coreMat.emissiveIntensity = 0.7 + Math.sin(elapsed * 14 + node.id) * 0.55;
            node.ringMat.color.setHex(0xff4c24);
            node.ringMat.opacity = 0.45;
          } else {
            node.coreMat.emissiveIntensity = 1.9 + Math.sin(elapsed * 3.8 + node.id) * 0.45;
          }
        }
      },
      // 將本地背甲座標轉換到世界座標（供玩家穩穩站立於移動中的利維坦背部）
      localToWorld: (localX, localZ, outVec = new THREE.Vector3()) => {
        outVec.set(localX / scale, mesh.userData.deckHeight, localZ / scale);
        return mesh.localToWorld(outVec);
      },
      // 將世界座標轉換到本地座標以判斷玩家是否位於背部平台範圍內
      worldToLocal: (worldVec, outVec = new THREE.Vector3()) => {
        outVec.copy(worldVec);
        mesh.worldToLocal(outVec);
        outVec.multiplyScalar(scale);
        return outVec;
      },
      // 取得某個裝甲節點目前的世界座標
      getNodeWorldPos: (node, outVec = new THREE.Vector3()) => {
        outVec.copy(node.localPos);
        return mesh.localToWorld(outVec);
      },
      // 檢查飛行中的玩家是否靠近背部可著陸區域
      checkLandingZone: (worldPos) => {
        entry.worldToLocal(worldPos, tmpWorld);
        const withinX = Math.abs(tmpWorld.x) <= entry.deckHalfWidth + 1.8;
        const withinZ = tmpWorld.z >= entry.deckMinZ - 1.6 && tmpWorld.z <= entry.deckMaxZ + 1.6;
        const dy = tmpWorld.y - entry.deckHeight;
        const withinY = dy >= -1.8 && dy <= 5.6;
        if (withinX && withinZ && withinY) {
          return {
            leviathan: entry,
            localX: Math.max(-entry.deckHalfWidth, Math.min(entry.deckHalfWidth, tmpWorld.x)),
            localZ: Math.max(entry.deckMinZ, Math.min(entry.deckMaxZ, tmpWorld.z)),
            distY: dy
          };
        }
        return null;
      }
    };

    leviathans.push(entry);
    return entry;
  };

  buildDaytimeNewYorkSky(worldGroup, scene);

  const hemi = new THREE.HemisphereLight(0xd8eeff, 0x627080, 1.15);
  worldGroup.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff5de, 1.95);
  sun.position.set(35, 62, 32);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 180;
  sun.shadow.camera.left = -45;
  sun.shadow.camera.right = 45;
  sun.shadow.camera.top = 45;
  sun.shadow.camera.bottom = -45;
  sun.shadow.bias = -0.0005;
  worldGroup.add(sun);

  const matAsphalt = new THREE.MeshStandardMaterial({ color: 0x383e46, roughness: 0.78, metalness: 0.06 });
  const matSidewalk = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, roughness: 0.62, metalness: 0.05 });
  const matYellowLine = new THREE.MeshStandardMaterial({ color: 0xf2c640, roughness: 0.55 });
  const matWhiteLine = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.55 });
  const matMetal = new THREE.MeshStandardMaterial({ color: 0x8ea0b2, metalness: 0.72, roughness: 0.26 });
  const matDarkGlass = new THREE.MeshStandardMaterial({ color: 0x304860, metalness: 0.78, roughness: 0.16 });

  const glassTextures = [
    createGlassBuildingTexture('#4f6d8c', '#b4dbf8'),
    createGlassBuildingTexture('#5e7286', '#cfe6f8'),
    createGlassBuildingTexture('#6e6862', '#dbe8f4'),
    createGlassBuildingTexture('#3f5874', '#a0cff2')
  ];

  // 建立平滑圓角現代摩天大樓（八角／十六角柔和玻璃大廈，絕非像素方塊）
  const createSkyscraper = (x, z, r, h, texIdx = 0, parent = worldGroup) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const tex = glassTextures[texIdx % glassTextures.length].clone();
    tex.needsUpdate = true;
    tex.repeat.set(2, Math.max(2, Math.round(h / 12)));
    const mat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.58, roughness: 0.24 });

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, h, 12), mat);
    tower.rotation.y = Math.PI / 12;
    tower.position.y = h * 0.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    g.add(tower);

    const roofRim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, 0.25, 10, 24), matMetal);
    roofRim.rotation.x = Math.PI / 2;
    roofRim.position.y = h;
    g.add(roofRim);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, h * 0.16, 12), matMetal);
    spire.position.y = h + h * 0.08;
    g.add(spire);

    parent.add(g);
    return g;
  };

  let skyPortal = null;
  let portalMachine = null;
  let flightRings = [];
  let cityRoot = new THREE.Group();
  worldGroup.add(cityRoot);

  // 沙漠場景組（僅 Scene 5 TVA 傳送後切換顯示！）
  let desertGroup = null;

  if (mode === 'rooftop') {
    // ===== 4A: 史塔克大樓頂（開傳送門平台＋俯瞰曼哈頓高樓＋天空大洞） =====
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 11.8, 1.4, 48), matSidewalk);
    deck.position.y = -0.7;
    deck.receiveShadow = true;
    cityRoot.add(deck);

    const deckTrim = new THREE.Mesh(
      new THREE.TorusGeometry(13.4, 0.26, 12, 56),
      new THREE.MeshStandardMaterial({
        color: 0x62e2ff,
        emissive: 0x1ea8ff,
        emissiveIntensity: 0.9,
        roughness: 0.2
      })
    );
    deckTrim.rotation.x = Math.PI / 2;
    deckTrim.position.y = 0.05;
    cityRoot.add(deckTrim);

    // 停機坪圓環標示
    const heliRing = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.14, 10, 40), matYellowLine);
    heliRing.rotation.x = Math.PI / 2;
    heliRing.position.set(0, 0.03, 2.5);
    cityRoot.add(heliRing);

    // 頂樓弧形玻璃閣樓外觀（南側背景）
    const penthouse = new THREE.Mesh(
      new THREE.CylinderGeometry(7.5, 8.2, 5.2, 32, 1, false, Math.PI * 0.65, Math.PI * 0.7),
      matDarkGlass
    );
    penthouse.position.set(0, 2.6, 8.5);
    cityRoot.add(penthouse);

    // 宇宙魔方傳送門發射裝置（位於北緣 z = -8.2）
    portalMachine = new THREE.Group();
    portalMachine.position.set(0, 0, -8.2);
    const mBase = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.85, 0.75, 28), matMetal);
    mBase.position.y = 0.375;
    portalMachine.add(mBase);
    const mTower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.65, 22), matMetal);
    mTower.position.y = 1.45;
    portalMachine.add(mTower);
    const mCube = createTesseractMesh(1.0);
    mCube.position.y = 2.65;
    portalMachine.add(mCube);
    portalMachine.userData.cube = mCube;
    cityRoot.add(portalMachine);
    circleColliders.push({ x: 0, z: -8.2, radius: 1.9 });

    // 環繞曼哈頓遠景摩天大樓群（向下延伸至雲霧中）
    const skyline = [
      [-34, -28, 7.2, 62, 0],
      [34, -26, 7.8, 68, 1],
      [-42, 8, 8.2, 54, 2],
      [42, 10, 7.4, 58, 3],
      [-26, -54, 8.6, 76, 1],
      [28, -56, 9.0, 82, 0],
      [0, -68, 9.8, 72, 3],
      [-55, -42, 8.2, 64, 2],
      [55, -38, 8.0, 60, 1]
    ];
    for (const [bx, bz, br, bh, ti] of skyline) {
      const b = createSkyscraper(bx, bz, br, bh, ti, cityRoot);
      b.position.y = -48;
    }

    // 天空大洞（啟動裝置後張開！）
    skyPortal = buildSkyPortalRig(0, 38, -8.2, 2.7);
    skyPortal.setOpen(0);
    cityRoot.add(skyPortal.group);

    // 盤旋的奇塔瑞飛艇（啟動後顯示，搭載奇塔瑞步兵騎士！）
    for (let i = 0; i < 6; i++) {
      const ch = createChitauriChariotMesh(1.1, { withRider: true });
      ch.visible = false;
      cityRoot.add(ch);
      circlingChariots.push({
        mesh: ch,
        radius: 14 + (i % 3) * 6,
        height: 14 + i * 2.8,
        speed: (0.45 + (i % 3) * 0.14) * (i % 2 === 0 ? 1 : -1),
        phase: (i / 6) * Math.PI * 2,
        centerZ: -8.2
      });
    }
  } else if (mode === 'flight') {
    // ===== 4B: 騎乘奇塔瑞飛艇穿梭曼哈頓高樓峽谷（z = 10 → z = -230） =====
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 360), matAsphalt);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -110);
    cityRoot.add(ground);

    // 中央大道雙黃線
    const roadLine = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 320), matYellowLine);
    roadLine.rotation.x = -Math.PI / 2;
    roadLine.position.set(0, 0.04, -110);
    cityRoot.add(roadLine);

    // 兩側宏偉曼哈頓摩天大樓峽谷＋少數中道點綴高樓（供飛行左右轉向閃避！）
    for (let z = 10; z >= -230; z -= 24) {
      createSkyscraper(-24, z, 7.6, 56 + ((Math.abs(z) * 7) % 28), Math.abs(z) % 4, cityRoot);
      createSkyscraper(24, z - 8, 7.8, 58 + ((Math.abs(z) * 11) % 30), (Math.abs(z) + 1) % 4, cityRoot);
      createSkyscraper(-42, z - 12, 9.2, 68 + ((Math.abs(z) * 5) % 24), (Math.abs(z) + 2) % 4, cityRoot);
      createSkyscraper(42, z, 9.0, 66 + ((Math.abs(z) * 9) % 26), (Math.abs(z) + 3) % 4, cityRoot);
    }

    // 終點史塔克大樓地標＋巨型天空大洞
    const stark = buildStarkTowerLandmark(0, -252, 1.35);
    cityRoot.add(stark);

    skyPortal = buildSkyPortalRig(0, 96, -242, 52);
    skyPortal.setOpen(1.0);
    cityRoot.add(skyPortal.group);

    // 5 個流光飛行檢查點圓環（呈 S 形引導玩家左右轉向＋上下穿梭大樓！）
    const ringCoords = [
      new THREE.Vector3(0, 18, -32),
      new THREE.Vector3(-8.5, 22, -74),
      new THREE.Vector3(8.5, 17, -116),
      new THREE.Vector3(-6.5, 23, -158),
      new THREE.Vector3(0, 19, -200)
    ];
    for (let i = 0; i < ringCoords.length; i++) {
      const p = ringCoords[i];
      const rGroup = new THREE.Group();
      rGroup.position.copy(p);
      const rMat = new THREE.MeshStandardMaterial({
        color: 0xffe478,
        emissive: 0x46e0ff,
        emissiveIntensity: 1.25,
        roughness: 0.2
      });
      const torus = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.26, 12, 36), rMat);
      rGroup.add(torus);
      const inner = new THREE.Mesh(
        new THREE.CircleGeometry(4.1, 32),
        new THREE.MeshBasicMaterial({ color: 0x4ae8ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
      );
      rGroup.add(inner);
      cityRoot.add(rGroup);
      flightRings.push({ group: rGroup, pos: p.clone(), passed: false, rMat, inner });
    }

    // 飛行中兩側障礙天空塔（避開檢查點，讓穿梭更有臨場感）
    const midPillars = [
      [8.5, -52, 3.4, 42],
      [-8.5, -95, 3.4, 44],
      [7.5, -138, 3.4, 42]
    ];
    for (const [ox, oz, or, oh] of midPillars) {
      createSkyscraper(ox, oz, or, oh, 2, cityRoot);
      buildingObstacles.push({ x: ox, z: oz, radius: or + 1.2 });
    }

    // 護航／盤旋奇塔瑞飛艇（搭載奇塔瑞步兵！）
    for (let i = 0; i < 6; i++) {
      const ch = createChitauriChariotMesh(1.1, { withRider: true });
      cityRoot.add(ch);
      circlingChariots.push({
        mesh: ch,
        radius: 18 + i * 3,
        height: 28 + (i % 3) * 7,
        speed: (0.4 + i * 0.08) * (i % 2 === 0 ? 1 : -1),
        phase: i * 1.1,
        centerZ: -120 - (i % 3) * 35
      });
    }

    // 2 隻不同巡游路線的利維坦巨獸（在高樓峽谷中緩慢巡航，可飛到背上站立並權杖射擊裝甲節點！）
    createLeviathanPatrol(
      '利維坦巨獸・一號',
      [
        new THREE.Vector3(-9, 20, -44),
        new THREE.Vector3(8, 22, -78),
        new THREE.Vector3(-8, 19, -112),
        new THREE.Vector3(9, 23, -138),
        new THREE.Vector3(0, 21, -88)
      ],
      { scale: 0.92, cycleSpeed: 0.022, startU: 0.08 }
    );
    createLeviathanPatrol(
      '利維坦巨獸・二號',
      [
        new THREE.Vector3(9, 25, -130),
        new THREE.Vector3(-10, 23, -166),
        new THREE.Vector3(7, 26, -202),
        new THREE.Vector3(-8, 24, -184),
        new THREE.Vector3(2, 25, -152)
      ],
      { scale: 0.98, cycleSpeed: 0.019, startU: 0.42 }
    );
  } else if (mode === 'street') {
    // ===== 4C: 紐約白天現代街道大戰（高樓街道、史塔克大樓地標、車流裝飾、行人逃散、天空大洞＋奇塔瑞盤旋） =====
    const cityBase = new THREE.Mesh(new THREE.PlaneGeometry(170, 170), matSidewalk);
    cityBase.rotation.x = -Math.PI / 2;
    cityBase.position.y = -0.04;
    cityBase.receiveShadow = true;
    cityRoot.add(cityBase);

    // 十字曼哈頓柏油大道
    const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(24, 150), matAsphalt);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.y = 0.0;
    nsRoad.receiveShadow = true;
    cityRoot.add(nsRoad);

    const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(150, 22), matAsphalt);
    ewRoad.rotation.x = -Math.PI / 2;
    ewRoad.position.set(0, 0.01, 2);
    ewRoad.receiveShadow = true;
    cityRoot.add(ewRoad);

    // 雙黃中線與白色斑馬線
    for (const offset of [-0.28, 0.28]) {
      const l1 = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 130), matYellowLine);
      l1.rotation.x = -Math.PI / 2;
      l1.position.set(offset, 0.025, 0);
      cityRoot.add(l1);
    }
    for (let x = -9; x <= 9; x += 2.2) {
      for (const cz of [-11.5, 15.5]) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.8), matWhiteLine);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(x, 0.03, cz);
        cityRoot.add(stripe);
      }
    }

    // 史塔克大樓地標矗立在街道北端正前方！
    const starkTower = buildStarkTowerLandmark(0, -44, 1.0);
    cityRoot.add(starkTower);
    buildingObstacles.push({ x: 0, z: -44, radius: 12.0, height: 74 });

    // 周邊現代曼哈頓摩天大樓環繞街道（同時登錄高空飛艇避障圓柱！）
    const buildings = [
      [-28, -28, 8.2, 54, 0],
      [28, -28, 8.4, 58, 1],
      [-28, -4, 7.6, 46, 2],
      [28, -4, 7.8, 50, 3],
      [-28, 24, 8.2, 52, 1],
      [28, 24, 8.0, 48, 0],
      [-52, -16, 9.2, 64, 3],
      [52, -16, 9.0, 62, 2],
      [-18, 44, 8.4, 48, 0],
      [18, 44, 8.4, 52, 2]
    ];
    for (const [bx, bz, br, bh, ti] of buildings) {
      createSkyscraper(bx, bz, br, bh, ti, cityRoot);
      buildingObstacles.push({ x: bx, z: bz, radius: br + 1.8, height: bh });
    }

    // 人行道圓潤行道樹與路燈
    const matTrunk = new THREE.MeshStandardMaterial({ color: 0x6e4e34, roughness: 0.72 });
    const matLeaf = new THREE.MeshStandardMaterial({ color: 0x46924f, roughness: 0.72 });
    for (const sx of [-15.2, 15.2]) {
      for (const sz of [-16, -6, 12, 22]) {
        const tree = new THREE.Group();
        tree.position.set(sx, 0, sz);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 2.4, 12), matTrunk);
        trunk.position.y = 1.2;
        trunk.castShadow = true;
        tree.add(trunk);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 14), matLeaf);
        crown.position.y = 3.1;
        crown.castShadow = true;
        tree.add(crown);
        cityRoot.add(tree);
      }
    }

    // 動態車流裝飾（沿著外圈大道順暢行駛的計程車與轎車！）
    const carColors = [0xf2be2c, 0x2c4a6e, 0xd43838, 0xf2be2c, 0x4a5562, 0xe8ecf2];
    for (let i = 0; i < 6; i++) {
      const car = createSleekCarMesh(carColors[i], 0.96);
      const isEastBound = i % 2 === 0;
      const laneZ = isEastBound ? 23.5 : -23.5;
      const startX = -58 + i * 20;
      car.position.set(startX, 0, laneZ);
      car.rotation.y = isEastBound ? Math.PI / 2 : -Math.PI / 2;
      cityRoot.add(car);
      movingCars.push({
        mesh: car,
        dir: isEastBound ? 1 : -1,
        speed: 7.5 + (i % 3) * 2.2,
        minX: -64,
        maxX: 64
      });
    }

    // 戰場內可被 Q 念力掀翻的現代物件（計程車、路障、消防栓）
    createModernFlippableProp('taxiProp', -9.2, -5.5, cityRoot, flippableProps);
    createModernFlippableProp('taxiProp', 9.2, 5.8, cityRoot, flippableProps);
    createModernFlippableProp('barricade', -7.2, 8.5, cityRoot, flippableProps);
    createModernFlippableProp('barricade', 7.2, -9.2, cityRoot, flippableProps);
    createModernFlippableProp('hydrant', -12.2, 1.5, cityRoot, flippableProps);
    createModernFlippableProp('hydrant', 12.2, -1.8, cityRoot, flippableProps);

    // 天空大洞與沖天光柱
    skyPortal = buildSkyPortalRig(0, 68, -36, 38);
    skyPortal.setOpen(1.0);
    cityRoot.add(skyPortal.group);

    // 空中盤旋奇塔瑞飛艇群（每架飛艇皆搭載奇塔瑞步兵！）
    for (let i = 0; i < 8; i++) {
      const ch = createChitauriChariotMesh(1.15, { withRider: true });
      cityRoot.add(ch);
      circlingChariots.push({
        mesh: ch,
        radius: 16 + (i % 4) * 6.5,
        height: 15 + (i % 4) * 4.5,
        speed: (0.42 + (i % 3) * 0.14) * (i % 2 === 0 ? 1 : -1),
        phase: (i / 8) * Math.PI * 2,
        centerZ: -12
      });
    }

    // 紐約大戰：2 隻不同巡游路線的利維坦巨獸（低中空與高空建築間緩慢巡航，可騎飛艇飛上背站立並權杖射擊裝甲節點！）
    createLeviathanPatrol(
      '利維坦巨獸・曼哈頓一號',
      [
        new THREE.Vector3(-13, 14.5, 22),
        new THREE.Vector3(-12, 13.5, -14),
        new THREE.Vector3(0, 15.2, -26),
        new THREE.Vector3(13, 14.0, -12),
        new THREE.Vector3(13, 15.0, 20),
        new THREE.Vector3(0, 14.4, 29)
      ],
      { scale: 0.94, cycleSpeed: 0.022, startU: 0.12 }
    );
    createLeviathanPatrol(
      '利維坦巨獸・曼哈頓二號',
      [
        new THREE.Vector3(15, 22.5, 28),
        new THREE.Vector3(38, 24.5, 10),
        new THREE.Vector3(14, 23.0, -28),
        new THREE.Vector3(-15, 24.0, -32),
        new THREE.Vector3(-39, 23.5, -8),
        new THREE.Vector3(-14, 22.0, 24)
      ],
      { scale: 1.04, cycleSpeed: 0.017, startU: 0.58 }
    );
  } else if (mode === 'finale') {
    // ===== 場景五：史塔克大樓頂樓大廳（浩克摔打＋戰敗奪魔方）＋沙漠 TVA 時間門切換 =====
    const pentFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 16, 0.4, 48),
      new THREE.MeshStandardMaterial({ color: 0xe6e8ee, metalness: 0.25, roughness: 0.24 })
    );
    pentFloor.position.y = -0.2;
    pentFloor.receiveShadow = true;
    cityRoot.add(pentFloor);

    // 落地圓弧玻璃帷幕窗
    const winWall = new THREE.Mesh(
      new THREE.CylinderGeometry(15.6, 15.6, 8.5, 44, 1, true, Math.PI * 0.55, Math.PI * 0.9),
      new THREE.MeshStandardMaterial({
        color: 0x9ad8ff,
        transparent: true,
        opacity: 0.24,
        roughness: 0.12,
        side: THREE.DoubleSide
      })
    );
    winWall.position.y = 4.25;
    cityRoot.add(winWall);

    // 窗外曼哈頓白天摩天樓背景
    for (const [bx, bz, br, bh, ti] of [
      [-28, -34, 7.5, 58, 0],
      [28, -32, 8.0, 64, 1],
      [0, -48, 9.2, 70, 3]
    ]) {
      const b = createSkyscraper(bx, bz, br, bh, ti, cityRoot);
      b.position.y = -36;
    }

    // 沙漠戈壁場景（洛基拿魔方傳送後立即切換顯示，襯托橘色 TVA 時間門！）
    desertGroup = new THREE.Group();
    desertGroup.visible = false;
    worldGroup.add(desertGroup);

    const matSand = new THREE.MeshStandardMaterial({ color: 0xdec18b, roughness: 0.88, metalness: 0.02 });
    const sandPlane = new THREE.Mesh(new THREE.CircleGeometry(120, 48), matSand);
    sandPlane.rotation.x = -Math.PI / 2;
    sandPlane.receiveShadow = true;
    desertGroup.add(sandPlane);

    // 平滑沙丘起伏
    for (const [dx, dz, dr, dh] of [
      [-18, -22, 16, 3.6],
      [22, -26, 20, 4.5],
      [-26, 12, 14, 2.8],
      [28, 16, 18, 3.4],
      [0, -42, 28, 6.2]
    ]) {
      const dune = new THREE.Mesh(new THREE.SphereGeometry(dr, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), matSand);
      dune.scale.set(1.4, dh / dr, 0.85);
      dune.position.set(dx, -0.2, dz);
      dune.receiveShadow = true;
      desertGroup.add(dune);
    }
  }

  const resolveMovement = (pos, radius = 0.5) => {
    if (mode === 'rooftop') {
      const r = Math.hypot(pos.x, pos.z);
      const maxR = 12.2 - radius;
      if (r > maxR) {
        pos.x = (pos.x / r) * maxR;
        pos.z = (pos.z / r) * maxR;
      }
      if (pos.z > 4.8) pos.z = 4.8;
    } else if (mode === 'street') {
      pos.x = Math.max(-14.2 + radius, Math.min(14.2 - radius, pos.x));
      pos.z = Math.max(-17.5 + radius, Math.min(18.5 - radius, pos.z));
    } else {
      const r = Math.hypot(pos.x, pos.z);
      if (r > 13.5 - radius) {
        pos.x = (pos.x / r) * (13.5 - radius);
        pos.z = (pos.z / r) * (13.5 - radius);
      }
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
    if (skyPortal) skyPortal.update(t);

    if (portalMachine && portalMachine.userData.cube) {
      portalMachine.userData.cube.position.y = 2.65 + Math.sin(t * 2.8) * 0.1;
      portalMachine.userData.cube.userData.cube.rotation.y += dt * 1.4;
      portalMachine.userData.cube.userData.cube.rotation.x += dt * 0.9;
    }

    // 盤旋奇塔瑞飛艇更新（尾焰動態脈動）
    for (const ch of circlingChariots) {
      if (!ch.mesh.visible) continue;
      const a = t * ch.speed + ch.phase;
      const nx = Math.cos(a) * ch.radius;
      const nz = ch.centerZ + Math.sin(a) * ch.radius;
      const ny = ch.height + Math.sin(t * 1.6 + ch.phase) * 1.6;
      ch.mesh.position.set(nx, ny, nz);
      ch.mesh.rotation.y = Math.atan2(-Math.sin(a) * ch.speed, Math.cos(a) * ch.speed);
      ch.mesh.rotation.z = ch.speed > 0 ? -0.28 : 0.28;
      for (const fl of ch.mesh.userData.thrusters || []) {
        fl.scale.z = 0.85 + Math.sin(t * 18 + ch.phase) * 0.25;
      }
    }

    // 2 隻利維坦巨獸緩慢巡游更新
    for (const lev of leviathans) {
      lev.update(dt, t);
    }

    // 紐約外圍大道車流裝飾持續移動
    for (const car of movingCars) {
      car.mesh.position.x += car.dir * car.speed * dt;
      if (car.dir > 0 && car.mesh.position.x > car.maxX) car.mesh.position.x = car.minX;
      if (car.dir < 0 && car.mesh.position.x < car.minX) car.mesh.position.x = car.maxX;
    }

    // 飛行檢查點脈動
    for (const fr of flightRings) {
      if (!fr.passed) {
        fr.group.rotation.z += dt * 1.2;
      }
    }

    updateFlippableProps(flippableProps, dt);
  };

  return {
    group: worldGroup,
    flippableProps,
    flightRings,
    leviathans,
    buildingObstacles,
    resolveMovement,
    update,
    setPortalOpen: (ratio) => {
      if (skyPortal) skyPortal.setOpen(ratio);
      circlingChariots.forEach((c) => {
        c.mesh.visible = ratio > 0.1;
      });
    },
    setDesertMode: (isDesert) => {
      cityRoot.visible = !isDesert;
      if (desertGroup) desertGroup.visible = isDesert;
      if (isDesert) {
        scene.fog = new THREE.FogExp2(0xe2cca2, 0.008);
      } else {
        scene.fog = new THREE.FogExp2(0xbadcf7, 0.0038);
      }
    },
    landmarks: {
      rooftopStart: new THREE.Vector3(0, 0, 2.5),
      rooftopMachine: new THREE.Vector3(0, 0, -8.2),
      streetStart: new THREE.Vector3(0, 0, 10.5),
      bossSpawn: new THREE.Vector3(0, 0, -10.5),
      finaleCenter: new THREE.Vector3(0, 0, 0)
    }
  };
}
