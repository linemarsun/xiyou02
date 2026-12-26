// 守护·猴精像素画师 v6 —— 大话西游3 经典守护（8× 超精细重制版）
// 192×256（8× 精细网格）：额束紧箍金圈（红宝石）+ 朱红小袄金边、桃心浅脸、大眼琥珀瞳、S 形卷尾，
// 三阶毛色 + 自动外轮廓（addOutline），行走时摆臂甩尾、双脚交替。
// 画笔 P 采用八分之一格坐标（源码坐标不变，输出自动放大到 8×），同等显示尺寸下密度再翻倍，
// 毛发/眼睛/金饰都能画出更细的层次。
// 纯函数输出 rects，dir: down|up|side（left；right 由镜像生成），phase 0-5。

import { R, tintHex, addOutline } from './pixel.js';
import { PAL } from './constants.js';

export const PET_W = 192;
export const PET_H = 256;

const OUT = '#1e130b';
// 八分之一格坐标画笔：坐标/宽高 ×8 输出到 8× 网格（0.125 步长 = 网格 1px）
const P = (o, x, y, w, h, c) => { const r = R(x * 8, y * 8, w * 8, h * 8, c); if (r) o.push(r); };

const F = PAL.furBrown, Fd = PAL.furBrownDark, Fh = PAL.furBrownHi;
const Fc = PAL.furFace, Fcd = PAL.furFaceDark, BEL = PAL.furBelly;
const PUP = PAL.petPupil, WHITE = PAL.petEyeWhite;
const Fhh = tintHex(Fh, 1.22), Fdd = tintHex(Fd, 0.74);
// 紧箍金圈 / 朱红小袄 / 金边
const GOLD = { hi: '#f6e08c', base: '#e2b83e', dark: '#a87a22' };
const VEST = { hi: '#da5c4a', base: '#b4382c', dark: '#7c2018' };
const TRIM = '#efc652';

function earLeft(o, y0 = 0) {
  P(o, 3, 5 + y0, 2, 1, Fd);
  P(o, 2, 6 + y0, 3, 2, F);
  P(o, 2, 8 + y0, 3, 2, Fd);
  P(o, 3, 6 + y0, 1, 2, Fc);
  P(o, 3, 7 + y0, 1, 1, '#c97a6a');
  P(o, 2, 9 + y0, 2, 1, Fdd);
}
function earRight(o, y0 = 0) {
  P(o, 19, 5 + y0, 2, 1, Fd);
  P(o, 19, 6 + y0, 3, 2, F);
  P(o, 19, 8 + y0, 3, 2, Fd);
  P(o, 20, 6 + y0, 1, 2, Fc);
  P(o, 20, 7 + y0, 1, 1, '#c97a6a');
  P(o, 20, 9 + y0, 2, 1, Fdd);
}

