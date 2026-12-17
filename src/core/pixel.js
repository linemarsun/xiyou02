// 像素绘制核心抽象：所有画师都是纯函数，输出矩形列表 rects[{x,y,w,h,c}]
// 浏览器端把 rects 批量画进离屏 canvas 形成精灵；Node 端直接断言 rects 的数量/范围。
// 这样美术与逻辑都是可回归测试的纯数据。

import { PAL } from './constants.js';

// 生成一个矩形（w/h<=0 返回 null 以便链式书写）
export function R(x, y, w, h, c) {
  if (w <= 0 || h <= 0) return null;
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), c };
}

// 拼合（过滤 null）
export function merge(...groups) {
  const out = [];
  for (const g of groups) {
    if (!g) continue;
    for (const r of g) if (r) out.push(r);
  }
  return out;
}

// 平移
export function offset(rects, dx, dy) {
  return rects.map(r => ({ ...r, x: r.x + dx, y: r.y + dy }));
}

// 水平镜像（以精灵宽度 W 为轴）
export function mirrorX(rects, W) {
  return rects.map(r => ({ ...r, x: W - r.x - r.w }));
}

// 伪随机（种子稳定，供砖纹/草纹等抖动用）
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 颜色明暗微调（f<1 变暗，f>1 变亮）；只处理 #rrggbb，其余原样返回
export function tintHex(hex, f) {
  if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  const ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}

// 自动外轮廓：把实体 rects 光栅化后，在紧邻实体的空像素处补 1px 深色描边（横向合并成条，置于最底层）。
// 让角色在石板/草地等复杂底色上依然轮廓清晰，也是像素小人的经典画法。
export function addOutline(rects, W, H, color = '#1a1410') {
  const grid = new Uint8Array(W * H);
  for (const r of rects) {
    if (!r || typeof r.c === 'string' && r.c.startsWith('rgba')) continue;
    const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y);
    const x1 = Math.min(W, r.x + r.w), y1 = Math.min(H, r.y + r.h);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) grid[y * W + x] = 1;
  }
  const line = [];
  for (let y = 0; y < H; y++) {
    let run = -1;
    for (let x = 0; x <= W; x++) {
      let edge = false;
      if (x < W && !grid[y * W + x]) {
        if ((x > 0 && grid[y * W + x - 1]) || (x < W - 1 && grid[y * W + x + 1])
          || (y > 0 && grid[(y - 1) * W + x]) || (y < H - 1 && grid[(y + 1) * W + x])) edge = true;
      }
      if (edge) { if (run < 0) run = x; }
      else if (run >= 0) { line.push({ x: run, y, w: x - run, h: 1, c: color }); run = -1; }
    }
  }
  return [...line, ...rects];
}

// 横向铺一条瓦行（屋顶）：底色 + 每隔 n 的深色瓦沟 + 顶部高光
export function roofRows(x, y, w, rows, pal) {
  const out = [];
  for (let i = 0; i < rows; i++) {
    const yy = y + i * 3;
    out.push(R(x, yy, w, 3, i % 2 === 0 ? pal.roofTile : pal.roofTileDark));
    out.push(R(x, yy, w, 1, pal.roofTileHi));
    for (let gx = 2; gx < w; gx += 4) out.push(R(x + gx, yy + 1, 1, 2, pal.roofRidge));
  }
  return out;
}

// 抖动噪点：在区域内撒 n 个 1px 噪点色
export function noise(rects, x, y, w, h, colors, n, seed) {
  const rnd = seeded(seed);
  for (let i = 0; i < n; i++) {
    const px = x + Math.floor(rnd() * w);
    const py = y + Math.floor(rnd() * h);
    rects.push(R(px, py, 1, 1, colors[Math.floor(rnd() * colors.length)]));
  }
}

/* ================= 地面 tile 画师（16×16） ================= */

export function paintGrassTile(seed) {
  const out = [R(0, 0, 16, 16, PAL.grass)];
  const rnd = seeded(seed);
  // 大块深浅色斑（草地斑驳感）
  const blotches = 2 + Math.floor(rnd() * 2);
  for (let i = 0; i < blotches; i++) {
    const bx = Math.max(0, Math.floor(rnd() * 12) - 2), by = Math.max(0, Math.floor(rnd() * 12) - 2);
    const bw = Math.min(5 + Math.floor(rnd() * 6), 16 - bx), bh = Math.min(4 + Math.floor(rnd() * 5), 16 - by);
    out.push(R(bx, by, bw, bh, PAL.grassDark));
    if (rnd() > 0.5) out.push(R(bx + 1, by + 1, Math.max(1, bw - 3), Math.max(1, bh - 3), PAL.grassHi));
  }
  noise(out, 0, 0, 16, 16, [PAL.grassDark, PAL.grassHi, PAL.grassDark], 20, seed + 13);
  // 草叶簇（三笔小草）
  for (let i = 0; i < 3; i++) {
    const px = 1 + Math.floor(rnd() * 13), py = 1 + Math.floor(rnd() * 11);
    out.push(R(px, py, 1, 2, '#3e6e2a'), R(px + 1, py + 1, 1, 1, '#7aa855'), R(px - 1, py + 1, 1, 1, '#4e7e34'));
  }
  // 稀有元素三档：蘑菇 / 小花 / 碎石
  const rare = rnd();
  if (rare > 0.91) {
    // 蘑菇（伞盖 + 柄）
    const fx = 2 + Math.floor(rnd() * 11), fy = 3 + Math.floor(rnd() * 10);
    out.push(R(fx, fy, 2, 1, '#c46a48'), R(fx, fy + 1, 1, 1, '#e8e0d0'));
  } else if (rare > 0.8) {
    const fx = 2 + Math.floor(rnd() * 11), fy = 3 + Math.floor(rnd() * 10);
    out.push(R(fx, fy, 1, 1, rnd() > 0.5 ? '#e8e0d0' : '#d8b04a'));
  } else if (rare > 0.73) {
    // 碎石（受光面）
    const fx = 2 + Math.floor(rnd() * 11), fy = 3 + Math.floor(rnd() * 10);
    out.push(R(fx, fy, 2, 1, '#9a948a'), R(fx, fy + 1, 1, 1, '#6e685c'));
  }
  return out;
}

export function paintStoneTile(seed, edges) {
  const rnd = seeded(seed + 3);
  const out = [R(0, 0, 16, 16, PAL.stoneRoad)];
  // 两行石板：每行随机板宽（5-8px）+ 错缝，打破均质网格
  for (const [ry, off] of [[0, 0], [8, 3 + Math.floor(rnd() * 3)]]) {
    let sx = -off;
    while (sx < 16) {
      const w2 = Math.min(5 + Math.floor(rnd() * 4), 16 - Math.max(0, sx));
      const x0 = Math.max(0, sx);
      if (w2 <= 0) break;
      const shade = rnd();
      if (shade > 0.74) out.push(R(x0, ry, w2, 8, PAL.stoneRoadHi));
      else if (shade < 0.2) out.push(R(x0, ry, w2, 8, PAL.stoneRoadDark));
      if (rnd() > 0.82) out.push(R(x0 + 1 + Math.floor(rnd() * Math.max(1, w2 - 2)), ry + 2, 1, 4, PAL.stoneRoadEdge));
      if (rnd() > 0.7) out.push(R(x0, ry + 1 + Math.floor(rnd() * 6), 1, 1, '#7e7260'));
      sx += w2 + 1;
    }
    out.push(R(0, ry + 7, 16, 1, PAL.stoneRoadEdge));
  }
  noise(out, 0, 0, 16, 16, [PAL.stoneRoadDark, PAL.stoneRoadHi], 12, seed + 9);
  // 草缘侵扰（相邻草地时）
  if (edges) {
    const fringe = (bx, by, bw, bh) => { out.push(R(bx, by, bw, bh, '#5e7a3e')); for (let i = 0; i < bw; i += 2) out.push(R(bx + i, by + (bh > 1 ? 1 : 0), 1, 1, '#4e6832')); };
    if (edges.n) fringe(0, 0, 16, 2);
    if (edges.s) fringe(0, 14, 16, 2);
    if (edges.w) { out.push(R(0, 0, 2, 16, '#567238')); for (let i = 0; i < 6; i++) out.push(R(2, Math.floor(rnd() * 15), 1, 2, '#4e6832')); }
    if (edges.e) { out.push(R(14, 0, 2, 16, '#567238')); for (let i = 0; i < 6; i++) out.push(R(13, Math.floor(rnd() * 15), 1, 2, '#4e6832')); }
  }
  return out;
}
export function paintWallTile(seed, variant) {
  const out = [
    R(0, 0, 16, 16, PAL.wallBrick),
  ];
  // 砖缝：错缝砌法
  for (let ry = 0; ry < 16; ry += 4) {
    out.push(R(0, ry, 16, 1, PAL.wallBrickDark));
    const shift = (ry / 4) % 2 === 0 ? 0 : 4;
    for (let bx = shift; bx < 16; bx += 8) out.push(R(bx, ry, 1, 4, PAL.wallBrickDark));
  }
  noise(out, 0, 0, 16, 16, [PAL.wallBrickDark, PAL.wallBrickHi], 14, seed);
  if (variant === 'crown' || variant === 'crownA' || variant === 'crownB') {
    // 顶部垛口：一齿一格，crownA 齿在前半、crownB 齿在后半，相邻 tile 交错成连续齿形
    const toothStart = variant === 'crownB' ? 8 : 0;
    out.push(R(toothStart, 0, 8, 4, PAL.battlement));   // 亮齿
    out.push(R(toothStart, 3, 8, 1, PAL.wallBrickDark));
    out.push(R(0, 0, 16, 1, PAL.wallBrickHi));          // 顶沿高光
    out.push(R(0, 4, 16, 2, PAL.wallBase));             // 齿槽阴影
    out.push(R(0, 6, 16, 10, PAL.wallBrick));           // 主体砖
    out.push(R(0, 6, 16, 1, PAL.wallBrickHi));
    for (let ry = 8; ry < 16; ry += 4) {
      out.push(R(0, ry, 16, 1, PAL.wallBrickDark));
      const shift = ry % 8 === 0 ? 0 : 4;
      for (let bx = shift; bx < 16; bx += 8) out.push(R(bx, ry, 1, 4, PAL.wallBrickDark));
    }
  } else if (variant === 'base') {
    out.push(R(0, 0, 16, 1, PAL.wallBrickDark)); // 与草/路的分界
    out.push(R(0, 1, 16, 9, PAL.wallBrick));
    out.push(R(0, 1, 16, 1, PAL.wallBrickHi));
    for (let ry = 3; ry < 10; ry += 4) {
      out.push(R(0, ry, 16, 1, PAL.wallBrickDark));
      const shift = ry % 8 === 1 ? 0 : 4;
      for (let bx = shift; bx < 16; bx += 8) out.push(R(bx, ry, 1, 4, PAL.wallBrickDark));
    }
    out.push(R(0, 10, 16, 6, PAL.wallBase));
    out.push(R(0, 10, 16, 1, PAL.wallBrickHi));
  } else if (variant === 'top') {
    out.push(R(0, 0, 16, 2, PAL.battlement));
    out.push(R(0, 2, 16, 1, PAL.wallBrickDark));
  }
  return out;
}

/* ================= 装饰画师 ================= */

// 柳树 / 槐树（像素树，约 34×44，锚点底部中点）
export function paintTree(kind, seed) {
  const out = [];
  if (kind === 'pine') return paintPineTree(seed);
  const isWillow = kind === 'willow';
  const crown = isWillow ? PAL.willow : PAL.leaf;
  const crownDark = isWillow ? PAL.willowDark : PAL.leafDark;
  const crownHi = PAL.leafHi;
  const trunk = PAL.trunk, trunkDark = PAL.trunkDark;
  if (isWillow) {
    // 垂柳：五团簇树冠（顶1 + 中2 + 垂2），边缘锯齿垂丝
    out.push(R(12, 2, 12, 5, crown), R(14, 0, 8, 3, crown));
    out.push(R(6, 6, 22, 8, crown), R(3, 12, 28, 9, crown));
    out.push(R(9, 3, 8, 3, crownHi), R(18, 7, 6, 3, crownHi), R(6, 8, 5, 2, crownHi));
    out.push(R(8, 5, 3, 2, crownDark), R(20, 12, 6, 4, crownDark), R(5, 15, 5, 4, crownDark));
    // 锯齿垂缘
    for (let dx = 3; dx < 31; dx += 3) {
      const dy = 21 + ((dx * 7) % 3);
      out.push(R(dx, dy, 2, 3 + (dx % 4), crownDark));
      if (dx % 6 === 0) out.push(R(dx, dy + 3, 1, 3, crown));
    }
    noise(out, 3, 2, 28, 20, [crownDark, crownHi, crownDark], 55, seed);
  } else {
    // 国槐：团状树冠
    out.push(R(10, 3, 14, 6, crown), R(12, 1, 9, 3, crown));
    out.push(R(5, 8, 24, 9, crown), R(2, 14, 30, 10, crown));
    out.push(R(13, 4, 6, 3, crownHi), R(7, 10, 7, 3, crownHi), R(19, 15, 6, 3, crownHi));
    out.push(R(4, 17, 6, 5, crownDark), R(23, 10, 6, 5, crownDark), R(11, 20, 8, 4, crownDark));
    // 冠缘锯齿
    for (let dx = 2; dx < 32; dx += 4) {
      out.push(R(dx, 23 + (dx % 3), 3, 2, dx % 8 === 0 ? crownDark : crown));
    }
    noise(out, 2, 1, 30, 24, [crownDark, crownHi, crownDark], 60, seed);
  }
  // 树干（三阶 + 根部展开 + 皮纹）
  const ty = isWillow ? 36 : 30, th = isWillow ? 8 : 14;
  out.push(R(14, ty, 6, th, trunk));
  out.push(R(14, ty, 1, th, trunkDark), R(19, ty, 1, th, trunkDark));
  out.push(R(15, ty, 1, th, PAL.trunkHi));
  out.push(R(12, ty + th - 2, 3, 2, trunkDark), R(19, ty + th - 2, 3, 2, trunkDark)); // 根
  out.push(R(16, ty + 2, 1, 3, trunkDark)); // 皮纹
  // 落叶铺地（冠色，散在根周）
  out.push(R(10, ty + th - 1, 2, 1, crownDark), R(21, ty + th - 1, 2, 1, crownDark), R(16, ty + th - 2, 1, 1, crownHi));
  // 贴地阴影
  out.push(R(9, ty + th, 17, 1, 'rgba(0,0,0,0.28)'));
  return out;
}
export function paintLantern() {
  return [
    R(3, 10, 2, 34, PAL.poleWood),
    R(4, 10, 1, 34, PAL.poleWoodDark),
    R(0, 8, 8, 2, PAL.poleWoodDark),
    // 灯笼
    R(2, 0, 4, 2, PAL.poleWoodDark),
    R(1, 2, 6, 8, PAL.lanternRed),
    R(1, 2, 6, 2, PAL.lanternRedHi),
    R(2, 4, 4, 4, PAL.lanternRedHi),
    R(0, 4, 1, 4, PAL.lanternRed), R(7, 4, 1, 4, PAL.lanternRed),
    R(1, 10, 6, 1, PAL.lanternGold),
    R(1, 2, 6, 1, PAL.lanternGold),
    R(2, 11, 1, 4, PAL.lanternTassel), R(4, 11, 1, 3, PAL.lanternTassel), R(3, 11, 1, 2, PAL.lanternGold),
    R(3, 44, 4, 1, 'rgba(0,0,0,0.28)'),
  ];
}

