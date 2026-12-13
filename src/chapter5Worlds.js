import * as THREE from 'three';
import { buildHumanoid, createNameplate } from './characters.js';

function createSignCanvas(title, subtitle = '', { bg = '#1e5c82', fg = '#fff7e8', accent = '#ffae38' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181410';
  ctx.beginPath();
  ctx.roundRect(0, 0, 512, 176, 18);
  ctx.fill();

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 160, 14);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(16, 16, 480, 144, 10);
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText(title, 256, subtitle ? 68 : 88);

  if (subtitle) {
    ctx.font = '600 22px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    ctx.fillStyle = accent;
    ctx.fillText(subtitle, 256, 122);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 輔助：打造流線圓潤 3D 水上摩托車（Jet Ski）
 */
export function buildJetSkiMesh({ primaryColor = 0xe33a2b, stripeColor = 0xfaf7f0 } = {}) {
  const g = new THREE.Group();

  const matHull = new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.22, metalness: 0.35 });
  const matStripe = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.28, metalness: 0.18 });
  const matSeat = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.65, metalness: 0.06 });
  const matChrome = new THREE.MeshStandardMaterial({ color: 0xdce4ee, roughness: 0.2, metalness: 0.85 });
  const matGlass = new THREE.MeshStandardMaterial({
    color: 0x304860,
    roughness: 0.12,
    metalness: 0.5,
    transparent: true,
    opacity: 0.78
  });

  // 圓潤流線船體
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 1.45, 10, 18), matHull);
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.18, 1.0, 0.58);
  hull.position.y = 0.34;
  hull.castShadow = true;
  g.add(hull);

  // 上層流線整流罩與裝飾條
  const deck = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 1.18, 10, 16), matStripe);
  deck.rotation.x = Math.PI / 2;
  deck.scale.set(1.1, 1.0, 0.45);
  deck.position.set(0, 0.56, -0.05);
  deck.castShadow = true;
  g.add(deck);

  // 尖流線船頭
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.78, 16), matHull);
  nose.rotation.x = Math.PI / 2;
  nose.scale.set(1.1, 0.55, 1);
  nose.position.set(0, 0.42, 1.15);
  g.add(nose);

  // 鞍座
  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.78, 8, 14), matSeat);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1.05, 1.0, 0.72);
  seat.position.set(0, 0.74, -0.25);
  g.add(seat);

  // 擋風罩
  const shield = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), matGlass);
  shield.scale.set(1.0, 0.75, 1.35);
  shield.position.set(0, 0.76, 0.52);
  g.add(shield);

  // 把手柱與握把
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.38, 10), matChrome);
  stem.rotation.x = -0.35;
  stem.position.set(0, 0.88, 0.32);
  g.add(stem);

  const handlebar = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.62, 6, 10), matSeat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.02, 0.24);
  g.add(handlebar);

  // 尾部水噴嘴
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 12), matChrome);
  jet.rotation.x = Math.PI / 2;
  jet.position.set(0, 0.32, -1.12);
  g.add(jet);

  return g;
}

/**
 * 休閒便服版莫比烏斯（平凡人生「唐」：格子襯衫夾克＋卡其長褲，1:7 成人比例）
 */
