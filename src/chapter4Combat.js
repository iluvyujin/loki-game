import * as THREE from 'three';
import { animateHumanoidWalk } from './characters.js';
import { createTvaTimedoorMesh } from './chapter3Characters.js';
import { createTvaLokiCharacter } from './chapter4Characters.js';

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * =========================================================================
 * 第四章主角控制器：
 * - TVA 總部內（inTva=true）：按 1/2/3/Q/R/4 全部觸發「魔法在此無效」提示＋手部火花熄滅特效！
 * - 取得剪除棒（hasPruneStick=true）：按 F 近戰連擊，命中送進虛空橘光消散（不是殺死）
 * - 取得 TemPad（hasTemPad=true）：按 T 開啟橘色時間門在指定時間錨點之間傳送
 * - 離開 TVA（inTva=false）：恢復 1 分身/換位（或大範圍幻象）、3 隱形、Q 念力
 * - 支援短暫切換操控「小孩洛基」鑽低矮通道拿鑰匙解謎！
 * =========================================================================
 */
export class Chapter4Player {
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

    // 血量系統（延續既有血量／無敵幀／重生機制）
    this.maxHp = 100;
    this.hp = 100;
    this.invulnTimer = 0;
    this.knockVel = new THREE.Vector3();

    // 第三人稱旋轉相機
    this.camYaw = Math.PI;
    this.camPitch = 0.36;
    this.camDist = 7.4;
    this.isDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.cutsceneCam = null;

    this.keys = { w: false, a: false, s: false, d: false, shift: false };

    // 第四章狀態旗標
    this.inTva = true;
    this.hasPruneStick = false;
    this.hasTemPad = false;
    this.grandIllusionUnlocked = false;

    // 技能冷卻
    this.clone = null;
    this.cloneCd = 0;
    this.cloneMaxCd = 5.5;
    this.swapBonusTimer = 0;

    this.grandIllusionTimer = 0;
    this.grandIllusionCd = 0;
    this.grandIllusionMaxCd = 9.0;

    this.invisTimer = 0;
    this.invisDuration = 4.5;
    this.invisCd = 0;
    this.invisMaxCd = 7.5;

    this.tkCd = 0;
    this.tkMaxCd = 5.0;

    this.attackCd = 0;
    this.attackMaxCd = 0.3;
    this.comboStep = 0;
    this.comboResetTimer = 0;

    this.tempadCd = 0;
    this.tempadMaxCd = 1.6;
    this.activeTimedoors = [];

    // 魔法失效火花熄滅特效粒子群
    this.fizzleEffects = [];

    // 小孩洛基短暫操控模式
    this.kidRig = null;
    this.controllingKid = false;
    this.savedAdultPos = new THREE.Vector3();
    this.savedAdultYaw = 0;

    // 外部回呼
    this.getEnemies = () => [];
    this.getBoss = () => null;
    this.onMagicFizzle = null;
    this.onTemPadTeleport = null;
    this.onExtractionTimedoor = null;
    this.onPruneEnemy = null;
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
    this.clearTransients();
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
    this.camDist = Math.max(4.4, Math.min(12.2, this.camDist + e.deltaY * 0.0045));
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

  clearClone() {
    if (this.clone) {
      if (this.clone.rig.root.parent) this.clone.rig.root.parent.remove(this.clone.rig.root);
      this.clone = null;
    }
  }

  clearTransients() {
    for (const td of this.activeTimedoors) {
      if (td.obj.group.parent) td.obj.group.parent.remove(td.obj.group);
    }
    this.activeTimedoors = [];
    for (const fx of this.fizzleEffects) {
      if (fx.group.parent) fx.group.parent.remove(fx.group);
    }
    this.fizzleEffects = [];
  }

  reset(spawnPos, yaw = Math.PI) {
    this.clearClone();
    this.clearTransients();
    this.controllingKid = false;
    this.kidRig = null;
    this.position.copy(spawnPos);
    if (this.world && this.world.setSafeReferencePos) {
      this.world.setSafeReferencePos(this.position);
    }
    this.yaw = yaw;
    this.camYaw = yaw;
    this.camPitch = 0.36;
    this.camDist = 7.4;
    this.loki.root.position.copy(this.position);
    this.loki.root.rotation.y = this.yaw;
    this.hp = this.maxHp;
    this.invulnTimer = 0.6;
    this.knockVel.set(0, 0, 0);
    this.cutsceneCam = null;
    this.cloneCd = 0;
    this.grandIllusionCd = 0;
    this.grandIllusionTimer = 0;
    this.invisTimer = 0;
    this.invisCd = 0;
    this.tkCd = 0;
    this.attackCd = 0;
    this.comboStep = 0;
    this.tempadCd = 0;
    this.loki.setInvisible(false);
    this.loki.setSitting(false);
    this.clearKeys();

    // 立即將攝影機對齊到玩家後方，避免從上一場景或標題高空穿過天花板造成開場全黑
    const focus = new THREE.Vector3(this.position.x, this.position.y + 1.54, this.position.z);
    const hDist = Math.cos(this.camPitch) * this.camDist;
    const vDist = Math.sin(this.camPitch) * this.camDist;
    this.camera.position.set(
      focus.x - Math.sin(this.camYaw) * hDist,
      Math.max(this.position.y + 0.85, focus.y + vDist),
      focus.z - Math.cos(this.camYaw) * hDist
    );
    this.camera.lookAt(focus);
  }

  get isInvisible() {
    return this.invisTimer > 0;
  }

  get activeRig() {
    return this.controllingKid && this.kidRig ? this.kidRig : this.loki;
  }

