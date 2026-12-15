// 长安城世界生成 —— 城墙 / 门楼 / 御街 / 坊市建筑 / 装饰 / 碰撞（纯数据，Node 可直测）

import { MAP_W, MAP_H, TILE, PAL } from './constants.js';

export const T_GRASS = 0, T_STONE = 1, T_WALL = 2, T_CROWN = 3, T_BASE = 4, T_GATE = 5, T_PLAZA = 6;

// 建筑规格（footprint 用 tile 单位，绘制锚点 = footprint 底边中点像素）
export const BUILDINGS = [
  { id: 'inn',      name: '悦来客栈', sign: '悦来客栈', bx: 8,  by: 7,  bw: 7, bh: 5, roofH: 12 },
  { id: 'bank',     name: '长安钱庄', sign: '长安钱庄', bx: 21, by: 7,  bw: 6, bh: 5, roofH: 12 },
  { id: 'cloth',    name: '锦绣布庄', sign: '锦绣布庄', bx: 8,  by: 17, bw: 6, bh: 4, roofH: 10 },
  { id: 'smith',    name: '铁匠铺',   sign: '铁匠铺',   bx: 21, by: 17, bw: 5, bh: 4, roofH: 10 },
  { id: 'house_a',  name: '民居',     sign: '',         bx: 56, by: 7,  bw: 6, bh: 4, roofH: 10 },
  { id: 'house_b',  name: '民居',     sign: '',         bx: 56, by: 17, bw: 5, bh: 4, roofH: 10 },
  { id: 'house_c',  name: '民居',     sign: '',         bx: 44, by: 17, bw: 5, bh: 4, roofH: 10 },
  { id: 'pawn',     name: '典当行',   sign: '典当行',   bx: 8,  by: 36, bw: 5, bh: 4, roofH: 10 },
  { id: 'grocery',  name: '杂货铺',   sign: '杂货铺',   bx: 21, by: 36, bw: 6, bh: 4, roofH: 10 },
  { id: 'house_d',  name: '民居',     sign: '',         bx: 8,  by: 46, bw: 6, bh: 4, roofH: 10 },
  { id: 'house_e',  name: '民居',     sign: '',         bx: 21, by: 46, bw: 5, bh: 4, roofH: 10 },
  { id: 'tea',      name: '清风茶馆', sign: '清风茶馆', bx: 44, by: 36, bw: 6, bh: 4, roofH: 10 },
  { id: 'house_f',  name: '民居',     sign: '',         bx: 56, by: 36, bw: 6, bh: 4, roofH: 10 },
  { id: 'medicine', name: '回春堂',   sign: '回春堂',   bx: 44, by: 46, bw: 6, bh: 4, roofH: 10 },
  { id: 'house_g',  name: '民居',     sign: '',         bx: 56, by: 46, bw: 5, bh: 4, roofH: 10 },
];

// 比武台（东北坊，单独画师）
export const ARENA = { bx: 45, by: 6, bw: 5, bh: 4, name: '比武台' };

// 南/北门楼（视觉精灵，横跨御街）
export const GATE_S = { cx: 39, cy: 58 }; // 底边中心 tile
export const GATE_N = { cx: 39, cy: 1 };

// 装饰
export const DECORS = [];

function addTrees() {
  const spots = [];
  // 御街两侧行道树（避开东西大街 28-33 行）
  for (const y of [8, 13, 18, 23, 25, 37, 41, 46, 51, 53]) {
    spots.push({ x: 34, y, kind: (y % 2 ? 'willow' : 'locust') });
    spots.push({ x: 43, y: y + 2, kind: (y % 2 ? 'locust' : 'willow') });
  }
  // 坊内绿荫
  spots.push(
    { x: 4, y: 24, kind: 'locust' }, { x: 31, y: 22, kind: 'willow' },
    { x: 52, y: 24, kind: 'willow' }, { x: 70, y: 22, kind: 'locust' },
    { x: 4, y: 44, kind: 'willow' }, { x: 31, y: 42, kind: 'locust' },
    { x: 52, y: 42, kind: 'locust' }, { x: 70, y: 44, kind: 'willow' },
    { x: 16, y: 14, kind: 'willow' }, { x: 49, y: 14, kind: 'locust' },
    { x: 16, y: 53, kind: 'locust' }, { x: 49, y: 53, kind: 'willow' },
    { x: 70, y: 8, kind: 'willow' }, { x: 4, y: 8, kind: 'locust' },
  );
  for (const s of spots) DECORS.push({ kind: 'tree', x: s.x, y: s.y, tree: s.kind });
}

function addLanternsAndMisc() {
  // 御街灯笼杆
  for (const y of [10, 15, 20, 25, 37, 42, 47, 52]) {
    DECORS.push({ kind: 'lantern', x: 35, y });
    DECORS.push({ kind: 'lantern', x: 42, y: y + 1 });
  }
  // 石井（西南坊）与货摊（南门内两侧）
  DECORS.push({ kind: 'well', x: 17, y: 45 });
  DECORS.push({ kind: 'stall', x: 34, y: 49 });
  DECORS.push({ kind: 'stall', x: 43, y: 50 });
}

