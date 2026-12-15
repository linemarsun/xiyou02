// 行为逻辑：移动/碰撞/守护跟随/动画帧计算（纯逻辑，Node 可直测）

import { TILE, WALK_SPEED } from './constants.js';
import { isBlocked } from './world.js';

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
  return { x, y, dir: 'down', state: 'idle', animT: 0 };
}

export function updateFollower(pet, trail, dt) {
  // trail: [{x,y}] 主角历史（头部最新）
  const DELAY = 26; // 延迟帧数（60fps 口径）
  const target = trail.length > DELAY ? trail[trail.length - DELAY] : (trail[0] || { x: pet.x, y: pet.y });
  const dx = target.x - pet.x, dy = target.y - pet.y;
  const d = Math.hypot(dx, dy);
  const FOLLOW_SPEED = 220; // px/s，略快于主角走路速度，保证跟得上
  if (d > 1.5) {
    const step = Math.min(d, FOLLOW_SPEED * dt);
    pet.x += (dx / d) * step;
    pet.y += (dy / d) * step;
    pet.state = d > 3 ? 'walk' : 'idle';
    if (Math.abs(dx) > Math.abs(dy)) pet.dir = dx < 0 ? 'left' : 'right';
    else pet.dir = dy < 0 ? 'up' : 'down';
  } else {
    pet.state = 'idle';
    pet.dir = pet.dir; // 保持
  }
  pet.animT += dt;
}

// —— 动画帧计算 ——
const WALK_SEQ = [2, 3, 4, 5];

export function phaseFor(a) {
  if (a.state === 'walk') {
    return WALK_SEQ[Math.floor(a.animT / 0.13) % 4];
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