// 石井（22×20，锚点底部中点）
export function paintWell() {
  return [
    // 井台（石砌 + 沿口立体）
    R(2, 14, 18, 5, PAL.wallBrick),
    R(2, 14, 18, 1, PAL.wallBrickHi),
    R(2, 18, 18, 1, PAL.wallBase),
    R(3, 15, 2, 3, '#a8a094'), R(17, 15, 2, 3, '#a8a094'),
    R(5, 15, 12, 2, '#14100c'),                       // 井口深洞
    R(6, 15, 4, 1, '#2e2822'),                        // 洞沿水光
    // 双柱 + 辘轳
    R(8, 4, 2, 11, PAL.woodBrownDark), R(14, 4, 2, 11, PAL.woodBrownDark),
    R(8, 4, 1, 11, PAL.woodBrown), R(14, 4, 1, 11, PAL.woodBrown),
    R(7, 6, 10, 2, PAL.woodBrown),                    // 辘轳轴
    R(9, 6, 1, 2, '#54401f'), R(12, 6, 1, 2, '#54401f'), // 摇柄格
    R(11, 8, 1, 4, '#8a7860'),                        // 吊绳
    R(9, 12, 4, 3, '#6a5640'), R(9, 12, 4, 1, '#8a7860'), // 吊桶
    // 井亭顶
    R(6, 2, 12, 3, PAL.roofTile), R(6, 2, 12, 1, PAL.roofTileHi),
    R(5, 4, 14, 1, PAL.roofTileDark),
    R(2, 19, 18, 1, 'rgba(0,0,0,0.28)'),
  ];
}

// 货摊（30×26，锚点底部中点）：红布棚 + 木案 + 货物
export function paintStall(seed) {
  const out = [
    // 棚顶条纹布
    R(0, 0, 30, 6, PAL.awningRed),
    R(0, 6, 30, 1, PAL.awningRedHi),
  ];
  for (let sx = 0; sx < 30; sx += 6) out.push(R(sx, 0, 3, 6, PAL.awningStripe));
  // 棚柱
  out.push(R(1, 7, 2, 16, PAL.poleWood), R(27, 7, 2, 16, PAL.poleWood));
  out.push(R(1, 7, 1, 16, PAL.poleWoodDark), R(28, 7, 1, 16, PAL.poleWoodDark));
  // 木案
  out.push(R(3, 17, 24, 2, PAL.plank));
  out.push(R(3, 17, 24, 1, '#a5824e'));
  out.push(R(5, 19, 2, 6, PAL.woodBrownDark), R(23, 19, 2, 6, PAL.woodBrownDark));
  // 货物（立体坛子 + 层叠布卷 + 钱串）
  out.push(R(6, 13, 4, 4, PAL.woodBrownDark), R(7, 12, 2, 1, PAL.woodBrown));
  out.push(R(6, 13, 1, 4, '#3e2c1a'), R(9, 13, 1, 4, '#8a6a42'));   // 坛子明暗
  out.push(R(12, 12, 5, 5, PAL.clothBlue), R(12, 12, 5, 1, '#5e88b8'), R(12, 14, 5, 1, '#2e4468'));
  out.push(R(11, 13, 1, 4, '#243a56'), R(17, 13, 1, 4, '#466a92')); // 布卷端面
  out.push(R(19, 13, 4, 4, PAL.clothGreen), R(19, 13, 4, 1, '#6a9a64'), R(22, 13, 1, 4, '#4a7a44'));
  out.push(R(24, 14, 3, 1, PAL.hiltGold), R(24, 16, 3, 1, PAL.hiltGold), R(25, 15, 1, 1, PAL.hiltGold)); // 钱串
  // 棚沿流苏
  for (let fx = 2; fx < 30; fx += 6) out.push(R(fx, 7, 1, 2, PAL.awningRedDark));
  noise(out, 0, 0, 30, 6, [PAL.awningRedDark], 10, seed);
  // 贴地阴影
  out.push(R(0, 25, 30, 1, 'rgba(0,0,0,0.28)'));
  return out;
}

// 比武台（石台 + 四柱 + 大瓦顶，64×52，锚点底部中点）
export function paintArena() {
  // 比武台 v2：须弥座台基 + 朱柱缠础 + 回字围栏 + 瓦当檐口斗拱 + 金字匾额 + 双旗杆（64×52）
  const W = 64, H = 52;
  const out = [];
  // —— 须弥座台基（两层，圭脚/地栿/枭混）——
  out.push(R(4, H - 6, W - 8, 4, PAL.wallBrickDark));           // 圭脚（最下，收分）
  out.push(R(2, H - 10, W - 4, 4, PAL.wallBrick));              // 地栿
  out.push(R(2, H - 10, W - 4, 1, PAL.wallBrickHi));
  out.push(R(3, H - 13, W - 6, 3, PAL.stoneRoad));              // 上枭（线脚）
  out.push(R(3, H - 13, W - 6, 1, PAL.stoneRoadHi));
  out.push(R(1, H - 16, W - 2, 3, PAL.wallBrick));              // 台面侧沿
  out.push(R(1, H - 16, W - 2, 1, PAL.wallBrickHi));
  // 台面（开阔石板）
  out.push(R(5, H - 30, W - 10, 14, PAL.stoneRoad));
  out.push(R(5, H - 30, W - 10, 1, PAL.stoneRoadHi));
  for (let by = H - 27; by < H - 17; by += 4) out.push(R(5, by, W - 10, 1, PAL.stoneRoadDark));
  for (let bx = 13; bx < W - 9; bx += 11) out.push(R(bx, H - 30, 1, 14, PAL.stoneRoadDark));
  // —— 回字低围栏（台面后缘 + 左右）——
  const railY = H - 34;
  out.push(R(5, railY, W - 10, 2, PAL.woodRedHi));
  for (let bx = 8; bx < W - 10; bx += 7) out.push(R(bx, railY - 4, 2, 4, PAL.woodRed));
  out.push(R(5, railY - 5, W - 10, 1, PAL.woodRedDark));
  out.push(R(5, railY - 4, 1, 4, PAL.woodRed), R(W - 7, railY - 4, 1, 4, PAL.woodRed));
  // —— 四柱（前两根粗，带柱础与金枋）——
  for (const px of [7, W - 13]) {
    out.push(R(px, 12, 6, 34, PAL.woodRed));
    out.push(R(px, 12, 2, 34, PAL.woodRedHi));
    out.push(R(px + 4, 12, 2, 34, PAL.woodRedDark));
    out.push(R(px - 1, 44, 8, 3, PAL.stoneRoadDark));          // 柱础
    out.push(R(px - 2, 10, 8, 2, PAL.hiltGold));               // 柱头金枋
    out.push(R(px - 2, 10, 8, 1, '#e8c96a'));
  }
  // —— 大屋顶 v2：瓦当檐口 + 斗拱 + 正脊鸱吻 ——
  out.push(R(-3, 4, W + 6, 3, PAL.roofRidge));
  out.push(R(-3, 4, W + 6, 1, PAL.roofTileHi));
  out.push(R(-5, 1, 4, 7, PAL.roofRidge), R(W + 1, 1, 4, 7, PAL.roofRidge));   // 鸱吻
  out.push(R(-5, 1, 1, 2, PAL.roofTileHi), R(W + 4, 1, 1, 2, PAL.roofTileHi));
  out.push(...roofRows(-5, 7, W + 10, 3, PAL));
  out.push(R(-5, 15, W + 10, 1, PAL.roofTileDark));
  out.push(R(-6, 16, W + 12, 2, PAL.roofTileDark));            // 出挑檐口
  for (let wx = -5; wx < W + 6; wx += 4) out.push(R(wx, 18, 2, 1, PAL.hiltGold)); // 瓦当金钉
  out.push(R(-2, 20, W + 4, 1, '#221a10'));                    // 檐下阴影
  out.push(R(-2, 21, W + 4, 2, PAL.timberDark));               // 檩枋
  for (let dx2 = 2; dx2 < W - 3; dx2 += 7) {                    // 斗拱示意
    out.push(R(dx2, 23, 3, 2, PAL.woodRed));
    out.push(R(dx2 + 1, 25, 1, 2, PAL.woodRedDark));
  }
  // —— 金字匾额（回纹角）——
  out.push(R(21, 26, 22, 9, PAL.signGold));
  out.push(R(21, 26, 22, 1, '#f0d878'));
  out.push(R(21, 34, 22, 1, PAL.signInk));
  for (const [cx2, cy2] of [[20, 25], [43, 25], [20, 35], [43, 35]]) {
    out.push(R(cx2, cy2, 2, 1, PAL.signInk), R(cx2, cy2, 1, 2, PAL.signInk));
  }
  // —— 双旗杆（台前两侧，杏黄令旗）——
  for (const fx2 of [13, W - 16]) {
    out.push(R(fx2, 24, 2, 26, PAL.poleWood));
    out.push(R(fx2, 24, 1, 26, PAL.poleWoodDark));
    out.push(R(fx2 - 1, 22, 4, 2, PAL.hiltGold));              // 旗杆箍
    out.push(R(fx2 + 2, 23, 9, 6, PAL.awningRed));             // 令旗
    out.push(R(fx2 + 2, 23, 9, 1, PAL.awningRedHi));
    out.push(R(fx2 + 10, 26, 2, 3, PAL.awningRedDark));        // 燕尾
  }
  // 贴地阴影
  out.push(R(2, H - 2, W - 4, 2, 'rgba(0,0,0,0.28)'));
  return out;
}
export function paintGateTower() {
  const W = 128, H = 112;
  const out = [];
  // 墩台（下半 y64-112）
  for (let y = 64; y < H; y += 4) {
    out.push(R(0, y, W, 4, PAL.wallBrick));
    out.push(R(0, y, W, 1, PAL.wallBrickDark));
    const shift = ((y - 64) / 4) % 2 === 0 ? 0 : 4;
    for (let bx = shift; bx < W; bx += 8) out.push(R(bx, y, 1, 4, PAL.wallBrickDark));
  }
  out.push(R(0, 64, W, 2, PAL.wallBrickHi));
  out.push(R(-2, 62, W + 4, 2, PAL.stoneRoad));    // 墩台顶檐口线脚
  out.push(R(-2, 62, W + 4, 1, PAL.stoneRoadHi));
  noise(out, 0, 64, W, H - 64, [PAL.wallBrickDark, PAL.wallBrickHi], 90, 88);
  // 券门（居中，宽 44，拱顶）
  const dx0 = 42, dw = 44;
  out.push(R(dx0, 76, dw, H - 76, '#241c14'));
  out.push(R(dx0 + 2, 76, dw - 4, H - 76, '#352a1e'));
  // 拱顶阶梯
  out.push(R(dx0 + 6, 72, dw - 12, 4, '#352a1e'));
  out.push(R(dx0 + 12, 68, dw - 24, 4, '#352a1e'));
  out.push(R(dx0 + 18, 64, dw - 36, 4, '#352a1e'));
  // 朱漆对开门扇（半开迎客）+ 金门钉 + 兽面门环
  out.push(R(dx0 + 4, 80, 16, H - 80, PAL.woodRed));
  out.push(R(dx0 + 4, 80, 2, H - 80, PAL.woodRedHi));
  out.push(R(dx0 + dw - 20, 84, 16, H - 84, PAL.woodRed));
  out.push(R(dx0 + dw - 6, 84, 2, H - 84, PAL.woodRedDark));
  for (let ny = 84; ny < H - 6; ny += 6) {
    for (const nx of [dx0 + 8, dx0 + 14, dx0 + dw - 16, dx0 + dw - 10]) {
      out.push(R(nx, ny, 1, 1, PAL.hiltGold));
    }
  }
  out.push(R(dx0 + 19, 88, 3, 4, PAL.hiltGold), R(dx0 + dw - 22, 92, 3, 4, PAL.hiltGold)); // 门环
  out.push(R(dx0 + 20, 89, 1, 2, '#8a6a18'), R(dx0 + dw - 21, 93, 1, 2, '#8a6a18'));
  out.push(R(dx0, 76, 2, H - 76, PAL.wallBase), R(dx0 + dw - 2, 76, 2, H - 76, PAL.wallBase));
  // 箭窗
  for (const wx of [16, 100]) {
    out.push(R(wx, 70, 8, 10, PAL.windowDark));
    out.push(R(wx + 2, 70, 4, 2, '#443c30'));
    out.push(R(wx, 70, 8, 1, PAL.wallBrickHi));
  }
  // 城楼白墙 y34-64
  out.push(R(8, 34, W - 16, 30, PAL.wallPlaster));
  noise(out, 8, 34, W - 16, 30, [PAL.wallPlasterDark], 40, 77);
  out.push(R(8, 34, W - 16, 1, PAL.wallPlasterDark));
  out.push(R(8, 34, 3, 30, PAL.woodRed), R(8, 34, 1, 30, PAL.woodRedHi));
  out.push(R(W - 11, 34, 3, 30, PAL.woodRed), R(W - 9, 34, 1, 30, PAL.woodRedDark));
  out.push(R(40, 34, 3, 30, PAL.woodRed), R(85, 34, 3, 30, PAL.woodRed));
  out.push(R(40, 34, 1, 30, PAL.woodRedHi), R(85, 34, 1, 30, PAL.woodRedHi));
  out.push(R(43, 40, 42, 6, PAL.windowDark));
  out.push(R(43, 40, 42, 1, PAL.woodBrown));
  for (let bx = 49; bx < 85; bx += 6) out.push(R(bx, 40, 1, 6, PAL.woodBrown));
  // 大屋顶
  out.push(R(-4, 8, W + 8, 3, PAL.roofRidge));
  out.push(R(-4, 8, W + 8, 1, PAL.roofTileHi));
  out.push(...roofRows(-6, 11, W + 12, 7, PAL));
  out.push(R(-6, 31, W + 12, 2, PAL.roofTileDark));
  out.push(R(-7, 33, W + 14, 2, PAL.roofRidge)); // 出檐
  for (let gx = -6; gx < W + 6; gx += 5) out.push(R(gx, 35, 2, 1, PAL.hiltGold));   // 瓦当金钉
  for (let gx = 4; gx < W - 6; gx += 12) {                                           // 斗拱示意
    out.push(R(gx, 37, 4, 2, PAL.woodRed));
    out.push(R(gx + 1, 39, 2, 2, PAL.woodRedDark));
  }
  // 鸥吻
  out.push(R(-6, 4, 4, 6, PAL.roofRidge), R(W + 2, 4, 4, 6, PAL.roofRidge));
  // 匾额「长安」
  out.push(R(48, 18, 32, 12, PAL.signGold));
  out.push(R(48, 18, 32, 1, '#f0d878'));
  out.push(R(48, 29, 32, 1, PAL.signInk));
  out.push(R(47, 18, 1, 12, PAL.signInk), R(80, 18, 1, 12, PAL.signInk));
  // 墩台贴地阴影
  out.push(R(-2, H, W + 4, 2, 'rgba(0,0,0,0.3)'));
  return out;
}

