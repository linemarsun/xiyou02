// 怪物像素画师 —— 东郊野外遭遇战用
// 树妖（26×36 自绘）、野狗（28×18 自绘）、山贼（复用剑侠客写实骨架换装）。
// 战斗内只用单帧 idle，上下浮动由渲染层 bob 实现。

import { R, merge, noise, seeded } from './pixel.js';
import { PAL } from './constants.js';
import { paintHero } from './art_hero.js';

// 树妖：成精的老树，阴森绿冠 + 皲裂树干 + 黄色凶眼
export function paintTreant() {
  const W = 26, H = 36;
  const out = [];
  const OUT = '#141a10';
  const C1 = '#3a5a2a', C2 = '#2a4422', C3 = '#4a6e34', C4 = '#5a7e3e';
  // 树冠（三层团 + 锯齿缘 + 受光团）
  out.push(R(4, 0, 18, 3, C2), R(2, 3, 22, 6, C1), R(1, 9, 24, 5, C1), R(3, 14, 20, 3, C2));
  out.push(R(6, 0, 5, 1, C2), R(14, 0, 6, 1, C2), R(1, 6, 2, 2, C2), R(23, 5, 2, 3, C2), R(0, 11, 2, 3, C1), R(24, 10, 2, 3, C1));
  out.push(R(7, 1, 6, 3, C3), R(4, 5, 8, 3, C4), R(14, 4, 7, 4, C3), R(10, 9, 6, 3, C4), R(3, 10, 5, 2, C3), R(19, 11, 5, 2, C3));
  out.push(R(5, 13, 4, 2, C2), R(17, 14, 5, 2, C2));
  noise(out, 2, 1, 22, 15, [C2, C4, C3], 0.5, 17);
  // 树干（三阶 + outline + 皲裂）
  out.push(R(8, 17, 10, 14, '#6a5640'));
  out.push(R(8, 17, 1, 14, OUT), R(17, 17, 1, 14, OUT), R(9, 17, 1, 14, '#54422e'), R(16, 17, 1, 14, '#7e6a50'));
  out.push(R(8, 17, 10, 1, OUT));
  out.push(R(12, 19, 1, 4, '#3e3020'), R(14, 25, 1, 3, '#3e3020'), R(10, 27, 1, 3, '#3e3020'));
  // 凶眼（黑眶 + 黄眼 + 黑瞳 + 白高光）
  out.push(R(8, 19, 5, 4, '#241c10'), R(13, 19, 5, 4, '#241c10'));
  out.push(R(9, 20, 3, 3, '#e8c33a'), R(14, 20, 3, 3, '#e8c33a'));
  out.push(R(10, 21, 1, 2, '#141210'), R(15, 21, 1, 2, '#141210'));
  out.push(R(9, 20, 1, 1, '#fff2c0'), R(14, 20, 1, 1, '#fff2c0'));
  out.push(R(8, 18, 5, 1, '#3e3020'), R(13, 18, 5, 1, '#3e3020')); // 眉弓
  // 嘴（獠牙裂缝）
  out.push(R(10, 26, 6, 1, '#241c12'));
  out.push(R(10, 27, 1, 2, '#241c12'), R(13, 27, 1, 3, '#241c12'), R(15, 27, 1, 2, '#241c12'));
  out.push(R(11, 28, 1, 1, '#e8c33a'), R(14, 28, 1, 1, '#e8c33a'));
  // 枝臂（带爪指）
  out.push(R(4, 12, 5, 2, '#4a3a28'), R(17, 13, 6, 2, '#4a3a28'));
  out.push(R(3, 10, 2, 4, '#4a3a28'), R(21, 11, 2, 4, '#4a3a28'));
  out.push(R(2, 8, 1, 3, '#3e3020'), R(23, 9, 1, 3, '#3e3020'));
  out.push(R(1, 7, 1, 2, '#3e3020'), R(24, 8, 1, 2, '#3e3020'));   // 爪指
  out.push(R(4, 12, 3, 1, '#6e5a42'), R(17, 13, 3, 1, '#6e5a42'));
  // 根脚（爪状展开）
  out.push(R(5, 31, 4, 4, '#4a3a28'), R(16, 31, 5, 4, '#4a3a28'), R(10, 32, 6, 3, '#4a3a28'));
  out.push(R(3, 33, 5, 2, '#3e3020'), R(17, 33, 6, 2, '#3e3020'));
  out.push(R(1, 34, 3, 1, '#3e3020'), R(23, 34, 3, 1, '#3e3020'), R(9, 35, 8, 1, '#3e3020'));
  out.push(R(5, 31, 2, 2, '#6e5a42'), R(16, 31, 2, 2, '#6e5a42'));
  out.push(R(-2, H - 1, W + 4, 2, 'rgba(0,0,0,0.3)'));
  return out;
}

