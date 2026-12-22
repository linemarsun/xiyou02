// 行为逻辑：移动/碰撞/守护跟随/动画帧计算（纯逻辑，Node 可直测）

import { TILE, WALK_SPEED } from './constants.js';
import { isBlocked } from './world.js';

// 动画节奏常量：主角行走每帧 0.13s；守护步频略放慢，肢体/尾巴 1px 起伏不显抽动
export const WALK_FRAME_T = 0.13;
export const PET_FRAME_T = 0.2;
// 守护停稳去抖：短暂追上延迟目标时保持行走状态（避免 walk/idle 每几帧来回切，精灵帧乱跳像抽动）
export const FOLLOW_IDLE_HOLD = 0.26; // s，连续静止超过此时长才切回 idle
// 随行目标（v0.28.1）：目标点 = 主角「FOLLOW_DELAY_T 秒前」在轨迹上的位置（按时间线性插值）。
// 旧版取「第 N 个采样点」，而采样由主角动画计时的奇偶决定（连采两帧、停两帧成对出现），
// 目标点呈 1.6px / 3.2px 的阶梯推进；守护一旦贴到目标点（起步后很快如此），位移就成了
// 「走两帧、停两帧」的 15Hz 顿挫——相对平滑跟随的镜头即高频抖动。改为时间插值后目标点连续移动。
export const FOLLOW_DELAY_T = 0.85;   // s：随行时间延迟（96px/s 下约落后主角 82px）
export const FOLLOW_GAP = 22;         // px：守护与主角保持的最近间距（主角停下时走到身旁站定，折返迎面时让路）
export const FOLLOW_KEEP_T = 1.6;     // s：轨迹至少保留的时长（供插值回看）
const LEGACY_DELAY = 26;              // 旧调用（采样无时间戳）沿用的采样点数

export function makeActor(x, y, dir = 'down') {
  return { x, y, dir, state: 'idle', animT: 0 };
}

// 角色脚底碰撞盒：宽 10 高 6
function collides(world, x, y) {
  const hw = 5;
  const x0 = Math.floor((x - hw) / TILE), x1 = Math.floor((x + hw) / TILE);
  const y0 = Math.floor((y - 6) / TILE), y1 = Math.floor(y / TILE) - 0;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (isBlocked(world, tx, ty)) return true;
  }
  return false;
}

/** 分轴移动：撞墙时贴墙滑动 */
export function moveActor(a, vx, vy, world, dt) {
  const moving = Math.abs(vx) > 0.001 || Math.abs(vy) > 0.001;
  if (moving) {
    const len = Math.hypot(vx, vy) || 1;
    const sp = WALK_SPEED * dt;
    const dx = (vx / len) * sp, dy = (vy / len) * sp;
    if (!collides(world, a.x + dx, a.y)) a.x += dx;
    if (!collides(world, a.x, a.y + dy)) a.y += dy;
    a.x = Math.max(8, Math.min(world.w * TILE - 8, a.x));
    a.y = Math.max(14, Math.min(world.h * TILE - 2, a.y));
    a.state = 'walk';
    // 朝向：取绝对分量大的方向
    if (Math.abs(vx) > Math.abs(vy)) a.dir = vx < 0 ? 'left' : 'right';
    else a.dir = vy < 0 ? 'up' : 'down';
  } else {
    a.state = 'idle';
  }
  a.animT += dt;
  return moving;
}

// 鼠标点击移动：期望速度向量（朝目标点，接近即停）
export function seekVector(a, tx, ty, dead = 2) {
  const dx = tx - a.x, dy = ty - a.y;
  const d = Math.hypot(dx, dy);
  if (d < dead) return { vx: 0, vy: 0 };
  return { vx: dx / d, vy: dy / d };
}

/** 守护跟随：主角轨迹延迟跟随（端游守护随行手感）
 *  trail: [{x, y, t?}] 主角历史（头部最新）。带时间戳且传入 now 时按时间插值取目标点；
 *  否则退回按采样序号取点（兼容旧调用）。 */
export function makeFollower(x, y) {
  return { x, y, dir: 'down', state: 'idle', animT: 0, restT: 0, frameT: PET_FRAME_T };
}

// 轨迹采样：每移动一帧记一个带时间戳的足迹，并裁掉过旧的（保留最近 FOLLOW_KEEP_T 秒）
export function pushTrail(trail, x, y, t) {
  trail.push({ x, y, t });
  while (trail.length > 2 && trail[1].t < t - FOLLOW_KEEP_T) trail.shift();
}

