// 端游式 HUD：左上状态面板 / 右上罗盘小地图 / 底部铜木操作栏 / 左下聊天框 / 坐标
// 操作栏按钮命中区域导出给 main.js 做 hit test。

import { VIEW_W, VIEW_H, TILE, PAL } from '../core/constants.js';
import { worldMinimapColors } from '../core/world.js';

// —— 底部操作栏布局（供渲染与命中检测共用）——
export const ACTION_BAR = {
  x: VIEW_W / 2 - 158, y: VIEW_H - 40, w: 316, h: 36,
  btns: [],
};
{
  const ids = ['person', 'skill', 'pet', 'bag', 'quest', 'system'];
  const labels = ['人物', '技能', '守护', '包裹', '任务', '系统'];
  ids.forEach((id, i) => {
    ACTION_BAR.btns.push({ id, label: labels[i], x: ACTION_BAR.x + 10 + i * 51, y: ACTION_BAR.y + 5, w: 40, h: 26 });
  });
}

// —— 像素图标（10×10 rects）——
export function paintIcon(kind) {
  const o = [];
  const c = '#d8c48a', d = '#8a7442';
  switch (kind) {
    case 'person': // 人形
      o.push({ x: 3, y: 0, w: 4, h: 4, c }, { x: 2, y: 4, w: 6, h: 5, c }, { x: 3, y: 9, w: 1, h: 1, c }, { x: 6, y: 9, w: 1, h: 1, c });
      break;
    case 'skill': // 闪电
      o.push({ x: 5, y: 0, w: 3, h: 3, c }, { x: 3, y: 3, w: 3, h: 3, c }, { x: 4, y: 6, w: 3, h: 3, c }, { x: 2, y: 9, w: 2, h: 1, d });
      break;
    case 'pet': // 爪印
      o.push({ x: 3, y: 4, w: 4, h: 4, c }, { x: 1, y: 1, w: 2, h: 2, c }, { x: 4, y: 0, w: 2, h: 2, c }, { x: 7, y: 1, w: 2, h: 2, c });
      break;
    case 'bag': // 袋
      o.push({ x: 2, y: 3, w: 6, h: 6, c }, { x: 3, y: 1, w: 4, h: 2, d }, { x: 4, y: 5, w: 2, h: 2, d });
      break;
    case 'quest': // 卷轴
      o.push({ x: 1, y: 1, w: 8, h: 8, c }, { x: 2, y: 3, w: 6, h: 1, d }, { x: 2, y: 5, w: 6, h: 1, d }, { x: 2, y: 7, w: 4, h: 1, d });
      break;
    case 'system': // 齿轮
      o.push({ x: 3, y: 2, w: 4, h: 6, c }, { x: 2, y: 3, w: 6, h: 4, c }, { x: 4, y: 4, w: 2, h: 2, d }, { x: 4, y: 0, w: 2, h: 2, c }, { x: 4, y: 8, w: 2, h: 2, c }, { x: 0, y: 4, w: 2, h: 2, c }, { x: 8, y: 4, w: 2, h: 2, c });
      break;
  }
  return o;
}

