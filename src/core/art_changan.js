// 长安城专属像素画师（v0.7.0「盛世长安」）
// 皇城宫阙 / 大雁塔 / 客栈酒楼 / 慈恩寺 / 大秦寺 / 镖局 / 湖心亭 / 牌坊 / 比武台 / 新地砖 / 市井装饰
// 约定：每个建筑画师输出 rects 全部落在 [0,W) × [0,H) 内，锚点 = (W/2, H) 底部中心；
// 匾额矩形以画师坐标导出（见各 *_PLAQUE 常量），由渲染层 normalize 后叠加文字。

import { R, roofRows, noise, seeded } from './pixel.js';
import { PAL } from './constants.js';

/* ===================== 新地砖 ===================== */

function grassFringe(out, seed, edges) {
  const side = (s, bx, by, bw, bh, key) => {
    out.push(R(bx, by, bw, bh, PAL.grass));
    const rnd = seeded(seed + key);
    if (s === 'n' || s === 's') {
      for (let x = 0; x < 16; x += 2) if (rnd() > 0.45) out.push(R(x, s === 'n' ? by + bh : by - 1, 2, 1, PAL.grass));
    } else {
      for (let y = 0; y < 16; y += 2) if (rnd() > 0.45) out.push(R(s === 'w' ? bx + bw : bx - 1, y, 1, 2, PAL.grass));
    }
    for (let i = 0; i < 3; i++) {
      const tx = s === 'n' || s === 's' ? 2 + Math.floor(rnd() * 12) : s === 'w' ? bx + 1 : bx + bw - 2;
      const ty = s === 'n' || s === 's' ? (s === 'n' ? by + 1 : by + bh - 2) : 2 + Math.floor(rnd() * 12);
      out.push(R(tx, ty, 1, 1, '#86a45a'));
    }
  };
  if (edges.n) side('n', 0, 0, 16, 2, 1);
  if (edges.s) side('s', 0, 14, 16, 2, 2);
  if (edges.w) side('w', 0, 0, 2, 16, 3);
  if (edges.e) side('e', 14, 0, 2, 16, 4);
}

// 市集夯土地面（16×16）
export function paintMarketTile(seed, edges) {
  const out = [R(0, 0, 16, 16, '#b29a72')];
  const rnd = seeded(seed + 7);
  for (let i = 0; i < 4; i++) {
    const bx = Math.floor(rnd() * 10), by = Math.floor(rnd() * 11);
    out.push(R(bx, by, 3 + Math.floor(rnd() * 5), 2 + Math.floor(rnd() * 3), rnd() > 0.5 ? '#a68c64' : '#bda57c'));
  }
  noise(out, 0, 0, 16, 16, ['#9c8258', '#c4ac82', '#a68c64'], 18, seed + 11);
  // 碎石与踩踏亮斑
  out.push(R(3, 4, 2, 1, '#8e7a58'), R(10, 11, 2, 1, '#8e7a58'), R(7, 8, 1, 1, '#d4be94'), R(12, 3, 1, 1, '#d4be94'));
  // 浅浅车辙
  if (seed % 2 === 0) {
    out.push(R(0, 5, 16, 1, 'rgba(116,92,56,0.25)'), R(0, 6, 16, 1, 'rgba(255,236,190,0.14)'));
  }
  if (edges) grassFringe(out, seed, edges);
  return out;
}

// 池水（16×16），edges 表示该边为岸（相邻非水）
export function paintWaterTile(seed, edges) {
  const out = [R(0, 0, 16, 16, '#2f6b7a')];
  const rnd = seeded(seed + 5);
  out.push(R(0, 4, 16, 4, 'rgba(18,66,82,0.35)'));
  out.push(R(0, 12, 16, 3, 'rgba(14,54,70,0.3)'));
  // 波光短横
  for (let i = 0; i < 5; i++) {
    const wx = Math.floor(rnd() * 11), wy = 1 + Math.floor(rnd() * 13);
    out.push(R(wx, wy, 2 + Math.floor(rnd() * 4), 1, rnd() > 0.5 ? '#5fa2b0' : '#7cc0c8'));
  }
  out.push(R(2 + (seed % 6), 2, 4, 1, '#9ad4d8'), R(9 - (seed % 4), 9, 3, 1, '#8ac8d0'));
  if (edges) {
    if (edges.n) { out.push(R(0, 0, 16, 3, 'rgba(18,60,74,0.55)'), R(0, 0, 16, 1, '#bfe2e0')); }
    if (edges.s) { out.push(R(0, 13, 16, 3, 'rgba(18,60,74,0.55)'), R(0, 15, 16, 1, '#bfe2e0')); }
    if (edges.w) { out.push(R(0, 0, 3, 16, 'rgba(18,60,74,0.5)'), R(0, 0, 1, 16, '#bfe2e0')); }
    if (edges.e) { out.push(R(13, 0, 3, 16, 'rgba(18,60,74,0.5)'), R(15, 0, 1, 16, '#bfe2e0')); }
  }
  return out;
}

// 石桥桥面（16×16），opts { railN, railS } 画南北栏杆
export function paintBridgeTile(seed, opts = {}) {
  const out = [R(0, 0, 16, 16, '#a8926e')];
  // 木板/石板铺面（沿东西向铺板）
  for (const sx of [0, 5, 10, 15]) out.push(R(sx, 0, 1, 16, '#8a7452'));
  out.push(R(0, 1, 16, 1, 'rgba(255,240,200,0.16)'));
  out.push(R(0, 8, 16, 1, '#8a7452'));
  noise(out, 0, 0, 16, 16, ['#9a8460', '#b8a27e'], 8, seed + 3);
  // 南北石缘
  if (!opts.railN) out.push(R(0, 0, 16, 1, '#c2b08a'));
  if (!opts.railS) out.push(R(0, 15, 16, 1, '#7a6a50'));
  if (opts.railN) {
    out.push(R(0, 0, 16, 2, '#8e3a28'), R(0, 0, 16, 1, '#c05a3e'), R(0, 2, 16, 2, '#6e2a1c'));
    out.push(R(1, 0, 3, 5, '#5a2014'), R(9, 0, 3, 5, '#5a2014'));
    out.push(R(1, 0, 3, 1, '#c9a227'), R(9, 0, 3, 1, '#c9a227'));
  }
  if (opts.railS) {
    out.push(R(0, 14, 16, 2, '#8e3a28'), R(0, 15, 16, 1, '#5a2014'), R(0, 12, 16, 2, '#6e2a1c'));
    out.push(R(1, 11, 3, 5, '#5a2014'), R(9, 11, 3, 5, '#5a2014'));
    out.push(R(1, 15, 3, 1, '#c9a227'), R(9, 15, 3, 1, '#c9a227'));
  }
  return out;
}

// 宫城御道砖（16×16）：暖灰石板 + 金线云纹
export function paintImperialTile(seed) {
  const out = [R(0, 0, 16, 16, '#9e9484')];
  out.push(R(0, 0, 16, 1, '#b8ae9c'), R(0, 0, 1, 16, '#b8ae9c'), R(0, 15, 16, 1, '#7c7262'), R(15, 0, 1, 16, '#7c7262'));
  out.push(R(2, 2, 12, 12, '#978d7d'), R(2, 2, 12, 1, '#c2b8a4'), R(2, 13, 12, 1, '#847a6a'));
  // 暗金云纹点
  out.push(R(7, 6, 2, 2, '#c9a85a'), R(6, 7, 1, 1, '#b08e44'), R(9, 7, 1, 1, '#b08e44'), R(7, 9, 2, 1, '#b08e44'));
  noise(out, 0, 0, 16, 16, ['#968c7c', '#aba190'], 10, seed + 3);
  return out;
}

// 宫城朱红高墙（16×16）：瓦帽 + 朱红墙身 + 石墙脚
export function paintRedWallTile(seed, variant = '') {
  const out = [
    R(0, 0, 16, 3, '#3c4650'), R(0, 0, 16, 1, '#61707e'), R(0, 3, 16, 1, '#262e36'),
    R(0, 4, 16, 9, '#a03a2a'), R(0, 4, 16, 1, '#c65a40'), R(0, 12, 16, 1, '#b84c36'),
    R(0, 13, 16, 3, '#7a705e'), R(0, 13, 16, 1, '#948a74'), R(0, 15, 16, 1, '#5a5244'),
  ];
  // 墙身柱影/砖缝
  out.push(R(variant === 'b' ? 3 : 11, 4, 1, 9, '#822c1f'));
  out.push(R(0, 8, 16, 1, 'rgba(90,26,16,0.35)'));
  noise(out, 0, 4, 16, 9, ['#b24632', '#8e3224'], 6, seed + 5);
  return out;
}

/* ===================== 皇城 · 含元殿 ===================== */

const G = { tile: '#c99a34', dark: '#a07626', hi: '#efcb6a', ridge: '#8a621c', edge: '#5e4010' };
const T = { red: '#9c3526', hi: '#c2523a', dark: '#6e2418', deep: '#4a1810' };
const M = { top: '#ece3d0', base: '#d6cab4', shade: '#b4a88e', dark: '#8e826c' };

function plaqueBase(o, x, y, w, h, bg = PAL.signGold) {
  o.push(R(x, y, w, h, bg));
  o.push(R(x, y, w, 1, '#f0d878'));
  o.push(R(x, y + h - 1, w, 1, PAL.signInk));
  o.push(R(x - 1, y, 1, h, PAL.signInk), R(x + w, y, 1, h, PAL.signInk));
  o.push(R(x + 1, y + 1, 1, h - 2, 'rgba(255,255,255,0.25)'));
  o.push(R(x + 1, y + 1, 2, 1, PAL.signInk), R(x + w - 3, y + 1, 2, 1, PAL.signInk));
  o.push(R(x + 1, y + h - 2, 2, 1, PAL.signInk), R(x + w - 3, y + h - 2, 2, 1, PAL.signInk));
}

