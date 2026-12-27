// 东海龙宫画师（v0.38.0）：海床 / 珠玉 / 珊瑚礁三种地砖，珊瑚、海草、珠贝、海星、海胆、夜明珠柱、海眼旋涡等装饰，
// 以及把岸上殿宇换成海底配色的 seaRecolor。全部是纯函数，输出矩形列表 rects[{x,y,w,h,c}]，Node 可直测。
import { R, noise, seeded, mirrorX, addOutline } from './pixel.js';

// 海底调色板：整体偏青碧，珊瑚用暖色点睛
export const SEA = {
  bed: '#5f8580', bedDark: '#52736e', bedHi: '#6f958d', shell: '#d4dcd0', pebble: '#8fada5',
  pearl: '#a8cec8', pearlHi: '#c9e7e1', pearlLo: '#8eb5af', pearlLine: '#7aa39d',
  reef: '#4c2e3c', reefDark: '#361e2a', reefHi: '#6d4050',
  weedDark: '#1e5a46', weed: '#2e7c5a', weedHi: '#4aa674',
  post: '#2c5656', postHi: '#4a7e7c', postDark: '#1c3838', gold: '#c9a227', goldHi: '#e8c96a',
};
// 珊瑚三色（主色 / 亮色 / 暗色）：红珊瑚 / 橙珊瑚 / 紫珊瑚
export const SEA_CORALS = [
  ['#d8606c', '#f08e92', '#a23c48'],
  ['#e89650', '#f8c084', '#b06028'],
  ['#c070b8', '#e8a2e0', '#884880'],
];
export const SEA_FRAMES = 4;   // 海草 / 旋涡的动画帧数

/* ===================== 地砖（16×16） ===================== */

// 海床（可行走）：青碧细沙 + 潮汐沙纹 + 罕见贝壳小石
export function paintSeabedTile(seed) {
  const out = [R(0, 0, 16, 16, SEA.bed)];
  const rnd = seeded(seed);
  noise(out, 0, 0, 16, 16, [SEA.bedDark, SEA.bedHi], 10, seed + 2);
  const n = 1 + Math.floor(rnd() * 2);
  for (let i = 0; i < n; i++) out.push(R(Math.floor(rnd() * 10), 2 + Math.floor(rnd() * 12), 4 + Math.floor(rnd() * 3), 1, rnd() > 0.5 ? SEA.bedHi : SEA.bedDark));
  if (rnd() > 0.8) {
    const sx = 2 + Math.floor(rnd() * 11), sy = 2 + Math.floor(rnd() * 11);
    out.push(R(sx, sy, 1, 1, SEA.shell), R(sx + 1, sy, 1, 1, SEA.pebble));
  }
  return out;
}

// 珠玉地（水晶宫庭院）：淡青玉砖，四块一方，缝暗棱亮；偶有一点珠光。edges = 相邻海床的方向 → 2px 海床色过渡
export function paintPearlTile(seed, edges) {
  const out = [R(0, 0, 16, 16, SEA.pearl)];
  out.push(R(0, 7, 16, 1, SEA.pearlLine), R(7, 0, 1, 16, SEA.pearlLine));
  out.push(R(0, 0, 16, 1, SEA.pearlHi), R(0, 0, 1, 16, SEA.pearlHi), R(8, 8, 8, 1, SEA.pearlHi), R(8, 8, 1, 8, SEA.pearlHi));
  noise(out, 1, 1, 15, 15, [SEA.pearlLo, SEA.pearlHi], 6, seed + 5);
  if (seed % 3 === 0) out.push(R(3 + (seed * 7) % 9, 11 - (seed * 3) % 7, 1, 1, '#ecf8f4'));
  const rnd = seeded(seed + 9);
  if (edges) {
    const fringe = (bx, by, bw, bh) => { out.push(R(bx, by, bw, bh, SEA.bed)); for (let i = 0; i < bw; i++) for (let j = 0; j < bh; j++) if (rnd() > 0.55) out.push(R(bx + i, by + j, 1, 1, rnd() > 0.5 ? SEA.bedDark : SEA.bedHi)); };
    const dots = (bx, by, horizontal) => { for (let i = 0; i < 8; i++) out.push(R(bx + (horizontal ? i * 2 : 0), by + (horizontal ? 0 : i * 2), 1, 1, SEA.bed)); };
    if (edges.n) { fringe(0, 0, 16, 2); dots(0, 2, true); }
    if (edges.s) { fringe(0, 14, 16, 2); dots(0, 13, true); }
    if (edges.w) { fringe(0, 0, 2, 16); dots(2, 0, false); }
    if (edges.e) { fringe(14, 0, 2, 16); dots(13, 0, false); }
  }
  return out;
}

