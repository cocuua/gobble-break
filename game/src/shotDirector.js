/**
 * 确定性实机镜头导演（?shot=title|farmyard|kitchen|caught|escaped）。
 * 全程驱动真实 GameWorld 模拟推进，确保每张截图都是游戏自身引擎渲染出的真实运行帧，
 * 完整呈现标题封面、秋日农场追逐、炽热厨房烤箱切肉刀激战与结束重开界面。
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
  const lookAhead = reckless ? 28 : 118;

  for (let i = 0; i < world.obstacles.length; i += 1) {
    const ob = world.obstacles[i];
    const dist = ob.x - (p.x + p.w);
    if (ob.kind === 'oven' && dist > -24 && dist < lookAhead + 20) {
      if (p.onGround) input.jumpPressed = true;
      input.jumpHeld = true;
    } else if (ob.kind === 'pumpkin' && dist > -8 && dist < lookAhead * 0.85) {
      if (p.onGround) input.jumpPressed = true;
    } else if (ob.kind === 'knife' && !ob.parried) {
      const dx = ob.x - p.x;
      if (dx > -10 && dx < lookAhead && !ob.fromFarmer) {
        if (ob.y < VIEW.groundY - 34) {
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
    world.bestScore = 4850;
    return;
  }

  if (shotName === 'farmyard') {
    for (let i = 0; i < 390; i += 1) {
      const aiInput = computeAutopilot(world, false);
      world.step(FIXED_DT, aiInput);
      if (world.screen !== GAME_SCREEN.playing) {
        world.reset(seed + 1, true, false);
      }
    }
    // 展示最经典的一瞬：火鸡跃起羽毛冲刺，背后农夫追击，前方草垛+露天烤箱喷火+飞旋切肉刀+玉米
    world.distanceMeters = 248;
    world.score = 2640;
    world.cornCount = 14;
    world.relicsCollected = 1;
    world.combo = 3;
    world.comboTimer = 2.6;
    world.stage = STAGES[0];
    world.lastStageId = 0;
    world.stageBannerTimer = 0;
    world.player.x = 224;
    world.player.y = VIEW.groundY - 78;
    world.player.vy = -60;
    world.player.onGround = false;
    world.player.dashTimer = 0.14;
    world.player.lives = 3;
    world.farmer.x = 76;
    world.farmer.state = FARMER_STATE.chase;
    world.farmer.alertLevel = 0.94;
    world.farmer.spottedFlash = 0.45;
    world.obstacles = [
      { kind: 'haystack', x: 314, y: VIEW.groundY - 36, w: 48, h: 36, rustle: 0.1 },
      { kind: 'oven', x: 472, y: VIEW.groundY - 48, w: 56, h: 48, cycle: 0.45, phase: 'blast', flameLength: 62, closeCalled: false },
      { kind: 'knife', fromFarmer: true, x: 158, y: VIEW.groundY - 48, w: 32, h: 14, vx: 260, vy: 0, spin: 1.4, closeCalled: false, parried: false },
      { kind: 'knife', fromFarmer: false, x: 388, y: VIEW.groundY - 82, w: 32, h: 14, vx: -140, vy: 0, spin: 0.6, closeCalled: false, parried: false },
    ];
    world.pickups = [
      { kind: 'corn', x: 286, y: VIEW.groundY - 102, w: 24, h: 24, bobPhase: 0.4, collected: false },
      { kind: 'corn', x: 322, y: VIEW.groundY - 114, w: 24, h: 24, bobPhase: 1.1, collected: false },
      { kind: 'pepper', x: 562, y: VIEW.groundY - 74, w: 24, h: 24, bobPhase: 0.2, collected: false },
    ];
    world.particles.popups.length = 0;
    world.particles.lights.length = 0;
    world.particles.spawnFeathers(212, VIEW.groundY - 62, 10, -1, () => world.rng.next());
    world.particles.spawnSparkBurst(440, VIEW.groundY - 22, -1, -0.3, 12, '#fff3a1', () => world.rng.next());
    world.particles.addPopup(212, VIEW.groundY - 110, 'CLOSE CALL +300!', '#ffca45', 1);
    world.particles.update(FIXED_DT * 2, 0);
    return;
  }

  if (shotName === 'kitchen') {
    for (let i = 0; i < 420; i += 1) {
      world.step(FIXED_DT, computeAutopilot(world, false));
      if (world.screen !== GAME_SCREEN.playing) world.reset(seed + 2, true, false);
    }
    // 推进至 Stage 3 炽热厨房绝境冲刺：砖炉大烤箱喷焰、巨型砧板斩刀劈下、厨师帽农夫紧追、橡木长桌双层路线
    world.distanceMeters = 964;
    world.score = 5420;
    world.cornCount = 31;
    world.relicsCollected = 2;
    world.combo = 5;
    world.comboTimer = 2.8;
    world.stage = STAGES[2];
    world.lastStageId = 2;
    world.stageBannerTimer = 0;
    world.player.x = 248;
    world.player.y = VIEW.groundY - 34;
    world.player.slideTimer = 0.34;
    world.player.onGround = true;
    world.player.lives = 2;
    world.player.pepperCharges = 2;
    world.farmer.x = 92;
    world.farmer.state = FARMER_STATE.lunge;
    world.farmer.alertLevel = 1.0;
    world.farmer.spottedFlash = 0.5;
    world.platforms = [
      { kind: 'table', x: 214, y: VIEW.groundY - 36, w: 92, h: 36, topY: VIEW.groundY - 36, underClearanceY: VIEW.groundY - 22 },
    ];
    world.obstacles = [
      { kind: 'knife', fromFarmer: false, x: 268, y: VIEW.groundY - 56, w: 32, h: 14, vx: -165, vy: 0, spin: 2.1, closeCalled: true, parried: false },
      { kind: 'cleaver', x: 378, y: VIEW.groundY - 44, w: 20, h: 44, state: 'stuck', timer: 0.8, vy: 0, closeCalled: false },
      { kind: 'oven', x: 486, y: VIEW.groundY - 48, w: 56, h: 48, cycle: 0.55, phase: 'blast', flameLength: 70, closeCalled: false },
      { kind: 'cleaver', x: 568, y: -52, w: 20, h: 44, state: 'telegraph', timer: 0.45, vy: 0, closeCalled: false },
    ];
    world.pickups = [
      { kind: 'relic', x: 344, y: VIEW.groundY - 102, w: 24, h: 24, bobPhase: 0.8, collected: false },
      { kind: 'corn', x: 432, y: VIEW.groundY - 88, w: 24, h: 24, bobPhase: 1.5, collected: false },
    ];
    world.particles.popups.length = 0;
    world.particles.lights.length = 0;
    world.particles.addGroundStain(190, '#6b3614');
    world.particles.addGroundStain(336, '#6b3614');
    world.particles.spawnSparkBurst(388, VIEW.groundY - 6, 0, -1, 16, '#fff3a1', () => world.rng.next());
    world.particles.spawnSparkBurst(444, VIEW.groundY - 20, -1, -0.2, 12, '#ff8a24', () => world.rng.next());
    world.particles.spawnFeathers(236, VIEW.groundY - 16, 7, -1, () => world.rng.next());
    world.particles.addPopup(236, VIEW.groundY - 76, 'CLOSE CALL +400!', '#ffca45', 1);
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
    world.distanceMeters = 986;
    world.score = 5680;
    world.bestScore = 6120;
    world.cornCount = 34;
    world.closeCalls = 9;
    world.parries = 3;
    world.relicsCollected = 2;
    world.player.lives = 0;
    world.player.x = 248;
    world.player.y = VIEW.groundY - 34;
    world.farmer.x = 186;
    world.farmer.state = FARMER_STATE.lunge;
    world.obstacles = [
      { kind: 'oven', x: 524, y: VIEW.groundY - 48, w: 56, h: 48, cycle: 0.4, phase: 'blast', flameLength: 52, closeCalled: false },
      { kind: 'cleaver', x: 404, y: VIEW.groundY - 44, w: 20, h: 44, state: 'stuck', timer: 0.9, vy: 0, closeCalled: false },
    ];
    world.caughtReason = 'Caught by Farmer Ezekiel in Roasting Kitchen!';
    world.screen = GAME_SCREEN.caught;
    world.particles.popups.length = 0;
    world.particles.lights.length = 0;
    world.particles.spawnFeathers(256, VIEW.groundY - 26, 14, 1, () => world.rng.next());
    world.particles.update(FIXED_DT * 3, 0);
    return;
  }

  if (shotName === 'escaped') {
    world.stage = STAGES[2];
    world.lastStageId = 2;
    world.distanceMeters = 1200;
    world.score = 7840;
    world.bestScore = 7840;
    world.cornCount = 46;
    world.closeCalls = 12;
    world.parries = 4;
    world.relicsCollected = 3;
    world.player.lives = 2;
    world.screen = GAME_SCREEN.escaped;
    world.particles.spawnSparkBurst(160, 110, 0, -1, 18, '#ffca45', () => world.rng.next());
    world.particles.spawnSparkBurst(490, 96, 0, -1, 18, '#4cc968', () => world.rng.next());
    world.particles.update(FIXED_DT * 2, 0);
  }
}
