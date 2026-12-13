import * as THREE from 'three';
import {
  animateHumanoidWalk,
  createAdultLokiCharacter,
  createFrostGiantCharacter
} from './characters.js';

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * =========================================================================
 * 戰鬥視覺特效管理器（刀光弧、念力震波、預警圈／扇形／直線、閃電柱、浮動傷害字、命中停頓）
 * =========================================================================
 */
export class CombatVFX {
  constructor(scene) {
    this.scene = scene;
    this.bursts = [];
    this.rings = [];
    this.slashes = [];
    this.warnings = [];
    this.bolts = [];
    this.floatingTexts = [];
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
  }

  triggerHitstop(duration = 0.06, shake = 0.22) {
    this.hitstopTimer = Math.max(this.hitstopTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, shake);
  }

  spawnFloatingText(pos, text, color = '#52ffbb') {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 84;
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 34px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(6, 10, 16, 0.92)';
    ctx.lineWidth = 7;
    ctx.strokeText(text, 160, 42);
    ctx.fillStyle = color;
    ctx.fillText(text, 160, 42);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(pos.x, pos.y + 2.35, pos.z);
    sprite.scale.set(2.3, 0.62, 1);
    sprite.renderOrder = 20;
    this.scene.add(sprite);
    this.floatingTexts.push({ sprite, mat, tex, age: 0, duration: 0.95 });
  }

  spawnBurst(pos, colorHex = 0x46f0a4, count = 14, speedScale = 1.0) {
    const group = new THREE.Group();
    group.position.copy(pos);
    this.scene.add(group);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
    const particles = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.08 + Math.random() * 0.06, 8, 8), mat);
      const a = Math.random() * Math.PI * 2;
      const spd = (1.5 + Math.random() * 3.2) * speedScale;
      const vy = (1.2 + Math.random() * 2.8) * speedScale;
      group.add(m);
      particles.push({ mesh: m, vx: Math.cos(a) * spd, vy, vz: Math.sin(a) * spd });
    }
    this.bursts.push({ group, mat, particles, age: 0, duration: 0.65 });
  }

  spawnShockwave(pos, maxRadius = 5.5, colorHex = 0x46f0a4, duration = 0.45) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.9, 36), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, (pos.y || 0) + 0.09, pos.z);
    this.scene.add(mesh);
    this.rings.push({ mesh, mat, maxRadius, age: 0, duration });
  }

  spawnSlashArc(pos, yaw, comboStep = 0, isCrit = false) {
    const mat = new THREE.MeshBasicMaterial({
      color: isCrit ? 0xffe46b : comboStep === 2 ? 0x52ffbc : 0x3be898,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const radius = comboStep === 2 ? 2.15 : 1.75;
    const arcLen = comboStep === 2 ? Math.PI * 1.45 : Math.PI * 0.88;
    const geo = new THREE.RingGeometry(radius * 0.58, radius, 24, 1, -arcLen * 0.5, arcLen);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, 1.24, pos.z);
    mesh.rotation.y = yaw - Math.PI / 2;
    if (comboStep === 0) mesh.rotation.z = 0.24;
    if (comboStep === 1) mesh.rotation.z = -0.24;
    this.scene.add(mesh);
    this.slashes.push({ mesh, mat, age: 0, duration: 0.22, spin: comboStep === 2 ? 9.5 : 4.0 });
  }

  /**
   * 圓形地面攻擊預警圈（索爾雷電範圍攻擊用）
   */
  spawnCircleWarning(pos, radius, duration, colorHex = 0xff4c5b) {
    const group = new THREE.Group();
    group.position.set(pos.x, 0.07, pos.z);

    const outerMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const outer = new THREE.Mesh(new THREE.RingGeometry(radius - 0.14, radius, 36), outerMat);
    outer.rotation.x = -Math.PI / 2;
    group.add(outer);

    const fillMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), fillMat);
    fill.rotation.x = -Math.PI / 2;
    fill.scale.setScalar(0.05);
    group.add(fill);

    this.scene.add(group);
    const entry = { group, fill, outerMat, fillMat, age: 0, duration, cancelled: false };
    this.warnings.push(entry);
    return entry;
  }

  /**
   * 扇形近戰預警區（冰霜巨人／索爾揮擊用）
   */
  spawnConeWarning(origin, yaw, radius, halfAngle, duration, colorHex = 0xff4b5c) {
    const group = new THREE.Group();
    group.position.set(origin.x, 0.06, origin.z);
    group.rotation.y = yaw;

    const fillMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const geo = new THREE.CircleGeometry(radius, 24, Math.PI / 2 - halfAngle, halfAngle * 2);
    geo.rotateX(-Math.PI / 2);
    const fill = new THREE.Mesh(geo, fillMat);
    fill.rotation.y = Math.PI;
    fill.scale.setScalar(0.15);
    group.add(fill);

    this.scene.add(group);
    const entry = { group, fill, outerMat: null, fillMat, age: 0, duration, cancelled: false };
    this.warnings.push(entry);
    return entry;
  }

  /**
   * 直線軌道預警帶（索爾錘子投擲用）
   */
  spawnLineWarning(origin, yaw, length, width, duration, colorHex = 0xffa042) {
    const group = new THREE.Group();
    group.position.set(origin.x, 0.07, origin.z);
    group.rotation.y = yaw;

    const fillMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const planeGeo = new THREE.PlaneGeometry(width, length);
    planeGeo.rotateX(-Math.PI / 2);
    const fill = new THREE.Mesh(planeGeo, fillMat);
    fill.position.z = length * 0.5;
    group.add(fill);

    this.scene.add(group);
    const entry = { group, fill, outerMat: null, fillMat, age: 0, duration, cancelled: false, isLine: true };
    this.warnings.push(entry);
    return entry;
  }

  spawnLightningBolt(pos) {
    const group = new THREE.Group();
    group.position.set(pos.x, 0, pos.z);

    const matCore = new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.96 });
    const matGlow = new THREE.MeshBasicMaterial({ color: 0x4cc8ff, transparent: true, opacity: 0.55 });

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 26, 12), matCore);
    bolt.position.y = 13;
    group.add(bolt);

    const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 26, 14), matGlow);
    halo.position.y = 13;
    group.add(halo);

    this.scene.add(group);
    this.bolts.push({ group, matCore, matGlow, age: 0, duration: 0.35 });
    this.spawnShockwave(pos, 3.6, 0x6ce2ff, 0.4);
    this.spawnBurst(new THREE.Vector3(pos.x, 0.6, pos.z), 0x8ef0ff, 14, 1.25);
  }

  clearAll() {
    for (const b of this.bursts) this.scene.remove(b.group);
    for (const r of this.rings) this.scene.remove(r.mesh);
    for (const s of this.slashes) this.scene.remove(s.mesh);
    for (const w of this.warnings) this.scene.remove(w.group);
    for (const lt of this.bolts) this.scene.remove(lt.group);
    for (const ft of this.floatingTexts) {
      this.scene.remove(ft.sprite);
      ft.tex.dispose();
    }
    this.bursts = [];
    this.rings = [];
    this.slashes = [];
    this.warnings = [];
    this.bolts = [];
    this.floatingTexts = [];
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
  }

  update(dt) {
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.4);
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      const t = b.age / b.duration;
      if (t >= 1) {
        this.scene.remove(b.group);
        this.bursts.splice(i, 1);
        continue;
      }
      b.mat.opacity = 1 - t;
      for (const p of b.particles) {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy -= 5.8 * dt;
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      const t = r.age / r.duration;
      if (t >= 1) {
        this.scene.remove(r.mesh);
        this.rings.splice(i, 1);
        continue;
      }
      const s = 0.5 + t * r.maxRadius;
      r.mesh.scale.set(s, s, 1);
      r.mat.opacity = (1 - t) * 0.85;
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.age += dt;
      const t = s.age / s.duration;
      if (t >= 1) {
        this.scene.remove(s.mesh);
        this.slashes.splice(i, 1);
        continue;
      }
      s.mesh.rotation.y += s.spin * dt;
      s.mat.opacity = (1 - t) * 0.9;
    }

    for (let i = this.warnings.length - 1; i >= 0; i--) {
      const w = this.warnings[i];
      w.age += dt;
      const t = Math.min(1, w.age / w.duration);
      if (w.cancelled || w.age >= w.duration) {
        this.scene.remove(w.group);
        this.warnings.splice(i, 1);
        continue;
      }
      if (!w.isLine) {
        w.fill.scale.setScalar(0.1 + t * 0.9);
      } else {
        w.fillMat.opacity = 0.25 + Math.sin(t * Math.PI * 6) * 0.14 + t * 0.22;
      }
    }

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const lt = this.bolts[i];
      lt.age += dt;
      const t = lt.age / lt.duration;
      if (t >= 1) {
        this.scene.remove(lt.group);
        this.bolts.splice(i, 1);
        continue;
      }
      lt.matCore.opacity = 1 - t;
      lt.matGlow.opacity = (1 - t) * 0.6;
      const sx = 1 - t * 0.65;
      lt.group.scale.set(sx, 1, sx);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.age += dt;
      const t = ft.age / ft.duration;
      if (t >= 1) {
        this.scene.remove(ft.sprite);
        ft.tex.dispose();
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.sprite.position.y += dt * 1.35;
      ft.mat.opacity = t > 0.6 ? (1 - t) / 0.4 : 1;
    }
  }
}

