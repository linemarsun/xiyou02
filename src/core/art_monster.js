// 怪物像素画师 —— 东郊野外遭遇战用（v0.37.0 八分之一格精修版）
// 画法分两步：先按「部件」定底形（椭圆 / 胶囊拼出有机轮廓）并用 R1 色块铺明暗（1 单位 = 8 网格像素），
// 再由精修工具箱在 8× 网格上逐部件圆角 → 外扩描边 → 落色，叠色阶过渡与毛发 / 皮肤 / 甲壳纹理，
// 最后手工落 1px 微雕（瞳孔反光、獠牙、爪缝……），精细度对齐人物 8× 的 fineGarnish / microGarnish；
// 精灵画布尺寸与锚点不变。山贼 / 石猴兵复用剑侠客 8× 骨架换装，神龙已是真重绘，都不在本次精修之列。
// 战斗内只用单帧 idle，上下浮动由渲染层 bob 实现。

import { R, seeded, addOutline } from './pixel.js';
import { paintHero } from './art_hero.js';

const U = 8;   // 1 单位 = 8 网格像素（0.125 单位 = 网格 1px）
// 八分之一格坐标画笔：坐标/宽高 ×8 输出到 8× 网格
const R1 = (x, y, w, h, c) => R(x * U, y * U, Math.round(w * U), Math.round(h * U), c);

/* ============================== v0.37.0 精修工具箱 ============================== */
// 精修在「像素画布」上做：一个部件的色块栅格化成 8× 网格并与底形相交，圆角 → 外扩描边 → 落本色；
// 全部部件画完后再叠色阶过渡 / 毛发 / 皮肤 / 甲壳纹理与手工微雕，最后按行合并回矩形列表。
function canvas(W, H) {
  const w = W * U, h = H * U;
  return { w, h, px: new Array(w * h).fill(null) };
}
const isShadow = r => typeof r.c === 'string' && r.c.startsWith('rgba');

// 一组矩形 → 0/1 掩码（贴地阴影不参与成稿；越出画布的部分裁掉）
function maskOf(cv, rects) {
  const m = new Uint8Array(cv.w * cv.h);
  for (const r of rects) {
    if (!r || isShadow(r)) continue;
    const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y), x1 = Math.min(cv.w, r.x + r.w), y1 = Math.min(cv.h, r.y + r.h);
    for (let y = y0; y < y1; y++) m.fill(1, y * cv.w + x0, y * cv.w + x1);
  }
  return m;
}

// 有机底形：单位坐标下椭圆 ['e', cx, cy, rx, ry] 与胶囊 ['c', x0, y0, x1, y1, r] 的并集 → 0/1 掩码
function shape(cv, parts) {
  const m = new Uint8Array(cv.w * cv.h);
  for (const p of parts) {
    if (p[0] === 'e') {
      const cx = p[1] * U, cy = p[2] * U, rx = p[3] * U, ry = p[4] * U;
      const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(cv.w - 1, Math.ceil(cx + rx));
      const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(cv.h - 1, Math.ceil(cy + ry));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) m[y * cv.w + x] = 1;
      }
    } else {
      const [x0, y0, x1, y1, r] = p.slice(1).map(v => v * U);
      const bx0 = Math.max(0, Math.floor(Math.min(x0, x1) - r)), bx1 = Math.min(cv.w - 1, Math.ceil(Math.max(x0, x1) + r));
      const by0 = Math.max(0, Math.floor(Math.min(y0, y1) - r)), by1 = Math.min(cv.h - 1, Math.ceil(Math.max(y0, y1) + r));
      const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, rr = r * r;
      for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
        const t = Math.max(0, Math.min(1, ((x + 0.5 - x0) * dx + (y + 0.5 - y0) * dy) / L2));
        const px = x + 0.5 - (x0 + dx * t), py = y + 0.5 - (y0 + dy * t);
        if (px * px + py * py <= rr) m[y * cv.w + x] = 1;
      }
    }
  }
  return m;
}

// 八邻域外扩 n 步
function dilate(m, w, h, n) {
  let cur = m;
  for (let k = 0; k < n; k++) {
    const nx = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (cur[i]) { nx[i] = 1; continue; }
      outer: for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if ((dx || dy) && xx >= 0 && yy >= 0 && xx < w && yy < h && cur[yy * w + xx]) { nx[i] = 1; break outer; }
      }
    }
    cur = nx;
  }
  return cur;
}

function diskOffsets(r) {
  const o = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + 0.01) o.push([dx, dy]);
  return o;
}
// 半径 r（网格像素）圆盘的形态学开运算：圆化凸角；只对矩形拼的硬边底形用
function roundMask(m, w, h, r) {
  const off = diskOffsets(Math.ceil(r)), rr = r * r + 0.01;
  const er = new Uint8Array(w * h), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!m[i]) continue;
    let ok = true;
    for (const [dx, dy] of off) {
      if (dx * dx + dy * dy > rr) continue;
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h || !m[yy * w + xx]) { ok = false; break; }
    }
    er[i] = ok ? 1 : 0;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!m[i]) continue;
    let ok = false;
    for (const [dx, dy] of off) {
      if (dx * dx + dy * dy > rr) continue;
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h && er[yy * w + xx]) { ok = true; break; }
    }
    out[i] = ok ? 1 : 0;
  }
  return out;
}

// 画一个部件：色块 ∩ 底形 →（可选）圆角 → 外扩 line px 描边（压在已画部件之上、本色之下）→ 落本色
function drawPart(cv, rects, opt = {}) {
  const { w, h } = cv;
  let m = maskOf(cv, rects);
  if (opt.shape) for (let i = 0; i < m.length; i++) if (m[i] && !opt.shape[i]) m[i] = 0;
  if (opt.round) m = roundMask(m, w, h, opt.round);
  if (opt.line !== 0) {
    const ring = dilate(m, w, h, opt.line || 2);
    const oc = opt.lineColor || opt.OUT;
    for (let i = 0; i < ring.length; i++) if (ring[i] && !m[i]) cv.px[i] = oc;
  }
  for (const r of rects) {
    if (!r || isShadow(r)) continue;
    const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y), x1 = Math.min(w, r.x + r.w), y1 = Math.min(h, r.y + r.h);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * w + x; if (m[i]) cv.px[i] = r.c; }
  }
}

// 补描边：纹理 / 微雕画笔（blob / linePx / fill）不裁剪，会把贴着轮廓的外扩描边盖掉。收尾时补一道：
// 贴着透明区、四邻却没有描边色、而内侧厚 ≥ 3px 的边缘像素补成描边色；
// 1–2px 的细线 / 刚毛 / 触须（左右或上下两侧都透明）不在此列，保留本色
function sealOutline(cv, OUT) {
  const { w, h, px } = cv;
  const st = new Uint8Array(w * h);
  for (let i = 0; i < st.length; i++) st[i] = px[i] === null ? 0 : px[i] === OUT ? 2 : 1;   // 0 透明 / 1 本色 / 2 描边
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 1 : st[y * w + x]);   // 画布外视作本色（贴边的描边交给 edgeOutline）
  const hit = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (st[y * w + x] !== 1) continue;
    const u = at(x, y - 1), d = at(x, y + 1), l = at(x - 1, y), r = at(x + 1, y);
    if (u === 2 || d === 2 || l === 2 || r === 2) continue;               // 已贴着描边
    if ((u === 0 && d === 0) || (l === 0 && r === 0)) continue;           // 1px 细线
    if ((u === 0 && d && at(x, y + 2)) || (d === 0 && u && at(x, y - 2)) ||
        (l === 0 && r && at(x + 2, y)) || (r === 0 && l && at(x - 2, y))) hit.push(y * w + x);
  }
  for (const i of hit) px[i] = OUT;
}

// 贴着画布边的部分外扩描边会被裁掉：补一圈内侧描边，轮廓不断线
function edgeOutline(cv, OUT, n = 2) {
  const { w, h, px } = cv;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!px[y * w + x]) continue;
    for (let d = 0; d < n; d++) {
      if (x === d && px[y * w]) px[y * w + d] = OUT;
      if (x === w - 1 - d && px[y * w + w - 1]) px[y * w + w - 1 - d] = OUT;
      if (y === d && px[x]) px[d * w + x] = OUT;
      if (y === h - 1 - d && px[(h - 1) * w + x]) px[(h - 1 - d) * w + x] = OUT;
    }
  }
}

// 收尾：先补描边，再补画布边上的内侧描边
function finish(cv, OUT) {
  sealOutline(cv, OUT);
  edgeOutline(cv, OUT, 2);
}

// 色阶过渡：ramp 由暗到亮排列；暗侧挨着亮色的像素隔一个补成亮色（1px 棋盘），硬台阶变柔，调色板不膨胀
function ditherRamp(cv, ramp) {
  const { w, h, px } = cv, idx = new Map(ramp.map((c, i) => [c, i])), set = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, a = idx.get(px[i]);
    if (a === undefined || ((x + y) & 1)) continue;
    let up = -1;
    if (x > 0) up = Math.max(up, idx.has(px[i - 1]) ? idx.get(px[i - 1]) : -1);
    if (x < w - 1) up = Math.max(up, idx.has(px[i + 1]) ? idx.get(px[i + 1]) : -1);
    if (y > 0) up = Math.max(up, idx.has(px[i - w]) ? idx.get(px[i - w]) : -1);
    if (y < h - 1) up = Math.max(up, idx.has(px[i + w]) ? idx.get(px[i + w]) : -1);
    if (up > a) set.push([i, ramp[up]]);
  }
  for (const [i, c] of set) px[i] = c;
}

// 毛发 / 纹路：在 base 色族内部沿 dir 落 1px 丝（亮 / 暗交替），碰到别的颜色就停；毛丝之间至少隔 1px
function fur(cv, spec) {
  const bases = [].concat(spec.base), lights = [].concat(spec.light), darks = [].concat(spec.dark);
  const { dir = 'down', density = 0.06, len = [3, 6], seed = 1, bias = 0.6 } = spec;
  const { w, h, px } = cv, rnd = seeded(seed), used = new Uint8Array(w * h), cands = [];
  for (let i = 0; i < px.length; i++) if (bases.includes(px[i])) cands.push(i);
  for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = cands[i]; cands[i] = cands[j]; cands[j] = t; }
  const inside = i => {
    const x = i % w, y = (i - x) / w;
    if (x < 1 || y < 1 || x > w - 2 || y > h - 2 || used[i]) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const j = i + dy * w + dx;
      if (!bases.includes(px[j]) || used[j]) return false;
    }
    return true;
  };
  const [sx, sy] = { down: [0, 1], up: [0, -1], back: [1, 0], front: [-1, 0] }[dir] || [0, 1];
  for (const i of cands) {
    if (rnd() > density || !inside(i)) continue;
    const pool = rnd() < bias ? lights : darks, c = pool[Math.floor(rnd() * pool.length)];
    const L = len[0] + Math.floor(rnd() * (len[1] - len[0] + 1));
    let x = i % w, y = (i - x) / w;
    for (let k = 0; k < L; k++) {
      const j = y * w + x;
      if (!bases.includes(px[j])) break;
      px[j] = c; used[j] = 1;
      const sway = rnd() < 0.25 ? (rnd() < 0.5 ? -1 : 1) : 0;
      if (dir === 'down' || dir === 'up') x += sway; else y += sway;
      x += sx; y += sy;
    }
  }
}