  setCutsceneCamera(camPos, lookAtPos, snap = false) {
    this.cutsceneCam = { pos: camPos.clone(), lookAt: lookAtPos.clone() };
    // 若指定立即切換，或目前攝影機距離過遠（跨場景／跨樓層），直接定位避免穿牆／穿天花板
    if (snap || this.camera.position.distanceTo(camPos) > 14.0) {
      this.camera.position.copy(camPos);
      this.camera.lookAt(lookAtPos);
    }
  }

  clearCutsceneCamera() {
    this.cutsceneCam = null;
  }

  facePoint(targetPos) {
    const dx = targetPos.x - this.position.x;
    const dz = targetPos.z - this.position.z;
    if (dx * dx + dz * dz > 0.0001) {
      this.yaw = Math.atan2(dx, dz);
      this.activeRig.root.rotation.y = this.yaw;
    }
  }

  /**
   * 切換短暫直接操控小孩洛基（鑽低矮坍塌通道拿鑰匙）
   */
  enterKidLokiControl(kidRig, startPos) {
    this.clearClone();
    this.savedAdultPos.copy(this.position);
    this.savedAdultYaw = this.yaw;
    this.kidRig = kidRig;
    this.controllingKid = true;
    this.position.copy(startPos);
    this.yaw = -Math.PI * 0.5;
    this.camYaw = -Math.PI * 0.5;
    this.camDist = 5.4;
    this.kidRig.root.position.copy(this.position);
    this.kidRig.root.rotation.y = this.yaw;
    this.clearKeys();
  }

  exitKidLokiControl(kidReturnPos) {
    if (!this.controllingKid) return;
    if (this.kidRig && kidReturnPos) {
      this.kidRig.root.position.copy(kidReturnPos);
      this.kidRig.root.rotation.y = Math.PI * 0.35;
    }
    this.controllingKid = false;
    this.kidRig = null;
    this.position.copy(this.savedAdultPos);
    this.yaw = this.savedAdultYaw;
    this.camYaw = this.savedAdultYaw;
    this.camDist = 7.4;
    this.loki.root.position.copy(this.position);
    this.loki.root.rotation.y = this.yaw;
    this.clearKeys();
  }

