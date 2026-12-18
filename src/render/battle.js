// 回合制战斗场景渲染 —— 大话式横版对峙：我方左、敌方右，底部命令菜单
// 与 core/battle.js 的状态机配合：命令菜单/目标选择命中区导出给 main.js。

import { VIEW_W, VIEW_H, PAL } from '../core/constants.js';
import { SKILL, ITEMS } from '../core/battle.js';
import { drawVignette } from './game.js';

// 单位站位（战斗画面坐标，绘制锚点 = 底部中心）
export function unitPos(B, unit) {
  const idx = B.units.indexOf(unit);
  if (unit.side === 'ally') {
    return idx === 0 ? { x: 150, y: 268 } : { x: 82, y: 302 };
  }
  const enemyIdx = B.units.filter(u => u.side === 'enemy').indexOf(unit);
  const spots = [{ x: 372, y: 210 }, { x: 436, y: 258 }, { x: 340, y: 158 }];
  return spots[enemyIdx] || spots[0];
}

// 精灵缩放（整数倍保持像素感）
const SCALE = 2;

// 单位绘制尺寸（按精灵）
function unitDrawSize(unit, S) {
  let cv;
  if (unit.side === 'ally') cv = unit.sprite === 'hero' ? S.hero['down0'] : S.pet['down0'];
  else cv = S.monsters[unit.sprite];
  const sc = unit.boss ? 2.6 : 2;
  return { cv, w: cv.width * sc, h: cv.height * sc };
}

// —— 底部命令菜单 ——
export const BATTLE_MENU = { x: VIEW_W / 2 - 238, y: VIEW_H - 66, w: 476, h: 60, btns: [] };
{
  const defs = [
    { id: 'attack', label: '攻击' },
    { id: 'skill', label: '技能' },
    { id: 'item', label: '道具' },
    { id: 'guard', label: '防御' },
    { id: 'capture', label: '捕捉' },
    { id: 'flee', label: '逃跑' },
  ];
  defs.forEach((d, i) => {
    BATTLE_MENU.btns.push({ ...d, x: BATTLE_MENU.x + 10 + i * 76, y: BATTLE_MENU.y + 26, w: 70, h: 26 });
  });
}

// 命中：敌人单位（用于目标选择）
export function hitEnemy(B, mx, my, S) {
  for (const u of B.units) {
    if (u.side !== 'enemy' || !u.alive) continue;
    const p = unitPos(B, u);
    const { w, h } = unitDrawSize(u, S);
    if (mx >= p.x - w / 2 - 4 && mx <= p.x + w / 2 + 4 && my >= p.y - h - 8 && my <= p.y + 6) return u;
  }
  return null;
}