// 皮肤 / 甲壳细点：在 base 色族内部撒 1px（偶有竖向成对）亮点与暗点
function specks(cv, spec) {
  const bases = [].concat(spec.base), dots = [].concat(spec.dots);
  const { density = 0.03, seed = 1, pair = false } = spec;
  const { w, h, px } = cv, rnd = seeded(seed);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (!bases.includes(px[i]) || rnd() > density) continue;
    let open = true;
    for (let dy = -1; dy <= 1 && open; dy++) for (let dx = -1; dx <= 1; dx++) if (!bases.includes(px[i + dy * w + dx])) { open = false; break; }
    if (!open) continue;
    const c = dots[Math.floor(rnd() * dots.length)];
    px[i] = c;
    if (pair && rnd() < 0.3 && bases.includes(px[i + w])) px[i + w] = c;
  }
}

// —— 基础画笔（网格像素坐标）——
function putPx(cv, x, y, c) { if (x >= 0 && y >= 0 && x < cv.w && y < cv.h) cv.px[y * cv.w + x] = c; }
function linePx(cv, x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    putPx(cv, x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function blob(cv, cx, cy, rx, ry, c) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    if (dx * dx + dy * dy <= 1) putPx(cv, x, y, c);
  }
}
const disc = (cv, cx, cy, r, c) => blob(cv, cx, cy, r, r, c);
// 椭圆环：落在 (rx − t, ry − t) 之外的边缘带
function ringPx(cv, cx, cy, rx, ry, t, c) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx), dy = (y + 0.5 - cy);
    const o = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry), n = (dx * dx) / ((rx - t) * (rx - t)) + (dy * dy) / ((ry - t) * (ry - t));
    if (o <= 1 && n > 1) putPx(cv, x, y, c);
  }
}
// 多边形填充（网格像素坐标，扫描线奇偶规则）
function polyFill(cv, pts, c) {
  const y0 = Math.max(0, Math.floor(Math.min(...pts.map(p => p[1])))), y1 = Math.min(cv.h - 1, Math.ceil(Math.max(...pts.map(p => p[1]))));
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      if (xs[k] < 0) xs[k] = 0;
      if (xs[k + 1] > cv.w) xs[k + 1] = cv.w;
      for (let x = Math.ceil(xs[k] - 0.5); x <= Math.ceil(xs[k + 1] - 0.5) - 1; x++) putPx(cv, x, y, c);
    }
  }
}

// 单位坐标画笔：seg 画 1px 线，put 落 1px 点，fill 填多边形，blob / ring 画椭圆（rx / ry / t 为网格像素）
function pens(cv) {
  const g = v => Math.round(v * U), G = v => v * U;
  return {
    seg: (x0, y0, x1, y1, c) => linePx(cv, g(x0), g(y0), g(x1), g(y1), c),
    poly: (pts, c) => { for (let i = 1; i < pts.length; i++) linePx(cv, g(pts[i - 1][0]), g(pts[i - 1][1]), g(pts[i][0]), g(pts[i][1]), c); },
    fill: (pts, c) => polyFill(cv, pts.map(p => [G(p[0]), G(p[1])]), c),
    put: (x, y, c) => putPx(cv, g(x), g(y), c),
    blob: (x, y, rx, ry, c) => blob(cv, G(x), G(y), rx, ry, c),
    ring: (x, y, rx, ry, t, c) => ringPx(cv, G(x), G(y), rx, ry, t, c),
  };
}

// 点睛：眼眶 → 虹膜（下缘压暗）→ 瞳孔（竖缝 / 横缝 / 圆）→ 反光（坐标为网格像素）
function eye(cv, cx, cy, r, o) {
  disc(cv, cx, cy, r, o.socket || '#1a1410');
  disc(cv, cx, cy, r - 1, o.iris);
  if (o.shade) {
    const ri = (r - 1) * (r - 1) + 0.5;
    for (let y = cy + 1; y <= cy + r - 1; y++) for (let x = cx - r + 1; x < cx + r; x++) {
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= ri) putPx(cv, x, y, o.shade);
    }
  }
  if (o.pupil) {
    if (o.slit === 'v') { const hh = Math.max(2, r - 3); for (let y = cy - hh; y <= cy + hh; y++) { putPx(cv, cx, y, o.pupil); putPx(cv, cx - 1, y, o.pupil); } }
    else if (o.slit === 'h') { const hw = Math.max(3, r - 1); for (let x = cx - hw; x <= cx + hw; x++) { putPx(cv, x, cy, o.pupil); putPx(cv, x, cy + 1, o.pupil); } }
    else disc(cv, cx, cy + 1, Math.max(1, r - 3), o.pupil);
  }
  if (o.glint !== null) { putPx(cv, cx - 1, cy - 1, o.glint || '#ffffff'); putPx(cv, cx - 2, cy, o.glint || '#ffffff'); }
  if (o.glint2) putPx(cv, cx + 2, cy + 2, o.glint2);
}

// 像素缓冲 → 矩形列表：同一行同色合并成条，再与上一行相同的条纵向合并
function toRects(cv) {
  const { w, h, px } = cv, out = [];
  let prev = new Map();
  for (let y = 0; y < h; y++) {
    const cur = new Map();
    for (let x = 0; x < w;) {
      const c = px[y * w + x];
      if (!c) { x++; continue; }
      let x1 = x + 1;
      while (x1 < w && px[y * w + x1] === c) x1++;
      const key = x + ',' + x1 + ',' + c, pi = prev.get(key);
      if (pi !== undefined) { out[pi].h++; cur.set(key, pi); }
      else { cur.set(key, out.length); out.push({ x, y, w: x1 - x, h: 1, c }); }
      x = x1;
    }
    prev = cur;
  }
  return out;
}

/* ============================== 怪物画师 ============================== */

// 树妖：成精的老树，阴森绿冠 + 皲裂树干 + 黄色凶眼
export function paintTreant() {
  const W = 26, H = 36, cv = canvas(W, H), P = pens(cv), rnd = seeded(5);
  const OUT = '#141a10';
  const C1 = '#3a5a2a', C2 = '#2a4422', C3 = '#4a6e34', C4 = '#5a7e3e', C5 = '#80b856';   // 树冠五阶
  const K1 = '#6a5640', K2 = '#54422e', K3 = '#7e6a50', K4 = '#3e3020';                    // 树皮四阶
  const BR = '#4a3a28', BRl = '#6e5a42', BRd = '#3e3020';                                    // 枝臂 / 根脚
  // 树冠：八团椭圆叠出冠幅（左右两团贴边），左上受光、右下背光
  const CLUMPS = [[10, 5.2, 8, 5.4], [17.5, 5.6, 7.2, 5.2], [13, 9.6, 11.6, 6.6], [6, 12.4, 4.6, 4.2],
    [20.5, 12.4, 4.6, 4.2], [13, 14.2, 9, 3.2], [2.2, 11.4, 2.8, 2.8], [23.8, 11, 2.8, 2.8]];
  drawPart(cv, [
    R1(0, 0, W, 18, C1), R1(0, 0, W, 4.6, C3), R1(0, 4.6, 10, 8.4, C3), R1(0, 14, W, 4, C2), R1(17, 11.6, 9, 6.4, C2),
  ], { shape: shape(cv, CLUMPS.map(c => ['e', ...c])), line: 2, lineColor: OUT });
  ditherRamp(cv, [C2, C1, C3, C4]);
  // 叶簇：各阶里撒碎叶（亮叶尖 / 暗叶缝）
  fur(cv, { base: C1, light: [C3, C4], dark: [C2], dir: 'down', density: 0.1, len: [1, 3], seed: 17 });
  fur(cv, { base: C3, light: [C4, C5], dark: [C1], dir: 'down', density: 0.1, len: [1, 2], seed: 23 });
  // 每团：左上一弯受光亮叶 + 叶尖反光，右下一道暗缝（团与团之间才分得出前后）
  for (const [cx, cy, rx, ry] of CLUMPS.slice(0, 5)) {
    for (let a = 3.3; a <= 4.7; a += 0.08) P.put(cx + Math.cos(a) * rx * 0.74, cy + Math.sin(a) * ry * 0.74, C4);
    for (let a = 0.1; a <= 1.5; a += 0.08) P.put(cx + Math.cos(a) * rx * 0.8, cy + Math.sin(a) * ry * 0.8, C2);
    P.put(cx - rx * 0.5, cy - ry * 0.62, C5); P.put(cx - rx * 0.2, cy - ry * 0.78, C5);
  }
  // 树干（胶囊 + 基部外扩）与皲裂纵纹
  drawPart(cv, [R1(0, 12, W, 24, K1), R1(8, 12, 1.7, 24, K2), R1(16.3, 12, 1.7, 24, K3), R1(10, 12, 2.2, 24, K3)],
    { shape: shape(cv, [['c', 13, 17, 13, 29.5, 5], ['e', 13, 30, 6, 3.4]]), line: 2, lineColor: OUT });
  ditherRamp(cv, [K4, K2, K1, K3]);
  for (const [sx, sy, len] of [[9.4, 17.5, 5], [12.1, 17.4, 1.6], [15.3, 17.5, 4.5], [11.2, 23.5, 2.2], [14.6, 30, 0.8], [9.6, 28.6, 3.6]]) {
    let x = sx * U, y = Math.round(sy * U);
    for (let k = 0, n = Math.round(len * U); k < n; k++, y++) {
      if (rnd() < 0.3) x += rnd() < 0.5 ? -1 : 1;
      const i = y * cv.w + Math.round(x);
      if (![K1, K2, K3].includes(cv.px[i])) break;
      cv.px[i] = K4;
    }
  }
  // 枝臂（从树干上部斜生出去，肘部上折，末端三指爪）
  drawPart(cv, [R1(0, 7, W, 14, BR), R1(0, 7, W, 6.4, BRl)], {
    shape: shape(cv, [
      ['c', 9.6, 18.6, 5.4, 14.6, 1.5], ['c', 5.4, 14.6, 2.6, 10.2, 1.3],
      ['c', 16.4, 18.6, 20.6, 14.6, 1.5], ['c', 20.6, 14.6, 23.4, 10.2, 1.3],
      ['c', 2.6, 10.2, 1.0, 8.2, 0.45], ['c', 2.6, 10.2, 0.9, 10.0, 0.45], ['c', 2.6, 10.2, 2.2, 7.8, 0.45],
      ['c', 23.4, 10.2, 25.0, 8.4, 0.45], ['c', 23.4, 10.2, 25.1, 10.2, 0.45], ['c', 23.4, 10.2, 24.4, 7.9, 0.45],
    ]), line: 2, lineColor: OUT,
  });
  P.seg(8.6, 18.4, 5.8, 15.4, BRd); P.seg(17.4, 18.4, 20.2, 15.4, BRd);
  P.seg(5.0, 13.8, 3.4, 11.2, BRd); P.seg(21.0, 13.8, 22.6, 11.2, BRd);
  // 根脚（三条爪状根铺地）
  drawPart(cv, [R1(0, 28, W, 8, BR), R1(0, 33, W, 3.2, BRd)], {
    shape: shape(cv, [['c', 13, 30.5, 4, 35, 2.2], ['c', 13, 30.5, 22.5, 35, 2.4], ['c', 13, 30.5, 13, 36.6, 2.4], ['e', 13, 30.5, 5.4, 2.6]]),
    line: 2, lineColor: OUT,
  });
  P.seg(6, 31.6, 3.4, 34.6, BRl); P.seg(20, 31.6, 23, 34.6, BRl); P.seg(12, 32.4, 12, 35.4, BRl);
  // 凶眼（黑眶 + 黄眼 + 竖瞳 + 双反光）+ 眉弓
  for (const ex of [84, 124]) eye(cv, ex, 168, 15, { socket: '#241c10', iris: '#e8c33a', shade: '#c8901e', pupil: '#141210', slit: 'v', glint: '#fff8d8', glint2: '#fff2c0' });
  P.poly([[8.6, 18.9], [10.4, 18.4], [12.4, 18.9]], K4); P.poly([[13.6, 18.9], [15.6, 18.4], [17.4, 18.9]], K4);
  P.poly([[8.8, 18.4], [10.4, 18.0], [12.2, 18.4]], K3); P.poly([[13.8, 18.4], [15.6, 18.0], [17.2, 18.4]], K3);
  // 嘴（獠牙裂缝）
  P.poly([[9.6, 26.3], [11.2, 26.6], [12.6, 26.2], [14.4, 26.7], [16.4, 26.3]], '#241c12');
  for (const fx of [11.1, 14.6]) {                                       // 獠牙（象牙白 + 根部淡黄 + 针尖反光）
    for (let j = 0; j < 9; j++) { const half = Math.max(0, 3 - (j >> 1)); for (let dx = -half; dx <= half; dx++) P.put(fx + dx / U, 26.8 + j / U, j < 3 ? '#e8c86a' : '#f4ecd8'); }
    P.put(fx - 2 / U, 27.2, '#ffffff');
  }
  finish(cv, OUT);
  return [...toRects(cv), R1(-2, H - 1, W + 4, 2, 'rgba(0,0,0,0.3)')];
}

