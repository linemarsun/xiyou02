// 世界场景渲染：tile 底图（草/石/广场/市集/御道/渠水/石桥/宫墙）+ 前置门楼牌坊 + 实体 y 排序

import { VIEW_W, VIEW_H, TILE, PAL, WORLD_ZOOM, CHAR_SCALE } from '../core/constants.js';
import {
  T_GRASS, T_STONE, T_WALL, T_CROWN, T_BASE, T_GATE, T_PLAZA, T_SAND, T_SANDROAD,
  T_BRIDGE, T_WATER, T_IMPERIAL, T_REDWALL, T_MARKET, T_ROCK, T_TRAIL, T_SEABED, T_PEARL, T_CORAL,
} from '../core/world.js';
import {
  paintGrassTile, paintStoneTile, paintPlazaTile, paintWallTile, paintBuilding, buildingSignRect,
  paintTree, paintLantern, paintWell, paintStall, paintGateTower, paintCompass, paintBarrel, paintCrate,
  paintBanner, paintFlower, paintRock, paintSandTile, paintSandRoadTile, paintPalmTree, paintAnvil,
  paintRockTile, paintTrailTile, paintCaveHole, paintBoulder, paintDriftwood } from '../core/pixel.js';
import {
  paintMarketTile, paintWaterTile, paintBridgeTile, paintImperialTile, paintRedWallTile,
  paintPalaceHall, PALACE_PLAQUE, paintPalaceGate, PALACE_GATE_PLAQUE,
  paintPagoda, paintInn, INN_PLAQUE, paintTempleHall, TEMPLE_PLAQUE,
  paintChurch, CHURCH_PLAQUE, paintYamen, YAMEN_PLAQUE, paintPavilion,
  paintArchway, ARCH_PLAQUE, paintArenaBig, ARENA_PLAQUE,
  paintLion, paintCenser, paintStoneLamp, paintPeonyBed, paintRockery, paintBamboo,
  paintNotice, paintCart, paintLotus, paintReed, paintBoat, paintPeachTree, paintPineTree,
} from '../core/art_changan.js';
import {
  SEA_CORAL_KINDS, SEA_FRAMES, paintSeabedTile, paintPearlTile, paintCoralTile,
  paintCoral, paintSeaweed, paintClam, paintStarfish, paintUrchin, paintPearlLamp, paintWhirlpool, seaRecolor,
} from '../core/art_sea.js';
import { dayTint } from '../core/daycycle.js';
import { normalize, makeSprite, makeTileSprite, mirrorSprite } from './sprites.js';
import { paintHero, HERO_W, HERO_H } from '../core/art_hero.js';
import { paintPet, PET_W, PET_H } from '../core/art_pet.js';
import { paintTreant, paintWildDog, paintBandit, paintShanXiao, paintSpider, paintTurtle, paintMonkey, paintStoneMonkey, paintMonkeyKing, paintShenLong8x } from '../core/art_monster.js';
import { phaseFor, dirOf, mirrored } from '../core/actors.js';

