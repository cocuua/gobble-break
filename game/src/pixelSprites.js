/**
 * 原创 16-bit 高精细像素精灵表编译器（v2 升级版）。
 * 主角火鸡升级至 24x24（48x48px）、农夫/厨师升级至 26x32（52x64px）、
 * 砖砌烤箱升级至 34x28（68x56px），并新增铸铁弹跳平底锅（Spring Skillet）。
 * 所有精灵均编译到离屏 Canvas 并预生成受击闪白变体，确保 2x 整数缩放锐利无模糊。
 */

const SPRITE_COLORS = {
  '.': null,
  k: '#180c08', // 深轮廓描边
  w: '#fff8e3', // 暖高光白
  c: '#f5d9a4', // 奶油/草帽亮色
  y: '#ffd048', // 金黄/喙/玉米
  g: '#d9881e', // 琥珀金
  o: '#eb621c', // 南瓜橙/尾羽
  r: '#d12c24', // 火鸡肉垂/红格子衫
  R: '#ff5238', // 亮红火焰/警报
  b: '#7a3d1c', // 火鸡深棕羽
  B: '#ad602a', // 火鸡暖棕羽
  d: '#472110', // 暗褐木/影
  t: '#c98e55', // 浅木/皮肤影
  s: '#f7c394', // 农夫肤色
  p: '#324c75', // 背带牛仔蓝
  P: '#5477ad', // 牛仔高光蓝
  m: '#e2edf5', // 刀刃亮银
  M: '#899eab', // 刀刃暗银
  n: '#40505c', // 铸铁灰
  N: '#677a87', // 铸铁高光灰
  e: '#45b557', // 玉米叶绿
  E: '#256e35', // 暗叶绿
  f: '#fff5a8', // 烈焰核心黄
  h: '#e6ae47', // 干草金
  H: '#a36b22', // 干草暗纹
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
// 火鸡主角 Barnaby（24x24 点阵，2x -> 48x48px，饱满彩虹尾羽 + 明暗立体羽腹）
// =========================================================================
const TURKEY_RUN_1 = [
  '.......kkk..............',
  '.....kkyyykk....kkkk....',
  '....kyyyooorrk.kBBBBk...',
  '...kyoorrbbbwkkBwwkBBk..',
  '..kyoorbbBBBBkBwkBkBBBk.',
  '..koorbBBBBBBkBwwkBBBBk.',
  '.koorbbBBBBBBkBBBBBBkyyk',
  '.koybBBBBBBBBBBBBBBkgyyk',
  '.kkybBBBBBBBBBBBBBBkyyk.',
  '..kbbBBBBBBBBBBBBBkrrk..',
  '..kdbBBBBBBBBBBBBBkrrk..',
  '..kddbBBBBBBBBBBBkRrrk..',
  '...kddbBBBBBBBBBBkRrk...',
  '...kkddbBBBBBBBBbkkk....',
  '.....kdddbBBBBbbdk......',
  '......kkddddddddk.......',
  '........kk....kk........',
  '.......kyk....kyk.......',
  '......kyk......kyk......',
  '.....kyyk......kgyk.....',
  '....kyyyk.......kyyk....',
  '.....kkk.........kkk....',
  '........................',
  '........................',
];

const TURKEY_RUN_2 = [
  '........................',
  '.......kkk..............',
  '.....kkyyykk....kkkk....',
  '....kyyyooorrk.kBBBBk...',
  '...kyoorrbbbwkkBwwkBBk..',
  '..kyoorbbBBBBkBwkBkBBBk.',
  '..koorbBBBBBBkBwwkBBBBk.',
  '.koorbbBBBBBBkBBBBBBkyyk',
  '.koybBBBBBBBBBBBBBBkgyyk',
  '.kkybBBBBBBBBBBBBBBkyyk.',
  '..kbbBBBBBBBBBBBBBkrrk..',
  '..kdbBBBBBBBBBBBBBkrrk..',
  '..kddbBBBBBBBBBBBkRrrk..',
  '...kddbBBBBBBBBBBkRrk...',
  '...kkddbBBBBBBBBbkkk....',
  '.....kdddbBBBBbbdk......',
  '......kkddddddddk.......',
  '.........kkkkkk.........',
  '........kyk..kyk........',
  '........kyk...kyk.......',
  '.......kgyk...kyyk......',
  '.......kyyk....kyyk.....',
  '........kkk.....kkk.....',
  '........................',
];

const TURKEY_JUMP = [
  '.....kkkk...............',
  '...kkyyyyk......kkkk....',
  '..kyyoorrrk....kBBBBk...',
  '.kyoorbbbbwk..kBwwkBBk..',
  '.koorbBBBBBBkkBwkBkBBBk.',
  'koybBBBBBBBBBBkBwwkBBBk.',
  'koybBBBBBBBBBBkBBBBkyyyk',
  '.kkbBBBBBBBBBBBBBBBkgyyk',
  '..kbbBBBBBBBBBBBBBBkrrk.',
  '.kwwBBBBBBBBBBBBBBBkrrk.',
  '.kwwBBBBBBBBBBBBBBkRrrk.',
  '..kddBBBBBBBBBBBBBkRrk..',
  '...kkdddBBBBBBBBbbkkk...',
  '.....kkkddddddddkk......',
  '......kyyk....kyyk......',
  '.....kyyk......kyyk.....',
  '......kk........kk......',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
];

const TURKEY_SLIDE = [
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '.....kkk................',
  '...kkyyykk......kkkk....',
  '..kyoorbbbk....kBBBBk...',
  '.kyorbBBBBbkkkBwwkBBBk..',
  'koybBBBBBBBBBkbwkBkBBBk.',
  'koybBBBBBBBBBBkBwwkBkyyk',
  '.kkbBBBBBBBBBBkBBBBBkyyk',
  '..kddbBBBBBBBBBBBBBkrrk.',
  '...kkddddBBBBBBBBBBkRrk.',
  '.....kkkkddddddddddkkk..',
  '.......kyyykkkkyyyk.....',
  '........kkk....kkk......',
  '........................',
  '........................',
  '........................',
  '........................',
];

const TURKEY_STUNNED = [
  '....k.y.k.....k.y.k.....',
  '.....kkk.......kkk......',
  '....kyyyoorrk.kBBBBk....',
  '...kyoorrbbbwkkBkkBk....',
  '..kyoorbbBBBBkBkBkBBk...',
  '..koorbBBBBBBkBkkBBBBk..',
  '.koorbbBBBBBBkBBBBBBkyyk',
  '.koybBBBBBBBBBBBBBBkgyyk',
  '.kkybBBBBBBBBBBBBBBkyyk.',
  '..kbbBBBBBBBBBBBBBkrrk..',
  '..kdbBBBBBBBBBBBBBkrrk..',
  '..kddbBBBBBBBBBBBkRrrk..',
  '...kddbBBBBBBBBBBkRrk...',
  '...kkddbBBBBBBBBbkkk....',
  '.....kdddbBBBBbbdk......',
  '......kkddddddddk.......',
  '........kk....kk........',
  '.......kyk....kyk.......',
  '......kyyk....kyyk......',
  '.......kkk.....kkk......',
  '........................',
  '........................',
  '........................',
  '........................',
];

// =========================================================================
// 农夫 Ezekiel（农场草帽版 + 厨房主厨版，26x32 点阵，2x -> 52x64px，4帧大跨步奔跑循环）
// =========================================================================
const FARMER_RUN_1 = [
  '........kkkkkkkkkk........',
  '.......kcccccccccck.......',
  '......kccchhhhhcccck......',
  '....kkkrrrrrrrrrrrrkkk....',
  '..kkcccccccccccccccccckk..',
  '.kcccccccccccccccccccccck.',
  '..kkkkkksssssssssskkkkkk..',
  '......kssssskssskssk......',
  '......kssssskssskssk......',
  '......kssssssssssssk......',
  '......kssddddddddssk......',
  '......kddddddddddddk......',
  '......kddttttttttddk......',
  '.....kkddrrrrrrrrddkk.....',
  '....krrkrrddddddrrkrkk....',
  '...krrskrpddddddprkrkmk...',
  '...kssskppppppppppkdkmmk..',
  '....kkskpPppppppPpkskMmk..',
  '......kpppppppppppkskkdk..',
  '......kppppyyyyppppk......',
  '......kppppppppppppk......',
  '.....kpppppk..kpppppk.....',
  '....kpppppk....kPPPPpk....',
  '...kpppppk......kpppppk...',
  '..kddddkk........kpppppk..',
  '.kddddk...........kddddk..',
  '.kkkkk............kdddddk.',
  '..................kkkkkkk.',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
];

const FARMER_RUN_2 = [
  '..........................',
  '........kkkkkkkkkk........',
  '.......kcccccccccck.......',
  '......kccchhhhhcccck......',
  '....kkkrrrrrrrrrrrrkkk....',
  '..kkcccccccccccccccccckk..',
  '.kcccccccccccccccccccccck.',
  '..kkkkkksssssssssskkkkkk..',
  '......kssssskssskssk......',
  '......kssssskssskssk......',
  '......kssssssssssssk......',
  '......kssddddddddssk......',
  '......kddddddddddddk..kmk.',
  '......kddttttttttddk.kmmk.',
  '....kkkdddrrrrrrdddkkmmmk.',
  '...krrrkrrddddddrrkrkMmk..',
  '...kddrkppppppppppkdkmdk..',
  '...kssskpPppppppPpkskkdk..',
  '....kk.kppppyyyyppppk.....',
  '......kppppppppppppk......',
  '......kppppppppppppk......',
  '.......kppppkkPPPPk.......',
  '.......kppppk.kPPppk......',
  '.......kppppk..kddddk.....',
  '.......kppppk..kdddddk....',
  '.......kddddk..kkkkkkk....',
  '......kdddddk.............',
  '......kkkkkkk.............',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
];

const FARMER_RUN_3 = [
  '........kkkkkkkkkk........',
  '.......kcccccccccck.......',
  '......kccchhhhhcccck......',
  '....kkkrrrrrrrrrrrrkkk....',
  '..kkcccccccccccccccccckk..',
  '.kcccccccccccccccccccccck.',
  '..kkkkkksssssssssskkkkkk..',
  '......kssssskssskssk......',
  '......kssssskssskssk......',
  '......kssssssssssssk..kmk.',
  '......kssddddddddssk.kmmk.',
  '......kddddddddddddk.kmmmk',
  '......kddttttttttddkkmmmk.',
  '....kkkdddrrrrrrdddkkMmk..',
  '..krrrrkrrddddddrrkrkmdk..',
  '.krrrrk.rpddddddprkskkdk..',
  'kssddk..kppppppppppk......',
  '.kkkk...kpPppppppPpk......',
  '........kppppppppppk......',
  '.......kppppyyyyppppk.....',
  '.......kppppppppppppk.....',
  '......kpppppk..kPPPPPk....',
  '.....kpppppk....kPPPPpk...',
  '....kpppppk......kpppppk..',
  '...kddddkk........kddddkk.',
  '..kddddk..........kdddddk.',
  '..kkkkk...........kdddddk.',
  '..................kkkkkkk.',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
];

const FARMER_RUN_4 = [
  '..........................',
  '........kkkkkkkkkk........',
  '.......kcccccccccck.......',
  '......kccchhhhhcccck......',
  '....kkkrrrrrrrrrrrrkkk....',
  '..kkcccccccccccccccccckk..',
  '.kcccccccccccccccccccccck.',
  '..kkkkkksssssssssskkkkkk..',
  '......kssssskssskssk......',
  '......kssssskssskssk......',
  '......kssssssssssssk......',
  '......kssddddddddssk......',
  '......kddddddddddddk......',
  '......kddttttttttddk..kmk.',
  '....kkkdddrrrrrrdddk.kmmk.',
  '...krrrkrrddddddrrkrkmmmk.',
  '..krrrrkrpddddddprkrkMmk..',
  '..kssddkppppppppppkdkmdk..',
  '...kkkk.kppppyyyyppppkkdk.',
  '.......kppppppppppppk.....',
  '.......kppppppppppppk.....',
  '......kppppkkpppppk.......',
  '.....kppppk..kppppk.......',
  '....kddddk...kppppk.......',
  '...kdddddk...kddddk.......',
  '...kkkkkkk...kdddddk......',
  '.............kdddddk......',
  '.............kkkkkkk......',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
];

const CHEF_RUN_1 = [
  '......kkkk.kkkk.kkkk......',
  '.....kwwwwkwwwwkwwwwk.....',
  '....kwwwwwwwwwwwwwwwwk....',
  '....kwwcwwwwwwwwwwcwwk....',
  '.....kwwwwwwwwwwwwwwk.....',
  '.....kwwwwcwwwwcwwwwk.....',
  '.....krrrrrrrrrrrrrrk.....',
  '......kssssskssskssk......',
  '......kssssskssskssk......',
  '......kssssssssssssk......',
  '......kssddddddddssk......',
  '......kddddddddddddk......',
  '......kddwwwwwwwwddk......',
  '.....kkddwwkkkkwwddkk.....',
  '....kwwkwwwwwwwwwwkwkk....',
  '...kwwskwwrrwwrrwwkwkmk...',
  '...kssskwwwwwwwwwwkdkmmk..',
  '....kkskwccwwwwccwkskMmk..',
  '......kwwwwwwwwwwwwkskkdk.',
  '......kppppppppppppk......',
  '......kppppppppppppk......',
  '.....kpppppk..kpppppk.....',
  '....kpppppk....kPPPPpk....',
  '...kpppppk......kpppppk...',
  '..kddddkk........kpppppk..',
  '.kddddk...........kddddk..',
  '.kkkkk............kdddddk.',
  '..................kkkkkkk.',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
];

const CHEF_RUN_2 = [
  '..........................',
  '......kkkk.kkkk.kkkk......',
  '.....kwwwwkwwwwkwwwwk.....',
  '....kwwwwwwwwwwwwwwwwk....',
  '....kwwcwwwwwwwwwwcwwk....',
  '.....kwwwwwwwwwwwwwwk.....',
  '.....kwwwwcwwwwcwwwwk.....',
  '.....krrrrrrrrrrrrrrk.....',
  '......kssssskssskssk......',
  '......kssssskssskssk......',
  '......kssssssssssssk......',
  '......kssddddddddssk......',
  '......kddddddddddddk..kmk.',
  '......kddwwwwwwwwddk.kmmk.',
  '....kkkdddwwkkkkwwddkkmmmk',
  '...kwwwkwwwwwwwwwwkwkMmk..',
  '...kwwckwwrrwwrrwwkdkmdk..',
  '...kssskwccwwwwccwkskkdk..',
  '....kk.kwwwwwwwwwwwwk.....',
  '......kppppppppppppk......',
  '......kppppppppppppk......',
  '.......kppppkkPPPPk.......',
  '.......kppppk.kPPppk......',
  '.......kppppk..kddddk.....',
  '.......kppppk..kdddddk....',
  '.......kddddk..kkkkkkk....',
  '......kdddddk.............',
  '......kkkkkkk.............',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
];

const CHEF_RUN_3 = [
  '......kkkk.kkkk.kkkk......',
  '.....kwwwwkwwwwkwwwwk.....',
  '....kwwwwwwwwwwwwwwwwk....',
  '....kwwcwwwwwwwwwwcwwk....',
  '.....kwwwwwwwwwwwwwwk.....',
  '.....kwwwwcwwwwcwwwwk.....',
  '.....krrrrrrrrrrrrrrk.....',
  '......kssssskssskssk......',
  '......kssssskssskssk......',
  '......kssssssssssssk..kmk.',
  '......kssddddddddssk.kmmk.',
  '......kddddddddddddk.kmmmk',
  '......kddwwwwwwwwddkkmmmk.',
  '....kkkdddwwkkkkwwddkkMmk.',
  '..kwwwwkwwwwwwwwwwkwkmdk..',
  '.kwwwwk.wwrrwwrrwwkskkdk..',
  'ksscck..kwwwwwwwwwwk......',
  '.kkkk...kwccwwwwccwk......',
  '........kwwwwwwwwwwk......',
  '.......kppppppppppppk.....',
  '.......kppppppppppppk.....',
  '......kpppppk..kPPPPPk....',
  '.....kpppppk....kPPPPpk...',
  '....kpppppk......kpppppk..',
  '...kddddkk........kddddkk.',
  '..kddddk..........kdddddk.',
  '..kkkkk...........kdddddk.',
  '..................kkkkkkk.',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
];

const CHEF_RUN_4 = [
  '..........................',
  '......kkkk.kkkk.kkkk......',
  '.....kwwwwkwwwwkwwwwk.....',
  '....kwwwwwwwwwwwwwwwwk....',
  '....kwwcwwwwwwwwwwcwwk....',
  '.....kwwwwwwwwwwwwwwk.....',
  '.....kwwwwcwwwwcwwwwk.....',
  '.....krrrrrrrrrrrrrrk.....',
  '......kssssskssskssk......',
  '......kssssskssskssk......',
  '......kssssssssssssk......',
  '......kssddddddddssk......',
  '......kddddddddddddk......',
  '......kddwwwwwwwwddk..kmk.',
  '....kkkdddwwkkkkwwddkmmmk.',
  '...kwwwkwwwwwwwwwwkwkmmmk.',
  '..kwwwwkwwrrwwrrwwkwkMmk..',
  '..ksscckwwwwwwwwwwkdkmdk..',
  '...kkkk.kwccwwwwccwkkdk...',
  '.......kwwwwwwwwwwwwk.....',
  '.......kppppppppppppk.....',
  '......kppppkkpppppk.......',
  '.....kppppk..kppppk.......',
  '....kddddk...kppppk.......',
  '...kdddddk...kddddk.......',
  '...kkkkkkk...kdddddk......',
  '.............kdddddk......',
  '.............kkkkkkk......',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
];

// =========================================================================
// 砖砌大烤箱（34x28 点阵，2x -> 68x56px，铸铁烟囱 + 铆钉拱门 + 炭火炉膛）
// =========================================================================
const OVEN_IDLE = [
  '.................kkkkkkk..........',
  '.................knMMMmk..........',
  '.................knnnnnk..........',
  '.....kkkkkkkkkkkkknnnnnkkkkkkkk...',
  '....krrrrrrrrrkrrrrrrkrrrrrkrbrk..',
  '...krrkrrrkrrrkrrrkrrrkrrrkrrrk...',
  '...krrrrrrrrrrrrrrrrrrrrrrrrrrk...',
  '...kddkdddkdddkdddkdddkdddkdddk...',
  '...krrrrrrrrrrrrrrrrrrrrrrrrrrk...',
  '...krrk..kkkkkkkkkkkkkkkk..krrk...',
  '...krrk.kNNNNNNNNNNNNNNNNk.krrk...',
  '...kddk.knnddddddddddddnnk.kddk...',
  '...krrk.knddrrrrrrrrrrddnk.krrk...',
  '...krrk.kndroooooooooorndk.krrk...',
  '...krrk.kndrooyyyyyyoorndk.krrk...',
  '...krrk.knnnnnnnnnnnnnnnnk.krrk...',
  '...kddk.kndrooyyffyyoorndk.kddk...',
  '...krrk.kndrooyyyyyyoorndk.krrk...',
  '...krrk.kndrrrrrrrrrrddnnk.krrk...',
  '...krrk.knnnnnnnnnnnnnnnnk.krrk...',
  '...kddk.knNMMnnnnnnnnMMNnk.kddk...',
  '...krrk..kkkkkkkkkkkkkkkk..krrk...',
  '...krrrrrrrrrrrrrrrrrrrrrrrrrrk...',
  '..kddddddddddddddddddddddddddddk..',
  '..knnnnnnnnnnnnnnnnnnnnnnnnnnnnk..',
  '..kNNNNNNNNNNNNNNNNNNNNNNNNNNNNk..',
  '..kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..',
  '..................................',
];

const OVEN_HOT = [
  '................kkffoookk.........',
  '.................knMMMmk..........',
  '.................knnnnnk..........',
  '.....kkkkkkkkkkkkknnnnnkkkkkkkk...',
  '....kRRRRRRRRRkRRRRRRkRRRRRkRRRk..',
  '...kRRkRRRkRRRkRRRkRRRkRRRkRRRk...',
  '...krrrrrrrrrrrrrrrrrrrrrrrrrrk...',
  '...kddkdddkdddkdddkdddkdddkdddk...',
  '...krrrrrrrrrrrrrrrrrrrrrrrrrrk...',
  '...krrk..kkkkkkkkkkkkkkkk..krrk...',
  '...krrk.kNNNNNNNNNNNNNNNNk.krrk...',
  '...kddk.knooooyyyyyyoooonk.kddk...',
  '...krrk.knoyyyffffffyyyoonk.rrk...',
  '...krrk.knoyfffffffffffyonk.rrk...',
  '...krrk.knoyffwwwwwwfffyonk.rrk...',
  '...krrk.knnnnnnnnnnnnnnnnk.krrk...',
  '...kddk.knoyffwwwwwwfffyonk.ddk...',
  '...krrk.knoyfffffffffffyonk.rrk...',
  '...krrk.knooooyyyyyyoooonk.krrk...',
  '...krrk.knnnnnnnnnnnnnnnnk.krrk...',
  '...kddk.knNMMnnnnnnnnMMNnk.kddk...',
  '...krrk..kkkkkkkkkkkkkkkk..krrk...',
  '...krrrrrrrrrrrrrrrrrrrrrrrrrrk...',
  '..kddddddddddddddddddddddddddddk..',
  '..knnnnnnnnnnnnnnnnnnnnnnnnnnnnk..',
  '..kNNNNNNNNNNNNNNNNNNNNNNNNNNNNk..',
  '..kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..',
  '..................................',
];

// =========================================================================
// 切肉刀（22x10 点阵 2x -> 44x20px）& 巨型预警斩刀（12x26 点阵 2x -> 24x52px）
// =========================================================================
const KNIFE_SPIN = [
  '......kkkkkkkkkkkkkk..',
  '....kkwwwwwmmmmmmmmmk.',
  '...kwwwmmmmmmmmmmMMmk.',
  '..kmmmmMMMMMMMMMMMmmk.',
  '.kddddkmmmmmmmmmmmkk..',
  'kdyyddkhhhhhhkkkkk....',
  'kdddddkkkkkkk.........',
  '.kkkkk................',
  '......................',
  '......................',
];

const CLEAVER_DROP = [
  '....kkkk....',
  '....kddk....',
  '....kydk....',
  '....kydk....',
  '....kddk....',
  '...knnnnk...',
  '..kmmmmMMk..',
  '..kwmmmMMk..',
  '..kwmmmMMk..',
  '..kwmmmMMk..',
  '..kwmmmMMk..',
  '..kwmmmMMk..',
  '..kwmmmMMk..',
  '..kwmmmMMk..',
  '..kwmmmMMk..',
  '..kwmmmMMk..',
  '..kwmmmMMk..',
  '..kwmmmMMk..',
  '..kwmmMMMk..',
  '..kwmmMMMk..',
  '..kwmMMMMk..',
  '..kwmMMMMk..',
  '...kwMMMk...',
  '....kMMk....',
  '.....kk.....',
  '............',
];

// =========================================================================
// 干草垛（28x20 点阵 2x -> 56x40px）& 铸铁弹跳平底锅（22x10 点阵 2x -> 44x20px）
// =========================================================================
const HAYSTACK = [
  '.........kkkkkkkkkk.........',
  '.......kkhhhhhhhhhhkk.......',
  '......khhccchhhhhhhhhk......',
  '.....khhcchhhhHhhhhhhhk.....',
  '....khhhhhhhHhhhhccchhhk....',
  '...khhhHhhhhhhhhcchhhHhhk...',
  '..khhhhhhHhhhhhhhhhhhhhhhk..',
  '..khhcchhhhhHhhhhHhhhhhhhk..',
  '.khhhhhhhHhhhhhhhhhccchhhhk.',
  '.khhhHhhhhhhccchhhHhhhhhhhk.',
  'khhhhhhhhhhhhHhhhhhhhhHhhhhk',
  'khhHhhhhHhhhhhhhhhcchhhhhhhk',
  'khhhhhhhhHhhhhHhhhhhhhHhhhhk',
  'kHhhhhHhhhhhhhhhHhhhhHhhhhHk',
  'kHHhhhhhhhhhhHhhhhHhhhhhhHHk',
  'kHHHhhhhhhhhHHhhhHHhhhhhHHHk',
  '.kHHHHHHhhhhHHHHHhhhhHHHHHk.',
  '..kkkkkkkkkkkkkkkkkkkkkkkk..',
  '............................',
  '............................',
];

const SKILLET_SPRING = [
  '......................',
  '...kkkkkkkkkkkkkkkk...',
  '..kRRRRRRRRRRRRRRRRk..',
  '.kNNNNNNNNNNNNNNNNNNk.',
  'kmmmmmmmmmmmmmmmmmmmmk',
  'kNNNNnnnnnnnnnnnnNNNNk',
  '.kkkkddddddddddddkkkk.',
  '...kddddddddddddddk...',
  '....kkkkkkkkkkkkkk....',
  '......................',
];

// =========================================================================
// 道具与 UI 图标（玉米、辣椒、南瓜、红心、金色圣物）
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
    farmerRun: [
      makePair(FARMER_RUN_1, 2),
      makePair(FARMER_RUN_2, 2),
      makePair(FARMER_RUN_3, 2),
      makePair(FARMER_RUN_4, 2),
    ],
    chefRun: [
      makePair(CHEF_RUN_1, 2),
      makePair(CHEF_RUN_2, 2),
      makePair(CHEF_RUN_3, 2),
      makePair(CHEF_RUN_4, 2),
    ],
    ovenIdle: makePair(OVEN_IDLE, 2),
    ovenHot: makePair(OVEN_HOT, 2),
    knifeSpin: makePair(KNIFE_SPIN, 2),
    cleaverDrop: makePair(CLEAVER_DROP, 2),
    haystack: makePair(HAYSTACK, 2),
    skillet: makePair(SKILLET_SPRING, 2),
    corn: makePair(CORN_SPRITE, 2),
    pepper: makePair(PEPPER_SPRITE, 2),
    pumpkin: makePair(PUMPKIN_SPRITE, 2),
    heartFull: makePair(HEART_FULL, 2),
    heartEmpty: makePair(HEART_EMPTY, 2),
    relicCorn: makePair(RELIC_GOLDEN_CORN, 2),
  };
  return cachedAtlas;
}