// 含元殿（240×168）：三层汉白玉须弥座 + 丹陛御阶 + 朱柱金扉 + 重檐金瓦 + 鸱吻宝珠
export function paintPalaceHall() {
  const W = 240, H = 168, cx = 120;
  const o = [];
  // —— 上层屋顶 ——
  o.push(R(cx - 62, 16, 124, 5, G.ridge), R(cx - 62, 16, 124, 1, G.hi), R(cx - 62, 20, 124, 1, G.edge));
  // 鸱吻
  o.push(R(cx - 74, 8, 10, 9, G.ridge), R(cx - 74, 8, 4, 4, G.dark), R(cx - 67, 4, 4, 7, G.ridge), R(cx - 67, 4, 2, 4, G.hi), R(cx - 70, 12, 6, 2, G.hi));
  o.push(R(cx + 64, 8, 10, 9, G.ridge), R(cx + 70, 8, 4, 4, G.dark), R(cx + 63, 4, 4, 7, G.ridge), R(cx + 65, 4, 2, 4, G.hi), R(cx + 64, 12, 6, 2, G.hi));
  // 宝珠
  o.push(R(cx - 4, 10, 8, 4, G.hi), R(cx - 3, 8, 6, 8, G.tile), R(cx - 2, 6, 4, 4, G.hi), R(cx - 1, 4, 2, 3, G.hi), R(cx - 2, 11, 4, 2, G.ridge));
  // 上层瓦面（逐行加宽）
  for (let i = 0; i < 8; i++) {
    const w = 112 + i * 9, y = 21 + i * 3, x = cx - w / 2;
    o.push(R(x, y, w, 3, i % 2 ? G.dark : G.tile));
    o.push(R(x, y, w, 1, i % 2 ? G.tile : G.hi));
    for (let rx = x + 3; rx < x + w - 1; rx += 6) o.push(R(rx, y, 1, 3, G.dark));
  }
  // 上层飞檐 + 翘角
  o.push(R(cx - 98, 45, 196, 4, G.tile), R(cx - 98, 45, 196, 1, G.hi), R(cx - 98, 48, 196, 1, G.edge));
  o.push(R(cx - 110, 41, 14, 4, G.tile), R(cx - 114, 38, 6, 4, G.hi), R(cx - 106, 45, 8, 3, G.dark));
  o.push(R(cx + 96, 41, 14, 4, G.tile), R(cx + 108, 38, 6, 4, G.hi), R(cx + 98, 45, 8, 3, G.dark));
  o.push(R(cx - 88, 49, 176, 2, '#2a1c10'));

  // —— 上层墙身（明间立匾）——
  o.push(R(cx - 80, 51, 160, 17, T.deep));
  for (const px of [cx - 80, cx - 56, cx - 32, cx + 27, cx + 51, cx + 75]) {
    o.push(R(px, 51, 5, 17, T.red), R(px, 51, 1, 17, T.hi), R(px + 4, 51, 1, 17, T.dark));
  }
  for (const wx of [cx - 49, cx + 34]) {
    o.push(R(wx, 54, 15, 10, '#2a1c12'), R(wx, 54, 15, 1, '#4a3420'));
    for (let k = wx + 3; k < wx + 15; k += 4) o.push(R(k, 54, 1, 10, G.tile));
    o.push(R(wx, 58, 15, 1, G.tile));
  }
  o.push(R(cx - 80, 66, 160, 2, T.dark), R(cx - 80, 66, 160, 1, '#c9a227'));
  // 匾额「含元殿」
  plaqueBase(o, cx - 29, 52, 58, 13, '#1c2a3a');
  o.push(R(cx - 28, 53, 56, 1, G.hi), R(cx - 28, 63, 56, 1, G.tile), R(cx - 30, 52, 2, 13, G.tile), R(cx + 28, 52, 2, 13, G.tile));

  // —— 下层屋顶（重檐）——
  for (let i = 0; i < 8; i++) {
    const w = 164 + i * 7, y = 66 + i * 3, x = cx - w / 2;
    o.push(R(x, y, w, 3, i % 2 ? G.dark : G.tile));
    o.push(R(x, y, w, 1, i % 2 ? G.tile : G.hi));
    for (let rx = x + 3; rx < x + w - 1; rx += 6) o.push(R(rx, y, 1, 3, G.dark));
  }
  o.push(R(cx - 118, 88, 236, 5, G.tile), R(cx - 118, 88, 236, 1, G.hi), R(cx - 118, 92, 236, 1, G.edge));
  o.push(R(0, 84, 14, 4, G.tile), R(0, 80, 6, 5, G.hi), R(8, 88, 8, 3, G.dark));
  o.push(R(226, 84, 14, 4, G.tile), R(234, 80, 6, 5, G.hi), R(224, 88, 8, 3, G.dark));
  o.push(R(cx - 100, 93, 200, 2, '#2a1c10'));

  // —— 斗拱带 ——
  o.push(R(cx - 100, 95, 200, 6, '#2c1c12'), R(cx - 100, 95, 200, 1, '#5a3c1c'));
  for (let x = cx - 98; x < cx + 96; x += 8) {
    o.push(R(x, 96, 5, 2, G.tile), R(x, 99, 3, 2, T.red), R(x + 4, 96, 1, 4, '#d8c070'));
  }

  // —— 殿身：朱柱格扇 ——
  o.push(R(22, 101, 196, 35, T.deep));
  const cols = [];
  for (let i = 0; i <= 10; i++) cols.push(22 + i * 19);
  for (const px of cols) {
    o.push(R(px, 101, 5, 35, T.red), R(px, 101, 1, 35, T.hi), R(px + 4, 101, 1, 35, T.dark));
    o.push(R(px, 132, 5, 4, '#8a7c66')); // 柱础
  }
  for (let i = 0; i < 10; i++) {
    const bx = cols[i] + 5, bw = 14;
    const central = i >= 3 && i <= 6;
    if (central) {
      // 格扇门
      o.push(R(bx - 1, 103, bw + 2, 31, T.dark));
      o.push(R(bx, 105, bw, 3, '#2a1810'));
      for (let k = bx + 2; k < bx + bw; k += 4) o.push(R(k, 105, 1, 3, G.tile));
      o.push(R(bx, 108, bw, 26, '#3a2214'));
      o.push(R(bx + Math.floor(bw / 2), 108, 1, 26, '#22140c'));
      for (const sy of [112, 118, 124, 130]) for (const sx of [bx + 3, bx + 7, bx + 10]) o.push(R(sx, sy, 1, 1, G.hi));
      o.push(R(bx, 108, bw, 1, G.tile));
    } else {
      // 直棂窗 + 槛墙
      o.push(R(bx - 1, 105, bw + 2, 18, PAL.timberDark));
      o.push(R(bx, 106, bw, 14, PAL.windowDark));
      for (let k = bx + 2; k < bx + bw; k += 3) o.push(R(k, 106, 1, 14, PAL.latticeGold));
      o.push(R(bx, 112, bw, 1, PAL.latticeGold));
      o.push(R(bx, 106, bw, 1, PAL.woodBrown));
      o.push(R(bx - 1, 123, bw + 2, 11, T.red), R(bx - 1, 123, bw + 2, 1, T.hi), R(bx - 1, 132, bw + 2, 2, T.dark));
    }
  }
  o.push(R(22, 133, 196, 3, T.deep), R(22, 133, 196, 1, G.tile));

  // —— 须弥座台基（三层汉白玉 + 栏板望柱）——
  const tier = (x, y, w, h) => {
    o.push(R(x, y, w, h, M.base));
    o.push(R(x, y, w, 2, M.top));
    o.push(R(x, y + h - 2, w, 2, M.shade));
    o.push(R(x, y + h - 1, w, 1, M.dark));
    // 栏板
    o.push(R(x, y + 3, w, 2, '#f4ecd8'), R(x, y + 7, w, 1, M.shade));
    for (let px = x + 2; px < x + w - 2; px += 12) {
      o.push(R(px, y + 2, 3, 6, '#f4ecd8'), R(px + 2, y + 2, 1, 6, M.shade), R(px, y + 1, 3, 1, M.top));
    }
  };
  tier(20, 136, 200, 11);
  tier(8, 147, 224, 11);
  tier(0, 158, 240, 10);
  // 中央御阶 + 丹陛石
  for (let y = 138; y < 166; y += 4) {
    o.push(R(96, y, 48, 2, M.top), R(96, y + 2, 48, 2, M.shade));
  }
  o.push(R(91, 136, 5, 32, M.top), R(94, 136, 2, 32, M.shade), R(144, 136, 5, 32, M.top), R(144, 136, 2, 32, M.shade));
  o.push(R(111, 137, 2, 30, M.top), R(127, 137, 2, 30, M.top));
  o.push(R(113, 138, 14, 29, M.base), R(113, 138, 14, 1, M.top), R(114, 141, 12, 1, G.tile), R(116, 145, 8, 2, G.tile), R(114, 150, 12, 1, G.tile), R(116, 154, 8, 2, G.tile), R(114, 159, 12, 1, G.tile));
  return o;
}
export const PALACE_PLAQUE = { x: 90, y: 52, w: 60, h: 13, text: '含元殿' };

// 朱雀门（皇城正门，136×118）：金瓦城楼 + 朱红门柱 + 三门券洞（中门朱扉半开）
export function paintPalaceGate() {
  const W = 136, H = 118, cx = 68;
  const o = [];
  // 屋顶
  o.push(R(22, 6, 92, 4, G.ridge), R(22, 6, 92, 1, G.hi), R(22, 9, 92, 1, G.edge));
  o.push(R(12, 1, 10, 9, G.ridge), R(12, 1, 4, 4, G.dark), R(19, 0, 4, 6, G.ridge), R(19, 0, 2, 3, G.hi));
  o.push(R(114, 1, 10, 9, G.ridge), R(120, 1, 4, 4, G.dark), R(113, 0, 4, 6, G.ridge), R(115, 0, 2, 3, G.hi));
  for (let i = 0; i < 7; i++) {
    const w = 84 + i * 6, y = 10 + i * 3, x = cx - w / 2;
    o.push(R(x, y, w, 3, i % 2 ? G.dark : G.tile));
    o.push(R(x, y, w, 1, i % 2 ? G.tile : G.hi));
    for (let rx = x + 3; rx < x + w - 1; rx += 6) o.push(R(rx, y, 1, 3, G.dark));
  }
  o.push(R(4, 31, 128, 4, G.tile), R(4, 31, 128, 1, G.hi), R(4, 34, 128, 1, G.edge));
  o.push(R(0, 28, 8, 4, G.tile), R(0, 25, 4, 4, G.hi), R(128, 28, 8, 4, G.tile), R(132, 25, 4, 4, G.hi));
  o.push(R(12, 35, 112, 2, '#2a1c10'));

  // 城楼身子
  o.push(R(12, 37, 112, 28, T.red));
  o.push(R(12, 37, 112, 1, T.hi), R(12, 63, 112, 2, T.deep));
  for (const px of [11, 37, 90, 121]) {
    o.push(R(px, 37, 5, 28, T.red), R(px, 37, 1, 28, T.hi), R(px + 4, 37, 1, 28, T.dark));
  }
  // 两梢间格窗
  for (const wx of [17, 96]) {
    o.push(R(wx, 42, 20, 12, PAL.windowDark), R(wx, 42, 20, 1, '#4a3420'));
    for (let k = wx + 3; k < wx + 20; k += 4) o.push(R(k, 42, 1, 12, PAL.latticeGold));
    o.push(R(wx, 47, 20, 1, PAL.latticeGold));
    o.push(R(wx, 55, 20, 5, T.dark), R(wx, 55, 20, 1, G.tile));
  }
  // 斗拱带
  for (let x = 15; x < 121; x += 7) o.push(R(x, 38, 4, 2, G.tile), R(x + 3, 39, 1, 3, '#d8c070'));
  // 匾额「朱雀门」
  plaqueBase(o, 46, 40, 44, 13, '#1c2a3a');
  o.push(R(47, 41, 42, 1, G.hi), R(47, 51, 42, 1, G.tile), R(45, 40, 1, 13, G.tile), R(90, 40, 1, 13, G.tile));

  // 墩台（灰砖）
  o.push(R(0, 65, W, 53, PAL.wallBrick));
  o.push(R(0, 65, W, 3, PAL.wallBrickHi), R(0, 68, W, 1, PAL.wallBase));
  for (let y = 72; y < H; y += 6) {
    o.push(R(0, y, W, 1, PAL.wallBrickDark));
    const shift = ((y - 72) / 6) % 2 === 0 ? 0 : 6;
    for (let bx = shift; bx < W; bx += 12) o.push(R(bx, y, 1, Math.min(6, H - y), PAL.wallBrickDark));
  }
  noise(o, 0, 70, W, 46, [PAL.wallBrickDark, PAL.wallBrickHi], 70, 88);

  // 中门券洞（拱形阶梯）
  o.push(R(44, 82, 48, 36, '#1a1410'), R(47, 78, 42, 4, '#1a1410'), R(52, 74, 32, 4, '#1a1410'), R(58, 71, 20, 3, '#1a1410'));
  // 券洞石边
  o.push(R(41, 82, 3, 36, PAL.wallBrickHi), R(92, 82, 3, 36, PAL.wallBrickHi));
  o.push(R(47, 76, 3, 3, PAL.wallBrickHi), R(86, 76, 3, 3, PAL.wallBrickHi), R(52, 72, 3, 3, PAL.wallBrickHi), R(81, 72, 3, 3, PAL.wallBrickHi));
  // 朱扉半开
  o.push(R(49, 92, 9, 26, '#7a2e20'), R(49, 92, 1, 26, T.hi), R(56, 92, 2, 26, T.dark));
  o.push(R(78, 92, 9, 26, '#7a2e20'), R(85, 92, 2, 26, T.dark), R(78, 92, 1, 26, T.dark));
  for (const sy of [97, 103, 109]) { o.push(R(52, sy, 1, 1, G.hi), R(54, sy, 1, 1, G.hi), R(80, sy, 1, 1, G.hi), R(82, sy, 1, 1, G.hi)); }
  o.push(R(58, 84, 20, 34, '#2c231a'));
  // 两侧小券洞
  for (const ax of [14, 102]) {
    o.push(R(ax, 96, 20, 22, '#1a1410'), R(ax + 3, 92, 14, 4, '#1a1410'), R(ax + 6, 89, 8, 3, '#1a1410'));
    o.push(R(ax - 2, 96, 2, 22, PAL.wallBrickHi), R(ax + 20, 96, 2, 22, PAL.wallBrickHi));
    o.push(R(ax + 3, 99, 14, 19, '#2c231a'));
    o.push(R(ax + 3, 99, 14, 1, '#181410'));
  }
  o.push(R(0, 115, W, 3, PAL.wallBase), R(0, 115, W, 1, PAL.wallBrickDark));
  return o;
}
export const PALACE_GATE_PLAQUE = { x: 45, y: 40, w: 46, h: 13, text: '朱雀门' };

