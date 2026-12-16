// 多地图世界生成 —— 长安城 + 长安东郊（城墙/门楼/御街/坊市/野外/遇敌区/传送门，纯数据 Node 可直测）

import { TILE, PAL } from './constants.js';
import { seeded } from './pixel.js';

export const T_GRASS = 0, T_STONE = 1, T_WALL = 2, T_CROWN = 3, T_BASE = 4, T_GATE = 5, T_PLAZA = 6;

// —— 长安城规格 ——
export const MAP_W = 76, MAP_H = 60;
export const CHANGAN_W = MAP_W, CHANGAN_H = MAP_H;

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
export const GATE_S = { cx: 39, cy: 58 };
export const GATE_N = { cx: 39, cy: 1 };

// NPC 数据（skin 复用剑侠客骨架换装；dialog 为逐句台词）
const CHANGAN_NPCS = [
  { name: '守门兵',   skin: 'guard',  x: 36.5, y: 56.5, dir: 'up',
    dialog: ['长安重地，不得喧哗。守好这城门，才有太平日子。',
             '东郊近来不太平，树妖野狗成群。少侠若要出城，多备些金创药才是。'] },
  { name: '守门兵',   skin: 'guard',  x: 41.5, y: 56.5, dir: 'up',
    dialog: ['站住——哦，是自己人，失礼了。',
             '官府正悬赏捉拿东郊的山贼呢，斩获必有重赏。'] },
  { name: '货郎·张',  skin: 'vendor', x: 38.5, y: 47.5, dir: 'down', shop: 'grocery',
    dialog: ['客官上眼瞧瞧，针头线脑、金创药，通通有咧！',
             '出门在外，穷家富路，药可不能省。'] },
  { name: '镖师·李',  skin: 'escort', x: 39.5, y: 27.5, dir: 'down',
    dialog: ['这条御街，老子走过千百回喽。',
             '东郊野狗成群，行走江湖靠的是拳头硬！少侠多加小心。'] },
  { name: '回春堂掌柜', skin: 'vendor', x: 46.5, y: 51.5, dir: 'down', shop: 'medicine',
    dialog: ['本堂药材地道，金创药比别家便宜两文。',
             '伤病无小事，少了药可寸步难行哖。'] },
  { name: '张铁匠',   skin: 'smith',  x: 23.5, y: 22.5, dir: 'down', shop: 'smith',
    dialog: ['好剑配侠客。我这儿的剑，削铁如泥！',
             '银两攒够了来换青锋剑，东郊的妖物惹不起硬刚。'] },
];

// —— 长安东郊规格 ——
export const EAST_W = 64, EAST_H = 52;
// 野外遭遇战怪物池（权重随机）
export const EAST_POOL = [
  { id: 'wildDog', w: 5, lv: 1 },
  { id: 'treant',  w: 4, lv: 1 },
  { id: 'bandit',  w: 2, lv: 2 },
];

// 地图注册表
export const MAPS = {
  changan: { id: 'changan', name: '长安城', w: MAP_W, h: MAP_H },
  east:    { id: 'east',    name: '长安东郊', w: EAST_W, h: EAST_H },
};

// 通用骨架：生成 tiles/blocked
function makeGrid(W, H) {
  const tiles = new Uint8Array(W * H);
  const blocked = new Uint8Array(W * H);
  const setTile = (x, y, t, solid = false) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    tiles[y * W + x] = t;
    blocked[y * W + x] = solid ? 1 : 0;
  };
  return { tiles, blocked, setTile };
}