/**
 * =========================================================================
 * 成人洛基控制器（第二章全技能：1=完整分身+換位, 2=變形守衛, 3=隱形+背刺, Q=念力, F=匕首連段）
 * =========================================================================
 */
export class Chapter2Player {
  constructor(lokiChar, camera, domElement, world, vfx, sound, ui) {
    this.loki = lokiChar;
    this.camera = camera;
    this.domElement = domElement;
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;
    this.ui = ui;

    this.position = new THREE.Vector3();
    this.yaw = Math.PI;
    this.elapsed = 0;

    // 玩家血量
    this.maxHp = 100;
    this.hp = 100;
    this.invulnTimer = 0;
    this.knockVel = new THREE.Vector3();

    // 第三人稱旋轉相機（配合正常成人比例高度）
    this.camYaw = Math.PI;
    this.camPitch = 0.36;
    this.camDist = 7.6;
    this.isDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.cutsceneCam = null;

    this.keys = { w: false, a: false, s: false, d: false, shift: false };

    // 技能 1：完整分身（行走誘餌＋再按換位）
    this.clone = null; // { rig, pos, yaw, timer, maxTimer, swapped }
    this.cloneCd = 0;
    this.cloneMaxCd = 5.5;
    this.swapBonusTimer = 0;

    // 技能 2：變形守衛
    this.disguiseCd = 0;
    this.disguiseMaxCd = 2.0;

    // 技能 3：隱形＋匕首背刺
    this.invisTimer = 0;
    this.invisDuration = 4.5;
    this.invisCd = 0;
    this.invisMaxCd = 7.5;

    // 技能 Q：念力
    this.tkCd = 0;
    this.tkMaxCd = 5.0;

    // 技能 F：匕首攻擊連段
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.attackCd = 0;
    this.attackMaxCd = 0.28;

    // 外部回呼
    this.getEnemies = () => [];
    this.getBoss = () => null;
    this.onBackstab = null;
    this.onCloneSwap = null;
    this.onDisguiseToggle = null;
    this.onPlayerDeath = null;

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onWheel = this._onWheel.bind(this);
    this._bindMouse();
  }

  _bindMouse() {
    this.domElement.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.domElement.addEventListener('wheel', this._onWheel, { passive: true });
  }

  dispose() {
    this.domElement.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.domElement.removeEventListener('wheel', this._onWheel);
    this.clearClone();
  }

  _onPointerDown(e) {
    if (e.button !== 0 && e.button !== 2) return;
    this.isDragging = true;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    this.domElement.classList.add('dragging');
  }

  _onPointerMove(e) {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastMouseX;
    const dy = e.clientY - this.lastMouseY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    this.camYaw -= dx * 0.0062;
    this.camPitch = Math.max(0.18, Math.min(1.12, this.camPitch + dy * 0.0052));
  }

  _onPointerUp() {
    this.isDragging = false;
    this.domElement.classList.remove('dragging');
  }

  _onWheel(e) {
    this.camDist = Math.max(4.6, Math.min(12.0, this.camDist + e.deltaY * 0.0045));
  }

  setKey(code, pressed) {
    if (code === 'KeyW' || code === 'ArrowUp') this.keys.w = pressed;
    if (code === 'KeyS' || code === 'ArrowDown') this.keys.s = pressed;
    if (code === 'KeyA' || code === 'ArrowLeft') this.keys.a = pressed;
    if (code === 'KeyD' || code === 'ArrowRight') this.keys.d = pressed;
    if (code === 'ShiftLeft' || code === 'ShiftRight') this.keys.shift = pressed;
  }

  clearKeys() {
    this.keys.w = false;
    this.keys.a = false;
    this.keys.s = false;
    this.keys.d = false;
    this.keys.shift = false;
    this.isDragging = false;
    this.domElement.classList.remove('dragging');
  }

  reset(spawnPos, yaw = Math.PI) {
    this.clearClone();
    this.position.copy(spawnPos);
    this.yaw = yaw;
    this.camYaw = yaw;
    this.camPitch = 0.36;
    this.camDist = 7.6;
    this.loki.root.position.copy(this.position);
    this.loki.root.rotation.y = this.yaw;
    this.hp = this.maxHp;
    this.invulnTimer = 0.6;
    this.knockVel.set(0, 0, 0);
    this.cutsceneCam = null;
    this.cloneCd = 0;
    this.swapBonusTimer = 0;
    this.disguiseCd = 0;
    this.invisTimer = 0;
    this.invisCd = 0;
    this.tkCd = 0;
    this.attackCd = 0;
    this.comboStep = 0;
    this.loki.setInvisible(false);
    this.loki.setDisguised(false);
    this.loki.setSitting(false);
    this.clearKeys();
  }

  get isInvisible() {
    return this.invisTimer > 0;
  }

  get isDisguised() {
    return this.loki.isDisguised;
  }

  clearClone() {
    if (this.clone) {
      if (this.clone.rig.root.parent) {
        this.clone.rig.root.parent.remove(this.clone.rig.root);
      }
      this.clone = null;
    }
  }