// 珊瑚礁壁（阻挡）：暗紫礁岩 + 亮暗岩面 + 三色珊瑚枝点。edges = 相邻可走地的方向 → 上缘受光、下缘背光，墙界分明
export function paintCoralTile(seed, edges) {
  const out = [R(0, 0, 16, 16, SEA.reef)];
  const rnd = seeded(seed + 7);
  for (let i = 0; i < 4; i++) {
    const bx = Math.floor(rnd() * 10), by = Math.floor(rnd() * 10), bw = 4 + Math.floor(rnd() * 5), bh = 3 + Math.floor(rnd() * 4);
    out.push(R(bx, by, bw, bh, SEA.reefHi), R(bx, by + bh - 1, bw, 1, SEA.reefDark), R(bx + bw - 1, by, 1, bh, SEA.reefDark));
  }
  noise(out, 0, 0, 16, 16, [SEA.reefDark, SEA.reefHi], 12, seed + 9);
  for (let i = 0; i < 3; i++) {
    const [a, b] = SEA_CORALS[Math.floor(rnd() * SEA_CORALS.length)], x = 1 + Math.floor(rnd() * 12), y = 2 + Math.floor(rnd() * 12);
    out.push(R(x, y, 2, 2, a), R(x, y, 1, 1, b), R(x + 2, y - 1, 1, 2, a));
  }
  if (edges) {
    if (edges.n) { out.push(R(0, 0, 16, 2, '#8a5666'), R(0, 0, 16, 1, '#a87080')); }
    if (edges.s) out.push(R(0, 14, 16, 2, '#24121c'));
    if (edges.w) out.push(R(0, 0, 1, 16, '#24121c'), R(1, 0, 1, 16, '#5a3646'));
    if (edges.e) out.push(R(15, 0, 1, 16, '#24121c'), R(14, 0, 1, 16, '#5a3646'));
  }
  return out;
}

/* ===================== 装饰（1× 像素画，锚点底部中点） ===================== */

// 珊瑚丛（19×23）：礁座上一株分枝珊瑚，三色 × 左右镜像共 6 种
export function paintCoral(seed = 0) {
  const [a, b, c] = SEA_CORALS[seed % SEA_CORALS.length];
  const o = [
    R(3, 20, 13, 2, '#3a2a34'), R(4, 20, 11, 1, '#523c48'),
    R(8, 9, 2, 12, a), R(8, 9, 1, 12, b), R(8, 4, 2, 5, a), R(8, 4, 1, 5, b), R(8, 3, 2, 1, c),
    R(6, 14, 2, 3, a), R(5, 14, 1, 3, b), R(4, 10, 2, 5, a), R(4, 10, 1, 5, b), R(3, 5, 2, 6, a), R(3, 5, 1, 6, b), R(3, 4, 2, 1, c),
    R(10, 12, 2, 3, a), R(11, 12, 1, 3, b), R(12, 8, 2, 5, a), R(13, 8, 1, 5, b), R(13, 3, 2, 6, a), R(14, 3, 1, 6, b), R(13, 2, 2, 1, c),
    R(1, 8, 2, 2, a), R(1, 8, 1, 1, b), R(15, 7, 2, 2, a), R(16, 7, 1, 1, b),
  ];
  const rs = addOutline(o, 19, 23, '#24121c');
  return seed % 2 ? mirrorX(rs, 19) : rs;
}
export const SEA_CORAL_KINDS = 6;

