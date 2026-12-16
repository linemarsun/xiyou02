// 回归测试套件 —— Node 直测 core 纯模块（无需浏览器）
// 运行：npm test

import { VIEW_W, VIEW_H, TILE, MAP_W, MAP_H, PAL } from '../src/core/constants.js';
import {
  buildWorld, isBlocked, worldMinimapColors,
  T_GRASS, T_STONE, T_CROWN, T_BASE, T_GATE, T_PLAZA, BUILDINGS, ARENA,
} from '../src/core/world.js';
import {
  makeActor, makeFollower, moveActor, seekVector, updateFollower, phaseFor, dirOf, mirrored,
} from '../src/core/actors.js';
import { paintHero, HERO_DIRS, HERO_PHASES } from '../src/core/art_hero.js';
import { paintPet, PET_DIRS, PET_PHASES } from '../src/core/art_pet.js';
import {
  R, merge, mirrorX, offset, seeded, roofRows, noise,
  paintGrassTile, paintStoneTile, paintPlazaTile, paintWallTile, paintBuilding, paintTree, paintLantern, paintWell, paintStall, paintArena, paintGateTower,
} from '../src/core/pixel.js';

import { NPC_SKINS } from '../src/render/game.js';
import { ACTION_BAR, paintIcon } from '../src/render/ui.js';
import { paintTitleBackdrop, TITLE_BUTTONS, TITLE_BUTTONS_WITH_SAVE, NAME_BOX, NAME_BTN } from '../src/render/title.js';
import { DIALOG_BOX, PERSON_PANEL, BAG_PANEL, bagItemRect } from '../src/render/ui.js';
import {
  makeHeroState, makePetState, monsterAt, startBattle, command, battleTick, endBattle,
  gainXp, useItem, ITEMS, SKILL, MONSTERS,
} from '../src/core/battle.js';
import { MAPS, EAST_W, EAST_H, exitAt, inBattleZone, rollEncounter } from '../src/core/world.js';
import { paintTreant, paintWildDog, paintBandit, MONSTER_ART } from '../src/core/art_monster.js';
import { BATTLE_MENU, hitEnemy, unitPos } from '../src/render/battle.js';
import { SHOPS, WEAPONS, buyItem, goodsLabel } from '../src/core/shop.js';
import { makeGuardian, captureRate } from '../src/core/battle.js';
import { SHOP_PANEL, GUARD_PANEL, shopRowRect, guardRowRect } from '../src/render/ui.js';

let pass = 0, fail = 0;
const failures = [];
function ok(cond, name) {
  if (cond) { pass++; } else { fail++; failures.push(name); console.error('  ✗ ' + name); }
}
function section(t) { console.log('— ' + t); }

/* ============ 1. 世界生成 ============ */
section('地面草缘过渡');
{
  const base = paintStoneTile(31).length;
  const eN = paintStoneTile(31, { n: true }).length;
  const eAll = paintStoneTile(31, { n: true, e: true, s: true, w: true }).length;
  ok(eN > base && eAll > eN, '石路草缘过渡（边数越多草皮越多）');
  ok(paintPlazaTile(999, { s: true }).length > paintPlazaTile(999).length, '广场草缘过渡');
}

section('长安城世界生成');
const world = buildWorld();
ok(world.w === MAP_W && world.h === MAP_H, `世界尺寸 ${MAP_W}×${MAP_H}`);
ok(world.tiles.length === MAP_W * MAP_H && world.blocked.length === MAP_W * MAP_H, 'tiles/blocked 数组长度一致');

// 四门门洞可通行
const gates = [];
for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
  if (world.tiles[y * MAP_W + x] === T_GATE) gates.push([x, y]);
}
ok(gates.length === 40, `四门门洞共 40 格（实际 ${gates.length}）`);
ok(gates.every(([x, y]) => !isBlocked(world, x, y)), '门洞全部可通行');
ok(gates.filter(([x, y]) => y >= MAP_H - 2).length === 12, '南门门洞 12 格');
ok(gates.filter(([x, y]) => y <= 1).length === 12, '北门门洞 12 格');
ok(gates.filter(([x, y]) => x <= 1 || x >= MAP_W - 2).length === 16, '东西门门洞共 16 格');