  /**
   * 技能 1：完整分身（召喚會走動的分身吸引敵人；分身存在時再按 1 瞬間換位！）
   */
  castCloneOrSwap(scene) {
    if (this.clone) {
      // 瞬間換位！
      const oldPlayerPos = this.position.clone();
      const oldClonePos = this.clone.pos.clone();

      this.position.copy(oldClonePos);
      this.world.resolveMovement(this.position, 0.5);
      this.loki.root.position.copy(this.position);

      this.clone.pos.copy(oldPlayerPos);
      this.clone.rig.root.position.copy(oldPlayerPos);
      this.clone.timer = Math.min(this.clone.timer, 1.35);
      this.clone.swapped = true;

      this.vfx.spawnShockwave(oldPlayerPos, 2.4, 0x46f0a4, 0.35);
      this.vfx.spawnShockwave(this.position, 2.8, 0xffe074, 0.38);
      this.vfx.spawnBurst(new THREE.Vector3(this.position.x, 1.0, this.position.z), 0x46f0a4, 16);
      this.vfx.spawnFloatingText(this.position, '幻影換位！', '#68ffbe');
      this.sound.playCloneSwap();

      // 換位後自動轉向最近目標並給 2.2 秒背刺增傷窗口
      this.swapBonusTimer = 2.2;
      this._faceNearestThreat(10.0);
      this.cloneCd = this.cloneMaxCd;

      if (this.onCloneSwap) this.onCloneSwap();
      return true;
    }

    if (this.cloneCd > 0) return false;
    if (this.isDisguised) this.loki.setDisguised(false);

    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const spawnPos = this.position.clone().addScaledVector(forward, 2.4);
    this.world.resolveMovement(spawnPos, 0.5);

    const cloneRig = createAdultLokiCharacter({ isClone: true });
    cloneRig.root.position.copy(spawnPos);
    cloneRig.root.rotation.y = this.yaw;
    scene.add(cloneRig.root);

    this.clone = {
      rig: cloneRig,
      pos: spawnPos,
      yaw: this.yaw,
      timer: 8.5,
      maxTimer: 8.5,
      swapped: false
    };

    this.vfx.spawnShockwave(spawnPos, 2.2, 0x46f0a4, 0.36);
    this.vfx.spawnBurst(new THREE.Vector3(spawnPos.x, 1.0, spawnPos.z), 0x52ffbc, 16);
    this.sound.playCloneSummon();
    return true;
  }

  /**
   * 技能 2：變形他人（變成阿斯嘉守衛外觀混入，守衛不警戒）
   */
  toggleDisguise(forceOff = false) {
    if (forceOff) {
      if (!this.isDisguised) return false;
      this.loki.setDisguised(false);
      this.vfx.spawnBurst(new THREE.Vector3(this.position.x, 1.0, this.position.z), 0x46f0a4, 14);
      this.sound.playDisguise(false);
      return true;
    }

    if (!this.isDisguised && this.disguiseCd > 0) return false;
    const next = !this.isDisguised;
    if (next && this.invisTimer > 0) {
      this.invisTimer = 0;
      this.loki.setInvisible(false);
    }
    this.loki.setDisguised(next);
    if (!next) this.disguiseCd = this.disguiseMaxCd;

    this.vfx.spawnBurst(new THREE.Vector3(this.position.x, 1.0, this.position.z), next ? 0xffd76e : 0x46f0a4, 16);
    this.vfx.spawnShockwave(this.position, 2.0, next ? 0xffd76e : 0x46f0a4, 0.34);
    this.sound.playDisguise(next);
    if (this.onDisguiseToggle) this.onDisguiseToggle(next);
    return true;
  }

  /**
   * 技能 3：隱形＋匕首（隱形 4.5 秒，期間以 F 攻擊觸發高傷背刺！）
   */
  castInvisibility() {
    if (this.invisTimer > 0 || this.invisCd > 0) return false;
    if (this.isDisguised) this.loki.setDisguised(false);

    this.invisTimer = this.invisDuration;
    this.invisCd = this.invisMaxCd;
    this.loki.setInvisible(true);
    this.vfx.spawnBurst(new THREE.Vector3(this.position.x, 1.0, this.position.z), 0x8ef7d2, 18);
    this.vfx.spawnShockwave(this.position, 2.2, 0x52ffbc, 0.32);
    this.sound.playInvisibility();
    return true;
  }

  /**
   * 技能 Q：念力（掀翻附近所有場景物件＋強力震開並傷害附近敵人）
   */
  castTelekinesis() {
    if (this.tkCd > 0) return false;
    if (this.isDisguised) this.loki.setDisguised(false);

    this.tkCd = this.tkMaxCd;
    this.sound.playTelekinesis();
    this.vfx.spawnShockwave(this.position, 6.8, 0x46f0a4, 0.48);
    this.vfx.spawnShockwave(this.position, 4.4, 0xffe074, 0.36);
    this.vfx.spawnBurst(new THREE.Vector3(this.position.x, 1.0, this.position.z), 0x52ffbc, 22, 1.3);
    this.vfx.triggerHitstop(0.045, 0.28);

    // 掀翻附近物理道具！
    let flippedCount = 0;
    const props = this.world.flippableProps || [];
    for (const p of props) {
      const dx = p.group.position.x - this.position.x;
      const dz = p.group.position.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 8.8) {
        const inv = 1 / (dist || 0.01);
        const power = 7.5 + (1 - dist / 8.8) * 6.0;
        p.vel.set(dx * inv * power, 6.8 + Math.random() * 2.5, dz * inv * power);
        p.angVel.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
        p.activePhysics = true;
        flippedCount += 1;
      }
    }