/* ===================== 大雁塔 ===================== */

const BRICK = { base: '#b68e5c', hi: '#d2aa78', dark: '#8e6a42', line: 'rgba(94,68,38,0.35)' };
const EAVE = { hi: '#617684', mid: '#4a5a68', base: '#35404c', dark: '#232b34' };

// 慈恩寺 · 大雁塔（76×176）：七层楼阁式砖塔 + 券门 + 出檐翘角风铃 + 鎏金塔刹
export function paintPagoda() {
  const W = 76, H = 176, cx = 38;
  const o = [];
  // 台基
  o.push(R(3, 163, 70, 13, '#a89c88'), R(3, 163, 70, 2, '#c8bca6'), R(3, 173, 70, 3, '#7e7464'));
  for (let y = 165; y <= 172; y += 3) o.push(R(26, y, 24, 2, '#d8cebc'), R(26, y + 2, 24, 1, '#8a8070'));
  o.push(R(6, 161, 4, 6, '#d8cebc'), R(66, 161, 4, 6, '#d8cebc'));
  // 七层塔身（自下而上收分）
  let cursor = 162;
  for (let i = 0; i < 7; i++) {
    const bw = 46 - i * 4, ew = 60 - i * 4;
    const top = cursor - 12, bx = cx - bw / 2, ex = cx - ew / 2;
    o.push(R(bx, top, bw, 12, BRICK.base));
    o.push(R(bx, top, 2, 12, BRICK.dark), R(bx + bw - 2, top, 2, 12, BRICK.dark));
    o.push(R(bx + 2, top, bw - 4, 1, BRICK.hi));
    // 砖缝
    for (let ly = top + 4; ly < cursor; ly += 4) o.push(R(bx + 2, ly, bw - 4, 1, BRICK.line));
    // 券门
    o.push(R(cx - 4, top + 4, 8, 8, '#2a1e14'), R(cx - 3, top + 3, 6, 2, '#2a1e14'));
    o.push(R(cx - 5, top + 2, 10, 1, '#e0b448'));
    if (bw >= 26) {
      o.push(R(bx + 5, top + 4, 3, 5, '#3a2a1c'), R(bx + bw - 8, top + 4, 3, 5, '#3a2a1c'));
      o.push(R(bx + 5, top + 4, 3, 1, BRICK.hi), R(bx + bw - 8, top + 4, 3, 1, BRICK.hi));
    }
    // 出檐
    const ey = cursor - 17;
    o.push(R(ex + 3, ey, ew - 6, 1, EAVE.hi));
    o.push(R(ex + 1, ey + 1, ew - 2, 2, EAVE.mid));
    o.push(R(ex, ey + 3, ew, 2, EAVE.base));
    o.push(R(ex, ey + 4, ew, 1, EAVE.dark));
    // 翘角 + 风铃
    o.push(R(ex - 3, ey + 1, 4, 2, EAVE.mid), R(ex - 4, ey, 2, 2, EAVE.hi));
    o.push(R(ex + ew - 1, ey + 1, 4, 2, EAVE.mid), R(ex + ew + 2, ey, 2, 2, EAVE.hi));
    o.push(R(ex - 2, ey + 3, 1, 2, '#e0b448'), R(ex + ew + 1, ey + 3, 1, 2, '#e0b448'));
    cursor -= 17;
  }
  // 攒尖顶 + 塔刹
  o.push(R(cx - 15, 39, 30, 4, EAVE.base), R(cx - 15, 39, 30, 1, EAVE.mid));
  o.push(R(cx - 11, 36, 22, 3, EAVE.mid), R(cx - 11, 36, 22, 1, EAVE.hi));
  o.push(R(cx - 7, 33, 14, 3, EAVE.hi), R(cx - 3, 31, 6, 2, EAVE.base));
  o.push(R(cx - 18, 37, 4, 2, EAVE.hi), R(cx + 14, 37, 4, 2, EAVE.hi));
  // 相轮
  o.push(R(cx - 1, 15, 2, 17, '#8a6a2c'));
  for (const [ry, rw] of [[29, 14], [26, 12], [23, 10], [20, 8], [17, 6]]) {
    o.push(R(cx - rw / 2, ry, rw, 2, '#c99a34'), R(cx - rw / 2, ry, rw, 1, '#efcb6a'), R(cx - rw / 2, ry + 1, 1, 1, '#8a621c'));
  }
  // 宝珠
  o.push(R(cx - 3, 9, 6, 6, '#e0b448'), R(cx - 2, 10, 2, 2, '#f4e09a'), R(cx - 1, 6, 2, 4, '#f0d070'), R(cx - 4, 11, 8, 2, '#c99a34'));
  return o;
}

/* ===================== 客栈 / 茶楼（两层木楼） ===================== */

