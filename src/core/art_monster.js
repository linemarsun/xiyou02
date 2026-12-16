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
  // 树冠（三层椭圆团）
  out.push(R(4, 0, 18, 3, '#2e4a24'));
  out.push(R(2, 3, 22, 6, '#3a5a2a'));
  out.push(R(1, 9, 24, 5, '#32502a'));
  out.push(R(3, 14, 20, 3, '#2a4422'));
  // 冠内亮叶与暗叶
  noise(out, 2, 3, 22, 12, ['#4a6e34', '#2a4422', '#5a7e3e'], 0.5, 17);
  // 树干
  out.push(R(8, 17, 10, 14, '#5a4632'));
  out.push(R(9, 17, 8, 14, '#6a5640'));
  out.push(R(8, 17, 1, 14, '#3e3020'), R(17, 17, 1, 14, '#3e3020'));
  // 树干皲裂
  out.push(R(12, 19, 1, 4, '#3e3020'), R(14, 25, 1, 3, '#3e3020'));
  // 凶眼（黄底黑瞳）
  out.push(R(9, 20, 3, 3, '#e8c33a'), R(14, 20, 3, 3, '#e8c33a'));
  out.push(R(10, 21, 1, 2, '#141210'), R(15, 21, 1, 2, '#141210'));
  // 嘴（獠牙裂缝，凶相）
  out.push(R(10, 26, 6, 1, '#241c12'));
  out.push(R(10, 27, 1, 2, '#241c12'), R(13, 27, 1, 3, '#241c12'), R(15, 27, 1, 2, '#241c12'));
  out.push(R(11, 28, 1, 1, '#e8c33a'), R(14, 28, 1, 1, '#e8c33a'));
  // 枝臂
  out.push(R(4, 12, 5, 2, '#4a3a28'), R(17, 13, 6, 2, '#4a3a28'));
  out.push(R(3, 10, 2, 4, '#4a3a28'), R(21, 11, 2, 4, '#4a3a28'));
  // 根脚
  out.push(R(5, 31, 4, 4, '#4a3a28'), R(16, 31, 5, 4, '#4a3a28'));
  out.push(R(3, 33, 5, 2, '#3e3020'), R(17, 33, 6, 2, '#3e3020'));
  out.push(R(10, 32, 6, 3, '#4a3a28'));
  // 地面阴影
  out.push(R(-2, H - 1, W + 4, 2, 'rgba(0,0,0,0.3)'));
  return out;
}

// 野狗：瘦长的灰黄野狗（侧身，头朝左）
export function paintWildDog() {
  const W = 28, H = 18;
  const out = [];
  const F = '#8a7a58', Fd = '#6a5c40', Fh = '#a89874';
  // 身体
  out.push(R(6, 5, 18, 7, F));
  out.push(R(6, 5, 18, 2, Fh));
  out.push(R(6, 11, 18, 1, Fd));
  // 尾（上翘）
  out.push(R(23, 3, 2, 4, Fd), R(24, 2, 2, 3, F));
  // 头（左）
  out.push(R(1, 3, 7, 6, F));
  out.push(R(1, 3, 7, 2, Fh));
  out.push(R(0, 6, 2, 3, Fd)); // 吻部
  out.push(R(0, 8, 1, 1, '#141210'));
  // 耳
  out.push(R(2, 1, 2, 3, Fd), R(5, 1, 2, 3, Fd));
  // 红眼
  out.push(R(3, 5, 2, 1, '#c23a2a'));
  // 腿（四条，奔跑姿态两前两后）
  out.push(R(7, 12, 2, 5, Fd), R(10, 12, 2, 4, F));
  out.push(R(18, 12, 2, 4, F), R(21, 12, 2, 5, Fd));
  // 腹部阴影
  out.push(R(8, 11, 14, 1, Fd));
  // 地面阴影
  out.push(R(2, H - 1, W - 2, 1, 'rgba(0,0,0,0.3)'));
  return out;
}

// 山贼：复用剑侠客骨架换装（棕褐短打、黑巾束发、背插鬼头刀）
export function paintBandit() {
  return paintHero('down', 0, {
    robe: '#5a4632', robeDark: '#453524', robeHi: '#755d40', sleeve: '#5a4632',
    belt: '#2a2018', trouser: '#3a3226', trouserDark: '#2c261c',
    hair: '#17120e', headband: '#3a2c1a', boot: '#2e261a',
    swordSheath: '#241c12', swordGuard: '#7a6a3a',
  });
}

export const MONSTER_ART = { treant: paintTreant, wildDog: paintWildDog, bandit: paintBandit };
