// 守护·猴精像素画师 v2 —— 大话西游3 经典守护（精修重绘版）
// 18×26，三阶毛色 + 毛边锯齿轮廓、桃心浅脸、眉弓大眼、S 形卷尾。
// 跟随主角。纯函数输出 rects，dir: down|up|side（left；right 由镜像生成），phase 0-5。

import { R, merge, offset } from './pixel.js';
import { PAL } from './constants.js';

export const PET_W = 18;
export const PET_H = 26;

// 毛色家族（三阶）+ 细节色
const F = PAL.furBrown, Fd = PAL.furBrownDark, Fh = PAL.furBrownHi;
const Fc = PAL.furFace, Fcd = PAL.furFaceDark;
const BEL = PAL.furBelly;
const OUT = '#241608';
const PUP = PAL.petPupil;
const WHITE = PAL.petEyeWhite;

function petHead(dir, lift) {
  const o = [];
  if (dir === 'down') {
    // 双耳（外深内浅 + 毛缘）
    o.push(R(2, 2, 3, 3, Fd), R(13, 2, 3, 3, Fd));
    o.push(R(3, 3, 1, 2, Fc), R(14, 3, 1, 2, Fc));
    o.push(R(2, 5, 1, 1, OUT), R(15, 5, 1, 1, OUT));
    // 颅顶（毛边锯齿）
    o.push(R(4, 1, 10, 1, Fd), R(3, 2, 12, 3, F), R(3, 2, 1, 2, OUT), R(14, 2, 1, 2, OUT));
    o.push(R(5, 1, 3, 1, Fh), R(9, 1, 2, 1, Fh));
    // 额毛（中分刘海）
    o.push(R(4, 5, 3, 2, Fd), R(11, 5, 3, 2, Fd));
    o.push(R(4, 5, 1, 1, Fh), R(13, 5, 1, 1, Fh));
    // 桃心浅脸
    o.push(R(5, 6, 8, 2, Fc), R(4, 8, 10, 4, Fc));
    o.push(R(4, 8, 1, 3, Fcd), R(13, 8, 1, 3, Fcd));
    o.push(R(5, 12, 8, 1, Fcd));            // 颌影
    o.push(R(5, 12, 1, 1, OUT), R(12, 12, 1, 1, OUT)); // 脸缘
    // 眉弓
    o.push(R(5, 8, 3, 1, Fd), R(10, 8, 3, 1, Fd));
    // 大眼（黑瞳 + 高光）
    o.push(R(6, 9, 2, 2, PUP), R(10, 9, 2, 2, PUP));
    o.push(R(6, 9, 1, 1, WHITE), R(10, 9, 1, 1, WHITE));
    // 吻鼻嘴
    o.push(R(8, 11, 2, 1, Fcd));
    o.push(R(8, 12, 2, 1, '#8a5a48'));
    o.push(R(7, 13, 4, 1, Fcd));
  } else if (dir === 'up') {
    o.push(R(2, 2, 3, 3, Fd), R(13, 2, 3, 3, Fd));
    o.push(R(4, 1, 10, 1, Fd), R(3, 2, 12, 3, F), R(3, 2, 1, 2, OUT), R(14, 2, 1, 2, OUT));
    o.push(R(5, 1, 3, 1, Fh), R(9, 1, 2, 1, Fh));
    // 后脑毛（旋窝）
    o.push(R(4, 5, 10, 6, F), R(4, 5, 1, 5, OUT), R(13, 5, 1, 5, OUT));
    o.push(R(6, 5, 5, 3, Fh), R(8, 6, 2, 2, F));  // 旋
    o.push(R(5, 10, 8, 1, Fd));
    o.push(R(6, 11, 6, 2, Fd));
  } else {
    // side（朝左）
    o.push(R(2, 3, 3, 3, Fd), R(2, 3, 1, 2, OUT));         // 后耳
    o.push(R(4, 1, 9, 1, Fd), R(3, 2, 11, 3, F), R(3, 2, 1, 3, OUT));
    o.push(R(5, 1, 3, 1, Fh), R(6, 2, 2, 1, Fh));
    // 后脑毛 + 侧脸
    o.push(R(3, 5, 4, 6, F), R(3, 5, 1, 5, OUT));
    o.push(R(6, 5, 8, 2, Fc), R(6, 7, 9, 4, Fc));
    o.push(R(6, 7, 1, 4, Fcd), R(6, 11, 8, 1, Fcd));
    o.push(R(14, 7, 1, 3, Fcd));
    o.push(R(6, 11, 1, 1, OUT), R(14, 10, 1, 1, OUT));
    // 眉弓 + 单眼
    o.push(R(8, 7, 4, 1, Fd));
    o.push(R(9, 8, 2, 2, PUP), R(9, 8, 1, 1, WHITE));
    // 吻部前突
    o.push(R(13, 9, 3, 2, Fc), R(15, 10, 1, 1, Fcd));
    o.push(R(14, 10, 2, 1, '#8a5a48'));
    o.push(R(13, 12, 4, 1, Fcd));
    o.push(R(13, 12, 4, 1, OUT));
  }
  return offset(o, 0, lift);
}

