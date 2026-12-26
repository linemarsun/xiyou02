// 标题界面与角色创建界面（夜景长安程序化背景 + 像素立绘）

import { VIEW_W, VIEW_H, PAL, RELEASE, RELEASE_NAME } from '../core/constants.js';
import { noise, seeded } from '../core/pixel.js';
import { HERO_W, HERO_H } from '../core/art_hero.js';
import { RACES, RACE_ORDER, ROLES, rolesFor, JOIN_LV, POINTS_INITIAL, POINTS_PER_LEVEL } from '../core/sect.js';

const FONT = '"KaiTi", "STKaiti", "FangSong", "SimSun", serif';

// 标题按钮布局（供渲染与命中检测共用）
export const TITLE_BUTTONS = [
  { id: 'enter', label: '进 入 游 戏', x: VIEW_W / 2 - 70, y: 246, w: 140, h: 30 },
];
export const TITLE_BUTTONS_WITH_SAVE = [
  { id: 'continue', label: '继 续 冒 险', x: VIEW_W / 2 - 70, y: 222, w: 140, h: 30 },
  { id: 'new', label: '重 新 创 建', x: VIEW_W / 2 - 70, y: 262, w: 140, h: 30 },
];

// 选人页输入框/按钮（canvas 内画底座，HTML 层按此定位叠加，main.js 同步坐标）
export const NAME_BOX = { x: 316, y: 272, w: 170, h: 30 };
export const NAME_BTN = { x: 316, y: 310, w: 170, h: 32 };

// 圆形月亮（像素圆盘）
function moonRects(cx, cy, r, color) {
  const o = [];
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    o.push({ x: cx - dx, y: cy + dy, w: dx * 2 + 1, h: 1, c: color });
  }
  return o;
}

