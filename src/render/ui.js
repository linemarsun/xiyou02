// 端游式 HUD：左上状态面板 / 右上罗盘小地图 / 底部铜木操作栏 / 左下聊天框 / 坐标
// 操作栏按钮命中区域导出给 main.js 做 hit test。
// v0.7.0：适配 112×88 新城池小地图；整体上调字号、行高与面板尺寸，配合高分渲染提升可读性。

import { VIEW_W, VIEW_H, TILE, PAL } from '../core/constants.js';
import { worldMinimapColors, buildWorld, MAPS, TRAVEL_ROUTES, npcsOfMap } from '../core/world.js';
import { dayTint } from '../core/daycycle.js';
import {
  WORLD_MAP_BOX, ATLAS_NODES, ATLAS_LINKS, GATE_GUIDE, atlasCard, atlasSubFont, mapBtnRect,
  ATLAS_MARK_BTN, ATLAS_LEGEND_CAP, ATLAS_PIN_COLORS, keyNpcsOf, atlasLegendRect, atlasLegendRowRect,
  atlasNpcPins, atlasNpcHit, npcTagKind,
} from '../core/atlas.js';
import {
  RACES, SECTS, BASE_SPELLS, JOIN_LV, ATTR_ORDER, ATTRS, attrGain, rolesFor, sectsFor, raceOf, sectOf, roleOf, canJoin,
} from '../core/sect.js';

const FONT = '"KaiTi", "STKaiti", "FangSong", "SimSun", serif';

// —— 底部操作栏布局（供渲染与命中检测共用；v0.9 整体收小，给场景让位；v0.29.0 加「说明」共七钮）——
export const ACTION_BAR = {
  x: VIEW_W / 2 - 129, y: VIEW_H - 33, w: 258, h: 31,
  btns: [],
};
{
  const ids = ['person', 'skill', 'pet', 'bag', 'quest', 'system', 'help'];
  const labels = ['人物', '技能', '守护', '包裹', '任务', '系统', '说明'];
  ids.forEach((id, i) => {
    ACTION_BAR.btns.push({ id, label: labels[i], x: ACTION_BAR.x + 8 + i * 35, y: ACTION_BAR.y + 5, w: 32, h: 23 });
  });
}

