// 剑侠客像素画师 —— 大话西游3 端游第一人气角色
// 写实比例（22×48，约 1:4 头身、肩宽于头，非 Q 版），白衣束发、额束红带、背负长剑。
// 纯函数输出 rects，dir: down|up|side（left；right 由镜像生成），phase 0-5（0/1 idle 呼吸，2-5 walk 相位）。

import { R, merge, offset } from './pixel.js';
import { PAL } from './constants.js';

export const HERO_W = 22;
export const HERO_H = 48;

// —— 头部（含发/发带/脸）：宽 12（x5-16），高 14（y0-13），明显窄于肩 ——
function head(dir, lift, C) {
  const o = [];
  if (dir === 'down') {
    // 发顶三层收放
    o.push(R(7, 0, 8, 1, C.hair));
    o.push(R(6, 1, 10, 1, C.hair));
    o.push(R(5, 2, 12, 3, C.hair));
    o.push(R(7, 0, 3, 1, C.hairHi)); // 顶光
    o.push(R(9, 2, 2, 2, C.hairHi));
    // 额束红带
    o.push(R(5, 4, 12, 1, C.bandRed));
    o.push(R(5, 5, 12, 1, C.bandRedDark));
    // 脸（9 宽）
    o.push(R(7, 6, 9, 7, C.skin));
    o.push(R(5, 5, 2, 4, C.hair), R(15, 5, 2, 4, C.hair)); // 鬓角
    o.push(R(8, 13, 7, 1, C.skinDark)); // 下巴
    // 眉眼（1×2 竖瞳）
    o.push(R(8, 8, 2, 1, C.skinDark), R(12, 8, 2, 1, C.skinDark)); // 眉
    o.push(R(8, 9, 1, 2, C.eye), R(13, 9, 1, 2, C.eye));
    // 鼻
    o.push(R(11, 11, 1, 1, C.skinDark));
  } else if (dir === 'up') {
    o.push(R(7, 0, 8, 1, C.hair));
    o.push(R(6, 1, 10, 1, C.hair));
    o.push(R(5, 2, 12, 4, C.hair));
    o.push(R(7, 0, 3, 1, C.hairHi));
    o.push(R(9, 2, 2, 2, C.hairHi));
    o.push(R(5, 5, 12, 2, C.bandRed)); // 脑后带
    o.push(R(10, 6, 2, 4, C.bandRed)); // 结带垂下
    o.push(R(10, 10, 2, 1, C.bandRedDark));
    o.push(R(5, 6, 1, 4, C.hair), R(16, 6, 1, 4, C.hair));
  } else {
    // side（朝左）
    o.push(R(6, 0, 8, 1, C.hair));
    o.push(R(5, 1, 10, 1, C.hair));
    o.push(R(4, 2, 11, 3, C.hair));
    o.push(R(7, 0, 3, 1, C.hairHi));
    o.push(R(4, 4, 11, 1, C.bandRed));
    o.push(R(3, 4, 2, 6, C.bandRed)); // 脑后带结
    o.push(R(3, 10, 2, 1, C.bandRedDark));
    o.push(R(4, 5, 3, 5, C.hair)); // 脑后发
    // 侧脸（x8-15）
    o.push(R(8, 6, 8, 7, C.skin));
    o.push(R(15, 8, 1, 2, C.skin)); // 鼻
    o.push(R(8, 13, 6, 1, C.skinDark));
    o.push(R(11, 9, 1, 2, C.eye)); // 单眼
    o.push(R(10, 8, 3, 1, C.skinDark)); // 眉
  }
  return offset(o, 0, lift);
}

