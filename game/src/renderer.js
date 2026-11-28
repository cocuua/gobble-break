/**
 * 16-bit 横版像素渲染器（v2 精修版）。
 * 绘制秋日斜射阳光束、高细节三阶段视差场景、弹性形变高精精灵、
 * 铸铁弹跳平底锅、动态圆形像素受光粒子，并委托 uiScreens 绘制紧凑界面。
 */
import { GAME_SCREEN, VIEW } from './constants.js';
import { FARMER_STATE } from './farmerAi.js';
import { getSpriteAtlas } from './pixelSprites.js';
import { clamp } from './rng.js';
import { drawEndOverlay, drawHud, drawPanel, drawPauseOverlay, drawText, drawTitleUi } from './uiScreens.js';

export class PixelRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.atlas = getSpriteAtlas();
  }

  drawPixelGlow(ctx, cx, cy, radius, color, alpha = 0.22) {
    const steps = [1.0, 0.72, 0.45];
    const alphas = [alpha * 0.35, alpha * 0.6, alpha];
    ctx.fillStyle = color;
    for (let s = 0; s < steps.length; s += 1) {
      const r = Math.max(4, Math.round(radius * steps[s]));
      ctx.globalAlpha = alphas[s];
      for (let dy = -r; dy < r; dy += 2) {
        const halfW = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) / 2) * 2;
        if (halfW > 0) {
          ctx.fillRect(Math.round(cx - halfW), Math.round(cy + dy), halfW * 2, 2);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  drawPixelFlameJet(ctx, startX, centerY, length, time) {
    const len = Math.round(length);
    if (len < 6) return;
    this.drawPixelGlow(ctx, startX - len * 0.45, centerY, Math.max(28, len * 0.75), '#ff8a24', 0.25);

    for (let dx = 0; dx < len; dx += 4) {
      const progress = dx / len;
      const flutter = Math.sin(time * 26 + dx * 0.28) * 3;
      const outerH = Math.max(4, Math.round((1 - progress * 0.76) * 26 + flutter));
      const midH = Math.max(2, Math.round((1 - progress * 0.84) * 18 + flutter * 0.7));
      const coreH = Math.max(0, Math.round((1 - progress * 1.12) * 11));
      const drawX = Math.round(startX - dx - 4);

      ctx.fillStyle = '#cf3419';
      ctx.fillRect(drawX, Math.round(centerY - outerH * 0.5), 4, outerH);
      ctx.fillStyle = '#ff8a24';
      ctx.fillRect(drawX, Math.round(centerY - midH * 0.5), 4, midH);
      if (coreH > 1) {
        ctx.fillStyle = '#fff3a1';
        ctx.fillRect(drawX, Math.round(centerY - coreH * 0.5), 4, coreH);
      }
    }
    for (let s = 0; s < 4; s += 1) {
      const sx = Math.round(startX - len - 6 - ((time * 95 + s * 16) % 20));
      const sy = Math.round(centerY + Math.sin(time * 20 + s * 2.1) * 10);
      ctx.fillStyle = s === 0 ? '#fff3a1' : '#ff8a24';
      ctx.fillRect(sx, sy, 3, 2);
    }
  }

  drawOvenSmoke(ctx, x, y, time) {
    for (let i = 0; i < 3; i += 1) {
      const phase = (time * 0.9 + i * 0.33) % 1;
      const sx = Math.round(x - phase * 18 + Math.sin(time * 4 + i) * 3);
      const sy = Math.round(y - 6 - phase * 26);
      const size = Math.round(4 + phase * 6);
      ctx.globalAlpha = (1 - phase) * 0.45;
      ctx.fillStyle = '#d6c8b8';
      ctx.fillRect(sx, sy, size, size);
      ctx.fillStyle = '#fff4d6';
      ctx.fillRect(sx + 1, sy + 1, Math.max(2, size - 3), Math.max(2, size - 3));
    }
    ctx.globalAlpha = 1;
  }

  render(world, input) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(VIEW.scale, VIEW.scale);
    ctx.imageSmoothingEnabled = false;

    const sx = world.particles.shakeX;
    const sy = world.particles.shakeY;

    ctx.save();
    ctx.translate(sx, sy);

    this.drawStageBackground(ctx, world);
    this.drawGround(ctx, world);

    if (world.screen !== GAME_SCREEN.title) {
      this.drawPlatforms(ctx, world);
      this.drawObstacles(ctx, world);
      this.drawPickups(ctx, world);
      this.drawAfterimages(ctx, world);
      this.drawFarmer(ctx, world);
      this.drawTurkey(ctx, world);
      this.drawPepperWaves(ctx, world);
      this.drawParticlesAndLighting(ctx, world);
    } else {
      this.drawTitleScene(ctx, world);
      this.drawParticlesAndLighting(ctx, world);
    }

    ctx.restore();

    const buttons = [];
    if (world.screen === GAME_SCREEN.title) {
      drawTitleUi(ctx, this.atlas, world, input, buttons);
    } else {
      drawHud(ctx, this.atlas, world, input, buttons);
      if (world.screen === GAME_SCREEN.paused) {
        drawPauseOverlay(ctx, input, buttons);
      } else if (world.screen === GAME_SCREEN.caught || world.screen === GAME_SCREEN.escaped) {
        drawEndOverlay(ctx, this.atlas, world, input, buttons);
      }
    }

    ctx.restore();
    return buttons;
  }

  drawDitherBand(ctx, y, colorTop, colorBottom) {
    ctx.fillStyle = colorTop;
    ctx.fillRect(0, y, VIEW.width, 4);
    ctx.fillStyle = colorBottom;
    for (let x = 0; x < VIEW.width; x += 4) {
      ctx.fillRect(x, y + 2, 2, 2);
      ctx.fillRect(x + 2, y, 2, 2);
    }
  }

  drawPixelCircle(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    for (let dy = -r; dy < r; dy += 2) {
      const w = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) / 2) * 2;
      if (w > 0) ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 2);
    }
  }

  drawStageBackground(ctx, world) {
    const stage = world.stage;
    const scroll = world.scrollX;

    if (stage.id === 0) {
      ctx.fillStyle = '#2b1636';
      ctx.fillRect(0, 0, VIEW.width, 54);
      this.drawDitherBand(ctx, 54, '#2b1636', '#692a35');
      ctx.fillStyle = '#692a35';
      ctx.fillRect(0, 58, VIEW.width, 44);
      this.drawDitherBand(ctx, 102, '#692a35', '#b54926');
      ctx.fillStyle = '#b54926';
      ctx.fillRect(0, 106, VIEW.width, 46);
      this.drawDitherBand(ctx, 152, '#b54926', '#eb8f34');
      ctx.fillStyle = '#eb8f34';
      ctx.fillRect(0, 156, VIEW.width, 48);
      this.drawDitherBand(ctx, 204, '#eb8f34', '#ffd573');
      ctx.fillStyle = '#ffd573';
      ctx.fillRect(0, 208, VIEW.width, 96);
      this.drawFarmyardParallax(ctx, scroll, world.time);
    } else if (stage.id === 1) {
      this.drawBarnParallax(ctx, scroll, world.time);
    } else {
      this.drawKitchenParallax(ctx, scroll, world.time);
    }
  }

  drawFarmyardParallax(ctx, scroll, time) {
    // 像素夕阳 + 斜射秋日金色光束（God rays）
    this.drawPixelGlow(ctx, 514, 118, 60, '#ffd573', 0.24);
    this.drawPixelCircle(ctx, 514, 118, 28, '#ffe696');
    this.drawPixelCircle(ctx, 514, 118, 20, '#fff7d4');

    ctx.save();
    ctx.fillStyle = 'rgba(255, 224, 130, 0.08)';
    for (let ray = 0; ray < 3; ray += 1) {
      ctx.beginPath();
      ctx.moveTo(514, 118);
      ctx.lineTo(140 + ray * 130, VIEW.groundY);
      ctx.lineTo(205 + ray * 130, VIEW.groundY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 155 - scroll * 0.08) % (VIEW.width + 120) + (VIEW.width + 120)) % (VIEW.width + 120) - 60;
      const cy = 58 + (i % 3) * 24;
      const rx = Math.round(cx);
      ctx.fillStyle = 'rgba(255, 224, 155, 0.55)';
      ctx.fillRect(rx, cy, 52, 6);
      ctx.fillRect(rx + 8, cy - 4, 34, 4);
      ctx.fillStyle = 'rgba(181, 73, 38, 0.35)';
      ctx.fillRect(rx + 4, cy + 6, 44, 2);
    }

    ctx.fillStyle = '#4c202a';
    for (let x = 0; x < VIEW.width; x += 6) {
      const h = 48 + Math.floor(Math.sin((x + scroll * 0.12) * 0.014) * 22 + Math.cos((x + scroll * 0.12) * 0.03) * 9);
      ctx.fillRect(x, VIEW.groundY - h - 32, 6, h + 32);
    }
    ctx.fillStyle = '#6e2d24';
    for (let x = 0; x < VIEW.width; x += 6) {
      const h = 28 + Math.floor(Math.sin((x + scroll * 0.22) * 0.02 + 1.4) * 14);
      ctx.fillRect(x, VIEW.groundY - h - 14, 6, h + 14);
    }

    const span = 290;
    const offset = ((scroll * 0.34) % span + span) % span;
    for (let x = -offset - span; x < VIEW.width + span; x += span) {
      const bx = Math.round(x);

      // 红谷仓
      ctx.fillStyle = '#7d201a';
      ctx.fillRect(bx + 24, VIEW.groundY - 90, 82, 60);
      ctx.fillStyle = '#992b21';
      for (let plank = 28; plank < 102; plank += 8) {
        ctx.fillRect(bx + plank, VIEW.groundY - 88, 2, 58);
      }
      ctx.fillStyle = '#3d1210';
      ctx.fillRect(bx + 18, VIEW.groundY - 98, 94, 8);
      ctx.fillRect(bx + 26, VIEW.groundY - 106, 78, 8);
      ctx.fillRect(bx + 36, VIEW.groundY - 114, 58, 8);
      ctx.fillRect(bx + 48, VIEW.groundY - 120, 34, 6);
      ctx.fillStyle = '#f2ddb0';
      ctx.fillRect(bx + 18, VIEW.groundY - 91, 94, 2);
      ctx.fillStyle = '#fff0cc';
      ctx.fillRect(bx + 50, VIEW.groundY - 64, 30, 34);
      ctx.fillStyle = '#6b1c17';
      ctx.fillRect(bx + 53, VIEW.groundY - 61, 24, 28);
      ctx.fillStyle = '#fff0cc';
      ctx.fillRect(bx + 64, VIEW.groundY - 61, 2, 28);
      ctx.fillRect(bx + 53, VIEW.groundY - 48, 24, 2);
      ctx.fillStyle = '#2b130a';
      ctx.fillRect(bx + 57, VIEW.groundY - 84, 16, 14);
      ctx.fillStyle = '#ffca45';
      ctx.fillRect(bx + 59, VIEW.groundY - 82, 12, 10);

      // 木风车
      const wx = bx + 166;
      const wy = VIEW.groundY - 104;
      ctx.fillStyle = '#472211';
      ctx.fillRect(wx - 10, VIEW.groundY - 64, 20, 36);
      ctx.fillRect(wx - 7, VIEW.groundY - 96, 14, 34);
      ctx.fillStyle = '#733b1d';
      ctx.fillRect(wx - 5, VIEW.groundY - 94, 10, 64);
      ctx.fillStyle = '#2e160d';
      ctx.fillRect(wx - 9, wy - 4, 18, 8);
      const baseAngle = time * 0.9;
      for (let b = 0; b < 4; b += 1) {
        const a = baseAngle + (b * Math.PI) / 2;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        for (let r = 4; r <= 28; r += 2) {
          const px = Math.round(wx + cos * r);
          const py = Math.round(wy + sin * r);
          ctx.fillStyle = '#381a0c';
          ctx.fillRect(px - 1, py - 1, 2, 2);
          if (r >= 10) {
            const nx = Math.round(px - sin * 4);
            const ny = Math.round(py + cos * 4);
            ctx.fillStyle = r % 4 === 0 ? '#f2ddb0' : '#d9b577';
            ctx.fillRect(nx - 1, ny - 1, 3, 3);
          }
        }
      }
      ctx.fillStyle = '#ffca45';
      ctx.fillRect(wx - 2, wy - 2, 4, 4);

      // 红枫秋树
      const tx = bx + 236;
      ctx.fillStyle = '#3d1c10';
      ctx.fillRect(tx - 5, VIEW.groundY - 66, 10, 38);
      ctx.fillStyle = '#5c2e19';
      ctx.fillRect(tx - 3, VIEW.groundY - 64, 4, 34);
      this.drawPixelCircle(ctx, tx - 12, VIEW.groundY - 76, 18, '#9e2618');
      this.drawPixelCircle(ctx, tx + 12, VIEW.groundY - 74, 18, '#b8321a');
      this.drawPixelCircle(ctx, tx, VIEW.groundY - 90, 20, '#d94d1a');
      this.drawPixelCircle(ctx, tx - 4, VIEW.groundY - 96, 12, '#ff8a24');
      this.drawPixelCircle(ctx, tx + 4, VIEW.groundY - 98, 7, '#ffca45');
    }

    const fSpan = 48;
    const fOff = ((scroll * 0.72) % fSpan + fSpan) % fSpan;
    ctx.fillStyle = '#4f2713';
    ctx.fillRect(0, VIEW.groundY - 24, VIEW.width, 4);
    ctx.fillRect(0, VIEW.groundY - 12, VIEW.width, 4);
    for (let x = -fOff; x < VIEW.width + fSpan; x += fSpan) {
      const fx = Math.round(x);
      ctx.fillStyle = '#6e381b';
      ctx.fillRect(fx, VIEW.groundY - 30, 6, 30);
      ctx.fillStyle = '#a35d32';
      ctx.fillRect(fx + 1, VIEW.groundY - 30, 2, 28);
      ctx.fillStyle = '#d9881e';
      ctx.fillRect(fx + 16, VIEW.groundY - 7, 2, 7);
      ctx.fillRect(fx + 20, VIEW.groundY - 10, 2, 10);
      ctx.fillRect(fx + 24, VIEW.groundY - 6, 2, 6);
    }
  }

  drawBarnParallax(ctx, scroll, time) {
    ctx.fillStyle = '#291310';
    ctx.fillRect(0, VIEW.hudHeight, VIEW.width, VIEW.groundY - VIEW.hudHeight);

    const plankSpan = 32;
    const pOff = ((scroll * 0.45) % plankSpan + plankSpan) % plankSpan;
    for (let x = -pOff; x < VIEW.width + plankSpan; x += plankSpan) {
      const px = Math.round(x);
      ctx.fillStyle = '#3b1c15';
      ctx.fillRect(px, VIEW.hudHeight, 29, VIEW.groundY - VIEW.hudHeight);
      ctx.fillStyle = '#1f0d0a';
      ctx.fillRect(px + 29, VIEW.hudHeight, 3, VIEW.groundY - VIEW.hudHeight);
    }

    const baySpan = 160;
    const bOff = ((scroll * 0.45) % baySpan + baySpan) % baySpan;
    ctx.fillStyle = '#1d0c08';
    ctx.fillRect(0, VIEW.hudHeight, VIEW.width, 16);
    for (let x = -bOff - baySpan; x < VIEW.width + baySpan; x += baySpan) {
      const bx = Math.round(x);
      ctx.fillStyle = '#4d2618';
      ctx.fillRect(bx + 12, VIEW.hudHeight, 14, VIEW.groundY - VIEW.hudHeight);
      ctx.fillStyle = '#2e160d';
      ctx.fillRect(bx + 52, 82, 56, 50);
      ctx.fillStyle = '#eb8f34';
      ctx.fillRect(bx + 56, 86, 48, 42);
      ctx.fillStyle = '#ffd984';
      ctx.fillRect(bx + 60, 90, 40, 34);
      ctx.fillStyle = '#3b1c15';
      ctx.fillRect(bx + 78, 86, 4, 42);
      ctx.fillRect(bx + 56, 105, 48, 4);

      const swing = Math.round(Math.sin(time * 2.5 + bx) * 3);
      ctx.fillStyle = '#1a0c08';
      ctx.fillRect(bx + 126, VIEW.hudHeight + 16, 2, 26);
      this.drawPixelGlow(ctx, bx + 127 + swing, VIEW.hudHeight + 48, 28, '#ffba42', 0.22);
      ctx.fillStyle = '#ffca45';
      ctx.fillRect(bx + 122 + swing, VIEW.hudHeight + 42, 10, 12);
    }
  }

  drawKitchenParallax(ctx, scroll, time) {
    const tile = 20;
    const tOff = ((scroll * 0.4) % (tile * 2) + tile * 2) % (tile * 2);
    for (let y = VIEW.hudHeight; y < VIEW.groundY - 82; y += tile) {
      const row = Math.floor((y - VIEW.hudHeight) / tile);
      for (let x = -tOff - tile * 2; x < VIEW.width + tile * 2; x += tile) {
        const col = Math.floor((x + tOff) / tile);
        ctx.fillStyle = (row + col) % 2 === 0 ? '#5e271d' : '#4a1d16';
        ctx.fillRect(Math.round(x), y, tile - 1, tile - 1);
      }
    }

    ctx.fillStyle = '#6e281b';
    ctx.fillRect(0, VIEW.groundY - 82, VIEW.width, 82);
    const brickW = 24;
    const bOff = ((scroll * 0.45) % brickW + brickW) % brickW;
    for (let row = 0; row < 7; row += 1) {
      const by = VIEW.groundY - 80 + row * 12;
      const shift = (row % 2) * 12;
      ctx.fillStyle = '#471811';
      ctx.fillRect(0, by + 10, VIEW.width, 2);
      for (let x = -bOff - shift; x < VIEW.width + brickW; x += brickW) {
        ctx.fillRect(Math.round(x), by, 2, 12);
      }
    }
    ctx.fillStyle = '#c46c3b';
    ctx.fillRect(0, VIEW.groundY - 86, VIEW.width, 4);
    ctx.fillStyle = '#2e160d';
    ctx.fillRect(0, VIEW.groundY - 88, VIEW.width, 2);

    const span = 188;
    const off = ((scroll * 0.45) % span + span) % span;
    ctx.fillStyle = '#1f0f0c';
    ctx.fillRect(0, 68, VIEW.width, 4);
    for (let x = -off - span; x < VIEW.width + span; x += span) {
      const kx = Math.round(x);

      ctx.fillStyle = '#42525e';
      ctx.fillRect(kx + 22, 72, 2, 12);
      ctx.fillStyle = '#b86818';
      ctx.fillRect(kx + 12, 84, 22, 16);
      ctx.fillRect(kx + 14, 100, 18, 2);
      ctx.fillStyle = '#e89830';
      ctx.fillRect(kx + 14, 86, 18, 12);
      ctx.fillStyle = '#ffdd80';
      ctx.fillRect(kx + 16, 88, 4, 8);

      ctx.fillStyle = '#42525e';
      ctx.fillRect(kx + 56, 72, 2, 16);
      ctx.fillStyle = '#5c6e7a';
      ctx.fillRect(kx + 47, 88, 20, 12);
      ctx.fillStyle = '#a7bac7';
      ctx.fillRect(kx + 49, 90, 14, 4);

      ctx.fillStyle = '#8a4a24';
      ctx.fillRect(kx + 78, 72, 2, 22);
      ctx.fillStyle = '#cf2b23';
      ctx.fillRect(kx + 75, 78, 4, 6);
      ctx.fillRect(kx + 79, 84, 4, 6);
      ctx.fillRect(kx + 75, 90, 4, 6);

      ctx.fillStyle = '#24100a';
      ctx.fillRect(kx + 102, 84, 60, 62);
      ctx.fillStyle = '#6e381b';
      ctx.fillRect(kx + 104, 86, 56, 58);
      ctx.fillStyle = '#231433';
      ctx.fillRect(kx + 108, 90, 48, 50);
      ctx.fillStyle = '#c45e28';
      ctx.fillRect(kx + 108, 118, 48, 22);
      ctx.fillStyle = '#fff3a1';
      ctx.fillRect(kx + 118, 96, 6, 6);
      ctx.fillStyle = '#231433';
      ctx.fillRect(kx + 120, 96, 4, 4);
      ctx.fillStyle = '#fff4d6';
      ctx.fillRect(kx + 144, 100, 2, 2);
      ctx.fillRect(kx + 136, 108, 2, 2);
      ctx.fillStyle = '#36191a';
      ctx.fillRect(kx + 108, 126, 48, 14);
      ctx.fillRect(kx + 114, 120, 12, 8);
      ctx.fillRect(kx + 134, 118, 16, 10);
      ctx.fillStyle = '#f2ddb0';
      ctx.fillRect(kx + 131, 90, 2, 50);
      ctx.fillRect(kx + 108, 114, 48, 2);

      const pulse = 0.07 + Math.sin(time * 5 + kx) * 0.025;
      this.drawPixelGlow(ctx, kx + 92, VIEW.groundY - 22, 42, '#ff7324', pulse);
    }
  }

  drawGround(ctx, world) {
    const stage = world.stage;
    const scroll = world.scrollX;

    ctx.fillStyle = stage.groundDark;
    ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
    ctx.fillStyle = stage.groundMid;
    ctx.fillRect(0, VIEW.groundY + 4, VIEW.width, 22);
    ctx.fillStyle = stage.groundTop;
    ctx.fillRect(0, VIEW.groundY, VIEW.width, 8);
    ctx.fillStyle = stage.grassEdge;
    ctx.fillRect(0, VIEW.groundY, VIEW.width, 3);

    const tileW = 24;
    const off = ((scroll) % tileW + tileW) % tileW;
    for (let x = -off; x < VIEW.width + tileW; x += tileW) {
      const gx = Math.round(x);
      if (stage.id === 2) {
        ctx.fillStyle = '#63442c';
        ctx.fillRect(gx, VIEW.groundY + 3, 12, 10);
        ctx.fillStyle = '#d4b28a';
        ctx.fillRect(gx + 12, VIEW.groundY + 3, 12, 10);
        ctx.fillStyle = '#382214';
        ctx.fillRect(gx, VIEW.groundY + 13, 24, 2);
      } else {
        ctx.fillStyle = stage.groundDark;
        ctx.fillRect(gx + 4, VIEW.groundY + 12, 8, 4);
        ctx.fillRect(gx + 14, VIEW.groundY + 20, 6, 4);
        ctx.fillStyle = stage.grassEdge;
        ctx.fillRect(gx + 2, VIEW.groundY - 2, 4, 2);
      }
    }

    const stains = world.particles.stains;
    for (let i = 0; i < stains.length; i += 1) {
      const s = stains[i];
      ctx.globalAlpha = clamp(s.alpha, 0, 1);
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), s.y, s.w, s.h);
      ctx.fillStyle = '#a65c29';
      ctx.fillRect(Math.round(s.x) + 1, s.y, Math.max(2, s.w - 3), 1);
    }
    ctx.globalAlpha = 1;
  }

  drawPlatforms(ctx, world) {
    for (let i = 0; i < world.platforms.length; i += 1) {
      const plat = world.platforms[i];
      const px = Math.round(plat.x);
      const py = Math.round(plat.y);
      ctx.fillStyle = '#2b130a';
      ctx.fillRect(px + 6, py + 8, 8, plat.h - 8);
      ctx.fillRect(px + plat.w - 14, py + 8, 8, plat.h - 8);
      ctx.fillStyle = '#6e381b';
      ctx.fillRect(px + 8, py + 8, 4, plat.h - 8);
      ctx.fillRect(px + plat.w - 12, py + 8, 4, plat.h - 8);
      ctx.fillStyle = '#1c0f0a';
      ctx.fillRect(px - 1, py - 1, plat.w + 2, 11);
      ctx.fillStyle = '#8a4a24';
      ctx.fillRect(px, py, plat.w, 9);
      ctx.fillStyle = '#f2ddb0';
      ctx.fillRect(px + 2, py, plat.w - 4, 3);
      ctx.fillStyle = '#cf2b23';
      ctx.fillRect(px + 6, py + 3, plat.w - 12, 2);
    }
  }

  drawObstacles(ctx, world) {
    const atlas = this.atlas;

    for (let i = 0; i < world.obstacles.length; i += 1) {
      const ob = world.obstacles[i];
      const ox = Math.round(ob.x);
      const oy = Math.round(ob.y);

      if (ob.kind === 'haystack') {
        const wobble = ob.rustle > 0 ? Math.round(Math.sin(world.time * 45) * 2) : 0;
        ctx.drawImage(atlas.haystack.normal, ox + wobble, oy);
        if (Math.abs(ob.x - world.player.x) < 150 && world.screen === GAME_SCREEN.playing) {
          drawText(ctx, world.player.hidden ? 'HIDDEN' : '[S] HIDE', ox + 28, oy - 13, 8, world.player.hidden ? '#4cc968' : '#ffca45', 'center');
        }
        continue;
      }

      if (ob.kind === 'skillet') {
        const bounceOffset = ob.bounceTimer > 0 ? Math.round(Math.sin(ob.bounceTimer * 38) * 3) : 0;
        this.drawPixelGlow(ctx, ox + 22, oy + 10, 22, '#ff8a24', 0.16);
        ctx.drawImage(atlas.skillet.normal, ox, oy + bounceOffset);
        if (world.screen === GAME_SCREEN.playing) {
          drawText(ctx, 'BOUNCE!', ox + 22, oy - 12, 8, '#ffca45', 'center');
        }
        continue;
      }

      if (ob.kind === 'oven') {
        const isHot = ob.phase === 'blast' || (ob.phase === 'telegraph' && Math.floor(world.time * 16) % 2 === 0);
        const shake = ob.phase === 'telegraph' ? Math.round(Math.sin(world.time * 55) * 1.5) : 0;
        const sprite = isHot ? atlas.ovenHot.normal : atlas.ovenIdle.normal;

        this.drawOvenSmoke(ctx, ox + 38, oy, world.time);

        if (ob.phase === 'telegraph') {
          ctx.fillStyle = 'rgba(255, 82, 56, 0.22)';
          ctx.fillRect(ox - 72, oy + 22, 72, 24);
          ctx.strokeStyle = '#ff5238';
          ctx.lineWidth = 1;
          ctx.strokeRect(ox - 72 + 0.5, oy + 22.5, 71, 23);
          drawText(ctx, 'HOT!', ox - 36, oy + 10, 8, '#ffca45', 'center');
        }

        if (ob.flameLength > 4) {
          this.drawPixelFlameJet(ctx, ox + 6, oy + 34, ob.flameLength, world.time);
        }

        ctx.drawImage(sprite, ox + shake, oy);
        continue;
      }

      if (ob.kind === 'knife') {
        ctx.fillStyle = ob.parried ? 'rgba(105, 194, 232, 0.45)' : 'rgba(255, 82, 56, 0.34)';
        const trailX = ob.fromFarmer || ob.parried ? ox - 20 : ox + 26;
        ctx.fillRect(trailX, oy + 6, 24, 3);
        ctx.fillRect(trailX + 4, oy + 11, 16, 2);

        ctx.save();
        ctx.translate(ox + 22, oy + 10);
        ctx.rotate(ob.spin);
        ctx.drawImage(atlas.knifeSpin.normal, -22, -10);
        ctx.restore();
        continue;
      }

      if (ob.kind === 'cleaver') {
        if (ob.state === 'telegraph') {
          const blink = Math.floor(world.time * 18) % 2 === 0;
          ctx.fillStyle = blink ? 'rgba(255, 82, 56, 0.30)' : 'rgba(255, 202, 69, 0.16)';
          ctx.fillRect(ox + 4, VIEW.hudHeight, 16, VIEW.groundY - VIEW.hudHeight);
          drawPanel(ctx, ox - 2, VIEW.hudHeight + 6, 28, 16, '#8f1d14', '#ffca45');
          drawText(ctx, '!!', ox + 12, VIEW.hudHeight + 9, 10, '#fff4d6', 'center');
        } else {
          ctx.drawImage(atlas.cleaverDrop.normal, ox, oy);
          if (ob.state === 'falling') {
            ctx.fillStyle = 'rgba(255, 244, 214, 0.35)';
            ctx.fillRect(ox + 5, oy - 26, 14, 26);
          }
        }
        continue;
      }

      if (ob.kind === 'pumpkin') {
        ctx.save();
        ctx.translate(ox + 14, oy + 14);
        ctx.rotate(ob.rot);
        ctx.drawImage(atlas.pumpkin.normal, -14, -14);
        ctx.restore();
      }
    }
  }

  drawPickups(ctx, world) {
    const atlas = this.atlas;
    for (let i = 0; i < world.pickups.length; i += 1) {
      const item = world.pickups[i];
      const ix = Math.round(item.x);
      const iy = Math.round(item.y + Math.sin(item.bobPhase) * 4);

      const twinkle = Math.floor(world.time * 6 + i) % 2 === 0;
      if (item.kind === 'relic') {
        this.drawPixelGlow(ctx, ix + 12, iy + 12, 16, '#fff3a1', 0.26);
      }
      ctx.fillStyle = item.kind === 'pepper' ? '#ff7b3b' : '#fff3a1';
      const sx = ix + (twinkle ? 2 : 20);
      const sy = iy + (twinkle ? 2 : 4);
      ctx.fillRect(sx, sy - 2, 2, 6);
      ctx.fillRect(sx - 2, sy, 6, 2);

      const sprite =
        item.kind === 'relic'
          ? atlas.relicCorn.normal
          : item.kind === 'pepper'
            ? atlas.pepper.normal
            : atlas.corn.normal;
      ctx.drawImage(sprite, ix, iy);
    }
  }

  drawAfterimages(ctx, world) {
    const list = world.particles.afterimages;
    for (let i = 0; i < list.length; i += 1) {
      const a = list[i];
      ctx.globalAlpha = (a.life / a.maxLife) * a.alpha;
      ctx.drawImage(a.sprite, Math.round(a.x), Math.round(a.y));
    }
    ctx.globalAlpha = 1;
  }

  drawFarmer(ctx, world) {
    const f = world.farmer;
    const fx = Math.round(f.x + f.recoilX);
    const fy = Math.round(f.y);
    const frames = world.stage.id === 2 ? this.atlas.chefRun : this.atlas.farmerRun;
    const frame = frames[Math.floor(f.animTimer) % frames.length];

    if (world.stage.id === 1 || f.state === FARMER_STATE.search) {
      ctx.save();
      ctx.fillStyle = f.state === FARMER_STATE.search ? 'rgba(255, 224, 110, 0.24)' : 'rgba(255, 196, 82, 0.16)';
      ctx.beginPath();
      ctx.moveTo(fx + 42, fy + 28);
      ctx.lineTo(fx + 185, fy - 12);
      ctx.lineTo(fx + 185, VIEW.groundY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(20, 8, 5, 0.45)';
    ctx.fillRect(fx + 8, VIEW.groundY - 2, 36, 4);

    if (f.throwWindup > 0) {
      this.drawPixelGlow(ctx, fx + 46, fy + 24, 16, '#fff4d6', 0.45);
    }

    const img = f.flashTimer > 0 ? frame.flash : frame.normal;
    // 基于奔跑/扑抓/掷刀蓄力/眩晕状态的动态重心倾斜与脚步弹性
    const tilt =
      f.state === FARMER_STATE.stunned
        ? -0.07
        : f.throwWindup > 0
          ? -0.08
          : f.state === FARMER_STATE.lunge
            ? 0.085
            : f.state === FARMER_STATE.chase
              ? 0.035
              : 0;
    const wobbleX = f.state === FARMER_STATE.stunned ? Math.round(Math.sin(world.time * 24) * 2) : 0;
    const stepPhase = Math.floor(f.animTimer) % frames.length;
    const bobScaleY = f.state === FARMER_STATE.stunned ? 1 : (stepPhase % 2 === 1 ? 0.97 : 1.02);
    const bobScaleX = f.state === FARMER_STATE.stunned ? 1 : (stepPhase % 2 === 1 ? 1.02 : 0.99);

    ctx.save();
    ctx.translate(fx + wobbleX + Math.round(frame.w * 0.5), fy + 56);
    ctx.rotate(tilt);
    ctx.scale(bobScaleX, bobScaleY);
    ctx.drawImage(img, -Math.round(frame.w * 0.5), -56);
    ctx.restore();

    if (f.state === FARMER_STATE.stunned) {
      const starX = fx + 24 + Math.round(Math.sin(world.time * 16) * 8);
      drawText(ctx, '* STUN *', starX, fy - 14, 9, '#ffca45', 'center');
    } else if (f.state === FARMER_STATE.search) {
      drawPanel(ctx, fx + 16, fy - 20, 20, 16, '#4d3210', '#ffca45');
      drawText(ctx, '?', fx + 26, fy - 17, 11, '#ffca45', 'center');
    } else if (f.state === FARMER_STATE.lunge || f.spottedFlash > 0 || f.alertLevel > 0.78) {
      drawPanel(ctx, fx + 16, fy - 20, 20, 16, '#8f1d14', '#ffca45');
      drawText(ctx, '!', fx + 26, fy - 17, 11, '#fff4d6', 'center');
    }
  }

  drawTurkey(ctx, world) {
    const p = world.player;
    const px = Math.round(p.x + p.pepperRecoilX);
    const py = Math.round(p.y);

    if (p.hidden) {
      ctx.fillStyle = '#1c0f0a';
      ctx.fillRect(px + 16, py + 24, 16, 7);
      ctx.fillStyle = '#fff7e0';
      ctx.fillRect(px + 18, py + 25, 5, 5);
      ctx.fillRect(px + 25, py + 25, 5, 5);
      ctx.fillStyle = '#1c0f0a';
      ctx.fillRect(px + 20, py + 26, 2, 3);
      ctx.fillRect(px + 27, py + 26, 2, 3);
      return;
    }

    const shadowScale = clamp(1 - (VIEW.groundY - (py + p.h)) / 180, 0.35, 1);
    ctx.fillStyle = 'rgba(20, 8, 5, 0.42)';
    ctx.fillRect(px + Math.round(24 - 18 * shadowScale), VIEW.groundY - 2, Math.round(36 * shadowScale), 4);

    if (p.dashTimer > 0) {
      ctx.fillStyle = '#fff3a1';
      ctx.fillRect(px - 26, py + 12, 22, 2);
      ctx.fillStyle = '#ffca45';
      ctx.fillRect(px - 34, py + 22, 30, 3);
      ctx.fillStyle = '#ff8a24';
      ctx.fillRect(px - 20, py + 32, 18, 2);
    }

    if (p.invulnTimer > 0 && p.flashTimer <= 0 && Math.floor(world.time * 24) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    let pair;
    if (world.screen === GAME_SCREEN.caught) {
      pair = this.atlas.turkeyStunned;
    } else if (p.slideTimer > 0) {
      pair = this.atlas.turkeySlide;
    } else if (!p.onGround || p.dashTimer > 0) {
      pair = this.atlas.turkeyJump;
    } else {
      pair = this.atlas.turkeyRun[Math.floor(p.animTime) % this.atlas.turkeyRun.length];
    }

    const img = p.flashTimer > 0 ? pair.flash : pair.normal;
    // 底部中点为锚点应用弹性挤压拉伸形变
    const dw = Math.round(pair.w * (p.squashX || 1));
    const dh = Math.round(pair.h * (p.squashY || 1));
    const dx = Math.round(px + (pair.w - dw) * 0.5);
    const dy = Math.round(py + (pair.h - dh));
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.globalAlpha = 1;
  }

  drawPepperWaves(ctx, world) {
    for (let i = 0; i < world.pepperWaves.length; i += 1) {
      const w = world.pepperWaves[i];
      const ratio = clamp(w.life / w.maxLife, 0, 1);
      const wx = Math.round(w.x);
      const wy = Math.round(w.y);
      ctx.globalAlpha = ratio * 0.4;
      ctx.fillStyle = '#cf3419';
      ctx.fillRect(wx - 4, wy + 4, Math.round(w.w * 0.72), w.h - 8);
      ctx.globalAlpha = ratio;
      ctx.fillStyle = '#ff5238';
      ctx.fillRect(wx + 2, wy + 5, Math.round(w.w * 0.62), 3);
      ctx.fillRect(wx - 2, wy + 10, Math.round(w.w * 0.78), 4);
      ctx.fillRect(wx + 4, wy + 16, Math.round(w.w * 0.56), 3);
      ctx.fillStyle = '#ffca45';
      ctx.fillRect(wx + 8, wy + 8, Math.round(w.w * 0.45), 2);
      ctx.fillRect(wx + 6, wy + 13, Math.round(w.w * 0.5), 2);
      ctx.fillStyle = '#fff3a1';
      ctx.fillRect(wx + 12, wy + 10, Math.round(w.w * 0.28), 3);
    }
    ctx.globalAlpha = 1;
  }

  drawParticlesAndLighting(ctx, world) {
    for (let i = 0; i < world.ambientLeaves.length; i += 1) {
      const l = world.ambientLeaves[i];
      ctx.fillStyle = l.color;
      ctx.fillRect(Math.round(l.x), Math.round(l.y), l.size, l.size);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < world.particles.lights.length; i += 1) {
      const light = world.particles.lights[i];
      const t = light.life / light.maxLife;
      const r = Math.round(light.radius * 0.52 * (1.1 - t * 0.2));
      this.drawPixelGlow(ctx, light.x, light.y, r, light.color, light.intensity * t * 0.22);
    }
    ctx.restore();

    const parts = world.particles.particles;
    for (let i = 0; i < parts.length; i += 1) {
      const pt = parts[i];
      const ratio = clamp(pt.life / pt.maxLife, 0, 1);
      const x = Math.round(pt.x);
      const y = Math.round(pt.y);
      if (pt.kind === 'spark') {
        ctx.fillStyle = pt.glowColor;
        ctx.globalAlpha = ratio * 0.55;
        ctx.fillRect(x - 1, y - 1, pt.size + 2, pt.size + 2);
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = ratio;
        ctx.fillRect(x, y, pt.size, pt.size);
      } else if (pt.kind === 'feather') {
        ctx.globalAlpha = Math.min(1, ratio * 1.4);
        ctx.fillStyle = '#1c0f0a';
        ctx.fillRect(x - 1, y - 1, pt.size + 3, pt.size + 1);
        ctx.fillStyle = pt.color;
        ctx.fillRect(x, y, pt.size + 1, pt.size - 1);
      } else {
        ctx.globalAlpha = ratio;
        ctx.fillStyle = pt.color;
        ctx.fillRect(x, y, pt.size, pt.size);
      }
    }
    ctx.globalAlpha = 1;

    for (let i = 0; i < world.particles.popups.length; i += 1) {
      const pop = world.particles.popups[i];
      ctx.globalAlpha = clamp(pop.life / 0.35, 0, 1);
      drawText(ctx, pop.text, pop.x, pop.y, Math.round(10 * pop.scale), pop.color, 'left');
    }
    ctx.globalAlpha = 1;
  }

  /** 标题页下方实机大片剧场（52x64 农夫持刀紧追 + 48x48 火鸡踩弹跳锅腾飞 + 草垛 + 旋转飞刀 + 68x56 喷焰大烤箱） */
  drawTitleScene(ctx, world) {
    const atlas = this.atlas;
    const bob = Math.round(Math.sin(world.time * 8) * 3);

    this.drawOvenSmoke(ctx, 578, VIEW.groundY - 56, world.time);
    this.drawPixelFlameJet(ctx, 542, VIEW.groundY - 22, 68, world.time);
    ctx.drawImage(atlas.ovenHot.normal, 536, VIEW.groundY - 56);

    // 旋转寒光切肉刀
    ctx.fillStyle = 'rgba(255, 82, 56, 0.35)';
    ctx.fillRect(446, VIEW.groundY - 78 + bob, 24, 3);
    ctx.save();
    ctx.translate(434, VIEW.groundY - 72 + bob);
    ctx.rotate(world.time * 6);
    ctx.drawImage(atlas.knifeSpin.normal, -22, -10);
    ctx.restore();

    // 草垛 + 弹跳平底锅 + 金玉米
    ctx.drawImage(atlas.haystack.normal, 360, VIEW.groundY - 40);
    ctx.drawImage(atlas.skillet.normal, 232, VIEW.groundY - 20);
    ctx.drawImage(atlas.corn.normal, 294, VIEW.groundY - 106 - bob);

    // 持刀怒追的农夫 + 感叹号
    const fFrame = atlas.farmerRun[Math.floor(world.farmer.animTimer) % atlas.farmerRun.length];
    ctx.fillStyle = 'rgba(20, 8, 5, 0.45)';
    ctx.fillRect(88, VIEW.groundY - 2, 36, 4);
    ctx.save();
    ctx.translate(80 + 26, VIEW.groundY - 4);
    ctx.rotate(0.04);
    ctx.drawImage(fFrame.normal, -26, -56);
    ctx.restore();
    drawPanel(ctx, 96, VIEW.groundY - 82, 20, 16, '#8f1d14', '#ffca45');
    drawText(ctx, '!', 106, VIEW.groundY - 79, 11, '#fff4d6', 'center');

    // 腾空跃起的火鸡 + 动感羽毛与金色速度线
    ctx.fillStyle = 'rgba(20, 8, 5, 0.35)';
    ctx.fillRect(228, VIEW.groundY - 2, 30, 4);
    ctx.fillStyle = '#ffca45';
    ctx.fillRect(190, VIEW.groundY - 66 - Math.abs(bob), 24, 2);
    ctx.fillStyle = '#fff3a1';
    ctx.fillRect(198, VIEW.groundY - 56 - Math.abs(bob), 18, 2);
    ctx.drawImage(atlas.turkeyJump.normal, 224, VIEW.groundY - 80 - Math.abs(bob));
  }
}