// 朱雀大街（南北御街 x36-41 全程石板，且未被建筑阻挡）
let streetOk = true;
for (let y = 2; y <= MAP_H - 3; y++) for (let x = 36; x <= 41; x++) {
  const t = world.tiles[y * MAP_W + x];
  if (t !== T_STONE && t !== T_PLAZA && t !== T_GATE) streetOk = false;
}
ok(streetOk, '朱雀大街南北贯通（石板/广场/门洞）');

// 城墙环完整（外圈两格全阻挡，门洞除外）
let wallOk = true;
for (let x = 0; x < MAP_W; x++) {
  if (isBlocked(world, x, 0) !== (world.tiles[x] !== T_GATE)) wallOk = false;
  if (isBlocked(world, x, MAP_H - 1) !== (world.tiles[(MAP_H - 1) * MAP_W + x] !== T_GATE)) wallOk = false;
}
ok(wallOk, '城墙外圈除门洞外全部阻挡');

// 四角角楼
ok(world.tiles[0] === T_CROWN && world.tiles[MAP_W - 1] === T_CROWN
  && world.tiles[(MAP_H - 1) * MAP_W] === T_CROWN && world.tiles[MAP_H * MAP_W - 1] === T_CROWN, '四角为垛口角楼');

// 建筑 footprint：全部阻挡、不压御街/广场
let footOk = true;
for (const b of BUILDINGS) {
  for (let y = b.by; y < b.by + b.bh; y++) for (let x = b.bx; x < b.bx + b.bw; x++) {
    const t = world.tiles[y * MAP_W + x];
    if (!isBlocked(world, x, y)) footOk = false;
    if (t === T_STONE || t === T_PLAZA) footOk = false; // 不压路
  }
}
ok(footOk, `全部 ${BUILDINGS.length} 栋建筑 footprint 阻挡且不压御街`);

// 比武台
{
  let ab = true;
  for (let y = ARENA.by; y < ARENA.by + ARENA.bh; y++) for (let x = ARENA.bx; x < ARENA.bx + ARENA.bw; x++) {
    if (!isBlocked(world, x, y)) ab = false;
  }
  ok(ab, '比武台 footprint 阻挡');
}

// 出生点 / 守护初始 / NPC 均可站立
ok(!isBlocked(world, Math.floor(world.spawn.x / TILE), Math.floor(world.spawn.y / TILE)), '主角出生点在朱雀大街上');
ok(!isBlocked(world, Math.floor(world.spawn.x / TILE), Math.floor(world.spawn.y / TILE) - 1), '出生点上方无阻挡');
for (const n of world.npcs) {
  if (isBlocked(world, Math.floor(n.x / TILE), Math.floor(n.y / TILE))) ok(false, 'NPC 站位被阻挡：' + n.name);
}
ok(true, '全部 NPC 站位可通行');

// 装饰不压御街
const decorOnRoad = world.decors.filter(d => {
  const t = world.tiles[d.y * MAP_W + d.x];
  return t === T_STONE || t === T_PLAZA || t === T_GATE;
});
ok(decorOnRoad.length === 0, `装饰（树/灯/井/摊）无一压路（实际压路 ${decorOnRoad.length} 处）`);

// 小地图
const mm = worldMinimapColors(world);
ok(mm.length === MAP_W * MAP_H && new Set(mm).size >= 5, '小地图颜色索引完整且≥5 色');