/** 标题夜色背景（一次生成 rects，再由调用方画成 canvas 缓存） */
export function paintTitleBackdrop() {
  const o = [];
  const W = VIEW_W, H = VIEW_H;
  // 夜空竖向渐变条
  const top = [14, 20, 34], mid = [24, 36, 60], low = [38, 52, 84];
  const lerp = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  for (let y = 0; y < 310; y += 6) {
    const t = y / 310;
    const c = t < 0.6 ? lerp(top, mid, t / 0.6) : lerp(mid, low, (t - 0.6) / 0.4);
    o.push({ x: 0, y, w: W, h: 6, c: rgb(c) });
  }
  // 星
  const rnd = seeded(20260318);
  for (let i = 0; i < 70; i++) {
    const sx = Math.floor(rnd() * W), sy = Math.floor(rnd() * 240);
    o.push({ x: sx, y: sy, w: 1, h: 1, c: rnd() > 0.7 ? '#ffffff' : PAL.star });
  }
  // 月（圆形 + 陨石坑 + 双层月晕）
  const mx = W - 74, my = 56;
  o.push({ x: mx - 20, y: my - 20, w: 41, h: 41, c: 'rgba(232,226,200,0.08)' });
  o.push({ x: mx - 16, y: my - 16, w: 33, h: 33, c: 'rgba(232,226,200,0.10)' });
  o.push(...moonRects(mx, my, 13, PAL.moonHi));
  o.push({ x: mx - 6, y: my - 8, w: 4, h: 4, c: '#d8d2b4' });
  o.push({ x: mx + 2, y: my + 0, w: 3, h: 3, c: '#d8d2b4' });
  o.push({ x: mx - 2, y: my + 6, w: 4, h: 3, c: '#d8d2b4' });
  // 两层远山剪影
  for (let x = 0; x < W; x += 4) {
    const hh = 232 + Math.round(Math.sin(x * 0.031) * 9 + Math.sin(x * 0.011) * 6);
    o.push({ x, y: hh, w: 4, h: 260 - hh, c: '#1a1622' });
  }
  for (let x = 0; x < W; x += 4) {
    const hh = 252 + Math.round(Math.sin(x * 0.021 + 2) * 7);
    o.push({ x, y: hh, w: 4, h: 312 - hh, c: PAL.silhouette });
  }
  // 城墙剪影（y312-384）
  o.push({ x: 0, y: 312, w: W, h: 72, c: PAL.silhouette });
  // 垛口
  for (let x = 0; x < W; x += 12) o.push({ x, y: 304, w: 7, h: 8, c: PAL.silhouette });
  // 中央门楼剪影（更高 + 轮廓光 + 飞檐翘角）
  o.push({ x: W / 2 - 46, y: 250, w: 92, h: 134, c: '#141018' }); // 底衬
  o.push({ x: W / 2 - 44, y: 252, w: 88, h: 132, c: PAL.silhouette });
  o.push({ x: W / 2 - 52, y: 246, w: 104, h: 8, c: PAL.silhouette });
  o.push({ x: W / 2 - 60, y: 244, w: 10, h: 6, c: PAL.silhouette }); // 翘角
  o.push({ x: W / 2 + 50, y: 244, w: 10, h: 6, c: PAL.silhouette });
  o.push({ x: W / 2 - 52, y: 246, w: 104, h: 1, c: '#2a3448' }); // 檐口轮廓光
  // 角楼剪影
  for (const cx of [56, W - 92]) {
    o.push({ x: cx, y: 266, w: 36, h: 118, c: PAL.silhouette });
    o.push({ x: cx - 5, y: 258, w: 46, h: 10, c: PAL.silhouette });
    o.push({ x: cx - 7, y: 256, w: 8, h: 6, c: PAL.silhouette });
    o.push({ x: cx + 33, y: 256, w: 8, h: 6, c: PAL.silhouette });
    o.push({ x: cx - 5, y: 258, w: 46, h: 1, c: '#2a3448' });
  }
  // 门洞暖光（拱形：底部宽、顶部圆收）
  const gx = W / 2, gy = 320;
  o.push({ x: gx - 12, y: gy, w: 24, h: 64, c: 'rgba(224,150,60,0.5)' });
  o.push({ x: gx - 8, y: gy, w: 16, h: 64, c: 'rgba(240,180,90,0.45)' });
  o.push({ x: gx - 10, y: gy - 4, w: 20, h: 4, c: 'rgba(224,150,60,0.4)' });
  o.push({ x: gx - 7, y: gy - 7, w: 14, h: 3, c: 'rgba(224,150,60,0.3)' });
  o.push({ x: gx - 4, y: gy - 9, w: 8, h: 2, c: 'rgba(224,150,60,0.25)' });
  // 城头灯笼（挂垛口下，带穗与光晕）
  for (const [lx, ly] of [[36, 314], [130, 314], [W - 138, 314], [W - 44, 314], [W / 2 - 78, 258], [W / 2 + 70, 258]]) {
    o.push({ x: lx - 2, y: ly - 3, w: 8, h: 10, c: 'rgba(224,120,60,0.22)' });
    o.push({ x: lx, y: ly, w: 4, h: 6, c: PAL.lanternRedHi });
    o.push({ x: lx, y: ly - 1, w: 4, h: 1, c: PAL.lanternGold });
    o.push({ x: lx + 1, y: ly + 6, w: 2, h: 3, c: PAL.lanternTassel });
  }
  // 地面反光
  o.push({ x: 0, y: 378, w: W, h: 6, c: 'rgba(224,150,60,0.10)' });
  noise(o, 0, 312, W, 72, ['rgba(0,0,0,0.22)'], 110, 55);
  return o;
}