    // 震退並傷害附近冰霜巨人
    let hitCount = 0;
    for (const enemy of this.getEnemies()) {
      if (enemy.dead) continue;
      const dx = enemy.pos.x - this.position.x;
      const dz = enemy.pos.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 6.8) {
        const pushDir = new THREE.Vector3(dx, 0, dz).normalize();
        enemy.takeDamage(20, pushDir, { knockback: 11.5, stagger: 1.0, isCrit: false, label: '念力 -20' });
        hitCount += 1;
      }
    }

    // 對索爾 Boss 也能造成專注動搖＋擊退拉開距離
    const boss = this.getBoss();
    if (boss && boss.active) {
      const dx = boss.pos.x - this.position.x;
      const dz = boss.pos.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 6.8) {
        const pushDir = new THREE.Vector3(dx, 0, dz).normalize();
        boss.takeFocusDamage(10, pushDir, { isTelekinesis: true });
        hitCount += 1;
      }
    }

    if (hitCount > 0) {
      this.vfx.spawnFloatingText(this.position, '念力震盪！', '#68ffbe');
    } else if (flippedCount > 0) {
      this.vfx.spawnFloatingText(this.position, `念力掀翻 ${flippedCount} 件物品！`, '#68ffbe');
    }
    return true;
  }

  /**
   * 技能 F：雙匕首攻擊連段（三段斬擊＋隱形／繞背／換位背刺暴擊！）
   */
  castDaggerAttack() {
    if (this.attackCd > 0) return false;
    if (this.isDisguised) this.loki.setDisguised(false);

    const step = this.comboStep;
    this.comboStep = (this.comboStep + 1) % 3;
    this.comboResetTimer = 0.95;
    this.attackCd = step === 2 ? 0.42 : this.attackMaxCd;

    const wasStealth = this.invisTimer > 0;
    if (wasStealth) {
      this.invisTimer = 0;
      this.loki.setInvisible(false);
    }

    // 軟鎖定最近敵人，避免揮空
    this._faceNearestThreat(4.2);

    // 向前俐落跨步
    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    this.position.addScaledVector(forward, 0.42);
    this.world.resolveMovement(this.position, 0.5);

    this.loki.playAttackAnim(step);
    this.sound.playSlash(step);

    const baseDamage = [18, 22, 34][step];
    const range = step === 2 ? 3.55 : 3.05;
    let landedCrit = false;
    let hitAnything = false;

    // 檢測命中冰霜巨人
    for (const enemy of this.getEnemies()) {
      if (enemy.dead) continue;
      const toEnemy = new THREE.Vector3().subVectors(enemy.pos, this.position);
      toEnemy.y = 0;
      const dist = toEnemy.length();
      if (dist > range) continue;

      const dir = toEnemy.clone().normalize();
      if (step < 2 && forward.dot(dir) < 0.05 && dist > 1.3) continue;

      // 判定是否從敵人背後背刺、隱形背刺、或分身換位背刺
      const enemyForward = new THREE.Vector3(Math.sin(enemy.yaw), 0, Math.cos(enemy.yaw));
      const dirFromEnemy = new THREE.Vector3().subVectors(this.position, enemy.pos).setY(0).normalize();
      const isBehind = enemyForward.dot(dirFromEnemy) < -0.08;
      const isBackstab = wasStealth || isBehind || this.swapBonusTimer > 0;

      const finalDmg = Math.round(isBackstab ? baseDamage * 2.2 : baseDamage);
      enemy.takeDamage(finalDmg, dir, {
        knockback: step === 2 ? 7.5 : 3.2,
        stagger: isBackstab ? 0.55 : 0.24,
        isCrit: isBackstab,
        label: isBackstab ? `背刺 -${finalDmg}!` : `-${finalDmg}`
      });

      hitAnything = true;
      if (isBackstab) {
        landedCrit = true;
        this.swapBonusTimer = 0;
        if (this.onBackstab) this.onBackstab();
      }
    }

    // 檢測命中索爾 Boss（打掉專注值，不可殺死他！）
    const boss = this.getBoss();
    if (boss && boss.active) {
      const toBoss = new THREE.Vector3().subVectors(boss.pos, this.position);
      toBoss.y = 0;
      const dist = toBoss.length();
      if (dist <= range + 0.35) {
        const dir = toBoss.clone().normalize();
        if (step === 2 || forward.dot(dir) >= 0.05 || dist < 1.5) {
          const bossForward = new THREE.Vector3(Math.sin(boss.yaw), 0, Math.cos(boss.yaw));
          const dirFromBoss = new THREE.Vector3().subVectors(this.position, boss.pos).setY(0).normalize();
          const isBehind = bossForward.dot(dirFromBoss) < 0.05;
          const isBackstab = wasStealth || isBehind || this.swapBonusTimer > 0 || boss.confuseTimer > 0;

          const focusDmg = isBackstab ? (step === 2 ? 30 : 25) : 3;
          boss.takeFocusDamage(focusDmg, dir, { isBackstab });
          hitAnything = true;
          if (isBackstab) {
            landedCrit = true;
            this.swapBonusTimer = 0;
            if (this.onBackstab) this.onBackstab();
          }
        }
      }
    }

    this.vfx.spawnSlashArc(this.position, this.yaw, step, landedCrit);
    if (hitAnything) {
      this.sound.playHit(landedCrit);
      this.vfx.triggerHitstop(landedCrit ? 0.085 : 0.045, landedCrit ? 0.35 : 0.14);
    }

    return true;
  }

  _faceNearestThreat(maxDist) {
    let bestPos = null;
    let bestDist = maxDist;
    for (const enemy of this.getEnemies()) {
      if (enemy.dead) continue;
      const d = enemy.pos.distanceTo(this.position);
      if (d < bestDist) {
        bestDist = d;
        bestPos = enemy.pos;
      }
    }
    const boss = this.getBoss();
    if (boss && boss.active) {
      const d = boss.pos.distanceTo(this.position);
      if (d < bestDist) {
        bestPos = boss.pos;
      }
    }
    if (bestPos) {
      this.yaw = Math.atan2(bestPos.x - this.position.x, bestPos.z - this.position.z);
    }
  }

  takeDamage(amount, knockDir = null) {
    if (this.invulnTimer > 0 || this.hp <= 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.72;
    if (knockDir) {
      this.knockVel.copy(knockDir).multiplyScalar(6.5);
    }
    this.sound.playPlayerHurt();
    this.ui.triggerScreenFlash();
    this.vfx.triggerHitstop(0.05, 0.3);
    this.vfx.spawnFloatingText(this.position, `-${amount}`, '#ff6b72');

    if (this.hp <= 0 && this.onPlayerDeath) {
      this.onPlayerDeath();
    }
  }

  setCutsceneCamera(pos, lookAt) {
    this.cutsceneCam = { pos: pos.clone(), lookAt: lookAt.clone() };
  }

  clearCutsceneCamera() {
    this.cutsceneCam = null;
  }

  facePoint(pt) {
    const dx = pt.x - this.position.x;
    const dz = pt.z - this.position.z;
    if (dx * dx + dz * dz > 0.0001) {
      this.yaw = Math.atan2(dx, dz);
      this.loki.root.rotation.y = this.yaw;
    }
  }

  getSkillUIState() {
    return {
      cloneActive: !!this.clone,
      cloneTimer: this.clone ? this.clone.timer : 0,
      cloneCd: this.cloneCd,
      cloneMaxCd: this.cloneMaxCd,
      isDisguised: this.isDisguised,
      disguiseCd: this.disguiseCd,
      disguiseMaxCd: this.disguiseMaxCd,
      invisTimer: this.invisTimer,
      invisCd: this.invisCd,
      invisMaxCd: this.invisMaxCd,
      tkCd: this.tkCd,
      tkMaxCd: this.tkMaxCd,
      attackCd: this.attackCd,
      attackMaxCd: this.attackMaxCd,
      comboStep: this.comboStep
    };
  }

  update(dt, canMove = true) {
    this.elapsed += dt;

    // 冷卻與計時器更新
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.cloneCd > 0) this.cloneCd = Math.max(0, this.cloneCd - dt);
    if (this.swapBonusTimer > 0) this.swapBonusTimer = Math.max(0, this.swapBonusTimer - dt);
    if (this.disguiseCd > 0) this.disguiseCd = Math.max(0, this.disguiseCd - dt);
    if (this.tkCd > 0) this.tkCd = Math.max(0, this.tkCd - dt);
    if (this.attackCd > 0) this.attackCd = Math.max(0, this.attackCd - dt);
    if (this.comboResetTimer > 0) {
      this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
      if (this.comboResetTimer === 0) this.comboStep = 0;
    }

    if (this.invisTimer > 0) {
      this.invisTimer = Math.max(0, this.invisTimer - dt);
      if (this.invisTimer === 0) {
        this.loki.setInvisible(false);
        this.vfx.spawnBurst(new THREE.Vector3(this.position.x, 1.0, this.position.z), 0x52ffbc, 10);
      }
    } else if (this.invisCd > 0) {
      this.invisCd = Math.max(0, this.invisCd - dt);
    }

    // 完整分身自主行走與誘敵更新
    if (this.clone) {
      this.clone.timer -= dt;
      if (this.clone.timer <= 0) {
        this.vfx.spawnBurst(new THREE.Vector3(this.clone.pos.x, 1.0, this.clone.pos.z), 0x46f0a4, 14);
        this.clearClone();
      } else {
        // 分身會朝最近敵人走動並繞行嘲諷，若無敵人則緩步巡遊
        let targetPos = null;
        let bestDist = 18;
        for (const e of this.getEnemies()) {
          if (e.dead) continue;
          const d = e.pos.distanceTo(this.clone.pos);
          if (d < bestDist) {
            bestDist = d;
            targetPos = e.pos;
          }
        }
        const boss = this.getBoss();
        if (boss && boss.active) {
          targetPos = boss.pos;
        }

        let cloneSpeed = 0;
        if (targetPos) {
          const toT = new THREE.Vector3().subVectors(targetPos, this.clone.pos).setY(0);
          const dist = toT.length();
          if (dist > 2.4) {
            toT.normalize();
            cloneSpeed = 3.6;
            this.clone.pos.addScaledVector(toT, cloneSpeed * dt);
            this.clone.yaw = Math.atan2(toT.x, toT.z);
          } else {
            // 在敵人身邊橫向繞步保持吸引力
            const side = new THREE.Vector3(-toT.z, 0, toT.x).normalize();
            cloneSpeed = 2.6;
            this.clone.pos.addScaledVector(side, cloneSpeed * dt);
            this.clone.yaw = Math.atan2(toT.x, toT.z);
          }
        } else {
          // 自由前行繞圈
          this.clone.yaw += dt * 0.55;
          cloneSpeed = 2.6;
          this.clone.pos.x += Math.sin(this.clone.yaw) * cloneSpeed * dt;
          this.clone.pos.z += Math.cos(this.clone.yaw) * cloneSpeed * dt;
        }
        this.world.resolveMovement(this.clone.pos, 0.5);
        this.clone.rig.root.position.copy(this.clone.pos);
        this.clone.rig.root.rotation.y = this.clone.yaw;
        this.clone.rig.updateAnimation(dt, cloneSpeed, this.elapsed);
      }
    }

    // 擊退阻尼
    if (this.knockVel.lengthSq() > 0.04) {
      this.position.addScaledVector(this.knockVel, dt);
      this.world.resolveMovement(this.position, 0.5);
      this.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));
    }

    // 玩家移動
    let moveSpeed = 0;
    if (canMove && !this.loki.isSitting) {
      const fIn = (this.keys.w ? 1 : 0) - (this.keys.s ? 1 : 0);
      const rIn = (this.keys.d ? 1 : 0) - (this.keys.a ? 1 : 0);
      if (fIn !== 0 || rIn !== 0) {
        const cfX = Math.sin(this.camYaw);
        const cfZ = Math.cos(this.camYaw);
        const crX = -cfZ;
        const crZ = cfX;
        let dx = cfX * fIn + crX * rIn;
        let dz = cfZ * fIn + crZ * rIn;
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;

        moveSpeed = (this.keys.shift ? 7.6 : 5.2) * (this.isInvisible ? 1.15 : 1.0);
        this.position.x += dx * moveSpeed * dt;
        this.position.z += dz * moveSpeed * dt;
        this.world.resolveMovement(this.position, 0.5);

        const targetYaw = Math.atan2(dx, dz);
        this.yaw += normalizeAngle(targetYaw - this.yaw) * Math.min(1, dt * 13);
      }
    }

    if (!this.loki.isSitting) {
      this.loki.root.position.copy(this.position);
      this.loki.root.rotation.y = this.yaw;
    }
    this.loki.updateAnimation(dt, moveSpeed, this.elapsed);

    // 相機追蹤＋微震動
    const shakeX = (Math.random() - 0.5) * this.vfx.shakeIntensity * 0.45;
    const shakeY = (Math.random() - 0.5) * this.vfx.shakeIntensity * 0.45;

    if (this.cutsceneCam) {
      this.camera.position.lerp(this.cutsceneCam.pos, Math.min(1, dt * 4.2));
      this.camera.position.x += shakeX;
      this.camera.position.y += shakeY;
      this.camera.lookAt(this.cutsceneCam.lookAt);
    } else {
      const focus = new THREE.Vector3(this.position.x, this.position.y + 1.54, this.position.z);
      const hDist = Math.cos(this.camPitch) * this.camDist;
      const vDist = Math.sin(this.camPitch) * this.camDist;
      const desired = new THREE.Vector3(
        focus.x - Math.sin(this.camYaw) * hDist + shakeX,
        Math.max(0.95, focus.y + vDist + shakeY),
        focus.z - Math.cos(this.camYaw) * hDist
      );
      this.camera.position.lerp(desired, Math.min(1, dt * 10));
      this.camera.lookAt(focus);
    }
  }
}

