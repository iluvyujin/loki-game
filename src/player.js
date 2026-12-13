import * as THREE from 'three';

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * 玩家（小洛基）移動、第三人稱滑鼠拖曳相機與三項技能控制器
 */
export class PlayerController {
  constructor(lokiChar, camera, domElement, world, effects, sound) {
    this.loki = lokiChar;
    this.camera = camera;
    this.domElement = domElement;
    this.world = world;
    this.effects = effects;
    this.sound = sound;

    this.position = new THREE.Vector3();
    this.yaw = 0; // 洛基面朝角度
    this.currentSpeed = 0;
    this.elapsed = 0;

    // 第三人稱旋轉相機參數（配合正常兒童比例小洛基高度）
    this.camYaw = Math.PI; // 初始面向北方阿斯嘉宮殿
    this.camPitch = 0.36;
    this.camDist = 6.2;
    this.isDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;

    // 過場運鏡覆蓋
    this.cutsceneCam = null;

    // 輸入鍵盤狀態
    this.keys = {
      w: false,
      a: false,
      s: false,
      d: false,
      shift: false
    };

    // 三項技能狀態與冷卻
    this.illusionCd = 0;
    this.illusionMaxCd = 5.0;

    this.isSnake = false;
    this.snakeCd = 0;
    this.snakeMaxCd = 2.5;

    this.invisActiveTimer = 0;
    this.invisDuration = 3.0;
    this.invisCd = 0;
    this.invisMaxCd = 7.0;

    // 技能回呼（通知任務與守衛系統）
    this.onIllusionCast = null;

    this._bindMouse();
    this.reset(world.landmarks.lokiSpawn);
  }