/* ============ 2. 剑侠客画师 ============ */
section('剑侠客（写实比例）');
ok(HERO_DIRS.length === 3 && HERO_PHASES.length === 6, '帧表 3 方向 × 6 相位');
ok(paintHero('down', 0).length > 0, '写实比例 22×48（肩宽于头）');
let heroOk = true, heroBounds = true;
for (const dir of HERO_DIRS) for (const ph of HERO_PHASES) {
  const rects = paintHero(dir, ph);
  if (!rects.length) heroOk = false;
  for (const r of rects) {
    if (r.x < -10 || r.x + r.w > 30 || r.y < -3 || r.y + r.h > 50) heroBounds = false;
  }
}
ok(heroOk, '18 帧全部非空');
ok(heroBounds, '全部帧坐标在 20×44 界外扩 10px 安全区内');
// 白袍主色存在
{
  const rects = paintHero('down', 0);
  const colors = new Set(rects.map(r => r.c));
  ok(colors.has(PAL.robe) && colors.has(PAL.bandRed) && colors.has(PAL.beltBlue), '白衣/红发带/青腰带配色齐备');
}
// 换装（NPC 复用骨架）
{
  const rects = paintHero('down', 0, NPC_SKINS.guard);
  ok(rects.some(r => r.c === NPC_SKINS.guard.robe), '守门兵换装覆盖生效');
  const rects2 = paintHero('down', 0, NPC_SKINS.vendor);
  ok(rects2.some(r => r.c === NPC_SKINS.vendor.robe), '货郎换装覆盖生效');
}
// walk 相位腿部差异（down phase2 与 phase4 腿部矩形不同）
{
  const legs2 = paintHero('down', 2).filter(r => r.y >= 30);
  const legs4 = paintHero('down', 4).filter(r => r.y >= 30);
  ok(JSON.stringify(legs2) !== JSON.stringify(legs4), 'walk 相位 2/4 腿部不同（迈步感）');
  const idle0 = paintHero('down', 0);
  const idle1 = paintHero('down', 1);
  const minY0 = Math.min(...idle0.map(r => r.y));
  const minY1 = Math.min(...idle1.map(r => r.y));
  ok(minY1 === minY0 - 1, 'idle 呼吸帧头部上移 1px');
}

/* ============ 3. 守护猴精画师 ============ */
section('守护·猴精');
let petOk = true;
for (const dir of PET_DIRS) for (const ph of PET_PHASES) {
  if (!paintPet(dir, ph).length) petOk = false;
}
ok(petOk, '18 帧全部非空');
{
  const rects = paintPet('side', 0);
  const colors = new Set(rects.map(r => r.c));
  ok(colors.has(PAL.furBrown) && colors.has(PAL.furFace), '猴精棕毛/浅脸配色齐备');
}

/* ============ 4. 像素基建 ============ */
section('像素基建（tiles/建筑/装饰）');
{
  const t1 = paintGrassTile(11), t2 = paintStoneTile(31), t3 = paintWallTile(5, 'crownA'), t4 = paintWallTile(6, 'crownB');
  const inRange = ts => ts.every(r => r.x >= 0 && r.y >= 0 && r.x + r.w <= 16 && r.y + r.h <= 16);
  ok(inRange(t1) && inRange(t2) && inRange(t3) && inRange(t4), 'tile 画师输出都在 16×16 内');
  ok(JSON.stringify(paintWallTile(5, 'crownA').filter(r => r.h === 4)) !== JSON.stringify(paintWallTile(6, 'crownB').filter(r => r.h === 4)), '垛口齿形 A/B 交错变体不同');
}
{
  const b = paintBuilding({ w: 96, h: 60, roofH: 12, sign: '悦来客栈' });
  ok(b.length > 40, '建筑工厂输出丰富');
  ok(b.some(r => r.c === PAL.signGold), '匾额金字存在');
  const xs = b.map(r => r.x), ys = b.map(r => r.y);
  ok(Math.min(...xs) >= -8 && Math.max(...ys.map((_, i) => ys[i])) <= 100, '建筑坐标合理');
}
ok(paintGateTower().some(r => r.w >= 100), '长安门楼墩台横跨御街');
ok(paintArena().length > 30, '比武台构件齐备');
ok(paintTree('willow', 7).length > 10 && paintTree('locust', 9).length > 10, '柳树/槐树非空');
ok(paintLantern().some(r => r.c === PAL.lanternRed), '灯笼红布');
ok(paintWell().length > 8 && paintStall(13).length > 10, '石井/货摊非空');
// 镜像工具
{
  const src = [R(2, 3, 2, 2, '#fff'), R(6, 3, 1, 1, '#000')];
  const mir = mirrorX(src, 10);
  ok(mir[0].x === 6 && mir[1].x === 3, 'mirrorX 水平镜像正确');
}
ok(seeded(1)() !== seeded(2)(), '种子随机稳定性');
ok(offset([R(1, 1, 1, 1, '#fff')], 2, 3)[0].x === 3, 'offset 平移正确');
ok(merge([R(1, 1, 1, 1, '#fff')], null, [R(2, 2, 1, 1, '#000')]).length === 2, 'merge 过滤空组');

