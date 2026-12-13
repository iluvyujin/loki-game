import * as THREE from 'three';

const PROLOGUE_LINES = [
  {
    tag: '序章 · 約頓海姆',
    text: '千年前，約頓海姆的寒冬永無止盡，凜冽冰風席捲著無垠的冰岩荒原。'
  },
  {
    tag: '序章 · 約頓海姆',
    text: '冰霜巨人王勞菲得了一名幼子——但這孩子身形瘦小，遠不及同族的巨碩與威武。'
  },
  {
    tag: '序章 · 冰封神殿',
    text: '被族人視為恥辱的嬰孩，被悄悄藏進寒冰神殿最深處，孤零零地留給風雪與寂靜。'
  },
  {
    tag: '序章 · 戰後廢墟',
    text: '直到阿斯嘉與約頓海姆的大戰落幕，眾神之父奧丁踏入殘破的冰殿，聽見了微弱的啼哭。'
  },
  {
    tag: '序章 · 命運轉折',
    text: '當奧丁俯身將嬰孩抱入懷中，一抹溫潤金光流過，冰藍的肌膚悄然化作阿斯嘉人的模樣。'
  },
  {
    tag: '序章 · 歸途阿斯嘉',
    text: '奧丁將他帶回金色神域，賜名為「洛基」。從此，冰霜之子在金宮的陰影裡悄然長大……'
  }
];

/**
 * 約頓海姆 3D 序章場景與逐句電影字幕控制器
 */
