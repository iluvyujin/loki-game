import * as THREE from 'three';
import { animateHumanoidWalk } from './characters.js';
import { Chapter2Player } from './chapter2Combat.js';
import {
  buildCapShieldMesh,
  createChitauriChariotMesh,
  createChitauriWarriorCharacter
} from './chapter3Characters.js';

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * 輔助：在場景中生成短暫發光能量光束（心靈權杖、鋼鐵人衝擊炮、奇塔瑞電漿用）
 */
export function spawnEnergyBeam(scene, beamsArr, fromPos, toPos, colorHex = 0x46dcff, radius = 0.09, duration = 0.24) {
  const dir = new THREE.Vector3().subVectors(toPos, fromPos);
  const len = Math.max(0.2, dir.length());
  const mid = new THREE.Vector3().addVectors(fromPos, toPos).multiplyScalar(0.5);

  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.65, radius, len, 10), mat);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  scene.add(mesh);

  const entry = { mesh, mat, age: 0, duration };
  beamsArr.push(entry);
  return entry;
}

/**
 * 輔助：權杖藍色能量彈投射物管理器（供步行、騎飛艇與站上利維坦背部共用）
 * 命中敵人／復仇者 Boss 造成傷害與藍光爆發；命中利維坦裝甲節點爆出熾烈橙藍火花與節點過載！
 */
export class ScepterBoltSystem {
  constructor(scene, vfx, sound, ui = null) {
    this.scene = scene;
    this.vfx = vfx;
    this.sound = sound;
    this.ui = ui;
    this.bolts = [];
    this.boltCoreGeo = new THREE.CapsuleGeometry(0.085, 0.78, 6, 10);
    this.boltGlowGeo = new THREE.CapsuleGeometry(0.18, 0.96, 6, 10);
    this.boltCoreMat = new THREE.MeshBasicMaterial({ color: 0xe6fbff });
    this.boltGlowMat = new THREE.MeshBasicMaterial({
      color: 0x32ccff,
      transparent: true,
      opacity: 0.74,
      depthWrite: false
    });
    this._tmpVec = new THREE.Vector3();
    this._tmpUp = new THREE.Vector3(0, 1, 0);
  }

  spawnBolt(origin, direction, { speed = 78, damage = 18, maxLife = 1.6 } = {}) {
    const dir = direction.clone().normalize();
    const g = new THREE.Group();
    g.position.copy(origin);
    g.quaternion.setFromUnitVectors(this._tmpUp, dir);

    const core = new THREE.Mesh(this.boltCoreGeo, this.boltCoreMat);
    const glow = new THREE.Mesh(this.boltGlowGeo, this.boltGlowMat);
    g.add(core, glow);
    this.scene.add(g);

    this.bolts.push({
      group: g,
      pos: origin.clone(),
      dir,
      speed,
      damage,
      life: maxLife
    });
  }

  clearAll() {
    for (const b of this.bolts) {
      if (b.group.parent) b.group.parent.remove(b.group);
    }
    this.bolts = [];
  }

  update(dt, { enemies = [], boss = null, leviathans = [], onArmorNodeHit = null } = {}) {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      b.pos.addScaledVector(b.dir, b.speed * dt);
      b.group.position.copy(b.pos);

      let hit = false;

      // 1. 檢查命中利維坦巨獸背部的「裝甲節點」與裝甲外殼（冒出激烈火花！）
      for (const lev of leviathans || []) {
        for (const node of lev.armorNodes || []) {
          lev.getNodeWorldPos(node, this._tmpVec);
          if (b.pos.distanceTo(this._tmpVec) < 1.85) {
            hit = true;
            node.flashTimer = 0.22;
            const wasOverloaded = node.overloaded;
            if (!node.overloaded) {
              node.hp = Math.max(0, node.hp - 15);
              if (node.hp <= 0) node.overloaded = true;
            }
            const justOverloaded = !wasOverloaded && node.overloaded;
            // 激烈橙黃＋電藍火花噴濺！
            this.vfx.spawnBurst(this._tmpVec, 0xffaa32, justOverloaded ? 34 : 18, justOverloaded ? 1.8 : 1.25);
            this.vfx.spawnBurst(this._tmpVec, 0x52e8ff, justOverloaded ? 22 : 12, 1.35);
            this.vfx.spawnFloatingText(
              this._tmpVec,
              justOverloaded ? '裝甲節點過載爆裂！⚡' : '裝甲節點火花！⚡',
              justOverloaded ? '#ffe066' : '#ffaa44'
            );
            this.sound.playArmorSpark(justOverloaded);
            this.vfx.triggerHitstop(justOverloaded ? 0.045 : 0.015, justOverloaded ? 0.34 : 0.14);
            if (onArmorNodeHit) onArmorNodeHit(lev, node, justOverloaded);
            break;
          }
        }
        if (hit) break;

        // 檢查是否擊中利維坦厚重裝甲外殼（彈出火花）
        if (b.pos.distanceTo(lev.mesh.position) < 9.5 * lev.scale) {
          lev.worldToLocal(b.pos, this._tmpVec);
          if (
            Math.abs(this._tmpVec.x) < 4.2 * lev.scale &&
            Math.abs(this._tmpVec.y) < 3.4 * lev.scale &&
            this._tmpVec.z > -9.5 * lev.scale &&
            this._tmpVec.z < 11.5 * lev.scale
          ) {
            hit = true;
            this.vfx.spawnBurst(b.pos, 0xffb84d, 10, 1.0);
            this.vfx.spawnBurst(b.pos, 0x52e4ff, 8, 0.9);
            this.sound.playArmorSpark(false);
            break;
          }
        }
      }

      // 2. 檢查命中敵對單位（神盾局特工／未受控鷹眼）
      if (!hit) {
        for (const e of enemies) {
          if (e.dead || e.mindControlled) continue;
          const dx = b.pos.x - e.pos.x;
          const dy = b.pos.y - 1.35;
          const dz = b.pos.z - e.pos.z;
          if (dx * dx + dy * dy + dz * dz < 1.35 * 1.35) {
            hit = true;
            e.takeDamage(b.damage, b.dir.clone().setY(0).normalize(), {
              knockback: 3.4,
              stagger: 0.25,
              isCrit: false,
              label: `權杖彈 -${b.damage}`
            });
            this.vfx.spawnBurst(b.pos, 0x52e8ff, 14, 1.1);
            this.sound.playHit(false);
            break;
          }
        }
      }

      // 3. 檢查命中復仇者 Boss（美國隊長／鋼鐵人／索爾／浩克）
      if (!hit && boss && boss.active) {
        const by = (boss.hoverY || 0) + 1.45;
        const dx = b.pos.x - boss.pos.x;
        const dy = b.pos.y - by;
        const dz = b.pos.z - boss.pos.z;
        if (dx * dx + dy * dy + dz * dz < 1.95 * 1.95) {
          hit = true;
          boss.takeFocusDamage(12, b.dir.clone().setY(0).normalize(), { isScepter: false });
          this.vfx.spawnBurst(b.pos, 0x52e8ff, 16, 1.15);
          this.vfx.spawnFloatingText(new THREE.Vector3(boss.pos.x, by, boss.pos.z), '藍能命中 -12', '#68f2ff');
          this.sound.playHit(false);
        }
      }

      // 4. 命中地面
      if (!hit && b.pos.y <= 0.15) {
        hit = true;
        this.vfx.spawnBurst(new THREE.Vector3(b.pos.x, 0.22, b.pos.z), 0x4ae6ff, 8, 0.85);
      }

      if (hit || b.life <= 0) {
        if (b.group.parent) b.group.parent.remove(b.group);
        this.bolts.splice(i, 1);
      }
    }
  }
}

/**
 * =========================================================================
 * 第三章成人洛基控制器（延續第二章 1/2/3/Q/F ＋ R 心靈操控 ＋ 右鍵/G 權杖藍能射擊 ＋ 4 號令奇塔瑞 ＋ V 召喚騎乘奇塔瑞飛行器與利維坦背部站立！）
 * =========================================================================
 */
export class Chapter3Player extends Chapter2Player {
  constructor(lokiChar, camera, domElement, world, vfx, sound, ui, scene = null) {
    super(lokiChar, camera, domElement, world, vfx, sound, ui);

    this.sceneRef = scene;

    // 技能 R：心靈權杖操控（與權杖能量彈射擊分開！）
    this.scepterCd = 0;
    this.scepterMaxCd = 3.2;

    // 權杖藍色能量彈射擊（滑鼠右鍵或 G 鍵，支援點按與按住連發！）
    this.scepterShootCd = 0;
    this.scepterShootMaxCd = 0.24;
    this.holdingShootMouse = false;
    this.holdingShootKey = false;
    this.hasScepter = true;
    this.boltSystem = scene ? new ScepterBoltSystem(scene, vfx, sound, ui) : null;

    // 技能 4：號令奇塔瑞（紐約大戰召喚奇塔瑞友軍攻擊）
    this.chitauriCd = 0;
    this.chitauriMaxCd = 8.0;
    this.chitauriEnabled = false;

    // 街道段自由騎乘奇塔瑞飛行器（按 V 召喚起飛／降落切換）與利維坦背部站立平台
    this.canRideChariot = false;
    this.ridingChariot = false;
    this.chariotMesh = null;
    this.flightYaw = Math.PI;
    this.flightRoll = 0;
    this.flightPitch = 0;
    this.flightSpeed = 0;
    this.flightBoostEnergy = 100;
    this.flightBoosting = false;
    this.flightKeys = { space: false, down: false };
    this.speedTrails = [];

    // 利維坦背部站立狀態（利維坦非可騎載具本體，洛基站在牠移動中的背甲平台上！）
    this.onLeviathan = null; // { leviathan, localX, localZ }
    this.nearbyLeviathanLanding = null;

    // 牢房場景鎖定戰鬥技能
    this.skillsLocked = false;

    // 外部事件回呼
    this.onMindControl = null;
    this.onCommandChitauri = null;
    this.onArmorNodeHit = null;
    this.beams = [];
  }

  // 覆寫滑鼠按下：左鍵拖曳旋轉視角；右鍵直接點按／按住進行「權杖藍色能量彈射擊」（與 R 心靈操控分開！）
  _onPointerDown(e) {
    if (e.button === 0) {
      this.isDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.domElement.classList.add('dragging');
    } else if (e.button === 2) {
      if (this.hasScepter && !this.skillsLocked && !this.ui.dialogueActive) {
        this.holdingShootMouse = true;
        this.fireScepterBolt(this.sceneRef);
      }
    }
  }

  _onPointerUp(e) {
    if (!e || e.button === 0) {
      this.isDragging = false;
      this.domElement.classList.remove('dragging');
    }
    if (!e || e.button === 2) {
      this.holdingShootMouse = false;
    }
  }

  setKey(code, pressed) {
    super.setKey(code, pressed);
    if (code === 'KeyG') {
      this.holdingShootKey = pressed;
      if (pressed && this.hasScepter && !this.skillsLocked && !this.ui.dialogueActive) {
        this.fireScepterBolt(this.sceneRef);
      }
    }
    if (code === 'Space') this.flightKeys.space = pressed;
    if (code === 'KeyC' || code === 'ControlLeft' || code === 'ControlRight') this.flightKeys.down = pressed;
  }

  clearKeys() {
    super.clearKeys();
    this.holdingShootMouse = false;
    this.holdingShootKey = false;
    this.flightKeys.space = false;
    this.flightKeys.down = false;
  }

  reset(spawnPos, yaw = Math.PI) {
    this.dismountChariotImmediate();
    this.onLeviathan = null;
    this.nearbyLeviathanLanding = null;
    super.reset(spawnPos, yaw);
    this.scepterCd = 0;
    this.scepterShootCd = 0;
    this.chitauriCd = 0;
    this.flightBoostEnergy = 100;
    this.clearBeams();
    if (this.boltSystem) this.boltSystem.clearAll();
  }

  clearBeams() {
    for (const b of this.beams) {
      if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
    }
    this.beams = [];
    for (const tr of this.speedTrails) {
      if (tr.mesh.parent) tr.mesh.parent.remove(tr.mesh);
    }
    this.speedTrails = [];
  }

