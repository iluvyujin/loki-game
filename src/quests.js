import * as THREE from 'three';
import { animateHumanoidWalk } from './characters.js';

function faceTarget(obj, targetPos) {
  const dx = targetPos.x - obj.position.x;
  const dz = targetPos.z - obj.position.z;
  if (dx * dx + dz * dz > 0.0001) {
    obj.rotation.y = Math.atan2(dx, dz);
  }
}

/**
 * 第一章五段任務鏈、分支對話、守衛巡邏與潛行判定管理器
 * a. 母親的魔法課
 * b. 變蛇捅索爾
 * c. 寶庫捉迷藏
 * d. 希芙的頭髮
 * e. 父親的目光（含大惡作劇失控＋章節結尾）
 */
export class QuestManager {
  constructor({ world, npcs, player, effects, ui, sound, onChapterComplete }) {
    this.world = world;
    this.npcs = npcs; // { frigga, thor, sif, odin, guards: [g1, g2] }
    this.player = player;
    this.effects = effects;
    this.ui = ui;
    this.sound = sound;
    this.onChapterComplete = onChapterComplete;

    this.elapsed = 0;
    this.reset();
  }

  reset() {
    this.questIndex = 0; // 0..4
    this.subStage = 'talk_frigga';
    this.choices = {
      stabbedThor: false,
      sifOutcome: 'confess' // 'confess' | 'frameThor' | 'illusion'
    };
    this.caughtCooldown = 0;
    this.odinLeaving = false;
    this.friggaApproaching = false;

    const lm = this.world.landmarks;

    // 重置所有 NPC 位置與狀態
    this.npcs.frigga.root.position.copy(lm.friggaPos);
    this.npcs.frigga.root.rotation.y = 0.28;

    this.npcs.thor.root.position.copy(lm.thorGardenPos);
    this.npcs.thor.root.rotation.y = -2.2;

    // 希芙初始在西側長椅打盹，留著長金髮
    this.npcs.sif.root.position.set(-15.95, 0, 2.0);
    this.npcs.sif.root.rotation.y = Math.PI / 2;
    this.npcs.sif.setHairState('long');
    this.npcs.sif.setSitting(true);

    // 奧丁初始站在宮殿階梯前，待任務五展開時現身訓練場（或全程待在訓練場一側視察）
    this.npcs.odin.root.position.copy(lm.odinTrainingPos);
    this.npcs.odin.root.rotation.y = -Math.PI * 0.65;

    // 兩名巡邏守衛重置回寶庫外廊路線起點
    this.npcs.guards.forEach((g) => {
      g.patrolIndex = 0;
      g.root.position.copy(g.patrolPoints[0]);
      g.waitTimer = 0;
      g.distractTarget = null;
      g.distractTimer = 0;
      g.alertFlash = 0;
      g.visionCone.visible = true;
    });

    this._syncHudAndBeacon();
  }

  _syncHudAndBeacon() {
    const lm = this.world.landmarks;
    if (this.questIndex === 0) {
      if (this.subStage === 'talk_frigga') {
        this.ui.setQuest('母親的魔法課', '前往花園北側找弗麗嘉對話（靠近按 E）', 0, 5);
        this.effects.setWaypoint(this.npcs.frigga.root.position);
      } else {
        this.ui.setQuest('母親的魔法課', '在弗麗嘉身旁按 1 施放「小幻術」召喚蝴蝶', 0, 5);
        this.effects.setWaypoint(this.npcs.frigga.root.position);
      }
    } else if (this.questIndex === 1) {
      this.ui.setQuest('變蛇捅索爾', '按 2 變成小蛇，悄悄靠近花園東南方的索爾', 1, 5);
      this.effects.setWaypoint(this.npcs.thor.root.position);
    } else if (this.questIndex === 2) {
      this.ui.setQuest('寶庫捉迷藏', '按 3 隱形（或按 1 幻術引開守衛），潛入東側寶庫入口查看王座與寶物', 2, 5);
      this.effects.setWaypoint(lm.vaultInspectPos);
    } else if (this.questIndex === 3) {
      this.ui.setQuest('希芙的頭髮', '前往西側柱廊大理石長椅，趁希芙打盹時按 E 剪掉她的金髮', 3, 5);
      this.effects.setWaypoint(lm.sifBenchPos);
    } else if (this.questIndex === 4) {
      if (this.subStage === 'watch_training') {
        this.ui.setQuest('父親的目光', '前往東南方訓練場，觀看奧丁稱讚索爾', 4, 5);
        this.effects.setWaypoint(lm.thorTrainingPos);
      } else if (this.subStage === 'chaos_illusion') {
        this.ui.setQuest('父親的目光', '在訓練場按 1 施放幻術，證明你的力量！', 4, 5);
        this.effects.setWaypoint(lm.odinTrainingPos);
      } else {
        this.effects.setWaypoint(null);
      }
    }
  }

