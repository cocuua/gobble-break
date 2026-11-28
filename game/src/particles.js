/**
 * 2D 像素爽感粒子系统、动态受光光源、地面泼溅残留与定向屏幕震动。
 * 严格遵循像素对齐原则，确保火花受光提亮、液体落点留渍与短促定向震动。
 */
import { VIEW } from './constants.js';

const MAX_GROUND_STAINS = 26;
const MAX_PARTICLES = 180;

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.lights = [];
    this.stains = [];
    this.popups = [];
    this.afterimages = [];
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.shakeTimer = 0;
    this.shakeDuration = 0.08;
  }

  clear() {
    this.particles.length = 0;
    this.lights.length = 0;
    this.stains.length = 0;
    this.popups.length = 0;
    this.afterimages.length = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeTimer = 0;
  }

  /** 定向屏幕微震动：沿受力反方向瞬间偏移再迅速回正 */
  kickShake(dirX, dirY, magnitude = 4, duration = 0.11) {
    const len = Math.hypot(dirX, dirY) || 1;
    this.shakeDirX = (dirX / len) * magnitude;
    this.shakeDirY = (dirY / len) * magnitude;
    this.shakeDuration = duration;
    this.shakeTimer = duration;
  }

  addLight(x, y, radius, color, intensity = 0.75, life = 0.18) {
    this.lights.push({ x, y, radius, color, intensity, life, maxLife: life });
  }

  addPopup(x, y, text, color = '#ffca45', scale = 1) {
    this.popups.push({ x, y, text, color, scale, vy: -34, life: 0.95, maxLife: 0.95 });
  }

  addAfterimage(x, y, sprite, alpha = 0.55) {
    this.afterimages.push({ x, y, sprite, alpha, life: 0.16, maxLife: 0.16 });
  }

  /** 打击火花与受光粒子：先高亮爆发，随后光晕扩散并提亮周围墙面和角色 */
  spawnSparkBurst(x, y, dirX = 0, dirY = -1, count = 12, color = '#fff3a1', rng = Math.random) {
    this.addLight(x, y, 56, '#ffae42', 0.85, 0.16);
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const angle = Math.atan2(dirY, dirX) + (rng() - 0.5) * 1.9;
      const speed = 75 + rng() * 165;
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: rng() < 0.35 ? 3 : 2,
        color: i % 3 === 0 ? '#ffffff' : color,
        glowColor: '#ff7b24',
        gravity: 260,
        life: 0.22 + rng() * 0.22,
        maxLife: 0.44,
      });
    }
  }

  /** 液体泼溅粒子（肉汁/辣椒酱）：受重力抛洒，落地后在落点生成持久像素渍 */
  spawnLiquidSplash(x, y, dirX = 1, count = 10, color = '#7d3a14', rng = Math.random) {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const speed = 55 + rng() * 120;
      const spread = (rng() - 0.5) * 1.4;
      this.particles.push({
        kind: 'liquid',
        x,
        y,
        vx: dirX * speed * (0.4 + rng() * 0.8) + Math.cos(spread) * 28,
        vy: -70 - rng() * 120,
        size: rng() < 0.4 ? 3 : 2,
        color,
        gravity: 540,
        life: 0.9,
        maxLife: 0.9,
      });
    }
  }

  /** 火鸡彩色羽毛爆散粒子 */
  spawnFeathers(x, y, count = 8, dirX = -1, rng = Math.random) {
    const colors = ['#cf2b23', '#e85d1a', '#ffca45', '#a65c29', '#fff4d6'];
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      this.particles.push({
        kind: 'feather',
        x: x + (rng() - 0.5) * 10,
        y: y + (rng() - 0.5) * 10,
        vx: dirX * (28 + rng() * 88) + (rng() - 0.5) * 52,
        vy: -55 - rng() * 95,
        size: 3,
        color: colors[Math.floor(rng() * colors.length)],
        gravity: 95,
        swayPhase: rng() * Math.PI * 2,
        life: 0.65 + rng() * 0.55,
        maxLife: 1.2,
      });
    }
  }

  /** 尘土/落叶/烟雾像素粒子 */
  spawnDust(x, y, count = 4, color = '#d6a46b', rng = Math.random) {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      this.particles.push({
        kind: 'dust',
        x: x + (rng() - 0.5) * 8,
        y,
        vx: -40 - rng() * 65,
        vy: -14 - rng() * 32,
        size: rng() < 0.5 ? 3 : 2,
        color,
        gravity: 40,
        life: 0.25 + rng() * 0.22,
        maxLife: 0.47,
      });
    }
  }

  spawnEmber(x, y, vx, vy, rng = Math.random) {
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push({
      kind: 'spark',
      x,
      y,
      vx,
      vy,
      size: rng() < 0.4 ? 3 : 2,
      color: rng() < 0.45 ? '#fff3a1' : '#ff7324',
      glowColor: '#cf3419',
      gravity: -35,
      life: 0.32 + rng() * 0.26,
      maxLife: 0.58,
    });
  }

  addGroundStain(x, color) {
    this.stains.push({
      x,
      y: VIEW.groundY + 1,
      w: 6 + Math.floor(Math.abs(Math.sin(x)) * 8),
      h: 3,
      color,
      alpha: 0.85,
      age: 0,
    });
    if (this.stains.length > MAX_GROUND_STAINS) {
      this.stains[0].fading = true;
    }
  }

  update(dt, worldScrollPx) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const t = this.shakeTimer / this.shakeDuration;
      // 前半段瞬间推出，后半段微回弹归零
      const wave = t > 0.45 ? t : -t * 0.35;
      this.shakeX = Math.round(this.shakeDirX * wave);
      this.shakeY = Math.round(this.shakeDirY * wave);
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      if (p.kind === 'feather') {
        p.swayPhase += dt * 7;
        p.x += (p.vx + Math.sin(p.swayPhase) * 26) * dt - worldScrollPx * 0.45;
        p.vy = Math.min(p.vy, 42);
      } else {
        p.x += p.vx * dt - worldScrollPx * (p.kind === 'dust' ? 0.85 : 0.4);
      }
      p.y += p.vy * dt;

      if (p.kind === 'liquid' && p.y >= VIEW.groundY) {
        this.addGroundStain(p.x, p.color);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.stains.length - 1; i >= 0; i -= 1) {
      const s = this.stains[i];
      s.x -= worldScrollPx;
      s.age += dt;
      if (s.fading || s.age > 9) {
        s.alpha -= dt * 0.45;
      }
      if (s.alpha <= 0.02 || s.x + s.w < -20) {
        this.stains.splice(i, 1);
      }
    }

    for (let i = this.lights.length - 1; i >= 0; i -= 1) {
      const l = this.lights[i];
      l.life -= dt;
      l.x -= worldScrollPx * 0.35;
      if (l.life <= 0) this.lights.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i -= 1) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i -= 1) {
      const a = this.afterimages[i];
      a.life -= dt;
      a.x -= worldScrollPx * 0.6;
      if (a.life <= 0) this.afterimages.splice(i, 1);
    }
  }
}