  dismountChariotImmediate() {
    if (this.chariotMesh) {
      if (this.chariotMesh.parent) this.chariotMesh.parent.remove(this.chariotMesh);
      this.chariotMesh = null;
    }
    this.ridingChariot = false;
    this.flightBoosting = false;
    this.camera.fov = 54;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.dismountChariotImmediate();
    if (this.boltSystem) this.boltSystem.clearAll();
    this.clearBeams();
    super.dispose();
  }

  /**
   * 權杖藍色能量彈射擊（滑鼠右鍵／G 鍵，支援點按與按住連發）
   * 朝畫面瞄準方向射出，附帶微幅輔助校正以利空中／利維坦背部射擊命中！
   */
  fireScepterBolt(scene = this.sceneRef) {
    if (!scene || !this.hasScepter || this.skillsLocked || this.scepterShootCd > 0) return false;
    if (!this.boltSystem) this.boltSystem = new ScepterBoltSystem(scene, this.vfx, this.sound, this.ui);

    if (this.isDisguised) this.loki.setDisguised(false);
    this.scepterShootCd = this.scepterShootMaxCd;
    this.loki.playScepterCastAnim();
    this.sound.playScepterBolt();

    // 從鏡頭中心射線計算瞄準點
    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir).normalize();
    const origin = new THREE.Vector3(this.position.x, this.position.y + 1.52, this.position.z);

    // 預設沿鏡頭前方 42m 處瞄準
    let aimTarget = this.camera.position.clone().addScaledVector(camDir, 44);
    let bestAng = 0.22; // ~12.5 度內微輔助吸附至裝甲節點／敵人／Boss

    const checkAimCandidate = (candPos, bias = 0) => {
      const toC = new THREE.Vector3().subVectors(candPos, this.camera.position);
      const dist = toC.length();
      if (dist < 1.2 || dist > 62) return;
      toC.normalize();
      const ang = Math.acos(Math.max(-1, Math.min(1, camDir.dot(toC)))) - bias;
      if (ang < bestAng) {
        bestAng = ang;
        aimTarget = candPos.clone();
      }
    };

    // 優先檢測利維坦裝甲節點
    const tmpNodePos = new THREE.Vector3();
    for (const lev of this.world.leviathans || []) {
      for (const node of lev.armorNodes || []) {
        lev.getNodeWorldPos(node, tmpNodePos);
        checkAimCandidate(tmpNodePos, this.onLeviathan ? 0.06 : 0.03);
      }
    }
    for (const e of this.getEnemies()) {
      if (e.dead || e.mindControlled) continue;
      checkAimCandidate(new THREE.Vector3(e.pos.x, 1.38, e.pos.z), 0.03);
    }
    const boss = this.getBoss();
    if (boss && boss.active) {
      checkAimCandidate(new THREE.Vector3(boss.pos.x, (boss.hoverY || 0) + 1.45, boss.pos.z), 0.035);
    }

    const shootDir = new THREE.Vector3().subVectors(aimTarget, origin).normalize();
    if (!this.ridingChariot) {
      this.yaw = Math.atan2(shootDir.x, shootDir.z);
    }

