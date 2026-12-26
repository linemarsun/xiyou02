// 全局常量与调色板（core 纯模块，Node 可直测）

export const VERSION = '0.10.0';
// 当前发布版本号与版本名（标题界面展示用；VERSION 为存档兼容版本，改动会使旧存档落回出生点）
export const RELEASE = '0.34.0';
export const RELEASE_NAME = '纤毫毕现';
// 游戏内定时存档间隔（秒；玩法说明引用）
export const AUTOSAVE_SEC = 8;

// 内部渲染分辨率（4:3，贴近端游玩家的习惯视野），实际绘制时按整数倍设备像素渲染（高分字体）
export const VIEW_W = 512;
export const VIEW_H = 384;

// 世界 tile
export const TILE = 16;

// 场景镜头缩放：世界像素按 1.6× 绘制（视野 320×240 世界像素 = 20×15 格），屋舍在画面里更有体量
export const WORLD_ZOOM = 1.6;

// 人物 / 守护在场景中的显示比例：源精灵为 2× 精细网格（48×104），0.28 缩放 → 29 世界像素；
// 与屋舍（单层约 90px、两层约 120px）保持 1:3 以上的场景比例，同时比旧版大 12%、格子仍细于旧版
export const CHAR_SCALE = 0.07;   // 8× 精细网格源（HERO_H 416）→ 身高 29 世界像素，与 2× / 4× 版显示大小一致

// 长安城格网尺寸（112×88 tiles = 1792×1408 px）
export const MAP_W = 112;
export const MAP_H = 88;

// 移动速度（px/s，端游走路速度感）
export const WALK_SPEED = 96;
export const RUN_SPEED = 150;