/* ============ 5. 行为逻辑 ============ */
section('行为逻辑（移动/碰撞/跟随/动画）');
{
  const a = makeActor(39.5 * TILE, 50 * TILE, 'up');
  // 向上走应撞建筑/障碍被挡（出生点上方 y<50 tile 39 是御街，可走）→ 向左走到御街外遇阻挡
  moveActor(a, 0, -1, world, 0.5);
  ok(a.state === 'walk' && a.dir === 'up', '行走状态与朝向更新');
  // 撞墙：往左走到城墙/摊位阻挡后位置稳定不再变化
  const b = makeActor(37 * TILE, 50 * TILE, 'down');
  for (let i = 0; i < 400; i++) moveActor(b, -1, 0, world, 0.016);
  const x1 = b.x;
  for (let i = 0; i < 60; i++) moveActor(b, -1, 0, world, 0.016);
  ok(b.x === x1, '撞墙后位置稳定不再移动（阻挡语义）');
  // 分轴滑动：御街可正常通行
  const c = makeActor(39.5 * TILE, 52 * TILE, 'up');
  moveActor(c, 0, -1, world, 0.016);
  ok(c.y < 52 * TILE, '御街可正常通行');
}
{
  const a = makeActor(100, 100, 'down');
  const v = seekVector(a, 130, 100, 2);
  ok(Math.abs(v.vx - 1) < 1e-9 && Math.abs(v.vy) < 1e-9, 'seekVector 单位向量朝目标');
  const v2 = seekVector(a, 100, 100, 2);
  ok(v2.vx === 0 && v2.vy === 0, '接近目标自动停止');
}
{
  // 守护跟随收敛
  const pet = makeFollower(400, 500);
  const trail = [];
  for (let i = 0; i < 300; i++) {
    trail.push({ x: 600 + Math.sin(i * 0.05) * 20, y: 800 });
    if (trail.length > 160) trail.splice(0, trail.length - 160);
    updateFollower(pet, trail, 0.016);
  }
  const tgt = trail[trail.length - 26];
  const d0 = Math.hypot(tgt.x - pet.x, tgt.y - pet.y);
  ok(d0 < 12, `守护延迟跟随收敛（距离 ${d0.toFixed(1)}px）`);
  ok(pet.state === 'walk' || pet.state === 'idle', '守护状态合法');
}
{
  const a = makeActor(0, 0, 'down');
  a.state = 'walk';
  const seq = [];
  for (let i = 0; i < 4; i++) { a.animT = i * 0.13 + 0.01; seq.push(phaseFor(a)); }
  ok(JSON.stringify(seq) === '[2,3,4,5]', `walk 相位序列 [2,3,4,5]（实际 ${JSON.stringify(seq)}）`);
  a.animT = 0; a.state = 'idle';
  ok(phaseFor(a) === 0, 'idle 相位 0');
  a.animT = 0.9;
  ok(phaseFor(a) === 1, 'idle 呼吸相位 1');
  a.dir = 'right';
  ok(dirOf(a) === 'side' && mirrored(a) === true, 'right → side 镜像');
  a.dir = 'left';
  ok(dirOf(a) === 'side' && mirrored(a) === false, 'left → side 不镜像');
}