export function createCasualMobiusCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 1.01,
    proportion: 'adult',
    bodyWidthScale: 0.98,
    skinColor: 0xf4d6bf,
    tunicColor: 0x3b6384, // 湖藍格紋休閒外套
    trimColor: 0xd9a85e,
    pantsColor: 0x8f7a5e, // 卡其休閒褲
    bootColor: 0x4b3828,
    eyeColor: 0x3d74a8,
    browColor: 0xadb4bd,
    expression: 'gentle',
    isShortTunic: true,
    armorMetalness: 0.04,
    armorRoughness: 0.7
  });

  const { headGroup, cfg } = rig;
  const R = cfg.headRadius;
  const hcY = cfg.headCenterY;
  const matHair = new THREE.MeshStandardMaterial({ color: 0xcfd4dc, roughness: 0.54, metalness: 0.08 });
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.04, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    matHair
  );
  hairCap.position.set(0, hcY + R * 0.06, -R * 0.04);
  headGroup.add(hairCap);

  // 經典銀白小鬍子
  for (const side of [-1, 1]) {
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.055, R * 0.22, 6, 8), matHair);
    stache.rotation.z = Math.PI / 2 - side * 0.22;
    stache.position.set(side * R * 0.16, hcY - R * 0.26, R * 0.92);
    headGroup.add(stache);
  }

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('唐（莫比烏斯）', '#7ed4ff');
    nameplate.position.set(0, 2.28, 0);
    rig.root.add(nameplate);
  }
  return { ...rig, nameplate, name: '唐（莫比烏斯）' };
}

/**
 * 1982 小鎮餐廳店員版希爾維（綠黃復古快餐制服圍裙＋金短髮，1:7 比例）
 */
export function createDinerSylvieCharacter({ showNameplate = true } = {}) {
  const rig = buildHumanoid({
    scale: 0.97,
    proportion: 'adult',
    bodyWidthScale: 0.88,
    skinColor: 0xf9e2d2,
    tunicColor: 0x246b4c, // 復古餐廳綠制服衫
    trimColor: 0xf4c74c,  // 黃白領飾與圍裙帶
    pantsColor: 0x26282e,
    bootColor: 0x2d241e,
    eyeColor: 0x2bc47e,
    browColor: 0x6e5c38,
    expression: 'confident',
    isShortTunic: true,
    armorMetalness: 0.05,
    armorRoughness: 0.65
  });

  const { headGroup, pelvisGroup, cfg } = rig;
  const R = cfg.headRadius;
  const hcY = cfg.headCenterY;
  const torsoY = cfg.torsoY;
  const torsoR = cfg.torsoR;
  const chestGroup = pelvisGroup;
  // 淡黃色餐廳圍裙前襟
  const apron = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoR * 0.92, torsoR * 1.06, 0.56, 16, 1, true, -Math.PI * 0.35, Math.PI * 0.7),
    new THREE.MeshStandardMaterial({ color: 0xf0c954, roughness: 0.65, side: THREE.DoubleSide })
  );
  apron.position.set(0, torsoY - 0.26, 0.03);
  chestGroup.add(apron);

  // 金色短髮＋深色髮根
  const matBlonde = new THREE.MeshStandardMaterial({ color: 0xdfb958, roughness: 0.42, metalness: 0.08 });
  const matRoot = new THREE.MeshStandardMaterial({ color: 0x4a3b22, roughness: 0.5 });
  const topCap = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.06, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
    matRoot
  );
  topCap.position.set(0, hcY + R * 0.08, -R * 0.02);
  headGroup.add(topCap);

  for (let i = -3; i <= 3; i++) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.16, R * 0.92, 8, 10), matBlonde);
    const a = i * 0.44 + Math.PI;
    lock.position.set(Math.sin(a) * R * 0.85, hcY - R * 0.16, Math.cos(a) * R * 0.82);
    headGroup.add(lock);
  }

  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplate('希爾維（店員）', '#66f0a8');
    nameplate.position.set(0, 2.24, 0);
    rig.root.add(nameplate);
  }
  return { ...rig, nameplate, name: '希爾維（店員）' };
}

/**
 * =========================================================================
 * 第五章分支場景 3A：莫比烏斯的平凡生活 — 夕陽湖畔水上摩托車店（Piranha Powersports）
 * =========================================================================
 */