// 通用调色板 —— 大话西游3 端游色调：写实古风、青砖灰瓦、朱红木构
export const PAL = {
  // 线与暗
  ink: '#141216',
  outline: '#26222c',

  // 剑侠客
  hair: '#1c2027',
  hairHi: '#333a46',
  bandRed: '#a8342c',
  bandRedDark: '#7c241f',
  skin: '#f2c9a0',
  skinDark: '#d9a97e',
  eye: '#20242c',
  robe: '#f4efe4',
  robeDark: '#ddd3c0',
  robeHi: '#fdfbf4',
  robeShadow: '#c2b8a4',
  beltBlue: '#2f5d8a',
  beltBlueHi: '#4f81b5',
  boot: '#26262e',
  bootHi: '#3c3c48',
  blade: '#dfe6ee',
  bladeDark: '#a8b4c2',
  hiltGold: '#c9a227',
  tassel: '#b23a2e',
  sheath: '#7a4f2a',
  sheathDark: '#5c3a1e',

  // 猴精
  furBrown: '#8a5a30',
  furBrownDark: '#6b4222',
  furBrownHi: '#a8743f',
  furFace: '#e0b070',
  furFaceDark: '#c69a58',
  furBelly: '#d8ac6c',
  petEyeWhite: '#f2f0ea',
  petPupil: '#26242c',
  tailDark: '#5c3a1e',

  // 建筑城池
  wallBrick: '#8f8578',
  wallBrickDark: '#6e6659',
  wallBrickHi: '#a89e8e',
  wallBase: '#5a5348',
  battlement: '#a89e8e',
  roofTile: '#4a5560',
  roofTileDark: '#37414b',
  roofTileHi: '#5c6b78',
  roofRidge: '#2c343c',
  woodRed: '#8e3a28',
  woodRedDark: '#6e2b1e',
  woodRedHi: '#a84f36',
  wallPlaster: '#e8e0cf',
  wallPlasterDark: '#cfc5b0',
  woodBrown: '#7a5230',
  woodBrownDark: '#5e3e22',
  plank: '#8a6a42',
  windowDark: '#2a2620',
  signGold: '#d8b34a',
  signInk: '#3a2c12',
  clothBlue: '#3e6a96',
  clothGreen: '#4a7a50',

  // 地面
  grass: '#6a844a',
  grassDark: '#586e3a',
  grassHi: '#7e9a58',
  grassSun: '#94ac66',
  stoneRoad: '#a09684',
  stoneRoadDark: '#847a68',
  stoneRoadHi: '#b8ac98',
  stoneRoadEdge: '#6e6250',
  moss: '#5e7a44',
  dirtPath: '#a08a5e',
  dirtPathDark: '#8a744e',

  // 树木
  leaf: '#4a6e34',
  leafDark: '#3a5a28',
  leafHi: '#5e8244',
  trunk: '#6e5232',
  trunkDark: '#54401f',
  trunkHi: '#8a6a44',
  willow: '#5e8244',
  willowDark: '#4a6a34',

  // 灯笼 / 摊位
  lanternRed: '#c23a28',
  lanternRedHi: '#e05a3a',
  lanternGold: '#d8b34a',
  lanternTassel: '#a8342c',
  poleWood: '#6e5232',
  poleWoodDark: '#54401f',
  awningRed: '#a8402c',
  awningRedHi: '#c65a3c',
  awningRedDark: '#8a3020',
  awningStripe: '#e8e0cf',
  // v0.3.1 焕新增补
  plasterHi: '#e6dcc4',
  timberDark: '#332818',
  timberHi: '#5a4630',
  latticeGold: '#a8813a',
  lanternGlow: '#e8a04a',
  bannerCloth: '#e8e0cf',
  bannerRed: '#b23a2e',

  // UI
  uiPanel: '#171310',
  uiPanelHi: '#2c2318',
  uiBorder: '#6e5628',
  uiBorderHi: '#c9a227',
  uiText: '#e8dcbc',
  uiTextDim: '#9a8a60',
  hpRed: '#b03a2e',
  hpRedDark: '#6e241c',
  hpRedBg: '#3a1512',
  mpBlue: '#3a6ea5',
  mpBlueDark: '#24486e',
  mpBlueBg: '#12203a',
  xpGold: '#c9a227',
  xpGoldDark: '#7a5c1e',
  xpBg: '#2c2410',
  mapBg: '#1a2418',
  mapWall: '#8f8578',
  mapRoad: '#b0a48e',
  mapBuilding: '#7a5230',
  mapWater: '#3a7386',
  // 花果山山地色系
  rockBase: '#6e6454', rockDark: '#544c3e', rockHi: '#847a68', rockCrack: '#463e32', rockDeep: '#443e34',
  trailBase: '#a8905e', trailDark: '#8e7848', trailHi: '#c0a874',
  leafPine: '#2e5a3a', leafPineDark: '#224428', leafPineHi: '#3e6e48',
  peachBloom: '#e8a8b8', peachBloomDark: '#c88090', peachFruit: '#f0b0a0',
  mapSand: '#bca878',

  // 傲来海滨
  sand: '#d4c49c',
  sandDark: '#c2b288',
  sandHi: '#e2d4b0',
  sandRoad: '#c8b088',
  palm: '#3e7e44',
  palmDark: '#2e6234',
  palmHi: '#549a58',
  palmTrunk: '#8a6a48',
  palmTrunkDark: '#6e5238',
  coconut: '#5a4628',
  mapBridge: '#c2a67a',
  mapMarket: '#a98e64',
  mapImperial: '#b8ad98',
  mapRedWall: '#9c3a2c',
  mapPlaza: '#9a9082',
  mapHero: '#ffffff',
  mapPet: '#6ee06e',
  mapNpc: '#e0c060',
  mapGate: '#d8b34a',

  // 天空（标题界面）
  nightSky: '#101828',
  nightSkyHi: '#1c2a44',
  moon: '#e8e2c8',
  moonHi: '#f6f2e0',
  star: '#c8d4e8',
  silhouette: '#0c0a10',
  titleGold: '#d8b34a',
};