// 野花草簇（8×8，不阻挡）：几株小草 + 红/黄花头
export function paintFlower(seed) {
  const rng = seeded(seed);
  const out = [];
  const heads = ['#c85a4a', '#d8b93a', '#d8d0c0', '#b06ac0'];
  for (let i = 0; i < 3; i++) {
    const x = 1 + Math.floor(rng() * 5), y = 3 + Math.floor(rng() * 3);
    out.push(R(x, y + 1, 1, 2, '#4a7e34'));
    out.push(R(x - 1, y, 3, 1, heads[Math.floor(rng() * heads.length)]));
    out.push(R(x, y - 1, 1, 1, heads[0]));
  }
  out.push(R(0, 6, 2, 1, '#3e6e2a'), R(5, 5, 2, 1, '#3e6e2a'));
  return out;
}

// 石块（12×9，不阻挡）：两块灰石
export function paintRock(seed) {
  const out = [
    R(1, 3, 7, 5, '#8a8a84'),
    R(2, 2, 5, 2, '#a0a09a'),
    R(1, 7, 7, 1, '#5e5e58'),
    R(7, 4, 5, 4, '#78786e'),
    R(8, 3, 3, 2, '#90908a'),
    R(7, 7, 5, 1, '#52524a'),
  ];
  return out;
}

// 广场大石板（16×16 整板 + 十字缝 + 铆点）
export function paintPlazaTile(seed, edges) {
  const out = [R(0, 0, 16, 16, '#8e8478')];
  out.push(R(0, 0, 16, 1, '#a89e90'), R(0, 0, 1, 16, '#a89e90'));
  out.push(R(0, 15, 16, 1, '#6e665a'), R(15, 0, 1, 16, '#6e665a'));
  out.push(R(3, 3, 1, 1, '#7e766a'), R(12, 3, 1, 1, '#7e766a'), R(3, 12, 1, 1, '#7e766a'), R(12, 12, 1, 1, '#7e766a'));
  noise(out, 0, 0, 16, 16, ['#968c7e', '#847a6e'], 10, seed + 5);
  // 草缘过渡
  if (edges) {
    const fringe = (bx, by, bw, bh) => out.push(R(bx, by, bw, bh, PAL.grass));
    if (edges.n) fringe(0, 0, 16, 2);
    if (edges.s) fringe(0, 14, 16, 2);
    if (edges.w) fringe(0, 0, 2, 16);
    if (edges.e) fringe(14, 0, 2, 16);
  }
  return out;
}

// 广场罗盘地饰（48×48 平铺层）
export function paintCompass() {
  const out = [];
  for (const [r, c] of [[22, '#6e665a'], [21, '#a89e90'], [13, '#6e665a']]) {
    for (let a = 0; a < 360; a += 3) {
      const rad = a * Math.PI / 180;
      out.push(R(24 + Math.round(Math.cos(rad) * r), 24 + Math.round(Math.sin(rad) * r), 1, 1, c));
    }
  }
  for (let a = 0; a < 360; a += 45) {
    const rad = a * Math.PI / 180;
    for (let rr = 6; rr <= 19; rr += 1.5) {
      out.push(R(24 + Math.round(Math.cos(rad) * rr), 24 + Math.round(Math.sin(rad) * rr), 1, 1, '#7e766a'));
    }
  }
  out.push(R(22, 22, 5, 5, '#c9a227'), R(23, 23, 3, 3, '#e8c96a'));
  return out;
}

// 酒桶（10×12）
export function paintBarrel() {
  return [
    R(1, 1, 8, 10, '#8a6a42'),
    R(1, 1, 1, 10, '#a5824e'), R(8, 1, 1, 10, '#6a5030'),
    R(2, 1, 6, 1, '#a5824e'), R(3, 2, 4, 1, '#5a4228'),
    R(2, 3, 6, 1, '#4a3a28'), R(2, 8, 6, 1, '#4a3a28'),
    R(0, 11, 10, 1, 'rgba(0,0,0,0.3)'),
  ];
}

// 货箱（12×10）
export function paintCrate() {
  return [
    R(0, 1, 12, 9, '#a08050'),
    R(0, 1, 12, 1, '#c0a068'), R(0, 9, 12, 1, '#7a6038'),
    R(0, 1, 1, 9, '#c0a068'), R(11, 1, 1, 9, '#7a6038'),
    R(1, 2, 10, 1, '#7a6038'), R(1, 8, 10, 1, '#7a6038'),
    R(2, 4, 8, 1, '#8a6e44'), R(2, 6, 8, 1, '#8a6e44'),
    R(1, 3, 1, 5, '#b09058'), R(10, 3, 1, 5, '#8a6e44'),
    R(0, 10, 12, 1, 'rgba(0,0,0,0.3)'),
  ];
}

// 酒旗幡（14×40，杆 + 旗布）
export function paintBanner() {
  return [
    R(1, 0, 2, 40, '#4a3826'), R(1, 0, 1, 40, '#6a5238'),
    R(3, 2, 9, 2, '#4a3826'),
    R(4, 4, 8, 16, PAL.bannerCloth),
    R(4, 4, 8, 1, PAL.bannerRed), R(4, 19, 8, 1, PAL.bannerRed),
    R(4, 4, 1, 16, PAL.bannerRed), R(11, 4, 1, 16, PAL.bannerRed),
    R(6, 8, 4, 6, PAL.bannerRed), R(7, 9, 2, 4, PAL.bannerCloth),
    R(6, 20, 8, 2, 'rgba(0,0,0,0.18)'),
  ];
}

/* ================= 屋顶公用画法 v6（干净的瓦垄 / 瓦行 / 斜脊 / 侧檐） ================= */
// 约定：以下函数把矩形 push 到 out，坐标为绝对像素，由调用方决定屋顶位置。

// 瓦坡面：逐行 y0..y1-1，行左右边界由 leftAt(y)/rightAt(y) 给出（浮点）。
// 每行按当前宽度等分为 ribs 垄（瓦垄向正脊自然收敛）：垄左 1px 受光、右 1px 暗沟；
// 每 course 行一道瓦唇暗线，顶行压暗表示脊影。
export function roofSlopeFace(out, y0, y1, leftAt, rightAt, tones, opt = {}) {
  const pitch = opt.pitch || 8;
  const course = opt.course || 6;
  const refY = opt.refY != null ? opt.refY : y1 - 1;
  const refW = Math.max(2, rightAt(refY) - leftAt(refY));
  const ribs = Math.max(2, opt.ribs || Math.round(refW / pitch));
  const deep = tintHex(tones.dark, 0.78);
  const hi = tones.hi;
  const len = y1 - y0;
  for (let y = y0; y < y1; y++) {
    const lf = leftAt(y), rf = rightAt(y);
    const L = Math.round(lf), RR = Math.round(rf);
    const rw = RR - L;
    if (rw <= 0) continue;
    const row = y - y0;
    const lip = course > 1 && row > 1 && row % course === course - 1;
    let base = tones.tile;
    if (row === 0) base = tones.dark;
    else if (lip) base = tones.dark;
    else if (len > 6 && row > len * 0.8) base = tintHex(tones.tile, 0.93);
    out.push(R(L, y, rw, 1, base));
    const span = rf - lf;
    if (!opt.noRibs && span / ribs >= 3.7) {
      let prev = -1;
      for (let k = 0; k < ribs; k++) {
        const a = Math.round(lf + span * (k / ribs));
        const bx = Math.min(RR - 1, Math.round(lf + span * ((k + 1) / ribs)) - 1);
        if (a > L + 1 && a < bx && a !== prev) { out.push(R(a, y, 1, 1, lip ? tintHex(hi, 1.04) : hi)); prev = a; }
        if (bx > L && bx < RR && bx !== a) out.push(R(bx, y, 1, 1, deep));
      }
    }
  }
}

// 凸多边形瓦面（逐行扫描填充）：用于披檐侧坡等斜向四边形；瓦垄为固定竖格 + 每 course 行瓦唇暗线。
export function roofPoly(out, pts, tones, opt = {}) {
  const pitch = opt.pitch || 6;
  const course = opt.course || 6;
  const deep = tintHex(tones.dark, 0.78);
  const ys = pts.map(p => p.y);
  const yMin = Math.ceil(Math.min(...ys)), yMax = Math.round(Math.max(...ys));
  const gx0 = opt.gx0 != null ? opt.gx0 : Math.round(Math.min(...pts.map(p => p.x)));
  for (let y = yMin; y < yMax; y++) {
    const yy = y + 0.5;
    let xl = Infinity, xr = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a.y <= yy && b.y > yy) || (b.y <= yy && a.y > yy)) {
        const x = a.x + (b.x - a.x) * (yy - a.y) / (b.y - a.y);
        if (x < xl) xl = x;
        if (x > xr) xr = x;
      }
    }
    if (!isFinite(xl) || !isFinite(xr)) continue;
    const L = Math.round(xl), RR = Math.round(xr);
    const rw = RR - L;
    if (rw <= 0) continue;
    const row = y - yMin;
    const lip = course > 1 && row > 1 && row % course === course - 1;
    out.push(R(L, y, rw, 1, lip ? tones.dark : tones.tile));
    for (let gx = gx0; gx < RR - 1; gx += pitch) {
      if (gx > L && gx < RR - 1) out.push(R(gx, y, 1, 1, deep));
      if (gx + 1 > L && gx + 1 < RR - 1) out.push(R(gx + 1, y, 1, 1, lip ? tintHex(tones.hi, 1.04) : tones.hi));
    }
  }
}

// 三角形侧坡（pA 脊端 / pB 后檐角 / pF 前檐角）：逐行填充 + 由脊端向下缘扇形展开的瓦垄。
export function roofHipFace(out, pA, pB, pF, tones, opt = {}) {
  const pitch = opt.pitch || 6;
  const course = opt.course || 5;
  const deep = tintHex(tones.dark, 0.78);
  const yMin = Math.ceil(pB.y), yMax = Math.round(pF.y);
  const N = Math.max(2, opt.ribs || 3);
  const prev = new Array(N).fill(null);
  for (let y = yMin; y < yMax; y++) {
    let lx;
    if (y <= pA.y) {
      const t = (y - pB.y) / Math.max(1, pA.y - pB.y);
      lx = pB.x + (pA.x - pB.x) * t;
    } else {
      const t = (y - pA.y) / Math.max(1, pF.y - pA.y);
      lx = pA.x + (pF.x - pA.x) * t;
    }
    const tr = (y - pB.y) / Math.max(1, pF.y - pB.y);
    const rx = pB.x + (pF.x - pB.x) * tr;
    // 靠脊一侧多铺 ov 像素，被后画的前坡 / 垂脊压住，避免转折处露底
    const ov = opt.ov != null ? opt.ov : 4;
    const lxi = lx + (lx < rx ? -ov : ov);
    const x0 = Math.round(Math.min(lxi, rx)), x1 = Math.round(Math.max(lxi, rx));
    const rw = x1 - x0;
    if (rw <= 0) continue;
    const i = y - yMin;
    const lip = course > 1 && i > 1 && i % course === course - 1;
    out.push(R(x0, y, rw, 1, lip ? tones.dark : tones.tile));
    if (y > pA.y + 1 && y < yMax - 2) {
      for (let k = 1; k < N; k++) {
        const qx = pB.x + (pF.x - pB.x) * (k / N);
        const qy = pB.y + (pF.y - pB.y) * (k / N);
        if (qy <= pA.y + 2) continue;
        const s = (y - pA.y) / (qy - pA.y);
        if (s >= 0.97) continue;
        const gx = Math.round(pA.x + (qx - pA.x) * s);
        if (gx > x0 + 1 && gx < x1 - 2) {
          // 逐行把上一行的垄沟连过来，避免斜向瓦垄断成散点
          const pv = prev[k];
          const a = pv != null && Math.abs(gx - pv) <= 3 ? Math.min(pv, gx) : gx;
          const b = Math.max(pv != null && Math.abs(gx - pv) <= 3 ? pv : gx, gx);
          out.push(R(a, y, b - a + 1, 1, deep));
          prev[k] = gx;
        } else prev[k] = null;
      }
    }
  }
}

