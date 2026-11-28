/**
 * 核心游戏世界模拟引擎。
 * 统一驱动火鸡动作（二段跳、羽翼滑翔、滑铲、草垛潜行、羽毛冲刺、胡椒反制波）、
 * 农夫追捕、三阶段关卡推进、擦身闪避（Close Call）、双结局判定与受击顿帧。
 */
import {
  GAME_SCREEN,
  GOAL_DISTANCE,
  PHYSICS,
  PIXELS_PER_METER,
  STAGES,
  VIEW,
  getStageForMeters,
} from './constants.js';
import { FarmerAi } from './farmerAi.js';
import { ParticleSystem } from './particles.js';
import { getSpriteAtlas } from './pixelSprites.js';
import { SeededRng, clamp, rectsOverlap } from './rng.js';
import { StageDirector } from './stageDirector.js';

export class GameWorld {
  constructor(audioEngine) {
    this.audio = audioEngine;
    this.particles = new ParticleSystem();
    this.farmer = new FarmerAi();
    this.director = new StageDirector();
    this.rng = new SeededRng(7);
    this.bestScore = 0;
    this.endlessMode = false;
    this.screen = GAME_SCREEN.title;
    this.reset(7, false);
  }

  reset(seed = 7, startPlaying = false, endless = false) {
    this.seed = seed;
    this.rng = new SeededRng(seed);
    this.endlessMode = endless;
    this.screen = startPlaying ? GAME_SCREEN.playing : GAME_SCREEN.title;

    this.time = 0;
    this.scrollX = 0;
    this.distanceMeters = 0;
    this.score = 0;
    this.cornCount = 0;
    this.relicsCollected = 0;
    this.closeCalls = 0;
    this.parries = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.hitstopTimer = 0;
    this.stageBannerTimer = 2.0;
    this.stage = STAGES[0];
    this.lastStageId = 0;
    this.caughtReason = '';
    this.winCelebrationTimer = 0;

    this.player = {
      x: 196,
      y: VIEW.groundY - 34,
      w: 34,
      h: 34,
      vx: 0,
      vy: 0,
      onGround: true,
      jumpsLeft: 2,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      slideTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      pepperCharges: 2,
      pepperCooldown: 0,
      pepperRecoilX: 0,
      invulnTimer: 0,
      flashTimer: 0,
      hurtSlowTimer: 0,
      hidden: false,
      hiddenTimer: 0,
      lives: 3,
      maxLives: 3,
      animTime: 0,
    };

    this.obstacles = [];
    this.platforms = [];
    this.pickups = [];
    this.pepperWaves = [];
    this.ambientLeaves = [];

    for (let i = 0; i < 16; i += 1) {
      this.ambientLeaves.push({
        x: this.rng.range(0, VIEW.width),
        y: this.rng.range(VIEW.hudHeight, VIEW.groundY - 12),
        vx: -this.rng.range(18, 46),
        vy: this.rng.range(12, 30),
        phase: this.rng.range(0, Math.PI * 2),
        color: this.rng.pick(['#e85d1a', '#ffca45', '#cf2b23', '#d9881e']),
        size: this.rng.chance(0.4) ? 3 : 2,
      });
    }

    this.farmer.reset();
    this.director.reset();
    this.particles.clear();
  }

  startRun(endless = false) {
    const freshSeed = Math.floor(Date.now() % 100000) || 17;
    this.reset(freshSeed, true, endless);
    this.audio.unlock();
    this.audio.playJump(false);
  }

  togglePause() {
    if (this.screen === GAME_SCREEN.playing) {
      this.screen = GAME_SCREEN.paused;
    } else if (this.screen === GAME_SCREEN.paused) {
      this.screen = GAME_SCREEN.playing;
    }
  }

  getPlayerHitbox() {
    const p = this.player;
    if (p.slideTimer > 0) {
      return { x: p.x + 6, y: p.y + 18, w: 22, h: 15 };
    }
    return { x: p.x + 8, y: p.y + 6, w: 18, h: 27 };
  }

