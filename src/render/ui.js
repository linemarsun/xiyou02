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
  ctx.fillStyle = `rgba(16,12,8,${alpha})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PAL.uiBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(201,162,39,0.35)';
  ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
}

function bar(ctx, x, y, w, h, color, bg, ratio, label) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, ratio))), h);
  ctx.strokeStyle = '#000';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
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
  ctx.fillText('长 安 城', mx + 52, my + 14);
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
  ctx.fillText('— 长 安 城 —', VIEW_W / 2 + 1, 17);
  ctx.fillStyle = '#e8dcbc';
  ctx.fillText('— 长 安 城 —', VIEW_W / 2, 16);
  ctx.textAlign = 'left';

  /* 底部操作栏 */
  const AB = ACTION_BAR;
  panel(ctx, AB.x, AB.y, AB.w, AB.h, 0.92);
  ctx.font = '9px "KaiTi", "SimSun", serif';
  for (const b of AB.btns) {
    const hov = hoverBtn === b.id;
    ctx.fillStyle = hov ? '#3a2c14' : '#241a10';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = hov ? PAL.uiBorderHi : PAL.uiBorder;
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    // 图标
    for (const r of paintIcon(b.id)) {
      ctx.fillStyle = r.c;
      ctx.fillRect(b.x + 15 + r.x - 5, b.y + 3 + r.y, r.w, r.h);
    }
    ctx.fillStyle = hov ? '#ffe9a0' : PAL.uiText;
    ctx.fillText(b.label, b.x + 13, b.y + 22);
  }

  /* 左下：聊天/系统消息（不压底部操作栏） */
  const cx = 4, cy = VIEW_H - 106, cw = 216, ch = 62;
  ctx.fillStyle = 'rgba(10,8,6,0.5)';
  ctx.fillRect(cx, cy, cw, ch);
  ctx.strokeStyle = 'rgba(110,86,40,0.6)';
  ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);
  ctx.font = '9px "KaiTi", "SimSun", serif';
  chat.slice(-4).forEach((m, i) => {
    ctx.fillStyle = m.color || '#d8ccb0';
    ctx.fillText(m.text, cx + 6, cy + 14 + i * 14);
  });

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
