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
