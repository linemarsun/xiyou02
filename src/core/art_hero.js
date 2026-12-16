// 剑侠客像素画师 v2 —— 大话西游3 端游第一人气角色（精修重绘版）
// 写实比例 22×48（约 1:4 头身、肩宽于头，非 Q 版），白衣束发、金冠束发、额束红带、背负长剑。
// 手法：每部件三阶色（亮/基/暗）、明暗交界 dither、selective outline 外轮廓、衣袍褶皱与锯齿下摆。
// 纯函数输出 rects，dir: down|up|side（left；right 由镜像生成），phase 0-5（0/1 idle 呼吸，2-5 walk 相位）。
// 换装覆盖 key 与 v1 兼容：hair/hairHi/skin/skinDark/eye/bandRed/bandRedDark/robe/robeDark/beltBlue/beltBlueHi/boot/bootHi/hiltGold/sheath/sheathDark/tassel

import { R, merge, offset } from './pixel.js';
import { PAL } from './constants.js';

export const HERO_W = 22;
export const HERO_H = 48;

// 通用轮廓/细节色
const OUT = '#221a14';          // selective outline（发缘/衣缘/靴底）
const lip = '#b8685a';          // 唇
const trouser = '#43434d';
const trouserDark = '#303039';
const trouserHi = '#565660';
const wrapDark = '#2a2a32';     // 绑腿