  /**
   * 核心規則：TVA 總部內魔法全部失效——火花熄滅特效＋「魔法在此無效」提示！
   */
  triggerMagicFizzle(scene, skillKey = '1') {
    this.sound.playMagicFizzle();
    this.loki.playMagicFizzleAnim();
    this.ui.flashMagicFizzleSlot(skillKey);

    // 雙手綠色魔法微光閃一下隨即變灰熄滅並冒煙
    const group = new THREE.Group();
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    group.position.set(this.position.x + fwd.x * 0.42, this.position.y + 1.32, this.position.z + fwd.z * 0.42);
    scene.add(group);

    const sparkMat = new THREE.MeshBasicMaterial({ color: 0x42e092, transparent: true, opacity: 0.95 });
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0x7b756e, transparent: true, opacity: 0.55 });
    const parts = [];
    for (let i = 0; i < 12; i++) {
      const isSmoke = i >= 7;
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(isSmoke ? 0.08 : 0.045, 8, 8),
        isSmoke ? smokeMat : sparkMat
      );
      const a = Math.random() * Math.PI * 2;
      parts.push({
        mesh: m,
        isSmoke,
        vx: Math.cos(a) * (0.5 + Math.random() * 0.8),
        vy: isSmoke ? 0.8 + Math.random() * 0.7 : 0.4 + Math.random() * 0.6,
        vz: Math.sin(a) * (0.5 + Math.random() * 0.8)
      });
      group.add(m);
    }
    this.fizzleEffects.push({ group, sparkMat, smokeMat, parts, age: 0, duration: 0.78 });

    this.vfx.spawnFloatingText(this.position, '魔法在此無效！', '#ff9848');
    this.ui.showToast('魔法在此無效', 'TVA 總部內時間抑制力場生效，阿斯嘉魔法只冒出微弱火花便熄滅了！', 'tva', 2800);

    if (this.onMagicFizzle) this.onMagicFizzle(skillKey);
    return true;
  }

  /**
   * 查詢目前附近可用的指定 TemPad 時間門錨點
   */
  getNearestTemPadAnchor(maxDist = 4.8) {
    const anchors = this.world.tempadAnchors || [];
    let best = null;
    let bestD = maxDist;
    for (const a of anchors) {
      const d = Math.hypot(a.pos.x - this.position.x, a.pos.z - this.position.z);
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  /**
   * 核心技能 T：TemPad 時間門（在指定點之間開啟橘色傳送門傳送！）
   */
  castTemPadTimedoor(scene) {
    if (this.controllingKid) return false;
    if (!this.hasTemPad) {
      this.sound.playMagicFizzle();
      this.ui.showToast('尚未持有 TemPad', '在 TVA 拘留期間你還沒有 TemPad 時間門裝置。', 'tva', 2400);
      return false;
    }
    if (this.tempadCd > 0) return false;

    const anchor = this.getNearestTemPadAnchor(5.2);
    if (!anchor) {
      // 告訴玩家最近的橘色時間錨點在哪裡！
      const anchors = this.world.tempadAnchors || [];
      if (anchors.length > 0) {
        this.sound.playClick();
        this.ui.showToast('請靠近橘色時間錨點', '走到發光橘色圓環錨點附近，再按 T 開啟 TemPad 時間門傳送！', 'tva', 2800);
      }
      return false;
    }

    this.tempadCd = this.tempadMaxCd;
    this.loki.playTemPadAnim();
    this.sound.playTimedoor();

    // 在起點生成發光橘色 TVA 時間門！
    this._spawnTransientTimedoor(scene, this.position.clone().add(new THREE.Vector3(0, 0, -0.5)), this.yaw);
    this.vfx.spawnShockwave(this.position, 3.6, 0xff8c24, 0.45);
    this.vfx.spawnBurst(new THREE.Vector3(this.position.x, 1.4, this.position.z), 0xffb24c, 22, 1.1);

    if (anchor.isExtraction) {
      this.vfx.spawnFloatingText(this.position, '開啟逃生時間門！', '#ffb84d');
      if (this.onExtractionTimedoor) this.onExtractionTimedoor(anchor);
      return true;
    }

    // 瞬間傳送至目標指定點，並在抵達點展開第二扇橘色時間門！
    this.position.copy(anchor.targetPos);
    this.yaw = anchor.targetYaw ?? this.yaw;
    this.camYaw = this.yaw;
    this.loki.root.position.copy(this.position);
    this.loki.root.rotation.y = this.yaw;

    this._spawnTransientTimedoor(scene, anchor.targetPos.clone(), this.yaw);
    this.vfx.spawnShockwave(this.position, 4.0, 0xffa438, 0.5);
    this.vfx.spawnBurst(new THREE.Vector3(this.position.x, 1.4, this.position.z), 0xffb84d, 24, 1.2);
    this.vfx.spawnFloatingText(this.position, 'TemPad 時間門傳送！', '#ffc05c');
    this.ui.triggerScreenFlash();

    if (this.onTemPadTeleport) this.onTemPadTeleport(anchor);
    return true;
  }

  _spawnTransientTimedoor(scene, pos, yaw) {
    const td = createTvaTimedoorMesh();
    td.group.position.set(pos.x, 0, pos.z);
    td.group.rotation.y = yaw;
    td.group.scale.set(0.85, 0.85, 0.85);
    scene.add(td.group);
    this.activeTimedoors.push({ obj: td, age: 0, duration: 1.55 });
  }

  /**
   * 核心技能 F：剪除棒近戰（命中敵人將其送進虛空消失，不是殺死！）
   */
  castPruneStickAttack() {
    if (this.controllingKid) return false;
    if (!this.hasPruneStick) {
      this.ui.showToast('尚未裝備剪除棒', '目前手無寸鐵，請以對話與互動推進劇情！', 'tva', 2400);
      return false;
    }
    if (this.attackCd > 0) return false;

    const step = this.comboStep;
    this.comboStep = (this.comboStep + 1) % 3;
    this.comboResetTimer = 0.95;
    this.attackCd = step === 2 ? 0.42 : this.attackMaxCd;

    const wasStealth = this.invisTimer > 0;
    if (wasStealth) {
      this.invisTimer = 0;
      this.loki.setInvisible(false);
    }

    this._faceNearestThreat(4.6);
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    this.position.addScaledVector(fwd, 0.38);
    this.world.resolveMovement(this.position, 0.5);

    this.loki.playAttackAnim(step);
    this.sound.playPruneStick();

    // 橘色剪除弧光 VFX
    this.vfx.spawnSlashArc(this.position, this.yaw, step, true);
    this.vfx.spawnBurst(
      new THREE.Vector3(this.position.x + fwd.x * 1.4, 1.25, this.position.z + fwd.z * 1.4),
      0xff8e24,
      10,
      0.95
    );

    const baseDmg = [34, 40, 56][step];
    const range = step === 2 ? 3.8 : 3.3;
    let hitAny = false;

    for (const enemy of this.getEnemies()) {
      if (enemy.dead || enemy.pruning) continue;
      const toE = new THREE.Vector3().subVectors(enemy.pos, this.position).setY(0);
      const dist = toE.length();
      if (dist > range) continue;
      const dir = toE.clone().normalize();
      if (step < 2 && fwd.dot(dir) < 0.0 && dist > 1.4) continue;

      const finalDmg = Math.round(wasStealth || this.swapBonusTimer > 0 ? baseDmg * 1.8 : baseDmg);
      const prunedNow = enemy.takePruneHit(finalDmg, dir, {
        knockback: step === 2 ? 7.2 : 3.6,
        stagger: 0.42
      });
      hitAny = true;
      if (prunedNow && this.onPruneEnemy) {
        this.onPruneEnemy(enemy);
      }
    }

    const boss = this.getBoss();
    if (boss && boss.active) {
      const toB = new THREE.Vector3().subVectors(boss.pos, this.position).setY(0);
      const dist = toB.length();
      if (dist <= range + 0.5) {
        const dir = toB.clone().normalize();
        const finalDmg = Math.round(wasStealth ? baseDmg * 0.75 : baseDmg * 0.45);
        boss.takeDamage(finalDmg, dir, { isPruneHit: true });
        hitAny = true;
      }
    }

    if (hitAny) {
      this.sound.playHit(step === 2 || wasStealth);
      this.vfx.triggerHitstop(step === 2 ? 0.06 : 0.035, step === 2 ? 0.24 : 0.14);
    }
    return true;
  }

  /**
   * 技能 1：TVA 外使用——一般分身換位 / 經典老年洛基傳授的「大範圍幻象」！
   */
  castSkill1(scene) {
    if (this.controllingKid) return false;
    if (this.inTva) return this.triggerMagicFizzle(scene, '1');

    if (this.grandIllusionUnlocked) {
      if (this.grandIllusionCd > 0) return false;
      this.grandIllusionCd = this.grandIllusionMaxCd;
      this.grandIllusionTimer = 4.5;
      this.sound.playChaosStorm();
      this.vfx.spawnShockwave(this.position, 11.5, 0x46f0a4, 0.72);
      this.vfx.spawnShockwave(this.position, 7.8, 0xffe46b, 0.58);
      this.vfx.spawnBurst(new THREE.Vector3(this.position.x, 1.8, this.position.z), 0x52ffbc, 34, 1.5);
      this.vfx.spawnFloatingText(this.position, '阿斯嘉大範圍幻象！', '#ffe478');

      for (const e of this.getEnemies()) {
        if (e.dead || e.pruning) continue;
        if (e.pos.distanceTo(this.position) <= 12.0) {
          e.applyStagger(3.2, '陷入幻象！');
        }
      }
      const boss = this.getBoss();
      if (boss && boss.active && boss.pos.distanceTo(this.position) <= 12.5) {
        boss.takeDamage(14, new THREE.Vector3().subVectors(boss.pos, this.position).setY(0).normalize(), {
          label: '幻象震懾 -14'
        });
      }
      return true;
    }

    // 標準分身／再按換位
    if (this.clone) {
      const oldP = this.position.clone();
      const oldC = this.clone.pos.clone();
      this.position.copy(oldC);
      this.world.resolveMovement(this.position, 0.5);
      this.loki.root.position.copy(this.position);

      this.clone.pos.copy(oldP);
      this.clone.rig.root.position.copy(oldP);
      this.clone.timer = Math.min(this.clone.timer, 1.4);

      this.vfx.spawnShockwave(oldP, 2.6, 0x46f0a4, 0.35);
      this.vfx.spawnShockwave(this.position, 2.8, 0xffe074, 0.38);
      this.vfx.spawnFloatingText(this.position, '幻影換位！', '#68ffbe');
      this.sound.playCloneSwap();
      this.swapBonusTimer = 2.2;
      this.cloneCd = this.cloneMaxCd;
      return true;
    }

    if (this.cloneCd > 0) return false;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const spawnPos = this.position.clone().addScaledVector(fwd, 2.3);
    this.world.resolveMovement(spawnPos, 0.5);

    const cloneRig = createTvaLokiCharacter({ initialOutfit: this.loki.outfit, isClone: true });
    cloneRig.root.position.copy(spawnPos);
    cloneRig.root.rotation.y = this.yaw;
    scene.add(cloneRig.root);

    this.clone = { rig: cloneRig, pos: spawnPos, yaw: this.yaw, timer: 8.0 };
    this.vfx.spawnShockwave(spawnPos, 2.4, 0x46f0a4, 0.36);
    this.sound.playCloneSummon();
    return true;
  }

  castSkill3(scene) {
    if (this.controllingKid) return false;
    if (this.inTva) return this.triggerMagicFizzle(scene, '3');
    if (this.invisTimer > 0 || this.invisCd > 0) return false;
    this.invisTimer = this.invisDuration;
    this.invisCd = this.invisMaxCd;
    this.loki.setInvisible(true);
    this.vfx.spawnBurst(new THREE.Vector3(this.position.x, 1.1, this.position.z), 0x8ef7d2, 16);
    this.sound.playInvisibility();
    return true;
  }

  castSkillQ(scene) {
    if (this.controllingKid) return false;
    if (this.inTva) return this.triggerMagicFizzle(scene, 'Q');
    if (this.tkCd > 0) return false;
    this.tkCd = this.tkMaxCd;
    this.sound.playTelekinesis();
    this.vfx.spawnShockwave(this.position, 6.8, 0x46f0a4, 0.48);
    this.vfx.triggerHitstop(0.04, 0.24);

    for (const p of this.world.flippableProps || []) {
      const dx = p.group.position.x - this.position.x;
      const dz = p.group.position.z - this.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 8.5) {
        const inv = 1 / (d || 0.01);
        p.vel.set(dx * inv * 10.5, 6.8, dz * inv * 10.5);
        p.angVel.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
        p.activePhysics = true;
      }
    }

    for (const e of this.getEnemies()) {
      if (e.dead || e.pruning) continue;
      const dx = e.pos.x - this.position.x;
      const dz = e.pos.z - this.position.z;
      if (Math.hypot(dx, dz) < 7.0) {
        e.takePruneHit(24, new THREE.Vector3(dx, 0, dz).normalize(), { knockback: 10.5, stagger: 1.0 });
      }
    }

    const boss = this.getBoss();
    if (boss && boss.active && boss.pos.distanceTo(this.position) < 7.2) {
      boss.takeDamage(12, new THREE.Vector3().subVectors(boss.pos, this.position).setY(0).normalize(), {
        label: '念力震盪 -12'
      });
    }
    return true;
  }

  _faceNearestThreat(maxDist = 4.6) {
    let bestPos = null;
    let bestD = maxDist;
    for (const e of this.getEnemies()) {
      if (e.dead || e.pruning) continue;
      const d = e.pos.distanceTo(this.position);
      if (d < bestD) {
        bestD = d;
        bestPos = e.pos;
      }
    }
    const boss = this.getBoss();
    if (boss && boss.active) {
      const d = boss.pos.distanceTo(this.position);
      if (d < bestD + 0.8) bestPos = boss.pos;
    }
    if (bestPos) this.facePoint(bestPos);
  }

  takeDamage(amount, pushDir = null) {
    if (this.invulnTimer > 0 || this.controllingKid) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.65;
    if (pushDir) this.knockVel.copy(pushDir).setY(0).normalize().multiplyScalar(6.5);

    this.sound.playPlayerHurt();
    this.ui.triggerScreenFlash();
    this.vfx.triggerHitstop(0.04, 0.25);
    this.vfx.spawnFloatingText(this.position, `-${amount}`, '#ff6b6b');
    this.ui.updatePlayerHp(this.hp, this.maxHp);

    if (this.hp <= 0 && this.onPlayerDeath) {
      this.onPlayerDeath();
    }
  }

  getSkillUIState() {
    return {
      inTva: this.inTva,
      hasPruneStick: this.hasPruneStick,
      hasTemPad: this.hasTemPad,
      grandIllusion: this.grandIllusionUnlocked,
      grandIllusionTimer: this.grandIllusionTimer,
      grandIllusionCd: this.grandIllusionCd,
      grandIllusionMaxCd: this.grandIllusionMaxCd,
      cloneActive: Boolean(this.clone),
      cloneTimer: this.clone ? this.clone.timer : 0,
      cloneCd: this.cloneCd,
      cloneMaxCd: this.cloneMaxCd,
      invisTimer: this.invisTimer,
      invisCd: this.invisCd,
      invisMaxCd: this.invisMaxCd,
      tkCd: this.tkCd,
      tkMaxCd: this.tkMaxCd,
      attackCd: this.attackCd,
      attackMaxCd: this.attackMaxCd,
      comboStep: this.comboStep,
      tempadCd: this.tempadCd,
      tempadMaxCd: this.tempadMaxCd,
      nearAnchor: Boolean(this.hasTemPad && this.getNearestTemPadAnchor(5.2))
    };
  }

  update(dt, canMove = true) {
    this.elapsed += dt;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.cloneCd > 0) this.cloneCd = Math.max(0, this.cloneCd - dt);
    if (this.swapBonusTimer > 0) this.swapBonusTimer = Math.max(0, this.swapBonusTimer - dt);
    if (this.grandIllusionCd > 0) this.grandIllusionCd = Math.max(0, this.grandIllusionCd - dt);
    if (this.grandIllusionTimer > 0) this.grandIllusionTimer = Math.max(0, this.grandIllusionTimer - dt);
    if (this.invisCd > 0) this.invisCd = Math.max(0, this.invisCd - dt);
    if (this.tkCd > 0) this.tkCd = Math.max(0, this.tkCd - dt);
    if (this.attackCd > 0) this.attackCd = Math.max(0, this.attackCd - dt);
    if (this.tempadCd > 0) this.tempadCd = Math.max(0, this.tempadCd - dt);

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }

    if (this.invisTimer > 0) {
      this.invisTimer = Math.max(0, this.invisTimer - dt);
      if (this.invisTimer === 0) this.loki.setInvisible(false);
    }

    // 更新分身
    if (this.clone) {
      this.clone.timer -= dt;
      const fwd = new THREE.Vector3(Math.sin(this.clone.yaw), 0, Math.cos(this.clone.yaw));
      this.clone.pos.addScaledVector(fwd, 1.9 * dt);
      this.world.resolveMovement(this.clone.pos, 0.5);
      this.clone.rig.root.position.copy(this.clone.pos);
      this.clone.rig.updateAnimation(dt, 1.9, this.elapsed);
      if (this.clone.timer <= 0) {
        this.vfx.spawnBurst(new THREE.Vector3(this.clone.pos.x, 1.1, this.clone.pos.z), 0x46f0a4, 12);
        this.clearClone();
      }
    }

    // 更新短暫開啟的橘色 TVA 時間門
    for (let i = this.activeTimedoors.length - 1; i >= 0; i--) {
      const td = this.activeTimedoors[i];
      td.age += dt;
      td.obj.update(this.elapsed + i);
      const t = td.age / td.duration;
      if (t >= 1) {
        if (td.obj.group.parent) td.obj.group.parent.remove(td.obj.group);
        this.activeTimedoors.splice(i, 1);
      } else if (t > 0.72) {
        const shrink = Math.max(0.02, 1 - (t - 0.72) / 0.28);
        td.obj.group.scale.set(0.85 * shrink, 0.85, 0.85);
      }
    }

    // 更新魔法失效火花熄滅特效
    for (let i = this.fizzleEffects.length - 1; i >= 0; i--) {
      const fx = this.fizzleEffects[i];
      fx.age += dt;
      const t = fx.age / fx.duration;
      if (t >= 1) {
        if (fx.group.parent) fx.group.parent.remove(fx.group);
        this.fizzleEffects.splice(i, 1);
        continue;
      }
      // 綠火花迅速黯淡轉暗灰
      fx.sparkMat.opacity = Math.max(0, 1 - t * 2.2);
      fx.smokeMat.opacity = Math.max(0, (1 - t) * 0.55);
      for (const p of fx.parts) {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        if (!p.isSmoke) p.vy -= 4.2 * dt;
      }
    }

    // 擊退處理
    if (this.knockVel.lengthSq() > 0.04) {
      this.position.addScaledVector(this.knockVel, dt);
      this.world.resolveMovement(this.position, 0.5, { isKidLoki: this.controllingKid });
      this.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));
    }

    let moveSpeed = 0;
    const ridingElevator = Boolean(this.world && this.world.elevator && this.world.elevator.carryingPlayer);
    if (canMove && !this.activeRig.isSitting && !ridingElevator) {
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

        const baseSpd = this.controllingKid ? 4.4 : 5.4;
        const sprintSpd = this.controllingKid ? 6.0 : 8.0;
        moveSpeed = this.keys.shift ? sprintSpd : baseSpd;

        this.position.x += dx * moveSpeed * dt;
        this.position.z += dz * moveSpeed * dt;
        this.world.resolveMovement(this.position, this.controllingKid ? 0.36 : 0.5, {
          isKidLoki: this.controllingKid
        });

        const targetYaw = Math.atan2(dx, dz);
        this.yaw += normalizeAngle(targetYaw - this.yaw) * Math.min(1, dt * 12);
      }
    }

    this.activeRig.root.position.copy(this.position);
    this.activeRig.root.rotation.y = this.yaw;
    this.activeRig.updateAnimation(dt, moveSpeed, this.elapsed);

    // 若正在操控小孩洛基，成人洛基仍保持呼吸待機
    if (this.controllingKid) {
      this.loki.updateAnimation(dt, 0, this.elapsed);
    }

    // 第三人稱平滑攝影機（與第一～三章完全一致：攝影機位於角色背後，清楚呈現 VARIANT 囚服背字與前方場景）
    const shakeX = (Math.random() - 0.5) * this.vfx.shakeIntensity * 0.45;
    const shakeY = (Math.random() - 0.5) * this.vfx.shakeIntensity * 0.45;
    if (this.cutsceneCam) {
      this.camera.position.lerp(this.cutsceneCam.pos, Math.min(1, dt * 5.2));
      this.camera.position.x += shakeX;
      this.camera.position.y += shakeY;
      this.camera.lookAt(this.cutsceneCam.lookAt);
    } else if (ridingElevator) {
      // 搭乘中庭中央玻璃電梯時，平滑從透明玻璃井道向外眺望層層退縮的暖黃中庭樓層！
      const elevFocus = new THREE.Vector3(0, this.position.y + 1.55, 0.25);
      const desiredElevCam = new THREE.Vector3(0.4, this.position.y + 2.15, 7.6);
      this.camera.position.lerp(desiredElevCam, Math.min(1, dt * 7.5));
      this.camera.lookAt(elevFocus);
    } else {
      const lookH = this.controllingKid ? 1.15 : 1.54;
      const focus = new THREE.Vector3(this.position.x, this.position.y + lookH, this.position.z);
      const hDist = Math.cos(this.camPitch) * this.camDist;
      const vDist = Math.sin(this.camPitch) * this.camDist;
      const desired = new THREE.Vector3(
        focus.x - Math.sin(this.camYaw) * hDist + shakeX,
        Math.max(this.position.y + 0.85, focus.y + vDist + shakeY),
        focus.z - Math.cos(this.camYaw) * hDist
      );
      this.camera.position.lerp(desired, Math.min(1, dt * 11));
      this.camera.lookAt(focus);
    }
  }
}

