// 剑侠客像素画师 v6 —— 大话西游3 端游第一人气角色（8× 超精细重制版）
// 192×416（8× 精细网格，约 1:4.5 头身），三阶明暗 + 自动外轮廓（addOutline）+ 发丝/衣褶/佩剑/玉坠；
// 画笔 P 采用八分之一格坐标：源码坐标不变（0.125 步长 = 8× 网格 1px），输出自动放大到 192×416 网格，
// 同样的形状在同等显示尺寸下像素密度再翻倍，格子更细、五官与服饰细节更清晰。
// 通过 ov.role 叠加职业造型（守门兵/官服/僧袍/女装/布衣/掌柜/书生/铁匠/镖师/道士/斗笠/胡商/将军），
// 换装覆盖色键与旧版兼容：hair/hairHi/hairDark/skin/skinDark/eye/bandRed/bandRedDark/robe/robeDark/robeHi/
// beltBlue/beltBlueHi/boot/bootHi/hiltGold/sheath/sheathDark/tassel
// 纯函数输出 rects，dir: down|up|side（left；right 由镜像生成），phase 0-5（0/1 idle 呼吸，2-5 walk 相位）。

import { R, tintHex, addOutline } from './pixel.js';
import { PAL } from './constants.js';

export const HERO_W = 192;
export const HERO_H = 416;

const OUT = '#17131c';
const BROW = '#382a1e';   // 加深眉色，战斗/场景小尺寸下眉眼依然分明
const LIP = '#aa5348';    // 唇色更饱和
const SOLE = '#0d0d13';
const LEATHER = '#5e3d24';
const LEATHER_D = '#3a2514';

// 不佩剑的职业（布衣/文职/僧道/女眷/商贩等）；默认无名氏（主角）佩剑
const SWORD_ROLES = new Set(['guard', 'escort', 'general', 'bandit', 'swordsman']);
function carrySword(ov) {
  if (ov.sword === false) return false;
  if (ov.sword === true) return true;
  return !ov.role || SWORD_ROLES.has(ov.role);
}
// 布衣职业：素髻 + 无飘带
const COMMON_ROLES = new Set(['vendor', 'smith', 'doctor', 'pawnbroker', 'matchmaker', 'dancer', 'shrinekeeper']);

// 八分之一格坐标画笔：坐标/宽高 ×8 输出到 8× 网格（0.125 步长 = 网格 1px，可画睫毛/瞳仁反光级细节）
const P = (o, x, y, w, h, c) => { const r = R(x * 8, y * 8, w * 8, h * 8, c); if (r) o.push(r); };

// 派生色：只给基色即可得到亮/暗阶（ov 中显式给出的优先）
function pal(ov) {
  const C = Object.assign({}, PAL, ov);
  const o = ov || {};
  C.hairDark = o.hairDark || tintHex(C.hair, 0.55);
  C.hairMid = o.hairMid || tintHex(C.hair, 1.5);
  C.hairHi = o.hairHi || tintHex(C.hair, 2.6);
  C.skinHi = o.skinHi || tintHex(C.skin, 1.12);
  C.skinDark = o.skinDark || tintHex(C.skin, 0.86);
  C.skinDeep = o.skinDeep || tintHex(C.skin, 0.7);
  C.robeHi = o.robeHi || tintHex(C.robe, 1.06);
  C.robeDark = o.robeDark || tintHex(C.robe, 0.83);
  C.robeDeep = o.robeDeep || tintHex(C.robe, 0.62);
  C.beltBlueHi = o.beltBlueHi || tintHex(C.beltBlue, 1.35);
  C.beltBlueDark = o.beltBlueDark || tintHex(C.beltBlue, 0.62);
  C.bandRedHi = o.bandRedHi || tintHex(C.bandRed, 1.22);
  C.bandRedDark = o.bandRedDark || tintHex(C.bandRed, 0.68);
  C.gold = C.hiltGold;
  C.goldHi = o.goldHi || tintHex(C.hiltGold, 1.35);
  C.goldDark = o.goldDark || tintHex(C.hiltGold, 0.62);
  C.bootHi = o.bootHi || tintHex(C.boot, 1.6);
  C.bootDark = o.bootDark || tintHex(C.boot, 0.6);
  C.trouser = o.trouser || '#40465a';
  C.trouserDark = o.trouserDark || '#2b3042';
  C.trouserHi = o.trouserHi || '#5b637c';
  C.sheathHi = o.sheathHi || tintHex(C.sheath, 1.4);
  C.tasselHi = o.tasselHi || tintHex(C.tassel, 1.25);
  C.tasselDark = o.tasselDark || tintHex(C.tassel, 0.65);
  C.white = o.white || '#eef0f2';
  C.whiteMid = o.whiteMid || '#d8dee6';
  C.whiteDim = o.whiteDim || '#b9c3cf';
  return C;
}

// ============================== 头部 ==============================
function hairBun(o, L, C) {
  // 素髻（布衣职业）：无金冠，仅束发小髻
  P(o, 10, 1 + L, 4, 1, C.hairMid);
  P(o, 10, 1 + L, 2, 1, C.hairHi);
  P(o, 9, 2 + L, 6, 1, C.hair);
  P(o, 9, 3 + L, 6, 1, C.hairDark);
}

function head(dir, lift, C, ov) {
  const o = [];
  const common = COMMON_ROLES.has(ov.role);
  const L = lift;
  if (dir === 'down') {
    if (!ov.bald) {
      // 束发金冠（含红宝石）；布衣职业改素髻
      if (common) hairBun(o, L, C);
      else {
        P(o, 10, 1 + L, 4, 1, C.goldHi);
        P(o, 9, 2 + L, 6, 1, C.gold);
        P(o, 10, 2 + L, 4, 1, C.goldHi);
        P(o, 11, 2 + L, 2, 1, C.bandRed);
        P(o, 10, 3 + L, 4, 1, C.goldDark);
      }
      // 发顶（三层收放 + 发丝高光）
      P(o, 8, 3 + L, 8, 1, C.hair);
      P(o, 8, 3 + L, 2, 1, C.hairHi);
      P(o, 7, 4 + L, 10, 1, C.hair);
      P(o, 8, 4 + L, 3, 1, C.hairHi);
      P(o, 14, 4 + L, 2, 1, C.hairMid);
      P(o, 6, 5 + L, 12, 1, C.hair);
      P(o, 7, 5 + L, 3, 1, C.hairHi);
      P(o, 13, 5 + L, 2, 1, C.hairMid);
      P(o, 6, 6 + L, 12, 1, C.hair);
      P(o, 8, 6 + L, 2, 1, C.hairHi);
      // 额带 + 金扣
      P(o, 6, 7 + L, 12, 1, C.bandRed);
      P(o, 6, 8 + L, 12, 1, C.bandRedDark);
      P(o, 7, 7 + L, 2, 1, C.bandRedHi);
      P(o, 11, 7 + L, 2, 2, C.gold);
      P(o, 11, 7 + L, 1, 1, C.goldHi);
      // 鬓发
      P(o, 6, 9 + L, 2, 3, C.hair);
      P(o, 16, 9 + L, 2, 3, C.hair);
      P(o, 6, 9 + L, 1, 1, C.hairMid);
      P(o, 17, 10 + L, 1, 2, C.hairDark);
    } else {
      // 光头（僧）：圆顶 + 三枚戒疤
      P(o, 9, 2 + L, 6, 1, C.skin);
      P(o, 7, 3 + L, 10, 2, C.skin);
      P(o, 6, 5 + L, 12, 2, C.skin);
      P(o, 6, 7 + L, 12, 2, C.skin);
      P(o, 8, 2 + L, 4, 1, C.skinHi);
      P(o, 16, 4 + L, 2, 4, C.skinDark);
      P(o, 14, 3 + L, 3, 1, C.skinDark);
      P(o, 10, 3 + L, 1, 1, C.skinDeep);
      P(o, 12, 3 + L, 1, 1, C.skinDeep);
      P(o, 11, 4 + L, 1, 1, C.skinDeep);
      P(o, 6, 9 + L, 1, 3, C.skinDark);
      P(o, 17, 9 + L, 1, 3, C.skinDark);
    }
    // 刘海
    if (!ov.bald) {
      P(o, 8, 9 + L, 4, 1, C.hair);
      P(o, 13, 9 + L, 3, 1, C.hair);
      P(o, 8, 9 + L, 1, 1, C.hairMid);
    }
    // 脸（受光额 → 基色 → 下颌影）
    P(o, 8, 9 + L, 8, 1, C.skin);
    P(o, 8, 10 + L, 8, 4, C.skin);
    P(o, 8, 14 + L, 8, 1, C.skin);
    P(o, 9, 15 + L, 6, 1, C.skin);
    // 脸侧与下颌明暗
    P(o, 8, 11 + L, 1, 4, C.skinDark);
    P(o, 15, 11 + L, 1, 4, C.skinDark);
    P(o, 9, 10 + L, 2, 1, C.skinDark);
    P(o, 13, 10 + L, 2, 1, C.skinDark);
    P(o, 9, 15 + L, 1, 1, C.skinDark);
    P(o, 14, 15 + L, 1, 1, C.skinDark);
    P(o, 10, 15 + L, 4, 1, C.skinDark);
    // 眉
    P(o, 9, 11 + L, 2, 1, BROW);
    P(o, 13, 11 + L, 2, 1, BROW);
    // 眼（加高半格的大眼：深瞳 + 眼白 + 高光 + 虹膜反光 + 卧蚕影）
    P(o, 9, 12 + L, 2, 2.25, C.eye);
    P(o, 13, 12 + L, 2, 2.25, C.eye);
    P(o, 9, 12 + L, 1, 1, '#ffffff');
    P(o, 13, 12 + L, 1, 1, '#ffffff');
    P(o, 10, 13 + L, 1, 1, '#3d4c6e');
    P(o, 14, 13 + L, 1, 1, '#3d4c6e');
    P(o, 9, 14 + L, 2, 1, C.skinDark);
    P(o, 13, 14 + L, 2, 1, C.skinDark);
    // 鼻影与唇
    P(o, 11, 14 + L, 2, 1, C.skinDark);
    P(o, 10, 15 + L, 3, 1, LIP);
  } else if (dir === 'up') {
    if (!ov.bald) {
      if (common) hairBun(o, L, C);
      else {
        P(o, 10, 1 + L, 4, 1, C.goldHi);
        P(o, 9, 2 + L, 6, 1, C.gold);
        P(o, 10, 2 + L, 4, 1, C.goldHi);
        P(o, 10, 3 + L, 4, 1, C.goldDark);
      }
      P(o, 8, 3 + L, 8, 1, C.hair);
      P(o, 8, 3 + L, 2, 1, C.hairHi);
      P(o, 7, 4 + L, 10, 1, C.hair);
      P(o, 8, 4 + L, 3, 1, C.hairHi);
      P(o, 14, 4 + L, 2, 1, C.hairMid);
      P(o, 6, 5 + L, 12, 1, C.hair);
      P(o, 7, 5 + L, 3, 1, C.hairHi);
      P(o, 13, 5 + L, 2, 1, C.hairMid);
      P(o, 6, 6 + L, 12, 1, C.hair);
      P(o, 8, 6 + L, 2, 1, C.hairHi);
      P(o, 6, 7 + L, 12, 1, C.bandRed);
      P(o, 6, 8 + L, 12, 1, C.bandRedDark);
      P(o, 7, 7 + L, 2, 1, C.bandRedHi);
      // 后脑长发（垂至肩胛）
      P(o, 6, 9 + L, 12, 2, C.hair);
      P(o, 8, 9 + L, 2, 1, C.hairHi);
      P(o, 13, 9 + L, 2, 1, C.hairMid);
      P(o, 7, 11 + L, 10, 3, C.hair);
      P(o, 9, 11 + L, 2, 1, C.hairHi);
      P(o, 12, 12 + L, 2, 1, C.hairMid);
      P(o, 8, 14 + L, 8, 2, C.hair);
      P(o, 9, 14 + L, 1, 1, C.hairMid);
      P(o, 9, 16 + L, 6, 1, C.hair);
      P(o, 10, 17 + L, 4, 1, C.hair);
      P(o, 10, 18 + L, 1, 1, C.hair);
      P(o, 12, 18 + L, 2, 1, C.hair);
      P(o, 15, 17 + L, 1, 1, C.hairDark);
    } else {
      P(o, 9, 2 + L, 6, 1, C.skin);
      P(o, 7, 3 + L, 10, 2, C.skin);
      P(o, 6, 5 + L, 12, 4, C.skin);
      P(o, 8, 2 + L, 4, 1, C.skinHi);
      P(o, 15, 4 + L, 3, 4, C.skinDark);
      P(o, 10, 3 + L, 1, 1, C.skinDeep);
      P(o, 12, 3 + L, 1, 1, C.skinDeep);
      P(o, 11, 4 + L, 1, 1, C.skinDeep);
      P(o, 6, 9 + L, 12, 2, C.skinDark);
      P(o, 7, 9 + L, 10, 1, C.skin);
    }
  } else {
    // side（朝左）
    if (!ov.bald) {
      if (common) hairBun(o, L, C);
      else {
        P(o, 10, 1 + L, 4, 1, C.goldHi);
        P(o, 9, 2 + L, 6, 1, C.gold);
        P(o, 10, 2 + L, 4, 1, C.goldHi);
        P(o, 10, 3 + L, 4, 1, C.goldDark);
      }
      P(o, 8, 3 + L, 7, 1, C.hair);
      P(o, 9, 3 + L, 2, 1, C.hairHi);
      P(o, 7, 4 + L, 9, 1, C.hair);
      P(o, 8, 4 + L, 3, 1, C.hairHi);
      P(o, 14, 4 + L, 2, 1, C.hairMid);
      P(o, 6, 5 + L, 10, 1, C.hair);
      P(o, 7, 5 + L, 3, 1, C.hairHi);
      P(o, 6, 6 + L, 10, 1, C.hair);
      P(o, 8, 6 + L, 2, 1, C.hairHi);
      // 额带 + 脑后垂带
      P(o, 5, 7 + L, 12, 1, C.bandRed);
      P(o, 5, 8 + L, 12, 1, C.bandRedDark);
      P(o, 6, 7 + L, 2, 1, C.bandRedHi);
      P(o, 16, 7 + L, 2, 2, C.bandRedDark);
      // 后脑发束
      P(o, 12, 9 + L, 4, 1, C.hair);
      P(o, 12, 10 + L, 5, 3, C.hair);
      P(o, 13, 10 + L, 1, 3, C.hairMid);
      P(o, 12, 13 + L, 4, 2, C.hair);
      P(o, 16, 11 + L, 1, 4, C.hairDark);
      P(o, 13, 15 + L, 2, 1, C.hairDark);
      // 刘海
      P(o, 5, 9 + L, 4, 1, C.hair);
      P(o, 5, 9 + L, 2, 1, C.hairMid);
      P(o, 5, 10 + L, 2, 1, C.hair);
    } else {
      P(o, 9, 2 + L, 6, 1, C.skin);
      P(o, 7, 3 + L, 9, 2, C.skin);
      P(o, 6, 5 + L, 10, 4, C.skin);
      P(o, 8, 2 + L, 4, 1, C.skinHi);
      P(o, 14, 4 + L, 2, 4, C.skinDark);
      P(o, 10, 3 + L, 1, 1, C.skinDeep);
      P(o, 12, 3 + L, 1, 1, C.skinDeep);
      P(o, 11, 4 + L, 1, 1, C.skinDeep);
    }
    // 侧脸（前额 → 鼻梁 → 唇 → 颌）
    P(o, 9, 9 + L, 3, 1, C.skin);
    P(o, 5, 10 + L, 7, 1, C.skin);
    P(o, 7, 10 + L, 3, 1, BROW);
    P(o, 5, 10 + L, 2, 1, C.skinDark);
    P(o, 5, 11 + L, 7, 2, C.skin);
    P(o, 6, 11 + L, 2, 2.25, C.eye);
    P(o, 6, 11 + L, 1, 1, '#ffffff');
    P(o, 7, 12 + L, 1, 1, '#3d4c6e');
    P(o, 4, 12 + L, 1, 2, C.skinHi);
    P(o, 8, 12 + L, 4, 1, C.skin);
    P(o, 5, 13 + L, 6, 1, C.skin);
    P(o, 5, 13 + L, 2, 1, C.skinDark);
    P(o, 4, 13 + L, 1, 1, C.skin);
    P(o, 5, 14 + L, 2, 1, LIP);
    P(o, 7, 14 + L, 5, 1, C.skin);
    P(o, 12, 14 + L, 1, 1, C.skinDark);
    P(o, 8, 15 + L, 4, 1, C.skinDark);
    P(o, 6, 15 + L, 2, 1, C.skin);
  }
  return o;
}