// —— 头部：宽 12（x5-16），高 14（y0-13）——
function head(dir, lift, C) {
  const o = [];
  if (dir === 'down') {
    // 发冠（金冠）
    o.push(R(9, 0, 4, 1, C.hiltGold));
    o.push(R(9, 0, 1, 1, '#f4e0a0'));
    // 发：三层收放 + 外轮廓
    o.push(R(6, 1, 10, 1, C.hair), R(5, 2, 12, 2, C.hair), R(5, 4, 12, 1, C.hair));
    o.push(R(7, 1, 4, 1, C.hairHi));            // 顶光束
    o.push(R(9, 2, 2, 2, C.hairHi), R(7, 3, 1, 1, C.hairHi));
    o.push(R(5, 1, 1, 3, OUT), R(16, 1, 1, 3, OUT));   // 发缘轮廓
    o.push(R(6, 0, 3, 1, OUT), R(13, 0, 3, 1, OUT));
    // 额带 + 金扣 + 右侧垂带
    o.push(R(5, 5, 12, 1, C.bandRed));
    o.push(R(5, 6, 12, 1, C.bandRedDark));
    o.push(R(11, 5, 1, 2, C.hiltGold));
    o.push(R(16, 6, 1, 2, C.bandRed), R(16, 8, 1, 1, C.bandRedDark)); // 垂带
    // 鬓角
    o.push(R(5, 6, 1, 3, C.hair), R(16, 6, 1, 1, C.hair), R(5, 9, 1, 1, C.hairDark || OUT));
    // 脸（受光额 → 基色 → 下颌影）
    o.push(R(6, 7, 11, 2, C.skin));
    o.push(R(6, 9, 11, 3, C.skin));
    o.push(R(7, 12, 9, 2, C.skin));
    o.push(R(7, 13, 9, 1, C.skinDark));          // 下巴影
    o.push(R(6, 9, 1, 2, C.skinDark), R(16, 9, 1, 2, C.skinDark)); // 脸侧影（轻）
    // 眉（弧形）
    o.push(R(8, 9, 2, 1, '#4a3222'), R(12, 9, 2, 1, '#4a3222'));
    // 眼（黑瞳 + 卧蚕影）
    o.push(R(8, 10, 2, 1, C.eye), R(12, 10, 2, 1, C.eye));
    o.push(R(8, 11, 2, 1, C.skinDark), R(12, 11, 2, 1, C.skinDark));
    o.push(R(8, 10, 1, 1, '#ffffff'));           // 瞳孔高光
    // 鼻与唇
    o.push(R(11, 11, 1, 1, C.skinDark));
    o.push(R(10, 12, 3, 1, lip));
    // 耳
    o.push(R(5, 10, 1, 2, C.skin), R(16, 10, 1, 2, C.skin));
    o.push(R(16, 10, 1, 1, C.skinDark));
  } else if (dir === 'up') {
    o.push(R(9, 0, 4, 1, C.hiltGold));
    o.push(R(6, 1, 10, 1, C.hair), R(5, 2, 12, 3, C.hair), R(5, 5, 12, 2, C.hair));
    o.push(R(7, 1, 4, 1, C.hairHi), R(9, 2, 2, 2, C.hairHi), R(6, 4, 2, 2, C.hairHi));
    o.push(R(5, 1, 1, 5, OUT), R(16, 1, 1, 5, OUT), R(6, 0, 3, 1, OUT), R(13, 0, 3, 1, OUT));
    // 后脑发尾
    o.push(R(6, 7, 3, 3, C.hair), R(13, 7, 3, 3, C.hair), R(9, 7, 4, 2, C.hair));
    o.push(R(7, 9, 2, 1, C.hairHi));
    // 带结垂带
    o.push(R(5, 5, 12, 1, C.bandRedDark));
    o.push(R(9, 7, 2, 6, C.bandRed), R(9, 13, 2, 1, C.bandRedDark));
    o.push(R(9, 7, 1, 6, C.bandRedDark));
    o.push(R(8, 7, 1, 1, C.bandRedDark), R(11, 7, 1, 1, C.bandRedDark)); // 结
  } else {
    // side（朝左）
    o.push(R(8, 0, 4, 1, C.hiltGold));
    o.push(R(5, 1, 10, 1, C.hair), R(4, 2, 11, 3, C.hair), R(4, 5, 11, 1, C.hair));
    o.push(R(6, 1, 4, 1, C.hairHi), R(6, 2, 2, 2, C.hairHi));
    o.push(R(4, 1, 1, 4, OUT), R(14, 1, 1, 4, OUT), R(6, 0, 4, 1, OUT));
    // 后脑发包
    o.push(R(4, 5, 3, 6, C.hair), R(4, 5, 1, 5, C.hairHi));
    o.push(R(3, 6, 1, 4, C.hair));
    o.push(R(3, 6, 2, 1, OUT));
    // 额带 + 脑后垂带
    o.push(R(4, 6, 11, 1, C.bandRed), R(4, 7, 11, 1, C.bandRedDark));
    o.push(R(3, 7, 1, 3, C.bandRed), R(3, 10, 1, 1, C.bandRedDark));
    // 侧脸
    o.push(R(7, 8, 8, 5, C.skin));
    o.push(R(8, 13, 6, 1, C.skinDark));
    o.push(R(7, 9, 1, 4, C.skinDark));
    o.push(R(14, 8, 1, 4, C.skin));
    o.push(R(15, 9, 1, 2, C.skin), R(15, 11, 1, 1, C.skinDark)); // 鼻梁+鼻尖影
    o.push(R(11, 9, 2, 1, '#4a3222'));           // 眉
    o.push(R(11, 10, 2, 1, C.eye), R(11, 11, 2, 1, C.skinDark));
    o.push(R(11, 10, 1, 1, '#ffffff'));
    o.push(R(13, 12, 1, 1, lip));
    o.push(R(14, 13, 3, 1, OUT));                // 颌缘轮廓
  }
  return offset(o, 0, lift);
}