/**
 * =========================================================================
 * 可剪除變體敵人 AI：
 * - 被剪除棒（F）歸零時不死、無屍體，而是橘光消散送進虛空（Void Pruning）！
 * - 支援「內鬨背叛模式（provoked = true）」：轉頭互毆並圍攻總統洛基！
 * =========================================================================
 */
export class PrunableVariantUnit {
  constructor(scene, rig, world, vfx, sound, { pos, hp = 68, isHunter = false } = {}) {
    this.scene = scene;
    this.rig = rig;
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;
    this.isHunter = isHunter;

    this.pos = pos.clone();
    this.yaw = Math.random() * Math.PI * 2;
    this.rig.root.position.copy(this.pos);
    scene.add(this.rig.root);

    this.maxHp = hp;
    this.hp = hp;
    this.dead = false;
    this.pruning = false;
    this.pruneTimer = 0;

    // 被挑撥後會背叛總統洛基，開始打自己人與總統洛基！
    this.provoked = false;

    this.state = 'chase';
    this.stateTimer = 0;
    this.attackCd = 1.0 + Math.random() * 0.8;
    this.hitFlashTimer = 0;
    this.knockVel = new THREE.Vector3();
    this.elapsed = Math.random() * 6;
  }

  setProvokedMutiny() {
    if (this.dead || this.pruning || this.provoked) return;
    this.provoked = true;
    this.rig.healthBar.updateBar(this.hp / this.maxHp, `${this.rig.name}（內鬨中！）`, ['#ff6a38', '#ffe45e']);
    this.vfx.spawnFloatingText(this.pos, '背叛內鬨！打起來了！', '#ffe46b');
  }