// 两层木楼（120×91）：重檐瓦顶 + 二层回廊格窗 + 挂灯 + 腰檐 + 底层朱门格窗 + 金匾
export function paintInn(cfg = {}) {
  const tea = !!cfg.tea;
  const W = 136, H = 113, cx = 68, o = [];
  const RT = { tile: PAL.roofTile, dark: PAL.roofTileDark, hi: PAL.roofTileHi, ridge: PAL.roofRidge };

  // ===== 大屋顶（正脊 + 鸱吻 + 梯形瓦坡 + 垂脊 + 瓦当滴水 + 翘角 + 檐椽）=====
  const ridgeW = 84, ridgeX = 26, ridgeY = 8;
  const slopeTop = 12, RH = 16, eaveY = slopeTop + RH;          // 檐口 y=28
  const eaveX = 10, eaveW = 116;
  const spreadAt = i => Math.round((eaveW - ridgeW) / 2 * (1 - Math.pow(1 - (RH > 1 ? i / (RH - 1) : 1), 1.35)));
  // 瓦坡逐行：瓦唇明暗 + 瓦垄暗沟
  for (let i = 0; i < RH; i++) {
    const y = slopeTop + i, sp = spreadAt(i);
    const x0 = ridgeX - sp, rw = ridgeW + sp * 2;
    let c = i % 3 === 1 ? RT.hi : (i % 3 === 2 ? RT.dark : RT.tile);
    if (i < 2) c = RT.dark;
    if (i === RH - 1) c = RT.ridge;
    o.push(R(x0, y, rw, 1, c));
    if (i < RH - 1) {
      const gv = i < 2 ? '#192026' : (i % 3 === 1 ? RT.tile : RT.dark);
      for (let gx = Math.ceil((x0 + 1) / 4) * 4; gx < x0 + rw - 1; gx += 4) o.push(R(gx, y, 1, 1, gv));
    }
    if (i < 2) o.push(R(x0, y, rw, 1, 'rgba(0,0,0,0.16)'));
  }
  // 两侧垂脊 + 脊兽
  for (let i = 0; i < RH; i++) {
    const y = slopeTop + i, sp = spreadAt(i);
    const xl = ridgeX - sp, xr = ridgeX + ridgeW + sp - 1;
    o.push(R(xl, y, 3, 1, RT.ridge), R(xl, y, 1, 1, RT.hi));
    o.push(R(xr - 2, y, 3, 1, RT.ridge), R(xr, y, 1, 1, RT.hi));
    if (i > 2 && i % 5 === 2) {
      o.push(R(xl, y, 2, 2, RT.tile), R(xl, y, 1, 1, RT.hi));
      o.push(R(xr - 1, y, 2, 2, RT.tile), R(xr, y, 1, 1, RT.hi));
    }
  }
  // 正脊 + 筒瓦 + 鸱吻
  o.push(R(ridgeX - 2, ridgeY, ridgeW + 4, 4, RT.ridge), R(ridgeX - 2, ridgeY, ridgeW + 4, 1, RT.hi), R(ridgeX - 2, ridgeY + 3, ridgeW + 4, 1, '#141a1e'));
  for (let gx = ridgeX + 1; gx < ridgeX + ridgeW - 2; gx += 5) o.push(R(gx, ridgeY + 1, 3, 2, RT.tile), R(gx, ridgeY + 1, 3, 1, RT.dark));
  for (const s of [-1, 1]) {
    const bx = s < 0 ? ridgeX - 7 : ridgeX + ridgeW + 1;
    o.push(R(bx, ridgeY - 1, 7, 6, RT.ridge), R(s < 0 ? bx : bx + 6, ridgeY - 1, 1, 6, RT.hi));
    o.push(R(bx, ridgeY - 4, 3, 4, RT.ridge), R(bx, ridgeY - 4, 3, 1, RT.hi));
    o.push(R(s < 0 ? bx - 1 : bx + 5, ridgeY - 6, 2, 3, RT.ridge), R(s < 0 ? bx - 1 : bx + 5, ridgeY - 6, 2, 1, RT.hi));
    o.push(R(s < 0 ? bx - 2 : bx + 6, ridgeY - 8, 1, 2, PAL.hiltGold));
    o.push(R(bx + 1, ridgeY + 1, 2, 2, RT.tile));
  }
  // 檐口：瓦当滴水 + 檐下暗影 + 檐椽 + 两端翘角
  o.push(R(eaveX, eaveY, eaveW, 2, RT.ridge));
  for (let dx = eaveX + 1; dx < eaveX + eaveW - 2; dx += 4) {
    o.push(R(dx, eaveY, 2, 2, RT.tile), R(dx, eaveY, 2, 1, RT.hi), R(dx + 1, eaveY + 1, 1, 1, RT.dark), R(dx + 2, eaveY + 1, 2, 1, RT.ridge));
  }
  o.push(R(eaveX + 1, eaveY + 2, eaveW - 2, 1, '#1a130c'));
  o.push(R(eaveX + 2, eaveY + 3, eaveW - 4, 2, '#38241a'));
  for (let dx = eaveX + 3; dx < eaveX + eaveW - 4; dx += 3) {
    o.push(R(dx, eaveY + 3, 2, 1, '#b07c4a'), R(dx, eaveY + 4, 2, 1, '#7a4e2c'), R(dx + 2, eaveY + 4, 1, 1, '#38241a'));
  }
  {
    const hornL = [
      [eaveX - 2, eaveY - 3, 2, 2, RT.ridge],
      [eaveX - 5, eaveY - 1, 3, 3, RT.ridge], [eaveX - 5, eaveY - 1, 3, 1, RT.hi],
      [eaveX - 8, eaveY - 4, 3, 2, RT.ridge], [eaveX - 8, eaveY - 4, 3, 1, RT.hi],
      [eaveX - 4, eaveY + 1, 4, 1, RT.dark],
      [eaveX - 9, eaveY - 6, 2, 1, PAL.hiltGold], [eaveX - 9, eaveY - 5, 1, 1, '#f0d878'],
    ];
    const mir = (x, ww) => W - x - ww;
    for (const [x, y, ww, hh, c] of hornL) {
      o.push(R(x, y, ww, hh, c));
      o.push(R(mir(x, ww), y, ww, hh, c));
    }
  }

  // ===== 二层：白灰墙 + 木柱 + 回廊格窗 + 挂灯 =====
  o.push(R(13, 34, 110, 27, PAL.wallPlaster), R(13, 34, 110, 1, '#fdf8ea'), R(13, 36, 110, 1, 'rgba(0,0,0,0.10)'));
  for (const px of [12, 42, 70, 96, 120]) {
    o.push(R(px, 34, 4, 30, PAL.woodRedDark), R(px, 34, 1, 30, PAL.woodRedHi), R(px + 3, 34, 1, 30, PAL.woodRed));
  }
  o.push(R(13, 36, 110, 2, PAL.woodRedDark), R(13, 36, 110, 1, PAL.woodRedHi));
  for (const wx of [18, 48, 76, 100]) {
    o.push(R(wx - 1, 40, 22, 13, PAL.timberDark), R(wx, 41, 20, 11, PAL.windowDark));
    for (let k = wx + 3; k < wx + 20; k += 4) o.push(R(k, 41, 1, 11, PAL.latticeGold));
    o.push(R(wx, 45, 20, 1, PAL.latticeGold), R(wx, 41, 20, 1, PAL.woodBrown));
  }
  // 回廊栏杆
  o.push(R(13, 54, 110, 2, PAL.woodRed), R(13, 54, 110, 1, PAL.woodRedHi));
  for (let rx = 16; rx < 122; rx += 5) o.push(R(rx, 56, 2, 4, PAL.woodRedDark));
  o.push(R(11, 60, 114, 3, PAL.timberDark), R(11, 60, 114, 1, PAL.timberHi));
  // 挂灯
  for (const lx of [14, 116]) {
    o.push(R(lx, 38, 6, 8, PAL.lanternRed), R(lx, 38, 6, 2, PAL.lanternRedHi), R(lx, 37, 6, 1, PAL.lanternGold), R(lx, 46, 6, 1, PAL.lanternGold), R(lx + 2, 47, 2, 3, PAL.lanternTassel));
  }

  // ===== 腰檐（下层披檐，逐行外扩 + 瓦垄 + 檐口金饰）=====
  o.push(R(8, 63, 120, 2, RT.ridge), R(8, 63, 120, 1, RT.hi));
  const skR = 9;
  for (let i = 0; i < skR; i++) {
    const y = 65 + i;
    const t = (i + 1) / skR;
    const rw = Math.round(122 + 6 * t);
    const x0 = Math.round(cx - rw / 2);
    let c = i % 3 === 1 ? RT.hi : (i % 3 === 2 ? RT.dark : RT.tile);
    if (i === skR - 1) c = RT.ridge;
    o.push(R(x0, y, rw, 1, c));
    if (i < skR - 1) {
      for (let gx = x0 + 2; gx < x0 + rw - 1; gx += 4) o.push(R(gx, y, 1, 1, i % 3 === 1 ? RT.tile : RT.dark));
    }
  }
  o.push(R(7, 74, 122, 2, RT.dark), R(7, 74, 122, 1, RT.tile));
  for (let dx = 9; dx < 127; dx += 4) o.push(R(dx, 75, 2, 1, PAL.hiltGold));
  o.push(R(9, 76, 118, 1, '#221a10'));

  // ===== 底层：白灰墙 + 朱柱 + 格窗 + 朱门 =====
  o.push(R(14, 77, 108, 33, PAL.wallPlaster), R(14, 77, 108, 1, '#fdf8ea'));
  for (const px of [13, 48, 84, 119]) {
    o.push(R(px, 77, 4, 33, PAL.woodRedDark), R(px, 77, 1, 33, PAL.woodRedHi), R(px + 3, 77, 1, 33, PAL.woodRed));
  }
  o.push(R(14, 106, 108, 4, PAL.wallPlasterDark), R(14, 106, 108, 1, '#b8ac92'), R(14, 109, 108, 1, '#6e6455'));
  // 左右格窗
  for (const wx of [20, 90]) {
    o.push(R(wx - 1, 92, 24, 14, PAL.timberDark), R(wx, 93, 22, 11, PAL.windowDark));
    for (let k = wx + 3; k < wx + 21; k += 4) o.push(R(k, 93, 1, 11, PAL.latticeGold));
    o.push(R(wx, 97, 22, 1, PAL.latticeGold), R(wx, 101, 22, 1, PAL.latticeGold));
    o.push(R(wx - 1, 105, 24, 1, '#b8ac92'));
  }
  // 中门
  const dx = 54;
  o.push(R(dx - 3, 91, 3, 18, PAL.timberDark), R(dx + 25, 91, 3, 18, PAL.timberDark));
  o.push(R(dx - 1, 92, 2, 1, PAL.hiltGold), R(dx + 23, 92, 2, 1, PAL.hiltGold));
  o.push(R(dx, 93, 22, 17, PAL.woodBrownDark), R(dx + 1, 94, 20, 16, '#3a2c1a'));
  o.push(R(dx + 1, 94, 20, 1, PAL.woodBrown), R(dx + 11, 94, 1, 16, PAL.woodBrownDark));
  for (const sy of [98, 103]) for (const sx of [dx + 3, dx + 7, dx + 15, dx + 19]) o.push(R(sx, sy, 1, 1, PAL.hiltGold));
  // 门灯
  o.push(R(dx - 7, 93, 3, 5, '#221a10'), R(dx - 7, 94, 3, 3, PAL.lanternGlow), R(dx + 28, 93, 3, 5, '#221a10'), R(dx + 28, 94, 3, 3, PAL.lanternGlow));
  o.push(R(dx - 2, 108, 26, 2, PAL.wallBrickDark));
  // 茶楼幌子（绿布底）
  if (tea) {
    o.push(R(112, 50, 10, 14, '#3e6a50'), R(112, 50, 10, 1, PAL.hiltGold), R(112, 63, 10, 1, PAL.hiltGold), R(112, 50, 1, 14, '#2c4e3a'), R(121, 50, 1, 14, '#2c4e3a'));
    o.push(R(114, 53, 6, 8, '#e8e0cf'), R(115, 54, 4, 6, '#3e6a50'));
  }
  // 匾额底「长安客栈 / 清风茶楼 / 曲江茶肆」
  plaqueBase(o, 42, 77, 52, 13);
  // 贴地阴影
  o.push(R(8, 110, 120, 2, 'rgba(0,0,0,0.3)'));
  return o;
}
export const INN_PLAQUE = { x: 42, y: 77, w: 52, h: 13 };


/* ===================== 慈恩寺大殿 ===================== */