// ============ 长安城 ============
function buildChangAn() {
  const { tiles, blocked, setTile } = makeGrid(MAP_W, MAP_H);
  const idx = (x, y) => y * MAP_W + x;
  const decors = [];

  // 1) 草地底
  tiles.fill(T_GRASS);

  // 2) 城墙环（厚 2：外圈垛口、内圈基座）
  for (let x = 0; x < MAP_W; x++) {
    setTile(x, 0, T_CROWN, true); setTile(x, 1, T_BASE, true);
    setTile(x, MAP_H - 2, T_BASE, true); setTile(x, MAP_H - 1, T_CROWN, true);
  }
  for (let y = 2; y < MAP_H - 2; y++) {
    setTile(0, y, T_CROWN, true); setTile(1, y, T_BASE, true);
    setTile(MAP_W - 2, y, T_BASE, true); setTile(MAP_W - 1, y, T_CROWN, true);
  }

  // 3) 四门洞（可通行石板）：南/北 x36-41；东/西 y28-31
  for (let x = 36; x <= 41; x++) {
    setTile(x, 0, T_GATE); setTile(x, 1, T_GATE);
    setTile(x, MAP_H - 2, T_GATE); setTile(x, MAP_H - 1, T_GATE);
  }
  for (let y = 28; y <= 31; y++) {
    setTile(0, y, T_GATE); setTile(1, y, T_GATE);
    setTile(MAP_W - 2, y, T_GATE); setTile(MAP_W - 1, y, T_GATE);
  }

  // 4) 朱雀大街与东西大街
  for (let y = 2; y <= MAP_H - 3; y++) for (let x = 36; x <= 41; x++) setTile(x, y, T_STONE);
  for (let x = 2; x <= MAP_W - 3; x++) for (let y = 28; y <= 33; y++) setTile(x, y, T_STONE);

  // 5) 南门内广场
  for (let y = 46; y <= 54; y++) for (let x = 33; x <= 44; x++) {
    if (tiles[idx(x, y)] === T_GRASS) setTile(x, y, T_PLAZA);
  }

  // 6) 建筑/比武台 footprint 阻挡
  for (const b of BUILDINGS) {
    for (let y = b.by; y < b.by + b.bh; y++) for (let x = b.bx; x < b.bx + b.bw; x++) setTile(x, y, T_GRASS, true);
  }
  for (let y = ARENA.by; y < ARENA.by + ARENA.bh; y++) for (let x = ARENA.bx; x < ARENA.bx + ARENA.bw; x++) setTile(x, y, T_GRASS, true);

  // 7) 装饰（同 v0.1.0 布局）
  const treeSpots = [];
  for (const y of [8, 13, 18, 23, 25, 37, 41, 46, 51, 53]) {
    treeSpots.push({ x: 34, y, kind: (y % 2 ? 'willow' : 'locust') });
    treeSpots.push({ x: 43, y: y + 2, kind: (y % 2 ? 'locust' : 'willow') });
  }
  treeSpots.push(
    { x: 4, y: 24, kind: 'locust' }, { x: 31, y: 22, kind: 'willow' },
    { x: 52, y: 24, kind: 'willow' }, { x: 70, y: 22, kind: 'locust' },
    { x: 4, y: 44, kind: 'willow' }, { x: 31, y: 42, kind: 'locust' },
    { x: 52, y: 42, kind: 'locust' }, { x: 70, y: 44, kind: 'willow' },
    { x: 16, y: 14, kind: 'willow' }, { x: 49, y: 14, kind: 'locust' },
    { x: 16, y: 53, kind: 'locust' }, { x: 49, y: 53, kind: 'willow' },
    { x: 70, y: 8, kind: 'willow' }, { x: 4, y: 8, kind: 'locust' },
  );
  for (const s of treeSpots) { decors.push({ kind: 'tree', x: s.x, y: s.y, tree: s.kind }); setTile(s.x, s.y, T_GRASS, true); }
  for (const y of [10, 15, 20, 25, 37, 42, 47, 52]) {
    decors.push({ kind: 'lantern', x: 35, y });
    decors.push({ kind: 'lantern', x: 42, y: y + 1 });
  }
  decors.push({ kind: 'well', x: 17, y: 45 });
  decors.push({ kind: 'stall', x: 34, y: 49 });
  decors.push({ kind: 'stall', x: 43, y: 50 });
  // 东门内侧灯笼（出城指引，避开东西大街石路 y28-33）
  decors.push({ kind: 'lantern', x: 72, y: 26 });
  decors.push({ kind: 'lantern', x: 72, y: 34 });
  // 街市点缀：客栈酒旗、酒桶、货箱（v0.3.1）
  decors.push({ kind: 'banner', x: 15, y: 12 });
  decors.push({ kind: 'barrel', x: 5, y: 12 });
  decors.push({ kind: 'barrel', x: 6, y: 12 });
  decors.push({ kind: 'crate', x: 4, y: 13 });
  decors.push({ kind: 'crate', x: 33, y: 50 });
  decors.push({ kind: 'crate', x: 44, y: 51 });

  // NPC（tile 坐标 → 像素）
  const npcs = CHANGAN_NPCS.map(n => ({ ...n, x: n.x * TILE, y: n.y * TILE }));

  // 装饰所在 tile 统一覆盖为草地并阻挡（花草/石块可踩不在此列）
  for (const d of decors) {
    if (d.kind === 'flower' || d.kind === 'rock') continue;
    setTile(d.x, d.y, T_GRASS, true);
  }

  return {
    id: 'changan', name: '长安城',
    groundDecors: [{ kind: 'compass', x: 40 * TILE + 8, y: 53 * TILE }],
    w: MAP_W, h: MAP_H, tiles, blocked,
    buildings: BUILDINGS, arena: ARENA, decors,
    gates: [GATE_S, GATE_N],
    spawn: { x: 39.5 * TILE, y: 51.5 * TILE, dir: 'up' },
    petSpawn: { x: 42.5 * TILE, y: 52 * TILE },
    npcs,
    exits: [
      // 东门 → 长安东郊
      { x0: MAP_W - 2, y0: 28, x1: MAP_W - 1, y1: 31, to: 'east', sx: 3.5 * TILE, sy: 26.5 * TILE, sdir: 'right' },
    ],
    battleZones: null, monsterPool: null,
  };
}

