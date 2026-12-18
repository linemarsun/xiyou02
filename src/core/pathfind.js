// 自动寻路：网格 A*（8 向不切角） + 与角色脚底一致的可站立判断 + 拉绳平滑 + NPC / 传送口目标点
// 纯逻辑模块，Node 可直接测试。
import { TILE } from './constants.js';
import { isBlocked } from './world.js';

const FOOT_HW = 5, FOOT_H = 6;

// 与 actors.moveActor 的脚底碰撞盒一致：以 (x, y) 为脚底锚点，盒宽 10 高 6
export function canStandAt(world, x, y) {
  const x0 = Math.floor((x - FOOT_HW) / TILE), x1 = Math.floor((x + FOOT_HW) / TILE);
  const y0 = Math.floor((y - FOOT_H) / TILE), y1 = Math.floor(y / TILE);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (isBlocked(world, tx, ty)) return false;
    }
  }
  return true;
}

export function tileWalkable(world, tx, ty) {
  return tx >= 0 && ty >= 0 && tx < world.w && ty < world.h && !isBlocked(world, tx, ty);
}

// 可站立且在角色可移动边界内（与 moveActor 的 clamp 范围一致）
function standable(world, x, y) {
  if (x < 8 || x > world.w * TILE - 8 || y < 14 || y > world.h * TILE - 2) return false;
  return canStandAt(world, x, y);
}

// 最近可走格（按切比雪夫圈逐层外扩，同圈取欧氏距离最近、顺序确定）
export function nearestWalkable(world, tx, ty, maxR = 14) {
  const W = world.w, H = world.h;
  const cx = Math.max(0, Math.min(W - 1, tx)), cy = Math.max(0, Math.min(H - 1, ty));
  if (tileWalkable(world, cx, cy)) return { tx: cx, ty: cy, x: cx * TILE + TILE / 2, y: cy * TILE + TILE / 2 };
  for (let r = 1; r <= maxR; r++) {
    let best = null, bd = Infinity;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx + dx, y = cy + dy;
        if (!tileWalkable(world, x, y)) continue;
        if (!standable(world, x * TILE + TILE / 2, y * TILE + TILE / 2)) continue;
        const d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = { tx: x, ty: y }; }
      }
    }
    if (best) return { tx: best.tx, ty: best.ty, x: best.tx * TILE + TILE / 2, y: best.ty * TILE + TILE / 2 };
  }
  return null;
}

function octile(ax, ay, bx, by) {
  const dx = Math.abs(ax - bx), dy = Math.abs(ay - by);
  return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
}

// A* 8 向：斜走要求两侧正交格都可走（不切墙角），返回格序列（含起终格）或 null
function astar(world, sx, sy, gx, gy) {
  const W = world.w, H = world.h, N = W * H;
  const start = sy * W + sx, goal = gy * W + gx;
  const gScore = new Float32Array(N).fill(Infinity);
  const fScore = new Float32Array(N).fill(Infinity);
  const came = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const heap = [start];
  const push = (i) => {
    heap.push(i);
    let c = heap.length - 1;
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (fScore[heap[p]] <= fScore[heap[c]]) break;
      [heap[p], heap[c]] = [heap[c], heap[p]];
      c = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let p = 0;
      for (;;) {
        const l = p * 2 + 1, r = l + 1;
        let m = p;
        if (l < heap.length && fScore[heap[l]] < fScore[heap[m]]) m = l;
        if (r < heap.length && fScore[heap[r]] < fScore[heap[m]]) m = r;
        if (m === p) break;
        [heap[p], heap[m]] = [heap[m], heap[p]];
        p = m;
      }
    }
    return top;
  };
  const DIRS = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
  ];
  gScore[start] = 0;
  fScore[start] = octile(sx, sy, gx, gy);
  while (heap.length) {
    const cur = pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    if (cur === goal) break;
    const cx = cur % W, cy = (cur / W) | 0;
    for (const [dx, dy, w] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      if (isBlocked(world, nx, ny)) continue;
      if (dx && dy && (isBlocked(world, cx + dx, cy) || isBlocked(world, cx, cy + dy))) continue;
      const ni = ny * W + nx;
      if (closed[ni]) continue;
      const ng = gScore[cur] + w;
      if (ng + 1e-9 < gScore[ni]) {
        gScore[ni] = ng;
        fScore[ni] = ng + octile(nx, ny, gx, gy);
        came[ni] = cur;
        push(ni);
      }
    }
  }
  if (start !== goal && came[goal] === -1) return null;
  const tiles = [];
  for (let cur = goal; cur !== -1; cur = came[cur]) {
    tiles.push({ tx: cur % W, ty: (cur / W) | 0 });
    if (cur === start) break;
  }
  tiles.reverse();
  return tiles;
}

// 两点之间是否可沿直线行走（按脚底碰撞盒每 2px 采样）
export function lineWalkable(world, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(len / 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!canStandAt(world, ax + dx * t, ay + dy * t)) return false;
  }
  return true;
}