// —— 背负长剑 ——
function sword(dir, C) {
  const o = [];
  if (dir === 'down') {
    o.push(R(2, 11, 1, 4, C.tassel));            // 缨穗
    o.push(R(1, 14, 2, 1, C.tassel));
    o.push(R(2, 15, 2, 4, C.hiltGold));          // 柄
    o.push(R(2, 15, 1, 4, '#f4e0a0'));
    o.push(R(1, 18, 4, 1, C.hiltGold));          // 格
    o.push(R(3, 19, 1, 6, C.sheathDark));
    o.push(R(3, 19, 1, 3, C.sheath));
  } else if (dir === 'up') {
    o.push(R(10, 0, 2, 5, C.hiltGold));
    o.push(R(10, 0, 1, 5, '#f4e0a0'));
    o.push(R(9, 4, 4, 1, C.hiltGold));
    o.push(R(10, 5, 2, 23, C.sheath));
    o.push(R(10, 5, 1, 23, C.sheathDark));
    o.push(R(11, 8, 1, 6, '#e8d8a8'));           // 鞘身反光
    o.push(R(10, 14, 2, 1, C.hiltGold));
    o.push(R(10, 27, 2, 2, C.sheathDark));
  } else {
    o.push(R(13, 5, 2, 4, C.hiltGold), R(12, 4, 3, 1, C.hiltGold));
    o.push(R(1, 8, 1, 2, C.tassel), R(2, 7, 1, 2, C.tassel));
    o.push(R(12, 9, 3, 6, C.sheath));
    o.push(R(10, 14, 3, 6, C.sheath));
    o.push(R(8, 19, 3, 6, C.sheath));
    o.push(R(6, 24, 3, 4, C.sheath));
    o.push(R(6, 27, 3, 1, C.sheathDark));
    o.push(R(14, 9, 1, 6, C.sheathDark), R(12, 14, 1, 6, C.sheathDark), R(10, 19, 1, 6, C.sheathDark));
    o.push(R(12, 10, 1, 4, '#e8d8a8'), R(10, 15, 1, 4, '#e8d8a8')); // 反光
  }
  return o;
}

