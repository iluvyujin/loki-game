import * as THREE from 'three';
import { animateHumanoidWalk } from './characters.js';
import { ALL_STORY_SHARDS, getPersistedShardIds, persistShardId } from './effects.js';
import { CombatVFX } from './chapter2Combat.js';
import {
  createAlligatorLokiCharacter,
  createClassicLokiCharacter,
  createKidLokiCharacter,
  createOBCharacter,
  createSylvieCharacter
} from './chapter4Characters.js';
import { Chapter4Player } from './chapter4Combat.js';
import { buildJetSkiMesh, createCasualMobiusCharacter } from './chapter5Worlds.js';
import { createSkinCharacter, SKIN_CATALOG } from './skins.js';
import { buildWorldTreeHubWorld } from './finaleWorlds.js';

function faceTarget(obj, targetPos) {
  const dx = targetPos.x - obj.position.x;
  const dz = targetPos.z - obj.position.z;
  if (dx * dx + dz * dz > 0.0001) {
    obj.rotation.y = Math.atan2(dx, dz);
  }
}

/**
 * =========================================================================
 * 第七章／通關後自由模式：《世界樹聖殿（World Tree Free Mode）》
 * - 自由漫遊參天翡翠世界樹，無主線壓力與倒數限制！
 * - 7 條發光分支門扉直接重玩任一章節（序章 / 1 / 2 / 3 / 4 / 5 / 終章）
 * - 即時切換全 10 套洛基變體皮膚（skins.js：時間之神、成人戰甲、TVA 囚服、女版洛基、Sylvie、老年、小孩、鱷魚、總統、吹牛）
 * - 端坐時間之神王座合影、收集 6 枚跨章節故事碎片（共 11 枚）、與莫比烏斯／希爾維／O.B.／眾變體日常對話！
 * =========================================================================
 */
export class WorldTreeManager {
  constructor({ camera, domElement, ui, sound, skinManager, onSelectChapter }) {
    this.camera = camera;
    this.domElement = domElement;
    this.ui = ui;
    this.sound = sound;
    this.skinManager = skinManager;
    this.onSelectChapter = onSelectChapter;

    this.scene = new THREE.Scene();
    this.active = false;
    this.elapsed = 0;

    this.world = null;
    this.vfx = null;
    this.loki = null;
    this.player = null;
    this.npcs = {};
    this.sittingOnThrone = false;
    this.savedBeforeSit = new THREE.Vector3(0, 2.0, -2.5);

    this._unsubSkin = this.skinManager
      ? this.skinManager.onChange((newSkinId) => {
        if (this.active) {
          this._swapPlayerSkinLive(newSkinId || 'god_of_time');
        }
      })
      : null;
  }

  start() {
    this.active = true;
    this.elapsed = 0;
    this.sittingOnThrone = false;
    this._teardownScene();

    this.vfx = new CombatVFX(this.scene);
    this.world = buildWorldTreeHubWorld(this.scene);

    // 同步已持久化的跨章節故事碎片狀態
    const persisted = new Set(getPersistedShardIds());
    this.world.worldTreeShards.forEach((s) => {
      if (persisted.has(s.data.id)) {
        s.collected = true;
        s.group.visible = false;
      }
    });

    this.ui.setChapterMode(7);
    this.ui.showHud(true);
    this.ui.showBossBar(false);
    this.ui.showFlightHud(false);
    this.ui.setChapterBadge('世界樹自由模式 · 萬千時間分支聖殿');
    this.ui.setQuest(
      '世界樹自由探索（無主線限制）',
      '沿 7 條分支選章重玩、按 C 隨時切換 10 套變體皮膚、登上中央王座端坐，或與老友及變體夥伴自由對話！',
      0,
      1,
      '自由漫遊'
    );
    this.ui.setShardCount(persisted.size, ALL_STORY_SHARDS.length);

    const activeSkin = this.skinManager ? this.skinManager.getEffectiveSkinId('god_of_time') : 'god_of_time';
    this.loki = createSkinCharacter(activeSkin, { showAura: true });
    this.scene.add(this.loki.root);

    this.player = new Chapter4Player(
      this.loki,
      this.camera,
      this.domElement,
      this.world,
      this.vfx,
      this.sound,
      this.ui
    );
    this.player.reset(this.world.landmarks.lokiSpawn, Math.PI);
    this.player.inTva = false;
    this.player.hasPruneStick = false;
    this.player.hasTemPad = false;

    this._populateSanctuaryNpcs();

    this.ui.showToast(
      '🌳 歡迎來到世界樹自由模式！',
      '每根分支可直達該章節重玩，按【C 鍵】或走至左側聖壇可即時切換 10 套洛基變體皮膚！',
      'shard',
      4800
    );
  }