// 拉绳平滑：从当前锚点起，每次连到最远的可直达路点
function smoothPath(world, start, pts) {
  const out = [];
  let ax = start.x, ay = start.y;
  let i = 0;
  while (i < pts.length) {
    let far = i;
    for (let j = pts.length - 1; j > i; j--) {
      if (lineWalkable(world, ax, ay, pts[j].x, pts[j].y)) { far = j; break; }
    }
    out.push(pts[far]);
    ax = pts[far].x; ay = pts[far].y;
    i = far + 1;
  }
  return out;
}

/**
 * 寻路：从 (sx, sy) 走到世界坐标 (gx, gy)。
 * 目标落在阻挡格 / 靠墙太近时自动吸附到最近可站立的格心。
 * 返回 { path: [{x,y}...], target: {x,y}, snapped } 或 null（不可达）
 */
export function findPath(world, sx, sy, gx, gy) {
  const W = world.w, H = world.h;
  let start = { x: sx, y: sy };
  if (!standable(world, sx, sy)) {
    const nw = nearestWalkable(world, Math.floor(sx / TILE), Math.floor(sy / TILE));
    if (!nw) return null;
    start = { x: nw.x, y: nw.y };
  }
  const stx = Math.floor(start.x / TILE), sty = Math.floor(start.y / TILE);

  const rawTx = Math.max(0, Math.min(W - 1, Math.floor(gx / TILE)));
  const rawTy = Math.max(0, Math.min(H - 1, Math.floor(gy / TILE)));
  let goal;
  if (tileWalkable(world, rawTx, rawTy) && standable(world, gx, gy)) {
    goal = { x: gx, y: gy, tx: rawTx, ty: rawTy };
  } else if (tileWalkable(world, rawTx, rawTy)) {
    goal = { x: rawTx * TILE + TILE / 2, y: rawTy * TILE + TILE / 2, tx: rawTx, ty: rawTy };
  } else {
    const nw = nearestWalkable(world, rawTx, rawTy);
    if (!nw) return null;
    goal = { x: nw.x, y: nw.y, tx: nw.tx, ty: nw.ty };
  }
  const snapped = Math.abs(goal.x - gx) > 0.01 || Math.abs(goal.y - gy) > 0.01;

  if (stx === goal.tx && sty === goal.ty) {
    if (!lineWalkable(world, start.x, start.y, goal.x, goal.y)) return null;
    return { path: [{ x: goal.x, y: goal.y }], target: { x: goal.x, y: goal.y }, snapped };
  }
  const tiles = astar(world, stx, sty, goal.tx, goal.ty);
  if (!tiles || tiles.length < 2) return null;
  const pts = [];
  for (let i = 1; i < tiles.length; i++) {
    const t = tiles[i];
    const last = i === tiles.length - 1;
    pts.push(last ? { x: goal.x, y: goal.y } : { x: t.tx * TILE + TILE / 2, y: t.ty * TILE + TILE / 2 });
  }
  return { path: smoothPath(world, start, pts), target: { x: goal.x, y: goal.y }, snapped };
}

/**
 * 走到 NPC 身边并进入可对话范围：按「正前方 → 左右 → 侧后」顺序选第一个可站且可达的落脚点。
 */
export function pathToNpc(world, npc, sx, sy) {
  const offs = [[0, 13], [0, 19], [-12, 11], [12, 11], [-17, 2], [17, 2], [0, -12], [-11, -10], [11, -10]];
  for (const [ox, oy] of offs) {
    const px = npc.x + ox, py = npc.y + oy;
    if (!standable(world, px, py)) continue;
    if (Math.hypot(px - npc.x, py - npc.y) > 54) continue;
    const res = findPath(world, sx, sy, px, py);
    if (res) return res;
  }
  return null;
}

// 走到建筑门前：从正面（南侧）中间向左右找第一个可达的落脚格，避开“从背后贴着屋顶走”的观感
export function pathToBuilding(world, b, sx, sy) {
  const cx = (b.bx + b.bw / 2) * TILE;
  const yF = (b.by + b.bh) * TILE + TILE / 2;
  const offs = [0, -TILE, TILE, -TILE * 2, TILE * 2, -TILE * 1.5, TILE * 1.5];
  for (const dx of offs) {
    const px = cx + dx, py = yF;
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
    if (!tileWalkable(world, tx, ty) || !standable(world, px, py)) continue;
    const res = findPath(world, sx, sy, px, py);
    if (res) return res;
  }
  return findPath(world, sx, sy, cx, yF);
}

export function exitCenter(exit) {
  return {
    x: ((exit.x0 + exit.x1 + 1) / 2) * TILE,
    y: ((exit.y0 + exit.y1 + 1) / 2) * TILE,
  };
}

// 走到传送口：优先传送到出口区中心，中心不可站则退回出口区内任一可走格
export function pathToExit(world, exit, sx, sy) {
  const c = exitCenter(exit);
  if (standable(world, c.x, c.y)) {
    const res = findPath(world, sx, sy, c.x, c.y);
    if (res) return res;
  }
  for (let ty = exit.y0; ty <= exit.y1; ty++) {
    for (let tx = exit.x0; tx <= exit.x1; tx++) {
      if (!tileWalkable(world, tx, ty)) continue;
      const px = tx * TILE + TILE / 2, py = ty * TILE + TILE / 2;
      if (!standable(world, px, py)) continue;
      const res = findPath(world, sx, sy, px, py);
      if (res) return res;
    }
  }
  return null;
}