// 野狗：瘦长的灰黄野狗（侧身，头朝左）
export function paintWildDog() {
  const W = 28, H = 18;
  const out = [];
  const OUT = '#1c1610';
  const F = '#8a7a58', Fd = '#6a5c40', Fh = '#a89874', F2 = '#9a8a64';
  // 身体（三阶 + 背部鬃毛锯齿 + outline）
  out.push(R(6, 5, 18, 7, F));
  out.push(R(6, 5, 18, 2, Fh));
  out.push(R(6, 11, 18, 1, Fd));
  out.push(R(5, 5, 1, 7, OUT), R(24, 5, 1, 7, OUT), R(6, 12, 18, 1, OUT));
  for (let i = 0; i < 7; i++) {           // 鬃毛锯齿
    const bx = 7 + i * 2 + (i % 2);
    out.push(R(bx, 3 + (i % 2), 2, 2, i % 2 ? F2 : Fd));
  }
  out.push(R(7, 6, 14, 1, F2));           // 背部受光
  // 尾（蓬松上翘三段）
  out.push(R(23, 4, 2, 4, Fd), R(24, 2, 2, 4, F), R(25, 1, 2, 3, F2));
  out.push(R(25, 1, 1, 2, OUT));
  // 头（左，立体吻部 + 獠牙）
  out.push(R(1, 3, 7, 6, F));
  out.push(R(1, 3, 7, 2, Fh));
  out.push(R(1, 3, 1, 6, OUT), R(8, 3, 1, 6, OUT), R(1, 3, 7, 1, OUT));
  out.push(R(0, 6, 2, 3, Fd), R(0, 6, 1, 3, OUT));
  out.push(R(0, 7, 1, 1, '#141210'));
  out.push(R(1, 8, 1, 1, '#e8e0d0'), R(3, 8, 1, 1, '#e8e0d0')); // 獠牙
  // 耳（内耳色）
  out.push(R(2, 1, 2, 3, Fd), R(5, 1, 2, 3, Fd));
  out.push(R(2, 1, 1, 2, OUT), R(5, 1, 1, 2, OUT));
  out.push(R(3, 2, 1, 1, '#5a4838'), R(6, 2, 1, 1, '#5a4838'));
  // 红眼（黑眶）
  out.push(R(3, 5, 3, 2, '#241c10'));
  out.push(R(3, 5, 2, 1, '#c23a2a'), R(3, 5, 1, 1, '#ff8a6a'));
  // 腿（关节两段 + 爪）
  out.push(R(7, 12, 2, 3, Fd), R(7, 15, 2, 3, Fd), R(7, 17, 2, 1, OUT));
  out.push(R(10, 12, 2, 3, F), R(10, 15, 2, 3, F), R(10, 17, 2, 1, OUT));
  out.push(R(18, 12, 2, 3, F), R(18, 15, 2, 3, F), R(18, 17, 2, 1, OUT));
  out.push(R(21, 12, 2, 3, Fd), R(21, 15, 2, 3, Fd), R(21, 17, 2, 1, OUT));
  out.push(R(8, 11, 14, 1, Fd));          // 腹影
  out.push(R(2, H - 1, W - 2, 1, 'rgba(0,0,0,0.3)'));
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
  out.push(R(2, 11, 6, 4, B2));            // 尾节
  out.push(R(2, 11, 6, 1, B1));
  out.push(R(7, 8, 7, 6, B2));             // 中节（略高）
  out.push(R(7, 8, 7, 1, B1));
  out.push(R(13, 5, 9, 8, B2));            // 头节
  out.push(R(13, 5, 9, 1, B1));
  out.push(R(14, 6, 5, 2, B3));            // 头顶受光
  // 节间分节线
  out.push(R(7, 9, 1, 4, OUT.slice(0, 7) + ''), R(13, 6, 1, 6, '#2c2440'));
  // 毛刺（每节上缘 + 侧缘）
  for (const [sx, sy, sw, sh] of [[3, 9, 1, 2], [5, 9, 1, 2], [8, 6, 1, 2], [10, 6, 1, 2], [12, 6, 1, 2], [15, 3, 1, 2], [17, 3, 1, 2], [19, 3, 1, 2]]) {
    out.push(R(sx, sy, sw, sh, B4));
  }
  // 触角两根（顶部分叉）
  out.push(R(16, 1, 1, 4, B1), R(19, 1, 1, 4, B1));
  out.push(R(15, 0, 2, 1, B3), R(18, 0, 2, 1, B3));
  // 大眼（白底黑瞳高光）
  out.push(R(16, 7, 4, 3, '#f2f0ea'));
  out.push(R(18, 8, 2, 2, '#181428'));
  out.push(R(18, 8, 1, 1, '#ffffff'));
  // 嘴（小弧线）
  out.push(R(15, 11, 4, 1, '#3a3050'));
  // 腹足（下缘小突起）
  for (const fx of [3, 5, 9, 11, 15, 19]) out.push(R(fx, H - 1, 2, 1, '#4a4068'));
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
  out.push(R(3, 6, 20, 11, G2));
  out.push(R(4, 6, 18, 3, G1));
  out.push(R(5, 7, 14, 2, G3));            // 背部受光
  // 头部（前部隆起）
  out.push(R(6, 3, 14, 6, G1));
  out.push(R(7, 3, 10, 2, G3));
  // 鼓眼（两个凸起眼泡 + 黑眶黄瞳）
  out.push(R(6, 1, 5, 4, G2), R(15, 1, 5, 4, G2));
  out.push(R(7, 2, 3, 2, '#e8c33a'), R(16, 2, 3, 2, '#e8c33a'));
  out.push(R(8, 2, 1, 2, '#141210'), R(17, 2, 1, 2, '#141210'));
  out.push(R(8, 2, 1, 1, '#ffffff'), R(17, 2, 1, 1, '#ffffff'));
  // 宽嘴（横贯裂缝 + 两颗獠牙）
  out.push(R(6, 10, 14, 1, OUT));
  out.push(R(7, 11, 1, 2, '#e8e4d0'), R(18, 11, 1, 2, '#e8e4d0'));
  // 鼻孔
  out.push(R(11, 6, 1, 1, OUT), R(14, 6, 1, 1, OUT));
  // 背部疣粒（毒腺）
  for (const [wx, wy] of [[8, 8], [12, 7], [16, 8], [10, 9], [14, 9]]) {
    out.push(R(wx, wy, 2, 2, G4));
    out.push(R(wx, wy + 1, 2, 1, G2));
  }
  // 腹部（浅色）
  out.push(R(6, 12, 14, 4, BELLY));
  out.push(R(6, 12, 14, 1, '#a89c72'));
  // 前肢（撑地）
  out.push(R(4, 13, 4, 4, G2), R(18, 13, 4, 4, G2));
  out.push(R(3, 16, 5, 2, G1), R(18, 16, 5, 2, G1)); // 脚掌
  // 后腿（折叠大腿块）
  out.push(R(1, 8, 4, 6, G2), R(21, 8, 4, 6, G2));
  out.push(R(1, 8, 4, 1, G3), R(21, 8, 4, 1, G3));
  // 蹼足
  out.push(R(0, 15, 4, 2, G1), R(22, 15, 4, 2, G1));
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
  out.push(R(5, 0, 10, 4, F2), R(4, 3, 12, 3, F1));
  out.push(R(6, 1, 8, 3, M2), R(7, 2, 6, 3, M1));              // 蓝脸
  out.push(R(7, 3, 2, 1, '#e8e4d8'), R(11, 3, 2, 1, '#e8e4d8')); // 白眉
  out.push(R(8, 4, 1, 1, OUT), R(11, 4, 1, 1, OUT));           // 眼
  out.push(R(8, 5, 4, 1, '#d8cfc0'));                          // 鼻梁
  out.push(R(7, 6, 6, 1, OUT), R(8, 7, 1, 2, '#e8e4d8'), R(11, 7, 1, 2, '#e8e4d8')); // 嘴+獠牙
  // 长毛披身（躯干，锯齿缘）
  out.push(R(3, 6, 14, 14, F1));
  out.push(R(2, 8, 16, 10, F1));
  for (let i = 0; i < 5; i++) out.push(R(2 + i * 3, 5 + (i % 2), 2, 2, F3)); // 受光毛簇
  noise(out, 3, 8, 14, 12, [F2, F3, F2], 0.5, 41);
  // 长臂（垂地）
  out.push(R(1, 12, 3, 12, F2), R(0, 22, 3, 4, M1));           // 左臂+爪
  out.push(R(16, 12, 3, 12, F2), R(17, 22, 3, 4, M1));         // 右臂+爪
  // 短腿
  out.push(R(6, 20, 3, 8, F2), R(11, 20, 3, 8, F2));
  out.push(R(5, 28, 4, 2, M2), R(11, 28, 4, 2, M2));           // 脚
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
    out.push(R(bx, 8 + k, 3, 2, B1), R(bx - 1, 11 + k, 2, 3, B2));
    out.push(R(W - bx - 3, 8 + k, 3, 2, B1), R(W - bx - 1, 11 + k, 2, 3, B2));
  }
  // 圆腹（大）
  out.push(R(7, 3, 10, 10, B1), R(6, 5, 12, 6, B1));
  out.push(R(8, 4, 8, 3, B3));                                  // 受光背
  out.push(R(10, 6, 4, 4, MARK), R(11, 7, 2, 2, '#e8d86a'));    // 背斑（沙漏纹）
  noise(out, 7, 4, 10, 8, [B2, B3], 0.35, 53);
  // 头胸 + 六眼 + 螯
  out.push(R(9, 1, 6, 4, B2), R(10, 1, 4, 2, B1));
  out.push(R(10, 2, 1, 1, '#d84a3a'), R(12, 2, 1, 1, '#d84a3a'), R(14, 2, 1, 1, '#d84a3a'));
  out.push(R(8, 5, 2, 2, B1), R(14, 5, 2, 2, B1));              // 螯肢
  // 纺器
  out.push(R(11, 13, 2, 2, B2));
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
  out.push(R(5, 2, 16, 10, S1), R(4, 4, 18, 6, S1));
  out.push(R(6, 2, 14, 2, S3), R(7, 8, 12, 2, S2));
  for (const [hx, hy] of [[8, 4], [13, 4], [18, 4], [10, 7], [15, 7]]) {
    out.push(R(hx, hy, 3, 2, S2), R(hx, hy, 3, 1, S3));
  }
  out.push(R(4, 10, 18, 2, S4));                                // 壳缘
  // 头（右向）
  out.push(R(20, 5, 5, 5, SK1), R(22, 6, 3, 3, SK1));
  out.push(R(23, 6, 1, 1, OUT));                                // 眼
  out.push(R(24, 8, 2, 1, SK2));                                // 嘴
  // 四鳍
  out.push(R(3, 5, 3, 3, SK1), R(1, 6, 2, 2, SK2));             // 前左
  out.push(R(20, 12, 4, 3, SK1));                               // 后右
  out.push(R(6, 12, 4, 3, SK1), R(7, 15, 3, 2, SK2));           // 后左
  out.push(R(14, 12, 3, 2, SK2));                               // 前右小
  // 尾
  out.push(R(2, 10, 3, 2, SK2));
  return out;
}