  triggerPepperBlast() {
    const p = this.player;
    if (p.pepperCharges <= 0 || p.pepperCooldown > 0 || p.hidden) return;
    p.pepperCharges -= 1;
    p.pepperCooldown = 0.65;
    p.pepperRecoilX = 9; // 远程反制波后坐力推动火鸡微弹
    this.pepperWaves.push({
      x: p.x - 10,
      y: p.y + 8,
      w: 58,
      h: 24,
      life: 0.24,
      maxLife: 0.24,
    });
    this.particles.spawnSparkBurst(p.x + 6, p.y + 16, -1, 0, 12, '#ff7b3b', () => this.rng.next());
    this.particles.kickShake(1, 0, 3.2, 0.09);
    this.audio.playPepperBlast();
  }

  damagePlayer(sourceName, knockDirX = 1) {
    const p = this.player;
    if (p.invulnTimer > 0 || p.dashTimer > 0) return;

    p.lives -= 1;
    p.invulnTimer = PHYSICS.invulnDuration;
    p.flashTimer = 0.16;
    p.hurtSlowTimer = 0.9;
    p.vy = -195;
    p.hidden = false;
    this.combo = 0;
    this.comboTimer = 0;

    const isFatal = p.lives <= 0;
    this.hitstopTimer = isFatal ? 0.12 : 0.065; // 命中顿帧，击杀/被抓顿帧略长
    this.particles.spawnFeathers(p.x + 18, p.y + 16, isFatal ? 22 : 12, knockDirX, () => this.rng.next());
    this.particles.spawnSparkBurst(p.x + 18, p.y + 16, knockDirX, -0.5, isFatal ? 18 : 10, '#fff3a1', () => this.rng.next());
    this.particles.spawnLiquidSplash(p.x + 16, p.y + 20, knockDirX, 8, '#7d3a14', () => this.rng.next());
    this.particles.kickShake(knockDirX, -0.35, isFatal ? 7 : 4.8, isFatal ? 0.18 : 0.12);
    this.audio.playHit(isFatal);

    if (isFatal) {
      this.caughtReason = sourceName;
      this.screen = GAME_SCREEN.caught;
      this.bestScore = Math.max(this.bestScore, Math.floor(this.score));
    } else {
      this.particles.addPopup(p.x + 6, p.y - 10, 'OUCH!', '#ff5238', 1);
    }
  }

  awardCloseCall(x, y) {
    this.closeCalls += 1;
    this.combo = Math.min(8, this.combo + 1);
    this.comboTimer = 3.2;
    const pts = 150 + this.combo * 50;
    this.score += pts;
    this.player.dashCooldown = Math.max(0, this.player.dashCooldown - 0.55);
    this.particles.spawnSparkBurst(x, y, 0, -1, 8, '#ffca45', () => this.rng.next());
    this.particles.addPopup(this.player.x + 4, this.player.y - 16, `CLOSE CALL +${pts}!`, '#ffca45', 1);
    this.audio.playCloseCall(this.combo);
  }

  step(dt, input) {
    this.time += dt;

    // 标题页：运行活生生的秋日农场实机背景追逐动画
    if (this.screen === GAME_SCREEN.title) {
      this.scrollX += 64 * dt;
      this.player.animTime += dt * 10;
      this.farmer.animTimer += dt * 8;
      this.updateAmbientLeaves(dt, 64 * dt);
      return;
    }

    if (this.screen === GAME_SCREEN.paused) {
      return;
    }

    if (this.screen === GAME_SCREEN.caught || this.screen === GAME_SCREEN.escaped) {
      this.winCelebrationTimer += dt;
      this.particles.update(dt, 0);
      this.updateAmbientLeaves(dt, 18 * dt);
      if (this.screen === GAME_SCREEN.escaped && this.rng.chance(dt * 4.5)) {
        this.particles.spawnSparkBurst(
          this.rng.range(110, 530),
          this.rng.range(60, 180),
          0,
          -1,
          14,
          this.rng.pick(['#ffca45', '#ff5238', '#4cc968', '#fff4d6']),
          () => this.rng.next(),
        );
      }
      return;
    }

    // 命中/终结顿帧停顿（保持粒子极微推进感）
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.particles.update(dt * 0.25, 0);
      return;
    }