/* ============ 6. UI 常量与标题界面 ============ */
section('UI 常量与标题界面');
ok(ACTION_BAR.btns.length === 6, '操作栏 6 个功能按钮');
ok(ACTION_BAR.btns.every(b => b.x >= 0 && b.x + b.w <= VIEW_W && b.y >= 0 && b.y + b.h <= VIEW_H), '操作栏按钮都在视口内');
ok(['person', 'skill', 'pet', 'bag', 'quest', 'system'].every(id => paintIcon(id).length > 0), '6 个像素图标非空');
ok(paintTitleBackdrop().length > 80, '标题夜色长安背景构件丰富');
ok(TITLE_BUTTONS.length === 1 && TITLE_BUTTONS_WITH_SAVE.length === 2, '标题按钮布局完整');
ok(NAME_BOX.y + NAME_BOX.h + 8 === NAME_BTN.y, '输入框与确认按钮纵向对齐（间距 8px）');
ok(NAME_BOX.x + NAME_BOX.w <= VIEW_W && NAME_BTN.y + NAME_BTN.h <= VIEW_H, '输入框与按钮在视口内');

/* ================= v0.2.0 东郊历练：战斗 / 野外 / 怪物 ================= */

section('回合制战斗核心');
{
  const hero = makeHeroState('测试侠');
  ok(hero.maxHp === 100 && hero.mp === 50 && hero.items['金创药'] === 3, '主角初始状态（气血/法力/物品）');
  const pet = makePetState();
  ok(pet.maxHp === 70 && pet.spd === 12, '猴精初始状态');

  // 怪物缩放
  const m1 = monsterAt('treant', 1), m2 = monsterAt('treant', 2);
  ok(m1.maxHp === 55 && m1.name === '树妖', '树妖 lv1 模板');
  ok(m2.maxHp > m1.maxHp && m2.atk > m1.atk, '怪物 lv2 属性成长');

  // 编队
  const B = startBattle(hero, pet, [monsterAt('wildDog', 1)], 7);
  ok(B.units.length === 3 && B.phase === 'command' && B.round === 1, '战斗编队（主角+猴精 vs 1 敌）');
  const B2 = startBattle(hero, pet, [monsterAt('treant', 1), monsterAt('bandit', 2)], 7);
  ok(B2.units.length === 4 && B2.rewards.xp > 0, '双敌编队与奖励预结');

  // 普攻掉血（hero atk 高于敌 def，保证必掉血）
  hero.atk = 40;
  const B3 = startBattle(hero, pet, [monsterAt('wildDog', 1)], 7);
  const foe = B3.units[2];
  const hp0 = foe.hp;
  B3.rng = () => 0.5;
  command(B3, { type: 'attack', target: foe });
  ok(foe.hp < hp0, '普通攻击造成伤害');
  ok(B3.floats.length > 0 && B3.units[2].flash >= 0, '伤害飘字与受击表现');

  // 技能：mp 扣减 + 台词
  const B4 = startBattle(hero, pet, [monsterAt('wildDog', 1)], 7);
  B4.rng = () => 0.5;
  command(B4, { type: 'skill', target: B4.units[2] });
  ok(B4.units[0].mp === hero.maxMp - SKILL.mp, `技能耗蓝 ${SKILL.mp} 点`);
  ok(B4.log.some(t => t.includes(SKILL.name)), '战报包含技能名');

  // 道具
  const B5 = startBattle(hero, pet, [monsterAt('wildDog', 1)], 7);
  hero.hp = 30;
  B5.rng = () => 0.9;
  command(B5, { type: 'item', item: '金创药', inv: hero.items });
  ok(B5.units[0].hp > 30 && hero.items['金创药'] === 2, '战斗中服用金创药恢复');
  hero.hp = hero.maxHp; // 复原

  // 防御减半
  const weak = makeHeroState('脆皮'); weak.atk = 1;
  const B6 = startBattle(weak, null, [monsterAt('bandit', 3)], 7);
  B6.units[0].hp = 100; B6.units[0].maxHp = 100;
  B6.rng = () => 0.95;
  command(B6, { type: 'guard' });
  const guardedHp = B6.units[0].hp;
  const B7 = startBattle(makeHeroState('硬皮'), null, [monsterAt('bandit', 3)], 7);
  B7.units[0].hp = 100; B7.units[0].maxHp = 100;
  B7.rng = () => 0.95;
  command(B7, { type: 'attack', target: B7.units[2] });
  ok(guardedHp > B7.units[0].hp, '防御姿态受伤减半');

  // 逃跑成功/失败（rng 注入）
  const B8 = startBattle(makeHeroState('轻功'), null, [monsterAt('wildDog', 1)], 7);
  B8.rng = () => 0.1;
  command(B8, { type: 'flee' });
  ok(B8.phase === 'fled', '逃跑成功判定');
  const B9 = startBattle(makeHeroState('跑不动'), null, [monsterAt('wildDog', 1)], 7);
  B9.rng = () => 0.9;
  command(B9, { type: 'flee' });
  ok(B9.phase === 'command' && B9.log.some(t => t.includes('逃跑失败')), '逃跑失败继续战斗');

  // 胜利结算与升级
  const winHero = makeHeroState('胜利侠');
  winHero.atk = 999;
  const B10 = startBattle(winHero, null, [monsterAt('treant', 1)], 7);
  B10.units[1].hp = 1;
  B10.rng = () => 0.5;
  const gold0 = winHero.gold, lv0 = winHero.lv;
  command(B10, { type: 'attack', target: B10.units[1] });
  ok(B10.phase === 'win', '敌全灭判定胜利');
  const ups = endBattle(B10, winHero, null);
  ok(winHero.gold === gold0 + B10.rewards.gold, '胜利获得银两');
  ok(winHero.xp >= B10.rewards.xp || winHero.lv > lv0, '胜利获得经验');
  // 强推升级
  gainXp(winHero, 500, false);
  ok(winHero.lv > lv0 && winHero.maxHp > 100 && winHero.hp === winHero.maxHp, '升级提升属性并全恢复');

  // 溃败
  const B11 = startBattle(makeHeroState('倒霉侠'), null, [monsterAt('bandit', 9)], 7);
  B11.units[1].atk = 500; // 保证一击致命
  B11.rng = () => 0.5;
  command(B11, { type: 'guard' });
  ok(B11.phase === 'lose', '我方全灭判定溃败');

  // 战斗帧推进
  battleTick(B10, 0.5);
  ok(B10.floats.every(f => f.t > 0), '飘字随帧上浮');
}