// 野狗：瘦长的灰黄野狗（侧身，头朝左）
export function paintWildDog() {
  const W = 28, H = 18, cv = canvas(W, H), P = pens(cv);
  const OUT = '#1c1610';
  const F = '#8a7a58', Fd = '#6a5c40', Fdd = '#564a34', Fh = '#a89874', F2 = '#9a8a64', Fx = '#c4b48c';
  const IV = '#f4f0e0';
  // 腿：胶囊 + 椭圆脚掌（c 主色，c2 腿内侧暗一档）
  const leg = (x, c, c2) => drawPart(cv, [R1(x - 1.4, 10, 2.8, 8.4, c), R1(x + 0.25, 10, 1.4, 8.4, c2)],
    { shape: shape(cv, [['c', x, 11, x, 16.4, 1.05], ['e', x, 16.9, 1.5, 0.8]]), line: 2, lineColor: OUT });
  // 尾（蓬松上翘）
  drawPart(cv, [R1(0, 0, W, H, F), R1(0, 0, W, 2.6, F2), R1(24.6, 2.6, 3.4, 1.4, F2)],
    { shape: shape(cv, [['c', 23.6, 6.2, 25.6, 2.2, 1.5], ['e', 26, 1.9, 1.6, 1.7]]), line: 2, lineColor: OUT });
  leg(8, Fd, Fdd); leg(22, Fd, Fdd);                                      // 远侧腿
  // 身体（椭圆 + 背脊鬃毛五簇）
  const MANE = [[9, 5.3, 1.6, 1.1], [12.2, 5.0, 1.6, 1.1], [15.4, 4.8, 1.6, 1.1], [18.6, 4.7, 1.6, 1.1], [21.6, 4.9, 1.6, 1.1]];
  drawPart(cv, [R1(0, 0, W, H, F), R1(0, 0, W, 7.1, Fh), R1(7, 6.3, 14, 1.1, F2), R1(0, 10.9, W, H, Fd)],
    { shape: shape(cv, [['e', 15, 8.6, 9.6, 3.9], ...MANE.map(m => ['e', ...m])]), line: 2, lineColor: OUT });
  leg(11, F, Fd); leg(19, F, Fd);                                         // 近侧腿
  // 头（椭圆 + 吻部 + 双耳）
  drawPart(cv, [R1(0, 0, W, H, F), R1(0, 0, W, 5, Fh), R1(0, 6.2, 2.6, H, Fd), R1(2, 0.4, 1.6, 2.6, Fd), R1(5.2, 0.4, 1.6, 2.6, Fd)],
    { shape: shape(cv, [['e', 4.6, 6, 3.7, 3.3], ['e', 1.5, 7.6, 1.7, 1.4], ['e', 3, 2.2, 1.1, 1.6], ['e', 6, 2.2, 1.1, 1.6]]), line: 2, lineColor: OUT });
  P.put(3, 2.6, '#5a4838'); P.put(3.4, 2.3, '#5a4838'); P.put(6, 2.6, '#5a4838'); P.put(6.4, 2.3, '#5a4838');   // 内耳
  ditherRamp(cv, [Fdd, Fd, F, F2, Fh]);
  // 毛流朝后（尾侧）
  fur(cv, { base: [F, F2], light: [Fh, Fx], dark: [Fd], dir: 'back', density: 0.07, len: [3, 6], seed: 71 });
  fur(cv, { base: Fh, light: [Fx], dark: [F2], dir: 'back', density: 0.06, len: [2, 4], seed: 72 });
  fur(cv, { base: Fd, light: [F], dark: [Fdd], dir: 'back', density: 0.05, len: [2, 4], seed: 73 });
  // 红眼（黑眶 + 暗红下缘 + 竖瞳 + 反光）+ 眼睑
  eye(cv, 36, 49, 8, { socket: '#241c10', iris: '#c23a2a', shade: '#8a2418', pupil: '#141210', slit: 'v', glint: '#ffb098' });
  P.seg(3.2, 4.7, 5.8, 4.6, OUT);
  // 鼻头 + 鼻梁高光 + 獠牙
  P.blob(0.7, 7.4, 4, 3, '#141210'); P.put(0.5, 6.9, '#6a6460');
  P.seg(1.5, 6.4, 3.4, 6.2, Fx);
  for (const fx of [1.1, 3.1]) for (let j = 0; j < 5; j++) { const half = Math.max(0, 2 - (j >> 1)); for (let dx = -half; dx <= half; dx++) P.put(fx + dx / U, 8.2 + j / U, IV); }
  // 爪缝 + 关节暗线
  for (const lx of [7.7, 8.4, 10.7, 11.4, 18.7, 19.4, 21.7, 22.4]) P.seg(lx, 16.9, lx, 17.5, OUT);
  for (const lx of [8, 11, 19, 22]) P.seg(lx - 0.8, 15.2, lx + 0.8, 15.2, OUT);
  // 鬃毛受光毛尖
  for (const [mx, my] of MANE) { P.put(mx - 0.4, my - 0.9, Fx); P.put(mx + 0.1, my - 1.0, Fx); }
  finish(cv, OUT);
  return [...toRects(cv), R1(2, H - 1, W - 2, 1, 'rgba(0,0,0,0.3)')];
}

// 山贼：复用剑侠客骨架换装（棕褐短打、黑巾束发、背插鬼头刀）
export function paintBandit() {
  return paintHero('down', 0, {
    role: 'bandit',
    robe: '#5a4632', robeHi: '#755d40', robeDark: '#453524',
    trouser: '#3a3226', trouserDark: '#2c261c', trouserHi: '#504534',
    hair: '#17120e', boot: '#2e261a', bootHi: '#4a3c28',
    beltBlue: '#3a2c1a', beltBlueHi: '#5a4630', beltBlueDark: '#241a10',
    sheath: '#241c12', sheathDark: '#17110a', sheathHi: '#3a2c1c', hiltGold: '#7a6a3a',
  });
}

export const MONSTER_ART = { treant: paintTreant, wildDog: paintWildDog, bandit: paintBandit };

// 海毛虫：傲来海滨守护，青紫三节虫身 + 毛刺 + 触角大眼（24×16）
export function paintSeaWorm() {
  const W = 24, H = 16, cv = canvas(W, H), P = pens(cv);
  const OUT = '#1a1424';
  const B1 = '#7a6ab0', B2 = '#64589c', B3 = '#8e7ec2', B4 = '#a492d4', B5 = '#d0c2f0';
  // 尾节 → 中节 → 头节（三节椭圆，逐节抬高；后画的节压住前一节，接缝自带一道描边）
  const SEG = [[5, 13.2, 3.4, 2.4], [10.6, 11, 4, 3.4], [17.6, 9, 4.8, 4.3]];
  SEG.forEach(([cx, cy, rx, ry]) => {
    drawPart(cv, [R1(0, 0, W, H, B2), R1(0, 0, W, cy - ry * 0.2, B1), R1(cx - rx, cy - ry, rx * 1.1, ry * 0.8, B3)],
      { shape: shape(cv, [['e', cx, cy, rx, ry]]), line: 2, lineColor: OUT });
  });
  ditherRamp(cv, [B2, B1, B3, B4]);
  specks(cv, { base: [B2, B1], dots: [B3, '#584c8c'], density: 0.035, seed: 81 });
  // 节间亮折缝（描边内侧一道受光）+ 体节横纹 + 背部高光
  P.poly([[8.5, 9.0], [8.2, 11.2], [8.8, 13.6]], B3); P.poly([[14.4, 6.4], [14.1, 9.2], [14.7, 12.4]], B3);
  for (const [sx, y0, y1] of [[4.4, 12, 14.4], [5.8, 12, 14.2], [9.6, 9, 13.4], [11.0, 9, 13.4], [16.4, 6.6, 12.4], [17.8, 6.6, 12.4], [19.2, 6.8, 12.0]]) P.seg(sx, y0, sx, y1, '#584c8c');
  P.poly([[14.8, 6.6], [16.6, 6.2], [18.8, 6.4]], B5);
  // 毛刺：每根 2px 粗、向上收成 1px 尖，左右微斜
  [[3.6, 11.1], [5.4, 10.9], [8.8, 8.1], [10.6, 7.7], [12.4, 7.8], [15.6, 5.3], [17.4, 4.8], [19.4, 4.9]].forEach(([bx, by], i) => {
    const lean = (i % 2 ? 1 : -1) * 1.2, x0 = bx * U, yb = by * U + 2, yt = by * U - 14;
    for (let y = yt; y <= yb; y++) {
      const t = (y - yt) / (yb - yt), x = Math.round(x0 + lean * (1 - t));
      putPx(cv, x, y, B4);
      if (t > 0.4) putPx(cv, x + 1, y, B1);
    }
    putPx(cv, Math.round(x0 + lean), yt - 1, B5);
  });
  // 触角两根（1px 丝 + 球状梢）
  P.seg(17, 5.0, 16.4, 1.0, B1); P.seg(19.2, 5.0, 19.8, 1.0, B1);
  P.blob(16.4, 0.9, 2, 2, B3); P.blob(19.8, 0.9, 2, 2, B3); P.put(16.2, 0.6, B5); P.put(19.6, 0.6, B5);
  // 大眼（眼眶 → 眼白 → 虹膜环 → 瞳孔 → 双反光）
  disc(cv, 149, 69, 13, '#2c2440'); disc(cv, 149, 69, 12, '#f2f0ea');
  disc(cv, 149, 69, 8, '#3a2c60'); disc(cv, 149, 71, 6, '#181428');
  putPx(cv, 147, 66, '#ffffff'); putPx(cv, 146, 67, '#ffffff'); putPx(cv, 152, 74, '#9a90c0');
  // 嘴（小弧线）+ 口内暗影
  P.poly([[15.2, 11.3], [16.8, 11.8], [18.8, 11.4]], '#3a3050'); P.put(17, 11.5, '#241c3a');
  // 腹足（各节下缘小突起，带趾节）
  for (const [fx, fy] of [[3.8, 15.0], [5.8, 15.2], [9.6, 14.4], [11.6, 14.4], [16.2, 13.4], [18.6, 13.2]]) {
    P.blob(fx, fy + 0.4, 4, 4, '#4a4068'); P.put(fx - 0.3, fy + 0.7, OUT); P.put(fx + 0.3, fy + 0.7, OUT);
  }
  finish(cv, OUT);
  return toRects(cv);
}