// ============================== 佩剑 ==============================
function swordFront(o, C, ts) {
  // 正面：左肩后露出的剑柄与红缨
  P(o, 1, 10 + ts, 2, 3, C.tassel);
  P(o, 1, 10 + ts, 1, 1, C.tasselHi);
  P(o, 1, 13 + ts, 1, 2, C.tasselDark);
  P(o, 3, 11, 2, 2, C.gold);
  P(o, 3, 11, 1, 1, C.goldHi);
  P(o, 4, 12, 1, 1, C.goldDark);
  P(o, 3, 13, 2, 4, '#4a2f1c');
  P(o, 3, 13, 2, 1, C.goldDark);
  P(o, 3, 15, 2, 1, C.goldDark);
  P(o, 2, 17, 5, 1, C.gold);
  P(o, 2, 17, 1, 1, C.goldHi);
  P(o, 6, 17, 1, 1, C.goldDark);
}

function swordSide(o, C, ts) {
  // 侧面（朝左）：斜背长剑，柄在右肩后，鞘斜向左下
  P(o, 21, 7 + ts, 2, 3, C.tassel);
  P(o, 21, 7 + ts, 1, 1, C.tasselHi);
  P(o, 22, 10 + ts, 1, 2, C.tasselDark);
  P(o, 20, 8, 2, 2, C.gold);
  P(o, 20, 8, 1, 1, C.goldHi);
  P(o, 19, 10, 2, 4, '#4a2f1c');
  P(o, 19, 11, 2, 1, C.goldDark);
  P(o, 18, 14, 4, 1, C.gold);
  P(o, 18, 14, 1, 1, C.goldHi);
  const segs = [[17, 15], [16, 18], [15, 21], [14, 24], [13, 27], [12, 30], [11, 33]];
  for (let i = 0; i < segs.length; i++) {
    const [x, y] = segs[i];
    P(o, x, y, 3, 3, C.sheath);
    P(o, x, y, 1, 3, C.sheathHi);
    P(o, x + 2, y, 1, 3, C.sheathDark);
    if (i === 1 || i === 4) { P(o, x, y + 1, 3, 1, C.gold); P(o, x, y + 1, 1, 1, C.goldHi); }
  }
  P(o, 10, 36, 2, 3, C.sheath);
  P(o, 10, 36, 1, 3, C.sheathDark);
}

function swordBack(o, C, ts) {
  // 背面：整柄长剑斜跨后背（剑柄在右上，剑鞘指向左下）
  // 红缨
  P(o, 21, 7 + ts, 2, 3, C.tassel);
  P(o, 21, 7 + ts, 1, 1, C.tasselHi);
  P(o, 22, 10 + ts, 1, 2, C.tasselDark);
  // 柄首 + 握把
  P(o, 19, 8, 2, 2, C.gold);
  P(o, 19, 8, 1, 1, C.goldHi);
  P(o, 18, 10, 2, 4, '#4a2f1c');
  P(o, 18, 11, 2, 1, C.goldDark);
  P(o, 17, 14, 4, 2, C.gold);
  P(o, 17, 14, 1, 1, C.goldHi);
  P(o, 20, 15, 1, 1, C.goldDark);
  // 鞘身斜线（每行向左移）
  const x0 = 17, y0 = 16, x1 = 6, y1 = 36;
  for (let y = y0; y <= y1; y++) {
    const t = (y - y0) / (y1 - y0);
    const x = Math.round(x0 + (x1 - x0) * t);
    const wide = y > y1 - 3 ? 2 : 3;
    P(o, x - 1, y, wide, 1, C.sheath);
    P(o, x - 1, y, 1, 1, C.sheathHi);
    if (wide === 3) P(o, x + 1, y, 1, 1, C.sheathDark);
    if (y === 19 || y === 28) { P(o, x - 1, y, wide, 1, C.gold); P(o, x - 1, y, 1, 1, C.goldHi); }
  }
  P(o, 5, 37, 2, 2, C.goldDark);
  P(o, 5, 37, 1, 1, C.gold);
}

// ============================== 躯干 ==============================
function torsoDown(o, C, sw, ts, sword) {
  // 脖
  P(o, 10, 16, 4, 1, C.skinDark);
  P(o, 11, 16, 2, 1, C.skin);
  // 肩线（圆肩）+ 躯干（宽 12：x6..17，与双袖留 1px 轮廓缝）
  P(o, 6, 17, 12, 1, C.robe);
  P(o, 6, 17, 4, 1, C.robeHi);
  P(o, 16, 17, 2, 1, C.robeDark);
  P(o, 6, 18, 12, 1, C.robe);
  P(o, 7, 18, 3, 1, C.robeHi);
  P(o, 6, 19, 12, 7, C.robe);           // 躯干 y19..25
  P(o, 6, 19, 1, 7, C.robeDark);
  P(o, 17, 19, 1, 7, C.robeDark);
  // 受光与衣褶
  P(o, 7, 20, 1, 5, C.robeHi);
  P(o, 8, 24, 1, 1, C.robeDark);
  P(o, 15, 22, 1, 3, C.robeDark);
  // 交领（白里衣 + 靛青领缘）
  P(o, 9, 17, 6, 2, C.white);
  P(o, 10, 19, 4, 2, C.whiteMid);
  P(o, 11, 21, 2, 2, C.whiteDim);
  P(o, 8, 17, 1, 2, C.beltBlue);
  P(o, 9, 19, 1, 2, C.beltBlue);
  P(o, 10, 21, 1, 2, C.beltBlue);
  P(o, 11, 23, 2, 1, C.beltBlue);
  P(o, 15, 17, 1, 2, C.beltBlue);
  P(o, 14, 19, 1, 2, C.beltBlue);
  P(o, 13, 21, 1, 2, C.beltBlue);
  P(o, 14, 23, 1, 1, C.beltBlue);
  P(o, 8, 17, 1, 1, C.beltBlueHi);
  // 斜挎剑带（仅佩剑者）
  if (sword) {
    for (let i = 0; i < 9; i++) {
      P(o, 7 + i, 19 + i, 1, 1, LEATHER);
      P(o, 8 + i, 19 + i, 1, 1, LEATHER_D);
    }
    P(o, 11, 24, 2, 2, C.gold);
    P(o, 11, 24, 1, 1, C.goldHi);
    P(o, 12, 25, 1, 1, C.goldDark);
  }
  // 下摆（渐宽 x5..18 → x4..19 → x3..20，衣褶 + 冷色摆缘）
  P(o, 5, 28, 14, 3, C.robe);
  P(o, 4, 31, 16, 4, C.robe);
  P(o, 3, 35, 18, 4, C.robe);
  P(o, 5, 28, 1, 3, C.robeDark);
  P(o, 18, 28, 1, 3, C.robeDark);
  P(o, 4, 31, 1, 4, C.robeDark);
  P(o, 19, 31, 1, 4, C.robeDark);
  P(o, 3, 35, 1, 4, C.robeDeep);
  P(o, 20, 35, 1, 4, C.robeDeep);
  P(o, 7, 29, 1, 9, C.robeDark);
  P(o, 11, 30, 1, 8, C.robeDark);
  P(o, 15, 29, 1, 9, C.robeDark);
  P(o, 9, 31, 1, 5, C.robeHi);
  P(o, 13, 32, 1, 4, C.robeHi);
  P(o, 17, 32, 1, 5, C.robeDark);
  P(o, 3, 38, 18, 1, C.robeDeep);
  // 腰带 + 金扣
  P(o, 6, 26, 12, 2, C.beltBlue);
  P(o, 6, 26, 12, 1, C.beltBlueHi);
  P(o, 6, 27, 12, 1, C.beltBlueDark);
  P(o, 11, 26, 2, 2, C.gold);
  P(o, 11, 26, 1, 1, C.goldHi);
  P(o, 12, 27, 1, 1, C.goldDark);
  // 腰带垂尾
  P(o, 8, 28, 2, 5, C.beltBlue);
  P(o, 8, 28, 1, 5, C.beltBlueHi);
  P(o, 8, 33, 2, 1, C.beltBlueDark);
  P(o, 14, 28, 1, 4, C.beltBlue);
  P(o, 14, 32, 1, 1, C.beltBlueDark);
  // 玉佩 + 红穗
  P(o, 11, 28, 2, 2, '#6fbf9f');
  P(o, 11, 28, 1, 1, '#a6e6c8');
  P(o, 12, 30, 1, 1, '#4f9a7c');
  P(o, 11, 31, 2, 2, C.bandRed);
  P(o, 11, 33, 1, 1, C.bandRedDark);
  // 两袖（与躯干之间留 1px 缝，由外轮廓自动描出分界）
  sleeveArm(o, 0, C, sw, C.robeHi, C.robeDark);
  sleeveArm(o, 1, C, sw, null, C.robeDark);
}

function torsoUp(o, C, sw, ts) {
  P(o, 10, 16, 4, 1, C.skinDark);
  P(o, 11, 16, 2, 1, C.skin);
  // 肩线 + 躯干 x6..17
  P(o, 6, 17, 12, 1, C.robe);
  P(o, 6, 17, 4, 1, C.robeHi);
  P(o, 16, 17, 2, 1, C.robeDark);
  P(o, 6, 18, 12, 1, C.robe);
  P(o, 7, 18, 3, 1, C.robeHi);
  P(o, 6, 19, 12, 7, C.robe);
  P(o, 6, 19, 1, 7, C.robeDark);
  P(o, 17, 19, 1, 7, C.robeDark);
  // 后领（靛青立领）
  P(o, 9, 17, 6, 1, C.beltBlue);
  P(o, 10, 17, 4, 1, C.beltBlueHi);
  P(o, 9, 18, 1, 1, C.beltBlueDark);
  P(o, 14, 18, 1, 1, C.beltBlueDark);
  // 背部中缝与衣褶
  P(o, 12, 19, 1, 7, C.robeDark);
  P(o, 8, 20, 1, 5, C.robeDark);
  P(o, 15, 20, 1, 5, C.robeDark);
  P(o, 10, 22, 1, 1, C.robeDark);
  P(o, 14, 21, 1, 3, C.robeHi);
  // 下摆
  P(o, 5, 28, 14, 3, C.robe);
  P(o, 4, 31, 16, 4, C.robe);
  P(o, 3, 35, 18, 4, C.robe);
  P(o, 5, 28, 1, 3, C.robeDark);
  P(o, 18, 28, 1, 3, C.robeDark);
  P(o, 4, 31, 1, 4, C.robeDark);
  P(o, 19, 31, 1, 4, C.robeDark);
  P(o, 3, 35, 1, 4, C.robeDeep);
  P(o, 20, 35, 1, 4, C.robeDeep);
  P(o, 7, 29, 1, 9, C.robeDark);
  P(o, 12, 30, 1, 8, C.robeDark);
  P(o, 16, 29, 1, 9, C.robeDark);
  P(o, 9, 31, 1, 5, C.robeHi);
  P(o, 14, 32, 1, 4, C.robeHi);
  P(o, 3, 38, 18, 1, C.robeDeep);
  // 腰带 + 背后蝴蝶结
  P(o, 6, 26, 12, 2, C.beltBlue);
  P(o, 6, 26, 12, 1, C.beltBlueHi);
  P(o, 6, 27, 12, 1, C.beltBlueDark);
  P(o, 10, 25, 4, 3, C.beltBlue);
  P(o, 10, 25, 4, 1, C.beltBlueHi);
  P(o, 7, 26, 3, 2, C.beltBlueDark);
  P(o, 14, 26, 3, 2, C.beltBlueDark);
  P(o, 11, 26, 2, 2, C.gold);
  P(o, 11, 26, 1, 1, C.goldHi);
  P(o, 9, 28, 2, 7, C.beltBlue);
  P(o, 9, 28, 1, 7, C.beltBlueHi);
  P(o, 9, 34, 2, 1, C.beltBlueDark);
  P(o, 13, 28, 2, 5, C.beltBlue);
  P(o, 13, 33, 2, 1, C.beltBlueDark);
  // 两袖
  sleeveArm(o, 0, C, sw, C.robeHi, C.robeDark);
  sleeveArm(o, 1, C, sw, null, C.robeDark);
}