  stop() {
    this.active = false;
    this.sittingOnThrone = false;
    this.ui.closeSkinModal();
    this._teardownScene();
  }

  _teardownScene() {
    if (this.player) {
      this.player.dispose();
      this.player = null;
    }
    if (this.vfx) {
      this.vfx.clearAll();
      this.vfx = null;
    }
    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }
    this.world = null;
    this.loki = null;
    this.npcs = {};
  }

  _populateSanctuaryNpcs() {
    const lm = this.world.landmarks;

    // 莫比烏斯＋身旁的夢想水上摩托車展示座！
    const mobius = createCasualMobiusCharacter({ showNameplate: true });
    mobius.root.position.copy(lm.mobiusPos);
    mobius.root.rotation.y = 0.45;
    const jetski = buildJetSkiMesh({ primaryColor: 0xe33a2b, stripeColor: 0xfff8e6 });
    jetski.position.set(lm.mobiusPos.x - 1.9, 0.12, lm.mobiusPos.z + 1.2);
    jetski.rotation.y = 0.85;
    this.scene.add(mobius.root, jetski);

    // 希爾維
    const sylvie = createSylvieCharacter({ showNameplate: true });
    sylvie.root.position.copy(lm.sylviePos);
    sylvie.root.rotation.y = -0.45;
    this.scene.add(sylvie.root);

    // O.B.
    const ob = createOBCharacter({ showNameplate: true });
    ob.root.position.copy(lm.obPos);
    ob.root.rotation.y = Math.PI * 0.4;
    this.scene.add(ob.root);

    // 經典老年洛基
    const classic = createClassicLokiCharacter({ showNameplate: true });
    classic.root.position.copy(lm.classicPos);
    classic.root.rotation.y = -Math.PI * 0.4;
    this.scene.add(classic.root);

    // 小孩洛基＋鱷魚洛基
    const kid = createKidLokiCharacter({ showNameplate: true });
    kid.root.position.copy(lm.kidPos);
    kid.root.rotation.y = 0.55;

    const gator = createAlligatorLokiCharacter({ showNameplate: true });
    gator.root.position.copy(lm.gatorPos);
    gator.root.rotation.y = 0.35;
    this.scene.add(kid.root, gator.root);

    this.npcs = { mobius, sylvie, ob, classic, kid, gator };
  }

  /**
   * 實時原地無縫切換 3D 洛基變體皮膚模型！
   */
  _swapPlayerSkinLive(skinId) {
    if (!this.player || !this.loki) return;
    const pos = this.player.position.clone();
    const yaw = this.player.yaw;
    const wasSitting = this.sittingOnThrone;

    if (this.loki.root.parent) {
      this.loki.root.parent.remove(this.loki.root);
    }

    this.loki = createSkinCharacter(skinId, { showAura: skinId === 'god_of_time' });
    this.loki.root.position.copy(pos);
    this.loki.root.rotation.y = yaw;
    if (wasSitting) {
      this.loki.setSitting(true);
    }
    this.scene.add(this.loki.root);
    this.player.loki = this.loki;

    this.sound.playSkinSwitch();
    this.vfx.spawnShockwave(pos, 3.6, 0x52ffae, 0.5);
    this.vfx.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.1, pos.z), 0xffe488, 18);

    const meta = SKIN_CATALOG.find((s) => s.id === skinId);
    if (meta) {
      this.vfx.spawnFloatingText(pos, `✨ 已換裝：${meta.name}`, meta.color || '#52ffae');
      this.ui.showToast(`變體皮膚已切換：${meta.name}`, `${meta.subtitle}（進入其他章節重玩時也會套用此造型！）`, 'shard', 3000);
    }
  }

  _toggleSitOnThrone() {
    if (!this.player || !this.loki) return;
    if (this.sittingOnThrone) {
      this.sittingOnThrone = false;
      this.loki.setSitting(false);
      this.player.position.copy(this.savedBeforeSit);
      this.loki.root.position.copy(this.player.position);
      this.sound.playClick();
      this.ui.showToast('離開時間之神王座', '可繼續自由漫遊世界樹與各條時間分支！', 'normal', 2200);
    } else {
      this.savedBeforeSit.copy(this.player.position);
      this.sittingOnThrone = true;
      const seat = this.world.landmarks.throneSeatPos;
      this.player.position.copy(seat);
      this.player.yaw = 0;
      this.loki.root.position.set(seat.x, seat.y + 0.1, seat.z);
      this.loki.root.rotation.y = 0;
      this.loki.setSitting(true);
      this.sound.playBranchRevive(4);
      this.vfx.spawnShockwave(seat, 5.4, 0x52ffae, 0.7);
      this.ui.showToast('端坐於世界樹王座之上', '拖曳滑鼠可 360° 欣賞你的變體造型與世界樹合影；再按 E 起身！', 'shard', 3600);
    }
  }

  _talkNpc(id) {
    this.player.clearKeys();
    const npc = this.npcs[id];
    if (npc) {
      this.player.facePoint(npc.root.position);
      faceTarget(npc.root, this.player.position);
    }

    if (id === 'mobius') {
      this.ui.openDialogue([
        {
          speaker: '莫比烏斯',
          text: '（拍了拍身旁閃亮的紅色水上摩托車大笑）「嘿！時間之神大人！看這台湖畔限定版水上摩托車——等我繞完三圈湖面，再請你吃十塊 TVA 青檸派！」'
        },
        {
          speaker: '莫比烏斯',
          text: '「對了，你想重溫哪一段冒險，直接沿著廣場外圍的 7 條發光時間分支走過去按 E 就行囉！我們隨時都在這裡等著你。」'
        }
      ]);
    } else if (id === 'sylvie') {
      this.ui.openDialogue([
        {
          speaker: '希爾維',
          text: '（仰望頭頂浩瀚璀璨的翡翠樹冠，微笑轉頭）「說真的，這比遺留之人那座冷冰冰的單一光環好看一萬倍。現在每個人都能自己決定接下來要寫什麼故事。」'
        },
        {
          speaker: '希爾維',
          text: '「對了，左邊那座『變體皮膚聖壇』竟然連我的造型都收錄進去了？你可以按 C 鍵換成我、老年洛基、女版洛基甚至鱷魚洛基到處逛呢！」'
        }
      ]);
    } else if (id === 'ob') {
      this.ui.openDialogue([
        {
          speaker: 'O.B.',
          text: '（捧著嶄新的《世界樹時代 TVA 手冊第二版》興奮揮手）「太不可思議了！原本我以為沒有機器裝得下無限大——結果你直接用神力種出了一整棵世界樹！我這四百年沒白熬夜！」'
        }
      ]);
    } else if (id === 'classic') {
      this.ui.openDialogue([
        {
          speaker: '經典老年洛基',
          text: '（笑聲豪邁，金彎角在星光下熠熠生輝）「哈哈哈哈！看吧，小子！我當年在虛空裡造出整座阿斯嘉時就說過——洛基的力量，遠比我們自己以為的更加遼闊！干得漂亮，榮耀的使命！」'
        }
      ]);
    } else if (id === 'kid') {
      this.ui.openDialogue([
        {
          speaker: '小孩洛基',
          text: '（抱胸點頭，難得露出認同神色）「原本我以為自己才是虛空的王……好吧，既然你把整個多元宇宙都扛起來了，這個王座就讓給你坐。別忘了去各條分支收集剩下的故事碎片！」'
        }
      ]);
    } else if (id === 'gator') {
      this.sound.playChomp();
      if (this.npcs.gator && this.npcs.gator.triggerChomp) {
        this.npcs.gator.triggerChomp();
      }
      this.ui.openDialogue([
        {
          speaker: '鱷魚洛基',
          text: '（開心地甩甩尾巴，戴著小彎角金頭盔大口空咬了一下「咔噠！」——意思是：就算成了時間之神，也不能忘了換成鱷魚洛基皮膚去阿斯嘉花園和紐約散步！🐊）'
        }
      ]);
    }
  }

  setKey(code, pressed) {
    if (this.player) this.player.setKey(code, pressed);
  }

  clearKeys() {
    if (this.player) this.player.clearKeys();
  }

  triggerSkill(key) {
    if (!this.active || !this.player) return;
    if (key === 'C') {
      this.ui.openSkinModal(this.skinManager);
    } else if (key === '1') {
      this.player.castCloneOrSwap(this.scene);
    } else if (key === '3') {
      this.player.castInvisibility();
    } else if (key === 'Q') {
      this.player.castTelekinesis();
    }
  }

  getNearbyInteractable() {
    if (!this.active || !this.player) return null;
    if (this.sittingOnThrone) {
      return {
        label: '從時間之神王座起身',
        action: () => this._toggleSitOnThrone()
      };
    }

    const p = this.player.position;

    // 1. 中央王座合影互動
    if (p.distanceTo(this.world.landmarks.throneInteractPos) < 3.6) {
      return {
        label: '坐上時間之神王座（自由合影）',
        action: () => this._toggleSitOnThrone()
      };
    }

    // 2. 變體皮膚聖壇
    if (p.distanceTo(this.world.landmarks.wardrobePos) < 3.8) {
      return {
        label: '開啟變體皮膚聖壇（切換 10 套洛基造型）',
        action: () => this.ui.openSkinModal(this.skinManager)
      };
    }

    // 3. 故事之神石碑（查看全部 11 枚跨章節故事碎片）
    if (p.distanceTo(this.world.landmarks.monolithPos) < 3.8) {
      return {
        label: '檢視故事之神石碑（全劇 11 枚故事碎片圖鑑）',
        action: () => this.ui.openShardsModal(getPersistedShardIds(), true)
      };
    }

    // 4. 7 條發光時間分支入口（直接重玩該章！）
    for (const portal of this.world.portalEntries) {
      if (p.distanceTo(portal.pos) < 3.8) {
        return {
          label: `踏入時間分支 → 重玩【${portal.title}】`,
          action: () => {
            this.sound.playPortalOpen();
            if (this.onSelectChapter) {
              this.onSelectChapter(portal.chapterNum);
            }
          }
        };
      }
    }

    // 5. 世界樹夥伴日常對話
    const npcEntries = [
      { id: 'mobius', label: '與莫比烏斯聊天（水上摩托車）' },
      { id: 'sylvie', label: '與希爾維聊天' },
      { id: 'ob', label: '與 O.B. 聊天' },
      { id: 'classic', label: '與經典老年洛基聊天' },
      { id: 'kid', label: '與小孩洛基聊天' },
      { id: 'gator', label: '與鱷魚洛基互動 🐊' }
    ];
    for (const item of npcEntries) {
      const npc = this.npcs[item.id];
      if (npc && p.distanceTo(npc.root.position) < 3.4) {
        return {
          label: item.label,
          action: () => this._talkNpc(item.id)
        };
      }
    }

    return null;
  }

  update(dt) {
    if (!this.active) return;

    this.elapsed += dt;
    if (this.world && this.world.update) this.world.update(dt, this.elapsed);
    if (this.vfx) this.vfx.update(dt);

    const canMove = !this.ui.dialogueActive && !this.ui.skinModalActive && !this.ui.shardsModal.classList.contains('active');
    if (this.player) {
      this.player.update(dt, canMove && !this.sittingOnThrone);

      // 自動收集 6 枚世界樹跨章節故事碎片
      for (const s of this.world.worldTreeShards) {
        if (s.collected) continue;
        if (Math.hypot(this.player.position.x - s.pos.x, this.player.position.z - s.pos.z) < 2.1) {
          s.collected = true;
          s.group.visible = false;
          const allIds = persistShardId(s.data.id);
          this.sound.playShardCollect();
          this.vfx.spawnBurst(s.pos, 0x52ffae, 20);
          this.ui.setShardCount(allIds.length, ALL_STORY_SHARDS.length);
          this.ui.showToast(
            `獲得跨章節故事碎片（${allIds.length} / ${ALL_STORY_SHARDS.length}）：${s.data.title}`,
            s.data.lore,
            'shard',
            5000
          );
        }
      }

      this.ui.updateWorldTreeSkills({
        cloneActive: Boolean(this.player.clone),
        cloneTimer: this.player.clone ? this.player.clone.timer : 0,
        cloneCd: this.player.cloneCd,
        cloneMaxCd: this.player.cloneMaxCd,
        invisTimer: this.player.invisTimer,
        invisCd: this.player.invisCd,
        invisMaxCd: this.player.invisMaxCd,
        tkCd: this.player.tkCd,
        tkMaxCd: this.player.tkMaxCd
      });
    }

    // NPC 動畫更新
    Object.entries(this.npcs).forEach(([key, npc]) => {
      if (!npc) return;
      if (key === 'gator' && npc.updateAnimation) {
        npc.updateAnimation(dt, 0, this.elapsed);
      } else if (npc.pelvisGroup) {
        animateHumanoidWalk(npc, dt, 0, this.elapsed);
      }
    });

    if (canMove) {
      const nearby = this.getNearbyInteractable();
      this.ui.setInteractPrompt(nearby ? nearby.label : null);
    } else {
      this.ui.setInteractPrompt(null);
    }
  }

  render(renderer) {
    renderer.render(this.scene, this.camera);
  }
}
