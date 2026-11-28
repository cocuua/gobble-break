/**
 * 三阶段关卡导演与障碍/道具编排器。
 * 覆盖 Stage 1 农场（草垛潜行、南瓜、露天烤箱、飞刀）
 * → Stage 2 暮色谷仓/熏肉房（高架横梁、熏炉、低空切肉刀、提灯搜索）
 * → Stage 3 炽热厨房（砖砌大烤箱热浪、巨型预警落刀、橡木餐桌双层路线、肉汁油渍）。
 */
import { VIEW } from './constants.js';

export class StageDirector {
  constructor() {
    this.reset();
  }

  reset() {
    this.spawnCooldown = 0.85;
    this.pickupCooldown = 0.6;
    this.cleaverCooldown = 2.6;
    this.relicMeters = [260, 640, 1020];
    this.relicSpawned = [false, false, false];
    this.lastObstacleKind = '';
  }

  update(dt, world) {
    const { stage, distanceMeters, obstacles, pickups, platforms, rng } = world;

    // 3 枚隐藏金色玉米徽章按里程精准出现
    for (let i = 0; i < this.relicMeters.length; i += 1) {
      if (!this.relicSpawned[i] && distanceMeters >= this.relicMeters[i]) {
        this.relicSpawned[i] = true;
        pickups.push({
          kind: 'relic',
          x: VIEW.width + 44,
          y: VIEW.groundY - 94,
          w: 24,
          h: 24,
          bobPhase: rng.next() * Math.PI * 2,
          collected: false,
        });
      }
    }

    // 主障碍与互动地形节奏编排
    this.spawnCooldown -= dt;
    if (this.spawnCooldown <= 0) {
      const gapBase = stage.id === 2 ? 1.15 : stage.id === 1 ? 1.32 : 1.48;
      this.spawnCooldown = gapBase + rng.range(0.15, 0.55);
      this.spawnStagePattern(stage, obstacles, platforms, pickups, rng);
    }

    // 厨房与谷仓阶段周期性触发天花板巨型切肉刀预警劈砍
    if (stage.id >= 1) {
      this.cleaverCooldown -= dt;
      if (this.cleaverCooldown <= 0) {
        this.cleaverCooldown = stage.id === 2 ? rng.range(2.2, 3.4) : rng.range(3.3, 4.6);
        const dropX = rng.range(270, 520);
        obstacles.push({
          kind: 'cleaver',
          x: dropX,
          y: -58,
          w: 24,
          h: 52,
          state: 'telegraph',
          timer: stage.id === 2 ? 0.72 : 0.88,
          vy: 0,
          closeCalled: false,
        });
      }
    }

    // 玉米与辣味红辣椒补给
    this.pickupCooldown -= dt;
    if (this.pickupCooldown <= 0) {
      this.pickupCooldown = rng.range(0.95, 1.65);
      const isPepper = rng.chance(0.26);
      const laneHeight = rng.pick([28, 66, 98]);
      pickups.push({
        kind: isPepper ? 'pepper' : 'corn',
        x: VIEW.width + 32,
        y: VIEW.groundY - laneHeight,
        w: 24,
        h: 24,
        bobPhase: rng.next() * Math.PI * 2,
        collected: false,
      });
    }
  }