function torsoSide(o, C, sw, ts) {
  // 脖
  P(o, 9, 16, 4, 1, C.skinDark);
  P(o, 10, 16, 2, 1, C.skin);
  // 肩背
  P(o, 7, 17, 8, 1, C.robe);
  P(o, 6, 18, 11, 1, C.robe);
  P(o, 6, 18, 10, 8, C.robe);
  P(o, 6, 18, 1, 8, C.robeDark);
  P(o, 15, 18, 2, 8, C.robeDark);
  P(o, 8, 18, 4, 1, C.robeHi);
  P(o, 9, 20, 1, 5, C.robeDark);
  P(o, 13, 21, 1, 4, C.robeDark);
  // 立领（靛青）
  P(o, 13, 17, 3, 2, C.beltBlue);
  P(o, 14, 17, 2, 1, C.beltBlueHi);
  P(o, 12, 19, 1, 2, C.beltBlue);
  P(o, 12, 21, 1, 1, C.beltBlueDark);
  // 下摆（前摆微飘 + 后摆）
  P(o, 5, 28, 12, 1, C.robe);
  P(o, 5, 29, 12, 1, C.robe);
  P(o, 4, 30, 13, 4, C.robe);
  P(o, 4, 34, 14, 2, C.robe);
  P(o, 4, 36, 15, 2, C.robe);
  P(o, 4, 38, 16, 1, C.robeDeep);
  P(o, 4, 30, 1, 6, C.robeDark);
  P(o, 15, 30, 2, 6, C.robeDark);
  P(o, 8, 30, 1, 8, C.robeDark);
  P(o, 12, 31, 1, 7, C.robeDark);
  P(o, 6, 31, 1, 5, C.robeHi);
  P(o, 18, 36, 2, 3, C.robeDeep);
  P(o, 19, 37, 2, 2, C.robe);
  P(o, 20, 38, 1, 1, C.robeDark);
  // 腰带
  P(o, 6, 26, 12, 2, C.beltBlue);
  P(o, 6, 26, 12, 1, C.beltBlueHi);
  P(o, 6, 27, 12, 1, C.beltBlueDark);
  P(o, 7, 26, 2, 2, C.gold);
  P(o, 7, 26, 1, 1, C.goldHi);
  // 垂带
  P(o, 8, 28, 1, 6, C.beltBlue);
  P(o, 8, 33, 1, 1, C.beltBlueDark);
  P(o, 14, 28, 1, 4, C.beltBlue);
  // 单臂（大袖 + 袖缘 + 手）
  P(o, 8, 18 + sw, 3, 7 - sw, C.robe);
  P(o, 8, 18 + sw, 1, 7 - sw, C.robeHi);
  P(o, 11, 19 + sw, 1, 6 - sw, C.robeDark);
  P(o, 6, 25 + sw, 6, 4, C.robe);
  P(o, 6, 25 + sw, 1, 4, C.robeHi);
  P(o, 10, 25 + sw, 2, 4, C.robeDark);
  P(o, 6, 29 + sw, 6, 1, C.beltBlue);
  P(o, 6, 30 + sw, 6, 1, C.robeDeep);
  P(o, 7, 31 + sw, 3, 1, C.skinDark);
  P(o, 7, 32 + sw, 3, 1, C.skin);
  P(o, 7, 31 + sw, 1, 1, C.skinHi);
}

// 袖子：side=0 观察者左（受光），side=1 观察者右（背光）；手臂宽 3 + 大袖宽 4
function sleeveArm(o, side, C, sw, hi, sep) {
  if (side === 0) {
    // 左臂：x2..4（与躯干 x6 之间留 x5 缝）；大袖 x1..4
    P(o, 2, 18, 3, 7, C.robe);
    if (hi) P(o, 2, 18, 1, 7, hi);
    P(o, 4, 18, 1, 7, sep);
    P(o, 1, 25, 4, 4, C.robe);
    if (hi) P(o, 1, 25, 1, 4, hi);
    P(o, 3, 25, 2, 4, C.robeDark);
    P(o, 1, 29 + sw, 4, 1, C.beltBlue);
    P(o, 1, 30 + sw, 4, 1, C.robeDeep);
    P(o, 2, 31 + sw, 3, 2, C.skin);
    P(o, 2, 32 + sw, 3, 1, C.skinDark);
    P(o, 3, 31 + sw, 1, 1, C.skinHi);
  } else {
    // 右臂：x19..21（缝 x18）；大袖 x19..22
    P(o, 19, 18, 3, 7, C.robe);
    P(o, 19, 18, 1, 7, sep);
    P(o, 21, 18, 1, 7, C.robeDark);
    P(o, 19, 25, 4, 4, C.robe);
    P(o, 19, 25, 1, 4, C.robeDark);
    P(o, 22, 25, 1, 4, C.robeDark);
    P(o, 19, 29 + sw, 4, 1, C.beltBlue);
    P(o, 19, 30 + sw, 4, 1, C.robeDeep);
    P(o, 19, 31 + sw, 3, 2, C.skin);
    P(o, 19, 32 + sw, 3, 1, C.skinDark);
    P(o, 19, 31 + sw, 1, 1, C.skinHi);
  }
}

// ============================== 腿与靴 ==============================
// stance: 'stand' | 'leftUp' | 'rightUp' | 'midA' | 'midB'
function legsDown(o, C, stance) {
  const T = C.trouser, TD = C.trouserDark, TH = C.trouserHi;
  if (stance === 'leftUp') {
    // 左腿抬起
    P(o, 8, 39, 3, 4, T); P(o, 8, 39, 1, 4, TH);
    P(o, 7, 42, 4, 2, C.boot); P(o, 7, 42, 4, 1, C.bootHi);
    P(o, 7, 44, 4, 3, C.boot); P(o, 8, 44, 1, 3, C.bootHi);
    P(o, 7, 47, 5, 1, C.bootDark);
    // 右腿踏地
    P(o, 13, 39, 3, 6, TD); P(o, 13, 39, 3, 1, T);
    P(o, 12, 44, 4, 2, C.boot); P(o, 12, 44, 4, 1, C.bootHi);
    P(o, 12, 46, 4, 4, C.boot); P(o, 13, 46, 1, 4, C.bootHi);
    P(o, 12, 50, 5, 1, C.bootDark);
    P(o, 11, 39, 2, 6, '#242838');
    return;
  }
  if (stance === 'rightUp') {
    P(o, 8, 39, 3, 6, T); P(o, 8, 39, 1, 6, TH);
    P(o, 7, 44, 4, 2, C.boot); P(o, 7, 44, 4, 1, C.bootHi);
    P(o, 7, 46, 4, 4, C.boot); P(o, 8, 46, 1, 4, C.bootHi);
    P(o, 7, 50, 5, 1, C.bootDark);
    P(o, 13, 39, 3, 4, TD); P(o, 13, 39, 3, 1, T);
    P(o, 12, 42, 4, 2, C.boot); P(o, 12, 42, 4, 1, C.bootHi);
    P(o, 12, 44, 4, 3, C.boot); P(o, 13, 44, 1, 3, C.bootHi);
    P(o, 12, 47, 5, 1, C.bootDark);
    P(o, 11, 39, 2, 6, '#242838');
    return;
  }
  const dxL = stance === 'midA' ? -1 : 0;
  const dxR = stance === 'midA' ? 1 : 0;
  // 左腿
  P(o, 8 + dxL, 39, 3, 6, T); P(o, 8 + dxL, 39, 1, 6, TH);
  P(o, 8 + dxL, 43, 3, 1, TD);
  P(o, 7 + dxL, 44, 4, 2, C.boot); P(o, 7 + dxL, 44, 4, 1, C.bootHi);
  P(o, 7 + dxL, 46, 4, 4, C.boot); P(o, 8 + dxL, 46, 1, 4, C.bootHi);
  P(o, 8 + dxL, 49, 4, 1, C.bootHi);
  P(o, 7 + dxL, 50, 5, 1, C.bootDark);
  // 右腿
  P(o, 13 + dxR, 39, 3, 6, TD); P(o, 13 + dxR, 39, 3, 1, T);
  P(o, 12 + dxR, 44, 4, 2, C.boot); P(o, 12 + dxR, 44, 4, 1, C.bootHi);
  P(o, 12 + dxR, 46, 4, 4, C.boot); P(o, 13 + dxR, 46, 1, 4, C.bootHi);
  P(o, 12 + dxR, 50, 4, 1, C.bootDark);
  // 腿间暗影
  P(o, 11, 39, 2, 6, '#242838');
  P(o, 11, 47, 1, 4, '#15151c');
}

function legsSide(o, C, stance) {
  const T = C.trouser, TD = C.trouserDark, TH = C.trouserHi;
  // 前腿（左）/ 后腿（右）
  if (stance === 'leftUp') {
    P(o, 8, 39, 3, 4, T); P(o, 8, 39, 1, 4, TH);
    P(o, 7, 42, 4, 2, C.boot); P(o, 7, 42, 4, 1, C.bootHi);
    P(o, 6, 44, 5, 3, C.boot); P(o, 8, 44, 1, 3, C.bootHi);
    P(o, 5, 47, 6, 1, C.bootDark);
    P(o, 13, 39, 3, 6, TD); P(o, 13, 39, 3, 1, T);
    P(o, 12, 44, 4, 2, C.boot); P(o, 12, 44, 4, 1, C.bootHi);
    P(o, 12, 46, 4, 4, C.boot); P(o, 12, 50, 5, 1, C.bootDark);
    return;
  }
  if (stance === 'rightUp') {
    P(o, 8, 39, 3, 6, T); P(o, 8, 39, 1, 6, TH);
    P(o, 7, 44, 4, 2, C.boot); P(o, 7, 44, 4, 1, C.bootHi);
    P(o, 6, 46, 5, 4, C.boot); P(o, 8, 46, 1, 4, C.bootHi);
    P(o, 5, 50, 6, 1, C.bootDark);
    P(o, 13, 39, 3, 4, TD); P(o, 13, 39, 3, 1, T);
    P(o, 12, 42, 4, 2, C.boot); P(o, 12, 42, 4, 1, C.bootHi);
    P(o, 12, 44, 4, 3, C.boot); P(o, 12, 47, 4, 1, C.bootDark);
    return;
  }
  let fx = 0, bx = 0;
  if (stance === 'midA') { fx = -1; bx = 1; }
  if (stance === 'midB') { fx = 1; bx = -1; }
  // 前腿
  P(o, 8 + fx, 39, 3, 6, T); P(o, 8 + fx, 39, 1, 6, TH);
  P(o, 8 + fx, 43, 3, 1, TD);
  P(o, 7 + fx, 44, 4, 2, C.boot); P(o, 7 + fx, 44, 4, 1, C.bootHi);
  P(o, 6 + fx, 46, 5, 4, C.boot); P(o, 8 + fx, 46, 1, 4, C.bootHi);
  P(o, 5 + fx, 50, 6, 1, C.bootDark);
  // 后腿
  P(o, 13 + bx, 39, 3, 6, TD); P(o, 13 + bx, 39, 3, 1, T);
  P(o, 12 + bx, 44, 4, 2, C.boot); P(o, 12 + bx, 44, 4, 1, C.bootHi);
  P(o, 12 + bx, 46, 4, 4, C.boot); P(o, 13 + bx, 46, 1, 4, C.bootHi);
  P(o, 12 + bx, 50, 5, 1, C.bootDark);
}

// ============================== 职业造型叠加 ==============================
const STEEL = { hi: '#c8d2dc', base: '#8e9aa8', dark: '#5e6c7c', deep: '#3a4654' };
const BLACK = { hi: '#3e3e4e', base: '#22222c', dark: '#14141c' };
const STRAW = { hi: '#ecd08e', base: '#c8a660', dark: '#8e7038', deep: '#5e4822' };
const BEAD = '#6b4424';
const BEAD_HI = '#a67840';

function armor(o, dir, C, opt = {}) {
  const trim = opt.trim || null; // 金边（将军）
  const pl = (x, y, w, h, c) => P(o, x, y, w, h, c);
  if (dir === 'down' || dir === 'up') {
    // 肩甲
    for (const sx of [1, 18]) {
      pl(sx, 17, 5, 1, STEEL.hi);
      pl(sx, 18, 5, 2, STEEL.base);
      pl(sx, 20, 5, 1, STEEL.dark);
      pl(sx + (sx === 1 ? 4 : 0), 18, 1, 3, STEEL.deep);
      if (trim) pl(sx, 17, 5, 1, trim);
    }
    // 胸甲（背面简化为背甲）
    pl(7, 19, 10, 1, STEEL.hi);
    pl(7, 20, 10, 5, STEEL.base);
    pl(7, 20, 1, 5, STEEL.dark);
    pl(16, 20, 1, 5, STEEL.dark);
    pl(8, 22, 8, 1, STEEL.dark);
    pl(8, 24, 8, 1, STEEL.dark);
    if (trim) {
      pl(7, 19, 10, 1, trim);
      pl(11, 21, 2, 2, trim);
    } else {
      pl(11, 21, 2, 2, C.gold);
      pl(11, 21, 1, 1, C.goldHi);
    }
    // 护臂甲片
    for (const sx of [2, 19]) {
      pl(sx, 21, 3, 1, STEEL.dark);
      pl(sx, 22, 3, 1, STEEL.base);
    }
  } else {
    // 侧面肩甲 + 胸甲
    pl(6, 17, 5, 1, STEEL.hi);
    pl(6, 18, 5, 3, STEEL.base);
    pl(10, 18, 1, 3, STEEL.dark);
    pl(6, 21, 5, 1, STEEL.dark);
    pl(7, 20, 7, 5, STEEL.base);
    pl(7, 20, 1, 5, STEEL.dark);
    pl(13, 20, 1, 5, STEEL.dark);
    pl(8, 22, 5, 1, STEEL.dark);
    if (trim) { pl(6, 17, 5, 1, trim); pl(8, 21, 2, 2, trim); }
    else { pl(8, 21, 2, 2, C.gold); pl(8, 21, 1, 1, C.goldHi); }
  }
}

function helmet(o, dir, C, opt = {}) {
  const trim = opt.trim || null;
  if (dir === 'down') {
    P(o, 10, 1, 4, 1, C.bandRed);
    P(o, 11, 1, 2, 1, C.bandRedHi);
    P(o, 11, 2, 2, 4, STEEL.hi);
    P(o, 7, 2, 10, 1, STEEL.hi);
    P(o, 6, 3, 12, 3, opt.gold ? STEEL.base : STEEL.base);
    P(o, 15, 3, 3, 3, STEEL.dark);
    P(o, 8, 3, 2, 2, STEEL.hi);
    P(o, 5, 6, 14, 2, STEEL.dark);
    P(o, 5, 6, 14, 1, trim || STEEL.hi);
    P(o, 5, 7, 2, 4, STEEL.dark);
    P(o, 17, 7, 2, 4, STEEL.dark);
    P(o, 5, 7, 1, 3, STEEL.base);
    if (trim) P(o, 11, 2, 2, 4, trim);
  } else if (dir === 'up') {
    P(o, 10, 1, 4, 1, C.bandRed);
    P(o, 11, 1, 2, 1, C.bandRedHi);
    P(o, 11, 2, 2, 4, STEEL.hi);
    P(o, 7, 2, 10, 1, STEEL.hi);
    P(o, 6, 3, 12, 4, STEEL.base);
    P(o, 15, 3, 3, 4, STEEL.dark);
    P(o, 8, 3, 2, 2, STEEL.hi);
    P(o, 5, 7, 14, 1, trim || STEEL.hi);
    P(o, 6, 8, 12, 2, STEEL.dark);
    P(o, 7, 10, 10, 2, STEEL.base);
    P(o, 8, 10, 8, 1, STEEL.dark);
    P(o, 9, 12, 6, 1, STEEL.deep);
    if (trim) P(o, 11, 2, 2, 4, trim);
  } else {
    P(o, 10, 1, 4, 1, C.bandRed);
    P(o, 11, 1, 2, 1, C.bandRedHi);
    P(o, 11, 2, 2, 4, STEEL.hi);
    P(o, 7, 2, 8, 1, STEEL.hi);
    P(o, 5, 3, 11, 3, STEEL.base);
    P(o, 13, 3, 3, 3, STEEL.dark);
    P(o, 8, 3, 2, 2, STEEL.hi);
    P(o, 4, 6, 13, 2, STEEL.dark);
    P(o, 4, 6, 13, 1, trim || STEEL.hi);
    P(o, 14, 7, 3, 4, STEEL.dark);
    P(o, 13, 9, 3, 3, STEEL.base);
    P(o, 14, 11, 2, 1, STEEL.deep);
    if (trim) P(o, 11, 2, 2, 4, trim);
  }
}