  applyStagger(duration = 1.5, text = null) {
    if (this.dead || this.pruning) return;
    this.state = 'stagger';
    this.stateTimer = Math.max(this.stateTimer, duration);
    if (text) this.vfx.spawnFloatingText(this.pos, text, '#62ffb8');
  }

  takePruneHit(amount, pushDir, { knockback = 4.2, stagger = 0.35 } = {}) {
    if (this.dead || this.pruning) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.rig.healthBar.updateBar(this.hp / this.maxHp);
    this.hitFlashTimer = 0.16;
    this.rig.setHitFlash(true, 0xff8c24);

    if (pushDir) this.knockVel.copy(pushDir).multiplyScalar(knockback);
    this.state = 'stagger';
    this.stateTimer = stagger;

    this.vfx.spawnBurst(new THREE.Vector3(this.pos.x, 1.35, this.pos.z), 0xff9a38, 12);
    this.vfx.spawnFloatingText(this.pos, `剪除充能 -${amount}`, '#ffb656');

    if (this.hp <= 0) {
      this.startPruneToVoid();
      return true;
    }
    return false;
  }

  /**
   * 核心特色：送進虛空消失（橘光溶解＋火花噴發，絕非殺死）
   */
  startPruneToVoid() {
    if (this.pruning || this.dead) return;
    this.pruning = true;
    this.pruneTimer = 0;
    this.sound.playPruneVoid();
    this.vfx.spawnShockwave(this.pos, 3.2, 0xff7b14, 0.48);
    this.vfx.spawnBurst(new THREE.Vector3(this.pos.x, 1.3, this.pos.z), 0xff9428, 28, 1.35);
    this.vfx.spawnFloatingText(this.pos, '已剪除！送進虛空！', '#ffae42');
  }

