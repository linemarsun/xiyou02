// 回合制战斗场景渲染 —— 大话式横版对峙：怪物在左（面朝右迎敌），我方在右（面朝左）：
// 斜俯视草地战场：远景天空 / 群山城郭 → 空旷草地上的双排阵型（每方 10 席：5 人物后排 + 5 宠物前排）→ 战场 UI。
// 与 core/battle.js 的状态机配合：命令菜单 / 目标选择命中区导出给 main.js。

import { VIEW_W, VIEW_H } from '../core/constants.js';
import { defaultRole, STATUS_INFO } from '../core/battle.js';
import { spellDef, spellsFor } from '../core/sect.js';
import { seeded } from '../core/pixel.js';
import { drawVignette } from './game.js';

const TAU = Math.PI * 2;
const HZ = 150;                                          // 地平线
const FONT = '"KaiTi", "STKaiti", "FangSong", "SimSun", "Noto Serif CJK SC", serif';

// —— 阵型（参考大话西游 / 梦幻西游的双排站位）——
// 每方 10 席 = 人物 5 席（后排，靠外靠上）+ 宠物 5 席（前排，靠中靠下、各错开半席站在人物前侧）。
// 每排 5 席斜列（右下更近 → y 更大、k 更大）；单排不足 5 席时从中央席 [2] 向两侧补位，人数少也居中成阵。
// 右半场为我方基准，敌方按中轴 x → VIEW_W - x 镜像。y 为脚底，k 为纵深比例。
export const ALLY_CHAR_SLOTS = Array.from({ length: 5 }, (_, i) => ({ x: 326 + i * 38, y: 238 + i * 10, k: 0.88 + i * 0.03 }));
export const ALLY_PET_SLOTS = Array.from({ length: 5 }, (_, i) => ({ x: 292 + i * 38, y: 262 + i * 10, k: 0.87 + i * 0.03 }));
export const ENEMY_CHAR_SLOTS = ALLY_CHAR_SLOTS.map(s => ({ x: VIEW_W - s.x, y: s.y, k: s.k }));
export const ENEMY_PET_SLOTS = ALLY_PET_SLOTS.map(s => ({ x: VIEW_W - s.x, y: s.y, k: s.k }));
// 双方各 10 席总表（前 5 人物席、后 5 宠物席）
export const ALLY_SLOTS = [...ALLY_CHAR_SLOTS, ...ALLY_PET_SLOTS];
export const ENEMY_SLOTS = [...ENEMY_CHAR_SLOTS, ...ENEMY_PET_SLOTS];
// 补位次序：中央席先站，再向左右展开
const ROW_ORDER = [2, 1, 3, 0, 4];
export function unitRole(unit) {
  return (unit.role === 'char' || unit.role === 'pet') ? unit.role : defaultRole(unit.side, unit.sprite);
}
export function formationFor(side, role) {
  if (role === 'pet') return side === 'ally' ? ALLY_PET_SLOTS : ENEMY_PET_SLOTS;
  return side === 'ally' ? ALLY_CHAR_SLOTS : ENEMY_CHAR_SLOTS;
}

export function unitSlot(B, unit) {
  const role = unitRole(unit);
  const same = B.units.filter(u => u.side === unit.side && unitRole(u) === role);
  const idx = Math.max(0, same.indexOf(unit));
  const row = formationFor(unit.side, role);
  if (idx < row.length) return row[ROW_ORDER[idx]];
  // 超过 5 席（超出 5 人物 / 5 宠物上限）：在本排后上方补位并继续缩小，仍保证不越界
  const extra = idx - row.length;
  const line = Math.floor(extra / 3), col = extra % 3;
  const x0 = (role === 'pet' ? 292 : 326) + col * 38 + 6 + line * 8;
  const y = Math.max(198, (role === 'pet' ? 238 : 226) - line * 14);
  const x = Math.max(34, Math.min(VIEW_W - 34, unit.side === 'ally' ? x0 : VIEW_W - x0));
  return { x, y, k: Math.max(0.72, 0.84 - line * 0.05) };
}

// 单位站位（战斗画面坐标，绘制锚点 = 脚底中心）
export function unitPos(B, unit) {
  const s = unitSlot(B, unit);
  return { x: s.x, y: s.y };
}

// 各单位基准显示高度（逻辑像素）：按原画体型语义定标，再乘纵深比例与队伍密度。
// v0.29.3 上调 25~40% 后，v0.34 起 8× 超精细网格源（人物 192×416 / 宠物 192×256）——战斗人物更大更清楚
const UNIT_H = {
  hero: 84, pet: 54,
  treant: 86, wildDog: 40, bandit: 78, seaWorm: 38, toad: 46,
  shanxiao: 68, spider: 40, turtle: 40, monkey: 50, stoneMonkey: 80, monkeyKing: 108,
  jiaolong: 58,   // 横构图神龙：显示高 58，等比宽约 80
};
// 原画头朝左的怪：镜像后朝右迎敌
const MONSTER_MIRROR = { wildDog: true };

// 精灵选取：我方主角用侧面朝左（0/1 帧呼吸），宠物 / 队友用各自怪物原画（绘制时镜像朝左），
// 敌方用怪物单帧（wildDog 原画朝左，绘制时镜像朝右）
function unitSprite(unit, S, time = 0) {
  if (unit.side === 'ally') {
    if (unit.sprite === 'hero') {
      const fr = Math.floor(time * 2.4) % 2;
      return (S.hero && (S.hero['side' + fr] || S.hero.side0 || S.hero.down0)) || null;
    }
    if (S.monsters && S.monsters[unit.sprite] && unit.sprite !== 'pet') return S.monsters[unit.sprite];
    const fr = Math.floor(time * 2.6 + 1) % 2;
    return (S.pet && (S.pet['side' + fr] || S.pet.side0 || S.pet.down0)) || null;
  }
  return (S.monsters && (S.monsters[unit.sprite] || S.monsters.treant)) || null;
}

// 单位绘制尺寸（按体型身高 × 纵深比例 × 队伍密度压缩，等比）
export function unitDrawSize(B, unit, S) {
  const cv = unitSprite(unit, S, 0);
  const k = unitSlot(B, unit).k;
  const n = B.units.filter(u => u.side === unit.side).length;
  // 队伍人数多时整体再收一档：5 人 0.93 / 6 人 0.86 / 7 0.82 / 8 0.77 / 9 0.73 / 10 人满编 0.70
  const density = n <= 4 ? 1 : n === 5 ? 0.93 : n === 6 ? 0.86 : Math.max(0.70, 0.86 - (n - 6) * 0.045);
  const baseH = UNIT_H[unit.sprite] || (unit.side === 'ally' ? 44 : 52);
  const h = Math.round((unit.boss ? baseH * 1.1 : baseH) * k * density);
  const w = Math.max(1, Math.round(cv.width * (h / cv.height)));
  return { cv, w, h };
}

// 单位完整几何（含动作位移 / 呼吸浮动），供绘制、特效、飘字共用
function unitGeometry(B, u, S, time) {
  const p = unitPos(B, u);
  const { w, h } = unitDrawSize(B, u, S);
  const cv = unitSprite(u, S, time) || unitDrawSize(B, u, S).cv;
  const idx = Math.max(0, B.units.indexOf(u));
  const phase = idx * 1.7 + (u.side === 'enemy' ? 0.9 : 0.3);
  const bob = u.act ? 0 : Math.round(Math.sin(time * (u.side === 'enemy' ? 2.5 : 2.2) + phase) * (u.side === 'enemy' ? 1.4 : 1.1));
  let ox = 0, oy = 0;
  if (u.st && u.st.confuse > 0 && !u.act) ox += Math.round(Math.sin(time * 9 + idx * 2.1) * 2);   // 混乱：左右晃神
  if (u.st && u.st.sleep > 0) oy += 3;                                                             // 昏睡：身子矮一截
  if (u.act) {
    const toU = B.units[u.act.to];
    const tp = toU ? unitPos(B, toU) : p;
    const t = Math.min(1, u.act.t / u.act.dur);
    const k = Math.sin(Math.PI * t);
    if (u.act.kind === 'attack') {
      const vx = tp.x - p.x, vy = (tp.y - p.y) * 0.35;
      const vd = Math.hypot(vx, vy) || 1;
      const dist = u.side === 'ally' ? 36 : 30;
      ox = (vx / vd) * dist * k;
      oy = (vy / vd) * dist * k - 2 * k;
    } else if (u.act.kind === 'skill') {
      ox = Math.sign(tp.x - p.x) * 14 * k;
      oy = -14 * k;
    }
  }
  const dx = Math.round(p.x - w / 2 + ox);
  const dy = Math.round(p.y - h + bob + oy);
  return { p, cv, w, h, dx, dy, ox, oy, bob };
}

// 命中：某个单位的点击区（脚底锚点 + 精灵包围盒外扩）
function hitUnit(u, mx, my, B, S) {
  const p = unitPos(B, u);
  const { w, h } = unitDrawSize(B, u, S);
  return mx >= p.x - w / 2 - 5 && mx <= p.x + w / 2 + 5 && my >= p.y - h - 10 && my <= p.y + 8;
}

// 命中：敌人单位（攻击 / 捕捉 / 敌方法术的目标选择）
export function hitEnemy(B, mx, my, S) {
  for (const u of B.units) {
    if (u.side !== 'enemy' || !u.alive) continue;
    if (hitUnit(u, mx, my, B, S)) return u;
  }
  return null;
}

// 命中：我方单位（v0.26.0：加攻 / 加防 / 加速等增益法术的目标选择）
export function hitAlly(B, mx, my, S) {
  for (const u of B.units) {
    if (u.side !== 'ally' || !u.alive) continue;
    if (hitUnit(u, mx, my, B, S)) return u;
  }
  return null;
}

// —— 底部命令菜单（几何保持不变，命中检测在 main.js）——
export const BATTLE_MENU = { x: VIEW_W / 2 - 238, y: VIEW_H - 66, w: 476, h: 60, btns: [] };

// 技能选择子菜单（命令菜单上方；heroSkillsFor 解锁 + MP 灰化）
export const SKILL_PICK = { x: 0, y: 0, w: 0, h: 0, btns: [] };

{
  const defs = [
    { id: 'attack', label: '攻击' },
    { id: 'skill', label: '技能' },
    { id: 'item', label: '道具' },
    { id: 'auto', label: '自动' },
    { id: 'guard', label: '防御' },
    { id: 'capture', label: '捕捉' },
    { id: 'flee', label: '逃跑' },
  ];
  defs.forEach((d, i) => {
    BATTLE_MENU.btns.push({ ...d, x: BATTLE_MENU.x + 10 + i * 66, y: BATTLE_MENU.y + 26, w: 62, h: 26 });
  });
}

/* ===================== 场景主题（按地图切换远景 / 地面配色） ===================== */

