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
  // 稀有小花
  if (rnd() > 0.8) {
    const fx = 2 + Math.floor(rnd() * 11), fy = 3 + Math.floor(rnd() * 10);
    out.push(R(fx, fy, 1, 1, rnd() > 0.5 ? '#e8e0d0' : '#d8b04a'));
  }
  return out;
}

export function paintStoneTile(seed, edges) {
  const rnd = seeded(seed + 3);
  const out = [R(0, 0, 16, 16, PAL.stoneRoad)];
  // 两行石板，第二行错缝；石板四角 1px 切角（圆润感）
  const rows = [[0, 8, 0], [8, 8, 4]];
  for (const [ry, rh, off] of rows) {
    for (let sx = -off; sx < 16; sx += 7) {
      const x0 = Math.max(0, sx);
      const w2 = Math.min(6, 16 - x0);
      if (w2 <= 0) continue;
      const shade = rnd();
      if (shade > 0.72) out.push(R(x0, ry, w2, rh, PAL.stoneRoadHi));
      else if (shade < 0.22) out.push(R(x0, ry, w2, rh, PAL.stoneRoadDark));
      out.push(R(x0, ry, w2, 1, PAL.stoneRoadHi));
      if (x0 > 0) out.push(R(x0, ry, 1, 1, PAL.stoneRoadEdge));
      if (x0 + w2 < 16) out.push(R(x0 + w2 - 1, ry, 1, 1, PAL.stoneRoadEdge));
    }
    out.push(R(0, ry + rh - 1, 16, 1, PAL.stoneRoadEdge));
    // 石缝苔藓点
    for (let i = 0; i < 2; i++) {
      const mx = Math.floor(rnd() * 15);
      if (rnd() > 0.5) out.push(R(mx, ry + rh - 1, 1, 1, PAL.moss));
    }
  }
  noise(out, 0, 0, 16, 16, [PAL.stoneRoadDark, PAL.stoneRoadHi], 8, seed + 3);
  // 草缘过渡（邻接草地的方向：草皮咬进石板边缘）
  if (edges) {
    const fringe = (side, bx, by, bw, bh) => {
      out.push(R(bx, by, bw, bh, PAL.grass));
      const rnd2 = seeded(seed + (side === 'n' ? 1 : side === 's' ? 2 : side === 'w' ? 3 : 4));
      if (side === 'n' || side === 's') {
        for (let x = 0; x < 16; x += 2) if (rnd2() > 0.45) out.push(R(x, side === 'n' ? by + bh : by - 1, 2, 1, PAL.grass));
      } else {
        for (let y = 0; y < 16; y += 2) if (rnd2() > 0.45) out.push(R(side === 'w' ? bx + bw : bx - 1, y, 1, 2, PAL.grass));
      }
      for (let i = 0; i < 3; i++) {
        const tx = side === 'n' || side === 's' ? 2 + Math.floor(rnd2() * 12) : side === 'w' ? bx + 1 : bx + bw - 2;
        const ty = side === 'n' || side === 's' ? (side === 'n' ? by + 1 : by + bh - 2) : 2 + Math.floor(rnd2() * 12);
        out.push(R(tx, ty, 1, 1, '#86a45a'));
      }
    };
    if (edges.n) fringe('n', 0, 0, 16, 2);
    if (edges.s) fringe('s', 0, 14, 16, 2);
    if (edges.w) fringe('w', 0, 0, 2, 16);
    if (edges.e) fringe('e', 14, 0, 2, 16);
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
  const out = [];
  // 石台基座
  out.push(R(4, 36, 56, 14, PAL.wallBrick));
  out.push(R(4, 36, 56, 2, PAL.wallBrickHi));
  out.push(R(4, 48, 56, 2, PAL.wallBase));
  for (let bx = 8; bx < 60; bx += 12) out.push(R(bx, 40, 1, 8, PAL.wallBrickDark));
  out.push(R(6, 34, 52, 3, PAL.stoneRoad));
  out.push(R(6, 34, 52, 1, PAL.stoneRoadHi));
  // 四柱
  for (const px of [6, 50]) {
    out.push(R(px, 12, 5, 22, PAL.woodRed));
    out.push(R(px, 12, 2, 22, PAL.woodRedHi));
    out.push(R(px + 3, 12, 2, 22, PAL.woodRedDark));
  }
  // 大屋顶
  out.push(R(0, 4, 64, 3, PAL.roofRidge));
  out.push(...roofRows(2, 7, 60, 3, PAL));
  out.push(R(0, 16, 64, 1, PAL.roofTileDark));
  // 檐下枋
  out.push(R(4, 17, 56, 3, PAL.woodRedDark));
  // 招牌「比武台」底
  out.push(R(22, 18, 20, 8, PAL.signGold));
  out.push(R(22, 18, 20, 1, '#f0d878'));
  out.push(R(22, 25, 20, 1, PAL.signInk));
  // 贴地阴影
  out.push(R(2, 50, 60, 2, 'rgba(0,0,0,0.25)'));
  return out;
}

// 长安门楼（横跨御街，128×112，锚点底部中心）：砖墩台 + 券门 + 城楼 + 金字匾额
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
  noise(out, 0, 64, W, H - 64, [PAL.wallBrickDark, PAL.wallBrickHi], 90, 88);
  // 券门（居中，宽 44，拱顶）
  const dx0 = 42, dw = 44;
  out.push(R(dx0, 76, dw, H - 76, '#241c14'));
  out.push(R(dx0 + 2, 76, dw - 4, H - 76, '#352a1e'));
  // 拱顶阶梯
  out.push(R(dx0 + 6, 72, dw - 12, 4, '#352a1e'));
  out.push(R(dx0 + 12, 68, dw - 24, 4, '#352a1e'));
  out.push(R(dx0 + 18, 64, dw - 36, 4, '#352a1e'));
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

// 匾额几何（供浏览器端 fillText 金字定位；与 paintBuilding 内部公式保持一致）
export function buildingSignRect(cfg) {
  const sw = Math.max(16, cfg.sign.length * 10 + 6);
  return { x: Math.floor((cfg.w - sw) / 2), y: cfg.roofH + 11, w: sw, h: 9 }; // 与 paintBuilding v2 匾额位置一致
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

// 中式坡顶建筑：参数化生成。footprint 单位像素；门朝南。
// cfg: { w, h(墙高), roofH, roofType: 'gable'|'hip', wall:'#', sign:'客栈', signBg:'#', twoStory }
// 中式坡顶建筑 v2：参数化生成。footprint 单位像素；门朝南。
// 手法：瓦当檐口 / 斗拱示意 / 木骨框架 / 墙裙线脚 / 步步锦格窗 / 门簪门枕石 / 匾额回纹角 / 燕尾酒旗。
// cfg: { w, h(墙高), roofH, sign:'客栈', signBg:'#', banner }
export function paintBuilding(cfg) {
  const { w, h, roofH = 12, sign = '', signBg = PAL.signGold, banner = false } = cfg;
  const x0 = 0;
  const out = [];

  // —— 屋顶：正脊 + 高鸱吻 + 瓦垄 + 檐口瓦当 ——
  out.push(R(x0 - 2, 0, w + 4, 3, PAL.roofRidge));
  out.push(R(x0 - 2, 0, w + 4, 1, PAL.roofTileHi));
  out.push(R(x0 - 4, -4, 2, 6, PAL.roofRidge), R(x0 + w + 2, -4, 2, 6, PAL.roofRidge)); // 鸱吻加高
  out.push(R(x0 - 4, -4, 1, 3, PAL.roofTileHi), R(x0 + w + 3, -4, 1, 3, PAL.roofTileHi));
  out.push(R(x0 - 4, 1, 1, 2, PAL.roofTileHi), R(x0 + w + 3, 1, 1, 2, PAL.roofTileHi)); // 吻钩
  out.push(...roofRows(x0 - 4, 3, w + 8, Math.max(1, Math.floor((roofH - 2) / 3)), PAL));
  // 瓦垄（竖向暗线，每 3px 一垄）
  for (let rx = x0 - 3; rx < x0 + w + 4; rx += 3) {
    out.push(R(rx, 4, 1, Math.max(1, roofH - 3), PAL.roofTileDark));
  }
  out.push(R(x0 - 4, roofH - 1, w + 8, 1, PAL.roofTileDark));
  out.push(R(x0 - 5, roofH, w + 10, 2, PAL.roofTileDark));
  out.push(R(x0 - 5, roofH + 1, w + 10, 1, PAL.roofRidge));
  // 檐口瓦当（一排间隔金钉）
  for (let dx = x0 - 4; dx < x0 + w + 5; dx += 3) {
    out.push(R(dx, roofH + 2, 2, 1, PAL.hiltGold));
  }

  // —— 檐下：阴影带 + 横枋 + 斗拱示意 ——
  out.push(R(x0 - 2, roofH + 3, w + 4, 1, '#221a10'));
  out.push(R(x0 - 2, roofH + 4, w + 4, 3, PAL.timberDark));
  out.push(R(x0 - 2, roofH + 4, w + 4, 1, PAL.timberHi));
  for (let dx = x0 + 1; dx < x0 + w - 2; dx += 4) {   // 一排小斗托檐
    out.push(R(dx, roofH + 7, 2, 2, PAL.timberDark), R(dx, roofH + 7, 1, 1, PAL.timberHi));
  }

  // —— 墙体：白灰 + 受光顶行 + 木骨框架 + 墙裙 ——
  const wallY = roofH + 9;
  const wallH = h - 2;
  out.push(R(x0, wallY, w, wallH, PAL.wallPlaster));
  noise(out, x0, wallY, w, wallH, [PAL.wallPlasterDark], Math.floor(w * wallH / 48), 1234);
  out.push(R(x0, wallY, w, 1, '#fdf8ea'));             // 受光顶行
  // 木骨框架（角柱 + 按宽布中柱）
  const posts = [x0, x0 + w - 3];
  if (w >= 60) posts.push(x0 + Math.floor(w / 2) - 1);
  if (w >= 100) posts.push(x0 + Math.floor(w / 4) - 1, x0 + Math.floor(3 * w / 4) - 1);
  for (const cx of posts) {
    out.push(R(cx, wallY, 3, wallH, PAL.timberDark));
    out.push(R(cx, wallY, 1, wallH, PAL.timberHi));
    out.push(R(cx + 2, wallY, 1, wallH, '#221a10'));
  }
  out.push(R(x0, wallY + 3, w, 1, PAL.timberDark));    // 横枋
  // 墙裙（下部沉降 + 线脚）
  out.push(R(x0, wallY + wallH - 4, w, 4, PAL.wallPlasterDark));
  out.push(R(x0, wallY + wallH - 4, w, 1, '#b8ac92'));
  out.push(R(x0, wallY + wallH - 1, w, 1, '#6e6455'));

  // —— 门：门簪 + 门框 + 门枕石 ——
  const doorW = 12;
  const doorX = x0 + Math.floor((w - doorW) / 2);
  out.push(R(doorX - 3, wallY, 3, wallH, PAL.timberDark));
  out.push(R(doorX + doorW, wallY, 3, wallH, PAL.timberDark));
  out.push(R(doorX - 3, wallY, 1, wallH, PAL.timberHi));
  out.push(R(doorX + doorW, wallY, 1, wallH, '#221a10'));
  out.push(R(doorX - 1, wallY + 1, 2, 1, PAL.hiltGold), R(doorX + doorW - 1, wallY + 1, 2, 1, PAL.hiltGold)); // 门簪
  const doorTop = wallY + 6;
  const doorBottom = wallY + wallH;
  out.push(R(doorX, doorTop, doorW, doorBottom - doorTop, PAL.woodBrownDark));
  out.push(R(doorX + 1, doorTop + 1, doorW - 2, doorBottom - doorTop - 1, '#3a2c1a'));
  out.push(R(doorX + 1, doorTop + 1, doorW - 2, 1, PAL.woodBrown));
  out.push(R(doorX + Math.floor(doorW / 2), doorTop + 1, 1, doorBottom - doorTop - 2, PAL.woodBrownDark));
  for (const dy of [doorTop + 3, doorTop + 8]) {
    for (const dxx of [doorX + 2, doorX + 5, doorX + 9]) out.push(R(dxx, dy, 1, 1, PAL.hiltGold));
  }
  out.push(R(doorX - 1, doorBottom - 1, doorW + 2, 1, PAL.wallBrickDark)); // 门槛
  out.push(R(doorX - 3, doorBottom - 3, 2, 3, '#9a9284'), R(doorX - 3, doorBottom - 3, 1, 3, '#b0a898'));   // 门枕石
  out.push(R(doorX + doorW + 1, doorBottom - 3, 2, 3, '#9a9284'), R(doorX + doorW + 2, doorBottom - 3, 1, 3, '#6e6455'));
  // 门侧墙灯
  out.push(R(doorX - 3, wallY + 5, 3, 5, '#221a10'));
  out.push(R(doorX - 3, wallY + 6, 3, 3, PAL.lanternGlow));
  out.push(R(doorX + doorW, wallY + 5, 3, 5, '#221a10'));
  out.push(R(doorX + doorW, wallY + 6, 3, 3, PAL.lanternGlow));

  // —— 步步锦格窗（窗框双线 + 密棂 + 出挑窗台）——
  const winY = wallY + 6;
  for (const wx of [x0 + 6, x0 + w - 14]) {
    if (wx + 8 < doorX - 3 || wx > doorX + doorW + 3) {
      out.push(R(wx - 1, winY - 1, 10, 9, PAL.timberDark));
      out.push(R(wx, winY, 8, 7, PAL.windowDark));
      out.push(R(wx, winY, 8, 1, '#3a2c1a'));
      out.push(R(wx + 2, winY + 1, 1, 6, PAL.latticeGold), R(wx + 5, winY + 1, 1, 6, PAL.latticeGold));
      out.push(R(wx + 1, winY + 3, 6, 1, PAL.latticeGold));
      out.push(R(wx + 1, winY + 1, 1, 1, PAL.latticeGold), R(wx + 6, winY + 1, 1, 1, PAL.latticeGold));
      out.push(R(wx + 3, winY + 5, 2, 1, PAL.latticeGold));
      out.push(R(wx - 1, winY + 8, 10, 1, '#b8ac92'));
      out.push(R(wx - 1, winY + 9, 10, 1, '#6e6455'));
    }
  }

  // —— 匾额（回纹角框）——
  if (sign) {
    const sw = Math.max(16, sign.length * 10 + 6);
    const sx = x0 + Math.floor((w - sw) / 2);
    const sy = wallY + 2;
    out.push(R(sx, sy, sw, 9, signBg));
    out.push(R(sx, sy, sw, 1, '#f0d878'));
    out.push(R(sx, sy + 8, sw, 1, PAL.signInk));
    out.push(R(sx - 1, sy, 1, 9, PAL.signInk), R(sx + sw, sy, 1, 9, PAL.signInk));
    out.push(R(sx + 1, sy + 1, 2, 1, PAL.signInk), R(sx + 1, sy + 1, 1, 2, PAL.signInk));
    out.push(R(sx + sw - 3, sy + 1, 2, 1, PAL.signInk), R(sx + sw - 2, sy + 1, 1, 2, PAL.signInk));
    out.push(R(sx + 1, sy + 7, 1, 2, PAL.signInk), R(sx + 1, sy + 8, 2, 1, PAL.signInk));
    out.push(R(sx + sw - 3, sy + 8, 2, 1, PAL.signInk), R(sx + sw - 2, sy + 7, 1, 2, PAL.signInk));
    out.push(R(sx + 1, sy + 1, 1, 7, 'rgba(255,255,255,0.25)'));
  }

  // —— 酒旗幡（燕尾布 + 横杆出头）——
  if (banner) {
    out.push(R(x0 - 10, wallY - 2, 2, wallH + 2, PAL.timberDark));
    out.push(R(x0 - 10, wallY - 2, 1, wallH + 2, PAL.timberHi));
    out.push(R(x0 - 12, wallY - 3, 6, 1, PAL.timberDark));
    out.push(R(x0 - 9, wallY - 2, 9, 2, PAL.timberDark));
    out.push(R(x0 - 7, wallY, 7, 12, PAL.bannerCloth));
    out.push(R(x0 - 7, wallY, 7, 1, PAL.bannerRed));
    out.push(R(x0 - 7, wallY + 11, 3, 1, PAL.bannerRed));
    out.push(R(x0 - 4, wallY + 11, 1, 3, PAL.bannerRed), R(x0 - 2, wallY + 11, 1, 2, PAL.bannerRed));
    out.push(R(x0 - 7, wallY, 1, 12, PAL.bannerRed), R(x0 - 1, wallY, 1, 12, PAL.bannerRed));
    out.push(R(x0 - 5, wallY + 3, 3, 5, PAL.bannerRed));
    out.push(R(x0 - 4, wallY + 4, 1, 3, PAL.bannerCloth));
  }
  // 贴地阴影
  out.push(R(x0 - 3, wallY + wallH, w + 6, 2, 'rgba(0,0,0,0.3)'));
  return out;
}