// 慈恩寺大殿（148×94）：灰蓝大瓦顶 + 朱红墙柱 + 朱漆大门 + 汉白玉台基
export function paintTempleHall() {
  const W = 148, H = 94, cx = 74, o = [];
  // 正脊 + 鸱吻
  o.push(R(30, 1, 88, 4, PAL.roofRidge), R(30, 1, 88, 1, PAL.roofTileHi), R(30, 4, 88, 1, '#1c2228'));
  o.push(R(20, 0, 11, 8, PAL.roofRidge), R(20, 0, 4, 4, PAL.roofTileHi), R(117, 0, 11, 8, PAL.roofRidge), R(124, 0, 4, 4, PAL.roofTileHi));
  // 瓦面
  for (let i = 0; i < 7; i++) {
    const w = 92 + i * 7, y = 6 + i * 3, x = cx - w / 2;
    o.push(R(x, y, w, 3, i % 2 ? PAL.roofTile : PAL.roofTileDark));
    o.push(R(x, y, w, 1, PAL.roofTileHi));
    for (let rx = x + 3; rx < x + w - 1; rx += 5) o.push(R(rx, y + 1, 1, 2, PAL.roofRidge));
  }
  // 檐口 + 飞檐翘角
  o.push(R(2, 27, 144, 4, PAL.roofTileDark), R(2, 27, 144, 2, PAL.roofTile), R(2, 31, 144, 1, PAL.roofRidge));
  o.push(R(0, 24, 8, 4, PAL.roofTile), R(0, 20, 4, 5, PAL.roofTileHi), R(140, 24, 8, 4, PAL.roofTile), R(144, 20, 4, 5, PAL.roofTileHi));
  for (let dx = 6; dx < 142; dx += 4) o.push(R(dx, 32, 2, 1, PAL.hiltGold));
  o.push(R(14, 33, 120, 2, '#221a10'));
  // 斗拱带
  o.push(R(16, 35, 116, 5, PAL.timberDark), R(16, 35, 116, 1, PAL.timberHi));
  for (let x = 18; x < 130; x += 7) o.push(R(x, 37, 4, 2, PAL.hiltGold), R(x + 3, 37, 1, 3, PAL.woodRed));
  // 朱红墙身
  o.push(R(14, 40, 120, 44, '#a63e2c'));
  o.push(R(14, 40, 120, 1, '#c4583e'), R(14, 41, 120, 1, 'rgba(255,220,180,0.18)'));
  noise(o, 14, 42, 120, 40, ['#8e3224', '#b84c36'], 36, 611);
  for (const px of [14, 38, 103, 130]) {
    o.push(R(px, 40, 5, 44, T.red), R(px, 40, 1, 44, T.hi), R(px + 4, 40, 1, 44, T.dark));
  }
  o.push(R(14, 80, 120, 4, T.deep), R(14, 80, 120, 1, G.ridge));
  // 两梢间格窗
  for (const wx of [23, 112]) {
    o.push(R(wx, 54, 14, 18, PAL.timberDark), R(wx + 1, 55, 12, 16, PAL.windowDark));
    for (let k = wx + 4; k < wx + 13; k += 4) o.push(R(k, 55, 1, 16, PAL.latticeGold));
    o.push(R(wx + 1, 61, 12, 1, PAL.latticeGold), R(wx + 1, 67, 12, 1, PAL.latticeGold));
  }
  // 中门（朱漆双扉 + 金钉）
  o.push(R(52, 51, 40, 34, PAL.timberDark), R(52, 51, 40, 1, PAL.woodRedHi));
  o.push(R(55, 54, 34, 31, T.red), R(55, 54, 34, 1, T.hi), R(71, 54, 2, 31, T.dark));
  for (const sy of [59, 65, 71, 77]) for (const sx of [58, 62, 66, 76, 80, 84]) o.push(R(sx, sy, 1, 1, G.hi));
  o.push(R(69, 69, 2, 3, G.hi), R(73, 69, 2, 3, G.hi));
  o.push(R(55, 84, 34, 1, PAL.wallBrickDark));
  // 匾额「慈恩寺」
  plaqueBase(o, 52, 41, 44, 13);
  // 汉白玉台基 + 踏跺
  o.push(R(8, 84, 132, 10, M.base), R(8, 84, 132, 2, M.top), R(8, 92, 132, 2, M.shade));
  for (const px of [8, 36, 110, 136]) o.push(R(px, 86, 4, 6, M.top), R(px + 3, 86, 1, 6, M.shade), R(px, 84, 4, 2, M.top));
  for (let y = 86; y < 94; y += 2) o.push(R(58, y, 32, 1, y % 4 === 0 ? M.top : M.shade));
  o.push(R(55, 84, 3, 10, M.top), R(90, 84, 3, 10, M.top), R(57, 84, 1, 10, M.shade), R(92, 84, 1, 10, M.shade));
  return o;
}
export const TEMPLE_PLAQUE = { x: 52, y: 41, w: 44, h: 13, text: '慈恩寺' };

/* ===================== 大秦寺 ===================== */

// 大秦寺（124×102）：鎏金十字 + 穹顶钟楼 + 拱窗石堂，长安西市异域景致
export function paintChurch() {
  const W = 124, H = 102, cx = 62, o = [];
  // 十字
  o.push(R(60, 0, 4, 16, '#d4a73c'), R(61, 0, 1, 16, '#f0d070'), R(56, 5, 12, 3, '#d4a73c'), R(56, 5, 12, 1, '#f0d070'), R(60, 6, 4, 2, '#f4e09a'));
  // 穹顶
  o.push(R(56, 14, 12, 4, '#c9982f'), R(56, 14, 4, 3, '#e8c45a'));
  o.push(R(52, 18, 20, 4, '#b8862e'), R(52, 18, 5, 3, '#e8c45a'));
  o.push(R(50, 22, 24, 4, '#a47826'), R(50, 22, 5, 3, '#d8b04a'));
  o.push(R(60, 16, 1, 10, '#8a621c'), R(66, 18, 1, 8, '#8a621c'));
  // 鼓座
  o.push(R(46, 26, 32, 11, '#cdbf9f'), R(46, 26, 32, 2, '#e6dcc4'), R(46, 35, 32, 2, '#a89c82'));
  for (const wx of [51, 59, 67]) {
    o.push(R(wx, 29, 5, 6, '#2a2018'), R(wx + 1, 28, 3, 1, '#2a2018'), R(wx + 1, 30, 3, 4, '#4a6a8a'), R(wx + 2, 29, 1, 1, '#6a8aaa'));
  }
  // 山墙(阶梯)
  o.push(R(44, 37, 36, 6, '#d8ccb2'), R(44, 37, 36, 1, '#f0e8d4'));
  o.push(R(32, 43, 60, 6, '#d0c4a8'), R(32, 43, 60, 1, '#ece3d0'));
  // 主体石墙
  o.push(R(10, 49, 104, 42, '#d6cab0'));
  o.push(R(10, 49, 104, 2, '#ece3d0'), R(10, 49, 3, 42, '#b8ac92'), R(111, 49, 3, 42, '#a89c84'));
  noise(o, 14, 52, 96, 36, ['#c6baa0', '#e0d4ba'], 40, 733);
  o.push(R(10, 86, 104, 5, '#b0a48c'), R(10, 86, 104, 1, '#c8bca2'), R(10, 90, 104, 1, '#8a7e68'));
  // 左右拱窗
  for (const wx of [20, 92]) {
    o.push(R(wx, 60, 13, 19, '#8a7e68'), R(wx + 2, 57, 9, 3, '#8a7e68'), R(wx + 4, 55, 5, 2, '#8a7e68'));
    o.push(R(wx + 2, 62, 9, 17, '#345a76'), R(wx + 4, 59, 5, 3, '#345a76'));
    o.push(R(wx + 5, 62, 1, 17, '#d4a73c'), R(wx + 2, 69, 9, 1, '#d4a73c'), R(wx + 3, 63, 1, 3, '#6a9aba'));
  }
  // 中门拱券
  o.push(R(46, 62, 32, 29, '#6e6250'), R(50, 58, 24, 4, '#6e6250'), R(54, 55, 16, 3, '#6e6250'));
  o.push(R(49, 64, 26, 27, '#2a1e14'), R(53, 60, 18, 4, '#2a1e14'), R(57, 58, 10, 2, '#2a1e14'));
  o.push(R(49, 68, 26, 23, '#4a2e1a'), R(51, 72, 22, 19, '#5a3a22'));
  o.push(R(61, 68, 2, 23, '#2e1c10'));
  for (const sy of [75, 81, 86]) for (const sx of [54, 58, 66, 70]) o.push(R(sx, sy, 1, 1, '#d4a73c'));
  o.push(R(49, 67, 26, 1, '#d4a73c'));
  // 匾额「大秦寺」
  plaqueBase(o, 44, 40, 36, 12);
  // 台基
  o.push(R(6, 91, 112, 7, '#c2b69c'), R(6, 91, 112, 2, '#ded4bc'), R(6, 97, 112, 3, '#8e826c'));
  for (let y = 93; y < 100; y += 2) o.push(R(44, y, 36, 1, y % 4 === 1 ? '#e6dcc4' : '#9a8e76'));
  o.push(R(0, 100, 124, 2, 'rgba(0,0,0,0.3)'));
  return o;
}
export const CHURCH_PLAQUE = { x: 44, y: 40, w: 36, h: 12, text: '大秦寺' };

/* ===================== 长信镖局 ===================== */

// 长信镖局（148×100）：灰瓦硬山 + 镖旗猎猎 + 朱门金钉 + 金字匾额
export function paintYamen() {
  const W = 148, H = 100, cx = 74, o = [];
  // 旗杆 + 镖旗
  for (const [px, dir] of [[4, 1], [142, -1]]) {
    o.push(R(px, 16, 2, 82, PAL.poleWood), R(px, 16, 1, 82, PAL.poleWoodDark), R(px + dir * 1, 14, 2, 2, PAL.hiltGold));
  }
  // 左旗
  o.push(R(6, 18, 20, 3, PAL.bannerRed), R(6, 21, 16, 3, PAL.bannerRed), R(6, 24, 12, 3, PAL.bannerRed), R(6, 27, 8, 3, PAL.bannerRed), R(6, 30, 4, 3, PAL.bannerRed));
  o.push(R(6, 18, 20, 1, PAL.hiltGold), R(8, 23, 6, 2, PAL.bannerCloth));
  // 右旗
  o.push(R(122, 18, 20, 3, PAL.bannerRed), R(126, 21, 16, 3, PAL.bannerRed), R(130, 24, 12, 3, PAL.bannerRed), R(134, 27, 8, 3, PAL.bannerRed), R(138, 30, 4, 3, PAL.bannerRed));
  o.push(R(122, 18, 20, 1, PAL.hiltGold), R(134, 23, 6, 2, PAL.bannerCloth));
  // 屋顶
  o.push(R(26, 0, 96, 4, PAL.roofRidge), R(26, 0, 96, 1, PAL.roofTileHi));
  o.push(R(16, 0, 11, 8, PAL.roofRidge), R(16, 0, 4, 4, PAL.roofTileHi), R(121, 0, 11, 8, PAL.roofRidge), R(128, 0, 4, 4, PAL.roofTileHi));
  for (let i = 0; i < 7; i++) {
    const w = 96 + i * 7, y = 4 + i * 3, x = cx - w / 2;
    o.push(R(x, y, w, 3, i % 2 ? PAL.roofTile : PAL.roofTileDark));
    o.push(R(x, y, w, 1, PAL.roofTileHi));
    for (let rx = x + 3; rx < x + w - 1; rx += 5) o.push(R(rx, y + 1, 1, 2, PAL.roofRidge));
  }
  o.push(R(8, 25, 132, 4, PAL.roofTileDark), R(8, 25, 132, 2, PAL.roofTile), R(8, 29, 132, 1, PAL.roofRidge));
  o.push(R(4, 22, 8, 4, PAL.roofTile), R(4, 18, 4, 5, PAL.roofTileHi), R(136, 22, 8, 4, PAL.roofTile), R(140, 18, 4, 5, PAL.roofTileHi));
  for (let dx = 12; dx < 136; dx += 4) o.push(R(dx, 30, 2, 1, PAL.hiltGold));
  o.push(R(18, 31, 112, 2, '#221a10'));
  // 斗拱
  o.push(R(16, 33, 116, 5, PAL.timberDark), R(16, 33, 116, 1, PAL.timberHi));
  for (let x = 18; x < 130; x += 7) o.push(R(x, 35, 4, 2, PAL.hiltGold), R(x + 3, 35, 1, 3, PAL.woodRed));
  // 墙体
  o.push(R(14, 38, 120, 48, PAL.wallPlaster));
  o.push(R(14, 38, 120, 1, '#fdf8ea'));
  noise(o, 16, 40, 116, 42, [PAL.wallPlasterDark], 34, 821);
  for (const px of [14, 38, 60, 88, 110, 130]) {
    o.push(R(px, 38, 5, 48, PAL.timberDark), R(px, 38, 1, 48, PAL.timberHi), R(px + 4, 38, 1, 48, '#221a10'));
  }
  // 墙裙砖
  o.push(R(14, 76, 120, 10, PAL.wallBrick), R(14, 76, 120, 1, PAL.wallBrickHi), R(14, 77, 120, 1, PAL.wallBrickDark));
  for (let bx = 20; bx < 132; bx += 12) o.push(R(bx, 78, 1, 8, PAL.wallBrickDark));
  o.push(R(14, 85, 120, 1, PAL.wallBase));
  // 侧窗
  for (const wx of [22, 112]) {
    o.push(R(wx - 1, 50, 15, 18, PAL.timberDark), R(wx, 51, 13, 16, PAL.windowDark));
    for (let k = wx + 3; k < wx + 13; k += 4) o.push(R(k, 51, 1, 16, PAL.latticeGold));
    o.push(R(wx, 57, 13, 1, PAL.latticeGold), R(wx, 63, 13, 1, PAL.latticeGold));
    o.push(R(wx - 1, 68, 15, 1, '#b8ac92'));
  }
  // 朱漆大门
  o.push(R(52, 50, 44, 38, PAL.timberDark), R(52, 50, 44, 1, PAL.timberHi));
  o.push(R(55, 53, 38, 34, T.red), R(55, 53, 38, 1, T.hi), R(73, 53, 2, 34, T.dark));
  for (const sy of [58, 64, 70, 76, 82]) for (const sx of [58, 62, 66, 79, 83, 87]) o.push(R(sx, sy, 1, 1, G.hi));
  o.push(R(70, 68, 3, 4, G.hi), R(75, 68, 3, 4, G.hi), R(71, 69, 1, 2, '#5a4010'), R(76, 69, 1, 2, '#5a4010'));
  o.push(R(55, 86, 38, 1, PAL.wallBrickDark));
  // 匾额「长信镖局」
  plaqueBase(o, 48, 39, 52, 13);
  // 石台基
  o.push(R(10, 86, 128, 9, '#b8ac96'), R(10, 86, 128, 2, '#d8ceb8'), R(10, 93, 128, 2, '#8a8070'));
  for (let y = 88; y < 96; y += 2) o.push(R(56, y, 36, 1, y % 4 === 0 ? '#d8ceb8' : '#8a8070'));
  o.push(R(4, 96, 140, 2, 'rgba(0,0,0,0.3)'));
  return o;
}
export const YAMEN_PLAQUE = { x: 48, y: 39, w: 52, h: 13, text: '长信镖局' };

