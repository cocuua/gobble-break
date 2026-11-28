/**
 * 原创 16-bit 像素精灵表编译器。
 * 所有角色、道具、农夫与障碍均由精细点阵图编译到离屏 Canvas 缓存，
 * 并预生成纯白受击闪白（hit-flash）变体，确保像素锐利、零外链请求。
 */

const SPRITE_COLORS = {
  '.': null,
  k: '#1c0f0a', // 深轮廓线
  w: '#fff7e0', // 暖高光白
  c: '#f2d39c', // 奶油/草帽亮色
  y: '#ffca45', // 金黄/喙/玉米
  g: '#d9881e', // 琥珀金
  o: '#e85d1a', // 南瓜橙/尾羽
  r: '#cf2b23', // 火鸡肉垂/红格子衫
  R: '#ff5238', // 亮红火焰/警报
  b: '#7a3f1d', // 火鸡深棕羽
  B: '#a65c29', // 火鸡暖棕羽
  d: '#472211', // 暗褐木/影
  t: '#c78a52', // 浅木/皮肤影
  s: '#f5be8e', // 农夫肤色
  p: '#364d73', // 背带牛仔蓝
  P: '#5171a3', // 牛仔高光蓝
  m: '#d6e3eb', // 刀刃亮银
  M: '#899ca8', // 刀刃暗银
  n: '#42525e', // 铸铁灰
  e: '#45b557', // 玉米叶绿
  E: '#256e35', // 暗叶绿
  f: '#fff4a3', // 烈焰核心黄
  h: '#e0a943', // 干草金
  H: '#9e6722', // 干草暗纹
};

