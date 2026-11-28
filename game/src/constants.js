/**
 * 游戏核心常量、秋日像素调色板、物理参数与三阶段关卡平衡配置。
 */
export const VIEW = Object.freeze({
  width: 640,
  height: 360,
  scale: 2,
  canvasWidth: 1280,
  canvasHeight: 720,
  groundY: 304,
  hudHeight: 42,
});

export const FIXED_DT = 1 / 60;

export const PHYSICS = Object.freeze({
  gravity: 1120,
  glideGravity: 390,
  jumpVelocity: -392,
  doubleJumpVelocity: -348,
  baseRunSpeed: 162,
  maxRunSpeed: 238,
  playerMoveAccel: 1450,
  playerMoveDrag: 1280,
  playerMaxOffsetVx: 148,
  coyoteTime: 0.11,
  jumpBufferTime: 0.12,
  slideDuration: 0.56,
  dashDuration: 0.22,
  dashSpeedBoost: 205,
  dashCooldown: 2.35,
  pepperCooldown: 3.1,
  invulnDuration: 1.35,
  closeCallPadding: 20,
});

export const GOAL_DISTANCE = 1200; // meters: 0-400 Farmyard, 400-800 Barn, 800-1200 Kitchen
export const PIXELS_PER_METER = 14.5;

export const GAME_SCREEN = Object.freeze({
  title: 'title',
  playing: 'playing',
  paused: 'paused',
  caught: 'caught',
  escaped: 'escaped',
});

export const STAGES = Object.freeze([
  {
    id: 0,
    key: 'farmyard',
    name: 'AUTUMN FARMYARD',
    shortName: 'FARMYARD',
    startMeters: 0,
    endMeters: 400,
    speedMultiplier: 1.0,
    knifeInterval: 2.45,
    ovenChance: 0.24,
    skyTop: '#2f1938',
    skyMid: '#9a3f28',
    skyLow: '#e88b35',
    horizonGlow: '#ffd478',
    hillFar: '#59292b',
    hillNear: '#7d3822',
    groundTop: '#8f4d21',
    groundMid: '#5c2f16',
    groundDark: '#361a0c',
    grassEdge: '#c97828',
    accent: '#ffba42',
    ambientDarkness: 0.04,
  },
  {
    id: 1,
    key: 'barn',
    name: 'TWILIGHT SMOKEHOUSE',
    shortName: 'BARN',
    startMeters: 400,
    endMeters: 800,
    speedMultiplier: 1.16,
    knifeInterval: 1.95,
    ovenChance: 0.36,
    skyTop: '#1c1229',
    skyMid: '#4c2130',
    skyLow: '#9c4328',
    horizonGlow: '#f29f46',
    hillFar: '#31171f',
    hillNear: '#47211a',
    groundTop: '#7a4525',
    groundMid: '#4a2614',
    groundDark: '#261209',
    grassEdge: '#a66230',
    accent: '#ff8a3d',
    ambientDarkness: 0.22,
  },
  {
    id: 2,
    key: 'kitchen',
    name: 'ROASTING KITCHEN',
    shortName: 'KITCHEN',
    startMeters: 800,
    endMeters: 1200,
    speedMultiplier: 1.32,
    knifeInterval: 1.52,
    ovenChance: 0.54,
    skyTop: '#29100e',
    skyMid: '#591c15',
    skyLow: '#8f2e1c',
    horizonGlow: '#ff7b3b',
    hillFar: '#3d1712',
    hillNear: '#572219',
    groundTop: '#b08b63',
    groundMid: '#7d5b3e',
    groundDark: '#472d1c',
    grassEdge: '#e6c89e',
    accent: '#ff5238',
    ambientDarkness: 0.16,
  },
]);

export const PALETTE = Object.freeze({
  cream: '#fff4d6',
  parchment: '#f2ddb0',
  parchmentDark: '#c9a36b',
  woodDark: '#2e160d',
  woodMid: '#5c2e19',
  woodLight: '#8a4a24',
  gold: '#ffca45',
  goldDeep: '#d4861e',
  crimson: '#d93829',
  crimsonBright: '#ff5c47',
  emerald: '#4cc968',
  skyBlue: '#69c2e8',
  steelLight: '#eef5fa',
  steelMid: '#a7bac7',
  steelDark: '#4c5c69',
  emberHot: '#fff3a1',
  emberMid: '#ff8a24',
  emberDeep: '#cf3419',
  gravy: '#6b3614',
});

export function getStageForMeters(meters) {
  if (meters >= STAGES[2].startMeters) return STAGES[2];
  if (meters >= STAGES[1].startMeters) return STAGES[1];
  return STAGES[0];
}