/* ===================== 湖心亭 ===================== */

// 曲江池 · 湖心亭（72×86）：石栏台基 + 朱柱 + 重檐攒尖 + 鎏金宝顶
export function paintPavilion() {
  const W = 72, H = 86, cx = 36, o = [];
  // 宝顶
  o.push(R(35, 7, 2, 6, '#e0b448'), R(33, 11, 6, 5, '#e0b448'), R(34, 12, 2, 2, '#f4e09a'), R(34, 16, 4, 3, '#8a6a2c'));
  // 上层屋顶
  for (let i = 0; i < 5; i++) {
    const w = 12 + i * 8, y = 18 + i * 3, x = cx - w / 2;
    o.push(R(x, y, w, 3, i % 2 ? PAL.roofTile : PAL.roofTileDark));
    o.push(R(x, y, w, 1, PAL.roofTileHi));
    for (let rx = x + 2; rx < x + w - 1; rx += 4) o.push(R(rx, y + 1, 1, 2, PAL.roofRidge));
  }
  o.push(R(10, 30, 52, 4, PAL.roofTile), R(10, 30, 52, 1, PAL.roofTileHi), R(10, 33, 52, 1, PAL.roofTileDark));
  o.push(R(4, 27, 8, 4, PAL.roofTile), R(2, 24, 4, 4, PAL.roofTileHi), R(60, 27, 8, 4, PAL.roofTile), R(66, 24, 4, 4, PAL.roofTileHi));
  o.push(R(14, 34, 44, 1, '#221a10'));
  // 上层额枋
  o.push(R(20, 35, 32, 6, PAL.woodRed), R(20, 35, 32, 1, PAL.woodRedHi), R(20, 40, 32, 1, PAL.woodRedDark));
  for (let gx = 23; gx < 50; gx += 5) o.push(R(gx, 37, 2, 1, PAL.hiltGold));
  // 下层屋顶
  for (let i = 0; i < 5; i++) {
    const w = 36 + i * 8, y = 38 + i * 3, x = cx - w / 2;
    o.push(R(x, y, w, 3, i % 2 ? PAL.roofTileDark : PAL.roofTile));
    o.push(R(x, y, w, 1, PAL.roofTileHi));
    for (let rx = x + 2; rx < x + w - 1; rx += 4) o.push(R(rx, y + 1, 1, 2, PAL.roofRidge));
  }
  o.push(R(2, 51, 68, 4, PAL.roofTile), R(2, 51, 68, 1, PAL.roofTileHi), R(2, 54, 68, 1, PAL.roofTileDark));
  o.push(R(0, 48, 6, 4, PAL.roofTile), R(0, 45, 3, 4, PAL.roofTileHi), R(66, 48, 6, 4, PAL.roofTile), R(69, 45, 3, 4, PAL.roofTileHi));
  for (let dx = 4; dx < 68; dx += 4) o.push(R(dx, 55, 2, 1, PAL.hiltGold));
  o.push(R(6, 56, 60, 1, '#221a10'));
  // 亭身：四柱 + 栏杆 + 挂灯
  o.push(R(10, 57, 52, 17, '#2a1c12'));
  for (const px of [8, 21, 47, 60]) {
    o.push(R(px, 57, 5, 18, PAL.woodRed), R(px, 57, 1, 18, PAL.woodRedHi), R(px + 4, 57, 1, 18, PAL.woodRedDark));
    o.push(R(px - 1, 73, 7, 2, '#9a8e7a'));
  }
  o.push(R(12, 64, 48, 2, PAL.woodRed), R(12, 64, 48, 1, PAL.woodRedHi));
  for (let rx = 15; rx < 60; rx += 5) o.push(R(rx, 66, 2, 7, PAL.woodRedDark));
  o.push(R(12, 71, 48, 2, PAL.woodRedDark));
  // 亭中挂灯
  o.push(R(33, 58, 6, 8, PAL.lanternRed), R(33, 58, 6, 2, PAL.lanternRedHi), R(33, 57, 6, 1, PAL.lanternGold), R(33, 66, 6, 1, PAL.lanternGold), R(35, 67, 2, 3, PAL.lanternTassel));
  // 台基
  o.push(R(4, 75, 64, 11, '#b0a490'), R(4, 75, 64, 2, '#d2c8b4'), R(4, 84, 64, 2, '#7e7464'));
  for (const px of [4, 22, 46, 64]) o.push(R(px, 73, 4, 8, '#d2c8b4'), R(px + 3, 73, 1, 8, '#8e8470'));
  for (let y = 77; y < 86; y += 2) o.push(R(27, y, 18, 1, y % 4 === 1 ? '#e0d6c2' : '#8a8070'));
  return o;
}

/* ===================== 朱雀牌坊 ===================== */

// 街心牌坊（136×68）：四柱三间 + 彩画额枋 + 绿琉璃小瓦顶 + 金匾
export function paintArchway() {
  const W = 136, H = 68, o = [];
  // 四柱
  for (const px of [8, 40, 90, 122]) {
    o.push(R(px, 30, 5, 34, PAL.woodRed), R(px, 30, 1, 34, PAL.woodRedHi), R(px + 4, 30, 1, 34, PAL.woodRedDark));
  }
  // 柱础石
  for (const px of [8, 40, 90, 122]) {
    o.push(R(px - 2, 60, 9, 7, '#a89c88'), R(px - 2, 60, 9, 1, '#c8bca6'), R(px - 2, 66, 9, 1, '#7a705e'));
  }
  // 主额枋（青绿彩画 + 金线）
  o.push(R(2, 26, 132, 9, '#2f4a44'), R(2, 26, 132, 1, PAL.hiltGold), R(2, 34, 132, 1, '#1c2e2a'), R(2, 30, 132, 1, '#3e6258'));
  for (let x = 14; x < 128; x += 12) o.push(R(x, 28, 5, 3, PAL.woodRed), R(x + 2, 28, 1, 3, PAL.hiltGold));
  // 次间小额枋
  o.push(R(13, 38, 27, 4, PAL.woodRed), R(13, 38, 27, 1, PAL.woodRedHi), R(96, 38, 26, 4, PAL.woodRed), R(96, 38, 26, 1, PAL.woodRedHi));
  // 中间匾额
  plaqueBase(o, 50, 18, 36, 14);
  // 主楼屋顶
  o.push(R(46, 1, 44, 3, PAL.roofRidge), R(46, 1, 44, 1, PAL.roofTileHi));
  o.push(R(41, 0, 6, 5, PAL.roofRidge), R(89, 0, 6, 5, PAL.roofRidge));
  for (let i = 0; i < 3; i++) {
    const w = 48 + i * 4, y = 4 + i * 3, x = 68 - w / 2;
    o.push(R(x, y, w, 3, i % 2 ? PAL.roofTile : PAL.roofTileDark), R(x, y, w, 1, PAL.roofTileHi));
    for (let rx = x + 2; rx < x + w - 1; rx += 4) o.push(R(rx, y + 1, 1, 2, PAL.roofRidge));
  }
  o.push(R(38, 13, 60, 3, PAL.roofTileDark), R(38, 13, 60, 1, PAL.roofTile));
  o.push(R(32, 10, 8, 4, PAL.roofTile), R(32, 7, 4, 4, PAL.roofTileHi), R(96, 10, 8, 4, PAL.roofTile), R(100, 7, 4, 4, PAL.roofTileHi));
  // 左右次楼屋顶
  for (const ox of [0, 70]) {
    o.push(R(ox + 10, 8, 26, 3, PAL.roofRidge), R(ox + 10, 8, 26, 1, PAL.roofTileHi));
    for (let i = 0; i < 2; i++) {
      const w = 26 + i * 4, y = 11 + i * 3, x = ox + 23 - w / 2;
      o.push(R(x, y, w, 3, i % 2 ? PAL.roofTile : PAL.roofTileDark), R(x, y, w, 1, PAL.roofTileHi));
      for (let rx = x + 2; rx < x + w - 1; rx += 4) o.push(R(rx, y + 1, 1, 2, PAL.roofRidge));
    }
    o.push(R(ox + 5, 17, 36, 3, PAL.roofTileDark), R(ox + 5, 17, 36, 1, PAL.roofTile));
    o.push(R(ox + 1, 14, 6, 3, PAL.roofTile), R(ox + 1, 12, 3, 3, PAL.roofTileHi), R(ox + 39, 14, 6, 3, PAL.roofTile));
  }
  return o;
}
export const ARCH_PLAQUE = { x: 50, y: 18, w: 36, h: 14, text: '朱雀大街' };