  /**
   * 當玩家施放技能 1「小幻術」時觸發
   */
  onPlayerCastIllusion(targetPos) {
    // 1. 吸引附近守衛前去查看幻術蝴蝶與假聲音
    let distractedCount = 0;
    this.npcs.guards.forEach((g) => {
      if (g.root.position.distanceTo(targetPos) < 13.5) {
        g.distractTarget = targetPos.clone();
        g.distractTimer = 5.5;
        distractedCount += 1;
      }
    });
    if (distractedCount > 0 && this.questIndex === 2) {
      this.ui.showToast('幻術誘餌成功', '守衛被飛舞的翠綠光蝶與假聲音吸引了注意力！', 'normal', 2600);
    }

    // 2. 任務一：在弗麗嘉身旁完成魔法課
    if (this.questIndex === 0 && this.subStage === 'cast_illusion') {
      const dist = this.player.position.distanceTo(this.npcs.frigga.root.position);
      if (dist <= 9.0) {
        this.subStage = 'done';
        this.player.facePoint(this.npcs.frigga.root.position);
        faceTarget(this.npcs.frigga.root, this.player.position);

        setTimeout(() => {
          this.ui.openDialogue(
            [
              {
                speaker: '弗麗嘉',
                text: '真美呀，洛基！看看這群翠綠與金光交織的蝴蝶，連花園裡的真花都快被你騙過了。'
              },
              {
                speaker: '洛基',
                text: '（得意地揚起嘴角）既然連真花都能騙過，那騙過守衛——或是騙過索爾，應該也很輕鬆吧？'
              },
              {
                speaker: '弗麗嘉',
                text: '（無奈又溫柔地輕笑）魔法是上天賜予你的天賦，別總想著拿它去戲弄你哥哥……好嗎？'
              },
              {
                speaker: '洛基',
                text: '我答應您，母親。（心想：不過變成蛇嚇索爾，應該不算『戲弄』，算幫他練膽量吧！）'
              }
            ],
            () => {
              this.sound.playQuestComplete();
              this.questIndex = 1;
              this.subStage = 'approach_thor';
              this.ui.showToast('任務完成：母親的魔法課', '下一個惡作劇：按 2 變蛇，去找喜歡蛇的索爾！', 'normal', 3600);
              this._syncHudAndBeacon();
            }
          );
        }, 650);
      } else {
        this.ui.showToast('距離弗麗嘉太遠了', '請靠近花園北側的母親，再按 1 施放小幻術。', 'normal', 2400);
      }
      return;
    }

    // 3. 任務五：訓練場大惡作劇失控（龐大幻術蝴蝶風暴）
    if (this.questIndex === 4 && this.subStage === 'chaos_illusion') {
      this._triggerTrainingChaosFinale();
    }
  }

  /**
   * 取得目前玩家附近可互動目標（顯示 [E] 提示）
   */
  getNearbyInteractable() {
    if (this.ui.dialogueActive) return null;
    const p = this.player.position;

    // 任務一：弗麗嘉
    if (p.distanceTo(this.npcs.frigga.root.position) < 3.4) {
      return {
        label: this.questIndex === 0 && this.subStage === 'talk_frigga' ? '向弗麗嘉請教魔法' : '與弗麗嘉交談',
        action: () => this._interactFrigga()
      };
    }

    // 任務二或自由狀態：索爾
    if (p.distanceTo(this.npcs.thor.root.position) < 3.4) {
      if (this.questIndex === 4 && this.subStage === 'watch_training') {
        return {
          label: '聆聽奧丁與索爾對話',
          action: () => this._startFatherGazeScene()
        };
      }
      return {
        label: this.questIndex === 1 && this.player.isSnake ? '趁索爾撿起蛇時惡作劇' : '與索爾交談',
        action: () => this._interactThor()
      };
    }

    // 任務四：長椅上的希芙
    if (p.distanceTo(this.npcs.sif.root.position) < 3.6) {
      if (this.questIndex === 3 && this.subStage === 'cut_sif_hair') {
        return {
          label: '悄悄剪掉希芙的金髮',
          action: () => this._triggerSifHairPrank()
        };
      }
      return {
        label: '與希芙交談',
        action: () => this._interactSifIdle()
      };
    }

    // 訓練場奧丁
    if (p.distanceTo(this.npcs.odin.root.position) < 3.8) {
      if (this.questIndex === 4 && this.subStage === 'watch_training') {
        return {
          label: '走近觀看奧丁與索爾',
          action: () => this._startFatherGazeScene()
        };
      }
      return {
        label: '向奧丁致意',
        action: () => {
          this.player.facePoint(this.npcs.odin.root.position);
          this.ui.openDialogue([
            {
              speaker: '奧丁',
              text: '洛基，別在花園裡四處鬼祟遊蕩。多看看你哥哥是怎麼刻苦練武的。'
            }
          ]);
        }
      };
    }

    return null;
  }