// 斜脊带：沿 (x0,y0)→(x1,y1) 逐行画 wd 宽的脊带（左缘受光、右缘压暗）。
// opt.dx 平移脊带位置（负值向左）；opt.knobs 每 N 行在 opt.outSide 一侧挑一枚脊兽小凸点。
export function roofRidgeBand(out, x0, y0, x1, y1, tones, opt = {}) {
  const wd = opt.w || 4, dx = opt.dx || 0;
  const knob = opt.knobs || 0, outSide = opt.outSide || -1;
  const top = Math.min(y0, y1), bot = Math.max(y0, y1);
  const xa = y0 <= y1 ? x0 : x1, xb = y0 <= y1 ? x1 : x0;
  const hi = tintHex(tones.ridge, 1.5);
  const lo = tintHex(tones.ridge, 0.72);
  for (let y = top; y <= bot; y++) {
    const t = bot > top ? (y - top) / (bot - top) : 0;
    const x = Math.round(xa + (xb - xa) * t) + dx;
    out.push(R(x, y, wd, 1, tones.ridge));
    out.push(R(x, y, 1, 1, hi));
    out.push(R(x + wd - 1, y, 1, 1, lo));
    if (knob && y > top + 1 && (y - top) % knob === 0) {
      const kx = outSide < 0 ? x - 2 : x + wd;
      out.push(R(kx, y, 2, 2, tones.ridge), R(kx, y, 2, 1, hi));
    }
  }
}

// 侧檐带：从右前檐角 (xF,yF) 沿斜线退到后檐角 (xB,yB)，逐列画瓦当 / 檐影 / 檐椽，末端带小翘角。
export function roofSideEave(out, xF, yF, xB, yB, tones, opt = {}) {
  const cols = Math.round(xB - xF);
  const gold = opt.gold || '#c9a227';
  const hi = tintHex(tones.ridge, 1.5);
  for (let u = cols - 1; u >= 0; u--) {
    const x = xF + u;
    const ya = Math.round(yF + (yB - yF) * (u / cols));
    const yb = Math.round(yF + (yB - yF) * ((u + 1) / cols));
    if (ya > yb) {
      out.push(R(x, yb, 1, ya - yb, tones.tile));
      out.push(R(x, yb, 1, 1, tones.hi));
    }
    // 瓦当 2px + 檐影 1px + 檐椽 2px
    out.push(R(x, ya, 1, 2, u % 2 === 0 ? tones.tile : tones.ridge));
    out.push(R(x, ya, 1, 1, tones.hi));
    out.push(R(x, ya + 2, 1, 1, '#1a130c'));
    out.push(R(x, ya + 3, 1, 1, u % 2 === 0 ? '#9a6a40' : '#6a4528'));
    out.push(R(x, ya + 4, 1, 1, '#38241a'));
  }
  // 后檐角小翘角（贴近画布顶时自动收短；opt.mirror 向左侧挑出）
  const bx = Math.round(xB), by = Math.round(yB);
  const dir = opt.mirror ? -1 : 1;
  const ox = opt.mirror ? bx + 1 : bx;
  const horn = (dx2, dy2, w2, h2, c) => {
    const yy = Math.max(0, by + dy2);
    const hh = Math.min(h2, by + dy2 + h2 - yy);
    if (hh > 0) out.push(R(ox + dir * dx2, yy, w2, hh, c));
  };
  horn(0, -1, 2, 2, tones.ridge); horn(0, -1, 2, 1, hi);
  horn(1, -3, 2, 2, tones.ridge); horn(1, -3, 2, 1, hi);
  horn(2, -5, 1, 2, gold);
  out.push(R(opt.mirror ? bx - 2 : bx, by + 1, 3, 1, tones.dark));
}

/* ================= 建筑：中式店铺 / 民居 v6（斜俯视屋舍 · 干净瓦垄与斜脊） ================= */
function strSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function bldgSignSize(sign) {
  const sw = Math.max(18, sign.length * 9 + 8);
  return { sw, sh: 10 };
}
// 瓦坡高度：由数据里的 roofH 派生出醒目的大屋顶
function bldgRoofR(roofH = 12) { return 12 + roofH; }       // 10→22, 12→24, 14→26, 16→28

// 建筑几何（paintBuilding 与 buildingSignRect 共用，保证匾额位置一致）
// v5 斜俯视：正面宽 w，右侧露出厚度面（横向后退 S、竖向抬升 D）；
// 屋顶纵剖 = 后坡 backH + 正脊 4 + 前坡 R + 檐带 5，顶留 2px 给鸱吻/宝顶
function bldgGeom(cfg) {
  const { w = 96, h = 44, roofH = 12, tiers } = cfg;
  const two = tiers === 2;
  const R = bldgRoofR(roofH);
  const D = w >= 96 ? 16 : 15;
  const S = w >= 96 ? 10 : 9;
  const Dmid = Math.round(D * 0.56);      // 正脊距前檐的纵深
  const backH = D - Dmid;                 // 后坡可见高度
  const sR = Math.round(S * Dmid / D);    // 正脊相对前檐中线的横向错位
  const sW = S - 2, dW = D - 3;           // 墙体厚度面（略缩进檐下）
  const plasterH = h >= 52 ? 36 : 32;
  const wallSpan = 4 + plasterH + 5;      // 额枋 + 白灰墙 + 青砖墙裙
  if (!two) {
    const wallTop = R + 11 + backH;
    return { two: false, R, D, S, Dmid, backH, sR, sW, dW, plasterH, wallSpan, wallTop, wallBottom: wallTop + wallSpan };
  }
  const R0 = 12, R1 = 8, upperH = 24;
  const upperBottom = R0 + 11 + backH;
  const skirtTop = upperBottom + upperH;
  const skirtBottom = skirtTop + 2 + R1 + 5;
  return {
    two: true, R, D, S, Dmid, backH, sR, sW, dW, R0, R1, upperH, plasterH, wallSpan,
    upperBottom, skirtTop, wallTop: skirtBottom, wallBottom: skirtBottom + wallSpan,
  };
}

// 匾额几何（供浏览器端 fillText 金字定位；与 paintBuilding 内部公式保持一致）
export function buildingSignRect(cfg) {
  const { sw, sh } = bldgSignSize(cfg.sign || '');
  const g = bldgGeom(cfg);
  return { x: Math.floor((cfg.w - sw) / 2), y: g.wallTop + 1, w: sw, h: sh };
}

