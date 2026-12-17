// 昼夜时辰循环 —— 大话式十二时辰意象（纯逻辑，Node 可直测）
// 一个昼夜 = DAY_CYCLE 秒游戏时间；四个锚点（晨/昼/暮/夜）环形平滑插值，
// 输出色调层（叠在世界与 HUD 之间）与灯火增益（夜晚灯笼更亮）。

export const DAY_CYCLE = 240; // 现实秒 / 游戏一昼夜（4 分钟，节奏可见但不闪烁）

// 锚点：p 为相位 [0,1)；rgb null = 无色调；glow 为灯火倍率
const ANCHORS = [
  { p: 0.11, id: 'dawn',  name: '卯时 · 晨', rgb: [255, 196, 130], a: 0.10, glow: 1.3 },
  { p: 0.37, id: 'day',   name: '午时 · 昼', rgb: null,            a: 0,    glow: 1.0 },
  { p: 0.60, id: 'dusk',  name: '酉时 · 暮', rgb: [255, 118, 58],  a: 0.15, glow: 1.55 },
  { p: 0.84, id: 'night', name: '子时 · 夜', rgb: [16, 22, 58],    a: 0.30, glow: 2.2 },
];

function normPhase(time) {
  return ((time % DAY_CYCLE) + DAY_CYCLE) % DAY_CYCLE / DAY_CYCLE;
}

// 时段判定（供 HUD 与调试）
export function dayPhase(time) {
  const p = normPhase(time);
  let best = ANCHORS[0], bd = Infinity;
  for (const a of ANCHORS) {
    const d = Math.min(Math.abs(p - a.p), 1 - Math.abs(p - a.p));
    if (d < bd) { bd = d; best = a; }
  }
  return { ...best, phase: p };
}

// 环形插值：色调 / 透明度 / 灯火增益随时间连续变化
export function dayTint(time) {
  const p = normPhase(time);
  // 找到 p 所处锚点区间 [A, B)
  let ia = ANCHORS.length - 1;
  for (let i = 0; i < ANCHORS.length; i++) {
    if (p < ANCHORS[i].p) { ia = i - 1; break; }
  }
  const A = ANCHORS[(ia + ANCHORS.length) % ANCHORS.length];
  const B = ANCHORS[(ia + 1) % ANCHORS.length];
  const ap = A.p, bp = B.p > A.p ? B.p : B.p + 1;
  const k = (p < ap ? p + 1 : p) - ap;                 // 区间内进度
  const t = Math.max(0, Math.min(1, k / (bp - ap)));   // 0→1
  const mix = t * t * (3 - 2 * t);                     // smoothstep
  // rgb 插值（任一为 null 时取另一端的 alpha 缩放近似）
  let rgb, a;
  if (!A.rgb) { rgb = B.rgb; a = B.a * mix; }
  else if (!B.rgb) { rgb = A.rgb; a = A.a * (1 - mix); }
  else {
    rgb = A.rgb.map((v, i) => Math.round(v + (B.rgb[i] - v) * mix));
    a = A.a + (B.a - A.a) * mix;
  }
  const glow = A.glow + (B.glow - A.glow) * mix;
  const label = mix < 0.5 ? A.name : B.name;
  return { id: mix < 0.5 ? A.id : B.id, name: label, rgb, a, glow, phase: p };
}