const THEMES = {
  // 东郊 / 长安：暮色城郊，远山 + 长安城郭与宝塔剪影
  east: {
    sky: ['#0f1730', '#1f3159', '#534d7a', '#a4625c', '#e09a5a'],
    sun: { x: 330, y: 124, r: 14, rgb: '255,198,124' },
    cloud: ['rgba(86,80,116,0.72)', 'rgba(255,178,120,0.66)'],
    ridge: ['#5d6890', '#434e74', '#2d3854'],
    mist: '246,178,126',
    ground: ['#7a8c54', '#5d7442', '#475f32', '#334c28'],
    tuft: ['#8aa65a', '#3e5a2c', '#6a8646'],
    wall: '#28324e',
    mote: '255,232,170',
  },
  // 傲来国：海滨落日，海面金鳞 + 远岛 / 帆影 / 椰影
  aolai: {
    sky: ['#10203a', '#28466b', '#5d7f97', '#c4947a', '#f2b678'],
    sun: { x: 306, y: 130, r: 15, rgb: '255,210,142' },
    cloud: ['rgba(96,102,132,0.66)', 'rgba(255,190,140,0.68)'],
    ridge: ['#5c7a94', '#456478', '#325062'],
    mist: '250,196,148',
    ground: ['#d8c69a', '#c8b488', '#b8a276', '#a08e66'],
    tuft: ['#7ea460', '#3e6a3c', '#5e8a50'],
    wall: '#2c4558',
    mote: '255,238,190',
  },
  // 花果山：山间雾晨，群峰松影 + 瀑布 + 桃林
  huaguo: {
    sky: ['#122534', '#2c4f5e', '#5e8682', '#a8a082', '#dcc094'],
    sun: { x: 356, y: 118, r: 13, rgb: '255,226,160' },
    cloud: ['rgba(90,112,116,0.6)', 'rgba(255,222,172,0.6)'],
    ridge: ['#6c8c84', '#4e726c', '#385a52'],
    mist: '236,206,168',
    ground: ['#6e8c54', '#507242', '#3c5c34', '#2c4a28'],
    tuft: ['#8aac5e', '#3a5a2e', '#6a8c48'],
    wall: '#2c4a40',
    mote: '255,226,196',
  },
  // 东海龙宫（v0.38.0）：海底——幽蓝海水 + 斜射天光，远礁起伏，珊瑚海草剪影，青碧沙地
  longgong: {
    sky: ['#0b2438', '#164a62', '#2e7a86'],
    sun: null, cloud: null,
    ridge: ['#2a6470', '#1f4c5a', '#163a48'],
    mist: '150,220,220',
    ground: ['#6f9a8e', '#5f887e', '#4e746c', '#3c5c58'],
    tuft: ['#5aa88a', '#1e4a44', '#3a7c68'],
    wall: '#163a48',
    mote: '190,240,240',
  },
};
function themeFor(zone) { return THEMES[zone] || THEMES.east; }

/* ===================== 主入口 ===================== */

/** 主战斗绘制。G: {battle, sprites, mouse, time, targeting, spellId, heroName, items, zone, hero}
 *  targeting：'attack' | 'capture' | 'enemy'（敌方法术）| 'ally'（我方增益法术） */
export function drawBattle(ctx, G) {
  const { battle: B, sprites: S, mouse, time } = G;
  if (!B) return;
  const zone = G.zone || 'east';
  const T = themeFor(zone);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // 1) 远景与战场
  drawBackdrop(ctx, time, T, zone);

  // 2) 几何（全部单位，含已倒下：供飘字 / 特效锚点使用）
  const geo = new Map();
  for (const u of B.units) geo.set(u, unitGeometry(B, u, S, time));

  // 3) 悬停目标（命中区随新阵型自动重算；增益法术选我方）
  const tg = G.targeting;
  const hoverU = (tg && mouse && mouse.inside) ? (tg === 'ally' ? hitAlly(B, mouse.x, mouse.y, S) : hitEnemy(B, mouse.x, mouse.y, S)) : null;

  // 4) 单位（按 y 排序：远 → 近）
  const sorted = B.units.filter(u => u.alive).sort((a, b) => unitPos(B, a).y - unitPos(B, b).y);
  const activeU = B.phase === 'command' ? B.units[0] : null;
  for (const u of sorted) drawUnit(ctx, B, u, time, geo.get(u), activeU, hoverU);

  // 5) 刀光 / 绳索特效，飘字
  drawFx(ctx, B, geo);
  drawFloats(ctx, B, geo);

  // 6) 落尘光点（与飘絮），前景压边草影
  drawMotes(ctx, time, T, zone);
  drawForeground(ctx, time, T, zone);

  ctx.restore();

  // 7) 战场 UI（战报 / 回合 / 命令 / 结算）
  drawBattleUI(ctx, B, G, time);

  // 8) 全屏暗角
  drawVignette(ctx);
}

/* ===================== 远景 ===================== */

function drawBackdrop(ctx, time, T, zone) {
  if (zone === 'longgong') { drawBackdropLonggong(ctx, time, T); drawMidTrees(ctx, zone); return; }
  drawSky(ctx, time, T);
  drawRidges(ctx, T);
  drawHorizon(ctx, zone, T);
  drawGround(ctx, time, T, zone);
  drawMidTrees(ctx, zone);
}

// 东海龙宫：海底战场——没有天日月星，只有幽蓝海水与斜射天光；远礁沿用山脊画法，地平线前是珊瑚海草剪影
function drawBackdropLonggong(ctx, time, T) {
  const g = ctx.createLinearGradient(0, 0, 0, HZ + 40);
  g.addColorStop(0, T.sky[0]); g.addColorStop(0.45, T.sky[1]); g.addColorStop(1, T.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, HZ + 2);
  // 斜射天光（缓慢漂移的亮带）
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 111 + time * 4) % (VIEW_W + 200)) - 100;
    const a = 0.05 + 0.04 * (0.5 + 0.5 * Math.sin(time * 0.6 + i * 1.7));
    const lg = ctx.createLinearGradient(x, 0, x + 120, HZ);
    lg.addColorStop(0, `rgba(190,240,240,${a.toFixed(3)})`);
    lg.addColorStop(1, 'rgba(190,240,240,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(x - 20, 0); ctx.lineTo(x + 26, 0); ctx.lineTo(x + 150, HZ); ctx.lineTo(x + 84, HZ);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawRidges(ctx, T);
  // 海草剪影：随水摆动
  ctx.strokeStyle = '#163c44';
  ctx.lineWidth = 2;
  for (let i = 0; i < 34; i++) {
    const x = 6 + i * 15 + (i % 4) * 2, h = 9 + ((i * 7) % 11), sway = Math.sin(time * 0.9 + i) * 2;
    ctx.beginPath();
    ctx.moveTo(x, HZ + 1); ctx.quadraticCurveTo(x + sway, HZ - h * 0.55, x + sway * 2 + (i % 2 ? 2 : -2), HZ - h);
    ctx.stroke();
  }
  // 珊瑚丛剪影
  ctx.fillStyle = 'rgba(150,80,110,0.8)';
  for (const [cx, h] of [[38, 14], [92, 10], [176, 16], [250, 9], [338, 15], [402, 11], [470, 14], [500, 9]]) {
    ctx.fillRect(cx - 1, HZ - h, 2, h); ctx.fillRect(cx - 5, HZ - h + 3, 2, h - 3); ctx.fillRect(cx + 4, HZ - h + 2, 2, h - 2);
    ctx.fillRect(cx - 6, HZ - h + 2, 3, 2); ctx.fillRect(cx + 3, HZ - h + 1, 3, 2); ctx.fillRect(cx - 2, HZ - h - 1, 4, 2);
  }
  // 上升的气泡
  const rnd = seeded(777);
  for (let i = 0; i < 22; i++) {
    const bx = rnd() * VIEW_W, sp = 8 + rnd() * 10, ph = rnd() * TAU, base = rnd() * HZ, r = rnd() > 0.7 ? 2 : 1;
    const y = HZ - ((base + time * sp) % (HZ + 10));
    const x = bx + Math.sin(time * 1.3 + ph) * 4;
    ctx.fillStyle = 'rgba(220,246,250,0.55)';
    ctx.fillRect(Math.round(x), Math.round(y), r, r);
    if (r === 2) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
  }
  drawGround(ctx, time, T, 'longgong');
}