// 中式坡顶屋舍 v5（斜俯视）：参数化生成，门朝南、右侧露厚度面。
// 体块：屋顶（后坡 + 右侧坡 + 前坡梯形瓦坡 + 正脊鸱吻 + 垂脊脊兽 + 瓦当滴水 + 檐椽翘角 + 右侧退檐）
//       → 右侧墙（后退抬升的墙身 / 墙裙 / 侧窗 / 后台柱 / 台基侧面）
//       → 正面：朱漆额枋 → 白灰墙 → 青砖墙裙 → 角柱柱础 → 板门 / 格扇窗（小瓦檐+石窗台）
//       → 回纹金匾 · 楹联 · 檐下灯笼 · 布幌子 · 门前陈设 → 台基踏跺与投影
// cfg: { w, h, roofH, sign, signBg, banner, id, tiers: 1|2 }
export function paintBuilding(cfg) {
  const { w, h, roofH = 12, sign = '', signBg = PAL.signGold, banner = false, id = '' } = cfg;
  const out = [];
  const rnd = seeded(strSeed(sign + '|' + id + '|' + w + '|' + h + '|' + (cfg.seed || 0)));
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const shop = !!sign;
  const G = bldgGeom(cfg);
  const cx = w / 2;
  const D = G.D, S = G.S, backH = G.backH, sR = G.sR, sW = G.sW, dW = G.dW;

  // —— 稳定风格：墙色 / 瓦色 / 装饰组合 / 屋顶式样 ——
  const WALLS = [
    { base: '#ece4d2', hi: '#f8f2e2', dark: '#cfc5b0', shade: '#a89e8a' }, // 暖白灰泥
    { base: '#f2efe6', hi: '#fdfbf4', dark: '#d6d0c0', shade: '#aaa594' }, // 冷白
    { base: '#e6dcc2', hi: '#f4ecd6', dark: '#c8bca0', shade: '#9e927a' }, // 米黄
    { base: '#dfe3e0', hi: '#eef2ef', dark: '#c0c6c2', shade: '#98a09c' }, // 青白
  ];
  const ROOFS = [
    { tile: PAL.roofTile, dark: PAL.roofTileDark, hi: PAL.roofTileHi, ridge: PAL.roofRidge },
    { tile: '#3f6a5c', dark: '#2e5348', hi: '#548475', ridge: '#24423a' },  // 绿琉璃
    { tile: '#5c4a54', dark: '#463640', hi: '#74606c', ridge: '#33262e' },  // 紫灰
  ];
  const W = pick(WALLS);
  const RF = (shop && rnd() < 0.30) ? pick(ROOFS.slice(1)) : ROOFS[0];
  const hasLantern = shop ? rnd() < 0.85 : rnd() < 0.3;
  const hasCouplet = shop && rnd() < 0.72;
  const winType = rnd() < 0.5 ? 0 : 1;                   // 0 格扇窗 / 1 支摘窗
  const hasCloth = shop && rnd() < 0.45;                 // 檐下布幌子
  const propKind = shop ? (rnd() < 0.45 ? 0 : rnd() < 0.8 ? 1 : 2) : (rnd() < 0.5 ? 0 : 2);
  const CLOTHS = ['#3e6a96', '#4a7a50', '#a8402c', '#8a5a2e'];
  const CLO = pick(CLOTHS);
  // 屋顶式样：0 庑殿/歇山（宽正脊 + 鸱吻） 1 悬山（中脊 + 小鸱吻） 2 攒尖（窄脊 + 宝顶）
  const roofStyle = shop ? (rnd() < 0.62 ? 0 : 1) : (rnd() < 0.42 ? 1 : 2);
  const ridgeW = roofStyle === 0 ? w - 32 : roofStyle === 1 ? Math.max(10, Math.round(w * 0.5)) : Math.max(8, Math.round(w * 0.26));

  const CN = {
    red: PAL.lanternRed || '#c23a28', redHi: PAL.lanternRedHi || '#e05a3a', redDk: '#8a2a20',
    gold: '#c9a227', goldHi: '#f0d878',
    wood: '#5e3c22', woodDk: '#3a2416', woodHi: '#8a6440',
    beam: '#7c3524', beamHi: '#a44e32',
  };
  const ov = 9;
  const eaveW = w + ov * 2;
  const mir = (x, ww) => w - x - ww;
  // 斜俯视明暗：右侧坡面偏暗、后坡最暗
  const RF_SIDE = { tile: tintHex(RF.tile, 0.76), hi: tintHex(RF.hi, 0.72), dark: tintHex(RF.dark, 0.82) };
  const RF_LEFT = { tile: tintHex(RF.tile, 0.93), hi: tintHex(RF.hi, 0.9), dark: tintHex(RF.dark, 0.95) };
  const RF_BACK = { tile: tintHex(RF.tile, 0.6), hi: tintHex(RF.hi, 0.56), dark: tintHex(RF.dark, 0.72) };

  // 前檐带：瓦当滴水 + 檐下暗影 + 檐椽 + 两端翘角；返回檐口下沿
  function eaveBand(eX, eaveY, eW, big) {
    out.push(R(eX, eaveY, eW, 2, RF.ridge));
    for (let dx = eX + 1; dx < eX + eW - 2; dx += 4) {
      out.push(R(dx, eaveY, 2, 2, RF.tile));
      out.push(R(dx, eaveY, 2, 1, RF.hi));
      out.push(R(dx + 1, eaveY + 1, 1, 1, RF.dark));
      out.push(R(dx + 2, eaveY + 1, 2, 1, RF.ridge));      // 滴水尖
    }
    out.push(R(eX + 1, eaveY + 2, eW - 2, 1, '#1a130c'));   // 檐下暗影
    // 檐椽（出挑椽头，明暗相间）
    out.push(R(eX + 2, eaveY + 3, eW - 4, 2, '#38241a'));
    for (let dx = eX + 3; dx < eX + eW - 4; dx += 3) {
      out.push(R(dx, eaveY + 3, 2, 1, '#b07c4a'));
      out.push(R(dx, eaveY + 4, 2, 1, '#7a4e2c'));
      out.push(R(dx + 2, eaveY + 4, 1, 1, '#38241a'));
    }
    // 翘角：檐角向两侧逐列上挑收尖（贴檐连续，末端一点金）
    const hornCols = [
      [1, 0, 4], [2, -1, 3], [3, -1, 2], [4, -2, 1], [5, -3, 0], [6, -4, -1], [7, -5, -2], [8, -6, -4],
    ];
    for (const [k, up, bot] of hornCols) {
      const x = eX - k;
      const y0 = eaveY + up, hh = bot - up + 1;
      if (k >= 7) {
        out.push(R(x, y0, 1, hh, CN.gold), R(x, y0, 1, 1, CN.goldHi), R(x, y0 + hh - 1, 1, 1, RF.dark));
        out.push(R(mir(x, 1), y0, 1, hh, CN.gold), R(mir(x, 1), y0, 1, 1, CN.goldHi), R(mir(x, 1), y0 + hh - 1, 1, 1, RF.dark));
      } else {
        out.push(R(x, y0, 1, hh, RF.ridge), R(x, y0, 1, 1, RF.hi), R(x, y0 + hh - 1, 1, 1, RF.dark));
        out.push(R(mir(x, 1), y0, 1, hh, RF.ridge), R(mir(x, 1), y0, 1, 1, RF.hi), R(mir(x, 1), y0 + hh - 1, 1, 1, RF.dark));
      }
    }
    return eaveY + 5;
  }

  // 右侧退檐（保留旧接口名，内部走统一的 roofSideEave；yB 为后檐角高度）
  function sideEaveBand(xR, eaveY, yB) {
    roofSideEave(out, xR, eaveY, xR + S, yB, RF);
  }

  // 主屋顶（斜俯视）：后檐带 + 后坡 + 右侧坡 + 前坡 + 垂脊 + 正脊鸱吻/宝顶 + 前檐带 + 侧檐带
  function roofMain(topY, rW, eW, rh, big) {
    const eX = Math.round((w - eW) / 2);
    const xR = eX + eW;
    const ridgeX0 = Math.round(cx - rW / 2) + sR;
    const ridgeX1 = ridgeX0 + rW;
    const yEB = topY + 2;                       // 后檐线
    const ridgeY = yEB + backH;
    const slopeTop = ridgeY + 4;
    const eaveYF = slopeTop + rh;

    // 1) 后檐带（最远端：压暗瓦当 + 檐影）
    out.push(R(eX + S, topY, eW, 2, RF.ridge));
    for (let dx = eX + S + 1; dx < xR + S - 2; dx += 4) {
      out.push(R(dx, topY, 2, 2, RF_BACK.tile), R(dx, topY, 2, 1, RF_BACK.hi), R(dx + 1, topY + 1, 1, 1, RF_BACK.dark));
    }
    // 2) 后坡（与右侧坡共用同一条斜边公式，衔接处不露底）
    const bt = (y) => (y - yEB) / Math.max(1, ridgeY - yEB);
    roofSlopeFace(out, yEB, ridgeY,
      y => (eX + S) + (ridgeX0 - (eX + S)) * bt(y),
      y => (xR + S) + (ridgeX1 - (xR + S)) * bt(y),
      RF_BACK, { noRibs: true, course: 0 });

    // 3) 左侧坡（脊左端 → 后檐左角 → 前檐左角）+ 后斜脊
    const qA = { x: ridgeX0, y: ridgeY }, qB = { x: eX + S, y: yEB }, qF = { x: eX, y: eaveYF };
    roofHipFace(out, qA, qB, qF, RF_LEFT, { pitch: 6, course: 5 });
    roofRidgeBand(out, qA.x, qA.y, qB.x, qB.y, RF, { w: 4, dx: -2 });
    // 3b) 右侧坡（脊右端 → 后檐右角 → 前檐右角）+ 后斜脊
    const pA = { x: ridgeX1, y: ridgeY }, pB = { x: xR + S, y: yEB }, pF = { x: xR, y: eaveYF };
    roofHipFace(out, pA, pB, pF, RF_SIDE, { pitch: 6, course: 5 });
    roofRidgeBand(out, pA.x, pA.y, pB.x, pB.y, RF, { w: 4, dx: -2 });

    // 4) 前坡（梯形瓦坡，举折曲线）
    const spread = (i) => 1 - Math.pow(1 - Math.min(1, (i + 1) / rh), 1.35);
    const rowL = (i) => ridgeX0 + (eX - ridgeX0) * spread(i);
    const rowR = (i) => ridgeX1 + (xR - ridgeX1) * spread(i);
    roofSlopeFace(out, slopeTop, eaveYF, y => rowL(y - slopeTop), y => rowR(y - slopeTop), RF, { pitch: 7, course: 6 });

    // 5) 垂脊（前坡两缘，粗脊带 + 脊兽）
    roofRidgeBand(out, rowL(0), slopeTop, rowL(rh - 1), eaveYF - 1, RF, { w: 4, dx: 0, knobs: 6, outSide: -1 });
    roofRidgeBand(out, rowR(0), slopeTop, rowR(rh - 1), eaveYF - 1, RF, { w: 4, dx: -4, knobs: 6, outSide: 1 });

    // 6) 正脊 + 筒瓦 + 鸱吻/宝顶
    out.push(R(ridgeX0 - 2, ridgeY, rW + 4, 4, RF.ridge));
    out.push(R(ridgeX0 - 2, ridgeY, rW + 4, 1, RF.hi));
    out.push(R(ridgeX0 - 2, ridgeY + 3, rW + 4, 1, '#141a1e'));
    for (let gx = ridgeX0 + 1; gx < ridgeX1 - 2; gx += 5) {
      out.push(R(gx, ridgeY + 1, 3, 2, RF.tile), R(gx, ridgeY + 1, 3, 1, RF.dark));
    }
    if (roofStyle === 2) {
      const mx = Math.round(cx) + sR;
      out.push(R(mx - 4, ridgeY - 1, 8, 5, RF.ridge), R(mx - 4, ridgeY - 1, 8, 2, RF.hi), R(mx - 4, ridgeY - 1, 1, 5, RF.hi));
      out.push(R(mx - 2, ridgeY - 3, 4, 2, RF.ridge), R(mx - 2, ridgeY - 3, 4, 1, RF.hi));
      out.push(R(mx - 1, ridgeY - 6, 2, 3, CN.gold), R(mx - 1, ridgeY - 6, 1, 3, CN.goldHi));
      out.push(R(mx - 1, ridgeY - 8, 2, 2, CN.red));
    } else {
      const ow = roofStyle === 0 ? 6 : 4;
      for (const side of [-1, 1]) {
        const bx = side < 0 ? ridgeX0 - ow - 1 : ridgeX1 + 1;
        out.push(R(bx, ridgeY - 1, ow + 1, 6, RF.ridge));
        out.push(R(side < 0 ? bx : bx + ow, ridgeY - 1, 1, 6, RF.hi));
        out.push(R(bx, ridgeY - 4, 3, 4, RF.ridge), R(bx, ridgeY - 4, 3, 1, RF.hi));
        out.push(R(side < 0 ? bx - 1 : bx + ow - 1, ridgeY - 6, 2, 3, RF.ridge));
        out.push(R(side < 0 ? bx - 1 : bx + ow - 1, ridgeY - 6, 2, 1, RF.hi));
        out.push(R(side < 0 ? bx - 2 : bx + ow, ridgeY - 8, 1, 2, CN.gold));
        out.push(R(bx + 1, ridgeY + 1, 2, 2, RF.tile));
      }
    }
    // 7) 前檐带 + 左右侧檐带
    const bot = eaveBand(eX, eaveYF, eW, big);
    roofSideEave(out, xR, eaveYF, xR + S, yEB, RF);
    roofSideEave(out, eX, eaveYF, eX + S, yEB, RF, { mirror: true });
    return bot;
  }

  // 右侧厚度面（单层 / 二层底层共用）：墙身 + 墙裙 + 侧窗 + 后台柱 + 台基侧面
  function sideWallLower(wallTop) {
    const pTop = wallTop + 4;
    const plasterH = G.plasterH;
    const dadoTop = pTop + plasterH;
    const wallBottom = dadoTop + 5;
    // 台基侧面（墙底以下 5px 台基，逐列上退）
    for (let i = 0; i < sW + 2; i++) {
      const u = (i + 1) / (sW + 2);
      const dy = Math.round((dW + 1) * u);
      const x = w + i;
      const k = Math.max(0.6, 0.86 - i * 0.03);
      out.push(R(x, wallBottom - dy, 1, 5, tintHex('#aca496', k)));
      out.push(R(x, wallBottom - dy, 1, 1, tintHex('#d6cfc0', k)));
      out.push(R(x, wallBottom - dy + 4, 1, 1, tintHex('#6c6456', k)));
    }
    // 墙身列
    for (let i = 0; i < sW; i++) {
      const u = (i + 1) / sW;
      const dy = Math.round(dW * u);
      const x = w + i;
      const k = Math.max(0.74, 0.9 - i * 0.02);
      const cBase = tintHex(W.base, k), cDk = tintHex(W.dark, k), cHi = tintHex(W.hi, k), cShade = tintHex(W.shade, k);
      // 额枋（与正面朱漆横枋相接，向后延伸）
      out.push(R(x, wallTop + 1 - dy, 1, 2, tintHex(CN.beam, k)));
      out.push(R(x, wallTop + 1 - dy, 1, 1, tintHex(CN.beamHi, k)));
      // 白灰墙 + 檐影 + 斑驳
      out.push(R(x, pTop - dy, 1, plasterH, cBase));
      out.push(R(x, pTop - dy, 1, 1, cShade));
      out.push(R(x, pTop - dy, 1, 3, 'rgba(0,0,0,0.16)'));
      const hsh = (i * 37 + 11) % 7;
      out.push(R(x, pTop + 5 + hsh - dy, 1, 2, cDk));
      if (hsh % 2 === 0) out.push(R(x, pTop + 15 + hsh - dy, 1, 1, cHi));
      // 青砖墙裙
      out.push(R(x, dadoTop - dy, 1, 5, tintHex('#9a9184', k)));
      out.push(R(x, dadoTop - dy, 1, 1, tintHex('#b8b0a2', k)));
      out.push(R(x, dadoTop + 3 - dy, 1, 1, tintHex('#827a6c', k)));
      out.push(R(x, dadoTop + 4 - dy, 1, 1, tintHex('#6e6658', k)));
      // 后台角柱（最后两列）
      if (i >= sW - 2) {
        out.push(R(x, pTop - dy, 1, plasterH + 5, i === sW - 1 ? CN.woodDk : CN.wood));
        if (i === sW - 2) out.push(R(x, pTop - dy, 1, plasterH + 5, CN.woodHi));
      }
    }
    // 侧窗（斜向格窗，让侧墙不空；逐列上退形成透视）
    if (sW >= 6) {
      const c0 = 2, c1 = Math.max(3, sW - 4);
      const wy = pTop + 7, wh = 14;
      for (let i = c0; i <= c1; i++) {
        const dy = Math.round(dW * (i + 1) / sW);
        const x = w + i;
        const edge = (i === c0 || i === c1);
        if (edge) {
          out.push(R(x, wy - 2 - dy, 1, wh + 4, '#241810'));
          out.push(R(x, wy - 2 - dy, 1, 1, tintHex(CN.woodHi, 0.72)));
          out.push(R(x, wy + wh + 1 - dy, 1, 1, '#a89e8a'));
        } else {
          out.push(R(x, wy - dy, 1, wh, '#e2cf9c'));
          out.push(R(x, wy - dy, 1, 2, '#f6eac2'));
          out.push(R(x, wy - dy, 1, wh, 'rgba(90,58,36,0.10)'));
          out.push(R(x, wy + Math.floor(wh / 2) - dy, 1, 1, '#5a3a24'));
          out.push(R(x, wy + wh - 1 - dy, 1, 1, '#5a3a24'));
        }
      }
    }
  }

  // 右侧厚度面（两层楼的上层）：额枋 + 白灰墙 + 侧格窗 + 回廊栏杆 + 角柱
  function sideWallUpper(topY) {
    const bottom = topY + G.upperH;
    const pTop = topY + 3;
    const fullH = bottom - pTop;
    for (let i = 0; i < sW; i++) {
      const u = (i + 1) / sW;
      const dy = Math.round(dW * u);
      const x = w + i;
      const k = Math.max(0.74, 0.9 - i * 0.02);
      out.push(R(x, topY + 1 - dy, 1, 2, tintHex(CN.beam, k)));
      out.push(R(x, topY + 1 - dy, 1, 1, tintHex(CN.beamHi, k)));
      out.push(R(x, pTop - dy, 1, fullH, tintHex(W.base, k)));
      out.push(R(x, pTop - dy, 1, 1, tintHex(W.shade, k)));
      out.push(R(x, pTop - dy, 1, 3, 'rgba(0,0,0,0.16)'));
      // 上层侧格窗
      if (i >= 2 && i <= sW - 3) {
        const wy = pTop + 3 - dy, wh = 10;
        out.push(R(x, wy - 1, 1, wh + 2, '#2a1d12'));
        out.push(R(x, wy, 1, wh, '#dcc99a'));
        out.push(R(x, wy, 1, 1, '#f8ecc4'));
        out.push(R(x, wy + Math.floor(wh / 2), 1, 1, '#5a3a24'));
      }
      // 回廊栏杆（底部 4px）
      const ry = bottom - 4 - dy;
      out.push(R(x, ry, 1, 4, i % 2 ? tintHex(CN.beam, k) : tintHex(CN.wood, k)));
      out.push(R(x, ry, 1, 1, tintHex(CN.woodHi, k)));
      // 后台角柱
      if (i >= sW - 2) out.push(R(x, pTop - dy, 1, fullH + 2, i === sW - 1 ? CN.woodDk : CN.wood));
    }
  }

  // 腰檐（两层建筑的下层披檐）：右侧披檐坡面 + 正面瓦坡 + 檐口带 + 侧檐带
  function skirtRoof(topY, rh) {
    out.push(R(-1, topY, w + 2, 2, RF.ridge), R(-1, topY, w + 2, 1, RF.hi));
    const slopeTop = topY + 2;
    const eaveY = slopeTop + rh;
    const eW2 = w + 14, eX = Math.round((w - eW2) / 2), xR = eX + eW2;
    const topW = w + 4;
    // 右侧披檐坡面（先画，正面瓦坡压住右缘；披檐较浅，深度偏移也收小）
    const S2 = Math.max(4, S - 4), D2 = Math.max(6, D - 6);
    roofPoly(out, [
      { x: w + 1, y: slopeTop }, { x: w + 1 + S2, y: slopeTop - D2 },
      { x: xR + S2, y: eaveY - D2 }, { x: xR, y: eaveY },
    ], RF_SIDE, { pitch: 5, course: 4, gx0: w + 2 });
    // 正面瓦坡
    roofSlopeFace(out, slopeTop, eaveY,
      y => (w - topW) / 2 + (eX - (w - topW) / 2) * ((y - slopeTop + 1) / rh),
      y => (w + topW) / 2 + (xR - (w + topW) / 2) * ((y - slopeTop + 1) / rh),
      RF, { pitch: 7, course: 4, refY: eaveY - 1 });
    // 檐口带 + 侧檐带
    const bot = eaveBand(eX, eaveY, eW2, false);
    roofSideEave(out, xR, eaveY, xR + S2, eaveY - D2, RF);
    return bot;
  }

  // 上层楼层（正面：额枋 + 格扇窗 + 回廊栏杆）
  function upperStory(topY) {
    const bottom = topY + G.upperH;
    out.push(R(-1, topY, w + 2, 3, '#2a1a10'));
    out.push(R(-1, topY + 1, w + 2, 1, CN.beam));
    for (let dx = 3; dx < w - 1; dx += 8) out.push(R(dx, topY + 2, 2, 1, CN.gold));
    const pTop = topY + 3;
    const fullH = bottom - pTop;
    out.push(R(0, pTop, w, fullH, W.base));
    noise(out, 0, pTop, w, fullH, [W.dark, W.hi, W.dark], Math.floor(w * fullH / 60), 777 + w);
    out.push(R(0, pTop, w, 1, W.shade), R(0, pTop + 1, w, 1, W.dark));
    out.push(R(0, pTop, w, 3, 'rgba(0,0,0,0.12)'));
    for (const px of [0, w - 3]) {
      out.push(R(px, pTop, 3, fullH, CN.wood), R(px, pTop, 1, fullH, CN.woodHi), R(px + 2, pTop, 1, fullH, CN.woodDk));
    }
    // 上层格扇窗
    const n = w >= 92 ? 4 : 3;
    const ww = w >= 92 ? 12 : 11;
    const wy = pTop + 3, wh = 11;
    const gap = Math.floor((w - 16 - n * ww) / (n - 1));
    for (let i = 0; i < n; i++) {
      const wx = 8 + i * (ww + gap);
      out.push(R(wx - 1, wy - 1, ww + 2, wh + 2, '#2a1d12'), R(wx - 1, wy - 1, ww + 2, 1, CN.woodHi));
      out.push(R(wx, wy, ww, wh, i % 2 ? '#e6d5a8' : '#dcc99a'));
      out.push(R(wx, wy, ww, 1, '#f8ecc4'));
      out.push(R(wx + Math.floor(ww / 2), wy, 1, wh, '#5a3a24'));
      out.push(R(wx, wy + Math.floor(wh / 2), ww, 1, '#5a3a24'));
      out.push(R(wx + 2, wy + 1, 2, 1, 'rgba(255,255,255,0.4)'));
    }
    // 回廊栏杆（扶手 + 栏杆柱）
    const ry = bottom - 4;
    out.push(R(0, ry, w, 4, '#3a2416'));
    out.push(R(0, ry, w, 1, CN.woodHi));
    out.push(R(0, ry + 1, w, 1, CN.wood));
    for (let px = 3; px < w - 3; px += 5) {
      out.push(R(px, ry + 1, 2, 3, CN.beam), R(px, ry + 1, 1, 3, CN.beamHi));
    }
    return bottom;
  }

  // 底层立面：额枋 / 白灰墙 / 墙裙 / 柱础 / 门窗 / 匾额 / 楹联 / 陈设 / 台基踏跺
  function lowerStory(wallTop) {
    const plasterTop = wallTop + 4;
    const dadoTop = plasterTop + G.plasterH;
    const wallBottom = dadoTop + 5;

    // 额枋（朱漆横枋 + 金钉青绿彩画）
    out.push(R(-1, wallTop, w + 2, 4, '#2a1a10'));
    out.push(R(-1, wallTop + 1, w + 2, 2, CN.beam));
    out.push(R(-1, wallTop + 1, w + 2, 1, CN.beamHi));
    for (let dx = 4; dx < w - 2; dx += 9) {
      out.push(R(dx, wallTop + 2, 2, 1, CN.gold));
      out.push(R(dx + 4, wallTop + 2, 2, 1, '#3e7088'));
    }

    // 白灰墙 + 斑驳 + 檐下投影 + 两侧暗边
    out.push(R(0, plasterTop, w, G.plasterH, W.base));
    noise(out, 0, plasterTop, w, G.plasterH, [W.dark, W.hi, W.dark], Math.floor(w * G.plasterH / 70), 1234 + w);
    out.push(R(0, plasterTop, w, 1, W.shade));
    out.push(R(0, plasterTop + 1, w, 1, W.dark));
    out.push(R(0, plasterTop, w, 4, 'rgba(0,0,0,0.12)'));
    out.push(R(0, plasterTop, 2, G.plasterH + 5, 'rgba(0,0,0,0.10)'));
    out.push(R(w - 2, plasterTop, 2, G.plasterH + 5, 'rgba(0,0,0,0.16)'));

    // 青砖墙裙（错缝砖）
    out.push(R(0, dadoTop, w, 5, '#9a9184'));
    out.push(R(0, dadoTop, w, 1, '#b8b0a2'));
    out.push(R(0, dadoTop + 3, w, 1, '#827a6c'));
    out.push(R(0, dadoTop + 4, w, 1, '#6e6658'));
    for (let bx = 0; bx < w; bx += 8) {
      out.push(R(bx, dadoTop + 1, 1, 2, '#7e766a'));
      out.push(R(bx + 4, dadoTop + 3, 1, 1, '#7e766a'));
    }

    // 角柱 + 柱础
    for (const px of [0, w - 3]) {
      out.push(R(px, plasterTop, 3, G.plasterH + 5, CN.wood));
      out.push(R(px, plasterTop, 1, G.plasterH + 5, CN.woodHi));
      out.push(R(px + 2, plasterTop, 1, G.plasterH + 5, CN.woodDk));
      out.push(R(px - 1, dadoTop + 2, 5, 3, '#c8c0b2'), R(px - 1, dadoTop + 2, 5, 1, '#e6dfd2'), R(px - 1, dadoTop + 4, 5, 1, '#8a8274'));
    }

    // —— 定位（门窗按人物身高放大：门高 27~31、窗高 16）——
    const doorW = w >= 88 ? 20 : 18;
    const doorX = Math.floor((w - doorW) / 2);
    const doorBot = wallBottom;
    const doorTop = plasterTop + 11;
    const doorH = doorBot - doorTop;
    const winY = plasterTop + 9, winH = 16;

    // —— 窗（窗楣小瓦檐 + 窗框 + 格扇/支摘 + 石窗台）——
    const drawWindow = (wx, ww) => {
      out.push(R(wx - 2, winY - 4, ww + 4, 2, RF.ridge));
      out.push(R(wx - 2, winY - 4, ww + 4, 1, RF.hi));
      for (let k = wx - 1; k < wx + ww + 1; k += 4) out.push(R(k, winY - 3, 2, 1, RF.tile));
      out.push(R(wx - 1, winY - 2, ww + 2, 1, 'rgba(0,0,0,0.20)'));
      out.push(R(wx - 1, winY - 1, ww + 2, winH + 2, '#2a1d12'));
      out.push(R(wx - 1, winY - 1, ww + 2, 1, CN.woodHi));
      if (winType === 0) {
        out.push(R(wx, winY, ww, winH, '#ecd9a6'));
        out.push(R(wx, winY, ww, 1, '#f8ecc4'));
        out.push(R(wx, winY + winH - 1, ww, 1, '#c2ad7c'));
        for (let gx = wx + 2; gx < wx + ww - 1; gx += 3) out.push(R(gx, winY, 1, winH, '#5a3a24'));
        out.push(R(wx, winY + 5, ww, 1, '#5a3a24'), R(wx, winY + 11, ww, 1, '#5a3a24'));
        out.push(R(wx + 1, winY + 1, 2, 1, 'rgba(255,255,255,0.4)'));
      } else {
        const half = Math.floor(winH / 2);
        out.push(R(wx, winY, ww, half, '#ecd9a6'));
        out.push(R(wx, winY, ww, 1, '#f8ecc4'));
        for (let gx = wx + 2; gx < wx + ww - 1; gx += 3) out.push(R(gx, winY, 1, half - 1, '#5a3a24'));
        out.push(R(wx, winY + 1, ww, 1, '#5a3a24'));
        out.push(R(wx, winY + half - 1, ww, 1, '#5a3a24'));
        out.push(R(wx, winY + half, ww, winH - half, '#6e4a2a'));
        out.push(R(wx, winY + half, ww, 1, '#8a6440'));
        out.push(R(wx, winY + winH - 1, ww, 1, '#3a2414'));
        out.push(R(wx + 3, winY + half + 1, 1, winH - half - 2, '#4a2e18'));
        out.push(R(wx + 7, winY + half + 1, 1, winH - half - 2, '#4a2e18'));
        out.push(R(wx + 5, winY + half + 2, 1, 1, CN.gold));
      }
      out.push(R(wx - 2, winY + winH + 1, ww + 4, 2, '#c2baac'), R(wx - 2, winY + winH + 1, ww + 4, 1, '#e0d8ca'));
      out.push(R(wx - 2, winY + winH + 3, ww + 4, 1, 'rgba(0,0,0,0.16)'));
    };
    const placeWindows = (a, b, left) => {
      const bw = b - a + 1;
      if (bw < 15) return;
      if (bw >= 30) {
        drawWindow(a + 2, 11);
        drawWindow(b - 12, 11);
      } else {
        const ww = Math.min(13, bw - 4);
        drawWindow(left ? a + 1 : b - ww - 1, ww);
      }
    };
    const lMax = doorX - (hasCouplet ? 10 : 4);
    const rMin = doorX + doorW + (hasCouplet ? 10 : 4);
    placeWindows(5, lMax, true);
    placeWindows(rMin, w - 5, false);

    // —— 板门（放大到 27~31 高，与人物身高匹配）——
    out.push(R(doorX - 4, doorTop - 3, doorW + 8, 3, CN.woodDk));
    out.push(R(doorX - 4, doorTop - 3, doorW + 8, 1, CN.woodHi));
    out.push(R(doorX - 2, doorTop - 2, 2, 2, CN.gold), R(doorX - 2, doorTop - 2, 1, 1, CN.goldHi));
    out.push(R(doorX + doorW, doorTop - 2, 2, 2, CN.gold), R(doorX + doorW + 1, doorTop - 2, 1, 1, CN.goldHi));
    out.push(R(doorX - 3, doorTop - 1, 3, doorH + 1, CN.woodDk));
    out.push(R(doorX - 3, doorTop - 1, 1, doorH + 1, CN.woodHi));
    out.push(R(doorX + doorW, doorTop - 1, 3, doorH + 1, CN.woodDk));
    out.push(R(doorX + doorW + 2, doorTop - 1, 1, doorH + 1, '#221810'));
    out.push(R(doorX, doorTop, doorW, doorH, PAL.windowDark || '#2a2620'));
    const lh = doorH - 2;
    const leafW = Math.floor((doorW - 2) / 2);
    for (const lx of [doorX + 1, doorX + doorW - 1 - leafW]) {
      out.push(R(lx, doorTop + 1, leafW, lh, '#6a3d22'));
      out.push(R(lx, doorTop + 1, 1, lh, '#8a5632'));
      out.push(R(lx + leafW - 1, doorTop + 1, 1, lh, '#4a2814'));
      out.push(R(lx, doorTop + 1, leafW, 1, '#8a5632'));
    }
    out.push(R(doorX + 1 + leafW, doorTop + 1, 1, lh, '#1e1208'));
    // 门钉（三行两列/扇）
    for (const f of [0.2, 0.45, 0.7]) {
      const yy = Math.round(doorTop + 2 + (lh - 3) * f);
      for (const dx of [2, 5]) {
        out.push(R(doorX + dx, yy, 1, 1, CN.gold));
        out.push(R(doorX + doorW - 1 - dx, yy, 1, 1, CN.gold));
      }
    }
    // 铺首门环
    const ringY = doorTop + Math.round(doorH * 0.56);
    out.push(R(doorX + leafW - 2, ringY - 1, 2, 2, CN.gold), R(doorX + doorW - leafW - 1, ringY - 1, 2, 2, CN.gold));
    out.push(R(doorX + leafW - 1, ringY + 1, 1, 1, CN.goldHi), R(doorX + doorW - leafW, ringY + 1, 1, 1, CN.goldHi));
    // 门槛 + 门枕石
    out.push(R(doorX - 1, doorBot - 1, doorW + 2, 1, '#8a8274'));
    out.push(R(doorX - 4, doorBot - 3, 3, 3, '#b0a898'), R(doorX - 4, doorBot - 3, 3, 1, '#d0c8b8'));
    out.push(R(mir(doorX - 4, 3), doorBot - 3, 3, 3, '#b0a898'), R(mir(doorX - 4, 3), doorBot - 3, 3, 1, '#d0c8b8'));

    // —— 匾额（几何与 buildingSignRect 一致：x=floor((w-sw)/2), y=wallTop+2）——
    if (sign) {
      const { sw, sh } = bldgSignSize(sign);
      const sx = Math.floor((w - sw) / 2);
      const sy = wallTop + 1;
      out.push(R(sx - 2, sy - 1, sw + 4, sh + 2, '#33200f'));
      out.push(R(sx - 2, sy - 1, sw + 4, 1, '#6a4a2e'));
      out.push(R(sx - 2, sy + sh, sw + 4, 1, '#1c1008'));
      out.push(R(sx, sy, sw, sh, signBg));
      out.push(R(sx, sy, sw, 1, '#f0d878'));
      out.push(R(sx, sy + sh - 1, sw, 1, tintHex(signBg, 0.68)));
      out.push(R(sx, sy, 1, sh, '#f4e2a0'));
      out.push(R(sx + sw - 1, sy, 1, sh, tintHex(signBg, 0.62)));
      out.push(R(sx + 1, sy + 1, 2, 1, PAL.signInk), R(sx + 1, sy + 1, 1, 2, PAL.signInk));
      out.push(R(sx + sw - 3, sy + 1, 2, 1, PAL.signInk), R(sx + sw - 2, sy + 1, 1, 2, PAL.signInk));
      out.push(R(sx + 1, sy + sh - 3, 2, 1, PAL.signInk), R(sx + 1, sy + sh - 2, 1, 2, PAL.signInk));
      out.push(R(sx + sw - 3, sy + sh - 3, 2, 1, PAL.signInk), R(sx + sw - 2, sy + sh - 2, 1, 2, PAL.signInk));
      out.push(R(sx + 2, sy + 1, 1, sh - 2, 'rgba(255,255,255,0.22)'));
    }

    // —— 楹联 ——
    if (hasCouplet) {
      for (const cx2 of [doorX - 8, doorX + doorW + 3]) {
        const cy0 = plasterTop + 11, cy1 = wallBottom - 2;
        out.push(R(cx2, cy0, 5, cy1 - cy0, '#b02e24'));
        out.push(R(cx2, cy0, 1, cy1 - cy0, '#d0453a'));
        out.push(R(cx2 + 4, cy0, 1, cy1 - cy0, '#8a221c'));
        out.push(R(cx2, cy0, 5, 1, '#e8c96a'), R(cx2, cy0 + 1, 5, 1, '#8a221c'));
        out.push(R(cx2, cy1 - 1, 5, 1, '#8a221c'));
        for (let yy = cy0 + 3; yy < cy1 - 3; yy += 4) {
          out.push(R(cx2 + 2, yy, 1, 2, CN.gold), R(cx2 + 1, yy + 1, 3, 1, CN.gold));
        }
      }
    }

    // —— 台基 + 踏跺 + 贴地阴影（含右侧退去的厚度面）——
    out.push(R(-2, wallBottom, w + 4, 5, '#b8b0a2'));
    out.push(R(-2, wallBottom, w + 4, 1, '#d6cfc0'));
    out.push(R(-2, wallBottom + 1, w + 4, 2, '#aca496'));
    out.push(R(-2, wallBottom + 3, w + 4, 1, '#8e8678'));
    out.push(R(-2, wallBottom + 4, w + 4, 1, '#6c6456'));
    for (let bx = 2; bx < w - 2; bx += 9) out.push(R(bx, wallBottom + 1, 1, 2, '#9a9284'));
    out.push(R(doorX - 4, wallBottom + 3, doorW + 8, 2, '#c6beae'), R(doorX - 4, wallBottom + 3, doorW + 8, 1, '#e2dacc'));
    out.push(R(doorX - 6, wallBottom + 5, doorW + 12, 2, '#b2aa9a'), R(doorX - 6, wallBottom + 5, doorW + 12, 1, '#d0c8b8'));
    out.push(R(doorX - 6, wallBottom + 6, doorW + 12, 1, '#7a7264'));
    out.push(R(-4, wallBottom + 7, w + 8, 2, 'rgba(0,0,0,0.30)'));
    for (let i = 0; i < S + 2; i++) {
      const y = wallBottom + 6 - Math.round(D * (i / (S + 1)));
      out.push(R(w + 1 + i, y, 1, 2, 'rgba(0,0,0,0.26)'));
    }

    // —— 门前陈设（花盆 / 酒坛 / 水缸）——
    const propAt = (px, kind) => {
      const py = wallBottom;
      if (kind === 0) {
        out.push(R(px, py - 5, 6, 5, '#b06a42'), R(px, py - 5, 6, 1, '#d08a5a'), R(px + 5, py - 5, 1, 5, '#8a4e2e'));
        out.push(R(px, py - 1, 6, 1, '#8a4e2e'));
        out.push(R(px + 1, py - 8, 4, 3, '#4a7a38'), R(px, py - 7, 6, 2, '#4a7a38'));
        out.push(R(px + 1, py - 8, 2, 1, '#6aa04e'), R(px + 2, py - 6, 1, 1, '#3a642c'));
        out.push(R(px + 1, py - 9, 1, 1, '#e87a8a'), R(px + 4, py - 9, 1, 1, '#e8c04a'));
      } else if (kind === 1) {
        out.push(R(px, py - 6, 8, 6, '#7a5434'), R(px + 1, py - 8, 6, 2, '#7a5434'));
        out.push(R(px, py - 6, 1, 6, '#9a7048'), R(px + 7, py - 6, 1, 6, '#5a3c22'));
        out.push(R(px + 2, py - 8, 4, 1, '#b23a2e'), R(px + 2, py - 8, 1, 1, '#d2553f'));
        out.push(R(px + 1, py - 7, 6, 1, '#d8b34a'));
        out.push(R(px + 2, py - 4, 4, 1, '#5a3c22'));
      } else {
        out.push(R(px, py - 6, 7, 6, '#5e6a78'), R(px, py - 6, 1, 6, '#7e8a98'), R(px + 6, py - 6, 1, 6, '#46505c'));
        out.push(R(px, py - 7, 7, 1, '#8a94a2'), R(px + 1, py - 7, 5, 1, '#3e6a8a'));
        out.push(R(px + 1, py - 7, 3, 1, '#6aa0c0'));
        out.push(R(px, py - 1, 7, 1, '#3a424c'));
      }
    };
    const pL = doorX - 23;
    const pR = doorX + doorW + 14;
    if (pL >= 4 && pL + 7 <= doorX - (hasCouplet ? 10 : 2)) propAt(pL, propKind);
    if (pR + 7 <= w - 4 && pR >= doorX + doorW + (hasCouplet ? 9 : 2)) propAt(pR, propKind === 0 ? 2 : propKind);

    // —— 檐下灯笼（挂在檐角外侧，不遮窗） ——
    const lantern = (lx0, ly0) => {
      out.push(R(lx0 + 2, ly0 - 4, 1, 4, '#2e2014'));
      out.push(R(lx0, ly0, 5, 1, '#3a2416'));
      out.push(R(lx0, ly0 + 1, 5, 6, CN.red));
      out.push(R(lx0, ly0 + 1, 1, 6, CN.redHi));
      out.push(R(lx0 + 4, ly0 + 1, 1, 6, CN.redDk));
      out.push(R(lx0 + 1, ly0 + 2, 1, 4, '#ee8a60'));
      out.push(R(lx0, ly0 + 7, 5, 1, CN.gold));
      out.push(R(lx0 + 1, ly0 + 8, 3, 1, '#3a2416'));
      out.push(R(lx0 + 2, ly0 + 9, 1, 3, CN.red));
      out.push(R(lx0 + 1, ly0 + 12, 3, 1, CN.redDk));
      out.push(R(lx0 - 1, ly0, 7, 8, 'rgba(255,190,90,0.10)'));
    };
    if (hasLantern) {
      lantern(-8, wallTop + 2);
      // 右侧灯笼改挂在右侧退檐下（不挡侧面墙）
      if (!(shop && hasCloth)) lantern(w + S, wallTop - 4);
    }
    // —— 檐下布幌子（挂在右侧檐角）——
    if (shop && hasCloth) {
      const bx0 = w + S - 1, by0 = wallTop + 1;
      out.push(R(w + S - 2, by0 - 2, 9, 1, '#3a2416'));
      out.push(R(bx0 + 1, by0, 7, 15, CLO));
      out.push(R(bx0 + 1, by0, 1, 15, tintHex(CLO, 1.35)));
      out.push(R(bx0 + 7, by0, 1, 15, tintHex(CLO, 0.7)));
      out.push(R(bx0 + 1, by0, 7, 1, tintHex(CLO, 0.7)));
      out.push(R(bx0 + 1, by0 + 5, 7, 2, '#ece4d0'));
      out.push(R(bx0 + 1, by0 + 11, 7, 1, tintHex(CLO, 0.7)));
      out.push(R(bx0 + 2, by0 + 15, 1, 2, '#ece4d0'), R(bx0 + 4, by0 + 15, 1, 2, '#ece4d0'), R(bx0 + 6, by0 + 15, 1, 2, '#ece4d0'));
      out.push(R(bx0 + 3, by0 + 3, 3, 2, '#ece4d0'), R(bx0 + 4, by0 + 3, 1, 2, CLO));
    }

    // —— 酒旗幡（立于左侧）——
    if (banner) {
      const px = -16;
      out.push(R(px, wallTop - 6, 2, G.wallSpan + 6, '#4a3826'));
      out.push(R(px, wallTop - 6, 1, G.wallSpan + 6, '#6a5238'));
      out.push(R(px - 2, wallTop - 7, 7, 1, '#4a3826'));
      out.push(R(px + 2, wallTop - 6, 9, 2, '#4a3826'));
      out.push(R(px + 4, wallTop - 4, 8, 14, PAL.bannerCloth));
      out.push(R(px + 4, wallTop - 4, 8, 1, PAL.bannerRed));
      out.push(R(px + 4, wallTop - 4, 1, 14, PAL.bannerRed), R(px + 11, wallTop - 4, 1, 14, PAL.bannerRed));
      out.push(R(px + 4, wallTop + 9, 8, 1, PAL.bannerRed));
      out.push(R(px + 5, wallTop + 10, 2, 2, PAL.bannerRed), R(px + 9, wallTop + 10, 2, 2, PAL.bannerRed));
      out.push(R(px + 7, wallTop, 2, 6, PAL.bannerRed));
      out.push(R(px + 7, wallTop + 1, 1, 4, PAL.bannerCloth));
    }
  }

  // —— 组装：先右侧厚度面 → 正面 → 再盖屋顶（檐口压住墙顶）——
  if (G.two) {
    sideWallUpper(G.upperBottom);
    sideWallLower(G.wallTop);
    lowerStory(G.wallTop);
    upperStory(G.upperBottom);
    skirtRoof(G.skirtTop, G.R1);
    roofMain(0, ridgeW, w + 14, G.R0, false);
  } else {
    sideWallLower(G.wallTop);
    lowerStory(G.wallTop);
    roofMain(0, ridgeW, eaveW, G.R, roofStyle === 0);
  }

  // —— 风化层（确定性）：屋顶苔藓 / 檐下水渍 / 墙根泥痕 ——
  if (cfg.weather !== false) {
    const mossN = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < mossN; i++) {
      const mx = 4 + Math.floor(rnd() * Math.max(4, w - 10));
      const my = 4 + Math.floor(rnd() * Math.max(2, roofH - 6));
      out.push(R(mx, my, 2 + Math.floor(rnd() * 3), 1, rnd() > 0.5 ? '#5a7a48' : '#49663c'));
      if (rnd() > 0.6) out.push(R(mx + 1, my + 1, 2, 1, '#41603a'));
    }
    const streakN = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < streakN; i++) {
      const sx2 = 6 + Math.floor(rnd() * Math.max(4, w - 14));
      const sy2 = roofH + 8 + Math.floor(rnd() * 4);
      const ln = 5 + Math.floor(rnd() * 8);
      out.push(R(sx2, sy2, 1, ln, 'rgba(58,48,34,0.28)'));
      if (rnd() > 0.5) out.push(R(sx2 + 1, sy2 + 2, 1, Math.max(2, ln - 4), 'rgba(58,48,34,0.18)'));
    }
    for (let i = 0; i < 4; i++) {
      const bx2 = Math.floor(rnd() * Math.max(4, w - 8));
      out.push(R(bx2, h - 3 + Math.floor(rnd() * 2), 4 + Math.floor(rnd() * 5), 2, 'rgba(84,72,52,0.30)'));
    }
  }
  return out.filter(Boolean);
}