function petHeadDown(lift, blink) {
  const o = [];
  const L = lift;
  // 双耳
  earLeft(o, L); earRight(o, L);
  // 颅顶与额毛（毛边锯齿）
  P(o, 9, 1 + L, 6, 1, Fh);
  P(o, 8, 1 + L, 1, 1, F); P(o, 15, 1 + L, 1, 1, F);
  P(o, 7, 2 + L, 10, 1, F); P(o, 8, 2 + L, 4, 1, Fh); P(o, 14, 2 + L, 3, 1, Fd);
  P(o, 6, 3 + L, 12, 1, F); P(o, 7, 3 + L, 4, 1, Fh); P(o, 14, 3 + L, 3, 1, Fd);
  P(o, 5, 4 + L, 14, 1, F); P(o, 6, 4 + L, 4, 1, Fh); P(o, 16, 4 + L, 2, 1, Fd);
  P(o, 5, 5 + L, 14, 1, F); P(o, 6, 5 + L, 2, 1, Fh);
  // 额前毛簇（分缕刘海）
  P(o, 8, 6 + L, 2, 1, F); P(o, 14, 6 + L, 2, 1, F);
  // 紧箍金圈 + 中心红宝石
  P(o, 5, 6 + L, 14, 1, GOLD.base);
  P(o, 5, 6 + L, 5, 1, GOLD.hi);
  P(o, 6, 7 + L, 12, 1, GOLD.dark);
  P(o, 9, 5 + L, 6, 1, GOLD.hi);
  P(o, 10, 5 + L, 4, 1, GOLD.base);
  P(o, 11, 5 + L, 2, 1, '#e8c96a');
  // 鬓毛
  P(o, 5, 7 + L, 3, 1, F); P(o, 16, 7 + L, 3, 1, F);
  P(o, 5, 8 + L, 2, 4, F); P(o, 17, 8 + L, 2, 4, Fd);
  P(o, 5, 8 + L, 1, 2, Fh);
  // 桃心浅脸
  P(o, 8, 8 + L, 8, 1, Fc);
  P(o, 7, 9 + L, 10, 2, Fc);
  P(o, 7, 11 + L, 10, 1, Fc);
  P(o, 8, 12 + L, 8, 1, Fc);
  P(o, 8, 13 + L, 8, 1, Fc);
  P(o, 9, 14 + L, 6, 1, Fc);
  P(o, 10, 15 + L, 4, 1, Fcd);
  // 脸缘与腮影
  P(o, 7, 9 + L, 1, 3, Fcd); P(o, 16, 9 + L, 1, 3, Fcd);
  P(o, 8, 13 + L, 1, 2, Fcd); P(o, 15, 13 + L, 1, 2, Fcd);
  P(o, 9, 15 + L, 1, 1, Fdd); P(o, 14, 15 + L, 1, 1, Fdd);
  // 颊毛（两侧毛簇）
  P(o, 6, 10 + L, 1, 2, Fh); P(o, 17, 10 + L, 1, 2, Fd);
  // 眉弓
  P(o, 8, 9 + L, 3, 1, Fd); P(o, 13, 9 + L, 3, 1, Fd);
  // 大眼（琥珀瞳 + 双高光）
  if (blink) {
    P(o, 8, 11 + L, 2, 1, '#4a3222'); P(o, 14, 11 + L, 2, 1, '#4a3222');
  } else {
    P(o, 8, 10 + L, 2, 2, PUP); P(o, 14, 10 + L, 2, 2, PUP);
    P(o, 8, 10 + L, 1, 1, WHITE); P(o, 14, 10 + L, 1, 1, WHITE);
    P(o, 9, 11 + L, 1, 1, '#d8983a'); P(o, 15, 11 + L, 1, 1, '#d8983a');
  }
  P(o, 8, 12 + L, 2, 1, Fcd); P(o, 14, 12 + L, 2, 1, Fcd);
  // 鼻与微笑
  P(o, 11, 12 + L, 2, 1, '#8a5240');
  P(o, 10, 13 + L, 4, 1, '#8a5040');
  P(o, 9, 12 + L, 1, 1, '#8a5040'); P(o, 14, 12 + L, 1, 1, '#8a5040');
  P(o, 11, 14 + L, 2, 1, BEL);
  // —— 半格精修：眼睑/腮红/宝石白闪/毛尖 ——
  if (!blink) {
    P(o, 8, 9.5 + L, 2, 0.5, '#3a2a1a');            // 上眼睑压线
    P(o, 14, 9.5 + L, 2, 0.5, '#3a2a1a');
    P(o, 9.25, 10.5 + L, 0.5, 0.5, '#ffffff');      // 第二高光点（灵动感）
    P(o, 15.25, 10.5 + L, 0.5, 0.5, '#ffffff');
  }
  P(o, 8.5, 13.5 + L, 1, 0.5, '#e8a080');           // 腥红
  P(o, 14.5, 13.5 + L, 1, 0.5, '#e8a080');
  P(o, 11.5, 12.25 + L, 0.5, 0.5, '#c87a60');       // 鼻尖高光
  P(o, 11.5, 5.5 + L, 0.5, 0.5, '#fff8e0');         // 紧箍宝石白闪
  P(o, 7.75, 5.5 + L, 0.5, 0.5, F);                  // 额毛细毛尖
  P(o, 15.75, 5.5 + L, 0.5, 0.5, F);
  P(o, 5.5, 10.5 + L, 0.5, 1.5, Fh);                 // 颊毛外扩
  P(o, 17.75, 10.5 + L, 0.5, 1.5, Fd);
  return o;
}