function cape(o, dir, C, col, colHi, colDark) {
  if (dir === 'down') {
    // 披风只在肩侧露出
    P(o, 1, 17, 3, 2, colHi);
    P(o, 1, 19, 2, 10, col);
    P(o, 2, 29, 1, 4, colDark);
    P(o, 20, 17, 3, 2, col);
    P(o, 21, 19, 2, 10, colDark);
    P(o, 21, 29, 1, 4, colDark);
    P(o, 3, 17, 18, 1, col);
    P(o, 3, 17, 6, 1, colHi);
    P(o, 10, 17, 4, 1, C.gold);
  } else if (dir === 'up') {
    // 背面披风覆盖上身
    P(o, 4, 17, 16, 1, colHi);
    P(o, 3, 18, 18, 1, col);
    P(o, 3, 19, 18, 9, col);
    P(o, 2, 28, 20, 4, col);
    P(o, 2, 32, 20, 1, colDark);
    P(o, 3, 19, 1, 9, colDark);
    P(o, 20, 19, 1, 9, colDark);
    P(o, 7, 21, 1, 8, colDark);
    P(o, 12, 20, 1, 10, colDark);
    P(o, 16, 21, 1, 8, colDark);
    P(o, 8, 20, 1, 5, colHi);
    P(o, 14, 20, 1, 4, colHi);
    P(o, 10, 17, 4, 1, C.gold);
    P(o, 10, 17, 2, 1, C.goldHi);
  } else {
    // 侧面：披风在背后飘起
    P(o, 14, 17, 4, 2, colHi);
    P(o, 13, 19, 6, 8, col);
    P(o, 14, 27, 6, 4, col);
    P(o, 16, 31, 5, 3, col);
    P(o, 18, 34, 3, 2, colDark);
    P(o, 17, 19, 1, 12, colDark);
    P(o, 15, 20, 1, 6, colHi);
    P(o, 10, 17, 4, 1, col);
    P(o, 11, 17, 2, 1, C.gold);
  }
}

function beard(o, dir, C, col = '#2c2824', len = 4) {
  if (dir === 'down') {
    P(o, 9, 15, 2, 1, col); P(o, 13, 15, 2, 1, col);
    P(o, 11, 16, 2, len, col);
    P(o, 11, 16 + len, 2, 1, tintHex(col, 0.7));
  } else if (dir === 'side') {
    P(o, 5, 15, 2, 1, col);
    P(o, 5, 16, 2, len - 1, col);
    P(o, 6, 16 + len - 1, 1, 1, tintHex(col, 0.7));
  }
}