/* ================= v0.12.0 傲来海滨 ================= */

/* ================= v0.17.0 花果山山地 tile 与树木 ================= */

// 山岩 tile（16×16）：灰棕岩体 + 裂纹 + 苔点 + 棱线高光
export function paintRockTile(seed, edges) {
  const out = [R(0, 0, 16, 16, PAL.rockDeep)];
  const rnd = seeded(seed + 11);
  // 安静的暗岩底：大面积近纯色 + 极稀疏细节（远观为整块山体，近看才有岩质）
  // 六成格子近乎纯暗（1-2 个极淡斑），三成一块低调小石，一成碎石堆
  const tier = seed % 10;
  if (tier < 6) {
    // 近纯暗底：极淡色斑（几乎融入底色，消除平铺节奏）
    const n = 1 + Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) {
      out.push(R(Math.floor(rnd() * 13), Math.floor(rnd() * 13), 3 + Math.floor(rnd() * 4), 2 + Math.floor(rnd() * 3), rnd() > 0.5 ? '#48413a' : '#403a32'));
    }
  } else if (tier < 9) {
    // 单块小石：5-7px，弱高光（不再满格铺）
    const bw = 5 + Math.floor(rnd() * 3), bh = 4 + Math.floor(rnd() * 3);
    const bx = 1 + Math.floor(rnd() * (16 - bw - 1)), by = 1 + Math.floor(rnd() * (16 - bh - 1));
    out.push(R(bx + 1, by + 1, bw, bh, '#3c352c'));
    out.push(R(bx, by, bw, bh, PAL.rockBase));
    out.push(R(bx, by, bw, 1, PAL.rockHi));
    out.push(R(bx, by, 1, bh, PAL.rockHi));
    out.push(R(bx + bw - 1, by + 1, 1, bh - 1, PAL.rockDark));
    if (rnd() > 0.5) out.push(R(bx + 2, by + 2, 1, Math.max(1, bh - 4), PAL.rockCrack));
    if (rnd() > 0.5) out.push(R(bx + 1, by + bh - 2, 2, 1, '#44602c'));
  } else {
    // 碎石堆：3-4 粒岩屑
    for (let i = 0; i < 4; i++) {
      out.push(R(1 + Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 12), 2 + Math.floor(rnd() * 2), 1 + Math.floor(rnd() * 2), rnd() > 0.5 ? PAL.rockDark : PAL.rockBase));
    }
    if (rnd() > 0.6) out.push(R(2 + Math.floor(rnd() * 10), 2 + Math.floor(rnd() * 10), 2, 1, '#3e5a28'));
  }
  // 草缘侵扰（相邻草地时）
  if (edges) {
    const G1 = '#5e7a3e', G2 = '#4e6832';
    if (edges.n) { out.push(R(0, 0, 16, 1, G1)); for (let i = 0; i < 5; i++) out.push(R(Math.floor(rnd() * 14), 1, 2, 1, G2)); }
    if (edges.s) { out.push(R(0, 15, 16, 1, G2)); for (let i = 0; i < 5; i++) out.push(R(Math.floor(rnd() * 14), 14, 2, 1, G1)); }
    if (edges.w) { out.push(R(0, 0, 1, 16, '#567238')); for (let i = 0; i < 4; i++) out.push(R(1, Math.floor(rnd() * 14), 1, 2, G2)); }
    if (edges.e) { out.push(R(15, 0, 1, 16, '#567238')); for (let i = 0; i < 4; i++) out.push(R(14, Math.floor(rnd() * 14), 1, 2, G2)); }
  }
  return out;
}