    const p = this.player;
    this.audio.updateBgm(dt, this.stage.id, true);

    // 关卡阶段切换与动态难度
    const nextStage = getStageForMeters(this.endlessMode ? this.distanceMeters % GOAL_DISTANCE : this.distanceMeters);
    if (nextStage.id !== this.lastStageId) {
      this.lastStageId = nextStage.id;
      this.stage = nextStage;
      this.stageBannerTimer = 2.4;
      this.particles.addPopup(VIEW.width * 0.5 - 64, 92, `STAGE ${nextStage.id + 1}: ${nextStage.shortName}!`, nextStage.accent, 1.2);
      this.audio.playCloseCall(3);
    }
    this.stage = nextStage;
    this.stageBannerTimer = Math.max(0, this.stageBannerTimer - dt);

    // 速度与里程推进
    const endlessBoost = this.endlessMode ? Math.min(0.45, Math.floor(this.distanceMeters / GOAL_DISTANCE) * 0.14) : 0;
    const baseSpeed = clamp(
      PHYSICS.baseRunSpeed * (this.stage.speedMultiplier + endlessBoost),
      PHYSICS.baseRunSpeed,
      PHYSICS.maxRunSpeed,
    );
    const runSpeed =
      (p.hidden ? baseSpeed * 0.25 : baseSpeed) +
      (p.dashTimer > 0 ? PHYSICS.dashSpeedBoost : 0) -
      (p.hurtSlowTimer > 0 ? 46 : 0);

    const scrollDelta = runSpeed * dt;
    this.scrollX += scrollDelta;
    this.distanceMeters += scrollDelta / PIXELS_PER_METER;
    this.score += scrollDelta * (0.28 + this.combo * 0.04);
    this.bestScore = Math.max(this.bestScore, Math.floor(this.score));

    // 达到 1200m 终点触发 ESCAPED! 胜利大结局
    if (!this.endlessMode && this.distanceMeters >= GOAL_DISTANCE) {
      this.distanceMeters = GOAL_DISTANCE;
      this.score += 1000 + p.lives * 300 + this.relicsCollected * 400;
      this.bestScore = Math.max(this.bestScore, Math.floor(this.score));
      this.screen = GAME_SCREEN.escaped;
      this.particles.spawnFeathers(p.x + 20, p.y + 10, 20, 1, () => this.rng.next());
      this.particles.spawnSparkBurst(p.x + 30, p.y, 1, -1, 24, '#ffca45', () => this.rng.next());
      this.audio.playVictoryFanfare();
      return;
    }

    // 计时器衰减
    p.animTime += dt * (p.dashTimer > 0 ? 18 : 11);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.flashTimer = Math.max(0, p.flashTimer - dt);
    p.hurtSlowTimer = Math.max(0, p.hurtSlowTimer - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.pepperCooldown = Math.max(0, p.pepperCooldown - dt);
    p.pepperRecoilX += (0 - p.pepperRecoilX) * Math.min(1, dt * 15);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // 处理玩家水平微调、跳跃缓冲、滑铲、羽毛冲刺与胡椒反制
    this.updatePlayer(dt, input, scrollDelta);

    // 关卡导演生成障碍/道具
    this.director.update(dt, this);

    // 农夫 AI 更新 & 投掷切肉刀
    const thrownKnife = this.farmer.update(dt, this);
    if (thrownKnife) {
      this.obstacles.push(thrownKnife);
    }

    // 更新平台、障碍、拾取物、胡椒波与碰撞判定
    this.updateEntities(dt, scrollDelta);

    // 粒子、受光、液渍、落叶与震动更新
    this.particles.update(dt, scrollDelta);
    this.updateAmbientLeaves(dt, scrollDelta);
  }