export function buildWorld() {
  const tiles = new Uint8Array(MAP_W * MAP_H);
  const blocked = new Uint8Array(MAP_W * MAP_H);
  const idx = (x, y) => y * MAP_W + x;
  const setTile = (x, y, t, solid = false) => {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return;
    tiles[idx(x, y)] = t;
    blocked[idx(x, y)] = solid ? 1 : 0;
  };

  // 1) 草地底
  tiles.fill(T_GRASS);

  // 2) 城墙环（厚 2：外圈垛口 crown、内圈基座 base）
  for (let x = 0; x < MAP_W; x++) {
    setTile(x, 0, T_CROWN, true); setTile(x, 1, T_BASE, true);
    setTile(x, MAP_H - 2, T_BASE, true); setTile(x, MAP_H - 1, T_CROWN, true);
  }
  for (let y = 2; y < MAP_H - 2; y++) {
    setTile(0, y, T_CROWN, true); setTile(1, y, T_BASE, true);
    setTile(MAP_W - 2, y, T_BASE, true); setTile(MAP_W - 1, y, T_CROWN, true);
  }

  // 3) 四门洞（可通行石板）：南 x36-41 y58-59；北 x36-41 y0-1；东/西 y28-31
  for (let x = 36; x <= 41; x++) {
    setTile(x, 0, T_GATE); setTile(x, 1, T_GATE);
    setTile(x, MAP_H - 2, T_GATE); setTile(x, MAP_H - 1, T_GATE);
  }
  for (let y = 28; y <= 31; y++) {
    setTile(0, y, T_GATE); setTile(1, y, T_GATE);
    setTile(MAP_W - 2, y, T_GATE); setTile(MAP_W - 1, y, T_GATE);
  }

  // 4) 朱雀大街（南北御街 x36-41）与东西大街（y28-33）
  for (let y = 2; y <= MAP_H - 3; y++) for (let x = 36; x <= 41; x++) setTile(x, y, T_STONE);
  for (let x = 2; x <= MAP_W - 3; x++) for (let y = 28; y <= 33; y++) setTile(x, y, T_STONE);

  // 5) 南门内广场（迎宾石板区）
  for (let y = 46; y <= 54; y++) for (let x = 33; x <= 44; x++) {
    if (tiles[idx(x, y)] === T_GRASS) setTile(x, y, T_PLAZA);
  }

  // 6) 建筑 footprint 阻挡
  for (const b of BUILDINGS) {
    for (let y = b.by; y < b.by + b.bh; y++) for (let x = b.bx; x < b.bx + b.bw; x++) setTile(x, y, T_GRASS, true);
  }
  // 比武台
  for (let y = ARENA.by; y < ARENA.by + ARENA.bh; y++) for (let x = ARENA.bx; x < ARENA.bx + ARENA.bw; x++) setTile(x, y, T_GRASS, true);

  // 7) 装饰
  addTrees();
  addLanternsAndMisc();
  for (const d of DECORS) setTile(d.x, d.y, T_GRASS, true);

  // 8) 出生点（南门内御街）与守护初始位
  const spawn = { x: 39.5 * TILE, y: 50 * TILE, dir: 'up' };
  const petSpawn = { x: 42.5 * TILE, y: 50.5 * TILE };

  // NPC（第一版站桩 + 名牌）
  const npcs = [
    { name: '守门兵', x: 36.5 * TILE, y: 56.5 * TILE, dir: 'up' },
    { name: '守门兵', x: 41.5 * TILE, y: 56.5 * TILE, dir: 'up' },
    { name: '货郎·张', x: 38.5 * TILE, y: 47.5 * TILE, dir: 'down' },
    { name: '镖师·李', x: 39.5 * TILE, y: 27.5 * TILE, dir: 'down' },
  ];

  return { w: MAP_W, h: MAP_H, tiles, blocked, buildings: BUILDINGS, arena: ARENA, decors: DECORS, spawn, petSpawn, npcs };
}

export function isBlocked(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h) return true;
  return world.blocked[ty * world.w + tx] === 1;
}

/** 世界缩略图（小地图用）：1 tile = 1px，返回颜色索引数组 */
export function worldMinimapColors(world) {
  const out = new Array(world.w * world.h);
  for (let y = 0; y < world.h; y++) {
    for (let x = 0; x < world.w; x++) {
      const t = world.tiles[y * world.w + x];
      let c;
      switch (t) {
        case T_STONE: case T_GATE: case T_PLAZA: c = PAL.mapRoad; break;
        case T_WALL: case T_CROWN: case T_BASE: c = PAL.mapWall; break;
        case T_GRASS: {
          // 有建筑 footprint 的格子画建筑色
          const b = BUILDINGS.concat([ARENA]).find(b => x >= b.bx && x < b.bx + b.bw && y >= b.by && y < b.by + b.bh);
          c = b ? PAL.mapBuilding : PAL.mapBg;
          break;
        }
        default: c = PAL.mapBg;
      }
      out[y * world.w + x] = c;
    }
  }
  // 树/装饰点
  for (const d of world.decors) {
    if (d.kind === 'tree') out[d.y * world.w + d.x] = '#3a5a28';
  }
  return out;
}