function petHeadUp(lift) {
  const o = [];
  const L = lift;
  earLeft(o, L); earRight(o, L);
  P(o, 9, 1 + L, 6, 1, Fh);
  P(o, 8, 1 + L, 1, 1, F); P(o, 15, 1 + L, 1, 1, F);
  P(o, 7, 2 + L, 10, 1, F); P(o, 8, 2 + L, 4, 1, Fh); P(o, 14, 2 + L, 3, 1, Fd);
  P(o, 6, 3 + L, 12, 1, F); P(o, 7, 3 + L, 4, 1, Fh); P(o, 14, 3 + L, 3, 1, Fd);
  P(o, 5, 4 + L, 14, 1, F); P(o, 6, 4 + L, 4, 1, Fh);
  P(o, 5, 5 + L, 14, 1, F);
  // 紧箍金圈（绕后脑一圈）
  P(o, 5, 6 + L, 14, 1, GOLD.base);
  P(o, 5, 6 + L, 6, 1, GOLD.hi);
  P(o, 6, 7 + L, 12, 1, GOLD.dark);
  // 后脑毛旋
  P(o, 5, 7 + L, 14, 5, F);
  P(o, 6, 8 + L, 4, 2, Fh); P(o, 9, 8 + L, 3, 1, Fh);
  P(o, 12, 9 + L, 4, 2, Fd); P(o, 14, 8 + L, 3, 2, Fd);
  P(o, 9, 10 + L, 3, 2, Fh); P(o, 10, 11 + L, 3, 1, Fd);
  P(o, 5, 11 + L, 2, 2, Fd); P(o, 17, 11 + L, 2, 2, Fdd);
  // 后颈
  P(o, 7, 12 + L, 10, 1, Fd);
  P(o, 8, 13 + L, 8, 1, Fcd);
  P(o, 9, 14 + L, 6, 1, Fd);
  // —— 半格精修：后脑发丝 + 金圈提亮 ——
  P(o, 10.5, 7.5 + L, 0.5, 3.5, Fh);                // 后脑中缝细丝
  P(o, 13.5, 9.5 + L, 0.5, 2.5, Fh);
  P(o, 8, 10.5 + L, 0.5, 1.5, Fh);
  P(o, 5.5, 6.75 + L, 12, 0.25, GOLD.hi);           // 紧箍下缘反光
  return o;
}