// —— 背负长剑 ——
function sword(dir, C) {
  const o = [];
  if (dir === 'down') {
    // 左肩后露金柄与红缨
    o.push(R(3, 11, 1, 3, C.tassel));
    o.push(R(2, 13, 2, 5, C.hiltGold));
    o.push(R(1, 16, 3, 1, C.hiltGold));
    o.push(R(3, 18, 1, 7, C.sheathDark));
  } else if (dir === 'up') {
    // 背面竖剑全露
    o.push(R(10, 0, 2, 5, C.hiltGold));
    o.push(R(9, 4, 4, 1, C.hiltGold));
    o.push(R(10, 5, 2, 23, C.sheath));
    o.push(R(10, 5, 1, 23, C.sheathDark));
    o.push(R(10, 14, 2, 1, C.hiltGold)); // 鞘扣
    o.push(R(10, 28, 2, 2, C.sheathDark)); // 鞘尖
  } else {
    // side 斜背（朝左：柄在右上，鞘尖在左腰）
    o.push(R(13, 5, 2, 4, C.hiltGold));
    o.push(R(12, 4, 3, 1, C.hiltGold));
    o.push(R(1, 8, 1, 2, C.tassel));
    o.push(R(12, 9, 3, 6, C.sheath));
    o.push(R(10, 14, 3, 6, C.sheath));
    o.push(R(8, 19, 3, 6, C.sheath));
    o.push(R(6, 24, 3, 4, C.sheath));
    o.push(R(6, 27, 3, 1, C.sheathDark));
    // 鞘沿暗线
    o.push(R(14, 9, 1, 6, C.sheathDark));
    o.push(R(12, 14, 1, 6, C.sheathDark));
    o.push(R(10, 19, 1, 6, C.sheathDark));
  }
  return o;
}

// —— 躯干（袍 + 臂 + 腰带 + 下摆）：肩宽 16 > 头宽 12，显挺拔 ——
function torso(dir, swing, C) {
  const o = [];
  const armLift = swing;
  if (dir === 'down' || dir === 'up') {
    o.push(R(9, 14, 4, 1, C.skinDark)); // 脖
    o.push(R(3, 15, 16, 2, C.robe)); // 肩线
    o.push(R(4, 17, 14, 9, C.robe)); // 身
    o.push(R(16, 17, 2, 9, C.robeDark)); // 右侧暗
    o.push(R(4, 17, 1, 9, C.robeDark));
    // 下摆展开
    o.push(R(3, 26, 16, 4, C.robe));
    o.push(R(2, 29, 18, 4, C.robe));
    o.push(R(2, 33, 18, 1, C.robeDark)); // 摆缘
    o.push(R(17, 26, 2, 4, C.robeDark));
    // 腰带
    o.push(R(4, 24, 14, 2, C.beltBlue));
    o.push(R(4, 24, 14, 1, C.beltBlueHi));
    o.push(R(10, 24, 2, 2, C.hiltGold)); // 带扣
    // 两袖（走路前后摆）
    o.push(R(2, 16 - armLift, 3, 9 + armLift, C.robe)); // 左袖
    o.push(R(17, 16 + armLift, 3, 9 - armLift, C.robe)); // 右袖
    o.push(R(2, 25 + armLift, 2, 2, C.skin)); // 左手
    o.push(R(18, 25 - armLift, 2, 2, C.skin)); // 右手
    o.push(R(2, 16 - armLift, 3, 1, C.robeDark), R(17, 16 + armLift, 3, 1, C.robeDark));
  } else {
    // side 躯干（朝左，窄 10）
    o.push(R(9, 14, 3, 1, C.skinDark));
    o.push(R(6, 15, 11, 2, C.robe));
    o.push(R(6, 17, 11, 9, C.robe));
    o.push(R(6, 17, 2, 9, C.robeDark)); // 背部暗
    o.push(R(14, 17, 3, 9, C.robe));
    // 下摆（前摆微翘）
    o.push(R(5, 26, 12, 3, C.robe));
    o.push(R(4, 29, 13, 4, C.robe));
    o.push(R(15, 26, 2, 4, C.robe)); // 前摆
    o.push(R(4, 33, 13, 1, C.robeDark));
    // 腰带
    o.push(R(6, 24, 11, 2, C.beltBlue));
    o.push(R(6, 24, 11, 1, C.beltBlueHi));
    // 单臂可见（摆动）
    o.push(R(7, 16 + armLift, 3, 8 - armLift, C.robe));
    o.push(R(7, 24 + armLift, 3, 2, C.skin));
    o.push(R(7, 16 + armLift, 1, 8 - armLift, C.robeDark));
  }
  return o;
}

