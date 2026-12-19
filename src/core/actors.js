// 行为逻辑：移动/碰撞/守护跟随/动画帧计算（纯逻辑，Node 可直测）

import { TILE, WALK_SPEED } from './constants.js';
import { isBlocked } from './world.js';

// 动画节奏常量：主角行走每帧 0.13s；守护步频略放慢，肢体/尾巴 1px 起伏不显抽动
export const WALK_FRAME_T = 0.13;
export const PET_FRAME_T = 0.2;
// 守护停稳去抖：短暂追上延迟目标时保持行走状态（避免 walk/idle 每几帧来回切，精灵帧乱跳像抽动）
export const FOLLOW_IDLE_HOLD = 0.26; // s，连续静止超过此时长才切回 idle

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

/** 守护跟随：主角轨迹延迟跟随（端游守护随行手感） */
export function makeFollower(x, y) {
  return { x, y, dir: 'down', state: 'idle', animT: 0, restT: 0, frameT: PET_FRAME_T };
}

export function updateFollower(pet, trail, dt) {
  // trail: [{x,y}] 主角历史（头部最新，每 2 帧采样一次）
  const DELAY = 26; // 采样点数（×2 帧 ≈ 0.87s 随行延迟）
  const target = trail.length > DELAY ? trail[trail.length - DELAY] : (trail[0] || { x: pet.x, y: pet.y });
  const dx = target.x - pet.x, dy = target.y - pet.y;
  const d = Math.hypot(dx, dy);
  // 贴速随行策略：落后远时加速收敛（≤1.5×主角速），贴近后贴主角速匀速随行。
  // 主角匀速走时 target 也以同速前移，贴速段相对静止 → 距离守恒 → 守护匀速平滑行走，
  // 根治旧版"高速冲刺 → 越过目标点 → 回摆"的高频抽动。
  const speed = d > 64 ? WALK_SPEED * 1.5 : d > 26 ? WALK_SPEED * 1.15 : WALK_SPEED;
  if (d > 2) {
    const step = Math.min(d, speed * dt);
    pet.x += (dx / d) * step;
    pet.y += (dy / d) * step;
    pet.state = 'walk';
    pet.restT = 0;
    // 朝向滞回：轴向差 >6px 才换轴，同轴内分量 ≥4px 才翻转，其余维持现向——
    // 根治近距离（斜行尤其）方向向量微差导致的每帧翻转抽动
    const ax = Math.abs(dx), ay = Math.abs(dy);
    const curAxis = (pet.dir === 'left' || pet.dir === 'right') ? 'x' : 'y';
    if (ax > ay + 6) pet.dir = dx < 0 ? 'left' : 'right';
    else if (ay > ax + 6) pet.dir = dy < 0 ? 'up' : 'down';
    else if (curAxis === 'x' && ax >= 4) pet.dir = dx < 0 ? 'left' : 'right';
    else if (curAxis === 'y' && ay >= 4) pet.dir = dy < 0 ? 'up' : 'down';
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