// 蛤蟆精：傲来花果山脚守护，绿褐大蛙 + 鼓眼獠牙 + 背部疣粒（26×20）
export function paintToad() {
  const W = 26, H = 20, cv = canvas(W, H), P = pens(cv);
  const OUT = '#101a10';
  const G1 = '#5a7a3c', G2 = '#46622e', G3 = '#6e8e4a', G4 = '#82a258', G5 = '#b4d888';
  const BELLY = '#c8bc8e', BELd = '#a89c72', BELl = '#e8debc';
  const IV = '#f4f0dc';
  // 后腿（折叠大腿）+ 蹼足（压在身体后面）
  drawPart(cv, [R1(0, 0, W, H, G2), R1(0, 7.5, W, 1.4, G3), R1(0, 14.6, W, H, G1)],
    { shape: shape(cv, [['e', 3.6, 11, 2.6, 3.8], ['e', 22.4, 11, 2.6, 3.8], ['e', 2, 16, 2.2, 1.3], ['e', 24, 16, 2.2, 1.3]]), line: 2, lineColor: OUT });
  for (const fx of [1.0, 2.3, 22.9, 24.2]) P.seg(fx, 16.3, fx, 16.9, OUT);       // 蹼足趾缝
  // 身体 + 头部（两枚椭圆叠成，头前部隆起）
  drawPart(cv, [R1(0, 0, W, H, G2), R1(0, 5.5, W, 4, G1), R1(0, 2.6, W, 3.4, G1), R1(0, 2.6, W, 2.2, G3), R1(6, 5.8, 14, 2, G3)],
    { shape: shape(cv, [['e', 13, 11.2, 10.2, 5.8], ['e', 13, 6.4, 7.2, 3.9]]), line: 2, lineColor: OUT });
  ditherRamp(cv, [G2, G1, G3, G4]);
  specks(cv, { base: [G1, G2, G3], dots: [G4, G2, '#3a5226'], density: 0.045, seed: 91, pair: true });
  // 腹部（浅色 + 横向腹纹）
  drawPart(cv, [R1(0, 11, W, 7, BELLY), R1(0, 11, W, 1.3, BELd)],
    { shape: shape(cv, [['e', 13, 14.2, 7, 2.9]]), line: 1, lineColor: '#6a7a4a' });
  for (const fy of [13.6, 15.0, 16.3]) P.seg(6.8, fy, 19.2, fy + 0.1, BELd);
  P.seg(7.2, 12.9, 18.8, 12.9, BELl);
  // 前肢（撑地）+ 脚掌
  drawPart(cv, [R1(0, 11, W, H, G2), R1(0, 15.6, W, H, G1)],
    { shape: shape(cv, [['c', 5.5, 12.5, 5, 16.8, 1.25], ['c', 20.5, 12.5, 21, 16.8, 1.25], ['e', 5, 17.3, 2.6, 1.1], ['e', 21, 17.3, 2.6, 1.1]]), line: 2, lineColor: OUT });
  for (const fx of [3.9, 5.0, 6.1, 19.9, 21.0, 22.1]) P.seg(fx, 17.3, fx, 17.9, OUT);
  // 鼓眼（凸起眼泡 + 黄瞳竖缝 + 双反光）
  for (const ex of [68, 140]) {
    disc(cv, ex, 24, 19, OUT); disc(cv, ex, 24, 17, G2); disc(cv, ex - 2, 20, 9, G3);
    eye(cv, ex, 25, 12, { socket: '#2a3a1c', iris: '#e8c33a', shade: '#c8901e', pupil: '#141210', slit: 'v', glint: '#ffffff', glint2: '#fff4c0' });
    // 眼泡顶受光弧：沿眼泡曲率走（半径 14，在半径 17 的描边之内），两端不探出轮廓
    const arc = [];
    for (let a = -140; a <= -40; a += 10) arc.push([(ex + 14 * Math.cos(a * Math.PI / 180)) / U, (24 + 14 * Math.sin(a * Math.PI / 180)) / U]);
    P.poly(arc, G4);
  }
  // 宽嘴（横贯裂缝，两端上翘）+ 两颗獠牙
  P.poly([[6.2, 9.7], [7.6, 10.3], [18.4, 10.3], [19.8, 9.7]], OUT);
  P.seg(7.8, 10.6, 18.2, 10.6, '#2a3a1c');
  for (const fx of [7.5, 18.5]) {
    for (let j = 0; j < 12; j++) { const half = Math.max(0, 3 - (j >> 1)); for (let dx = -half; dx <= half; dx++) P.put(fx + dx / U, 10.4 + j / U, IV); }
    P.put(fx - 2 / U, 10.9, '#ffffff');
  }
  // 鼻孔
  P.blob(11.5, 6.3, 2, 2, OUT); P.blob(14.5, 6.3, 2, 2, OUT); P.put(11.4, 5.9, G5); P.put(14.4, 5.9, G5);
  // 背部疣粒（毒腺：暗缘 + 受光顶 + 一点反光）
  for (const [wx, wy] of [[8, 8], [12, 7], [16, 8], [10, 9], [14, 9]]) {
    const cx = (wx + 1) * U, cy = (wy + 1) * U;
    disc(cv, cx, cy + 1, 8, G2); disc(cv, cx, cy, 7, G4); disc(cv, cx - 2, cy - 2, 3, G5); putPx(cv, cx - 3, cy - 4, '#d8ecb0');
  }
  finish(cv, OUT);
  return toRects(cv);
}

// 山魈：东郊新怪，蓝面红毛猿形鬼怪（20×30）——高大驼背、白眉獠牙
export function paintShanXiao() {
  const W = 20, H = 30, cv = canvas(W, H), P = pens(cv);
  const OUT = '#16100c';
  const F1 = '#a8442c', F2 = '#7e3020', F0 = '#5e2216', F3 = '#c45a3a', F4 = '#e8845c';   // 红毛五阶
  const M1 = '#3e6a8e', M2 = '#2c4e6c', M3 = '#7aa4c4';                                    // 蓝面三阶
  const IV = '#f0ece0';
  // 短腿 + 脚（压在躯干后面）
  drawPart(cv, [R1(0, 15, W, 12, F2)], { shape: shape(cv, [['c', 7.6, 17, 7.6, 27.6, 1.5], ['c', 12.4, 17, 12.4, 27.6, 1.5]]), line: 2, lineColor: OUT });
  drawPart(cv, [R1(0, 26, W, 4, M2), R1(0, 26, W, 1.4, M1)], { shape: shape(cv, [['e', 7.3, 28.5, 2.3, 1.3], ['e', 12.7, 28.5, 2.3, 1.3]]), line: 2, lineColor: OUT });
  for (const fx of [6.5, 7.5, 11.9, 12.9]) P.seg(fx, 29.0, fx, 29.6, OUT);
  // 长毛披身（躯干：大椭圆 + 肩部，左上受光、下腹背光、胸口浅毛）
  drawPart(cv, [R1(0, 5, W, 16, F1), R1(0, 5, W, 8.8, F3), R1(0, 16.6, W, 4.4, F2), R1(7, 9.6, 6, 7, F3), R1(1, 9.6, 4.5, 7, F2)],
    { shape: shape(cv, [['e', 10, 13.4, 7.6, 6.9], ['e', 10, 8.6, 8.2, 2.8]]), line: 2, lineColor: OUT });
  ditherRamp(cv, [F0, F2, F1, F3, F4]);
  fur(cv, { base: [F1, F3], light: [F3, F4], dark: [F2], dir: 'down', density: 0.07, len: [4, 9], seed: 41 });
  fur(cv, { base: F2, light: [F1], dark: [F0], dir: 'down', density: 0.05, len: [3, 6], seed: 42 });
  // 长臂（垂地）+ 蓝爪（指缝 + 指节受光）
  drawPart(cv, [R1(0, 7, W, 18, F2), R1(0, 7, W, 10.6, F1)],
    { shape: shape(cv, [['c', 3.4, 9, 2.6, 22.5, 1.7], ['c', 16.6, 9, 17.4, 22.5, 1.7]]), line: 2, lineColor: OUT });
  fur(cv, { base: F2, light: [F1], dark: [F0], dir: 'down', density: 0.05, len: [3, 6], seed: 44 });
  drawPart(cv, [R1(0, 21, W, 6, M1), R1(0, 21, W, 1.2, M3)],
    { shape: shape(cv, [['e', 2.5, 23.8, 1.9, 2.1], ['e', 17.5, 23.8, 1.9, 2.1]]), line: 2, lineColor: OUT });
  for (const hx of [2.5, 17.5]) for (const fx of [-0.7, 0, 0.7]) P.seg(hx + fx, 23.8, hx + fx * 1.3, 25.6, OUT);
  // 头（驼背前倾）：红毛 + 两侧毛簇 → 蓝脸（外圈深、内圈亮）+ 隆起的口鼻
  drawPart(cv, [R1(0, 0, W, 8, F1), R1(0, 0, W, 1.6, F2)],
    { shape: shape(cv, [['e', 10, 3.6, 5.7, 4.0], ['e', 4.4, 4.6, 1.0, 1.6], ['e', 15.6, 4.6, 1.0, 1.6]]), line: 2, lineColor: OUT });
  fur(cv, { base: [F1, F2], light: [F3], dark: [F0], dir: 'down', density: 0.09, len: [2, 4], seed: 45 });
  drawPart(cv, [R1(0, 1, W, 6.8, M2)], { shape: shape(cv, [['e', 10, 4.4, 4.0, 2.9]]), line: 1, lineColor: '#16283a' });
  drawPart(cv, [R1(0, 1, W, 6.8, M1), R1(0, 5.1, W, 1.6, M3)], { shape: shape(cv, [['e', 10, 4.5, 3.3, 2.4]]), line: 0 });
  // 白眉（每边四根）+ 凤眼（琥珀虹膜 + 圆瞳 + 反光）+ 鼻梁 + 獠牙
  for (const [bx, d] of [[8.9, -1], [11.1, 1]]) for (let k = 0; k < 4; k++) P.seg(bx + d * k * 0.3, 3.3 - k * 0.05, bx + d * (k * 0.3 + 0.3), 2.9 - k * 0.06, '#e8e4d8');
  eye(cv, 66, 34, 6, { socket: '#0e0a08', iris: '#e8a028', shade: '#b86a12', pupil: '#141210', glint: '#fff4d0' });
  eye(cv, 94, 34, 6, { socket: '#0e0a08', iris: '#e8a028', shade: '#b86a12', pupil: '#141210', glint: '#fff4d0' });
  P.seg(7.6, 3.9, 9.0, 3.7, '#0e0a08'); P.seg(11.0, 3.7, 12.4, 3.9, '#0e0a08');     // 眼睑
  P.put(10, 4.3, M3); P.put(9.7, 4.9, OUT); P.put(10.3, 4.9, OUT);
  P.poly([[8.4, 5.6], [9.4, 5.9], [10, 5.8], [10.6, 5.9], [11.6, 5.6]], OUT);
  for (const fx of [8.9, 11.1]) { for (let j = 0; j < 8; j++) { const half = Math.max(0, 2 - (j >> 1)); for (let dx = -half; dx <= half; dx++) P.put(fx + dx / U, 5.9 + j / U, IV); } P.put(fx - 1 / U, 6.2, '#ffffff'); }
  finish(cv, OUT);
  return toRects(cv);
}

