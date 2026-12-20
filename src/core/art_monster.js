// 怪物像素画师 —— 东郊野外遭遇战用（2× 高密度重制版）
// 树妖（52×72 自绘）、野狗（56×36 自绘）、山贼（复用剑侠客 2× 写实骨架换装）。
// 画笔 R1 采用半格坐标（源码坐标不变，输出自动翻倍到精细网格），
// 战斗内只用单帧 idle，上下浮动由渲染层 bob 实现。

import { R, merge, noise, seeded, addOutline } from './pixel.js';

// 半格坐标画笔：坐标/宽高 ×2 输出到精细网格（0.5 步长 = 网格 1px）
const R1 = (x, y, w, h, c) => R(x * 2, y * 2, Math.round(w * 2), Math.round(h * 2), c);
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
  noise(out, 4, 2, 44, 30, [C2, C4, C3], 2, 17);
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
  noise(out, 6, 16, 28, 24, [F2, F3, F2], 2, 41);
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
  noise(out, 14, 8, 20, 16, [B2, B3], 1.4, 53);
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
// 52×80 精细网格直接栅格化 —— 金鳞盘龙腾云：
// 右向龙首（鹿角 + 赤鬃 + 火焰眉 + 金睛竖瞳 + 白须 + 獠牙）+ S 形盘身（背鳍赤焰 / 象牙腹甲 / 金鳞明暗）
// + 前探鹰爪 + 金焰上卷尾 + 踏云。出口 addOutline 1px 外轮廓；战斗内单帧 idle，浮动由渲染层 bob 实现。
export function paintShenLong() {
  const W = 52, H = 80;
  const OUT = '#2a1608';
  // 金鳞五阶
  const G_HI = '#ffe9a0', G_L = '#f7cc56', G_M = '#e2a42a', G_D = '#b4761a', G_DD = '#7e5012';
  // 赤焰（鬃 / 背鳍 / 眉 / 须）
  const F_HI = '#ffb264', F_L = '#f2703a', F_M = '#d64a20', F_D = '#962a12';
  // 腹甲
  const B_L = '#f6e6b8', B_D = '#c8aa6e';
  // 鹿角
  const HN_HI = '#fff6d8', HN_M = '#e2c894', HN_D = '#a88c58';
  // 须 / 爪
  const WH = '#fffbf0', WH_D = '#d6c6a0';
  const CL_HI = '#fffbe6', CL_M = '#f2dfa8', CL_D = '#b89c64';
  // 祥云
  const CD_HI = '#f6fdfa', CD_L = '#d6ece6', CD_M = '#a8d4d0', CD_D = '#6eaab0';
  const MOUTH = '#4a100e', TONGUE = '#dc4a40', TOOTH = '#fff8e8';
  const EYE_S = '#fff3bc', EYE_I = '#e8401a', EYE_P = '#1a0a04';

  /* ---------- 像素栅格与绘制原语 ---------- */
  const g = new Array(W * H).fill(null);
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = c; };
  const disc = (cx, cy, r, c) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) put(x, y, c);
      }
  };
  const ell = (cx, cy, rx, ry, c) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) put(x, y, c);
      }
  };
  const cap = (x0, y0, x1, y1, r0, r1, c) => {
    const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1, rmax = Math.max(r0, r1);
    for (let y = Math.floor(Math.min(y0, y1) - rmax); y <= Math.ceil(Math.max(y0, y1) + rmax); y++)
      for (let x = Math.floor(Math.min(x0, x1) - rmax); x <= Math.ceil(Math.max(x0, x1) + rmax); x++) {
        const px = x + 0.5, py = y + 0.5;
        const t = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / L2));
        const r = r0 + (r1 - r0) * t;
        const dx = px - (x0 + vx * t), dy = py - (y0 + vy * t);
        if (dx * dx + dy * dy <= r * r) put(x, y, c);
      }
  };
  const poly = (pts, c) => {
    const ys = pts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const yy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (b[0] - a[0]) * (yy - a[1]) / (b[1] - a[1]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) put(x, y, c);
    }
  };
  const bez = (p0, p1, p2, c, r0 = 0, r1 = 0) => {   // 二次贝塞尔笔（细须 / 云纹）
    for (let i = 0; i <= 56; i++) {
      const t = i / 56, u = 1 - t;
      const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
      const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
      const r = r0 + (r1 - r0) * t;
      if (r > 0.55) disc(x, y, r, c); else put(x, y, c);
    }
  };
  const smooth = (pts, K = 10) => {                  // Catmull-Rom 加密（焰舌圆润转折）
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
  const taper = (pts, r0, r1, c, dx = 0, dy = 0) => { // 沿曲线锥形笔（焰舌 / 鬃毛）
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
  const flameRed = (pts, r0, r1) => {                // 赤焰（鬃 / 眉 / 须）：暗底 → 亮芯
    taper(pts, r0, r1, F_D);
    taper(pts, r0 * 0.82, r1 * 0.85, F_M, -0.4, -0.35);
    taper(pts, r0 * 0.48, r1 * 0.55, F_L, -0.65, -0.65);
  };
  const flameGold = (pts, r0, r1) => {               // 金焰尾：赤边 → 亮橙 → 金芯
    taper(pts, r0, r1, F_M);
    taper(pts, r0 * 0.74, r1 * 0.72, F_L, -0.3, -0.25);
    taper(pts, r0 * 0.44, r1 * 0.44, G_L, -0.45, -0.5);
    taper(pts, r0 * 0.20, r1 * 0.22, G_HI, -0.55, -0.6);
    const tip = pts[pts.length - 1];
    put(tip[0] - 0.5, tip[1] - 0.5, F_HI);
  };

  /* ---------- 1. 祥云（底层，托起龙身） ---------- */
  const puff = (cx, cy, rx, ry) => {
    ell(cx, cy, rx, ry, CD_L);
    ell(cx + rx * 0.06, cy + ry * 0.38, rx * 0.94, ry * 0.64, CD_M);
    ell(cx + rx * 0.08, cy + ry * 0.68, rx * 0.78, ry * 0.36, CD_D);
    ell(cx - rx * 0.24, cy - ry * 0.30, rx * 0.56, ry * 0.44, CD_HI);
  };
  puff(10.5, 69.0, 10.0, 5.0);
  puff(22.0, 71.4, 9.6, 4.2);
  puff(33.5, 71.6, 10.4, 4.4);
  puff(43.2, 68.6, 7.0, 4.2);
  puff(17.4, 66.4, 5.8, 3.4);
  puff(38.6, 66.0, 6.6, 3.6);
  // 云纹卷
  bez([7.4, 70.2], [9.4, 67.4], [12.0, 69.6], CD_D);
  bez([20.6, 72.8], [23.2, 70.0], [26.0, 72.0], CD_D);
  bez([32.2, 72.4], [34.8, 69.6], [37.6, 71.8], CD_D);
  bez([40.8, 69.4], [42.6, 67.2], [45.0, 69.0], CD_D);

  /* ---------- 2. 脊线采样：S 形盘身（头→尾） ---------- */
  const ctrl = [
    { x: 34.0, y: 22.5, r: 5.4 },
    { x: 31.0, y: 29.5, r: 6.3 },
    { x: 26.0, y: 36.5, r: 6.9 },
    { x: 19.0, y: 42.0, r: 7.0 },
    { x: 12.2, y: 45.6, r: 6.6 },
    { x: 7.4, y: 42.0, r: 5.6 },
    { x: 6.4, y: 35.2, r: 4.9 },
    { x: 8.4, y: 28.2, r: 4.2 },
    { x: 11.2, y: 22.0, r: 3.4 },
    { x: 13.4, y: 17.0, r: 2.5 },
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
      S[i].nx = -S[i].ty; S[i].ny = S[i].tx;   // 内法线 → 盘身内侧=腹
    }
  }
  const sMax = S[S.length - 1].s;
  const atS = (s) => S[Math.max(0, Math.min(S.length - 1, Math.round(s / sMax * (S.length - 1))))];

  /* ---------- 3. 金焰尾（尾端上卷，沿左缘升起） ---------- */
  flameGold([[12.8, 17.8], [14.0, 14.0], [13.8, 10.6], [11.8, 7.6], [8.6, 6.0], [6.4, 3.6], [6.6, 2.0]], 3.3, 0.45);
  flameGold([[14.8, 16.4], [17.0, 13.8], [17.8, 10.6], [19.6, 8.0]], 2.0, 0.35);
  flameGold([[10.8, 17.0], [8.6, 14.8], [8.2, 12.0], [6.4, 10.2]], 1.8, 0.35);

  /* ---------- 4. 背鳍赤焰（沿盘身外缘，向后掠） ---------- */
  for (let s = 9; s <= 25; s += 6.0) {
    const q = atS(s);
    const bx = q.x - q.nx * (q.r - 0.8), by = q.y - q.ny * (q.r - 0.8);
    const len = 5.0 + Math.sin(s * 1.3) * 0.5;
    const tipx = bx - q.nx * len - q.tx * len * 0.85, tipy = by - q.ny * len - q.ty * len * 0.85;
    const aT = 1.9;
    poly([
      [bx + q.tx * aT, by + q.ty * aT],
      [bx - q.nx * len * 0.42 - q.tx * len * 0.20, by - q.ny * len * 0.42 - q.ty * len * 0.20],
      [tipx, tipy],
      [bx - q.tx * aT, by - q.ty * aT],
    ], F_M);
    poly([
      [bx + q.tx * aT * 0.5 - q.nx * 0.8, by + q.ty * aT * 0.5 - q.ny * 0.8],
      [bx - q.nx * len * 0.40 - q.tx * len * 0.24, by - q.ny * len * 0.40 - q.ty * len * 0.24],
      [bx - q.tx * aT * 0.4 - q.nx * 0.8, by - q.ty * aT * 0.4 - q.ny * 0.8],
    ], F_L);
  }

  /* ---------- 5. 盘身（距离场圆管：金鳞明暗 + 象牙腹甲） ---------- */
  const bellyFrom = 13;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = x + 0.5, py = y + 0.5;
    let best = Infinity, bi = -1;
    for (let i = 0; i < S.length; i++) {
      const q = S[i], d = Math.hypot(px - q.x, py - q.y) - q.r;
      if (d < best) { best = d; bi = i; }
    }
    if (best > 0.3 || bi < 0) continue;
    const q = S[bi];
    const u = ((px - q.x) * q.nx + (py - q.y) * q.ny) / q.r;   // +内(腹) / -外(背)
    let c;
    if (q.s > sMax - 5) {
      // 尾梢过渡为金焰
      c = u > 0.15 ? F_L : (u > -0.35 ? F_M : F_D);
    } else if (q.s > bellyFrom && u > 0.55) {
      // 腹甲：甲片横线 + 腹缘暗线
      const plate = (q.s % 3.2) < 0.8;
      c = plate ? B_D : B_L;
      if (u > 0.90) c = B_D;
    } else {
      // 金鳞：腹缘暗金 → 背脊高光
      const v = (0.55 - u) / 1.55;
      if (v > 0.90) c = G_HI;
      else if (v > 0.68) c = G_L;
      else if (v > 0.42) c = G_M;
      else if (v > 0.18) c = G_D;
      else c = G_DD;
      // 鳞纹：侧腹暗鳞点
      const band = ((q.s * 1.0 + u * 2.6) % 4.2);
      if (band < 0.66 && u > -0.62 && u < -0.06) c = (v > 0.5) ? G_D : G_L;
    }
    put(x, y, c);
  }

  /* ---------- 6. 鹰爪四肢 ---------- */
  const talon = (x0, y0, x1, y1, x2, y2) => {
    cap(x0, y0 + 0.5, x1, y1 + 0.5, 1.75, 1.45, CL_D);
    cap(x0 - 0.25, y0 - 0.2, x1 - 0.25, y1 - 0.3, 1.5, 1.22, CL_M);
    cap(x1 - 0.25, y1 - 0.3, x2, y2, 1.22, 0.5, CL_HI);
    put(x2, y2, CL_HI);
  };
  const leg = (sh, el, wr, paw) => {
    cap(sh[0], sh[1] + 0.8, el[0], el[1] + 0.8, 3.1, 2.8, G_D);
    cap(el[0], el[1] + 0.7, wr[0], wr[1] + 0.7, 2.7, 2.3, G_D);
    cap(sh[0] - 0.3, sh[1] - 0.3, el[0] - 0.3, el[1] - 0.3, 2.8, 2.5, G_M);
    cap(el[0] - 0.3, el[1] - 0.3, wr[0] - 0.3, wr[1] - 0.3, 2.4, 2.0, G_M);
    cap(sh[0] - 0.8, sh[1] - 0.9, el[0] - 0.8, el[1] - 0.9, 1.7, 1.5, G_L);
    cap(el[0] - 0.8, el[1] - 0.9, wr[0] - 0.7, wr[1] - 0.9, 1.4, 1.15, G_L);
    // 肘毛（赤焰小簇）
    flameRed([[el[0] + 1.8, el[1] - 0.2], [el[0] + 4.4, el[1] - 0.8], [el[0] + 6.2, el[1] - 2.6]], 1.4, 0.4);
    // 爪掌
    disc(paw[0], paw[1], 2.9, G_D);
    disc(paw[0] - 0.3, paw[1] - 0.4, 2.55, G_M);
    disc(paw[0] - 0.7, paw[1] - 0.9, 1.6, G_L);
  };
  // 前探爪（右侧，向前下方探出）
  leg([33.6, 33.0], [39.2, 38.2], [41.2, 46.8], [41.8, 51.0]);
  talon(39.6, 52.2, 37.6, 55.2, 36.2, 58.0);
  talon(41.8, 52.8, 42.0, 56.6, 41.2, 60.0);
  talon(44.0, 52.0, 45.8, 54.8, 47.4, 57.0);
  // 后撑爪（左下，踏云）
  leg([16.0, 48.2], [23.0, 52.4], [26.2, 57.6], [27.2, 60.2]);
  talon(25.2, 61.8, 23.6, 64.0, 22.0, 66.0);
  talon(27.4, 62.4, 27.6, 64.8, 27.0, 67.2);
  talon(29.6, 61.6, 31.4, 63.2, 33.2, 64.2);

  /* ---------- 7. 龙首（右向：鹿角 + 赤鬃 + 金睛 + 白须 + 獠牙） ---------- */
  // 鬃毛（脑后三簇赤焰，短促向后飘）
  flameRed([[33.2, 9.4], [29.2, 7.8], [26.2, 8.6]], 2.5, 0.4);
  flameRed([[32.8, 12.8], [28.4, 13.0], [25.4, 15.2]], 2.7, 0.45);
  flameRed([[33.2, 16.6], [29.8, 17.8], [27.6, 20.6]], 2.5, 0.45);
  flameRed([[34.6, 19.8], [31.8, 21.2], [30.2, 23.6]], 1.9, 0.4);
  // 远侧角（略短、偏暗）
  cap(37.8, 6.8, 34.6, 4.4, 1.3, 1.1, HN_D);
  cap(34.6, 4.4, 31.8, 2.6, 1.1, 0.7, HN_M);
  cap(33.8, 3.8, 33.2, 1.6, 0.85, 0.4, HN_D);
  // 颅顶
  ell(39.0, 13.0, 8.2, 6.4, G_M);
  ell(38.6, 10.8, 6.6, 3.0, G_L);
  ell(37.8, 9.4, 4.4, 1.5, G_HI);
  ell(34.2, 16.8, 3.4, 3.0, G_D);
  // 吻部（前伸上翘）
  cap(43.8, 13.2, 48.4, 12.6, 3.1, 2.5, G_M);
  cap(44.2, 12.3, 48.2, 11.8, 2.1, 1.7, G_L);
  cap(45.0, 11.5, 47.8, 11.1, 1.0, 0.8, G_HI);
  // 鼻端隆起 + 鼻孔
  disc(48.8, 11.4, 2.2, G_L);
  disc(48.6, 10.6, 1.25, G_HI);
  put(49, 9, G_DD); put(50, 10, G_DD); put(49, 10, OUT);
  // 上唇（前伸压住口腔）
  cap(44.8, 15.3, 49.8, 14.7, 1.5, 1.2, G_D);
  cap(45.2, 14.7, 49.6, 14.1, 0.9, 0.7, G_L);
  // 口腔（张口）
  poly([[43.2, 15.8], [49.8, 15.2], [49.0, 18.6], [43.8, 19.0]], MOUTH);
  // 舌
  cap(45.2, 18.0, 48.4, 17.3, 1.0, 0.75, TONGUE);
  disc(48.8, 17.2, 0.9, TONGUE);
  // 下颌
  cap(42.6, 19.8, 48.8, 19.0, 2.2, 1.7, G_D);
  cap(42.8, 19.0, 48.6, 18.2, 1.3, 1.0, G_M);
  ell(44.0, 20.8, 2.6, 1.6, G_DD);
  // 齿（上獠牙 ×2 + 下獠牙 ×1）
  cap(47.2, 15.6, 47.0, 17.4, 0.95, 0.5, TOOTH);
  cap(49.2, 15.4, 49.0, 16.6, 0.8, 0.45, TOOTH);
  cap(45.4, 18.8, 45.4, 17.0, 0.85, 0.45, TOOTH);
  // 下颌赤须
  flameRed([[42.0, 20.8], [41.4, 23.6], [39.4, 26.2], [39.8, 28.6]], 1.7, 0.4);
  flameRed([[43.6, 21.4], [43.6, 23.6], [42.2, 25.4]], 1.2, 0.35);
  // 眼（黑眶 + 金白眼底 + 赤瞳竖瞳 + 高光）
  ell(40.8, 11.7, 3.5, 2.7, OUT);
  ell(40.9, 11.7, 2.75, 2.05, EYE_S);
  disc(41.4, 11.8, 1.5, EYE_I);
  put(41, 11, EYE_P); put(41, 12, EYE_P); put(42, 11, EYE_P); put(42, 12, EYE_P);
  put(40, 11, '#ffffff'); put(40, 10, '#fff0c0'); put(43, 13, '#ffb070');
  // 眉骨（压目凶相）+ 火焰眉
  cap(36.2, 7.4, 44.8, 10.2, 1.35, 1.15, G_DD);
  cap(36.6, 7.0, 44.2, 9.6, 0.8, 0.65, G_D);
  // 耳鳍（眼后小焰）
  poly([[35.2, 10.4], [31.6, 8.8], [32.8, 12.8], [35.4, 13.2]], F_M);
  poly([[34.8, 10.8], [32.9, 10.0], [33.6, 12.2]], F_L);
  // 近侧鹿角（主干 + 两叉）
  cap(36.0, 6.8, 32.4, 4.6, 1.7, 1.45, HN_M);
  cap(32.4, 4.6, 28.6, 3.1, 1.45, 1.15, HN_M);
  cap(28.6, 3.1, 24.8, 2.6, 1.15, 0.95, HN_M);
  cap(24.8, 2.6, 21.8, 3.6, 0.95, 0.5, HN_HI);
  cap(35.8, 6.0, 32.4, 3.8, 0.85, 0.7, HN_HI);
  cap(32.4, 3.8, 28.8, 2.4, 0.7, 0.55, HN_HI);
  cap(30.6, 4.0, 29.4, 1.4, 1.0, 0.45, HN_HI);
  cap(30.4, 4.0, 29.4, 1.6, 0.55, 0.32, HN_M);
  cap(26.2, 2.8, 25.8, 1.0, 0.9, 0.4, HN_HI);
  // 龙须（两根白须：一上卷、一垂卷）
  bez([48.6, 13.8], [50.6, 11.8], [49.6, 8.4], WH, 0.9, 0.7);
  bez([49.6, 8.4], [49.4, 6.6], [47.8, 6.2], WH, 0.65, 0);
  bez([46.8, 20.8], [50.2, 22.4], [49.6, 25.4], WH, 0.9, 0.7);
  bez([49.6, 25.4], [49.2, 26.8], [47.6, 26.4], WH, 0.65, 0);

  /* ---------- 8. 栅格 → 横条矩形，外加 1px 轮廓 ---------- */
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
  rects.push(R(2, 76, 48, 2, 'rgba(0,0,0,0.28)'));
  return addOutline(rects, W, H, OUT);
}
