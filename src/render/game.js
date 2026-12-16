// 世界场景渲染：tile 底图（草/石/广场/市集/御道/渠水/石桥/宫墙）+ 前置门楼牌坊 + 实体 y 排序

import { VIEW_W, VIEW_H, TILE, PAL } from '../core/constants.js';
import {
  T_GRASS, T_STONE, T_WALL, T_CROWN, T_BASE, T_GATE, T_PLAZA,
  T_BRIDGE, T_WATER, T_IMPERIAL, T_REDWALL, T_MARKET,
} from '../core/world.js';
import {
  paintGrassTile, paintStoneTile, paintPlazaTile, paintWallTile, paintBuilding, buildingSignRect,
  paintTree, paintLantern, paintWell, paintStall, paintGateTower, paintCompass, paintBarrel, paintCrate,
  paintBanner, paintFlower, paintRock,
} from '../core/pixel.js';
import {
  paintMarketTile, paintWaterTile, paintBridgeTile, paintImperialTile, paintRedWallTile,
  paintPalaceHall, PALACE_PLAQUE, paintPalaceGate, PALACE_GATE_PLAQUE,
  paintPagoda, paintInn, INN_PLAQUE, paintTempleHall, TEMPLE_PLAQUE,
  paintChurch, CHURCH_PLAQUE, paintYamen, YAMEN_PLAQUE, paintPavilion,
  paintArchway, ARCH_PLAQUE, paintArenaBig, ARENA_PLAQUE,
  paintLion, paintCenser, paintStoneLamp, paintPeonyBed, paintRockery, paintBamboo,
  paintNotice, paintCart, paintLotus, paintReed, paintBoat, paintPeachTree, paintPineTree,
} from '../core/art_changan.js';
import { normalize, makeSprite, makeTileSprite, mirrorSprite } from './sprites.js';
import { paintHero, HERO_W, HERO_H } from '../core/art_hero.js';
import { paintPet, PET_W, PET_H } from '../core/art_pet.js';
import { paintTreant, paintWildDog, paintBandit } from '../core/art_monster.js';
import { phaseFor, dirOf, mirrored } from '../core/actors.js';

// NPC 换装表（复用剑侠客骨架）
export const NPC_SKINS = {
  hero: {},
  guard: { robeHi: '#a8b6c2', robe: '#8a9aa8', robeDark: '#74848f', beltBlue: '#6e2b1e', beltBlueHi: '#8a4430', bandRed: '#8a9aa8', bandRedDark: '#6a7680', tassel: '#b23a2e' },
  vendor: { robeHi: '#e2e6da', robe: '#c8b070', robeDark: '#a89058', beltBlue: '#8a5a30', beltBlueHi: '#a87444' },
  escort: { robeHi: '#78889a', robe: '#5a6a7a', robeDark: '#48566a', beltBlue: '#3a4a5a', beltBlueHi: '#52687c' },
  smith: { robeHi: '#8a7458', robe: '#6a5a48', robeDark: '#524434', beltBlue: '#2a2018', beltBlueHi: '#4a3a28', hair: '#1a140e', bandRed: '#3a2c1a', bandRedDark: '#2a2012', boot: '#2e261a', sheath: '#241c12', sheathDark: '#18120c' },
  official: { robeHi: '#c8523e', robe: '#a8352a', robeDark: '#7e241e', beltBlue: '#c9a227', beltBlueHi: '#e8c96a', bandRed: '#2a2a30', bandRedDark: '#1a1a20', hair: '#1a1a20', hairHi: '#34343e', tassel: '#c9a227' },
  monk: { robeHi: '#f0b84a', robe: '#d8962e', robeDark: '#a86e20', beltBlue: '#8a5a2e', beltBlueHi: '#b07a40', bandRed: '#b06a20', bandRedDark: '#8a4e18', hair: '#6a4a2a', hairHi: '#8a6a3a', tassel: '#e8c96a' },
  lady: { robeHi: '#f4d0d8', robe: '#e08a9c', robeDark: '#b85c70', beltBlue: '#4a8a6a', beltBlueHi: '#6aae88', bandRed: '#4a8a6a', bandRedDark: '#356a50', tassel: '#e8c96a' },
};