function petHeadSide(lift) {
  const o = [];
  const L = lift;
  // 后耳（头顶靠后）
  P(o, 12, 4 + L, 2, 1, Fd);
  P(o, 11, 5 + L, 3, 2, F);
  P(o, 12, 6 + L, 1, 2, Fc);
  P(o, 12, 7 + L, 1, 1, '#c97a6a');
  P(o, 11, 7 + L, 2, 1, Fd);
  // 颅顶 + 额毛
  P(o, 7, 1 + L, 6, 1, Fh);
  P(o, 6, 1 + L, 1, 1, F); P(o, 13, 1 + L, 1, 1, F);
  P(o, 5, 2 + L, 9, 1, F); P(o, 6, 2 + L, 4, 1, Fh); P(o, 12, 2 + L, 2, 1, Fd);
  P(o, 4, 3 + L, 11, 1, F); P(o, 5, 3 + L, 4, 1, Fh); P(o, 12, 3 + L, 3, 1, Fd);
  P(o, 4, 4 + L, 12, 1, F); P(o, 5, 4 + L, 3, 1, Fh); P(o, 13, 4 + L, 3, 1, Fd);
  P(o, 4, 5 + L, 12, 1, F);
  // 紧箍金圈
  P(o, 4, 6 + L, 12, 1, GOLD.base);
  P(o, 4, 6 + L, 5, 1, GOLD.hi);
  P(o, 5, 7 + L, 10, 1, GOLD.dark);
  P(o, 8, 5 + L, 4, 1, GOLD.hi); P(o, 9, 5 + L, 2, 1, '#e8c96a');
  // 后脑毛
  P(o, 11, 7 + L, 5, 4, F);
  P(o, 12, 8 + L, 2, 2, Fh);
  P(o, 15, 8 + L, 1, 3, Fd);
  P(o, 11, 11 + L, 4, 2, Fd);
  // 桃心浅脸侧影
  P(o, 7, 8 + L, 6, 1, Fc);
  P(o, 6, 9 + L, 7, 2, Fc);
  P(o, 5, 10 + L, 9, 2, Fc);
  P(o, 7, 12 + L, 7, 1, Fc);
  P(o, 8, 13 + L, 6, 1, Fc);
  P(o, 9, 14 + L, 4, 1, Fc);
  P(o, 10, 15 + L, 3, 1, Fcd);
  P(o, 6, 11 + L, 1, 2, Fcd);
  P(o, 9, 13 + L, 1, 2, Fcd);
  P(o, 8, 15 + L, 2, 1, Fdd);
  // 颊毛
  P(o, 8, 7 + L, 2, 1, F); P(o, 9, 8 + L, 1, 1, F);
  // 眉弓 + 单眼
  P(o, 7, 9 + L, 3, 1, Fd);
  P(o, 7, 10 + L, 2, 2, PUP);
  P(o, 7, 10 + L, 1, 1, WHITE);
  P(o, 8, 11 + L, 1, 1, '#d8983a');
  P(o, 7, 12 + L, 2, 1, Fcd);
  // 吻部前突 + 鼻 + 嘴
  P(o, 4, 12 + L, 3, 1, Fc);
  P(o, 4, 11 + L, 1, 1, Fcd);
  P(o, 5, 13 + L, 2, 1, '#8a5040');
  P(o, 4, 13 + L, 1, 1, '#8a5240');
  // —— 半格精修：眼睑/腥红/鼻高光 ——
  P(o, 7, 9.5 + L, 2, 0.5, '#3a2a1a');              // 上眼睑
  P(o, 8.25, 10.5 + L, 0.5, 0.5, '#ffffff');        // 第二高光
  P(o, 6.5, 12.5 + L, 1, 0.5, '#e8a080');           // 腥红
  P(o, 4.5, 13.25 + L, 0.5, 0.5, '#c87a60');        // 鼻尖高光
  P(o, 11.5, 8.5 + L, 0.5, 2, Fh);                   // 后脑毛丝
  return o;
}

function petBodyDown(o, arm, tail, vestOn = true) {
  // 两臂（朱红短袖 + 毛臂 + 浅色手）
  // 左
  P(o, 4, 15, 2, 1, VEST.hi);
  P(o, 3, 16, 3, 2, VEST.base);
  P(o, 3, 18, 3, 1, VEST.dark);
  P(o, 3, 19 + arm, 3, 4, F); P(o, 3, 19 + arm, 1, 4, Fh);
  P(o, 3, 23 + arm, 3, 2, BEL); P(o, 3, 24 + arm, 3, 1, Fcd);
  P(o, 5, 23 + arm, 1, 1, Fcd);
  // 右
  P(o, 18, 15, 2, 1, VEST.hi);
  P(o, 18, 16, 3, 2, VEST.base);
  P(o, 18, 18, 3, 1, VEST.dark);
  P(o, 18, 19 - arm, 3, 4, Fd); P(o, 18, 19 - arm, 1, 4, F);
  P(o, 18, 23 - arm, 3, 2, BEL); P(o, 18, 24 - arm, 3, 1, Fcd);
  // 腿（毛腿 + 浅色脚掌）
  P(o, 7, 25, 4, 3, F); P(o, 7, 25, 1, 3, Fh); P(o, 7, 27, 1, 1, Fd);
  P(o, 7, 28, 4, 3, BEL); P(o, 7, 30, 5, 1, Fd); P(o, 8, 29, 1, 1, Fcd); P(o, 10, 29, 1, 1, Fcd);
  P(o, 13, 25, 4, 3, Fd); P(o, 13, 25, 1, 3, F);
  P(o, 13, 28, 4, 3, BEL); P(o, 13, 30, 4, 1, Fd); P(o, 14, 29, 1, 1, Fcd); P(o, 16, 29, 1, 1, Fcd);
  // 躯干（朱红小袄 + 露腹浅毛 + 金边）
  P(o, 6, 15, 12, 1, VEST.base); P(o, 9, 15, 5, 1, VEST.hi);
  P(o, 6, 16, 12, 8, VEST.base);
  P(o, 6, 16, 2, 8, VEST.dark); P(o, 15, 16, 3, 8, VEST.dark);
  P(o, 7, 16, 1, 8, VEST.hi);
  // 露出的浅毛肚
  P(o, 9, 17, 6, 7, BEL);
  P(o, 9, 17, 6, 1, '#ecc68c');
  P(o, 9, 22, 6, 1, Fcd); P(o, 11, 23, 2, 1, Fcd);
  P(o, 9, 17, 1, 7, Fcd); P(o, 14, 17, 1, 7, Fcd);
  P(o, 11.5, 20.5, 1, 0.5, Fcd);                     // 肚脐小点
  // 金边对襟
  P(o, 8, 16, 1, 8, TRIM); P(o, 15, 16, 1, 8, TRIM);
  P(o, 8, 16, 1, 1, GOLD.hi); P(o, 15, 16, 1, 1, GOLD.hi);
  P(o, 8, 23, 1, 1, GOLD.dark); P(o, 15, 23, 1, 1, GOLD.dark);
  // 对襟内侧立体影（半格）
  P(o, 8.5, 16.5, 0.5, 7, GOLD.dark);
  P(o, 15, 16.5, 0.5, 7, GOLD.dark);
  // 腰绳
  P(o, 6, 24, 12, 1, VEST.dark);
  P(o, 8, 24, 2, 2, TRIM);
  // 尾巴（右侧 S 形上卷）
  P(o, 17, 23, 3, 2, PAL.tailDark);
  P(o, 19, 21 - tail, 2, 3, Fd);
  P(o, 20, 18 - tail, 2, 4, PAL.tailDark);
  P(o, 21, 14 - tail, 2, 5, F);
  P(o, 20, 10 - tail, 2, 4, Fd);
  P(o, 19, 7 - tail, 2, 4, F);
  P(o, 18, 5 - tail, 2, 3, Fh);
  P(o, 19, 4 - tail, 2, 2, Fhh);
  P(o, 20, 4 - tail, 1, 1, '#e0b478');
}

