// 怪物像素画师 —— 东郊野外遭遇战用（8× 超精细重制版）
// 树妖（208×288 自绘）、野狗（224×144 自绘）、山贼（复用剑侠客 8× 写实骨架换装）。
// 画笔 R1 采用八分之一格坐标（源码坐标不变，输出自动放大到 8× 网格），
// 战斗内只用单帧 idle，上下浮动由渲染层 bob 实现。

import { R, merge, seeded, addOutline } from './pixel.js';

// 八分之一格坐标画笔：坐标/宽高 ×8 输出到 8× 网格（0.125 步长 = 网格 1px）
const R1 = (x, y, w, h, c) => R(x * 8, y * 8, Math.round(w * 8), Math.round(h * 8), c);

// 8× 网格噪点：4× 版的 2×2 块 → 8× 的 4×4 块，范围 ×2、点数 ×4 保持疏密
const speckle = (out, x, y, w, h, colors, n, seed) => {
  const rnd = seeded(seed);
  for (let i = 0; i < n * 4; i++) {
    const px = (x + Math.floor(rnd() * w)) * 2, py = (y + Math.floor(rnd() * h)) * 2;
    out.push(R(px, py, 4, 4, colors[Math.floor(rnd() * colors.length)]));
  }
};
import { PAL } from './constants.js';
import { paintHero } from './art_hero.js';

// 树妖：成精的老树，阴森绿冠 + 皲裂树干 + 黄色凶眼
export function paintTreant() {
  const W = 26, H = 36;
  const out = [];
  const OUT = '#141a10';
  const C1 = '#3a5a2a', C2 = '#2a4422', C3 = '#4a6e34', C4 = '#5a7e3e';
  // 树冠（三层团 + 锯齿缘 + 受光团）
  out.push(R1(4, 0, 18, 3, C2), R1(2, 3, 22, 6, C1), R1(1, 9, 24, 5, C1), R1(3, 14, 20, 3, C2));
  out.push(R1(6, 0, 5, 1, C2), R1(14, 0, 6, 1, C2), R1(1, 6, 2, 2, C2), R1(23, 5, 2, 3, C2), R1(0, 11, 2, 3, C1), R1(24, 10, 2, 3, C1));
  out.push(R1(7, 1, 6, 3, C3), R1(4, 5, 8, 3, C4), R1(14, 4, 7, 4, C3), R1(10, 9, 6, 3, C4), R1(3, 10, 5, 2, C3), R1(19, 11, 5, 2, C3));
  out.push(R1(5, 13, 4, 2, C2), R1(17, 14, 5, 2, C2));
  speckle(out, 8, 4, 88, 60, [C2, C4, C3], 8, 17);
  // 树干（三阶 + outline + 皲裂）
  out.push(R1(8, 17, 10, 14, '#6a5640'));
  out.push(R1(8, 17, 1, 14, OUT), R1(17, 17, 1, 14, OUT), R1(9, 17, 1, 14, '#54422e'), R1(16, 17, 1, 14, '#7e6a50'));
  out.push(R1(8, 17, 10, 1, OUT));
  out.push(R1(12, 19, 1, 4, '#3e3020'), R1(14, 25, 1, 3, '#3e3020'), R1(10, 27, 1, 3, '#3e3020'));
  // 凶眼（黑眶 + 黄眼 + 黑瞳 + 白高光）
  out.push(R1(8, 19, 5, 4, '#241c10'), R1(13, 19, 5, 4, '#241c10'));
  out.push(R1(9, 20, 3, 3, '#e8c33a'), R1(14, 20, 3, 3, '#e8c33a'));
  out.push(R1(10, 21, 1, 2, '#141210'), R1(15, 21, 1, 2, '#141210'));
  out.push(R1(9, 20, 1, 1, '#fff2c0'), R1(14, 20, 1, 1, '#fff2c0'));
  out.push(R1(8, 18, 5, 1, '#3e3020'), R1(13, 18, 5, 1, '#3e3020')); // 眉弓
  // 嘴（獠牙裂缝）
  out.push(R1(10, 26, 6, 1, '#241c12'));
  out.push(R1(10, 27, 1, 2, '#241c12'), R1(13, 27, 1, 3, '#241c12'), R1(15, 27, 1, 2, '#241c12'));
  out.push(R1(11, 28, 1, 1, '#e8c33a'), R1(14, 28, 1, 1, '#e8c33a'));
  // 枝臂（带爪指）
  out.push(R1(4, 12, 5, 2, '#4a3a28'), R1(17, 13, 6, 2, '#4a3a28'));
  out.push(R1(3, 10, 2, 4, '#4a3a28'), R1(21, 11, 2, 4, '#4a3a28'));
  out.push(R1(2, 8, 1, 3, '#3e3020'), R1(23, 9, 1, 3, '#3e3020'));
  out.push(R1(1, 7, 1, 2, '#3e3020'), R1(24, 8, 1, 2, '#3e3020'));   // 爪指
  out.push(R1(4, 12, 3, 1, '#6e5a42'), R1(17, 13, 3, 1, '#6e5a42'));
  // 根脚（爪状展开）
  out.push(R1(5, 31, 4, 4, '#4a3a28'), R1(16, 31, 5, 4, '#4a3a28'), R1(10, 32, 6, 3, '#4a3a28'));
  out.push(R1(3, 33, 5, 2, '#3e3020'), R1(17, 33, 6, 2, '#3e3020'));
  out.push(R1(1, 34, 3, 1, '#3e3020'), R1(23, 34, 3, 1, '#3e3020'), R1(9, 35, 8, 1, '#3e3020'));
  out.push(R1(5, 31, 2, 2, '#6e5a42'), R1(16, 31, 2, 2, '#6e5a42'));
  out.push(R1(-2, H - 1, W + 4, 2, 'rgba(0,0,0,0.3)'));
  return out;
}