// —— 面板底 ——
function panel(ctx, x, y, w, h, alpha = 0.86) {
  const a = Math.max(0, Math.min(1, alpha));
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, `rgba(36,28,18,${Math.min(1, a + 0.06)})`);
  g.addColorStop(1, `rgba(13,10,6,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(201,162,39,0.7)';
  ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
  ctx.fillStyle = '#e8c96a';
  for (const [sx, sy] of [[3, 3], [w - 6, 3], [3, h - 6], [w - 6, h - 6]]) {
    ctx.fillRect(x + sx, y + sy, 3, 3);
  }
}

function bar(ctx, x, y, w, h, color, bg, ratio, label) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  const fw = Math.round((w - 2) * Math.max(0, Math.min(1, ratio)));
  ctx.fillRect(x + 1, y + 1, fw, h - 2);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x + 1, y + 1, fw, 1);
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(201,162,39,0.4)';
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  if (label) {
    ctx.font = '8px "KaiTi", "SimSun", serif';
    ctx.fillStyle = '#f0e6c8';
    ctx.fillText(label, x + 3, y + h - 1);
  }
}

/** G: {world, hero, pet, sprites, chat, hoverBtn, heroName, time} */
export function drawHUD(ctx, G) {
  const { world, hero, pet, sprites: S, chat, hoverBtn, heroName } = G;

  /* 左上：头像 + 气血法力 */
  panel(ctx, 4, 4, 154, 62);
  // 头像（取精灵头部+肩部）
  const headCv = S.hero['down0'];
  ctx.fillStyle = '#000';
  ctx.fillRect(9, 10, 40, 46);
  ctx.drawImage(headCv, 0, 0, 22, 24, 10, 11, 38, 42);
  ctx.strokeStyle = PAL.uiBorderHi;
  ctx.strokeRect(9.5, 10.5, 39, 45);
  // 名字 / 等级
  ctx.font = '11px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#f4df9a';
  ctx.fillText(heroName || '剑侠客', 54, 22);
  ctx.font = '8px "KaiTi", "SimSun", serif';
  ctx.fillStyle = PAL.uiTextDim;
  ctx.fillText('人族 · 大唐官府', 54, 32);
  // 条
  bar(ctx, 54, 36, 96, 7, PAL.hpRed, PAL.hpRedBg, 1, '气血 100/100');
  bar(ctx, 54, 45, 96, 7, PAL.mpBlue, PAL.mpBlueBg, 1, '法力 100/100');
  bar(ctx, 54, 54, 96, 5, PAL.xpGold, PAL.xpBg, 0.12, '');

  /* 右上：罗盘小地图 */
  const mx = VIEW_W - 140, my = 4;
  panel(ctx, mx, my, 136, 104);
  ctx.font = '10px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#f4df9a';
  ctx.fillText((world.name || '').split('').join(' '), mx + 52, my + 14);
  ctx.strokeStyle = PAL.uiBorder;
  ctx.beginPath(); ctx.moveTo(mx + 6, my + 18); ctx.lineTo(mx + 130, my + 18); ctx.stroke();
  // 地图（76×60 → 1:1 像素，居中偏移）
  const mmx = mx + 30, mmy = my + 22;
  ctx.drawImage(G.minimapCv, mmx, mmy);
  ctx.strokeStyle = PAL.uiBorder;
  ctx.strokeRect(mmx + 0.5, mmy + 0.5, world.w, world.h);
  const px = n => Math.round(n / TILE);
  // NPC 黄点
  for (const n of world.npcs) {
    ctx.fillStyle = PAL.mapNpc;
    ctx.fillRect(mmx + px(n.x) - 1, mmy + px(n.y) - 1, 2, 2);
  }
  // 守护绿点
  ctx.fillStyle = PAL.mapPet;
  ctx.fillRect(mmx + px(pet.x) - 1, mmy + px(pet.y) - 1, 2, 2);
  // 主角白点（呼吸闪烁）
  if (Math.floor(G.time * 2) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mmx + px(hero.x) - 2, mmy + px(hero.y) - 2, 3, 3);
  }

  /* 顶中：场景名 */
  ctx.font = '13px "KaiTi", "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  const sceneName = '— ' + (world.name || '').split('').join(' ') + ' —';
  ctx.fillText(sceneName, VIEW_W / 2 + 1, 17);
  ctx.fillStyle = '#e8dcbc';
  ctx.fillText(sceneName, VIEW_W / 2, 16);
  ctx.textAlign = 'left';

  /* 底部操作栏 */
  const AB = ACTION_BAR;
  panel(ctx, AB.x, AB.y, AB.w, AB.h, 0.92);
  ctx.font = '9px "KaiTi", "SimSun", serif';
  for (const b of AB.btns) {
    const hov = hoverBtn === b.id;
    ctx.fillStyle = hov ? '#4a3a1e' : '#2c2115';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = 'rgba(255,230,160,0.16)';
    ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(b.x + 1, b.y + b.h - 2, b.w - 2, 1);
    ctx.strokeStyle = hov ? '#ffe9a0' : 'rgba(201,162,39,0.5)';
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    // 图标
    for (const r of paintIcon(b.id)) {
      ctx.fillStyle = r.c;
      ctx.fillRect(b.x + 15 + r.x - 5, b.y + 3 + r.y, r.w, r.h);
    }
    ctx.fillStyle = hov ? '#ffe9a0' : PAL.uiText;
    ctx.fillText(b.label, b.x + 13, b.y + 22);
  }

  /* 左下：聊天/系统消息（不压底部操作栏；无消息不画板） */
  if (chat.length) {
  const cx = 4, cy = VIEW_H - 106, cw = 216, ch = 62;
  ctx.fillStyle = 'rgba(10,8,6,0.5)';
  ctx.fillRect(cx, cy, cw, ch);
  ctx.strokeStyle = 'rgba(110,86,40,0.6)';
  ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);
  ctx.font = '9px "KaiTi", "SimSun", serif';
  chat.slice(-4).forEach((m, i) => {
    ctx.globalAlpha = 0.55 + 0.15 * i;
    ctx.fillStyle = m.color || '#d8ccb0';
    ctx.fillText(m.text, cx + 6, cy + 14 + i * 14);
  });
  ctx.globalAlpha = 1;
  }

  /* 右下坐标 */
  ctx.font = '9px "KaiTi", "SimSun", serif';
  ctx.fillStyle = 'rgba(216,204,176,0.75)';
  const tx = Math.floor(hero.x / TILE), ty = Math.floor(hero.y / TILE);
  ctx.fillText(`(${tx}, ${ty})`, VIEW_W - 56, VIEW_H - 6);
}

/** 预渲染小地图 canvas（启动时一次） */
export function buildMinimap(world) {
  const cv = document.createElement('canvas');
  cv.width = world.w; cv.height = world.h;
  const ctx = cv.getContext('2d');
  const colors = worldMinimapColors(world);
  for (let i = 0; i < colors.length; i++) {
    ctx.fillStyle = colors[i];
    ctx.fillRect(i % world.w, Math.floor(i / world.w), 1, 1);
  }
  return cv;
}

/* ================= v0.2.0 追加：NPC 对话框 / 人物面板 / 背包面板 ================= */

// 对话框布局（供渲染与命中检测共用）
export const DIALOG_BOX = { x: 40, y: VIEW_H - 118, w: VIEW_W - 80, h: 76 };

export function drawDialog(ctx, npcName, line, idx, total, shopTip = false) {
  const { x, y, w, h } = DIALOG_BOX;
  panel(ctx, x, y, w, h, 0.9);
  // 名字
  ctx.font = '11px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#f4df9a';
  ctx.fillText(npcName, x + 10, y + 16);
  // 台词（简单换行：每 30 字）
  ctx.font = '10px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#e8dcc0';
  const text = line || '';
  for (let i = 0; i * 30 < text.length; i++) {
    ctx.fillText(text.slice(i * 30, i * 30 + 30), x + 12, y + 34 + i * 14);
  }
  // 进度与提示
  ctx.fillStyle = '#8a7442';
  ctx.fillText(`${idx + 1}/${total}`, x + w - 46, y + 16);
  if (shopTip) {
    ctx.fillStyle = '#f4df9a';
    ctx.fillText('点击打开商店 ▶', x + w - 96, y + h - 8);
  } else if ((idx + 1) < total) {
    ctx.fillText('点击继续 ▼', x + w - 76, y + h - 8);
  } else {
    ctx.fillText('点击关闭 ✕', x + w - 76, y + h - 8);
  }
}

// —— 人物面板 ——
export const PERSON_PANEL = { x: VIEW_W / 2 - 110, y: 40, w: 220, h: 190 };

export function drawPersonPanel(ctx, hero) {
  const { x, y, w, h } = PERSON_PANEL;
  panel(ctx, x, y, w, h, 0.92);
  ctx.font = '12px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('人物 · ' + hero.name, x + 12, y + 20);
  ctx.font = '10px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#d8ccb0';
  const rows = [
    ['门派', '大唐官府'],
    ['等级', 'Lv.' + hero.lv],
    ['气血', `${hero.hp} / ${hero.maxHp}`],
    ['法力', `${hero.mp} / ${hero.maxMp}`],
    ['攻击', String(hero.atk)],
    ['防御', String(hero.def)],
    ['敏捷', String(hero.spd)],
    ['经验', `${hero.xp} / ${xpNeededStr(hero.lv)}`],
    ['银两', String(hero.gold) + ' 文'],
  ];
  rows.forEach(([k, v], i) => {
    ctx.fillStyle = '#8a7442';
    ctx.fillText(k, x + 18, y + 40 + i * 16);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText(v, x + 90, y + 40 + i * 16);
  });
  ctx.fillStyle = '#8a7442';
  ctx.fillText('点击空白处关闭', x + w / 2 - 42, y + h - 8);
}
function xpNeededStr(lv) { return String(lv * 80); }

// —— 背包面板 ——
export const BAG_PANEL = { x: VIEW_W / 2 - 110, y: 40, w: 220, h: 160 };
// 物品行命中区（供 main 使用）：第 i 行
export function bagItemRect(i) {
  return { x: BAG_PANEL.x + 8, y: BAG_PANEL.y + 32 + i * 26, w: BAG_PANEL.w - 16, h: 22 };
}

export function drawBagPanel(ctx, hero) {
  const { x, y, w, h } = BAG_PANEL;
  panel(ctx, x, y, w, h, 0.92);
  ctx.font = '12px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('包裹 · 银两 ' + hero.gold + ' 文', x + 12, y + 20);
  ctx.font = '10px "KaiTi", "SimSun", serif';
  const items = Object.entries(hero.items || {}).filter(([, n]) => n > 0);
  if (!items.length) {
    ctx.fillStyle = '#8a7442';
    ctx.fillText('空空如也……', x + 18, y + 46);
  }
  items.forEach(([name, count], i) => {
    const iy = y + 36 + i * 26;
    // 行底（可点击）
    ctx.fillStyle = 'rgba(201,162,39,0.12)';
    ctx.fillRect(x + 8, iy - 4, w - 16, 22);
    ctx.strokeStyle = 'rgba(201,162,39,0.4)';
    ctx.strokeRect(x + 8.5, iy - 3.5, w - 17, 21);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText(name + ' ×' + count, x + 16, iy + 9);
    ctx.fillStyle = '#8a7442';
    ctx.fillText('点击使用', x + w - 62, iy + 9);
  });
}

/* ================= v0.3.0 追加：商店面板 / 守护栏面板 ================= */

// —— 商店面板 ——
export const SHOP_PANEL = { x: VIEW_W / 2 - 120, y: 36, w: 240, h: 200 };
export function shopRowRect(i) {
  return { x: SHOP_PANEL.x + 8, y: SHOP_PANEL.y + 34 + i * 26, w: SHOP_PANEL.w - 16, h: 22 };
}
export function drawShopPanel(ctx, G) {
  const shop = G.shopData;
  const hero = G.hero;
  const { x, y, w, h } = SHOP_PANEL;
  panel(ctx, x, y, w, h, 0.92);
  ctx.font = '12px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#f4df9a';
  ctx.fillText(shop.name + ' · 银两 ' + hero.gold + ' 文', x + 12, y + 20);
  ctx.font = '10px "KaiTi", "SimSun", serif';
  (G.shopRows || []).forEach((info, i) => {
    const r = shopRowRect(i);
    ctx.fillStyle = 'rgba(201,162,39,0.12)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = 'rgba(201,162,39,0.4)';
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText(info.name, r.x + 8, r.y + 15);
    ctx.fillStyle = '#9a8a60';
    ctx.fillText(info.detail.slice(0, 13), r.x + 78, r.y + 15);
    ctx.fillStyle = '#f4df9a';
    ctx.fillText(info.price + ' 文', r.x + r.w - 44, r.y + 15);
  });
  ctx.fillStyle = '#8a7442';
  ctx.fillText('点击货物购买 · 点击空白关闭', x + w / 2 - 66, y + h - 8);
}
// —— 守护栏面板 ——
export const GUARD_PANEL = { x: VIEW_W / 2 - 120, y: 36, w: 240, h: 200 };
export function guardRowRect(i) {
  return { x: GUARD_PANEL.x + 8, y: GUARD_PANEL.y + 34 + i * 30, w: GUARD_PANEL.w - 16, h: 26 };
}
export function drawGuardiansPanel(ctx, roster, activePet) {
  const { x, y, w, h } = GUARD_PANEL;
  panel(ctx, x, y, w, h, 0.92);
  ctx.font = '12px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('守护栏 · ' + roster.length + ' 只', x + 12, y + 20);
  ctx.font = '10px "KaiTi", "SimSun", serif';
  roster.forEach((g, i) => {
    const r = guardRowRect(i);
    const active = g === activePet;
    ctx.fillStyle = active ? 'rgba(201,162,39,0.28)' : 'rgba(201,162,39,0.12)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = active ? 'rgba(244,223,154,0.8)' : 'rgba(201,162,39,0.4)';
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText(`${g.name} Lv.${g.lv}`, r.x + 8, r.y + 16);
    ctx.fillStyle = '#9a8a60';
    ctx.fillText(`气血 ${g.hp}/${g.maxHp} · 攻 ${g.atk}`, r.x + 8, r.y + 25 - 3);
    ctx.fillStyle = active ? '#f4df9a' : '#8a7442';
    ctx.fillText(active ? '出战中' : '点击出战', r.x + r.w - 58, r.y + 16);
  });
  ctx.fillStyle = '#8a7442';
  ctx.fillText('战斗中捕捉妖物可扩充守护栏', x + w / 2 - 60, y + h - 8);
}