    const muzzlePos = origin.clone().addScaledVector(shootDir, 0.85);
    this.boltSystem.spawnBolt(muzzlePos, shootDir, { speed: 82, damage: 18, maxLife: 1.5 });
    this.vfx.spawnBurst(muzzlePos, 0x62eeff, 6, 0.65);
    return true;
  }

  /**
   * 街道段按 V 鍵：召喚／騎乘奇塔瑞飛行器（起飛、降落至利維坦背部、或降落回街道）
   */
  toggleChariot(scene = this.sceneRef) {
    if (!scene || !this.canRideChariot || this.skillsLocked) return false;

    // 情況 1：正站在利維坦背部 → 召喚奇塔瑞飛艇再次起飛！
    if (this.onLeviathan) {
      const lev = this.onLeviathan.leviathan;
      this.onLeviathan = null;
      this.position.y += 1.6;
      this._mountChariotAt(scene, this.position, lev.yaw);
      this.vfx.spawnFloatingText(this.position, '奇塔瑞飛艇起飛！', '#68f2ff');
      return true;
    }

    // 情況 2：正在騎飛艇 → 若位於利維坦背部上方，直接降落到巨獸背上站立；否則降落回街道！
    if (this.ridingChariot) {
      if (this.nearbyLeviathanLanding) {
        this.landOnLeviathan(this.nearbyLeviathanLanding);
        return true;
      }
      this.dismountChariotImmediate();
      this.position.y = 0;
      this.world.resolveMovement(this.position, 0.5);
      this.loki.root.position.copy(this.position);
      this.loki.root.rotation.set(0, this.yaw, 0);
      this.sound.playChariotBoost();
      this.vfx.spawnShockwave(this.position, 3.6, 0x52e4ff, 0.42);
      this.vfx.spawnFloatingText(this.position, '飛艇降落街道', '#76f0ff');
      return true;
    }

    // 情況 3：在街道步行中 → 召喚奇塔瑞飛艇起飛穿梭曼哈頓高樓！
    if (this.isDisguised) this.loki.setDisguised(false);
    const launchPos = this.position.clone();
    launchPos.y = Math.max(2.6, launchPos.y + 2.6);
    this._mountChariotAt(scene, launchPos, this.camYaw);
    this.vfx.spawnFloatingText(launchPos, '騎乘奇塔瑞飛艇起飛！', '#68f2ff');
    return true;
  }

  _mountChariotAt(scene, startPos, yaw) {
    this.dismountChariotImmediate();
    this.ridingChariot = true;
    this.position.copy(startPos);
    this.flightYaw = yaw;
    this.yaw = yaw;
    this.flightRoll = 0;
    this.flightPitch = 0;
    this.flightSpeed = 12;

    this.chariotMesh = createChitauriChariotMesh(1.12, { withRider: false });
    this.chariotMesh.position.copy(this.position);
    this.chariotMesh.rotation.set(0, this.flightYaw, 0);
    scene.add(this.chariotMesh);

    this.sound.playChariotBoost();
    this.vfx.spawnBurst(startPos, 0x52e8ff, 18, 1.3);
  }

  landOnLeviathan(landingInfo) {
    this.dismountChariotImmediate();
    this.onLeviathan = {
      leviathan: landingInfo.leviathan,
      localX: landingInfo.localX,
      localZ: landingInfo.localZ
    };
    this.nearbyLeviathanLanding = null;
    landingInfo.leviathan.localToWorld(this.onLeviathan.localX, this.onLeviathan.localZ, this.position);
    this.loki.root.position.copy(this.position);
    this.sound.playHit(false);
    this.vfx.spawnBurst(this.position, 0xffc65c, 16, 1.1);
    this.vfx.spawnFloatingText(this.position, '成功降落利維坦背部！用右鍵/G 射擊裝甲節點！', '#ffe478');
    if (this.ui) {
      this.ui.showToast(
        '站上利維坦巨獸背部！',
        '用右鍵或 G 鍵發射權杖藍光能量彈擊毀背部發光「裝甲節點」冒出火花！按 V 可隨時召喚飛艇起飛。',
        'shard',
        4200
      );
    }
  }

  getStreetFlightHudState() {
    if (!this.ridingChariot && !this.onLeviathan) return null;
    if (this.onLeviathan) {
      const lev = this.onLeviathan.leviathan;
      const cracked = (lev.armorNodes || []).filter((n) => n.overloaded).length;
      const total = (lev.armorNodes || []).length;
      return {
        mode: 'leviathan',
        speedKmh: 36,
        boostPct: 100,
        passed: cracked,
        total,
        altitude: Math.round(this.position.y),
        labelLeft: `🐋 站立於 ${lev.name} 背部（高度 ${Math.round(this.position.y)}m）`,
        labelRight: `⚡ 過載裝甲節點 ${cracked} / ${total}`,
        tipHtml: '<kbd>WASD</kbd> 背部移動　<kbd>右鍵 / G</kbd> 權杖射擊裝甲節點　<kbd>V</kbd> 召喚飛艇起飛'
      };
    }
    return {
      mode: 'street_chariot',
      speedKmh: Math.round(Math.abs(this.flightSpeed) * 4.6),
      boostPct: Math.round(this.flightBoostEnergy),
      passed: Math.round(this.position.y),
      total: 38,
      labelLeft: `🚀 奇塔瑞飛艇航速 <strong>${Math.round(Math.abs(this.flightSpeed) * 4.6)}</strong> km/h`,
      labelRight: this.nearbyLeviathanLanding
        ? '🐋 <strong>可按 V / E 降落至利維坦背部！</strong>'
        : `✦ 飛行高度 <strong>${Math.round(this.position.y)}m</strong>`,
      tipHtml:
        '<kbd>WASD</kbd> 飛行轉向　<kbd>空白鍵 / C</kbd> 爬升/下降　<kbd>Shift</kbd> 加速尾焰　<kbd>右鍵 / G</kbd> 權杖射擊　<kbd>V</kbd> 降落切換'
    };
  }

  castCloneOrSwap(scene) {
    if (this.skillsLocked) return false;
    return super.castCloneOrSwap(scene);
  }

  toggleDisguise(forceOff = false) {
    if (this.skillsLocked && !forceOff) return false;
    return super.toggleDisguise(forceOff);
  }

  castInvisibility() {
    if (this.skillsLocked) return false;
    return super.castInvisibility();
  }

  castTelekinesis() {
    if (this.skillsLocked) return false;
    return super.castTelekinesis();
  }

  castDaggerAttack() {
    if (this.skillsLocked) return false;
    return super.castDaggerAttack();
  }

  /**
   * 技能 R：心靈權杖
   * - 對可操控 NPC（鷹眼、神盾局特工）施放：發射藍光心靈波使其倒戈成為友軍！
   * - 對 Boss（美國隊長、鋼鐵人、索爾、浩克）：發射貫穿心靈能量衝擊，造成傷害與短暫硬直！
   */
  castMindScepter(scene) {
    if (this.skillsLocked || this.scepterCd > 0) return false;
    if (this.isDisguised) this.loki.setDisguised(false);

    this.scepterCd = this.scepterMaxCd;
    this.loki.playScepterCastAnim();

    // 優先搜尋前方／附近可操控或敵對目標（半徑 13.5m）
    let bestTarget = null;
    let bestScore = Infinity;

    for (const e of this.getEnemies()) {
      if (e.dead || e.mindControlled) continue;
      const dist = e.pos.distanceTo(this.position);
      if (dist <= 13.5) {
        // 可心靈操控且優先鷹眼
        const priorityBias = e.canMindControl ? (e.isHawkeye ? -5.0 : -2.5) : 0;
        const score = dist + priorityBias;
        if (score < bestScore) {
          bestScore = score;
          bestTarget = { type: 'enemy', ref: e, pos: e.pos };
        }
      }
    }

    const boss = this.getBoss();
    if (!bestTarget && boss && boss.active) {
      const dist = boss.pos.distanceTo(this.position);
      if (dist <= 15.0) {
        bestTarget = { type: 'boss', ref: boss, pos: boss.pos };
      }
    }

    const origin = new THREE.Vector3(this.position.x, 1.48, this.position.z);
    let endPos;

    if (bestTarget) {
      this.facePoint(bestTarget.pos);
      const targetH = bestTarget.type === 'boss' && bestTarget.ref.hoverY ? bestTarget.ref.hoverY + 1.4 : 1.45;
      endPos = new THREE.Vector3(bestTarget.pos.x, targetH, bestTarget.pos.z);

      if (bestTarget.type === 'enemy' && bestTarget.ref.canMindControl) {
        // 心靈操控成功：目標倒戈！
        bestTarget.ref.convertToAlly();
        this.sound.playMindControl();
        this.vfx.spawnShockwave(bestTarget.pos, 3.8, 0x3ce4ff, 0.5);
        this.vfx.spawnBurst(endPos, 0x52eaff, 24, 1.25);
        this.vfx.spawnFloatingText(
          bestTarget.pos,
          bestTarget.ref.isHawkeye ? '心靈操控：鷹眼倒戈！' : '心靈操控：特工倒戈！',
          '#5ceeff'
        );
        this.vfx.triggerHitstop(0.055, 0.2);
        if (this.onMindControl) this.onMindControl(bestTarget.ref);
      } else if (bestTarget.type === 'enemy') {
        const pushDir = new THREE.Vector3().subVectors(bestTarget.pos, this.position).setY(0).normalize();
        bestTarget.ref.takeDamage(32, pushDir, { knockback: 6.5, stagger: 0.7, isCrit: true, label: '權杖 -32' });
        this.sound.playScepterBeam();
      } else if (bestTarget.type === 'boss') {
        const pushDir = new THREE.Vector3().subVectors(bestTarget.pos, this.position).setY(0).normalize();
        bestTarget.ref.takeFocusDamage(22, pushDir, { isScepter: true, isBackstab: true });
        this.sound.playScepterBeam();
        this.vfx.spawnBurst(endPos, 0x52eaff, 20, 1.2);
        this.vfx.triggerHitstop(0.05, 0.25);
      }
    } else {
      // 朝正前方發射心靈能量光柱
      const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      endPos = origin.clone().addScaledVector(fwd, 11.5);
      this.sound.playScepterBeam();
      this.vfx.spawnBurst(endPos, 0x52eaff, 14, 1.0);
    }

    spawnEnergyBeam(scene, this.beams, origin, endPos, 0x4ae6ff, 0.14, 0.34);
    spawnEnergyBeam(scene, this.beams, origin, endPos, 0xe8fbff, 0.055, 0.28);
    this.vfx.spawnShockwave(this.position, 2.2, 0x46dcff, 0.32);
    return true;
  }

  /**
   * 技能 4：號令奇塔瑞（紐約大戰召喚奇塔瑞友軍與飛艇火力支援）
   */
  castCommandChitauri() {
    if (this.skillsLocked || !this.chitauriEnabled || this.chitauriCd > 0) return false;
    this.chitauriCd = this.chitauriMaxCd;
    this.loki.playScepterCastAnim();
    this.sound.playPortalOpen();
    this.vfx.spawnShockwave(this.position, 4.6, 0x4ce6ff, 0.45);
    this.vfx.spawnFloatingText(this.position, '號令奇塔瑞大軍！', '#68f2ff');
    if (this.onCommandChitauri) this.onCommandChitauri();
    return true;
  }

  getSkillUIState() {
    return {
      ...super.getSkillUIState(),
      scepterCd: this.scepterCd,
      scepterMaxCd: this.scepterMaxCd,
      scepterShootCd: this.scepterShootCd,
      scepterShootMaxCd: this.scepterShootMaxCd,
      chitauriCd: this.chitauriCd,
      chitauriMaxCd: this.chitauriMaxCd,
      chitauriEnabled: this.chitauriEnabled,
      canRideChariot: this.canRideChariot,
      ridingChariot: this.ridingChariot,
      onLeviathan: Boolean(this.onLeviathan)
    };
  }

  _spawnChariotSpeedTrail(scene, pos, yaw) {
    if (!scene) return;
    const mat = new THREE.MeshBasicMaterial({
      color: this.flightBoosting ? 0xa6f7ff : 0x42ccff,
      transparent: true,
      opacity: this.flightBoosting ? 0.8 : 0.45,
      depthWrite: false
    });
    const m = new THREE.Mesh(
      new THREE.CapsuleGeometry(this.flightBoosting ? 0.14 : 0.08, this.flightBoosting ? 1.8 : 0.9, 4, 8),
      mat
    );
    m.rotation.set(Math.PI / 2, yaw, 0);
    m.position.copy(pos);
    scene.add(m);
    this.speedTrails.push({ mesh: m, mat, age: 0, duration: this.flightBoosting ? 0.32 : 0.22 });
  }

  update(dt, canMove = true) {
    if (this.scepterCd > 0) this.scepterCd = Math.max(0, this.scepterCd - dt);
    if (this.scepterShootCd > 0) this.scepterShootCd = Math.max(0, this.scepterShootCd - dt);
    if (this.chitauriCd > 0) this.chitauriCd = Math.max(0, this.chitauriCd - dt);

    // 按住滑鼠右鍵或 G 鍵時連續發射權杖藍色能量彈！
    if (
      canMove &&
      this.hasScepter &&
      !this.skillsLocked &&
      (this.holdingShootMouse || this.holdingShootKey) &&
      this.scepterShootCd <= 0
    ) {
      this.fireScepterBolt(this.sceneRef);
    }

    // 更新能量光束與尾焰速度線
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      const t = b.age / b.duration;
      if (t >= 1) {
        if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
        this.beams.splice(i, 1);
      } else {
        b.mat.opacity = (1 - t) * 0.92;
        const sc = 1 - t * 0.55;
        b.mesh.scale.set(sc, 1, sc);
      }
    }

    for (let i = this.speedTrails.length - 1; i >= 0; i--) {
      const tr = this.speedTrails[i];
      tr.age += dt;
      const t = tr.age / tr.duration;
      if (t >= 1) {
        if (tr.mesh.parent) tr.mesh.parent.remove(tr.mesh);
        this.speedTrails.splice(i, 1);
      } else {
        tr.mat.opacity = (1 - t) * 0.65;
        tr.mesh.scale.set(1 - t * 0.5, 1 + t * 0.4, 1 - t * 0.5);
      }
    }

    // 更新權杖藍色能量彈投射物碰撞
    if (this.boltSystem) {
      this.boltSystem.update(dt, {
        enemies: this.getEnemies(),
        boss: this.getBoss(),
        leviathans: this.world.leviathans || [],
        onArmorNodeHit: this.onArmorNodeHit
      });
    }

    // ===== 狀態 A：街道段自由騎乘奇塔瑞飛艇飛行模式 =====
    if (this.ridingChariot && this.chariotMesh) {
      this.elapsed += dt;
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.cloneCd > 0) this.cloneCd = Math.max(0, this.cloneCd - dt);
      if (this.invisTimer > 0) {
        this.invisTimer = Math.max(0, this.invisTimer - dt);
        if (this.invisTimer === 0) this.loki.setInvisible(false);
      }

      if (canMove) {
        const turnInput = (this.keys.a ? 1 : 0) - (this.keys.d ? 1 : 0);
        const thrustInput = (this.keys.w ? 1 : 0) - (this.keys.s ? 1 : 0);
        const vertInput = (this.flightKeys.space ? 1 : 0) - (this.flightKeys.down ? 1 : 0);

        const wantsBoost = this.keys.shift && this.flightBoostEnergy > 5;
        if (wantsBoost && !this.flightBoosting) this.sound.playChariotBoost();
        this.flightBoosting = wantsBoost;
        if (this.flightBoosting) {
          this.flightBoostEnergy = Math.max(0, this.flightBoostEnergy - dt * 28);
        } else {
          this.flightBoostEnergy = Math.min(100, this.flightBoostEnergy + dt * 22);
        }

        // 流暢轉向＋傾斜壓彎（Bank）＋速度感
        this.flightYaw += turnInput * 1.95 * dt;
        const maxSpd = this.flightBoosting ? 38 : 22;
        const targetSpd = thrustInput > 0 ? maxSpd : thrustInput < 0 ? -9 : this.flightBoosting ? 30 : 4.5;
        this.flightSpeed += (targetSpd - this.flightSpeed) * Math.min(1, dt * 4.5);

        const fwdX = Math.sin(this.flightYaw);
        const fwdZ = Math.cos(this.flightYaw);
        this.position.x += fwdX * this.flightSpeed * dt;
        this.position.z += fwdZ * this.flightSpeed * dt;
        this.position.y += vertInput * 13.5 * dt;

        // 限制於曼哈頓大戰領空內，並避開摩天大樓
        this.position.x = Math.max(-46, Math.min(46, this.position.x));
        this.position.z = Math.max(-42, Math.min(44, this.position.z));
        this.position.y = Math.max(1.4, Math.min(38, this.position.y));

        for (const ob of this.world.buildingObstacles || []) {
          if (this.position.y > (ob.height || 60)) continue;
          const dx = this.position.x - ob.x;
          const dz = this.position.z - ob.z;
          const dist = Math.hypot(dx, dz);
          if (dist < ob.radius) {
            const push = ob.radius - dist + 0.25;
            this.position.x += (dx / (dist || 1)) * push;
            this.position.z += (dz / (dist || 1)) * push;
          }
        }

        // 傾側角度與俯仰姿態
        const targetRoll = -turnInput * 0.48;
        const targetPitch = -vertInput * 0.22 + (this.flightBoosting ? 0.08 : 0);
        this.flightRoll += (targetRoll - this.flightRoll) * Math.min(1, dt * 7);
        this.flightPitch += (targetPitch - this.flightPitch) * Math.min(1, dt * 7);

        // 若貼近地面且按下降，直接流暢降落街道
        if (this.position.y <= 1.55 && this.flightKeys.down) {
          this.toggleChariot(this.sceneRef);
          return;
        }
      }

      // 檢測是否飛越 2 隻利維坦巨獸的背部平台（顯示可降落提示；若正在下降並接觸背甲即自動平穩著陸！）
      this.nearbyLeviathanLanding = null;
      for (const lev of this.world.leviathans || []) {
        const hitZone = lev.checkLandingZone(this.position);
        if (hitZone) {
          this.nearbyLeviathanLanding = hitZone;
          if (hitZone.distY < 1.35 && this.flightKeys.down) {
            this.landOnLeviathan(hitZone);
            return;
          }
          break;
        }
      }

      // 同步飛艇、尾焰、洛基站姿與流光速度軌跡
      this.yaw = this.flightYaw;
      this.chariotMesh.position.copy(this.position);
      this.chariotMesh.rotation.set(this.flightPitch, this.flightYaw, this.flightRoll);

      const flameScale = this.flightBoosting ? 2.15 : 0.85 + Math.abs(this.flightSpeed) * 0.035;
      for (const fl of this.chariotMesh.userData.thrusters || []) {
        fl.scale.set(
          this.flightBoosting ? 1.3 : 1.0,
          this.flightBoosting ? 1.3 : 1.0,
          flameScale + Math.sin(this.elapsed * 28) * 0.25
        );
      }
      if (Math.abs(this.flightSpeed) > 12 && Math.random() < dt * (this.flightBoosting ? 26 : 10)) {
        const backOffset = new THREE.Vector3(-Math.sin(this.flightYaw) * 2.1, -0.05, -Math.cos(this.flightYaw) * 2.1);
        this._spawnChariotSpeedTrail(this.sceneRef, this.position.clone().add(backOffset), this.flightYaw);
      }

      this.loki.root.position.set(this.position.x, this.position.y + 0.28, this.position.z);
      this.loki.root.rotation.set(this.flightPitch * 0.5, this.flightYaw, this.flightRoll * 0.7);
      this.loki.updateAnimation(dt, 0, this.elapsed);
      if (this.loki.cape) {
        this.loki.cape.rotation.x = 0.42 + (this.flightBoosting ? 0.28 : 0.08) + Math.sin(this.elapsed * 14) * 0.08;
      }

      // 動態視野與平滑追隨飛艇相機（支援滑鼠左鍵微調視角）
      const targetFov = this.flightBoosting ? 69 : 58;
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
      }
      if (!this.isDragging) {
        this.camYaw += normalizeAngle(this.flightYaw - this.camYaw) * Math.min(1, dt * 4.5);
      }
      const camBack = this.flightBoosting ? 10.2 : 8.6;
      const desiredCam = new THREE.Vector3(
        this.position.x - Math.sin(this.camYaw) * camBack,
        Math.max(2.2, this.position.y + 3.2),
        this.position.z - Math.cos(this.camYaw) * camBack
      );
      this.camera.position.lerp(desiredCam, Math.min(1, dt * 9));
      this.camera.lookAt(
        this.position.x + Math.sin(this.camYaw) * 10,
        this.position.y + 1.3,
        this.position.z + Math.cos(this.camYaw) * 10
      );
      return;
    }

    // ===== 狀態 B：站立於利維坦巨獸背部平台模式（隨巨獸巡游移動、可走動與權杖射擊裝甲節點！） =====
    if (this.onLeviathan) {
      this.elapsed += dt;
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      const lev = this.onLeviathan.leviathan;
      let moveSpd = 0;

      if (canMove) {
        const fIn = (this.keys.w ? 1 : 0) - (this.keys.s ? 1 : 0);
        const rIn = (this.keys.d ? 1 : 0) - (this.keys.a ? 1 : 0);
        if (fIn !== 0 || rIn !== 0) {
          const cfX = Math.sin(this.camYaw);
          const cfZ = Math.cos(this.camYaw);
          const crX = -cfZ;
          const crZ = cfX;
          let wx = cfX * fIn + crX * rIn;
          let wz = cfZ * fIn + crZ * rIn;
          const len = Math.hypot(wx, wz) || 1;
          wx /= len;
          wz /= len;

          moveSpd = this.keys.shift ? 6.8 : 4.6;
          // 將世界移動方向投影至利維坦本地背甲座標系
          const cosY = Math.cos(-lev.yaw);
          const sinY = Math.sin(-lev.yaw);
          const lx = wx * cosY + wz * sinY;
          const lz = -wx * sinY + wz * cosY;

          this.onLeviathan.localX += lx * moveSpd * dt;
          this.onLeviathan.localZ += lz * moveSpd * dt;

          // 若玩家走出背部甲板邊緣，自動召喚飛艇接住起飛，避免穿模掉落！
          if (
            Math.abs(this.onLeviathan.localX) > lev.deckHalfWidth + 0.5 ||
            this.onLeviathan.localZ < lev.deckMinZ - 0.5 ||
            this.onLeviathan.localZ > lev.deckMaxZ + 0.5
          ) {
            this.toggleChariot(this.sceneRef);
            return;
          }

          this.onLeviathan.localX = Math.max(-lev.deckHalfWidth, Math.min(lev.deckHalfWidth, this.onLeviathan.localX));
          this.onLeviathan.localZ = Math.max(lev.deckMinZ, Math.min(lev.deckMaxZ, this.onLeviathan.localZ));

          const targetYaw = Math.atan2(wx, wz);
          this.yaw += normalizeAngle(targetYaw - this.yaw) * Math.min(1, dt * 12);
        }
      }

      lev.localToWorld(this.onLeviathan.localX, this.onLeviathan.localZ, this.position);
      this.loki.root.position.copy(this.position);
      this.loki.root.rotation.set(0, this.yaw, 0);
      this.loki.updateAnimation(dt, moveSpd, this.elapsed);

      // 第三人稱追蹤相機（確保高度隨巨獸起伏平滑跟隨）
      const lookFocus = new THREE.Vector3(this.position.x, this.position.y + 1.5, this.position.z);
      const hDist = Math.cos(this.camPitch) * this.camDist;
      const vDist = Math.sin(this.camPitch) * this.camDist;
      const desiredCam = new THREE.Vector3(
        lookFocus.x - Math.sin(this.camYaw) * hDist,
        Math.max(this.position.y + 0.9, lookFocus.y + vDist),
        lookFocus.z - Math.cos(this.camYaw) * hDist
      );
      this.camera.position.lerp(desiredCam, Math.min(1, dt * 11));
      this.camera.lookAt(lookFocus);
      return;
    }

    super.update(dt, canMove);
  }
}