// 山径 tile（16×16）：黄土 + 碎石 + 车辙
export function paintTrailTile(seed, edges) {
  const out = [R(0, 0, 16, 16, PAL.trailBase)];
  const rnd = seeded(seed + 17);
  // 深浅土斑（jagged）
  for (let i = 0; i < 3; i++) {
    const bx = Math.floor(rnd() * 12), by = Math.floor(rnd() * 12);
    out.push(R(bx, by, 3 + Math.floor(rnd() * 4), 2 + Math.floor(rnd() * 3), rnd() > 0.5 ? PAL.trailDark : PAL.trailHi));
  }
  // 车辙（两道浅压痕）
  out.push(R(3, 2, 1, 12, 'rgba(110,98,80,0.35)'), R(12, 2, 1, 12, 'rgba(110,98,80,0.35)'));
  // 碎石
  for (let i = 0; i < 4; i++) {
    const sx = 1 + Math.floor(rnd() * 13), sy = 1 + Math.floor(rnd() * 13);
    out.push(R(sx, sy, 2, 1, '#8e8068'), R(sx, sy + 1, 1, 1, '#6e6250'));
  }
  noise(out, 0, 0, 16, 16, [PAL.trailDark, PAL.trailHi], 14, seed + 3);
  // 草缘侵扰（相邻草地时）
  if (edges) {
    const G1 = '#5e7a3e', G2 = '#4e6832';
    if (edges.n) { for (let i = 0; i < 6; i++) out.push(R(Math.floor(rnd() * 15), 0, 1 + Math.floor(rnd() * 2), 2, i % 2 ? G1 : G2)); }
    if (edges.s) { for (let i = 0; i < 6; i++) out.push(R(Math.floor(rnd() * 15), 14, 1 + Math.floor(rnd() * 2), 2, i % 2 ? G1 : G2)); }
    if (edges.w) { for (let i = 0; i < 5; i++) out.push(R(0, Math.floor(rnd() * 14), 2, 1 + Math.floor(rnd() * 2), i % 2 ? G1 : G2)); }
    if (edges.e) { for (let i = 0; i < 5; i++) out.push(R(14, Math.floor(rnd() * 14), 2, 1 + Math.floor(rnd() * 2), i % 2 ? G1 : G2)); }
  }
  return out;
}

