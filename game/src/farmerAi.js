/**
 * 农夫 Ezekiel 智能追捕状态机。
 * 状态：PATROL（巡逻）→ SEARCH（提灯搜寻藏匿火鸡）→ CHASE（全力追击并投掷切肉刀）→ LUNGE（逼近包抄扑抓）→ STUNNED（中胡椒波眩晕）。
 */
import { VIEW } from './constants.js';
import { clamp } from './rng.js';

export const FARMER_STATE = Object.freeze({
  patrol: 'patrol',
  search: 'search',
  chase: 'chase',
  lunge: 'lunge',
  stunned: 'stunned',
});

export class FarmerAi {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 30;
    this.y = VIEW.groundY - 60;
    this.w = 52;
    this.h = 64;
    this.state = FARMER_STATE.chase;
    this.alertLevel = 0.72; // 0..1
    this.animTimer = 0;
    this.throwTimer = 1.65;
    this.throwWindup = 0;
    this.recoilX = 0;
    this.stunTimer = 0;
    this.flashTimer = 0;
    this.searchTimer = 0;
    this.lungeTimer = 0;
    this.spottedFlash = 0;
    this.lastStepFrame = 0;
  }

  stun(duration = 2.0, particles, rng) {
    this.state = FARMER_STATE.stunned;
    this.stunTimer = duration;
    this.flashTimer = 0.14;
    this.recoilX = -16;
    this.throwWindup = 0;
    this.alertLevel = Math.max(0.25, this.alertLevel - 0.35);
    particles.spawnSparkBurst(this.x + 28, this.y + 18, -1, -0.5, 10, '#ff8a3d', rng);
    particles.addPopup(this.x + 18, this.y - 10, 'PEPPER STUN!', '#ff7b3b', 1);
  }

  /**
   * 更新农夫 AI 行为，并在投掷切肉刀瞬间返回需要生成的飞刀参数。
   */
  update(dt, world) {
    const { player, stage, particles, audio, rng } = world;
    const animFps =
      this.state === FARMER_STATE.lunge
        ? 14.5
        : this.state === FARMER_STATE.stunned
          ? 2.2
          : this.state === FARMER_STATE.search
            ? 5.0
            : this.state === FARMER_STATE.patrol
              ? 7.5
              : 10.2 + this.alertLevel * 2.4;
    this.animTimer += dt * animFps;
    const stepFrame = Math.floor(this.animTimer) % 4;
    if (stepFrame !== this.lastStepFrame) {
      this.lastStepFrame = stepFrame;
      if ((stepFrame === 0 || stepFrame === 2) && (this.state === FARMER_STATE.chase || this.state === FARMER_STATE.lunge)) {
        particles.spawnDust(this.x + 22, VIEW.groundY - 2, 2, stage.id === 2 ? '#b8946e' : '#d6a46b', () => rng.next());
      }
    }
    this.flashTimer = Math.max(0, this.flashTimer - dt);
    this.spottedFlash = Math.max(0, this.spottedFlash - dt);
    this.recoilX += (0 - this.recoilX) * Math.min(1, dt * 14);

    if (this.state === FARMER_STATE.stunned) {
      this.stunTimer -= dt;
      this.x = clamp(this.x - 42 * dt, 10, 260);
      if (this.stunTimer <= 0) {
        this.state = FARMER_STATE.chase;
      }
      return null;
    }

    const gapToTurkey = player.x - (this.x + 26);

    // 潜行藏匿逻辑：火鸡钻入草垛且距离足够时，农夫失去视线进入 SEARCH 提灯搜寻
    if (player.hidden) {
      if (this.state !== FARMER_STATE.search && gapToTurkey > 42) {
        this.state = FARMER_STATE.search;
        this.searchTimer = 1.6;
        this.throwWindup = 0;
      }
      if (this.state === FARMER_STATE.search) {
        this.alertLevel = clamp(this.alertLevel - dt * 0.42, 0.18, 1);
        this.searchTimer -= dt;
        // 搜寻时放缓脚步并略微后撤，让玩家有机会拉开距离
        this.x = clamp(this.x - 24 * dt, 18, player.x - 52);
        return null;
      }
    } else if (this.state === FARMER_STATE.search) {
      // 从草垛现身瞬间被农夫重新发现
      this.state = FARMER_STATE.chase;
      this.spottedFlash = 0.55;
      this.alertLevel = clamp(this.alertLevel + 0.35, 0, 1);
      audio.playFarmerAlert();
      particles.addPopup(this.x + 22, this.y - 12, 'SPOTTED!', '#ff5238', 1);
    }

    // 根据火鸡速度、受击减速和关卡压迫感动态调节农夫逼近位置
    const desiredGap =
      player.dashTimer > 0
        ? 148
        : player.hurtSlowTimer > 0
          ? 52
          : stage.id === 2
            ? 92
            : stage.id === 1
              ? 106
              : 118;

    const targetX = clamp(player.x - desiredGap, 18, Math.min(player.x - 18, 220));
    const chaseSpeed = (stage.id === 2 ? 78 : stage.id === 1 ? 66 : 56) + this.alertLevel * 22;

    if (this.x < targetX - 2) {
      this.x += Math.min(targetX - this.x, chaseSpeed * dt);
    } else if (this.x > targetX + 2) {
      this.x -= Math.min(this.x - targetX, 74 * dt);
    }

    this.alertLevel = clamp(this.alertLevel + dt * (gapToTurkey < 110 ? 0.14 : -0.05), 0.35, 1);

    // 贴近时进入 LUNGE 包抄扑抓
    if (gapToTurkey < 66 && this.lungeTimer <= 0 && !player.hidden) {
      this.state = FARMER_STATE.lunge;
      this.lungeTimer = 0.55;
      this.spottedFlash = 0.4;
      audio.playFarmerAlert();
    } else if (this.lungeTimer > 0) {
      this.lungeTimer -= dt;
      this.x = clamp(this.x + 36 * dt, 18, player.x - 14);
      if (this.lungeTimer <= 0) {
        this.state = FARMER_STATE.chase;
      }
    } else {
      this.state = this.alertLevel < 0.45 ? FARMER_STATE.patrol : FARMER_STATE.chase;
    }

    // 远程投掷切肉刀（带蓄力前摇 + 投掷后坐力回弹）
    if (this.throwWindup > 0) {
      this.throwWindup -= dt;
      if (this.throwWindup <= 0) {
        this.recoilX = -10; // 投掷武器反方向后坐力
        particles.spawnSparkBurst(this.x + 42, this.y + 20, 1, -0.2, 6, '#eef5fa', () => rng.next());
        particles.kickShake(-1, 0, 2.2, 0.07);
        audio.playKnifeThrow();
        const highThrow = rng.next() < 0.45;
        return {
          kind: 'knife',
          fromFarmer: true,
          x: this.x + 48,
          y: highThrow ? VIEW.groundY - 56 : VIEW.groundY - 26,
          w: 44,
          h: 20,
          vx: 255 + stage.id * 30,
          vy: highThrow ? -10 : 0,
          spin: 0,
          closeCalled: false,
          parried: false,
        };
      }
      return null;
    }

    this.throwTimer -= dt;
    if (this.throwTimer <= 0 && !player.hidden && gapToTurkey > 68) {
      this.throwTimer = stage.knifeInterval * (0.9 + rng.next() * 0.45);
      this.throwWindup = 0.34;
    }
    return null;
  }

  getHitbox() {
    return {
      x: this.x + 12 + this.recoilX,
      y: this.y + 10,
      w: 28,
      h: 50,
    };
  }
}