/** 主战斗绘制。G: {battle, sprites, mouse, time} */
export function drawBattle(ctx, G) {
  const { battle: B, sprites: S, mouse, time } = G;
  const groundY = 320;

  // 1) 天空渐变（分段色带模拟）
  const sky = ctx.createLinearGradient(0, 0, 0, 160);
  sky.addColorStop(0, '#1f2a44');
  sky.addColorStop(0.55, '#3a4a66');
  sky.addColorStop(1, '#7a8ba0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 160);
  ctx.fillStyle = 'rgba(215,150,90,0.16)';
  ctx.fillRect(0, 118, VIEW_W, 42);
  // 云
  ctx.fillStyle = 'rgba(240,238,230,0.55)';
  for (const [cx, cy, cw] of [[70, 92, 60], [200, 70, 80], [400, 34, 50], [310, 100, 44]]) {
    ctx.fillRect(cx, cy, cw, 8);
    ctx.fillRect(cx + 8, cy - 5, cw - 20, 5);
  }
  // 远山（两层）
  ctx.fillStyle = '#4a5568';
  for (const [mx, mw, mh] of [[0, 140, 60], [120, 110, 84], [260, 150, 66], [390, 130, 88]]) {
    ctx.beginPath();
    ctx.moveTo(mx - 10, 160); ctx.lineTo(mx + mw / 2, 160 - mh); ctx.lineTo(mx + mw + 10, 160);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#5a6878';
  for (const [mx, mw, mh] of [[40, 120, 40], [220, 140, 52], [380, 110, 44]]) {
    ctx.beginPath();
    ctx.moveTo(mx - 10, 160); ctx.lineTo(mx + mw / 2, 160 - mh); ctx.lineTo(mx + mw + 10, 160);
    ctx.closePath(); ctx.fill();
  }
  // 暖阳（长安落日意象）
  ctx.fillStyle = 'rgba(255,196,120,0.5)';
  ctx.beginPath(); ctx.arc(452, 132, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,224,160,0.65)';
  ctx.beginPath(); ctx.arc(452, 132, 9, 0, Math.PI * 2); ctx.fill();
  // 远处宝塔剪影
  ctx.fillStyle = '#424e60';
  ctx.fillRect(326, 116, 22, 44);
  ctx.fillRect(322, 132, 30, 4);
  ctx.fillRect(320, 140, 34, 4);
  ctx.fillRect(324, 124, 26, 4);
  ctx.fillRect(333, 108, 8, 8);
  ctx.fillRect(335, 102, 4, 6);
  // 地平线树带
  ctx.fillStyle = '#37452c';
  ctx.fillRect(0, 154, VIEW_W, 6);
  for (let i = 0; i < 22; i++) {
    const tx = i * 24 + (i % 3) * 7;
    ctx.fillRect(tx, 148 + (i % 4), 14, 6);
  }
  // 地面
  const ground = ctx.createLinearGradient(0, 160, 0, VIEW_H);
  ground.addColorStop(0, '#5a7a3e');
  ground.addColorStop(0.5, '#4a6634');
  ground.addColorStop(1, '#38502a');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 160, VIEW_W, VIEW_H - 160);
  // 地面草簇纹理
  ctx.fillStyle = 'rgba(120,150,80,0.4)';
  for (let i = 0; i < 40; i++) {
    const gx = (i * 53 + (i % 7) * 31) % VIEW_W, gy = 170 + (i * 37) % 150;
    ctx.fillRect(gx, gy, 3, 2);
  }
  // 阵营地台（我方亮 / 敌方暗）
  ctx.fillStyle = 'rgba(240,255,220,0.07)';
  ctx.beginPath(); ctx.ellipse(140, 292, 122, 48, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(90,30,10,0.10)';
  ctx.beginPath(); ctx.ellipse(380, 230, 112, 44, 0, 0, Math.PI * 2); ctx.fill();
  // 地面碎石与草簇第二层（确定性散布， richer 质感）
  for (let i = 0; i < 18; i++) {
    const gx = (i * 89 + 41) % VIEW_W, gy = 168 + (i * 61) % 148;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(150,150,140,0.5)' : 'rgba(30,46,20,0.4)';
    ctx.fillRect(gx, gy, 2, 1);
    if (i % 4 === 0) { ctx.fillRect(gx + 2, gy + 1, 1, 2); }
  }
  // 阵营边缘石板描边（古战场圈地感）
  ctx.strokeStyle = 'rgba(180,170,150,0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(140, 292, 122, 48, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(380, 230, 112, 44, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1;
  // 站位阴影
  for (const u of B.units) {
    if (!u.alive) continue;
    const p = unitPos(B, u);
    const { w } = unitDrawSize(u, S);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 3, w / 2.4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2) 单位（y 大者后画）
  const sorted = [...B.units].sort((a, b) => unitPos(B, a).y - unitPos(B, b).y);
  for (const u of sorted) {
    if (!u.alive) continue;
    const p = unitPos(B, u);
    const { cv, w, h } = unitDrawSize(u, S);
    // idle 呼吸浮动（敌人随机相位）
    const bob = u.side === 'enemy' ? Math.round(Math.sin(time * 3 + p.x) * 2) : Math.round(Math.sin(time * 2.2) * 1);
    // 动作偏移：攻击突进（朝目标冲出再收回）/ 技能跃斩（小跳）
    let ox = 0, oy = 0;
    if (u.act) {
      const tp = B.units[u.act.to] ? unitPos(B, B.units[u.act.to]) : p;
      const k = Math.sin(Math.PI * (u.act.t / u.act.dur));
      if (u.act.kind === 'attack') {
        const vx = tp.x - p.x, vy = (tp.y - p.y) * 0.35;
        const vd = Math.hypot(vx, vy) || 1;
        ox = (vx / vd) * 26 * k; oy = (vy / vd) * 26 * k - 2 * k;
      } else if (u.act.kind === 'skill') {
        oy = -11 * k;
      }
    }
    const dx = Math.round(p.x - w / 2 + ox), dy = Math.round(p.y - h + bob + oy);
    ctx.drawImage(cv, dx, dy, w, h);
    // 行动指示箭头（指挥阶段 = 主角回合）
    if (B.phase === 'command' && u.side === 'ally' && u === B.units[0]) {
      const ay = dy - 10 + Math.round(Math.sin(time * 5) * 2);
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(p.x - 5, ay - 7); ctx.lineTo(p.x + 5, ay - 7); ctx.lineTo(p.x, ay);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,80,10,0.7)';
      ctx.stroke();
    }
    // 受击闪白
    if (u.flash > 0) {
      ctx.globalAlpha = Math.min(0.75, u.flash * 2.4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dx, dy, w, h);
      ctx.globalAlpha = 1;
    }
    // 目标高亮（targeting 模式下 hover 敌人）
    if (G.targeting && u.side === 'enemy' && mouse.inside) {
      const hover = hitEnemy(B, mouse.x, mouse.y, S);
      if (hover === u) {
        ctx.strokeStyle = '#f4df9a';
        ctx.lineWidth = 1;
        ctx.strokeRect(dx - 2.5, dy - 2.5, w + 5, h + 5);
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(dx - 5.5, dy - 5.5, w + 11, h + 11);
        ctx.setLineDash([]);
      }
    }
    // 名牌 + 血条
    ctx.font = '10px "KaiTi", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillText(`${u.name} Lv.${u.lv}`, p.x + 1, p.y - h - 16 + 1);
    ctx.fillStyle = u.side === 'enemy' ? '#ff9a8a' : '#f4df9a';
    ctx.fillText(`${u.name} Lv.${u.lv}`, p.x, p.y - h - 16);
    // 血条
    const bw = 46, bx = p.x - bw / 2, by = p.y - h - 12;
    ctx.fillStyle = '#1a0e0a';
    ctx.fillRect(bx, by, bw, 5);
    ctx.fillStyle = u.side === 'enemy' ? '#c04a3a' : '#4aa85a';
    ctx.fillRect(bx + 1, by + 1, Math.round((bw - 2) * Math.max(0, u.hp / u.maxHp)), 3);
    ctx.textAlign = 'left';
  }

  // 2.5) 动作特效：技能斩光 / 捕捉绳索
  for (const e of B.fx || []) {
    const a = B.units[e.from], b = B.units[e.to];
    if (!a || !b) continue;
    const pa = unitPos(B, a), pb = unitPos(B, b);
    const k = Math.sin(Math.PI * (e.t / e.dur));
    if (e.kind === 'slash') {
      ctx.save();
      ctx.translate(pb.x, pb.y - 26);
      if (pb.x <= pa.x) ctx.rotate(Math.PI); // 朝向攻击者
      ctx.strokeStyle = `rgba(255,233,168,${(0.9 * k).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 26, -1.15, 1.15); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${(0.75 * k).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 30, -0.95, 0.95); ctx.stroke();
      ctx.restore();
    } else if (e.kind === 'rope') {
      const ax2 = pa.x + (pb.x > pa.x ? 20 : -20), ay2 = pa.y - 30;
      const bx2 = pb.x, by2 = pb.y - 14;
      ctx.strokeStyle = `rgba(201,162,39,${(0.85 * k).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax2, ay2);
      ctx.quadraticCurveTo((ax2 + bx2) / 2, (ay2 + by2) / 2 + 14, bx2, by2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,220,130,${(0.9 * k).toFixed(3)})`;
      ctx.beginPath(); ctx.ellipse(bx2, by2, 9, 5, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // 3) 飘字（伤害/恢复）
  for (const f of B.floats) {
    const u = B.units[f.unit];
    if (!u) continue;
    const p = unitPos(B, u);
    const { h } = unitDrawSize(u, S);
    const alpha = Math.max(0, 1 - f.t / 1.1);
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 13px "KaiTi", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(f.text, p.x + 1, p.y - h - 22 - f.t * 26 + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, p.x, p.y - h - 22 - f.t * 26);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  // 4) 左上战报（高度随条目自适应）
  const logs = B.log.slice(-4);
  panelB(ctx, 6, 6, 276, 12 * logs.length + 8, 0.5);
  ctx.font = '10px "KaiTi", "SimSun", serif';
  logs.forEach((t, i) => {
    ctx.fillStyle = i === logs.length - 1 ? '#f4df9a' : '#b0a080';
    ctx.fillText(t.slice(0, 25), 12, 19 + i * 12);
  });

  // 5) 回合数（右上）
  ctx.font = '11px "KaiTi", "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8ccb0';
  ctx.fillText(`第 ${B.round} 回合`, VIEW_W - 60, 18);
  ctx.textAlign = 'left';

  // 6) 命令菜单 / 结果覆盖层
  if (B.phase === 'command') {
    panelB(ctx, BATTLE_MENU.x, BATTLE_MENU.y, BATTLE_MENU.w, BATTLE_MENU.h, 0.86);
    // 提示行
    ctx.font = '10px "KaiTi", "SimSun", serif';
    ctx.fillStyle = G.targeting ? '#f4df9a' : '#9a8452';
    ctx.fillText(G.targeting ? (G.targeting === 'capture' ? '请点击要捕捉的妖物（残血更容易收服）……' : '请点击要攻击的敌人……') : `${G.heroName} 的回合，请下达指令`, BATTLE_MENU.x + 10, BATTLE_MENU.y + 17);
    // MP 提示
    const heroU = B.units[0];
    ctx.fillStyle = '#8ab8ff';
    ctx.textAlign = 'right';
    ctx.fillText(`MP ${heroU.mp}/${heroU.maxMp}`, BATTLE_MENU.x + BATTLE_MENU.w - 10, BATTLE_MENU.y + 17);
    ctx.textAlign = 'left';
    for (const b of BATTLE_MENU.btns) {
      const hover = mouse.inside && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
      ctx.fillStyle = hover ? 'rgba(74,56,24,0.95)' : 'rgba(44,33,21,0.92)';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = 'rgba(255,236,170,0.16)';
      ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(b.x + 1, b.y + b.h - 2, b.w - 2, 1);
      ctx.strokeStyle = hover ? '#ffe9a0' : PAL.uiBorder;
      ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
      ctx.font = '11px "KaiTi", "SimSun", serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = hover ? '#ffe9a0' : '#e8dcc0';
      let label = b.label;
      if (b.id === 'skill') label = `技能(${SKILL.mp}蓝)`;
      if (b.id === 'item') label = `金创药×${(G.items && G.items['金创药']) || 0}`;
      ctx.fillText(label, b.x + b.w / 2, b.y + 17);
      ctx.textAlign = 'left';
    }
  } else if (B.phase === 'win' || B.phase === 'lose' || B.phase === 'fled') {
    ctx.fillStyle = 'rgba(8,6,4,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // 结算横幅面板（双线金边 + 角钉，与 HUD 风格统一）
    const bx = VIEW_W / 2 - 116, by = 108, bw = 232, bh = 124;
    panelB(ctx, bx, by, bw, bh, 0.92);
    // 顶部装饰线与菱形饰钉
    ctx.strokeStyle = 'rgba(201,162,39,0.5)';
    ctx.beginPath(); ctx.moveTo(bx + 16, by + 34); ctx.lineTo(bx + bw - 16, by + 34); ctx.stroke();
    ctx.fillStyle = '#e8c96a';
    for (const dx of [bx + 13, bx + bw - 15]) {
      ctx.beginPath(); ctx.moveTo(dx, by + 30); ctx.lineTo(dx + 3, by + 34); ctx.lineTo(dx, by + 38); ctx.lineTo(dx - 3, by + 34); ctx.closePath(); ctx.fill();
    }
    const msg = B.phase === 'win' ? '战斗胜利' : B.phase === 'lose' ? '我方溃败' : '成功脱离';
    ctx.font = 'bold 24px "KaiTi", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(msg, VIEW_W / 2 + 1, by + 29 + 1);
    ctx.fillStyle = B.phase === 'win' ? '#f4df9a' : B.phase === 'lose' ? '#e06a55' : '#8ae08a';
    ctx.fillText(msg, VIEW_W / 2, by + 29);
    if (B.phase === 'win') {
      ctx.font = '13px "KaiTi", "SimSun", serif';
      ctx.fillStyle = '#e8dcc0';
      ctx.fillText(`获得经验 ${B.rewards.xp} · 银两 ${B.rewards.gold} 文`, VIEW_W / 2, by + 58);
      if (B.captured) {
        ctx.fillStyle = '#8ae08a';
        ctx.fillText(`收服 ${B.captured.name}（Lv.${B.captured.lv}）！`, VIEW_W / 2, by + 78);
      }
    } else if (B.phase === 'lose') {
      ctx.font = '13px "KaiTi", "SimSun", serif';
      ctx.fillStyle = '#b0a080';
      ctx.fillText('你在长安客栈中醒来，气血减半……', VIEW_W / 2, by + 58);
    }
    ctx.font = '11px "KaiTi", "SimSun", serif';
    ctx.fillStyle = '#9a8452';
    ctx.fillText('— 点击任意处继续 —', VIEW_W / 2, by + bh - 12);
    ctx.textAlign = 'left';
  }
  // 全屏暗角（实时渐变，高分屏下平滑）
  drawVignette(ctx);

}

// 局部面板底（战斗场景内，不与 ui.js panel 重复导出）
function panelB(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(16,12,8,${alpha})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PAL.uiBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(201,162,39,0.35)';
  ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
}
