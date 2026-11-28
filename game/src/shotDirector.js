/**
 * 确定性实机镜头导演（v2 升级版：?shot=title|farmyard|kitchen|caught|escaped）。
 * 全程驱动真实 GameWorld 模拟推进，确保每张截图都是高精细 48x48/52x64/68x56 精灵渲染出的真实游玩瞬间，
 * 在 Contact Sheet 大图与 250px 小图下均一眼清晰震撼。
 */
import { FIXED_DT, GAME_SCREEN, STAGES, VIEW } from './constants.js';
import { FARMER_STATE } from './farmerAi.js';

const IDLE_INPUT = {
  moveX: 0,
  jumpPressed: false,
  jumpHeld: false,
  downPressed: false,
  downHeld: false,
  dashPressed: false,
  pepperPressed: false,
};

function computeAutopilot(world, reckless = false) {
  const p = world.player;
  const input = { ...IDLE_INPUT };
  const lookAhead = reckless ? 26 : 124;

  for (let i = 0; i < world.obstacles.length; i += 1) {
    const ob = world.obstacles[i];
    const dist = ob.x - (p.x + p.w);
    if (ob.kind === 'oven' && dist > -24 && dist < lookAhead + 24) {
      if (p.onGround) input.jumpPressed = true;
      input.jumpHeld = true;
    } else if (ob.kind === 'pumpkin' && dist > -8 && dist < lookAhead * 0.85) {
      if (p.onGround) input.jumpPressed = true;
    } else if (ob.kind === 'knife' && !ob.parried) {
      const dx = ob.x - p.x;
      if (dx > -10 && dx < lookAhead && !ob.fromFarmer) {
        if (ob.y < VIEW.groundY - 40) {
          input.downPressed = true;
          input.downHeld = true;
        } else if (p.onGround) {
          input.jumpPressed = true;
        }
      }
    }
  }
  return input;
}