  _interactFrigga() {
    this.player.facePoint(this.npcs.frigga.root.position);
    faceTarget(this.npcs.frigga.root, this.player.position);

    if (this.questIndex === 0 && this.subStage === 'talk_frigga') {
      this.ui.openDialogue(
        [
          {
            speaker: '弗麗嘉',
            text: '早安，小洛基。索爾又跑去炫耀他的小戰錘了嗎？我看你今天神情格外機靈。'
          },
          {
            speaker: '洛基',
            text: '索爾除了把木樁敲得砰砰響之外還會什麼？母親，您今天要教我更厲害的幻術對吧？'
          },
          {
            speaker: '弗麗嘉',
            text: '心急可學不好阿斯嘉的秘術。來，先在這裡集中意念，試著按「1」施放小幻術，喚出幻光蝴蝶給我看。'
          }
        ],
        () => {
          this.subStage = 'cast_illusion';
          this._syncHudAndBeacon();
          this.ui.showToast('魔法提示', '請按鍵盤 1（或點擊下方「小幻術」圖示）施放幻術蝴蝶！', 'normal', 3200);
        }
      );
    } else if (this.questIndex === 0 && this.subStage === 'cast_illusion') {
      this.ui.openDialogue([
        {
          speaker: '弗麗嘉',
          text: '別緊張，就在我身旁按「1」施放小幻術，讓金色與翠綠的光蝶飛出來吧。'
        }
      ]);
    } else {
      this.ui.openDialogue([
        {
          speaker: '弗麗嘉',
          text: '無論阿斯嘉多麼喧鬧，記得保持你的細膩與聰慧，但千萬別讓惡作劇傷了別人的心喔。'
        }
      ]);
    }
  }

  _interactThor() {
    this.player.facePoint(this.npcs.thor.root.position);
    faceTarget(this.npcs.thor.root, this.player.position);

    if (this.questIndex === 1 && this.player.isSnake) {
      this._triggerSnakeThorEvent();
      return;
    }

    if (this.questIndex === 1) {
      this.ui.openDialogue([
        {
          speaker: '索爾',
          text: '洛基！剛才訓練場裡爬過去一條超漂亮的蛇，我還沒來得及抓起來看就溜走了！我最喜歡蛇了！'
        },
        {
          speaker: '洛基',
          text: '（暗自竊笑）是嗎？那你可要睜大眼睛看好了……（提示：按 2 變成蛇再靠近索爾！）'
        }
      ]);
      return;
    }

    const line = this.choices.stabbedThor
      ? '我的腰現在還在隱隱作痛！洛基，你下次再變蛇捅我，我就把你掛在宮殿旗桿上！'
      : '哈哈，剛才那招變蛇嚇人確實挺高明，但我發誓以後絕對不會再上當了！';
    this.ui.openDialogue([{ speaker: '索爾', text: line }]);
  }

