// 天下舆图（全局地图）与长安城门的纯数据：供渲染层（render/ui.js、render/game.js）与回归测试共用
// 坐标均为 512×384 逻辑画布上的绝对像素；节点缩略图由 buildMinimap 缓存后按 tx/ty/tw/th 绘制。
import { VIEW_W, VIEW_H } from './constants.js';

// 全局地图面板（模态浮层，画在 HUD 之上）
export const WORLD_MAP_BOX = { x: 26, y: 12, w: 460, h: 352 };

// 天下节点：四张地图的缩略图卡片（位置 / 尺寸与地图宽高比一致）
export const ATLAS_NODES = [
  { id: 'changan',   name: '长安城',   sub: '皇城 · 东西市 · 慈恩寺',
    tx: 40,  ty: 100, tw: 101, th: 79,  mapW: 112, mapH: 88 },
  { id: 'east',      name: '长安东郊', sub: '野外 · 练级猎场',
    tx: 190, ty: 76,  tw: 58,  th: 47,  mapW: 64,  mapH: 52 },
  { id: 'jiangzhou', name: '江州城',   sub: '水城 · 苇荡 · 金山寺',
    tx: 300, ty: 76,  tw: 58,  th: 42,  mapW: 72,  mapH: 52 },
  { id: 'aolai',     name: '傲来国',   sub: '渔村 · 渡口 · 栈桥',
    tx: 190, ty: 176, tw: 58,  th: 47,  mapW: 64,  mapH: 52 },
  { id: 'huaguo',    name: '花果山',   sub: '水帘洞 · 美猴王',
    tx: 300, ty: 176, tw: 58,  th: 50,  mapW: 64,  mapH: 56 },
];

// 节点卡片外框：缩略图外扩 5px，上方留标题、下方留副标题
export function atlasCard(n) {
  return { x: n.tx - 5, y: n.ty - 17, w: n.tw + 10, h: n.th + 32 };
}

// 节点间连线（from/to 必须存在于 ATLAS_NODES；label 画在连线中点附近）
export const ATLAS_LINKS = [
  { from: 'changan', to: 'east',      label: '出城门',   lx: 165, ly: 112, dashed: false },
  { from: 'changan', to: 'aolai',     label: '金光门',   lx: 165, ly: 170, dashed: true },
  { from: 'aolai',   to: 'huaguo',    label: '东岙栈桥', lx: 274, ly: 199, dashed: false },
  { from: 'east',    to: 'jiangzhou', label: '东郊东口', lx: 274, ly: 97,  dashed: false },
];

// 城门 / 渡口指引（与 world.js 的 GATES / exits 对应；全局地图底部速查表用）
export const GATE_GUIDE = [
  { map: 'changan', dir: '东门', gate: '春明门', to: 'east',   dest: '长安东郊' },
  { map: 'changan', dir: '南门', gate: '明德门', to: 'east',   dest: '长安东郊（南口）' },
  { map: 'changan', dir: '西门', gate: '金光门', to: 'aolai',  dest: '傲来国渡口' },
  { map: 'aolai',   dir: '西渡口', gate: '栈桥', to: 'changan', dest: '长安金光门' },
  { map: 'aolai',   dir: '东岙', gate: '栈桥',   to: 'huaguo', dest: '花果山' },
  { map: 'huaguo',  dir: '西口', gate: '栈桥',   to: 'aolai',  dest: '傲来国' },
  { map: 'east',    dir: '东口', gate: '石径',   to: 'jiangzhou', dest: '江州城' },
  { map: 'jiangzhou', dir: '西门', gate: '石桥', to: 'east',   dest: '长安东郊' },
];

/* ================= v0.35.0 舆图要人标注 ================= */
// 节点卡片右侧的空列（x 370–472）：上为「要人标注」开关（常驻），下为当前地图的要人名录（点谁就寻路去找谁）
export const ATLAS_MARK_BTN = { x: 370, y: 46, w: 102, h: 13 };
export const ATLAS_LEGEND = { x: 370, y: 62, w: 102, rowPitch: 10.5, header: 18, hint: 12, pad: 3, maxBottom: 260 };
export const ATLAS_PIN = 9;   // 当前地图的编号图钉边长（含 1px 描边；号码用 3×5 点阵）；其它地图只画 5px 小钉

// 要人：带 tag 的 NPC（开店 / 任务 / 传送 / 客栈钱庄当铺 / 师门 / 雁塔 / BOSS）
export function keyNpcsOf(npcs) {
  return (npcs || []).filter(n => n.tag);
}