/**
 * =========================================================================
 * 冰霜巨人敵人 AI（追擊、分身誘餌吸引、揮擊紅區預警、受擊閃爍、死亡碎冰）
 * =========================================================================
 */
export class FrostGiantEnemy {
  constructor(scene, world, vfx, sound, { pos, hp = 95, isCaptain = false, label = '冰霜巨人' } = {}) {
    this.scene = scene;
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;

    this.rig = createFrostGiantCharacter({
      label,
      scale: isCaptain ? 1.12 : 1.0,
      isCaptain
    });
    this.pos = pos.clone();
    this.yaw = 0;
    this.rig.root.position.copy(this.pos);
    scene.add(this.rig.root);

    this.maxHp = hp;
    this.hp = hp;
    this.damage = isCaptain ? 20 : 14;
    this.moveSpeed = isCaptain ? 3.55 : 3.2;
    this.attackRange = 2.45;
    this.dead = false;

    this.state = 'chase'; // 'chase' | 'windup' | 'recover' | 'stagger'
    this.stateTimer = 0;
    this.hitFlashTimer = 0;
    this.knockVel = new THREE.Vector3();
    this.activeWarning = null;
    this.elapsed = Math.random() * 6;
  }

  takeDamage(amount, pushDir, { knockback = 4.0, stagger = 0.28, isCrit = false, label = null } = {}) {
    if (this.dead) return;
    this.hp = Math.max(0, this.hp - amount);
    this.rig.healthBar.updateBar(this.hp / this.maxHp);
    this.hitFlashTimer = 0.16;
    this.rig.setHitFlash(true);

    if (pushDir) {
      this.knockVel.copy(pushDir).multiplyScalar(knockback);
    }
    if (stagger > 0 && (isCrit || this.state !== 'windup' || stagger >= 0.5)) {
      if (this.activeWarning) {
        this.activeWarning.cancelled = true;
        this.activeWarning = null;
      }
      this.rig.setWindupGlow(0);
      this.state = 'stagger';
      this.stateTimer = stagger;
    }

    this.vfx.spawnBurst(
      new THREE.Vector3(this.pos.x, 1.3, this.pos.z),
      isCrit ? 0xffe46b : 0x76e0ff,
      isCrit ? 18 : 10
    );
    this.vfx.spawnFloatingText(
      this.pos,
      label || `-${amount}`,
      isCrit ? '#ffe46b' : '#8ef0ff'
    );

    if (this.hp <= 0) {
      this.die();
    }
  }