function goldButton(ctx, b, hover) {
  ctx.fillStyle = hover ? 'rgba(74,56,24,0.95)' : 'rgba(42,32,16,0.92)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = 'rgba(255,240,180,0.16)';
  ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(b.x + 1, b.y + b.h - 2, b.w - 2, 1);
  ctx.strokeStyle = hover ? '#ffe9a0' : PAL.uiBorderHi;
  ctx.lineWidth = 1;
  ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeRect(b.x - 0.5, b.y - 0.5, b.w + 1, b.h + 1);
  ctx.font = `14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = hover ? '#ffe9a0' : '#e8cf8a';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 5);
  ctx.textAlign = 'left';
}

/** 标题界面 */
export function drawTitle(ctx, backdropCv, hasSave, hoverId) {
  ctx.drawImage(backdropCv, 0, 0);
  // 装饰内框（双线）
  ctx.strokeStyle = 'rgba(201,162,39,0.5)';
  ctx.strokeRect(14.5, 14.5, VIEW_W - 29, VIEW_H - 29);
  ctx.strokeStyle = 'rgba(120,90,30,0.35)';
  ctx.strokeRect(18.5, 18.5, VIEW_W - 37, VIEW_H - 37);
  // 朱红印章
  ctx.fillStyle = '#8a2a20';
  ctx.fillRect(VIEW_W / 2 + 128, 90, 15, 15);
  ctx.fillStyle = '#b23a2e';
  ctx.fillRect(VIEW_W / 2 + 129, 91, 13, 13);
  ctx.fillStyle = '#f0e0c0';
  ctx.fillRect(VIEW_W / 2 + 132, 94, 2, 7);
  ctx.fillRect(VIEW_W / 2 + 136, 94, 2, 7);
  ctx.fillRect(VIEW_W / 2 + 132, 100, 6, 1);
  // 标题
  ctx.font = `44px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillText('大 话 西 游 3', VIEW_W / 2 + 3, 116 + 3);
  ctx.fillStyle = '#e8cf8a';
  ctx.fillText('大 话 西 游 3', VIEW_W / 2, 116);
  ctx.strokeStyle = 'rgba(120,90,20,0.75)';
  ctx.lineWidth = 1;
  ctx.strokeText('大 话 西 游 3', VIEW_W / 2, 116);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = '#c8b070';
  ctx.fillText('· 像 素 复 刻 ·', VIEW_W / 2, 147);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = 'rgba(200,184,140,0.88)';
  ctx.fillText('写 实 比 例 · 非 Q 版 · 端 游 味 —— 同 人 致 敬 Demo', VIEW_W / 2, 171);
  ctx.textAlign = 'left';
  // 按钮
  const btns = hasSave ? TITLE_BUTTONS_WITH_SAVE : TITLE_BUTTONS;
  for (const b of btns) goldButton(ctx, b, hoverId === b.id);
  // 版本
  ctx.font = `10px ${FONT}`;
  ctx.fillStyle = 'rgba(170,152,108,0.92)';
  ctx.fillText(`v${RELEASE}「${RELEASE_NAME}」· 三族六角色 · 十二门派 · 钱庄当铺`, 8, VIEW_H - 7);
  ctx.textAlign = 'right';
  ctx.fillText('WASD 移动 · 鼠标点击行走', VIEW_W - 8, VIEW_H - 7);
  ctx.textAlign = 'left';
}

// 选人页种族页签与角色按钮命中区（v0.26.0 三界归宗；canvas 内绘制，main.js 做命中检测）
export const SELECT_RACE_TABS = RACE_ORDER.map((id, i) => ({ id, label: RACES[id].name, x: 238 + i * 88, y: 66, w: 84, h: 20 }));
export function selectRoleRect(i) { return { x: 52 + i * 80, y: 258, w: 72, h: 20 }; }

/** 角色创建界面（v0.26.0：选种族 → 选角色 → 输名号；输入框与按钮由 HTML 层叠加，此处只画底座与提示）
 *  sel: { race, role }；hover: 'race:<id>' | 'role:<id>' | null */