export function buildMobiusJetSkiWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 溫暖金色湖畔夕陽大氣
  scene.background = new THREE.Color(0xdc9a68);
  scene.fog = new THREE.FogExp2(0xe2a878, 0.011);

  const hemi = new THREE.HemisphereLight(0xffe6c4, 0x4a6670, 1.32);
  worldGroup.add(hemi);

  const sun = new THREE.DirectionalLight(0xffcf88, 1.9);
  sun.position.set(-28, 22, -34);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -36;
  sun.shadow.camera.right = 36;
  sun.shadow.camera.top = 36;
  sun.shadow.camera.bottom = -36;
  worldGroup.add(sun);

  // 夕陽火球倒映湖面
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(6.5, 24, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe49c })
  );
  sunDisc.position.set(-46, 16, -68);
  worldGroup.add(sunDisc);

  // 陸地展場柏油與草坪
  const matGround = new THREE.MeshStandardMaterial({ color: 0x627a56, roughness: 0.88 });
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0xb6afa2, roughness: 0.72 });
  const matWood = new THREE.MeshStandardMaterial({ color: 0x8a5e3b, roughness: 0.68 });
  const matShopWall = new THREE.MeshStandardMaterial({ color: 0xede6d8, roughness: 0.56 });
  const matRoofBlue = new THREE.MeshStandardMaterial({ color: 0x265f82, roughness: 0.42, metalness: 0.22 });

  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), matGround);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, -0.02, 24);
  lawn.receiveShadow = true;
  worldGroup.add(lawn);

  const showroomPad = new THREE.Mesh(new THREE.BoxGeometry(34, 0.16, 28), matConcrete);
  showroomPad.position.set(0, -0.04, 8);
  showroomPad.receiveShadow = true;
  worldGroup.add(showroomPad);

  // 波光粼粼的動態夕陽湖面（ShaderMaterial）
  const lakeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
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
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        float w1 = sin(vWorldPos.x * 0.75 + uTime * 1.9) * cos(vWorldPos.z * 0.65 - uTime * 1.4);
        float w2 = sin(vWorldPos.x * 1.6 - uTime * 2.5 + vWorldPos.z * 1.1);
        float shimmer = smoothstep(0.65, 1.0, (w1 + w2) * 0.5 + 0.5);
        vec3 deep = vec3(0.14, 0.36, 0.48);
        vec3 warm = vec3(0.92, 0.64, 0.36);
        vec3 col = mix(deep, warm, clamp(shimmer * 0.7 + (1.0 - vUv.y) * 0.42, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), lakeMat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(0, -0.22, -62);
  worldGroup.add(lake);

  // 伸入湖面的木棧碼頭（可走到湖邊欣賞水上摩托車！）
  const pier = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.24, 18), matWood);
  pier.position.set(0, 0.02, -13);
  pier.receiveShadow = true;
  worldGroup.add(pier);

  for (let z = -6; z >= -21; z -= 3.5) {
    for (const sx of [-3.1, 3.1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.35, 10), matWood);
      post.position.set(sx, 0.42, z);
      post.castShadow = true;
      worldGroup.add(post);
    }
  }

  // ===== 水上摩托車展示店建築（Piranha Powersports） =====
  const shopGroup = new THREE.Group();
  shopGroup.position.set(0, 0, 18.5);
  worldGroup.add(shopGroup);

  const mainBuilding = new THREE.Mesh(new THREE.BoxGeometry(20, 5.2, 8.5), matShopWall);
  mainBuilding.position.y = 2.6;
  mainBuilding.castShadow = true;
  mainBuilding.receiveShadow = true;
  shopGroup.add(mainBuilding);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.55, 11.4), matRoofBlue);
  awning.position.set(0, 5.35, -1.2);
  awning.castShadow = true;
  shopGroup.add(awning);

  // 大落地玻璃櫥窗
  const windowGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(14.5, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x9ad4ee, roughness: 0.12, metalness: 0.42, transparent: true, opacity: 0.65 })
  );
  windowGlass.position.set(0, 2.2, -4.28);
  windowGlass.rotation.y = Math.PI;
  shopGroup.add(windowGlass);

  // 醒目屋頂看板
  const signTex = createSignCanvas('食人魚水上摩托車專賣店', 'PIRANHA POWERSPORTS · 湖畔特賣中', {
    bg: '#165273',
    fg: '#fff7df',
    accent: '#ffbe48'
  });
  const signBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 3.2),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  signBoard.position.set(0, 7.25, -4.6);
  signBoard.rotation.y = Math.PI;
  shopGroup.add(signBoard);

  // ===== 展示場與湖畔的 4 台精緻 3D 水上摩托車 =====
  const circleColliders = [
    { x: 0, z: 18.5, radius: 6.2 }
  ];

  const jetSkiConfigs = [
    { x: -6.2, y: 0.08, z: 6.5, rotY: 0.55, primary: 0xe33a2b, stripe: 0xffffff, bob: false },
    { x: 6.4, y: 0.08, z: 5.2, rotY: -0.62, primary: 0x1e88c8, stripe: 0xffe066, bob: false },
    { x: -7.8, y: 0.08, z: -1.8, rotY: 0.95, primary: 0x26a678, stripe: 0xffffff, bob: false },
    { x: 5.2, y: -0.18, z: -15.5, rotY: -0.35, primary: 0xf08c24, stripe: 0xfff8e6, bob: true }
  ];
  const floatingSkis = [];
  jetSkiConfigs.forEach((cfg, idx) => {
    const ski = buildJetSkiMesh({ primaryColor: cfg.primary, stripeColor: cfg.stripe });
    ski.position.set(cfg.x, cfg.y, cfg.z);
    ski.rotation.y = cfg.rotY;
    worldGroup.add(ski);
    if (!cfg.bob) {
      // 展示台木架
      const trailer = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, 2.5), matWood);
      trailer.position.set(cfg.x, 0.12, cfg.z);
      trailer.rotation.y = cfg.rotY;
      worldGroup.add(trailer);
      circleColliders.push({ x: cfg.x, z: cfg.z, radius: 1.55 });
    } else {
      floatingSkis.push({ mesh: ski, baseY: cfg.y, phase: idx * 1.4 });
    }
  });

  // 湖畔圓潤樹木點綴
  const matTrunk = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.82 });
  const matLeaf = new THREE.MeshStandardMaterial({ color: 0x3b7a48, roughness: 0.72 });
  for (const pos of [[-16, 4], [-18, 14], [16, 3], [18, 13], [-14, -4], [14, -4]]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 3.2, 10), matTrunk);
    trunk.position.set(pos[0], 1.6, pos[1]);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 14), matLeaf);
    crown.position.set(pos[0], 4.0, pos[1]);
    crown.scale.set(1.1, 0.85, 1.1);
    worldGroup.add(trunk, crown);
    circleColliders.push({ x: pos[0], z: pos[1], radius: 1.1 });
  }

  const resolveMovement = (pos, radius = 0.45) => {
    // 允許走上木棧碼頭 (x ∈ [-3, 3], z ∈ [-21.5, -5]) 或陸地展場 (x ∈ [-17, 17], z ∈ [-5.2, 14])
    if (pos.z < -5.2) {
      pos.x = Math.max(-2.9, Math.min(2.9, pos.x));
      pos.z = Math.max(-21.2, pos.z);
    } else {
      pos.x = Math.max(-16.5, Math.min(16.5, pos.x));
      pos.z = Math.min(13.8, pos.z);
    }
    pos.y = 0;

    for (const c of circleColliders) {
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
    return pos;
  };

  const update = (dt, t) => {
    lakeMat.uniforms.uTime.value = t;
    for (const fs of floatingSkis) {
      fs.mesh.position.y = fs.baseY + Math.sin(t * 2.1 + fs.phase) * 0.09;
      fs.mesh.rotation.z = Math.sin(t * 1.7 + fs.phase) * 0.04;
    }
  };

  return {
    worldGroup,
    resolveMovement,
    update,
    landmarks: {
      lokiSpawn: new THREE.Vector3(0, 0, -2.5),
      mobiusPos: new THREE.Vector3(1.8, 0, 7.6),
      jetskiLookPos: new THREE.Vector3(5.2, 0.5, -15.5)
    }
  };
}