  die() {
    this.dead = true;
    if (this.activeWarning) {
      this.activeWarning.cancelled = true;
      this.activeWarning = null;
    }
    this.sound.playFrostShatter();
    this.vfx.spawnShockwave(this.pos, 2.8, 0x6ce2ff, 0.4);
    this.vfx.spawnBurst(new THREE.Vector3(this.pos.x, 1.35, this.pos.z), 0x8be4ff, 26, 1.4);
    this.scene.remove(this.rig.root);
  }

  update(dt, player, allies = []) {
    if (this.dead) return;
    this.elapsed += dt;

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      if (this.hitFlashTimer === 0) this.rig.setHitFlash(false);
    }

    if (this.knockVel.lengthSq() > 0.04) {
      this.pos.addScaledVector(this.knockVel, dt);
      this.world.resolveMovement(this.pos, 0.68);
      this.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));
    }

    // 選擇仇恨目標：分身優先！隱形中的洛基無法被鎖定！
    let targetPos = null;
    let targetType = 'none';
    if (player.clone) {
      targetPos = player.clone.pos;
      targetType = 'clone';
    } else if (!player.isInvisible) {
      targetPos = player.position;
      targetType = 'player';
    } else if (allies.length > 0) {
      let best = Infinity;
      for (const a of allies) {
        const d = a.pos.distanceTo(this.pos);
        if (d < best) {
          best = d;
          targetPos = a.pos;
          targetType = 'ally';
        }
      }
    }

    let moveSpd = 0;

    if (this.state === 'stagger') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.state = 'chase';
    } else if (this.state === 'windup') {
      this.stateTimer -= dt;
      const ratio = 1 - Math.max(0, this.stateTimer / 0.68);
      this.rig.setWindupGlow(ratio);
      this.rig.rightArm.rotation.x = -1.9 * ratio;

      if (this.stateTimer <= 0) {
        this.rig.setWindupGlow(0);
        this.activeWarning = null;
        this.sound.playEnemyAttack();
        this.rig.rightArm.rotation.x = 0.7;

        // 揮擊判定：檢查玩家是否位於前方扇形範圍內
        const toPlayer = new THREE.Vector3().subVectors(player.position, this.pos).setY(0);
        const distP = toPlayer.length();
        const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        if (distP < 2.85 && !player.isInvisible) {
          const dirP = toPlayer.clone().normalize();
          if (fwd.dot(dirP) > 0.25 || distP < 1.2) {
            player.takeDamage(this.damage, dirP);
          }
        }
        this.state = 'recover';
        this.stateTimer = 0.78;
      }
    } else if (this.state === 'recover') {
      this.stateTimer -= dt;
      this.rig.rightArm.rotation.x *= Math.max(0, 1 - dt * 8);
      if (this.stateTimer <= 0) this.state = 'chase';
    } else if (targetPos) {
      const toT = new THREE.Vector3().subVectors(targetPos, this.pos).setY(0);
      const dist = toT.length();
      if (dist <= this.attackRange) {
        this.yaw = Math.atan2(toT.x, toT.z);
        this.state = 'windup';
        this.stateTimer = 0.68;
        this.activeWarning = this.vfx.spawnConeWarning(this.pos, this.yaw, 2.85, Math.PI / 3.2, 0.68, 0xff4b5c);
      } else {
        toT.normalize();
        moveSpd = this.moveSpeed;
        this.pos.addScaledVector(toT, moveSpd * dt);
        this.world.resolveMovement(this.pos, 0.68);
        const targetYaw = Math.atan2(toT.x, toT.z);
        this.yaw += normalizeAngle(targetYaw - this.yaw) * Math.min(1, dt * 8);
      }
    } else if (targetType === 'none') {
      // 玩家隱形時四處張望
      this.yaw += Math.sin(this.elapsed * 2.2) * dt * 1.1;
    }

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    if (this.state !== 'windup' && this.state !== 'recover') {
      animateHumanoidWalk(this.rig, dt, moveSpd, this.elapsed);
    }
  }
}

/**
 * =========================================================================
 * 約頓海姆並肩作戰隊友 AI（索爾與希芙主動協助戰鬥）
 * =========================================================================
 */
export class AllyFighter {
  constructor(rig, world, vfx, sound, { pos, isThor = false } = {}) {
    this.rig = rig;
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;
    this.pos = pos.clone();
    this.yaw = Math.PI;
    this.isThor = isThor;
    this.attackCd = 0.8 + Math.random() * 0.6;
    this.swingTimer = 0;
    this.elapsed = Math.random() * 5;
    this.rig.root.position.copy(this.pos);
  }

  update(dt, enemies, playerPos) {
    this.elapsed += dt;
    if (this.attackCd > 0) this.attackCd -= dt;
    if (this.swingTimer > 0) this.swingTimer -= dt;

    let nearest = null;
    let bestDist = Infinity;
    for (const e of enemies) {
      if (e.dead) continue;
      const d = e.pos.distanceTo(this.pos);
      if (d < bestDist) {
        bestDist = d;
        nearest = e;
      }
    }

    let moveSpd = 0;
    if (nearest) {
      const toE = new THREE.Vector3().subVectors(nearest.pos, this.pos).setY(0);
      const dist = toE.length();
      this.yaw = Math.atan2(toE.x, toE.z);
      if (dist > 2.2) {
        toE.normalize();
        moveSpd = 4.2;
        this.pos.addScaledVector(toE, moveSpd * dt);
        this.world.resolveMovement(this.pos, 0.55);
      } else if (this.attackCd <= 0) {
        this.attackCd = this.isThor ? 1.45 : 1.3;
        this.swingTimer = 0.28;
        const dmg = this.isThor ? 15 : 11;
        nearest.takeDamage(dmg, toE.normalize(), {
          knockback: this.isThor ? 4.2 : 2.2,
          stagger: 0.18,
          isCrit: false,
          label: `${this.isThor ? '雷擊' : '劍斬'} -${dmg}`
        });
        this.vfx.spawnBurst(
          new THREE.Vector3(nearest.pos.x, 1.25, nearest.pos.z),
          this.isThor ? 0x6ce2ff : 0xffe074,
          10
        );
      }
    } else if (playerPos) {
      const toP = new THREE.Vector3().subVectors(playerPos, this.pos).setY(0);
      if (toP.length() > 3.6) {
        toP.normalize();
        moveSpd = 4.1;
        this.pos.addScaledVector(toP, moveSpd * dt);
        this.world.resolveMovement(this.pos, 0.55);
        this.yaw = Math.atan2(toP.x, toP.z);
      }
    }

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    animateHumanoidWalk(this.rig, dt, moveSpd, this.elapsed);
    if (this.swingTimer > 0) {
      this.rig.rightArm.rotation.x = -Math.sin((this.swingTimer / 0.28) * Math.PI) * 1.65;
    }
  }
}