// 轨迹上时刻 tt 的位置：两侧采样线性插值；早于 / 晚于轨迹范围时取端点
function trailPointAt(trail, tt) {
  const n = trail.length;
  if (tt <= trail[0].t) return trail[0];
  if (tt >= trail[n - 1].t) return trail[n - 1];
  let i = n - 2;
  while (i > 0 && trail[i].t > tt) i--;
  const a = trail[i], b = trail[i + 1];
  const f = (tt - a.t) / Math.max(1e-6, b.t - a.t);
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

export function updateFollower(pet, trail, dt, now = null, offset = null) {
  const n = trail.length;
  const timed = n > 0 && now != null && trail[n - 1].t != null;
  const hero = timed ? trail[n - 1] : null; // 主角当前位置（或停步位置）
  // 目标点：带时间戳 → 0.85 秒前所在位置（连续插值）；旧调用 → 第 N 个采样点
  // offset（v0.29.5 多守护）：在目标点叠加站位偏移，多只守护同行/驻足时错开不重叠
  const base = timed ? trailPointAt(trail, now - FOLLOW_DELAY_T)
    : n > 0 ? (n > LEGACY_DELAY ? trail[n - LEGACY_DELAY] : trail[0]) : { x: pet.x, y: pet.y };
  // 空足迹（刚进游戏 / 切图后主角还没移动）绝不叠站位偏移：此时 base 是守护自身位置，
  // 再叠 offset 会让目标点永远悬在它前方 —— 守护每帧重算目标、朝偏移方向一路走掉（v0.29.5 漂移 bug）。
  const target = offset && n > 0 ? { x: base.x + (offset.x || 0), y: base.y + (offset.y || 0) } : base;
  const dx = target.x - pet.x, dy = target.y - pet.y;
  const d = Math.hypot(dx, dy);
  // 贴速随行策略：落后远时加速收敛（≤1.5×主角速），贴近后步长 = 目标点位移本身。
  // 目标点随主角连续前移，守护贴着它走 → 每帧位移与主角同步，主角贴墙滑行（实际速度七成）时也不会
  // 「追上—停—再追」地顿挫（旧版死区 2px + 固定步长 1.6px 在主角低于满速时每 4 帧停 1 帧）。
  const speed = d > 64 ? WALK_SPEED * 1.5 : d > 26 ? WALK_SPEED * 1.15 : WALK_SPEED;
  const go = timed ? d > 0.05 : d > 2; // 旧调用沿用 2px 死区
  let moved = false, face = null;
  if (go) {
    const step = Math.min(d, speed * dt);
    const nx = pet.x + (dx / d) * step, ny = pet.y + (dy / d) * step;
    // 不往主角身上挤：主角停下时守护走到身旁 FOLLOW_GAP 处站定
    const d0 = hero ? Math.hypot(pet.x - hero.x, pet.y - hero.y) : Infinity;
    const d1 = hero ? Math.hypot(nx - hero.x, ny - hero.y) : Infinity;
    if (d1 < FOLLOW_GAP && d1 < d0) {
      // 让路：主角折返迎面走来（主角无碰撞盒）或停步后贴得太近时，沿远离方向退开到 FOLLOW_GAP
      if (d0 < FOLLOW_GAP) {
        const ux = d0 > 1e-3 ? (pet.x - hero.x) / d0 : 0, uy = d0 > 1e-3 ? (pet.y - hero.y) / d0 : 1;
        const away = Math.min(FOLLOW_GAP - d0, WALK_SPEED * dt);
        pet.x += ux * away; pet.y += uy * away;
        moved = true;
        face = Math.abs(ux) > Math.abs(uy) ? (ux < 0 ? 'left' : 'right') : (uy < 0 ? 'up' : 'down');
      }
    } else { pet.x = nx; pet.y = ny; moved = true; }
  }
  if (moved) {
    pet.state = 'walk';
    pet.restT = 0;
    if (face) pet.dir = face;
    // 朝向滞回：轴向差 >6px 才换轴，同轴内分量 ≥4px 才翻转，其余维持现向——
    // 根治近距离（斜行尤其）方向向量微差导致的每帧翻转抽动
    else {
      const ax = Math.abs(dx), ay = Math.abs(dy);
      const curAxis = (pet.dir === 'left' || pet.dir === 'right') ? 'x' : 'y';
      if (ax > ay + 6) pet.dir = dx < 0 ? 'left' : 'right';
      else if (ay > ax + 6) pet.dir = dy < 0 ? 'up' : 'down';
      else if (curAxis === 'x' && ax >= 4) pet.dir = dx < 0 ? 'left' : 'right';
      else if (curAxis === 'y' && ay >= 4) pet.dir = dy < 0 ? 'up' : 'down';
    }
  } else {
    // 停稳判定：主角仍在走时延迟目标会继续推进，restT 不断被打断，守护保持行走动画连续播放；
    // 主角真正停下后满 HOLD 才切 idle，并从呼吸相位 0 重新开始
    pet.restT = (pet.restT || 0) + dt;
    if (pet.state === 'walk' && pet.restT >= FOLLOW_IDLE_HOLD) {
      pet.state = 'idle';
      pet.animT = 0;
    }
  }
  pet.animT += dt;
}

// —— 动画帧计算 ——
const WALK_SEQ = [2, 3, 4, 5];

export function phaseFor(a) {
  if (a.state === 'walk') {
    const step = a.frameT || WALK_FRAME_T;
    return WALK_SEQ[Math.floor(a.animT / step) % 4];
  }
  return (a.animT % 1.6) < 0.8 ? 0 : 1;
}

export function dirOf(a) {
  // left/right 用 side 精灵，right 镜像
  if (a.dir === 'left' || a.dir === 'right') return 'side';
  return a.dir;
}

export function mirrored(a) {
  return a.dir === 'right';
}