function petBodyUp(o, arm, tail) {
  P(o, 4, 15, 2, 1, VEST.hi);
  P(o, 3, 16, 3, 2, VEST.base);
  P(o, 3, 18, 3, 1, VEST.dark);
  P(o, 3, 19 + arm, 3, 4, F); P(o, 3, 19 + arm, 1, 4, Fh);
  P(o, 3, 23 + arm, 3, 2, BEL); P(o, 3, 24 + arm, 3, 1, Fcd);
  P(o, 18, 15, 2, 1, VEST.hi);
  P(o, 18, 16, 3, 2, VEST.base);
  P(o, 18, 18, 3, 1, VEST.dark);
  P(o, 18, 19 - arm, 3, 4, Fd); P(o, 18, 19 - arm, 1, 4, F);
  P(o, 18, 23 - arm, 3, 2, BEL); P(o, 18, 24 - arm, 3, 1, Fcd);
  P(o, 7, 25, 4, 3, F); P(o, 7, 25, 1, 3, Fh);
  P(o, 7, 28, 4, 3, BEL); P(o, 7, 30, 4, 1, Fd);
  P(o, 13, 25, 4, 3, Fd);
  P(o, 13, 28, 4, 3, BEL); P(o, 13, 30, 4, 1, Fd);
  // 小袄背面 + 团纹
  P(o, 6, 15, 12, 1, VEST.base); P(o, 8, 15, 5, 1, VEST.hi);
  P(o, 6, 16, 12, 8, VEST.base);
  P(o, 6, 16, 2, 8, VEST.dark); P(o, 15, 16, 3, 8, VEST.dark);
  P(o, 7, 16, 1, 5, VEST.hi);
  P(o, 6, 23, 12, 1, VEST.dark);
  P(o, 11, 16, 1, 7, VEST.dark);
  // 背面团纹（金线圆 + 心）
  P(o, 10, 18, 3, 1, TRIM); P(o, 10, 22, 3, 1, TRIM);
  P(o, 9, 19, 1, 3, TRIM); P(o, 13, 19, 1, 3, TRIM);
  P(o, 11, 20, 1, 1, GOLD.hi);
  // 腰绳蝴蝶结
  P(o, 6, 24, 12, 1, VEST.dark);
  P(o, 10, 24, 3, 2, TRIM); P(o, 11, 24, 1, 1, GOLD.hi);
  // 尾巴（从尾椎甩出）
  P(o, 11, 23, 2, 3, PAL.tailDark);
  P(o, 13, 21, 3, 2, Fd);
  P(o, 15, 18 - tail, 2, 4, PAL.tailDark);
  P(o, 17, 15 - tail, 2, 4, F);
  P(o, 18, 11 - tail, 2, 4, Fd);
  P(o, 17, 8 - tail, 2, 3, F);
  P(o, 16, 6 - tail, 2, 3, Fh);
  P(o, 17, 5 - tail, 1, 1, Fhh);
}