export function drawSelect(ctx, heroIdleCv, nameText, sel = { race: 'ren', role: 'jianxia' }, hover = null) {
  const race = RACES[sel.race] || RACES.ren;
  const roles = rolesFor(race.id);
  const role = ROLES[sel.role] && ROLES[sel.role].race === race.id ? ROLES[sel.role] : roles[0];
  // 背景（沿用夜色，加暗罩）
  ctx.fillStyle = 'rgba(8,6,4,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // 标题
  ctx.font = `22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8cf8a';
  ctx.fillText('创 建 角 色', VIEW_W / 2, 38);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = PAL.uiTextDim;
  ctx.fillText('先选种族与角色 · 入长安后到东市寻师门传送仙拜师学艺', VIEW_W / 2, 57);
  ctx.textAlign = 'left';

  // 立绘（左区，3.5x 放大）
  const cx = 128, cy = 236, PS = 0.4375; // 8× 精细网格源（192×416），PS 再减半保持立绘显示尺寸不变
  ctx.strokeStyle = 'rgba(201,162,39,0.5)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 12, 48, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(201,162,39,0.12)';
  ctx.fill();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';   // 8× 源 → 0.4375 倍下采样，平滑保留细节
  if (heroIdleCv) ctx.drawImage(heroIdleCv, cx - HERO_W * PS / 2, cy - HERO_H * PS + 12, HERO_W * PS, HERO_H * PS);
  ctx.imageSmoothingEnabled = false;

  // 角色按钮（立绘下方）
  roles.forEach((ro, i) => {
    const b = selectRoleRect(i);
    const on = ro.id === role.id;
    const hov = hover === 'role:' + ro.id;
    ctx.fillStyle = on ? 'rgba(120,84,30,0.95)' : hov ? 'rgba(74,56,24,0.95)' : 'rgba(42,32,16,0.92)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = on ? '#ffe9a0' : 'rgba(201,162,39,0.6)';
    ctx.lineWidth = on ? 1.5 : 1;
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    ctx.lineWidth = 1;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = on ? '#ffe9a0' : '#e8dcbc';
    ctx.fillText(ro.name, b.x + b.w / 2, b.y + 15);
    ctx.textAlign = 'left';
  });

  // 种族页签（右侧信息面板上方）
  for (const t of SELECT_RACE_TABS) {
    const on = t.id === race.id;
    const hov = hover === 'race:' + t.id;
    ctx.fillStyle = on ? 'rgba(120,84,30,0.95)' : hov ? 'rgba(74,56,24,0.95)' : 'rgba(42,32,16,0.92)';
    ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.strokeStyle = on ? '#ffe9a0' : 'rgba(201,162,39,0.6)';
    ctx.lineWidth = on ? 1.5 : 1;
    ctx.strokeRect(t.x + 0.5, t.y + 0.5, t.w - 1, t.h - 1);
    ctx.lineWidth = 1;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = on ? '#ffe9a0' : '#e8dcbc';
    ctx.fillText(t.label, t.x + t.w / 2, t.y + 15);
    ctx.textAlign = 'left';
  }

  // 右侧属性面板
  const px = 236, py = 92, pw = 268, ph = 176;
  ctx.fillStyle = 'rgba(16,12,8,0.88)';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = PAL.uiBorder;
  ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
  ctx.strokeStyle = 'rgba(201,162,39,0.35)';
  ctx.strokeRect(px + 2.5, py + 2.5, pw - 5, ph - 5);
  ctx.font = `12px ${FONT}`;
  const rows = [
    ['种  族', race.name + ' · ' + race.tagline],
    ['角  色', role.name + ' · ' + (role.sex === 'f' ? '女' : '男') + ' · ' + role.weapon],
    ['特  长', role.blurb],
    ['师  承', `未拜师（Lv.${JOIN_LV} 可拜师）`],
    ['气  血', String(race.base.maxHp)],
    ['法  力', String(race.base.maxMp)],
    ['攻  击', String(race.base.atk)],
    ['防  御', String(race.base.def) + '　敏 ' + String(race.base.spd)],
    ['初始潜能', `${POINTS_INITIAL} 点 · 每升一级再得 ${POINTS_PER_LEVEL} 点`],
  ];
  rows.forEach(([k, v], i) => {
    const yy = py + 25 + i * 17;
    ctx.fillStyle = PAL.uiTextDim;
    ctx.fillText(k, px + 16, yy);
    ctx.fillStyle = '#e8dcbc';
    ctx.fillText(v, px + 84, yy);
  });
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(px + 14, py + 34); ctx.lineTo(px + pw - 14, py + 34); ctx.stroke();

  // 名号输入框底座（HTML input 精确叠加其上）
  ctx.fillStyle = '#14110b';
  ctx.fillRect(NAME_BOX.x, NAME_BOX.y, NAME_BOX.w, NAME_BOX.h);
  ctx.strokeStyle = PAL.uiBorderHi;
  ctx.strokeRect(NAME_BOX.x + 0.5, NAME_BOX.y + 0.5, NAME_BOX.w - 1, NAME_BOX.h - 1);
  ctx.font = `10px ${FONT}`;
  ctx.fillStyle = PAL.uiTextDim;
  ctx.fillText('名 号', NAME_BOX.x - 34, NAME_BOX.y + 20);
  if (!nameText) {
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = 'rgba(154,138,96,0.7)';
    ctx.fillText('侠士名号', NAME_BOX.x + 10, NAME_BOX.y + 20);
  }

  ctx.font = `10px ${FONT}`;
  ctx.fillStyle = PAL.uiTextDim;
  ctx.fillText('创建后自动存档 · 下次可继续冒险', 12, VIEW_H - 12);
}