// 野狗：瘦长的灰黄野狗（侧身，头朝左）
export function paintWildDog() {
  const W = 28, H = 18;
  const out = [];
  const OUT = '#1c1610';
  const F = '#8a7a58', Fd = '#6a5c40', Fh = '#a89874', F2 = '#9a8a64';
  // 身体（三阶 + 背部鬃毛锯齿 + outline）
  out.push(R1(6, 5, 18, 7, F));
  out.push(R1(6, 5, 18, 2, Fh));
  out.push(R1(6, 11, 18, 1, Fd));
  out.push(R1(5, 5, 1, 7, OUT), R1(24, 5, 1, 7, OUT), R1(6, 12, 18, 1, OUT));
  for (let i = 0; i < 7; i++) {           // 鬃毛锯齿
    const bx = 7 + i * 2 + (i % 2);
    out.push(R1(bx, 3 + (i % 2), 2, 2, i % 2 ? F2 : Fd));
  }
  out.push(R1(7, 6, 14, 1, F2));           // 背部受光
  // 尾（蓬松上翘三段）
  out.push(R1(23, 4, 2, 4, Fd), R1(24, 2, 2, 4, F), R1(25, 1, 2, 3, F2));
  out.push(R1(25, 1, 1, 2, OUT));
  // 头（左，立体吻部 + 獠牙）
  out.push(R1(1, 3, 7, 6, F));
  out.push(R1(1, 3, 7, 2, Fh));
  out.push(R1(1, 3, 1, 6, OUT), R1(8, 3, 1, 6, OUT), R1(1, 3, 7, 1, OUT));
  out.push(R1(0, 6, 2, 3, Fd), R1(0, 6, 1, 3, OUT));
  out.push(R1(0, 7, 1, 1, '#141210'));
  out.push(R1(1, 8, 1, 1, '#e8e0d0'), R1(3, 8, 1, 1, '#e8e0d0')); // 獠牙
  // 耳（内耳色）
  out.push(R1(2, 1, 2, 3, Fd), R1(5, 1, 2, 3, Fd));
  out.push(R1(2, 1, 1, 2, OUT), R1(5, 1, 1, 2, OUT));
  out.push(R1(3, 2, 1, 1, '#5a4838'), R1(6, 2, 1, 1, '#5a4838'));
  // 红眼（黑眶）
  out.push(R1(3, 5, 3, 2, '#241c10'));
  out.push(R1(3, 5, 2, 1, '#c23a2a'), R1(3, 5, 1, 1, '#ff8a6a'));
  // 腿（关节两段 + 爪）
  out.push(R1(7, 12, 2, 3, Fd), R1(7, 15, 2, 3, Fd), R1(7, 17, 2, 1, OUT));
  out.push(R1(10, 12, 2, 3, F), R1(10, 15, 2, 3, F), R1(10, 17, 2, 1, OUT));
  out.push(R1(18, 12, 2, 3, F), R1(18, 15, 2, 3, F), R1(18, 17, 2, 1, OUT));
  out.push(R1(21, 12, 2, 3, Fd), R1(21, 15, 2, 3, Fd), R1(21, 17, 2, 1, OUT));
  out.push(R1(8, 11, 14, 1, Fd));          // 腹影
  out.push(R1(2, H - 1, W - 2, 1, 'rgba(0,0,0,0.3)'));
  return out;
}

// 山贼：复用剑侠客骨架换装（棕褐短打、黑巾束发、背插鬼头刀）
export function paintBandit() {
  return paintHero('down', 0, {
    role: 'bandit',
    robe: '#5a4632', robeHi: '#755d40', robeDark: '#453524',
    trouser: '#3a3226', trouserDark: '#2c261c', trouserHi: '#504534',
    hair: '#17120e', boot: '#2e261a', bootHi: '#4a3c28',
    beltBlue: '#3a2c1a', beltBlueHi: '#5a4630', beltBlueDark: '#241a10',
    sheath: '#241c12', sheathDark: '#17110a', sheathHi: '#3a2c1c', hiltGold: '#7a6a3a',
  });
}

export const MONSTER_ART = { treant: paintTreant, wildDog: paintWildDog, bandit: paintBandit };

// 海毛虫：傲来海滨守护，青紫三节虫身 + 毛刺 + 触角大眼（24×16）
export function paintSeaWorm() {
  const W = 24, H = 16;
  const out = [];
  const OUT = '#1a1424';
  const B1 = '#7a6ab0', B2 = '#64589c', B3 = '#8e7ec2', B4 = '#a492d4';
  // 尾节 → 中节 → 头节（三节，逐节抬高）
  out.push(R1(2, 11, 6, 4, B2));            // 尾节
  out.push(R1(2, 11, 6, 1, B1));
  out.push(R1(7, 8, 7, 6, B2));             // 中节（略高）
  out.push(R1(7, 8, 7, 1, B1));
  out.push(R1(13, 5, 9, 8, B2));            // 头节
  out.push(R1(13, 5, 9, 1, B1));
  out.push(R1(14, 6, 5, 2, B3));            // 头顶受光
  // 节间分节线
  out.push(R1(7, 9, 1, 4, OUT.slice(0, 7) + ''), R1(13, 6, 1, 6, '#2c2440'));
  // 毛刺（每节上缘 + 侧缘）
  for (const [sx, sy, sw, sh] of [[3, 9, 1, 2], [5, 9, 1, 2], [8, 6, 1, 2], [10, 6, 1, 2], [12, 6, 1, 2], [15, 3, 1, 2], [17, 3, 1, 2], [19, 3, 1, 2]]) {
    out.push(R1(sx, sy, sw, sh, B4));
  }
  // 触角两根（顶部分叉）
  out.push(R1(16, 1, 1, 4, B1), R1(19, 1, 1, 4, B1));
  out.push(R1(15, 0, 2, 1, B3), R1(18, 0, 2, 1, B3));
  // 大眼（白底黑瞳高光）
  out.push(R1(16, 7, 4, 3, '#f2f0ea'));
  out.push(R1(18, 8, 2, 2, '#181428'));
  out.push(R1(18, 8, 1, 1, '#ffffff'));
  // 嘴（小弧线）
  out.push(R1(15, 11, 4, 1, '#3a3050'));
  // 腹足（下缘小突起）
  for (const fx of [3, 5, 9, 11, 15, 19]) out.push(R1(fx, H - 1, 2, 1, '#4a4068'));
  return out;
}