function roleOverlay(dir, o, C, ov, sw) {
  const role = ov.role;
  if (!role) return;
  switch (role) {
    case 'xiaoyao': {
      // 逍遥生：黛青方巾 + 月白广袖长袍 + 玉绦带 + 折扇——与剑侠客（紧袖束发金冠背剑）完全不同的造型结构
      const INK = ov.cap || '#2e3440';                 // 方巾黛青
      const INK2 = tintHex(INK, 1.18), INKD = tintHex(INK, 0.72), INKH = tintHex(INK, 1.45);
      const JADE = '#6fbf9f', JADEHI = '#a6e6c8';      // 玉绦
      const PAPER = '#e2d2a8', STICK = '#8a6a3e';      // 折扇扇面 / 扇骨
      if (dir === 'down') {
        // 书生方巾（盖住金冠与额带）：平顶折檐 + 玉帽正 + 双垂带随 rib 摆动
        P(o, 10, 0.5, 4, 1.5, INK);
        P(o, 10, 0.5, 2, 0.5, INKH);
        P(o, 8, 1.5, 8, 1.75, INK);
        P(o, 7, 3.25, 10, 3.5, INK2);
        P(o, 8, 3.5, 3, 0.5, INKH);
        P(o, 14, 5, 2, 0.75, INKD);
        P(o, 6.5, 6.75, 11, 2.25, INKD);
        P(o, 7, 6, 10, 0.75, INKD);
        P(o, 11.5, 3.75, 1.5, 1.5, JADE);            // 帽正玉片
        P(o, 11.75, 4, 0.5, 0.5, JADEHI);
        P(o, 16.5, 6.5, 1.5, 4.5 + sw, C.bandRed);  // 右垂带
        P(o, 16.5, 6.5, 0.5, 4.5 + sw, C.bandRedHi);
        P(o, 5.5, 6.5, 1, 3, C.bandRedDark);         // 左短带
        P(o, 6, 9, 1.5, 2, C.hair); P(o, 16, 9, 1.5, 2, C.hair); // 鬓发
        // 广袖（盖住原紧袖）：肩袖 + 垂坠袖口 + 袖缘
        P(o, 1.5, 17.5, 4.5, 4.5, C.robe);
        P(o, 0.5, 21, 5.5, 5.5, C.robeDark);
        P(o, 0, 25.5, 6.5, 7.5, C.robe);
        P(o, 0, 32, 6.5, 0.75, C.beltBlue);
        P(o, 2, 27, 0.5, 5, C.robeDark);
        P(o, 2.25, 32.75, 2.5, 2, C.skin);           // 左手露袖
        const ry = sw;
        P(o, 17.5, 17.5, 4.5, 4.5, C.robeDark);
        P(o, 18, 21 + ry, 5.5, 5.5, C.robe);
        P(o, 17.5, 25.5 + ry, 6.5, 7.5, C.robeDark);
        P(o, 17.5, 32 + ry, 6.5, 0.75, C.beltBlue);
        P(o, 21.5, 27 + ry, 0.5, 5, C.robeHi);
        P(o, 20.25, 32.75 + ry, 2.5, 2, C.skin);     // 右手露袖
        // 右手折扇：合拢垂持，扇骨分缕 + 扇坠
        P(o, 19.5, 34 + ry, 3, 7, PAPER);
        P(o, 20.5, 34 + ry, 0.5, 7, STICK);
        P(o, 19.5, 40 + ry, 3, 1, STICK);
        P(o, 20.25, 41 + ry, 1, 2, C.tassel);
        // 玉绦腰扣（替换金扣）+ 绦穗
        P(o, 11, 26, 2, 2, JADE);
        P(o, 11, 26, 1, 1, JADEHI);
        P(o, 11.5, 28, 1, 3.5, C.tassel);
        P(o, 12.75, 28, 0.5, 2.5, C.beltBlueDark);
        // 长袍下摆（盖住裤腿，双开衩露靴）：受光 / 中缝 / 摆缘
        P(o, 3.5, 36, 17, 10, C.robe);
        P(o, 3.5, 36, 0.75, 10, C.robeDark);
        P(o, 19.75, 36, 0.75, 10, C.robeDark);
        P(o, 11.5, 38, 0.75, 8, C.robeDark);
        P(o, 5.5, 37, 0.75, 8, C.robeHi);
        P(o, 9, 37, 0.5, 7, C.robeHi);
        P(o, 6.5, 44, 0.5, 2, C.robeDark);
        P(o, 15, 44, 0.5, 2, C.robeDark);
        P(o, 3.5, 45.25, 17, 0.75, C.robeDeep);
      } else if (dir === 'up') {
        // 巾后：素面顶 + 系结双垂带
        P(o, 9, 1, 6, 2, INK);
        P(o, 9, 1, 3, 0.5, INKH);
        P(o, 7.5, 3, 9, 3.5, INK2);
        P(o, 6.5, 6.5, 11, 2.5, INKD);
        P(o, 11, 6.5, 2, 1.5, C.bandRedHi);          // 系结
        P(o, 9, 8, 1.5, 5 + sw, C.bandRed);
        P(o, 13, 8, 1.5, 5 + sw, C.bandRedDark);
        // 广袖背影
        P(o, 1.5, 17.5, 4.5, 4.5, C.robe);
        P(o, 0.5, 21, 5.5, 5.5, C.robeDark);
        P(o, 0, 25.5, 6, 7, C.robe);
        P(o, 0, 31.5, 6, 0.75, C.beltBlue);
        P(o, 17, 17.5, 4.5, 4.5, C.robeDark);
        P(o, 16.5, 21, 5.5, 5.5, C.robe);
        P(o, 17.5, 25.5, 6, 7, C.robeDark);
        P(o, 17.5, 31.5, 6, 0.75, C.beltBlue);
        // 背后别扇（扇尾露出）
        P(o, 12.5, 20, 2.5, 4, PAPER);
        P(o, 13.25, 20, 0.5, 4, STICK);
        P(o, 12.5, 23.5, 2.5, 0.75, STICK);
        // 腰绦活结 + 双垂穗
        P(o, 10.5, 26, 3, 2, C.beltBlue);
        P(o, 11, 26.25, 2, 0.75, C.beltBlueHi);
        P(o, 9, 28, 1.5, 5, C.tassel);
        P(o, 12.5, 28, 1.5, 4, C.beltBlueDark);
        // 长袍下摆背面
        P(o, 3.5, 36, 17, 10, C.robe);
        P(o, 3.5, 36, 0.75, 10, C.robeDark);
        P(o, 19.75, 36, 0.75, 10, C.robeDark);
        P(o, 11.5, 36, 0.75, 9.5, C.robeDark);
        P(o, 8, 37, 0.75, 7, C.robeHi);
        P(o, 3.5, 45.25, 17, 0.75, C.robeDeep);
      } else {
        // 侧面（朝左）：巾侧檐 + 后垂带 + 大袖垂摆 + 手前折扇 + 袍摆前衩
        P(o, 8, 1, 6, 1.5, INK);
        P(o, 8, 1, 3, 0.5, INKH);
        P(o, 7, 2.5, 8, 1.75, INK);
        P(o, 7, 3, 9, 4, INK2);
        P(o, 5, 6.5, 9, 0.75, INKD);                 // 前檐伸出
        P(o, 6.5, 6.75, 10.5, 2.25, INKD);
        P(o, 14.5, 7, 1.5, 5 + sw, C.bandRed);      // 后垂带
        P(o, 14.5, 7, 0.5, 5 + sw, C.bandRedHi);
        P(o, 6, 9, 1, 2, C.hair);                     // 鬓发
        // 大袖垂摆（前侧）
        P(o, 3.5, 19.5, 6, 9, C.robe);
        P(o, 3.5, 27.5, 6, 0.75, C.beltBlue);
        P(o, 8.5, 19.5, 1.5, 9, C.robeDark);
        P(o, 4.5, 22, 0.5, 5, C.robeHi);
        P(o, 5, 28.25, 2, 2, C.skin);                 // 手
        // 手前折扇（斜置合拢）
        P(o, 2.25, 27, 2.5, 5.5, PAPER);
        P(o, 3, 27, 0.5, 5.5, STICK);
        P(o, 2.25, 31.75, 2.5, 0.75, STICK);
        P(o, 3.25, 32.5, 0.75, 1.5, C.tassel);
        // 腰绦玉扣
        P(o, 8.5, 26, 2, 1.5, JADE);
        P(o, 8.5, 26, 0.75, 0.75, JADEHI);
        // 袍摆侧影（前衩露靴）
        P(o, 4, 36, 13, 10, C.robe);
        P(o, 4, 36, 0.75, 10, C.robeDark);
        P(o, 15.75, 36, 1.25, 10, C.robeDark);
        P(o, 6, 38, 0.75, 8, C.robeDark);
        P(o, 7.5, 37, 0.5, 7, C.robeHi);
        P(o, 4, 45.25, 13, 0.75, C.robeDeep);
      }
      break;
    }
    case 'guard': {
      helmet(o, dir, C);
      armor(o, dir, C);
      break;
    }
    case 'general': {
      cape(o, dir, C, '#8e2a24', '#b8423a', '#5e1a16');
      // 披风在背面时画在剑之前（见 paintHero 顺序），此处只画盔甲
      helmet(o, dir, C, { trim: C.gold });
      armor(o, dir, C, { trim: C.gold });
      break;
    }
    case 'official': {
      // 乌纱帽 + 展角
      if (dir === 'down') {
        P(o, 8, 2, 8, 2, BLACK.base); P(o, 8, 2, 3, 1, BLACK.hi);
        P(o, 7, 4, 10, 3, BLACK.base); P(o, 7, 4, 10, 1, BLACK.hi);
        P(o, 8, 6, 8, 1, C.gold);
        P(o, 8, 6, 2, 1, C.goldHi);
        P(o, 1, 5, 6, 1, BLACK.base); P(o, 1, 5, 2, 1, BLACK.hi);
        P(o, 17, 5, 6, 1, BLACK.base); P(o, 19, 5, 2, 1, BLACK.hi);
        P(o, 1, 4, 1, 2, BLACK.dark); P(o, 22, 4, 1, 2, BLACK.dark);
      } else if (dir === 'up') {
        P(o, 8, 2, 8, 2, BLACK.base); P(o, 8, 2, 3, 1, BLACK.hi);
        P(o, 7, 4, 10, 3, BLACK.base); P(o, 7, 4, 10, 1, BLACK.hi);
        P(o, 8, 6, 8, 1, C.gold);
        P(o, 1, 5, 6, 1, BLACK.base); P(o, 1, 5, 2, 1, BLACK.hi);
        P(o, 17, 5, 6, 1, BLACK.base); P(o, 19, 5, 2, 1, BLACK.hi);
        P(o, 1, 4, 1, 2, BLACK.dark); P(o, 22, 4, 1, 2, BLACK.dark);
      } else {
        P(o, 8, 2, 8, 2, BLACK.base); P(o, 8, 2, 3, 1, BLACK.hi);
        P(o, 7, 4, 9, 3, BLACK.base); P(o, 7, 4, 9, 1, BLACK.hi);
        P(o, 8, 6, 7, 1, C.gold);
        P(o, 15, 4, 7, 1, BLACK.base); P(o, 18, 4, 3, 1, BLACK.hi);
        P(o, 20, 3, 2, 2, BLACK.dark);
      }
      if (!ov.noBeard) beard(o, dir, C, '#2c2824', 4);
      // 补子（胸前方补）
      if (dir === 'down') {
        P(o, 9, 20, 6, 6, '#8a2c22');
        P(o, 10, 21, 4, 4, C.gold);
        P(o, 11, 22, 2, 2, '#8a2c22');
        P(o, 10, 21, 1, 1, C.goldHi);
      } else if (dir === 'side') {
        P(o, 7, 20, 5, 5, '#8a2c22');
        P(o, 8, 21, 3, 3, C.gold);
        P(o, 9, 22, 1, 1, '#8a2c22');
      }
      break;
    }
    case 'monk': {
      // 袈裟：朱红金栏斜披
      const K = '#9c3026', KH = '#c0503c', KD = '#6e1f18', KG = '#d9b24a';
      if (dir === 'down') {
        P(o, 4, 18, 6, 4, K); P(o, 4, 18, 6, 1, KH);
        P(o, 7, 21, 7, 4, K); P(o, 7, 21, 2, 1, KH);
        P(o, 10, 24, 8, 4, K); P(o, 10, 24, 2, 1, KH);
        P(o, 5, 20, 1, 2, KD); P(o, 9, 23, 1, 2, KD); P(o, 13, 26, 1, 2, KD);
        P(o, 4, 21, 6, 1, KG); P(o, 8, 24, 5, 1, KG); P(o, 5, 19, 1, 5, KG);
        // 佛珠
        for (const [bx, by] of [[8, 19], [9, 21], [10, 22], [11, 23], [12, 23], [13, 22], [14, 21], [15, 19]]) {
          P(o, bx, by, 1, 1, BEAD); P(o, bx, by, 1, 1, BEAD);
        }
        P(o, 10, 22, 1, 1, BEAD_HI); P(o, 13, 22, 1, 1, BEAD_HI);
        P(o, 11, 23, 2, 1, C.gold);
      } else if (dir === 'up') {
        P(o, 5, 18, 12, 9, K); P(o, 5, 18, 12, 1, KH);
        P(o, 8, 19, 1, 7, KG); P(o, 11, 19, 1, 7, KG); P(o, 14, 19, 1, 7, KG);
        P(o, 5, 22, 12, 1, KG);
      } else {
        P(o, 5, 18, 10, 9, K); P(o, 5, 18, 8, 1, KH);
        P(o, 6, 19, 1, 7, KG); P(o, 10, 19, 1, 7, KG); P(o, 14, 19, 1, 7, KD);
        P(o, 5, 22, 10, 1, KG);
        for (const [bx, by] of [[7, 20], [9, 22], [11, 23]]) P(o, bx, by, 1, 1, BEAD);
      }
      break;
    }
    case 'lady': {
      const SH = ov.shawl || '#f6e9ee';
      const SHD = tintHex(SH, 0.8);
      const SHOE = ov.shoe || '#a83a4a';
      // 发髻与簪花
      if (dir === 'down' || dir === 'up') {
        P(o, 9, 1, 6, 3, C.hair);
        P(o, 10, 1, 3, 1, C.hairHi);
        P(o, 8, 2, 8, 2, C.hair);
        P(o, 7, 2, 2, 1, C.gold); P(o, 15, 2, 2, 1, C.gold);
        P(o, 7, 1, 1, 1, C.bandRed); P(o, 16, 1, 1, 1, C.bandRed);
        P(o, 13, 1, 1, 1, C.goldHi);
      } else {
        P(o, 11, 1, 5, 3, C.hair);
        P(o, 12, 1, 3, 1, C.hairHi);
        P(o, 9, 2, 8, 2, C.hair);
        P(o, 14, 2, 3, 1, C.gold);
        P(o, 15, 1, 1, 1, C.bandRed);
        P(o, 8, 2, 1, 1, C.gold);
      }
      // 垂发
      if (dir === 'down') { P(o, 6, 12, 1, 5, C.hair); P(o, 17, 12, 1, 5, C.hair); }
      if (dir === 'up') { P(o, 6, 9, 1, 8, C.hair); P(o, 17, 9, 1, 8, C.hair); }
      if (dir === 'side') { P(o, 12, 15, 2, 5, C.hair); }
      // 披帛
      if (dir === 'down') {
        P(o, 1, 21, 2, 10, SH); P(o, 1, 31, 2, 4, SHD); P(o, 2, 21, 1, 10, SHD);
        P(o, 21, 21, 2, 10, SH); P(o, 21, 31, 2, 4, SHD); P(o, 21, 21, 1, 10, SHD);
      } else if (dir === 'up') {
        P(o, 1, 21, 2, 10, SH); P(o, 1, 31, 2, 5, SHD); P(o, 21, 21, 2, 10, SH); P(o, 21, 31, 2, 5, SHD);
      } else {
        P(o, 16, 19, 3, 8, SH); P(o, 17, 27, 3, 6, SH); P(o, 16, 33, 2, 4, SHD);
        P(o, 18, 19, 1, 8, SHD); P(o, 19, 27, 1, 7, SHD);
      }
      // 长裙（盖住裤靴）
      if (dir === 'down' || dir === 'up') {
        P(o, 4, 28, 16, 7, C.robe); P(o, 3, 35, 18, 9, C.robe); P(o, 2, 44, 20, 3, C.robe);
        P(o, 3, 35, 1, 9, C.robeDark); P(o, 20, 35, 1, 9, C.robeDark);
        P(o, 7, 30, 1, 14, C.robeDark); P(o, 12, 29, 1, 15, C.robeDark); P(o, 16, 30, 1, 14, C.robeDark);
        P(o, 5, 32, 1, 10, C.robeHi); P(o, 14, 33, 1, 8, C.robeHi);
        P(o, 2, 46, 20, 1, C.robeDeep);
        P(o, 2, 44, 20, 1, C.gold); P(o, 2, 44, 4, 1, C.goldHi);
        // 绣鞋
        P(o, 8, 47, 3, 3, SHOE); P(o, 13, 47, 3, 3, SHOE);
        P(o, 8, 47, 1, 1, C.goldHi); P(o, 13, 47, 1, 1, C.goldHi);
        P(o, 8, 49, 4, 1, C.robeDeep); P(o, 13, 49, 4, 1, C.robeDeep);
      } else {
        P(o, 5, 28, 12, 7, C.robe); P(o, 4, 35, 13, 9, C.robe); P(o, 4, 44, 14, 3, C.robe);
        P(o, 4, 35, 1, 9, C.robeDark); P(o, 16, 35, 1, 9, C.robeDark);
        P(o, 8, 30, 1, 14, C.robeDark); P(o, 12, 29, 1, 15, C.robeDark);
        P(o, 6, 32, 1, 10, C.robeHi);
        P(o, 4, 46, 14, 1, C.robeDeep);
        P(o, 4, 44, 14, 1, C.gold);
        P(o, 6, 47, 4, 3, SHOE); P(o, 6, 47, 1, 1, C.goldHi);
        P(o, 5, 49, 5, 1, C.robeDeep);
        P(o, 12, 48, 3, 2, SHOE);
      }
      break;
    }
    case 'vendor': {
      // 布巾幞头 + 围裙 + 挽袖
      const CAP = ov.cap || '#3a4a5e';
      const CAPD = tintHex(CAP, 0.72);
      const CAPH = tintHex(CAP, 1.3);
      if (dir === 'down') {
        P(o, 6, 3, 12, 4, CAP); P(o, 6, 3, 4, 1, CAPH); P(o, 15, 4, 3, 2, CAPD);
        P(o, 7, 7, 10, 1, CAPD);
        P(o, 10, 1, 4, 2, CAP); P(o, 10, 1, 2, 1, CAPH);
      } else if (dir === 'up') {
        P(o, 6, 3, 12, 4, CAP); P(o, 6, 3, 4, 1, CAPH); P(o, 15, 4, 3, 2, CAPD);
        P(o, 7, 7, 10, 1, CAPD);
        P(o, 10, 1, 4, 2, CAP); P(o, 10, 1, 2, 1, CAPH);
        P(o, 9, 8, 2, 5, CAPD); P(o, 13, 8, 2, 4, CAPD);
      } else {
        P(o, 6, 3, 10, 4, CAP); P(o, 6, 3, 3, 1, CAPH); P(o, 13, 4, 2, 2, CAPD);
        P(o, 6, 7, 10, 1, CAPD);
        P(o, 10, 1, 4, 2, CAP); P(o, 10, 1, 2, 1, CAPH);
        P(o, 15, 7, 2, 4, CAPD);
      }
      // 围裙
      const AP = ov.apron || '#7a5a3a';
      const APD = tintHex(AP, 0.78), APH = tintHex(AP, 1.18);
      if (dir === 'down') {
        P(o, 8, 26, 8, 2, AP); P(o, 7, 28, 10, 9, AP);
        P(o, 7, 28, 10, 1, APH); P(o, 7, 36, 10, 1, APD);
        P(o, 8, 26, 1, 2, AP); P(o, 15, 26, 1, 2, AP);
        P(o, 11, 31, 2, 2, APD);
      } else if (dir === 'side') {
        P(o, 7, 26, 6, 2, AP); P(o, 6, 28, 7, 9, AP);
        P(o, 6, 28, 7, 1, APH); P(o, 6, 36, 7, 1, APD);
      } else {
        P(o, 9, 26, 6, 1, AP); P(o, 10, 27, 4, 2, APD);
      }
      break;
    }
    case 'merchant': {
      // 员外巾 + 胡须 + 对襟褂 + 铜钱纹
      const VEST = ov.vest || '#3a4a66';
      const VD = tintHex(VEST, 0.75), VH = tintHex(VEST, 1.25);
      if (dir === 'down' || dir === 'up') {
        P(o, 8, 1, 8, 2, BLACK.base); P(o, 8, 1, 3, 1, BLACK.hi);
        P(o, 7, 3, 10, 4, BLACK.base); P(o, 7, 3, 10, 1, BLACK.hi);
        P(o, 9, 7, 6, 1, BLACK.dark);
        P(o, 9, 8, 2, 3, BLACK.dark); P(o, 13, 8, 2, 3, BLACK.dark);
        if (dir === 'down') {
          P(o, 5, 18, 4, 10, VEST); P(o, 15, 18, 4, 10, VEST);
          P(o, 5, 18, 1, 10, VH); P(o, 15, 18, 1, 10, VH);
          P(o, 8, 18, 1, 10, VD); P(o, 15, 18, 1, 10, VD);
          P(o, 5, 28, 4, 3, VEST); P(o, 15, 28, 4, 3, VEST);
          P(o, 5, 30, 4, 1, VD); P(o, 15, 30, 4, 1, VD);
          for (const by of [20, 23, 26]) { P(o, 10, by, 1, 1, C.gold); P(o, 13, by, 1, 1, C.gold); }
        } else {
          P(o, 5, 18, 14, 3, VEST); P(o, 5, 18, 14, 1, VH);
          P(o, 5, 21, 3, 7, VEST); P(o, 16, 21, 3, 7, VEST);
          P(o, 5, 21, 1, 7, VH); P(o, 18, 21, 1, 7, VD);
          // 背面圆形团纹
          P(o, 10, 21, 4, 1, C.gold); P(o, 9, 22, 1, 3, C.gold); P(o, 14, 22, 1, 3, C.gold);
          P(o, 10, 25, 4, 1, C.gold); P(o, 11, 23, 2, 1, C.goldHi);
        }
      } else {
        P(o, 8, 1, 8, 2, BLACK.base); P(o, 8, 1, 3, 1, BLACK.hi);
        P(o, 7, 3, 9, 4, BLACK.base); P(o, 7, 3, 9, 1, BLACK.hi);
        P(o, 9, 7, 6, 1, BLACK.dark);
        P(o, 15, 8, 2, 2, BLACK.dark);
        P(o, 6, 18, 10, 3, VEST); P(o, 6, 18, 6, 1, VH);
        P(o, 6, 21, 4, 7, VEST); P(o, 11, 21, 3, 7, VEST);
        P(o, 13, 21, 2, 7, VD);
        P(o, 7, 21, 1, 5, VH);
      }
      if (dir === 'down') {
        P(o, 9, 15, 2, 1, '#2c2824'); P(o, 13, 15, 2, 1, '#2c2824');
        P(o, 11, 16, 2, 3, '#2c2824'); P(o, 11, 19, 1, 1, '#1c1816');
      } else if (dir === 'side') {
        P(o, 5, 15, 2, 1, '#2c2824'); P(o, 5, 16, 2, 3, '#2c2824'); P(o, 6, 19, 1, 1, '#1c1816');
      }
      break;
    }
    case 'scholar': {
      // 方巾 + 垂带 + 长衫宽缘
      const CAP = ov.cap || '#243244';
      const CAPH = tintHex(CAP, 1.35), CAPD = tintHex(CAP, 0.72);
      if (dir === 'down' || dir === 'up') {
        P(o, 9, 1, 6, 3, CAP); P(o, 9, 1, 2, 3, CAPH);
        P(o, 7, 4, 10, 2, CAP); P(o, 7, 4, 10, 1, CAPH);
        P(o, 7, 6, 10, 1, CAPD);
        if (dir === 'up') { P(o, 9, 7, 2, 11, CAPD); P(o, 13, 7, 2, 9, CAPD); }
        else { P(o, 8, 7, 1, 5, CAPD); P(o, 15, 7, 1, 5, CAPD); }
      } else {
        P(o, 9, 1, 7, 3, CAP); P(o, 9, 1, 2, 3, CAPH);
        P(o, 7, 4, 10, 2, CAP); P(o, 7, 4, 10, 1, CAPH);
        P(o, 7, 6, 10, 1, CAPD);
        P(o, 15, 7, 2, 9, CAPD);
      }
      // 长衫下摆加宽 + 蓝色缘边
      if (dir === 'down' || dir === 'up') {
        P(o, 2, 35, 20, 1, C.beltBlue); P(o, 2, 36, 20, 1, C.beltBlueDark);
        P(o, 2, 38, 20, 1, C.beltBlue); P(o, 10, 35, 4, 4, C.beltBlueDark);
        P(o, 11, 28, 2, 8, C.beltBlue); P(o, 11, 28, 1, 8, C.beltBlueHi);
      } else {
        P(o, 4, 35, 14, 1, C.beltBlue); P(o, 4, 36, 15, 1, C.beltBlueDark);
        P(o, 4, 38, 16, 1, C.beltBlue);
      }
      break;
    }
    case 'smith': {
      // 头巾 + 皮革围裙 + 络腮胡
      const AP = ov.apron || '#6a4426';
      const APD = tintHex(AP, 0.72), APH = tintHex(AP, 1.25);
      if (dir === 'down') {
        P(o, 6, 4, 12, 3, '#3a2e24'); P(o, 6, 4, 4, 1, '#5a4636'); P(o, 7, 7, 10, 1, '#261c14');
        P(o, 16, 3, 2, 3, '#3a2e24');
        P(o, 9, 15, 6, 2, '#2c221a'); P(o, 9, 15, 2, 1, '#4a382a'); P(o, 13, 15, 2, 1, '#4a382a');
        P(o, 10, 17, 4, 2, '#2c221a');
        P(o, 8, 18, 2, 2, AP); P(o, 14, 18, 2, 2, AP);
        P(o, 8, 20, 8, 5, AP); P(o, 8, 25, 12, 11, AP);
        P(o, 8, 20, 8, 1, APH); P(o, 8, 25, 12, 1, APH);
        P(o, 8, 30, 12, 1, APD); P(o, 8, 35, 12, 1, APD);
        P(o, 13, 27, 3, 3, APD); P(o, 14, 28, 1, 1, C.gold);
        P(o, 2, 25, 3, 3, C.skin); P(o, 19, 25, 3, 3, C.skin);
        P(o, 2, 27, 3, 1, C.skinDark); P(o, 19, 27, 3, 1, C.skinDark);
      } else if (dir === 'up') {
        P(o, 6, 4, 12, 3, '#3a2e24'); P(o, 6, 4, 4, 1, '#5a4636'); P(o, 7, 7, 10, 1, '#261c14');
        P(o, 9, 19, 1, 8, AP); P(o, 14, 19, 1, 8, AP);
        P(o, 10, 21, 4, 1, AP); P(o, 6, 27, 12, 8, AP); P(o, 6, 27, 12, 1, APH);
        P(o, 6, 34, 12, 1, APD);
      } else {
        P(o, 6, 4, 10, 3, '#3a2e24'); P(o, 6, 4, 3, 1, '#5a4636'); P(o, 6, 7, 10, 1, '#261c14');
        P(o, 14, 7, 2, 3, '#261c14');
        P(o, 5, 15, 3, 2, '#2c221a'); P(o, 6, 17, 2, 2, '#2c221a');
        P(o, 8, 18, 1, 4, AP); P(o, 6, 20, 5, 5, AP); P(o, 6, 25, 8, 11, AP);
        P(o, 6, 20, 5, 1, APH); P(o, 6, 25, 8, 1, APH);
        P(o, 6, 35, 8, 1, APD);
        P(o, 8, 25, 3, 3, C.skin); P(o, 8, 27, 3, 1, C.skinDark);
      }
      break;
    }
    case 'escort': {
      const CAPE = ov.cape || '#7a2a24';
      cape(o, dir, C, CAPE, tintHex(CAPE, 1.25), tintHex(CAPE, 0.66));
      // 武巾（红带加宽）
      if (dir === 'down' || dir === 'up') {
        P(o, 6, 7, 12, 2, C.bandRed); P(o, 6, 7, 12, 1, C.bandRedHi);
        P(o, 16, 8, 2, 4, C.bandRedDark);
      } else {
        P(o, 5, 7, 12, 2, C.bandRed); P(o, 5, 7, 6, 1, C.bandRedHi);
        P(o, 15, 8, 4, 2, C.bandRedDark);
      }
      // 皮护腕
      if (dir === 'down' || dir === 'up') {
        P(o, 2, 23, 3, 2, LEATHER); P(o, 19, 23, 3, 2, LEATHER);
        P(o, 3, 23, 1, 2, C.gold); P(o, 19, 23, 1, 2, C.gold);
      } else {
        P(o, 9, 23, 3, 2, LEATHER); P(o, 10, 23, 1, 2, C.gold);
      }
      break;
    }
    case 'taoist': {
      // 道冠 + 金簪 + 太极图
      const CROWN = ov.crown || '#2a3a56';
      if (dir === 'down' || dir === 'up') {
        P(o, 9, 1, 6, 2, CROWN); P(o, 9, 1, 6, 1, tintHex(CROWN, 1.5));
        P(o, 10, 3, 4, 1, tintHex(CROWN, 0.72));
        P(o, 6, 2, 2, 1, C.gold); P(o, 16, 2, 2, 1, C.gold); P(o, 7, 2, 1, 1, C.goldHi);
        P(o, 10, 1, 1, 1, C.goldHi);
      } else {
        P(o, 9, 1, 6, 2, CROWN); P(o, 9, 1, 6, 1, tintHex(CROWN, 1.5));
        P(o, 10, 3, 4, 1, tintHex(CROWN, 0.72));
        P(o, 6, 2, 2, 1, C.gold); P(o, 14, 2, 2, 1, C.gold);
      }
      // 太极八卦（胸/背）
      const W2 = '#e8e2d2', D2 = '#24242e', GD = C.gold;
      if (dir === 'down' || dir === 'up') {
        const cx = 12, cy = 22;
        for (const [dx, dy] of [[-2, -1], [-2, 0], [-1, -2], [0, -3], [1, -3], [2, -2], [3, -1], [3, 0], [3, 1], [2, 2], [1, 3], [0, 3], [-1, 3], [-2, 2], [-3, 1], [-3, 0], [-3, -1], [-2, -2], [1, -2], [2, -1], [2, 0], [1, 1], [0, 2], [-1, 1], [-1, 0]]) {
          P(o, cx + dx, cy + dy, 1, 1, GD);
        }
        P(o, 10, 20, 4, 4, W2); P(o, 11, 20, 2, 2, D2); P(o, 12, 22, 2, 2, D2); P(o, 11, 20, 1, 1, W2);
        P(o, 10, 24, 4, 1, D2); P(o, 14, 21, 1, 3, W2);
        P(o, 10, 20, 4, 1, GD); P(o, 10, 24, 4, 1, GD); P(o, 10, 20, 1, 5, GD); P(o, 14, 20, 1, 5, GD);
      } else {
        P(o, 7, 20, 5, 1, GD); P(o, 7, 24, 5, 1, GD); P(o, 7, 20, 1, 5, GD); P(o, 12, 20, 1, 5, GD);
        P(o, 8, 21, 3, 3, W2); P(o, 9, 21, 2, 2, D2); P(o, 9, 23, 1, 1, D2);
      }
      // 大袖金边
      if (dir === 'down' || dir === 'up') {
        P(o, 1, 29, 4, 1, C.gold); P(o, 19, 29, 4, 1, C.gold);
      } else {
        P(o, 6, 29, 6, 1, C.gold);
      }
      break;
    }
    case 'boatman': {
      // 斗笠 + 颈巾
      if (dir === 'down' || dir === 'up') {
        P(o, 10, 1, 4, 1, STRAW.hi);
        P(o, 9, 2, 6, 1, STRAW.hi); P(o, 10, 2, 4, 1, STRAW.base);
        P(o, 7, 3, 10, 1, STRAW.base); P(o, 11, 3, 4, 1, STRAW.hi);
        P(o, 5, 4, 14, 1, STRAW.base); P(o, 9, 4, 6, 1, STRAW.hi);
        P(o, 2, 5, 20, 1, STRAW.base); P(o, 6, 5, 12, 1, STRAW.hi);
        P(o, 1, 6, 22, 1, STRAW.dark);
        P(o, 10, 3, 1, 3, STRAW.dark); P(o, 13, 3, 1, 3, STRAW.dark);
        P(o, 7, 4, 1, 2, STRAW.dark); P(o, 16, 4, 1, 2, STRAW.dark);
        if (dir === 'down') {
          P(o, 8, 16, 8, 2, '#d8d0c0'); P(o, 8, 16, 8, 1, '#f0e8d8');
          P(o, 8, 18, 2, 5, '#c8c0b0'); P(o, 8, 22, 2, 1, '#a8a090');
        } else {
          P(o, 9, 16, 6, 2, '#d8d0c0');
        }
      } else {
        P(o, 10, 1, 4, 1, STRAW.hi);
        P(o, 9, 2, 5, 1, STRAW.hi); P(o, 10, 2, 3, 1, STRAW.base);
        P(o, 7, 3, 8, 1, STRAW.base); P(o, 11, 3, 3, 1, STRAW.hi);
        P(o, 5, 4, 11, 1, STRAW.base);
        P(o, 2, 5, 18, 1, STRAW.base); P(o, 6, 5, 10, 1, STRAW.hi);
        P(o, 1, 6, 21, 1, STRAW.dark);
        P(o, 10, 3, 1, 3, STRAW.dark); P(o, 13, 3, 1, 3, STRAW.dark);
        P(o, 8, 16, 6, 2, '#d8d0c0'); P(o, 8, 16, 5, 1, '#f0e8d8');
        P(o, 6, 18, 2, 4, '#c8c0b0');
      }
      break;
    }
    case 'foreign': {
      // 缠头巾 + 金簪宝石 + 胡须
      const TB = ov.turban || '#ece4d0';
      const TBD = tintHex(TB, 0.78), TBH = '#ffffff';
      const JEW = ov.jewel || '#2a8a72';
      if (dir === 'down' || dir === 'up') {
        P(o, 8, 1, 8, 2, TB); P(o, 8, 1, 3, 1, TBH);
        P(o, 6, 3, 12, 2, TB); P(o, 7, 3, 4, 1, TBH);
        P(o, 6, 5, 12, 2, TB); P(o, 7, 5, 12, 1, TBD); P(o, 7, 6, 10, 1, TB);
        P(o, 11, 1, 2, 2, JEW); P(o, 11, 1, 1, 1, '#6ad0b0');
        P(o, 9, 4, 2, 1, TBD); P(o, 14, 5, 2, 1, TBD); P(o, 12, 3, 3, 1, TBD);
        if (dir === 'down') {
          P(o, 9, 15, 6, 2, '#3a2a1e'); P(o, 9, 15, 2, 1, '#5a4430'); P(o, 13, 15, 2, 1, '#5a4430');
          P(o, 10, 17, 4, 2, '#3a2a1e'); P(o, 11, 19, 2, 1, '#2a1c12');
        } else {
          P(o, 7, 7, 2, 4, TBD); P(o, 15, 7, 2, 4, TBD);
        }
      } else {
        P(o, 9, 1, 6, 2, TB); P(o, 9, 1, 3, 1, TBH);
        P(o, 6, 3, 10, 2, TB); P(o, 7, 3, 4, 1, TBH);
        P(o, 5, 5, 12, 2, TB); P(o, 6, 5, 10, 1, TBD); P(o, 6, 6, 10, 1, TB);
        P(o, 11, 1, 2, 2, JEW); P(o, 11, 1, 1, 1, '#6ad0b0');
        P(o, 9, 4, 2, 1, TBD); P(o, 13, 5, 2, 1, TBD);
        P(o, 15, 6, 2, 5, TBD);
        P(o, 5, 15, 3, 2, '#3a2a1e'); P(o, 5, 17, 2, 2, '#3a2a1e');
      }
      // 腰刀改色为弯刀鞘
      break;
    }
    case 'doctor': {
      // 郎巾（青布小帽）+ 药葫芦
      const CAP = ov.cap || '#3f6a4a';
      const CH = tintHex(CAP, 1.3), CD = tintHex(CAP, 0.72);
      if (dir === 'side') {
        P(o, 7, 2, 9, 2, CAP); P(o, 7, 2, 3, 1, CH);
        P(o, 6, 4, 11, 3, CAP); P(o, 6, 7, 11, 1, CD);
      } else {
        P(o, 8, 2, 8, 2, CAP); P(o, 8, 2, 3, 1, CH);
        P(o, 6, 4, 12, 3, CAP); P(o, 6, 7, 12, 1, CD);
        if (dir === 'up') { P(o, 12, 7, 2, 4, CD); }
      }
      if (dir === 'down') {
        P(o, 17, 27, 3, 3, '#c98a2e'); P(o, 17, 27, 1, 1, '#e8b45a');
        P(o, 18, 26, 1, 1, '#8e6a2a'); P(o, 17, 30, 3, 1, '#8e6a2a');
      }
      break;
    }
    case 'pawnbroker': {
      // 瓜皮小帽 + 金边 + 圆袋
      const CAP = ov.cap || '#2e2a34';
      const CH = tintHex(CAP, 1.5), CD = tintHex(CAP, 0.7);
      if (dir === 'side') {
        P(o, 8, 1, 6, 1, CAP); P(o, 7, 2, 8, 2, CAP); P(o, 7, 2, 3, 1, CH);
        P(o, 6, 4, 10, 3, CAP); P(o, 6, 7, 10, 1, C.gold);
      } else {
        P(o, 9, 1, 6, 1, CAP); P(o, 8, 2, 8, 2, CAP); P(o, 8, 2, 3, 1, CH);
        P(o, 6, 4, 12, 3, CAP); P(o, 6, 7, 12, 1, C.gold);
        P(o, 11, 1, 2, 1, C.bandRed);
        if (dir === 'up') { P(o, 11, 1, 2, 2, C.bandRed); }
      }
      if (dir === 'down') {
        P(o, 14, 26, 4, 4, '#8a6a3a'); P(o, 14, 26, 4, 1, '#b08a52');
        P(o, 15, 27, 2, 2, C.gold); P(o, 15, 27, 1, 1, C.goldHi);
        P(o, 14, 30, 4, 1, '#5e4826');
      }
      break;
    }
    case 'matchmaker': {
      // 红头巾 + 鬓边大红花
      const SC = ov.cap || '#c0392f';
      const SH = tintHex(SC, 1.25), SD = tintHex(SC, 0.7);
      if (dir === 'side') {
        P(o, 8, 1, 6, 2, SC); P(o, 8, 1, 2, 1, SH);
        P(o, 7, 3, 8, 2, SC); P(o, 14, 3, 2, 2, SD);
        P(o, 6, 5, 9, 1, SD);
        P(o, 6, 4, 2, 2, SH);
      } else {
        P(o, 9, 1, 6, 2, SC); P(o, 9, 1, 2, 1, SH);
        P(o, 7, 3, 10, 2, SC); P(o, 7, 3, 3, 1, SH);
        P(o, 6, 5, 12, 1, SD);
        P(o, 15, 3, 2, 2, SD);
      }
      // 红花（金蕊）
      if (dir === 'down') {
        P(o, 16, 4, 3, 3, '#e8556a'); P(o, 17, 5, 1, 1, C.goldHi); P(o, 16, 4, 1, 1, '#ff8a9a');
      } else if (dir === 'up') {
        P(o, 5, 4, 3, 3, '#e8556a'); P(o, 6, 5, 1, 1, C.goldHi); P(o, 5, 4, 1, 1, '#ff8a9a');
      } else {
        P(o, 5, 4, 3, 3, '#e8556a'); P(o, 6, 5, 1, 1, C.goldHi); P(o, 5, 4, 1, 1, '#ff8a9a');
      }
      break;
    }
    case 'dancer': {
      // 胡姬：金铃额饰 + 薄纱披肩 + 金腰链
      const V = ov.shawl || '#e8b84a';
      const VH = tintHex(V, 1.3), VD = tintHex(V, 0.7);
      if (dir === 'side') {
        P(o, 7, 2, 9, 1, V); P(o, 8, 2, 3, 1, VH);
        P(o, 7, 6, 2, 2, V); P(o, 9, 8, 1, 2, VD);
        P(o, 8, 4, 1, 1, C.bandRed); P(o, 13, 3, 1, 1, '#6ad0b0');
      } else {
        P(o, 7, 2, 10, 1, V); P(o, 8, 2, 3, 1, VH);
        P(o, 7, 3, 1, 3, VH); P(o, 16, 3, 1, 3, VD);
        P(o, 8, 4, 1, 1, C.bandRed); P(o, 15, 4, 1, 1, C.bandRed);
        P(o, 11, 2, 2, 1, '#6ad0b0');
      }
      if (dir === 'down') {
        // 金腰链 + 铃铛
        P(o, 6, 26, 12, 1, V);
        for (const x of [7, 9, 11, 13, 15]) P(o, x, 27, 1, 2, '#f2d878');
        P(o, 10, 29, 1, 2, VH); P(o, 13, 29, 1, 2, VH);
      } else if (dir === 'up') {
        P(o, 6, 26, 12, 1, V);
        P(o, 11, 26, 2, 2, VH);
      } else {
        P(o, 6, 26, 12, 1, V);
        P(o, 9, 27, 1, 2, '#f2d878'); P(o, 12, 27, 1, 2, '#f2d878');
      }
      break;
    }
    case 'shrinekeeper': {
      // 庙祝：灰布道巾 + 念珠 + 香囊
      const CAP = ov.cap || '#4a4650';
      const CH = tintHex(CAP, 1.35), CD = tintHex(CAP, 0.7);
      if (dir === 'side') {
        P(o, 9, 1, 5, 2, CAP); P(o, 9, 1, 2, 1, CH);
        P(o, 7, 3, 8, 3, CAP); P(o, 7, 6, 9, 1, CD);
        P(o, 14, 6, 2, 4, CD);
      } else {
        P(o, 10, 1, 4, 2, CAP); P(o, 10, 1, 2, 1, CH);
        P(o, 7, 3, 10, 3, CAP); P(o, 7, 3, 3, 1, CH);
        P(o, 7, 6, 10, 1, CD);
        if (dir === 'up') { P(o, 9, 6, 2, 6, CD); P(o, 13, 6, 2, 5, CD); }
      }
      if (dir === 'down') {
        for (const [bx, by] of [[9, 18], [10, 20], [11, 21], [12, 21], [13, 20], [14, 18]]) {
          P(o, bx, by, 1, 1, BEAD);
        }
        P(o, 11, 22, 2, 1, C.gold);
        P(o, 15, 27, 2, 3, '#c8a24a'); P(o, 15, 27, 1, 1, '#ecd07a'); P(o, 16, 30, 1, 1, '#8e6a2a');
      } else if (dir === 'side') {
        P(o, 8, 18, 1, 4, BEAD); P(o, 11, 22, 1, 1, C.gold);
      }
      break;
    }
    case 'bandit': {
      // 山贼：黑布抹额 + 蒙面巾
      const BK = '#241f22', BKH = '#3c343a';
      if (dir === 'down') {
        P(o, 5, 6, 14, 3, BK); P(o, 5, 6, 6, 1, BKH);
        P(o, 7, 15, 10, 4, BK); P(o, 7, 15, 4, 1, BKH);
        P(o, 9, 12, 2, 2, '#e8e0d0'); P(o, 13, 12, 2, 2, '#e8e0d0');
        P(o, 10, 13, 1, 1, '#17131c'); P(o, 14, 13, 1, 1, '#17131c');
      } else if (dir === 'up') {
        P(o, 5, 6, 14, 3, BK); P(o, 5, 6, 6, 1, BKH);
        P(o, 19, 7, 2, 5, BK); P(o, 20, 12, 1, 3, '#17131c');
      } else {
        P(o, 5, 6, 12, 3, BK); P(o, 5, 6, 5, 1, BKH);
        P(o, 5, 12, 4, 4, BK); P(o, 5, 12, 2, 1, BKH);
        P(o, 9, 6, 2, 5, BK); P(o, 11, 8, 2, 6, BK);
      }
      break;
    }
    case 'zhongkui': {
      // 乌纱帽（黑帽 + 帽翅）
      const HAT = ov.cap || '#171420', HH = tintHex(HAT, 1.5), HD = tintHex(HAT, 0.7);
      if (dir === 'side') {
        P(o, 6, 1, 10, 2, HAT); P(o, 6, 3, 12, 2, HAT); P(o, 6, 5, 12, 1, HD);
        P(o, 1, 3, 4, 2, HAT); P(o, 19, 3, 4, 2, HAT); // 帽翅两侧
      } else {
        P(o, 7, 0, 10, 2, HAT); P(o, 5, 2, 14, 3, HAT); P(o, 5, 5, 14, 1, HH);
        P(o, 2, 3, 3, 2, HAT); P(o, 19, 3, 3, 2, HAT);
      }
      // 朱红络腮髯（满颊 + 下颌垂须）
      const BEARD = ov.beard || '#a8342c', BD = tintHex(BEARD, 0.7);
      if (dir === 'down') {
        P(o, 6, 11, 12, 3, BEARD); P(o, 8, 14, 8, 4, BEARD);
        P(o, 10, 18, 4, 2, BD);
        P(o, 7, 11, 2, 1, tintHex(BEARD, 1.3));
      } else if (dir === 'up') {
        P(o, 9, 13, 6, 3, BEARD); P(o, 10, 16, 4, 2, BD); // 脑后须
      } else {
        P(o, 5, 11, 9, 3, BEARD); P(o, 6, 14, 6, 4, BEARD); P(o, 8, 18, 3, 2, BD);
      }
      // 怒目（浓眉压眼）
      if (dir === 'down') {
        P(o, 8, 8, 3, 1, '#1c1420'); P(o, 12, 8, 3, 1, '#1c1420');
        P(o, 8, 9, 2, 1, C.eye); P(o, 13, 9, 2, 1, C.eye);
      }
      break;
    }
    default: break;
  }
}