/**
 * =========================================================================
 * 神盾局單位 AI（鷹眼與神盾局特工：支援遠程預警射擊＋被 R 心靈操控後倒戈幫打！）
 * =========================================================================
 */
export class ShieldUnit {
  constructor(scene, rig, world, vfx, sound, { pos, hp = 80, isHawkeye = false } = {}) {
    this.scene = scene;
    this.rig = rig;
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;
    this.isHawkeye = isHawkeye;
    this.canMindControl = true;
    this.mindControlled = false;

    this.pos = pos.clone();
    this.yaw = 0;
    this.rig.root.position.copy(this.pos);
    scene.add(this.rig.root);

    this.maxHp = hp;
    this.hp = hp;
    this.dead = false;
    this.state = 'idle'; // 'idle' | 'aim' | 'recover' | 'stagger'
    this.stateTimer = 0;
    this.shootCd = 1.2 + Math.random() * 0.9;
    this.hitFlashTimer = 0;
    this.knockVel = new THREE.Vector3();
    this.activeWarning = null;
    this.beams = [];
    this.elapsed = Math.random() * 5;
  }

  convertToAlly() {
    if (this.dead || this.mindControlled) return;
    this.mindControlled = true;
    if (this.activeWarning) {
      this.activeWarning.cancelled = true;
      this.activeWarning = null;
    }
    this.state = 'idle';
    this.shootCd = 0.55;
    this.hp = this.maxHp;
    this.rig.setMindControlled(true);
  }

  takeDamage(amount, pushDir, { knockback = 3.5, stagger = 0.25, isCrit = false, label = null } = {}) {
    if (this.dead || this.mindControlled) return;
    this.hp = Math.max(0, this.hp - amount);
    if (this.rig.healthBar) {
      this.rig.healthBar.updateBar(this.hp / this.maxHp);
    }
    this.hitFlashTimer = 0.16;
    this.rig.setHitFlash(true);

    if (pushDir) this.knockVel.copy(pushDir).multiplyScalar(knockback);
    if (stagger > 0) {
      if (this.activeWarning) {
        this.activeWarning.cancelled = true;
        this.activeWarning = null;
      }
      this.state = 'stagger';
      this.stateTimer = stagger;
    }

    this.vfx.spawnBurst(new THREE.Vector3(this.pos.x, 1.35, this.pos.z), isCrit ? 0xffe46b : 0x52dcff, 12);
    this.vfx.spawnFloatingText(this.pos, label || `-${amount}`, isCrit ? '#ffe46b' : '#8ef0ff');

    if (this.hp <= 0) {
      if (this.isHawkeye) {
        // 鷹眼不被擊殺，打到低血自動被心靈威壓震退並提示按 R 操控他！
        this.hp = Math.round(this.maxHp * 0.35);
        if (this.rig.healthBar) this.rig.healthBar.updateBar(this.hp / this.maxHp);
        this.vfx.spawnFloatingText(this.pos, '按 R 用權杖操控鷹眼！', '#5ceeff');
      } else {
        this.die();
      }
    }
  }

  die() {
    this.dead = true;
    if (this.activeWarning) {
      this.activeWarning.cancelled = true;
      this.activeWarning = null;
    }
    this.clearBeams();
    this.vfx.spawnBurst(new THREE.Vector3(this.pos.x, 1.2, this.pos.z), 0x62c6ff, 18);
    this.scene.remove(this.rig.root);
  }

  clearBeams() {
    for (const b of this.beams) {
      if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
    }
    this.beams = [];
  }

  update(dt, player, allUnits = []) {
    if (this.dead) return;
    this.elapsed += dt;

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      if (b.age >= b.duration) {
        if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
        this.beams.splice(i, 1);
      } else {
        b.mat.opacity = 1 - b.age / b.duration;
      }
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

    if (this.rig.mindRing && this.mindControlled) {
      this.rig.mindRing.rotation.z += dt * 2.4;
    }

    let moveSpd = 0;

    // ===== 倒戈友軍模式（幫洛基攻擊其他敵對特工！） =====
    if (this.mindControlled) {
      if (this.shootCd > 0) this.shootCd -= dt;
      let nearestEnemy = null;
      let bestDist = Infinity;
      for (const u of allUnits) {
        if (u === this || u.dead || u.mindControlled) continue;
        const d = u.pos.distanceTo(this.pos);
        if (d < bestDist) {
          bestDist = d;
          nearestEnemy = u;
        }
      }

      if (nearestEnemy) {
        const toE = new THREE.Vector3().subVectors(nearestEnemy.pos, this.pos).setY(0);
        const dist = toE.length();
        this.yaw = Math.atan2(toE.x, toE.z);

        if (dist > 8.5) {
          toE.normalize();
          moveSpd = 4.2;
          this.pos.addScaledVector(toE, moveSpd * dt);
          this.world.resolveMovement(this.pos, 0.5);
        } else if (this.shootCd <= 0) {
          this.shootCd = this.isHawkeye ? 1.15 : 1.5;
          const from = new THREE.Vector3(this.pos.x, 1.48, this.pos.z);
          const to = new THREE.Vector3(nearestEnemy.pos.x, 1.38, nearestEnemy.pos.z);
          spawnEnergyBeam(this.scene, this.beams, from, to, this.isHawkeye ? 0x52ffbc : 0x52dcff, 0.06, 0.22);
          this.sound.playArrowShot();
          const dmg = this.isHawkeye ? 26 : 16;
          nearestEnemy.takeDamage(dmg, toE.normalize(), {
            knockback: 2.8,
            stagger: 0.22,
            isCrit: this.isHawkeye,
            label: this.isHawkeye ? `鷹眼箭擊 -${dmg}` : `友軍射擊 -${dmg}`
          });
        }
      } else {
        // 沒有敵人時跟隨洛基身邊待命
        const toP = new THREE.Vector3().subVectors(player.position, this.pos).setY(0);
        if (toP.length() > 3.6) {
          toP.normalize();
          moveSpd = 3.8;
          this.pos.addScaledVector(toP, moveSpd * dt);
          this.world.resolveMovement(this.pos, 0.5);
          this.yaw = Math.atan2(toP.x, toP.z);
        }
      }

      this.rig.root.position.copy(this.pos);
      this.rig.root.rotation.y = this.yaw;
      animateHumanoidWalk(this.rig, dt, moveSpd, this.elapsed);
      return;
    }

    // ===== 敵對神盾局特工／未受控鷹眼 AI =====
    let targetPos = null;
    if (player.clone) {
      targetPos = player.clone.pos;
    } else if (!player.isInvisible && !player.isDisguised) {
      targetPos = player.position;
    }

    if (this.state === 'stagger') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.state = 'idle';
    } else if (this.state === 'aim') {
      this.stateTimer -= dt;
      this.rig.rightArm.rotation.x = -1.35;
      if (this.stateTimer <= 0) {
        this.activeWarning = null;
        const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        const from = new THREE.Vector3(this.pos.x, 1.48, this.pos.z);
        const end = from.clone().addScaledVector(fwd, 13.0);
        spawnEnergyBeam(this.scene, this.beams, from, end, 0xff5a66, 0.065, 0.22);
        this.sound.playArrowShot();

        // 判定直線命中玩家
        if (!player.isInvisible) {
          const toP = new THREE.Vector3().subVectors(player.position, this.pos).setY(0);
          const proj = toP.dot(fwd);
          if (proj > 0 && proj < 13.0) {
            const perp = Math.hypot(toP.x - fwd.x * proj, toP.z - fwd.z * proj);
            if (perp < 1.05) {
              player.takeDamage(this.isHawkeye ? 14 : 11, fwd);
            }
          }
        }
        this.state = 'recover';
        this.stateTimer = 0.75;
      }
    } else if (this.state === 'recover') {
      this.stateTimer -= dt;
      this.rig.rightArm.rotation.x *= Math.max(0, 1 - dt * 8);
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.shootCd = 1.5 + Math.random() * 0.7;
      }
    } else if (targetPos) {
      if (this.shootCd > 0) this.shootCd -= dt;
      const toT = new THREE.Vector3().subVectors(targetPos, this.pos).setY(0);
      const dist = toT.length();
      const desiredYaw = Math.atan2(toT.x, toT.z);
      this.yaw += normalizeAngle(desiredYaw - this.yaw) * Math.min(1, dt * 7);

      if (dist > 9.5) {
        toT.normalize();
        moveSpd = 3.4;
        this.pos.addScaledVector(toT, moveSpd * dt);
        this.world.resolveMovement(this.pos, 0.5);
      } else if (dist < 4.2) {
        toT.normalize();
        moveSpd = 2.6;
        this.pos.addScaledVector(toT, -moveSpd * dt);
        this.world.resolveMovement(this.pos, 0.5);
      } else if (this.shootCd <= 0) {
        this.yaw = desiredYaw;
        this.state = 'aim';
        this.stateTimer = 0.72;
        this.activeWarning = this.vfx.spawnLineWarning(this.pos, this.yaw, 13.0, 1.35, 0.72, 0xff5262);
      }
    }

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    if (this.state === 'idle') {
      animateHumanoidWalk(this.rig, dt, moveSpd, this.elapsed);
    }
  }
}