/**
 * =========================================================================
 * 第二章最終 Boss：索爾（彩虹橋決戰）
 * 機制：力量碾壓（正面幾乎打不動）、錘子投擲（直線預警＋迴力飛錘）、雷電範圍攻擊（預警圈＋落雷）
 * 目標：利用分身換位與隱形背刺打空索爾的「專注值」，而非殺死他！
 * =========================================================================
 */
export class ThorBoss {
  constructor(scene, thorRig, world, vfx, sound, ui, { startPos, onFocusBroken } = {}) {
    this.scene = scene;
    this.rig = thorRig;
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;
    this.ui = ui;
    this.onFocusBroken = onFocusBroken;

    this.pos = startPos.clone();
    this.yaw = 0;
    this.active = false;
    this.maxFocus = 100;
    this.focus = 100;

    this.state = 'chase'; // 'chase' | 'throw_windup' | 'throwing' | 'lightning_windup' | 'sweep_windup' | 'recover' | 'stagger'
    this.stateTimer = 0;
    this.attackCooldown = 1.6;
    this.hitFlashTimer = 0;
    this.confuseTimer = 0;
    this.frontalHintCd = 0;
    this.elapsed = 0;
    this.attackCycle = 0;

    // 飛錘投擲物件
    this.flyingHammer = null;
    this.pendingLightnings = [];
    this.activeWarning = null;
    this.knockVel = new THREE.Vector3();

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
  }

  startFight(startPos) {
    this.clearProjectiles();
    this.pos.copy(startPos);
    this.yaw = 0;
    this.focus = this.maxFocus;
    this.active = true;
    this.state = 'chase';
    this.attackCooldown = 1.4;
    this.confuseTimer = 0;
    this.rig.setLightningAura(0.25);
    this.rig.hammerGroup.visible = true;
    this.rig.root.position.copy(this.pos);
    this.ui.showBossBar(true, '雷神 索爾 — 專注值', 1);
  }

  stopFight() {
    this.active = false;
    this.clearProjectiles();
    this.rig.setLightningAura(0);
    this.rig.hammerGroup.visible = true;
    this.ui.showBossBar(false);
  }

  clearProjectiles() {
    if (this.flyingHammer) {
      this.scene.remove(this.flyingHammer.mesh);
      this.flyingHammer = null;
    }
    this.pendingLightnings = [];
    if (this.activeWarning) {
      this.activeWarning.cancelled = true;
      this.activeWarning = null;
    }
  }

  takeFocusDamage(amount, pushDir, { isBackstab = false, isTelekinesis = false } = {}) {
    if (!this.active) return;

    if (!isBackstab && !isTelekinesis) {
      // 力量碾壓：正面攻擊被索爾硬吃，只造成微弱專注傷害並提示技巧
      this.focus = Math.max(0, this.focus - amount);
      this.rig.setHitFlash(true, 0xffd266);
      this.hitFlashTimer = 0.1;
      this.vfx.spawnBurst(new THREE.Vector3(this.pos.x, 1.35, this.pos.z), 0xffd56e, 8);
      this.vfx.spawnFloatingText(this.pos, '力量壓制！繞背攻擊！', '#ffd56e');
      if (this.frontalHintCd <= 0) {
        this.frontalHintCd = 5.0;
        this.ui.showToast('索爾力量碾壓', '正面硬拚幾乎無法動搖索爾！按 1 分身換位或按 3 隱形繞背背刺他！', 'normal', 3200);
      }
    } else {
      this.focus = Math.max(0, this.focus - amount);
      this.rig.setHitFlash(true, 0x52ffbc);
      this.hitFlashTimer = 0.2;
      if (pushDir) this.knockVel.copy(pushDir).multiplyScalar(isTelekinesis ? 7.5 : 4.2);

      this.vfx.spawnBurst(new THREE.Vector3(this.pos.x, 1.4, this.pos.z), 0x52ffbc, 20, 1.25);
      this.vfx.spawnFloatingText(
        this.pos,
        isTelekinesis ? `念力干擾 -${amount}` : `背刺動搖！-${amount}`,
        '#52ffbc'
      );

      // 背刺強打斷索爾的普通動作，給玩家流暢回饋
      if (isBackstab && (this.state === 'chase' || this.state === 'sweep_windup')) {
        if (this.activeWarning) {
          this.activeWarning.cancelled = true;
          this.activeWarning = null;
        }
        this.state = 'stagger';
        this.stateTimer = 0.65;
      }
    }

    this.ui.updateBossBar(this.focus / this.maxFocus);

    if (this.focus <= 0) {
      this.stopFight();
      if (this.onFocusBroken) this.onFocusBroken();
    }
  }