// NPC 换装表（复用剑侠客骨架；role 驱动职业造型：盔甲/官帽/袈裟/发髻披帛/布巾围裙/员外巾/方巾/道冠/斗笠/缠头……）
export const NPC_SKINS = {
  hero: {},
  guard: {
    role: 'guard', robeHi: '#b6c2ce', robe: '#8e9cac', robeDark: '#6e7c8c', robeDeep: '#4a5666',
    beltBlue: '#7a2a20', beltBlueHi: '#a24434', beltBlueDark: '#4e1812',
    bandRed: '#b23a2e', bandRedHi: '#d45a48', bandRedDark: '#7a221a', tassel: '#b23a2e',
  },
  general: {
    role: 'general', robeHi: '#7a8ca0', robe: '#52647a', robeDark: '#3c4c60', robeDeep: '#283444',
    beltBlue: '#8a2a20', beltBlueHi: '#b24434', beltBlueDark: '#561810',
    bandRed: '#c23a2a', bandRedHi: '#e4604a', bandRedDark: '#862418', hair: '#1a1c24',
  },
  vendor: {
    role: 'vendor', cap: '#3a4a5e', apron: '#7a5a3a',
    robeHi: '#e8e2d2', robe: '#c8b070', robeDark: '#a89058', robeDeep: '#7e6a3e',
    beltBlue: '#7a4a2e', beltBlueHi: '#a06a44', beltBlueDark: '#4e2e1a',
    trouser: '#565a66', trouserDark: '#3e4250', trouserHi: '#707688',
  },
  merchant: {
    role: 'merchant', vest: '#3a4e6a',
    robeHi: '#f0e6cc', robe: '#d8c9a8', robeDark: '#b6a482', robeDeep: '#8a7a5e',
    beltBlue: '#8a6a2a', beltBlueHi: '#c9a227', beltBlueDark: '#5a4218',
    hair: '#1a1a22', hairHi: '#34343e', bandRed: '#8a2c24', bandRedDark: '#5e1c16',
  },
  pawnbroker: {
    role: 'merchant', vest: '#5a3a2a',
    robeHi: '#d8d2c4', robe: '#b8b0a0', robeDark: '#938b7a', robeDeep: '#6c665a',
    beltBlue: '#3e3a36', beltBlueHi: '#6a6258', beltBlueDark: '#25221e',
    hair: '#1a1a22', hairHi: '#34343e', bandRed: '#6a5040', bandRedDark: '#463226',
  },
  scholar: {
    role: 'scholar', cap: '#243244',
    robeHi: '#eef6fb', robe: '#cfe0ea', robeDark: '#a4bccd', robeDeep: '#7894a8',
    beltBlue: '#2f5d8a', beltBlueHi: '#4f81b5', beltBlueDark: '#1c3a58',
    hair: '#1c2028', hairHi: '#3a4250', bandRed: '#2f5d8a', bandRedDark: '#1c3a58',
    trouser: '#3a4558', trouserDark: '#2a3242', boot: '#22242c',
  },
  doctor: {
    role: 'scholar', cap: '#2a4a3a',
    robeHi: '#e6f2e8', robe: '#b8d4c2', robeDark: '#8eb09a', robeDeep: '#668a72',
    beltBlue: '#3e6a4a', beltBlueHi: '#5e9670', beltBlueDark: '#254a30',
    hair: '#2a2622', hairHi: '#4a423a', bandRed: '#3e6a4a', bandRedDark: '#254a30',
  },
  smith: {
    role: 'smith', apron: '#6a4426',
    robeHi: '#8a7458', robe: '#6a5a48', robeDark: '#524434', robeDeep: '#362c22',
    beltBlue: '#2a2018', beltBlueHi: '#4a3a28', beltBlueDark: '#1a130e',
    hair: '#1a140e', bandRed: '#3a2c1a', bandRedDark: '#2a2012', boot: '#2e261a',
    sheath: '#241c12', sheathDark: '#18120c', trouser: '#3a3226', trouserDark: '#2c261c',
  },
  zhongkui: { role: 'zhongkui', beard: '#a8342c', cap: '#171420', robe: '#2a2434', robeDark: '#1c1826', robeHi: '#3e3650', beltBlue: '#6e1e16', beltBlueHi: '#94342a', bandRed: '#1c1826', bandRedDark: '#12101a', skin: '#d8b088', skinDark: '#b89068', hair: '#0e0c12', hairHi: '#241e2c', boot: '#14121a', bootHi: '#2a2634' },
  escort: {
    role: 'escort', cape: '#7a2a24',
    robeHi: '#7a8c9e', robe: '#5a6a7a', robeDark: '#46566a', robeDeep: '#2e3a4a',
    beltBlue: '#3a4a5a', beltBlueHi: '#52687c', beltBlueDark: '#222e3c',
    bandRed: '#a8342c', bandRedHi: '#d05a48', bandRedDark: '#74201a',
    trouser: '#33394a', trouserDark: '#252a38', trouserHi: '#4a5268',
  },
  official: {
    role: 'official', robeHi: '#c8523e', robe: '#a8352a', robeDark: '#7e241e', robeDeep: '#561612',
    beltBlue: '#c9a227', beltBlueHi: '#e8c96a', beltBlueDark: '#8a6a1e',
    bandRed: '#2a2a30', bandRedDark: '#1a1a20', hair: '#1a1a20', hairHi: '#34343e', tassel: '#c9a227',
  },
  eunuch: {
    role: 'official', noBeard: true, robeHi: '#8a6a9c', robe: '#6a4a7c', robeDark: '#4e345c', robeDeep: '#34203e',
    beltBlue: '#c9a227', beltBlueHi: '#e8c96a', beltBlueDark: '#8a6a1e',
    bandRed: '#22222a', bandRedDark: '#14141a', hair: '#1e1e26', hairHi: '#3a3a46', tassel: '#c9a227',
  },
  monk: {
    role: 'monk', bald: true,
    robeHi: '#f0b84a', robe: '#d8962e', robeDark: '#a86e20', robeDeep: '#7a4e14',
    beltBlue: '#8a5a2e', beltBlueHi: '#b07a40', beltBlueDark: '#5e3a1c',
    bandRed: '#b06a20', bandRedDark: '#8a4e18', hair: '#6a4a2a',
    skin: '#f0c89c', skinHi: '#ffe0b8', skinDark: '#d6a67a', skinDeep: '#b8885c',
    trouser: '#7a5a2e', trouserDark: '#5e4422', boot: '#4a3622', bootHi: '#6a5036',
  },
  lady: {
    role: 'lady', shawl: '#f7e6ea', shoe: '#a83a4a',
    robeHi: '#f6c4d0', robe: '#e08a9c', robeDark: '#b85c70', robeDeep: '#8a3e50',
    beltBlue: '#4a8a6a', beltBlueHi: '#6aae88', beltBlueDark: '#2f5c44',
    bandRed: '#d85a6a', bandRedHi: '#f08a98', bandRedDark: '#a83a4a', tassel: '#e8c96a',
    hair: '#1e1a24', hairHi: '#3e3a4e', skin: '#f6d0b0',
  },
  dancer: {
    role: 'lady', shawl: '#f6d28a', shoe: '#8a4a2a',
    robeHi: '#f6b48a', robe: '#d86a3a', robeDark: '#a84a22', robeDeep: '#7a3214',
    beltBlue: '#3e8a8a', beltBlueHi: '#62b4b4', beltBlueDark: '#286060',
    bandRed: '#e8a03a', bandRedHi: '#f6c46a', bandRedDark: '#a86a1e', tassel: '#e8c96a',
    hair: '#2a1c1e', hairHi: '#4e363a', skin: '#f6d0b0',
  },
  matchmaker: {
    role: 'lady', shawl: '#f4d49a', shoe: '#8a2c2a',
    robeHi: '#f08a7a', robe: '#c84a4a', robeDark: '#983034', robeDeep: '#6a1e24',
    beltBlue: '#c9a227', beltBlueHi: '#e8c96a', beltBlueDark: '#8a6a1e',
    bandRed: '#e8c04a', bandRedHi: '#f6dc86', bandRedDark: '#a87a22', tassel: '#e8c96a',
    hair: '#1e1a24', hairHi: '#3e3a4e', skin: '#f6d0b0',
  },
  taoist: {
    role: 'taoist', crown: '#2a3a56',
    robeHi: '#ffffff', robe: '#e6eef6', robeDark: '#b4c6d8', robeDeep: '#849cb4',
    beltBlue: '#3e6a96', beltBlueHi: '#6a9ac6', beltBlueDark: '#254a6e',
    bandRed: '#3e6a96', bandRedHi: '#6a9ac6', bandRedDark: '#254a6e',
    hair: '#242832', hairHi: '#444c5c', tassel: '#e8c96a',
  },
  shrinekeeper: {
    role: 'taoist', crown: '#2a3a3a',
    robeHi: '#6a9a94', robe: '#3e6e6a', robeDark: '#2a504e', robeDeep: '#1a3636',
    beltBlue: '#c9a227', beltBlueHi: '#e8c96a', beltBlueDark: '#8a6a1e',
    bandRed: '#3e6e6a', bandRedDark: '#2a504e',
    hair: '#2a2622', hairHi: '#4a423a',
  },
  boatman: {
    role: 'boatman',
    robeHi: '#b0a080', robe: '#8a7a5a', robeDark: '#6a5c42', robeDeep: '#4a3e2c',
    beltBlue: '#5a3e2a', beltBlueHi: '#86603e', beltBlueDark: '#3a281a',
    trouser: '#4a4e5e', trouserDark: '#363a48', trouserHi: '#667088',
    hair: '#2a221c', hairHi: '#463a30',
  },
  foreign: {
    role: 'foreign', turban: '#ece4d0', jewel: '#2a8a72',
    robeHi: '#fbf4e4', robe: '#e6dcc4', robeDark: '#bcae92', robeDeep: '#8e8068',
    beltBlue: '#8a3a2a', beltBlueHi: '#b85a42', beltBlueDark: '#5e2218',
    bandRed: '#8a3a2a', bandRedHi: '#b85a42', bandRedDark: '#5e2218',
    hair: '#221c18', skin: '#d8ac84', skinHi: '#eec4a0', skinDark: '#b88a64',
    sheath: '#4a2a1a', sheathDark: '#2e1a10',
  },
  // —— v0.38.0 东海龙宫：虾兵 / 蟹将（甲士换色）、东海龙王 / 龟丞相（官服换色）、巡海夜叉（青面）、鲛人（碧绡） ——
  shrimp: {
    role: 'guard', robeHi: '#f0a07c', robe: '#d8683e', robeDark: '#b04c28', robeDeep: '#7c3218',
    beltBlue: '#3a5a8a', beltBlueHi: '#5a7ab0', beltBlueDark: '#243a60',
    bandRed: '#e07850', bandRedHi: '#f8a080', bandRedDark: '#a04c2c', tassel: '#e07850',
  },
  crab: {
    role: 'guard', robeHi: '#c86a5a', robe: '#a03e32', robeDark: '#7c2a22', robeDeep: '#501a14',
    beltBlue: '#c9a227', beltBlueHi: '#e8c96a', beltBlueDark: '#8a6a1e',
    bandRed: '#8a2c24', bandRedHi: '#b0443a', bandRedDark: '#5c1a14', tassel: '#c9a227',
  },
  dragonking: {
    role: 'official', robeHi: '#7ad0c8', robe: '#3a9a98', robeDark: '#26706e', robeDeep: '#164a4a',
    beltBlue: '#c9a227', beltBlueHi: '#e8c96a', beltBlueDark: '#8a6a1e',
    bandRed: '#2a2a30', bandRedDark: '#1a1a20', hair: '#1a1a20', hairHi: '#34343e', tassel: '#c9a227',
  },
  turtlemin: {
    role: 'official', robeHi: '#8ac8a0', robe: '#4e9a6a', robeDark: '#36724c', robeDeep: '#224c32',
    beltBlue: '#c9a227', beltBlueHi: '#e8c96a', beltBlueDark: '#8a6a1e',
    bandRed: '#2a2a30', bandRedDark: '#1a1a20', hair: '#d8dcd8', hairHi: '#f0f4f0', tassel: '#c9a227',
  },
  yaksha: {
    role: 'zhongkui', beard: '#2a4a6a', cap: '#171420', robe: '#2c3450', robeDark: '#1c2238', robeHi: '#46507a',
    beltBlue: '#8a2a20', beltBlueHi: '#b24434', bandRed: '#1c2238', bandRedDark: '#12101a',
    skin: '#7ab8a8', skinDark: '#589888', hair: '#0e0c12', hairHi: '#241e2c', boot: '#14121a', bootHi: '#2a2634',
  },
  jiaoren: {
    role: 'lady', shawl: '#d8f4f4', shoe: '#3a7a8a',
    robeHi: '#a8e4e8', robe: '#6abcc8', robeDark: '#44909e', robeDeep: '#2a6470',
    beltBlue: '#c9a227', beltBlueHi: '#e8c96a', beltBlueDark: '#8a6a1e',
    bandRed: '#7ad0d8', bandRedHi: '#b0f0f4', bandRedDark: '#4a90a0', tassel: '#e8c96a',
    hair: '#1e3a4a', hairHi: '#3a6278', skin: '#f6e4d8',
  },
};