// ============================== 魔族特征 ==============================
// v0.26.0 三界归宗：头顶双角（ov.horns，猛壮士）/ 兽耳（ov.ears，狐美人）——画在头部与职业造型之后
function beastHead(dir, o, ov, lift) {
  const L = lift;
  if (ov.horns) {
    const H = ov.horns, HD = tintHex(H, 0.72), HH = tintHex(H, 1.25);
    if (dir === 'side') {
      // 前额角 + 后脑角
      P(o, 6, 3 + L, 1, 1, HH); P(o, 5, 4 + L, 2, 1, H); P(o, 5, 5 + L, 2, 1, H); P(o, 5, 6 + L, 1, 1, HD);
      P(o, 14, 2 + L, 1, 1, HH); P(o, 14, 3 + L, 2, 1, H); P(o, 14, 4 + L, 2, 1, H); P(o, 15, 5 + L, 1, 1, HD);
    } else {
      P(o, 6, 2 + L, 1, 1, HH); P(o, 5, 3 + L, 2, 1, H); P(o, 5, 4 + L, 2, 1, H); P(o, 5, 5 + L, 1, 1, HD);
      P(o, 17, 2 + L, 1, 1, HH); P(o, 17, 3 + L, 2, 1, H); P(o, 17, 4 + L, 2, 1, H); P(o, 18, 5 + L, 1, 1, HD);
    }
  }
  if (ov.ears) {
    const E = ov.ears, ED = tintHex(E, 0.75), EI = '#f6e0cc';
    if (dir === 'side') {
      P(o, 7, 0 + L, 1, 2, E); P(o, 7, 2 + L, 3, 1, E); P(o, 8, 1 + L, 1, 1, E); P(o, 8, 2 + L, 1, 1, EI);
      P(o, 13, 0 + L, 1, 2, E); P(o, 12, 2 + L, 3, 1, E); P(o, 14, 1 + L, 1, 1, E); P(o, 13, 2 + L, 1, 1, EI);
    } else {
      P(o, 6, 0 + L, 1, 2, E); P(o, 6, 2 + L, 3, 1, E); P(o, 7, 1 + L, 1, 1, E); P(o, 7, 2 + L, 1, 1, EI);
      P(o, 17, 0 + L, 1, 2, E); P(o, 15, 2 + L, 3, 1, E); P(o, 16, 1 + L, 1, 1, E); P(o, 16, 2 + L, 1, 1, EI);
      if (dir === 'up') { P(o, 6, 2 + L, 3, 1, ED); P(o, 15, 2 + L, 3, 1, ED); }
    }
  }
}