/**
 * =========================================================================
 * 第五章分支場景 3B：希爾維的平凡生活 — 1982 布羅克斯頓小鎮復古餐廳
 * =========================================================================
 */
export function buildSylvieDinerWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 溫馨 80 年代小鎮暮色暖光
  scene.background = new THREE.Color(0x221b30);
  scene.fog = new THREE.FogExp2(0x281e36, 0.014);

  const hemi = new THREE.HemisphereLight(0xffe2b8, 0x3b2c44, 1.15);
  worldGroup.add(hemi);

  const warmInterior = new THREE.PointLight(0xffd286, 22, 34, 1.3);
  warmInterior.position.set(0, 4.6, -2);
  worldGroup.add(warmInterior);

  const neonGlow = new THREE.PointLight(0xff5a6e, 14, 26, 1.3);
  neonGlow.position.set(0, 6.2, 9.5);
  worldGroup.add(neonGlow);

  // 黑白棋盤餐廳地磚 CanvasTexture
  const checkCanvas = document.createElement('canvas');
  checkCanvas.width = 256;
  checkCanvas.height = 256;
  const ctx = checkCanvas.getContext('2d');
  ctx.fillStyle = '#f2ece0';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#2d3138';
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if ((x + y) % 2 === 0) ctx.fillRect(x * 64, y * 64, 64, 64);
    }
  }
  const checkTex = new THREE.CanvasTexture(checkCanvas);
  checkTex.colorSpace = THREE.SRGBColorSpace;
  checkTex.wrapS = THREE.RepeatWrapping;
  checkTex.wrapT = THREE.RepeatWrapping;
  checkTex.repeat.set(9, 7);

  const matCheckFloor = new THREE.MeshStandardMaterial({ map: checkTex, roughness: 0.36, metalness: 0.08 });
  const matCreamWall = new THREE.MeshStandardMaterial({ color: 0xf0e4ce, roughness: 0.54 });
  const matTealTrim = new THREE.MeshStandardMaterial({ color: 0x2a7d6d, roughness: 0.38, metalness: 0.16 });
  const matRedVinyl = new THREE.MeshStandardMaterial({ color: 0xc22b32, roughness: 0.32, metalness: 0.12 });
  const matChrome = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.18, metalness: 0.88 });
  const matTableTop = new THREE.MeshStandardMaterial({ color: 0xf6f0e2, roughness: 0.3 });
  const matAsphalt = new THREE.MeshStandardMaterial({ color: 0x2c2b34, roughness: 0.88 });

  // 屋外停車場地面
  const outsideGround = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), matAsphalt);
  outsideGround.rotation.x = -Math.PI / 2;
  outsideGround.position.y = -0.06;
  worldGroup.add(outsideGround);

  // 餐廳室內地板（寬 22m × 深 16m）
  const dinerFloor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.14, 16), matCheckFloor);
  dinerFloor.position.set(0, -0.04, -2);
  dinerFloor.receiveShadow = true;
  worldGroup.add(dinerFloor);

  // 餐廳後牆、左右牆與天花板（前門大開方便從門外走入）
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(22.4, 5.4, 0.4), matCreamWall);
  backWall.position.set(0, 2.7, -10.1);
  worldGroup.add(backWall);

  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(22.2, 0.55, 0.48), matTealTrim);
  backTrim.position.set(0, 1.25, -10.0);
  worldGroup.add(backTrim);

  for (const sx of [-11.1, 11.1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.4, 16.4), matCreamWall);
    wall.position.set(sx, 2.7, -2);
    worldGroup.add(wall);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.45, 17.2), matTealTrim);
  roof.position.set(0, 5.5, -2);
  worldGroup.add(roof);

  // 屋頂發光復古霓虹看板
  const dinerSignTex = createSignCanvas('1982 布羅克斯頓小鎮餐廳', 'BROXTON DINER · 24H 營業中', {
    bg: '#8a1e28',
    fg: '#fff2c2',
    accent: '#ffcf54'
  });
  const dinerSign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 3.0),
    new THREE.MeshBasicMaterial({ map: dinerSignTex, side: THREE.DoubleSide })
  );
  dinerSign.position.set(0, 7.2, 6.6);
  worldGroup.add(dinerSign);

  const circleColliders = [];

  // ===== 弧形點餐吧台＋高腳轉椅＋復古收銀機與派櫃 =====
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.05, 1.25), matTealTrim);
  counterBase.position.set(0, 0.52, -5.6);
  counterBase.castShadow = true;
  worldGroup.add(counterBase);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.14, 1.55), matTableTop);
  counterTop.position.set(0, 1.1, -5.6);
  worldGroup.add(counterTop);
  for (let cx = -5; cx <= 5; cx += 2.5) {
    circleColliders.push({ x: cx, z: -5.6, radius: 1.05 });
  }

  // 吧台高腳紅椅
  for (let x = -4.6; x <= 4.6; x += 1.85) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.72, 10), matChrome);
    leg.position.set(x, 0.36, -4.35);
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.14, 16), matRedVinyl);
    cushion.position.set(x, 0.75, -4.35);
    worldGroup.add(leg, cushion);
  }

  // 吧台上玻璃派罩與金黃蘋果派
  const piePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 18), matChrome);
  piePlate.position.set(-2.4, 1.2, -5.5);
  const pieDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, roughness: 0.08 })
  );
  pieDome.position.set(-2.4, 1.22, -5.5);
  worldGroup.add(piePlate, pieDome);

  // 左右兩側紅白沙發卡座與餐桌
  for (const side of [-1, 1]) {
    for (const bz of [-1.2, 2.8]) {
      const bx = side * 7.6;
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.35), matTableTop);
      tbl.position.set(bx, 0.85, bz);
      const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.25, 0.82, 10), matChrome);
      tblLeg.position.set(bx, 0.41, bz);
      worldGroup.add(tbl, tblLeg);

      for (const dz of [-1.05, 1.05]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.48, 0.72), matRedVinyl);
        seat.position.set(bx, 0.24, bz + dz);
        const back = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.92, 0.22), matRedVinyl);
        back.position.set(bx, 0.68, bz + dz * 1.3);
        worldGroup.add(seat, back);
      }
      circleColliders.push({ x: bx, z: bz, radius: 1.55 });
    }
  }

  // 復古發光點唱機（Jukebox）
  const jukebox = new THREE.Group();
  jukebox.position.set(-9.4, 0, -8.4);
  const jbBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.15, 10, 16), matRedVinyl);
  jbBody.position.y = 1.08;
  const jbArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.08, 10, 20, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xffe47a, emissive: 0xff9e2c, emissiveIntensity: 1.5 })
  );
  jbArch.position.set(0, 1.52, 0.56);
  jukebox.add(jbBody, jbArch);
  worldGroup.add(jukebox);

  // 門外復古街燈
  for (const lx of [-8.5, 8.5]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.8, 10), matChrome);
    pole.position.set(lx, 2.9, 10.2);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe8a6 })
    );
    bulb.position.set(lx, 5.9, 10.2);
    worldGroup.add(pole, bulb);
  }

  const resolveMovement = (pos, radius = 0.45) => {
    pos.x = Math.max(-10.2, Math.min(10.2, pos.x));
    pos.z = Math.max(-4.1, Math.min(11.5, pos.z));
    pos.y = 0;

    for (const c of circleColliders) {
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
    return pos;
  };

  const update = (dt, t) => {
    neonGlow.intensity = 12.5 + Math.sin(t * 4.5) * 2.2;
  };

  return {
    worldGroup,
    resolveMovement,
    update,
    landmarks: {
      lokiSpawn: new THREE.Vector3(0, 0, 8.8),
      sylviePos: new THREE.Vector3(0, 0, -6.9),
      counterTalkPos: new THREE.Vector3(0, 0, -3.5)
    }
  };
}