// 匾额文字叠加（norm 为 normalize 产物；plq 为画师坐标）
function addPlaque(cv, norm, W, H, plq, color = '#3a2c12') {
  if (!plq || !plq.text) return;
  const c2 = cv.getContext('2d');
  const dx = norm.ax - W / 2, dy = norm.ay - H;
  const cx = plq.x + dx + plq.w / 2, cy = plq.y + dy + plq.h / 2 + 0.6;
  const font = plq.font || 10;
  c2.font = `${font}px "KaiTi", "STKaiti", "SimSun", serif`;
  c2.textAlign = 'center';
  c2.textBaseline = 'middle';
  // 高光描边（阳刻感）
  c2.fillStyle = 'rgba(255,246,210,0.45)';
  c2.fillText(plq.text, cx, cy + 1);
  c2.fillStyle = color;
  c2.fillText(plq.text, cx, cy);
  c2.textBaseline = 'alphabetic';
  c2.textAlign = 'left';
}

// 全量精灵缓存（每个地图构建一次）
export function buildSprites(world) {
  const S = { hero: {}, pet: {}, npc: {}, tiles: {}, buildings: {}, decor: {}, monsters: {}, gates: {} };
  // 角色（left=side 原始，right=镜像）
  for (const dir of ['down', 'up', 'side']) {
    for (let ph = 0; ph < 6; ph++) {
      S.hero[dir + ph] = makeSprite(normalize(paintHero(dir, ph), HERO_W / 2, HERO_H));
    }
  }
  for (let ph = 0; ph < 6; ph++) S.hero['right' + ph] = mirrorSprite(S.hero['side' + ph]);
  // 守护
  for (const dir of ['down', 'up', 'side']) {
    for (let ph = 0; ph < 6; ph++) {
      S.pet[dir + ph] = makeSprite(normalize(paintPet(dir, ph), PET_W / 2, PET_H));
    }
  }
  for (let ph = 0; ph < 6; ph++) S.pet['right' + ph] = mirrorSprite(S.pet['side' + ph]);
  // NPC 换装
  for (const [skin, ov] of Object.entries(NPC_SKINS)) {
    if (skin === 'hero') continue;
    S.npc[skin] = {};
    for (const dir of ['down', 'up', 'side']) {
      for (let ph = 0; ph < 6; ph++) {
        const cv = makeSprite(normalize(paintHero(dir, ph, ov), HERO_W / 2, HERO_H));
        S.npc[skin][dir + ph] = cv;
        if (dir === 'side') S.npc[skin]['right' + ph] = mirrorSprite(cv);
      }
    }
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

  // —— 建筑 ——
  const ART = {
    palace:   { paint: paintPalaceHall, W: 240, H: 168, plaque: PALACE_PLAQUE, color: '#f0d878', shadow: 0.5 },
    pagoda:   { paint: paintPagoda, W: 76, H: 176, shadow: 0.36 },
    inn:      { paint: () => paintInn(), W: 120, H: 95, plaque: { ...INN_PLAQUE, text: '长安客栈', font: 11 }, shadow: 0.48 },
    innTea:   { paint: () => paintInn({ tea: true }), W: 120, H: 95, plaque: { ...INN_PLAQUE, font: 10 }, shadow: 0.48 },
    temple:   { paint: paintTempleHall, W: 148, H: 94, plaque: TEMPLE_PLAQUE, shadow: 0.5 },
    church:   { paint: paintChurch, W: 124, H: 102, plaque: CHURCH_PLAQUE, shadow: 0.46 },
    yamen:    { paint: paintYamen, W: 148, H: 100, plaque: YAMEN_PLAQUE, shadow: 0.5 },
    pavilion: { paint: paintPavilion, W: 72, H: 86, shadow: 0.4 },
  };
  for (const b of world.buildings) {
    if (b.art && ART[b.art]) {
      const A = ART[b.art];
      const norm = normalize(A.paint(), A.W / 2, A.H);
      const cv = makeSprite(norm);
      const plq = A.plaque ? { ...A.plaque, text: b.sign || A.plaque.text } : null;
      addPlaque(cv, norm, A.W, A.H, plq, A.color || '#3a2c12');
      S.buildings[b.id] = cv;
      continue;
    }
    const wallH = b.bh * TILE - 20;
    const cfg = { w: b.bw * TILE, h: wallH, roofH: b.roofH, sign: b.sign };
    const norm = normalize(paintBuilding(cfg), b.bw * TILE / 2, b.bh * TILE);
    const cv = makeSprite(norm);
    if (b.sign) {
      const sr = buildingSignRect(cfg);
      const sx = sr.x + (norm.ax - b.bw * TILE / 2);
      const sy = sr.y + (norm.ay - b.bh * TILE);
      const c2 = cv.getContext('2d');
      const font = b.sign.length >= 5 ? 8 : 9;
      c2.font = `${font}px "KaiTi", "STKaiti", "SimSun", serif`;
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.fillStyle = 'rgba(255,246,210,0.4)';
      c2.fillText(b.sign, sx + sr.w / 2, sy + sr.h / 2 + 1.2);
      c2.fillStyle = '#3a2c12';
      c2.fillText(b.sign, sx + sr.w / 2, sy + sr.h / 2 + 0.4);
      c2.textBaseline = 'alphabetic';
      c2.textAlign = 'left';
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
  S.ground = { compass: makeSprite(normalize(paintCompass(), 24, 24)) };
  // 战斗怪物精灵
  S.monsters.treant = makeSprite(normalize(paintTreant(), 13, 36));
  S.monsters.wildDog = makeSprite(normalize(paintWildDog(), 14, 18));
  S.monsters.bandit = makeSprite(normalize(paintBandit(), 11, 48));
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
function pickTile(S, world, tx, ty) {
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
    case T_WATER: {
      const isWater = (x, y) => { const n = neighborTile(world, x, y); return n === T_WATER || n === T_BRIDGE; };
      const m = (isWater(tx, ty - 1) ? 0 : 1) | (isWater(tx + 1, ty) ? 0 : 2) | (isWater(tx, ty + 1) ? 0 : 4) | (isWater(tx - 1, ty) ? 0 : 8);
      const seed = 13 + ((tx * 3 + ty * 5) & 1) * 29;
      const key = m + '_' + seed;
      if (!S.tiles.waterE[key]) S.tiles.waterE[key] = makeTileSprite(paintWaterTile(seed, edgesFromMask(m)));
      return S.tiles.waterE[key];
    }
    case T_BRIDGE: {
      const railN = neighborTile(world, tx, ty - 1) !== T_BRIDGE;
      const railS = neighborTile(world, tx, ty + 1) !== T_BRIDGE;
      const key = (railN ? 1 : 0) | (railS ? 2 : 0);
      if (!S.tiles.bridgeE[key]) S.tiles.bridgeE[key] = makeTileSprite(paintBridgeTile(77, { railN, railS }));
      return S.tiles.bridgeE[key];
    }
    case T_CROWN: return ((tx + ty) & 1) === 0 ? S.tiles.crownA : S.tiles.crownB;
    case T_BASE: return S.tiles.base;
    case T_GATE: return S.tiles.gate;
    default: return S.tiles.grass[0];
  }
}

/* ===================== 主场景绘制 ===================== */
/** G: {world, hero, pet, npcs, sprites, cam, moveTo, time} */
export function drawWorld(ctx, G) {
  const { world, hero, pet, npcs, sprites: S } = G;
  // 相机取整：所有像素元素都落在整数逻辑像素上，高分屏放大后颗粒均匀不抖动
  const cam = { x: Math.round(G.cam.x), y: Math.round(G.cam.y) };
  // 1) 地面 tiles（视口范围）
  const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(world.w - 1, Math.ceil((cam.x + VIEW_W) / TILE)), y1 = Math.min(world.h - 1, Math.ceil((cam.y + VIEW_H) / TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      ctx.drawImage(pickTile(S, world, tx, ty), tx * TILE - cam.x, ty * TILE - cam.y);
    }
  }

  // 1.5) 地饰平铺层（广场罗盘等）
  for (const gd of world.groundDecors || []) {
    const cv = S.ground && S.ground[gd.kind];
    if (cv) ctx.drawImage(cv, Math.round(gd.x - cv.width / 2 - cam.x), Math.round(gd.y - cv.height / 2 - cam.y));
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
        ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 13, 0.26); drawAnchored(ctx, S.decor.tree[d.tree] || S.decor.tree.locust, px, py, cam); } });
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
      case 'flower':
        ents.push({ y: py - 4, draw: () => {
          const seed = d.seed != null ? d.seed : (d.x * 57 + d.y * 131);
          const cv = S.decor.flower[seed % 4];
          ctx.drawImage(cv, d.x * TILE + 4 - cam.x, d.y * TILE + 6 - cam.y);
        } });
        break;
      case 'rock':
        ents.push({ y: py - 3, draw: () => {
          const seed = d.seed != null ? d.seed : (d.x * 61 + d.y * 97);
          const cv = S.decor.rock[seed % 2];
          ctx.drawImage(cv, d.x * TILE + 2 - cam.x, d.y * TILE + 5 - cam.y);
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
        drawShadow(ctx, n.x - cam.x, n.y - cam.y, 8);
        drawAnchored(ctx, cv, n.x, n.y, cam);
        drawNameTag(ctx, n.x - cam.x, n.y - cam.y - 53, n.name, '#f0d27a');
      },
    });
  }
  // 守护
  {
    const isMonster = !!pet.monsterId;
    const ph = phaseFor(pet);
    const cv = isMonster ? S.monsters[pet.monsterId] : S.pet[(mirrored(pet) ? 'right' : dirOf(pet)) + ph];
    ents.push({
      y: pet.y,
      draw: () => {
        drawShadow(ctx, pet.x - cam.x, pet.y - cam.y, isMonster ? Math.round(cv.width * 0.35) : 7);
        drawAnchored(ctx, cv, pet.x, pet.y, cam);
        drawNameTag(ctx, pet.x - cam.x, pet.y - cam.y - cv.height - 10, pet.name || '守护', '#9af09a');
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
        drawShadow(ctx, hero.x - cam.x, hero.y - cam.y, 8);
        drawAnchored(ctx, cv, hero.x, hero.y, cam);
        if (hero.name) drawNameTag(ctx, hero.x - cam.x, hero.y - cam.y - 53, hero.name, '#f4df9a');
      },
    });
  }
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.draw();

  // 2.5) 灯火暖光（叠加发光，随时间呼吸）
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const d of world.decors) {
    if (d.kind !== 'lantern' && d.kind !== 'stonelamp') continue;
    const isLamp = d.kind === 'lantern';
    const lx = d.x * TILE + 8 - cam.x, ly = (d.y + 1) * TILE - (isLamp ? 40 : 24) - cam.y;
    if (lx < -36 || lx > VIEW_W + 36 || ly < -36 || ly > VIEW_H + 36) continue;
    const pulse = 0.72 + 0.28 * Math.sin((G.time || 0) * 2.6 + d.x * 1.7);
    const rad = isLamp ? 26 : 18;
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, rad);
    g.addColorStop(0, 'rgba(255,190,90,' + ((isLamp ? 0.32 : 0.24) * pulse).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
  }
  ctx.restore();

  // 2.6) 全屏暗角（按设备分辨率实时绘制渐变，避免低分辨率贴图放大发糊）
  drawVignette(ctx);

  // 3) 点击移动目标标记
  if (G.moveTo && G.moveTo.t > 0) {
    const mx = G.moveTo.x - cam.x, my = G.moveTo.y - cam.y;
    const r = 3 + Math.floor((G.moveTo.t * 4) % 3);
    ctx.strokeStyle = 'rgba(240,220,150,0.9)';
    ctx.beginPath();
    ctx.arc(mx, my, r + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(240,220,150,0.5)';
    ctx.fillRect(mx - 1, my - 1, 2, 2);
  }
}

function drawAnchored(ctx, cv, ax, ay, cam) {
  if (!cv) return;
  ctx.drawImage(cv, Math.round(ax - cv.width / 2 - cam.x), Math.round(ay - cv.height - cam.y));
}
function drawAnchoredFlip(ctx, cv, ax, ay, cam) {
  if (!cv) return;
  const x = Math.round(ax - cv.width / 2 - cam.x), y = Math.round(ay - cv.height - cam.y);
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
export function drawVignette(ctx) {
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.44, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.86);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(10,7,4,0.32)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// 名牌：带底衬 + 描边，字号 10px（高分辨率渲染下清晰可读）
function drawNameTag(ctx, x, y, text, color) {
  ctx.font = '10px "KaiTi", "STKaiti", "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = Math.max(34, ctx.measureText(text).width + 10);
  ctx.fillStyle = 'rgba(12,9,5,0.78)';
  ctx.fillRect(x - w / 2, y - 8, w, 14);
  ctx.strokeStyle = 'rgba(201,162,39,0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - w / 2 + 0.5, y - 7.5, w - 1, 13);
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillText(text, x + 0.8, y + 0.8);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
}