/* ===================== 比武台 ===================== */

// 擂台（120×92）：飞檐彩棚 + 朱柱 + 红绸台口 + 石阶 + 金字匾「比武台」
export function paintArenaBig() {
  const W = 120, H = 92, o = [];
  // 屋顶
  o.push(R(18, 0, 84, 4, PAL.roofRidge), R(18, 0, 84, 1, PAL.roofTileHi));
  o.push(R(8, 0, 11, 8, PAL.roofRidge), R(8, 0, 4, 4, PAL.roofTileHi), R(101, 0, 11, 8, PAL.roofRidge), R(108, 0, 4, 4, PAL.roofTileHi));
  for (let i = 0; i < 4; i++) {
    const w = 96 + i * 6, y = 4 + i * 3, x = 60 - w / 2;
    o.push(R(x, y, w, 3, i % 2 ? PAL.roofTile : PAL.roofTileDark), R(x, y, w, 1, PAL.roofTileHi));
    for (let rx = x + 3; rx < x + w - 1; rx += 5) o.push(R(rx, y + 1, 1, 2, PAL.roofRidge));
  }
  o.push(R(2, 16, 116, 4, PAL.roofTileDark), R(2, 16, 116, 2, PAL.roofTile), R(2, 20, 116, 1, PAL.roofRidge));
  o.push(R(0, 13, 8, 4, PAL.roofTile), R(0, 10, 4, 4, PAL.roofTileHi), R(112, 13, 8, 4, PAL.roofTile), R(116, 10, 4, 4, PAL.roofTileHi));
  for (let dx = 6; dx < 114; dx += 4) o.push(R(dx, 21, 2, 1, PAL.hiltGold));
  // 红绸彩带
  o.push(R(8, 22, 104, 4, PAL.awningRed), R(8, 22, 104, 1, PAL.awningRedHi));
  for (let fx = 12; fx < 110; fx += 8) o.push(R(fx, 26, 4, 3, PAL.awningRedDark));
  // 匾额
  plaqueBase(o, 36, 21, 48, 13);
  // 朱柱
  for (const px of [10, 104]) {
    o.push(R(px, 26, 6, 44, PAL.woodRed), R(px, 26, 2, 44, PAL.woodRedHi), R(px + 4, 26, 2, 44, PAL.woodRedDark));
  }
  // 台内暗场
  o.push(R(16, 30, 88, 36, '#2a1c12'));
  // 兵器架剪影
  o.push(R(24, 44, 16, 3, '#5a3e24'), R(28, 34, 1, 22, '#9a9488'), R(32, 36, 1, 20, '#9a9488'), R(36, 34, 1, 22, '#9a9488'), R(28, 33, 1, 2, PAL.hiltGold), R(36, 33, 1, 2, PAL.hiltGold));
  o.push(R(80, 44, 16, 3, '#5a3e24'), R(84, 34, 1, 22, '#9a9488'), R(88, 36, 1, 20, '#9a9488'), R(92, 34, 1, 22, '#9a9488'), R(84, 33, 1, 2, PAL.hiltGold), R(92, 33, 1, 2, PAL.hiltGold));
  // 台基（石砌）
  o.push(R(6, 56, 108, 28, PAL.wallBrick));
  o.push(R(6, 56, 108, 3, PAL.stoneRoad), R(6, 56, 108, 1, PAL.stoneRoadHi));
  for (let y = 62; y < 84; y += 5) {
    o.push(R(6, y, 108, 1, PAL.wallBrickDark));
    for (let bx = (y % 10 === 2 ? 6 : 14); bx < 114; bx += 15) o.push(R(bx, y, 1, 5, PAL.wallBrickDark));
  }
  // 台口红绸 + 金边流苏
  o.push(R(12, 60, 96, 9, PAL.awningRed), R(12, 60, 96, 1, PAL.awningRedHi), R(12, 68, 96, 1, PAL.awningRedDark));
  for (let fx = 14; fx < 106; fx += 6) o.push(R(fx, 62, 3, 2, PAL.hiltGold), R(fx + 1, 69, 1, 4, PAL.awningRedDark));
  o.push(R(12, 60, 3, 9, PAL.awningRedDark), R(105, 60, 3, 9, PAL.awningRedDark));
  // 踏跺
  for (let y = 77; y < 90; y += 3) o.push(R(44, y, 32, 2, PAL.stoneRoadHi), R(44, y + 2, 32, 1, PAL.wallBase));
  o.push(R(40, 75, 4, 14, PAL.stoneRoadHi), R(76, 75, 4, 14, PAL.stoneRoadHi));
  o.push(R(2, 86, 116, 4, 'rgba(0,0,0,0.3)'));
  return o;
}
export const ARENA_PLAQUE = { x: 36, y: 21, w: 48, h: 13, text: '比武台' };

/* ===================== 市井装饰 ===================== */

// 石狮（20×30）
export function paintLion() {
  return [
    // 须弥座
    R(2, 22, 16, 8, '#a89c88'), R(2, 22, 16, 1, '#c8bca6'), R(2, 28, 16, 2, '#7a705e'), R(4, 24, 12, 1, '#8e8470'),
    // 狮身
    R(5, 12, 10, 11, '#c4b8a0'), R(6, 12, 4, 9, '#ded2ba'), R(12, 13, 3, 10, '#9e927c'),
    // 后腿与前爪
    R(6, 20, 3, 4, '#b4a890'), R(12, 20, 3, 4, '#9e927c'), R(5, 23, 4, 2, '#ded2ba'), R(12, 23, 4, 2, '#c4b8a0'),
    // 鬃毛
    R(4, 6, 3, 8, '#9e927c'), R(14, 6, 3, 8, '#8e826c'), R(5, 4, 10, 3, '#b4a890'), R(7, 3, 6, 2, '#c4b8a0'),
    // 头
    R(6, 6, 8, 7, '#d8ccb4'), R(7, 7, 3, 3, '#f0e6d0'), R(11, 7, 2, 2, '#2a241c'),
    R(8, 10, 4, 2, '#f0e6d0'), R(9, 11, 2, 1, '#5a4e3c'), R(6, 6, 2, 2, '#b4a890'), R(12, 6, 2, 2, '#b4a890'),
    // 绣球/尾
    R(15, 14, 3, 3, '#c9a227'), R(16, 15, 1, 1, '#f0d070'),
    R(2, 29, 16, 1, 'rgba(0,0,0,0.3)'),
  ];
}

// 铜香炉（24×32）
export function paintCenser() {
  return [
    // 石座
    R(4, 26, 16, 6, '#a89c88'), R(4, 26, 16, 1, '#c8bca6'), R(4, 30, 16, 2, '#7a705e'),
    // 三足
    R(6, 21, 3, 6, '#4e4028'), R(11, 22, 2, 5, '#3e3220'), R(16, 21, 3, 6, '#4e4028'),
    // 鼎身
    R(4, 12, 16, 10, '#6e5a3a'), R(6, 10, 12, 3, '#8a7248'), R(3, 14, 18, 6, '#7e6640'),
    R(5, 13, 3, 8, '#b89a52'), R(16, 13, 3, 8, '#4e4028'), R(3, 15, 18, 1, '#c9a84a'), R(4, 20, 16, 1, '#3e3220'),
    // 双耳
    R(1, 6, 3, 8, '#8a7248'), R(20, 6, 3, 8, '#6e5a3a'), R(1, 6, 3, 2, '#c9a84a'), R(20, 6, 3, 2, '#b89a52'),
    // 炉盖与钮
    R(7, 6, 10, 4, '#6e5a3a'), R(8, 5, 8, 1, '#b89a52'), R(10, 2, 4, 4, '#c9a84a'), R(11, 3, 2, 2, '#f0d070'),
  ];
}

// 石灯（12×32）
export function paintStoneLamp() {
  return [
    R(2, 27, 8, 5, '#9c9282'), R(2, 27, 8, 1, '#c2b8a4'), R(2, 31, 8, 1, '#6e665a'),
    R(5, 16, 2, 11, '#8a8070'), R(5, 16, 1, 11, '#b4aa96'),
    R(2, 9, 8, 8, '#7e7668'), R(3, 10, 6, 6, '#f0c060'), R(4, 11, 2, 2, '#ffe9a0'), R(3, 14, 6, 2, '#d89a3c'),
    R(1, 6, 10, 3, '#6e6659'), R(1, 6, 10, 1, '#a89c88'), R(5, 3, 2, 3, '#8a8070'), R(4, 2, 4, 1, '#b4aa96'),
    R(1, 31, 10, 1, 'rgba(0,0,0,0.3)'),
  ];
}

// 牡丹花坛（36×20）
export function paintPeonyBed() {
  const o = [
    R(0, 15, 36, 5, '#b0a490'), R(0, 15, 36, 1, '#d2c8b4'), R(0, 19, 36, 1, '#7a705e'),
    R(2, 11, 32, 4, '#5e4a34'), R(2, 11, 32, 1, '#4a3a28'),
  ];
  // 叶丛
  const leaves = [[2, 6, 10, 6], [10, 4, 12, 8], [20, 5, 12, 7], [28, 7, 7, 5], [5, 8, 8, 4], [16, 8, 10, 4]];
  for (const [x, y, w, h] of leaves) o.push(R(x, y, w, h, '#3e6e34'), R(x + 1, y, w - 3, 2, '#5a8a44'));
  for (let i = 0; i < 8; i++) o.push(R(3 + i * 4, 7 + (i % 3), 2, 1, '#6ea050'));
  // 牡丹花头
  const blooms = [[5, 4, '#d85a6a', '#f09aa8'], [12, 2, '#f0e0d0', '#ffffff'], [19, 5, '#d8a83a', '#f4d878'], [26, 3, '#e87a98', '#f8b8c8'], [31, 7, '#d85a6a', '#f09aa8']];
  for (const [fx, fy, c1, c2] of blooms) {
    o.push(R(fx, fy + 1, 5, 4, c1), R(fx + 1, fy, 3, 1, c1), R(fx + 1, fy + 1, 2, 2, c2), R(fx + 3, fy + 3, 1, 1, '#f0d070'));
  }
  return o;
}

// 太湖石（26×36）
export function paintRockery() {
  return [
    R(6, 20, 14, 12, '#9a9488'), R(6, 20, 4, 10, '#c2bcb0'), R(17, 22, 3, 10, '#6e685e'),
    R(4, 10, 14, 12, '#a8a296'), R(4, 10, 4, 9, '#d0cab8'), R(15, 13, 3, 9, '#6e685e'),
    R(8, 3, 10, 9, '#b2ac9e'), R(8, 3, 4, 5, '#d8d2c0'), R(15, 6, 3, 5, '#7a7468'),
    R(9, 0, 4, 4, '#b2ac9e'), R(9, 0, 2, 2, '#d8d2c0'),
    // 孔洞
    R(9, 14, 3, 4, '#4a4640'), R(13, 22, 3, 4, '#4a4640'), R(11, 7, 2, 3, '#5a564e'),
    // 苔藓
    R(5, 30, 4, 2, '#5a8a44'), R(16, 29, 4, 2, '#4a7a3c'), R(3, 20, 2, 2, '#6a9a50'),
    R(3, 33, 20, 3, 'rgba(0,0,0,0.26)'),
  ];
}