/**
 * =========================================================================
 * 德國廣場小戰 Boss：美國隊長（盾牌投擲直線預警＋迴力飛盾＋近身盾擊）
 * =========================================================================
 */
export class CaptainAmericaBoss {
  constructor(scene, capRig, world, vfx, sound, ui, { startPos, onDefeated } = {}) {
    this.scene = scene;
    this.rig = capRig;
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;
    this.ui = ui;
    this.onDefeated = onDefeated;

    this.pos = startPos.clone();
    this.yaw = Math.PI;
    this.active = false;
    this.maxFocus = 100;
    this.focus = 100;

    this.state = 'chase'; // 'chase' | 'throw_windup' | 'throwing' | 'bash_windup' | 'recover' | 'stagger'
    this.stateTimer = 0;
    this.attackCd = 1.4;
    this.hitFlashTimer = 0;
    this.flyingShield = null;
    this.activeWarning = null;
    this.knockVel = new THREE.Vector3();
    this.elapsed = 0;
    this.cycle = 0;

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
  }

  startFight(pos) {
    this.clearProjectiles();
    this.pos.copy(pos);
    this.yaw = Math.PI;
    this.focus = this.maxFocus;
    this.active = true;
    this.state = 'chase';
    this.attackCd = 1.3;
    this.rig.setShieldVisible(true);
    this.rig.root.position.copy(this.pos);
    this.ui.showBossBar(true, '美國隊長 史蒂夫·羅傑斯', 1);
  }

  stopFight() {
    this.active = false;
    this.clearProjectiles();
    this.rig.setShieldVisible(true);
    this.ui.showBossBar(false);
  }

  clearProjectiles() {
    if (this.flyingShield) {
      this.scene.remove(this.flyingShield.mesh);
      this.flyingShield = null;
    }
    if (this.activeWarning) {
      this.activeWarning.cancelled = true;
      this.activeWarning = null;
    }
  }

  takeFocusDamage(amount, pushDir, { isBackstab = false, isTelekinesis = false, isScepter = false } = {}) {
    if (!this.active) return;
    const dmg = isScepter ? 24 : isTelekinesis ? 18 : isBackstab ? 26 : Math.max(9, amount);
    this.focus = Math.max(0, this.focus - dmg);
    this.rig.setHitFlash(true, isScepter ? 0x52e4ff : 0x52ffbc);
    this.hitFlashTimer = 0.16;
    if (pushDir) this.knockVel.copy(pushDir).multiplyScalar(isTelekinesis ? 7.0 : 3.8);

    this.vfx.spawnBurst(new THREE.Vector3(this.pos.x, 1.4, this.pos.z), isScepter ? 0x52e4ff : 0xffe478, 16);
    this.vfx.spawnFloatingText(
      this.pos,
      isScepter ? `權杖衝擊 -${dmg}` : isBackstab ? `背刺 -${dmg}!` : `-${dmg}`,
      isScepter ? '#5ceeff' : '#ffe478'
    );

    if ((isBackstab || isScepter) && this.state === 'chase') {
      this.state = 'stagger';
      this.stateTimer = 0.55;
    }

    this.ui.updateBossBar(this.focus / this.maxFocus);
    if (this.focus <= 0) {
      this.stopFight();
      if (this.onDefeated) this.onDefeated();
    }
  }

  _spawnFlyingShield(dir) {
    const mesh = buildCapShieldMesh(0.45);
    const start = new THREE.Vector3(this.pos.x, 1.38, this.pos.z);
    mesh.position.copy(start);
    this.scene.add(mesh);
    this.rig.setShieldVisible(false);
    this.sound.playShieldThrow();

    this.flyingShield = {
      mesh,
      pos: start,
      dir: dir.clone().normalize(),
      returning: false,
      traveled: 0,
      maxDist: 15.5,
      hitPlayer: false
    };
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
      this.world.resolveMovement(this.pos, 0.58);
      this.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));
    }

    // 迴力飛盾更新
    if (this.flyingShield) {
      const fs = this.flyingShield;
      fs.mesh.rotation.y += dt * 22;
      const spd = 19.5;
      if (!fs.returning) {
        fs.pos.addScaledVector(fs.dir, spd * dt);
        fs.traveled += spd * dt;
        if (fs.traveled >= fs.maxDist || Math.hypot(fs.pos.x, fs.pos.z) > 17.5) {
          fs.returning = true;
          fs.hitPlayer = false;
        }
      } else {
        const back = new THREE.Vector3(this.pos.x - fs.pos.x, 0, this.pos.z - fs.pos.z);
        if (back.length() < 1.3) {
          this.scene.remove(fs.mesh);
          this.flyingShield = null;
          this.rig.setShieldVisible(true);
          if (this.state === 'throwing') {
            this.state = 'recover';
            this.stateTimer = 0.6;
          }
        } else {
          back.normalize();
          fs.pos.addScaledVector(back, spd * 1.1 * dt);
        }
      }
      if (this.flyingShield) {
        fs.mesh.position.copy(fs.pos);
        if (!fs.hitPlayer && !player.isInvisible) {
          const d = Math.hypot(player.position.x - fs.pos.x, player.position.z - fs.pos.z);
          if (d < 1.25) {
            fs.hitPlayer = true;
            const kDir = new THREE.Vector3(player.position.x - fs.pos.x, 0, player.position.z - fs.pos.z).normalize();
            player.takeDamage(18, kDir);
            if (!this.flyingShield) return;
          }
        }
      }
    }

    let targetPos = player.clone ? player.clone.pos : !player.isInvisible ? player.position : null;
    let moveSpd = 0;

    if (this.state === 'stagger') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.state = 'chase';
    } else if (this.state === 'throw_windup') {
      this.stateTimer -= dt;
      this.rig.leftArm.rotation.x = -1.8;
      if (this.stateTimer <= 0) {
        this.activeWarning = null;
        const dir = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        this._spawnFlyingShield(dir);
        this.state = 'throwing';
        this.stateTimer = 2.4;
      }
    } else if (this.state === 'throwing') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 && !this.flyingShield) {
        this.state = 'recover';
        this.stateTimer = 0.5;
      }
    } else if (this.state === 'bash_windup') {
      this.stateTimer -= dt;
      this.rig.leftArm.rotation.x = -1.4;
      if (this.stateTimer <= 0) {
        this.activeWarning = null;
        this.sound.playShieldThrow();
        const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        this.pos.addScaledVector(fwd, 2.2);
        this.world.resolveMovement(this.pos, 0.58);
        this.vfx.spawnShockwave(this.pos, 3.0, 0x52a8ff, 0.35);
        const toP = new THREE.Vector3().subVectors(player.position, this.pos).setY(0);
        if (toP.length() < 3.1 && !player.isInvisible) {
          player.takeDamage(16, toP.normalize());
        }
        this.state = 'recover';
        this.stateTimer = 0.72;
      }
    } else if (this.state === 'recover') {
      this.stateTimer -= dt;
      this.rig.leftArm.rotation.x *= Math.max(0, 1 - dt * 8);
      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.attackCd = 1.25;
      }
    } else if (targetPos) {
      if (this.attackCd > 0) this.attackCd -= dt;
      const toT = new THREE.Vector3().subVectors(targetPos, this.pos).setY(0);
      const dist = toT.length();
      const desiredYaw = Math.atan2(toT.x, toT.z);
      this.yaw += normalizeAngle(desiredYaw - this.yaw) * Math.min(1, dt * 7);

      if (this.attackCd <= 0) {
        this.cycle = (this.cycle + 1) % 2;
        this.yaw = desiredYaw;
        if (this.cycle === 0 || dist > 5.0) {
          // 盾牌投擲預警！
          this.state = 'throw_windup';
          this.stateTimer = 0.85;
          this.activeWarning = this.vfx.spawnLineWarning(this.pos, this.yaw, 15.5, 2.0, 0.85, 0x4aa8ff);
          this.vfx.spawnFloatingText(this.pos, '盾牌投擲預警！', '#78c8ff');
        } else {
          this.state = 'bash_windup';
          this.stateTimer = 0.65;
          this.activeWarning = this.vfx.spawnConeWarning(this.pos, this.yaw, 3.3, Math.PI / 3.0, 0.65, 0xff5a66);
        }
      } else if (dist > 3.2) {
        toT.normalize();
        moveSpd = 4.3;
        this.pos.addScaledVector(toT, moveSpd * dt);
        this.world.resolveMovement(this.pos, 0.58);
      }
    } else {
      this.yaw += Math.sin(this.elapsed * 2.4) * dt * 1.1;
    }

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    if (this.state === 'chase') {
      animateHumanoidWalk(this.rig, dt, moveSpd, this.elapsed);
    }
  }
}

/**
 * =========================================================================
 * 紐約大戰：奇塔瑞友軍（按 4 號令奇塔瑞召喚，主動攻擊並吸引復仇者 Boss 注意）
 * =========================================================================
 */
export class ChitauriAlly {
  constructor(scene, world, vfx, sound, spawnPos, { permanent = false } = {}) {
    this.scene = scene;
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;
    this.permanent = permanent;
    this.rig = createChitauriWarriorCharacter({ showNameplate: !permanent });
    this.pos = spawnPos.clone();
    this.yaw = Math.PI;
    this.life = permanent ? Infinity : 18.0;
    this.shootCd = 0.7 + Math.random() * 0.6;
    this.dead = false;
    this.beams = [];
    this.elapsed = Math.random() * 4;

    this.rig.root.position.copy(this.pos);
    scene.add(this.rig.root);
    vfx.spawnBurst(new THREE.Vector3(this.pos.x, 1.3, this.pos.z), 0x52e4ff, 16);
  }

  destroy() {
    if (this.dead) return;
    this.dead = true;
    for (const b of this.beams) {
      if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
    }
    this.beams = [];
    this.scene.remove(this.rig.root);
  }

  update(dt, activeBoss, playerPos) {
    if (this.dead) return;
    this.elapsed += dt;
    if (!this.permanent) {
      this.life -= dt;
      if (this.life <= 0) {
        this.vfx.spawnBurst(new THREE.Vector3(this.pos.x, 1.2, this.pos.z), 0x4ad6ff, 12);
        this.destroy();
        return;
      }
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      if (b.age >= b.duration) {
        if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
        this.beams.splice(i, 1);
      } else {
        b.mat.opacity = 1 - b.age / b.duration;
      }
    }

    if (this.shootCd > 0) this.shootCd -= dt;
    let moveSpd = 0;

    if (activeBoss && activeBoss.active) {
      const toB = new THREE.Vector3().subVectors(activeBoss.pos, this.pos).setY(0);
      const dist = toB.length();
      this.yaw = Math.atan2(toB.x, toB.z);
      if (dist > 6.5) {
        toB.normalize();
        moveSpd = 4.6;
        this.pos.addScaledVector(toB, moveSpd * dt);
        this.world.resolveMovement(this.pos, 0.5);
      } else if (this.shootCd <= 0) {
        this.shootCd = 1.25;
        const from = new THREE.Vector3(this.pos.x, 1.45, this.pos.z);
        const to = new THREE.Vector3(activeBoss.pos.x, (activeBoss.hoverY || 0) + 1.45, activeBoss.pos.z);
        spawnEnergyBeam(this.scene, this.beams, from, to, 0x52e8ff, 0.08, 0.2);
        this.sound.playRepulsor();
        activeBoss.takeFocusDamage(8, toB.normalize(), { isChitauri: true });
      }
    } else if (playerPos) {
      const toP = new THREE.Vector3().subVectors(playerPos, this.pos).setY(0);
      if (toP.length() > 4.0) {
        toP.normalize();
        moveSpd = 4.2;
        this.pos.addScaledVector(toP, moveSpd * dt);
        this.world.resolveMovement(this.pos, 0.5);
        this.yaw = Math.atan2(toP.x, toP.z);
      }
    }

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    animateHumanoidWalk(this.rig, dt, moveSpd, this.elapsed);
  }
}