// 蜘蛛精：东郊新怪，圆腹八足毒蛛（24×18）
export function paintSpider() {
  const W = 24, H = 18, cv = canvas(W, H), P = pens(cv), rnd = seeded(53);
  const OUT = '#101418';
  const B1 = '#3a2e52', B2 = '#2a2240', B3 = '#4e3e6e', B4 = '#7a68a0', B0 = '#1c162e';   // 紫黑五阶
  const MARK = '#c4b04a', MARKl = '#f0e07a';
  // 八足（左右各四）：每条腿「基节 → 膝 → 足尖」两段胶囊合成一体，膝关节一道暗线，上缘受光、下缘绒毛
  for (const [bx, k] of [[2, 0], [4, 1], [6, 2], [8, 3]]) {
    for (const side of [1, -1]) {
      const X = x => side > 0 ? x : W - x;
      const hip = [9.2, 4.4 + k * 1.1], knee = [bx + 1.6, 9.6 + k], foot = [bx + 0.2, 13.4 + k * 0.9];
      drawPart(cv, [R1(0, 0, W, H, B1), R1(0, 0, W, 9.2 + k, B3), R1(0, 11.2 + k, W, H, B2)],
        { shape: shape(cv, [['c', X(hip[0]), hip[1], X(knee[0]), knee[1], 0.95], ['c', X(knee[0]), knee[1], X(foot[0]), foot[1], 0.75]]), line: 2, lineColor: OUT });
      P.seg(X(knee[0]) - 0.6, knee[1] - 0.9, X(knee[0]) + 0.6, knee[1] + 0.9, B0);      // 膝关节
      for (let j = 0; j < 3; j++) { const t = 0.3 + j * 0.25, x = knee[0] + (foot[0] - knee[0]) * t, y = knee[1] + (foot[1] - knee[1]) * t + 0.7; P.seg(X(x), y, X(x) - side * 0.5, y + 0.7, B3); }
    }
  }
  // 圆腹（大椭圆）+ 纺器
  drawPart(cv, [R1(0, 0, W, H, B1), R1(0, 0, W, 8.4, B3), R1(0, 9.4, W, H, B2)],
    { shape: shape(cv, [['e', 12, 8, 6.4, 5.6], ['e', 12, 13.2, 1.2, 0.9]]), line: 2, lineColor: OUT });
  ditherRamp(cv, [B0, B2, B1, B3, B4]);
  specks(cv, { base: [B1, B3], dots: [B3, B2, B4], density: 0.05, seed: 54 });
  P.poly([[7.6, 5.4], [9.4, 3.6], [12.4, 3.0]], B4);                            // 腹部受光弧
  // 沙漏背斑：暗缘 → 上下两个三角对顶 → 中心亮斑 + 针尖反光
  P.fill([[9.3, 5.1], [14.7, 5.1], [12, 8.5]], OUT); P.fill([[12, 8.5], [9.6, 11.7], [14.4, 11.7]], OUT);
  P.fill([[9.6, 5.4], [14.4, 5.4], [12, 8.3]], MARK); P.fill([[12, 8.3], [9.9, 11.4], [14.1, 11.4]], MARK);
  P.fill([[10.4, 5.8], [12.2, 5.8], [12, 7.4]], MARKl); P.put(11, 6.1, '#fff8c8');
  // 头胸（椭圆）+ 六眼（前四后二）+ 螯肢
  drawPart(cv, [R1(0, 0, W, H, B2), R1(0, 0, W, 2.8, B1)], { shape: shape(cv, [['e', 12, 3.2, 3.2, 2.3]]), line: 2, lineColor: OUT });
  for (const ex of [84, 96, 108]) { disc(cv, ex, 20, 3, '#8a2420'); disc(cv, ex, 20, 2, '#e0503c'); putPx(cv, ex - 1, 19, '#ffd8c8'); }
  for (const ex of [90, 102]) { disc(cv, ex, 13, 2, '#e0503c'); putPx(cv, ex - 1, 12, '#ffd8c8'); }
  drawPart(cv, [R1(0, 4, W, 4, B1)], { shape: shape(cv, [['c', 10.2, 5.0, 10.0, 6.6, 0.55], ['c', 13.8, 5.0, 14.0, 6.6, 0.55]]), line: 2, lineColor: OUT });
  P.put(10.0, 6.3, B4); P.put(14.0, 6.3, B4);
  finish(cv, OUT);
  return toRects(cv);
}

// 海龟：傲来新怪，玄武雏种，高防壳甲（26×18）
export function paintTurtle() {
  const W = 26, H = 18, cv = canvas(W, H), P = pens(cv);
  const OUT = '#0e1a16';
  const S1 = '#3e7e5a', S2 = '#2c5e42', S3 = '#569e70', S4 = '#6e8a58', S5 = '#8ed09a', S6 = '#1e3e30';   // 壳六阶
  const SK1 = '#7ea888', SK2 = '#5e8868', SK3 = '#b0d8b8';
  // 头颈 + 四鳍 + 尾（都从壳缘底下探出，先画，再让壳压住根部）
  drawPart(cv, [R1(0, 0, W, H, SK1), R1(0, 9, W, H, SK2)],
    { shape: shape(cv, [['c', 21, 7.5, 23.2, 7.6, 1.5], ['e', 23.4, 7.4, 2.2, 2.1]]), line: 2, lineColor: OUT });
  drawPart(cv, [R1(0, 0, W, H, SK1), R1(0, 0, 10, H, SK2), R1(0, 12.6, W, H, SK2)],
    { shape: shape(cv, [['c', 7, 6.5, 2.2, 7.8, 1.5], ['c', 8, 11.5, 6.2, 15.6, 1.4], ['c', 20, 11.5, 23, 14.4, 1.4], ['c', 15.5, 12, 16.8, 13.6, 0.9], ['c', 5, 10.5, 2.6, 11.4, 0.8]]),
      line: 2, lineColor: OUT });
  for (const [x0, y0, x1, y1] of [[3.0, 6.2, 2.4, 8.0], [22.0, 12.2, 23.2, 13.6], [6.4, 13.0, 6.8, 15.2], [8.0, 12.6, 8.6, 14.8], [16.0, 12.2, 16.8, 13.4]]) P.seg(x0, y0, x1, y1, SK2);
  specks(cv, { base: [SK1, SK2], dots: [SK2, SK3], density: 0.06, seed: 61 });
  // 壳（大椭圆穹顶）：上缘受光、下缘背光、底部壳缘
  drawPart(cv, [R1(0, 0, W, H, S1), R1(0, 0, W, 5.2, S3), R1(0, 8.2, W, 2, S2), R1(0, 9.9, W, H, S4)],
    { shape: shape(cv, [['e', 13, 7, 9.6, 5.6]]), line: 2, lineColor: OUT });
  ditherRamp(cv, [S6, S2, S1, S3]);
  // 盾片：五块椭圆板，各带暗缝、生长环与受光顶线
  for (const [hx, hy] of [[9, 5.2], [13, 4.6], [17, 5.2], [11, 8], [15, 8]]) {
    P.blob(hx, hy, 18, 13, S6); P.blob(hx, hy, 16, 11, S1);
    P.ring(hx, hy, 11, 7, 1, S2); P.ring(hx, hy, 11, 7, 0.5, S2); P.put(hx, hy, S2);
    P.seg(hx - 1.4, hy - 0.9, hx + 1.4, hy - 1.0, S3);
  }
  P.poly([[5.6, 3.8], [8.4, 2.4], [12.4, 2.0]], S5);                            // 壳顶高光
  for (let x = 5.0; x < 22; x += 1.7) P.seg(x, 10.3, x, 11.8, S6);              // 壳缘盾缝
  P.seg(4.8, 10.1, 21.4, 10.1, '#9ab874');
  // 眼 + 嘴 + 颈褶
  eye(cv, 189, 52, 4, { socket: OUT, iris: '#c8a040', pupil: '#141210', glint: '#ffffff' });
  P.poly([[24.4, 8.4], [25.5, 8.6], [25.8, 8.2]], OUT);
  P.seg(20.9, 6.0, 21.6, 8.6, SK2); P.seg(21.8, 5.8, 22.4, 8.2, SK2);
  finish(cv, OUT);
  return toRects(cv);
}