function petBodySide(o, arm, tail) {
  // 单臂（前侧）
  P(o, 7, 15, 2, 1, VEST.hi);
  P(o, 6, 16, 3, 2, VEST.base);
  P(o, 6, 18, 3, 1, VEST.dark);
  P(o, 6, 19 + arm, 3, 4, F); P(o, 7, 19 + arm, 1, 4, Fh);
  P(o, 6, 23 + arm, 3, 2, BEL); P(o, 6, 24 + arm, 3, 1, Fcd);
  // 腿（前后）
  P(o, 8, 25, 4, 3, F); P(o, 8, 25, 1, 3, Fh);
  P(o, 8, 28, 4, 3, BEL); P(o, 7, 30, 5, 1, Fd);
  P(o, 13, 25, 4, 3, Fd);
  P(o, 13, 28, 4, 3, BEL); P(o, 12, 30, 5, 1, Fd);
  // 躯干侧影
  P(o, 6, 15, 10, 1, VEST.base); P(o, 7, 15, 4, 1, VEST.hi);
  P(o, 6, 16, 10, 8, VEST.base);
  P(o, 6, 16, 2, 8, VEST.dark); P(o, 13, 16, 3, 8, VEST.dark);
  P(o, 7, 16, 1, 6, VEST.hi);
  // 前襟露腹
  P(o, 6, 18, 1, 6, BEL); P(o, 6, 23, 1, 1, Fcd);
  P(o, 9, 16, 1, 8, TRIM); P(o, 9, 16, 1, 1, GOLD.hi);
  // 腰绳
  P(o, 6, 24, 10, 1, VEST.dark);
  // 尾巴（身后上卷）
  P(o, 15, 23, 3, 2, PAL.tailDark);
  P(o, 17, 21 - tail, 2, 3, Fd);
  P(o, 18, 18 - tail, 2, 4, PAL.tailDark);
  P(o, 19, 14 - tail, 2, 5, F);
  P(o, 18, 10 - tail, 2, 4, Fd);
  P(o, 17, 7 - tail, 2, 4, F);
  P(o, 16, 5 - tail, 2, 3, Fh);
  P(o, 17, 4 - tail, 2, 2, Fhh);
}

/**
 * 绘制一帧猴精
 * @param {string} dir down|up|side
 * @param {number} phase 0-5
 * @returns rects[]（含自动外轮廓）
 */