  _spawnFlyingHammer(dir) {
    const group = new THREE.Group();
    const head = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.18, 0.34, 10, 16),
      new THREE.MeshStandardMaterial({
        color: 0xdce6f2,
        emissive: 0x4cc8ff,
        emissiveIntensity: 1.2,
        metalness: 0.85,
        roughness: 0.16
      })
    );
    head.rotation.z = Math.PI / 2;
    group.add(head);
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.55, 10),
      new THREE.MeshStandardMaterial({ color: 0x7a4e2b })
    );
    handle.position.z = -0.32;
    handle.rotation.x = Math.PI / 2;
    group.add(handle);

    const start = new THREE.Vector3(this.pos.x, 1.42, this.pos.z);
    group.position.copy(start);
    this.scene.add(group);

    this.rig.hammerGroup.visible = false;
    this.sound.playHammerThrow();
    this.flyingHammer = {
      mesh: group,
      pos: start,
      origin: start.clone(),
      dir: dir.clone().normalize(),
      returning: false,
      traveled: 0,
      maxDist: 16.5,
      hitPlayer: false
    };
  }

  update(dt, player) {
    if (!this.active) return;
    this.elapsed += dt;

    if (this.frontalHintCd > 0) this.frontalHintCd = Math.max(0, this.frontalHintCd - dt);
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      if (this.hitFlashTimer === 0) this.rig.setHitFlash(false);
    }

    if (this.knockVel.lengthSq() > 0.04) {
      this.pos.addScaledVector(this.knockVel, dt);
      this.world.resolveMovement(this.pos, 0.65);
      this.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));
    }

    // 更新飛行中的妙爾尼爾
    if (this.flyingHammer) {
      const fh = this.flyingHammer;
      fh.mesh.rotation.x += dt * 18;
      fh.mesh.rotation.y += dt * 12;
      const spd = 20.5;
      if (!fh.returning) {
        fh.pos.addScaledVector(fh.dir, spd * dt);
        fh.traveled += spd * dt;
        if (fh.traveled >= fh.maxDist || Math.abs(fh.pos.x) > 5.4 || fh.pos.z > 22 || fh.pos.z < -24) {
          fh.returning = true;
          fh.hitPlayer = false;
        }
      } else {
        const back = new THREE.Vector3(this.pos.x - fh.pos.x, 0, this.pos.z - fh.pos.z);
        const distBack = back.length();
        if (distBack < 1.35) {
          this.scene.remove(fh.mesh);
          this.flyingHammer = null;
          this.rig.hammerGroup.visible = true;
          if (this.state === 'throwing') {
            this.state = 'recover';
            this.stateTimer = 0.65;
          }
        } else {
          back.normalize();
          fh.pos.addScaledVector(back, spd * 1.15 * dt);
        }
      }

      if (this.flyingHammer) {
        fh.mesh.position.copy(fh.pos);
        // 判定砸中玩家
        if (!fh.hitPlayer && !player.isInvisible) {
          const d = Math.hypot(player.position.x - fh.pos.x, player.position.z - fh.pos.z);
          if (d < 1.35) {
            fh.hitPlayer = true;
            const kDir = new THREE.Vector3(player.position.x - fh.pos.x, 0, player.position.z - fh.pos.z).normalize();
            player.takeDamage(24, kDir);
            if (!this.flyingHammer) return;
          }
        }
      }
    }

    // 更新倒數落雷預警圈
    for (let i = this.pendingLightnings.length - 1; i >= 0; i--) {
      const l = this.pendingLightnings[i];
      if (!l) continue;
      l.timer -= dt;
      if (l.timer <= 0) {
        this.pendingLightnings.splice(i, 1);
        this.vfx.spawnLightningBolt(l.pos);
        this.sound.playThunder();
        this.vfx.triggerHitstop(0.03, 0.34);
        const d = Math.hypot(player.position.x - l.pos.x, player.position.z - l.pos.z);
        if (d < l.radius) {
          const kDir = new THREE.Vector3(player.position.x - l.pos.x, 0, player.position.z - l.pos.z).normalize();
          player.takeDamage(26, kDir);
          if (this.pendingLightnings.length === 0) return;
        }
      }
    }

    // 仇恨目標：分身優先吸引索爾！若玩家隱形則索爾困惑張望露出破綻！
    let targetPos = null;
    if (player.clone) {
      targetPos = player.clone.pos;
      this.confuseTimer = 0;
    } else if (!player.isInvisible) {
      targetPos = player.position;
      this.confuseTimer = 0;
    } else {
      this.confuseTimer = 0.6;
    }

    let moveSpd = 0;
    this.rig.lightningRing.rotation.z += dt * 3.5;

    if (this.state === 'stagger') {
      this.stateTimer -= dt;
      this.rig.setLightningAura(0.15);
      if (this.stateTimer <= 0) this.state = 'chase';
    } else if (this.state === 'throw_windup') {
      this.stateTimer -= dt;
      this.rig.setLightningAura(0.9);
      this.rig.rightArm.rotation.x = -2.2;
      if (this.stateTimer <= 0) {
        this.activeWarning = null;
        const dir = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        this._spawnFlyingHammer(dir);
        this.state = 'throwing';
        this.stateTimer = 2.6;
      }
    } else if (this.state === 'throwing') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 && !this.flyingHammer) {
        this.state = 'recover';
        this.stateTimer = 0.55;
      }
    } else if (this.state === 'lightning_windup') {
      this.stateTimer -= dt;
      this.rig.setLightningAura(1.0);
      this.rig.rightArm.rotation.x = -2.8;
      if (this.stateTimer <= 0) {
        this.rig.rightArm.rotation.x = 0.2;
        this.state = 'recover';
        this.stateTimer = 0.95;
      }
    } else if (this.state === 'sweep_windup') {
      this.stateTimer -= dt;
      this.rig.setLightningAura(0.85);
      this.rig.rightArm.rotation.x = -2.0;
      if (this.stateTimer <= 0) {
        this.activeWarning = null;
        this.sound.playThunder();
        this.vfx.spawnShockwave(this.pos, 3.6, 0x6ce2ff, 0.35);
        const toP = new THREE.Vector3().subVectors(player.position, this.pos).setY(0);
        if (toP.length() < 3.45 && !player.isInvisible) {
          player.takeDamage(22, toP.normalize());
        }
        this.state = 'recover';
        this.stateTimer = 0.85;
      }
    } else if (this.state === 'recover') {
      this.stateTimer -= dt;
      this.rig.setLightningAura(0.25);
      this.rig.rightArm.rotation.x *= Math.max(0, 1 - dt * 8);
      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.attackCooldown = 1.25;
      }
    } else {
      // chase 或 尋找隱形洛基
      this.rig.setLightningAura(0.32);
      if (this.attackCooldown > 0) this.attackCooldown -= dt;

      if (!targetPos) {
        // 玩家隱形時四處張望，露出絕佳背刺破綻！
        this.yaw += Math.sin(this.elapsed * 2.4) * dt * 1.1;
      } else {
        const toT = new THREE.Vector3().subVectors(targetPos, this.pos).setY(0);
        const dist = toT.length();
        const desiredYaw = Math.atan2(toT.x, toT.z);
        this.yaw += normalizeAngle(desiredYaw - this.yaw) * Math.min(1, dt * 6.5);

        if (this.attackCooldown <= 0) {
          this.attackCycle = (this.attackCycle + 1) % 3;
          if (dist < 3.3 && this.attackCycle === 2) {
            // 近距離雷霆橫掃
            this.yaw = desiredYaw;
            this.state = 'sweep_windup';
            this.stateTimer = 0.72;
            this.activeWarning = this.vfx.spawnCircleWarning(this.pos, 3.45, 0.72, 0xff5a66);
          } else if (this.attackCycle === 0) {
            // 錘子投擲（直線預警）
            this.yaw = desiredYaw;
            this.state = 'throw_windup';
            this.stateTimer = 0.85;
            this.activeWarning = this.vfx.spawnLineWarning(this.pos, this.yaw, 16.0, 2.2, 0.85, 0xffaa42);
            this.vfx.spawnFloatingText(this.pos, '妙爾尼爾投擲！', '#8ef0ff');
          } else {
            // 雷電範圍攻擊（3 個預警圈落雷！）
            this.state = 'lightning_windup';
            this.stateTimer = 1.25;
            this.vfx.spawnFloatingText(this.pos, '雷霆審判！', '#6ce2ff');
            const strikePositions = [
              targetPos.clone(),
              new THREE.Vector3(
                Math.max(-4.2, Math.min(4.2, targetPos.x + (Math.random() < 0.5 ? -2.8 : 2.8))),
                0,
                Math.max(-21, Math.min(19, targetPos.z - 3.6))
              ),
              new THREE.Vector3(
                Math.max(-4.2, Math.min(4.2, -targetPos.x * 0.7)),
                0,
                Math.max(-21, Math.min(19, targetPos.z + 3.4))
              )
            ];
            for (const sp of strikePositions) {
              const rad = 2.65;
              this.vfx.spawnCircleWarning(sp, rad, 1.25, 0xff4658);
              this.pendingLightnings.push({ pos: sp, radius: rad, timer: 1.25 });
            }
          }
        } else if (dist > 3.2) {
          toT.normalize();
          moveSpd = 3.65;
          this.pos.addScaledVector(toT, moveSpd * dt);
          this.world.resolveMovement(this.pos, 0.65);
        }
      }
    }

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    if (this.state === 'chase') {
      animateHumanoidWalk(this.rig, dt, moveSpd, this.elapsed);
    }
  }
}