// 中景小树（地平线前的过渡层，给斜俯视地面补纵深）
function drawMidTrees(ctx, zone) {
  const list = [[44, 176, 1.0], [124, 164, 0.8], [204, 159, 0.62], [332, 162, 0.78], [406, 169, 0.9], [464, 180, 1.05]];
  for (const [x, y, s] of list) {
    const trunk = 'rgba(58,42,26,0.92)';
    const dark = zone === 'aolai' ? '#3e6a48' : zone === 'huaguo' ? '#2c563c' : zone === 'longgong' ? '#1e4a48' : '#31553a';
    const lite = zone === 'aolai' ? '#5a9060' : zone === 'huaguo' ? '#447a54' : zone === 'longgong' ? '#2e6a62' : '#4a7448';
    const r = 7 * s + 3;
    // 树影
    ctx.fillStyle = 'rgba(8,10,6,0.26)';
    ctx.beginPath(); ctx.ellipse(x, y + 1, r * 0.9, r * 0.28, 0, 0, TAU); ctx.fill();
    // 树干
    ctx.fillStyle = trunk;
    ctx.fillRect(Math.round(x - Math.max(1, s)), Math.round(y - 5 * s), Math.max(1, Math.round(2 * s)), Math.round(6 * s));
    if (zone === 'huaguo') {
      // 松：三层塔形
      ctx.fillStyle = dark;
      for (let k = 0; k < 3; k++) {
        const w = r * (1.05 - k * 0.24), yy = y - 4 * s - k * 4.6 * s;
        ctx.beginPath();
        ctx.moveTo(x, yy - 6.5 * s); ctx.lineTo(x - w, yy + 2 * s); ctx.lineTo(x + w, yy + 2 * s);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = lite;
      ctx.fillRect(Math.round(x - r * 0.4), Math.round(y - 13 * s), 1, Math.round(3 * s));
    } else if (zone === 'aolai') {
      // 椰丛：放射叶
      ctx.fillStyle = dark;
      for (const [dx, dy] of [[-1, -0.3], [-0.6, -1], [0.2, -1.1], [0.9, -0.6], [1, 0.1], [-0.8, 0.3]]) {
        ctx.beginPath();
        ctx.ellipse(x + dx * r * 0.9, y - 8 * s + dy * r * 0.7, r * 0.62, r * 0.2, Math.atan2(dy, dx), 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = lite;
      ctx.fillRect(Math.round(x - r * 0.2), Math.round(y - 9 * s), Math.round(r * 0.5), 1);
    } else {
      // 圆冠槐柳：三团冠 + 顶光
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(x, y - 8 * s, r, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x - r * 0.55, y - 5 * s, r * 0.62, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x + r * 0.55, y - 5 * s, r * 0.62, 0, TAU); ctx.fill();
      ctx.fillStyle = lite;
      ctx.beginPath(); ctx.arc(x - r * 0.22, y - 10 * s, r * 0.55, 0, TAU); ctx.fill();
    }
  }
}

function drawSky(ctx, time, T) {
  const s = T.sky;
  const sky = ctx.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, s[0]); sky.addColorStop(0.36, s[1]); sky.addColorStop(0.62, s[2]);
  sky.addColorStop(0.84, s[3]); sky.addColorStop(1, s[4]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, HZ + 1);

  // 天顶疏星
  const rnd = seeded(9001);
  for (let i = 0; i < 30; i++) {
    const sx = Math.floor(rnd() * VIEW_W), sy = Math.floor(rnd() * 66);
    ctx.fillStyle = `rgba(255,240,220,${(0.14 + rnd() * 0.42).toFixed(2)})`;
    ctx.fillRect(sx, sy, 1, 1);
  }

  // 落日辉光 + 地平暖霞
  const sun = T.sun;
  const gl = ctx.createRadialGradient(sun.x, sun.y, sun.r * 0.4, sun.x, sun.y, 112);
  gl.addColorStop(0, `rgba(${sun.rgb},0.62)`);
  gl.addColorStop(0.32, `rgba(${sun.rgb},0.26)`);
  gl.addColorStop(1, `rgba(${sun.rgb},0)`);
  ctx.fillStyle = gl;
  ctx.fillRect(sun.x - 114, sun.y - 114, 228, 228);
  const hz = ctx.createLinearGradient(0, HZ - 42, 0, HZ);
  hz.addColorStop(0, `rgba(${sun.rgb},0)`);
  hz.addColorStop(1, `rgba(${sun.rgb},0.46)`);
  ctx.fillStyle = hz;
  ctx.fillRect(0, HZ - 42, VIEW_W, 42);

  // 日轮
  ctx.fillStyle = `rgba(${sun.rgb},0.5)`;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, sun.r + 3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffe4ac';
  ctx.beginPath(); ctx.arc(sun.x, sun.y, sun.r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff4d6';
  ctx.beginPath(); ctx.arc(sun.x - 1, sun.y - 1, Math.max(2, sun.r - 4), 0, TAU); ctx.fill();

  drawClouds(ctx, time, T);
  drawBirds(ctx, time);
}

function drawClouds(ctx, time, T) {
  const list = [
    { x: 30, y: 38, w: 118, h: 28, sp: 2.2 },
    { x: 196, y: 60, w: 76, h: 18, sp: 1.6 },
    { x: 328, y: 20, w: 130, h: 30, sp: 1.1 },
    { x: 430, y: 84, w: 96, h: 20, sp: 2.8 },
    { x: 118, y: 98, w: 156, h: 20, sp: 0.9 },
  ];
  for (const c of list) {
    const span = VIEW_W + c.w + 80;
    const x = ((c.x + time * c.sp) % span + span) % span - c.w - 30;
    drawPixelCloud(ctx, x, c.y, c.w, c.h, T.cloud[0], T.cloud[1]);
  }
}

function drawPixelCloud(ctx, x, y, w, h, body, lit) {
  ctx.save();
  // 云底
  ctx.fillStyle = body;
  ctx.fillRect(x + w * 0.08, y + h * 0.62, w * 0.84, h * 0.3);
  // 积云团：高低错落的圆丘叠出菜花状轮廓
  const puffs = [[0.2, 0.56, 0.17], [0.37, 0.34, 0.21], [0.55, 0.44, 0.19], [0.72, 0.54, 0.17], [0.86, 0.66, 0.11]];
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.ellipse(x + w * px, y + h * py + h * 0.28, w * pr, h * 0.42, 0, Math.PI, TAU);
    ctx.fill();
    ctx.fillRect(x + w * (px - pr), y + h * (py + 0.28), w * pr * 2, h * 0.2);
  }
  // 云底受霞光（中间短弧亮带 + 两侧渐隐）
  ctx.fillStyle = lit;
  ctx.fillRect(x + w * 0.24, y + h * 0.88, w * 0.5, Math.max(1, h * 0.09));
  ctx.fillStyle = 'rgba(255,220,170,0.28)';
  ctx.fillRect(x + w * 0.12, y + h * 0.86, w * 0.74, Math.max(1, h * 0.04));
  ctx.restore();
}

function drawBirds(ctx, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(22,20,34,0.72)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const sp = 10 + i * 3;
    const x = ((i * 137 + 40 + time * sp) % (VIEW_W + 60)) - 30;
    const y = 48 + (i % 2) * 14 + Math.sin(time * 1.6 + i * 1.7) * 4;
    const w = 3 + (i % 2);
    const flap = Math.sin(time * 6 + i) * 1.2;
    ctx.beginPath();
    ctx.moveTo(x - w, y - flap); ctx.lineTo(x, y + 1); ctx.lineTo(x + w, y - flap);
    ctx.stroke();
  }
  ctx.restore();
}

function paintRidge(ctx, baseY, color, peaks, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + 2);
  for (let x = 0; x <= VIEW_W; x += 4) {
    let h = 5 + Math.sin(x * 0.05 + seed) * 2.5 + Math.sin(x * 0.13 + seed * 1.7) * 1.5;
    for (const [cx, ph, hw] of peaks) {
      const d = Math.abs(x - cx) / hw;
      if (d < 1) h = Math.max(h, ph * Math.pow(1 - d, 1.25));
    }
    ctx.lineTo(x, baseY - Math.round(h));
  }
  ctx.lineTo(VIEW_W, baseY + 2);
  ctx.closePath();
  ctx.fill();
}

function drawRidges(ctx, T) {
  const layers = [
    { seed: 11, peaks: [[40, 46, 74], [150, 40, 60], [286, 58, 92], [416, 46, 78], [510, 40, 56]] },
    { seed: 23, peaks: [[10, 34, 56], [110, 30, 48], [214, 44, 70], [350, 36, 64], [468, 40, 60]] },
    { seed: 37, peaks: [[0, 20, 84], [96, 18, 70], [208, 26, 86], [330, 20, 76], [438, 24, 72], [520, 18, 60]] },
  ];
  for (let i = 0; i < layers.length; i++) {
    paintRidge(ctx, HZ, T.ridge[i], layers[i].peaks, layers[i].seed);
    if (i < 2) {
      const m = ctx.createLinearGradient(0, HZ - 28, 0, HZ);
      m.addColorStop(0, `rgba(${T.mist},0)`);
      m.addColorStop(1, `rgba(${T.mist},0.22)`);
      ctx.fillStyle = m;
      ctx.fillRect(0, HZ - 28, VIEW_W, 28);
    }
  }
  const b = ctx.createLinearGradient(0, HZ - 16, 0, HZ + 2);
  b.addColorStop(0, `rgba(${T.mist},0)`);
  b.addColorStop(1, `rgba(${T.mist},0.3)`);
  ctx.fillStyle = b;
  ctx.fillRect(0, HZ - 16, VIEW_W, 18);
}

// —— 地平线剪影（按地图）：城郭宝塔 / 海面帆岛椰影 / 松林瀑布桃树 ——
function drawHorizon(ctx, zone, T) {
  if (zone === 'aolai') return drawHorizonAolai(ctx, T);
  if (zone === 'huaguo') return drawHorizonHuaguo(ctx, T);
  const wc = T.wall;
  // 左侧远林
  ctx.fillStyle = T.ridge[2];
  for (let x = -8; x < 196; x += 14) {
    const h = 12 + ((x * 7) % 9 + 9) % 9;
    ctx.beginPath();
    ctx.ellipse(x + 6, HZ - h + 4, 9, h * 0.6, 0, Math.PI, TAU);
    ctx.fill();
  }
  // 城墙带 + 垛口
  ctx.fillStyle = wc;
  ctx.fillRect(150, HZ - 17, VIEW_W - 150, 17);
  for (let x = 150; x < VIEW_W; x += 11) ctx.fillRect(x, HZ - 21, 6, 4);
  // 右侧角楼
  ctx.fillRect(404, HZ - 33, 36, 16);
  ctx.fillRect(398, HZ - 35, 48, 3);
  ctx.fillRect(416, HZ - 44, 12, 9);
  ctx.fillRect(410, HZ - 46, 24, 2);
  // 中右宝塔
  const px = 268, pb = HZ - 4;
  for (let i = 0; i < 5; i++) {
    const w = 20 - i * 3, yy = pb - 11 - i * 11;
    ctx.fillRect(px - w / 2, yy, w, 8);
    ctx.fillRect(px - w / 2 - 3, yy, w + 6, 2);
  }
  ctx.fillRect(px - 1, pb - 68, 2, 12);
  // 受光檐缘
  ctx.fillStyle = 'rgba(255,196,138,0.30)';
  ctx.fillRect(150, HZ - 17, VIEW_W - 150, 1);
  ctx.fillRect(404, HZ - 33, 36, 1);
  ctx.fillRect(398, HZ - 35, 48, 1);
  ctx.fillRect(px - 12, pb - 60, 24, 1);
  // 城头灯火
  for (const lx of [196, 286, 342, 458]) {
    ctx.fillStyle = 'rgba(255,190,110,0.16)';
    ctx.fillRect(lx - 2, HZ - 14, 6, 7);
    ctx.fillStyle = 'rgba(255,196,120,0.85)';
    ctx.fillRect(lx, HZ - 12, 2, 3);
  }
}

function drawHorizonAolai(ctx, T) {
  const sun = T.sun;
  // 海面
  const sea = ctx.createLinearGradient(0, HZ - 24, 0, HZ);
  sea.addColorStop(0, '#e8b48c');
  sea.addColorStop(0.35, '#8c9aa8');
  sea.addColorStop(1, '#3e6a88');
  ctx.fillStyle = sea;
  ctx.fillRect(0, HZ - 24, VIEW_W, 24);
  // 金鳞波光
  const rnd = seeded(404);
  for (let i = 0; i < 34; i++) {
    const yy = HZ - 22 + Math.floor(rnd() * 20);
    const ww = 4 + Math.floor(rnd() * 16);
    const cx = sun.x + (rnd() - 0.5) * (30 + (yy - (HZ - 24)) * 5);
    ctx.fillStyle = `rgba(255,214,150,${(0.22 + rnd() * 0.4).toFixed(2)})`;
    ctx.fillRect(Math.round(cx - ww / 2), yy, ww, 1);
  }
  // 远岛
  ctx.fillStyle = '#3c5068';
  ctx.beginPath(); ctx.ellipse(96, HZ - 18, 62, 15, 0, Math.PI, TAU); ctx.fill();
  ctx.fillRect(34, HZ - 20, 124, 2);
  ctx.beginPath(); ctx.ellipse(430, HZ - 17, 46, 11, 0, Math.PI, TAU); ctx.fill();
  ctx.fillRect(384, HZ - 19, 92, 2);
  // 帆影
  ctx.fillStyle = '#2e4258';
  ctx.fillRect(206, HZ - 19, 12, 2);
  ctx.beginPath(); ctx.moveTo(212, HZ - 19); ctx.lineTo(212, HZ - 31); ctx.lineTo(222, HZ - 20); ctx.closePath(); ctx.fill();
  // 两侧椰影
  for (const [cx, lean] of [[26, 5], [486, -5]]) {
    ctx.strokeStyle = '#22343c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, HZ);
    ctx.quadraticCurveTo(cx + lean * 0.4, HZ - 22, cx + lean, HZ - 40);
    ctx.stroke();
    ctx.fillStyle = '#22343c';
    const tx = cx + lean, ty = HZ - 40;
    for (const [dx, dy] of [[-14, 2], [-10, -5], [0, -7], [10, -5], [14, 2], [-6, 6], [7, 6]]) {
      ctx.beginPath();
      ctx.ellipse(tx + dx * 0.7, ty + dy, 9, 3, Math.atan2(dy, dx), 0, TAU);
      ctx.fill();
    }
  }
}