// —— 像素图标（8×8 rects）——
export function paintIcon(kind) {
  const o = [];
  const c = '#d8c48a', d = '#8a7442';
  switch (kind) {
    case 'person': // 人形
      o.push({ x: 2, y: 0, w: 4, h: 4, c }, { x: 1, y: 4, w: 6, h: 3, c }, { x: 2, y: 7, w: 1, h: 1, c }, { x: 5, y: 7, w: 1, h: 1, c });
      break;
    case 'skill': // 闪电
      o.push({ x: 4, y: 0, w: 3, h: 2, c }, { x: 3, y: 2, w: 3, h: 2, c }, { x: 2, y: 4, w: 3, h: 2, c }, { x: 3, y: 6, w: 2, h: 2, d });
      break;
    case 'pet': // 爪印
      o.push({ x: 2, y: 3, w: 4, h: 4, c }, { x: 1, y: 1, w: 2, h: 2, c }, { x: 3, y: 0, w: 2, h: 2, c }, { x: 5, y: 1, w: 2, h: 2, c });
      break;
    case 'bag': // 袋
      o.push({ x: 1, y: 2, w: 6, h: 5, c }, { x: 2, y: 1, w: 4, h: 1, d }, { x: 3, y: 4, w: 2, h: 2, d });
      break;
    case 'quest': // 卷轴
      o.push({ x: 1, y: 1, w: 6, h: 6, c }, { x: 2, y: 2, w: 4, h: 1, d }, { x: 2, y: 4, w: 4, h: 1, d }, { x: 2, y: 6, w: 3, h: 1, d });
      break;
    case 'system': // 齿轮
      o.push({ x: 2, y: 2, w: 4, h: 4, c }, { x: 3, y: 0, w: 2, h: 2, c }, { x: 3, y: 6, w: 2, h: 2, c }, { x: 0, y: 3, w: 2, h: 2, c }, { x: 6, y: 3, w: 2, h: 2, c }, { x: 3, y: 3, w: 2, h: 2, d });
      break;
    case 'help': // 问号
      o.push({ x: 2, y: 0, w: 4, h: 1, c }, { x: 1, y: 1, w: 2, h: 1, c }, { x: 5, y: 1, w: 2, h: 2, c }, { x: 4, y: 3, w: 2, h: 2, c }, { x: 4, y: 6, w: 2, h: 2, d });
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

// 带暗描边的文字（在亮色场景上保持清晰）
function shadowText(ctx, text, x, y, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function bar(ctx, x, y, w, h, color, bg, ratio, label, fs = 7) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  const fw = Math.round((w - 2) * Math.max(0, Math.min(1, ratio)));
  ctx.fillRect(x + 1, y + 1, fw, h - 2);
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  ctx.fillRect(x + 1, y + 1, fw, 1);
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(201,162,39,0.45)';
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  if (label) {
    ctx.font = `${fs}px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillText(label, x + 4, y + h - 1.5);
    ctx.fillStyle = '#f6edd4';
    ctx.fillText(label, x + 3, y + h - 2.5);
  }
}

// 中英文逐字换行（按测量宽度）
export function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let cur = '';
  for (const ch of String(text || '')) {
    if (ch === '\n') { lines.push(cur); cur = ''; continue; }
    const test = cur + ch;
    if (cur && ctx.measureText(test).width > maxWidth) { lines.push(cur); cur = ch; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

/** G: {world, hero, pet, sprites, chat, hoverBtn, heroName, time} */
export function drawHUD(ctx, G) {
  const { world, hero, pet, sprites: S, chat, hoverBtn, heroName } = G;

  /* 左上：头像 + 气血法力（紧凑版 142×54） */
  panel(ctx, 4, 4, 142, 54);
  // 头像（取精灵头部特写；8× 精细网格源 192×416，头部在 y≈16..224，平滑缩放保留细节）
  const headCv = S.hero['down0'];
  ctx.fillStyle = '#0d0a07';
  ctx.fillRect(8, 8, 32, 34);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(headCv, 0, 16, 192, 208, 9, 9, 30, 32.5);
  ctx.imageSmoothingEnabled = false;
  ctx.strokeStyle = PAL.uiBorderHi;
  ctx.lineWidth = 1;
  ctx.strokeRect(8.5, 8.5, 31, 33);
  // 名字 / 等级
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `bold 11px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText(heroName || '剑侠客', 45, 21);
  ctx.font = `8px ${FONT}`;
  ctx.fillStyle = '#b8a882';
  // 种族 · 门派（v0.26.0 三界归宗；未拜师显示无门派）
  ctx.fillText(`${raceOf(hero).name} · ${sectOf(hero) ? sectOf(hero).name : '无门派'}`, 45, 31);
  // 条（读取真实气血 / 法力 / 经验；此前文案与比例写死为 100/100）
  const need = hero.lv * 80;
  bar(ctx, 45, 35, 95, 8, PAL.hpRed, PAL.hpRedBg, hero.hp / (hero.maxHp || 1), `气血 ${hero.hp}/${hero.maxHp}`, 7);
  bar(ctx, 45, 44, 95, 8, PAL.mpBlue, PAL.mpBlueBg, hero.mp / (hero.maxMp || 1), `法力 ${hero.mp}/${hero.maxMp}`, 7);
  bar(ctx, 45, 53, 95, 3, PAL.xpGold, PAL.xpBg, Math.min(1, hero.xp / need), '', 7);

  /* 右上：小地图（0.75× 缩放，面板仅 98×88，不再占掉右上角一大块） */
  const mw = world.w, mh = world.h;
  const MS = 0.75;
  const mW = Math.round(mw * MS), mH = Math.round(mh * MS);
  const panelW = mW + 14, panelH = mH + 22;
  const mx = VIEW_W - panelW - 4, my = 4;
  panel(ctx, mx, my, panelW, panelH);
  ctx.font = `9px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4df9a';
  ctx.fillText((world.name || '').split('').join(' '), mx + panelW / 2, my + 12);
  ctx.strokeStyle = PAL.uiBorder;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(mx + 6, my + 15.5); ctx.lineTo(mx + panelW - 6, my + 15.5); ctx.stroke();
  ctx.textAlign = 'left';
  const mmx = mx + Math.floor((panelW - mW) / 2), mmy = my + 18;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(G.minimapCv, 0, 0, mw, mh, mmx, mmy, mW, mH);
  ctx.strokeStyle = 'rgba(201,162,39,0.55)';
  ctx.strokeRect(mmx - 0.5, mmy - 0.5, mW + 1, mH + 1);
  const mapX = n => mmx + Math.round(n / TILE * MS);
  const mapY = n => mmy + Math.round(n / TILE * MS);
  // NPC 黄点
  for (const n of world.npcs) {
    ctx.fillStyle = PAL.mapNpc;
    ctx.fillRect(mapX(n.x) - 0.5, mapY(n.y) - 0.5, 1.5, 1.5);
  }
  // 传送口（城门洞 / 栈桥）：青色小标记，便于找到换地图入口
  for (const ex of world.exits || []) {
    const ecx = ((ex.x0 + ex.x1 + 1) / 2) * TILE, ecy = ((ex.y0 + ex.y1 + 1) / 2) * TILE;
    ctx.fillStyle = '#5fd0ea';
    ctx.fillRect(mapX(ecx) - 1, mapY(ecy) - 1, 2, 2);
  }
  // 守护绿点
  ctx.fillStyle = PAL.mapPet;
  ctx.fillRect(mapX(pet.x) - 0.5, mapY(pet.y) - 0.5, 1.5, 1.5);
  // 主角白点（呼吸闪烁）
  if (Math.floor(G.time * 2) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mapX(hero.x) - 1, mapY(hero.y) - 1, 2, 2);
    ctx.strokeStyle = 'rgba(201,162,39,0.9)';
    ctx.strokeRect(mapX(hero.x) - 1.5, mapY(hero.y) - 1.5, 3, 3);
  }

  // 天下舆图按钮（小地图正下方；直接点小地图也可打开）
  {
    const br = mapBtnRect(world);
    const hov = hoverBtn === 'worldmap';
    ctx.fillStyle = hov ? '#4a3a1e' : 'rgba(30,22,13,0.92)';
    ctx.fillRect(br.x, br.y, br.w, br.h);
    ctx.fillStyle = 'rgba(255,230,160,0.16)';
    ctx.fillRect(br.x + 1, br.y + 1, br.w - 2, 1);
    ctx.strokeStyle = hov ? '#ffe9a0' : 'rgba(201,162,39,0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(br.x + 0.5, br.y + 0.5, br.w - 1, br.h - 1);
    // 小卷轴图标
    ctx.fillStyle = hov ? '#ffe9a0' : '#d8c48a';
    ctx.fillRect(br.x + 6, br.y + 4, 9, 9);
    ctx.fillStyle = 'rgba(30,22,13,0.9)';
    ctx.fillRect(br.x + 8, br.y + 6, 5, 1);
    ctx.fillRect(br.x + 8, br.y + 8, 5, 1);
    ctx.fillRect(br.x + 8, br.y + 10, 5, 1);
    ctx.font = `9px ${FONT}`;
    ctx.fillStyle = hov ? '#ffe9a0' : PAL.uiText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('天下舆图 · M', br.x + 12 + (br.w - 12) / 2, br.y + 12);
    ctx.textAlign = 'left';
  }

  /* 顶中：场景名 */
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  const sceneName = '— ' + (world.name || '').split('').join(' ') + ' —';
  ctx.fillText(sceneName, VIEW_W / 2 + 1, 17);
  ctx.fillStyle = '#f2e6c8';
  ctx.fillText(sceneName, VIEW_W / 2, 16);
  // 时辰徽记（昼夜循环：卯/午/酉/子）
  {
    const tint = dayTint(G.time || 0);
    ctx.font = '9px \"KaiTi\", \"SimSun\", serif';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(VIEW_W / 2 - 26, 21, 52, 12);
    ctx.strokeStyle = 'rgba(201,162,39,0.5)';
    ctx.strokeRect(VIEW_W / 2 - 25.5, 21.5, 51, 11);
    ctx.fillStyle = tint.id === 'night' ? '#9ab4e8' : tint.id === 'dusk' ? '#f0b070' : '#f4df9a';
    ctx.fillText(tint.name, VIEW_W / 2, 30);
  }
  ctx.textAlign = 'left';

  /* 底部操作栏（小图标 + 小字） */
  const AB = ACTION_BAR;
  panel(ctx, AB.x, AB.y, AB.w, AB.h, 0.92);
  ctx.font = `9px ${FONT}`;
  for (const b of AB.btns) {
    const hov = hoverBtn === b.id;
    ctx.fillStyle = hov ? '#4a3a1e' : '#2c2115';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = 'rgba(255,230,160,0.16)';
    ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(b.x + 1, b.y + b.h - 2, b.w - 2, 1);
    ctx.strokeStyle = hov ? '#ffe9a0' : 'rgba(201,162,39,0.55)';
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    // 图标（8×8 居中）
    for (const r of paintIcon(b.id)) {
      ctx.fillStyle = hov ? '#ffe9a0' : r.c;
      ctx.fillRect(b.x + Math.floor((b.w - 8) / 2) + r.x, b.y + 2 + r.y, r.w, r.h);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = hov ? '#ffe9a0' : PAL.uiText;
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 20);
    ctx.textAlign = 'left';
  }

  /* 左下：聊天/系统消息（紧凑 8px 自动换行，取最近 4 行；无消息不画板） */
  if (chat.length) {
    const cx = 6, cw = 208;
    ctx.font = `8px ${FONT}`;
    const lines = [];
    for (const m of chat.slice(-8)) {
      for (const ln of wrapText(ctx, m.text, cw - 12)) lines.push({ text: ln, color: m.color || '#d8ccb0' });
    }
    const show = lines.slice(-4);
    const ch = show.length * 10 + 6;
    const cy = AB.y - ch - 3;
    ctx.fillStyle = 'rgba(10,8,6,0.58)';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = 'rgba(110,86,40,0.65)';
    ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);
    show.forEach((m, i) => {
      ctx.globalAlpha = 0.62 + 0.12 * i;
      ctx.fillStyle = 'rgba(0,0,0,0.9)';
      ctx.fillText(m.text, cx + 7, cy + 12 + i * 10 + 1);
      ctx.fillStyle = m.color;
      ctx.fillText(m.text, cx + 6, cy + 12 + i * 10);
    });
    ctx.globalAlpha = 1;
  }

  /* 右下坐标 */
  ctx.font = `9px ${FONT}`;
  ctx.textAlign = 'right';
  const htx = Math.floor(hero.x / TILE), hty = Math.floor(hero.y / TILE);
  shadowText(ctx, `${world.name || ''} (${htx}, ${hty})`, VIEW_W - 6, VIEW_H - 6, 'rgba(232,220,190,0.9)');
  ctx.textAlign = 'left';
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
export const DIALOG_BOX = { x: 32, y: VIEW_H - 44 - 92, w: VIEW_W - 64, h: 88 };

export function drawDialog(ctx, npcName, line, idx, total, shopTip = false) {
  const { x, y, w, h } = DIALOG_BOX;
  panel(ctx, x, y, w, h, 0.94);
  // 名字
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText(npcName, x + 12, y + 19);
  // 台词（按宽度自动换行，11px，行高 16）
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = '#ece2c8';
  const lines = wrapText(ctx, line || '', w - 28).slice(0, 3);
  lines.forEach((ln, i) => {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillText(ln, x + 13, y + 39 + i * 16 + 1);
    ctx.fillStyle = '#ece2c8';
    ctx.fillText(ln, x + 12, y + 39 + i * 16);
  });
  // 进度与提示
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a8956a';
  ctx.fillText(`${idx + 1}/${total}`, x + w - 12, y + 19);
  if (shopTip) {
    ctx.fillStyle = '#f4df9a';
    ctx.fillText('点击打开商店 ▶', x + w - 12, y + h - 9);
  } else if ((idx + 1) < total) {
    ctx.fillStyle = '#c9b382';
    ctx.fillText('点击继续 ▼', x + w - 12, y + h - 9);
  } else {
    ctx.fillStyle = '#c9b382';
    ctx.fillText('点击关闭 ✕', x + w - 12, y + h - 9);
  }
  ctx.textAlign = 'left';
}

// —— 人物面板（v0.26.0：加高以容纳潜能 / 属性分配） ——
export const PERSON_PANEL = { x: VIEW_W / 2 - 124, y: 22, w: 248, h: 300 };
// 属性「+」按钮命中区（两列两行：根骨 / 灵性 · 力量 / 敏捷）
export function attrPlusRect(key) {
  const col = (key === 'gut' || key === 'str') ? 0 : 1;
  const row = (key === 'gut' || key === 'spirit') ? 0 : 1;
  return { x: PERSON_PANEL.x + 18 + col * 110 + 88, y: PERSON_PANEL.y + 232 + row * 20, w: 18, h: 15 };
}
// 「装备怎么获取」按钮（装备栏下方；点击打开玩法说明的装备页签，v0.29.0）
export function gearHelpRect() {
  return { x: PERSON_PANEL.x + 150, y: PERSON_PANEL.y + 152, w: 84, h: 16 };
}
const ATTR_COL = { gut: 0, spirit: 1, str: 0, agi: 1 };

export function drawPersonPanel(ctx, hero) {
  const { x, y, w, h } = PERSON_PANEL;
  panel(ctx, x, y, w, h, 0.94);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('人物 · ' + hero.name, x + 14, y + 23);
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(x + 14, y + 30); ctx.lineTo(x + w - 14, y + 30); ctx.stroke();
  ctx.font = `11px ${FONT}`;
  const points = hero.points || 0;
  const rows = [
    ['门派', `${raceOf(hero).name} · ${sectOf(hero) ? sectOf(hero).name : '无门派'}`],
    ['等级', 'Lv.' + hero.lv + ' · ' + roleOf(hero).name],
    ['潜能', points > 0 ? `${points} 点可分配` : '0 点'],
    ['气血', `${hero.hp} / ${hero.maxHp}`],
    ['法力', `${hero.mp} / ${hero.maxMp}`],
    ['攻击', String(hero.atk)],
    ['防御', String(hero.def)],
    ['敏捷', String(hero.spd)],
    ['经验', `${hero.xp} / ${xpNeededStr(hero.lv)}`],
    ['银两', String(hero.gold) + ' 文'],
  ];
  rows.forEach(([k, v], i) => {
    const yy = y + 48 + i * 17;
    ctx.fillStyle = '#a8956a';
    ctx.fillText(k, x + 18, yy);
    ctx.fillStyle = (k === '潜能' && points > 0) ? '#ffd070' : '#ece2c8';
    ctx.fillText(v, x + 66, yy);
  });
  // —— 装备栏（右列五槽位）——
  const gear = hero.gear || {};
  ctx.font = `10px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('— 装 备 —', x + w - 72, y + 48);
  const slots = [['weapon', '武器'], ['helmet', '头盔'], ['armor', '铠甲'], ['boots', '靴子'], ['trinket', '佩饰']];
  slots.forEach(([slot, label], i) => {
    const yy = y + 66 + i * 18;
    ctx.fillStyle = '#a8956a';
    ctx.fillText(label, x + 152, yy);
    const id = gear[slot];
    const lv = id ? (gear[slot + 'Lv'] || 0) : 0;
    const shown = id ? (id.length > 4 ? id.slice(0, 4) : id) + (lv ? '+' + lv : '') : '空';
    ctx.fillStyle = lv ? '#ffb44a' : (id ? '#e8dcbc' : '#6e665a');
    ctx.fillText(shown, x + 182, yy);
  });
  // 「装备怎么获取」直达玩法说明的装备页签（v0.29.0）
  {
    const r = gearHelpRect();
    ctx.fillStyle = 'rgba(120,84,30,0.6)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = 'rgba(201,162,39,0.7)';
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.font = `9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a0';
    ctx.fillText('装备怎么获取 ▶', r.x + r.w / 2, r.y + 12);
    ctx.textAlign = 'left';
  }
  // —— 属性分配（根骨 / 灵性 / 力量 / 敏捷；每点加成随种族）——
  ctx.font = `10px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('— 属 性 —', x + 18, y + 222);
  ctx.textAlign = 'right';
  ctx.fillStyle = points > 0 ? '#ffd070' : '#77705c';
  ctx.fillText(points > 0 ? `潜能 ${points} 点 · 点击 + 分配` : '升级得 4 点潜能', x + w - 14, y + 222);
  ctx.textAlign = 'left';
  ATTR_ORDER.forEach((key, i) => {
    const def = ATTRS[key], gain = attrGain(raceOf(hero).id, key) || {};
    const cx = x + 18 + ATTR_COL[key] * 110;
    const cy = y + 242 + (i >= 2 ? 20 : 0);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = '#ece2c8';
    ctx.fillText(def.name, cx, cy);
    ctx.fillStyle = '#f4df9a';
    ctx.fillText(String((hero.attrs && hero.attrs[key]) || 0), cx + 30, cy);
    ctx.font = `8.5px ${FONT}`;
    ctx.fillStyle = '#8a7a5c';
    const gainTxt = Object.entries(gain).map(([k, v]) => `${k === 'maxHp' ? '气血' : k === 'maxMp' ? '法力' : k === 'atk' ? '攻击' : '敏捷'}+${v}`).join(' ');
    ctx.fillText('/点 ' + gainTxt, cx + 44, cy);
    // 加号按钮
    const r = attrPlusRect(key);
    ctx.fillStyle = points > 0 ? 'rgba(120,60,26,0.85)' : 'rgba(30,26,18,0.6)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = points > 0 ? 'rgba(255,208,112,0.9)' : 'rgba(110,100,80,0.4)';
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = points > 0 ? '#ffe9a0' : '#6e665a';
    ctx.fillText('+', r.x + r.w / 2, r.y + 12);
    ctx.textAlign = 'left';
  });
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a8956a';
  ctx.fillText('点击空白处关闭', x + w / 2, y + h - 10);
  ctx.textAlign = 'left';
}
function xpNeededStr(lv) { return String(lv * 80); }

// —— 背包面板 ——
export const BAG_PANEL = { x: VIEW_W / 2 - 124, y: 30, w: 248, h: 192 };
// 物品行命中区（供 main 使用）：第 i 行
export function bagItemRect(i) {
  return { x: BAG_PANEL.x + 8, y: BAG_PANEL.y + 36 + i * 28, w: BAG_PANEL.w - 16, h: 24 };
}

export function drawBagPanel(ctx, hero) {
  const { x, y, w, h } = BAG_PANEL;
  panel(ctx, x, y, w, h, 0.94);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('包裹 · 银两 ' + hero.gold + ' 文', x + 14, y + 23);
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(x + 14, y + 30); ctx.lineTo(x + w - 14, y + 30); ctx.stroke();
  ctx.font = `11px ${FONT}`;
  const items = Object.entries(hero.items || {}).filter(([, n]) => n > 0);
  if (!items.length) {
    ctx.fillStyle = '#a8956a';
    ctx.fillText('空空如也……', x + 20, y + 54);
  }
  items.forEach(([name, count], i) => {
    const r = bagItemRect(i);
    ctx.fillStyle = 'rgba(201,162,39,0.12)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = 'rgba(201,162,39,0.42)';
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.fillStyle = '#ece2c8';
    ctx.fillText(name + ' ×' + count, r.x + 10, r.y + 17);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#c9b382';
    ctx.fillText('点击使用', r.x + r.w - 10, r.y + 17);
    ctx.textAlign = 'left';
  });
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a8956a';
  ctx.fillText('点击物品使用 · 点击空白关闭', x + w / 2, y + h - 9);
  ctx.textAlign = 'left';
}

/* ================= v0.3.0 追加：商店面板 / 守护栏面板 ================= */

// —— 商店面板 ——
export const SHOP_PANEL = { x: VIEW_W / 2 - 136, y: 24, w: 272, h: 236 };
export const SHOP_PAGE = { prev: { x: 0, y: 0, w: 22, h: 18 }, next: { x: 0, y: 0, w: 22, h: 18 } };
SHOP_PAGE.prev.x = SHOP_PANEL.x + SHOP_PANEL.w - 56; SHOP_PAGE.prev.y = SHOP_PANEL.y + 8;
SHOP_PAGE.next.x = SHOP_PANEL.x + SHOP_PANEL.w - 30; SHOP_PAGE.next.y = SHOP_PANEL.y + 8;
export const FORGE_SLOTS = ['weapon', 'helmet', 'armor', 'boots', 'trinket'];
export function forgeBtnRect(i) {
  return { x: SHOP_PANEL.x + 12 + i * 50, y: SHOP_PANEL.y + 212, w: 46, h: 20 };
}
export function shopPageCount(rows) { return Math.max(1, Math.ceil(rows.length / 6)); }
export function shopRowRect(i) {
  return { x: SHOP_PANEL.x + 8, y: SHOP_PANEL.y + 38 + i * 28, w: SHOP_PANEL.w - 16, h: 24 };
}
export function drawShopPanel(ctx, G) {
  const shop = G.shopData;
  const hero = G.hero;
  const { x, y, w, h } = SHOP_PANEL;
  panel(ctx, x, y, w, h, 0.94);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText(shop.name, x + 14, y + 23);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = '#e8dcbc';
  ctx.fillText('银两 ' + hero.gold + ' 文', x + 150, y + 23);
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(x + 14, y + 30); ctx.lineTo(x + w - 14, y + 30); ctx.stroke();
  // 商品行（每页 6 行）
  const rows = G.shopRows || [];
  const pages = shopPageCount(rows);
  const page = Math.min(G.shopPage || 0, pages - 1);
  rows.slice(page * 6, page * 6 + 6).forEach((info, i) => {
    const r = shopRowRect(i);
    ctx.fillStyle = 'rgba(201,162,39,0.12)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = 'rgba(201,162,39,0.4)';
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText(info.name, r.x + 8, r.y + 16);
    ctx.fillStyle = '#9a8a60';
    ctx.fillText(info.detail.slice(0, 13), r.x + 84, r.y + 16);
    ctx.fillStyle = '#f0c060';
    ctx.fillText(info.price + '文', r.x + r.w - 40, r.y + 16);
  });
  // 分页按钮
  if (pages > 1) {
    for (const [btn, ch] of [[SHOP_PAGE.prev, '◀'], [SHOP_PAGE.next, '▶']]) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
      ctx.strokeStyle = 'rgba(201,162,39,0.6)';
      ctx.strokeRect(btn.x + 0.5, btn.y + 0.5, btn.w - 1, btn.h - 1);
      ctx.fillStyle = '#f4df9a';
      ctx.fillText(ch, btn.x + 8, btn.y + 13);
    }

  }
  // 铁匠铺锻造行（五槽位强化按钮）
  const gear = hero.gear || {};
  if (shop.id === 'smith') {
    ctx.font = `10px ${FONT}`;
    ctx.fillStyle = '#f4df9a';
    ctx.fillText('— 锻 造 —', x + 14, y + 206);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a8956a';
    ctx.fillText((pages > 1 ? '第 ' + (page + 1) + '/' + pages + ' 页 · ' : '') + '点击强化 · ' + forgeCost('weapon', gear.weaponLv || 0) + ' 文起 · 上限 +3', x + w - 14, y + 206);
    ctx.textAlign = 'left';
    FORGE_SLOTS.forEach((slot, i) => {
      const r = forgeBtnRect(i);
      const id = gear[slot];
      const lv = gear[slot + 'Lv'] || 0;
      const label = { weapon: '武器', helmet: '头盔', armor: '铠甲', boots: '靴子', trinket: '佩饰' }[slot];
      ctx.fillStyle = id ? 'rgba(120,60,26,0.75)' : 'rgba(30,26,18,0.6)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = id ? 'rgba(232,201,106,0.8)' : 'rgba(110,100,80,0.4)';
      ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
      ctx.font = `9px ${FONT}`;
      ctx.fillStyle = id ? '#f4df9a' : '#6e665a';
      ctx.fillText(id ? label + '+' + lv : label, r.x + 8, r.y + 13);
      ctx.font = `10px ${FONT}`;
    });
  } else {
    ctx.fillStyle = '#a8956a';
    ctx.fillText('点击空白处关闭', x + w / 2, y + h - 7);
  }
}

// —— 守护栏面板 ——
export const GUARD_PANEL = { x: VIEW_W / 2 - 136, y: 30, w: 272, h: 214 };
export function guardRowRect(i) {
  return { x: GUARD_PANEL.x + 8, y: GUARD_PANEL.y + 38 + i * 38, w: GUARD_PANEL.w - 16, h: 34 };
}
// v0.27.0 守护栏翻页：每页 4 只；放生按钮（非出战守护才显示）
export const GUARD_PER_PAGE = 4;
export function guardPageCount(n) { return Math.max(1, Math.ceil(n / GUARD_PER_PAGE)); }
export const GUARD_PAGE = {
  prev: { x: GUARD_PANEL.x + GUARD_PANEL.w - 74, y: GUARD_PANEL.y + 8, w: 22, h: 18 },
  next: { x: GUARD_PANEL.x + GUARD_PANEL.w - 48, y: GUARD_PANEL.y + 8, w: 22, h: 18 },
};
export function guardReleaseRect(i) {
  const r = guardRowRect(i);
  return { x: r.x + r.w - 50, y: r.y + 3, w: 32, h: 14 };
}
// v0.29.5 多守护出战：每行独立的「出战 / 下阵」切换按钮（放生按钮左侧）
export function guardToggleRect(i) {
  const r = guardRowRect(i);
  return { x: r.x + r.w - 90, y: r.y + 4, w: 36, h: 15 };
}
export function drawGuardiansPanel(ctx, roster, activeGuards, G = {}) {
  // 兼容单只传入（旧调用）；v0.29.5 起可传数组表示多只同时出战
  const activeList = Array.isArray(activeGuards) ? activeGuards : activeGuards ? [activeGuards] : [];
  const maxActive = 5;
  const { x, y, w, h } = GUARD_PANEL;
  panel(ctx, x, y, w, h, 0.94);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  const title = '守护栏 · ' + roster.length + ' 只';
  ctx.fillText(title, x + 14, y + 23);
  const titleW = ctx.measureText(title).width;
  ctx.font = `10px ${FONT}`;
  ctx.fillStyle = activeList.length >= maxActive ? '#ffb44a' : '#8ae08a';
  ctx.fillText(`出战 ${activeList.length}/${maxActive}`, x + 14 + titleW + 14, y + 22);
  // 翻页（v0.27.0：超过 4 只时每页 4 只）
  const pages = guardPageCount(roster.length);
  const page = Math.min(G.guardPage || 0, pages - 1);
  if (pages > 1) {
    ctx.font = `10px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a8956a';
    ctx.fillText(`第 ${page + 1}/${pages} 页`, GUARD_PAGE.prev.x - 6, y + 21);
    ctx.textAlign = 'left';
    drawPageBtns(ctx, GUARD_PAGE);
  }
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(x + 14, y + 30); ctx.lineTo(x + w - 14, y + 30); ctx.stroke();
  roster.slice(page * GUARD_PER_PAGE, page * GUARD_PER_PAGE + GUARD_PER_PAGE).forEach((g, i) => {
    const r = guardRowRect(i);
    const active = activeList.includes(g);
    const intim = g.intimacy || 0, loyal = g.loyalty == null ? 80 : g.loyalty;
    const tier = intimacyTier(intim);
    ctx.fillStyle = active ? 'rgba(201,162,39,0.28)' : 'rgba(201,162,39,0.12)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = active ? 'rgba(244,223,154,0.85)' : 'rgba(201,162,39,0.42)';
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = '#ece2c8';
    ctx.fillText(`${g.name} Lv.${g.lv}`, r.x + 10, r.y + 15);
    ctx.font = `10px ${FONT}`;
    ctx.fillStyle = '#b09a70';
    ctx.fillText(`气血 ${g.hp}/${g.maxHp} · 忠诚 ${loyal}`, r.x + 10, r.y + 29);
    // 亲密度条（右对齐 88px，档位配色）
    const bx = r.x + r.w - 98, by = r.y + 24, bw = 88;
    const tierColor = intim >= 80 ? '#c88ae0' : intim >= 50 ? '#f4df9a' : intim >= 20 ? '#8ae08a' : '#9a8a60';
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(bx, by, bw, 5);
    ctx.fillStyle = tierColor;
    ctx.fillRect(bx, by, Math.round(bw * Math.min(1, intim / 100)), 5);
    ctx.strokeStyle = 'rgba(201,162,39,0.5)';
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, 4);
    ctx.font = `9px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = tierColor;
    ctx.fillText(`亲密 ${intim} · ${tier.name}`, r.x + r.w - 10, r.y + 33);
    // 出战 / 下阵切换按钮（v0.29.5：可同时出战多只，上限 5 只）
    const tb = guardToggleRect(i);
    ctx.fillStyle = active ? 'rgba(120,86,20,0.85)' : 'rgba(30,70,40,0.85)';
    ctx.fillRect(tb.x, tb.y, tb.w, tb.h);
    ctx.strokeStyle = active ? '#f4df9a' : '#8ae08a';
    ctx.strokeRect(tb.x + 0.5, tb.y + 0.5, tb.w - 1, tb.h - 1);
    ctx.font = `9px ${FONT}`;
    ctx.fillStyle = active ? '#ffe9a0' : '#c8f4c0';
    ctx.textAlign = 'center';
    ctx.fillText(active ? '下阵' : '出战', tb.x + tb.w / 2, tb.y + 11);
    ctx.textAlign = 'left';
    // 放生按钮（出战中的守护要先换将才能放生）
    if (!active) {
      const rb = guardReleaseRect(i);
      const confirming = G.guardRelease === page * GUARD_PER_PAGE + i;
      ctx.fillStyle = confirming ? 'rgba(140,40,30,0.9)' : 'rgba(0,0,0,0.4)';
      ctx.fillRect(rb.x, rb.y, rb.w, rb.h);
      ctx.strokeStyle = confirming ? '#ff9a8a' : 'rgba(201,162,39,0.6)';
      ctx.strokeRect(rb.x + 0.5, rb.y + 0.5, rb.w - 1, rb.h - 1);
      ctx.font = `9px ${FONT}`;
      ctx.fillStyle = confirming ? '#ffd8d0' : '#c8b892';
      ctx.fillText(confirming ? '确认放生' : '放生', rb.x + 3, rb.y + 11);
      ctx.font = `10px ${FONT}`;
    }
  });
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a8956a';
  ctx.fillText('最多5只出战 · 点行喂养 · 同行亲密渐长', x + w / 2, y + h - 9);
  ctx.textAlign = 'left';
}

/* ================= v0.11.0 追加：任务面板 ================= */

import { questRows, questDestination } from '../core/quest.js';
import { forgeCost } from '../core/gear.js';
import { intimacyTier } from '../core/battle.js';

export const QUEST_PANEL = { x: VIEW_W / 2 - 130, y: 12, w: 260, h: 358 };
// 「自动任务」开关按钮命中区（v0.30.0）：任务面板标题栏（左为标题、右为完成计数）
export const QUEST_AUTO_BTN = { x: QUEST_PANEL.x + QUEST_PANEL.w - 150, y: QUEST_PANEL.y + 7, w: 74, h: 15 };
// 任务卷轴分页（v0.32.0）：每页 6 条、行高收紧，任务多于 6 条时可翻页
export const QUEST_PAGE_SIZE = 6, QUEST_ROW_H = 42;
export function questPageCount(total) { return Math.max(1, Math.ceil(total / QUEST_PAGE_SIZE)); }
// 每行「指引」按钮命中区（v0.24.0）：i 为任务全局序号，按页内第 (i % 6) 行定位
export function questGuideRect(i) {
  return { x: QUEST_PANEL.x + QUEST_PANEL.w - 56, y: QUEST_PANEL.y + 28 + (i % QUEST_PAGE_SIZE) * QUEST_ROW_H + 23, w: 46, h: 15 };
}
// 翻页按钮命中区（页脚两侧；仅当任务多于 6 条时显示与响应）
export const QUEST_PAGE_BTN = {
  prev: { x: QUEST_PANEL.x + 12, y: QUEST_PANEL.y + QUEST_PANEL.h - 34, w: 58, h: 16 },
  next: { x: QUEST_PANEL.x + QUEST_PANEL.w - 70, y: QUEST_PANEL.y + QUEST_PANEL.h - 34, w: 58, h: 16 },
};
// 任务追踪栏（罗盘下方；点击开始/取消指引）
export const QUEST_TRACKER = { x: VIEW_W - 140, y: 114, w: 136, h: 52 };

// 状态徽记文案与配色
const QUEST_BADGE = {
  available: { text: '可接', fg: '#8ae08a' },
  active: { text: '进行中', fg: '#f4df9a' },
  done: { text: '可交付', fg: '#ffb44a' },
  rewarded: { text: '已完成', fg: '#9a8a60' },
  locked: { text: '未开放', fg: '#77705c' },
};

export function drawQuestPanel(ctx, book, autoTask = false, page = 0) {
  const { x, y, w, h } = QUEST_PANEL;
  panel(ctx, x, y, w, h, 0.94);
  ctx.font = '12px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('任 务 卷 轴', x + 12, y + 20);
  // 自动任务开关（v0.30.0）：开启时高亮绿框
  {
    const btn = QUEST_AUTO_BTN;
    ctx.fillStyle = autoTask ? 'rgba(142,232,138,0.22)' : 'rgba(201,162,39,0.10)';
    ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
    ctx.strokeStyle = autoTask ? 'rgba(142,232,138,0.85)' : 'rgba(201,162,39,0.45)';
    ctx.strokeRect(btn.x + 0.5, btn.y + 0.5, btn.w - 1, btn.h - 1);
    ctx.font = '9px "KaiTi", "SimSun", serif';
    ctx.fillStyle = autoTask ? '#a8f0b8' : '#c8b282';
    ctx.fillText(autoTask ? '自动任务·开' : '自动任务', btn.x + 7, btn.y + 11);
  }
  const rows = questRows(book);
  const pages = questPageCount(rows.length);
  const cur = Math.max(0, Math.min(page | 0, pages - 1));
  const finished = rows.filter(r => r.state === 'rewarded' && !r.q.repeatable).length;
  ctx.font = '9px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#9a8a60';
  ctx.fillText(`${finished}/${rows.length}`, x + w - 34, y + 19);

  // 每页 6 条（v0.32.0 分页）：按页切片，行高收紧到 42
  rows.slice(cur * QUEST_PAGE_SIZE, cur * QUEST_PAGE_SIZE + QUEST_PAGE_SIZE).forEach((r, li) => {
    const i = cur * QUEST_PAGE_SIZE + li; // 全局序号（指引按钮命中区按页内行定位）
    const q = r.q;
    const ry = y + 28 + li * QUEST_ROW_H;
    const badge = QUEST_BADGE[r.state] || QUEST_BADGE.locked;
    ctx.fillStyle = r.state === 'done' ? 'rgba(255,180,74,0.10)' : 'rgba(201,162,39,0.07)';
    ctx.fillRect(x + 8, ry, w - 16, 38);
    ctx.strokeStyle = r.state === 'done' ? 'rgba(255,180,74,0.45)' : 'rgba(201,162,39,0.3)';
    ctx.strokeRect(x + 8.5, ry + 0.5, w - 17, 37);
    // 标题 + 发布人 + 徽记
    ctx.font = '10px "KaiTi", "SimSun", serif';
    ctx.fillStyle = r.state === 'locked' ? '#77705c' : '#e8dcc0';
    ctx.fillText((r.title || q.title).slice(0, 8), x + 13, ry + 11);
    ctx.font = '9px "KaiTi", "SimSun", serif';
    ctx.fillStyle = '#9a8a60';
    ctx.fillText(q.giver, x + 84, ry + 11);
    ctx.fillStyle = badge.fg;
    ctx.fillText(badge.text, x + w - 48, ry + 11);
    // 第二行：状态文案（左）+ 去处（右对齐）
    ctx.fillStyle = '#c8bda0';
    let line2 = '';
    if (r.state === 'active' || r.state === 'done') line2 = `${q.running}（${r.cur}/${q.need}）`;
    else if (r.state === 'available') line2 = q.give;
    else if (r.state === 'rewarded') line2 = '谢仪已领，江湖再会。';
    else line2 = `完成「${(QUEST_SPOTS_PREREQ[q.prereq] || '前置任务')}」后开放`;
    ctx.fillText(line2.slice(0, 11), x + 13, ry + 23);
    const dest = questDestination(book, q);
    ctx.textAlign = 'right';
    if (dest && r.state !== 'locked') {
      ctx.fillStyle = '#7ec8a0';
      ctx.fillText('去处：' + dest.label.slice(0, 10), x + w - 14, ry + 23);
    }
    ctx.textAlign = 'left';
    // 第三行：赏格（左）+ 指引按钮（右）
    const rw = q.reward || {};
    const parts = [];
    if (rw.gold) parts.push(`银两${rw.gold}`);
    if (rw.xp) parts.push(`经验${rw.xp}`);
    if (rw.items) for (const [k, v] of Object.entries(rw.items)) parts.push(`${k}×${v}`);
    ctx.fillStyle = '#8a7442';
    ctx.fillText(parts.length ? '赏：' + parts.join('　').slice(0, 16) : '', x + 13, ry + 34);
    if (dest && r.state !== 'locked') {
      const gr = questGuideRect(i);
      ctx.fillStyle = 'rgba(142,232,138,0.15)';
      ctx.fillRect(gr.x, gr.y, gr.w, gr.h);
      ctx.strokeStyle = 'rgba(142,232,138,0.55)';
      ctx.strokeRect(gr.x + 0.5, gr.y + 0.5, gr.w - 1, gr.h - 1);
      ctx.fillStyle = '#8ae08a';
      ctx.fillText('指引▸', gr.x + 8, gr.y + 12);
    }
  });
  // 翻页（任务多于 6 条时）：页脚两侧 ◀ / ▶ + 中间页码
  if (pages > 1) {
    for (const [btn, label, ok] of [[QUEST_PAGE_BTN.prev, '◀ 上页', cur > 0], [QUEST_PAGE_BTN.next, '下页 ▶', cur < pages - 1]]) {
      ctx.fillStyle = ok ? 'rgba(120,84,30,0.95)' : 'rgba(42,32,16,0.92)';
      ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
      ctx.strokeStyle = ok ? 'rgba(201,162,39,0.8)' : 'rgba(201,162,39,0.3)';
      ctx.strokeRect(btn.x + 0.5, btn.y + 0.5, btn.w - 1, btn.h - 1);
      ctx.font = '9px "KaiTi", "SimSun", serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = ok ? '#f4df9a' : '#6e665a';
      ctx.fillText(label, btn.x + btn.w / 2, btn.y + 11);
      ctx.textAlign = 'left';
    }
    ctx.font = '9px "KaiTi", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c8b282';
    ctx.fillText(`第 ${cur + 1}/${pages} 页`, x + w / 2, QUEST_PAGE_BTN.prev.y + 11);
    ctx.textAlign = 'left';
  }
  ctx.font = '9px "KaiTi", "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#77705c';
  ctx.fillText('与发布人交谈接取/交付 · 点击指引▸自动寻路', x + w / 2, y + h - 7);
  ctx.textAlign = 'left';
}
const QUEST_SPOTS_PREREQ = { escortWolves: '东郊除患' };


/* ================= v0.12.0 追加：传送确认框 ================= */

export const TRAVEL_BOX = { x: VIEW_W / 2 - 118, y: 96, w: 236, h: 116 };
export const TRAVEL_BTN = {
  confirm: { x: TRAVEL_BOX.x + 30, y: TRAVEL_BOX.y + 76, w: 80, h: 24 },
  cancel: { x: TRAVEL_BOX.x + 126, y: TRAVEL_BOX.y + 76, w: 80, h: 24 },
};

export function drawTravelConfirm(ctx, G) {
  const t = G.travelConfirm;
  if (!t) return;
  const { x, y, w, h } = TRAVEL_BOX;
  panel(ctx, x, y, w, h, 0.94);
  ctx.font = '12px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#f4df9a';
  ctx.fillText(t.title, x + 14, y + 22);
  ctx.font = '10px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#e8dcc0';
  // 引路词按像素宽折行（框内 208px），至多两行放得下；旧版按「每行 26 字」硬切，10px 字一行要 260px，会顶出边框
  const lines = wrapText(ctx, t.intro || '', w - 28);
  for (let i = 0; i < Math.min(2, lines.length); i++) {
    ctx.fillText(i === 1 && lines.length > 2 ? lines[i].slice(0, -1) + '…' : lines[i], x + 14, y + 40 + i * 13);
  }
  ctx.fillStyle = '#9ad06a';
  if (t.cost > 0) ctx.fillText(`${t.costLabel || '船资'} ${t.cost} 文（现有 ${t.gold} 文）`, x + 14, y + 70);
  else ctx.fillText(t.freeText || '引路不收钱', x + 14, y + 70);   // 海眼传送（v0.38.0）：免费
  // 按钮
  for (const [b, label, col] of [[TRAVEL_BTN.confirm, t.confirmLabel || '出 发', '#4a7e34'], [TRAVEL_BTN.cancel, t.cancelLabel || '再想想', '#6a5a3a']]) {
    ctx.fillStyle = col;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(b.x, b.y, b.w, 2);
    ctx.strokeStyle = 'rgba(201,162,39,0.7)';
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    ctx.font = '11px "KaiTi", "SimSun", serif';
    ctx.fillStyle = '#f4e8c8';
    ctx.textAlign = 'center';
    ctx.fillText(label, b.x + b.w / 2, b.y + 16);
    ctx.textAlign = 'left';
  }
}


/* ================= v0.20.2 追加：天下舆图（全局地图浮层） ================= */

// 缩略图缓存：各地图的 1px=1tile 小地图 canvas（首次打开时生成）
const ATLAS_THUMB = {};
function atlasThumb(id, mapW, mapH) {
  if (!ATLAS_THUMB[id]) ATLAS_THUMB[id] = buildMinimap(buildWorld(id));
  return ATLAS_THUMB[id];
}

// 图钉号码用的 3×5 点阵数字（v0.35.0；「1」只占 1 列，两位数在 7px 的钉面里也放得下）
const PIN_DIGITS = ['111101101101111', '11111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111'];
function drawPinNumber(ctx, n, cx, cy, color) {
  const ds = String(n).split('');
  const w = ds.reduce((s, d) => s + (d === '1' ? 1 : 3) + 1, -1);   // 数字间留 1px
  let x = Math.round(cx - w / 2);
  ctx.fillStyle = color;
  for (const d of ds) {
    const g = PIN_DIGITS[+d], gw = d === '1' ? 1 : 3;
    for (let r = 0; r < 5; r++) for (let c = 0; c < gw; c++) if (g[r * gw + c] === '1') ctx.fillRect(x + c, cy - 2 + r, 1, 1);
    x += gw + 1;
  }
}

/**
 * 天下舆图：六张地图示意卡 + 连线 + 当前位置 + 城门/渡口指引 + 要人标注（v0.35.0）
 * G: { world, hero, time, npcMark, hoverMap }   npcMark 缺省视为开；hoverMap = { btn, npc } | null（名录行 / 图钉的悬停序号）
 */
export function drawWorldMap(ctx, G) {
  const { world, hero } = G;
  const box = WORLD_MAP_BOX;
  const curId = world && world.id;
  const curNode = ATLAS_NODES.find(n => n.id === curId);
  // 半透明遮罩压暗场景，焦点落在舆图上
  ctx.fillStyle = 'rgba(4,3,2,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, box.x, box.y, box.w, box.h, 0.96);

  // 标题栏
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('天 下 舆 图', box.x + 16, box.y + 23);
  ctx.font = `9px ${FONT}`;
  ctx.fillStyle = '#a8956a';
  ctx.fillText('大唐 · 东胜神洲', box.x + 106, box.y + 22);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8d8a8';
  ctx.fillText(`当前位置：${(curNode && curNode.name) || (world && world.name) || ''}　·　M / Esc 关闭`, box.x + box.w - 16, box.y + 22);
  ctx.strokeStyle = 'rgba(201,162,39,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(box.x + 14, box.y + 31.5); ctx.lineTo(box.x + box.w - 14, box.y + 31.5); ctx.stroke();

  // 连线（先画在卡片下方，不压住缩略图）
  for (const lk of ATLAS_LINKS) {
    const a = ATLAS_NODES.find(n => n.id === lk.from);
    const b = ATLAS_NODES.find(n => n.id === lk.to);
    if (!a || !b) continue;
    const ca = atlasCard(a), cb = atlasCard(b);
    let x1, y1, x2, y2;
    if (cb.x >= ca.x + ca.w) {
      x1 = ca.x + ca.w; y1 = ca.y + ca.h / 2; x2 = cb.x; y2 = cb.y + cb.h / 2;
    } else {
      x1 = ca.x; y1 = ca.y + ca.h / 2; x2 = cb.x + cb.w; y2 = cb.y + cb.h / 2;
    }
    // path：给定的折线（绝对坐标），绕开中间的卡片；否则两卡片侧边中点连一条直线
    const pts = lk.path || [[x1, y1], [x2, y2]];
    ctx.save();
    ctx.strokeStyle = 'rgba(216,179,74,0.72)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash(lk.dashed ? [4, 3] : []);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    ctx.setLineDash([]);
    // 终点箭头（沿最后一段方向）
    const last = pts[pts.length - 1], prev = pts[pts.length - 2];
    const ang = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
    const ah = 6, aw = 0.42;
    ctx.fillStyle = 'rgba(216,179,74,0.9)';
    ctx.beginPath();
    ctx.moveTo(last[0], last[1]);
    ctx.lineTo(last[0] - ah * Math.cos(ang - aw), last[1] - ah * Math.sin(ang - aw));
    ctx.lineTo(last[0] - ah * Math.cos(ang + aw), last[1] - ah * Math.sin(ang + aw));
    ctx.closePath(); ctx.fill();
    // 连线标签
    if (lk.label) {
      ctx.font = `8px ${FONT}`;
      const lw = Math.ceil(ctx.measureText(lk.label).width) + 8;
      ctx.fillStyle = 'rgba(18,12,7,0.92)';
      ctx.fillRect(lk.lx - lw / 2, lk.ly - 7, lw, 12);
      ctx.strokeStyle = 'rgba(201,162,39,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(lk.lx - lw / 2 + 0.5, lk.ly - 6.5, lw - 1, 11);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8d8a8';
      ctx.fillText(lk.label, lk.lx, lk.ly + 2.5);
    }
    ctx.restore();
  }

  // 节点卡片
  for (const n of ATLAS_NODES) {
    const card = atlasCard(n);
    const cur = n.id === curId;
    ctx.fillStyle = cur ? 'rgba(48,36,16,0.96)' : 'rgba(18,13,8,0.9)';
    ctx.fillRect(card.x, card.y, card.w, card.h);
    ctx.strokeStyle = cur ? '#f4df9a' : 'rgba(201,162,39,0.55)';
    ctx.lineWidth = cur ? 2 : 1;
    ctx.strokeRect(card.x + (cur ? 1 : 0.5), card.y + (cur ? 1 : 0.5), card.w - (cur ? 2 : 1), card.h - (cur ? 2 : 1));
    ctx.lineWidth = 1;
    ctx.textAlign = 'center';
    // 名称
    ctx.font = `bold 10px ${FONT}`;
    ctx.fillStyle = cur ? '#ffe9a0' : '#f4df9a';
    ctx.fillText(n.name, n.tx + n.tw / 2, card.y + 12);
    // 缩略图
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(atlasThumb(n.id, n.mapW, n.mapH), 0, 0, n.mapW, n.mapH, n.tx, n.ty, n.tw, n.th);
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeRect(n.tx - 0.5, n.ty - 0.5, n.tw + 1, n.th + 1);
    // 当前位置：主角闪烁白点 + 金圈
    if (cur && hero) {
      const hx = n.tx + Math.max(0, Math.min(1, hero.x / (world.w * TILE))) * n.tw;
      const hy = n.ty + Math.max(0, Math.min(1, hero.y / (world.h * TILE))) * n.th;
      ctx.fillStyle = Math.floor((G.time || 0) * 2.5) % 2 === 0 ? '#ffffff' : '#ffe9a0';
      ctx.fillRect(hx - 1.5, hy - 1.5, 3, 3);
      ctx.strokeStyle = 'rgba(201,162,39,0.95)';
      ctx.strokeRect(hx - 2.5, hy - 2.5, 5, 5);
    }
    // 副标题：字号按估宽自适应（atlasSubFont），再用实际字宽兜底，保证收在卡片内、不压两侧连线与邻卡
    let subFs = atlasSubFont(n.sub, card.w);
    ctx.font = `${subFs}px ${FONT}`;
    while (subFs > 6 && ctx.measureText(n.sub).width > card.w - 4) { subFs -= 0.5; ctx.font = `${subFs}px ${FONT}`; }
    ctx.fillStyle = cur ? '#e8d8a8' : '#a8956a';
    ctx.fillText(n.sub, n.tx + n.tw / 2, n.ty + n.th + 11);
  }

  // —— v0.35.0 要人标注：各缩略图上的图钉 + 右侧「要人标注」开关与当前地图的要人名录 ——
  const markOn = G.npcMark !== false;
  const hover = G.hoverMap || null;
  if (markOn) {
    for (const n of ATLAS_NODES) {
      for (const p of atlasNpcPins(n, npcsOfMap(n.id))) {
        const x = Math.round(p.x), y = Math.round(p.y);
        const color = ATLAS_PIN_COLORS[npcTagKind(p.npc)] || '#f4df9a';
        if (n.id !== curId) {
          // 其它地图：5px 小钉，只报个「这儿有要人」
          ctx.fillStyle = 'rgba(10,7,4,0.85)';
          ctx.fillRect(x - 3.5, y - 3.5, 7, 7);
          ctx.fillStyle = color;
          ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
          continue;
        }
        // 当前地图：9px 编号图钉（号码与名录一致），悬停时外加白框
        const hot = !!hover && hover.npc === p.index;
        if (hot) { ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(x - 5.5, y - 5.5, 11, 11); }
        ctx.fillStyle = '#120c06';
        ctx.fillRect(x - 4.5, y - 4.5, 9, 9);
        ctx.fillStyle = color;
        ctx.fillRect(x - 3.5, y - 3.5, 7, 7);
        drawPinNumber(ctx, p.index + 1, x, y, '#1a120a');
      }
    }
  }
  {
    // 「要人标注」开关（常驻，点一下开 / 关）
    const b = ATLAS_MARK_BTN, hot = !!hover && hover.btn;
    ctx.fillStyle = hot ? 'rgba(60,46,20,0.96)' : 'rgba(18,13,8,0.9)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = hot || markOn ? '#f4df9a' : 'rgba(201,162,39,0.55)';
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    ctx.strokeStyle = '#a8956a';
    ctx.strokeRect(b.x + 4.5, b.y + 4.5, 5, 5);
    if (markOn) { ctx.fillStyle = '#f4df9a'; ctx.fillRect(b.x + 6, b.y + 6, 2, 2); }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `9px ${FONT}`;
    ctx.fillStyle = markOn ? '#f4e6b8' : '#bfae86';
    ctx.fillText(markOn ? '要人标注：开' : '要人标注：关', b.x + 13, b.y + 10);
  }
  if (markOn) {
    // 要人名录：当前地图带 tag 的 NPC，按序号列出；点谁就寻路去找谁
    const list = keyNpcsOf(npcsOfMap(curId)).slice(0, ATLAS_LEGEND_CAP);
    const L = atlasLegendRect(keyNpcsOf(npcsOfMap(curId)).length);
    ctx.fillStyle = 'rgba(18,13,8,0.9)';
    ctx.fillRect(L.x, L.y, L.w, L.h);
    ctx.strokeStyle = 'rgba(201,162,39,0.55)';
    ctx.strokeRect(L.x + 0.5, L.y + 0.5, L.w - 1, L.h - 1);
    ctx.font = `bold 10px ${FONT}`;
    ctx.fillStyle = '#f4df9a';
    ctx.fillText('要人名录', L.x + 6, L.y + 12);
    ctx.textAlign = 'right';
    ctx.font = `8px ${FONT}`;
    ctx.fillStyle = '#a8956a';
    ctx.fillText((curNode && curNode.name) || '', L.x + L.w - 6, L.y + 12);
    ctx.textAlign = 'left';
    ctx.font = `9px ${FONT}`;
    list.forEach((npc, i) => {
      const r = atlasLegendRowRect(i), hot = !!hover && hover.npc === i;
      if (hot) { ctx.fillStyle = 'rgba(244,223,154,0.16)'; ctx.fillRect(r.x, r.y, r.w, r.h); }
      ctx.fillStyle = '#120c06';
      ctx.fillRect(r.x + 0.5, r.y + 1.5, 7, 7);
      ctx.fillStyle = ATLAS_PIN_COLORS[npcTagKind(npc)] || '#f4df9a';
      ctx.fillRect(r.x + 1.5, r.y + 2.5, 5, 5);
      ctx.fillStyle = hot ? '#ffffff' : '#e8d8a8';
      ctx.fillText(npc.tag, r.x + 11, r.y + 8.5);
    });
    // 提示行：悬停某行 / 某钉时显示这位要人的全名
    const hotNpc = hover && hover.npc !== null && hover.npc !== undefined ? list[hover.npc] : null;
    ctx.font = `8px ${FONT}`;
    ctx.fillStyle = '#a8956a';
    ctx.fillText(hotNpc ? hotNpc.name : (list.length ? '点名录或图钉即寻路' : '此地没有要人'), L.x + 6, L.y + L.h - 4);
  }

  // 底部：城门 / 渡口指引速查
  const gx = box.x + 14, gy = box.y + 242, gw = box.w - 28, gh = box.h - 254;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = 'rgba(201,162,39,0.4)';
  ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
  ctx.textAlign = 'left';
  ctx.font = `bold 10px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('城门 · 渡口指引', gx + 10, gy + 16);
  const mapName = id => (ATLAS_NODES.find(n => n.id === id) || {}).name || id;
  const leftRows = GATE_GUIDE.filter(g => g.map === 'changan')
    .map(g => ({ text: `${g.dir} ${g.gate} → ${g.dest}`, map: g.map }));
  // 驿车航线（v0.32.0 起由 TRAVEL_ROUTES 派生，不再手写）
  for (const r of TRAVEL_ROUTES.filter(r => r.from === 'changan')) {
    leftRows.push({ text: `${r.npc}（${r.where}）→ ${MAPS[r.to].name} ${r.cost}文`, map: r.from });
  }
  const rightRows = GATE_GUIDE.filter(g => g.map !== 'changan')
    .map(g => ({ text: `${mapName(g.map)} ${g.dir}${g.gate} → ${g.dest}`, map: g.map }));
  ctx.font = `9px ${FONT}`;
  // 行距 12：右列自龙宫入图后共 7 行，末行字底要留在速查框内
  leftRows.forEach((r, i) => {
    ctx.fillStyle = r.map === curId ? '#f4e6b8' : '#bfae86';
    ctx.fillText(r.text, gx + 10, gy + 33 + i * 12);
  });
  rightRows.forEach((r, i) => {
    ctx.fillStyle = r.map === curId ? '#f4e6b8' : '#bfae86';
    ctx.fillText(r.text, gx + 232, gy + 33 + i * 12);
  });
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
}

/* ================= v0.21.0 追加：人物技能面板 ================= */

import { spellDef, spellsFor } from '../core/sect.js';

export const SKILL_PANEL = { x: VIEW_W / 2 - 130, y: 26, w: 260, h: 210 };

// 目标类型说明（技能面板 / 拜师面板用）
const TARGET_DESC = { enemy: '单体敌人', enemies: '敌方全体', ally: '我方单体', allies: '我方全体', self: '自身' };

export function drawSkillPanel(ctx, hero) {
  const { x, y, w, h } = SKILL_PANEL;
  panel(ctx, x, y, w, h, 0.94);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  const sect = sectOf(hero);
  ctx.fillText('技能 · ' + (sect ? sect.name : '无门派'), x + 14, y + 23);
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(x + 14, y + 30); ctx.lineTo(x + w - 14, y + 30); ctx.stroke();
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a8956a';
  ctx.fillText(sect ? `师承${sect.master} · ${sect.tag}` : `修到 ${JOIN_LV} 级可去东市拜师`, x + w - 14, y + 23);
  ctx.textAlign = 'left';
  // 全部招式 / 法术（含未解锁的，灰显解锁等级）
  const ids = spellsFor(hero, 99);
  const unlocked = spellsFor(hero);
  ids.forEach((id, i) => {
    const def = spellDef(id);
    const ok2 = unlocked.includes(id);
    const yy = y + 48 + i * 40;
    ctx.fillStyle = ok2 ? '#f4df9a' : '#77705c';
    ctx.fillText(def.name, x + 16, yy);
    ctx.fillStyle = ok2 ? '#c8b892' : '#5e6470';
    ctx.fillText('· ' + (TARGET_DESC[def.target] || ''), x + 16 + def.name.length * 11 + 4, yy);
    ctx.textAlign = 'right';
    ctx.fillStyle = ok2 ? '#9cc4ff' : '#5e6470';
    ctx.fillText(def.mp ? def.mp + ' MP' : '不耗蓝', x + w - 16, yy);
    ctx.textAlign = 'left';
    ctx.font = `10px ${FONT}`;
    ctx.fillStyle = ok2 ? '#c8b892' : '#6e6a5c';
    ctx.fillText(ok2 ? def.desc.slice(0, 21) : `Lv.${def.unlockLv} 解锁 · ${def.desc.slice(0, 12)}`, x + 16, yy + 15);
    ctx.font = `10px ${FONT}`;
  });
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a8956a';
  ctx.fillText('战斗中点击「法术」可施展', x + w / 2, y + h - 10);
  ctx.textAlign = 'left';
}


/* ================= v0.26.0 追加：拜师面板（师门传送仙） ================= */

export const SECT_PANEL = { x: VIEW_W / 2 - 150, y: 20, w: 300, h: 300 };
export const SECT_JOIN_BTN = { x: SECT_PANEL.x + 90, y: SECT_PANEL.y + SECT_PANEL.h - 34, w: 120, h: 24 };
// 第 i 个门派卡片命中区（2×2）
export function sectCardRect(i) {
  return { x: SECT_PANEL.x + 12 + (i % 2) * 140, y: SECT_PANEL.y + 40 + Math.floor(i / 2) * 106, w: 136, h: 98 };
}
// 卡片是否可选（不可选时给出原因）
export function sectCardState(hero, sect) {
  const c = canJoin(hero, sect.id);
  return { ok: c.ok, reason: c.msg };
}

/** 拜师面板：当前种族的四个门派卡片 + 拜入门下按钮。G.sectPick = { sel, only? }
 *  only（v0.38.0）：门派掌门处只列本门一张卡（东海龙王 → 龙宫） */
export function drawSectPanel(ctx, hero, G) {
  const { x, y, w, h } = SECT_PANEL;
  const race = raceOf(hero);
  const only = G.sectPick && G.sectPick.only && SECTS[G.sectPick.only] ? G.sectPick.only : null;
  const sects = only ? [SECTS[only]] : sectsFor(race.id);
  const sel = G.sectPick ? G.sectPick.sel : null;
  panel(ctx, x, y, w, h, 0.96);
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('拜 师 · ' + (only ? SECTS[only].name : race.name + '门派'), x + 14, y + 24);
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'right';
  const joined = sectOf(hero);
  ctx.fillStyle = joined ? '#ffb44a' : hero.lv < JOIN_LV ? '#ff9a8a' : '#a8956a';
  ctx.fillText(joined ? `你已是${joined.name}弟子` : `Lv.${hero.lv} · 一经拜入不可更改`, x + w - 14, y + 24);
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(x + 14, y + 31.5); ctx.lineTo(x + w - 14, y + 31.5); ctx.stroke();
  sects.forEach((s, i) => {
    const r = sectCardRect(i);
    const st = sectCardState(hero, s);
    const on = sel === s.id;
    ctx.fillStyle = on ? 'rgba(201,162,39,0.30)' : 'rgba(201,162,39,0.08)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = on ? '#ffe9a0' : st.ok ? 'rgba(201,162,39,0.55)' : 'rgba(110,100,80,0.4)';
    ctx.lineWidth = on ? 2 : 1;
    ctx.strokeRect(r.x + (on ? 1 : 0.5), r.y + (on ? 1 : 0.5), r.w - (on ? 2 : 1), r.h - (on ? 2 : 1));
    ctx.lineWidth = 1;
    // 门派名 + 定位标签
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillStyle = st.ok || joined ? '#f4df9a' : '#8a8068';
    ctx.fillText(s.name, r.x + 9, r.y + 18);
    ctx.font = `9px ${FONT}`;
    ctx.fillStyle = '#8ae08a';
    ctx.fillText('「' + s.tag + '」', r.x + 9 + s.name.length * 12 + 6, r.y + 18);
    ctx.fillStyle = '#a8956a';
    ctx.fillText('师父 ' + s.master, r.x + 9, r.y + 31);
    // 简介（两行）
    ctx.font = `9px ${FONT}`;
    ctx.fillStyle = st.ok || joined ? '#c8bda0' : '#77705c';
    wrapText(ctx, s.blurb, r.w - 18).slice(0, 2).forEach((ln, k) => ctx.fillText(ln, r.x + 9, r.y + 43 + k * 11));
    // 门派法术（不含人人都会的基础招式；超过卡片宽度时截断）
    ctx.font = `8.5px ${FONT}`;
    ctx.fillStyle = '#8ab8ff';
    const names = s.spells.filter(id => !BASE_SPELLS.includes(id)).map(id => spellDef(id).name).join('·');
    ctx.fillText(names.length > 14 ? names.slice(0, 13) + '…' : names, r.x + 9, r.y + 72);
    // 状态行
    ctx.font = `9px ${FONT}`;
    if (joined) {
      const mine = joined.id === s.id;
      ctx.fillStyle = mine ? '#ffb44a' : '#77705c';
      ctx.fillText(mine ? '你的师门' : '已另投师门', r.x + 9, r.y + 88);
    } else if (!st.ok) {
      ctx.fillStyle = '#ff9a8a';
      ctx.fillText(st.reason.slice(0, 15), r.x + 9, r.y + 88);
    } else {
      ctx.fillStyle = on ? '#ffe9a0' : '#8ae08a';
      ctx.fillText(on ? '已选择 ▼' : '点击选择', r.x + 9, r.y + 88);
    }
  });
  // 拜师按钮
  const b = SECT_JOIN_BTN;
  const can = sel && !joined && sectCardState(hero, SECTS[sel]).ok;
  ctx.fillStyle = can ? '#4a7e34' : 'rgba(60,52,40,0.7)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(b.x, b.y, b.w, 2);
  ctx.strokeStyle = can ? 'rgba(201,162,39,0.9)' : 'rgba(110,100,80,0.5)';
  ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = can ? '#f4e8c8' : '#77705c';
  ctx.fillText(sel && SECTS[sel] ? `拜 入 ${SECTS[sel].name}` : '拜 入 门 下', b.x + b.w / 2, b.y + 16);
  ctx.textAlign = 'left';
  ctx.font = `9px ${FONT}`;
  ctx.fillStyle = '#a8956a';
  ctx.fillText('Esc / 点击空白关闭', x + 14, y + h - 18);
}


/* ================= v0.24.0 追加：任务追踪栏 ================= */

export function drawQuestTracker(ctx, book, autoQuest) {
  if (!book) return;
  const active = book.active ? questRows(book).find(r => r.q.id === book.active.id) : null;
  if (!active && !autoQuest) return;
  const { x, y, w, h } = QUEST_TRACKER;
  panel(ctx, x, y, w, h, 0.9);
  ctx.font = '10px "KaiTi", "SimSun", serif';
  const row = active || questRows(book).find(r => r.q.id === autoQuest.questId);
  if (!row) return;
  const q = row.q;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('追踪 · ' + (row.title || q.title).slice(0, 7), x + 9, y + 16);
  ctx.font = '9px "KaiTi", "SimSun", serif';
  ctx.fillStyle = '#c8bda0';
  if (active) ctx.fillText(`进度 ${active.cur}/${row.need}`, x + 9, y + 30);
  const dest = questDestination(book, q);
  ctx.fillStyle = '#7ec8a0';
  if (dest) ctx.fillText((autoQuest && autoQuest.questId === q.id ? '指引中▸' : '去处：') + dest.label.slice(0, 12), x + 9, y + 43);
  ctx.font = '9px "KaiTi", "SimSun", serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = autoQuest ? '#9a8a60' : '#8ae08a';
  ctx.fillText(autoQuest ? 'Esc取消' : '点击寻路', x + w - 8, y + 30);
  ctx.textAlign = 'left';
}


/* ================= v0.27.0 追加：钱庄 / 当铺（长安西市三件套；客栈住店沿用传送确认框） ================= */

import { BANK_STEPS, bankOf, bagEntries, storageEntries, PAWN_SLOTS, BAG_SLOTS } from '../core/economy.js';

// 小翻页钮（◀ ▶）
function drawPageBtns(ctx, pair) {
  ctx.font = `10px ${FONT}`;
  for (const [btn, ch] of [[pair.prev, '◀'], [pair.next, '▶']]) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
    ctx.strokeStyle = 'rgba(201,162,39,0.6)';
    ctx.strokeRect(btn.x + 0.5, btn.y + 0.5, btn.w - 1, btn.h - 1);
    ctx.fillStyle = '#f4df9a';
    ctx.textAlign = 'center';
    ctx.fillText(ch, btn.x + btn.w / 2, btn.y + Math.round(btn.h / 2) + 4);
    ctx.textAlign = 'left';
  }
}
function solidBtn(ctx, b, label, col) {
  ctx.fillStyle = col;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(b.x, b.y, b.w, 2);
  ctx.strokeStyle = 'rgba(201,162,39,0.7)';
  ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = '#f4e8c8';
  ctx.textAlign = 'center';
  ctx.fillText(label, b.x + b.w / 2, b.y + 17);
  ctx.textAlign = 'left';
}

// —— 钱庄面板 ——
export const BANK_PANEL = { x: VIEW_W / 2 - 124, y: 60, w: 248, h: 176 };
export const BANK_BTN_LABEL = ['存 100', '存 1000', '存全部', '取 100', '取 1000', '取全部'];
// 第 i 个存取按钮（上排存 / 下排取；列 = 100 / 1000 / 全部）
export function bankBtnRect(i) {
  return { x: BANK_PANEL.x + 10 + (i % 3) * 77, y: BANK_PANEL.y + 82 + Math.floor(i / 3) * 32, w: 70, h: 26 };
}
export function bankBtnAction(i) {
  return { op: i < 3 ? 'deposit' : 'withdraw', amount: i % 3 < BANK_STEPS.length ? BANK_STEPS[i % 3] : 'all' };
}
export function drawBankPanel(ctx, hero) {
  const { x, y, w, h } = BANK_PANEL;
  panel(ctx, x, y, w, h, 0.94);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('长安钱庄 · 孟长安', x + 14, y + 23);
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(x + 14, y + 30); ctx.lineTo(x + w - 14, y + 30); ctx.stroke();
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = '#e8dcc0'; ctx.fillText('随身银两', x + 14, y + 50);
  ctx.textAlign = 'right'; ctx.fillStyle = '#f0c060'; ctx.fillText(hero.gold + ' 文', x + w - 14, y + 50);
  ctx.textAlign = 'left'; ctx.fillStyle = '#e8dcc0'; ctx.fillText('钱庄存款', x + 14, y + 70);
  ctx.textAlign = 'right'; ctx.fillStyle = '#9ad06a'; ctx.fillText(bankOf(hero) + ' 文', x + w - 14, y + 70);
  ctx.textAlign = 'left';
  BANK_BTN_LABEL.forEach((label, i) => solidBtn(ctx, bankBtnRect(i), label, i < 3 ? '#4a7e34' : '#6a5a3a'));
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a8956a';
  ctx.fillText('战败只折损随身银两，存款无虞 · 点击空白处关闭', x + w / 2, y + h - 7);
  ctx.textAlign = 'left';
}

// —— 当铺面板（出售 / 寄存两页签）——
export const PAWN_PANEL = { x: VIEW_W / 2 - 136, y: 24, w: 272, h: 236 };
export const PAWN_TAB = {
  sell: { x: PAWN_PANEL.x + 12, y: PAWN_PANEL.y + 34, w: 56, h: 20 },
  store: { x: PAWN_PANEL.x + 76, y: PAWN_PANEL.y + 34, w: 56, h: 20 },
};
export const PAWN_ROWS = 6;   // 出售页每页行数 / 寄存页每列行数
// 出售页：行囊物品行
export function pawnRowRect(i) { return { x: PAWN_PANEL.x + 8, y: PAWN_PANEL.y + 72 + i * 24, w: PAWN_PANEL.w - 16, h: 20 }; }
// 寄存页：左列 = 行囊（点击寄存），右列 = 当铺库房（点击取回）
export function pawnColRowRect(side, i) { return { x: PAWN_PANEL.x + 8 + (side === 'store' ? 136 : 0), y: PAWN_PANEL.y + 72 + i * 24, w: 120, h: 20 }; }
// 翻页小钮：都在页签下方、物品行上方的说明行里（出售页靠右；寄存页各列自己一组的右端）
export const PAWN_PAGE = {
  sell: { prev: { x: PAWN_PANEL.x + 228, y: PAWN_PANEL.y + 56, w: 16, h: 12 }, next: { x: PAWN_PANEL.x + 244, y: PAWN_PANEL.y + 56, w: 16, h: 12 } },
  bag: { prev: { x: PAWN_PANEL.x + 96, y: PAWN_PANEL.y + 56, w: 16, h: 12 }, next: { x: PAWN_PANEL.x + 112, y: PAWN_PANEL.y + 56, w: 16, h: 12 } },
  store: { prev: { x: PAWN_PANEL.x + 232, y: PAWN_PANEL.y + 56, w: 16, h: 12 }, next: { x: PAWN_PANEL.x + 248, y: PAWN_PANEL.y + 56, w: 16, h: 12 } },
};
export function pawnPageCount(n) { return Math.max(1, Math.ceil(n / PAWN_ROWS)); }
function itemRow(ctx, r, left, right, hot) {
  ctx.fillStyle = hot ? 'rgba(201,162,39,0.30)' : 'rgba(201,162,39,0.12)';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = hot ? 'rgba(244,223,154,0.85)' : 'rgba(201,162,39,0.42)';
  ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = '#ece2c8';
  ctx.fillText(left, r.x + 8, r.y + 15);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f0c060';
  ctx.fillText(right, r.x + r.w - 8, r.y + 15);
  ctx.textAlign = 'left';
}
/** 当铺面板。G: { pawnTab: 'sell' | 'store', pawnPageBag, pawnPageStore, mouse } */
export function drawPawnPanel(ctx, hero, G = {}) {
  const { x, y, w, h } = PAWN_PANEL;
  const tab = G.pawnTab === 'store' ? 'store' : 'sell';
  const mouse = G.mouse || { inside: false, x: -1, y: -1 };
  const hover = r => mouse.inside && mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h;
  panel(ctx, x, y, w, h, 0.94);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('长安当铺 · 九算子', x + 14, y + 23);
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8dcbc';
  ctx.fillText('银两 ' + hero.gold + ' 文', x + w - 14, y + 23);
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(x + 14, y + 30); ctx.lineTo(x + w - 14, y + 30); ctx.stroke();
  // 页签
  for (const [id, label] of [['sell', '出 售'], ['store', '寄 存']]) {
    const b = PAWN_TAB[id], on = tab === id;
    ctx.fillStyle = on ? 'rgba(120,84,30,0.95)' : 'rgba(42,32,16,0.92)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = on ? '#ffe9a0' : 'rgba(201,162,39,0.6)';
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = on ? '#ffe9a0' : '#e8dcbc';
    ctx.fillText(label, b.x + b.w / 2, b.y + 15);
    ctx.textAlign = 'left';
  }
  const bag = bagEntries(hero);
  const bagPages = pawnPageCount(bag.length);
  const bagPage = Math.min(G.pawnPageBag || 0, bagPages - 1);
  const slicePage = (rows, page) => rows.slice(page * PAWN_ROWS, page * PAWN_ROWS + PAWN_ROWS);
  if (tab === 'sell') {
    ctx.font = `10px ${FONT}`;
    ctx.fillStyle = '#a8956a';
    ctx.fillText('行囊物品 · 点击卖出（按原价六成收）' + (bagPages > 1 ? ` · 第 ${bagPage + 1}/${bagPages} 页` : ''), x + 12, y + 65);
    if (bagPages > 1) drawPageBtns(ctx, PAWN_PAGE.sell);
    if (!bag.length) {
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = '#8a8068';
      ctx.fillText('行囊空空如也，没什么可卖的。', x + 16, y + 88);
    }
    slicePage(bag, bagPage).forEach((it, i) => {
      itemRow(ctx, pawnRowRect(i), `${it.name} ×${it.count}`, `${it.price} 文`, hover(pawnRowRect(i)));
    });
  } else {
    const store = storageEntries(hero);
    const storePages = pawnPageCount(store.length);
    const storePage = Math.min(G.pawnPageStore || 0, storePages - 1);
    ctx.font = `10px ${FONT}`;
    ctx.fillStyle = '#a8956a';
    ctx.fillText(bagPages > 1 ? `行囊 ${bag.length}/${BAG_SLOTS}` : `行囊 · 点击寄存`, x + 10, y + 65);
    ctx.fillStyle = '#9ad06a';
    ctx.fillText(storePages > 1 ? `库房 ${store.length}/${PAWN_SLOTS}` : `库房 ${store.length}/${PAWN_SLOTS} · 取回`, x + 146, y + 65);
    if (bagPages > 1) drawPageBtns(ctx, PAWN_PAGE.bag);
    if (storePages > 1) drawPageBtns(ctx, PAWN_PAGE.store);
    ctx.font = `10px ${FONT}`;
    if (!bag.length) { ctx.fillStyle = '#8a8068'; ctx.fillText('行囊空空', x + 16, y + 88); }
    if (!store.length) { ctx.fillStyle = '#8a8068'; ctx.fillText('尚无寄存', x + 154, y + 88); }
    slicePage(bag, bagPage).forEach((it, i) => {
      itemRow(ctx, pawnColRowRect('bag', i), `${it.name} ×${it.count}`, '存 ▸', hover(pawnColRowRect('bag', i)));
    });
    slicePage(store, storePage).forEach((it, i) => {
      itemRow(ctx, pawnColRowRect('store', i), `${it.name} ×${it.count}`, '◂ 取', hover(pawnColRowRect('store', i)));
    });
  }
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a8956a';
  ctx.fillText('点击空白处关闭', x + w / 2, y + h - 7);
  ctx.textAlign = 'left';
}


/* ================= v0.28.0 追加：师门差事面板 + 追踪栏 ================= */

import { SECT_TASK_KIND, SECT_DAILY_LIMIT, SECT_BONUS_EVERY, sectTaskDone, sectTaskObjective, sectTaskProgress } from '../core/secttask.js';

export const SECTTASK_PANEL = { x: VIEW_W / 2 - 136, y: 44, w: 272, h: 216 };
// 有差事：指引 / 交付 / 放弃；无差事：领取
export const SECTTASK_BTN = {
  guide: { x: SECTTASK_PANEL.x + 12, y: SECTTASK_PANEL.y + 150, w: 70, h: 26 },
  turnin: { x: SECTTASK_PANEL.x + 90, y: SECTTASK_PANEL.y + 150, w: 94, h: 26 },
  giveup: { x: SECTTASK_PANEL.x + 192, y: SECTTASK_PANEL.y + 150, w: 68, h: 26 },
  take: { x: SECTTASK_PANEL.x + 86, y: SECTTASK_PANEL.y + 118, w: 100, h: 28 },
};
const SECT_KIND_COLOR = { kill: '#ff9a7a', fetch: '#9ad0ff', visit: '#9ae08a' };

/** 师门差事面板（模态）。hero.tasks 为差事簿；canTake: { ok, reason } */
export function drawSectTaskPanel(ctx, hero, canTake) {
  const { x, y, w, h } = SECTTASK_PANEL;
  const t = hero.tasks || { today: 0, chain: 0, total: 0, cur: null };
  const sj = sectOf(hero);
  panel(ctx, x, y, w, h, 0.95);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('师门差事 · ' + (sj ? sj.name : '无门派'), x + 14, y + 23);
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a8956a';
  ctx.fillText(`今日 ${t.today}/${SECT_DAILY_LIMIT}`, x + w - 14, y + 23);
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(x + 14, y + 30); ctx.lineTo(x + w - 14, y + 30); ctx.stroke();
  const task = t.cur;
  ctx.font = `11px ${FONT}`;
  if (task) {
    const k = SECT_TASK_KIND[task.kind] || { name: '差事' };
    const done = sectTaskDone(hero, task);
    const cur = sectTaskProgress(hero, task);
    const col = SECT_KIND_COLOR[task.kind] || '#e8dcbc';
    // 类别小牌 + 标题
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x + 14, y + 40, 34, 16);
    ctx.strokeStyle = col;
    ctx.strokeRect(x + 14.5, y + 40.5, 33, 15);
    ctx.textAlign = 'center';
    ctx.fillStyle = col;
    ctx.fillText(k.name, x + 31, y + 52);
    ctx.textAlign = 'left';
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillStyle = '#f4df9a';
    ctx.fillText(task.title, x + 56, y + 53);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText('差遣：' + sectTaskObjective(task), x + 14, y + 76);
    ctx.fillStyle = done ? '#9ae08a' : '#c8bda0';
    ctx.fillText(`进度 ${cur}/${task.need}` + (done ? '　✓ 已完成，可交付' : ''), x + 14, y + 98);
    ctx.fillStyle = '#f0c060';
    ctx.fillText(`赏格：银两 ${task.reward.gold} · 经验 ${task.reward.xp}`, x + 14, y + 118);
    ctx.fillStyle = '#8a8068';
    ctx.fillText(`连续完成每 ${SECT_BONUS_EVERY} 件，师尊另有嘉奖`, x + 14, y + 136);
    solidBtn(ctx, SECTTASK_BTN.guide, '指 引', '#4a7e34');
    solidBtn(ctx, SECTTASK_BTN.turnin, '交付差事', done ? '#4a7e34' : '#5a4a30');
    solidBtn(ctx, SECTTASK_BTN.giveup, '放 弃', '#6a5a3a');
  } else {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText(`师尊${sj ? sj.master : ''}差遣门下弟子历练：斩妖、寻物、拜山。`, x + 14, y + 58);
    ctx.fillStyle = '#a8956a';
    ctx.fillText(`每日可领 ${SECT_DAILY_LIMIT} 件，赏格随等级与连续件数上涨。`, x + 14, y + 78);
    if (canTake && !canTake.ok) {
      ctx.fillStyle = '#ff9a8a';
      ctx.fillText(canTake.reason, x + 14, y + 98);
    }
    solidBtn(ctx, SECTTASK_BTN.take, '领取差事', canTake && canTake.ok ? '#4a7e34' : '#5a4a30');
  }
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a8956a';
  ctx.fillText(`累计完成 ${t.total} 件 · 连续 ${t.chain} 件 · 点击空白处关闭`, x + w / 2, y + h - 7);
  ctx.textAlign = 'left';
}

// 师门追踪栏：挂在任务追踪栏下方（有常规追踪时下移一格）
export const SECT_TRACKER = { x: QUEST_TRACKER.x, y: QUEST_TRACKER.y, w: QUEST_TRACKER.w, h: 52 };
export function sectTrackerRect(withQuest) {
  return { ...SECT_TRACKER, y: QUEST_TRACKER.y + (withQuest ? QUEST_TRACKER.h + 4 : 0) };
}
/** 师门追踪栏。dest: 指引目的地（sectTaskWaypoint）；autoOn: 正在指引 */
export function drawSectTracker(ctx, hero, tasks, dest, autoOn, withQuest) {
  const task = tasks && tasks.cur;
  if (!task) return;
  const { x, y, w } = sectTrackerRect(withQuest);
  panel(ctx, x, y, w, SECT_TRACKER.h, 0.9);
  ctx.font = `10px ${FONT}`;
  ctx.fillStyle = '#e0b8f0';
  ctx.fillText('师门 · ' + String(task.title || '').replace(/^师门·/, '').slice(0, 9), x + 9, y + 16);
  ctx.font = `9px ${FONT}`;
  ctx.fillStyle = '#c8bda0';
  ctx.fillText(`进度 ${sectTaskProgress(hero, task)}/${task.need}`, x + 9, y + 30);
  ctx.fillStyle = '#7ec8a0';
  if (dest) ctx.fillText((autoOn ? '指引中▸' : '去处：') + String(dest.label).slice(0, 12), x + 9, y + 43);
  ctx.textAlign = 'right';
  ctx.fillStyle = autoOn ? '#9a8a60' : '#8ae08a';
  ctx.fillText(autoOn ? 'Esc取消' : '点击寻路', x + w - 8, y + 30);
  ctx.textAlign = 'left';
}

/* ================= v0.29.0 追加：玩法说明面板（文案见 core/guide.js） ================= */

import { GUIDE_TABS, GUIDE_COLORS, layoutGuidePage, guidePagesOf } from '../core/guide.js';

// —— 玩法说明（G.panel === 'help'）：六个页签，「装备」页签四页 ——
export const HELP_PANEL = { x: VIEW_W / 2 - 150, y: 12, w: 300, h: 360 };
// 页签：一行等宽排布
export function helpTabRect(i) {
  const n = GUIDE_TABS.length, w = 44, gap = 2;
  return { x: HELP_PANEL.x + Math.round((HELP_PANEL.w - (n * w + (n - 1) * gap)) / 2) + i * (w + gap), y: HELP_PANEL.y + 36, w, h: 20 };
}
// 内容框：文案排版基准（回归校验每一页都放得下）
export const HELP_BOX = { x: HELP_PANEL.x + 14, y: HELP_PANEL.y + 62, w: HELP_PANEL.w - 28, h: HELP_PANEL.h - 62 - 32 };
// 翻页钮（多页的页签才显示）：页脚左右两端
export const HELP_PAGE = {
  prev: { x: HELP_PANEL.x + 12, y: HELP_PANEL.y + HELP_PANEL.h - 26, w: 64, h: 18 },
  next: { x: HELP_PANEL.x + HELP_PANEL.w - 76, y: HELP_PANEL.y + HELP_PANEL.h - 26, w: 64, h: 18 },
};

/** 玩法说明面板。view: { helpTab, helpPage, mouse } */
export function drawHelpPanel(ctx, view = {}) {
  const { x, y, w, h } = HELP_PANEL;
  const tabId = GUIDE_TABS.some(t => t.id === view.helpTab) ? view.helpTab : GUIDE_TABS[0].id;
  const pages = guidePagesOf(tabId);
  const idx = Math.max(0, Math.min(view.helpPage || 0, pages.length - 1));
  const page = pages[idx];
  const mouse = view.mouse || { inside: false, x: -1, y: -1 };
  const hover = r => mouse.inside && mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h;
  panel(ctx, x, y, w, h, 0.95);
  // 标题 / 本页题名与页码
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('玩法说明', x + 14, y + 23);
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a8956a';
  ctx.fillText(pages.length > 1 ? `${page.title} · 第 ${idx + 1}/${pages.length} 页` : page.title, x + w - 14, y + 23);
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(x + 14, y + 30); ctx.lineTo(x + w - 14, y + 30); ctx.stroke();
  // 页签
  GUIDE_TABS.forEach((t, i) => {
    const b = helpTabRect(i), on = t.id === tabId;
    ctx.fillStyle = on ? 'rgba(120,84,30,0.95)' : hover(b) ? 'rgba(66,50,26,0.95)' : 'rgba(42,32,16,0.92)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = on ? '#ffe9a0' : 'rgba(201,162,39,0.6)';
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = on ? '#ffe9a0' : '#e8dcbc';
    ctx.fillText(t.label, b.x + b.w / 2, b.y + 15);
    ctx.textAlign = 'left';
  });
  // 正文：按真实字宽换行；内容框裁剪，万一超高也不会溢出面板
  const measure = (text, fs) => { ctx.font = `${fs}px ${FONT}`; return ctx.measureText(text).width; };
  const { atoms } = layoutGuidePage(page, HELP_BOX, measure);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 4, HELP_BOX.y - 2, w - 8, HELP_BOX.h + 4); ctx.clip();
  ctx.textBaseline = 'alphabetic';
  for (const a of atoms) {
    ctx.font = `${a.fs}px ${FONT}`;
    ctx.fillStyle = GUIDE_COLORS[a.color] || GUIDE_COLORS.t;
    ctx.fillText(a.text, HELP_BOX.x + a.x, HELP_BOX.y + a.y + a.fs + 2);
  }
  ctx.restore();
  // 页脚：翻页钮 + 关闭提示
  if (pages.length > 1) {
    for (const [btn, label, ok] of [[HELP_PAGE.prev, '◀ 上一页', idx > 0], [HELP_PAGE.next, '下一页 ▶', idx < pages.length - 1]]) {
      ctx.fillStyle = ok ? (hover(btn) ? '#5a4626' : 'rgba(120,84,30,0.95)') : 'rgba(42,32,16,0.92)';
      ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
      ctx.strokeStyle = ok ? 'rgba(201,162,39,0.8)' : 'rgba(201,162,39,0.3)';
      ctx.strokeRect(btn.x + 0.5, btn.y + 0.5, btn.w - 1, btn.h - 1);
      ctx.font = `10px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = ok ? '#f4df9a' : '#6e665a';
      ctx.fillText(label, btn.x + btn.w / 2, btn.y + 13);
      ctx.textAlign = 'left';
    }
  }
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a8956a';
  ctx.fillText(pages.length > 1 ? '点击空白或按 Esc 关闭' : '点击页签切换 · 点击空白或按 Esc 关闭', x + w / 2, y + h - 13);
  ctx.textAlign = 'left';
}