// 海草（16×30）：四片高低不一的长叶，随帧左右摆动（frame 0..3：−1 / 0 / +1 / 0）
export function paintSeaweed(seed = 0, frame = 0) {
  const sway = [-1, 0, 1, 0][frame % SEA_FRAMES];
  // 四角各一枚透明占位：各帧包围盒一致，换帧时锚点不跳
  const o = [R(0, 0, 1, 1, 'rgba(0,0,0,0)'), R(15, 29, 1, 1, 'rgba(0,0,0,0)'), R(1, 28, 14, 2, SEA.weedDark), R(2, 28, 12, 1, '#26704e')];
  const blades = [[3, 9, SEA.weed], [6, 2, SEA.weedHi], [9, 5, SEA.weed], [12, 11, SEA.weedDark]];
  for (const [bx, top, c] of blades) {
    const mid = top + 7;
    o.push(R(bx, mid, 2, 28 - mid, c), R(bx + (c === SEA.weedHi ? 1 : 0), mid, 1, 28 - mid, c === SEA.weedDark ? SEA.weed : SEA.weedHi));
    o.push(R(bx + sway, top, 2, mid - top, c), R(bx + sway + 1, top, 1, mid - top, SEA.weedDark));
    o.push(R(bx + sway * 2, top - 1, 2, 1, SEA.weedHi));
    if (seed % 2) o.push(R(bx + (bx < 8 ? 2 : -2), mid + 2, 2, 1, SEA.weed));
  }
  return o;
}

// 珠贝（14×10）：张开的巨贝含一颗明珠
export function paintClam() {
  return [
    R(1, 6, 12, 3, '#b8a898'), R(2, 6, 10, 1, '#d8c8b4'), R(1, 8, 12, 1, '#8a7a6c'),
    R(3, 7, 1, 1, '#d8c8b4'), R(6, 7, 1, 1, '#d8c8b4'), R(9, 7, 1, 1, '#d8c8b4'),
    R(2, 2, 10, 4, '#c8b8a6'), R(3, 1, 8, 1, '#e0d2be'), R(2, 5, 10, 1, '#9a8a7a'),
    R(5, 3, 4, 3, '#f2f6f2'), R(5, 3, 4, 1, '#ffffff'), R(6, 2, 2, 1, '#ffffff'), R(5, 5, 4, 1, '#c8dcd8'),
    R(0, 9, 14, 1, 'rgba(0,0,0,0.3)'),
  ];
}

// 海星（9×9，不阻挡）：五角星，橙 / 蓝两色
export function paintStarfish(seed = 0) {
  const [a, b] = seed % 2 ? ['#5a8ad0', '#8ab0e8'] : ['#e8884a', '#f8b878'];
  const o = [R(4, 0, 1, 9, a), R(0, 4, 9, 1, a), R(2, 2, 1, 1, a), R(3, 3, 1, 1, a), R(6, 6, 1, 1, a), R(5, 5, 1, 1, a),
    R(6, 2, 1, 1, a), R(5, 3, 1, 1, a), R(2, 6, 1, 1, a), R(3, 5, 1, 1, a), R(4, 4, 1, 1, b), R(4, 1, 1, 2, b), R(1, 4, 2, 1, b)];
  return o;
}

