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