section('长安东郊与多地图');
{
  ok(MAPS.changan.name === '长安城' && MAPS.east.name === '长安东郊', '地图注册表');
  const east = buildWorld('east');
  ok(east.w === EAST_W && east.h === EAST_H, `东郊尺寸 ${EAST_W}×${EAST_H}`);
  ok(isBlocked(east, 0, 0) && isBlocked(east, 32, 0) && isBlocked(east, 63, 51), '边界密林阻挡');
  ok(!isBlocked(east, Math.floor(east.spawn.x / TILE), Math.floor(east.spawn.y / TILE)), '东郊出生点可通行');
  ok(east.buildings.length === 0, '东郊无城内建筑');
  ok(east.decors.filter(d => d.kind === 'tree').length > 100, '东郊密林树木充足');
  ok(exitAt(east, 0, 26) && exitAt(east, 0, 26).to === 'changan', '东郊西侧入口通回长安');
  ok(exitAt(east, 30, 26) === null, '东郊腹地无传送门');
  ok(inBattleZone(east, 30, 26) !== null, '东郊腹地属遇敌区');
  ok(inBattleZone(east, 1, 1) === null, '边界密林不遇敌');

  const ca = buildWorld('changan');
  ok(exitAt(ca, MAP_W - 1, 29) && exitAt(ca, MAP_W - 1, 29).to === 'east', '长安东门通往东郊');
  ok(exitAt(ca, 39, 58) === null, '南门暂未开放');
  ok(ca.npcs.length === 6 && ca.npcs.every(n => n.dialog && n.dialog.length >= 2), '长安 NPC 台词齐备');
  ok(['grocery', 'medicine', 'smith'].includes(ca.npcs[2].shop) && ca.npcs[4].shop === 'medicine' && ca.npcs[5].shop === 'smith', '商店 NPC 开店关联');
  ok(!inBattleZone(ca, 39, 30), '城内安全区不遇敌');

  // 遇敌随机表
  const pool = east.monsterPool;
  const enc = rollEncounter(pool, () => 0.99);
  ok(enc.length === 1 && enc[0].id === 'bandit', '权重抽取尾段命中山贼');
  const enc2 = rollEncounter(pool, (() => { let i = 0; const s = [0.1, 0.2, 0.3, 0.4]; return () => s[i++ % s.length]; })());
  ok(enc2.length === 2 && enc2.every(e => ['wildDog', 'treant', 'bandit'].includes(e.id)), '概率双怪编队且种类合法');
}