// 海胆（8×8，阻挡）：墨紫刺球
export function paintUrchin() {
  const o = [R(2, 3, 4, 4, '#3c2c4c'), R(3, 3, 2, 1, '#6c588c'), R(3, 4, 1, 1, '#8a76ac')];
  for (const [x, y] of [[3, 1], [4, 0], [3, 7], [4, 6], [1, 3], [0, 4], [6, 3], [7, 4], [1, 1], [6, 1], [1, 6], [6, 6]]) o.push(R(x, y, 1, 1, '#2a1e38'));
  return o;
}

// 夜明珠柱（12×40）：青玉柱顶托一颗明珠（龙宫的路灯，冷光由渲染层叠加）
export function paintPearlLamp() {
  return [
    R(2, 35, 8, 5, SEA.postDark), R(2, 35, 8, 1, SEA.postHi), R(1, 39, 10, 1, 'rgba(0,0,0,0.3)'),
    R(5, 20, 2, 15, SEA.post), R(5, 20, 1, 15, SEA.postHi), R(3, 33, 6, 2, SEA.post), R(3, 33, 6, 1, SEA.gold),
    R(2, 16, 8, 5, SEA.post), R(2, 16, 8, 1, SEA.postHi), R(3, 21, 6, 1, SEA.postDark),
    R(3, 9, 6, 7, '#e4f2ee'), R(4, 8, 4, 1, '#f4fbf8'), R(3, 14, 6, 2, '#b8dcd6'), R(4, 10, 2, 2, '#ffffff'),
    R(1, 7, 2, 3, SEA.gold), R(9, 7, 2, 3, SEA.gold), R(2, 6, 1, 1, SEA.goldHi), R(10, 6, 1, 1, SEA.goldHi),
  ];
}

// 海眼旋涡（16×16，铺在水面上）：三圈螺旋亮点逐帧转动，中心暗渊
export function paintWhirlpool(frame = 0) {
  const o = [];
  for (let ring = 0; ring < 3; ring++) {
    const r = 2.6 + ring * 1.8;
    for (let a = 0; a < 360; a += 40) {
      const rad = (a + ring * 25 + frame * 10) * Math.PI / 180;
      const x = 8 + Math.round(Math.cos(rad) * (r + a / 360 * 1.2)), y = 8 + Math.round(Math.sin(rad) * (r * 0.8 + a / 360 * 1));
      o.push(R(x, y, 1, 1, ring === 0 ? '#e8f8fc' : ring === 1 ? '#a8dce8' : '#78b8cc'));
    }
  }
  o.push(R(7, 7, 2, 2, '#16384c'), R(6, 6, 1, 1, '#2a5a72'));
  return o;
}

/* ===================== 海底配色：岸上殿宇搬到水下 ===================== */

function hsl(hex) {
  const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [-1, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hex(h, s, l) {
  const f = n => {
    const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255);
  };
  return '#' + ((1 << 24) | (f(0) << 16) | (f(8) << 8) | f(4)).toString(16).slice(1);
}
const SEA_TINT = new Map();
// 单色换算：朱红 / 橙红（柱、墙、匾底）→ 青玉；深褐（木、墨线）→ 深海蓝；米白灰（墙、阶石）→ 珍珠白；金饰与青蓝保留
export function seaColor(c) {
  if (typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c)) return c;
  const key = c.toLowerCase();
  if (SEA_TINT.has(key)) return SEA_TINT.get(key);
  const [h, s, l] = hsl(key);
  let out = key;
  if (h >= 0 && (h >= 330 || h < 28)) out = hex(186, Math.max(0.28, s * 0.9), l);
  else if (h < 52) {
    if (l < 0.28) out = hex(208, Math.min(1, s * 1.1), l * 0.9);
    else if (s < 0.45) out = hex(182, s * 0.6, Math.min(0.96, l + 0.015));
  }
  SEA_TINT.set(key, out);
  return out;
}
// 整张画稿换海底配色（rgba 半透明色原样保留）
export function seaRecolor(rects) {
  return rects.map(r => (typeof r.c === 'string' && r.c[0] === '#' ? { ...r, c: seaColor(r.c) } : r));
}