// —— 腿与靴（y34-47，长腿显高）——
function legs(dir, legPhase, C) {
  const o = [];
  const trouser = '#3e3e46';
  const trouserDark = '#2e2e36';
  if (dir === 'down' || dir === 'up') {
    if (legPhase === 0) {
      // 左腿直撑、右腿抬起
      o.push(R(8, 34, 3, 11, trouser), R(7, 44, 4, 4, C.boot), R(7, 44, 4, 1, C.bootHi));
      o.push(R(12, 34, 3, 6, trouserDark), R(12, 40, 4, 3, C.boot), R(12, 40, 4, 1, C.bootHi));
    } else if (legPhase === 2) {
      o.push(R(8, 34, 3, 6, trouser), R(7, 40, 4, 3, C.boot), R(7, 40, 4, 1, C.bootHi));
      o.push(R(12, 34, 3, 11, trouserDark), R(12, 44, 4, 4, C.boot), R(12, 44, 1, 4, C.bootHi));
    } else {
      o.push(R(8, 34, 3, 10, trouser), R(7, 43, 4, 3, C.boot), R(7, 43, 4, 1, C.bootHi));
      o.push(R(12, 34, 3, 10, trouserDark), R(12, 43, 4, 3, C.boot), R(12, 43, 1, 3, C.bootHi));
    }
  } else {
    // side：前后交错
    if (legPhase === 0) {
      o.push(R(10, 34, 3, 11, trouser), R(11, 44, 4, 4, C.boot), R(11, 44, 4, 1, C.bootHi));
      o.push(R(6, 34, 3, 7, trouserDark), R(5, 40, 3, 4, C.boot), R(5, 40, 3, 1, C.bootHi));
    } else if (legPhase === 2) {
      o.push(R(6, 34, 3, 11, trouserDark), R(4, 44, 4, 4, C.boot), R(4, 44, 4, 1, C.bootHi));
      o.push(R(10, 34, 3, 7, trouser), R(12, 40, 3, 4, C.boot), R(12, 40, 3, 1, C.bootHi));
    } else {
      o.push(R(9, 34, 3, 10, trouser), R(9, 43, 4, 3, C.boot), R(9, 43, 4, 1, C.bootHi));
      o.push(R(6, 34, 3, 10, trouserDark), R(5, 43, 3, 3, C.boot), R(5, 43, 3, 1, C.bootHi));
    }
  }
  return o;
}

const PHASE_LEG = { 0: null, 1: null, 2: 0, 3: 1, 4: 2, 5: 3 };

/**
 * 绘制一帧剑侠客
 * @param {string} dir down|up|side
 * @param {number} phase 0-5
 * @param {object} ov 换装覆盖色（守门兵/货郎等 NPC 复用骨架）
 * @returns rects[]
 */
export function paintHero(dir, phase, ov = {}) {
  const C = Object.assign({}, PAL, ov);
  const lift = phase === 1 ? -1 : 0; // 呼吸
  const swing = [0, 0, 0, 0, 1, -1][phase] ?? 0; // 臂摆
  const legPhase = PHASE_LEG[phase] ?? 1;
  const rects = merge(
    sword(dir, C),
    legs(dir, legPhase, C),
    torso(dir, swing, C),
    head(dir, lift, C)
  );
  return rects;
}

// 命名帧表（供缓存与回归遍历）
export const HERO_DIRS = ['down', 'up', 'side'];
export const HERO_PHASES = [0, 1, 2, 3, 4, 5];