// 匾额文字叠加：文字不直接画进 1× 像素精灵（9px 字在精灵里先糊成灰块，再被 1.5×/高分屏放大成马赛克），
// 而是渲染到 PLAQUE_SS 倍的高分辨率离屏画布，挂在精灵 .plaque 上；绘制精灵时再平滑缩回牌匾尺寸。
// 返回 { cv, x, y, w, h }：x/y/w/h 为相对精灵左上角的世界像素。
const PLAQUE_SS = 6;
const PLAQUE_FONT = '"KaiTi", "STKaiti", "Kaiti SC", "SimSun", "Songti SC", "Noto Serif CJK SC", serif';
// 牌匾文字排布（世界像素；供 buildPlaque 与回归测试共用）：去空白、按牌匾内区等比定字号并逐字等距居中
export function plaqueLayout(w, h, text) {
  const chars = Array.from(String(text || '').replace(/\s+/g, ''));
  if (!chars.length || w <= 0 || h <= 0) return null;
  const padX = 3.2, padY = 1.6;
  const innerW = w - padX * 2, innerH = h - padY * 2;
  const cellW = innerW / chars.length;
  const fs = Math.min(innerH * 1.16, cellW * 1.04);
  return { chars, fs, padX, padY, cellW, innerW, innerH, cy: h / 2 + fs * 0.03 };
}
function buildPlaque(plq, color = '#2a1c0c') {
  const lay = plaqueLayout(plq && plq.w, plq && plq.h, plq && plq.text);
  if (!lay) return null;
  const { chars, fs, padX, cellW, cy } = lay;
  const SS = PLAQUE_SS;
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(plq.w * SS));
  cv.height = Math.max(1, Math.round(plq.h * SS));
  const c = cv.getContext('2d');
  c.font = `700 ${fs * SS}px ${PLAQUE_FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const gold = color !== '#3a2c12' && color !== '#2a1c0c';
  for (let i = 0; i < chars.length; i++) {
    const cx = (padX + (i + 0.5) * cellW) * SS;
    // 阳刻/阴刻描边：金字压暗影，墨字压高光
    c.fillStyle = gold ? 'rgba(0,0,0,0.55)' : 'rgba(255,248,214,0.55)';
    c.fillText(chars[i], cx, (cy + fs * 0.085) * SS);
    c.fillStyle = color;
    c.fillText(chars[i], cx, cy * SS);
  }
  return { cv, x: plq.x, y: plq.y, w: plq.w, h: plq.h };
}
// 匾额文字叠加（norm 为 normalize 产物；plq 为画师坐标）
function addPlaque(cv, norm, W, H, plq, color = '#2a1c0c') {
  if (!plq || !plq.text) return;
  const dx = norm.ax - W / 2, dy = norm.ay - H;
  const pl = buildPlaque({ ...plq, x: plq.x + dx, y: plq.y + dy }, color);
  if (pl) cv.plaque = pl;
}

// 主角全向帧（down / up / side + right 镜像）：世界精灵与选人立绘共用
// v0.26.0：ov = 角色造型 + 装备穿戴覆盖色（sect.js heroLook）
export function buildHeroFrames(ov) {
  const hero = {};
  for (const dir of ['down', 'up', 'side']) {
    for (let ph = 0; ph < 6; ph++) {
      hero[dir + ph] = makeSprite(normalize(paintHero(dir, ph, ov || undefined), HERO_W / 2, HERO_H));
    }
  }
  for (let ph = 0; ph < 6; ph++) hero['right' + ph] = mirrorSprite(hero['side' + ph]);
  return hero;
}

// NPC 换装精灵全局缓存（v0.34）：8× 网格后单张画布面积 ×4，同一套皮肤在所有地图共用一份画布，
// 不再随每张地图各画一遍（否则 5 张地图各留一份 8× NPC 精灵，显存要翻好几倍）
const NPC_SPR_CACHE = {};
function npcSkinSprites(skin, ov) {
  if (!NPC_SPR_CACHE[skin]) {
    const set = {};
    for (const dir of ['down', 'up', 'side']) {
      for (let ph = 0; ph < 6; ph++) {
        const cv = makeSprite(normalize(paintHero(dir, ph, ov), HERO_W / 2, HERO_H));
        set[dir + ph] = cv;
        if (dir === 'side') set['right' + ph] = mirrorSprite(cv);
      }
    }
    NPC_SPR_CACHE[skin] = set;
  }
  return NPC_SPR_CACHE[skin];
}

// 怪物精灵全局共享缓存（v0.37.0）：精修后每只怪物上千块矩形，而怪物画师与地图无关——
// 只画一次，不再随每张地图各画一遍（否则切一张图就把 10 只怪物重描一遍）
let MONSTER_SPR = null;
function monsterSprites() {
  if (MONSTER_SPR) return MONSTER_SPR;
  const M = {};
  M.treant = makeSprite(normalize(paintTreant(), 26, 72));
  M.wildDog = makeSprite(normalize(paintWildDog(), 28, 36));
  M.bandit = makeSprite(normalize(paintBandit(), 22, 96));
  M.shanxiao = makeSprite(normalize(paintShanXiao(), 20, 60));
  M.spider = makeSprite(normalize(paintSpider(), 24, 36));
  M.turtle = makeSprite(normalize(paintTurtle(), 26, 36));
  M.monkey = makeSprite(normalize(paintMonkey(), 20, 48));
  M.stoneMonkey = makeSprite(normalize(paintStoneMonkey(), 22, 96));
  M.monkeyKing = makeSprite(normalize(paintMonkeyKing(), 26, 72));
  // 神兽守护（不出现在野外，默认赠予）：神龙（8× 网格 288×208，锚点底边中点）
  M.jiaolong = makeSprite(normalize(paintShenLong8x(), 144, 208));   // 横构图：底边中点（8× 网格 288×208）
  MONSTER_SPR = M;
  return M;
}

// 全量精灵缓存（每个地图构建一次）
export function buildSprites(world, heroLook = null) {
  const S = { hero: {}, pet: {}, npc: {}, tiles: {}, buildings: {}, decor: {}, monsters: {}, gates: {} };
  // 角色（left=side 原始，right=镜像；heroLook = 角色造型 + 装备外观覆盖色）
  S.hero = buildHeroFrames(heroLook);
  // 守护
  for (const dir of ['down', 'up', 'side']) {
    for (let ph = 0; ph < 6; ph++) {
      S.pet[dir + ph] = makeSprite(normalize(paintPet(dir, ph), PET_W / 2, PET_H));
    }
  }
  for (let ph = 0; ph < 6; ph++) S.pet['right' + ph] = mirrorSprite(S.pet['side' + ph]);
  // NPC 换装（v0.34：全局共享缓存，同一套皮肤只画一次）
  for (const [skin, ov] of Object.entries(NPC_SKINS)) {
    if (skin === 'hero') continue;
    S.npc[skin] = npcSkinSprites(skin, ov);
  }

  // —— 地砖 ——
  S.tiles.grass = [0, 1, 2, 3].map(i => makeTileSprite(paintGrassTile(11 + i * 97)));
  S.tiles.stone = [0, 1, 2, 3].map(i => makeTileSprite(paintStoneTile(31 + i * 53)));
  S.tiles.market = [0, 1, 2, 3].map(i => makeTileSprite(paintMarketTile(51 + i * 43)));
  S.tiles.plaza = makeTileSprite(paintPlazaTile(999));
  S.tiles.crownA = makeTileSprite(paintWallTile(5, 'crownA'));
  S.tiles.crownB = makeTileSprite(paintWallTile(6, 'crownB'));
  S.tiles.base = makeTileSprite(paintWallTile(7, 'base'));
  S.tiles.gate = makeTileSprite(paintStoneTile(123));
  S.tiles.sand = [0, 1, 2, 3].map(i => makeTileSprite(paintSandTile(71 + i * 41)));
  S.tiles.sandRoad = [0, 1].map(i => makeTileSprite(paintSandRoadTile(91 + i * 7)));
  S.tiles.rock = [0, 1, 2, 3].map(i => makeTileSprite(paintRockTile(71 + i * 37)));
  S.tiles.trail = [0, 1].map(i => makeTileSprite(paintTrailTile(91 + i * 61)));
  // v0.38.0 东海龙宫：海床 / 珠玉地 / 珊瑚礁壁
  S.tiles.seabed = [0, 1, 2, 3].map(i => makeTileSprite(paintSeabedTile(17 + i * 43)));
  S.tiles.pearl = [0, 1].map(i => makeTileSprite(paintPearlTile(3 + i * 31)));
  S.tiles.coral = [0, 1, 2, 3].map(i => makeTileSprite(paintCoralTile(23 + i * 37)));
  S.tiles.imperial = [0, 1].map(i => makeTileSprite(paintImperialTile(7 + i * 31)));
  S.tiles.redwallA = makeTileSprite(paintRedWallTile(3, 'a'));
  S.tiles.redwallB = makeTileSprite(paintRedWallTile(9, 'b'));
  S.tiles.water = [0, 1].map(i => makeTileSprite(paintWaterTile(13 + i * 29)));
  // 草缘 / 岸线 / 桥栏缓存
  S.tiles.stoneE = {};
  S.tiles.plazaE = {};
  S.tiles.marketE = {};
  S.tiles.waterE = {};
  S.tiles.bridgeE = {};
  S.tiles.rockE = {};
  S.tiles.trailE = {};
  S.tiles.pearlE = {};
  S.tiles.coralE = {};

  // —— 建筑 ——
  const ART = {
    palace:   { paint: paintPalaceHall, W: 240, H: 168, plaque: PALACE_PLAQUE, color: '#f0d878', shadow: 0.5 },
    pagoda:   { paint: paintPagoda, W: 76, H: 176, shadow: 0.36 },
    inn:      { paint: () => paintInn(), W: 150, H: 126, ax: 68, plaque: { ...INN_PLAQUE, text: '长安客栈', font: 11 }, shadow: 0.48 },
    innTea:   { paint: () => paintInn({ tea: true }), W: 150, H: 126, ax: 68, plaque: { ...INN_PLAQUE, font: 10 }, shadow: 0.48 },
    temple:   { paint: paintTempleHall, W: 164, H: 108, ax: 74, padY: 8, plaque: TEMPLE_PLAQUE, shadow: 0.5 },
    church:   { paint: paintChurch, W: 128, H: 104, ax: 62, plaque: CHURCH_PLAQUE, shadow: 0.46 },
    yamen:    { paint: paintYamen, W: 160, H: 112, ax: 74, padY: 9, plaque: YAMEN_PLAQUE, shadow: 0.5 },
    pavilion: { paint: paintPavilion, W: 72, H: 86, shadow: 0.4 },
  };
  for (const b of world.buildings) {
    if (b.art && ART[b.art]) {
      const A = ART[b.art];
      const ax0 = A.ax != null ? A.ax : A.W / 2;      // 正面中线（斜俯视建筑正面略偏左）
      const norm = normalize(b.tint === 'sea' ? seaRecolor(A.paint()) : A.paint(), ax0, A.H);
      const cv = makeSprite(norm);
      const plq = A.plaque ? { ...A.plaque, text: b.sign || A.plaque.text } : null;
      addPlaque(cv, norm, ax0 * 2, A.H - (A.padY || 0), plq, A.color || '#3a2c12');
      S.buildings[b.id] = cv;
      continue;
    }
    const wallH = b.bh * TILE - 20;
    const cfg = { w: b.bw * TILE, h: wallH, roofH: b.roofH, sign: b.sign, id: b.id, tiers: b.tiers, seed: b.bx * 31 + b.by * 17 };
    const rs = b.tint === 'sea' ? seaRecolor(paintBuilding(cfg)) : paintBuilding(cfg);
    // 建筑底边（含贴地阴影）对齐地块底边：以画师实际最低点作为锚点 y
    let maxY = 0;
    for (const r of rs) maxY = Math.max(maxY, r.y + r.h);
    const ayP = maxY;
    const norm = normalize(rs, b.bw * TILE / 2, ayP);
    const cv = makeSprite(norm);
    if (b.sign) {
      const sr = buildingSignRect(cfg);
      const sx = sr.x + (norm.ax - b.bw * TILE / 2);
      const sy = sr.y + (norm.ay - ayP);
      const pl = buildPlaque({ x: sx, y: sy, w: sr.w, h: sr.h, text: b.sign }, '#2a1c0c');
      if (pl) cv.plaque = pl;
    }
    S.buildings[b.id] = cv;
  }
  // 比武台
  {
    const norm = normalize(paintArenaBig(), 60, 92);
    const cv = makeSprite(norm);
    addPlaque(cv, norm, 120, 92, { ...ARENA_PLAQUE, text: world.arena ? world.arena.name : '比武台', font: 11 });
    S.buildings.arena = cv;
  }
  // —— 门楼 / 牌坊 ——
  {
    const normG = normalize(paintGateTower(), 64, 112);
    const cvG = makeSprite(normG);
    addPlaque(cvG, normG, 128, 112, { x: 48, y: 18, w: 32, h: 12, text: '长 安', font: 11 });
    S.gates.city = cvG;
  }
  {
    const normP = normalize(paintPalaceGate(), 68, 118);
    const cvP = makeSprite(normP);
    addPlaque(cvP, normP, 136, 118, { ...PALACE_GATE_PLAQUE, font: 11 }, '#f0d878');
    S.gates.palace = cvP;
  }
  {
    const normA = normalize(paintArchway(), 68, 68);
    const cvA = makeSprite(normA);
    addPlaque(cvA, normA, 136, 68, { ...ARCH_PLAQUE, text: '朱雀大街', font: 8.5 }, '#3a2c12');
    S.decor.archway = cvA;
  }

  // —— 树木 ——
  S.decor.tree = {
    willow: makeSprite(normalize(paintTree('willow', 7), 17, 44)),
    locust: makeSprite(normalize(paintTree('locust', 9), 17, 44)),
    peach: makeSprite(normalize(paintPeachTree(), 18, 47)),
    pine: makeSprite(normalize(paintPineTree(), 18, 50)),
  };
  // —— 市井装饰 ——
  S.decor.lantern = makeSprite(normalize(paintLantern(), 4, 46));
  S.decor.well = makeSprite(normalize(paintWell(), 11, 20));
  S.decor.stall = makeSprite(normalize(paintStall(13), 15, 26));
  S.decor.palm = makeSprite(normalize(paintPalmTree(5), 9, 46));
  S.decor.anvil = makeSprite(normalize(paintAnvil(), 9, 14));
  S.decor.driftwood = [0, 1, 2].map(i => makeSprite(normalize(paintDriftwood(41 + i * 29), 7, 8)));
  S.decor.banner = makeSprite(normalize(paintBanner(), 3, 40));
  S.decor.barrel = makeSprite(normalize(paintBarrel(), 5, 11));
  S.decor.crate = makeSprite(normalize(paintCrate(), 6, 9));
  S.decor.flower = [0, 1, 2, 3].map(i => makeSprite(normalize(paintFlower(31 + i * 89), 4, 4)));
  S.decor.rock = [0, 1].map(i => makeSprite(normalize(paintRock(71 + i * 53), 6, 9)));
  S.decor.lion = makeSprite(normalize(paintLion(), 10, 30));
  S.decor.censer = makeSprite(normalize(paintCenser(), 12, 32));
  S.decor.stonelamp = makeSprite(normalize(paintStoneLamp(), 6, 32));
  S.decor.peony = makeSprite(normalize(paintPeonyBed(), 18, 20));
  S.decor.rockery = makeSprite(normalize(paintRockery(), 13, 35));
  S.decor.bamboo = makeSprite(normalize(paintBamboo(), 11, 49));
  S.decor.notice = makeSprite(normalize(paintNotice(), 12, 35));
  S.decor.cart = makeSprite(normalize(paintCart(), 18, 25));
  S.decor.lotus = makeSprite(normalize(paintLotus(), 11, 13));
  S.decor.reed = makeSprite(normalize(paintReed(), 8, 29));
  S.decor.boat = makeSprite(normalize(paintBoat(), 28, 28));
  S.decor.cave = makeSprite(normalize(paintCaveHole(), 8, 11));
  S.decor.boulder = [0, 1, 2].map(i => makeSprite(normalize(paintBoulder(23 + i * 29), 7, 10)));
  // —— 东海龙宫（v0.38.0）：珊瑚 6 种 / 海草 4 帧摆动 / 珠贝 / 海星 / 海胆 / 夜明珠柱 / 海眼旋涡 4 帧 ——
  S.decor.coral = Array.from({ length: SEA_CORAL_KINDS }, (_, i) => makeSprite(normalize(paintCoral(i), 9, 23)));
  S.decor.seaweed = Array.from({ length: SEA_FRAMES }, (_, f) => makeSprite(normalize(paintSeaweed(1, f), 8, 30)));
  S.decor.clam = makeSprite(normalize(paintClam(), 7, 10));
  S.decor.starfish = [0, 1].map(i => makeSprite(normalize(paintStarfish(i), 4, 9)));
  S.decor.urchin = makeSprite(normalize(paintUrchin(), 4, 8));
  S.decor.pearllamp = makeSprite(normalize(paintPearlLamp(), 6, 40));
  S.decor.whirlpool = Array.from({ length: SEA_FRAMES }, (_, f) => makeTileSprite(paintWhirlpool(f)));
  S.ground = { compass: makeSprite(normalize(paintCompass(), 24, 24)) };
  // 战斗怪物精灵（v0.37.0：全局共享缓存，见 monsterSprites）
  S.monsters = monsterSprites();
  return S;
}

/* ===================== 地砖选取 ===================== */
function neighborTile(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h) return -1;
  return world.tiles[ty * world.w + tx];
}
// 邻接草地的方向掩码 N1 E2 S4 W8
function grassMask(world, tx, ty) {
  return (neighborTile(world, tx, ty - 1) === T_GRASS ? 1 : 0)
    | (neighborTile(world, tx + 1, ty) === T_GRASS ? 2 : 0)
    | (neighborTile(world, tx, ty + 1) === T_GRASS ? 4 : 0)
    | (neighborTile(world, tx - 1, ty) === T_GRASS ? 8 : 0);
}
function edgesFromMask(m) {
  return { n: !!(m & 1), e: !!(m & 2), s: !!(m & 4), w: !!(m & 8) };
}
// 邻接「非珠玉地」的方向掩码（水晶宫珠玉地到海床 / 大道的过渡边；画布外不算）
function seabedMask(world, tx, ty) {
  const other = (x, y) => { const n = neighborTile(world, x, y); return n !== T_PEARL && n !== -1; };
  return (other(tx, ty - 1) ? 1 : 0) | (other(tx + 1, ty) ? 2 : 0) | (other(tx, ty + 1) ? 4 : 0) | (other(tx - 1, ty) ? 8 : 0);
}
function pickTile(S, world, tx, ty, time = 0) {
  const t = world.tiles[ty * world.w + tx];
  switch (t) {
    case T_GRASS: return S.tiles.grass[(tx * 7 + ty * 13) & 3];
    case T_STONE: {
      const vi = (tx * 5 + ty * 3) & 3;
      const m = grassMask(world, tx, ty);
      if (!m) return S.tiles.stone[vi];
      const key = m + '_' + vi;
      if (!S.tiles.stoneE[key]) S.tiles.stoneE[key] = makeTileSprite(paintStoneTile(31 + vi * 53, edgesFromMask(m)));
      return S.tiles.stoneE[key];
    }
    case T_SAND: return S.tiles.sand[(tx * 5 + ty * 11) % 4];
    case T_SANDROAD: return S.tiles.sandRoad[(tx + ty) % 2];
    case T_PLAZA: {
      const m = grassMask(world, tx, ty);
      if (!m) return S.tiles.plaza;
      if (!S.tiles.plazaE[m]) S.tiles.plazaE[m] = makeTileSprite(paintPlazaTile(999, edgesFromMask(m)));
      return S.tiles.plazaE[m];
    }
    case T_MARKET: {
      const vi = (tx * 3 + ty * 5) & 3;
      const m = grassMask(world, tx, ty);
      if (!m) return S.tiles.market[vi];
      const key = m + '_' + vi;
      if (!S.tiles.marketE[key]) S.tiles.marketE[key] = makeTileSprite(paintMarketTile(51 + vi * 43, edgesFromMask(m)));
      return S.tiles.marketE[key];
    }
    case T_IMPERIAL: return S.tiles.imperial[(tx + ty) & 1];
    case T_REDWALL: return ((tx + ty) & 1) ? S.tiles.redwallA : S.tiles.redwallB;
    case T_ROCK: {
      const vi = (tx * 5 + ty * 11) % 4;
      const m = grassMask(world, tx, ty);
      if (!m) return S.tiles.rock[vi];
      const key = m + '_' + vi;
      if (!S.tiles.rockE[key]) S.tiles.rockE[key] = makeTileSprite(paintRockTile(71 + vi * 37, edgesFromMask(m)));
      return S.tiles.rockE[key];
    }
    case T_TRAIL: {
      const vi = (tx + ty) & 1;
      const m = grassMask(world, tx, ty);
      if (!m) return S.tiles.trail[vi];
      const key = m + '_' + vi;
      if (!S.tiles.trailE[key]) S.tiles.trailE[key] = makeTileSprite(paintTrailTile(91 + vi * 61, edgesFromMask(m)));
      return S.tiles.trailE[key];
    }
    case T_WATER: {
      const isWater = (x, y) => { const n = neighborTile(world, x, y); return n === T_WATER || n === T_BRIDGE; };
      const m = (isWater(tx, ty - 1) ? 0 : 1) | (isWater(tx + 1, ty) ? 0 : 2) | (isWater(tx, ty + 1) ? 0 : 4) | (isWater(tx - 1, ty) ? 0 : 8);
      const seed = 13 + ((tx * 3 + ty * 5) & 1) * 29;
      const key = m + '_' + seed;
      if (!S.tiles.waterE[key]) S.tiles.waterE[key] = [0, 1, 2].map(f => makeTileSprite(paintWaterTile(seed, edgesFromMask(m), f)));
      const fr = Math.floor(time * 2.4 + tx * 0.9 + ty * 1.7) % 3; // 波光错相位漂移
      return S.tiles.waterE[key][fr];
    }
    case T_BRIDGE: {
      const railN = neighborTile(world, tx, ty - 1) !== T_BRIDGE;
      const railS = neighborTile(world, tx, ty + 1) !== T_BRIDGE;
      const key = (railN ? 1 : 0) | (railS ? 2 : 0);
      if (!S.tiles.bridgeE[key]) S.tiles.bridgeE[key] = makeTileSprite(paintBridgeTile(77, { railN, railS }));
      return S.tiles.bridgeE[key];
    }
    case T_SEABED: return S.tiles.seabed[(tx * 7 + ty * 13) & 3];
    case T_PEARL: {
      const vi = (tx + ty) & 1;
      const m = seabedMask(world, tx, ty);
      if (!m) return S.tiles.pearl[vi];
      const key = m + '_' + vi;
      if (!S.tiles.pearlE[key]) S.tiles.pearlE[key] = makeTileSprite(paintPearlTile(3 + vi * 31, edgesFromMask(m)));
      return S.tiles.pearlE[key];
    }
    case T_CORAL: {
      // 礁壁靠海床的一侧描出受光 / 背光边
      const vi = (tx * 5 + ty * 11) % 4;
      const other = (x, y) => { const n = neighborTile(world, x, y); return n !== T_CORAL && n !== -1; };
      const m = (other(tx, ty - 1) ? 1 : 0) | (other(tx + 1, ty) ? 2 : 0) | (other(tx, ty + 1) ? 4 : 0) | (other(tx - 1, ty) ? 8 : 0);
      if (!m) return S.tiles.coral[vi];
      const key = m + '_' + vi;
      if (!S.tiles.coralE[key]) S.tiles.coralE[key] = makeTileSprite(paintCoralTile(23 + vi * 37, edgesFromMask(m)));
      return S.tiles.coralE[key];
    }
    case T_CROWN: return ((tx + ty) & 1) === 0 ? S.tiles.crownA : S.tiles.crownB;
    case T_BASE: return S.tiles.base;
    case T_GATE: return S.tiles.gate;
    default: return S.tiles.grass[0];
  }
}

/* ===================== 主场景绘制 ===================== */
/** G: {world, hero, pet, npcs, sprites, cam, path, pathGoal, time} */
export function drawWorld(ctx, G) {
  const { world, hero, pet, npcs, sprites: S } = G;
  const pets = Array.isArray(G.pets) && G.pets.length ? G.pets : (pet ? [pet] : []);
  // 镜头缩放：世界层按 WORLD_ZOOM 绘制（HUD 仍在 512×384 逻辑空间，保持小图标不抢戏）
  const Z = WORLD_ZOOM;
  // 相机对齐到「后备缓冲物理像素」而非整数世界像素：1 世界像素 = Z×HI 后备像素（如 3px），
  // 若按世界像素取整，移动时整屏会以 3px 为步长一顿一顿地跳（1.5× 缩放下最明显）。
  // 对齐到物理像素后，相机每帧可平滑移动 1 物理像素，瓦片/精灵仍落在完整像素上不糊不抖。
  const HI = (ctx.getTransform && ctx.getTransform().a) || 1;
  const k = Z * HI;
  const q = v => Math.round(v * k) / k;
  const cam = { x: q(G.cam.x), y: q(G.cam.y), k };
  const wx = v => Math.round((v - cam.x) * k) / k;   // 世界 x → 对齐物理像素后的世界坐标
  const wy = v => Math.round((v - cam.y) * k) / k;
  const viewW = VIEW_W / Z, viewH = VIEW_H / Z;
  ctx.save();
  ctx.scale(Z, Z);
  // 1) 地面 tiles（视口范围）
  const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(world.w - 1, Math.ceil((cam.x + viewW) / TILE)), y1 = Math.min(world.h - 1, Math.ceil((cam.y + viewH) / TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      ctx.drawImage(pickTile(S, world, tx, ty, G.time || 0), q(tx * TILE) - cam.x, q(ty * TILE) - cam.y);
    }
  }

  // 1.5) 地饰平铺层（广场罗盘等）
  for (const gd of world.groundDecors || []) {
    const cv = S.ground && S.ground[gd.kind];
    if (cv) ctx.drawImage(cv, wx(gd.x - cv.width / 2), wy(gd.y - cv.height / 2));
  }
  // 1.55) 海眼旋涡（铺在水面上的动画地饰；东海龙宫 / 长安东郊）
  if (S.decor.whirlpool) {
    for (const d of world.decors) {
      if (d.kind !== 'whirlpool') continue;
      const fr = Math.floor((G.time || 0) * 5 + d.x * 0.7 + d.y * 1.3) % S.decor.whirlpool.length;
      ctx.drawImage(S.decor.whirlpool[fr], q(d.x * TILE) - cam.x, q(d.y * TILE) - cam.y);
    }
  }

  // 1.8) 前置建筑层：城门楼 / 朱雀门 / 朱雀牌坊（角色始终绘制其上，可从门洞牌坊下穿行）
  for (const gt of world.gates || []) {
    drawShadow(ctx, gt.x - cam.x, gt.y - cam.y, 56, 0.3);
    drawAnchored(ctx, S.gates[gt.kind === 'palace' ? 'palace' : 'city'], gt.x, gt.y, cam);
  }
  if (world.palaceGate) {
    const pg = world.palaceGate;
    drawShadow(ctx, pg.x - cam.x, pg.y - cam.y, 58, 0.28);
    drawAnchored(ctx, S.gates.palace, pg.x, pg.y, cam);
  }
  for (const aw of world.archways || []) {
    drawAnchored(ctx, S.decor.archway, aw.x, aw.y, cam);
  }

  // 2) 收集实体 → 按 y 排序
  const ents = [];
  for (const b of world.buildings) {
    const hw = (b.art === 'pagoda') ? 28 : b.bw * TILE * 0.46;
    ents.push({
      y: (b.by + b.bh) * TILE,
      draw: () => {
        if (b.art !== 'pagoda') drawShadow(ctx, (b.bx + b.bw / 2) * TILE - cam.x, (b.by + b.bh) * TILE - cam.y, hw, 0.24);
        drawAnchored(ctx, S.buildings[b.id], (b.bx + b.bw / 2) * TILE, (b.by + b.bh) * TILE, cam);
      },
    });
  }
  if (world.arena) {
    const a = world.arena;
    ents.push({ y: (a.by + a.bh) * TILE, draw: () => {
      drawShadow(ctx, (a.bx + a.bw / 2) * TILE - cam.x, (a.by + a.bh) * TILE - cam.y, a.bw * TILE * 0.45, 0.22);
      drawAnchored(ctx, S.buildings.arena, (a.bx + a.bw / 2) * TILE, (a.by + a.bh) * TILE, cam);
    } });
  }
  for (const d of world.decors) {
    const px = d.x * TILE + 8, py = (d.y + 1) * TILE;
    switch (d.kind) {
      case 'tree':
        // 树保持静止（旧版按整像素 Math.round 左右摆，缩放后像抖动，已去掉）
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 13, 0.26); drawAnchored(ctx, S.decor.tree[d.tree] || S.decor.tree.locust, px, py, cam); } });
        break;
      case 'boulder':
        ents.push({ y: py - 2, draw: () => {
          const cv = S.decor.boulder[(d.x * 7 + d.y * 13) % 3];
          drawShadow(ctx, px - cam.x, py - cam.y, 7, 0.26);
          ctx.drawImage(cv, wx(d.x * TILE + 2), wy(d.y * TILE + 4));
        } });
        break;
      case 'cave':
        ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.cave, px, py, cam) });
        break;
      case 'palm':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 12, 0.26); drawAnchored(ctx, S.decor.palm, px, py, cam); } });
        break;
      case 'driftwood':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 8, 0.22); drawAnchored(ctx, S.decor.driftwood[d.v || 0], px, py, cam); } });
        break;
      case 'anvil':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 8, 0.3); drawAnchored(ctx, S.decor.anvil, px, py, cam); } });
        break;
      case 'lantern':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 6, 0.3); drawAnchored(ctx, S.decor.lantern, px, py, cam); } });
        break;
      case 'stonelamp':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 6, 0.28); drawAnchored(ctx, S.decor.stonelamp, px, py, cam); } });
        break;
      case 'well':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 11, 0.26); drawAnchored(ctx, S.decor.well, px, py, cam); } });
        break;
      case 'banner':
        ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.banner, px, py, cam) });
        break;
      case 'barrel':
        ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.barrel, px, py, cam) });
        break;
      case 'crate':
        ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.crate, px, py, cam) });
        break;
      case 'stall':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 15, 0.24); drawAnchored(ctx, S.decor.stall, px, py, cam); } });
        break;
      case 'lion':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 9, 0.26); drawAnchored(ctx, S.decor.lion, px, py, cam); } });
        break;
      case 'censer':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 11, 0.26); drawAnchored(ctx, S.decor.censer, px, py, cam); } });
        break;
      case 'peony':
        ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.peony, px, py, cam) });
        break;
      case 'rockery':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 12, 0.24); drawAnchored(ctx, S.decor.rockery, px, py, cam); } });
        break;
      case 'bamboo':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 9, 0.22); drawAnchored(ctx, S.decor.bamboo, px, py, cam); } });
        break;
      case 'notice':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 10, 0.26); drawAnchored(ctx, S.decor.notice, px, py, cam); } });
        break;
      case 'cart':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 16, 0.26); drawAnchored(ctx, S.decor.cart, px, py, cam); } });
        break;
      case 'boat':
        ents.push({ y: py, draw: () => {
          drawShadow(ctx, px - cam.x, py - 3 - cam.y, 24, 0.22);
          if (d.flip) drawAnchoredFlip(ctx, S.decor.boat, px, py, cam);
          else drawAnchored(ctx, S.decor.boat, px, py, cam);
        } });
        break;
      case 'lotus':
        ents.push({ y: py - 6, draw: () => drawAnchored(ctx, S.decor.lotus, px, py - 3, cam) });
        break;
      case 'reed':
        ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.reed, px, py, cam) });
        break;
      // —— 东海龙宫（v0.38.0）——
      case 'coral':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 7, 0.24); drawAnchored(ctx, S.decor.coral[(d.seed || 0) % S.decor.coral.length], px, py, cam); } });
        break;
      case 'seaweed': {
        const fr = Math.floor((G.time || 0) * 2.2 + (d.seed || 0) * 0.37) % S.decor.seaweed.length;
        ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.seaweed[fr], px, py, cam) });
        break;
      }
      case 'clam':
        ents.push({ y: py - 3, draw: () => ctx.drawImage(S.decor.clam, wx(d.x * TILE + 1), wy(d.y * TILE + 6)) });
        break;
      case 'starfish':
        ents.push({ y: py - 4, draw: () => ctx.drawImage(S.decor.starfish[(d.seed || 0) % 2], wx(d.x * TILE + 4), wy(d.y * TILE + 7)) });
        break;
      case 'urchin':
        ents.push({ y: py - 3, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 4, 0.26); ctx.drawImage(S.decor.urchin, wx(d.x * TILE + 4), wy(d.y * TILE + 8)); } });
        break;
      case 'pearllamp':
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 6, 0.28); drawAnchored(ctx, S.decor.pearllamp, px, py, cam); } });
        break;
      case 'flower':
        ents.push({ y: py - 4, draw: () => {
          const seed = d.seed != null ? d.seed : (d.x * 57 + d.y * 131);
          const cv = S.decor.flower[seed % 4];
          ctx.drawImage(cv, wx(d.x * TILE + 4), wy(d.y * TILE + 6));
        } });
        break;
      case 'rock':
        ents.push({ y: py - 3, draw: () => {
          const seed = d.seed != null ? d.seed : (d.x * 61 + d.y * 97);
          const cv = S.decor.rock[seed % 2];
          ctx.drawImage(cv, wx(d.x * TILE + 2), wy(d.y * TILE + 5));
        } });
        break;
    }
  }
  for (const n of npcs) {
    const ph = phaseFor(n);
    const key = (n.skin || 'hero') + dirOf(n) + ph;
    const cv = n.skin ? (S.npc[n.skin] && S.npc[n.skin][dirOf(n) + ph]) : S.hero[key];
    ents.push({
      y: n.y,
      draw: () => {
        drawShadow(ctx, n.x - cam.x, n.y - cam.y, 5);
        drawActor(ctx, cv, n.x, n.y, cam);
        drawNameTag(ctx, wx(n.x), wy(n.y - actorH(cv) - 7), n.name, '#f0d27a');
      },
    });
  }
  // 守护（v0.29.5 多守护出战：按出战列表逐只绘制，各自名字牌独立）
  for (const g of pets) {
    const isMonster = !!g.monsterId;
    const ph = phaseFor(g);
    const cv = isMonster ? S.monsters[g.monsterId] : S.pet[(mirrored(g) ? 'right' : dirOf(g)) + ph];
    if (!cv) continue;
    ents.push({
      y: g.y,
      draw: () => {
        drawShadow(ctx, g.x - cam.x, g.y - cam.y, isMonster ? Math.max(4, Math.round(cv.width * 0.35 * CHAR_SCALE)) : 5);
        drawActor(ctx, cv, g.x, g.y, cam);
        drawNameTag(ctx, wx(g.x), wy(g.y - actorH(cv) - 6), g.name || '守护', '#9af09a');
      },
    });
  }
  // 主角
  {
    const ph = phaseFor(hero);
    const cv = S.hero[(mirrored(hero) ? 'right' : dirOf(hero)) + ph];
    ents.push({
      y: hero.y,
      draw: () => {
        drawShadow(ctx, hero.x - cam.x, hero.y - cam.y, 5);
        drawActor(ctx, cv, hero.x, hero.y, cam);
        if (hero.name) drawNameTag(ctx, wx(hero.x), wy(hero.y - actorH(cv) - 7), hero.name, '#f4df9a');
      },
    });
  }
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.draw();

  // 2.5) 灯火暖光（叠加发光，随时间呼吸）
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const d of world.decors) {
    if (d.kind !== 'lantern' && d.kind !== 'stonelamp' && d.kind !== 'pearllamp') continue;
    const isLamp = d.kind === 'lantern', isPearl = d.kind === 'pearllamp';
    const lx = d.x * TILE + 8 - cam.x, ly = (d.y + 1) * TILE - (isLamp ? 40 : isPearl ? 29 : 24) - cam.y;
    if (lx < -36 || lx > viewW + 36 || ly < -36 || ly > viewH + 36) continue;
    const pulse = (0.72 + 0.28 * Math.sin((G.time || 0) * 2.6 + d.x * 1.7)) * (G.dayGlow || 1);
    const rad = isLamp ? 26 : isPearl ? 20 : 18;
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, rad);
    g.addColorStop(0, isPearl ? 'rgba(170,240,235,' + (0.30 * pulse).toFixed(3) + ')' : 'rgba(255,190,90,' + ((isLamp ? 0.32 : 0.24) * pulse).toFixed(3) + ')');
    g.addColorStop(1, isPearl ? 'rgba(120,220,215,0)' : 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
  }
  ctx.restore();

  // 3) 自动寻路指示：淡色路点引导 + 目的地脉动标记（地面金 / NPC 绿 / 传送口青）
  if (G.path && G.path.length) {
    // 沿剩余路线每隔约 20px 点一颗淡色小点（贴地不抢戏）
    ctx.fillStyle = 'rgba(244,223,154,0.34)';
    let prev = { x: hero.x, y: hero.y };
    for (const wp of G.path) {
      const dx = wp.x - prev.x, dy = wp.y - prev.y;
      const len = Math.hypot(dx, dy);
      for (let d = 18; d < len - 4; d += 20) {
        const sx = prev.x + dx * (d / len) - cam.x, sy = prev.y + dy * (d / len) - cam.y;
        if (sx < -2 || sx > viewW + 2 || sy < -2 || sy > viewH + 2) continue;
        ctx.fillRect(sx - 1, sy - 1, 2, 2);
      }
      prev = wp;
    }
  }
  if (G.pathGoal) {
    const mx = G.pathGoal.x - cam.x, my = G.pathGoal.y - cam.y;
    const pulse = 0.5 + 0.5 * Math.sin((G.time || 0) * 5.2);
    const col = G.pathGoal.kind === 'exit' ? 'rgba(150,225,250,'
      : G.pathGoal.kind === 'npc' ? 'rgba(150,235,160,' : 'rgba(244,223,154,';
    ctx.strokeStyle = col + (0.55 + 0.35 * pulse).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(mx, my, 5 + pulse * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = col + '0.78)';
    ctx.beginPath();
    ctx.moveTo(mx, my - 3); ctx.lineTo(mx + 3, my); ctx.lineTo(mx, my + 3); ctx.lineTo(mx - 3, my);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1;
  }
  ctx.restore();

  // 3.5) 城门去向牌：画在世界之上、HUD 之下（逻辑坐标），自动避开四角 HUD 面板
  drawGateSigns(ctx, world, cam);

  // 2.5) 昼夜色调层（restore 后为全屏逻辑空间；世界之上、HUD 之下）
  {
    // 东海龙宫在海底：不看时辰，恒为一层幽蓝（夜明珠常亮）
    const tint = G.world.id === 'longgong' ? { a: 0.17, rgb: [16, 60, 100], glow: 0.75 } : dayTint(G.time || 0);
    G.dayGlow = tint.glow;
    if (tint.a > 0 && tint.rgb) {
      ctx.fillStyle = `rgba(${tint.rgb.join(',')},${tint.a.toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }
  // 2.55) 地图氛围粒子（世界层内，随镜头缩放）
  drawAmbient(ctx, G, VIEW_W, VIEW_H); // restore 后为全屏逻辑空间（与暗角同层）
  // 2.6) 全屏暗角（按设备分辨率实时绘制渐变，避免低分辨率贴图放大发糊）
  drawVignette(ctx);
}