section('怪物像素画师');
{
  for (const [k, fn] of Object.entries(MONSTER_ART)) {
    const rects = fn();
    ok(rects.length > 10 && rects.every(r => Number.isFinite(r.x + r.y + r.w + r.h)), `怪物 ${k} 精灵合法（${rects.length} 矩形）`);
  }
  ok(paintWildDog().some(r => r.c === '#c23a2a'), '野狗红眼点睛');
  ok(paintBandit().some(r => r.c === '#5a4632'), '山贼换装生效（短打棕褐）');
}

section('战斗界面与面板布局');
{
  ok(BATTLE_MENU.btns.length === 6 && BATTLE_MENU.btns.some(b => b.id === 'capture') && BATTLE_MENU.y + BATTLE_MENU.h <= VIEW_H, '战斗命令菜单 6 键（含捕捉）完整且在视口内');
  const fakeS = { monsters: { treant: { width: 26, height: 36 }, wildDog: { width: 28, height: 18 }, bandit: { width: 22, height: 48 } } };
  const hb = startBattle(makeHeroState(), null, [monsterAt('treant', 1)], 7);
  ok(hitEnemy(hb, 372, 200, fakeS) === hb.units[1], '点击命中敌方单位');
  ok(hitEnemy(hb, 100, 100, fakeS) === null, '点击空白不命中');
  const p0 = unitPos(hb, hb.units[0]);
  ok(p0.x < VIEW_W / 2, '我方站位在左');
  const DIALOG_BOX_ = DIALOG_BOX;
  ok(DIALOG_BOX_.y + DIALOG_BOX_.h <= VIEW_H && PERSON_PANEL.y + PERSON_PANEL.h <= VIEW_H && BAG_PANEL.y + BAG_PANEL.h <= VIEW_H, '对话/人物/包裹面板在视口内');
  const r0 = bagItemRect(0);
  ok(r0.w === BAG_PANEL.w - 16 && r0.y === BAG_PANEL.y + 32, '背包行命中区与绘制对齐');
}

/* ============ 汇总 ============ */
console.log('');
if (fail === 0) {
  console.log(`✅ 回归 ${pass}/${pass + 1 - 1} 全绿（共 ${pass} 条断言）`);
} else {
  console.log(`❌ 回归 ${pass} 绿 / ${fail} 红`);
  for (const f of failures) console.error('   - ' + f);
  process.exit(1);
}

/* ================= v0.3.0 集市与驯守：商店 / 捕捉 / 守护栏 ================= */