  destroyImmediate() {
    this.dead = true;
    if (this.rig.root.parent) this.rig.root.parent.remove(this.rig.root);
  }

  update(dt, player, allUnits = [], presidentBoss = null) {
    if (this.dead) return;
    this.elapsed += dt;

    if (this.pruning) {
      this.pruneTimer += dt;
      const ratio = Math.min(1, this.pruneTimer / 0.72);
      this.rig.setPruneDissolve(ratio);
      if (ratio >= 1) {
        this.dead = true;
        if (this.rig.root.parent) this.rig.root.parent.remove(this.rig.root);
      }
      return;
    }

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      if (this.hitFlashTimer === 0) this.rig.setHitFlash(false);
    }

    if (this.knockVel.lengthSq() > 0.04) {
      this.pos.addScaledVector(this.knockVel, dt);
      this.world.resolveMovement(this.pos, 0.5);
      this.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));
    }

    if (this.state === 'stagger') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.state = 'chase';
      this.rig.root.position.copy(this.pos);
      return;
    }

    if (this.attackCd > 0) this.attackCd -= dt;

    // 決定目標：若已被玩家挑撥內鬨，優先攻擊總統洛基或其他手下！
    let targetObj = null;
    let targetPos = null;

    if (this.provoked) {
      if (presidentBoss && presidentBoss.active) {
        targetObj = { type: 'boss', ref: presidentBoss };
        targetPos = presidentBoss.pos;
      }
      // 有時也會跟身邊的變體小弟互打！
      for (const other of allUnits) {
        if (other === this || other.dead || other.pruning) continue;
        if (!targetPos || other.pos.distanceTo(this.pos) < targetPos.distanceTo(this.pos) - 1.2) {
          targetObj = { type: 'unit', ref: other };
          targetPos = other.pos;
        }
      }
    } else if (player.clone) {
      targetObj = { type: 'clone', ref: player.clone };
      targetPos = player.clone.pos;
    } else if (!player.isInvisible) {
      targetObj = { type: 'player', ref: player };
      targetPos = player.position;
    }

    let moveSpd = 0;
    if (targetPos) {
      const toT = new THREE.Vector3().subVectors(targetPos, this.pos).setY(0);
      const dist = toT.length();
      const desiredYaw = Math.atan2(toT.x, toT.z);
      this.yaw += normalizeAngle(desiredYaw - this.yaw) * Math.min(1, dt * 8);

      if (dist > 2.2) {
        toT.normalize();
        moveSpd = this.provoked ? 4.4 : 3.6;
        this.pos.addScaledVector(toT, moveSpd * dt);
        this.world.resolveMovement(this.pos, 0.5);
      } else if (this.attackCd <= 0) {
        this.attackCd = this.provoked ? 1.05 : 1.45;
        this.rig.rightArm.rotation.x = -1.45;
        const push = toT.clone().normalize();

        if (targetObj.type === 'player') {
          this.sound.playEnemyAttack();
          player.takeDamage(10, push);
        } else if (targetObj.type === 'boss') {
          this.sound.playHit(false);
          targetObj.ref.takeDamage(10, push, { label: '手下背叛 -10' });
        } else if (targetObj.type === 'unit') {
          this.sound.playEnemyAttack();
          targetObj.ref.takePruneHit(16, push, { knockback: 3.0, stagger: 0.28 });
        }
      }
    }

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    animateHumanoidWalk(this.rig, dt, moveSpd, this.elapsed);
  }
}