/**
 * =========================================================================
 * 紐約大戰輪番復仇者 Boss（鋼鐵人飛行射擊 / 索爾雷電 / 浩克跳躍重擊大範圍預警）
 * 目標：靠分身／隱形／權杖／奇塔瑞友軍撐過傳送門倒數，而非全滅他們！
 * =========================================================================
 */
export class NewYorkAvengerBoss {
  constructor(scene, rig, kind, world, vfx, sound) {
    this.scene = scene;
    this.rig = rig;
    this.kind = kind; // 'ironman' | 'thor' | 'hulk'
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;

    this.pos = new THREE.Vector3(0, 0, -10);
    this.hoverY = kind === 'ironman' ? 2.6 : 0;
    this.yaw = 0;
    this.active = false;

    this.state = 'chase';
    this.stateTimer = 0;
    this.attackCd = 1.4;
    this.hitFlashTimer = 0;
    this.staggerAccum = 0;
    this.knockVel = new THREE.Vector3();
    this.elapsed = 0;
    this.cycle = 0;

    this.pendingStrikes = [];
    this.beams = [];
    this.activeWarning = null;

    // 浩克跳躍重擊參數
    this.leapStart = new THREE.Vector3();
    this.leapTarget = new THREE.Vector3();
    this.leapDuration = 1.15;
    this.leapElapsed = 0;
    this.leapRadius = 5.2;

    this.rig.root.visible = false;
    scene.add(this.rig.root);
  }

  activate(spawnPos) {
    this.clearEffects();
    this.pos.copy(spawnPos);
    this.hoverY = this.kind === 'ironman' ? 2.6 : 0;
    this.yaw = 0;
    this.active = true;
    this.state = 'chase';
    this.attackCd = 1.2;
    this.rig.root.visible = true;
    this.rig.root.position.set(this.pos.x, this.hoverY, this.pos.z);
    if (this.kind === 'ironman') {
      this.rig.setHoverThrusters(true);
    }
    this.vfx.spawnShockwave(this.pos, 4.5, this.kind === 'hulk' ? 0x5ce668 : this.kind === 'thor' ? 0x52dcff : 0xff7842, 0.5);
  }

  deactivate() {
    this.active = false;
    this.clearEffects();
    this.rig.root.visible = false;
    if (this.kind === 'ironman') {
      this.rig.setHoverThrusters(false);
    }
  }

  clearEffects() {
    this.pendingStrikes = [];
    if (this.activeWarning) {
      this.activeWarning.cancelled = true;
      this.activeWarning = null;
    }
    for (const b of this.beams) {
      if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
    }
    this.beams = [];
  }

  takeFocusDamage(amount, pushDir, { isScepter = false, isTelekinesis = false, isBackstab = false, isChitauri = false } = {}) {
    if (!this.active) return;
    this.rig.setHitFlash(true, isScepter ? 0x52e4ff : 0x52ffbc);
    this.hitFlashTimer = 0.14;

    if (pushDir && this.state !== 'hulk_leap') {
      const k = this.kind === 'hulk' ? 1.8 : isTelekinesis ? 6.5 : 3.2;
      this.knockVel.copy(pushDir).multiplyScalar(k);
    }

    if (!isChitauri) {
      this.vfx.spawnFloatingText(
        new THREE.Vector3(this.pos.x, this.hoverY, this.pos.z),
        isScepter ? '心靈壓制！' : isBackstab ? '牽制背刺！' : '受阻！',
        isScepter ? '#5ceeff' : '#68ffbe'
      );
    }

    // 累積壓制或被權杖／背刺擊中時短暫硬直拖延（讓周旋極具回饋感！）
    this.staggerAccum += isScepter ? 28 : isBackstab ? 24 : amount;
    if (this.staggerAccum >= 32 && this.state === 'chase') {
      this.staggerAccum = 0;
      this.state = 'stagger';
      this.stateTimer = 0.85;
    }
  }

  update(dt, player, chitauriAllies = []) {
    if (!this.active) return;
    this.elapsed += dt;

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      if (b.age >= b.duration) {
        if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
        this.beams.splice(i, 1);
      } else {
        b.mat.opacity = 1 - b.age / b.duration;
      }
    }

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      if (this.hitFlashTimer === 0) this.rig.setHitFlash(false);
    }

    if (this.knockVel.lengthSq() > 0.04 && this.state !== 'hulk_leap') {
      this.pos.addScaledVector(this.knockVel, dt);
      this.world.resolveMovement(this.pos, 0.72);
      this.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));
    }

    // 更新倒數落雷／鋼鐵人轟擊預警圈
    for (let i = this.pendingStrikes.length - 1; i >= 0; i--) {
      const s = this.pendingStrikes[i];
      s.timer -= dt;
      if (s.timer <= 0) {
        this.pendingStrikes.splice(i, 1);
        if (s.type === 'lightning') {
          this.vfx.spawnLightningBolt(s.pos);
          this.sound.playThunder();
        } else if (s.type === 'repulsor') {
          const from = new THREE.Vector3(this.pos.x, this.hoverY + 1.4, this.pos.z);
          spawnEnergyBeam(this.scene, this.beams, from, new THREE.Vector3(s.pos.x, 0.2, s.pos.z), 0x76f0ff, 0.14, 0.28);
          this.vfx.spawnShockwave(s.pos, s.radius, 0x52dcff, 0.36);
          this.vfx.spawnBurst(new THREE.Vector3(s.pos.x, 0.4, s.pos.z), 0xffaa44, 14);
          this.sound.playRepulsor();
        }
        const d = Math.hypot(player.position.x - s.pos.x, player.position.z - s.pos.z);
        if (d < s.radius && !player.isInvisible) {
          const kDir = new THREE.Vector3(player.position.x - s.pos.x, 0, player.position.z - s.pos.z).normalize();
          player.takeDamage(s.damage, kDir);
        }
      }
    }

    // 仇恨選擇：分身 > 奇塔瑞友軍 > 非隱形洛基
    let targetPos = null;
    if (player.clone) {
      targetPos = player.clone.pos;
    } else if (chitauriAllies.length > 0 && Math.random() < 0.75) {
      targetPos = chitauriAllies[0].pos;
    } else if (!player.isInvisible && !player.isDisguised) {
      targetPos = player.position;
    } else if (chitauriAllies.length > 0) {
      targetPos = chitauriAllies[0].pos;
    }

    let moveSpd = 0;

    if (this.state === 'stagger') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.state = 'chase';
    } else if (this.state === 'hulk_leap') {
      // ===== 浩克跳躍重擊拋物線＋落地大範圍震撼 =====
      this.leapElapsed += dt;
      const p = Math.min(1, this.leapElapsed / this.leapDuration);
      this.pos.lerpVectors(this.leapStart, this.leapTarget, p);
      this.hoverY = Math.sin(p * Math.PI) * 8.5;
      this.rig.leftArm.rotation.x = -2.4;
      this.rig.rightArm.rotation.x = -2.4;

      if (p >= 1) {
        this.hoverY = 0;
        this.activeWarning = null;
        this.sound.playHulkSmash();
        this.vfx.spawnShockwave(this.pos, this.leapRadius, 0x5ce668, 0.55);
        this.vfx.spawnShockwave(this.pos, this.leapRadius * 0.65, 0xffe478, 0.42);
        this.vfx.spawnBurst(new THREE.Vector3(this.pos.x, 0.5, this.pos.z), 0xc8c2b6, 26, 1.5);
        this.vfx.triggerHitstop(0.055, 0.48);

        const d = Math.hypot(player.position.x - this.pos.x, player.position.z - this.pos.z);
        if (d < this.leapRadius && !player.isInvisible) {
          const kDir = new THREE.Vector3(player.position.x - this.pos.x, 0, player.position.z - this.pos.z).normalize();
          player.takeDamage(26, kDir);
        }
        this.state = 'recover';
        this.stateTimer = 1.05;
      }
    } else if (this.state === 'windup') {
      this.stateTimer -= dt;
      if (this.kind === 'ironman') {
        this.rig.rightArm.rotation.x = -1.5;
        this.rig.leftArm.rotation.x = -1.5;
      } else if (this.kind === 'thor') {
        this.rig.rightArm.rotation.x = -2.6;
        this.rig.setLightningAura(0.95);
      } else if (this.kind === 'hulk') {
        this.rig.leftArm.rotation.x = -2.1;
        this.rig.rightArm.rotation.x = -2.1;
      }

      if (this.stateTimer <= 0) {
        if (this.kind === 'ironman' && this.cycle === 1) {
          // 鋼鐵人直線胸口聚能砲
          const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
          const from = new THREE.Vector3(this.pos.x, this.hoverY + 1.45, this.pos.z);
          const to = new THREE.Vector3(this.pos.x + fwd.x * 18, 1.1, this.pos.z + fwd.z * 18);
          spawnEnergyBeam(this.scene, this.beams, from, to, 0x76f2ff, 0.3, 0.42);
          this.sound.playRepulsor();
          if (!player.isInvisible) {
            const toP = new THREE.Vector3().subVectors(player.position, this.pos).setY(0);
            const proj = toP.dot(fwd);
            if (proj > 0 && proj < 18.0) {
              const perp = Math.hypot(toP.x - fwd.x * proj, toP.z - fwd.z * proj);
              if (perp < 1.55) {
                player.takeDamage(22, fwd);
              }
            }
          }
        } else if (this.kind === 'hulk') {
          // 浩克雙拳震地
          this.sound.playHulkSmash();
          this.vfx.spawnShockwave(this.pos, 4.2, 0x5ce668, 0.45);
          this.vfx.triggerHitstop(0.04, 0.35);
          const toP = new THREE.Vector3().subVectors(player.position, this.pos).setY(0);
          if (toP.length() < 4.1 && !player.isInvisible) {
            player.takeDamage(20, toP.normalize());
          }
        }
        this.activeWarning = null;
        this.state = 'recover';
        this.stateTimer = 0.85;
      }
    } else if (this.state === 'recover') {
      this.stateTimer -= dt;
      this.rig.leftArm.rotation.x *= Math.max(0, 1 - dt * 8);
      this.rig.rightArm.rotation.x *= Math.max(0, 1 - dt * 8);
      if (this.kind === 'thor') this.rig.setLightningAura(0.25);
      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.attackCd = 1.4;
      }
    } else {
      if (this.attackCd > 0) this.attackCd -= dt;

      if (this.kind === 'ironman') {
        // 鋼鐵人繞場懸空飛行
        this.hoverY = 2.65 + Math.sin(this.elapsed * 2.4) * 0.45;
        if (targetPos) {
          const toT = new THREE.Vector3().subVectors(targetPos, this.pos).setY(0);
          const dist = toT.length();
          this.yaw += normalizeAngle(Math.atan2(toT.x, toT.z) - this.yaw) * Math.min(1, dt * 6);
          const side = new THREE.Vector3(-toT.z, 0, toT.x).normalize();
          this.pos.addScaledVector(side, 4.2 * dt);
          if (dist > 11) this.pos.addScaledVector(toT.normalize(), 3.8 * dt);
          else if (dist < 6) this.pos.addScaledVector(toT.normalize(), -3.0 * dt);
          this.world.resolveMovement(this.pos, 0.7);

          if (this.attackCd <= 0) {
            this.cycle = (this.cycle + 1) % 2;
            this.yaw = Math.atan2(toT.x, toT.z);
            this.state = 'windup';
            if (this.cycle === 0) {
              // 飛行衝擊炮連射（3 個地面紅圈預警）
              this.stateTimer = 1.1;
              this.vfx.spawnFloatingText(new THREE.Vector3(this.pos.x, this.hoverY, this.pos.z), '鋼鐵人：衝擊炮掃射！', '#78ecff');
              for (let k = 0; k < 3; k++) {
                const sp = targetPos.clone().add(
                  new THREE.Vector3(k === 0 ? 0 : (k === 1 ? -3.0 : 3.0), 0, k === 0 ? 0 : (Math.random() - 0.5) * 3.5)
                );
                this.world.resolveMovement(sp, 0.5);
                this.vfx.spawnCircleWarning(sp, 2.5, 1.05 + k * 0.22, 0xff5252);
                this.pendingStrikes.push({ type: 'repulsor', pos: sp, radius: 2.5, damage: 17, timer: 1.05 + k * 0.22 });
              }
            } else {
              // 直線聚能光束預警
              this.stateTimer = 0.95;
              this.activeWarning = this.vfx.spawnLineWarning(this.pos, this.yaw, 18.0, 2.6, 0.95, 0x52dcff);
              this.vfx.spawnFloatingText(new THREE.Vector3(this.pos.x, this.hoverY, this.pos.z), '鋼鐵人：聚能砲鎖定！', '#78ecff');
            }
          }
        }
      } else if (this.kind === 'thor') {
        this.rig.lightningRing.rotation.z += dt * 3.5;
        if (targetPos) {
          const toT = new THREE.Vector3().subVectors(targetPos, this.pos).setY(0);
          const dist = toT.length();
          this.yaw += normalizeAngle(Math.atan2(toT.x, toT.z) - this.yaw) * Math.min(1, dt * 6);
          if (this.attackCd <= 0) {
            this.state = 'windup';
            this.stateTimer = 1.2;
            this.vfx.spawnFloatingText(this.pos, '索爾：九界雷霆！', '#6ce2ff');
            const pts = [
              targetPos.clone(),
              targetPos.clone().add(new THREE.Vector3(-3.4, 0, -2.2)),
              targetPos.clone().add(new THREE.Vector3(3.4, 0, 2.2))
            ];
            for (const sp of pts) {
              this.world.resolveMovement(sp, 0.5);
              this.vfx.spawnCircleWarning(sp, 2.75, 1.2, 0xff4658);
              this.pendingStrikes.push({ type: 'lightning', pos: sp, radius: 2.75, damage: 22, timer: 1.2 });
            }
          } else if (dist > 3.6) {
            toT.normalize();
            moveSpd = 4.2;
            this.pos.addScaledVector(toT, moveSpd * dt);
            this.world.resolveMovement(this.pos, 0.65);
          }
        } else {
          this.yaw += Math.sin(this.elapsed * 2.2) * dt * 1.1;
        }
      } else if (this.kind === 'hulk') {
        if (targetPos) {
          const toT = new THREE.Vector3().subVectors(targetPos, this.pos).setY(0);
          const dist = toT.length();
          this.yaw += normalizeAngle(Math.atan2(toT.x, toT.z) - this.yaw) * Math.min(1, dt * 5.5);

          if (this.attackCd <= 0) {
            this.cycle = (this.cycle + 1) % 2;
            if (this.cycle === 0 || dist > 5.0) {
              // 浩克跳躍重擊（大範圍紅色預警圈！）
              this.leapStart.copy(this.pos);
              this.leapTarget.copy(targetPos);
              this.world.resolveMovement(this.leapTarget, 0.9);
              this.leapElapsed = 0;
              this.leapDuration = 1.18;
              this.state = 'hulk_leap';
              this.activeWarning = this.vfx.spawnCircleWarning(this.leapTarget, this.leapRadius, this.leapDuration, 0xff3b47);
              this.vfx.spawnFloatingText(this.pos, '浩克：跳躍重擊預警！', '#68ff7a');
            } else {
              // 近距離雙拳震地
              this.state = 'windup';
              this.stateTimer = 0.82;
              this.activeWarning = this.vfx.spawnCircleWarning(this.pos, 4.2, 0.82, 0xff4a54);
              this.vfx.spawnFloatingText(this.pos, '浩克怒砸！', '#68ff7a');
            }
          } else if (dist > 3.4) {
            toT.normalize();
            moveSpd = 4.8;
            this.pos.addScaledVector(toT, moveSpd * dt);
            this.world.resolveMovement(this.pos, 0.85);
          }
        } else {
          this.yaw += Math.sin(this.elapsed * 2.0) * dt * 1.0;
        }
      }
    }

    this.rig.root.position.set(this.pos.x, this.hoverY, this.pos.z);
    this.rig.root.rotation.y = this.yaw;
    if (this.kind !== 'ironman' && this.state === 'chase') {
      animateHumanoidWalk(this.rig, dt, moveSpd, this.elapsed);
    }
  }
}