/* ================= v0.31.0 追加：大雁塔 · 七层镇妖面板 ================= */

import { TOWER_FLOORS, TOWER_TOTAL, towerOf, towerStatus, towerEnemyLabel, towerCrownLabel } from '../core/tower.js';

export const TOWER_PANEL = { x: VIEW_W / 2 - 152, y: 10, w: 304, h: 358 };
export const TOWER_ROW_H = 40;                        // 每层占高（含行距）
export const TOWER_ROW_TOP = TOWER_PANEL.y + 34;      // 首行顶
export function towerRowRect(i) {
  return { x: TOWER_PANEL.x + 10, y: TOWER_ROW_TOP + i * TOWER_ROW_H, w: TOWER_PANEL.w - 20, h: TOWER_ROW_H - 2 };
}
// 每层「挑战 / 再战」按钮命中区（行内右侧）
export function towerBtnRect(i) {
  const r = towerRowRect(i);
  return { x: r.x + r.w - 60, y: r.y + 9, w: 58, h: 20 };
}

/** 大雁塔面板（模态）：七层列表 —— 层名 / 守塔阵容 / 首通礼 / 挑战按钮 */
export function drawTowerPanel(ctx, hero) {
  const { x, y, w, h } = TOWER_PANEL;
  const t = towerOf(hero);
  panel(ctx, x, y, w, h, 0.95);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#f4df9a';
  ctx.fillText('大 雁 塔 · 七 层 镇 妖', x + 12, y + 21);
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = t.best >= TOWER_TOTAL ? '#f0c060' : '#a8956a';
  ctx.fillText(`已通关 ${t.best}/${TOWER_TOTAL}`, x + w - 12, y + 21);
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(110,86,40,0.7)';
  ctx.beginPath(); ctx.moveTo(x + 12, y + 27); ctx.lineTo(x + w - 12, y + 27); ctx.stroke();

  for (let i = 0; i < TOWER_TOTAL; i++) {
    const st = towerStatus(hero, i);
    const r = towerRowRect(i);
    const locked = st === 'locked';
    // 行底：当前可挑战的一层亮金边，已通关的层略暗
    ctx.fillStyle = st === 'open' ? 'rgba(120,90,40,0.30)' : (st === 'cleared' ? 'rgba(60,52,36,0.45)' : 'rgba(30,24,16,0.45)');
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = st === 'open' ? 'rgba(231,196,92,0.6)' : 'rgba(110,86,40,0.35)';
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    // 层名
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillStyle = locked ? '#77705c' : (st === 'cleared' ? '#c8b282' : '#f4df9a');
    ctx.fillText(TOWER_FLOORS[i].name, r.x + 8, r.y + 14);
    // 守塔阵容
    ctx.font = `9px ${FONT}`;
    ctx.fillStyle = locked ? '#6e665a' : '#e0d4b8';
    ctx.fillText('守塔：' + towerEnemyLabel(i), r.x + 8, r.y + 25);
    // 首通礼
    ctx.fillStyle = st === 'cleared' ? '#8a8068' : (locked ? '#6e665a' : '#f0c060');
    ctx.fillText(st === 'cleared' ? '首通礼 已领' : (locked ? '先通关上一层' : '首通礼 ' + towerCrownLabel(i)), r.x + 8, r.y + 36);
    // 右侧按钮
    const b = towerBtnRect(i);
    if (locked) {
      ctx.fillStyle = '#332c20';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = 'rgba(110,86,40,0.4)';
      ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
      ctx.font = `10px ${FONT}`;
      ctx.fillStyle = '#6e665a';
      ctx.textAlign = 'center';
      ctx.fillText('未解锁', b.x + b.w / 2, b.y + 14);
      ctx.textAlign = 'left';
    } else {
      solidBtn(ctx, b, st === 'open' ? '挑 战' : '再 战', st === 'open' ? '#4a7e34' : '#4a5a44');
    }
  }
  // 页脚提示
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a8956a';
  ctx.fillText('点「挑战」登塔 · 通关一层解锁下一层 · 已通关的层可再战', x + w / 2, y + h - 22);
  ctx.fillStyle = '#8a8068';
  ctx.fillText('首通礼每层一次 · 七层尽通「雁塔题名」· 点空白 / Esc 关闭', x + w / 2, y + h - 9);
  ctx.textAlign = 'left';
}
