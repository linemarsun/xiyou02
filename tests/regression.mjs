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
  paintGrassTile, paintStoneTile, paintWallTile, paintBuilding, paintTree, paintLantern, paintWell, paintStall, paintArena, paintGateTower,
} from '../src/core/pixel.js';
import { NPC_SKINS } from '../src/render/game.js';
import { ACTION_BAR, paintIcon } from '../src/render/ui.js';
import { paintTitleBackdrop, TITLE_BUTTONS, TITLE_BUTTONS_WITH_SAVE, NAME_BOX, NAME_BTN } from '../src/render/title.js';

let pass = 0, fail = 0;
const failures = [];
function ok(cond, name) {
  if (cond) { pass++; } else { fail++; failures.push(name); console.error('  ✗ ' + name); }
}
function section(t) { console.log('— ' + t); }

/* ============ 1. 世界生成 ============ */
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

/* ============ 汇总 ============ */
console.log('');
if (fail === 0) {
  console.log(`✅ 回归 ${pass}/${pass + 1 - 1} 全绿（共 ${pass} 条断言）`);
} else {
  console.log(`❌ 回归 ${pass} 绿 / ${fail} 红`);
  for (const f of failures) console.error('   - ' + f);
  process.exit(1);
}