// 猕猴：花果山野猴，灰棕毛 + 红臀（20×24）——猴精的野性近亲，可捕捉
export function paintMonkey() {
  const W = 20, H = 24, cv = canvas(W, H), P = pens(cv);
  const OUT = '#1c140c';
  const M1 = '#8e7a5e', M2 = '#6e5c44', M0 = '#56483a', M3 = '#a89070', M4 = '#c8b094';   // 灰棕毛五阶
  const F1 = '#d8b088', F2 = '#b89068', F3 = '#eccaa6';                                    // 浅脸三阶
  const RC = '#c46a58', RCl = '#ec9a80', RCd = '#8a4a40';
  // 尾巴上扬
  drawPart(cv, [R1(0, 3, W, 13, M2), R1(0, 3, W, 7.6, M1)],
    { shape: shape(cv, [['c', 17, 12.4, 17.6, 6.5, 1.0], ['c', 17.6, 6.5, 17.2, 4.2, 1.0]]), line: 2, lineColor: OUT });
  // 后肢蹲伏（压在躯干后面）
  drawPart(cv, [R1(0, 13, W, 11, M2)], { shape: shape(cv, [['c', 6.2, 15, 4.8, 21.4, 1.5], ['c', 13.8, 15, 15.2, 21.4, 1.5], ['e', 5, 22, 2.2, 1.0], ['e', 15, 22, 2.2, 1.0]]), line: 2, lineColor: OUT });
  // 弓身躯干（椭圆：背部受光、腹部背光）
  drawPart(cv, [R1(0, 6, W, 12, M1), R1(0, 6, W, 3.4, M3), R1(0, 14.5, W, 3.4, M2)],
    { shape: shape(cv, [['e', 10, 12.2, 7.3, 5.4]]), line: 2, lineColor: OUT });
  ditherRamp(cv, [M0, M2, M1, M3, M4]);
  fur(cv, { base: [M1, M3], light: [M3, M4], dark: [M2], dir: 'down', density: 0.08, len: [3, 6], seed: 31 });
  // 红臀（猴子招牌）
  disc(cv, 80, 155, 12, RCd); disc(cv, 80, 154, 10, RC); disc(cv, 76, 151, 4, RCl); disc(cv, 80, 156, 3, RCd);
  // 前肢撑地（带趾缝）
  drawPart(cv, [R1(0, 12, W, 12, M2)], { shape: shape(cv, [['c', 5.6, 13.6, 5, 21.4, 1.4], ['c', 14.4, 13.6, 15, 21.4, 1.4], ['e', 5, 22, 2.2, 1.0], ['e', 15, 22, 2.2, 1.0]]), line: 2, lineColor: OUT });
  for (const fx of [4.3, 5.7, 14.3, 15.7]) P.seg(fx, 22.1, fx, 22.7, OUT);
  // 头（前倾）+ 双耳 + 浅脸
  drawPart(cv, [R1(0, 0, W, 7, M1), R1(0, 0, W, 1.7, M2)],
    { shape: shape(cv, [['e', 10, 3.1, 5.1, 3.5], ['e', 4.6, 2.3, 1.1, 1.5], ['e', 15.4, 2.3, 1.1, 1.5]]), line: 2, lineColor: OUT });
  P.blob(4.5, 2.3, 5, 7, F2); P.blob(15.5, 2.3, 5, 7, F2);
  fur(cv, { base: [M1, M2], light: [M3], dark: [M0], dir: 'down', density: 0.08, len: [2, 4], seed: 32 });
  drawPart(cv, [R1(0, 1.8, W, 5, F1), R1(0, 1.8, W, 1.2, F2)], { shape: shape(cv, [['e', 10, 4.3, 3.3, 2.3]]), line: 1, lineColor: '#7a5a3a' });
  ditherRamp(cv, [F2, F1, F3]);
  // 眼（琥珀色凶光）+ 眉骨 + 鼻嘴
  eye(cv, 66, 38, 7, { socket: '#3a2818', iris: '#e8a028', shade: '#b86a12', pupil: '#141210', glint: '#fff4d0' });
  eye(cv, 94, 38, 7, { socket: '#3a2818', iris: '#e8a028', shade: '#b86a12', pupil: '#141210', glint: '#fff4d0' });
  P.seg(6.9, 3.4, 9.0, 3.3, M2); P.seg(11.0, 3.3, 13.1, 3.4, M2);
  P.blob(10, 5.6, 3, 2, F2); P.put(9.7, 5.7, OUT); P.put(10.3, 5.7, OUT);
  P.poly([[8.6, 6.5], [9.4, 6.7], [10.6, 6.7], [11.4, 6.5]], OUT);
  finish(cv, OUT);
  return toRects(cv);
}

// 石猴兵：美猴王麾下猴卫，灰石甲胄持石矛（复用剑侠客写实骨架换装）
export function paintStoneMonkey() {
  return paintHero('down', 0, {
    hair: '#5e5a52', hairHi: '#7e786c', hairDark: '#3e3a34',
    skin: '#b89a72', skinDark: '#9a7e58',
    bandRed: '#8a8478', bandRedDark: '#666055',
    robe: '#8e887c', robeDark: '#6e6860', robeHi: '#aaa498',
    beltBlue: '#4a4438', beltBlueHi: '#6a6252',
    boot: '#3e3a34', bootHi: '#5e5a52',
    sheath: '#5e5a52', sheathDark: '#3e3a34',
    tassel: '#c4b080',
  });
}

// 美猴王：花果山 BOSS，金冠金甲擎棍（26×36）
export function paintMonkeyKing() {
  const W = 26, H = 36, cv = canvas(W, H), P = pens(cv);
  const OUT = '#1a1206';
  const G1 = '#e8b830', G2 = '#c49220', G3 = '#f4d868', G4 = '#fff0a0';    // 金甲四阶
  const M1 = '#a87848', M2 = '#8a5e34', M0 = '#6a4424', M3 = '#c49464';    // 毛色四阶
  const F1 = '#e0b080', F2 = '#c89060', F3 = '#f4d0a8';                    // 脸三阶
  const S1 = '#8e6a3e', S2 = '#6e5028', S3 = '#c09a62';                    // 金箍棍木身
  const PL = '#3a8ea0', PLl = '#5cb0c0', PLll = '#a8e4ec';                 // 翎子
  const hard = { round: 1, line: 2, lineColor: OUT };
  // 金箍棍（右手擎天，最底层）+ 棍身高光
  drawPart(cv, [R1(23, 2, 3, 32, S1), R1(23, 4, 1, 28, S2), R1(23, 2, 3, 2, G1), R1(23, 32, 3, 2, G1)], { round: 0.8, line: 2, lineColor: OUT });
  P.seg(25.6, 4.5, 25.6, 31.5, S3); P.seg(24.6, 3.0, 24.6, 3.0, G3); P.put(24.6, 33.0, G3);
  // 翎子金冠（双翎：胶囊 + 羽枝）
  for (const px0 of [4, 22]) {
    drawPart(cv, [R1(0, 0, W, 8, PL), R1(px0 > 10 ? 21 : 4, 0, 1, 6, PLl)], { shape: shape(cv, [['c', px0, 6.6, px0, 0.9, 1.0]]), line: 2, lineColor: OUT });
    for (let y = 1.2; y < 6.4; y += 0.7) P.seg(px0 - 0.8, y, px0 + 0.8, y - 0.25, PLll);
  }
  // 脸（椭圆：颊毛 + 浅脸）→ 金箍 + 冠
  drawPart(cv, [R1(0, 2, W, 10, M1), R1(0, 8, W, 4, M2)], { shape: shape(cv, [['e', 13, 7, 5.6, 4.2]]), line: 2, lineColor: OUT });
  fur(cv, { base: [M1, M2], light: [M3], dark: [M0], dir: 'down', density: 0.08, len: [2, 4], seed: 36 });
  drawPart(cv, [R1(0, 3.4, W, 7.6, F1), R1(0, 3.4, W, 1.2, F2)], { shape: shape(cv, [['e', 13, 7.3, 4.4, 3.3]]), line: 1, lineColor: '#8a5a30' });
  ditherRamp(cv, [F2, F1, F3]);
  drawPart(cv, [R1(8, 0, 10, 2, G2), R1(9, 1, 8, 2, G1), R1(11, 2, 4, 1, G3)], hard);
  drawPart(cv, [R1(7, 3, 12, 1, G1), R1(7, 4, 12, 1, G2)], { round: 0, line: 1, lineColor: OUT });
  P.seg(7.4, 3.5, 18.6, 3.5, G3); P.seg(8.6, 1.6, 17.4, 1.6, G3);
  P.blob(13, 1.3, 5, 4, '#8a1a14'); P.blob(13, 1.3, 4, 3, '#d84a34'); P.put(12.5, 0.9, '#ffa890'); P.put(13.6, 1.6, '#8a1a14');
  // 凤眼（金瞳 + 上挑眼尾）+ 剑眉 + 鼻 + 抿嘴
  eye(cv, 68, 55, 5, { socket: '#30201a', iris: '#e8c33a', shade: '#b8801a', pupil: '#30201a', glint: '#fff8d8' });
  eye(cv, 124, 55, 5, { socket: '#30201a', iris: '#e8c33a', shade: '#b8801a', pupil: '#30201a', glint: '#fff8d8' });
  P.seg(62 / U, 53 / U, 64 / U, 51 / U, '#30201a'); P.seg(130 / U, 51 / U, 132 / U, 53 / U, '#30201a');
  for (const dy of [0, 0.25]) { P.seg(8.0, 5.4 + dy, 9.6, 5.0 + dy, M2); P.seg(14.4, 5.0 + dy, 16.0, 5.4 + dy, M2); }
  P.put(13, 8.6, F2); P.put(12.7, 8.9, F2); P.put(13.3, 8.9, F2);
  P.seg(10.6, 9.7, 15.4, 9.7, '#7a4a28'); P.seg(11.2, 10.3, 14.8, 10.3, F2);
  // 披肩金甲 + 胸甲
  drawPart(cv, [R1(4, 11, 18, 4, G2), R1(4, 11, 18, 1, G3), R1(6, 15, 14, 10, G1), R1(6, 15, 14, 2, G3), R1(6, 23, 14, 2, G2)], hard);
  ditherRamp(cv, [G2, G1, G3]);
  // 甲片錾刻：胸甲横列钉 / 云纹细线 / 裙缘亮线
  for (let x = 7; x <= 19; x += 2) P.put(x, 16.5, G4);
  P.poly([[6.8, 22.2], [9, 21.4], [12, 22.2], [15, 21.4], [19.2, 22.2]], G4);
  P.seg(7.4, 18.4, 9.4, 18.4, G2); P.seg(16.6, 18.4, 18.6, 18.4, G2);
  // 兽面吞口（圆脸 + 双目 + 剑眉 + 獠牙 + 鼻梁）
  disc(cv, 104, 152, 17, OUT); disc(cv, 104, 152, 15, G2); disc(cv, 104, 150, 11, G1);
  for (const ex of [97, 111]) { disc(cv, ex, 149, 4, OUT); disc(cv, ex, 149, 2, G4); P.seg(ex / U - 1.0, 145 / U, ex / U + 1.0, 144 / U, OUT); }
  P.fill([[12.4, 19.2], [13.6, 19.2], [13, 20.0]], OUT);
  for (const fx of [11.9, 14.1]) for (let j = 0; j < 5; j++) P.put(fx, 19.6 + j / U, j < 4 ? G4 : OUT);
  // 肩吞
  drawPart(cv, [R1(3, 12, 4, 5, G2), R1(19, 12, 4, 5, G2), R1(3, 12, 2, 2, G3), R1(21, 12, 2, 2, G3)], hard);
  for (const sx of [3.6, 5.4, 19.6, 21.4]) P.put(sx, 14.8, G1);
  // 臂（胶囊，带毛丝）+ 手（椭圆，带指缝）
  drawPart(cv, [R1(0, 16, W, 10, M1), R1(0, 16, W, 3.2, M3)], { shape: shape(cv, [['c', 4, 17.6, 4, 24.6, 2.0], ['c', 22, 17.6, 23, 24.6, 2.0]]), line: 2, lineColor: OUT });
  fur(cv, { base: [M1, M3], light: [M3], dark: [M2], dir: 'down', density: 0.08, len: [3, 5], seed: 37 });
  // 右手握住金箍棍（手心压在棍身上，指缝横向扣棍）
  drawPart(cv, [R1(0, 23, W, 5, F1)], { shape: shape(cv, [['e', 4, 25.6, 2.2, 1.6], ['e', 23.4, 25.6, 2.4, 1.8]]), line: 2, lineColor: OUT });
  for (const fx of [-0.9, -0.1, 0.7]) P.seg(4 + fx, 25.2, 4 + fx, 26.6, F2);
  for (const fy of [24.9, 25.6, 26.3]) P.seg(21.6, fy, 25.2, fy, F2);
  // 战裙 + 腿 + 步云靴
  drawPart(cv, [R1(6, 25, 14, 5, G2), R1(7, 26, 3, 4, G1), R1(11, 26, 4, 3, G3), R1(16, 26, 3, 4, G1)], { round: 0.8, line: 2, lineColor: OUT });
  for (const x of [10.2, 15.4]) P.seg(x, 25.6, x, 29.6, G2);
  P.seg(6.6, 25.6, 19.4, 25.6, G4);
  drawPart(cv, [R1(0, 29, W, 7, M2)], { shape: shape(cv, [['c', 9, 30, 9, 34.6, 2.0], ['c', 17, 30, 17, 34.6, 2.0]]), line: 2, lineColor: OUT });
  fur(cv, { base: M2, light: [M1], dark: [M0], dir: 'down', density: 0.08, len: [2, 4], seed: 38 });
  drawPart(cv, [R1(0, 33, W, 3, OUT)], { shape: shape(cv, [['e', 8.6, 35, 2.8, 1.2], ['e', 17.4, 35, 2.8, 1.2]]), line: 2, lineColor: OUT });
  P.seg(6.6, 34.4, 10.6, 34.4, G1); P.seg(15.4, 34.4, 19.4, 34.4, G1);
  finish(cv, OUT);
  return toRects(cv);
}

