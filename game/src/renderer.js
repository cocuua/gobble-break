/**
 * 16-bit 横版像素渲染器（精修版）。
 * 在 640x360 逻辑像素坐标系上以 2x 整数缩放绘制到 1280x720 Canvas。
 * 内置 5x7 块状像素大标题字体、像素抖动晚霞天空、精致人字屋顶谷仓/风车/厨房铜锅、
 * 锯齿跳动像素火舌、圆形像素受光晕染、紧凑 HUD、封面与双结局结算界面。
 */
import { GAME_SCREEN, GOAL_DISTANCE, PHYSICS, VIEW } from './constants.js';
import { FARMER_STATE } from './farmerAi.js';
import { getSpriteAtlas } from './pixelSprites.js';
import { clamp } from './rng.js';

// 内置 5x7 街机像素大标题点阵字体（用于 GOBBLE BREAK / CAUGHT! / ESCAPED!）
const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

export class PixelRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.atlas = getSpriteAtlas();
  }

  /** 绘制 16-bit 两遍渲染实心立体像素大标题（先统一描边与 3D 阴影，再实心渐层填充） */
  drawPixelLogo(ctx, text, centerX, topY, unit = 4, topColor = '#fff3a1', midColor = '#ffca45', botColor = '#e8681a') {
    const chars = text.toUpperCase().split('');
    let totalCols = 0;
    for (let i = 0; i < chars.length; i += 1) {
      const g = PIXEL_FONT_5X7[chars[i]] || PIXEL_FONT_5X7[' '];
      totalCols += g[0].length + (i < chars.length - 1 ? 1 : 0);
    }
    const startX = Math.round(centerX - (totalCols * unit) * 0.5);

    // 第一遍：统一外轮廓与深棕 3D 立体阴影
    let cursorX = startX;
    for (let i = 0; i < chars.length; i += 1) {
      const glyph = PIXEL_FONT_5X7[chars[i]] || PIXEL_FONT_5X7[' '];
      for (let r = 0; r < glyph.length; r += 1) {
        const row = glyph[r];
        for (let c = 0; c < row.length; c += 1) {
          if (row[c] !== '1') continue;
          const px = cursorX + c * unit;
          const py = topY + r * unit;
          ctx.fillStyle = '#140704';
          ctx.fillRect(px - 2, py - 2, unit + 4, unit + 6);
          ctx.fillStyle = '#6e2212';
          ctx.fillRect(px, py + 2, unit, unit + 1);
        }
      }
      cursorX += (glyph[0].length + 1) * unit;
    }

    // 第二遍：连贯实心渐层主字形填充 + 顶边 1px 高光
    cursorX = startX;
    for (let i = 0; i < chars.length; i += 1) {
      const glyph = PIXEL_FONT_5X7[chars[i]] || PIXEL_FONT_5X7[' '];
      for (let r = 0; r < glyph.length; r += 1) {
        const row = glyph[r];
        const fill = r <= 1 ? topColor : r <= 4 ? midColor : botColor;
        for (let c = 0; c < row.length; c += 1) {
          if (row[c] !== '1') continue;
          const px = cursorX + c * unit;
          const py = topY + r * unit;
          ctx.fillStyle = fill;
          ctx.fillRect(px, py, unit, unit);
          if (r === 0) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(px, py, unit, 1);
          }
        }
      }
      cursorX += (glyph[0].length + 1) * unit;
    }
  }

  /** 绘制像素同心圆形阶梯柔光（杜绝生硬大方块光晕） */
  drawPixelGlow(ctx, cx, cy, radius, color, alpha = 0.22) {
    const steps = [1.0, 0.72, 0.45];
    const alphas = [alpha * 0.35, alpha * 0.6, alpha];
    ctx.fillStyle = color;
    for (let s = 0; s < steps.length; s += 1) {
      const r = Math.max(4, Math.round(radius * steps[s]));
      ctx.globalAlpha = alphas[s];
      // 以 2px 阶梯横条拼出像素圆盘
      for (let dy = -r; dy < r; dy += 2) {
        const halfW = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) / 2) * 2;
        if (halfW > 0) {
          ctx.fillRect(Math.round(cx - halfW), Math.round(cy + dy), halfW * 2, 2);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  /** 绘制带像素硬边框和四角铜铆钉的复古木牌面板 */
  drawPanel(ctx, x, y, w, h, fill = '#2e160d', border = '#ffca45', inner = '#5c2e19', rivets = false) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    ctx.fillStyle = '#140805';
    ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);
    ctx.fillStyle = border;
    ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
    ctx.fillStyle = inner;
    ctx.fillRect(rx + 1, ry + 1, rw - 2, rh - 2);
    ctx.fillStyle = fill;
    ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
    if (rivets) {
      ctx.fillStyle = '#ffca45';
      ctx.fillRect(rx + 5, ry + 5, 3, 3);
      ctx.fillRect(rx + rw - 8, ry + 5, 3, 3);
      ctx.fillRect(rx + 5, ry + rh - 8, 3, 3);
      ctx.fillRect(rx + rw - 8, ry + rh - 8, 3, 3);
    }
  }

  /** 绘制高对比像素描边文字 */
  drawText(ctx, text, x, y, size = 12, color = '#fff4d6', align = 'left', shadow = '#180905') {
    ctx.font = `bold ${size}px "Courier New", Consolas, monospace`;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    const rx = Math.round(x);
    const ry = Math.round(y);
    ctx.fillStyle = shadow;
    ctx.fillText(text, rx + 1, ry + 1);
    ctx.fillText(text, rx - 1, ry + 1);
    ctx.fillText(text, rx + 1, ry - 1);
    ctx.fillText(text, rx, ry + 2);
    ctx.fillStyle = color;
    ctx.fillText(text, rx, ry);
  }

  drawButton(ctx, btn, hovered) {
    const fill = hovered ? btn.hoverFill : btn.fill;
    const border = hovered ? '#fff4d6' : btn.border;
    const offsetY = hovered ? -1 : 0;
    this.drawPanel(ctx, btn.x, btn.y + offsetY, btn.w, btn.h, fill, border, btn.inner || fill);
    ctx.fillStyle = 'rgba(255, 244, 214, 0.25)';
    ctx.fillRect(btn.x + 4, btn.y + 4 + offsetY, btn.w - 8, 2);
    this.drawText(
      ctx,
      btn.label,
      btn.x + btn.w * 0.5,
      btn.y + Math.floor((btn.h - (btn.fontSize || 13)) * 0.5) + offsetY,
      btn.fontSize || 13,
      hovered ? '#ffffff' : btn.textColor || '#fff4d6',
      'center',
    );
  }

  /** 绘制多段波动锯齿像素火舌（烤箱喷火专用） */
  drawPixelFlameJet(ctx, startX, centerY, length, time) {
    const len = Math.round(length);
    if (len < 6) return;
    // 动态受光暖晕
    this.drawPixelGlow(ctx, startX - len * 0.45, centerY, Math.max(26, len * 0.72), '#ff8a24', 0.24);

    // 逐段 4px 切片构建跃动像素火舌
    for (let dx = 0; dx < len; dx += 4) {
      const progress = dx / len;
      const flutter = Math.sin(time * 26 + dx * 0.28) * 3;
      const outerH = Math.max(4, Math.round((1 - progress * 0.78) * 24 + flutter));
      const midH = Math.max(2, Math.round((1 - progress * 0.85) * 16 + flutter * 0.7));
      const coreH = Math.max(0, Math.round((1 - progress * 1.15) * 10));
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
    // 末端跳出火星像素点
    for (let s = 0; s < 3; s += 1) {
      const sx = Math.round(startX - len - 6 - ((time * 90 + s * 17) % 18));
      const sy = Math.round(centerY + Math.sin(time * 20 + s * 2.1) * 9);
      ctx.fillStyle = s === 0 ? '#fff3a1' : '#ff8a24';
      ctx.fillRect(sx, sy, 3, 2);
    }
  }

  /** 绘制烤箱烟囱升腾的像素炊烟 */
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

    // 1. 多层视差背景
    this.drawStageBackground(ctx, world);

    // 2. 地面、地砖与肉汁泼溅残留渍
    this.drawGround(ctx, world);

    // 标题页由专门的场景构图统一绘制角色与道具，避免与模拟层重影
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
      this.drawTitleUi(ctx, world, input, buttons);
    } else {
      this.drawHud(ctx, world, input, buttons);
      if (world.screen === GAME_SCREEN.paused) {
        this.drawPauseOverlay(ctx, input, buttons);
      } else if (world.screen === GAME_SCREEN.caught || world.screen === GAME_SCREEN.escaped) {
        this.drawEndOverlay(ctx, world, input, buttons);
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

  drawStageBackground(ctx, world) {
    const stage = world.stage;
    const scroll = world.scrollX;

    if (stage.id === 0) {
      // 16-bit 像素抖动过渡秋日夕阳天空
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

  drawPixelCircle(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    for (let dy = -r; dy < r; dy += 2) {
      const w = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) / 2) * 2;
      if (w > 0) ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 2);
    }
  }

  drawFarmyardParallax(ctx, scroll, time) {
    // 像素圆盘秋日夕阳 + 暖色日晕
    this.drawPixelGlow(ctx, 502, 112, 54, '#ffd573', 0.22);
    this.drawPixelCircle(ctx, 502, 112, 28, '#ffe696');
    this.drawPixelCircle(ctx, 502, 112, 20, '#fff7d4');

    // 暖橘复古像素云
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 155 - scroll * 0.08) % (VIEW.width + 120) + (VIEW.width + 120)) % (VIEW.width + 120) - 60;
      const cy = 62 + (i % 3) * 24;
      const rx = Math.round(cx);
      ctx.fillStyle = 'rgba(255, 224, 155, 0.55)';
      ctx.fillRect(rx, cy, 52, 6);
      ctx.fillRect(rx + 8, cy - 4, 34, 4);
      ctx.fillStyle = 'rgba(181, 73, 38, 0.35)';
      ctx.fillRect(rx + 4, cy + 6, 44, 2);
    }

    // 远景双层秋山轮廓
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

    // 中景：经典红谷仓（人字屋顶）、格子帆叶风车、蓬松秋枫像素大树
    const span = 290;
    const offset = ((scroll * 0.34) % span + span) % span;
    for (let x = -offset - span; x < VIEW.width + span; x += span) {
      const bx = Math.round(x);

      // 红谷仓（阶梯坡屋顶 + 白色屋檐 + 交叉木门）
      ctx.fillStyle = '#7d201a';
      ctx.fillRect(bx + 24, VIEW.groundY - 90, 82, 60);
      ctx.fillStyle = '#992b21';
      for (let plank = 28; plank < 102; plank += 8) {
        ctx.fillRect(bx + plank, VIEW.groundY - 88, 2, 58);
      }
      // 阶梯人字坡屋顶
      ctx.fillStyle = '#3d1210';
      ctx.fillRect(bx + 18, VIEW.groundY - 98, 94, 8);
      ctx.fillRect(bx + 26, VIEW.groundY - 106, 78, 8);
      ctx.fillRect(bx + 36, VIEW.groundY - 114, 58, 8);
      ctx.fillRect(bx + 48, VIEW.groundY - 120, 34, 6);
      ctx.fillStyle = '#f2ddb0';
      ctx.fillRect(bx + 18, VIEW.groundY - 91, 94, 2);
      // 白色双扇交叉大门
      ctx.fillStyle = '#fff0cc';
      ctx.fillRect(bx + 50, VIEW.groundY - 64, 30, 34);
      ctx.fillStyle = '#6b1c17';
      ctx.fillRect(bx + 53, VIEW.groundY - 61, 24, 28);
      ctx.fillStyle = '#fff0cc';
      ctx.fillRect(bx + 64, VIEW.groundY - 61, 2, 28);
      ctx.fillRect(bx + 53, VIEW.groundY - 48, 24, 2);
      // 阁楼温暖灯光窗
      ctx.fillStyle = '#2b130a';
      ctx.fillRect(bx + 57, VIEW.groundY - 84, 16, 14);
      ctx.fillStyle = '#ffca45';
      ctx.fillRect(bx + 59, VIEW.groundY - 82, 12, 10);

      // 精致农场木风车（梯形塔身 + 十字细长格子帆叶）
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
        // 沿旋转方向逐点绘制木梁和米白帆布叶片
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

      // 蓬松多层秋日红枫大树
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

    // 近景农场木栅栏与随风摇曳的金秋草丛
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
      // 栅栏边金黄麦穗草簇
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
    // 复古厨房瓷砖墙（暖红棕棋盘格 + 细腻勾缝）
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

    // 下半部交错红砖炉灶墙带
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

    // 悬挂铸铁铜锅架（带真实弧度锅具、红辣椒蒜串与秋夜森林逃生后窗）
    const span = 188;
    const off = ((scroll * 0.45) % span + span) % span;
    ctx.fillStyle = '#1f0f0c';
    ctx.fillRect(0, 68, VIEW.width, 4);
    for (let x = -off - span; x < VIEW.width + span; x += span) {
      const kx = Math.round(x);

      // 精致铜平底锅（挂钩 + 锅柄 + 锅身 + 铜高光）
      ctx.fillStyle = '#42525e';
      ctx.fillRect(kx + 22, 72, 2, 12);
      ctx.fillStyle = '#b86818';
      ctx.fillRect(kx + 12, 84, 22, 16);
      ctx.fillRect(kx + 14, 100, 18, 2);
      ctx.fillStyle = '#e89830';
      ctx.fillRect(kx + 14, 86, 18, 12);
      ctx.fillStyle = '#ffdd80';
      ctx.fillRect(kx + 16, 88, 4, 8);

      // 铸铁汤锅 + 盖钮
      ctx.fillStyle = '#42525e';
      ctx.fillRect(kx + 56, 72, 2, 16);
      ctx.fillStyle = '#5c6e7a';
      ctx.fillRect(kx + 47, 88, 20, 12);
      ctx.fillStyle = '#a7bac7';
      ctx.fillRect(kx + 49, 90, 14, 4);

      // 挂串红辣椒
      ctx.fillStyle = '#8a4a24';
      ctx.fillRect(kx + 78, 72, 2, 22);
      ctx.fillStyle = '#cf2b23';
      ctx.fillRect(kx + 75, 78, 4, 6);
      ctx.fillRect(kx + 79, 84, 4, 6);
      ctx.fillRect(kx + 75, 90, 4, 6);

      // 厨房逃生后窗（可见暮色星月与秋日森林轮廓）
      ctx.fillStyle = '#24100a';
      ctx.fillRect(kx + 102, 84, 60, 62);
      ctx.fillStyle = '#6e381b';
      ctx.fillRect(kx + 104, 86, 56, 58);
      ctx.fillStyle = '#231433';
      ctx.fillRect(kx + 108, 90, 48, 50);
      ctx.fillStyle = '#c45e28';
      ctx.fillRect(kx + 108, 118, 48, 22);
      // 弯月与星光
      ctx.fillStyle = '#fff3a1';
      ctx.fillRect(kx + 118, 96, 6, 6);
      ctx.fillStyle = '#231433';
      ctx.fillRect(kx + 120, 96, 4, 4);
      ctx.fillStyle = '#fff4d6';
      ctx.fillRect(kx + 144, 100, 2, 2);
      ctx.fillRect(kx + 136, 108, 2, 2);
      // 远方秋林剪影
      ctx.fillStyle = '#36191a';
      ctx.fillRect(kx + 108, 126, 48, 14);
      ctx.fillRect(kx + 114, 120, 12, 8);
      ctx.fillRect(kx + 134, 118, 16, 10);
      // 白色窗棂
      ctx.fillStyle = '#f2ddb0';
      ctx.fillRect(kx + 131, 90, 2, 50);
      ctx.fillRect(kx + 108, 114, 48, 2);

      // 灶台余烬微暖氛围光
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
        if (Math.abs(ob.x - world.player.x) < 130 && world.screen === GAME_SCREEN.playing) {
          this.drawText(ctx, world.player.hidden ? 'HIDDEN' : '[S] HIDE', ox + 24, oy - 13, 8, world.player.hidden ? '#4cc968' : '#ffca45', 'center');
        }
        continue;
      }

      if (ob.kind === 'oven') {
        const isHot = ob.phase === 'blast' || (ob.phase === 'telegraph' && Math.floor(world.time * 16) % 2 === 0);
        const shake = ob.phase === 'telegraph' ? Math.round(Math.sin(world.time * 55) * 1.5) : 0;
        const sprite = isHot ? atlas.ovenHot.normal : atlas.ovenIdle.normal;

        this.drawOvenSmoke(ctx, ox + 30, oy, world.time);

        if (ob.phase === 'telegraph') {
          ctx.fillStyle = 'rgba(255, 82, 56, 0.22)';
          ctx.fillRect(ox - 64, oy + 18, 64, 22);
          ctx.strokeStyle = '#ff5238';
          ctx.lineWidth = 1;
          ctx.strokeRect(ox - 64 + 0.5, oy + 18.5, 63, 21);
          this.drawText(ctx, 'HOT!', ox - 32, oy + 6, 8, '#ffca45', 'center');
        }

        if (ob.flameLength > 4) {
          this.drawPixelFlameJet(ctx, ox + 4, oy + 29, ob.flameLength, world.time);
        }

        ctx.drawImage(sprite, ox + shake, oy);
        continue;
      }

      if (ob.kind === 'knife') {
        ctx.fillStyle = ob.parried ? 'rgba(105, 194, 232, 0.45)' : 'rgba(255, 82, 56, 0.32)';
        const trailX = ob.fromFarmer || ob.parried ? ox - 18 : ox + 20;
        ctx.fillRect(trailX, oy + 5, 22, 3);
        ctx.fillRect(trailX + 4, oy + 9, 14, 2);

        ctx.save();
        ctx.translate(ox + 18, oy + 8);
        ctx.rotate(ob.spin);
        ctx.drawImage(atlas.knifeSpin.normal, -18, -8);
        ctx.restore();
        continue;
      }

      if (ob.kind === 'cleaver') {
        if (ob.state === 'telegraph') {
          const blink = Math.floor(world.time * 18) % 2 === 0;
          ctx.fillStyle = blink ? 'rgba(255, 82, 56, 0.30)' : 'rgba(255, 202, 69, 0.16)';
          ctx.fillRect(ox + 2, VIEW.hudHeight, 16, VIEW.groundY - VIEW.hudHeight);
          this.drawPanel(ctx, ox - 4, VIEW.hudHeight + 6, 28, 16, '#8f1d14', '#ffca45');
          this.drawText(ctx, '!!', ox + 10, VIEW.hudHeight + 9, 10, '#fff4d6', 'center');
        } else {
          ctx.drawImage(atlas.cleaverDrop.normal, ox, oy);
          if (ob.state === 'falling') {
            ctx.fillStyle = 'rgba(255, 244, 214, 0.35)';
            ctx.fillRect(ox + 4, oy - 24, 12, 24);
          }
        }
        continue;
      }

      if (ob.kind === 'pumpkin') {
        ctx.save();
        ctx.translate(ox + 12, oy + 12);
        ctx.rotate(ob.rot);
        ctx.drawImage(atlas.pumpkin.normal, -12, -12);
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

      // 精致像素闪星十字，替代粗糙方框
      const twinkle = Math.floor(world.time * 6 + i) % 2 === 0;
      if (item.kind === 'relic') {
        this.drawPixelGlow(ctx, ix + 12, iy + 12, 16, '#fff3a1', 0.24);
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
      ctx.moveTo(fx + 36, fy + 24);
      ctx.lineTo(fx + 165, fy - 12);
      ctx.lineTo(fx + 165, VIEW.groundY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(20, 8, 5, 0.45)';
    ctx.fillRect(fx + 6, VIEW.groundY - 2, 32, 4);

    if (f.throwWindup > 0) {
      this.drawPixelGlow(ctx, fx + 40, fy + 20, 14, '#fff4d6', 0.45);
    }

    const img = f.flashTimer > 0 ? frame.flash : frame.normal;
    ctx.drawImage(img, fx, fy);

    if (f.state === FARMER_STATE.stunned) {
      const starX = fx + 16 + Math.round(Math.sin(world.time * 16) * 8);
      this.drawText(ctx, '* STUN *', starX, fy - 14, 9, '#ffca45', 'center');
    } else if (f.state === FARMER_STATE.search) {
      this.drawPanel(ctx, fx + 12, fy - 20, 18, 16, '#4d3210', '#ffca45');
      this.drawText(ctx, '?', fx + 21, fy - 17, 11, '#ffca45', 'center');
    } else if (f.state === FARMER_STATE.lunge || f.spottedFlash > 0 || f.alertLevel > 0.78) {
      this.drawPanel(ctx, fx + 12, fy - 20, 18, 16, '#8f1d14', '#ffca45');
      this.drawText(ctx, '!', fx + 21, fy - 17, 11, '#fff4d6', 'center');
    }
  }

  drawTurkey(ctx, world) {
    const p = world.player;
    const px = Math.round(p.x + p.pepperRecoilX);
    const py = Math.round(p.y);

    if (p.hidden) {
      ctx.fillStyle = '#1c0f0a';
      ctx.fillRect(px + 12, py + 18, 12, 6);
      ctx.fillStyle = '#fff7e0';
      ctx.fillRect(px + 13, py + 19, 4, 4);
      ctx.fillRect(px + 19, py + 19, 4, 4);
      ctx.fillStyle = '#1c0f0a';
      ctx.fillRect(px + 15, py + 20, 2, 2);
      ctx.fillRect(px + 21, py + 20, 2, 2);
      return;
    }

    const shadowScale = clamp(1 - (VIEW.groundY - (py + p.h)) / 180, 0.35, 1);
    ctx.fillStyle = 'rgba(20, 8, 5, 0.42)';
    ctx.fillRect(px + Math.round(18 - 14 * shadowScale), VIEW.groundY - 2, Math.round(28 * shadowScale), 4);

    // 羽毛冲刺流线型速度线（替代生硬方块）
    if (p.dashTimer > 0) {
      ctx.fillStyle = '#fff3a1';
      ctx.fillRect(px - 22, py + 8, 18, 2);
      ctx.fillStyle = '#ffca45';
      ctx.fillRect(px - 30, py + 16, 26, 3);
      ctx.fillStyle = '#ff8a24';
      ctx.fillRect(px - 18, py + 24, 16, 2);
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
    ctx.drawImage(img, px, py);
    ctx.globalAlpha = 1;
  }

  drawPepperWaves(ctx, world) {
    for (let i = 0; i < world.pepperWaves.length; i += 1) {
      const w = world.pepperWaves[i];
      const ratio = w.life / w.maxLife;
      ctx.globalAlpha = ratio;
      ctx.fillStyle = '#ff5238';
      ctx.fillRect(Math.round(w.x), Math.round(w.y + 4), Math.round(w.w * 0.7), w.h - 8);
      ctx.fillStyle = '#fff3a1';
      ctx.fillRect(Math.round(w.x + 4), Math.round(w.y + 8), Math.round(w.w * 0.45), w.h - 16);
    }
    ctx.globalAlpha = 1;
  }

  drawParticlesAndLighting(ctx, world) {
    for (let i = 0; i < world.ambientLeaves.length; i += 1) {
      const l = world.ambientLeaves[i];
      ctx.fillStyle = l.color;
      ctx.fillRect(Math.round(l.x), Math.round(l.y), l.size, l.size);
    }

    // 柔和阶梯圆形像素受光提亮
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
      this.drawText(ctx, pop.text, pop.x, pop.y, Math.round(10 * pop.scale), pop.color, 'left');
    }
    ctx.globalAlpha = 1;
  }

  /** 标题页下方实机跑道剧场（单一干净构图，绝无重影） */
  drawTitleScene(ctx, world) {
    const atlas = this.atlas;
    const bob = Math.round(Math.sin(world.time * 8) * 3);

    // 右侧大烤箱冒烟喷出锯齿像素火舌
    this.drawOvenSmoke(ctx, 578, VIEW.groundY - 48, world.time);
    this.drawPixelFlameJet(ctx, 552, VIEW.groundY - 19, 60, world.time);
    ctx.drawImage(atlas.ovenHot.normal, 548, VIEW.groundY - 48);

    // 空中旋转寒光切肉刀（带红白速度线）
    ctx.fillStyle = 'rgba(255, 82, 56, 0.35)';
    ctx.fillRect(466, VIEW.groundY - 62 + bob, 22, 3);
    ctx.save();
    ctx.translate(454, VIEW.groundY - 58 + bob);
    ctx.rotate(world.time * 6);
    ctx.drawImage(atlas.knifeSpin.normal, -18, -8);
    ctx.restore();

    // 潜行草垛与金色玉米
    ctx.drawImage(atlas.haystack.normal, 368, VIEW.groundY - 36);
    ctx.drawImage(atlas.corn.normal, 314, VIEW.groundY - 72 - bob);

    // 农夫高举切肉刀怒追 + 警报感叹号
    const fFrame = atlas.farmerRun[Math.floor(world.farmer.animTimer) % 2];
    ctx.fillStyle = 'rgba(20, 8, 5, 0.45)';
    ctx.fillRect(102, VIEW.groundY - 2, 32, 4);
    ctx.drawImage(fFrame.normal, 96, VIEW.groundY - 52);
    this.drawPanel(ctx, 108, VIEW.groundY - 72, 18, 16, '#8f1d14', '#ffca45');
    this.drawText(ctx, '!', 117, VIEW.groundY - 69, 11, '#fff4d6', 'center');

    // 主角火鸡腾空疾奔 + 速度线与羽毛
    const tFrame = atlas.turkeyJump;
    ctx.fillStyle = 'rgba(20, 8, 5, 0.35)';
    ctx.fillRect(236, VIEW.groundY - 2, 26, 4);
    ctx.fillStyle = '#ffca45';
    ctx.fillRect(204, VIEW.groundY - 44 - Math.abs(bob), 22, 2);
    ctx.fillStyle = '#fff3a1';
    ctx.fillRect(212, VIEW.groundY - 36 - Math.abs(bob), 16, 2);
    ctx.drawImage(tFrame.normal, 232, VIEW.groundY - 54 - Math.abs(bob));
  }

  drawTitleUi(ctx, world, input, buttons) {
    const atlas = this.atlas;

    // 顶部居中秋日木牌招牌 + 铜铆钉 + 正宗 16-bit 块状像素大标题
    this.drawPanel(ctx, 102, 16, 436, 112, '#2b130a', '#ffca45', '#6e3218', true);
    ctx.drawImage(atlas.relicCorn.normal, 118, 42);
    ctx.drawImage(atlas.relicCorn.normal, 498, 42);

    this.drawPixelLogo(ctx, 'GOBBLE BREAK', VIEW.width * 0.5, 32, 4, '#fff7d1', '#ffca45', '#e8681a');
    this.drawText(ctx, 'THE GREAT THANKSGIVING ESCAPE', VIEW.width * 0.5, 74, 12, '#fff4d6', 'center');
    this.drawText(ctx, 'FARMYARD  ->  SMOKEHOUSE  ->  ROASTING KITCHEN', VIEW.width * 0.5, 96, 10, '#ff9c42', 'center');

    const playBtn = {
      id: 'start',
      x: 174,
      y: 140,
      w: 158,
      h: 36,
      label: '▶ PLAY ESCAPE',
      fill: '#b8321a',
      hoverFill: '#e84a27',
      border: '#ffca45',
      fontSize: 13,
    };
    const endlessBtn = {
      id: 'endless',
      x: 344,
      y: 140,
      w: 134,
      h: 36,
      label: 'ENDLESS RUSH',
      fill: '#4f2814',
      hoverFill: '#7a3f1d',
      border: '#d9881e',
      fontSize: 12,
    };
    buttons.push(playBtn, endlessBtn);
    this.drawButton(ctx, playBtn, input.hoveredButtonId === playBtn.id);
    this.drawButton(ctx, endlessBtn, input.hoveredButtonId === endlessBtn.id);

    this.drawPanel(ctx, 84, 188, 472, 34, 'rgba(28, 12, 7, 0.92)', '#b56e2d', '#472211');
    this.drawText(ctx, 'MOVE: A/D or Arrows   JUMP/GLIDE: Space or LMB   SLIDE/HIDE: S/Down', VIEW.width * 0.5, 194, 9, '#fff4d6', 'center');
    this.drawText(
      ctx,
      `FEATHER DASH: Shift/RMB   PEPPER PARRY: E/F   BEST SCORE: ${world.bestScore}`,
      VIEW.width * 0.5,
      207,
      9,
      '#ffca45',
      'center',
    );
  }

  drawHud(ctx, world, input, buttons) {
    ctx.fillStyle = '#1b0c07';
    ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
    ctx.fillStyle = '#5c2e19';
    ctx.fillRect(0, VIEW.hudHeight - 3, VIEW.width, 2);
    ctx.fillStyle = '#ffca45';
    ctx.fillRect(0, VIEW.hudHeight - 1, VIEW.width, 1);

    for (let i = 0; i < world.player.maxLives; i += 1) {
      const heart = i < world.player.lives ? this.atlas.heartFull.normal : this.atlas.heartEmpty.normal;
      ctx.drawImage(heart, 8 + i * 22, 6);
    }

    const dashReadyRatio = 1 - clamp(world.player.dashCooldown / PHYSICS.dashCooldown, 0, 1);
    this.drawText(ctx, 'DASH', 8, 25, 9, '#f2ddb0', 'left');
    ctx.fillStyle = '#381a0c';
    ctx.fillRect(38, 26, 62, 8);
    ctx.fillStyle = dashReadyRatio >= 0.99 ? '#ffca45' : '#e85d1a';
    ctx.fillRect(39, 27, Math.round(60 * dashReadyRatio), 6);

    this.drawText(ctx, `PEP:${world.player.pepperCharges}`, 106, 25, 9, '#ff7b3b', 'left');

    const stageLabel = `STAGE ${world.stage.id + 1}: ${world.stage.name}`;
    this.drawText(ctx, stageLabel, VIEW.width * 0.5, 4, 10, world.stage.accent, 'center');

    const barX = 186;
    const barY = 20;
    const barW = 268;
    const barH = 12;
    const progress = clamp((world.distanceMeters % (world.endlessMode ? GOAL_DISTANCE : GOAL_DISTANCE + 0.01)) / GOAL_DISTANCE, 0, 1);
    ctx.fillStyle = '#2e160d';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = '#ffca45';
    ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * progress), barH - 2);
    ctx.fillStyle = '#1b0c07';
    ctx.fillRect(barX + Math.round(barW / 3), barY, 2, barH);
    ctx.fillRect(barX + Math.round((barW * 2) / 3), barY, 2, barH);
    this.drawText(
      ctx,
      `${Math.floor(world.distanceMeters)}m / ${GOAL_DISTANCE}m`,
      VIEW.width * 0.5,
      21,
      9,
      '#fff4d6',
      'center',
    );

    this.drawText(ctx, `SCORE ${String(Math.floor(world.score)).padStart(5, '0')}`, VIEW.width - 68, 6, 11, '#ffca45', 'right');
    const subStatus = world.combo > 1 ? `COMBO x${world.combo}  RELICS ${world.relicsCollected}/3` : `CORN ${world.cornCount}  RELICS ${world.relicsCollected}/3`;
    this.drawText(ctx, subStatus, VIEW.width - 68, 23, 9, world.combo > 1 ? '#4cc968' : '#f2ddb0', 'right');

    const muteBtn = {
      id: 'mute',
      x: VIEW.width - 60,
      y: 7,
      w: 24,
      h: 24,
      label: world.audio.muted ? 'X' : '♪',
      fill: '#472211',
      hoverFill: '#7a3f1d',
      border: '#d9881e',
      fontSize: 11,
    };
    const pauseBtn = {
      id: 'pause',
      x: VIEW.width - 32,
      y: 7,
      w: 24,
      h: 24,
      label: '||',
      fill: '#472211',
      hoverFill: '#7a3f1d',
      border: '#d9881e',
      fontSize: 10,
    };
    buttons.push(muteBtn, pauseBtn);
    this.drawButton(ctx, muteBtn, input.hoveredButtonId === muteBtn.id);
    this.drawButton(ctx, pauseBtn, input.hoveredButtonId === pauseBtn.id);

    if (world.stageBannerTimer > 0 && world.screen === GAME_SCREEN.playing) {
      const alpha = clamp(world.stageBannerTimer / 0.6, 0, 1);
      ctx.globalAlpha = alpha;
      this.drawPanel(ctx, VIEW.width * 0.5 - 134, 54, 268, 28, '#2e160d', world.stage.accent);
      this.drawText(ctx, `STAGE ${world.stage.id + 1}: ${world.stage.name}`, VIEW.width * 0.5, 62, 12, '#fff4d6', 'center');
      ctx.globalAlpha = 1;
    }
  }

  drawPauseOverlay(ctx, input, buttons) {
    ctx.fillStyle = 'rgba(18, 8, 5, 0.65)';
    ctx.fillRect(0, VIEW.hudHeight, VIEW.width, VIEW.height - VIEW.hudHeight);
    this.drawPanel(ctx, 204, 112, 232, 136, '#2b130a', '#ffca45', '#5c2e19', true);
    this.drawPixelLogo(ctx, 'PAUSED', VIEW.width * 0.5, 126, 3, '#fff7d1', '#ffca45', '#d9881e');

    const resumeBtn = {
      id: 'resume',
      x: 238,
      y: 164,
      w: 164,
      h: 30,
      label: 'RESUME [P]',
      fill: '#2e7d3b',
      hoverFill: '#3fa64f',
      border: '#ffca45',
      fontSize: 12,
    };
    const titleBtn = {
      id: 'title',
      x: 238,
      y: 202,
      w: 164,
      h: 28,
      label: 'TITLE MENU',
      fill: '#5c2e19',
      hoverFill: '#8a4a24',
      border: '#d9881e',
      fontSize: 11,
    };
    buttons.push(resumeBtn, titleBtn);
    this.drawButton(ctx, resumeBtn, input.hoveredButtonId === resumeBtn.id);
    this.drawButton(ctx, titleBtn, input.hoveredButtonId === titleBtn.id);
  }

  drawEndOverlay(ctx, world, input, buttons) {
    const escaped = world.screen === GAME_SCREEN.escaped;
    ctx.fillStyle = 'rgba(16, 7, 4, 0.56)';
    ctx.fillRect(0, VIEW.hudHeight, VIEW.width, VIEW.height - VIEW.hudHeight);

    const borderColor = escaped ? '#4cc968' : '#ff5238';
    this.drawPanel(ctx, 124, 52, 392, 198, '#2b130a', borderColor, '#5c2e19', true);

    ctx.drawImage(escaped ? this.atlas.turkeyJump.normal : this.atlas.turkeyStunned.normal, 140, 62);
    ctx.drawImage(escaped ? this.atlas.relicCorn.normal : this.atlas.knifeSpin.normal, 464, 72);

    this.drawPixelLogo(
      ctx,
      escaped ? 'ESCAPED!' : 'CAUGHT!',
      VIEW.width * 0.5,
      66,
      3,
      escaped ? '#d8ffdf' : '#ffd1c7',
      escaped ? '#4cc968' : '#ff5c47',
      escaped ? '#227a39' : '#b82518',
    );
    this.drawText(
      ctx,
      escaped ? 'Barnaby broke out of the Roasting Kitchen alive!' : world.caughtReason || 'Farmer Ezekiel got you!',
      VIEW.width * 0.5,
      96,
      10,
      '#fff4d6',
      'center',
    );

    const stats = [
      { label: 'FINAL SCORE', value: String(Math.floor(world.score)), color: '#ffca45' },
      { label: 'DISTANCE', value: `${Math.floor(world.distanceMeters)}m / ${GOAL_DISTANCE}m`, color: '#69c2e8' },
      { label: 'CLOSE CALLS / PARRY', value: `${world.closeCalls} / ${world.parries}`, color: '#ff9c42' },
      { label: 'ESCAPE GRADE', value: `RANK ${world.getGrade()} (BEST ${world.bestScore})`, color: '#4cc968' },
    ];
    for (let i = 0; i < stats.length; i += 1) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const sx = 144 + col * 180;
      const sy = 114 + row * 38;
      this.drawPanel(ctx, sx, sy, 172, 32, '#3d1c10', '#8a4a24', '#3d1c10');
      this.drawText(ctx, stats[i].label, sx + 86, sy + 4, 8, '#f2ddb0', 'center');
      this.drawText(ctx, stats[i].value, sx + 86, sy + 16, 11, stats[i].color, 'center');
    }

    const restartBtn = {
      id: 'restart',
      x: 154,
      y: 200,
      w: 162,
      h: 36,
      label: '↻ PLAY AGAIN [R]',
      fill: escaped ? '#2e7d3b' : '#b8321a',
      hoverFill: escaped ? '#3fa64f' : '#e84a27',
      border: '#ffca45',
      fontSize: 12,
    };
    const titleBtn = {
      id: 'title',
      x: 328,
      y: 200,
      w: 158,
      h: 36,
      label: 'TITLE MENU',
      fill: '#4f2814',
      hoverFill: '#7a3f1d',
      border: '#d9881e',
      fontSize: 12,
    };
    buttons.push(restartBtn, titleBtn);
    this.drawButton(ctx, restartBtn, input.hoveredButtonId === restartBtn.id);
    this.drawButton(ctx, titleBtn, input.hoveredButtonId === titleBtn.id);
  }
}