/**
 * =========================================================================
 * 紐約大戰：奇塔瑞飛艇飛行控制器（4B 穿梭曼哈頓高樓）
 * 精修：傾斜轉向壓彎、加速速度感與動態尾焰軌跡、右鍵/G 權杖藍色能量彈射擊、
 *       以及靠近巡游利維坦背部時按 V/E 降落站上背部射擊裝甲節點再按 V 起飛！
 * =========================================================================
 */
export class ChitauriFlightController {
  constructor(chariotGroup, lokiRig, camera, world, vfx, sound, { scene = null, domElement = null, ui = null, onCheckpoint, onComplete } = {}) {
    this.chariot = chariotGroup;
    this.loki = lokiRig;
    this.camera = camera;
    this.world = world;
    this.vfx = vfx;
    this.sound = sound;
    this.scene = scene;
    this.domElement = domElement;
    this.ui = ui;
    this.onCheckpoint = onCheckpoint;
    this.onComplete = onComplete;

    this.pos = new THREE.Vector3(0, 18, 6);
    this.velX = 0;
    this.velY = 0;
    this.roll = 0;
    this.pitch = 0;
    this.yawOffset = 0;
    this.speed = 26;
    this.boosting = false;
    this.boostEnergy = 100;
    this.passedCount = 0;
    this.totalRings = world.flightRings ? world.flightRings.length : 5;
    this.completed = false;
    this.fireCd = 0;
    this.scepterCd = 0;
    this.bolts = [];
    this.speedTrails = [];
    this.elapsed = 0;

    // 利維坦背部著陸互動（按 V/E 降落至巡游利維坦背部站立射擊，按 V 再次起飛）
    this.onLeviathan = null; // { leviathan, localX, localZ, camYaw, camPitch }
    this.nearbyLeviathanLanding = null;
    this.boltSystem = scene ? new ScepterBoltSystem(scene, vfx, sound, ui) : null;

    this.keys = { w: false, a: false, s: false, d: false, boost: false, shoot: false };
    this.holdingShootMouse = false;
    this.isDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;

    this._onPointerDown = (e) => {
      if (e.button === 2) {
        this.holdingShootMouse = true;
        this.fireScepterBolt();
      } else if (e.button === 0 && this.onLeviathan) {
        this.isDragging = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      }
    };
    this._onPointerMove = (e) => {
      if (!this.isDragging || !this.onLeviathan) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.onLeviathan.camYaw -= dx * 0.006;
      this.onLeviathan.camPitch = Math.max(0.14, Math.min(1.05, this.onLeviathan.camPitch + dy * 0.005));
    };
    this._onPointerUp = (e) => {
      if (!e || e.button === 2) this.holdingShootMouse = false;
      if (!e || e.button === 0) this.isDragging = false;
    };
    if (this.domElement) {
      this.domElement.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
    }

    // 讓洛基帥氣面向前方站立於奇塔瑞飛艇甲板上（飛艇已轉向 -Z 朝史塔克大樓）
    this.loki.setSitting(false);
    this.loki.root.position.set(0, 0.24, -0.12);
    this.loki.root.rotation.set(0, 0, 0);
    this.chariot.add(this.loki.root);
    this.chariot.position.copy(this.pos);
    this.chariot.rotation.y = Math.PI;
  }

  dispose() {
    if (this.domElement) {
      this.domElement.removeEventListener('pointerdown', this._onPointerDown);
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerup', this._onPointerUp);
    }
    if (this.boltSystem) this.boltSystem.clearAll();
    for (const tr of this.speedTrails) {
      if (tr.mesh.parent) tr.mesh.parent.remove(tr.mesh);
    }
    this.speedTrails = [];
  }