  updatePlayer(dt, input, scrollDelta) {
    const p = this.player;

    if (input.jumpPressed) {
      p.jumpBufferTimer = PHYSICS.jumpBufferTime;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    if (p.onGround) {
      p.coyoteTimer = PHYSICS.coyoteTime;
      p.jumpsLeft = 2;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    // 羽毛冲刺（带无敌帧 + 残影 + 定向加速）
    if (input.dashPressed && p.dashCooldown <= 0) {
      p.dashTimer = PHYSICS.dashDuration;
      p.dashCooldown = PHYSICS.dashCooldown;
      p.hidden = false;
      p.vy = Math.min(p.vy, 0);
      this.particles.spawnFeathers(p.x + 12, p.y + 18, 9, -1, () => this.rng.next());
      this.particles.spawnSparkBurst(p.x + 8, p.y + 18, -1, 0, 8, '#ffca45', () => this.rng.next());
      this.particles.kickShake(-1, 0, 3.0, 0.08);
      this.audio.playDash();
    }

    if (input.pepperPressed) {
      this.triggerPepperBlast();
    }

    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      if (Math.floor(this.time * 60) % 2 === 0) {
        const atlas = getSpriteAtlas();
        this.particles.addAfterimage(p.x, p.y, atlas.turkeyJump.normal, 0.45);
      }
    }

    // 水平站位控制（键盘 A/D 或 鼠标相对引导）
    const moveAxis = input.moveX;
    if (moveAxis !== 0) {
      p.vx += moveAxis * PHYSICS.playerMoveAccel * dt;
    } else {
      const drag = PHYSICS.playerMoveDrag * dt;
      if (Math.abs(p.vx) <= drag) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * drag;
    }
    p.vx = clamp(p.vx, -PHYSICS.playerMaxOffsetVx, PHYSICS.playerMaxOffsetVx);
    p.x = clamp(p.x + p.vx * dt, 118, 430);

    // 下蹲滑铲 / 钻入草垛潜行
    let insideHaystack = false;
    const pBox = this.getPlayerHitbox();
    for (let i = 0; i < this.obstacles.length; i += 1) {
      const ob = this.obstacles[i];
      if (ob.kind === 'haystack' && rectsOverlap(pBox, ob)) {
        insideHaystack = true;
        if (input.downHeld && p.onGround) {
          ob.rustle = 0.25;
        }
        break;
      }
    }

    if (input.downHeld && insideHaystack && p.onGround && p.dashTimer <= 0) {
      if (!p.hidden) {
        this.audio.playHide();
        this.particles.spawnDust(p.x + 16, VIEW.groundY - 4, 6, '#e0a943', () => this.rng.next());
        this.particles.addPopup(p.x, p.y - 12, 'HIDDEN!', '#4cc968', 1);
      }
      p.hidden = true;
      p.hiddenTimer += dt;
      p.slideTimer = 0;
    } else {
      if (p.hidden && p.hiddenTimer > 0.35) {
        this.score += 180;
        this.particles.addPopup(p.x, p.y - 14, 'SLIP AWAY +180', '#4cc968', 1);
      }
      p.hidden = false;
      p.hiddenTimer = 0;
      if (input.downPressed && p.onGround && p.slideTimer <= 0) {
        p.slideTimer = PHYSICS.slideDuration;
        this.particles.spawnDust(p.x + 10, VIEW.groundY - 2, 5, '#d6a46b', () => this.rng.next());
        this.audio.playSlide();
      }
    }
    if (p.slideTimer > 0) {
      p.slideTimer = Math.max(0, p.slideTimer - dt);
      if (!input.downHeld && p.slideTimer < PHYSICS.slideDuration - 0.2) {
        p.slideTimer = 0;
      }
    }

    // 跳跃与拍翅二段跳
    if (p.jumpBufferTimer > 0) {
      if (p.coyoteTimer > 0) {
        p.vy = PHYSICS.jumpVelocity;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.jumpsLeft = 1;
        p.slideTimer = 0;
        p.hidden = false;
        this.particles.spawnDust(p.x + 16, p.y + 32, 5, '#d6a46b', () => this.rng.next());
        this.audio.playJump(false);
      } else if (p.jumpsLeft > 0) {
        p.vy = PHYSICS.doubleJumpVelocity;
        p.jumpsLeft -= 1;
        p.jumpBufferTimer = 0;
        p.slideTimer = 0;
        this.particles.spawnFeathers(p.x + 16, p.y + 24, 5, -1, () => this.rng.next());
        this.audio.playJump(true);
      }
    }

    // 重力（按住跳跃键下落时展开翅膀轻度滑翔）
    const prevBottom = p.y + p.h;
    const isGliding = !p.onGround && p.vy > 0 && input.jumpHeld;
    const grav = p.dashTimer > 0 ? 120 : isGliding ? PHYSICS.glideGravity : PHYSICS.gravity;
    p.vy += grav * dt;
    p.y += p.vy * dt;

    // 平台（厨房橡木餐桌顶部）落地判定
    p.onGround = false;
    if (p.vy >= 0 && !input.downHeld) {
      for (let i = 0; i < this.platforms.length; i += 1) {
        const plat = this.platforms[i];
        const withinX = p.x + 24 > plat.x + 4 && p.x + 10 < plat.x + plat.w - 4;
        if (withinX && prevBottom <= plat.topY + 8 && p.y + p.h >= plat.topY) {
          p.y = plat.topY - p.h;
          p.vy = 0;
          p.onGround = true;
          break;
        }
      }
    }

    // 主地面落地判定
    if (p.y + p.h >= VIEW.groundY) {
      if (!p.onGround && p.vy > 220) {
        this.particles.spawnDust(p.x + 16, VIEW.groundY - 2, 4, '#c78a52', () => this.rng.next());
      }
      p.y = VIEW.groundY - p.h;
      p.vy = 0;
      p.onGround = true;
    }

    if (p.onGround && !p.hidden && Math.floor(this.time * 16) !== Math.floor((this.time - dt) * 16) && scrollDelta > 1) {
      if (this.rng.chance(0.45)) {
        this.particles.spawnDust(p.x + 10, VIEW.groundY - 2, 1, this.stage.grassEdge, () => this.rng.next());
      }
    }
  }

  updateEntities(dt, scrollDelta) {
    const p = this.player;
    const pBox = this.getPlayerHitbox();
    const closeBox = {
      x: pBox.x - PHYSICS.closeCallPadding,
      y: pBox.y - PHYSICS.closeCallPadding,
      w: pBox.w + PHYSICS.closeCallPadding * 2,
      h: pBox.h + PHYSICS.closeCallPadding * 2,
    };

    // 更新胡椒反制波
    for (let i = this.pepperWaves.length - 1; i >= 0; i -= 1) {
      const w = this.pepperWaves[i];
      w.life -= dt;
      w.x -= 160 * dt;
      if (rectsOverlap(w, this.farmer.getHitbox()) && this.farmer.state !== 'stunned') {
        this.farmer.stun(2.1, this.particles, () => this.rng.next());
        this.score += 220;
      }
      for (let j = 0; j < this.obstacles.length; j += 1) {
        const ob = this.obstacles[j];
        if (ob.kind === 'knife' && !ob.parried && rectsOverlap(w, ob)) {
          ob.parried = true;
          ob.vx = 320;
          ob.vy = -180;
          this.parries += 1;
          this.score += 300;
          this.hitstopTimer = 0.045;
          this.particles.spawnSparkBurst(ob.x + 14, ob.y + 7, 1, -1, 14, '#ffffff', () => this.rng.next());
          this.particles.addPopup(ob.x, ob.y - 12, 'KNIFE PARRY +300!', '#69c2e8', 1);
          this.audio.playKnifeClang();
        }
      }
      if (w.life <= 0) this.pepperWaves.splice(i, 1);
    }

    // 更新平台（餐桌）
    for (let i = this.platforms.length - 1; i >= 0; i -= 1) {
      const plat = this.platforms[i];
      plat.x -= scrollDelta;
      if (plat.x + plat.w < -40) this.platforms.splice(i, 1);
    }

    // 更新障碍与危险判定
    for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
      const ob = this.obstacles[i];

      if (ob.kind === 'haystack') {
        ob.x -= scrollDelta;
        ob.rustle = Math.max(0, ob.rustle - dt);
        if (ob.x + ob.w < -60) this.obstacles.splice(i, 1);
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
          this.audio.playOvenRoar();
          this.particles.kickShake(-1, 0, 2.5, 0.08);
          this.particles.addLight(ob.x - 24, ob.y + 24, 96, '#ff8a24', 0.95, 0.45);
        } else if (ob.phase === 'blast' && ob.cycle <= 0) {
          ob.phase = 'idle';
          ob.cycle = 0.95;
        }

        if (ob.phase === 'blast') {
          ob.flameLength = Math.min(76, ob.flameLength + 340 * dt);
          if (this.rng.chance(0.55)) {
            this.particles.spawnEmber(ob.x - 4, ob.y + 26 + this.rng.range(-8, 8), -145 - this.rng.range(0, 70), this.rng.range(-30, 10), () => this.rng.next());
          }
          const flameBox = { x: ob.x - ob.flameLength, y: ob.y + 18, w: ob.flameLength + 6, h: 22 };
          if (rectsOverlap(pBox, flameBox)) {
            this.damagePlayer('Roasted by the Oven!', -1);
          } else if (!ob.closeCalled && rectsOverlap(closeBox, flameBox)) {
            ob.closeCalled = true;
            this.awardCloseCall(p.x + 18, p.y + 18);
          }
        } else {
          ob.flameLength = Math.max(0, ob.flameLength - 280 * dt);
        }

        const ovenSolid = { x: ob.x + 6, y: ob.y + 8, w: ob.w - 12, h: ob.h - 8 };
        if (rectsOverlap(pBox, ovenSolid)) {
          this.damagePlayer('Slammed into the Roasting Oven!', -1);
        }
        if (ob.x + ob.w < -90) this.obstacles.splice(i, 1);
        continue;
      }

      if (ob.kind === 'knife') {
        ob.x += (ob.fromFarmer ? ob.vx : ob.vx - scrollDelta / Math.max(dt, 0.001)) * dt;
        ob.y += ob.vy * dt;
        ob.spin += dt * (ob.fromFarmer ? 16 : -18);
        if (!ob.parried) {
          const kBox = { x: ob.x + 4, y: ob.y + 3, w: ob.w - 8, h: ob.h - 6 };
          if (rectsOverlap(pBox, kBox)) {
            this.damagePlayer('Sliced by a Carving Knife!', ob.fromFarmer ? 1 : -1);
            this.obstacles.splice(i, 1);
            continue;
          }
          if (!ob.closeCalled && rectsOverlap(closeBox, kBox)) {
            ob.closeCalled = true;
            this.awardCloseCall(ob.x + 14, ob.y + 8);
          }
        }
        if (ob.x < -80 || ob.x > VIEW.width + 120 || ob.y < -80) {
          this.obstacles.splice(i, 1);
        }
        continue;
      }

      if (ob.kind === 'cleaver') {
        ob.x -= scrollDelta * 0.42;
        if (ob.state === 'telegraph') {
          ob.timer -= dt;
          if (ob.timer <= 0) {
            ob.state = 'falling';
            ob.vy = 540;
            this.audio.playKnifeThrow();
          }
        } else if (ob.state === 'falling') {
          ob.y += ob.vy * dt;
          if (ob.y + ob.h >= VIEW.groundY) {
            ob.y = VIEW.groundY - ob.h;
            ob.state = 'stuck';
            ob.timer = 1.05;
            this.particles.spawnSparkBurst(ob.x + 10, VIEW.groundY - 2, 0, -1, 14, '#fff3a1', () => this.rng.next());
            this.particles.kickShake(0, 1, 4.2, 0.1);
            this.audio.playKnifeClang();
          }
        } else {
          ob.timer -= dt;
          if (ob.timer <= 0) {
            this.obstacles.splice(i, 1);
            continue;
          }
        }

        if (ob.state !== 'telegraph') {
          const cBox = { x: ob.x + 3, y: ob.y + 6, w: ob.w - 6, h: ob.h - 6 };
          if (rectsOverlap(pBox, cBox)) {
            this.damagePlayer('Chopped by Kitchen Cleaver!', -1);
          } else if (!ob.closeCalled && rectsOverlap(closeBox, cBox)) {
            ob.closeCalled = true;
            this.awardCloseCall(ob.x + 10, ob.y + 24);
          }
        }
        continue;
      }

      if (ob.kind === 'pumpkin') {
        ob.x += (ob.vx - scrollDelta / Math.max(dt, 0.001)) * dt;
        ob.rot -= dt * 7;
        const pkBox = { x: ob.x + 3, y: ob.y + 3, w: ob.w - 6, h: ob.h - 4 };
        if (rectsOverlap(pBox, pkBox)) {
          this.damagePlayer('Tripped on a Rolling Pumpkin!', -1);
          this.obstacles.splice(i, 1);
          continue;
        }
        if (!ob.closeCalled && rectsOverlap(closeBox, pkBox)) {
          ob.closeCalled = true;
          this.awardCloseCall(ob.x + 12, ob.y + 12);
        }
        if (ob.x + ob.w < -40) this.obstacles.splice(i, 1);
      }
    }