  reset(spawnPos) {
    this.position.copy(spawnPos);
    this.loki.root.position.copy(this.position);
    this.yaw = Math.PI; // 朝向北方宮殿
    this.loki.root.rotation.y = this.yaw;
    this.camYaw = Math.PI;
    this.camPitch = 0.36;
    this.camDist = 6.2;
    this.cutsceneCam = null;

    this.illusionCd = 0;
    this.snakeCd = 0;
    this.invisActiveTimer = 0;
    this.invisCd = 0;
    this.isSnake = false;
    this.loki.setSnakeForm(false);
    this.loki.setInvisible(false);
    this.loki.daggerMesh.visible = false;
    this.clearKeys();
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

  get isInvisible() {
    return this.invisActiveTimer > 0;
  }

  getSkillUIState() {
    return {
      illusionCd: this.illusionCd,
      illusionMaxCd: this.illusionMaxCd,
      isSnake: this.isSnake,
      snakeCd: this.snakeCd,
      snakeMaxCd: this.snakeMaxCd,
      invisActiveTimer: this.invisActiveTimer,
      invisCd: this.invisCd,
      invisMaxCd: this.invisMaxCd
    };
  }

  _bindMouse() {
    const onPointerDown = (e) => {
      if (e.button !== 0 && e.button !== 2) return;
      this.isDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.domElement.classList.add('dragging');
    };

    const onPointerMove = (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      this.camYaw -= dx * 0.0062;
      this.camPitch = Math.max(0.2, Math.min(1.12, this.camPitch + dy * 0.0052));
    };

    const onPointerUp = () => {
      this.isDragging = false;
      this.domElement.classList.remove('dragging');
    };

    const onWheel = (e) => {
      this.camDist = Math.max(4.4, Math.min(11.5, this.camDist + e.deltaY * 0.0045));
    };

    this.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    this.domElement.addEventListener('wheel', onWheel, { passive: true });
    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  setKey(code, pressed) {
    if (code === 'KeyW' || code === 'ArrowUp') this.keys.w = pressed;
    if (code === 'KeyS' || code === 'ArrowDown') this.keys.s = pressed;
    if (code === 'KeyA' || code === 'ArrowLeft') this.keys.a = pressed;
    if (code === 'KeyD' || code === 'ArrowRight') this.keys.d = pressed;
    if (code === 'ShiftLeft' || code === 'ShiftRight') this.keys.shift = pressed;
  }

  /**
   * 技能 1：小幻術（召喚幻術蝴蝶與假聲音誘餌）
   */
  castIllusion(allowOverride = false) {
    if (this.illusionCd > 0 && !allowOverride) return false;
    this.illusionCd = this.illusionMaxCd;

    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const target = this.position.clone().addScaledVector(forward, 3.2);
    this.world.resolveMovement(target, 0.5);

    this.sound.playIllusion();
    this.effects.spawnButterflies(target, { count: 15, duration: 5.8, radius: 1.75 });
    this.effects.spawnMagicBurst(new THREE.Vector3(this.position.x, 1.0, this.position.z), 0x52f2a8, 10);

    if (this.onIllusionCast) {
      this.onIllusionCast(target);
    }
    return true;
  }

  /**
   * 技能 2：變蛇（自由切換成翡翠小蛇移動／恢復人形）
   */
  toggleSnake(forceHuman = false) {
    if (forceHuman) {
      if (!this.isSnake) return false;
      this.isSnake = false;
      this.loki.setSnakeForm(false);
      this.effects.spawnMagicBurst(new THREE.Vector3(this.position.x, 0.65, this.position.z), 0x46e09c, 14);
      this.sound.playSnakeTransform(false);
      return true;
    }

    if (!this.isSnake && this.snakeCd > 0) return false;

    this.isSnake = !this.isSnake;
    this.loki.setSnakeForm(this.isSnake);
    this.effects.spawnMagicBurst(new THREE.Vector3(this.position.x, 0.65, this.position.z), 0x46e09c, 16);
    this.sound.playSnakeTransform(this.isSnake);

    if (!this.isSnake) {
      this.snakeCd = this.snakeMaxCd;
    }
    return true;
  }

  /**
   * 技能 3：短暫隱形（持續 3 秒半透明，避開守衛偵測）
   */
  castInvisibility() {
    if (this.invisActiveTimer > 0 || this.invisCd > 0) return false;
    this.invisActiveTimer = this.invisDuration;
    this.invisCd = this.invisMaxCd;
    this.loki.setInvisible(true);
    this.effects.spawnMagicBurst(new THREE.Vector3(this.position.x, 0.9, this.position.z), 0x8ef7d2, 16);
    this.sound.playInvisibility();
    return true;
  }

  teleportTo(pos, faceYaw = null) {
    this.position.copy(pos);
    this.world.resolveMovement(this.position, 0.45);
    this.loki.root.position.copy(this.position);
    if (faceYaw !== null) {
      this.yaw = faceYaw;
      this.loki.root.rotation.y = faceYaw;
    }
  }

  facePoint(targetPos) {
    const dx = targetPos.x - this.position.x;
    const dz = targetPos.z - this.position.z;
    if (dx * dx + dz * dz > 0.0001) {
      this.yaw = Math.atan2(dx, dz);
      this.loki.root.rotation.y = this.yaw;
    }
  }

  setCutsceneCamera(camPos, lookAt) {
    this.cutsceneCam = {
      pos: camPos.clone(),
      lookAt: lookAt.clone()
    };
  }

  clearCutsceneCamera() {
    this.cutsceneCam = null;
  }

  update(dt, canMove = true) {
    this.elapsed += dt;

    // 技能冷卻與隱形計時更新
    if (this.illusionCd > 0) this.illusionCd = Math.max(0, this.illusionCd - dt);
    if (this.snakeCd > 0) this.snakeCd = Math.max(0, this.snakeCd - dt);

    if (this.invisActiveTimer > 0) {
      this.invisActiveTimer = Math.max(0, this.invisActiveTimer - dt);
      if (this.invisActiveTimer === 0) {
        this.loki.setInvisible(false);
        this.effects.spawnMagicBurst(new THREE.Vector3(this.position.x, 0.9, this.position.z), 0x52f2a8, 10);
      }
    } else if (this.invisCd > 0) {
      this.invisCd = Math.max(0, this.invisCd - dt);
    }

    // 玩家移動
    let moveSpeed = 0;
    if (canMove) {
      const forwardInput = (this.keys.w ? 1 : 0) - (this.keys.s ? 1 : 0);
      const rightInput = (this.keys.d ? 1 : 0) - (this.keys.a ? 1 : 0);

      if (forwardInput !== 0 || rightInput !== 0) {
        // 相機水平前向與右向向量
        const camForwardX = Math.sin(this.camYaw);
        const camForwardZ = Math.cos(this.camYaw);
        const camRightX = -camForwardZ;
        const camRightZ = camForwardX;

        let dirX = camForwardX * forwardInput + camRightX * rightInput;
        let dirZ = camForwardZ * forwardInput + camRightZ * rightInput;
        const len = Math.hypot(dirX, dirZ) || 1;
        dirX /= len;
        dirZ /= len;

        const baseSpeed = this.isSnake ? 5.2 : 4.5;
        const sprintMul = this.keys.shift ? 1.55 : 1.0;
        moveSpeed = baseSpeed * sprintMul;

        this.position.x += dirX * moveSpeed * dt;
        this.position.z += dirZ * moveSpeed * dt;
        this.world.resolveMovement(this.position, this.isSnake ? 0.36 : 0.46);

        const targetYaw = Math.atan2(dirX, dirZ);
        const diff = normalizeAngle(targetYaw - this.yaw);
        this.yaw += diff * Math.min(1, dt * 12);
      }
    }

    this.currentSpeed = moveSpeed;
    this.loki.root.position.copy(this.position);
    this.loki.root.rotation.y = this.yaw;
    this.loki.updateAnimation(dt, moveSpeed, this.isSnake, this.elapsed);

    // 相機更新
    if (this.cutsceneCam) {
      this.camera.position.lerp(this.cutsceneCam.pos, Math.min(1, dt * 4.5));
      this.camera.lookAt(this.cutsceneCam.lookAt);
    } else {
      const targetHeight = this.isSnake ? 0.48 : 1.08;
      const focus = new THREE.Vector3(this.position.x, this.position.y + targetHeight, this.position.z);

      const horizDist = Math.cos(this.camPitch) * this.camDist;
      const vertDist = Math.sin(this.camPitch) * this.camDist;

      const desiredCamPos = new THREE.Vector3(
        focus.x - Math.sin(this.camYaw) * horizDist,
        Math.max(0.85, focus.y + vertDist),
        focus.z - Math.cos(this.camYaw) * horizDist
      );

      this.camera.position.lerp(desiredCamPos, Math.min(1, dt * 10));
      this.camera.lookAt(focus);
    }
  }
}