function drawHorizonHuaguo(ctx, T) {
  // 松林剪影
  ctx.fillStyle = '#26443c';
  for (let i = 0; i < 30; i++) {
    const x = 6 + i * 17 + (i % 4) * 3, h = 10 + ((i * 5) % 8);
    ctx.fillRect(x, HZ - h, 2, h);
    ctx.beginPath();
    ctx.moveTo(x + 1, HZ - h - 7); ctx.lineTo(x - 4, HZ - h + 4); ctx.lineTo(x + 6, HZ - h + 4);
    ctx.closePath(); ctx.fill();
  }
  // 两侧桃树团
  for (const [bx, bw] of [[56, 44], [452, 50]]) {
    ctx.fillStyle = '#4e3a3e';
    ctx.fillRect(bx + bw / 2 - 2, HZ - 16, 4, 16);
    ctx.fillStyle = 'rgba(216,140,150,0.72)';
    for (const [ox, oy, r] of [[0, -18, 14], [-12, -12, 10], [12, -13, 11]]) {
      ctx.beginPath(); ctx.arc(bx + bw / 2 + ox, HZ + oy, r, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(240,176,176,0.55)';
    for (const [ox, oy, r] of [[-4, -22, 5], [8, -19, 4], [-13, -15, 3]]) {
      ctx.beginPath(); ctx.arc(bx + bw / 2 + ox, HZ + oy, r, 0, TAU); ctx.fill();
    }
  }
  // 山涧瀑布
  ctx.fillStyle = 'rgba(226,238,236,0.5)';
  ctx.fillRect(360, HZ - 40, 3, 34);
  ctx.fillStyle = 'rgba(226,238,236,0.26)';
  ctx.fillRect(357, HZ - 8, 9, 6);
  // 浮雾
  const mist = ctx.createLinearGradient(0, HZ - 18, 0, HZ);
  mist.addColorStop(0, 'rgba(236,220,196,0)');
  mist.addColorStop(1, 'rgba(236,220,196,0.34)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, HZ - 18, VIEW_W, 18);
}

/* ===================== 地面 ===================== */

function drawTuft(ctx, x, y, s, hi, dark, mid) {
  ctx.fillStyle = dark;
  ctx.fillRect(x, y - s, 1, s);
  ctx.fillStyle = mid;
  ctx.fillRect(x - s, y - Math.max(1, s - 1), 1, Math.max(1, s - 1));
  ctx.fillRect(x + s, y - Math.max(1, s - 1), 1, Math.max(1, s - 1));
  ctx.fillStyle = hi;
  ctx.fillRect(x - Math.round(s * 1.5), y - s - Math.round(s * 0.4), 1, Math.max(1, Math.round(s * 1.2)));
  ctx.fillRect(x, y - s * 2, 1, s);
  ctx.fillRect(x + Math.round(s * 1.4), y - s - Math.round(s * 0.3), 1, Math.max(1, Math.round(s * 1.2)));
}

function drawGround(ctx, time, T, zone) {
  const g = ctx.createLinearGradient(0, HZ, 0, VIEW_H);
  g.addColorStop(0, T.ground[0]);
  g.addColorStop(0.28, T.ground[1]);
  g.addColorStop(0.62, T.ground[2]);
  g.addColorStop(1, T.ground[3]);
  ctx.fillStyle = g;
  ctx.fillRect(0, HZ, VIEW_W, VIEW_H - HZ);

  // 透视田垄：越近间距越大、线越粗（给地面纵深）
  for (let i = 0; i < 8; i++) {
    const y = HZ + 5 + i * i * 2.3 + i * 4.5;
    if (y > VIEW_H - 4) break;
    ctx.fillStyle = `rgba(16,28,10,${(0.10 + i * 0.012).toFixed(3)})`;
    ctx.fillRect(0, y, VIEW_W, 1 + i * 0.35);
    ctx.fillStyle = 'rgba(234,240,180,0.045)';
    ctx.fillRect(0, y - 1, VIEW_W, 1);
  }
  // 贴地平线雾光
  const hb = ctx.createLinearGradient(0, HZ, 0, HZ + 26);
  hb.addColorStop(0, `rgba(${T.mist},0.35)`);
  hb.addColorStop(1, `rgba(${T.mist},0)`);
  ctx.fillStyle = hb;
  ctx.fillRect(0, HZ, VIEW_W, 26);

  // 草丛 / 野花（避开战坪）
  const rnd = seeded(1207);
  for (let i = 0; i < 86; i++) {
    const x = Math.round(rnd() * VIEW_W), y = Math.round(HZ + 8 + rnd() * (VIEW_H - HZ - 12));
    const t = (y - HZ) / (VIEW_H - HZ);
    const s = Math.max(1, Math.round(1 + t * 3));
    drawTuft(ctx, x, y, s, T.tuft[0], T.tuft[1], T.tuft[2]);
    if (rnd() < 0.14) {
      ctx.fillStyle = zone === 'huaguo' ? 'rgba(244,196,204,0.9)' : zone === 'longgong' ? 'rgba(226,240,236,0.85)' : 'rgba(250,228,150,0.85)';
      ctx.fillRect(x + 2, y - s * 2, 1, 1);
    }
  }
}

function drawForeground(ctx, time, T, zone = 'east') {
  // 海底：压边的是墨青海草，压暗色也带蓝
  const sea = zone === 'longgong';
  // 底部压暗（贴近镜头的草地阴影）
  const g = ctx.createLinearGradient(0, VIEW_H - 54, 0, VIEW_H);
  g.addColorStop(0, 'rgba(10,14,8,0)');
  g.addColorStop(1, sea ? 'rgba(6,14,18,0.55)' : 'rgba(8,12,6,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW_H - 54, VIEW_W, 54);
  // 两侧高草剪影（贴边，不遮单位；被底部菜单压住大半，只露穗尖）
  const blades = (x0, dir) => {
    for (let i = 0; i < 9; i++) {
      const bx = x0 + dir * i * 5;
      const h = 34 + ((i * 13) % 44);
      const sway = Math.sin(time * 1.1 + i * 1.3) * 2.5 * (h / 60);
      ctx.strokeStyle = sea ? (i % 2 ? '#1c4450' : '#143038') : (i % 2 ? '#1e3624' : '#162a1c');
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, VIEW_H);
      ctx.quadraticCurveTo(bx + dir * 3, VIEW_H - h * 0.6, bx + dir * (6 + i) + sway, VIEW_H - h);
      ctx.stroke();
    }
  };
  blades(4, 1);
  blades(VIEW_W - 4, -1);
}

function drawMotes(ctx, time, T, zone) {
  const rnd = seeded(313);
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const bx = rnd() * VIEW_W, by = HZ + 14 + rnd() * 130, sp = 3 + rnd() * 7, ph = rnd() * TAU;
    const x = ((bx + time * sp) % (VIEW_W + 16)) - 8;
    const y = by + Math.sin(time * 1.2 + ph) * 5;
    const tw = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(time * 2.6 + ph * 3));
    ctx.fillStyle = `rgba(${T.mote},${tw.toFixed(2)})`;
    ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
  }
  // 花果山落英
  if (zone === 'huaguo') {
    for (let i = 0; i < 9; i++) {
      const bx = rnd() * VIEW_W, base = rnd() * 140, sp = 10 + rnd() * 10, ph = rnd() * TAU;
      const yy = (base + time * sp) % 148;
      const x = bx + Math.sin(time * 1.4 + ph) * 14 + yy * 0.3;
      ctx.globalAlpha = Math.sin(Math.PI * yy / 148) * 0.85;
      ctx.save();
      ctx.translate(x, HZ + 8 + yy);
      ctx.rotate(time * 1.4 + ph);
      ctx.fillStyle = 'rgba(246,190,196,0.9)';
      ctx.fillRect(-2, -1, 4, 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/* ===================== 单位绘制 ===================== */

// 纯色剪影（受击白闪 / 封印冰壳 / 中毒紫晕），按颜色缓存
function silhouette(cv, color = '#fff6e2') {
  const cache = cv._sil || (cv._sil = {});
  if (cache[color]) return cache[color];
  const c = document.createElement('canvas');
  c.width = cv.width; c.height = cv.height;
  const x = c.getContext('2d');
  x.drawImage(cv, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color;
  x.fillRect(0, 0, cv.width, cv.height);
  cache[color] = c;
  return c;
}

function drawSprite(ctx, cv, dx, dy, w, h, mirror, alpha = 1) {
  if (!cv) return;
  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  // 8× 超精细网格源：非整数缩放下采样开平滑，避免最近邻丢行/丢细节（柔和细腻的端游质感）
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (mirror) {
    ctx.translate(dx + w, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(cv, 0, 0, w, h);
  } else {
    ctx.drawImage(cv, dx, dy, w, h);
  }
  ctx.restore();
}

function drawUnit(ctx, B, u, time, g, activeU, hoverU) {
  if (!g) return;
  const enemy = u.side === 'enemy';
  // 敌方仅原画朝左的 wildDog 需镜像朝右；我方宠物 / 队友的怪物原画朝右，需镜像朝左迎敌
  const mirror = enemy ? !!MONSTER_MIRROR[u.sprite] : !!(u.sprite !== 'hero' && u.sprite !== 'pet');

  // 地面软影（径向渐变椭圆，随出招略偏移）
  const sw = Math.max(14, g.w * 0.5);
  ctx.save();
  ctx.translate(g.p.x - (g.ox || 0) * 0.35, g.p.y + 1);
  ctx.scale(1, 0.36);
  const sh = ctx.createRadialGradient(0, 0, sw * 0.15, 0, 0, sw);
  sh.addColorStop(0, 'rgba(12,10,6,0.44)');
  sh.addColorStop(0.6, 'rgba(12,10,6,0.26)');
  sh.addColorStop(1, 'rgba(12,10,6,0)');
  ctx.fillStyle = sh;
  ctx.beginPath(); ctx.arc(0, 0, sw, 0, TAU); ctx.fill();
  ctx.restore();
  // 脚下接触影（贴地小暗核）
  ctx.fillStyle = 'rgba(10,8,5,0.38)';
  ctx.beginPath(); ctx.ellipse(g.p.x - (g.ox || 0) * 0.3, g.p.y - 1, g.w * 0.3, Math.max(3, g.w * 0.09), 0, 0, TAU); ctx.fill();

  // 精灵
  drawSprite(ctx, g.cv, g.dx, g.dy, g.w, g.h, mirror, 1);
  // 受击白闪：白色剪影叠加（不再用白矩形盖住）
  if (u.flash > 0) {
    drawSprite(ctx, silhouette(g.cv), g.dx, g.dy, g.w, g.h, mirror, Math.min(0.85, u.flash * 3.4));
  }
  // 战斗状态表现（v0.26.0）：封印冰壳 / 中毒紫晕 / 昏睡 Zzz / 混乱星旋
  if (u.st) drawStatusAura(ctx, u, g, time, mirror);
  // 目标悬停：四角金框
  if (hoverU === u) drawTargetBrackets(ctx, g, time);
  // 名牌 + 血条（队伍 ≥4 人时自动收紧为小巧名牌，避免多行互相遮挡）
  const sideCount = B.units.filter(x => x.side === u.side).length;
  const many = sideCount >= 4;
  const active = activeU === u && B.phase === 'command';
  drawPlate(ctx, u, g, many, active);
  // 状态 / 增益徽记（敌方在血条右侧，我方在左侧，避免出屏）
  if (u.st) drawStatusChips(ctx, u, g, many);
  // 行动箭头（主角回合；人物在后排，头顶始终无遮挡）
  if (active) drawActionArrow(ctx, g, time);
}

// 状态光环：封印 = 冰蓝剪影壳 + 脚下冰晶；中毒 = 紫晕 + 冒泡；昏睡 = 头顶 Zzz；混乱 = 绕头星旋
function drawStatusAura(ctx, u, g, time, mirror = false) {
  const st = u.st;
  const cx = g.dx + g.w / 2 + (g.ox || 0) * 0.2;
  const top = g.dy + (g.oy || 0) * 0.3;
  if (st.seal > 0) {
    // 冰壳随时间结霜（前 0.4s 由淡到浓）
    const a = Math.min(0.62, 0.3 + (time * 1.7) % 1 * 0.32);
    drawSprite(ctx, silhouette(g.cv, '#a8dcff'), g.dx, g.dy, g.w, g.h, mirror, a);
    ctx.fillStyle = 'rgba(214,240,255,0.85)';
    for (let i = 0; i < 4; i++) {
      const ix = g.dx + Math.round((g.w * (0.18 + i * 0.22)));
      const ih = 3 + ((i * 7) % 4);
      ctx.fillRect(ix, g.dy + g.h - ih - 1, 1, ih);
      ctx.fillRect(ix - 1, g.dy + g.h - 2, 3, 1);
    }
  }
  if (st.poison > 0) {
    drawSprite(ctx, silhouette(g.cv, '#c88ae0'), g.dx, g.dy, g.w, g.h, mirror, 0.26);
    ctx.fillStyle = 'rgba(208,138,232,0.9)';
    for (let i = 0; i < 3; i++) {
      const ph = (time * 0.8 + i * 0.37) % 1;
      const bx = cx - g.w * 0.3 + ((i * 37) % 11) * g.w * 0.05 + Math.sin(time * 3 + i * 2) * 2;
      const by = g.dy + g.h * (0.75 - ph * 0.55);
      const r = 1 + Math.round(ph * 2);
      ctx.fillRect(Math.round(bx) - r, Math.round(by) - r, r * 2, r * 2);
    }
  }
  if (st.sleep > 0) {
    ctx.font = `bold 10px ${FONT}`;
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const ph = (time * 0.7 + i * 0.33) % 1;
      const zx = g.dx + g.w * 0.78 + ph * 10;
      const zy = top + 4 - ph * 16;
      ctx.globalAlpha = Math.sin(Math.PI * ph) * 0.95;
      ctx.fillStyle = '#d8d2ff';
      ctx.fillText('z', Math.round(zx), Math.round(zy + 8));
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
  if (st.confuse > 0) {
    const hy = top + 2;
    for (let i = 0; i < 3; i++) {
      const ang = time * 4 + (i * TAU) / 3;
      const sx = cx + Math.cos(ang) * g.w * 0.36;
      const sy = hy + Math.sin(ang) * 3 - 2;
      ctx.fillStyle = i === 0 ? '#ffe0a0' : 'rgba(255,176,112,0.9)';
      ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 3, 2, 6);
      ctx.fillRect(Math.round(sx) - 3, Math.round(sy) - 1, 6, 2);
    }
  }
}

// 状态徽记：控制类（封 / 眠 / 乱 / 毒）与增益类（攻 / 防 / 速）小方牌，带剩余回合点数
const CHIP_ORDER = ['seal', 'sleep', 'confuse', 'poison'];
const CHIP_TEXT = { seal: '封', sleep: '眠', confuse: '乱', poison: '毒', atk: '攻', def: '防', spd: '速' };
const BUFF_COLOR = { atk: '#ff9a6a', def: '#8ac8ff', spd: '#9ae08a' };
export function statusChips(u) {
  const st = u.st;
  if (!st) return [];
  const out = [];
  for (const k of CHIP_ORDER) if (st[k] > 0) out.push({ key: k, text: CHIP_TEXT[k], color: STATUS_INFO[k].color, turns: st[k] });
  for (const b of ['atk', 'def', 'spd']) {
    const amt = st['buff' + b.charAt(0).toUpperCase() + b.slice(1)] || 0;
    const t = st['buff' + b.charAt(0).toUpperCase() + b.slice(1) + 'T'] || 0;
    if (amt > 0 && t > 0) out.push({ key: b, text: CHIP_TEXT[b], color: BUFF_COLOR[b], turns: t, buff: true });
  }
  return out;
}
function drawStatusChips(ctx, u, g, compact) {
  const chips = statusChips(u);
  if (!chips.length) return;
  const enemy = u.side === 'enemy';
  const bw = compact ? (u.boss ? 46 : 32) : (u.boss ? 58 : 44);
  const cx = Math.round(g.p.x + (g.ox || 0) * 0.55);
  const by = Math.round(g.dy - (compact ? 7 : 10));
  const sz = compact ? 8 : 9;
  chips.slice(0, 4).forEach((c, i) => {
    const x = enemy ? cx + bw / 2 + 3 + i * (sz + 2) : cx - bw / 2 - 3 - sz - i * (sz + 2);
    ctx.fillStyle = 'rgba(10,7,5,0.86)';
    ctx.fillRect(x - 1, by - 1, sz + 2, sz + 2);
    ctx.fillStyle = c.buff ? 'rgba(40,52,34,0.95)' : 'rgba(34,20,40,0.95)';
    ctx.fillRect(x, by, sz, sz);
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, by + 0.5, sz - 1, sz - 1);
    ctx.font = `bold ${sz - 1}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, x + sz / 2, by + sz - 1);
    ctx.textAlign = 'left';
  });
}

function drawTargetBrackets(ctx, g, time) {
  const off = Math.sin(time * 5) * 1.5;
  const x0 = g.dx - 6 - off, y0 = g.dy - 6 - off;
  const x1 = g.dx + g.w + 6 + off, y1 = g.dy + g.h + 5 + off;
  const L = Math.min(12, Math.max(7, g.w * 0.3));
  ctx.save();
  ctx.strokeStyle = '#ffe9a0';
  ctx.lineWidth = 2;
  ctx.lineCap = 'square';
  ctx.shadowColor = 'rgba(255,196,80,0.9)';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  for (const [bx, by, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
    ctx.moveTo(bx + sx * L, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by + sy * L);
  }
  ctx.stroke();
  ctx.restore();
}

function drawPlate(ctx, u, g, compact = false, active = false) {
  const enemy = u.side === 'enemy';
  const cx = Math.round(g.p.x + (g.ox || 0) * 0.55);
  const bw = compact ? (u.boss ? 46 : 32) : (u.boss ? 58 : 44), bh = compact ? 4 : 5;
  const by = Math.round(g.dy - (compact ? 7 : 10));
  const bx = Math.round(cx - bw / 2);
  const label = compact ? u.name : `${u.name} Lv.${u.lv}`;
  ctx.save();
  // 名牌文字：深色描边 + 亮色填充
  ctx.font = `bold ${compact ? 9 : 10}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = compact ? 2.5 : 3;
  ctx.strokeStyle = 'rgba(10,7,4,0.88)';
  ctx.strokeText(label, cx, by - (compact ? 3 : 4));
  if (active) {
    ctx.shadowColor = 'rgba(255,200,80,0.9)';
    ctx.shadowBlur = 5;
  }
  ctx.fillStyle = active ? '#ffe9a0' : enemy ? '#ffb4a2' : '#f6e6b0';
  ctx.fillText(label, cx, by - (compact ? 3 : 4));
  ctx.shadowBlur = 0;
  // 血条框
  ctx.fillStyle = 'rgba(10,7,5,0.82)';
  ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
  ctx.fillStyle = '#22150f';
  ctx.fillRect(bx, by, bw, bh);
  const ratio = Math.max(0, Math.min(1, u.hp / u.maxHp));
  if (ratio > 0) {
    const gr = ctx.createLinearGradient(0, by, 0, by + bh);
    if (enemy) { gr.addColorStop(0, '#ff8a66'); gr.addColorStop(1, '#b83426'); }
    else { gr.addColorStop(0, '#9ce690'); gr.addColorStop(1, '#3a9650'); }
    ctx.fillStyle = gr;
    const fw = Math.max(1, Math.round((bw - 2) * ratio));
    ctx.fillRect(bx + 1, by + 1, fw, bh - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.26)';
    ctx.fillRect(bx + 1, by + 1, fw, 1);
  }
  ctx.strokeStyle = active ? '#ffe9a0' : enemy ? 'rgba(226,168,100,0.6)' : 'rgba(238,206,124,0.68)';
  ctx.lineWidth = active ? 1.5 : 1;
  ctx.strokeRect(bx - 0.5, by - 0.5, bw + 1, bh + 1);
  ctx.restore();
}

function drawActionArrow(ctx, g, time) {
  const cx = Math.round(g.p.x + (g.ox || 0) * 0.55);
  const baseY = g.dy - 27 + Math.round(Math.sin(time * 5) * 2.5);
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.shadowColor = 'rgba(255,200,80,0.85)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#ffdc78';
  ctx.strokeStyle = 'rgba(90,54,10,0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-6, -8); ctx.lineTo(6, -8); ctx.lineTo(0, 1); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,248,214,0.75)';
  ctx.beginPath(); ctx.moveTo(-3.5, -7); ctx.lineTo(0, -7); ctx.lineTo(-2, -3.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/* ===================== 特效与飘字 ===================== */

function drawFx(ctx, B, geo) {
  for (const e of B.fx || []) {
    const t = Math.min(1, e.t / e.dur);
    if (e.kind === 'aoe') { drawAoe(ctx, sideCenter(B, e.side), t); continue; }
    if (e.kind === 'shield') { drawShield(ctx, sideCenter(B, e.side), t); continue; }
    if (e.kind === 'elem') { drawElem(ctx, B, geo, e, t); continue; }
    if (e.kind === 'buff') {
      const b = B.units[e.to], gb = geo.get(b);
      if (gb) drawBuff(ctx, gb, e.buff, t);
      continue;
    }
    const a = B.units[e.from], b = B.units[e.to];
    const ga = geo.get(a), gb = geo.get(b);
    if (!a || !b || !ga || !gb) continue;
    if (e.kind === 'slash') drawSlash(ctx, ga, gb, t);
    else if (e.kind === 'rope') drawRope(ctx, ga, gb, t);
    else if (e.kind === 'drain') drawDrain(ctx, ga, gb, t);
    else if (e.kind === 'seal' || e.kind === 'sleep' || e.kind === 'confuse' || e.kind === 'poison') drawControlFx(ctx, e.kind, ga, gb, t);
  }
}

/* ===================== v0.26.0 法术特效：四系仙法 / 震慑 / 增益 / 控制 ===================== */

// 四系配色：core 亮芯 / glow 辉光（rgb，用于 lighter 叠加）
const ELEM_COLORS = {
  lei:  { core: '#f6f2ff', glow: '168,140,255', spark: '#c8b4ff' },
  shui: { core: '#e4f6ff', glow: '74,160,255', spark: '#a8dcff' },
  huo:  { core: '#fff0b0', glow: '255,122,42', spark: '#ffb060' },
  feng: { core: '#f2ffe4', glow: '120,208,136', spark: '#c8f0b0' },
};
function chest(g) { return { x: g.p.x + (g.ox || 0) * 0.4, y: g.p.y - g.h * 0.5 + (g.oy || 0) * 0.4 }; }

// 单体：自施法者射向目标；全体：自天顶落向各目标
function drawElem(ctx, B, geo, e, t) {
  const col = ELEM_COLORS[e.elem] || ELEM_COLORS.lei;
  if (e.targets) {
    e.targets.forEach((i, k) => {
      const gb = geo.get(B.units[i]);
      if (gb) drawElemBolt(ctx, { x: gb.p.x + 26, y: gb.p.y - gb.h - 86 }, gb, e.elem, col, t, k * 3 + 1);
    });
    return;
  }
  const ga = geo.get(B.units[e.from]), gb = geo.get(B.units[e.to]);
  if (!ga || !gb) return;
  drawElemBolt(ctx, chest(ga), gb, e.elem, col, t, e.to + 1);
}

// 一道元素束：前 45% 行进（按系别变形），之后在目标处爆开
function drawElemBolt(ctx, from, gb, elem, col, t, seed) {
  const to = chest(gb);
  const arrive = 0.45;
  const p = Math.min(1, t / arrive);
  const hx = from.x + (to.x - from.x) * p;
  const hy = from.y + (to.y - from.y) * p - Math.sin(Math.PI * p) * (elem === 'shui' || elem === 'feng' ? 22 : 6);
  const rnd = seeded(seed * 97 + 13);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (p < 1) {
    // 拖尾：雷 = 锯齿折线，水 = 波浪曲线，火 = 渐宽光带，风 = 旋转月牙
    const N = 9;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const q = Math.max(0, p - i * 0.055);
      const x = from.x + (to.x - from.x) * q;
      const y = from.y + (to.y - from.y) * q - Math.sin(Math.PI * q) * (elem === 'shui' || elem === 'feng' ? 22 : 6);
      const j = (1 - i / N);
      let jx = 0, jy = 0;
      if (elem === 'lei') { jx = (rnd() - 0.5) * 12 * j; jy = (rnd() - 0.5) * 12 * j; }
      else if (elem === 'shui') { jy = Math.sin(q * 16 + seed) * 5 * j; }
      else if (elem === 'feng') { jx = Math.cos(q * 14 + seed) * 7 * j; jy = Math.sin(q * 14 + seed) * 7 * j; }
      pts.push({ x: x + jx, y: y + jy, j });
    }
    for (const [lw, style] of [[9, `rgba(${col.glow},0.22)`], [4, `rgba(${col.glow},0.75)`]]) {
      ctx.strokeStyle = style;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((q, i) => { if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); });
      ctx.stroke();
    }
    if (elem === 'lei') {
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      pts.forEach((q, i) => { if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); });
      ctx.stroke();
    } else if (elem === 'huo') {
      // 火球头 + 火星
      const fg = ctx.createRadialGradient(hx, hy, 1, hx, hy, 13);
      fg.addColorStop(0, 'rgba(255,248,210,0.95)');
      fg.addColorStop(0.4, `rgba(${col.glow},0.75)`);
      fg.addColorStop(1, `rgba(${col.glow},0)`);
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(hx, hy, 13, 0, TAU); ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * 0.5 + (rnd() - 0.5) * 2.4;
        ctx.fillStyle = col.spark;
        ctx.fillRect(Math.round(pts[pts.length - 1].x + Math.cos(a) * (4 + rnd() * 9)), Math.round(pts[pts.length - 1].y + Math.sin(a) * (4 + rnd() * 9) + 6), 2, 2);
      }
    } else if (elem === 'shui' || elem === 'feng') {
      // 水珠 / 风刃：沿轨迹散落
      for (let i = 1; i < pts.length; i += 2) {
        ctx.fillStyle = col.core;
        const s = elem === 'shui' ? [2, 3] : [4, 1];
        ctx.fillRect(Math.round(pts[i].x - s[0] / 2), Math.round(pts[i].y - s[1] / 2), s[0], s[1]);
      }
      ctx.fillStyle = col.core;
      ctx.beginPath(); ctx.arc(hx, hy, 4, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = col.core;
      ctx.beginPath(); ctx.arc(hx, hy, 4, 0, TAU); ctx.fill();
    }
  } else {
    // 命中爆裂：径向辉光 + 系别碎片
    const k = 1 - (t - arrive) / (1 - arrive);          // 1 → 0
    const R = (22 + 30 * (1 - k)) * (gb.h / 50);
    const bg = ctx.createRadialGradient(to.x, to.y, 1, to.x, to.y, R);
    bg.addColorStop(0, `rgba(255,255,255,${(0.85 * k).toFixed(3)})`);
    bg.addColorStop(0.35, `rgba(${col.glow},${(0.55 * k).toFixed(3)})`);
    bg.addColorStop(1, `rgba(${col.glow},0)`);
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(to.x, to.y, R, 0, TAU); ctx.fill();
    const n = elem === 'lei' ? 7 : 10;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU;
      const d = R * (0.4 + rnd() * 0.6) * (1.2 - k * 0.4);
      const x = to.x + Math.cos(a) * d, y = to.y + Math.sin(a) * d * 0.7;
      ctx.fillStyle = `rgba(${col.glow},${(0.9 * k).toFixed(3)})`;
      if (elem === 'lei') ctx.fillRect(Math.round(x), Math.round(y), 2, 6);
      else if (elem === 'huo') ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
      else if (elem === 'shui') ctx.fillRect(Math.round(x - 2), Math.round(y), 5, 1);
      else ctx.fillRect(Math.round(x - 3), Math.round(y), 6, 1);
    }
    // 雷：主闪 电柱一瞬
    if (elem === 'lei' && k > 0.55) {
      ctx.strokeStyle = `rgba(255,255,255,${((k - 0.55) * 2.2).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      let ly = to.y - 70, lx = to.x + 10;
      ctx.moveTo(lx, ly);
      while (ly < to.y) { ly += 12; lx = to.x + (rnd() - 0.5) * 18; ctx.lineTo(lx, ly); }
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 震慑：紫黑魂气自目标流向施法者，目标脚下收束暗环
function drawDrain(ctx, ga, gb, t) {
  const a = chest(ga), b = chest(gb);
  const env = Math.sin(Math.PI * Math.min(1, t * 1.05));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // 暗环
  ctx.strokeStyle = `rgba(196,120,255,${(0.75 * env).toFixed(3)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(gb.p.x, gb.p.y - 1, (26 - 12 * t) * (gb.w / 40 + 0.6), 7, 0, 0, TAU);
  ctx.stroke();
  // 魂气
  for (let i = 0; i < 9; i++) {
    const q = (t * 1.25 + i * 0.111) % 1;
    const x = b.x + (a.x - b.x) * q + Math.sin(q * 9 + i * 2.3) * 9;
    const y = b.y + (a.y - b.y) * q - Math.sin(Math.PI * q) * 20;
    const r = 1.2 + Math.sin(Math.PI * q) * 2.2;
    ctx.fillStyle = `rgba(214,150,255,${(0.85 * env).toFixed(3)})`;
    ctx.fillRect(Math.round(x - r), Math.round(y - r), Math.round(r * 2), Math.round(r * 2));
  }
  ctx.restore();
}

// 增益：脚下光环 + 上升箭头气流（攻红 / 防蓝 / 速绿）
function drawBuff(ctx, g, buff, t) {
  const c = BUFF_COLOR[buff] || BUFF_COLOR.atk;
  const env = Math.sin(Math.PI * Math.min(1, t * 1.1));
  const cx = g.p.x, base = g.p.y;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = c;
  ctx.globalAlpha = 0.8 * env;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, base - 1, (g.w * 0.5 + 6) * (0.7 + 0.5 * t), (g.w * 0.18 + 3) * (0.7 + 0.5 * t), 0, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 1;
  for (let i = 0; i < 5; i++) {
    const q = (t * 1.2 + i * 0.2) % 1;
    const x = cx - g.w * 0.38 + (g.w * 0.76 * ((i * 3) % 5)) / 4 + Math.sin(t * 6 + i * 1.9) * 2;
    const y = base - 2 - q * (g.h + 6);
    const al = Math.sin(Math.PI * q) * env;
    ctx.fillStyle = c;
    ctx.globalAlpha = al;
    const s = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - s); ctx.lineTo(x + s, y + s * 0.4); ctx.lineTo(x - s, y + s * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// 控制法术命中特效：封印冰晶汇聚 / 昏睡月牙 Zzz / 混乱问号星旋 / 中毒毒液泼洒
function drawControlFx(ctx, kind, ga, gb, t) {
  const b = chest(gb);
  const head = { x: gb.p.x, y: gb.dy + gb.h * 0.18 };
  const env = Math.sin(Math.PI * Math.min(1, t * 1.05));
  const rnd = seeded(909);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (kind === 'seal') {
    // 六枚冰晶自外向内汇聚，收束成一圈冰环
    for (let i = 0; i < 6; i++) {
      const ang = (i * TAU) / 6 + 0.4;
      const d = (54 - 46 * Math.min(1, t * 1.5)) * (gb.h / 50 + 0.4);
      const x = b.x + Math.cos(ang) * d, y = b.y + Math.sin(ang) * d * 0.75;
      ctx.fillStyle = `rgba(200,236,255,${(0.95 * env).toFixed(3)})`;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(ang);
      ctx.fillRect(-1, -6, 2, 12);
      ctx.fillRect(-3, -1, 6, 2);
      ctx.restore();
    }
    if (t > 0.35) {
      ctx.strokeStyle = `rgba(160,220,255,${(0.8 * env).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, (18 + 22 * (t - 0.35)) * (gb.h / 50 + 0.4), (18 + 22 * (t - 0.35)) * 0.5, 0, 0, TAU);
      ctx.stroke();
    }
  } else if (kind === 'sleep') {
    // 月牙 + 三枚 Z 字飘向目标头顶
    ctx.strokeStyle = `rgba(200,196,255,${(0.9 * env).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x + 10, b.y - 26, 9, Math.PI * 0.35, Math.PI * 1.35);
    ctx.stroke();
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const q = (t * 1.1 + i * 0.3) % 1;
      ctx.fillStyle = `rgba(216,210,255,${(Math.sin(Math.PI * q) * env).toFixed(3)})`;
      ctx.fillText('Z', Math.round(head.x - 16 + q * 30), Math.round(head.y - 4 - q * 10));
    }
    ctx.textAlign = 'left';
  } else if (kind === 'confuse') {
    // 问号绕头旋转 + 橙色星点
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const ang = t * 7 + (i * TAU) / 3;
      const x = head.x + Math.cos(ang) * 18, y = head.y - 6 + Math.sin(ang) * 5;
      ctx.fillStyle = `rgba(255,190,110,${(0.95 * env).toFixed(3)})`;
      ctx.fillText('?', Math.round(x), Math.round(y));
    }
    for (let i = 0; i < 8; i++) {
      const a = rnd() * TAU, d = 20 + rnd() * 20;
      ctx.fillStyle = `rgba(255,220,150,${(0.8 * env).toFixed(3)})`;
      ctx.fillRect(Math.round(b.x + Math.cos(a) * d * (1 - t * 0.4)), Math.round(b.y + Math.sin(a) * d * 0.6 * (1 - t * 0.4)), 2, 2);
    }
    ctx.textAlign = 'left';
  } else if (kind === 'poison') {
    // 毒液自上泼洒 + 溅起的毒泡
    for (let i = 0; i < 12; i++) {
      const q = Math.min(1, t * 1.6 - i * 0.03);
      if (q <= 0) continue;
      const x = b.x + (rnd() - 0.5) * gb.w * 1.1;
      const y = head.y - 34 + q * (gb.h * 0.7);
      ctx.fillStyle = `rgba(196,120,230,${(0.9 * env).toFixed(3)})`;
      ctx.fillRect(Math.round(x), Math.round(y), 2, 3);
    }
    for (let i = 0; i < 6; i++) {
      const q = (t * 1.3 + i * 0.17) % 1;
      ctx.fillStyle = `rgba(170,230,120,${(Math.sin(Math.PI * q) * env).toFixed(3)})`;
      const r = 1 + Math.round(Math.sin(Math.PI * q) * 2.4);
      ctx.fillRect(Math.round(b.x - gb.w * 0.35 + ((i * 29) % 13) * gb.w * 0.055) - r, Math.round(gb.p.y - 6 - q * gb.h * 0.6) - r, r * 2, r * 2);
    }
  }
  ctx.restore();
}

function drawSlash(ctx, ga, gb, t) {
  const cx = gb.p.x + (gb.ox || 0) * 0.6;
  const cy = gb.p.y - gb.h * 0.52 + (gb.oy || 0) * 0.5;
  const env = Math.sin(Math.PI * Math.min(1, t * 1.02));
  const grow = 0.7 + 0.52 * Math.min(1, t * 1.7);
  const fade = Math.pow(1 - t, 0.7);
  const R = Math.max(30, Math.min(58, gb.w * 0.66));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'lighter';
  // 交叉双弧斩（X 形剑风）
  for (const rot of [-0.62, 0.62]) {
    ctx.save();
    ctx.rotate(rot);
    ctx.scale(1, 0.72);
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(255,190,96,${(0.3 * env).toFixed(3)})`;
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, 0, R * grow, -1.12, 1.12); ctx.stroke();
    ctx.strokeStyle = `rgba(255,232,160,${(0.9 * fade).toFixed(3)})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 0, R * grow, -1.08, 1.08); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${(0.95 * fade).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, R * grow * 0.97, -1.0, 1.0); ctx.stroke();
    ctx.restore();
  }
  // 中心爆点
  if (t < 0.55) {
    const k = 1 - t / 0.55;
    const br = 6 + 28 * t;
    const bg = ctx.createRadialGradient(0, 0, 0, 0, 0, br);
    bg.addColorStop(0, `rgba(255,248,220,${(0.85 * k).toFixed(3)})`);
    bg.addColorStop(0.5, `rgba(255,206,120,${(0.36 * k).toFixed(3)})`);
    bg.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(0, 0, br, 0, TAU); ctx.fill();
  }
  ctx.restore();

  // 飞溅火花
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const rnd = seeded(411);
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI * 0.9 + rnd() * Math.PI * 1.8;
    const d0 = R * 0.5 + rnd() * R * 0.45 + t * (24 + rnd() * 26);
    const a2 = a + (rnd() - 0.5) * 2.2;
    const sx = cx + Math.cos(a) * d0 * 0.9;
    const sy = cy + Math.sin(a) * d0 * 0.62 + t * t * 22;
    const len = (5 + rnd() * 5) * fade;
    ctx.strokeStyle = `rgba(255,236,180,${(0.85 * fade).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a2) * len, sy + Math.sin(a2) * len); ctx.stroke();
  }
  ctx.restore();
}

// 阵营阵心（AOE / 护盾特效中心）：按该侧存活单位几何平均
function sideCenter(B, side) {
  const us = B.units.filter(u => u.side === side && u.alive);
  if (!us.length) us.push(...B.units.filter(u => u.side === side));
  if (!us.length) return { x: VIEW_W / 2, y: VIEW_H / 2 };
  const pts = us.map(u => geoPos(B, u));
  return {
    x: pts.reduce((s2, p) => s2 + p.x, 0) / pts.length,
    y: pts.reduce((s2, p) => s2 + p.y, 0) / pts.length - 30,
  };
}
function geoPos(B, unit) {
  const p = unitPos(B, unit);
  return { x: p.x, y: p.y, w: 40, h: 40 };
}
function drawAoe(ctx, c, t) {
  const env = Math.sin(Math.PI * Math.min(1, t * 1.05));
  const r = 26 + t * 74;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255,170,80,${(0.85 * env).toFixed(3)})`;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = `rgba(255,235,170,${(0.9 * env).toFixed(3)})`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(c.x, c.y, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  // 四向斩光
  ctx.lineWidth = 3;
  for (const rot of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(rot);
    ctx.beginPath(); ctx.moveTo(-r * 0.95, 0); ctx.lineTo(r * 0.95, 0); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
function drawShield(ctx, c, t) {
  const env = Math.sin(Math.PI * Math.min(1, t * 1.1));
  const r = 44 + Math.sin(t * 9) * 3;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(120,190,255,${(0.75 * env).toFixed(3)})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r * 0.62;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = `rgba(210,238,255,${(0.9 * env).toFixed(3)})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(c.x, c.y, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function drawRope(ctx, ga, gb, t) {
  const hand = { x: ga.p.x - ga.w * 0.34 + (ga.ox || 0), y: ga.p.y - ga.h * 0.56 + (ga.oy || 0) };
  const tgt = { x: gb.p.x + (gb.ox || 0) * 0.5, y: gb.p.y - gb.h * 0.48 + (gb.oy || 0) * 0.4 };
  const env = Math.sin(Math.PI * Math.min(1, t));
  const cx1 = (hand.x + tgt.x) / 2;
  const cy1 = Math.min(hand.y, tgt.y) - 48 - 10 * (1 - t);
  const rr = 26 - 11 * t;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  // 绳弧：外辉 + 绳芯
  ctx.strokeStyle = `rgba(255,196,90,${(0.32 * env).toFixed(3)})`;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.quadraticCurveTo(cx1, cy1, tgt.x, tgt.y); ctx.stroke();
  ctx.strokeStyle = `rgba(255,230,150,${(0.92 * env).toFixed(3)})`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.quadraticCurveTo(cx1, cy1, tgt.x, tgt.y); ctx.stroke();
  // 绳圈：三圈收束环绕
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = `rgba(255,222,130,${(0.75 * env).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    const rx = rr + i * 3;
    ctx.beginPath();
    ctx.ellipse(tgt.x, tgt.y + (i - 1) * 7, rx, rx * 0.38, i * 0.55 + t * 0.9, 0, TAU);
    ctx.stroke();
  }
  // 星点
  const rnd = seeded(277);
  for (let i = 0; i < 7; i++) {
    const u = rnd();
    const ang = t * 3 + rnd() * TAU;
    const tx = tgt.x + Math.cos(ang) * (rr + 4);
    const ty = tgt.y + Math.sin(ang * 1.3) * (rr * 0.4) - 4;
    const a = env * (0.35 + 0.5 * rnd()) * (0.5 + 0.5 * Math.sin(u * 9 + t * 14));
    ctx.fillStyle = `rgba(255,240,190,${Math.max(0, a).toFixed(3)})`;
    ctx.fillRect(Math.round(tx), Math.round(ty), 2, 2);
  }
  ctx.restore();
}

function drawFloats(ctx, B, geo) {
  for (const f of B.floats) {
    const g = geo.get(B.units[f.unit]);
    if (!g) continue;
    const age = Math.min(1, f.t / 1.1);
    const alpha = age < 0.62 ? 1 : Math.max(0, 1 - (age - 0.62) / 0.38);
    const pop = age < 0.12 ? 1 + (0.12 - age) * 3.2 : 1;
    const crit = /[！!]$/.test(f.text);
    const fs = Math.round((crit ? 16 : 13) * pop);
    const x = Math.round(g.p.x + (g.ox || 0) * 0.5);
    const y = Math.round(g.dy - 24 - (1 - Math.pow(1 - age, 2.2)) * 32);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `bold ${fs}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = crit ? 3.5 : 3;
    ctx.strokeStyle = 'rgba(18,9,4,0.92)';
    ctx.strokeText(f.text, x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, x, y);
    ctx.restore();
    ctx.textAlign = 'left';
  }
}

/* ===================== 战场 UI ===================== */

function rr(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function bevelPanel(ctx, x, y, w, h, r, top, bot, hi) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = hi;
  rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(201,162,39,0.2)';
  rr(ctx, x + 2.5, y + 2.5, w - 5, h - 5, Math.max(1, r - 2));
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,200,0.10)';
  ctx.fillRect(x + r, y + 1, w - r * 2, 1);
}

function diamond(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawBattleUI(ctx, B, G, time) {
  // —— 左上战报 ——
  const logs = B.log.slice(-4);
  const lx = 8, ly = 8, lw = 300, lh = 12 + Math.max(1, logs.length) * 12;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  bevelPanel(ctx, lx, ly, lw, lh, 5, 'rgba(40,30,18,0.9)', 'rgba(14,10,6,0.9)', 'rgba(201,162,39,0.55)');
  ctx.restore();
  ctx.fillStyle = 'rgba(178,58,46,0.85)';
  ctx.fillRect(lx + 5, ly + 5, 2, lh - 10);
  ctx.font = `10.5px ${FONT}`;
  ctx.textAlign = 'left';
  logs.forEach((t, i) => {
    const y = ly + 17 + i * 12;
    const last = i === logs.length - 1;
    if (last) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(t.slice(0, 26), lx + 14, y + 1);
    }
    ctx.fillStyle = last ? '#f6e3a6' : '#a39374';
    ctx.fillText(t.slice(0, 26), lx + 13, y);
  });

  // —— 右上回合牌 ——
  const rw = 104, rh = 22, rx = VIEW_W - rw - 8, ry = 8;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  bevelPanel(ctx, rx, ry, rw, rh, 11, 'rgba(44,32,18,0.92)', 'rgba(16,11,7,0.92)', 'rgba(201,162,39,0.6)');
  ctx.restore();
  // 交叉剑记
  ctx.save();
  ctx.translate(rx + 15, ry + rh / 2);
  ctx.strokeStyle = '#e8cf8a';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -4); ctx.lineTo(3, 3);
  ctx.moveTo(4, -4); ctx.lineTo(-3, 3);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(-5, 2, 3, 1.5);
  ctx.fillRect(2, 2, 3, 1.5);
  ctx.restore();
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.8)';
  ctx.fillText(`第 ${B.round} 回合`, rx + rw / 2 + 8 + 1, ry + 15 + 1);
  ctx.fillStyle = '#f4e6b8';
  ctx.fillText(`第 ${B.round} 回合`, rx + rw / 2 + 8, ry + 15);
  ctx.textAlign = 'left';

  if (B.phase === 'command') drawCommandPanel(ctx, B, G);
  else if (B.phase === 'win' || B.phase === 'lose' || B.phase === 'fled') drawResultPanel(ctx, B, time);
}

// 技能选择子菜单（命令菜单上方）：基础招式 + 本门法术，按等级解锁，MP 不足灰化；3 列网格，最多 6 格两行
// 返回 btns 元素 {id, name, mp, kind, target, ok, x, y, w, h}；target 相对施法者（enemy / enemies / ally / allies / self）
export function buildSkillPick(hero, heroMp) {
  SKILL_PICK.btns = [];
  const ids = spellsFor(hero).slice(0, 6);
  const cols = 3, pitchX = 152, bw = 146, bh = 27, pitchY = bh + 5;
  const rows = Math.max(1, Math.ceil(ids.length / cols));
  SKILL_PICK.x = BATTLE_MENU.x + 10;
  SKILL_PICK.w = BATTLE_MENU.w - 20;
  SKILL_PICK.h = rows * pitchY + 1;
  SKILL_PICK.y = BATTLE_MENU.y - SKILL_PICK.h - 6;
  ids.forEach((id, i) => {
    const def = spellDef(id);
    SKILL_PICK.btns.push({ id, name: def.name, mp: def.mp, kind: def.kind, target: def.target || 'enemy', ok: heroMp >= def.mp,
      x: SKILL_PICK.x + 6 + (i % cols) * pitchX, y: SKILL_PICK.y + 6 + Math.floor(i / cols) * pitchY, w: bw, h: bh });
  });
  return SKILL_PICK;
}

// 目标类型小标：单 = 单体敌人，群 = 敌方全体，己 = 我方单体，全 = 我方全体，自 = 自身
const TARGET_TAG = { enemy: '单', enemies: '群', ally: '己', allies: '全', self: '自' };
const TARGET_COLOR = { enemy: '#ffb4a2', enemies: '#ff9a7a', ally: '#a8e8a0', allies: '#8ae08a', self: '#c8c0ff' };

function drawSkillPick(ctx, B, G) {
  const P = SKILL_PICK;
  if (!P.btns.length) return;
  const mouse = G.mouse || { inside: false, x: -1, y: -1 };
  bevelPanel(ctx, P.x, P.y, P.w, P.h, 6, 'rgba(46,34,20,0.97)', 'rgba(14,10,6,0.97)', 'rgba(160,130,60,0.8)');
  for (const b of P.btns) {
    const hover = mouse.inside && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
    ctx.fillStyle = !b.ok ? 'rgba(60,52,40,0.6)' : hover ? 'rgba(201,162,39,0.34)' : 'rgba(201,162,39,0.16)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = !b.ok ? 'rgba(110,100,80,0.5)' : hover ? '#ffe9a0' : 'rgba(201,162,39,0.75)';
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = b.ok ? '#f4df9a' : '#8a8068';
    ctx.fillText(b.name, b.x + 8, b.y + 17);
    ctx.textAlign = 'right';
    ctx.fillStyle = b.ok ? '#9cc4ff' : '#6e88a0';
    ctx.fillText(b.mp + ' MP', b.x + b.w - 22, b.y + 17);
    ctx.font = `9px ${FONT}`;
    ctx.fillStyle = b.ok ? (TARGET_COLOR[b.target] || '#c8c0a8') : '#6e6a5c';
    ctx.fillText(TARGET_TAG[b.target] || '', b.x + b.w - 8, b.y + 16);
    ctx.textAlign = 'left';
  }
}

function drawCommandPanel(ctx, B, G) {
  const M = BATTLE_MENU;
  const mouse = G.mouse || { inside: false, x: -1, y: -1 };
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  bevelPanel(ctx, M.x, M.y, M.w, M.h, 7, 'rgba(52,38,22,0.96)', 'rgba(16,11,7,0.96)', 'rgba(201,162,39,0.78)');
  ctx.restore();
  diamond(ctx, M.x + 10, M.y + 2, 2.5, '#e8cf8a');
  diamond(ctx, M.x + M.w - 10, M.y + 2, 2.5, '#e8cf8a');

  // 提示行
  ctx.font = `10.5px ${FONT}`;
  ctx.textAlign = 'left';
  const spellName = G.spellId && spellDef(G.spellId) ? spellDef(G.spellId).name : '';
  const tip = G.skillPicking
    ? '选择要施展的招式 / 法术……（点击空白处取消）'
    : G.targeting === 'ally'
      ? `请点击要施展${spellName}的我方单位……`
      : G.targeting
        ? (G.targeting === 'capture' ? '请点击要捕捉的妖物（残血更容易收服）……' : `请点击${spellName ? spellName + '的' : '要攻击的'}目标……`)
        : G.auto
          ? `自动战斗中……点「自动」按钮或按 A 键交还手动`
          : `${G.heroName || ''} 的回合，请下达指令`;
  ctx.fillStyle = G.targeting ? '#ffe08a' : (G.auto && !G.skillPicking && !G.targeting ? '#a8e8b8' : '#c8b282');
  ctx.fillText(tip, M.x + 14, M.y + 17);
  // 右侧 MP 条 + 数值
  const heroU = B.units[0];
  if (heroU) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9cc4ff';
    ctx.fillText(`MP ${heroU.mp}/${heroU.maxMp}`, M.x + M.w - 14, M.y + 17);
    const pw = 42, px = M.x + M.w - 14 - 48 - pw, py = M.y + 11;
    ctx.fillStyle = 'rgba(8,10,18,0.85)';
    ctx.fillRect(px - 1, py - 1, pw + 2, 6);
    ctx.fillStyle = '#16243e';
    ctx.fillRect(px, py, pw, 4);
    const mr = Math.max(0, Math.min(1, heroU.mp / (heroU.maxMp || 1)));
    const mg = ctx.createLinearGradient(0, py, 0, py + 4);
    mg.addColorStop(0, '#7cb4ff');
    mg.addColorStop(1, '#2c5ea8');
    ctx.fillStyle = mg;
    ctx.fillRect(px + 1, py + 1, Math.max(0, Math.round((pw - 2) * mr)), 2);
    ctx.textAlign = 'left';
  }
  // 分隔线
  ctx.fillStyle = 'rgba(201,162,39,0.22)';
  ctx.fillRect(M.x + 8, M.y + 22, M.w - 16, 1);

  // 可施展法术数（MP 足够的）
  const hero = G.hero || { lv: 1, sect: null };
  const castable = spellsFor(hero).filter(id => heroU && heroU.mp >= (spellDef(id).mp || 0)).length;
  // 按钮
  for (const b of M.btns) {
    const hover = mouse.inside && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
    const autoOn = b.id === 'auto' && G.auto;   // 自动战斗开启态（描边 / 文字高亮用，先于 stroke 声明）
    ctx.save();
    if (hover) {
      ctx.shadowColor = 'rgba(255,206,110,0.55)';
      ctx.shadowBlur = 8;
    }
    const bg = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    if (hover) { bg.addColorStop(0, '#8e672a'); bg.addColorStop(0.55, '#6a4a1e'); bg.addColorStop(1, '#4a3214'); }
    else { bg.addColorStop(0, '#463320'); bg.addColorStop(0.55, '#332414'); bg.addColorStop(1, '#22170d'); }
    rr(ctx, b.x, b.y, b.w, b.h, 4);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = hover ? 'rgba(255,238,190,0.22)' : 'rgba(255,238,190,0.10)';
    ctx.fillRect(b.x + 4, b.y + 1, b.w - 8, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(b.x + 4, b.y + b.h - 2, b.w - 8, 1);
    rr(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 4);
    ctx.strokeStyle = hover ? '#ffe9a0' : (autoOn ? '#5ec878' : 'rgba(150,118,58,0.78)');
    ctx.lineWidth = hover ? 1.5 : (autoOn ? 1.6 : 1);
    ctx.stroke();

    let label = b.label;
    let col = hover ? '#fff0c0' : '#ecdfbe';
    if (autoOn) { label = '自动·开'; col = hover ? '#d8ffe2' : '#a4e8b8'; }
    if (b.id === 'skill') { label = `法术 ${castable}/${spellsFor(hero).length}`; col = hover ? '#dce8ff' : '#b9cdf0'; }
    if (b.id === 'item') { label = `金创药×${(G.items && G.items['金创药']) || 0}`; col = hover ? '#d6f0c8' : '#c2d8b0'; }
    if (b.id === 'capture') col = hover ? '#ffe0cc' : '#e3c2b0';
    if (b.id === 'guard') col = hover ? '#e6e0d0' : '#c8c0aa';
    if (b.id === 'flee') col = hover ? '#d8d4c8' : '#b0aa98';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillText(label, b.x + b.w / 2 + 0.5, b.y + 17.5);
    ctx.fillStyle = col;
    ctx.fillText(label, b.x + b.w / 2, b.y + 17);
    ctx.textAlign = 'left';
  }
  if (G.skillPicking) drawSkillPick(ctx, B, G);
}

function drawResultPanel(ctx, B, time) {
  const isWin = B.phase === 'win', isLose = B.phase === 'lose';
  // 暗幕 + 中心柔光
  ctx.fillStyle = 'rgba(8,6,4,0.58)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const glow = ctx.createRadialGradient(VIEW_W / 2, 172, 10, VIEW_W / 2, 172, 200);
  glow.addColorStop(0, isWin ? 'rgba(255,206,110,0.20)' : isLose ? 'rgba(120,60,50,0.22)' : 'rgba(160,200,170,0.16)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // 面板
  const pw = 288, ph = 142, px = VIEW_W / 2 - pw / 2, py = 104;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  bevelPanel(ctx, px, py, pw, ph, 8, 'rgba(46,34,20,0.97)', 'rgba(14,10,6,0.97)', isWin ? 'rgba(232,196,96,0.85)' : 'rgba(201,162,39,0.6)');
  ctx.restore();
  for (const [dx, dy] of [[px + 9, py + 9], [px + pw - 9, py + 9], [px + 9, py + ph - 9], [px + pw - 9, py + ph - 9]]) {
    diamond(ctx, dx, dy, 2.5, 'rgba(232,207,138,0.75)');
  }

  // 标题
  const msg = isWin ? '战 斗 胜 利' : isLose ? '我 方 溃 败' : '成 功 脱 离';
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(16,10,4,0.85)';
  ctx.strokeText(msg, VIEW_W / 2, py + 40);
  const tg = ctx.createLinearGradient(0, py + 16, 0, py + 44);
  if (isWin) { tg.addColorStop(0, '#fff2c2'); tg.addColorStop(0.55, '#f0c860'); tg.addColorStop(1, '#c08a2c'); }
  else if (isLose) { tg.addColorStop(0, '#ffb4a0'); tg.addColorStop(1, '#a83a2c'); }
  else { tg.addColorStop(0, '#d6f4d0'); tg.addColorStop(1, '#5a9e62'); }
  ctx.fillStyle = tg;
  ctx.fillText(msg, VIEW_W / 2, py + 40);
  // 标题两侧饰线与菱钉
  const lineW = 40;
  for (const s of [-1, 1]) {
    const x0 = VIEW_W / 2 + s * 86;
    ctx.strokeStyle = 'rgba(232,207,138,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, py + 31); ctx.lineTo(x0 + s * lineW, py + 31); ctx.stroke();
    diamond(ctx, x0 + s * (lineW + 6), py + 31, 3, 'rgba(232,207,138,0.85)');
    diamond(ctx, x0, py + 31, 2.2, 'rgba(232,207,138,0.85)');
  }
  // 分隔线
  ctx.fillStyle = 'rgba(201,162,39,0.3)';
  ctx.fillRect(px + 22, py + 54, pw - 44, 1);

  // 战果信息
  ctx.font = `12px ${FONT}`;
  if (isWin) {
    const ry = py + 80;
    ctx.fillStyle = '#f4e6b8';
    ctx.fillText(`经 验  +${B.rewards.xp}`, VIEW_W / 2 - 62, ry);
    ctx.fillStyle = '#f0d070';
    ctx.fillText(`银 两  +${B.rewards.gold} 文`, VIEW_W / 2 + 62, ry);
    ctx.fillStyle = 'rgba(201,162,39,0.3)';
    ctx.fillRect(VIEW_W / 2 - 1, ry - 11, 1, 14);
    if (B.captured) {
      ctx.fillStyle = '#9ce690';
      ctx.fillText(`收服 ${B.captured.name}（Lv.${B.captured.lv}）！`, VIEW_W / 2, ry + 25);
    }
  } else if (isLose) {
    ctx.fillStyle = '#c8b498';
    ctx.fillText('你在长安客栈中醒来，气血减半……', VIEW_W / 2, py + 84);
  } else {
    ctx.fillStyle = '#c8b498';
    ctx.fillText('且退一步，来日再战。', VIEW_W / 2, py + 84);
  }
  // 继续提示（呼吸闪烁）
  const pulse = 0.55 + 0.35 * (0.5 + 0.5 * Math.sin(time * 4));
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = `rgba(232,207,138,${pulse.toFixed(2)})`;
  ctx.fillText('— 点击任意处继续 —', VIEW_W / 2, py + ph - 16);
  ctx.textAlign = 'left';
}