// 名录容量：由版式算出（各地要人数不得超过，回归测试把关）
export const ATLAS_LEGEND_CAP = Math.floor((ATLAS_LEGEND.maxBottom - ATLAS_LEGEND.y - ATLAS_LEGEND.header - ATLAS_LEGEND.hint - ATLAS_LEGEND.pad) / ATLAS_LEGEND.rowPitch);

// 名录外框：按要人数伸缩（无要人时只剩标题与提示行）
export function atlasLegendRect(n) {
  const L = ATLAS_LEGEND;
  return { x: L.x, y: L.y, w: L.w, h: L.header + Math.min(n, ATLAS_LEGEND_CAP) * L.rowPitch + L.hint + L.pad };
}

// 名录第 i 行的悬停 / 点击热区
export function atlasLegendRowRect(i) {
  const L = ATLAS_LEGEND;
  return { x: L.x + 3, y: L.y + L.header + i * L.rowPitch, w: L.w - 6, h: L.rowPitch };
}

// 图钉落位：先按 NPC 在地图上的位置映射进缩略图（整颗钉留在图内），与先放的钉子重叠就就近外挪一格
export function atlasNpcPins(node, npcs) {
  const half = ATLAS_PIN / 2, step = ATLAS_PIN + 1;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const inside = (x, y) => x - half >= node.tx && x + half <= node.tx + node.tw && y - half >= node.ty && y + half <= node.ty + node.th;
  // 两钉中心在任一轴上不足 step 即算相撞；留 1e-6 容差，正好相隔 step（留 1px 缝）不算
  const near = (a, x, y) => Math.abs(a.x - x) < step - 1e-6 && Math.abs(a.y - y) < step - 1e-6;
  const pins = [];
  keyNpcsOf(npcs).forEach((npc, index) => {
    const cx = clamp(node.tx + clamp(npc.x / node.mapW, 0, 1) * node.tw, node.tx + half, node.tx + node.tw - half);
    const cy = clamp(node.ty + clamp(npc.y / node.mapH, 0, 1) * node.th, node.ty + half, node.ty + node.th - half);
    let x = cx, y = cy;
    if (pins.some(p => near(p, x, y))) {
      // 候选位：按格距一圈圈外扩，离原位近的优先；都排不下就留在原位（允许重叠，不跑出缩略图）
      const cand = [];
      for (let r = 1; r <= 5; r++) {
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) === r) cand.push({ x: cx + dx * step, y: cy + dy * step });
        }
      }
      cand.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
      const pick = cand.find(c => inside(c.x, c.y) && !pins.some(p => near(p, c.x, c.y)));
      if (pick) { x = pick.x; y = pick.y; }
    }
    pins.push({ npc, index, x, y, w: ATLAS_PIN, h: ATLAS_PIN });
  });
  return pins;
}

// 命中检测：点在图钉上（外扩 1px 便于点中）→ 该钉 { npc, index, x, y }；否则 null
export function atlasNpcHit(node, npcs, p) {
  if (!node || !p) return null;
  return atlasNpcPins(node, npcs).find(q => Math.abs(p.x - q.x) <= q.w / 2 + 1 && Math.abs(p.y - q.y) <= q.h / 2 + 1) || null;
}

// 图钉配色类别（按 NPC 的功能字段）
export function npcTagKind(npc) {
  if (npc.boss) return 'boss';
  if (npc.quest) return 'quest';
  if (npc.travel) return 'travel';
  if (npc.shop) return 'shop';
  if (npc.inn || npc.bank || npc.pawn) return 'service';
  return 'gate';
}
export const ATLAS_PIN_COLORS = {
  shop: '#f4df9a', quest: '#9ad86a', travel: '#8cc8e8', service: '#e8a8c8', gate: '#c0a0e8', boss: '#e86058',
};

// 小地图 / 天下舆图按钮（HUD 点击热区，main.js 命中检测与 ui.js 绘制共用）
export function minimapRect(world) {
  const mW = Math.round(world.w * 0.75), mH = Math.round(world.h * 0.75);
  const panelW = mW + 14, panelH = mH + 22;
  return { x: VIEW_W - panelW - 4, y: 4, w: panelW, h: panelH };
}
export function mapBtnRect(world) {
  const mr = minimapRect(world);
  return { x: VIEW_W - 4 - 116, y: mr.y + mr.h + 4, w: 116, h: 17 };
}

// 校验用：全局地图面板不越出逻辑画布
export const WORLD_MAP_BOUNDS = { w: VIEW_W, h: VIEW_H };