  setKey(code, pressed) {
    if (code === 'KeyW' || code === 'ArrowUp') this.keys.w = pressed;
    if (code === 'KeyS' || code === 'ArrowDown') this.keys.s = pressed;
    if (code === 'KeyA' || code === 'ArrowLeft') this.keys.a = pressed;
    if (code === 'KeyD' || code === 'ArrowRight') this.keys.d = pressed;
    if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'Space') this.keys.boost = pressed;
    if (code === 'KeyG') {
      this.keys.shoot = pressed;
      if (pressed) this.fireScepterBolt();
    }
  }

  clearKeys() {
    this.keys.w = false;
    this.keys.a = false;
    this.keys.s = false;
    this.keys.d = false;
    this.keys.boost = false;
    this.keys.shoot = false;
    this.holdingShootMouse = false;
    this.isDragging = false;
  }

  toggleLeviathanLanding() {
    if (this.onLeviathan) {
      // 從利維坦背部重新起飛！
      const lev = this.onLeviathan.leviathan;
      const worldPos = new THREE.Vector3();
      lev.localToWorld(this.onLeviathan.localX, this.onLeviathan.localZ, worldPos);
      this.pos.set(
        Math.max(-14, Math.min(14, worldPos.x)),
        Math.max(10, Math.min(34, worldPos.y + 2.2)),
        worldPos.z
      );
      this.onLeviathan = null;
      this.chariot.visible = true;
      this.loki.root.position.set(0, 0.24, -0.12);
      this.loki.root.rotation.set(0, 0, 0);
      this.chariot.add(this.loki.root);
      this.sound.playChariotBoost();
      this.vfx.spawnBurst(this.pos, 0x52e8ff, 18, 1.3);
      if (this.ui) this.ui.showToast('奇塔瑞飛艇重新起飛！', '繼續穿過高樓光環衝向曼哈頓街頭！', 'normal', 2600);
      return true;
    }

    if (this.nearbyLeviathanLanding) {
      const info = this.nearbyLeviathanLanding;
      this.onLeviathan = {
        leviathan: info.leviathan,
        localX: info.localX,
        localZ: info.localZ,
        camYaw: Math.PI,
        camPitch: 0.34,
        lokiYaw: Math.PI
      };
      this.nearbyLeviathanLanding = null;
      this.chariot.visible = false;
      if (this.scene) this.scene.add(this.loki.root);
      this.sound.playHit(false);
      const wp = new THREE.Vector3();
      info.leviathan.localToWorld(info.localX, info.localZ, wp);
      this.vfx.spawnBurst(wp, 0xffc857, 18, 1.2);
      if (this.ui) {
        this.ui.showToast(
          '降落利維坦巨獸背部！',
          '按住右鍵或 G 鍵用權杖射擊背部發光「裝甲節點」冒出火花！按 V 隨時起飛繼續衝刺！',
          'shard',
          4000
        );
      }
      return true;
    }
    return false;
  }

  fireScepterBolt() {
    if (!this.scene || this.scepterCd > 0) return;
    if (!this.boltSystem) this.boltSystem = new ScepterBoltSystem(this.scene, this.vfx, this.sound, this.ui);
    this.scepterCd = 0.22;
    this.loki.playScepterCastAnim();
    this.sound.playScepterBolt();

    const origin = this.onLeviathan
      ? new THREE.Vector3(this.loki.root.position.x, this.loki.root.position.y + 1.5, this.loki.root.position.z)
      : new THREE.Vector3(this.pos.x, this.pos.y + 1.45, this.pos.z - 1.5);

    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir).normalize();
    let aimTarget = this.camera.position.clone().addScaledVector(camDir, 45);

    // 輔助瞄準鄰近的利維坦裝甲節點
    let bestAng = 0.24;
    const tmpN = new THREE.Vector3();
    for (const lev of this.world.leviathans || []) {
      for (const node of lev.armorNodes || []) {
        lev.getNodeWorldPos(node, tmpN);
        const toN = new THREE.Vector3().subVectors(tmpN, this.camera.position);
        const d = toN.length();
        if (d > 1.2 && d < 65) {
          const ang = Math.acos(Math.max(-1, Math.min(1, camDir.dot(toN.normalize()))));
          if (ang < bestAng) {
            bestAng = ang;
            aimTarget = tmpN.clone();
          }
        }
      }
    }

    const dir = new THREE.Vector3().subVectors(aimTarget, origin).normalize();
    this.boltSystem.spawnBolt(origin, dir, { speed: 92, damage: 20, maxLife: 1.5 });
    this.vfx.spawnBurst(origin, 0x68f0ff, 6, 0.7);
  }

  firePlasma(scene) {
    if (this.fireCd > 0) return;
    this.fireCd = 0.26;
    this.sound.playScepterBeam();
    const bolt = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.16, 1.4, 6, 10),
      new THREE.MeshBasicMaterial({ color: 0x68f0ff })
    );
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(this.pos.x, this.pos.y + 0.5, this.pos.z - 2.2);
    scene.add(bolt);
    this.bolts.push({ mesh: bolt, life: 1.4 });
  }

  getHudState() {
    if (this.onLeviathan) {
      const lev = this.onLeviathan.leviathan;
      const cracked = (lev.armorNodes || []).filter((n) => n.overloaded).length;
      const total = (lev.armorNodes || []).length;
      return {
        speedKmh: 38,
        boostPct: 100,
        boosting: false,
        passed: this.passedCount,
        total: this.totalRings,
        labelLeft: `🐋 站立於 ${lev.name} 背部`,
        labelRight: `⚡ 過載裝甲節點 ${cracked} / ${total}`,
        tipHtml: '<kbd>WASD</kbd> 背部移動　<kbd>右鍵 / G</kbd> 權杖射擊裝甲節點　<kbd>V</kbd> 重新起飛衝刺'
      };
    }
    return {
      speedKmh: Math.round(this.speed * 4.8),
      boostPct: Math.round(this.boostEnergy),
      boosting: this.boosting,
      passed: this.passedCount,
      total: this.totalRings,
      labelLeft: `🚀 飛艇航速 <strong>${Math.round(this.speed * 4.8)}</strong> km/h`,
      labelRight: this.nearbyLeviathanLanding
        ? '🐋 <strong>按 V / E 降落利維坦背部！</strong>'
        : `✦ 高樓檢查點 <strong>${this.passedCount} / ${this.totalRings}</strong>`,
      tipHtml:
        '<kbd>A / D</kbd> 傾斜轉向　<kbd>W / S</kbd> 升降　<kbd>Shift / 空白鍵</kbd> 加速尾焰　<kbd>右鍵 / G</kbd> 權杖射擊　<kbd>V</kbd> 降落利維坦'
    };
  }

  update(dt, canMove = true) {
    if (this.completed) return;
    this.elapsed += dt;
    if (this.fireCd > 0) this.fireCd = Math.max(0, this.fireCd - dt);
    if (this.scepterCd > 0) this.scepterCd = Math.max(0, this.scepterCd - dt);

    if (canMove && (this.holdingShootMouse || this.keys.shoot) && this.scepterCd <= 0) {
      this.fireScepterBolt();
    }

    if (this.boltSystem) {
      this.boltSystem.update(dt, { leviathans: this.world.leviathans || [] });
    }

    // 飛艇電漿彈更新
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      b.mesh.position.z -= 88 * dt;
      if (b.life <= 0) {
        if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
        this.bolts.splice(i, 1);
      }
    }

    // 速度軌跡更新
    for (let i = this.speedTrails.length - 1; i >= 0; i--) {
      const tr = this.speedTrails[i];
      tr.age += dt;
      const t = tr.age / tr.duration;
      if (t >= 1) {
        if (tr.mesh.parent) tr.mesh.parent.remove(tr.mesh);
        this.speedTrails.splice(i, 1);
      } else {
        tr.mat.opacity = (1 - t) * 0.6;
      }
    }

    if (!canMove) return;

    // ===== 4B 中站立於利維坦背部模式 =====
    if (this.onLeviathan) {
      const st = this.onLeviathan;
      const lev = st.leviathan;
      let moveSpd = 0;
      const fIn = (this.keys.w ? 1 : 0) - (this.keys.s ? 1 : 0);
      const rIn = (this.keys.d ? 1 : 0) - (this.keys.a ? 1 : 0);
      if (fIn !== 0 || rIn !== 0) {
        const cfX = Math.sin(st.camYaw);
        const cfZ = Math.cos(st.camYaw);
        const crX = -cfZ;
        const crZ = cfX;
        let wx = cfX * fIn + crX * rIn;
        let wz = cfZ * fIn + crZ * rIn;
        const len = Math.hypot(wx, wz) || 1;
        wx /= len;
        wz /= len;
        moveSpd = 5.0;
        const cosY = Math.cos(-lev.yaw);
        const sinY = Math.sin(-lev.yaw);
        st.localX = Math.max(-lev.deckHalfWidth, Math.min(lev.deckHalfWidth, st.localX + (wx * cosY + wz * sinY) * moveSpd * dt));
        st.localZ = Math.max(lev.deckMinZ, Math.min(lev.deckMaxZ, st.localZ + (-wx * sinY + wz * cosY) * moveSpd * dt));
        st.lokiYaw = Math.atan2(wx, wz);
      }

      const wp = new THREE.Vector3();
      lev.localToWorld(st.localX, st.localZ, wp);
      this.loki.root.position.copy(wp);
      this.loki.root.rotation.set(0, st.lokiYaw, 0);
      this.loki.updateAnimation(dt, moveSpd, this.elapsed);

      const focus = new THREE.Vector3(wp.x, wp.y + 1.5, wp.z);
      const hD = Math.cos(st.camPitch) * 7.8;
      const vD = Math.sin(st.camPitch) * 7.8;
      this.camera.position.lerp(
        new THREE.Vector3(focus.x - Math.sin(st.camYaw) * hD, focus.y + vD, focus.z - Math.cos(st.camYaw) * hD),
        Math.min(1, dt * 10)
      );
      this.camera.lookAt(focus);
      return;
    }

    // 加速控制（Shift / 空白鍵）
    const wantsBoost = this.keys.boost && this.boostEnergy > 6;
    if (wantsBoost && !this.boosting) {
      this.sound.playChariotBoost();
    }
    this.boosting = wantsBoost;
    if (this.boosting) {
      this.boostEnergy = Math.max(0, this.boostEnergy - dt * 32);
    } else {
      this.boostEnergy = Math.min(100, this.boostEnergy + dt * 22);
    }

    const targetSpeed = this.boosting ? 46 : 26;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 5);

    // 左右轉向與上下爬升
    const steerX = (this.keys.d ? 1 : 0) - (this.keys.a ? 1 : 0);
    const steerY = (this.keys.w ? 1 : 0) - (this.keys.s ? 1 : 0);

    this.velX += (steerX * 19.5 - this.velX) * Math.min(1, dt * 6.5);
    this.velY += (steerY * 13.0 - this.velY) * Math.min(1, dt * 6.5);

    this.pos.x += this.velX * dt;
    this.pos.y += this.velY * dt;
    this.pos.z -= this.speed * dt;

    // 限制在曼哈頓摩天大樓峽谷內（不會卡牆）
    this.pos.x = Math.max(-14.5, Math.min(14.5, this.pos.x));
    this.pos.y = Math.max(8.5, Math.min(34.0, this.pos.y));

    // 中道高樓柔和推開避障
    for (const ob of this.world.buildingObstacles || []) {
      const dx = this.pos.x - ob.x;
      const dz = this.pos.z - ob.z;
      const dist = Math.hypot(dx, dz);
      if (dist < ob.radius) {
        const push = ob.radius - dist + 0.4;
        this.pos.x += (dx / (dist || 1)) * push;
        this.vfx.triggerHitstop(0.02, 0.16);
      }
    }

    // 檢查是否靠近 2 隻利維坦巨獸的背部平台
    this.nearbyLeviathanLanding = null;
    for (const lev of this.world.leviathans || []) {
      const hitZone = lev.checkLandingZone(this.pos);
      if (hitZone) {
        this.nearbyLeviathanLanding = hitZone;
        break;
      }
    }

    // 流暢傾側（Bank）、微偏航轉向（Yaw）與俯仰（Pitch）姿態
    const targetRoll = steerX * 0.52;
    const targetPitch = steerY * 0.24;
    const targetYawOff = -steerX * 0.22;
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 7);
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 7);
    this.yawOffset += (targetYawOff - this.yawOffset) * Math.min(1, dt * 7);

    this.chariot.position.copy(this.pos);
    this.chariot.rotation.set(-this.pitch, Math.PI + this.yawOffset, this.roll);

    // 動態尾焰拉長＋加速流光氣流線
    const flameLen = this.boosting ? 2.35 : 1.05;
    for (const fl of this.chariot.userData.thrusters || []) {
      fl.scale.set(
        this.boosting ? 1.35 : 1.0,
        this.boosting ? 1.35 : 1.0,
        flameLen + Math.sin(this.elapsed * 30) * 0.28
      );
    }
    if (this.scene && Math.random() < dt * (this.boosting ? 32 : 12)) {
      const mat = new THREE.MeshBasicMaterial({
        color: this.boosting ? 0xb4f8ff : 0x48d2ff,
        transparent: true,
        opacity: this.boosting ? 0.72 : 0.35,
        depthWrite: false
      });
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, this.boosting ? 2.4 : 1.1, 4, 8), mat);
      m.rotation.x = Math.PI / 2;
      m.position.set(
        this.pos.x + (Math.random() - 0.5) * 2.2,
        this.pos.y + (Math.random() - 0.5) * 0.8,
        this.pos.z + 2.2
      );
      this.scene.add(m);
      this.speedTrails.push({ mesh: m, mat, age: 0, duration: 0.28 });
    }

    if (this.loki.cape) {
      this.loki.cape.rotation.x = 0.5 + (this.boosting ? 0.26 : 0) + Math.sin(this.elapsed * 14) * 0.08;
    }

    // 檢查是否穿過飛行圓環檢查點
    for (const ring of this.world.flightRings || []) {
      if (ring.passed) continue;
      if (this.pos.z <= ring.pos.z + 2.6 && this.pos.z >= ring.pos.z - 5.5) {
        const dXY = Math.hypot(this.pos.x - ring.pos.x, this.pos.y - ring.pos.y);
        if (dXY < 6.2) {
          ring.passed = true;
          ring.rMat.color.setHex(0x46f0a4);
          ring.rMat.emissive.setHex(0x22d884);
          ring.inner.visible = false;
          this.passedCount += 1;
          this.boostEnergy = Math.min(100, this.boostEnergy + 35);
          this.sound.playShardCollect();
          this.vfx.spawnBurst(ring.pos, 0x52ffbc, 18, 1.4);
          if (this.onCheckpoint) this.onCheckpoint(this.passedCount, this.totalRings);
        }
      }
    }

    // 動態速度感視野（加速時鏡頭略為拉廣）
    const targetFov = this.boosting ? 70 : 57;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
      this.camera.updateProjectionMatrix();
    }

    // 第三人稱緊隨飛艇相機
    const desiredCam = new THREE.Vector3(this.pos.x * 0.85, this.pos.y + 3.4, this.pos.z + (this.boosting ? 10.8 : 9.4));
    this.camera.position.lerp(desiredCam, Math.min(1, dt * 9));
    this.camera.lookAt(this.pos.x, this.pos.y + 1.0, this.pos.z - 16);

    // 飛抵史塔克廣場前完成飛行段！
    if (this.pos.z <= -214 || this.passedCount >= this.totalRings) {
      this.completed = true;
      this.camera.fov = 54;
      this.camera.updateProjectionMatrix();
      if (this.onComplete) this.onComplete(this.passedCount);
    }
  }
}