/**
 * =========================================================================
 * 場景五虛空軍閥 Boss：總統洛基（President Loki）
 * - 帶領小弟圍毆玩家
 * - 玩家可透過對話挑撥讓小弟內鬨互打並背叛他！
 * - 血量降到 55% 時觸發「鱷魚洛基咬斷他右手」名場面演出！
 * =========================================================================
 */
export class PresidentLokiBoss {
  constructor(scene, rig, world, vfx, sound, ui, { startPos, onHandBite, onDefeated } = {}) {
    this.scene = scene;
    this.rig = rig;
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;
    this.ui = ui;
    this.onHandBite = onHandBite;
    this.onDefeated = onDefeated;

    this.pos = startPos.clone();
    this.yaw = 0;
    this.active = false;
    this.maxHp = 130;
    this.hp = 130;
    this.biteTriggered = false;
    this.mutinyTriggered = false;

    this.attackCd = 1.4;
    this.hitFlashTimer = 0;
    this.knockVel = new THREE.Vector3();
    this.elapsed = 0;
    this.staggerTimer = 0;

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
  }

  startFight(pos) {
    this.pos.copy(pos);
    this.hp = this.maxHp;
    this.active = true;
    this.biteTriggered = false;
    this.mutinyTriggered = false;
    this.rig.setHandBitten(false);
    this.rig.root.visible = true;
    this.rig.root.position.copy(this.pos);
    this.ui.showBossBar(true, '總統洛基 — 虛空軍閥威望', 1);
  }

  stopFight() {
    this.active = false;
    this.ui.showBossBar(false);
  }