// 蛤蟆精：傲来花果山脚守护，绿褐大蛙 + 鼓眼獠牙 + 背部疣粒（26×20）
export function paintToad() {
  const W = 26, H = 20;
  const out = [];
  const OUT = '#101a10';
  const G1 = '#5a7a3c', G2 = '#46622e', G3 = '#6e8e4a', G4 = '#82a258';
  const BELLY = '#c8bc8e';
  // 身体（宽椭圆两层）
  out.push(R1(3, 6, 20, 11, G2));
  out.push(R1(4, 6, 18, 3, G1));
  out.push(R1(5, 7, 14, 2, G3));            // 背部受光
  // 头部（前部隆起）
  out.push(R1(6, 3, 14, 6, G1));
  out.push(R1(7, 3, 10, 2, G3));
  // 鼓眼（两个凸起眼泡 + 黑眶黄瞳）
  out.push(R1(6, 1, 5, 4, G2), R1(15, 1, 5, 4, G2));
  out.push(R1(7, 2, 3, 2, '#e8c33a'), R1(16, 2, 3, 2, '#e8c33a'));
  out.push(R1(8, 2, 1, 2, '#141210'), R1(17, 2, 1, 2, '#141210'));
  out.push(R1(8, 2, 1, 1, '#ffffff'), R1(17, 2, 1, 1, '#ffffff'));
  // 宽嘴（横贯裂缝 + 两颗獠牙）
  out.push(R1(6, 10, 14, 1, OUT));
  out.push(R1(7, 11, 1, 2, '#e8e4d0'), R1(18, 11, 1, 2, '#e8e4d0'));
  // 鼻孔
  out.push(R1(11, 6, 1, 1, OUT), R1(14, 6, 1, 1, OUT));
  // 背部疣粒（毒腺）
  for (const [wx, wy] of [[8, 8], [12, 7], [16, 8], [10, 9], [14, 9]]) {
    out.push(R1(wx, wy, 2, 2, G4));
    out.push(R1(wx, wy + 1, 2, 1, G2));
  }
  // 腹部（浅色）
  out.push(R1(6, 12, 14, 4, BELLY));
  out.push(R1(6, 12, 14, 1, '#a89c72'));
  // 前肢（撑地）
  out.push(R1(4, 13, 4, 4, G2), R1(18, 13, 4, 4, G2));
  out.push(R1(3, 16, 5, 2, G1), R1(18, 16, 5, 2, G1)); // 脚掌
  // 后腿（折叠大腿块）
  out.push(R1(1, 8, 4, 6, G2), R1(21, 8, 4, 6, G2));
  out.push(R1(1, 8, 4, 1, G3), R1(21, 8, 4, 1, G3));
  // 蹼足
  out.push(R1(0, 15, 4, 2, G1), R1(22, 15, 4, 2, G1));
  return out;
}

// 山魈：东郊新怪，蓝面红毛猿形鬼怪（20×30）——高大驼背、白眉獠牙
export function paintShanXiao() {
  const W = 20, H = 30;
  const out = [];
  const OUT = '#16100c';
  const F1 = '#a8442c', F2 = '#7e3020', F3 = '#c45a3a';       // 红毛三阶
  const M1 = '#3e6a8e', M2 = '#2c4e6c';                        // 蓝面
  // 头（驼背前倾）+ 红毛轮廓锯齿
  out.push(R1(5, 0, 10, 4, F2), R1(4, 3, 12, 3, F1));
  out.push(R1(6, 1, 8, 3, M2), R1(7, 2, 6, 3, M1));              // 蓝脸
  out.push(R1(7, 3, 2, 1, '#e8e4d8'), R1(11, 3, 2, 1, '#e8e4d8')); // 白眉
  out.push(R1(8, 4, 1, 1, OUT), R1(11, 4, 1, 1, OUT));           // 眼
  out.push(R1(8, 5, 4, 1, '#d8cfc0'));                          // 鼻梁
  out.push(R1(7, 6, 6, 1, OUT), R1(8, 7, 1, 2, '#e8e4d8'), R1(11, 7, 1, 2, '#e8e4d8')); // 嘴+獠牙
  // 长毛披身（躯干，锯齿缘）
  out.push(R1(3, 6, 14, 14, F1));
  out.push(R1(2, 8, 16, 10, F1));
  for (let i = 0; i < 5; i++) out.push(R1(2 + i * 3, 5 + (i % 2), 2, 2, F3)); // 受光毛簇
  speckle(out, 12, 32, 56, 48, [F2, F3, F2], 8, 41);
  // 长臂（垂地）
  out.push(R1(1, 12, 3, 12, F2), R1(0, 22, 3, 4, M1));           // 左臂+爪
  out.push(R1(16, 12, 3, 12, F2), R1(17, 22, 3, 4, M1));         // 右臂+爪
  // 短腿
  out.push(R1(6, 20, 3, 8, F2), R1(11, 20, 3, 8, F2));
  out.push(R1(5, 28, 4, 2, M2), R1(11, 28, 4, 2, M2));           // 脚
  return out;
}

// 蜘蛛精：东郊新怪，圆腹八足毒蛛（24×18）
export function paintSpider() {
  const W = 24, H = 18;
  const out = [];
  const OUT = '#101418';
  const B1 = '#3a2e52', B2 = '#2a2240', B3 = '#4e3e6e';        // 紫黑三阶
  const MARK = '#c4b04a';                                       // 背斑
  // 八足（左右各四，关节两段）
  for (const [bx, k] of [[2, 0], [4, 1], [6, 2], [8, 3]]) {
    out.push(R1(bx, 8 + k, 3, 2, B1), R1(bx - 1, 11 + k, 2, 3, B2));
    out.push(R1(W - bx - 3, 8 + k, 3, 2, B1), R1(W - bx - 1, 11 + k, 2, 3, B2));
  }
  // 圆腹（大）
  out.push(R1(7, 3, 10, 10, B1), R1(6, 5, 12, 6, B1));
  out.push(R1(8, 4, 8, 3, B3));                                  // 受光背
  out.push(R1(10, 6, 4, 4, MARK), R1(11, 7, 2, 2, '#e8d86a'));    // 背斑（沙漏纹）
  speckle(out, 26, 16, 40, 32, [B2, B3], 6, 53);
  // 头胸 + 六眼 + 螯
  out.push(R1(9, 1, 6, 4, B2), R1(10, 1, 4, 2, B1));
  out.push(R1(10, 2, 1, 1, '#d84a3a'), R1(12, 2, 1, 1, '#d84a3a'), R1(14, 2, 1, 1, '#d84a3a'));
  out.push(R1(8, 5, 2, 2, B1), R1(14, 5, 2, 2, B1));              // 螯肢
  // 纺器
  out.push(R1(11, 13, 2, 2, B2));
  return out;
}