// —— 躯干：肩宽 16，交领 + 大袖 + 腰带垂穗 + 锯齿下摆 ——
function torso(dir, swing, C) {
  const o = [];
  if (dir === 'down' || dir === 'up') {
    // 脖与领口影
    o.push(R(9, 14, 4, 1, C.skinDark));
    o.push(R(8, 15, 6, 1, OUT));
    // 肩线（两端降 1px 圆肩）
    o.push(R(4, 16, 14, 2, C.robe));
    o.push(R(3, 17, 1, 2, C.robe), R(18, 17, 1, 2, C.robe));
    o.push(R(4, 16, 14, 1, OUT));                       // 肩轮廓
    o.push(R(4, 17, 14, 1, C.robeHi));                  // 受光
    // 身（基色 + 两侧暗 + 衣褶 2 条）
    o.push(R(4, 18, 14, 7, C.robe));
    o.push(R(4, 18, 1, 7, C.robeDark), R(17, 18, 1, 7, C.robeDark));
    o.push(R(6, 19, 1, 5, C.robeDark), R(15, 19, 1, 5, C.robeDark)); // 褶
    // 交领 V（里衣 + 金缘）
    o.push(R(8, 16, 6, 2, '#d8d0bc'));
    o.push(R(9, 18, 4, 3, '#d8d0bc'));
    o.push(R(10, 19, 2, 2, '#3a3242'));                 // 里衣
    o.push(R(8, 16, 1, 2, C.robeDark), R(13, 16, 1, 2, C.robeDark));
    o.push(R(9, 18, 1, 2, '#f0e2b0'), R(12, 18, 1, 2, '#f0e2b0')); // 领缘
    // 下摆展开（锯齿缘）
    o.push(R(3, 25, 16, 3, C.robe));
    o.push(R(2, 28, 18, 3, C.robe));
    o.push(R(2, 28, 1, 3, C.robeDark), R(19, 28, 1, 3, C.robeDark));
    o.push(R(17, 25, 2, 3, C.robeDark));
    o.push(R(11, 28, 1, 3, C.robeDark));                // 中缝开衩
    // 锯齿摆缘（三尖）
    o.push(R(2, 31, 5, 1, C.robeDark));
    o.push(R(8, 31, 6, 1, C.robeDark));
    o.push(R(15, 31, 5, 1, C.robeDark));
    o.push(R(4, 32, 2, 1, OUT), R(10, 32, 2, 1, OUT), R(16, 32, 2, 1, OUT));
    // 腰带 + 垂穗
    o.push(R(4, 23, 14, 2, C.beltBlue));
    o.push(R(4, 23, 14, 1, C.beltBlueHi));
    o.push(R(4, 24, 14, 1, 'rgba(0,0,0,0.25)'));
    o.push(R(10, 23, 2, 2, C.hiltGold));
    o.push(R(7, 25, 1, 3, C.beltBlue), R(7, 28, 1, 1, C.beltBlueHi)); // 垂穗
    // 两袖（大袖 → 护腕 → 手）
    o.push(R(1, 17 - swing, 3, 8 + swing, C.robe));
    o.push(R(1, 17 - swing, 1, 8 + swing, OUT));
    o.push(R(1, 24 - 0 + swing, 3, 2, C.robeDark));     // 袖口
    o.push(R(1, 26 + swing, 3, 2, wrapDark));           // 护腕
    o.push(R(1, 28 + swing, 3, 2, C.skin));             // 手
    o.push(R(18, 17 + swing, 3, 8 - swing, C.robe));
    o.push(R(20, 17 + swing, 1, 8 - swing, OUT));
    o.push(R(18, 24 - 0 - swing, 3, 2, C.robeDark));
    o.push(R(18, 26 - swing, 3, 2, wrapDark));
    o.push(R(18, 28 - swing, 3, 2, C.skin));
  } else {
    // side（朝左）
    o.push(R(9, 14, 3, 1, C.skinDark));
    o.push(R(8, 15, 5, 1, OUT));
    o.push(R(6, 16, 11, 2, C.robe));
    o.push(R(6, 16, 11, 1, OUT));
    o.push(R(6, 17, 11, 1, C.robeHi));
    o.push(R(6, 18, 11, 7, C.robe));
    o.push(R(6, 18, 2, 7, C.robeDark));                 // 背暗
    o.push(R(9, 19, 1, 5, C.robeDark));                 // 褶
    o.push(R(15, 18, 2, 7, C.robe));                    // 胸受光
    // 领口（侧面 V）
    o.push(R(13, 16, 3, 2, '#d8d0bc'));
    o.push(R(14, 18, 2, 2, '#3a3242'));
    o.push(R(13, 16, 1, 2, '#f0e2b0'));
    // 下摆（前摆微翘 + 锯齿）
    o.push(R(5, 25, 12, 3, C.robe));
    o.push(R(4, 28, 13, 3, C.robe));
    o.push(R(15, 25, 2, 4, C.robe));
    o.push(R(4, 28, 1, 3, C.robeDark));
    o.push(R(10, 28, 1, 3, C.robeDark));
    o.push(R(4, 31, 4, 1, C.robeDark), R(9, 31, 5, 1, C.robeDark), R(15, 31, 2, 1, C.robeDark));
    o.push(R(5, 32, 2, 1, OUT), R(11, 32, 2, 1, OUT));
    // 腰带
    o.push(R(6, 23, 11, 2, C.beltBlue));
    o.push(R(6, 23, 11, 1, C.beltBlueHi));
    o.push(R(11, 23, 1, 2, C.hiltGold));
    o.push(R(8, 25, 1, 2, C.beltBlue), R(8, 27, 1, 1, C.beltBlueHi));
    // 单臂（大袖+护腕+手）
    o.push(R(8, 17 + swing, 3, 8 - swing, C.robe));
    o.push(R(8, 17 + swing, 1, 8 - swing, OUT));
    o.push(R(8, 24 + swing - 0, 3, 2, C.robeDark));
    o.push(R(8, 26 + swing, 3, 2, wrapDark));
    o.push(R(8, 28 + swing, 3, 2, C.skin));
  }
  return o;
}

