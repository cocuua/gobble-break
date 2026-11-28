/**
 * 机关与障碍物更新与交互物理模块：
 * 统一管理草垛潜行、砖砌烤箱热浪、飞旋切肉刀、高空预警巨型斩刀、
 * 翻滚南瓜以及铸铁弹跳平底锅（Spring Skillet），并处理擦身闪避与胡椒弹反交互。
 */
import { PHYSICS, VIEW } from './constants.js';
import { rectsOverlap } from './rng.js';

export function updateHazardsAndCombat(world, dt, scrollDelta) {
  const { player, obstacles, platforms, pepperWaves, particles, farmer, audio, rng } = world;
  const pBox = world.getPlayerHitbox();
  const closeBox = {
    x: pBox.x - PHYSICS.closeCallPadding,
    y: pBox.y - PHYSICS.closeCallPadding,
    w: pBox.w + PHYSICS.closeCallPadding * 2,
    h: pBox.h + PHYSICS.closeCallPadding * 2,
  };

  // 1. 胡椒反制波：呛晕农夫、弹反切肉刀，甚至吹熄烤箱喷射火舌
  for (let i = pepperWaves.length - 1; i >= 0; i -= 1) {
    const w = pepperWaves[i];
    w.life -= dt;
    w.x -= 165 * dt;
    if (rectsOverlap(w, farmer.getHitbox()) && farmer.state !== 'stunned') {
      farmer.stun(2.2, particles, () => rng.next());
      world.score += 240;
    }
    for (let j = 0; j < obstacles.length; j += 1) {
      const ob = obstacles[j];
      if (ob.kind === 'knife' && !ob.parried && rectsOverlap(w, ob)) {
        ob.parried = true;
        ob.vx = 340;
        ob.vy = -170;
        world.parries += 1;
        world.score += 320;
        world.hitstopTimer = 0.05;
        particles.spawnSparkBurst(ob.x + 18, ob.y + 8, 1, -1, 15, '#ffffff', () => rng.next());
        particles.addPopup(ob.x, ob.y - 14, 'KNIFE PARRY +320!', '#69c2e8', 1);
        audio.playKnifeClang();
      } else if (ob.kind === 'oven' && ob.phase === 'blast' && rectsOverlap(w, { x: ob.x - ob.flameLength, y: ob.y + 12, w: ob.flameLength + ob.w, h: ob.h })) {
        ob.phase = 'idle';
        ob.cycle = 1.4;
        ob.flameLength = 0;
        world.score += 200;
        particles.spawnDust(ob.x - 16, ob.y + 30, 8, '#d6c8b8', () => rng.next());
        particles.addPopup(ob.x - 24, ob.y - 8, 'FLAME SNUFFED +200!', '#69c2e8', 1);
      }
    }
    if (w.life <= 0) pepperWaves.splice(i, 1);
  }

  // 2. 更新双层餐桌平台位置
  for (let i = platforms.length - 1; i >= 0; i -= 1) {
    const plat = platforms[i];
    plat.x -= scrollDelta;
    if (plat.x + plat.w < -48) platforms.splice(i, 1);
  }

  // 3. 更新各类机关、威胁与碰撞
  for (let i = obstacles.length - 1; i >= 0; i -= 1) {
    const ob = obstacles[i];

    if (ob.kind === 'haystack') {
      ob.x -= scrollDelta;
      ob.rustle = Math.max(0, ob.rustle - dt);
      if (ob.x + ob.w < -70) obstacles.splice(i, 1);
      continue;
    }

    if (ob.kind === 'skillet') {
      ob.x -= scrollDelta;
      ob.bounceTimer = Math.max(0, (ob.bounceTimer || 0) - dt);
      const padBox = { x: ob.x + 2, y: ob.y - 4, w: ob.w - 4, h: ob.h + 4 };
      if (player.vy >= -40 && rectsOverlap(pBox, padBox)) {
        player.vy = PHYSICS.jumpVelocity * 1.24;
        player.onGround = false;
        player.jumpsLeft = 1;
        player.hidden = false;
        player.squashX = 0.78;
        player.squashY = 1.28;
        ob.bounceTimer = 0.25;
        world.score += 180;
        particles.spawnSparkBurst(ob.x + 22, ob.y + 4, 0, -1, 12, '#ffca45', () => rng.next());
        particles.kickShake(0, -1, 3.0, 0.08);
        particles.addPopup(ob.x - 4, ob.y - 16, 'SKILLET BOOST +180!', '#ffca45', 1);
        audio.playSkilletBounce();
      }
      if (ob.x + ob.w < -60) obstacles.splice(i, 1);
      continue;
    }

    if (ob.kind === 'oven') {
      ob.x -= scrollDelta;
      ob.cycle -= dt;
      if (ob.phase === 'idle' && ob.cycle <= 0) {
        ob.phase = 'telegraph';
        ob.cycle = 0.65;
      } else if (ob.phase === 'telegraph' && ob.cycle <= 0) {
        ob.phase = 'blast';
        ob.cycle = 0.85;
        audio.playOvenRoar();
        particles.kickShake(-1, 0, 2.6, 0.08);
        particles.addLight(ob.x - 28, ob.y + 28, 96, '#ff8a24', 0.95, 0.45);
      } else if (ob.phase === 'blast' && ob.cycle <= 0) {
        ob.phase = 'idle';
        ob.cycle = 0.95;
      }

      if (ob.phase === 'blast') {
        ob.flameLength = Math.min(82, ob.flameLength + 340 * dt);
        if (rng.chance(0.55)) {
          particles.spawnEmber(ob.x - 4, ob.y + 32 + rng.range(-8, 8), -150 - rng.range(0, 75), rng.range(-30, 12), () => rng.next());
        }
        const flameBox = { x: ob.x - ob.flameLength, y: ob.y + 22, w: ob.flameLength + 6, h: 24 };
        if (rectsOverlap(pBox, flameBox)) {
          world.damagePlayer('Roasted by the Brick Oven!', -1);
        } else if (!ob.closeCalled && rectsOverlap(closeBox, flameBox)) {
          ob.closeCalled = true;
          world.awardCloseCall(player.x + 24, player.y + 22);
        }
      } else {
        ob.flameLength = Math.max(0, ob.flameLength - 290 * dt);
      }

      const ovenSolid = { x: ob.x + 8, y: ob.y + 10, w: ob.w - 16, h: ob.h - 10 };
      if (rectsOverlap(pBox, ovenSolid)) {
        world.damagePlayer('Slammed into the Roasting Oven!', -1);
      }
      if (ob.x + ob.w < -100) obstacles.splice(i, 1);
      continue;
    }

    if (ob.kind === 'knife') {
      ob.x += (ob.fromFarmer ? ob.vx : ob.vx - scrollDelta / Math.max(dt, 0.001)) * dt;
      ob.y += ob.vy * dt;
      ob.spin += dt * (ob.fromFarmer ? 16 : -18);
      if (ob.parried && rectsOverlap(ob, farmer.getHitbox())) {
        farmer.stun(2.4, particles, () => rng.next());
        world.score += 350;
        particles.spawnSparkBurst(ob.x + 14, ob.y + 8, -1, -1, 16, '#fff3a1', () => rng.next());
        audio.playKnifeClang();
        obstacles.splice(i, 1);
        continue;
      }
      if (!ob.parried) {
        const kBox = { x: ob.x + 6, y: ob.y + 4, w: ob.w - 12, h: ob.h - 8 };
        if (rectsOverlap(pBox, kBox)) {
          world.damagePlayer('Sliced by a Carving Knife!', ob.fromFarmer ? 1 : -1);
          obstacles.splice(i, 1);
          continue;
        }
        if (!ob.closeCalled && rectsOverlap(closeBox, kBox)) {
          ob.closeCalled = true;
          world.awardCloseCall(ob.x + 18, ob.y + 8);
        }
      }
      if (ob.x < -90 || ob.x > VIEW.width + 130 || ob.y < -90) {
        obstacles.splice(i, 1);
      }
      continue;
    }

    if (ob.kind === 'cleaver') {
      ob.x -= scrollDelta * 0.42;
      if (ob.state === 'telegraph') {
        ob.timer -= dt;
        if (ob.timer <= 0) {
          ob.state = 'falling';
          ob.vy = 560;
          audio.playKnifeThrow();
        }
      } else if (ob.state === 'falling') {
        ob.y += ob.vy * dt;
        if (ob.y + ob.h >= VIEW.groundY) {
          ob.y = VIEW.groundY - ob.h;
          ob.state = 'stuck';
          ob.timer = 1.05;
          particles.spawnSparkBurst(ob.x + 12, VIEW.groundY - 2, 0, -1, 16, '#fff3a1', () => rng.next());
          particles.kickShake(0, 1, 4.4, 0.1);
          audio.playKnifeClang();
        }
      } else {
        ob.timer -= dt;
        if (ob.timer <= 0) {
          obstacles.splice(i, 1);
          continue;
        }
      }

      if (ob.state !== 'telegraph') {
        const cBox = { x: ob.x + 4, y: ob.y + 8, w: ob.w - 8, h: ob.h - 8 };
        if (rectsOverlap(pBox, cBox)) {
          world.damagePlayer('Chopped by Kitchen Cleaver!', -1);
        } else if (!ob.closeCalled && rectsOverlap(closeBox, cBox)) {
          ob.closeCalled = true;
          world.awardCloseCall(ob.x + 12, ob.y + 26);
        }
      }
      continue;
    }

    if (ob.kind === 'pumpkin') {
      ob.x += (ob.vx - scrollDelta / Math.max(dt, 0.001)) * dt;
      ob.rot -= dt * 7;
      const pkBox = { x: ob.x + 4, y: ob.y + 4, w: ob.w - 8, h: ob.h - 4 };
      if (rectsOverlap(pBox, pkBox)) {
        world.damagePlayer('Tripped on a Rolling Pumpkin!', -1);
        obstacles.splice(i, 1);
        continue;
      }
      if (!ob.closeCalled && rectsOverlap(closeBox, pkBox)) {
        ob.closeCalled = true;
        world.awardCloseCall(ob.x + 12, ob.y + 12);
      }
      if (ob.x + ob.w < -45) obstacles.splice(i, 1);
    }
  }
}