// 海龟：傲来新怪，玄武雏种，高防壳甲（26×18）
export function paintTurtle() {
  const W = 26, H = 18;
  const out = [];
  const OUT = '#0e1a16';
  const S1 = '#3e7e5a', S2 = '#2c5e42', S3 = '#569e70';        // 壳三阶
  const S4 = '#6e8a58';                                         // 壳缘
  const SK1 = '#7ea888', SK2 = '#5e8868';                       // 皮肤
  // 壳（大椭圆 + 六角纹）
  out.push(R1(5, 2, 16, 10, S1), R1(4, 4, 18, 6, S1));
  out.push(R1(6, 2, 14, 2, S3), R1(7, 8, 12, 2, S2));
  for (const [hx, hy] of [[8, 4], [13, 4], [18, 4], [10, 7], [15, 7]]) {
    out.push(R1(hx, hy, 3, 2, S2), R1(hx, hy, 3, 1, S3));
  }
  out.push(R1(4, 10, 18, 2, S4));                                // 壳缘
  // 头（右向）
  out.push(R1(20, 5, 5, 5, SK1), R1(22, 6, 3, 3, SK1));
  out.push(R1(23, 6, 1, 1, OUT));                                // 眼
  out.push(R1(24, 8, 2, 1, SK2));                                // 嘴
  // 四鳍
  out.push(R1(3, 5, 3, 3, SK1), R1(1, 6, 2, 2, SK2));             // 前左
  out.push(R1(20, 12, 4, 3, SK1));                               // 后右
  out.push(R1(6, 12, 4, 3, SK1), R1(7, 15, 3, 2, SK2));           // 后左
  out.push(R1(14, 12, 3, 2, SK2));                               // 前右小
  // 尾
  out.push(R1(2, 10, 3, 2, SK2));
  return out;
}

// 猕猴：花果山野猴，灰棕毛 + 红臀（20×24）——猴精的野性近亲，可捕捉
export function paintMonkey() {
  const W = 20, H = 24;
  const out = [];
  const OUT = '#1c140c';
  const M1 = '#8e7a5e', M2 = '#6e5c44', M3 = '#a89070';   // 灰棕毛三阶
  const F1 = '#d8b088', F2 = '#b89068';                    // 浅脸
  const RC = '#c46a58';                                    // 红臀
  // 头（前倾）+ 毛边锯齿
  out.push(R1(6, 0, 8, 3, M2), R1(5, 2, 10, 4, M1));
  out.push(R1(4, 1, 1, 2, M2), R1(15, 1, 1, 2, M2));         // 双耳
  out.push(R1(7, 3, 6, 4, F1), R1(7, 3, 6, 1, F2));          // 浅脸
  // 眼（琥珀色凶光）+ 鼻嘴
  out.push(R1(7, 4, 2, 2, '#e8a028'), R1(11, 4, 2, 2, '#e8a028'));
  out.push(R1(8, 5, 1, 1, '#141210'), R1(12, 5, 1, 1, '#141210'));
  out.push(R1(9, 6, 2, 1, F2), R1(8, 7, 4, 1, OUT));
  // 弓身躯干 + 背毛
  out.push(R1(3, 7, 14, 10, M1));
  out.push(R1(3, 7, 14, 2, M3), R1(3, 15, 14, 2, M2));
  out.push(R1(2, 9, 1, 5, M2), R1(17, 9, 1, 5, M2));
  // 前肢撑地 + 后肢蹲伏
  out.push(R1(4, 17, 3, 5, M2), R1(13, 17, 3, 5, M2));
  out.push(R1(3, 21, 4, 2, M2), R1(12, 21, 4, 2, M2));
  // 红臀（猴子招牌）
  out.push(R1(7, 18, 6, 3, RC), R1(8, 19, 4, 1, '#e88a70'));
  // 尾巴上扬
  out.push(R1(16, 6, 2, 8, M2), R1(17, 4, 2, 4, M1));
  // 轮廓点
  out.push(R1(5, 0, 1, 1, OUT), R1(14, 0, 1, 1, OUT), R1(3, 7, 1, 1, OUT), R1(18, 5, 1, 1, OUT));
  return out;
}

// 石猴兵：美猴王麾下猴卫，灰石甲胄持石矛（复用剑侠客写实骨架换装）
export function paintStoneMonkey() {
  return paintHero('down', 0, {
    hair: '#5e5a52', hairHi: '#7e786c', hairDark: '#3e3a34',
    skin: '#b89a72', skinDark: '#9a7e58',
    bandRed: '#8a8478', bandRedDark: '#666055',
    robe: '#8e887c', robeDark: '#6e6860', robeHi: '#aaa498',
    beltBlue: '#4a4438', beltBlueHi: '#6a6252',
    boot: '#3e3a34', bootHi: '#5e5a52',
    sheath: '#5e5a52', sheathDark: '#3e3a34',
    tassel: '#c4b080',
  });
}