  spawnStagePattern(stage, obstacles, platforms, pickups, rng) {
    const roll = rng.next();

    // 1. 砖砌烤箱（全阶段标志性危险，厨房出现频率最高）
    if (roll < stage.ovenChance && this.lastObstacleKind !== 'oven') {
      this.lastObstacleKind = 'oven';
      const ovenX = VIEW.width + 48;
      obstacles.push({
        kind: 'oven',
        x: ovenX,
        y: VIEW.groundY - 56,
        w: 68,
        h: 56,
        cycle: rng.range(0.5, 1.35),
        phase: 'telegraph', // idle -> telegraph -> blast
        flameLength: 0,
        closeCalled: false,
      });
      // 烤箱前方可选放置铸铁弹跳锅或一排鼓励跳跃的高空玉米弧线
      if (rng.chance(0.42)) {
        obstacles.push({
          kind: 'skillet',
          x: ovenX - 88,
          y: VIEW.groundY - 20,
          w: 44,
          h: 20,
          bounceTimer: 0,
        });
      }
      for (let i = 0; i < 3; i += 1) {
        pickups.push({
          kind: 'corn',
          x: ovenX - 8 + i * 30,
          y: VIEW.groundY - 104 - (i === 1 ? 16 : 0),
          w: 24,
          h: 24,
          bobPhase: i * 0.7,
          collected: false,
        });
      }
      return;
    }

    // 2. 潜行草垛（农场/谷仓）或 双层橡木餐桌（厨房/谷仓）
    if (roll < stage.ovenChance + 0.28) {
      if (stage.id <= 1) {
        this.lastObstacleKind = 'haystack';
        obstacles.push({
          kind: 'haystack',
          x: VIEW.width + 40,
          y: VIEW.groundY - 40,
          w: 56,
          h: 40,
          rustle: 0,
        });
        // 草垛上空伴随一把高飞切肉刀，鼓励藏匿或滑铲
        if (rng.chance(0.55)) {
          obstacles.push({
            kind: 'knife',
            fromFarmer: false,
            x: VIEW.width + 185,
            y: VIEW.groundY - 58,
            w: 44,
            h: 20,
            vx: -115 - stage.id * 22,
            vy: 0,
            spin: 0,
            closeCalled: false,
            parried: false,
          });
        }
      } else {
        this.lastObstacleKind = 'table';
        const tx = VIEW.width + 40;
        platforms.push({
          kind: 'table',
          x: tx,
          y: VIEW.groundY - 38,
          w: 96,
          h: 38,
          topY: VIEW.groundY - 38,
          underClearanceY: VIEW.groundY - 24,
        });
        // 餐桌上放高分玉米，同时高空来一把飞刀引导钻桌底或跳桌顶
        pickups.push({
          kind: 'corn',
          x: tx + 36,
          y: VIEW.groundY - 68,
          w: 24,
          h: 24,
          bobPhase: 0,
          collected: false,
        });
        obstacles.push({
          kind: 'knife',
          fromFarmer: false,
          x: tx + 134,
          y: VIEW.groundY - 52,
          w: 44,
          h: 20,
          vx: -145,
          vy: 0,
          spin: 0,
          closeCalled: false,
          parried: false,
        });
      }
      return;
    }

    // 3. 迎面飞旋切肉刀（低空跳跃 / 中高空滑铲）
    if (roll < stage.ovenChance + 0.62) {
      this.lastObstacleKind = 'knife';
      const highLane = rng.chance(0.52);
      obstacles.push({
        kind: 'knife',
        fromFarmer: false,
        x: VIEW.width + 44,
        y: highLane ? VIEW.groundY - 52 : VIEW.groundY - 24,
        w: 44,
        h: 20,
        vx: -135 - stage.id * 28,
        vy: 0,
        spin: 0,
        closeCalled: false,
        parried: false,
      });
      return;
    }

    // 4. 翻滚南瓜或铸铁弹跳锅
    if (rng.chance(0.32)) {
      this.lastObstacleKind = 'skillet';
      obstacles.push({
        kind: 'skillet',
        x: VIEW.width + 36,
        y: VIEW.groundY - 20,
        w: 44,
        h: 20,
        bounceTimer: 0,
      });
      pickups.push({
        kind: rng.chance(0.35) ? 'pepper' : 'corn',
        x: VIEW.width + 88,
        y: VIEW.groundY - 122,
        w: 24,
        h: 24,
        bobPhase: 0,
        collected: false,
      });
      return;
    }

    // 4. 翻滚南瓜（农场/谷仓）或 肉汁油渍+飞刀组合（厨房）
    this.lastObstacleKind = 'pumpkin';
    obstacles.push({
      kind: 'pumpkin',
      x: VIEW.width + 36,
      y: VIEW.groundY - 24,
      w: 24,
      h: 24,
      vx: -62 - stage.id * 16,
      rot: 0,
      closeCalled: false,
    });
  }
}