// ============ 长安东郊 ============
function buildEastSuburb() {
  const W = EAST_W, H = EAST_H;
  const { tiles, blocked, setTile } = makeGrid(W, H);
  const decors = [];

  // 1) 草地底
  tiles.fill(T_GRASS);

  // 2) 边界密林（2 圈树墙，全部阻挡；外圈每格一棵树）
  for (let x = 0; x < W; x++) {
    for (const y of [0, 1, H - 2, H - 1]) {
      setTile(x, y, T_GRASS, true);
      decors.push({ kind: 'tree', x, y, tree: (x + y) % 2 ? 'willow' : 'locust' });
    }
  }
  for (let y = 2; y < H - 2; y++) {
    for (const x of [0, 1, W - 2, W - 1]) {
      setTile(x, y, T_GRASS, true);
      decors.push({ kind: 'tree', x, y, tree: (x + y) % 2 ? 'locust' : 'willow' });
    }
  }

  // 3) 西侧入口（通长安）：x0-1, y24-28 石板（树墙已铺，此处改铺石板并清除该处树 decor）
  for (let y = 24; y <= 28; y++) { setTile(0, y, T_GATE); setTile(1, y, T_GATE); }
  for (let i = decors.length - 1; i >= 0; i--) {
    const d = decors[i];
    if (d.x <= 1 && d.y >= 24 && d.y <= 28) decors.splice(i, 1);
  }

  // 4) 东西向石径（蜿蜒）
  const way = [[2, 26], [8, 27], [16, 26], [24, 24], [32, 23], [40, 21], [48, 20], [54, 19]];
  for (let i = 0; i < way.length - 1; i++) {
    const [ax, ay] = way[i], [bx, by] = way[i + 1];
    const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(ax + (bx - ax) * s / steps), y = Math.round(ay + (by - ay) * s / steps);
      setTile(x, y, T_STONE); setTile(x, y + 1, T_STONE);
    }
  }

  // 5) 花草簇 / 石块 / 零散树（固定种子，避让石径）
  const rng = seeded(20260101);
  const onPath = (x, y) => tiles[y * W + x] === T_STONE;
  let placed = 0;
  while (placed < 34) {
    const x = 3 + Math.floor(rng() * (W - 7)), y = 3 + Math.floor(rng() * (H - 7));
    if (blocked[y * W + x] || onPath(x, y)) continue;
    decors.push({ kind: 'flower', x, y, seed: 1000 + x * 57 + y * 131 });
    placed++;
  }
  placed = 0;
  while (placed < 8) {
    const x = 3 + Math.floor(rng() * (W - 7)), y = 3 + Math.floor(rng() * (H - 7));
    if (blocked[y * W + x] || onPath(x, y)) continue;
    decors.push({ kind: 'rock', x, y, seed: 2000 + x * 61 + y * 97 });
    placed++;
  }
  placed = 0;
  while (placed < 18) {
    const x = 3 + Math.floor(rng() * (W - 7)), y = 3 + Math.floor(rng() * (H - 7));
    if (blocked[y * W + x] || onPath(x, y)) continue;
    decors.push({ kind: 'tree', x, y, tree: rng() < 0.5 ? 'willow' : 'locust' });
    setTile(x, y, T_GRASS, true);
    placed++;
  }

  return {
    id: 'east', name: '长安东郊',
    w: W, h: H, tiles, blocked,
    buildings: [], arena: null, decors,
    gates: [],
    spawn: { x: 3.5 * TILE, y: 26.5 * TILE, dir: 'right' },
    petSpawn: { x: 5 * TILE, y: 27.5 * TILE },
    npcs: [],
    exits: [
      // 西侧入口 → 回长安（东门内侧）
      { x0: 0, y0: 24, x1: 1, y1: 28, to: 'changan', sx: (MAP_W - 3.5) * TILE, sy: 29.5 * TILE, sdir: 'left' },
    ],
    // 遇敌区（整片野外）与怪物池
    battleZones: [{ x0: 8, y0: 4, x1: W - 9, y1: H - 6 }],
    monsterPool: EAST_POOL,
  };
}