// 美猴王：花果山 BOSS，金冠金甲擎棍（26×36）
export function paintMonkeyKing() {
  const W = 26, H = 36;
  const out = [];
  const OUT = '#1a1206';
  const G1 = '#e8b830', G2 = '#c49220', G3 = '#f4d868';    // 金甲三阶
  const M1 = '#a87848', M2 = '#8a5e34';                    // 毛色
  const F1 = '#e0b080';                                    // 脸
  const S1 = '#8e6a3e', S2 = '#6e5028';                    // 金箍棍木身
  // 翎子金冠（双翎）
  out.push(R1(8, 0, 10, 2, G2), R1(9, 1, 8, 2, G1), R1(11, 2, 4, 1, G3));
  out.push(R1(3, 0, 2, 8, '#3a8ea0'), R1(4, 0, 1, 6, '#5cb0c0'));   // 左翎
  out.push(R1(21, 0, 2, 8, '#3a8ea0'), R1(21, 0, 1, 6, '#5cb0c0')); // 右翎
  // 脸（威严猴王相）+ 金箍
  out.push(R1(7, 3, 12, 8, M1), R1(8, 5, 10, 6, F1));
  out.push(R1(7, 3, 12, 1, G1), R1(7, 4, 12, 1, G2));        // 金箍
  // 凤眼（金瞳）+ 剑眉
  out.push(R1(8, 6, 1, 2, '#30201a'), R1(10, 6, 1, 1, '#30201a'), R1(9, 5, 2, 1, M2));
  out.push(R1(15, 6, 1, 2, '#30201a'), R1(13, 6, 1, 1, '#30201a'), R1(14, 5, 2, 1, M2));
  out.push(R1(8.25, 6.75, 0.5, 0.5, '#e8c33a'), R1(15.25, 6.75, 0.5, 0.5, '#e8c33a')); // 金瞳反光
  out.push(R1(7.5, 5.5, 0.5, 0.5, '#30201a'), R1(16, 5.5, 0.5, 0.5, '#30201a'));       // 眼尾上挑
  out.push(R1(10, 9, 6, 1, M2), R1(11, 10, 4, 1, OUT));      // 吻嘴
  out.push(R1(12.5, 18.25, 0.5, 0.5, G3));                    // 兽面吞口金鼻
  // 披肩金甲 + 胸甲兽面
  out.push(R1(4, 11, 18, 4, G2), R1(4, 11, 18, 1, G3));
  out.push(R1(6, 15, 14, 10, G1), R1(6, 15, 14, 2, G3), R1(6, 23, 14, 2, G2));
  out.push(R1(11, 17, 4, 4, G2), R1(12, 18, 2, 2, OUT));     // 兽面吞口
  // 肩吞
  out.push(R1(3, 12, 4, 5, G2), R1(19, 12, 4, 5, G2), R1(3, 12, 2, 2, G3), R1(21, 12, 2, 2, G3));
  // 臂 + 手
  out.push(R1(2, 17, 4, 8, M1), R1(20, 17, 4, 8, M1));
  out.push(R1(2, 24, 4, 3, F1), R1(20, 24, 4, 3, F1));
  // 金箍棍（右手擎天）
  out.push(R1(23, 2, 3, 32, S1));
  out.push(R1(23, 2, 3, 2, G1), R1(23, 32, 3, 2, G1));
  out.push(R1(23, 4, 1, 28, S2), R1(24, 6, 1, 24, G2));
  // 战裙 + 腿
  out.push(R1(6, 25, 14, 5, G2), R1(7, 26, 3, 4, G1), R1(11, 26, 4, 3, G3), R1(16, 26, 3, 4, G1));
  out.push(R1(7, 30, 4, 5, M2), R1(15, 30, 4, 5, M2));
  out.push(R1(6, 34, 5, 2, OUT), R1(15, 34, 5, 2, OUT));     // 步云靴
  // 轮廓
  out.push(R1(8, 0, 1, 1, OUT), R1(17, 0, 1, 1, OUT), R1(4, 11, 1, 1, OUT), R1(6, 15, 1, 1, OUT), R1(23, 0, 1, 1, OUT), R1(25, 34, 1, 2, OUT));
  return out;
}



// 神龙（存档 id 沿用 jiaolong，兼容旧档）：神兽守护（不出现在野外，特殊赠送）
// 72×52 横向构图 —— 唐宋风蓝金神龙：大龙首（金角金瞳獠牙白须）+ 长蛇身（靛青鳞甲/金腹甲/金背鳍）
// + 四肢鹰爪 + 金尾鳍 + 祥云托底。栅格化画法（圆盘/椭圆/胶囊/多边形/贝塞尔 + 距离场圆管），
// 出口横条矩形 + addOutline 1px 外轮廓；战斗内单帧 idle，浮动由渲染层 bob 实现。
export function paintShenLong() { return paintShenLongScaled(1); }        // 72×52 基准稿
export function paintShenLong4x() { return paintShenLongScaled(2); }      // 144×104（v0.33 4× 网格）
export function paintShenLong8x() { return paintShenLongScaled(4); }      // 288×208（v0.34 8× 网格）