// 锚点绘制：按相机粒度 k（每个世界像素的后备物理像素数）对齐，避免世界像素取整造成的整屏跳格
function snapCam(v, cam) { const k = cam.k || 1; return Math.round(v * k) / k; }
function drawAnchored(ctx, cv, ax, ay, cam) {
  if (!cv) return;
  const x = snapCam(ax - cv.width / 2 - cam.x, cam), y = snapCam(ay - cv.height - cam.y, cam);
  ctx.drawImage(cv, x, y);
  const pl = cv.plaque;
  if (pl) {
    // 仅牌匾文字这一小块开启平滑：高分辨率字模缩到屏幕尺寸保持清晰，建筑本体仍是像素硬边
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(pl.cv, snapCam(x + pl.x, cam), snapCam(y + pl.y, cam), pl.w, pl.h);
    ctx.imageSmoothingEnabled = false;
  }
}
// 场景人物 / 守护：按 CHAR_SCALE 缩小绘制（与屋舍高度保持 ~1:2.6 的比例）
// 源为 8× 超精细网格（v0.34），非整数缩放开平滑下采样，格子更细且不丢行（人物柔化、场景保持硬边）
function drawActor(ctx, cv, ax, ay, cam) {
  if (!cv) return;
  const dw = actorW(cv), dh = actorH(cv);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(cv, snapCam(ax - dw / 2 - cam.x, cam), snapCam(ay - dh - cam.y, cam), dw, dh);
  ctx.imageSmoothingEnabled = false;
}
function actorW(cv) { return Math.max(1, Math.round(cv.width * CHAR_SCALE)); }
function actorH(cv) { return Math.max(1, Math.round(cv.height * CHAR_SCALE)); }
function drawAnchoredFlip(ctx, cv, ax, ay, cam) {
  if (!cv) return;
  const x = snapCam(ax - cv.width / 2 - cam.x, cam), y = snapCam(ay - cv.height - cam.y, cam);
  ctx.save();
  ctx.translate(x + cv.width, y);
  ctx.scale(-1, 1);
  ctx.drawImage(cv, 0, 0);
  ctx.restore();
}