// 翠竹（22×50）
export function paintBamboo() {
  const o = [];
  for (const [bx, top] of [[4, 10], [10, 2], [16, 14]]) {
    o.push(R(bx, top, 2, 48 - top, '#4a8a3e'), R(bx, top, 1, 48 - top, '#7ab864'));
    for (let y = top + 3; y < 48; y += 6) o.push(R(bx, y, 2, 1, '#2e5e28'));
  }
  // 竹叶
  const leaf = (x, y, c) => { o.push(R(x, y, 4, 1, c), R(x + 3, y + 1, 3, 1, c), R(Math.max(0, x - 1), y + 1, Math.min(3, x + 2), 1, c)); };
  leaf(0, 8, '#6eaa56'); leaf(12, 4, '#8cc46a'); leaf(6, 16, '#6eaa56'); leaf(14, 18, '#8cc46a'); leaf(0, 24, '#5a9a48'); leaf(15, 28, '#6eaa56'); leaf(3, 32, '#8cc46a');
  o.push(R(2, 48, 18, 1, 'rgba(0,0,0,0.28)'));
  return o;
}

// 告示牌（24×36）
export function paintNotice() {
  return [
    R(10, 20, 4, 15, '#6e5232'), R(10, 20, 1, 15, '#8a6a42'), R(6, 33, 12, 2, '#5a4228'),
    R(2, 8, 20, 17, '#8a6a42'), R(2, 8, 20, 1, '#b08a56'), R(2, 24, 20, 1, '#5a4228'), R(1, 8, 1, 17, '#5a4228'), R(22, 8, 1, 17, '#5a4228'),
    R(0, 2, 24, 5, '#3c4a56'), R(0, 2, 24, 1, '#617684'), R(1, 7, 22, 1, '#262e36'), R(3, 0, 2, 2, '#3c4a56'), R(19, 0, 2, 2, '#3c4a56'),
    // 告示纸
    R(4, 11, 7, 10, '#f0e6cc'), R(12, 10, 7, 9, '#f0e6cc'), R(5, 13, 5, 1, '#5a4e3c'), R(5, 15, 4, 1, '#5a4e3c'), R(5, 17, 5, 1, '#5a4e3c'), R(13, 12, 4, 1, '#5a4e3c'), R(13, 14, 5, 1, '#5a4e3c'), R(13, 16, 3, 1, '#5a4e3c'),
    R(17, 17, 2, 2, '#b23a2e'), // 朱印
  ];
}

// 板车货车（36×26）
export function paintCart() {
  return [
    // 车厢
    R(6, 7, 24, 8, '#a08050'), R(6, 7, 24, 1, '#c4a46c'), R(6, 14, 24, 1, '#6e5232'), R(6, 7, 1, 8, '#c4a46c'), R(29, 7, 1, 8, '#6e5232'),
    R(7, 11, 22, 1, '#8a6a42'),
    // 货物：麻袋、坛子、布卷
    R(9, 3, 7, 4, '#d8c08a'), R(9, 3, 7, 1, '#f0dcae'), R(11, 2, 3, 1, '#c4aa72'),
    R(18, 2, 5, 5, '#5a4630'), R(19, 1, 3, 1, '#8a6a42'), R(18, 3, 1, 4, '#3e2c1a'), R(22, 3, 1, 4, '#7a6040'),
    R(24, 4, 5, 3, '#3e6a96'), R(24, 4, 5, 1, '#5e88b8'), R(24, 6, 5, 1, '#2e4468'),
    // 扶手
    R(30, 9, 6, 2, '#6e5232'), R(30, 9, 6, 1, '#8a6a42'),
    // 车轮
    R(5, 15, 10, 10, '#3e2c1a'), R(7, 17, 6, 6, '#8a6a42'), R(9, 19, 2, 2, '#3e2c1a'), R(8, 16, 1, 1, '#b08a56'), R(5, 20, 10, 1, '#5a4228'), R(10, 15, 1, 10, '#5a4228'),
    R(22, 17, 9, 8, '#3e2c1a'), R(24, 19, 5, 4, '#8a6a42'), R(26, 20, 1, 2, '#3e2c1a'),
    R(4, 25, 28, 1, 'rgba(0,0,0,0.3)'),
  ];
}

// 荷花（22×14，浮于水面）
export function paintLotus() {
  return [
    R(1, 8, 8, 3, '#3e7a4a'), R(2, 9, 6, 1, '#5a9a5c'), R(12, 9, 8, 3, '#4a8a52'), R(13, 8, 5, 1, '#6eaa6a'),
    R(8, 2, 3, 4, '#e88aa0'), R(6, 4, 2, 2, '#f4b4c4'), R(11, 4, 2, 2, '#f4b4c4'), R(9, 4, 1, 1, '#f0d070'), R(8, 2, 3, 1, '#f8c8d4'),
    R(17, 3, 3, 5, '#e87a98'), R(18, 3, 1, 3, '#f8b8c8'), R(4, 11, 12, 1, 'rgba(180,230,230,0.35)'),
  ];
}

// 芦苇（16×30，水岸）
export function paintReed() {
  const o = [];
  for (const [x, top] of [[3, 8], [7, 4], [11, 10], [13, 6]]) {
    o.push(R(x, top, 1, 28 - top, '#6a9a4a'));
    o.push(R(x - 1, top - 2, 3, 6, '#7a5230'), R(x - 1, top - 2, 3, 1, '#a07448'));
  }
  o.push(R(1, 14, 4, 1, '#8cba62'), R(10, 18, 4, 1, '#8cba62'), R(5, 22, 4, 1, '#7aa854'), R(12, 26, 3, 1, '#7aa854'));
  return o;
}

// 画舫（56×30，浮于水面）
export function paintBoat() {
  return [
    // 船身
    R(2, 17, 52, 5, '#5e3a22'), R(6, 22, 44, 3, '#4a2e1a'), R(0, 13, 6, 6, '#5e3a22'), R(50, 13, 6, 6, '#5e3a22'),
    R(4, 17, 48, 1, '#8a5a34'), R(1, 13, 4, 2, '#8a5a34'), R(51, 13, 4, 2, '#8a5a34'),
    // 船舱
    R(14, 7, 28, 10, '#8a3a28'), R(14, 7, 28, 1, '#b05a3c'), R(14, 16, 28, 1, '#5a2418'),
    R(17, 10, 5, 5, '#f0d070'), R(24, 10, 5, 5, '#f0d070'), R(31, 10, 5, 5, '#f0d070'),
    R(18, 11, 1, 3, '#8a6a2c'), R(25, 11, 1, 3, '#8a6a2c'), R(32, 11, 1, 3, '#8a6a2c'),
    // 舱顶
    R(10, 3, 36, 5, '#3c4a56'), R(10, 3, 36, 1, '#617684'), R(6, 2, 7, 3, '#3c4a56'), R(43, 2, 7, 3, '#3c4a56'),
    R(10, 8, 36, 1, '#262e36'),
    // 彩绸
    R(14, 14, 28, 2, '#b23a2e'), R(15, 15, 26, 1, '#e8cf8a'),
    // 灯笼与旗
    R(42, 8, 4, 5, '#c23a28'), R(42, 8, 4, 1, '#e05a3a'), R(43, 13, 2, 2, '#a8342c'),
    R(46, 0, 1, 10, '#6e5232'), R(47, 1, 7, 4, '#b23a2e'), R(47, 1, 7, 1, '#e8cf8a'),
    // 水线
    R(2, 25, 52, 3, 'rgba(20,64,78,0.45)'), R(6, 26, 10, 1, 'rgba(190,230,232,0.5)'), R(30, 27, 12, 1, 'rgba(190,230,232,0.4)'),
  ];
}

// 桃树（36×48，曲江春色）
export function paintPeachTree() {
  const o = [];
  // 树干与枝
  o.push(R(15, 32, 6, 14, '#6e4a30'), R(15, 32, 1, 14, '#8e6a48'), R(19, 32, 2, 14, '#54361f'), R(12, 44, 4, 2, '#54361f'), R(20, 44, 4, 2, '#54361f'));
  o.push(R(11, 28, 4, 4, '#6e4a30'), R(21, 26, 4, 5, '#6e4a30'), R(16, 24, 3, 8, '#6e4a30'));
  // 花冠（三阶粉）
  o.push(R(12, 8, 14, 7, '#c87288'), R(15, 4, 8, 4, '#c87288'));
  o.push(R(5, 10, 24, 9, '#e292a2'), R(3, 16, 28, 9, '#e292a2'));
  o.push(R(13, 5, 8, 3, '#f6c2cc'), R(7, 11, 8, 3, '#f6c2cc'), R(19, 17, 8, 3, '#f6c2cc'), R(4, 18, 6, 2, '#f6c2cc'));
  o.push(R(7, 14, 5, 4, '#c87288'), R(23, 12, 6, 5, '#c87288'), R(11, 21, 9, 3, '#c87288'));
  // 飘落花瓣
  o.push(R(2, 28, 2, 1, '#f6c2cc'), R(31, 30, 2, 1, '#f6c2cc'), R(6, 35, 2, 1, '#f0a8b8'), R(28, 38, 2, 1, '#f0a8b8'), R(30, 24, 1, 1, '#f6c2cc'));
  o.push(R(8, 46, 20, 1, 'rgba(0,0,0,0.24)'));
  return o;
}

// 松树（36×52，寺院常青）
export function paintPineTree() {
  const o = [
    R(16, 36, 5, 14, '#5a4028'), R(16, 36, 1, 14, '#7e5c3c'), R(19, 36, 2, 14, '#42301c'), R(13, 48, 4, 2, '#42301c'), R(20, 48, 4, 2, '#42301c'),
    // 三层伞盖
    R(15, 2, 6, 6, '#2e5a34'), R(12, 7, 12, 6, '#35683c'), R(9, 12, 18, 7, '#2e5a34'),
    R(6, 15, 24, 7, '#3a7040'), R(3, 20, 30, 8, '#2e5a34'),
    R(8, 26, 22, 7, '#3a7040'), R(2, 29, 32, 8, '#2e5a34'),
    // 受光与暗部
    R(15, 3, 4, 3, '#5a8a4e'), R(11, 9, 6, 3, '#5a8a4e'), R(7, 17, 8, 3, '#5a8a4e'), R(5, 27, 9, 3, '#5a8a4e'),
    R(21, 12, 5, 4, '#22442a'), R(25, 21, 5, 4, '#22442a'), R(24, 31, 7, 4, '#22442a'), R(10, 23, 5, 3, '#22442a'),
    R(8, 50, 22, 1, 'rgba(0,0,0,0.24)'),
  ];
  return o;
}