function petBody(dir, armSwing) {
  const o = [];
  if (dir === 'down' || dir === 'up') {
    // 躯干（毛边）
    o.push(R(5, 13, 8, 8, F), R(5, 13, 1, 8, OUT), R(12, 13, 1, 8, OUT));
    o.push(R(4, 15, 10, 4, F), R(4, 19, 10, 1, OUT));
    o.push(R(6, 14, 6, 6, BEL));            // 胸腹浅色
    o.push(R(6, 19, 6, 1, Fcd));
    // 腿（站姿）
    o.push(R(5, 20, 3, 4, Fd), R(5, 20, 1, 4, OUT), R(4, 23, 4, 1, OUT));
    o.push(R(10, 20, 3, 4, Fd), R(12, 20, 1, 4, OUT), R(10, 23, 4, 1, OUT));
    o.push(R(5, 20, 1, 3, F), R(10, 20, 1, 3, F));
    // 两臂（walk 摆）
    o.push(R(2, 13 + armSwing, 3, 5, F), R(2, 13 + armSwing, 1, 5, OUT));
    o.push(R(2, 18 + armSwing, 3, 2, Fd));  // 手（深色）
    o.push(R(13, 13 - armSwing, 3, 5, F), R(15, 13 - armSwing, 1, 5, OUT));
    o.push(R(13, 18 - armSwing, 3, 2, Fd));
  } else {
    // side 躯干
    o.push(R(5, 13, 9, 7, F), R(5, 13, 1, 7, OUT), R(13, 13, 1, 7, OUT));
    o.push(R(6, 15, 6, 4, BEL), R(6, 18, 6, 1, Fcd));
    o.push(R(5, 19, 8, 1, OUT));
    // 前后腿
    o.push(R(10, 19, 3, 5, Fd), R(10, 19, 1, 5, OUT), R(9, 23, 5, 1, OUT));
    o.push(R(5, 19, 3, 4, Fd), R(4, 22, 5, 1, OUT));
    o.push(R(10, 19, 1, 4, F));
    // 单臂
    o.push(R(8, 14 + armSwing, 3, 5, F), R(8, 14 + armSwing, 1, 5, OUT));
    o.push(R(8, 19 + armSwing, 3, 2, Fd));
  }
  return o;
}

function petTail(dir, tailSwing) {
  const o = [];
  const T = PAL.tailDark;
  if (dir === 'down' || dir === 'up') {
    // S 卷尾（右侧，随相位上下摆）
    o.push(R(14, 20 - tailSwing, 2, 3, T));
    o.push(R(15, 17 - tailSwing, 2, 4, T));
    o.push(R(14, 14 - tailSwing, 3, 4, Fd));
    o.push(R(13, 11 - tailSwing, 2, 4, T));
    o.push(R(13, 10 - tailSwing, 2, 1, OUT));  // 尾尖深
  } else {
    o.push(R(13, 16 + tailSwing, 3, 2, T));
    o.push(R(15, 13 + tailSwing, 2, 4, T));
    o.push(R(14, 10 + tailSwing, 2, 4, Fd));
    o.push(R(14, 9 + tailSwing, 2, 1, OUT));
  }
  return o;
}

/**
 * 绘制一帧猴精
 * @param {string} dir down|up|side
 * @param {number} phase 0-5
 * @returns rects[]
 */
export function paintPet(dir, phase) {
  const lift = phase === 1 ? -1 : 0;
  const armSwing = [0, 0, 0, 0, 1, -1][phase] ?? 0;
  const tailSwing = [0, 0, 1, 0, 0, -1][phase] ?? 0;
  return merge(
    petTail(dir, tailSwing),
    petBody(dir, armSwing),
    petHead(dir, lift)
  );
}

export const PET_DIRS = ['down', 'up', 'side'];
export const PET_PHASES = [0, 1, 2, 3, 4, 5];