// 神龙（存档 id 沿用 jiaolong，兼容旧档）：神兽守护（不出现在野外，特殊赠送）
// 72×52 横向构图 —— 唐宋风蓝金神龙：大龙首（金角金瞳獠牙白须）+ 长蛇身（靛青鳞甲/金腹甲/金背鳍）
// + 四肢鹰爪 + 金尾鳍 + 祥云托底。栅格化画法（圆盘/椭圆/胶囊/多边形/贝塞尔 + 距离场圆管），
// 出口横条矩形 + addOutline 1px 外轮廓；战斗内单帧 idle，浮动由渲染层 bob 实现。
export function paintShenLong() { return paintShenLongScaled(1); }        // 72×52 基准稿
export function paintShenLong4x() { return paintShenLongScaled(2); }      // 144×104（v0.33 4× 网格）
export function paintShenLong8x() { return paintShenLongScaled(4); }      // 288×208（v0.34 8× 网格）

// 按 K 倍栅格重绘神龙（K=1 基准 72×52 / K=2 → 144×104 / K=4 → 288×208）：
// 图元坐标一律乘 K 后落到 K 倍栅格（真重绘，不是重采样），外轮廓按 K 遍 addOutline 保持墨线分量。
function paintShenLongScaled(K = 1) {
  const W0 = 72, H0 = 52;
  const W = W0 * K, H = H0 * K;
  const OUT = '#0e1a26';
  // 靛青鳞五阶（蓝金神龙主体）
  const B_HI = '#9ed8ea', B_L = '#5ca6c6', B_M = '#3a7ea6', B_D = '#255e82', B_DD = '#163e5c';
  // 金（腹甲 / 背鳍 / 尾鳍 / 角 / 爪尖）
  const G_HI = '#ffe9a0', G_L = '#f7cc56', G_M = '#e2a42a', G_D = '#b4761a', G_DD = '#7e5012';
  // 腹甲 / 角骨 / 须 / 牙
  const BELY_L = '#f2d89a', BELY_D = '#c8a452';
  const HN_HI = '#fdf2cc', HN_M = '#e6c684', HN_D = '#b08c48';
  const WH = '#f8f4e6', TOOTH = '#fdf8ea';
  const MOUTH = '#4e100c', TONGUE = '#d4483a';
  // 祥云（银白）
  const CD_HI = '#f4fbfc', CD_L = '#cfe4ea', CD_M = '#9fc2cf', CD_D = '#6a94a8';

  /* ---------- 栅格与绘制原语（K 倍网格：*S 版直接画到 K 倍像素，包装版接收基准坐标） ---------- */
  const g = new Array(W * H).fill(null);
  const putS = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = c; };
  const put = (x, y, c) => putS(Math.round(x * K), Math.round(y * K), c);
  const discS = (cx, cy, r, c) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) putS(x, y, c);
      }
  };
  const disc = (cx, cy, r, c) => discS(cx * K, cy * K, r * K, c);
  const ellS = (cx, cy, rx, ry, c) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) putS(x, y, c);
      }
  };
  const ell = (cx, cy, rx, ry, c) => ellS(cx * K, cy * K, rx * K, ry * K, c);
  const capS = (x0, y0, x1, y1, r0, r1, c) => {
    const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1, rmax = Math.max(r0, r1);
    for (let y = Math.floor(Math.min(y0, y1) - rmax); y <= Math.ceil(Math.max(y0, y1) + rmax); y++)
      for (let x = Math.floor(Math.min(x0, x1) - rmax); x <= Math.ceil(Math.max(x0, x1) + rmax); x++) {
        const px = x + 0.5, py = y + 0.5;
        const t = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / L2));
        const r = r0 + (r1 - r0) * t;
        const dx = px - (x0 + vx * t), dy = py - (y0 + vy * t);
        if (dx * dx + dy * dy <= r * r) putS(x, y, c);
      }
  };
  const cap = (x0, y0, x1, y1, r0, r1, c) => capS(x0 * K, y0 * K, x1 * K, y1 * K, r0 * K, r1 * K, c);
  const poly = (pts, c) => {
    const Q = pts.map(p => [p[0] * K, p[1] * K]);
    const ys = Q.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const yy = y + 0.5, xs = [];
      for (let i = 0; i < Q.length; i++) {
        const a = Q[i], b = Q[(i + 1) % Q.length];
        if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (b[0] - a[0]) * (yy - a[1]) / (b[1] - a[1]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) putS(x, y, c);
    }
  };
  const bez = (p0, p1, p2, c, r0 = 0, r1 = 0) => {   // 二次贝塞尔细笔（须 / 云纹）
    const N = 56 * Math.max(1, K);
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
      const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
      const r = r0 + (r1 - r0) * t;
      if (r > 0.55) disc(x, y, r, c); else put(x, y, c);
    }
  };
  const smooth = (pts, K = 10) => {                  // Catmull-Rom 加密
    if (pts.length < 3) return pts;
    const P = [pts[0], ...pts, pts[pts.length - 1]], out = [];
    for (let i = 1; i < P.length - 2; i++) {
      const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
      for (let k = 0; k < K; k++) {
        const t = k / K, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  };
  const taper = (pts, r0, r1, c, dx = 0, dy = 0) => { // 沿曲线锥形笔（鬃 / 鳍 / 爪趾）
    const Q = smooth(pts), segs = []; let L = 0;
    for (let i = 0; i + 1 < Q.length; i++) { const d = Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]); segs.push(d); L += d; }
    let acc = 0;
    for (let i = 0; i + 1 < Q.length; i++) {
      const a = Q[i], b = Q[i + 1];
      const ra = r0 + (r1 - r0) * (acc / L), rb = r0 + (r1 - r0) * ((acc + segs[i]) / L);
      cap(a[0] + dx, a[1] + dy, b[0] + dx, b[1] + dy, ra, rb, c);
      acc += segs[i];
    }
  };

  /* ---------- 1. 祥云（底层：脚下窄带 + 右下一小团） ---------- */
  const puff = (cx, cy, rx, ry) => {
    ell(cx, cy, rx, ry, CD_L);
    ell(cx + rx * 0.06, cy + ry * 0.38, rx * 0.94, ry * 0.64, CD_M);
    ell(cx + rx * 0.08, cy + ry * 0.68, rx * 0.78, ry * 0.36, CD_D);
    ell(cx - rx * 0.24, cy - ry * 0.30, rx * 0.56, ry * 0.44, CD_HI);
  };
  puff(16, 47.5, 9.0, 3.0);
  puff(30, 48.8, 10.0, 3.2);
  puff(45, 47.8, 9.0, 3.0);
  puff(58, 49.2, 6.6, 2.6);
  bez([10.5, 47.6], [13.0, 45.6], [16.5, 47.4], CD_D);
  bez([24.5, 49.4], [27.0, 47.4], [30.5, 49.2], CD_D);
  bez([39.0, 49.0], [41.5, 47.0], [45.0, 48.8], CD_D);

  /* ---------- 2. 金尾鳍（尾梢三片扇形，向左上展开） ---------- */
  taper([[7.5, 12.5], [4.5, 10.0], [3.2, 6.8]], 2.0, 0.4, G_M);
  taper([[7.5, 12.5], [4.5, 10.0], [3.2, 6.8]], 1.0, 0.22, G_L, -0.5, -0.4);
  taper([[8.0, 14.5], [4.0, 14.0], [2.2, 12.0]], 1.7, 0.35, G_D);
  taper([[8.0, 14.5], [4.0, 14.0], [2.2, 12.0]], 0.85, 0.18, G_M, -0.4, -0.3);
  taper([[8.5, 11.5], [6.5, 8.0], [6.0, 5.0]], 1.5, 0.3, G_D);
  taper([[8.5, 11.5], [6.5, 8.0], [6.0, 5.0]], 0.75, 0.18, G_HI, -0.4, -0.3);

  /* ---------- 3. 金背鳍（沿盘身外缘，向后掠，小三角一排） ---------- */
  const ctrl = [
    { x: 6.0,  y: 13.0, r: 1.5 },
    { x: 11.0, y: 17.0, r: 2.4 },
    { x: 18.0, y: 24.0, r: 3.4 },
    { x: 27.0, y: 31.0, r: 4.6 },
    { x: 35.0, y: 30.0, r: 4.9 },
    { x: 43.0, y: 23.0, r: 4.7 },
    { x: 49.0, y: 16.0, r: 4.1 },
  ];
  const S = [];
  {
    const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
    let sAcc = 0, prev = null;
    for (let i = 1; i < P.length - 2; i++) {
      const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
      const K = 18;
      for (let k = 0; k < K; k++) {
        const t = k / K, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        const x = f(p0.x, p1.x, p2.x, p3.x), y = f(p0.y, p1.y, p2.y, p3.y), r = f(p0.r, p1.r, p2.r, p3.r);
        if (prev) sAcc += Math.hypot(x - prev.x, y - prev.y);
        S.push({ x, y, r, s: sAcc });
        prev = { x, y };
      }
    }
    const last = ctrl[ctrl.length - 1];
    sAcc += Math.hypot(last.x - prev.x, last.y - prev.y);
    S.push({ x: last.x, y: last.y, r: last.r, s: sAcc });
    for (let i = 0; i < S.length; i++) {
      const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      S[i].tx = dx / L; S[i].ty = dy / L;
      S[i].nx = -S[i].ty; S[i].ny = S[i].tx;
    }
  }
  const sMax = S[S.length - 1].s;
  const atS = (s) => S[Math.max(0, Math.min(S.length - 1, Math.round(s / sMax * (S.length - 1))))];
  for (let s = 7; s <= sMax - 5; s += 5.0) {
    const q = atS(s);
    const bx = q.x - q.nx * (q.r - 0.7), by = q.y - q.ny * (q.r - 0.7);
    const len = 4.4 + Math.sin(s * 1.2) * 0.4;
    const tipx = bx - q.nx * len - q.tx * len * 0.9, tipy = by - q.ny * len - q.ty * len * 0.9;
    const aT = 1.6;
    poly([
      [bx + q.tx * aT, by + q.ty * aT],
      [bx - q.nx * len * 0.45 - q.tx * len * 0.22, by - q.ny * len * 0.45 - q.ty * len * 0.22],
      [tipx, tipy],
      [bx - q.tx * aT, by - q.ty * aT],
    ], G_M);
    poly([
      [bx + q.tx * aT * 0.5 - q.nx * 0.7, by + q.ty * aT * 0.5 - q.ny * 0.7],
      [bx - q.nx * len * 0.42 - q.tx * len * 0.26, by - q.ny * len * 0.42 - q.ty * len * 0.26],
      [bx - q.tx * aT * 0.4 - q.nx * 0.7, by - q.ty * aT * 0.4 - q.ny * 0.7],
    ], G_L);
  }

  /* ---------- 4. 蛇身（距离场圆管：靛青鳞 + 金腹甲） ---------- */
  const bellyFrom = sMax * 0.22;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = (x + 0.5) / K, py = (y + 0.5) / K;
    let best = Infinity, bi = -1;
    for (let i = 0; i < S.length; i++) {
      const q = S[i], d = Math.hypot(px - q.x, py - q.y) - q.r;
      if (d < best) { best = d; bi = i; }
    }
    if (best > 0.3 || bi < 0) continue;
    const q = S[bi];
    const u = ((px - q.x) * q.nx + (py - q.y) * q.ny) / q.r;   // +法线侧 / -反法线侧
    let c;
    if (q.s < sMax - 7) {
      const v = (0.55 - u) / 1.55;
      if (v > 0.88) c = B_HI;
      else if (v > 0.62) c = B_L;
      else if (v > 0.36) c = B_M;
      else if (v > 0.12) c = B_D;
      else c = B_DD;
      // 背脊金鳞脊线（外缘周期亮斑）
      if (u < -0.86 && ((q.s * 0.9) % 3.6) < 1.15) c = G_M;
      // 鳞纹（侧腹暗鳞点阵）
      const band = ((q.s * 1.05 + u * 2.4) % 4.0);
      if (band < 0.6 && u > -0.72 && u < -0.02) c = (v > 0.5) ? B_D : B_L;
    } else {
      // 尾梢过渡金
      c = u > 0.2 ? G_D : (u > -0.4 ? G_M : G_L);
    }
    // 腹甲（内法线侧板片）
    if (q.s > sMax * 0.24 && u > 0.52 && q.s < sMax * 0.66) {
      c = ((q.s % 3.0) < 0.75) ? BELY_D : BELY_L;
      if (u > 0.90) c = BELY_D;
    }
    putS(x, y, c);
  }

  /* ---------- 5. 四肢（短壮肢 + 三趾鹰爪，金尖） ---------- */
  const leg = (sh, el, wr, paw) => {
    cap(sh[0], sh[1] + 0.8, el[0], el[1] + 0.8, 2.9, 2.5, B_D);
    cap(el[0], el[1] + 0.7, wr[0], wr[1] + 0.7, 2.4, 2.0, B_D);
    cap(sh[0] - 0.3, sh[1] - 0.4, el[0] - 0.3, el[1] - 0.4, 2.5, 2.1, B_M);
    cap(el[0] - 0.3, el[1] - 0.4, wr[0] - 0.3, wr[1] - 0.4, 2.0, 1.6, B_M);
    cap(sh[0] - 0.8, sh[1] - 1.0, el[0] - 0.8, el[1] - 1.0, 1.4, 1.2, B_L);
    disc(paw[0], paw[1], 2.5, B_D);
    disc(paw[0] - 0.35, paw[1] - 0.45, 2.1, B_M);
    disc(paw[0] - 0.7, paw[1] - 0.85, 1.3, B_L);
  };
  const talon = (pts) => {   // 三趾弯钩（靛甲金尖）
    taper(pts, 1.1, 0.34, B_D);
    taper(pts, 0.62, 0.2, G_L, -0.25, -0.25);
    const tip = pts[pts.length - 1];
    disc(tip[0] - 0.2, tip[1] - 0.2, 0.55, G_HI);
  };
  // 前肢（波谷腹缘，向前下探）
  leg([32.0, 33.5], [36.5, 37.5], [39.5, 40.8], [40.3, 42.3]);
  talon([[42.0, 43.0], [44.5, 43.6], [46.5, 44.6]]);
  talon([[41.4, 43.6], [43.4, 45.2], [44.6, 46.8]]);
  talon([[39.0, 44.2], [40.0, 46.0], [40.8, 47.6]]);
  // 后肢（前段腹缘，向后蹬云）
  leg([16.5, 26.0], [19.5, 31.5], [22.0, 35.5], [22.6, 37.0]);
  talon([[24.4, 37.7], [26.6, 38.1], [28.4, 39.1]]);
  talon([[23.8, 38.5], [25.4, 40.1], [26.6, 41.7]]);
  talon([[21.2, 38.9], [22.0, 40.9], [22.6, 42.7]]);

  /* ---------- 6. 龙首（大占比：颅 / 吻 / 颌 / 眼 / 角 / 须 / 鬃） ---------- */
  // 脑后鬃毛（靛青系，向左后飘，不盖脸）
  taper([[48.5, 12.0], [44.5, 11.0], [40.5, 11.5]], 2.0, 0.5, B_D);
  taper([[48.0, 16.0], [44.0, 16.6], [40.0, 18.6]], 2.2, 0.5, B_M);
  taper([[48.5, 20.0], [45.0, 22.0], [42.0, 24.5]], 1.8, 0.45, B_D);
  taper([[48.0, 12.3], [44.8, 11.6], [41.8, 11.9]], 0.9, 0.25, B_L, -0.4, -0.4);
  taper([[47.6, 16.2], [44.4, 16.9], [41.6, 18.6]], 1.0, 0.25, B_L, -0.4, -0.4);
  // 颅
  ell(55.5, 14.5, 8.0, 6.2, B_M);
  ell(54.5, 12.0, 6.0, 3.0, B_L);
  ell(58.0, 11.8, 2.8, 1.5, B_HI);
  ell(50.8, 17.8, 3.0, 2.8, B_D);          // 后脑衔接阴影
  // 吻部（前伸微扬）
  cap(60.0, 15.5, 66.5, 17.0, 3.2, 2.4, B_M);
  cap(60.3, 14.3, 66.0, 15.3, 1.7, 1.2, B_L);
  cap(62.0, 13.6, 65.0, 14.2, 0.85, 0.6, B_HI);
  // 鼻端 + 鼻孔
  disc(68.0, 16.2, 2.0, B_L);
  disc(67.6, 15.3, 1.0, B_HI);
  put(69, 15, B_DD); put(68.4, 15.6, B_DD); put(68.6, 16.6, B_DD);
  // 上颌缘线
  cap(60.0, 18.2, 66.0, 18.4, 1.1, 0.85, B_D);
  // 口腔 / 舌
  poly([[59.5, 18.4], [66.5, 18.0], [65.5, 20.4], [60.0, 20.8]], MOUTH);
  cap(60.5, 20.2, 63.8, 19.7, 0.85, 0.5, TONGUE);
  // 下颌
  cap(59.0, 22.0, 66.0, 21.2, 1.8, 1.3, B_D);
  cap(59.4, 21.2, 65.0, 20.6, 0.9, 0.6, B_M);
  // 獠牙（上 ×2，短而锐）
  cap(63.6, 18.2, 63.5, 19.9, 0.8, 0.38, TOOTH);
  cap(65.9, 18.0, 65.8, 19.5, 0.7, 0.33, TOOTH);
  // 眼（大而清晰：黑眶 + 金白眼底 + 金瞳 + 竖瞳 + 双高光）
  ell(56.0, 12.4, 3.4, 2.6, '#101820');
  ell(56.1, 12.4, 2.6, 1.9, '#ffdf7e');
  disc(56.8, 12.5, 1.4, '#e8a02a');
  put(56.4, 11, '#14100a'); put(56.4, 12, '#14100a'); put(56.4, 13, '#14100a');
  put(56.9, 11, '#14100a'); put(56.9, 12, '#14100a'); put(56.9, 13, '#14100a');
  put(55.2, 11.4, '#ffffff'); put(58.0, 13.2, '#ffd890');
  // 眉骨（压目）+ 金焰眉
  cap(52.5, 9.0, 58.5, 10.2, 1.25, 0.95, B_DD);
  cap(53.0, 8.6, 58.0, 9.6, 0.65, 0.5, B_D);
  taper([[53.0, 8.6], [56.5, 9.2], [59.5, 9.9]], 1.0, 0.35, G_M);
  // 耳鳍（金）
  poly([[49.5, 13.5], [45.8, 12.0], [47.5, 16.5], [50.0, 16.0]], G_D);
  poly([[49.0, 13.7], [47.0, 12.9], [48.2, 15.3]], G_L);
  // 鹿角 ×2（金骨，V 字展开：近角向左后上，远角向右前上）
  cap(54.0, 8.5, 50.0, 4.5, 1.5, 1.2, HN_M);
  cap(50.0, 4.5, 46.0, 2.8, 1.2, 0.9, HN_M);
  cap(46.0, 2.8, 42.5, 3.2, 0.9, 0.5, HN_HI);
  cap(53.5, 7.8, 50.2, 4.2, 0.7, 0.5, HN_HI);
  cap(48.5, 3.9, 48.0, 1.4, 0.9, 0.45, HN_M);
  cap(48.0, 1.4, 47.4, 0.8, 0.45, 0.3, HN_HI);
  cap(57.0, 8.0, 60.0, 3.8, 1.2, 0.9, HN_D);
  cap(60.0, 3.8, 62.0, 1.8, 0.9, 0.5, HN_M);
  cap(59.4, 3.4, 58.0, 1.2, 0.7, 0.35, HN_D);
  // 龙须 ×2（白，细长后飘，末端小卷）
  bez([67.0, 14.6], [69.8, 15.4], [69.4, 17.8], WH, 0.6, 0.35);
  bez([69.4, 17.8], [69.2, 18.8], [68.4, 19.0], WH, 0.32, 0);
  bez([66.0, 19.6], [68.2, 21.6], [67.0, 23.8], WH, 0.55, 0.3);
  bez([67.0, 23.8], [66.4, 24.6], [65.6, 24.4], WH, 0.28, 0);
  // 下颌须簇（靛青）
  taper([[57.0, 24.0], [56.4, 26.8], [54.6, 29.2]], 1.5, 0.4, B_D);
  taper([[59.0, 24.4], [59.2, 26.6], [58.0, 28.6]], 1.1, 0.3, B_DD);

  /* ---------- 7. 栅格 → 横条矩形，外加 1px 轮廓 ---------- */
  const rects = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const c = g[y * W + x];
      if (!c) { x++; continue; }
      let x2 = x + 1;
      while (x2 < W && g[y * W + x2] === c) x2++;
      rects.push(R(x, y, x2 - x, 1, c));
      x = x2;
    }
  }
  rects.push(R(10 * K, 50 * K, 52 * K, 2 * K, 'rgba(0,0,0,0.28)'));
  let out = addOutline(rects, W, H, OUT);
  for (let i = 1; i < K; i++) out = addOutline(out, W, H, OUT);   // K 遍轮廓：K 倍网格下保持墨线分量
  return out;
}
