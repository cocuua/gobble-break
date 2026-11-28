/**
 * 模块化像素界面与字体绘制器（标题封面、实机 HUD、暂停菜单、双结局结算卡）。
 * 专注封面视觉冲击力与缩略图级高可读性：紧凑木牌标题让出下方 60% 舞台展示火鸡追逐大片，
 * 结算弹窗悬停中上部以完整露出下方的对峙瞬间。
 */
import { GAME_SCREEN, GOAL_DISTANCE, PHYSICS, VIEW } from './constants.js';
import { clamp } from './rng.js';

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

export function drawPixelLogo(ctx, text, centerX, topY, unit = 4, topColor = '#fff7d1', midColor = '#ffca45', botColor = '#e8681a') {
  const chars = text.toUpperCase().split('');
  let totalCols = 0;
  for (let i = 0; i < chars.length; i += 1) {
    const g = PIXEL_FONT_5X7[chars[i]] || PIXEL_FONT_5X7[' '];
    totalCols += g[0].length + (i < chars.length - 1 ? 1 : 0);
  }
  const startX = Math.round(centerX - (totalCols * unit) * 0.5);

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

export function drawPanel(ctx, x, y, w, h, fill = '#2e160d', border = '#ffca45', inner = '#5c2e19', rivets = false) {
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

export function drawText(ctx, text, x, y, size = 12, color = '#fff4d6', align = 'left', shadow = '#180905') {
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

export function drawButton(ctx, btn, hovered) {
  const fill = hovered ? btn.hoverFill : btn.fill;
  const border = hovered ? '#fff4d6' : btn.border;
  const offsetY = hovered ? -1 : 0;
  drawPanel(ctx, btn.x, btn.y + offsetY, btn.w, btn.h, fill, border, btn.inner || fill);
  ctx.fillStyle = 'rgba(255, 244, 214, 0.25)';
  ctx.fillRect(btn.x + 4, btn.y + 4 + offsetY, btn.w - 8, 2);
  drawText(
    ctx,
    btn.label,
    btn.x + btn.w * 0.5,
    btn.y + Math.floor((btn.h - (btn.fontSize || 13)) * 0.5) + offsetY,
    btn.fontSize || 13,
    hovered ? '#ffffff' : btn.textColor || '#fff4d6',
    'center',
  );
}

export function drawTitleUi(ctx, atlas, world, input, buttons) {
  // 紧凑上置招牌，给下方农夫追鸡+喷火烤箱+飞刀剧场腾出超大视觉空间
  drawPanel(ctx, 108, 12, 424, 92, '#2b130a', '#ffca45', '#6e3218', true);
  ctx.drawImage(atlas.relicCorn.normal, 124, 34);
  ctx.drawImage(atlas.relicCorn.normal, 492, 34);

  drawPixelLogo(ctx, 'GOBBLE BREAK', VIEW.width * 0.5, 24, 4, '#fff7d1', '#ffca45', '#e8681a');
  drawText(ctx, 'THE GREAT TURKEY ESCAPE · 3 STAGES · STEALTH & PARRY', VIEW.width * 0.5, 64, 11, '#fff4d6', 'center');
  drawText(ctx, 'OUTRUN FARMER EZEKIEL · DODGE OVENS & KNIVES · BREAK FREE!', VIEW.width * 0.5, 82, 9.5, '#ff9c42', 'center');

  const playBtn = {
    id: 'start',
    x: 174,
    y: 114,
    w: 158,
    h: 34,
    label: '▶ PLAY ESCAPE',
    fill: '#b8321a',
    hoverFill: '#e84a27',
    border: '#ffca45',
    fontSize: 13,
  };
  const endlessBtn = {
    id: 'endless',
    x: 344,
    y: 114,
    w: 134,
    h: 34,
    label: 'ENDLESS RUSH',
    fill: '#4f2814',
    hoverFill: '#7a3f1d',
    border: '#d9881e',
    fontSize: 12,
  };
  buttons.push(playBtn, endlessBtn);
  drawButton(ctx, playBtn, input.hoveredButtonId === playBtn.id);
  drawButton(ctx, endlessBtn, input.hoveredButtonId === endlessBtn.id);

  drawPanel(ctx, 84, 155, 472, 32, 'rgba(28, 12, 7, 0.92)', '#b56e2d', '#472211');
  drawText(ctx, 'MOVE: A/D or Arrows   JUMP/GLIDE: Space/LMB   SLIDE/HIDE: S/Down', VIEW.width * 0.5, 160, 9, '#fff4d6', 'center');
  drawText(
    ctx,
    `FEATHER DASH: Shift/RMB   PEPPER PARRY: E/F   BEST: ${world.bestScore}`,
    VIEW.width * 0.5,
    172,
    9,
    '#ffca45',
    'center',
  );
}

export function drawHud(ctx, atlas, world, input, buttons) {
  ctx.fillStyle = '#1b0c07';
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
  ctx.fillStyle = '#5c2e19';
  ctx.fillRect(0, VIEW.hudHeight - 3, VIEW.width, 2);
  ctx.fillStyle = '#ffca45';
  ctx.fillRect(0, VIEW.hudHeight - 1, VIEW.width, 1);

  for (let i = 0; i < world.player.maxLives; i += 1) {
    const heart = i < world.player.lives ? atlas.heartFull.normal : atlas.heartEmpty.normal;
    ctx.drawImage(heart, 8 + i * 22, 6);
  }

  const dashReadyRatio = 1 - clamp(world.player.dashCooldown / PHYSICS.dashCooldown, 0, 1);
  drawText(ctx, 'DASH', 8, 25, 9, '#f2ddb0', 'left');
  ctx.fillStyle = '#381a0c';
  ctx.fillRect(38, 26, 62, 8);
  ctx.fillStyle = dashReadyRatio >= 0.99 ? '#ffca45' : '#e85d1a';
  ctx.fillRect(39, 27, Math.round(60 * dashReadyRatio), 6);

  drawText(ctx, `PEP:${world.player.pepperCharges}`, 106, 25, 9, '#ff7b3b', 'left');

  const stageLabel = `STAGE ${world.stage.id + 1}: ${world.stage.name}`;
  drawText(ctx, stageLabel, VIEW.width * 0.5, 4, 10, world.stage.accent, 'center');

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
  drawText(ctx, `${Math.floor(world.distanceMeters)}m / ${GOAL_DISTANCE}m`, VIEW.width * 0.5, 21, 9, '#fff4d6', 'center');

  drawText(ctx, `SCORE ${String(Math.floor(world.score)).padStart(5, '0')}`, VIEW.width - 68, 6, 11, '#ffca45', 'right');
  const subStatus = world.combo > 1 ? `COMBO x${world.combo}  RELICS ${world.relicsCollected}/3` : `CORN ${world.cornCount}  RELICS ${world.relicsCollected}/3`;
  drawText(ctx, subStatus, VIEW.width - 68, 23, 9, world.combo > 1 ? '#4cc968' : '#f2ddb0', 'right');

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
  drawButton(ctx, muteBtn, input.hoveredButtonId === muteBtn.id);
  drawButton(ctx, pauseBtn, input.hoveredButtonId === pauseBtn.id);

  if (world.stageBannerTimer > 0 && world.screen === GAME_SCREEN.playing) {
    const alpha = clamp(world.stageBannerTimer / 0.6, 0, 1);
    ctx.globalAlpha = alpha;
    drawPanel(ctx, VIEW.width * 0.5 - 134, 54, 268, 28, '#2e160d', world.stage.accent);
    drawText(ctx, `STAGE ${world.stage.id + 1}: ${world.stage.name}`, VIEW.width * 0.5, 62, 12, '#fff4d6', 'center');
    ctx.globalAlpha = 1;
  }
}

export function drawPauseOverlay(ctx, input, buttons) {
  ctx.fillStyle = 'rgba(18, 8, 5, 0.65)';
  ctx.fillRect(0, VIEW.hudHeight, VIEW.width, VIEW.height - VIEW.hudHeight);
  drawPanel(ctx, 204, 112, 232, 136, '#2b130a', '#ffca45', '#5c2e19', true);
  drawPixelLogo(ctx, 'PAUSED', VIEW.width * 0.5, 126, 3, '#fff7d1', '#ffca45', '#d9881e');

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
  drawButton(ctx, resumeBtn, input.hoveredButtonId === resumeBtn.id);
  drawButton(ctx, titleBtn, input.hoveredButtonId === titleBtn.id);
}

export function drawEndOverlay(ctx, atlas, world, input, buttons) {
  const escaped = world.screen === GAME_SCREEN.escaped;
  ctx.fillStyle = 'rgba(16, 7, 4, 0.42)';
  ctx.fillRect(0, VIEW.hudHeight, VIEW.width, VIEW.height - VIEW.hudHeight);

  const borderColor = escaped ? '#4cc968' : '#ff5238';
  // 放在中上部 (y=42..212)，完整露出下方地面与火鸡/农夫/大烤箱的戏剧瞬间！
  drawPanel(ctx, 132, 42, 376, 170, '#2b130a', borderColor, '#5c2e19', true);

  ctx.drawImage(escaped ? atlas.turkeyJump.normal : atlas.turkeyStunned.normal, 144, 46);
  ctx.drawImage(escaped ? atlas.relicCorn.normal : atlas.knifeSpin.normal, 456, 56);

  drawPixelLogo(
    ctx,
    escaped ? 'ESCAPED!' : 'CAUGHT!',
    VIEW.width * 0.5,
    51,
    3,
    escaped ? '#e8ffed' : '#fff2ee',
    escaped ? '#69eb87' : '#ff7b66',
    escaped ? '#2da84b' : '#e63b29',
  );
  drawText(
    ctx,
    escaped ? 'Barnaby broke out of the Roasting Kitchen alive!' : world.caughtReason || 'Farmer Ezekiel got you!',
    VIEW.width * 0.5,
    78,
    9.5,
    '#fff4d6',
    'center',
  );

  const stats = [
    { label: 'SCORE', value: String(Math.floor(world.score)), color: '#ffca45' },
    { label: 'DISTANCE', value: `${Math.floor(world.distanceMeters)}m / ${GOAL_DISTANCE}m`, color: '#69c2e8' },
    { label: 'CLOSE / PARRY', value: `${world.closeCalls} / ${world.parries}`, color: '#ff9c42' },
    { label: 'GRADE', value: `RANK ${world.getGrade()} (BEST ${world.bestScore})`, color: '#4cc968' },
  ];
  for (let i = 0; i < stats.length; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = 148 + col * 176;
    const sy = 95 + row * 33;
    drawPanel(ctx, sx, sy, 168, 28, '#3d1c10', '#8a4a24', '#3d1c10');
    drawText(ctx, stats[i].label, sx + 84, sy + 3, 7.5, '#f2ddb0', 'center');
    drawText(ctx, stats[i].value, sx + 84, sy + 13, 10, stats[i].color, 'center');
  }

  const restartBtn = {
    id: 'restart',
    x: 158,
    y: 169,
    w: 158,
    h: 32,
    label: '↻ PLAY AGAIN [R]',
    fill: escaped ? '#2e7d3b' : '#b8321a',
    hoverFill: escaped ? '#3fa64f' : '#e84a27',
    border: '#ffca45',
    fontSize: 12,
  };
  const titleBtn = {
    id: 'title',
    x: 328,
    y: 169,
    w: 154,
    h: 32,
    label: 'TITLE MENU',
    fill: '#4f2814',
    hoverFill: '#7a3f1d',
    border: '#d9881e',
    fontSize: 12,
  };
  buttons.push(restartBtn, titleBtn);
  drawButton(ctx, restartBtn, input.hoveredButtonId === restartBtn.id);
  drawButton(ctx, titleBtn, input.hoveredButtonId === titleBtn.id);
}