// —— 腿与靴（y33-47，绑腿 + 三阶靴）——
function legs(dir, legPhase, C) {
  const o = [];
  if (dir === 'down' || dir === 'up') {
    if (legPhase === 0) {
      o.push(R(8, 33, 3, 11, trouser), R(8, 33, 1, 11, trouserHi), R(8, 38, 3, 1, wrapDark));
      o.push(R(7, 44, 4, 3, C.boot), R(7, 44, 4, 1, C.bootHi), R(7, 47, 4, 1, OUT));
      o.push(R(12, 33, 3, 7, trouserDark), R(12, 38, 3, 1, wrapDark));
      o.push(R(12, 40, 4, 3, C.boot), R(12, 40, 4, 1, C.bootHi), R(12, 43, 4, 1, OUT));
    } else if (legPhase === 2) {
      o.push(R(8, 33, 3, 6, trouser), R(8, 33, 1, 6, trouserHi), R(8, 38, 3, 1, wrapDark));
      o.push(R(7, 40, 4, 3, C.boot), R(7, 40, 4, 1, C.bootHi), R(7, 43, 4, 1, OUT));
      o.push(R(12, 33, 3, 11, trouserDark), R(12, 38, 3, 1, wrapDark));
      o.push(R(12, 44, 4, 3, C.boot), R(12, 44, 4, 1, C.bootHi), R(12, 47, 4, 1, OUT));
    } else {
      o.push(R(8, 33, 3, 10, trouser), R(8, 33, 1, 10, trouserHi), R(8, 38, 3, 1, wrapDark));
      o.push(R(7, 43, 4, 3, C.boot), R(7, 43, 4, 1, C.bootHi), R(7, 46, 4, 1, OUT));
      o.push(R(12, 33, 3, 10, trouserDark), R(12, 38, 3, 1, wrapDark));
      o.push(R(12, 43, 4, 3, C.boot), R(12, 43, 4, 1, C.bootHi), R(12, 46, 4, 1, OUT));
    }
  } else {
    if (legPhase === 0) {
      o.push(R(10, 33, 3, 11, trouser), R(10, 33, 1, 11, trouserHi), R(10, 38, 3, 1, wrapDark));
      o.push(R(11, 44, 4, 3, C.boot), R(11, 44, 4, 1, C.bootHi), R(11, 47, 4, 1, OUT));
      o.push(R(6, 33, 3, 7, trouserDark), R(6, 38, 3, 1, wrapDark));
      o.push(R(5, 40, 4, 3, C.boot), R(5, 40, 4, 1, C.bootHi), R(5, 43, 4, 1, OUT));
    } else if (legPhase === 2) {
      o.push(R(6, 33, 3, 11, trouserDark), R(6, 38, 3, 1, wrapDark));
      o.push(R(4, 44, 4, 3, C.boot), R(4, 44, 4, 1, C.bootHi), R(4, 47, 4, 1, OUT));
      o.push(R(10, 33, 3, 6, trouser), R(10, 33, 1, 6, trouserHi), R(10, 38, 3, 1, wrapDark));
      o.push(R(12, 40, 4, 3, C.boot), R(12, 40, 4, 1, C.bootHi), R(12, 43, 4, 1, OUT));
    } else {
      o.push(R(9, 33, 3, 10, trouser), R(9, 33, 1, 10, trouserHi), R(9, 38, 3, 1, wrapDark));
      o.push(R(9, 43, 4, 3, C.boot), R(9, 43, 4, 1, C.bootHi), R(9, 46, 4, 1, OUT));
      o.push(R(6, 33, 3, 10, trouserDark), R(6, 38, 3, 1, wrapDark));
      o.push(R(5, 43, 4, 3, C.boot), R(5, 43, 4, 1, C.bootHi), R(5, 46, 4, 1, OUT));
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
  const lift = phase === 1 ? -1 : 0;
  const swing = [0, 0, 0, 0, 1, -1][phase] ?? 0;
  const legPhase = PHASE_LEG[phase] ?? 1;
  return merge(
    sword(dir, C),
    legs(dir, legPhase, C),
    torso(dir, swing, C),
    head(dir, lift, C)
  );
}

export const HERO_DIRS = ['down', 'up', 'side'];
export const HERO_PHASES = [0, 1, 2, 3, 4, 5];