function compileGrid(grid, pixelScale = 2, flashWhite = false) {
  const rows = grid.length;
  const cols = grid[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = cols * pixelScale;
  canvas.height = rows * pixelScale;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  for (let r = 0; r < rows; r += 1) {
    const line = grid[r];
    for (let c = 0; c < cols; c += 1) {
      const ch = line[c];
      const color = SPRITE_COLORS[ch];
      if (!color) continue;
      ctx.fillStyle = flashWhite ? '#fffdf5' : color;
      ctx.fillRect(c * pixelScale, r * pixelScale, pixelScale, pixelScale);
    }
  }
  return canvas;
}

function makePair(grid, scale = 2) {
  return {
    normal: compileGrid(grid, scale, false),
    flash: compileGrid(grid, scale, true),
    w: grid[0].length * scale,
    h: grid.length * scale,
  };
}

// =========================================================================
// 火鸡主角 Barnaby（18x18 点阵，2x -> 36x36px）
// =========================================================================
const TURKEY_RUN_1 = [
  '.....kk...........',
  '...kkyyk....kkk...',
  '..kyoorrk..kBBbk..',
  '.koorbbbk.kBwkBbk.',
  '.korbBBbkkBwkBBbk.',
  '.koybBBBbbBBBBkyyk',
  '.kkobBBBBBBBBBkyyk',
  '..kbbBBBBBBBBkrrk.',
  '..kdbBBBBBBBBkrrk.',
  '...kdbBBBBBBbkRk..',
  '...kkdbBBBBbkk....',
  '.....kddbbddk.....',
  '......kk..kk......',
  '.....kyk...kyk....',
  '....kyk.....kyk...',
  '...kyyk.....kgyk..',
  '....kk.......kk...',
  '..................',
];

const TURKEY_RUN_2 = [
  '....kk............',
  '..kkyyk.....kkk...',
  '.kyoorrk...kBBbk..',
  '.koorbbbk.kBwkBbk.',
  '.korbBBbkkBwkBBbk.',
  '.koybBBBbbBBBBkyyk',
  '.kkobBBBBBBBBBkyyk',
  '..kbbBBBBBBBBkrrk.',
  '..kdbBBBBBBBBkrrk.',
  '...kdbBBBBBBbkRk..',
  '...kkdbBBBBbkk....',
  '.....kddbbddk.....',
  '.......kkkk.......',
  '......kykyk.......',
  '......kyk.kyk.....',
  '.....kgyk..kyk....',
  '......kk....kk....',
  '..................',
];

const TURKEY_JUMP = [
  '...kkk............',
  '..kyoyk.....kkk...',
  '.kyoorrk...kBBbk..',
  'koorbbbbk.kBwkBbk.',
  'korbBBBBkkBwkBBbk.',
  'koybBBBBbbBBBBkyyk',
  '.kkbBBBBBBBBBBkyyk',
  '..kbbBBBBBBBBkrrk.',
  '.kwwBBBBBBBBBkrrk.',
  '.kBBBBBBBBBBbkRk..',
  '..kkdbBBBBbkk.....',
  '....kkddddkk......',
  '....kyk..kyk......',
  '...kyk....kyk.....',
  '....k......k......',
  '..................',
  '..................',
  '..................',
];

const TURKEY_SLIDE = [
  '..................',
  '..................',
  '..................',
  '..................',
  '..................',
  '..................',
  '....kkk...........',
  '..kkyoyk....kkk...',
  '.kyorbbbk..kBBbk..',
  'korbBBBBbkkBwkBbk.',
  'koybBBBBBBbBBBBkyk',
  '.kkbBBBBBBBBBBBkyk',
  '..kddBBBBBBBBkrrk.',
  '...kkddddddddkRk..',
  '.....kyykkkyyk....',
  '......kk...kk.....',
  '..................',
  '..................',
];

const TURKEY_STUNNED = [
  '...k.y.k....y.k...',
  '....kkk.....kkk...',
  '..kyoorrk..kBBbk..',
  '.koorbbbk.kBkkBbk.',
  '.korbBBbkkBkBkBBk.',
  '.koybBBBbbBBBBkyyk',
  '.kkobBBBBBBBBBkyyk',
  '..kbbBBBBBBBBkrrk.',
  '..kdbBBBBBBBBkrrk.',
  '...kdbBBBBBBbkRk..',
  '...kkdbBBBBbkk....',
  '.....kddbbddk.....',
  '......k..k........',
  '.....kyk.kyk......',
  '....kyyk.kyyk.....',
  '.....kk...kk......',
  '..................',
  '..................',
];

// =========================================================================
// 农夫 Ezekiel（农场草帽版 + 厨房厨师帽版，22x28 点阵，2x -> 44x56px）
// =========================================================================
const FARMER_RUN_1 = [
  '......kkkkkkkk........',
  '.....kcccccccck.......',
  '....kcchhhhcccck......',
  '..kkkrrrrrrrrrrkkk....',
  '.kcccccccccccccccck...',
  '..kkkkksssssskkkkk....',
  '.....kssskskssk.......',
  '.....kssssssssk.......',
  '.....ksddddddsk.......',
  '.....kddddddddk.......',
  '....kkddrrrrddkk..kmk.',
  '...krrkrrddrrkrrkkmmk.',
  '..krrrkrpddprkrrkmmmk.',
  '..kddrkppppppkddkmmmk.',
  '..krrskpPppPpksskMmk..',
  '...kkskppppppkskkdk...',
  '.....kpppyypppk.kdk...',
  '.....kppppppppk.......',
  '.....kppppppppk.......',
  '.....kpppkkpppk.......',
  '....kpppk..kpppk......',
  '...kpppk....kpppk.....',
  '...kdddk....kdddk.....',
  '..kddddk....kddddk....',
  '..kkkkkk....kkkkkk....',
  '......................',
  '......................',
  '......................',
];

const FARMER_RUN_2 = [
  '......................',
  '......kkkkkkkk........',
  '.....kcccccccck.......',
  '....kcchhhhcccck......',
  '..kkkrrrrrrrrrrkkk....',
  '.kcccccccccccccccck...',
  '..kkkkksssssskkkkk....',
  '.....kssskskssk.......',
  '.....kssssssssk.......',
  '.....ksddddddsk.......',
  '.....kddddddddk...kmk.',
  '....kkddrrrrddkk.kmmk.',
  '...krrkrrddrrkrrkmmmk.',
  '..krrrkrpddprkrrkmmmk.',
  '..kddrkppppppkddkMmk..',
  '...ksskppppppksskdk...',
  '.....kpppyypppk.kdk...',
  '.....kppppppppk.......',
  '.....kppppppppk.......',
  '......kppkkppk........',
  '......kppkkppk........',
  '.....kpppk.kppk.......',
  '.....kdddk.kdddk......',
  '....kddddk..kdddk.....',
  '....kkkkkk..kkkkk.....',
  '......................',
  '......................',
  '......................',
];

const CHEF_RUN_1 = [
  '.....kkk.kkk.kkk......',
  '....kwwwkwwwkwwwk.....',
  '...kwwwwwwwwwwwwwk....',
  '...kwwcwwwwwwcwwwk....',
  '....kwwwwwwwwwwwk.....',
  '....krrrrrrrrrrrk.....',
  '.....kssskskssk.......',
  '.....kssssssssk.......',
  '.....ksddddddsk.......',
  '.....kddddddddk.......',
  '....kkddwwwwddkk..kmk.',
  '...kwwkwwkkwwkwwkkmmk.',
  '..kwwwkwwwwwwkwwkmmmk.',
  '..kwwckwwrrwwkcckmmmk.',
  '..kwwskwwrrwwksskMmk..',
  '...kkskwwwwwwkskkdk...',
  '.....kwwwwwwwwk.kdk...',
  '.....kwwcwwcwwk.......',
  '.....kppppppppk.......',
  '.....kpppkkpppk.......',
  '....kpppk..kpppk......',
  '...kpppk....kpppk.....',
  '...kdddk....kdddk.....',
  '..kddddk....kddddk....',
  '..kkkkkk....kkkkkk....',
  '......................',
  '......................',
  '......................',
];

const CHEF_RUN_2 = [
  '......................',
  '.....kkk.kkk.kkk......',
  '....kwwwkwwwkwwwk.....',
  '...kwwwwwwwwwwwwwk....',
  '...kwwcwwwwwwcwwwk....',
  '....kwwwwwwwwwwwk.....',
  '....krrrrrrrrrrrk.....',
  '.....kssskskssk.......',
  '.....kssssssssk.......',
  '.....ksddddddsk.......',
  '.....kddddddddk...kmk.',
  '....kkddwwwwddkk.kmmk.',
  '...kwwkwwkkwwkwwkmmmk.',
  '..kwwwkwwwwwwkwwkmmmk.',
  '..kwwckwwrrwwkcckMmk..',
  '...ksskwwwwwwksskdk...',
  '.....kwwwwwwwwk.kdk...',
  '.....kwwcwwcwwk.......',
  '.....kppppppppk.......',
  '......kppkkppk........',
  '......kppkkppk........',
  '.....kpppk.kppk.......',
  '.....kdddk.kdddk......',
  '....kddddk..kdddk.....',
  '....kkkkkk..kkkkk.....',
  '......................',
  '......................',
  '......................',
];

// =========================================================================
// 砖砌烤箱（28x24 点阵，2x -> 56x48px，冷/蓄力/烈焰三态）
// =========================================================================
const OVEN_IDLE = [
  '.............kkkkkk.........',
  '.............knMMnk.........',
  '.............knnnnk.........',
  '....kkkkkkkkkknnnnkkkkkk....',
  '...krrrrrrrrkrrrrrkrbrrrk...',
  '..krrkrrrkrrrkrrrkrrrkrrrk..',
  '..krrrrrrrrrrrrrrrrrrrrrrk..',
  '..kddkdddkdddkdddkdddkdddk..',
  '..krrrkrrrrrrrrrrrrrrkrrrk..',
  '..krrk.kkkkkkkkkkkkkk.krrk..',
  '..krrk.knnnnnnnnnnnnk.krrk..',
  '..kddk.knndddddddnnnk.kddk..',
  '..krrk.knddrrrrrrddnk.krrk..',
  '..krrk.kndrooooorrknk.krrk..',
  '..krrk.knnnnnnnnnnnnk.krrk..',
  '..kddk.kndrooyyoorndk.kddk..',
  '..krrk.kndrooyyoorndk.krrk..',
  '..krrk.knnnnnnnnnnnnk.krrk..',
  '..krrk.knMMnnnnnnMMnk.krrk..',
  '..kddk.kkkkkkkkkkkkkk.kddk..',
  '..krrrrrrrrrrrrrrrrrrrrrrk..',
  '.kddddddddddddddddddddddddk.',
  '.knnnnnnnnnnnnnnnnnnnnnnnnk.',
  '.kkkkkkkkkkkkkkkkkkkkkkkkkk.',
];

const OVEN_HOT = [
  '............kkfookk.........',
  '.............knMMnk.........',
  '.............knnnnk.........',
  '....kkkkkkkkkknnnnkkkkkk....',
  '...kRRRRRRRRkRRRRRkRRRRRk...',
  '..kRRkRRRkRRRkRRRkRRRkRRRk..',
  '..krrrrrrrrrrrrrrrrrrrrrrk..',
  '..kddkdddkdddkdddkdddkdddk..',
  '..krrrkrrrrrrrrrrrrrrkrrrk..',
  '..krrk.kkkkkkkkkkkkkk.krrk..',
  '..krrk.knnnnnnnnnnnnk.krrk..',
  '..kddk.knoooyyyyoooonk.ddk..',
  '..krrk.knoyyffffyyoonk.rrk..',
  '..krrk.knoyffffffyoonk.rrk..',
  '..krrk.knnnnnnnnnnnnk.krrk..',
  '..kddk.knoyffffffyoonk.ddk..',
  '..krrk.knoooyyyyoooonk.rrk..',
  '..krrk.knnnnnnnnnnnnk.krrk..',
  '..krrk.knMMnnnnnnMMnk.krrk..',
  '..kddk.kkkkkkkkkkkkkk.kddk..',
  '..krrrrrrrrrrrrrrrrrrrrrrk..',
  '.kddddddddddddddddddddddddk.',
  '.knnnnnnnnnnnnnnnnnnnnnnnnk.',
  '.kkkkkkkkkkkkkkkkkkkkkkkkkk.',
];

// =========================================================================
// 切肉刀（横飞 18x8 点阵 2x -> 36x16px，以及竖劈大斩刀 10x24 点阵 2x -> 20x48px）
// =========================================================================
const KNIFE_SPIN = [
  '.....kkkkkkkkkk...',
  '...kkwwwwmmmmmmk..',
  '..kwmmmmmmmmMMmk..',
  '.kmmMMMMMMmMMmmk..',
  'kddddkmmmmmmmkk...',
  'kdyddkhhhhkkk.....',
  '.kkkk.kkkk........',
  '..................',
];

const CLEAVER_DROP = [
  '...kkkk...',
  '...kddk...',
  '...kydk...',
  '...kddk...',
  '..knnnnk..',
  '.kmmmmMMk.',
  '.kwmmmMMk.',
  '.kwmmmMMk.',
  '.kwmmmMMk.',
  '.kwmmmMMk.',
  '.kwmmmMMk.',
  '.kwmmmMMk.',
  '.kwmmmMMk.',
  '.kwmmmMMk.',
  '.kwmmmMMk.',
  '.kwmmMMMk.',
  '.kwmmMMMk.',
  '.kwmMMMMk.',
  '..kwMMMk..',
  '...kMMk...',
  '....kk....',
  '..........',
];

// =========================================================================
// 干草垛（可潜行藏匿！24x18 点阵 2x -> 48x36px）
// =========================================================================
const HAYSTACK = [
  '........kkkkkkkk........',
  '......kkhhhhhhhhkk......',
  '.....khhcchhhhhhhhk.....',
  '....khhcchhhHhhhhhhk....',
  '...khhhhhhHhhhhcchhhk...',
  '..khhhHhhhhhhhcchhhHhk..',
  '..khhhhhHhhhhhhhhhhhhk..',
  '.khhcchhhhhHhhhHhhhhhhk.',
  '.khhhhhHhhhhhhhhhcchhhk.',
  'khhhHhhhhhcchhhHhhhhhhhk',
  'khhhhhhhhhhHhhhhhhhHhhhk',
  'khhHhhhHhhhhhhhhcchhhhhk',
  'khhhhhhHhhhHhhhhhhhHhhhk',
  'kHhhhHhhhhhhhHhhhHhhhhHk',
  'kHHhhhhhhhhHhhhHhhhhHHHk',
  '.kHHHHHhhhhHHHHhhhhHHHk.',
  '..kkkkkkkkkkkkkkkkkkkk..',
  '........................',
];

// =========================================================================
// 道具与装饰（金色玉米、辣味辣椒、翻滚南瓜、像素爱心、烤鸡腿图标）
// =========================================================================
const CORN_SPRITE = [
  '.....kkkk.....',
  '....kyyyyk....',
  '...kywyygyk...',
  '...kygywyyk...',
  '..ekyygyyyke..',
  '..ekygywyyke..',
  '.eekyygyyykee.',
  '.eEkgyyygykEe.',
  '..eEkyyyykeE..',
  '...eeEkkEee...',
  '....eeeeee....',
  '.....kkkk.....',
];

const PEPPER_SPRITE = [
  '.......kke..',
  '......keEk..',
  '.....kkrrk..',
  '....kRRrrk..',
  '...kRwRrrk..',
  '..kRRrrrk...',
  '.kRRrrrk....',
  '.kRrrkk.....',
  '..kkk.......',
  '............',
];

const PUMPKIN_SPRITE = [
  '......kke.....',
  '.....keEk.....',
  '...kkkoookk...',
  '..kooyooogok..',
  '.kooyooogogok.',
  '.koooookooook.',
  '.koyooogooook.',
  '.kooooogooook.',
  '.kgoooogogogk.',
  '..kggooggggk..',
  '...kkkkkkkk...',
  '..............',
];

const HEART_FULL = [
  '.kkk..kkk.',
  'kRRRkRrrrk',
  'kRwRRRRrrk',
  'kRRRRRRrrk',
  '.kRRRRrrk.',
  '..kRRrrk..',
  '...krrk...',
  '....kk....',
];

const HEART_EMPTY = [
  '.kkk..kkk.',
  'kdddknnnnk',
  'kddnnnnnnk',
  'kddnnnnnnk',
  '.kddnnnk..',
  '..kddnk...',
  '...kdk....',
  '....kk....',
];

const RELIC_GOLDEN_CORN = [
  '.....kkkk.....',
  '....kffffk....',
  '...kfwffyyk...',
  '...kfyfwffk...',
  '..ykffyfyyky..',
  '..ykfyfwffky..',
  '.yykffyfyykyy.',
  '.ygkffffyykgy.',
  '..ggkffffkgg..',
  '...gggkkggg...',
  '....gggggg....',
  '.....kkkk.....',
];

let cachedAtlas = null;

export function getSpriteAtlas() {
  if (cachedAtlas) return cachedAtlas;
  cachedAtlas = {
    turkeyRun: [makePair(TURKEY_RUN_1, 2), makePair(TURKEY_RUN_2, 2)],
    turkeyJump: makePair(TURKEY_JUMP, 2),
    turkeySlide: makePair(TURKEY_SLIDE, 2),
    turkeyStunned: makePair(TURKEY_STUNNED, 2),
    farmerRun: [makePair(FARMER_RUN_1, 2), makePair(FARMER_RUN_2, 2)],
    chefRun: [makePair(CHEF_RUN_1, 2), makePair(CHEF_RUN_2, 2)],
    ovenIdle: makePair(OVEN_IDLE, 2),
    ovenHot: makePair(OVEN_HOT, 2),
    knifeSpin: makePair(KNIFE_SPIN, 2),
    cleaverDrop: makePair(CLEAVER_DROP, 2),
    haystack: makePair(HAYSTACK, 2),
    corn: makePair(CORN_SPRITE, 2),
    pepper: makePair(PEPPER_SPRITE, 2),
    pumpkin: makePair(PUMPKIN_SPRITE, 2),
    heartFull: makePair(HEART_FULL, 2),
    heartEmpty: makePair(HEART_EMPTY, 2),
    relicCorn: makePair(RELIC_GOLDEN_CORN, 2),
  };
  return cachedAtlas;
}