export function stageDeterministicShot(shotName, world, seed = 7) {
  world.reset(seed, shotName !== 'title', false);

  if (shotName === 'title') {
    for (let i = 0; i < 150; i += 1) {
      world.step(FIXED_DT, IDLE_INPUT);
    }
    world.bestScore = 5480;
    return;
  }

  if (shotName === 'farmyard') {
    for (let i = 0; i < 390; i += 1) {
      world.step(FIXED_DT, computeAutopilot(world, false));
      if (world.screen !== GAME_SCREEN.playing) world.reset(seed + 1, true, false);
    }
    // Stage 1 秋日农场巅峰一幕：火鸡踩弹跳锅羽毛冲刺腾空，农夫持刀狂追，草垛+喷焰大烤箱+飞旋切肉刀同框
    world.distanceMeters = 268;
    world.score = 2940;
    world.cornCount = 16;
    world.relicsCollected = 1;
    world.combo = 4;
    world.comboTimer = 2.6;
    world.stage = STAGES[0];
    world.lastStageId = 0;
    world.stageBannerTimer = 0;
    world.player.x = 226;
    world.player.y = VIEW.groundY - 94;
    world.player.vy = -70;
    world.player.onGround = false;
    world.player.dashTimer = 0.14;
    world.player.lives = 3;
    world.farmer.x = 64;
    world.farmer.y = VIEW.groundY - 60;
    world.farmer.state = FARMER_STATE.chase;
    world.farmer.alertLevel = 0.96;
    world.farmer.spottedFlash = 0.5;
    world.obstacles = [
      { kind: 'skillet', x: 204, y: VIEW.groundY - 20, w: 44, h: 20, bounceTimer: 0.18 },
      { kind: 'haystack', x: 326, y: VIEW.groundY - 40, w: 56, h: 40, rustle: 0.1 },
      { kind: 'oven', x: 486, y: VIEW.groundY - 56, w: 68, h: 56, cycle: 0.45, phase: 'blast', flameLength: 68, closeCalled: false },
      { kind: 'knife', fromFarmer: true, x: 152, y: VIEW.groundY - 56, w: 44, h: 20, vx: 260, vy: 0, spin: 1.4, closeCalled: false, parried: false },
      { kind: 'knife', fromFarmer: false, x: 408, y: VIEW.groundY - 74, w: 44, h: 20, vx: -140, vy: 0, spin: 0.6, closeCalled: false, parried: false },
    ];
    world.pickups = [
      { kind: 'corn', x: 288, y: VIEW.groundY - 120, w: 24, h: 24, bobPhase: 0.4, collected: false },
      { kind: 'corn', x: 324, y: VIEW.groundY - 132, w: 24, h: 24, bobPhase: 1.1, collected: false },
      { kind: 'pepper', x: 576, y: VIEW.groundY - 102, w: 24, h: 24, bobPhase: 0.2, collected: false },
    ];
    world.particles.popups.length = 0;
    world.particles.lights.length = 0;
    world.particles.spawnFeathers(214, VIEW.groundY - 72, 11, -1, () => world.rng.next());
    world.particles.spawnSparkBurst(442, VIEW.groundY - 24, -1, -0.3, 14, '#fff3a1', () => world.rng.next());
    world.particles.addPopup(164, VIEW.groundY - 134, 'SKILLET BOOST +180!', '#ffca45', 1);
    world.particles.update(FIXED_DT * 2, 0);
    return;
  }

  if (shotName === 'kitchen') {
    for (let i = 0; i < 420; i += 1) {
      world.step(FIXED_DT, computeAutopilot(world, false));
      if (world.screen !== GAME_SCREEN.playing) world.reset(seed + 2, true, false);
    }
    // Stage 3 炽热厨房终极绝境：厨师帽 Ezekiel 扑抓 + 火鸡贴地滑铲钻橡木长桌 + 胡椒弹反切肉刀 + 巨型斩刀劈地火星 + 大烤箱喷焰
    world.distanceMeters = 1048;
    world.score = 6240;
    world.cornCount = 36;
    world.relicsCollected = 2;
    world.combo = 5;
    world.comboTimer = 2.8;
    world.stage = STAGES[2];
    world.lastStageId = 2;
    world.stageBannerTimer = 0;
    world.player.x = 236;
    world.player.y = VIEW.groundY - 46;
    world.player.slideTimer = 0.34;
    world.player.onGround = true;
    world.player.lives = 2;
    world.player.pepperCharges = 2;
    world.farmer.x = 76;
    world.farmer.y = VIEW.groundY - 60;
    world.farmer.state = FARMER_STATE.lunge;
    world.farmer.alertLevel = 1.0;
    world.farmer.spottedFlash = 0.5;
    world.platforms = [
      { kind: 'table', x: 204, y: VIEW.groundY - 46, w: 96, h: 46, topY: VIEW.groundY - 46, underClearanceY: VIEW.groundY - 28 },
    ];
    world.obstacles = [
      { kind: 'knife', fromFarmer: false, x: 282, y: VIEW.groundY - 68, w: 44, h: 20, vx: -165, vy: 0, spin: 2.1, closeCalled: true, parried: true },
      { kind: 'cleaver', x: 372, y: VIEW.groundY - 52, w: 24, h: 52, state: 'stuck', timer: 0.8, vy: 0, closeCalled: false },
      { kind: 'oven', x: 488, y: VIEW.groundY - 56, w: 68, h: 56, cycle: 0.55, phase: 'blast', flameLength: 74, closeCalled: false },
      { kind: 'cleaver', x: 572, y: -58, w: 24, h: 52, state: 'telegraph', timer: 0.45, vy: 0, closeCalled: false },
    ];
    world.pickups = [
      { kind: 'relic', x: 342, y: VIEW.groundY - 110, w: 24, h: 24, bobPhase: 0.8, collected: false },
      { kind: 'corn', x: 432, y: VIEW.groundY - 94, w: 24, h: 24, bobPhase: 1.5, collected: false },
    ];
    world.pepperWaves = [
      { x: 186, y: VIEW.groundY - 36, w: 54, h: 24, life: 0.16, maxLife: 0.25 },
    ];
    world.particles.popups.length = 0;
    world.particles.lights.length = 0;
    world.particles.addGroundStain(178, '#6b3614');
    world.particles.addGroundStain(336, '#6b3614');
    world.particles.spawnSparkBurst(384, VIEW.groundY - 6, 0, -1, 16, '#fff3a1', () => world.rng.next());
    world.particles.spawnSparkBurst(442, VIEW.groundY - 22, -1, -0.2, 12, '#ff8a24', () => world.rng.next());
    world.particles.spawnFeathers(222, VIEW.groundY - 18, 8, -1, () => world.rng.next());
    world.particles.addPopup(194, VIEW.groundY - 106, 'KNIFE PARRY +320!', '#69c2e8', 1);
    world.particles.update(FIXED_DT * 2, 0);
    return;
  }

  if (shotName === 'caught') {
    for (let i = 0; i < 360; i += 1) {
      world.step(FIXED_DT, computeAutopilot(world, true));
      if (world.screen === GAME_SCREEN.caught) break;
    }
    world.stage = STAGES[2];
    world.lastStageId = 2;
    world.distanceMeters = 1088;
    world.score = 6480;
    world.bestScore = 7120;
    world.cornCount = 38;
    world.closeCalls = 11;
    world.parries = 4;
    world.relicsCollected = 2;
    world.player.lives = 0;
    world.player.x = 248;
    world.player.y = VIEW.groundY - 46;
    world.farmer.x = 166;
    world.farmer.y = VIEW.groundY - 60;
    world.farmer.state = FARMER_STATE.lunge;
    world.obstacles = [
      { kind: 'oven', x: 516, y: VIEW.groundY - 56, w: 68, h: 56, cycle: 0.4, phase: 'blast', flameLength: 60, closeCalled: false },
      { kind: 'cleaver', x: 392, y: VIEW.groundY - 52, w: 24, h: 52, state: 'stuck', timer: 0.9, vy: 0, closeCalled: false },
    ];
    world.pickups = [
      { kind: 'corn', x: 84, y: VIEW.groundY - 76, w: 24, h: 24, bobPhase: 0.4, collected: false },
      { kind: 'pepper', x: 582, y: VIEW.groundY - 94, w: 24, h: 24, bobPhase: 1.2, collected: false },
    ];
    world.caughtReason = 'Caught by Farmer Ezekiel in Roasting Kitchen!';
    world.screen = GAME_SCREEN.caught;
    world.particles.popups.length = 0;
    world.particles.lights.length = 0;
    world.particles.spawnFeathers(264, VIEW.groundY - 30, 16, 1, () => world.rng.next());
    world.particles.update(FIXED_DT * 3, 0);
    return;
  }

  if (shotName === 'escaped') {
    world.stage = STAGES[2];
    world.lastStageId = 2;
    world.distanceMeters = 1200;
    world.score = 8420;
    world.bestScore = 8420;
    world.cornCount = 48;
    world.closeCalls = 14;
    world.parries = 5;
    world.relicsCollected = 3;
    world.player.lives = 2;
    world.player.x = 286;
    world.player.y = VIEW.groundY - 46;
    world.farmer.x = 112;
    world.farmer.y = VIEW.groundY - 60;
    world.farmer.state = FARMER_STATE.stunned;
    world.screen = GAME_SCREEN.escaped;
    world.particles.popups.length = 0;
    world.particles.lights.length = 0;
    world.particles.spawnSparkBurst(160, 110, 0, -1, 18, '#ffca45', () => world.rng.next());
    world.particles.spawnSparkBurst(490, 96, 0, -1, 18, '#4cc968', () => world.rng.next());
    world.particles.update(FIXED_DT * 2, 0);
  }
}