// ============================== 2× 半格精修层 ==============================
// 以 0.5 步长（精细网格 1px）叠加在基础形体上：领口描金、褶线、睫毛、鼻梁、发丝等，
// 让同样的人在高密度网格下呈现更细腻的质感。分 garment（躯干后、职业造型前）与 face（头部后、职业造型前）两批。
function garmentGarnish(dir, o, C, ov) {
  if (dir === 'down') {
    // 交领白里衣缘描暗金（沿靘青领缘内侧）
    P(o, 9, 17.5, 5.5, 0.5, C.goldDark);
    P(o, 10, 19.5, 3.5, 0.5, C.goldDark);
    // 腰带金扣白闪 + 扣缘暗线
    P(o, 11.5, 26.5, 0.5, 0.5, '#fff4c8');
    P(o, 10.75, 27.5, 2.5, 0.5, C.goldDark);
    // 玉佩高光点
    P(o, 11.5, 28.5, 0.5, 0.5, '#eafff4');
    // 下摆细褶（旧褶线之间补半格细褶）
    P(o, 9, 29.5, 0.5, 8, C.robeDark);
    P(o, 13, 30.5, 0.5, 7, C.robeDark);
    P(o, 17.5, 29.5, 0.5, 3, C.robeHi);
    // 下摆摆缘提亮
    P(o, 3.5, 38.5, 17, 0.5, tintHex(C.robeDeep, 1.18));
  } else if (dir === 'up') {
    // 背面：后领金线、背缝两侧受光
    P(o, 9.5, 17.25, 5, 0.25, C.goldDark);
    P(o, 12.5, 19.5, 0.5, 5, C.robeHi);
    // 腰带蝴蝶结白闪
    P(o, 11.5, 25.5, 0.5, 0.5, '#fff4c8');
    // 下摆细褶
    P(o, 9, 29.5, 0.5, 8, C.robeDark);
    P(o, 13.5, 30.5, 0.5, 7, C.robeDark);
  } else {
    // 侧面：襟缘金线 + 袖口褶
    P(o, 9, 15.5, 3, 0.5, C.goldDark);
    P(o, 6.5, 22.5, 1.5, 0.5, C.robeDark);
    P(o, 9.5, 29.5, 0.5, 7, C.robeDark);
  }
}

function faceGarnish(dir, o, C, ov, lift) {
  const L = lift;
  const LID = '#141824';   // 上眼睑深线
  if (dir === 'down') {
    // 发顶丝光（半格细发丝，打破大色块）
    P(o, 10, 3.5, 0.5, 2, C.hairMid);
    P(o, 12.5, 3, 0.5, 2.5, C.hairHi);
    P(o, 15, 4.5, 0.5, 1.5, C.hairMid);
    P(o, 7, 4.5, 0.5, 1.5, C.hairMid);
    P(o, 9, 5.5, 0.5, 1, C.hairHi);
    // 金冠冠沿提亮 + 红宝石白闪
    P(o, 9.5, 1.75, 4.5, 0.25, C.goldHi);
    P(o, 11.5, 7.5, 0.5, 0.5, '#fff8e0');
    // 额带上缘提亮
    P(o, 6.5, 6.75, 11, 0.25, C.bandRedHi);
    // 鄰角碎发
    P(o, 5.5, 9.5, 0.5, 1.5, C.hairDark);
    P(o, 17.5, 10, 0.5, 1.5, C.hairDark);
    // 眉尾收尖
    P(o, 8.5, 11, 0.5, 0.5, BROW);
    P(o, 14.75, 11, 0.5, 0.5, BROW);
    // 上眼睑压线（更有神）
    P(o, 9, 11.5, 2, 0.5, LID);
    P(o, 13, 11.5, 2, 0.5, LID);
    // 外眼角小睫毛
    P(o, 8.5, 12.5, 0.5, 0.5, C.eye);
    P(o, 15, 12.5, 0.5, 0.5, C.eye);
    // 鼻梁侧影 + 鼻尖高光
    P(o, 11.25, 13, 0.5, 1, C.skinDark);
    P(o, 12.75, 14.25, 0.5, 0.5, C.skinHi);
    // 唔缝（唇下缘深色）
    P(o, 10, 15.5, 3, 0.5, '#8e4438');
  } else if (dir === 'up') {
    // 后脑发丝中缝 + 发旋弧光
    P(o, 10.5, 9.5, 0.5, 6, C.hairMid);
    P(o, 8.5, 10.5, 1.5, 0.5, C.hairHi);
    P(o, 13.5, 12, 1.5, 0.5, C.hairMid);
    P(o, 9, 14.5, 0.5, 1.5, C.hairMid);
    // 金冠沿 + 额带后缘
    P(o, 9.5, 1.75, 4.5, 0.25, C.goldHi);
    P(o, 7, 7.75, 10, 0.25, C.bandRedHi);
  } else {
    // 侧脸：鼻尖微凸 + 唇缝 + 眼睑
    P(o, 6, 10.5, 2, 0.5, LID);
    P(o, 3.75, 12.5, 0.5, 0.5, C.skinHi);
    P(o, 5, 13.5, 2, 0.5, '#8e4438');
    P(o, 8.5, 15, 3.5, 0.5, C.skinDark);   // 颌缘
    // 发丝：后脑发束竖纹 + 顶发丝光
    P(o, 13, 9.5, 0.5, 4, C.hairMid);
    P(o, 14.5, 11.5, 0.5, 2.5, C.hairDark);
    P(o, 8.5, 3.5, 0.5, 2, C.hairHi);
    P(o, 10.5, 4.5, 0.5, 1.5, C.hairMid);
    // 金冠沿 + 鄰角碎发
    P(o, 9.5, 1.75, 4.5, 0.25, C.goldHi);
    P(o, 4.5, 10.5, 0.5, 1.5, C.hairDark);
  }
}