    // 农夫贴身擒获判定
    if (this.farmer.state !== 'stunned' && !p.hidden && rectsOverlap(pBox, this.farmer.getHitbox())) {
      this.damagePlayer('Caught by Farmer Ezekiel!', 1);
    }

    // 拾取物更新（玉米 / 红辣椒 / 金色玉米徽章）
    for (let i = this.pickups.length - 1; i >= 0; i -= 1) {
      const item = this.pickups[i];
      item.x -= scrollDelta;
      item.bobPhase += dt * 5;
      const drawY = item.y + Math.sin(item.bobPhase) * 4;
      const box = { x: item.x, y: drawY, w: item.w, h: item.h };
      if (rectsOverlap(pBox, box)) {
        if (item.kind === 'corn') {
          this.cornCount += 1;
          this.score += 100;
          p.dashCooldown = Math.max(0, p.dashCooldown - 0.35);
          this.particles.spawnSparkBurst(item.x + 12, drawY + 12, 0, -1, 7, '#ffca45', () => this.rng.next());
          this.particles.addPopup(item.x, drawY - 8, '+100', '#ffca45', 1);
          this.audio.playCornPickup(this.combo + 1);
        } else if (item.kind === 'pepper') {
          p.pepperCharges = Math.min(3, p.pepperCharges + 1);
          this.score += 150;
          this.particles.spawnSparkBurst(item.x + 12, drawY + 12, 0, -1, 9, '#ff5238', () => this.rng.next());
          this.particles.addPopup(item.x, drawY - 8, 'PEPPER +1!', '#ff5238', 1);
          this.audio.playCornPickup(4);
        } else if (item.kind === 'relic') {
          this.relicsCollected += 1;
          this.score += 500;
          if (p.lives < p.maxLives) p.lives += 1;
          this.particles.spawnSparkBurst(item.x + 12, drawY + 12, 0, -1, 16, '#fff3a1', () => this.rng.next());
          this.particles.addPopup(item.x - 16, drawY - 12, 'GOLDEN RELIC +500!', '#fff3a1', 1.1);
          this.audio.playVictoryFanfare();
        }
        this.pickups.splice(i, 1);
        continue;
      }
      if (item.x + item.w < -40) this.pickups.splice(i, 1);
    }
  }

  updateAmbientLeaves(dt, scrollDelta) {
    for (let i = 0; i < this.ambientLeaves.length; i += 1) {
      const leaf = this.ambientLeaves[i];
      leaf.phase += dt * 3.5;
      leaf.x += leaf.vx * dt - scrollDelta * 0.25;
      leaf.y += (leaf.vy + Math.sin(leaf.phase) * 14) * dt;
      if (leaf.x < -10 || leaf.y > VIEW.groundY) {
        leaf.x = VIEW.width + this.rng.range(0, 60);
        leaf.y = this.rng.range(VIEW.hudHeight, VIEW.groundY - 40);
      }
    }
  }

  getGrade() {
    if (this.screen === GAME_SCREEN.escaped && this.relicsCollected >= 2) return 'S';
    if (this.screen === GAME_SCREEN.escaped || this.score >= 3800) return 'A';
    if (this.score >= 2000) return 'B';
    return 'C';
  }
}