  /**
   * 任務二核心：變蛇靠近索爾 → 撿起蛇 → 選擇嚇他或真的捅他
   */
  _triggerSnakeThorEvent() {
    this.subStage = 'resolving';
    this.player.clearKeys();
    this.player.facePoint(this.npcs.thor.root.position);
    faceTarget(this.npcs.thor.root, this.player.position);

    this.ui.openDialogue(
      [
        {
          speaker: '索爾',
          text: '哇！快看草地裡這條閃著金紋的翡翠小蛇！好漂亮啊——來，讓我把你捧起來仔細瞧瞧！'
        },
        {
          speaker: '旁白',
          text: '索爾毫無防備地彎下腰，興高采烈地捧起了變成小蛇的洛基。這是絕佳的惡作劇時機！',
          choices: [
            {
              label: '突然現身嚇他一跳！（大喊「是我啦！」）',
              onSelect: () => {
                this.choices.stabbedThor = false;
                this.player.toggleSnake(true);
              },
              nextNodes: [
                {
                  speaker: '洛基',
                  text: '呀——是我啦！哈！你剛剛那副驚慌失措的表情真是太好笑了！'
                },
                {
                  speaker: '索爾',
                  text: '嗚哇！！洛基你這混蛋，差點害我把戰錘砸在自己腳背上！你就不能像個正常王子一樣打招呼嗎？！'
                },
                {
                  speaker: '洛基',
                  text: '正常打招呼多無趣啊。既然你精力這麼旺盛，我去東邊的寶庫附近逛逛囉！'
                }
              ]
            },
            {
              label: '趁他不注意，變回來真的拿小匕首捅他一下！',
              onSelect: () => {
                this.choices.stabbedThor = true;
                this.player.toggleSnake(true);
                this.player.loki.daggerMesh.visible = true;
                this.sound.playDaggerPoke();
                this.effects.spawnMagicBurst(
                  new THREE.Vector3(this.npcs.thor.root.position.x, 0.9, this.npcs.thor.root.position.z),
                  0xffc857,
                  14
                );
              },
              nextNodes: [
                {
                  speaker: '洛基',
                  text: '（迅速亮出袖中細金匕首，狠狠往索爾腰側一捅）呀——是我啦！'
                },
                {
                  speaker: '索爾',
                  text: '啊！！痛痛痛——洛基你瘋了嗎？！居然真的下狠手捅親哥哥？！我的護甲都被你戳出一個洞了！',
                  onEnter: () => {
                    this.player.loki.daggerMesh.visible = false;
                  }
                },
                {
                  speaker: '洛基',
                  text: '（拍拍手一臉壞笑）誰叫你每次看見蛇都完全不長記性？這叫實戰警覺訓練，不用謝我。'
                }
              ]
            }
          ]
        }
      ],
      () => {
        this.player.loki.daggerMesh.visible = false;
        this.sound.playQuestComplete();
        this.questIndex = 2;
        this.subStage = 'sneak_vault';
        this.ui.showToast(
          '任務完成：變蛇捅索爾',
          '下一個目標：按 3 隱形躲過守衛巡邏，溜進東側寶庫入口瞧瞧！',
          'normal',
          4000
        );
        this._syncHudAndBeacon();
      }
    );
  }