// 猕猴：花果山野猴，灰棕毛 + 红臀（20×24）——猴精的野性近亲，可捕捉
export function paintMonkey() {
  const W = 20, H = 24;
  const out = [];
  const OUT = '#1c140c';
  const M1 = '#8e7a5e', M2 = '#6e5c44', M3 = '#a89070';   // 灰棕毛三阶
  const F1 = '#d8b088', F2 = '#b89068';                    // 浅脸
  const R1 = '#c46a58';                                    // 红臀
  // 头（前倾）+ 毛边锯齿
  out.push(R(6, 0, 8, 3, M2), R(5, 2, 10, 4, M1));
  out.push(R(4, 1, 1, 2, M2), R(15, 1, 1, 2, M2));         // 双耳
  out.push(R(7, 3, 6, 4, F1), R(7, 3, 6, 1, F2));          // 浅脸
  // 眼（琥珀色凶光）+ 鼻嘴
  out.push(R(7, 4, 2, 2, '#e8a028'), R(11, 4, 2, 2, '#e8a028'));
  out.push(R(8, 5, 1, 1, '#141210'), R(12, 5, 1, 1, '#141210'));
  out.push(R(9, 6, 2, 1, F2), R(8, 7, 4, 1, OUT));
  // 弓身躯干 + 背毛
  out.push(R(3, 7, 14, 10, M1));
  out.push(R(3, 7, 14, 2, M3), R(3, 15, 14, 2, M2));
  out.push(R(2, 9, 1, 5, M2), R(17, 9, 1, 5, M2));
  // 前肢撑地 + 后肢蹲伏
  out.push(R(4, 17, 3, 5, M2), R(13, 17, 3, 5, M2));
  out.push(R(3, 21, 4, 2, M2), R(12, 21, 4, 2, M2));
  // 红臀（猴子招牌）
  out.push(R(7, 18, 6, 3, R1), R(8, 19, 4, 1, '#e88a70'));
  // 尾巴上扬
  out.push(R(16, 6, 2, 8, M2), R(17, 4, 2, 4, M1));
  // 轮廓点
  out.push(R(5, 0, 1, 1, OUT), R(14, 0, 1, 1, OUT), R(3, 7, 1, 1, OUT), R(18, 5, 1, 1, OUT));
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
  out.push(R(8, 0, 10, 2, G2), R(9, 1, 8, 2, G1), R(11, 2, 4, 1, G3));
  out.push(R(3, 0, 2, 8, '#3a8ea0'), R(4, 0, 1, 6, '#5cb0c0'));   // 左翎
  out.push(R(21, 0, 2, 8, '#3a8ea0'), R(21, 0, 1, 6, '#5cb0c0')); // 右翎
  // 脸（威严猴王相）+ 金箍
  out.push(R(7, 3, 12, 8, M1), R(8, 5, 10, 6, F1));
  out.push(R(7, 3, 12, 1, G1), R(7, 4, 12, 1, G2));        // 金箍
  // 凤眼（金瞳）+ 剑眉
  out.push(R(8, 6, 1, 2, '#30201a'), R(10, 6, 1, 1, '#30201a'), R(9, 5, 2, 1, M2));
  out.push(R(15, 6, 1, 2, '#30201a'), R(13, 6, 1, 1, '#30201a'), R(14, 5, 2, 1, M2));
  out.push(R(10, 9, 6, 1, M2), R(11, 10, 4, 1, OUT));      // 吻嘴
  // 披肩金甲 + 胸甲兽面
  out.push(R(4, 11, 18, 4, G2), R(4, 11, 18, 1, G3));
  out.push(R(6, 15, 14, 10, G1), R(6, 15, 14, 2, G3), R(6, 23, 14, 2, G2));
  out.push(R(11, 17, 4, 4, G2), R(12, 18, 2, 2, OUT));     // 兽面吞口
  // 肩吞
  out.push(R(3, 12, 4, 5, G2), R(19, 12, 4, 5, G2), R(3, 12, 2, 2, G3), R(21, 12, 2, 2, G3));
  // 臂 + 手
  out.push(R(2, 17, 4, 8, M1), R(20, 17, 4, 8, M1));
  out.push(R(2, 24, 4, 3, F1), R(20, 24, 4, 3, F1));
  // 金箍棍（右手擎天）
  out.push(R(23, 2, 3, 32, S1));
  out.push(R(23, 2, 3, 2, G1), R(23, 32, 3, 2, G1));
  out.push(R(23, 4, 1, 28, S2), R(24, 6, 1, 24, G2));
  // 战裙 + 腿
  out.push(R(6, 25, 14, 5, G2), R(7, 26, 3, 4, G1), R(11, 26, 4, 3, G3), R(16, 26, 3, 4, G1));
  out.push(R(7, 30, 4, 5, M2), R(15, 30, 4, 5, M2));
  out.push(R(6, 34, 5, 2, OUT), R(15, 34, 5, 2, OUT));     // 步云靴
  // 轮廓
  out.push(R(8, 0, 1, 1, OUT), R(17, 0, 1, 1, OUT), R(4, 11, 1, 1, OUT), R(6, 15, 1, 1, OUT), R(23, 0, 1, 1, OUT), R(25, 34, 1, 2, OUT));
  return out;
}