// 沙洲 tile（16×16）：暖沙底 + 风蚀波纹 + 贝壳小石
export function paintSandTile(seed) {
  // 沙洲 v2：大面积纯沙底 + 细碎沙点（远观干净暖面），稀疏短划波纹 + 罕见贝壳
  const out = [R(0, 0, 16, 16, PAL.sand)];
  const rnd = seeded(seed);
  // 细沙噪声点（小而稀，双色）
  noise(out, 0, 0, 16, 16, [PAL.sandDark, PAL.sandHi], 9, seed + 2);
  // 风蚀短划（1-2 道，3-4px 细线，位置随机）
  const n = 1 + Math.floor(rnd() * 2);
  for (let i = 0; i < n; i++) {
    const wx = Math.floor(rnd() * 12), wy = 2 + Math.floor(rnd() * 12);
    out.push(R(wx, wy, 3 + Math.floor(rnd() * 2), 1, rnd() > 0.5 ? PAL.sandHi : PAL.sandDark));
  }
  // 贝壳/小石（约 1/6 格）
  if (rnd() > 0.83) {
    const sx = 2 + Math.floor(rnd() * 11), sy = 2 + Math.floor(rnd() * 11);
    out.push(R(sx, sy, 1, 1, rnd() > 0.5 ? '#d8c8a8' : '#a8927a'));
    if (rnd() > 0.5) out.push(R(sx + 1, sy, 1, 1, '#c8b490'));
  }
  return out;
}

// 椰树（18×46，锚点底部中点）：弯干两折 + 放射椰叶 + 椰果
export function paintPalmTree(seed) {
  const out = [];
  const rnd = seeded(seed);
  const T = PAL.palmTrunk, Td = PAL.palmTrunkDark, Th = '#a08058';
  const L = PAL.palm, Ld = PAL.palmDark, Lh = PAL.palmHi;
  // 弯干（底粗顶细，三段折）
  const bend = rnd() > 0.5 ? 1 : -1;
  out.push(R(7, 24, 4, 22, T));
  out.push(R(7, 24, 1, 22, Td), R(9, 24, 1, 22, Th));
  out.push(R(6 + (bend > 0 ? 2 : 0), 14, 4, 10, T));
  out.push(R(7 + (bend > 0 ? 2 : 0), 14, 1, 10, Td));
  out.push(R(6 + (bend > 0 ? 3 : -1), 8, 4, 7, T));
  // 干身节疤
  out.push(R(8, 30, 2, 1, Td), R(8, 36, 2, 1, Td));
  // 树冠中心
  const cx = 8 + (bend > 0 ? 3 : -1);
  out.push(R(cx, 6, 4, 3, Ld));
  // 放射椰叶（左右各三片 + 上两片，锯齿缘）
  const frond = (fx, fy, fw, fh, col, hi) => {
    out.push(R(fx, fy, fw, fh, col));
    out.push(R(fx, fy, fw, 1, hi));
    for (let i = 1; i < fw; i += 3) out.push(R(fx + i, fy + fh, 1, 2, col));
  };
  frond(cx - 8, 5, 8, 3, L, Lh);          // 左上
  frond(cx + 4, 5, 8, 3, L, Lh);          // 右上
  frond(cx - 9, 9, 8, 3, Ld, L);          // 左
  frond(cx + 5, 9, 8, 3, Ld, L);          // 右
  frond(cx - 6, 13, 5, 2, Ld, L);         // 左下垂
  frond(cx + 3, 13, 5, 2, Ld, L);         // 右下垂
  // 椰果两三颗
  out.push(R(cx - 1, 10, 2, 2, PAL.coconut), R(cx + 2, 10, 2, 2, PAL.coconut), R(cx + 1, 12, 2, 2, PAL.coconut));
  // 椰果高光 + 落地老叶
  out.push(R(cx - 1, 10, 1, 1, Lh), R(cx + 2, 10, 1, 1, Lh));
  out.push(R(2 + Math.floor(rnd() * 3), 45, 6, 1, Ld), R(1 + Math.floor(rnd() * 3), 46, 3, 1, Ld));
  return out;
}

// 傲来沙径 tile（16×16）：沙底 + 浅缝石板，与沙洲融合
export function paintSandRoadTile(seed) {
  const out = [R(0, 0, 16, 16, PAL.sand)];
  const rnd = seeded(seed);
  // 两行浅石板（错缝，色差小）
  const rows = [[0, 8, 0], [8, 8, 5]];
  for (const [ry, rh, off] of rows) {
    for (let sx = -off; sx < 16; sx += 6) {
      const x0 = Math.max(0, sx), w2 = Math.min(5, 16 - x0);
      if (w2 <= 0) continue;
      out.push(R(x0, ry, w2, rh, rnd() > 0.6 ? PAL.sandHi : PAL.sand));
      out.push(R(x0, ry + rh - 1, w2, 1, PAL.sandDark));
    }
  }
  // 顶行受光
  out.push(R(0, 0, 16, 1, PAL.sandHi));
  return out;
}

// 铁砧（铁匠铺门口陈设，18×14，锚点底部中心）
export function paintAnvil() {
  const out = [];
  const T1 = '#3e4450', T2 = '#565e6c', T3 = '#2a303a';
  // 砧面（带高光斜角）
  out.push(R(2, 3, 14, 3, T2), R(2, 3, 14, 1, '#6e7684'));
  out.push(R(4, 2, 8, 1, T2), R(1, 6, 4, 2, T1), R(13, 6, 4, 2, T1));
  // 砧颈与基座
  out.push(R(7, 8, 4, 2, T3));
  out.push(R(4, 10, 10, 3, T1), R(4, 10, 10, 1, T2));
  out.push(R(2, 13, 14, 1, T3));
  // 旁边小锤
  out.push(R(15, 9, 3, 2, '#6e5232'), R(16, 11, 2, 3, '#8a6a44'));
  return out;
}

// 松树（20×40）：三角塔形松针三层 + 鳞状树干 —— 花果山标志性林木
export function paintPineTree(seed) {
  const out = [];
  const C1 = PAL.leafPine, C2 = PAL.leafPineDark, C3 = PAL.leafPineHi;
  const rnd = seeded(seed + 23);
  // 三层塔冠（上窄下宽，锯齿缘）
  out.push(R(8, 0, 4, 3, C2), R(7, 3, 6, 4, C1));
  out.push(R(5, 7, 10, 5, C1), R(5, 7, 10, 1, C3));
  out.push(R(3, 12, 14, 6, C1), R(3, 12, 14, 1, C3));
  out.push(R(1, 18, 18, 7, C1), R(1, 18, 18, 1, C3), R(1, 24, 18, 1, C2));
  // 松针笔触（短横斜刺）
  for (let i = 0; i < 10; i++) {
    const nx = 2 + Math.floor(rnd() * 15), ny = 4 + Math.floor(rnd() * 19);
    out.push(R(nx, ny, 2, 1, rnd() > 0.5 ? C3 : C2));
  }
  // 鳞状树干（两段 + 鳞纹）
  out.push(R(8, 25, 4, 6, PAL.trunk), R(8, 25, 1, 6, PAL.trunkHi));
  out.push(R(7, 31, 6, 8, PAL.trunkDark), R(7, 31, 1, 8, PAL.trunk));
  out.push(R(8, 27, 2, 1, PAL.trunkDark), R(9, 33, 2, 1, PAL.trunkDark), R(8, 36, 2, 1, '#3a2c18'));
  // 根部
  out.push(R(5, 38, 10, 2, PAL.trunkDark), R(4, 39, 3, 1, '#3a2c18'), R(13, 39, 3, 1, '#3a2c18'));
  return out;
}

// 蟠桃树（20×38）：圆冠粉花 + 桃果点缀 —— 山顶蟠桃林
export function paintPeachTree(seed) {
  const out = [];
  const B1 = PAL.peachBloom, B2 = PAL.peachBloomDark, B3 = '#f2c4ce';
  const rnd = seeded(seed + 29);
  // 圆冠（两团）
  out.push(R(4, 2, 12, 8, B2), R(2, 6, 16, 9, B2));
  out.push(R(4, 3, 10, 5, B1), R(3, 7, 13, 6, B1));
  // 花斑高光
  for (let i = 0; i < 8; i++) {
    const fx = 3 + Math.floor(rnd() * 13), fy = 3 + Math.floor(rnd() * 11);
    out.push(R(fx, fy, 2, 1, rnd() > 0.4 ? B3 : B2));
  }
  // 桃果（粉里透红）
  for (const [px, py] of [[5, 10], [12, 5], [15, 12], [8, 13]]) {
    out.push(R(px, py, 3, 3, PAL.peachFruit), R(px + 1, py, 1, 1, '#ffd8c0'));
  }
  // 树干
  out.push(R(8, 15, 4, 16, PAL.trunk), R(8, 15, 1, 16, PAL.trunkHi), R(11, 15, 1, 16, PAL.trunkDark));
  out.push(R(6, 22, 2, 3, PAL.trunkDark), R(12, 24, 2, 4, PAL.trunkDark)); // 分枝
  out.push(R(6, 31, 8, 2, PAL.trunkDark), R(5, 33, 10, 2, '#4a3a22'));   // 根部
  return out;
}

// 水帘洞洞口（16×12）：黑洞 + 岩檐垂草 —— 叠在山岩 tile 上
export function paintCaveHole() {
  return [
    R(0, 0, 16, 3, PAL.rockDark),
    R(0, 3, 16, 9, '#1a140c'),
    R(2, 3, 12, 8, '#241c12'),
    R(4, 4, 8, 6, '#141008'),
    R(1, 2, 3, 1, '#4e6832'), R(12, 2, 3, 1, '#3e5a28'),
    R(0, 11, 16, 1, PAL.rockCrack),
  ];
}

// 山石（14×10）：圆润巨石 + 苔藓 —— 花果山裸岩（区别于长安太湖石 rockery）
export function paintBoulder(seed) {
  const out = [];
  const rnd = seeded(seed + 41);
  const bx = 1 + Math.floor(rnd() * 2), by = 2 + Math.floor(rnd() * 2);
  const bw = 10 + Math.floor(rnd() * 3), bh = 6 + Math.floor(rnd() * 2);
  out.push(R(bx, by, bw, bh, PAL.rockBase));
  out.push(R(bx + 1, by, bw - 2, 2, PAL.rockHi));
  out.push(R(bx, by, 2, bh, PAL.rockHi));
  out.push(R(bx + bw - 2, by + 1, 2, bh - 1, PAL.rockDark));
  out.push(R(bx + 1, by + bh - 1, bw - 2, 1, PAL.rockDark));
  out.push(R(bx, by, 1, 1, PAL.rockDeep), R(bx + bw - 1, by, 1, 1, PAL.rockDeep));
  out.push(R(bx + 3 + Math.floor(rnd() * 2), by + 3, 1, 2, PAL.rockCrack));
  if (rnd() > 0.3) out.push(R(bx + 2, by + bh - 2, 3, 1, '#4e6832'));
  out.push(R(bx + 1, by + bh, bw, 1, 'rgba(0,0,0,0.25)'));
  return out;
}

// 漂木（傲来沙滩）：风化浮木半埋沙中（14×8，锚点底部中心）
export function paintDriftwood(seed) {
  const rnd = seeded(seed);
  const W1 = '#8a6e4e', W2 = '#6e5638', W3 = '#a8865e';
  const out = [];
  const dir = rnd() > 0.5 ? 1 : -1;
  out.push(R(1, 3, 9, 3, W1));
  out.push(R(9, 2, 5, 3, W2));
  out.push(R(1, 3, 9, 1, W3));
  out.push(R(9, 2, 5, 1, '#b89a70'));
  out.push(R(4 + (dir > 0 ? 0 : 1), 3, 1, 3, W2), R(11, 2, 1, 3, '#5c4830'));
  if (dir > 0) out.push(R(3, 1, 3, 2, W2)); else out.push(R(8, 1, 3, 2, W2));
  out.push(R(1, 6, 13, 1, 'rgba(90,74,50,0.35)'));
  return out;
}