  /**
   * 任務三完成：成功潛入寶庫入口看到王座與寒冰寶匣
   */
  _triggerVaultDiscovery() {
    this.subStage = 'vault_scene';
    this.player.clearKeys();
    const vaultFocus = new THREE.Vector3(27.5, 1.8, -10.0);
    const camPos = new THREE.Vector3(21.8, 3.0, -7.8);
    this.player.setCutsceneCamera(camPos, vaultFocus);
    this.player.facePoint(vaultFocus);

    this.ui.openDialogue(
      [
        {
          speaker: '洛基',
          text: '（壓低聲音微笑）哼，阿斯嘉最精銳的寶庫守衛，也不過如此嘛。'
        },
        {
          speaker: '洛基',
          text: '這就是寶庫深處的儀式金王座與九界聖物……那座散發藍光的寶匣，莫非就是傳說中的約頓海姆「寒冰寶匣」？'
        },
        {
          speaker: '旁白',
          text: '洛基凝視著散發幽藍微光的寒冰寶匣。一股奇異的寒氣拂過他的指尖，非但沒有刺痛，反而透著難以言喻的熟悉感。'
        },
        {
          speaker: '洛基',
          text: '奇怪……典籍說凡人靠近寒冰寶匣都會凍傷，我怎麼一點也不覺得冷？算了，趁守衛回神前先溜回花園吧。'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        // 安全送出寶庫巡邏區外，避免剛結束過場就被守衛抓
        this.player.teleportTo(new THREE.Vector3(10.5, 0, -4.2), -Math.PI * 0.5);
        this.sound.playQuestComplete();
        this.questIndex = 3;
        this.subStage = 'cut_sif_hair';
        this.ui.showToast(
          '任務完成：寶庫捉迷藏',
          '下一個惡作劇：希芙正在西側大理石長椅打盹，去剪掉她最寶貝的金髮吧！',
          'normal',
          4200
        );
        this._syncHudAndBeacon();
      }
    );
  }

  /**
   * 任務四核心：偷剪希芙金髮 → 醒來質問 → 三種壞心眼分支（承認／嫁禍索爾／幻術遮掩）
   */
  _triggerSifHairPrank() {
    this.subStage = 'sif_confront';
    this.player.toggleSnake(true);
    this.player.facePoint(this.npcs.sif.root.position);

    // 剪刀聲＋金絲散落＋希芙外觀立刻變成凌亂短髮
    this.sound.playSnip();
    this.effects.spawnHairScatter(new THREE.Vector3(-15.7, 1.38, 2.0));
    this.npcs.sif.setHairState('cut');

    // 希芙立刻驚醒站起面向洛基，同時微調洛基距離避免兩人重疊
    this.npcs.sif.setSitting(false);
    this.npcs.sif.root.position.set(-14.6, 0, 2.0);
    if (this.player.position.distanceTo(this.npcs.sif.root.position) < 1.6) {
      this.player.teleportTo(new THREE.Vector3(-12.9, 0, 2.0));
    }
    this.player.facePoint(this.npcs.sif.root.position);
    faceTarget(this.npcs.sif.root, this.player.position);

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '「喀嚓、喀嚓！」兩聲清脆俐落的剪響，幾縷耀眼的金髮隨風飄落在地。'
        },
        {
          speaker: '希芙',
          text: '（猛然驚醒，伸手一摸頭頂，臉色大變）慢著……我的頭髮？！我最引以為傲的金色長髮呢？！'
        },
        {
          speaker: '希芙',
          text: '（怒目圓睜盯著洛基）洛基！！你鬼鬼祟祟站在我長椅後面幹什麼？是不是你剪了我的頭髮？！',
          choices: [
            {
              label: '大方承認，還壞笑稱讚她的新短髮更俐落',
              onSelect: () => {
                this.choices.sifOutcome = 'confess';
              },
              nextNodes: [
                {
                  speaker: '洛基',
                  text: '哈哈，沒錯，是我剪的！你不覺得短髮更適合愛舞刀弄槍的女戰士嗎？長髮在戰場上只會擋住視線呢。'
                },
                {
                  speaker: '希芙',
                  text: '你這無可救藥的小惡魔！等我去找索爾和眾神之父評理，你就等著被關禁閉吧！'
                }
              ]
            },
            {
              label: '一臉無辜地嫁禍給索爾',
              onSelect: () => {
                this.choices.sifOutcome = 'frameThor';
              },
              nextNodes: [
                {
                  speaker: '洛基',
                  text: '（立刻擺出無辜神情）怎麼會是我！剛才索爾拿著匕首在附近演練什麼「雷神旋風斬」，不小心削過你頭頂，嚇得連忙往訓練場逃跑了！'
                },
                {
                  speaker: '希芙',
                  text: '（氣得直跺腳）索爾？！那個有勇無謀的傢伙！他最好馬上給我一個交代，我現在就去訓練場找他算帳！'
                },
                {
                  speaker: '洛基',
                  text: '（目送氣呼呼的希芙，壓低聲音竊笑）祝你好運囉，我親愛的哥哥。'
                }
              ]
            },
            {
              label: '立刻施展幻術，替她變出一頭發光的假金髮遮掩',
              onSelect: () => {
                this.choices.sifOutcome = 'illusion';
                this.sound.playIllusion();
                this.npcs.sif.setHairState('illusion');
                this.effects.spawnMagicBurst(new THREE.Vector3(-14.6, 1.45, 2.0), 0xffe478, 16);
              },
              nextNodes: [
                {
                  speaker: '洛基',
                  text: '（彈指施法）你在說什麼呀，希芙？你作惡夢了吧？瞧瞧，你這頭閃亮金髮不是還好端端披在肩上嗎？'
                },
                {
                  speaker: '希芙',
                  text: '（狐疑地伸手去摸，指尖卻穿透了閃爍著淡綠光芒的假金髮）等一下……為什麼摸起來像空氣，還冒著綠光？！'
                },
                {
                  speaker: '希芙',
                  text: '洛基！！這根本是你的幻術！休想用障眼法糊弄我，我一定會揭穿你！'
                }
              ]
            }
          ]
        }
      ],
      () => {
        // 任務五準備：索爾移動至東南方訓練場接受奧丁稱讚
        this.npcs.thor.root.position.copy(this.world.landmarks.thorTrainingPos);
        faceTarget(this.npcs.thor.root, this.npcs.odin.root.position);
        faceTarget(this.npcs.odin.root, this.npcs.thor.root.position);

        this.sound.playQuestComplete();
        this.questIndex = 4;
        this.subStage = 'watch_training';
        this.ui.showToast(
          '任務完成：希芙的頭髮',
          '最終場景：前往東南方訓練場，奧丁與索爾正在那裡。',
          'normal',
          4000
        );
        this._syncHudAndBeacon();
      }
    );
  }

  _interactSifIdle() {
    this.player.facePoint(this.npcs.sif.root.position);
    if (this.questIndex < 3) {
      this.ui.openDialogue([
        {
          speaker: '希芙',
          text: '呼……午後陽光灑在西側柱廊真舒服，我得稍微小憩片刻。洛基，別在旁邊吵我喔。'
        }
      ]);
      return;
    }

    const reply =
      this.choices.sifOutcome === 'frameThor'
        ? '別以為我真的全信了你的說詞，洛基……要是讓我發現跟索爾無關，你就死定了！'
        : this.choices.sifOutcome === 'illusion'
          ? '快把這頂發著綠光的假金髮幻術給我收回去，洛基！'
          : '離我遠點，剪頭髮的小惡魔！這筆帳我遲早會討回來！';

    this.ui.openDialogue([{ speaker: '希芙', text: reply }]);
  }

  /**
   * 任務五前半：訓練場看見奧丁稱讚索爾，動態承接前面惡作劇分支
   */
  _startFatherGazeScene() {
    this.subStage = 'watching_cutscene';
    this.player.clearKeys();
    this.player.toggleSnake(true);
    this.player.facePoint(this.npcs.odin.root.position);

    const midPoint = new THREE.Vector3(17.7, 1.65, 14.6);
    this.player.setCutsceneCamera(new THREE.Vector3(11.4, 3.5, 18.8), midPoint);

    const branchLine =
      this.choices.sifOutcome === 'frameThor'
        ? {
            speaker: '索爾',
            text: '對了父王，剛才希芙氣沖沖來質問我剪了她的頭髮——我明明都在練錘！一定是洛基在搞鬼！'
          }
        : this.choices.stabbedThor
          ? {
              speaker: '索爾',
              text: '父王您瞧，今天連洛基變蛇捅了我一刀，我都沒退縮半分！'
            }
          : {
              speaker: '索爾',
              text: '今天在花園裡又被洛基的惡作劇捉弄了一番，但真正的戰士絕不會被小把戲動搖！'
            };

    this.ui.openDialogue(
      [
        {
          speaker: '奧丁',
          text: '（滿意點頭）做得很好，索爾。你的揮錘愈發沉穩有力，已有未來阿斯嘉之王的氣度。'
        },
        {
          speaker: '索爾',
          text: '（挺起胸膛大笑）謝謝父王誇獎！總有一天，我會像您一樣守護整個九界！'
        },
        branchLine,
        {
          speaker: '洛基',
          text: '（悄悄走近訓練場邊緣，握緊雙拳）父王……母親說我的幻術天賦很出色，您願意看我施展一次嗎？'
        },
        {
          speaker: '奧丁',
          text: '（目光僅短暫掠過洛基，語氣冷淡）幻術終究只是取巧的戲法，成不了大器。別總把心思浪費在無聊的惡作劇上。'
        },
        {
          speaker: '旁白',
          text: '胸口湧上一陣難以言喻的刺痛與不甘。洛基咬緊下唇，指尖翠綠色的魔力不受控制地開始翻湧……'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.subStage = 'chaos_illusion';
        this._syncHudAndBeacon();
        this.ui.showToast('施放幻術！', '按 1 施展幻術，讓奧丁不得不看見你的力量！', 'normal', 4000);
      }
    );
  }

  /**
   * 任務五後半：幻術蝴蝶群大失控 → 奧丁失望離開 → 弗麗嘉溫柔安慰 → 第一章結尾
   */
  _triggerTrainingChaosFinale() {
    this.subStage = 'finale_cutscene';
    this.effects.setWaypoint(null);

    const stormCenter = new THREE.Vector3(17.5, 0, 14.8);
    this.sound.playChaosStorm();
    this.effects.spawnButterflies(stormCenter, {
      count: 72,
      duration: 14.0,
      radius: 4.8,
      isChaosStorm: true
    });
    this.effects.spawnMagicBurst(new THREE.Vector3(this.player.position.x, 1.1, this.player.position.z), 0x46e09c, 26);

    // 過場鏡頭環視失控的龐大蝴蝶風暴
    this.player.setCutsceneCamera(new THREE.Vector3(10.2, 4.2, 20.5), new THREE.Vector3(17.4, 2.0, 14.6));

    // 將弗麗嘉提前移動到訓練場入口，準備步入安慰洛基
    this.npcs.frigga.root.position.set(11.0, 0, 11.2);
    faceTarget(this.npcs.frigga.root, this.player.position);

    this.ui.openDialogue(
      [
        {
          speaker: '旁白',
          text: '數十隻璀璨的翠金幻術蝴蝶驟然從洛基指尖傾瀉而出，化作席捲整個訓練場的光影漩渦！'
        },
        {
          speaker: '索爾',
          text: '哇！眼睛都睜不開了！洛基，這根本收不住了，快停下來！'
        },
        {
          speaker: '洛基',
          text: '（望著失控盤旋的龐大蝶群，神色慌亂）我……我沒想弄成這樣……我只是想讓您看我一眼……'
        },
        {
          speaker: '奧丁',
          text: '（以永恆之槍重重頓地，面色陰沉）夠了！這就是你急著向我炫耀的天賦嗎——混亂、失控、只懂惹是生非。',
          onEnter: () => {
            this.sound.playGuardAlert();
          }
        },
        {
          speaker: '奧丁',
          text: '等你哪天學會什麼是克制與擔當，再來見我。索爾，跟我回主殿。',
          onEnter: () => {
            this.odinLeaving = true;
          }
        },
        {
          speaker: '旁白',
          text: '奧丁失望地轉身離去，披風在金色陽光中拉出一道冰冷的長影。洛基獨自站在漸漸散去的光塵裡，低頭不語。',
          onEnter: () => {
            this.friggaApproaching = true;
          }
        },
        {
          speaker: '弗麗嘉',
          text: '（溫柔走近洛基身旁，輕聲安撫）別難過，我的孩子。你父王眼裡總是先看見雷霆與戰功，卻忘了魔法與星光同樣珍貴。'
        },
        {
          speaker: '弗麗嘉',
          text: '剛才你情緒激盪時，我感應到空氣裡浮現了一絲更深奧的「分身鏡像」氣息……你的天賦，遠比任何人以為的都深邃。'
        },
        {
          speaker: '洛基',
          text: '（深吸一口氣，擦去眼角的倔強，嘴角勾起淡淡冷笑）我知道了，母親。總有一天，我會讓整座金宮都再也無法忽視我。'
        }
      ],
      () => {
        this.player.clearCutsceneCamera();
        this.odinLeaving = false;
        this.friggaApproaching = false;
        this.sound.playQuestComplete();

        const sifLabelMap = {
          confess: '大方承認並嘲笑',
          frameThor: '成功嫁禍給索爾',
          illusion: '變出假金髮遮掩'
        };

        if (this.onChapterComplete) {
          this.onChapterComplete({
            stabbedThor: this.choices.stabbedThor,
            sifLabel: sifLabelMap[this.choices.sifOutcome] || '大方承認',
            shardsFound: this.effects.getCollectedIds().length
          });
        }
      }
    );
  }

  /**
   * 守衛巡邏、幻術誘餌吸引與潛行視野偵測更新
   */
  _updateGuards(dt) {
    if (this.caughtCooldown > 0) {
      this.caughtCooldown = Math.max(0, this.caughtCooldown - dt);
    }

    const stealthActive = this.questIndex === 2 && this.subStage === 'sneak_vault' && !this.ui.dialogueActive;

    for (const guard of this.npcs.guards) {
      guard.visionCone.visible = this.questIndex === 2;
      if (guard.alertFlash > 0) {
        guard.alertFlash = Math.max(0, guard.alertFlash - dt);
        guard.visionCone.material.color.setHex(0xff3b3b);
        guard.visionCone.material.opacity = 0.42;
      } else {
        guard.visionCone.material.color.setHex(guard.distractTimer > 0 ? 0x52f2a8 : 0xffc84d);
        guard.visionCone.material.opacity = 0.2;
      }

      let moveSpeed = 0;

      if (guard.distractTimer > 0 && guard.distractTarget) {
        // 被小幻術蝴蝶吸引，轉身走向誘餌方向查看
        guard.distractTimer = Math.max(0, guard.distractTimer - dt);
        const toDecoy = new THREE.Vector3().subVectors(guard.distractTarget, guard.root.position);
        toDecoy.y = 0;
        const dist = toDecoy.length();
        if (dist > 1.8) {
          toDecoy.normalize();
          moveSpeed = 2.0;
          guard.root.position.addScaledVector(toDecoy, moveSpeed * dt);
          guard.root.rotation.y = Math.atan2(toDecoy.x, toDecoy.z);
        } else {
          // 在蝴蝶周圍疑惑張望
          guard.root.rotation.y += Math.sin(this.elapsed * 2.5) * dt * 0.8;
        }
        if (guard.distractTimer === 0) {
          guard.distractTarget = null;
        }
      } else if (guard.patrolPoints.length >= 2) {
        // 正常巡邏路線移動
        if (guard.waitTimer > 0) {
          guard.waitTimer -= dt;
        } else {
          const target = guard.patrolPoints[guard.patrolIndex];
          const toTarget = new THREE.Vector3().subVectors(target, guard.root.position);
          toTarget.y = 0;
          const dist = toTarget.length();
          if (dist < 0.35) {
            guard.patrolIndex = (guard.patrolIndex + 1) % guard.patrolPoints.length;
            guard.waitTimer = 1.1;
          } else {
            toTarget.normalize();
            moveSpeed = 2.35;
            guard.root.position.addScaledVector(toTarget, moveSpeed * dt);
            guard.root.rotation.y = Math.atan2(toTarget.x, toTarget.z);
          }
        }
      }

      guard.root.position.y = 0;
      animateHumanoidWalk(guard, dt, moveSpeed, this.elapsed);

      // 寶庫捉迷藏階段：守衛視野偵測（隱形時不會被發現！）
      if (stealthActive && this.caughtCooldown === 0 && !this.player.isInvisible) {
        const toPlayer = new THREE.Vector3().subVectors(this.player.position, guard.root.position);
        toPlayer.y = 0;
        const dist = toPlayer.length();
        if (dist < guard.visionRange) {
          const forward = new THREE.Vector3(Math.sin(guard.root.rotation.y), 0, Math.cos(guard.root.rotation.y));
          toPlayer.normalize();
          const dot = forward.dot(toPlayer);
          const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
          if (angle < guard.visionHalfAngle || dist < 1.35) {
            // 被守衛發現！不死亡，送回花園重試
            guard.alertFlash = 1.3;
            this.caughtCooldown = 2.2;
            this.sound.playGuardAlert();
            this.ui.triggerScreenFlash();
            this.player.toggleSnake(true);
            this.player.teleportTo(this.world.landmarks.gardenResetPos, Math.PI * 0.45);
            this.ui.showToast(
              '被阿斯嘉守衛發現了！',
              '「站住！小王子不准靠近寶庫！」你被送回花園重試——善用按 3 隱形或按 1 幻術引開他們吧！',
              'alert',
              4200
            );
            break;
          }
        }
      }
    }
  }

  update(dt) {
    this.elapsed += dt;

    // 守衛巡邏與偵測
    this._updateGuards(dt);

    // 其他 NPC 柔和待機或過場走路動畫
    let odinSpeed = 0;
    if (this.odinLeaving) {
      const target = new THREE.Vector3(8.5, 0, -4.0);
      const dir = new THREE.Vector3().subVectors(target, this.npcs.odin.root.position);
      dir.y = 0;
      if (dir.length() > 0.6) {
        dir.normalize();
        odinSpeed = 2.6;
        this.npcs.odin.root.position.addScaledVector(dir, odinSpeed * dt);
        this.npcs.odin.root.rotation.y = Math.atan2(dir.x, dir.z);
      }
    }
    animateHumanoidWalk(this.npcs.odin, dt, odinSpeed, this.elapsed);

    let friggaSpeed = 0;
    if (this.friggaApproaching) {
      const target = new THREE.Vector3(this.player.position.x - 1.5, 0, this.player.position.z - 0.8);
      const dir = new THREE.Vector3().subVectors(target, this.npcs.frigga.root.position);
      dir.y = 0;
      if (dir.length() > 0.45) {
        dir.normalize();
        friggaSpeed = 2.5;
        this.npcs.frigga.root.position.addScaledVector(dir, friggaSpeed * dt);
        this.npcs.frigga.root.rotation.y = Math.atan2(dir.x, dir.z);
      } else {
        faceTarget(this.npcs.frigga.root, this.player.position);
      }
    }
    animateHumanoidWalk(this.npcs.frigga, dt, friggaSpeed, this.elapsed);
    animateHumanoidWalk(this.npcs.thor, dt, 0, this.elapsed);
    animateHumanoidWalk(this.npcs.sif, dt, 0, this.elapsed);

    // 若希芙戴著幻術假金髮，微微閃爍提醒玩家那是幻術！
    if (this.npcs.sif.hairState === 'illusion') {
      this.npcs.sif.matIllusionGold.opacity = 0.55 + Math.sin(this.elapsed * 5.2) * 0.2;
    }

    if (this.ui.dialogueActive) return;

    // 任務二自動靠近觸發：變蛇靠近索爾立即展開事件
    if (this.questIndex === 1 && this.subStage === 'approach_thor' && this.player.isSnake) {
      if (this.player.position.distanceTo(this.npcs.thor.root.position) < 2.85) {
        this._triggerSnakeThorEvent();
        return;
      }
    }

    // 任務三自動抵達觸發：潛入寶庫入口區域看到王座與寶物
    if (this.questIndex === 2 && this.subStage === 'sneak_vault') {
      const p = this.player.position;
      if (p.x > 22.8 && p.z > -13.5 && p.z < -6.5) {
        this._triggerVaultDiscovery();
        return;
      }
    }

    // 任務五自動靠近觸發：走近訓練場觀看奧丁稱讚索爾
    if (this.questIndex === 4 && this.subStage === 'watch_training') {
      if (this.player.position.distanceTo(this.world.landmarks.thorTrainingPos) < 6.4) {
        this._startFatherGazeScene();
      }
    }
  }
}