// 按 K 倍栅格重绘神龙（K=1 基准 72×52 / K=2 → 144×104 / K=4 → 288×208）：
// 图元坐标一律乘 K 后落到 K 倍栅格（真重绘，不是重采样），外轮廓按 K 遍 addOutline 保持墨线分量。
function paintShenLongScaled(K = 1) {
  const W0 = 72, H0 = 52;
  const W = W0 * K, H = H0 * K;
  const OUT = '#0e1a26';
  // 靛青鳞五阶（蓝金神龙主体）
  const B_HI = '#9ed8ea', B_L = '#5ca6c6', B_M = '#3a7ea6', B_D = '#255e82', B_DD = '#163e5c';
  // 金（腹甲 / 背鳍 / 尾鳍 / 角 / 爪尖）
  const G_HI = '#ffe9a0', G_L = '#f7cc56', G_M = '#e2a42a', G_D = '#b4761a', G_DD = '#7e5012';
  // 腹甲 / 角骨 / 须 / 牙
  const BELY_L = '#f2d89a', BELY_D = '#c8a452';
  const HN_HI = '#fdf2cc', HN_M = '#e6c684', HN_D = '#b08c48';
  const WH = '#f8f4e6', TOOTH = '#fdf8ea';
  const MOUTH = '#4e100c', TONGUE = '#d4483a';
  // 祥云（银白）
  const CD_HI = '#f4fbfc', CD_L = '#cfe4ea', CD_M = '#9fc2cf', CD_D = '#6a94a8';

  /* ---------- 栅格与绘制原语（K 倍网格：*S 版直接画到 K 倍像素，包装版接收基准坐标） ---------- */
  const g = new Array(W * H).fill(null);
  const putS = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = c; };
  const put = (x, y, c) => putS(Math.round(x * K), Math.round(y * K), c);
  const discS = (cx, cy, r, c) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) putS(x, y, c);
      }
  };
  const disc = (cx, cy, r, c) => discS(cx * K, cy * K, r * K, c);
  const ellS = (cx, cy, rx, ry, c) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) putS(x, y, c);
      }
  };
  const ell = (cx, cy, rx, ry, c) => ellS(cx * K, cy * K, rx * K, ry * K, c);
  const capS = (x0, y0, x1, y1, r0, r1, c) => {
    const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1, rmax = Math.max(r0, r1);
    for (let y = Math.floor(Math.min(y0, y1) - rmax); y <= Math.ceil(Math.max(y0, y1) + rmax); y++)
      for (let x = Math.floor(Math.min(x0, x1) - rmax); x <= Math.ceil(Math.max(x0, x1) + rmax); x++) {
        const px = x + 0.5, py = y + 0.5;
        const t = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / L2));
        const r = r0 + (r1 - r0) * t;
        const dx = px - (x0 + vx * t), dy = py - (y0 + vy * t);
        if (dx * dx + dy * dy <= r * r) putS(x, y, c);
      }
  };
  const cap = (x0, y0, x1, y1, r0, r1, c) => capS(x0 * K, y0 * K, x1 * K, y1 * K, r0 * K, r1 * K, c);
  const poly = (pts, c) => {
    const Q = pts.map(p => [p[0] * K, p[1] * K]);
    const ys = Q.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const yy = y + 0.5, xs = [];
      for (let i = 0; i < Q.length; i++) {
        const a = Q[i], b = Q[(i + 1) % Q.length];
        if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (b[0] - a[0]) * (yy - a[1]) / (b[1] - a[1]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) putS(x, y, c);
    }
  };
  const bez = (p0, p1, p2, c, r0 = 0, r1 = 0) => {   // 二次贝塞尔细笔（须 / 云纹）
    const N = 56 * Math.max(1, K);
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
      const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
      const r = r0 + (r1 - r0) * t;
      if (r > 0.55) disc(x, y, r, c); else put(x, y, c);
    }
  };
  const smooth = (pts, K = 10) => {                  // Catmull-Rom 加密
    if (pts.length < 3) return pts;
    const P = [pts[0], ...pts, pts[pts.length - 1]], out = [];
    for (let i = 1; i < P.length - 2; i++) {
      const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
      for (let k = 0; k < K; k++) {
        const t = k / K, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  };
  const taper = (pts, r0, r1, c, dx = 0, dy = 0) => { // 沿曲线锥形笔（鬃 / 鳍 / 爪趾）
    const Q = smooth(pts), segs = []; let L = 0;
    for (let i = 0; i + 1 < Q.length; i++) { const d = Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]); segs.push(d); L += d; }
    let acc = 0;
    for (let i = 0; i + 1 < Q.length; i++) {
      const a = Q[i], b = Q[i + 1];
      const ra = r0 + (r1 - r0) * (acc / L), rb = r0 + (r1 - r0) * ((acc + segs[i]) / L);
      cap(a[0] + dx, a[1] + dy, b[0] + dx, b[1] + dy, ra, rb, c);
      acc += segs[i];
    }
  };

  /* ---------- 1. 祥云（底层：脚下窄带 + 右下一小团） ---------- */
  const puff = (cx, cy, rx, ry) => {
    ell(cx, cy, rx, ry, CD_L);
    ell(cx + rx * 0.06, cy + ry * 0.38, rx * 0.94, ry * 0.64, CD_M);
    ell(cx + rx * 0.08, cy + ry * 0.68, rx * 0.78, ry * 0.36, CD_D);
    ell(cx - rx * 0.24, cy - ry * 0.30, rx * 0.56, ry * 0.44, CD_HI);
  };
  puff(16, 47.5, 9.0, 3.0);
  puff(30, 48.8, 10.0, 3.2);
  puff(45, 47.8, 9.0, 3.0);
  puff(58, 49.2, 6.6, 2.6);
  bez([10.5, 47.6], [13.0, 45.6], [16.5, 47.4], CD_D);
  bez([24.5, 49.4], [27.0, 47.4], [30.5, 49.2], CD_D);
  bez([39.0, 49.0], [41.5, 47.0], [45.0, 48.8], CD_D);

  /* ---------- 2. 金尾鳍（尾梢三片扇形，向左上展开） ---------- */
  taper([[7.5, 12.5], [4.5, 10.0], [3.2, 6.8]], 2.0, 0.4, G_M);
  taper([[7.5, 12.5], [4.5, 10.0], [3.2, 6.8]], 1.0, 0.22, G_L, -0.5, -0.4);
  taper([[8.0, 14.5], [4.0, 14.0], [2.2, 12.0]], 1.7, 0.35, G_D);
  taper([[8.0, 14.5], [4.0, 14.0], [2.2, 12.0]], 0.85, 0.18, G_M, -0.4, -0.3);
  taper([[8.5, 11.5], [6.5, 8.0], [6.0, 5.0]], 1.5, 0.3, G_D);
  taper([[8.5, 11.5], [6.5, 8.0], [6.0, 5.0]], 0.75, 0.18, G_HI, -0.4, -0.3);

  /* ---------- 3. 金背鳍（沿盘身外缘，向后掠，小三角一排） ---------- */
  const ctrl = [
    { x: 6.0,  y: 13.0, r: 1.5 },
    { x: 11.0, y: 17.0, r: 2.4 },
    { x: 18.0, y: 24.0, r: 3.4 },
    { x: 27.0, y: 31.0, r: 4.6 },
    { x: 35.0, y: 30.0, r: 4.9 },
    { x: 43.0, y: 23.0, r: 4.7 },
    { x: 49.0, y: 16.0, r: 4.1 },
  ];
  const S = [];
  {
    const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
    let sAcc = 0, prev = null;
    for (let i = 1; i < P.length - 2; i++) {
      const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
      const K = 18;
      for (let k = 0; k < K; k++) {
        const t = k / K, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        const x = f(p0.x, p1.x, p2.x, p3.x), y = f(p0.y, p1.y, p2.y, p3.y), r = f(p0.r, p1.r, p2.r, p3.r);
        if (prev) sAcc += Math.hypot(x - prev.x, y - prev.y);
        S.push({ x, y, r, s: sAcc });
        prev = { x, y };
      }
    }
    const last = ctrl[ctrl.length - 1];
    sAcc += Math.hypot(last.x - prev.x, last.y - prev.y);
    S.push({ x: last.x, y: last.y, r: last.r, s: sAcc });
    for (let i = 0; i < S.length; i++) {
      const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      S[i].tx = dx / L; S[i].ty = dy / L;
      S[i].nx = -S[i].ty; S[i].ny = S[i].tx;
    }
  }
  const sMax = S[S.length - 1].s;
  const atS = (s) => S[Math.max(0, Math.min(S.length - 1, Math.round(s / sMax * (S.length - 1))))];
  for (let s = 7; s <= sMax - 5; s += 5.0) {
    const q = atS(s);
    const bx = q.x - q.nx * (q.r - 0.7), by = q.y - q.ny * (q.r - 0.7);
    const len = 4.4 + Math.sin(s * 1.2) * 0.4;
    const tipx = bx - q.nx * len - q.tx * len * 0.9, tipy = by - q.ny * len - q.ty * len * 0.9;
    const aT = 1.6;
    poly([
      [bx + q.tx * aT, by + q.ty * aT],
      [bx - q.nx * len * 0.45 - q.tx * len * 0.22, by - q.ny * len * 0.45 - q.ty * len * 0.22],
      [tipx, tipy],
      [bx - q.tx * aT, by - q.ty * aT],
    ], G_M);
    poly([
      [bx + q.tx * aT * 0.5 - q.nx * 0.7, by + q.ty * aT * 0.5 - q.ny * 0.7],
      [bx - q.nx * len * 0.42 - q.tx * len * 0.26, by - q.ny * len * 0.42 - q.ty * len * 0.26],
      [bx - q.tx * aT * 0.4 - q.nx * 0.7, by - q.ty * aT * 0.4 - q.ny * 0.7],
    ], G_L);
  }

  /* ---------- 4. 蛇身（距离场圆管：靛青鳞 + 金腹甲） ---------- */
  const bellyFrom = sMax * 0.22;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = (x + 0.5) / K, py = (y + 0.5) / K;
    let best = Infinity, bi = -1;
    for (let i = 0; i < S.length; i++) {
      const q = S[i], d = Math.hypot(px - q.x, py - q.y) - q.r;
      if (d < best) { best = d; bi = i; }
    }
    if (best > 0.3 || bi < 0) continue;
    const q = S[bi];
    const u = ((px - q.x) * q.nx + (py - q.y) * q.ny) / q.r;   // +法线侧 / -反法线侧
    let c;
    if (q.s < sMax - 7) {
      const v = (0.55 - u) / 1.55;
      if (v > 0.88) c = B_HI;
      else if (v > 0.62) c = B_L;
      else if (v > 0.36) c = B_M;
      else if (v > 0.12) c = B_D;
      else c = B_DD;
      // 背脊金鳞脊线（外缘周期亮斑）
      if (u < -0.86 && ((q.s * 0.9) % 3.6) < 1.15) c = G_M;
      // 鳞纹（侧腹暗鳞点阵）
      const band = ((q.s * 1.05 + u * 2.4) % 4.0);
      if (band < 0.6 && u > -0.72 && u < -0.02) c = (v > 0.5) ? B_D : B_L;
    } else {
      // 尾梢过渡金
      c = u > 0.2 ? G_D : (u > -0.4 ? G_M : G_L);
    }
    // 腹甲（内法线侧板片）
    if (q.s > sMax * 0.24 && u > 0.52 && q.s < sMax * 0.66) {
      c = ((q.s % 3.0) < 0.75) ? BELY_D : BELY_L;
      if (u > 0.90) c = BELY_D;
    }
    putS(x, y, c);
  }

  /* ---------- 5. 四肢（短壮肢 + 三趾鹰爪，金尖） ---------- */
  const leg = (sh, el, wr, paw) => {
    cap(sh[0], sh[1] + 0.8, el[0], el[1] + 0.8, 2.9, 2.5, B_D);
    cap(el[0], el[1] + 0.7, wr[0], wr[1] + 0.7, 2.4, 2.0, B_D);
    cap(sh[0] - 0.3, sh[1] - 0.4, el[0] - 0.3, el[1] - 0.4, 2.5, 2.1, B_M);
    cap(el[0] - 0.3, el[1] - 0.4, wr[0] - 0.3, wr[1] - 0.4, 2.0, 1.6, B_M);
    cap(sh[0] - 0.8, sh[1] - 1.0, el[0] - 0.8, el[1] - 1.0, 1.4, 1.2, B_L);
    disc(paw[0], paw[1], 2.5, B_D);
    disc(paw[0] - 0.35, paw[1] - 0.45, 2.1, B_M);
    disc(paw[0] - 0.7, paw[1] - 0.85, 1.3, B_L);
  };
  const talon = (pts) => {   // 三趾弯钩（靛甲金尖）
    taper(pts, 1.1, 0.34, B_D);
    taper(pts, 0.62, 0.2, G_L, -0.25, -0.25);
    const tip = pts[pts.length - 1];
    disc(tip[0] - 0.2, tip[1] - 0.2, 0.55, G_HI);
  };
  // 前肢（波谷腹缘，向前下探）
  leg([32.0, 33.5], [36.5, 37.5], [39.5, 40.8], [40.3, 42.3]);
  talon([[42.0, 43.0], [44.5, 43.6], [46.5, 44.6]]);
  talon([[41.4, 43.6], [43.4, 45.2], [44.6, 46.8]]);
  talon([[39.0, 44.2], [40.0, 46.0], [40.8, 47.6]]);
  // 后肢（前段腹缘，向后蹬云）
  leg([16.5, 26.0], [19.5, 31.5], [22.0, 35.5], [22.6, 37.0]);
  talon([[24.4, 37.7], [26.6, 38.1], [28.4, 39.1]]);
  talon([[23.8, 38.5], [25.4, 40.1], [26.6, 41.7]]);
  talon([[21.2, 38.9], [22.0, 40.9], [22.6, 42.7]]);

  /* ---------- 6. 龙首（大占比：颅 / 吻 / 颌 / 眼 / 角 / 须 / 鬃） ---------- */
  // 脑后鬃毛（靛青系，向左后飘，不盖脸）
  taper([[48.5, 12.0], [44.5, 11.0], [40.5, 11.5]], 2.0, 0.5, B_D);
  taper([[48.0, 16.0], [44.0, 16.6], [40.0, 18.6]], 2.2, 0.5, B_M);
  taper([[48.5, 20.0], [45.0, 22.0], [42.0, 24.5]], 1.8, 0.45, B_D);
  taper([[48.0, 12.3], [44.8, 11.6], [41.8, 11.9]], 0.9, 0.25, B_L, -0.4, -0.4);
  taper([[47.6, 16.2], [44.4, 16.9], [41.6, 18.6]], 1.0, 0.25, B_L, -0.4, -0.4);
  // 颅
  ell(55.5, 14.5, 8.0, 6.2, B_M);
  ell(54.5, 12.0, 6.0, 3.0, B_L);
  ell(58.0, 11.8, 2.8, 1.5, B_HI);
  ell(50.8, 17.8, 3.0, 2.8, B_D);          // 后脑衔接阴影
  // 吻部（前伸微扬）
  cap(60.0, 15.5, 66.5, 17.0, 3.2, 2.4, B_M);
  cap(60.3, 14.3, 66.0, 15.3, 1.7, 1.2, B_L);
  cap(62.0, 13.6, 65.0, 14.2, 0.85, 0.6, B_HI);
  // 鼻端 + 鼻孔
  disc(68.0, 16.2, 2.0, B_L);
  disc(67.6, 15.3, 1.0, B_HI);
  put(69, 15, B_DD); put(68.4, 15.6, B_DD); put(68.6, 16.6, B_DD);
  // 上颌缘线
  cap(60.0, 18.2, 66.0, 18.4, 1.1, 0.85, B_D);
  // 口腔 / 舌
  poly([[59.5, 18.4], [66.5, 18.0], [65.5, 20.4], [60.0, 20.8]], MOUTH);
  cap(60.5, 20.2, 63.8, 19.7, 0.85, 0.5, TONGUE);
  // 下颌
  cap(59.0, 22.0, 66.0, 21.2, 1.8, 1.3, B_D);
  cap(59.4, 21.2, 65.0, 20.6, 0.9, 0.6, B_M);
  // 獠牙（上 ×2，短而锐）
  cap(63.6, 18.2, 63.5, 19.9, 0.8, 0.38, TOOTH);
  cap(65.9, 18.0, 65.8, 19.5, 0.7, 0.33, TOOTH);
  // 眼（大而清晰：黑眶 + 金白眼底 + 金瞳 + 竖瞳 + 双高光）
  ell(56.0, 12.4, 3.4, 2.6, '#101820');
  ell(56.1, 12.4, 2.6, 1.9, '#ffdf7e');
  disc(56.8, 12.5, 1.4, '#e8a02a');
  put(56.4, 11, '#14100a'); put(56.4, 12, '#14100a'); put(56.4, 13, '#14100a');
  put(56.9, 11, '#14100a'); put(56.9, 12, '#14100a'); put(56.9, 13, '#14100a');
  put(55.2, 11.4, '#ffffff'); put(58.0, 13.2, '#ffd890');
  // 眉骨（压目）+ 金焰眉
  cap(52.5, 9.0, 58.5, 10.2, 1.25, 0.95, B_DD);
  cap(53.0, 8.6, 58.0, 9.6, 0.65, 0.5, B_D);
  taper([[53.0, 8.6], [56.5, 9.2], [59.5, 9.9]], 1.0, 0.35, G_M);
  // 耳鳍（金）
  poly([[49.5, 13.5], [45.8, 12.0], [47.5, 16.5], [50.0, 16.0]], G_D);
  poly([[49.0, 13.7], [47.0, 12.9], [48.2, 15.3]], G_L);
  // 鹿角 ×2（金骨，V 字展开：近角向左后上，远角向右前上）
  cap(54.0, 8.5, 50.0, 4.5, 1.5, 1.2, HN_M);
  cap(50.0, 4.5, 46.0, 2.8, 1.2, 0.9, HN_M);
  cap(46.0, 2.8, 42.5, 3.2, 0.9, 0.5, HN_HI);
  cap(53.5, 7.8, 50.2, 4.2, 0.7, 0.5, HN_HI);
  cap(48.5, 3.9, 48.0, 1.4, 0.9, 0.45, HN_M);
  cap(48.0, 1.4, 47.4, 0.8, 0.45, 0.3, HN_HI);
  cap(57.0, 8.0, 60.0, 3.8, 1.2, 0.9, HN_D);
  cap(60.0, 3.8, 62.0, 1.8, 0.9, 0.5, HN_M);
  cap(59.4, 3.4, 58.0, 1.2, 0.7, 0.35, HN_D);
  // 龙须 ×2（白，细长后飘，末端小卷）
  bez([67.0, 14.6], [69.8, 15.4], [69.4, 17.8], WH, 0.6, 0.35);
  bez([69.4, 17.8], [69.2, 18.8], [68.4, 19.0], WH, 0.32, 0);
  bez([66.0, 19.6], [68.2, 21.6], [67.0, 23.8], WH, 0.55, 0.3);
  bez([67.0, 23.8], [66.4, 24.6], [65.6, 24.4], WH, 0.28, 0);
  // 下颌须簇（靛青）
  taper([[57.0, 24.0], [56.4, 26.8], [54.6, 29.2]], 1.5, 0.4, B_D);
  taper([[59.0, 24.4], [59.2, 26.6], [58.0, 28.6]], 1.1, 0.3, B_DD);

  /* ---------- 7. 栅格 → 横条矩形，外加 1px 轮廓 ---------- */
  const rects = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const c = g[y * W + x];
      if (!c) { x++; continue; }
      let x2 = x + 1;
      while (x2 < W && g[y * W + x2] === c) x2++;
      rects.push(R(x, y, x2 - x, 1, c));
      x = x2;
    }
  }
  rects.push(R(10 * K, 50 * K, 52 * K, 2 * K, 'rgba(0,0,0,0.28)'));
  let out = addOutline(rects, W, H, OUT);
  for (let i = 1; i < K; i++) out = addOutline(out, W, H, OUT);   // K 遍轮廓：K 倍网格下保持墨线分量
  return out;
}