export function buildWorld(mapId = 'changan') {
  if (mapId === 'east') return buildEastSuburb();
  return buildChangAn();
}

export function isBlocked(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h) return true;
  return world.blocked[ty * world.w + tx] === 1;
}

// 命中传送门：返回目标 {to, sx, sy} 或 null
export function exitAt(world, tx, ty) {
  for (const e of world.exits || []) {
    if (tx >= e.x0 && tx <= e.x1 && ty >= e.y0 && ty <= e.y1) return e;
  }
  return null;
}

// 命中遇敌区
export function inBattleZone(world, tx, ty) {
  for (const z of world.battleZones || []) {
    if (tx >= z.x0 && tx <= z.x1 && ty >= z.y0 && ty <= z.y1) return z;
  }
  return null;
}

// 怪物池权重抽取（rng() 返回 [0,1)）
export function rollEncounter(pool, rng) {
  const total = pool.reduce((s, m) => s + m.w, 0);
  const pick = () => {
    let v = rng() * total;
    for (const m of pool) { v -= m.w; if (v < 0) return m; }
    return pool[0];
  };
  const count = rng() < 0.35 ? 2 : 1;
  const out = [];
  for (let i = 0; i < count; i++) {
    const m = pick();
    out.push({ id: m.id, lv: m.lv + (rng() < 0.3 ? 1 : 0) });
  }
  return out;
}

/** 世界缩略图（小地图用）：1 tile = 1px */
export function worldMinimapColors(world) {
  const out = new Array(world.w * world.h);
  const bs = (world.buildings || []).concat(world.arena ? [world.arena] : []);
  for (let y = 0; y < world.h; y++) {
    for (let x = 0; x < world.w; x++) {
      const t = world.tiles[y * world.w + x];
      let c;
      switch (t) {
        case T_STONE: case T_GATE: case T_PLAZA: c = PAL.mapRoad; break;
        case T_WALL: case T_CROWN: case T_BASE: c = PAL.mapWall; break;
        case T_GRASS: {
          const b = bs.find(b => x >= b.bx && x < b.bx + b.bw && y >= b.by && y < b.by + b.bh);
          c = b ? PAL.mapBuilding : PAL.mapBg;
          break;
        }
        default: c = PAL.mapBg;
      }
      out[y * world.w + x] = c;
    }
  }
  for (const d of world.decors) {
    if (d.kind === 'tree') out[d.y * world.w + d.x] = '#3a5a28';
    else if (d.kind === 'rock') out[d.y * world.w + d.x] = '#7a7a72';
  }
  return out;
}