  takeDamage(amount, pushDir, { label = null } = {}) {
    if (!this.active) return;
    this.hp = Math.max(0, this.hp - amount);
    this.rig.setHitFlash(true, 0xffa838);
    this.hitFlashTimer = 0.16;
    if (pushDir) this.knockVel.copy(pushDir).multiplyScalar(3.8);

    this.vfx.spawnBurst(new THREE.Vector3(this.pos.x, 1.4, this.pos.z), 0xffe46b, 14);
    this.vfx.spawnFloatingText(this.pos, label || `-${amount}`, '#ffe46b');
    this.ui.updateBossBar(this.hp / this.maxHp);

    // 55% 威望時觸發鱷魚洛基衝上來咬總統洛基的手！
    if (!this.biteTriggered && this.hp <= this.maxHp * 0.58 && this.hp > 0) {
      this.biteTriggered = true;
      this.rig.setHandBitten(true);
      this.staggerTimer = 1.6;
      if (this.onHandBite) this.onHandBite();
    }

    if (this.hp <= 0) {
      this.stopFight();
      if (this.onDefeated) this.onDefeated();
    }
  }

  update(dt, player) {
    if (!this.active) return;
    this.elapsed += dt;

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      if (this.hitFlashTimer === 0) this.rig.setHitFlash(false);
    }

    if (this.knockVel.lengthSq() > 0.04) {
      this.pos.addScaledVector(this.knockVel, dt);
      this.world.resolveMovement(this.pos, 0.55);
      this.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));
    }

    if (this.staggerTimer > 0) {
      this.staggerTimer -= dt;
      // 抱著被咬的手原地跳腳哀嚎
      this.rig.rightArm.rotation.x = -1.2 + Math.sin(this.elapsed * 18) * 0.25;
      this.rig.root.position.copy(this.pos);
      return;
    }

    if (this.attackCd > 0) this.attackCd -= dt;
    const targetPos = player.clone ? player.clone.pos : !player.isInvisible ? player.position : null;
    let moveSpd = 0;

    if (targetPos) {
      const toT = new THREE.Vector3().subVectors(targetPos, this.pos).setY(0);
      const dist = toT.length();
      const desiredYaw = Math.atan2(toT.x, toT.z);
      this.yaw += normalizeAngle(desiredYaw - this.yaw) * Math.min(1, dt * 7);

      if (dist > 2.6) {
        toT.normalize();
        moveSpd = this.biteTriggered ? 2.6 : 3.9;
        this.pos.addScaledVector(toT, moveSpd * dt);
        this.world.resolveMovement(this.pos, 0.55);
      } else if (this.attackCd <= 0) {
        this.attackCd = 1.55;
        this.sound.playEnemyAttack();
        this.vfx.spawnShockwave(this.pos, 3.0, 0xffe066, 0.35);
        if (!player.isInvisible && dist < 3.0) {
          player.takeDamage(this.biteTriggered ? 9 : 14, toT.normalize());
        }
      }
    }

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    animateHumanoidWalk(this.rig, dt, moveSpd, this.elapsed);
  }
}

/**
 * =========================================================================
 * 場景五遠景巡邏威脅：吞噬獸阿里奧斯（Alioth）定期紫色風暴橫掃
 * - 預警時通知玩家躲進綠圈「廢墟掩體」，躲入即可免疫傷害！
 * =========================================================================
 */
export class AliothStormHazard {
  constructor(world, vfx, sound, ui) {
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;
    this.ui = ui;

    this.enabled = true;
    this.cooldown = 16.0;
    this.warningTimer = 0;
    this.activeWarning = null;
  }

  isPlayerInShelter(pos) {
    for (const sp of this.world.shelterSpots || []) {
      if (Math.hypot(pos.x - sp.x, pos.z - sp.z) <= 2.95) {
        return true;
      }
    }
    return false;
  }

  update(dt, player, paused = false) {
    if (!this.enabled || paused || player.controllingKid) return;

    if (this.warningTimer > 0) {
      this.warningTimer -= dt;
      if (this.warningTimer <= 0) {
        // 風暴雷擊降臨！
        this.sound.playAliothRoar();
        this.vfx.spawnShockwave(player.position, 9.0, 0x9b48ff, 0.72);
        if (this.isPlayerInShelter(player.position)) {
          this.vfx.spawnFloatingText(player.position, '掩體成功躲避阿里奧斯！', '#62ffb8');
          this.ui.showToast('成功躲避吞噬風暴', '你在廢墟混凝土掩體下安然躲過了阿里奧斯的紫雲吞噬！', 'shard', 2600);
        } else {
          this.vfx.spawnBurst(new THREE.Vector3(player.position.x, 1.4, player.position.z), 0xa858ff, 22, 1.3);
          player.takeDamage(16, new THREE.Vector3(0, 0, 1));
          this.ui.showToast('遭到阿里奧斯紫霧擦傷！', '下次阿里奧斯呼嘯而來時，請躲進發光綠圈的混凝土掩體下！', 'alert', 3000);
        }
        this.cooldown = 19.0;
      }
      return;
    }

    this.cooldown -= dt;
    if (this.cooldown <= 0) {
      this.warningTimer = 4.2;
      this.sound.playAliothRoar();
      this.ui.showToast(
        '⚠ 阿里奧斯風暴逼近！',
        '紫色吞噬風暴即將掃過荒原——快躲進附近「綠圈掩體亭」下方（4 秒）！',
        'alert',
        3800
      );
      this.vfx.spawnCircleWarning(player.position, 4.2, 4.2, 0xa24cff);
    }
  }
}