export class PrologueController {
  constructor(ui, onFinish) {
    this.ui = ui;
    this.onFinish = onFinish;
    this.active = false;
    this.lineIndex = 0;
    this.lineTimer = 0;
    this.lineDuration = 4.8;
    this.elapsed = 0;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x071324);
    this.scene.fog = new THREE.FogExp2(0x0b1f3a, 0.032);

    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 160);
    this.camera.position.set(0, 4.2, 22);

    this._buildJotunheimScene();
  }

  _buildJotunheimScene() {
    // 冰冷極光感燈光
    const hemi = new THREE.HemisphereLight(0x88ccff, 0x10203a, 1.1);
    this.scene.add(hemi);

    const moonLight = new THREE.DirectionalLight(0xbce4ff, 1.5);
    moonLight.position.set(-14, 24, 10);
    this.scene.add(moonLight);

    const casketGlow = new THREE.PointLight(0x4ad4ff, 6, 26, 1.5);
    casketGlow.position.set(0, 2.8, -6);
    this.scene.add(casketGlow);
    this.casketGlow = casketGlow;

    // 奧丁降臨時的遠方暖金微光（後半段漸強）
    const odinGoldLight = new THREE.PointLight(0xffcb66, 0.1, 32, 1.4);
    odinGoldLight.position.set(0, 5.5, -2);
    this.scene.add(odinGoldLight);
    this.odinGoldLight = odinGoldLight;

    // 平滑起伏冰原地面
    const groundGeo = new THREE.CircleGeometry(75, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1c3d62,
      roughness: 0.32,
      metalness: 0.25
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    this.scene.add(ground);

    // 圓潤光滑的寒冰神殿石階與祭壇
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x62a8db,
      roughness: 0.22,
      metalness: 0.18
    });
    const deepIceMat = new THREE.MeshStandardMaterial({
      color: 0x2c5c8a,
      roughness: 0.35,
      metalness: 0.22
    });

    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(
        new THREE.CylinderGeometry(7.2 - i * 1.4, 7.6 - i * 1.4, 0.55, 32),
        deepIceMat
      );
      step.position.set(0, 0.275 + i * 0.52, -6);
      this.scene.add(step);
    }

    // 寒冰光球／嬰孩繈褓意象光點
    const cradlePedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.35, 1.1, 24),
      iceMat
    );
    cradlePedestal.position.set(0, 2.05, -6);
    this.scene.add(cradlePedestal);

    const cradleOrbMat = new THREE.MeshStandardMaterial({
      color: 0xa8eaff,
      emissive: 0x3ec2ff,
      emissiveIntensity: 1.4,
      roughness: 0.18,
      metalness: 0.1
    });
    this.cradleOrb = new THREE.Mesh(new THREE.SphereGeometry(0.58, 28, 28), cradleOrbMat);
    this.cradleOrb.position.set(0, 2.95, -6);
    this.scene.add(this.cradleOrb);

    // 兩側宏偉圓弧冰柱與冰川輪廓
    const spireConfigs = [
      [-12, -14, 16, 2.2, 0.15],
      [12, -14, 17, 2.4, -0.14],
      [-18, -4, 13, 2.6, 0.1],
      [18, -5, 14, 2.5, -0.11],
      [-9, -24, 22, 3.0, 0.08],
      [9, -24, 21, 2.9, -0.09],
      [-23, -18, 19, 3.2, 0.18],
      [23, -18, 20, 3.1, -0.16],
      [-6, -30, 26, 3.4, 0.04],
      [6, -30, 25, 3.3, -0.05]
    ];

    spireConfigs.forEach(([x, z, h, r, tilt]) => {
      const spire = new THREE.Mesh(
        new THREE.CapsuleGeometry(r * 0.55, h, 10, 18),
        iceMat
      );
      spire.position.set(x, h * 0.42, z);
      spire.rotation.z = tilt;
      this.scene.add(spire);
    });

    // 遠景極光光環
    const auroraMat = new THREE.MeshBasicMaterial({
      color: 0x45d8c8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide
    });
    this.aurora = new THREE.Mesh(new THREE.TorusGeometry(28, 1.4, 16, 64, Math.PI), auroraMat);
    this.aurora.position.set(0, 10, -28);
    this.aurora.rotation.z = 0.06;
    this.scene.add(this.aurora);

    // 漫天細雪粒子
    const snowCount = 650;
    const positions = new Float32Array(snowCount * 3);
    this.snowSpeeds = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 56;
      positions[i * 3 + 1] = Math.random() * 24;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 50 - 6;
      this.snowSpeeds[i] = 1.1 + Math.random() * 1.6;
    }

    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xdff5ff,
      size: 0.2,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.scene.add(this.snowPoints);
  }

  start() {
    this.active = true;
    this.lineIndex = 0;
    this.lineTimer = 0;
    this.elapsed = 0;
    this.ui.showPrologue(true);
    this._showCurrentLine();
  }

  stop() {
    this.active = false;
    this.ui.showPrologue(false);
  }

  advanceLine() {
    if (!this.active) return;
    this.lineIndex += 1;
    this.lineTimer = 0;
    if (this.lineIndex >= PROLOGUE_LINES.length) {
      this.finish();
    } else {
      this._showCurrentLine();
    }
  }

  skip() {
    if (!this.active) return;
    this.finish();
  }

  finish() {
    this.stop();
    if (this.onFinish) {
      this.onFinish();
    }
  }

  _showCurrentLine() {
    const entry = PROLOGUE_LINES[this.lineIndex];
    this.ui.setPrologueLine(entry.tag, entry.text);
  }

  onResize(width, height) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    if (!this.active) return;

    this.elapsed += dt;
    this.lineTimer += dt;
    if (this.lineTimer >= this.lineDuration) {
      this.advanceLine();
      if (!this.active) return;
    }

    // 運鏡緩慢推進冰殿祭壇
    const progress = Math.min(1, (this.lineIndex + this.lineTimer / this.lineDuration) / PROLOGUE_LINES.length);
    const camAngle = Math.sin(this.elapsed * 0.18) * 0.28;
    const dist = 21 - progress * 9.5;
    this.camera.position.set(
      Math.sin(camAngle) * dist,
      4.4 - progress * 1.1 + Math.sin(this.elapsed * 0.4) * 0.15,
      -6 + Math.cos(camAngle) * dist
    );
    this.camera.lookAt(0, 2.8, -6);

    // 後半段奧丁金光漸漸照耀嬰孩光球
    const goldBlend = Math.max(0, (progress - 0.55) / 0.45);
    this.odinGoldLight.intensity = goldBlend * 9.5;
    this.casketGlow.intensity = 5.5 + Math.sin(this.elapsed * 2.4) * 0.8;
    this.cradleOrb.position.y = 2.95 + Math.sin(this.elapsed * 1.8) * 0.14;
    this.cradleOrb.material.color.setRGB(
      0.66 + goldBlend * 0.34,
      0.92 - goldBlend * 0.08,
      1.0 - goldBlend * 0.45
    );
    this.cradleOrb.material.emissive.setRGB(
      0.24 + goldBlend * 0.72,
      0.76 - goldBlend * 0.04,
      1.0 - goldBlend * 0.65
    );

    // 極光微動
    this.aurora.rotation.y = Math.sin(this.elapsed * 0.22) * 0.12;

    // 落雪更新
    const posAttr = this.snowPoints.geometry.getAttribute('position');
    const arr = posAttr.array;
    for (let i = 0; i < this.snowSpeeds.length; i++) {
      const idx = i * 3;
      arr[idx] += Math.sin(this.elapsed * 0.8 + i) * 0.45 * dt;
      arr[idx + 1] -= this.snowSpeeds[i] * dt;
      if (arr[idx + 1] < 0) {
        arr[idx + 1] = 22 + Math.random() * 3;
        arr[idx] = (Math.random() - 0.5) * 56;
      }
    }
    posAttr.needsUpdate = true;
  }

  render(renderer) {
    if (!this.active) return;
    renderer.render(this.scene, this.camera);
  }
}
