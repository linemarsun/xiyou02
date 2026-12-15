// 守护·猴精像素画师 —— 大话西游3 经典守护
// 18×26，棕毛浅脸长卷尾。跟随主角。纯函数输出 rects。

import { R, merge, offset } from './pixel.js';
import { PAL } from './constants.js';

export const PET_W = 18;
export const PET_H = 26;

function petHead(dir, lift) {
  const o = [];
  const B = PAL.furBrown, Bd = PAL.furBrownDark, Bh = PAL.furBrownHi;
  const F = PAL.furFace, Fd = PAL.furFaceDark;
  if (dir === 'down') {
    // 耳
    o.push(R(3, 1, 2, 3, Bd), R(13, 1, 2, 3, Bd));
    o.push(R(3, 1, 1, 2, Fd), R(14, 1, 1, 2, Fd));
    // 头
    o.push(R(4, 0, 10, 4, B));
    o.push(R(6, 0, 4, 1, Bh));
    o.push(R(3, 3, 12, 4, B));
    // 脸
    o.push(R(6, 3, 6, 6, F));
    o.push(R(6, 3, 6, 1, Fd));
    // 眼（白+黑瞳）
    o.push(R(6, 5, 2, 2, PAL.petEyeWhite), R(10, 5, 2, 2, PAL.petEyeWhite));
    o.push(R(7, 5, 1, 2, PAL.petPupil), R(10, 5, 1, 2, PAL.petPupil));
    // 鼻嘴
    o.push(R(8, 7, 2, 1, PAL.petPupil));
    o.push(R(7, 9, 4, 1, Fd));
  } else if (dir === 'up') {
    o.push(R(3, 1, 2, 3, Bd), R(13, 1, 2, 3, Bd));
    o.push(R(4, 0, 10, 4, B));
    o.push(R(6, 0, 4, 1, Bh));
    o.push(R(3, 3, 12, 5, B));
    o.push(R(7, 4, 4, 3, Bd)); // 后脑纹
    o.push(R(4, 7, 10, 1, Bd));
  } else {
    // side 朝左
    o.push(R(3, 1, 2, 3, Bd)); // 后耳
    o.push(R(4, 0, 10, 4, B));
    o.push(R(6, 0, 4, 1, Bh));
    o.push(R(3, 3, 12, 4, B));
    o.push(R(4, 3, 8, 6, F)); // 侧脸
    o.push(R(4, 3, 8, 1, Fd));
    o.push(R(11, 6, 1, 2, F)); // 吻部
    o.push(R(7, 5, 1, 2, PAL.petPupil)); // 单眼
    o.push(R(9, 8, 3, 1, Fd));
  }
  return offset(o, 0, lift);
}

function petTail(dir) {
  const o = [];
  const T = PAL.furBrownDark, Td = PAL.tailDark;
  if (dir === 'side') {
    // 身后 S 形卷尾（朝左：尾在右侧）
    o.push(R(14, 8, 2, 5, T));
    o.push(R(15, 5, 2, 4, T));
    o.push(R(14, 3, 2, 3, T));
    o.push(R(12, 2, 3, 2, Td));
    o.push(R(12, 2, 2, 1, T));
  } else {
    o.push(R(14, 10, 2, 8, T)); // 从身侧垂下
    o.push(R(14, 8, 2, 3, Td));
    o.push(R(15, 18, 2, 2, Td));
  }
  return o;
}

function petBody(dir, swing) {
  const o = [];
  const B = PAL.furBrown, Bd = PAL.furBrownDark, Belly = PAL.furBelly;
  if (dir === 'down' || dir === 'up') {
    o.push(R(5, 9, 8, 9, B)); // 身
    o.push(R(5, 9, 8, 1, Bd));
    o.push(R(7, 12, 4, 5, Belly)); // 肚
    o.push(R(5, 9, 1, 9, Bd), R(12, 9, 1, 9, Bd));
    // 臂
    o.push(R(3, 10 + swing, 2, 6, Bd), R(3, 16 + swing, 2, 2, PAL.furBrownHi));
    o.push(R(13, 10 - swing, 2, 6, Bd), R(13, 16 - swing, 2, 2, PAL.furBrownHi));
  } else {
    o.push(R(4, 9, 9, 9, B));
    o.push(R(4, 9, 9, 1, Bd));
    o.push(R(6, 12, 4, 5, Belly));
    o.push(R(4, 9, 1, 9, Bd));
    // 单臂
    o.push(R(5, 10 + swing, 3, 6, Bd));
    o.push(R(5, 16 + swing, 3, 2, PAL.furBrownHi));
  }
  return o;
}

function petLegs(dir, legPhase) {
  const o = [];
  const B = PAL.furBrownDark, Bh = PAL.furBrownHi;
  if (dir === 'down' || dir === 'up') {
    if (legPhase === 0) {
      o.push(R(5, 18, 3, 6, B), R(4, 24, 4, 2, B));
      o.push(R(10, 18, 3, 4, B), R(10, 22, 4, 2, Bh));
    } else if (legPhase === 2) {
      o.push(R(5, 18, 3, 4, B), R(4, 22, 4, 2, Bh));
      o.push(R(10, 18, 3, 6, B), R(10, 24, 4, 2, B));
    } else {
      o.push(R(5, 18, 3, 5, B), R(4, 23, 4, 2, B));
      o.push(R(10, 18, 3, 5, B), R(10, 23, 4, 2, B));
    }
  } else {
    if (legPhase === 0) {
      o.push(R(8, 18, 3, 6, B), R(9, 24, 4, 2, B));
      o.push(R(4, 18, 3, 4, B), R(3, 22, 4, 2, Bh));
    } else if (legPhase === 2) {
      o.push(R(4, 18, 3, 6, B), R(3, 24, 4, 2, B));
      o.push(R(8, 18, 3, 4, B), R(10, 22, 4, 2, Bh));
    } else {
      o.push(R(6, 18, 3, 5, B), R(5, 23, 4, 2, B));
      o.push(R(9, 18, 3, 5, B), R(9, 23, 4, 2, B));
    }
  }
  return o;
}

const PHASE_LEG = { 0: null, 1: null, 2: 0, 3: 1, 4: 2, 5: 3 };

/**
 * 绘制一帧猴精
 * @param {string} dir down|up|side
 * @param {number} phase 0-5
 */
export function paintPet(dir, phase) {
  const lift = phase === 1 ? -1 : 0;
  const swing = [0, 0, 0, 0, 1, -1][phase] ?? 0;
  const legPhase = PHASE_LEG[phase] ?? 1;
  return merge(
    petTail(dir),
    petLegs(dir, legPhase),
    petBody(dir, swing),
    petHead(dir, lift)
  );
}

export const PET_DIRS = ['down', 'up', 'side'];
export const PET_PHASES = [0, 1, 2, 3, 4, 5];