// ============================== v0.33 四分之一格精修（4× 网格 1px 级） ==============================
// 半格精修（faceGarnish / garmentGarnish）之上再补一层更细的发丝、瞳孔高光、领缘金线、
// 衣褶细纹与靴底压线——只在 4× 网格上才画得出来（0.25 单位 = 4× 网格 1px）。
function fineGarnish(dir, o, C, ov, lift) {
  const L = lift || 0;
  if (dir === 'down') {
    if (!ov.bald) {
      // 发绺细丝：受光丝与暗缝交错
      P(o, 9.25, 3.25 + L, 0.25, 3, C.hairHi);
      P(o, 12.75, 4 + L, 0.25, 2.25, C.hairMid);
      P(o, 16.25, 4.75 + L, 0.25, 1.5, C.hairHi);
      P(o, 7.25, 5.25 + L, 0.25, 1.5, C.hairMid);
      P(o, 10.75, 5.25 + L, 0.25, 1.25, C.hairDark);
      // 冠饰红宝细高光 + 额带细纹
      P(o, 11.25, 2.25 + L, 0.25, 0.25, '#fff2c8');
      P(o, 13.25, 7.25 + L, 3.25, 0.25, C.bandRedHi);
    }
    // 瞳内细高光 + 眉梢细收 + 唇峰高光
    P(o, 10.5, 13.5 + L, 0.25, 0.25, '#b8d0f8');
    P(o, 14.5, 13.5 + L, 0.25, 0.25, '#b8d0f8');
    P(o, 8.75, 11.25 + L, 0.25, 0.25, BROW);
    P(o, 14.75, 11.25 + L, 0.25, 0.25, BROW);
    P(o, 11, 15.25 + L, 0.75, 0.25, '#c26a5c');
    // 交领金线内缘（细）+ 腰带金扣白闪
    P(o, 9.25, 17.25, 5.5, 0.25, C.goldDark);
    P(o, 11.25, 26.25, 0.25, 0.25, '#fff4c8');
    // 下摆细褶（原褶线之间再补细纹）
    P(o, 5.25, 29, 0.25, 8, C.robeDark);
    P(o, 13.25, 30.5, 0.25, 6, C.robeHi);
    P(o, 16.75, 30.25, 0.25, 5, C.robeDark);
  } else if (dir === 'up') {
    if (!ov.bald) {
      P(o, 9.25, 3.25 + L, 0.25, 3, C.hairHi);
      P(o, 13, 4.5 + L, 0.25, 2, C.hairMid);
      P(o, 7.25, 5.25 + L, 0.25, 1.5, C.hairMid);
      P(o, 16, 5 + L, 0.25, 1.5, C.hairHi);
      // 后脑长发细丝 + 发缝暗线
      P(o, 10.75, 11.5 + L, 0.25, 4, C.hairHi);
      P(o, 13.25, 11.5 + L, 0.25, 3, C.hairDark);
      P(o, 7.25, 11.5 + L, 0.25, 2, C.hairMid);
      // 冠饰红宝细高光 + 额带后缘细纹
      P(o, 11.25, 2.25 + L, 0.25, 0.25, '#fff2c8');
      P(o, 12.5, 7.25 + L, 4, 0.25, C.bandRedHi);
    }
    // 后领细金线 + 背缝细亮线
    P(o, 9.25, 17.25, 5.5, 0.25, C.goldDark);
    P(o, 12.25, 20.5, 0.25, 4, C.robeHi);
    // 下摆细褶
    P(o, 5.25, 29, 0.25, 8, C.robeDark);
    P(o, 15.25, 29.5, 0.25, 6, C.robeHi);
  } else {
    if (!ov.bald) {
      P(o, 8.75, 3.5 + L, 0.25, 2.25, C.hairHi);
      P(o, 11.25, 4.25 + L, 0.25, 2, C.hairMid);
      P(o, 13.75, 5.25 + L, 0.25, 1.25, C.hairHi);
      // 后脑发束细丝
      P(o, 13.75, 9.75 + L, 0.25, 4, C.hairMid);
      P(o, 15.25, 11 + L, 0.25, 3.5, C.hairDark);
      // 冠饰红宝细高光 + 额带细纹
      P(o, 11.25, 2.25 + L, 0.25, 0.25, '#fff2c8');
      P(o, 7.25, 7.25 + L, 3.25, 0.25, C.bandRedHi);
    }
    // 侧脸：眼睑细线 + 唇缝亮线 + 鼻尖细高光
    P(o, 6.25, 11.5 + L, 1.5, 0.25, '#141824');
    P(o, 5.5, 13.75 + L, 1.25, 0.25, '#c26a5c');
    P(o, 4.25, 12.25 + L, 0.25, 0.25, '#fff2d8');
    // 衣襟细金线 + 下摆细褶
    P(o, 9.25, 15.75, 2.5, 0.25, C.goldDark);
    P(o, 9.75, 30.5, 0.25, 6, C.robeDark);
    P(o, 7.25, 30.25, 0.25, 6, C.robeHi);
  }
}

// ============================== v0.34 八分之一格微雕（8× 网格 1px 级） ==============================
// 四分之一格精修之上再落一层「单像素」微雕：单根发丝 / 睫毛 / 瞳仁反光 / 唇峰亮线 /
// 领缘金线针脚 / 衣褶单线 / 下摆缘丝光——0.125 单位 = 8× 网格 1px，只有 8× 网格画得出来。
function microGarnish(dir, o, C, ov, lift) {
  const L = lift || 0;
  if (dir === 'down') {
    if (!ov.bald) {
      // 单根发丝（受光丝 / 暗缝 / 鬓角碎发）
      P(o, 9.125, 3.375 + L, 0.125, 2.875, C.hairHi);
      P(o, 12.875, 4.125 + L, 0.125, 2.375, C.hairMid);
      P(o, 15.625, 4.875 + L, 0.125, 1.375, C.hairHi);
      P(o, 7.375, 5.375 + L, 0.125, 1.375, C.hairDark);
      P(o, 10.875, 3.125 + L, 0.125, 1.125, C.hairMid);
      P(o, 5.625, 9.625 + L, 0.125, 1.375, C.hairDark);
      P(o, 18.375, 10.125 + L, 0.125, 1.25, C.hairDark);
      // 金冠碾纹亮线 + 冠心红宝针尖闪 + 额带针脚
      P(o, 9.875, 1.875 + L, 3.875, 0.125, C.goldHi);
      P(o, 11.375, 2.375 + L, 0.125, 0.125, '#fffbe8');
      P(o, 7.375, 7.375 + L, 0.125, 0.125, C.bandRedHi);
      P(o, 15.125, 7.375 + L, 0.125, 0.125, C.bandRedHi);
    }
    // 眉尖 / 睫毛 / 瞳仁反光
    P(o, 8.625, 11.375 + L, 0.125, 0.125, BROW);
    P(o, 15.125, 11.375 + L, 0.125, 0.125, BROW);
    P(o, 8.75, 12.625 + L, 0.125, 0.25, '#141824');
    P(o, 15.125, 12.625 + L, 0.125, 0.25, '#141824');
    P(o, 10.375, 13.25 + L, 0.125, 0.125, '#e8f4ff');
    P(o, 14.375, 13.25 + L, 0.125, 0.125, '#e8f4ff');
    // 唇峰亮线 + 下唇暗线
    P(o, 11.375, 15.125 + L, 0.375, 0.125, '#d98a7c');
    P(o, 10.625, 15.75 + L, 2, 0.125, '#7e3a30');
    // 领缘金线针脚 + 腰带金扣针尖闪
    P(o, 9.125, 17.375, 0.125, 2, C.goldDark);
    P(o, 14.75, 17.375, 0.125, 2, C.goldDark);
    P(o, 11.625, 26.125, 0.125, 0.125, '#ffffff');
    // 下摆衣褶单线 + 摆缘丝光
    P(o, 5.375, 29.25, 0.125, 7.75, C.robeDark);
    P(o, 14.875, 30.125, 0.125, 5.5, C.robeHi);
    P(o, 17.125, 30.375, 0.125, 4.5, C.robeDark);
    P(o, 3.5, 38.625, 17.25, 0.125, tintHex(C.robeDeep, 1.35));
  } else if (dir === 'up') {
    if (!ov.bald) {
      P(o, 9.125, 3.375 + L, 0.125, 2.875, C.hairHi);
      P(o, 13.375, 4.375 + L, 0.125, 2.125, C.hairMid);
      P(o, 7.375, 5.375 + L, 0.125, 1.375, C.hairMid);
      P(o, 16.125, 5.125 + L, 0.125, 1.375, C.hairHi);
      // 后脑长发单丝
      P(o, 11.125, 11.5 + L, 0.125, 4.25, C.hairHi);
      P(o, 13.625, 11.75 + L, 0.125, 3.25, C.hairDark);
      P(o, 8.375, 11.875 + L, 0.125, 2.75, C.hairMid);
      P(o, 11.375, 2.375 + L, 0.125, 0.125, '#fffbe8');
    }
    // 后领金线针脚 + 背缝单线
    P(o, 9.125, 17.375, 5.75, 0.125, C.goldDark);
    P(o, 12.375, 20.25, 0.125, 4.5, C.robeHi);
    P(o, 15.125, 20.75, 0.125, 4, C.robeDark);
    // 下摆衣褶单线 + 摆缘丝光
    P(o, 5.375, 29.25, 0.125, 7.75, C.robeDark);
    P(o, 15.375, 29.75, 0.125, 5.75, C.robeHi);
    P(o, 9.375, 30.25, 0.125, 6.25, C.robeDark);
    P(o, 3.5, 38.625, 17.25, 0.125, tintHex(C.robeDeep, 1.35));
  } else {
    if (!ov.bald) {
      P(o, 8.875, 3.625 + L, 0.125, 2.25, C.hairHi);
      P(o, 11.375, 4.375 + L, 0.125, 1.875, C.hairMid);
      P(o, 13.875, 5.375 + L, 0.125, 1.125, C.hairHi);
      // 后脑发束单丝
      P(o, 13.875, 9.875 + L, 0.125, 3.875, C.hairMid);
      P(o, 15.375, 11.125 + L, 0.125, 3.375, C.hairDark);
      P(o, 11.375, 2.375 + L, 0.125, 0.125, '#fffbe8');
    }
    // 眼睑单线 / 瞳仁反光 / 唇缝亮线
    P(o, 7.375, 11.5 + L, 2, 0.125, '#141824');
    P(o, 7.375, 12.375 + L, 0.125, 0.125, '#bfe0ff');
    P(o, 5.375, 13.875 + L, 1.375, 0.125, '#d98a7c');
    // 衣襟金线针脚 + 下摆单褶 + 摆缘丝光
    P(o, 9.375, 15.875, 2.375, 0.125, C.goldDark);
    P(o, 9.875, 30.625, 0.125, 5.75, C.robeDark);
    P(o, 7.375, 30.375, 0.125, 5.75, C.robeHi);
    P(o, 5.875, 31.25, 0.125, 4.75, C.robeDark);
    P(o, 4.75, 38.625, 13.25, 0.125, tintHex(C.robeDeep, 1.35));
  }
}

// ============================== 组装 ==============================
function assemble(dir, phase, ov) {
  const C = pal(ov);
  const lift = phase === 1 ? -1 : 0;
  const sway = [0, 0, 0, 0, 1, -1][phase] ?? 0;          // 袖摆/垂带摆动
  const rib = [0, 0, 1, 0, 1, -1][phase] ?? 0;           // 发带/红缨飘动
  const legMap = { 0: 'stand', 1: 'stand', 2: 'leftUp', 3: 'midA', 4: 'rightUp', 5: 'midB' };
  const stance = legMap[phase] || 'stand';
  const o = [];
  const isGen = ov.role === 'general';
  const sword = carrySword(ov);
  const band = !ov.role || ov.role === 'escort' || ov.role === 'bandit';
  const roleArg = isGen ? Object.assign({}, ov, { role: '__gen' }) : ov;

  if (dir === 'down') {
    if (sword) swordFront(o, C, rib);
    if (isGen) cape(o, 'down', C, '#8e2a24', '#b8423a', '#5e1a16');
    legsDown(o, C, stance);
    torsoDown(o, C, sway, rib, sword);
    garmentGarnish(dir, o, C, ov);
    o.push(...head(dir, lift, C, ov));
    faceGarnish(dir, o, C, ov, lift);
    fineGarnish(dir, o, C, ov, lift);
    microGarnish(dir, o, C, ov, lift);
    if (ov.role) roleOverlay(dir, o, C, roleArg, sway);
    beastHead(dir, o, ov, lift);
    if (isGen) { helmet(o, 'down', C, { trim: C.gold }); armor(o, 'down', C, { trim: C.gold }); }
    if (band) {
      P(o, 18, 7, 2, 1, C.bandRed);
      P(o, 19, 8 + rib, 1, 3, C.bandRed);
      P(o, 20, 10 + rib, 2, 3, C.bandRed);
      P(o, 20, 13 + rib, 1, 2, C.bandRedDark);
      if (rib === 0) P(o, 20, 10, 1, 1, C.bandRedHi);
    }
  } else if (dir === 'up') {
    legsDown(o, C, stance);
    torsoUp(o, C, sway, rib);
    garmentGarnish(dir, o, C, ov);
    if (isGen) cape(o, 'up', C, '#8e2a24', '#b8423a', '#5e1a16');
    // 剑在身后：先画剑鞘再画头，避免长剑横穿后脑
    if (sword && !isGen) swordBack(o, C, rib);
    if (sword && isGen) {
      P(o, 21, 7 + rib, 2, 3, C.tassel);
      P(o, 19, 8, 2, 2, C.gold); P(o, 19, 8, 1, 1, C.goldHi);
      P(o, 18, 10, 2, 5, '#4a2f1c');
    }
    o.push(...head(dir, lift, C, ov));
    faceGarnish(dir, o, C, ov, lift);
    fineGarnish(dir, o, C, ov, lift);
    microGarnish(dir, o, C, ov, lift);
    if (band) {
      P(o, 10, 7, 4, 2, C.bandRed);
      P(o, 10, 7, 2, 1, C.bandRedHi);
      P(o, 8, 8, 2, 2, C.bandRedDark);
      P(o, 14, 8, 2, 2, C.bandRedDark);
      P(o, 9, 9 + rib, 2, 8, C.bandRed);
      P(o, 9, 9 + rib, 1, 8, C.bandRedHi);
      P(o, 9, 16 + rib, 2, 1, C.bandRedDark);
      P(o, 13, 9 + rib, 2, 6, C.bandRed);
      P(o, 13, 14 + rib, 2, 1, C.bandRedDark);
    }
    if (ov.role) roleOverlay(dir, o, C, roleArg, sway);
    beastHead(dir, o, ov, lift);
    if (isGen) { helmet(o, 'up', C, { trim: C.gold }); armor(o, 'up', C, { trim: C.gold }); }
  } else {
    if (sword) swordSide(o, C, rib);
    if (isGen) cape(o, 'side', C, '#8e2a24', '#b8423a', '#5e1a16');
    legsSide(o, C, stance);
    torsoSide(o, C, sway, rib);
    garmentGarnish(dir, o, C, ov);
    o.push(...head(dir, lift, C, ov));
    faceGarnish(dir, o, C, ov, lift);
    fineGarnish(dir, o, C, ov, lift);
    microGarnish(dir, o, C, ov, lift);
    if (band) {
      P(o, 17, 8 + rib, 1, 3, C.bandRed);
      P(o, 18, 10 + rib, 2, 3, C.bandRed);
      P(o, 19, 13 + rib, 1, 2, C.bandRedDark);
      if (rib === 0) P(o, 18, 10, 1, 1, C.bandRedHi);
    }
    if (ov.role) roleOverlay(dir, o, C, roleArg, sway);
    beastHead(dir, o, ov, lift);
    if (isGen) { helmet(o, 'side', C, { trim: C.gold }); armor(o, 'side', C, { trim: C.gold }); }
  }
  return o;
}

/**
 * 绘制一帧剑侠客（或换装 NPC）
 * @param {string} dir down|up|side
 * @param {number} phase 0-5
 * @param {object} ov 换装覆盖色 / role 职业造型
 * @returns rects[]（含自动外轮廓）
 */
export function paintHero(dir, phase, ov = {}) {
  const body = assemble(dir, phase, ov);
  // 8× 网格：外轮廓画四遍（4px）—— 折合 1× 网格 1px，墨线分量与 2× / 4× 版一致
  let out = body;
  for (let i = 0; i < 4; i++) out = addOutline(out, HERO_W, HERO_H, OUT);
  return out;
}

export const HERO_DIRS = ['down', 'up', 'side'];
export const HERO_PHASES = [0, 1, 2, 3, 4, 5];