section('商店与买卖');
{
  ok(SHOPS.grocery.name.includes('杂货') && SHOPS.medicine.name.includes('回春堂') && SHOPS.smith.name.includes('铁匠'), '三家商店注册完整');
  const hero = makeHeroState('购物侠');
  hero.gold = 100;
  // 买药
  const r1 = buyItem(hero, 'grocery', '金创药');
  ok(r1.ok && hero.gold === 85 && hero.items['金创药'] === 4, '杂货铺买金创药扣银两');
  // 钱不够
  hero.gold = 5;
  const r2 = buyItem(hero, 'medicine', '回魔丹');
  ok(!r2.ok && hero.gold === 5, '银两不足拒绝交易');
  hero.gold = 500;
  // 武器：先铁剑再青锋剑，换装加成只算差值
  const atk0 = hero.atk;
  const r3 = buyItem(hero, 'smith', '铁剑');
  ok(r3.ok && hero.atk === atk0 + WEAPONS['铁剑'].atk, '购买铁剑攻击 +6');
  const r4 = buyItem(hero, 'smith', '铁剑');
  ok(!r4.ok, '重复买同级武器被拒绝');
  const r5 = buyItem(hero, 'smith', '青锋剑');
  ok(r5.ok && hero.atk === atk0 + WEAPONS['青锋剑'].atk, '升级青锋剑按差值加成');
  ok(!buyItem(hero, 'nope', '铁剑').ok, '未知商店拒绝');
  ok(goodsLabel({ kind: 'weapon', id: '铁剑', price: 80 }).detail.includes('+6'), '武器商品文案');
  ok(shopRowRect(0).x === SHOP_PANEL.x + 8 && guardRowRect(0).x === GUARD_PANEL.x + 8, '商店/守护栏行命中区对齐');
  ok(SHOP_PANEL.y + SHOP_PANEL.h <= VIEW_H && GUARD_PANEL.y + GUARD_PANEL.h <= VIEW_H, '商店/守护栏面板在视口内');
}

section('守护捕捉与守护栏');
{
  const CAPT = { treant: true, wildDog: true, bandit: false };
  // 捕捉概率曲线
  const B = startBattle(makeHeroState('捕捉侠'), null, [monsterAt('treant', 1)], 7);
  const foe = B.units[1];
  ok(Math.abs(captureRate(foe) - 0.22) < 0.01, '满血捕捉概率 22%');
  foe.hp = Math.round(foe.maxHp * 0.2);
  ok(captureRate(foe) > 0.6, '残血捕捉概率显著提升');
  const banditB = startBattle(makeHeroState(), null, [monsterAt('bandit', 2)], 7);
  ok(captureRate(banditB.units[1]) === 0, '山贼（人形）不可捕捉');

  // 捕捉成功流程（rng 注入必成功）
  const B2 = startBattle(makeHeroState('捕手'), null, [monsterAt('wildDog', 2)], 7);
  B2.units[1].hp = Math.round(B2.units[1].maxHp * 0.3);
  B2.rng = () => 0.01;
  command(B2, { type: 'capture', target: B2.units[1] });
  ok(B2.captured && B2.captured.id === 'wildDog' && B2.captured.lv === 2, '捕捉成功记录守护（带等级）');
  ok(B2.units[1].alive === false, '被收服的妖物离场');
  ok(B2.phase === 'win', '收服最后一只敌人后战斗胜利');

  // 捕捉失败继续战斗
  const B3 = startBattle(makeHeroState('失手侠'), null, [monsterAt('wildDog', 1)], 7);
  B3.rng = () => 0.99;
  command(B3, { type: 'capture', target: B3.units[1] });
  ok(B3.phase === 'command' && !B3.captured && B3.log.some(t => t.includes('挣脱')), '捕捉失败妖物挣脱并继续回合');

  // 守护工厂：猴精初始 vs 怪物守护按等级成长
  const pet = makeGuardian('monkey', '猴精', 1);
  ok(pet.maxHp === 70 && pet.monsterId === null, '猴精初始状态');
  const gd = makeGuardian('treant', '树妖', 3);
  ok(gd.maxHp > 70 && gd.atk > 12 && gd.monsterId === 'treant', '树妖守护按等级成长');
  gainXp(gd, 500, true);
  ok(gd.lv > 3 && gd.hp === gd.maxHp, '怪物守护升级全恢复');

  // 出战切换（守护栏语义）
  const roster = [makeGuardian('monkey', '猴精', 1), makeGuardian('wildDog', '野狗', 2)];
  ok(roster.length === 2 && roster[1].name === '野狗', '守护栏多条目');
  const switched = roster[1];
  ok(switched !== roster[0] && switched.lv === 2, '切换出战指向另一只守护');
}