/* ---------- v0.33 四分之一格精修（4× 网格 1px 级）：毛丝 / 瞳光 / 金边细纹 ---------- */
function petFine(o, dir, L) {
  if (dir === 'down') {
    // 额顶毛发细丝 + 两颊绒线
    P(o, 9.25, 2.25 + L, 0.25, 1.75, Fh);
    P(o, 12.25, 2.5 + L, 0.25, 1.25, Fh);
    P(o, 7.25, 3.25 + L, 0.25, 1.5, F);
    P(o, 14.75, 3.25 + L, 0.25, 1.25, Fd);
    P(o, 4.75, 4.5 + L, 0.25, 1.25, Fd);
    P(o, 3.5, 5.75 + L, 1.25, 0.25, Fh);
    // 大眼：瞳内细高光
    P(o, 9.25, 11.25 + L, 0.25, 0.25, '#ffe9c0');
    P(o, 15.25, 11.25 + L, 0.25, 0.25, '#ffe9c0');
    // 紧箍金圈：上缘细反光 + 下缘暗缝
    P(o, 6.5, 6.25 + L, 4.5, 0.25, '#fff0b0');
    P(o, 6, 7.75 + L, 10, 0.25, '#8a6220');
    // 鼻梁细影 + 唇线提亮
    P(o, 10.75, 12.25 + L, 0.25, 0.75, '#a8604a');
    P(o, 11.25, 13.25 + L, 1.5, 0.25, '#b06a52');
    // 小袄金边细亮线 + 腰绳结点
    P(o, 8.25, 17, 0.25, 5, GOLD.hi);
    P(o, 15.75, 17, 0.25, 5, GOLD.hi);
    P(o, 9.25, 24.25, 1.25, 0.25, GOLD.hi);
    // 肚毛细纹
    P(o, 10.25, 19, 0.25, 2.5, Fcd);
    P(o, 12.75, 18.5, 0.25, 3, Fcd);
  } else if (dir === 'up') {
    P(o, 9.25, 2.25 + L, 0.25, 1.75, Fh);
    P(o, 12.25, 2.5 + L, 0.25, 1.25, Fh);
    P(o, 7.25, 3.25 + L, 0.25, 1.5, F);
    P(o, 15.25, 3.25 + L, 0.25, 1.25, Fd);
    // 后脑毛旋细丝
    P(o, 8.25, 9.5 + L, 0.25, 2.5, Fh);
    P(o, 13.75, 9.75 + L, 0.25, 2.25, Fd);
    P(o, 10.25, 12.5 + L, 0.25, 2, Fd);
    // 紧箍金圈上缘反光
    P(o, 6.5, 6.25 + L, 4.5, 0.25, '#fff0b0');
    // 背面团纹金线内亮
    P(o, 11.25, 21, 0.5, 0.25, GOLD.hi);
    // 小袄背缝细影 + 腰绳结点
    P(o, 11.75, 16.5, 0.25, 6, VEST.dark);
    P(o, 11.25, 24.25, 0.5, 0.25, GOLD.hi);
  } else {
    P(o, 8.25, 2.25 + L, 0.25, 1.5, Fh);
    P(o, 11.25, 2.5 + L, 0.25, 1.25, Fh);
    P(o, 6.25, 3.25 + L, 0.25, 1.25, Fd);
    P(o, 6.5, 6.25 + L, 3.5, 0.25, '#fff0b0');
    // 后脑毛丝 + 颊毛
    P(o, 12.75, 8.25 + L, 0.25, 2.25, Fh);
    P(o, 15.25, 8.75 + L, 0.25, 2.25, Fd);
    // 单眼瞳内细高光
    P(o, 8.25, 10.25 + L, 0.25, 0.25, '#ffe9c0');
    // 吻部 / 唇线细影
    P(o, 5.25, 12.75 + L, 0.25, 0.25, '#c8785c');
    // 前襟金边细亮
    P(o, 9.25, 17, 0.25, 6, GOLD.hi);
    P(o, 9.75, 24.25, 0.25, 0.25, GOLD.hi);
  }
}