function drawShadow(ctx, px, py, halfW, alpha = 0.32) {
  if (halfW <= 0) return;
  ctx.fillStyle = `rgba(14,10,5,${(alpha * 0.55).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(px, py - 1.5, halfW * 1.25, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(14,10,5,${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(px, py - 1.5, halfW, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

// 暗角（实时径向渐变，随画布高分辨率清晰呈现）
export // 地图氛围粒子：长安 = 柳絮飘瓣；傲来 = 远处海鸥 + 波光微闪（确定性相位，无状态）
function drawAmbient(ctx, G, vw, vh) {
  const sea = G.world.id === 'aolai';
  const t = G.time;
  ctx.save();
  if (sea) {
    // 三只远处海鸥（V 形双笔，缓慢横穿 + 轻微上下）
    for (let i = 0; i < 3; i++) {
      const px = ((i * 233 + t * (7 + i * 2)) % (vw + 60)) - 30;
      const py = 26 + i * 14 + Math.sin(t * 1.3 + i * 2) * 3;
      ctx.strokeStyle = 'rgba(240,246,250,0.6)';
      ctx.lineWidth = 1;
      const wing = Math.sin(t * 7 + i) > 0 ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.moveTo(px - wing, py); ctx.lineTo(px + 1.5, py - 1.2); ctx.lineTo(px + 1.5 + wing, py);
      ctx.stroke();
    }
    // 波光微闪（海面区域随机闪点）
    for (let i = 0; i < 10; i++) {
      const px = ((i * 173 + Math.sin(t * 0.8 + i * 1.7) * 30 + t * 3) % vw);
      const py = ((i * 97) % vh);
      const tw = Math.sin(t * (2.2 + i * 0.35) + i) ;
      if (tw > 0.55) {
        ctx.fillStyle = `rgba(214,244,255,${(0.5 * tw).toFixed(2)})`;
        ctx.fillRect(Math.round(px), Math.round(py), 2, 1);
      }
    }
  } else if (G.world.id === 'longgong') {
    // 东海龙宫：斜射的天光光柱（缓慢漂移明暗）+ 一串串上升的气泡（左右摇摆）
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 137 + t * 3) % (vw + 160)) - 80;
      const a = 0.05 + 0.035 * (0.5 + 0.5 * Math.sin(t * 0.5 + i * 1.9));
      const g = ctx.createLinearGradient(x, 0, x + 90, vh);
      g.addColorStop(0, `rgba(170,235,235,${a.toFixed(3)})`);
      g.addColorStop(1, 'rgba(170,235,235,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 14, 0); ctx.lineTo(x + 18, 0); ctx.lineTo(x + 108, vh); ctx.lineTo(x + 58, vh);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 20; i++) {
      const bx = (i * 97 + (i % 3) * 31) % vw, sp = 9 + (i % 4) * 4, ph = i * 1.7;
      const y = vh - ((i * 53 + t * sp) % (vh + 20));
      const x = bx + Math.sin(t * 1.6 + ph) * 4;
      const r = i % 3 === 0 ? 2 : 1;
      ctx.fillStyle = 'rgba(214,244,250,0.5)';
      ctx.fillRect(Math.round(x), Math.round(y), r, r);
      if (r === 2) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
    }
  } else if (G.world.id === 'huaguo') {
    // 落叶 + 桃花瓣：9 枚，缓落 + 摆动 + 翻面
    for (let i = 0; i < 9; i++) {
      const petal = i % 3 === 0;
      const sway = Math.sin(t * 0.7 + i * 2.1) * 16;
      const px = ((i * 167 + sway + t * 6) % (vw + 40)) - 20;
      const py = ((i * 131 + t * (10 + (i % 3) * 4)) % (vh + 40)) - 20;
      const wdt = Math.sin(t * 2 + i) > 0 ? 3 : 2;
      ctx.fillStyle = petal ? 'rgba(232,176,192,0.72)' : (i % 2 ? 'rgba(168,152,74,0.58)' : 'rgba(120,110,52,0.52)');
      ctx.fillRect(Math.round(px), Math.round(py), wdt, 2);
    }
  } else {
    // 柳絮 / 落瓣：8 枚，斜落 + 横向摇摆
    for (let i = 0; i < 8; i++) {
      const sway = Math.sin(t * 0.9 + i * 2.4) * 12;
      const px = ((i * 151 + sway + t * 5) % (vw + 30)) - 15;
      const py = ((i * 113 + t * (8 + (i % 3) * 3)) % (vh + 30)) - 15;
      const a = 0.32 + 0.22 * Math.sin(t * 1.4 + i);
      const col = i % 3 === 2 ? '#e8dcbc' : '#f2f4ea';
      ctx.fillStyle = col + Math.round(a * 255).toString(16).padStart(2, '0');
      ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
      if (i % 3 === 0) ctx.fillStyle = col; ctx.globalAlpha = a * 0.5; ctx.fillRect(Math.round(px) - 1, Math.round(py) + 2, 1, 1); ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

export function drawVignette(ctx) {
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.44, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.86);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(10,7,4,0.32)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// 城门去向牌（逻辑坐标，画在世界之后 / HUD 之前）：青点 = 传送口，牌面“某门 → 目标地图”，
// 下方小三角指向城门楼；贴近屏幕边缘时自动避让左上角色栏、右上小地图与顶中标题。
function drawGateSigns(ctx, world, cam) {
  if (!world.gates || !world.gates.length) return;
  const Z = WORLD_ZOOM;
  ctx.save();
  ctx.font = 'bold 11px "KaiTi", "STKaiti", "SimSun", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 1;
  for (const g of world.gates) {
    if (!g.to || !g.name) continue;
    const text = `${g.name} → ${g.dest || ''}`;
    const px = (g.x - cam.x) * Z;                 // 城门楼中线（逻辑 x）
    const py = (g.y - 122 - cam.y) * Z;           // 牌底 / 尖角位置
    if (px < -90 || px > VIEW_W + 90 || py < -70 || py > VIEW_H + 60) continue;
    const tw = ctx.measureText(text).width;
    const pw = Math.ceil(tw) + 26, ph = 20;
    let x0 = Math.round(px - pw / 2), y0 = Math.round(py - ph - 5);
    // 安全区（让开顶中标题与底部消息栏）
    x0 = Math.max(6, Math.min(VIEW_W - 6 - pw, x0));
    y0 = Math.max(42, y0);
    const hits = (rx, ry, rw, rh) => x0 < rx + rw && x0 + pw > rx && y0 < ry + rh && y0 + ph > ry;
    // 右上小地图 + 舆图按钮区：牌移到小地图左侧
    if (hits(VIEW_W - 132, 0, 132, 128)) { x0 = Math.min(x0, VIEW_W - 132 - pw - 8); y0 = Math.max(y0, 46); }
    // 左上角色栏：牌下移到栏下
    if (hits(0, 0, 158, 66)) { y0 = 72; x0 = Math.max(6, x0); }
    // 顶中标题 / 时辰
    if (hits(VIEW_W / 2 - 92, 0, 184, 40)) y0 = Math.max(y0, 46);
    // 木牌底 + 上沿高光 + 金边
    ctx.fillStyle = 'rgba(20,13,7,0.9)';
    ctx.fillRect(x0, y0, pw, ph);
    ctx.fillStyle = 'rgba(255,236,170,0.16)';
    ctx.fillRect(x0 + 1, y0 + 1, pw - 2, 1);
    ctx.strokeStyle = 'rgba(216,179,74,0.9)';
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, pw - 1, ph - 1);
    // 下方指向城门的小三角（落在牌面范围内）
    const tipX = Math.max(x0 + 12, Math.min(x0 + pw - 12, Math.round(px)));
    ctx.fillStyle = 'rgba(20,13,7,0.9)';
    ctx.beginPath();
    ctx.moveTo(tipX - 5, y0 + ph - 0.5); ctx.lineTo(tipX + 5, y0 + ph - 0.5); ctx.lineTo(tipX, y0 + ph + 6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(216,179,74,0.75)';
    ctx.beginPath();
    ctx.moveTo(tipX - 5, y0 + ph); ctx.lineTo(tipX, y0 + ph + 6); ctx.lineTo(tipX + 5, y0 + ph);
    ctx.stroke();
    // 传送口青点 + 文字
    ctx.fillStyle = '#5fd0ea';
    ctx.fillRect(x0 + 7, y0 + ph / 2 - 2.5, 5, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillText(text, x0 + 17.5, y0 + ph / 2 + 1);
    ctx.fillStyle = '#f4e6b8';
    ctx.fillText(text, x0 + 17, y0 + ph / 2 + 0.5);
  }
  ctx.restore();
}

// 名牌：带底衬 + 描边（世界坐标单位；经 WORLD_ZOOM 放大后约合 10.5 逻辑像素，清晰可读）
function drawNameTag(ctx, x, y, text, color) {
  ctx.font = '6px "KaiTi", "STKaiti", "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = Math.max(20, ctx.measureText(text).width + 6);
  ctx.fillStyle = 'rgba(12,9,5,0.78)';
  ctx.fillRect(x - w / 2, y - 4.5, w, 9);
  ctx.strokeStyle = 'rgba(201,162,39,0.6)';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(x - w / 2 + 0.4, y - 4.2, w - 0.8, 8.4);
  ctx.lineWidth = 1;
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillText(text, x + 0.5, y + 0.5);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
}