/* ---------- v0.34 八分之一格微雕（8× 网格 1px 级）：单根毛丝 / 瞳光 / 金边针脚 ---------- */
function petMicro(o, dir, L) {
  if (dir === 'down') {
    // 单根毛丝（额顶 / 两颊 / 耳缘）
    P(o, 9.625, 2.375 + L, 0.125, 1.5, Fhh);
    P(o, 12.625, 2.625 + L, 0.125, 1.125, Fh);
    P(o, 7.625, 3.375 + L, 0.125, 1.25, Fd);
    P(o, 15.125, 3.375 + L, 0.125, 1.125, Fdd);
    P(o, 4.875, 4.625 + L, 0.125, 1.125, Fdd);
    // 大眼第二点高光 + 紧箍最亮线 + 宝石针尖闪
    P(o, 9.5, 10.375 + L, 0.125, 0.125, '#fff9e8');
    P(o, 15.5, 10.375 + L, 0.125, 0.125, '#fff9e8');
    P(o, 6.625, 6.125 + L, 4.25, 0.125, '#fff6c0');
    P(o, 11.625, 5.625 + L, 0.125, 0.125, '#fff9e0');
    // 鼻梁高光 + 唇下暗线
    P(o, 11.375, 12.375 + L, 0.125, 0.125, '#d68a72');
    P(o, 9.625, 14.125 + L, 3.75, 0.125, '#7a4a3c');
    // 小袄金边单线 + 腰绳结点针闪 + 肚毛单丝
    P(o, 8.125, 16.375, 0.125, 4.75, GOLD.hi);
    P(o, 15.625, 16.375, 0.125, 4.75, GOLD.hi);
    P(o, 8.625, 24.375, 1.375, 0.125, GOLD.hi);
    P(o, 10.625, 18.875, 0.125, 2.625, Fcd);
    P(o, 12.625, 18.625, 0.125, 2.875, Fcd);
  } else if (dir === 'up') {
    P(o, 9.625, 2.375 + L, 0.125, 1.5, Fhh);
    P(o, 12.625, 2.625 + L, 0.125, 1.125, Fh);
    P(o, 7.625, 3.375 + L, 0.125, 1.25, Fd);
    P(o, 15.625, 3.375 + L, 0.125, 1.125, Fdd);
    // 后脑毛旋单丝
    P(o, 8.625, 9.625 + L, 0.125, 2.375, Fhh);
    P(o, 14.125, 9.875 + L, 0.125, 2.125, Fdd);
    P(o, 10.625, 12.625 + L, 0.125, 1.875, Fdd);
    // 紧箍最亮线 / 背缝单影 / 团纹金线针脚
    P(o, 6.625, 6.125 + L, 4.25, 0.125, '#fff6c0');
    P(o, 12.125, 16.625, 0.125, 5.75, VEST.dark);
    P(o, 11.375, 21.125, 0.375, 0.125, GOLD.hi);
    P(o, 11.375, 24.375, 0.375, 0.125, GOLD.hi);
  } else {
    P(o, 8.625, 2.375 + L, 0.125, 1.375, Fhh);
    P(o, 11.625, 2.625 + L, 0.125, 1.125, Fh);
    P(o, 6.625, 3.375 + L, 0.125, 1.125, Fdd);
    P(o, 6.625, 6.125 + L, 3.25, 0.125, '#fff6c0');
    // 后脑毛丝 / 颊毛单丝
    P(o, 13.125, 8.375 + L, 0.125, 2.125, Fhh);
    P(o, 15.625, 8.875 + L, 0.125, 2.125, Fdd);
    // 单眼瞳光 + 吻部高光 + 前襟金边单线
    P(o, 8.375, 10.375 + L, 0.125, 0.125, '#fff9e8');
    P(o, 5.375, 12.875 + L, 0.125, 0.125, '#d68a72');
    P(o, 9.125, 16.375, 0.125, 5.75, GOLD.hi);
    P(o, 9.625, 24.375, 0.125, 0.125, '#fff6c0');
  }
}

export function paintPet(dir, phase) {
  const lift = phase === 1 ? -1 : 0;
  const arm = [0, 0, 0, 0, 1, -1][phase] ?? 0;
  const tail = [0, 0, 1, 0, 0, -1][phase] ?? 0;
  // 行走时身体轻微起伏（相位 2/4 下沉 1px，脚步更实）
  const bodyLift = (phase === 3 || phase === 5) ? 1 : 0;
  const o = [];
  if (dir === 'down') {
    petBodyDown(o, arm, tail);
    o.push(...petHeadDown(lift + bodyLift));
    petFine(o, dir, lift + bodyLift);
    petMicro(o, dir, lift + bodyLift);
  } else if (dir === 'up') {
    petBodyUp(o, arm, tail);
    o.push(...petHeadUp(lift + bodyLift));
    petFine(o, dir, lift + bodyLift);
    petMicro(o, dir, lift + bodyLift);
  } else {
    petBodySide(o, arm, tail);
    o.push(...petHeadSide(lift + bodyLift));
    petFine(o, dir, lift + bodyLift);
    petMicro(o, dir, lift + bodyLift);
  }
  // 8× 网格：外轮廓画四遍（4px）保持前几版的墨线分量
  let out = o;
  for (let i = 0; i < 4; i++) out = addOutline(out, PET_W, PET_H, OUT);
  return out;
}

export const PET_DIRS = ['down', 'up', 'side'];
export const PET_PHASES = [0, 1, 2, 3, 4, 5];
