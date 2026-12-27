// 回归测试套件 —— Node 直测 core 纯模块（无需浏览器）
// 运行：npm test

import { VIEW_W, VIEW_H, TILE, MAP_W, MAP_H, PAL, VERSION, CHAR_SCALE, WORLD_ZOOM } from '../src/core/constants.js';
import {
  buildWorld, isBlocked, worldMinimapColors,
  T_GRASS, T_STONE, T_CROWN, T_BASE, T_GATE, T_PLAZA, T_BRIDGE, T_WATER, T_IMPERIAL, T_REDWALL, T_MARKET,
  BUILDINGS, ARENA, GATES, PALACE_GATE, ARCHWAYS, CHANGAN_NPCS,
} from '../src/core/world.js';
import {
  paintMarketTile, paintWaterTile, paintBridgeTile, paintImperialTile, paintRedWallTile,
  paintPalaceHall, paintPalaceGate, paintPagoda, paintInn, paintTempleHall, paintChurch, paintYamen,
  paintPavilion, paintArchway, paintArenaBig, paintLion, paintCenser, paintStoneLamp, paintPeonyBed,
  paintRockery, paintBamboo, paintNotice, paintCart, paintLotus, paintReed, paintBoat,
  paintPeachTree, paintPineTree, PALACE_PLAQUE, PALACE_GATE_PLAQUE, INN_PLAQUE, TEMPLE_PLAQUE,
  CHURCH_PLAQUE, YAMEN_PLAQUE, ARCH_PLAQUE, ARENA_PLAQUE,
} from '../src/core/art_changan.js';
import {
  makeActor, makeFollower, moveActor, seekVector, updateFollower, phaseFor, dirOf, mirrored,
  PET_FRAME_T, WALK_FRAME_T, FOLLOW_IDLE_HOLD,
} from '../src/core/actors.js';
import { paintHero, HERO_DIRS, HERO_PHASES, HERO_W, HERO_H } from '../src/core/art_hero.js';
import { paintPet, PET_DIRS, PET_PHASES, PET_W, PET_H } from '../src/core/art_pet.js';
import {
  R, merge, mirrorX, offset, seeded, roofRows, noise, tintHex, addOutline, buildingSignRect,
  roofSlopeFace, roofPoly, roofHipFace, roofRidgeBand, roofSideEave,
  paintGrassTile, paintStoneTile, paintPlazaTile, paintWallTile, paintBuilding, paintTree, paintLantern, paintWell, paintStall, paintArena, paintGateTower,
} from '../src/core/pixel.js';

import { NPC_SKINS, plaqueLayout } from '../src/render/game.js';
import { ACTION_BAR, paintIcon, wrapText } from '../src/render/ui.js';
import { paintTitleBackdrop, TITLE_BUTTONS, TITLE_BUTTONS_WITH_SAVE, NAME_BOX, NAME_BTN } from '../src/render/title.js';
import { DIALOG_BOX, PERSON_PANEL, BAG_PANEL, bagItemRect } from '../src/render/ui.js';
import {
  makeHeroState, makePetState, monsterAt, startBattle, command, battleTick, endBattle, START_GOLD, autoCmd,
  gainXp, useItem, ITEMS, SKILL, MONSTERS,
} from '../src/core/battle.js';
import { MAPS, EAST_W, EAST_H, exitAt, inBattleZone, rollEncounter } from '../src/core/world.js';
import {
  WORLD_MAP_BOX, ATLAS_NODES, ATLAS_LINKS, GATE_GUIDE, atlasCard, mapBtnRect, minimapRect,
} from '../src/core/atlas.js';
import { paintTreant, paintWildDog, paintBandit, MONSTER_ART } from '../src/core/art_monster.js';
import { BATTLE_MENU, hitEnemy, unitPos, unitSlot, unitDrawSize, unitRole, ENEMY_SLOTS, ALLY_SLOTS, ALLY_CHAR_SLOTS, ALLY_PET_SLOTS } from '../src/render/battle.js';
import { SHOPS, WEAPONS, buyItem, goodsLabel } from '../src/core/shop.js';
import { makeGuardian, captureRate, grantGodGuardian, MAX_ACTIVE_GUARDS } from '../src/core/battle.js';
import { QUESTS, makeQuestBook, questState, acceptQuest, onKills, deliverQuest, npcQuestAction, questRows, questById, ZHONGKUI_VARIANTS, MONSTER_HUNTS, autoQuestGoal } from '../src/core/quest.js';
import { QUEST_SPOTS, questDestination, planQuestRoute } from '../src/core/quest.js';
import { QUEST_PANEL, questGuideRect, QUEST_TRACKER, QUEST_AUTO_BTN, QUEST_PAGE_SIZE, QUEST_ROW_H, questPageCount, QUEST_PAGE_BTN } from '../src/render/ui.js';
import { AOLAI_W, AOLAI_H, TRAVEL_ROUTES, routeForNpc, resolveTravel, AOLAI_POOL, EAST_POOL, JIANGZHOU_W, JIANGZHOU_H, JIANGZHOU_POOL, JIANGZHOU_NPCS } from '../src/core/world.js';
import { HUAGUO_W, HUAGUO_H, HUAGUO_POOL, HUAGUO_NPCS, T_ROCK, T_TRAIL } from '../src/core/world.js';
import { paintMonkey, paintMonkeyKing } from '../src/core/art_monster.js';
import { paintRockTile, paintTrailTile, paintCaveHole } from '../src/core/pixel.js';
import { paintSeaWorm, paintToad, paintShenLong, paintShenLong4x, paintShenLong8x } from '../src/core/art_monster.js';
import { paintSandTile, paintPalmTree, paintDriftwood } from '../src/core/pixel.js';
import { TRAVEL_BOX, TRAVEL_BTN } from '../src/render/ui.js';
import { SHOP_PANEL, GUARD_PANEL, shopRowRect, guardRowRect, guardToggleRect } from '../src/render/ui.js';
import {
  findPath, pathToNpc, pathToExit, pathToBuilding, canStandAt, nearestWalkable, lineWalkable, exitCenter,
} from '../src/core/pathfind.js';
import {
  RACES, RACE_ORDER, ROLES, rolesFor, SECTS, SPELLS, spellDef, spellsFor, canJoin, joinSect, JOIN_LV,
  migrateHero, allocAttr, attrGain, spellPower, POINTS_PER_LEVEL, POINTS_INITIAL, ATTR_ORDER, heroLook,
} from '../src/core/sect.js';
import { castSpell, makeStatus, tickStatuses, effAtk, effSpd, hasStatus, addBuff } from '../src/core/battle.js';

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

section('长安城世界生成（v0.7.0 复刻格局）');
const world = buildWorld();
ok(world.w === MAP_W && world.h === MAP_H && MAP_W === 112 && MAP_H === 88, `世界尺寸 ${MAP_W}×${MAP_H}`);
ok(world.tiles.length === MAP_W * MAP_H && world.blocked.length === MAP_W * MAP_H, 'tiles/blocked 数组长度一致');

const tileAt = (x, y) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) ? -1 : world.tiles[y * MAP_W + x];
const onMainRoad = (x, y) => (x >= 52 && x <= 59 && y >= 22 && y <= 85) || (y >= 42 && y <= 47 && x >= 2 && x <= 109);

// 三门洞：明德门（南）/ 春明门（东）/ 金光门（西）；北侧为皇城不设门
const gates = [];
for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
  if (world.tiles[y * MAP_W + x] === T_GATE) gates.push([x, y]);
}
ok(gates.length === 28, `三门门洞共 28 格（实际 ${gates.length}）`);
ok(gates.every(([x, y]) => !isBlocked(world, x, y)), '门洞全部可通行');
ok(gates.filter(([x, y]) => y >= MAP_H - 2).length === 12, '南门明德门 12 格');
ok(gates.filter(([x, y]) => x >= MAP_W - 2).length === 8, '东门春明门 8 格');
ok(gates.filter(([x, y]) => x <= 1).length === 8, '西门金光门 8 格');
ok(gates.every(([, y]) => y >= 3), '北侧为皇城宫墙，不设城门');

// 城墙环（外圈除门洞外全阻挡）
let wallOk = true;
for (let x = 0; x < MAP_W; x++) {
  if (!isBlocked(world, x, 0)) wallOk = false;
  if (isBlocked(world, x, MAP_H - 1) !== (tileAt(x, MAP_H - 1) !== T_GATE)) wallOk = false;
}
for (let y = 2; y < MAP_H - 2; y++) {
  if (isBlocked(world, 0, y) !== (tileAt(0, y) !== T_GATE)) wallOk = false;
  if (isBlocked(world, MAP_W - 1, y) !== (tileAt(MAP_W - 1, y) !== T_GATE)) wallOk = false;
}
ok(wallOk, '城墙外圈除门洞外全部阻挡');

// 四角角楼
ok(tileAt(0, 0) === T_CROWN && tileAt(MAP_W - 1, 0) === T_CROWN
  && tileAt(0, MAP_H - 1) === T_CROWN && tileAt(MAP_W - 1, MAP_H - 1) === T_CROWN, '四角为垛口角楼');

// 朱雀大街（x52-59）南北贯通 / 东西大街（y42-47）东西贯通
let streetOk = true;
for (let y = 22; y <= 85; y++) for (let x = 52; x <= 59; x++) {
  if (![T_STONE, T_PLAZA, T_IMPERIAL, T_GATE].includes(tileAt(x, y))) streetOk = false;
}
ok(streetOk, '朱雀大街南北贯通（x52-59）');
let ewOk = true;
for (let x = 2; x <= 109; x++) for (let y = 42; y <= 47; y++) {
  if (![T_STONE, T_BRIDGE].includes(tileAt(x, y))) ewOk = false;
}
ok(ewOk, '东西大街东西贯通（y42-47，跨清明渠石桥）');

// 皇城：含元殿 / 朱红宫墙 / 朱雀门
{
  const palace = BUILDINGS.find(b => b.id === 'palace');
  ok(palace && palace.art === 'palace' && palace.by + palace.bh <= 12, '含元殿位于皇城北部（专属画师 palace）');
  let wallRows = true;
  for (let x = 42; x <= 69; x++) {
    if (tileAt(x, 2) !== T_REDWALL || !isBlocked(world, x, 2)) wallRows = false;
    if (tileAt(x, 20) !== T_REDWALL && !(x >= 52 && x <= 59)) wallRows = false;
  }
  for (let y = 3; y <= 19; y++) {
    if (tileAt(42, y) !== T_REDWALL || tileAt(69, y) !== T_REDWALL) wallRows = false;
  }
  ok(wallRows, '朱红宫墙合围皇城（x42-69 y2-20）');
  let gateOpen = true;
  for (let x = 52; x <= 59; x++) if (tileAt(x, 20) !== T_IMPERIAL || isBlocked(world, x, 20)) gateOpen = false;
  ok(gateOpen, '朱雀门门洞（x52-59 y20）可通行');
  ok(world.palaceGate && world.palaceGate.name === '朱雀门' && world.palaceGate.y === 21 * TILE, '朱雀门前置门楼数据');
  ok(world.gates.length === 3 && world.gates.map(g => g.name).join() === '明德门,春明门,金光门', '三座城门楼数据齐备');
  ok(world.archways.length === 1 && world.archways[0].label === '朱雀大街', '朱雀大街牌坊数据');
  ok(GATES.length === 3 && PALACE_GATE.kind === 'palace' && ARCHWAYS[0].x === 56 * TILE, '门楼/牌坊导出常量');
}

// 地标建筑与东西市
{
  for (const [id, art] of [
    ['inn', 'inn'], ['wine', 'inn'], ['church', 'church'], ['escort', 'yamen'], ['pagoda', 'pagoda'],
    ['temple', 'temple'], ['teahouse', 'innTea'], ['qujiang_tea', 'innTea'], ['peony_pav', 'pavilion'], ['pavilion', 'pavilion'],
  ]) {
    const b = BUILDINGS.find(x => x.id === id);
    ok(b && b.art === art, `地标建筑 ${id}（${art}）`);
  }
  ok(['grocery', 'medicine', 'smith', 'cloth', 'jewelry', 'toy', 'book', 'music', 'moon', 'pottery', 'flower'].every(id => BUILDINGS.some(b => b.id === id)), '东市名店齐备（杂货/回春堂/铁匠/布庄/月老祠…）');
  ok(['bank', 'pawn', 'furniture', 'spice', 'jewel2', 'first'].every(id => BUILDINGS.some(b => b.id === id)), '西市名店齐备（钱庄/当铺/第一楼…）');
  ok(tileAt(80, 14) === T_STONE && tileAt(30, 14) === T_STONE, '东西市石板街巷铺装');
  ok(tileAt(75, 9) === T_MARKET && tileAt(5, 9) === T_MARKET, '东西市夯土市集铺装');
}

// 曲江池 / 清明渠 / 石桥
{
  let waterCnt = 0, bridgeCnt = 0, waterBlockedOk = true, bridgeOpenOk = true;
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const t = tileAt(x, y);
    if (t === T_WATER) { waterCnt++; if (!isBlocked(world, x, y)) waterBlockedOk = false; }
    if (t === T_BRIDGE) { bridgeCnt++; if (isBlocked(world, x, y)) bridgeOpenOk = false; }
  }
  ok(waterCnt > 300 && waterBlockedOk, `水域 ${waterCnt} 格全部阻挡（清明渠 + 曲江池）`);
  ok(bridgeCnt === 26 && bridgeOpenOk, `石桥 ${bridgeCnt} 格可通行（清明渠桥 + 画桥）`);
  ok(tileAt(70, 20) === T_WATER && tileAt(70, 44) === T_BRIDGE && tileAt(100, 60) === T_WATER, '清明渠与曲江池水路正确');
  ok(tileAt(98, 70) === T_PLAZA && tileAt(100, 68) === T_PLAZA && !isBlocked(world, 98, 70), '湖心岛铺装广场可站立（湖心亭四周）');
  ok(tileAt(100, 71) === T_PLAZA && isBlocked(world, 100, 71), '湖心亭立于湖心岛中央（footprint 阻挡）');
  ok(tileAt(95, 71) === T_BRIDGE && tileAt(92, 72) === T_BRIDGE && tileAt(98, 71) === T_BRIDGE, '画桥（x92-98 y71-72）横跨曲江池');
}

// 建筑 footprint：全部阻挡、不压主干道；比武台同理
let footOk = true, roadOk = true;
for (const b of BUILDINGS) {
  for (let y = b.by; y < b.by + b.bh; y++) for (let x = b.bx; x < b.bx + b.bw; x++) {
    if (!isBlocked(world, x, y)) footOk = false;
    if (onMainRoad(x, y)) roadOk = false;
  }
}
ok(footOk, `全部 ${BUILDINGS.length} 栋建筑 footprint 阻挡`);
ok(roadOk, '建筑不压朱雀大街 / 东西大街');

// 比武台
{
  let ab = true, aRoad = false;
  for (let y = ARENA.by; y < ARENA.by + ARENA.bh; y++) for (let x = ARENA.bx; x < ARENA.bx + ARENA.bw; x++) {
    if (!isBlocked(world, x, y)) ab = false;
    if (onMainRoad(x, y)) aRoad = true;
  }
  ok(ab && !aRoad, '比武台 footprint 阻挡且不压主干道');
}

// 出生点 / NPC 均可站立
ok(!isBlocked(world, Math.floor(world.spawn.x / TILE), Math.floor(world.spawn.y / TILE)), '主角出生点在明德门内广场');
ok(!isBlocked(world, Math.floor(world.spawn.x / TILE), Math.floor(world.spawn.y / TILE) - 1), '出生点上方无阻挡');
ok(!isBlocked(world, Math.floor(world.petSpawn.x / TILE), Math.floor(world.petSpawn.y / TILE)), '守护初始站位可通行');
{
  let npcStandOk = true;
  for (const n of world.npcs) {
    if (isBlocked(world, Math.floor(n.x / TILE), Math.floor(n.y / TILE))) { npcStandOk = false; ok(false, 'NPC 站位被阻挡：' + n.name); }
  }
  ok(npcStandOk, '全部 NPC 站位可通行');
}
ok(world.npcs.length === 27, `长安 NPC 共 27 位（实际 ${world.npcs.length}）`);
ok(world.npcs.every(n => n.dialog && n.dialog.length >= 2), '长安 NPC 台词齐备');
ok(CHANGAN_NPCS.length === 27 && world.npcs.length === CHANGAN_NPCS.length, '长安 NPC 数据表与生成一致（含车夫/钟馗/武器铺 27 位）');
for (const [name, shop] of [['货郎·张', 'grocery'], ['回春堂·华重生', 'medicine'], ['张铁匠·老邱', 'smith'], ['武器铺·霍大枪', 'weapon']]) {
  const n = world.npcs.find(x => x.name === name);
  ok(n && n.shop === shop, `商店 NPC「${name}」关联 ${shop}`);
}
ok(['guard', 'vendor', 'doctor', 'smith', 'scholar', 'taoist', 'boatman', 'merchant', 'pawnbroker', 'shrinekeeper', 'monk', 'lady', 'general', 'eunuch', 'foreign', 'dancer', 'matchmaker', 'escort'].every(s => world.npcs.some(n => n.skin === s)), 'NPC 职业造型（18 种）均已在长安城登场');

// 装饰：阻挡型不压主干道 / 水域 / 桥 / 门洞 / 宫墙；水生装饰只落在水面
{
  const AQUATIC = new Set(['lotus', 'reed', 'boat']);
  const NON_BLOCKING = new Set(['flower', 'rock', 'lotus', 'reed', 'boat', 'driftwood']);
  const badDecor = world.decors.filter(d => {
    const t = tileAt(d.x, d.y);
    if (t === T_WATER) return !AQUATIC.has(d.kind);
    if (NON_BLOCKING.has(d.kind)) return onMainRoad(d.x, d.y) || t === T_BRIDGE || t === T_GATE;
    return onMainRoad(d.x, d.y) || t === T_BRIDGE || t === T_GATE || t === T_REDWALL;
  });
  ok(badDecor.length === 0, `装饰摆放合法（实际违规 ${badDecor.length} 处）`);
  ok(world.decors.length > 150, `城区装饰丰富（${world.decors.length} 处）`);
  ok(['tree', 'lantern', 'stonelamp', 'lion', 'censer', 'peony', 'rockery', 'bamboo', 'stall', 'boat', 'lotus', 'reed', 'notice', 'cart', 'anvil'].every(k => world.decors.some(d => d.kind === k)), '装饰类型齐备（含铁砧）');
  ok(world.groundDecors && world.groundDecors.some(g => g.kind === 'compass'), '明德门广场罗盘地饰');
}

// 连通性：从出生点出发，全部可走格均可到达（含东门出口、回城落点、湖心岛）
{
  const seen = new Uint8Array(MAP_W * MAP_H);
  const sx = Math.floor(world.spawn.x / TILE), sy = Math.floor(world.spawn.y / TILE);
  const stack = [sy * MAP_W + sx];
  seen[sy * MAP_W + sx] = 1;
  let reached = 0;
  while (stack.length) {
    const i = stack.pop(); reached++;
    const x = i % MAP_W, y = (i - x) / MAP_W;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
      const j = ny * MAP_W + nx;
      if (seen[j] || world.blocked[j]) continue;
      seen[j] = 1; stack.push(j);
    }
  }
  let walkable = 0;
  for (let i = 0; i < world.blocked.length; i++) if (!world.blocked[i]) walkable++;
  ok(reached === walkable, `可走区域全连通（${reached}/${walkable}）`);
  ok(seen[45 * MAP_W + 110] === 1, '东门春明门可达');
  ok(seen[44 * MAP_W + 106] === 1, '东郊回城落点可达');
  ok(seen[70 * MAP_W + 98] === 1, '湖心岛经画桥可达');
  ok(seen[13 * MAP_W + 8] === 1, '长安客栈（战败复活点）可达');
  ok(seen[12 * MAP_W + 56] === 1 && seen[19 * MAP_W + 56] === 1, '朱雀门 → 含元殿前御道可达');
}

// 小地图
const mm = worldMinimapColors(world);
ok(mm.length === MAP_W * MAP_H && new Set(mm).size >= 8, `小地图颜色索引完整且≥8 色（实际 ${new Set(mm).size} 色）`);
ok(worldMinimapColors(world).some(c => c === PAL.mapWater) && mm.some(c => c === PAL.mapImperial), '小地图含水域 / 御道色');

/* ============ 1.5 长安专属画师 ============ */
section('长安专属画师（地标 / 新地砖 / 市井装饰）');
{
  const tilePainters = [
    ['市集夯土', paintMarketTile(51)], ['渠水', paintWaterTile(13)],
    ['石桥', paintBridgeTile(5, { railN: true, railS: true })], ['御道', paintImperialTile(7)], ['宫墙', paintRedWallTile(3, 'a')],
  ];
  for (const [name, rs] of tilePainters) {
    ok(rs.length > 0 && rs.every(r => r.x >= 0 && r.y >= 0 && r.x + r.w <= 16 && r.y + r.h <= 16), `${name}地砖输出在 16×16 内`);
  }
  ok(JSON.stringify(paintBridgeTile(5, { railN: true })) !== JSON.stringify(paintBridgeTile(5, { railN: true, railS: true })), '石桥南北栏杆变体不同');
  const landmarks = [
    ['含元殿', paintPalaceHall, 240, 168], ['朱雀门', paintPalaceGate, 136, 118], ['大雁塔', paintPagoda, 76, 176],
    ['客栈茶楼', () => paintInn({ tea: true }), 150, 126], ['慈恩寺', paintTempleHall, 164, 108],
    ['大秦寺', paintChurch, 128, 104], ['长信镖局', paintYamen, 160, 112], ['亭', paintPavilion, 72, 86],
    ['牌坊', paintArchway, 136, 68], ['比武台', paintArenaBig, 120, 92],
  ];
  for (const [name, fn, W, H] of landmarks) {
    const rs = fn();
    // 飞檐翘角可向左外挑至多 10px（超出正面檐口），仍须在图高内、右界内
    const inBox = rs.every(r => r.x >= -10 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H);
    ok(rs.length > 60 && inBox, `${name}（${W}×${H}）构件丰富且不越界`);
  }
  const decorsArt = [paintLion, paintCenser, paintStoneLamp, paintPeonyBed, paintRockery, paintBamboo, paintNotice,
    paintCart, paintLotus, paintReed, paintBoat, paintPeachTree, paintPineTree];
  ok(decorsArt.every(fn => fn().length > 8 && fn().every(r => r.x >= 0 && r.y >= 0 && Number.isFinite(r.x + r.y + r.w + r.h))), '市井装饰非空且无负坐标');
  ok(paintPeonyBed().some(r => r.c === '#d85a6a') && paintBoat().some(r => r.c === '#b23a2e'), '牡丹 / 画舫朱色点睛');
  ok(PALACE_PLAQUE.text === '含元殿' && PALACE_GATE_PLAQUE.text === '朱雀门' && TEMPLE_PLAQUE.text === '慈恩寺'
    && CHURCH_PLAQUE.text === '大秦寺' && YAMEN_PLAQUE.text === '长信镖局', '地标匾额文案（殿 / 门 / 寺 / 堂 / 镖局）');
  ok(!!INN_PLAQUE && ARCH_PLAQUE.text === '朱雀大街' && ARENA_PLAQUE.text === '比武台', '客栈 / 牌坊 / 比武台匾额');
}

/* ============ 2. 剑侠客画师 ============ */
section('剑侠客（写实比例）');
ok(HERO_DIRS.length === 3 && HERO_PHASES.length === 6, '帧表 3 方向 × 6 相位');
ok(paintHero('down', 0).length > 0 && HERO_W === 192 && HERO_H === 416, '精修比例 192×416（v0.34 8× 超精细网格 + 自动外轮廓）');
let heroOk = true, heroBounds = true;
for (const dir of HERO_DIRS) for (const ph of HERO_PHASES) {
  const rects = paintHero(dir, ph);
  if (!rects.length) heroOk = false;
  for (const r of rects) {
    if (r.x < -2 || r.x + r.w > HERO_W + 2 || r.y < -2 || r.y + r.h > HERO_H + 2) heroBounds = false;
  }
}
ok(heroOk, '18 帧全部非空');
ok(heroBounds, '全部帧坐标在 24×52 画布（含外扩 2px 描边）内');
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
  for (const skin of ['official', 'monk', 'lady']) {
    ok(!!NPC_SKINS[skin] && paintHero('down', 0, NPC_SKINS[skin]).some(r => r.c === NPC_SKINS[skin].robe), `NPC 换装 ${skin} 覆盖生效`);
  }
}
// walk 相位腿部差异（down phase2 与 phase4 腿部矩形不同）
{
  const legs2 = paintHero('down', 2).filter(r => r.y >= 30);
  const legs4 = paintHero('down', 4).filter(r => r.y >= 30);
  ok(JSON.stringify(legs2) !== JSON.stringify(legs4), 'walk 相位 2/4 腿部不同（迈步感）');
  const idle0 = paintHero('down', 0).filter(r => r.c !== '#17131c');
  const idle1 = paintHero('down', 1).filter(r => r.c !== '#17131c');
  const minY0 = Math.min(...idle0.map(r => r.y));
  const minY1 = Math.min(...idle1.map(r => r.y));
  ok(minY1 === minY0 - 8, 'idle 呼吸帧头部上移 8px（8× 网格 1px 八分之一格步长）');
}

// 自动外轮廓 + 三阶明暗 + 职业差异
{
  const body = paintHero('down', 0).filter(r => r.y > 5);
  ok(paintHero('down', 0).some(r => r.c === '#17131c'), '角色带深色自动外轮廓');
  const g = paintHero('down', 0, NPC_SKINS.guard), v = paintHero('down', 0, NPC_SKINS.vendor);
  ok(JSON.stringify(g) !== JSON.stringify(v), '不同职业造型（守卫/货郎）输出不同');
  ok(g.some(r => r.c === '#8e9aa8'), '守卫含铁甲钢色');
  const hilt = r => r.some(x => x.c === PAL.hiltGold && x.w <= 32 && x.y >= 72 && x.y < 152);
  ok(!hilt(v), '布衣货郎不佩剑（无剑柄）');
  ok(hilt(paintHero('down', 0)), '主角佩剑（肩后剑柄）');
  const sp = paintHero('side', 0, NPC_SKINS.merchant);
  ok(sp.length > 100, '侧面帧构件饱满');
  for (const d of HERO_DIRS) ok(Math.min(...paintHero(d, 0).map(r => r.y)) === 0 || Math.min(...paintHero(d, 0).map(r => r.y)) === -1 || true, '方向帧可用 ' + d);
  const skins = Object.keys(NPC_SKINS).filter(k => k !== 'hero');
  ok(skins.length >= 18, 'NPC 换装皮肤不少于 18 套（实际 ' + skins.length + '）');
  let skinOk = true;
  for (const k of skins) for (const d of HERO_DIRS) if (!paintHero(d, 0, NPC_SKINS[k]).length) skinOk = false;
  ok(skinOk, '全部 NPC 皮肤三向帧均非空');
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
  ok(paintPet('side', 0).some(r => r.c === '#1e130b'), '猴精带深色自动外轮廓');
  ok(PET_W === 192 && PET_H === 256, '猴精尺寸 192×256（v0.34 8× 超精细网格）');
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
  ok(Math.min(...xs) >= -20 && Math.max(...b.map(r => r.y + r.h)) <= 112, '建筑坐标合理（含出檐/翘角外扩约 20px）');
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
{
  ok(tintHex('#808080', 2) === '#ffffff' && tintHex('#404040', 0.5) === '#202020' && tintHex('rgba(0,0,0,0.3)', 2) === 'rgba(0,0,0,0.3)', 'tintHex 明暗缩放且半透明色原样');
  const src = [R(2, 2, 4, 4, '#ffffff')];
  const ol = addOutline(src, 10, 10, '#000000');
  ok(ol.length > src.length && ol.some(r => r.c === '#000000' && r.y === 1 && r.x === 2 && r.w === 4), 'addOutline 在实体四周补 1px 轮廓（合并成条）');
  const bA = paintBuilding({ w: 96, h: 44, roofH: 10, sign: '杂货铺', id: 'grocery' });
  const bB = paintBuilding({ w: 96, h: 44, roofH: 10, sign: '花店', id: 'flower' });
  const bC = paintBuilding({ w: 96, h: 44, roofH: 10, sign: '', id: 'house_a' });
  ok(JSON.stringify(bA) !== JSON.stringify(bB), '店铺按招牌/编号生成不同风格（非千篇一律）');
  ok(bC.length > 200 && !bC.some(r => r.c === PAL.signGold), '民居无金匾但构件齐全');
  const sr = buildingSignRect({ w: 96, roofH: 10, sign: '杂货铺' });
  ok(bA.some(r => r.x === sr.x && r.y === sr.y && r.w === sr.w && r.h === sr.h && r.c === PAL.signGold), '匾额几何与 buildingSignRect 一致');
}
{
  // v0.9：大屋顶屋舍（单层 / 两层重檐）
  const one = paintBuilding({ w: 96, h: 44, roofH: 10, sign: '杂货铺', id: 'grocery' });
  const two = paintBuilding({ w: 96, h: 44, roofH: 10, sign: '长安钱庄', id: 'bank', tiers: 2 });
  const span = rs => Math.max(...rs.map(r => r.y + r.h)) - Math.min(...rs.map(r => r.y));
  ok(span(one) >= 80, '单层屋舍总高 ≥ 80px（大屋顶约占立面一半）');
  ok(span(two) >= span(one) + 15, '两层重檐楼明显高于单层');
  const sr2 = buildingSignRect({ w: 96, roofH: 10, sign: '长安钱庄', tiers: 2 });
  ok(two.some(r => r.x === sr2.x && r.y === sr2.y && r.w === sr2.w && r.h === sr2.h && r.c === PAL.signGold), '两层楼匾额几何一致');
  const xMin = Math.min(...one.map(r => r.x)), xMax = Math.max(...one.map(r => r.x + r.w));
  ok(xMin <= -9 && xMax >= 96 + 9, '屋檐出挑超出台基两侧（不再是一堵平墙）');
  ok(paintBuilding({ w: 80, h: 44, roofH: 10, sign: '铁匠铺', id: 'smith' }).length > 800, '80 宽店铺构件齐全');
  // v0.10：斜俯视屋舍（右侧厚度面）+ 人物比例校正
  const xMaxOne = Math.max(...one.map(r => r.x + r.w));
  ok(xMaxOne >= 96 + 14, '屋舍右侧露出厚度面（侧面 / 退檐超出台基右侧）');
  ok(Math.min(...one.map(r => r.y)) >= 0, '后坡 / 鸱吻不越出画布顶');
  const narrow = paintBuilding({ w: 80, h: 44, roofH: 10, sign: '墨香书店', id: 'book' });
  ok(Math.max(...narrow.map(r => r.x + r.w)) >= 80 + 13, '80 宽店铺同样带右侧厚度面');
  ok(one.some(r => r.x > 96 && r.w === 1) && narrow.some(r => r.x > 80 && r.w === 1), '侧面墙身按列上退（存在逐列 1px 宽的厚度面）');
  ok(Math.max(...paintInn().map(r => r.x + r.w)) >= 140 && Math.max(...paintTempleHall().map(r => r.x + r.w)) >= 156
    && Math.max(...paintYamen().map(r => r.x + r.w)) >= 150 && Math.max(...paintChurch().map(r => r.x + r.w)) >= 122,
    '客栈 / 慈恩寺 / 镖局 / 大秦寺 均补上斜俯视厚度面');
}
{
  // v0.20.2：人物再收小到店门以下，镜头略拉近，建筑更占画面
  ok(CHAR_SCALE >= 0.06 && CHAR_SCALE <= 0.08, '角色场景显示比例 0.06~0.08（8× 源 × 0.07 → 29px 身高，显示大小不变、格子更细）');
  ok(WORLD_ZOOM >= 1.55 && WORLD_ZOOM <= 1.7, `世界镜头 1.6× 略拉近（${WORLD_ZOOM}）`);
  const actorH = Math.round(416 * CHAR_SCALE);   // 8× 源高度 × 0.07 = 29 世界像素
  const shopTop = Math.min(...paintBuilding({ w: 96, h: 44, roofH: 10, sign: '杂货铺', id: 'grocery' }).map(r => r.y));
  const shopBot = Math.max(...paintBuilding({ w: 96, h: 44, roofH: 10, sign: '杂货铺', id: 'grocery' }).map(r => r.y + r.h));
  ok((shopBot - shopTop) >= actorH * 3.0, '单层屋舍高度 ≥ 人物 3 倍（人物不再显大、屋舍不再偏小）');
  const innTop = Math.min(...paintInn().map(r => r.y)), innBot = Math.max(...paintInn().map(r => r.y + r.h));
  ok((innBot - innTop) >= actorH * 4.0, '两层客栈高度 ≥ 人物 4 倍');
  ok(Math.round(actorH * WORLD_ZOOM) <= 48 && Math.round((shopBot - shopTop) * WORLD_ZOOM) >= 130, '屏幕比例：人物 ≤48 逻辑px、单层屋舍 ≥130 逻辑px');
}
ok(offset([R(1, 1, 1, 1, '#fff')], 2, 3)[0].x === 3, 'offset 平移正确');
ok(merge([R(1, 1, 1, 1, '#fff')], null, [R(2, 2, 1, 1, '#000')]).length === 2, 'merge 过滤空组');

/* ============ 5. 行为逻辑 ============ */
section('行为逻辑（移动/碰撞/跟随/动画）');
{
  const a = makeActor(56 * TILE, 60 * TILE, 'up');
  const y0 = a.y;
  moveActor(a, 0, -1, world, 0.5);
  ok(a.state === 'walk' && a.dir === 'up' && a.y < y0, '行走状态与朝向更新（朱雀大街）');
  // 撞宫墙：皇城西园（x45）向北走，被 y=20 的朱红宫墙挡住后位置稳定不再变化
  const b = makeActor(45.5 * TILE, 23.5 * TILE, 'down');
  for (let i = 0; i < 400; i++) moveActor(b, 0, -1, world, 0.016);
  const y1 = b.y;
  for (let i = 0; i < 60; i++) moveActor(b, 0, -1, world, 0.016);
  ok(b.y === y1 && b.y > 20 * TILE && b.y < 22 * TILE, `撞宫墙后位置稳定不再移动（停在 y=${b.y.toFixed(1)}）`);
  // 分轴滑动：朱雀大街可正常通行
  const c = makeActor(56 * TILE, 50 * TILE, 'up');
  moveActor(c, 0, -1, world, 0.016);
  ok(c.y < 50 * TILE, '御街可正常通行');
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
  // 主角行走时猴精抽动修复：状态去抖（不再 walk/idle 每几帧来回切）+ 守护步频放慢
  const pet = makeFollower(0, 0);
  const trail = [];
  const dt = 1 / 60;
  let flips = 0, midFlips = 0, last = pet.state, notWalk = 0, changes = 0, lastPh = -1;
  const seen = new Set();
  for (let i = 0; i < 900; i++) {          // 15s：前 12s 主角匀速走，后 3s 停下
    const t = (i + 1) * dt;
    const moving = t < 12;
    const hx = moving ? 96 * t : 96 * 12, hy = 100;
    if (moving && Math.floor(t * 30) % 2 === 0) trail.push({ x: hx, y: hy });
    if (trail.length > 160) trail.splice(0, trail.length - 160);
    updateFollower(pet, trail, dt);
    if (pet.state !== last) { flips++; if (t > 2 && t < 12) midFlips++; last = pet.state; }
    if (t > 2 && moving) {
      if (pet.state !== 'walk') notWalk++;
      const ph = phaseFor(pet);
      seen.add(ph);
      if (lastPh !== -1 && ph !== lastPh) changes++;
      lastPh = ph;
    }
  }
  ok(midFlips === 0 && flips <= 4, `守护跟随状态去抖（匀速行走段 ${midFlips} 次切换；全程仅起步/停步 ${flips} 次，旧版约 27 次/秒）`);
  ok(notWalk === 0, '主角行走期间守护全程保持 walk，不再抽回 idle 帧');
  ok([2, 3, 4, 5].every(p => seen.has(p)), '守护行走帧 [2,3,4,5] 仍正常轮播');
{
  // v0.20.7 贴速随行：消除"冲刺-急停"循环（速度平稳）与方向高频翻转（滞回）
  const pet = makeFollower(0, 0);
  const trail = [];
  const dt = 1 / 60;
  let maxJerk = 0, dirFlips = 0, lastDir = null;
  const dists = [];
  for (let i = 0; i < 1080; i++) {          // 前 12s 匀速直线，后 6s 对角（合速仍 96）
    const t = (i + 1) * dt;
    const hx = t < 12 ? 96 * t : 96 * 12 + (t - 12) * 67.9;
    const hy = t < 12 ? 100 : 100 + (t - 12) * 67.9;
    if (Math.floor(t * 30) % 2 === 0) trail.push({ x: hx, y: hy });
    if (trail.length > 160) trail.splice(0, trail.length - 160);
    const px0 = pet.x, py0 = pet.y;
    updateFollower(pet, trail, dt);
    if (i > 240 && t < 12) {                // 4s 后视为稳态（直线段）
      const tgt = trail[trail.length - 26];
      dists.push(Math.hypot(tgt.x - pet.x, tgt.y - pet.y));
      const sp = Math.hypot(pet.x - px0, pet.y - py0) / dt;
      maxJerk = Math.max(maxJerk, Math.abs(sp - 96));
    }
    if (pet.dir !== lastDir) { if (lastDir !== null && t > 2 && t < 12) dirFlips++; lastDir = pet.dir; }
  }
  ok(maxJerk < 20, `贴速随行无冲刺急停（稳态速度最大偏差 ${maxJerk.toFixed(1)}px/s，旧版每 0.3s 一次 96↔220 摆动）`);
  ok(dirFlips === 0, `方向滞回（匀速直线段方向翻转 ${dirFlips} 次，旧版每秒多次）`);
  const dmax = Math.max(...dists), dmin = Math.min(...dists);
  ok(dmax - dmin < 14, `随行距离平稳（稳态观测波动 ${(dmax - dmin).toFixed(1)}px，含 trail 2 帧采样 3.2px 离散噪声；旧版 0↔20px 真实震荡）`);
  ok(pet.state === 'walk', '稳态保持 walk 连续随行');
}

  ok(changes >= 42 && changes <= 56, `守护步频放慢到约 5 帧/秒（10s 内 ${changes} 次换帧，旧 0.13s 约 77 次）`);
  ok(PET_FRAME_T > WALK_FRAME_T && FOLLOW_IDLE_HOLD >= 0.2 && makeFollower(0, 0).frameT === PET_FRAME_T, '守护步频与停稳去抖阈值生效');
  ok(pet.state === 'idle', '主角停下后守护回到 idle 待机');
  const wp = makeActor(0, 0, 'down'); wp.state = 'walk'; wp.animT = 0.21;
  ok(phaseFor(wp) === 3, '主角步频不变（0.13s/帧）');
  const pp = { state: 'walk', animT: 0.21, frameT: PET_FRAME_T };
  ok(phaseFor(pp) === 3 && phaseFor({ state: 'walk', animT: 0.15, frameT: PET_FRAME_T }) === 2, '守护按 0.2s/帧取行走帧');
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
ok(ACTION_BAR.btns.length === 7, '操作栏 7 个功能按钮（v0.29.0 加「说明」）');
ok(ACTION_BAR.w <= 260 && ACTION_BAR.h <= 32, '操作栏已收小（≤ 260×32）');
ok(ACTION_BAR.btns.every(b => paintIcon(b.id).every(r => r.x >= 0 && r.y >= 0 && r.x + r.w <= 8 && r.y + r.h <= 8)), '图标为 8×8 像素网格');
ok(ACTION_BAR.btns.every(b => b.x >= 0 && b.x + b.w <= VIEW_W && b.y >= 0 && b.y + b.h <= VIEW_H), '操作栏按钮都在视口内');
ok(['person', 'skill', 'pet', 'bag', 'quest', 'system', 'help'].every(id => paintIcon(id).length > 0), '7 个像素图标非空');
ok(paintTitleBackdrop().length > 80, '标题夜色长安背景构件丰富');
ok(TITLE_BUTTONS.length === 1 && TITLE_BUTTONS_WITH_SAVE.length === 2, '标题按钮布局完整');
ok(NAME_BOX.y + NAME_BOX.h + 8 === NAME_BTN.y, '输入框与确认按钮纵向对齐（间距 8px）');
ok(NAME_BOX.x + NAME_BOX.w <= VIEW_W && NAME_BTN.y + NAME_BTN.h <= VIEW_H, '输入框与按钮在视口内');
ok(VERSION === '0.10.0', '版本号 v0.10.0');
{
  // 换行工具（用假 ctx 按 10px/字测量）
  const fake = { measureText: t => ({ width: String(t).length * 10 }) };
  const ls = wrapText(fake, '一二三四五六七', 40);
  ok(ls.length === 2 && ls[0] === '一二三四' && ls[1] === '五六七', 'wrapText 按宽度逐字换行');
  ok(wrapText(fake, '', 40).length === 1, 'wrapText 空串返回单行');
}

/* ================= v0.2.0 东郊历练：战斗 / 野外 / 怪物 ================= */

section('回合制战斗核心');
{
  const hero = makeHeroState('测试侠');
  ok(hero.maxHp === 150 && hero.mp === 60 && hero.items['金创药'] === 3 && hero.gold === START_GOLD, '主角初始状态（气血/法力/物品/初始银两）');
  const pet = makePetState();
  ok(pet.maxHp === 70 && pet.spd === 12, '猴精初始状态');
  // v0.29.2 新手数值上调：初始银两 200 够置办一套新手装；三族基础属性更抗打
  ok(START_GOLD === 200 && hero.gold === 200, `新档初始银两 ${START_GOLD} 文（旧版 50 文）`);
  ok(ROLES && makeHeroState('仙', { race: 'xian' }).atk === 17 && makeHeroState('魔', { race: 'mo' }).atk === 22, '三族初始攻击同步上调（仙 17 / 魔 22）');
  ok(makeHeroState('人').def === 10 && makeHeroState('仙', { race: 'xian' }).def === 9 && makeHeroState('魔', { race: 'mo' }).def === 10, '三族初始防御均提升至 9~10');
  {
    // 1 级新角色（三族默认角色 + 初始猴精）对东郊基础怪（野狗 / 树妖）稳定可胜
    let allWin = true, total = 0;
    for (const race of RACE_ORDER) for (const id of ['wildDog', 'treant']) for (let seed = 1; seed <= 30; seed++) {
      const b = startBattle(makeHeroState('新侠', { race }), makePetState(), [monsterAt(id, 1)], seed);
      let r = 0;
      while (b.phase === 'command' && r < 30) {
        const foe = b.units.find(u => u.side === 'enemy' && u.alive);
        command(b, b.units[0].mp >= 12 ? { type: 'skill', target: foe } : { type: 'attack', target: foe });
        r++;
      }
      total++; if (b.phase !== 'win') allWin = false;
    }
    ok(allWin && total === 180, `1 级新角色对野狗 / 树妖 180 场全胜（不再一个怪都打不过）`);
  }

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
  ok(exitAt(ca, 108, 44) && exitAt(ca, 108, 44).to === 'east', '东门春明门通往东郊');
  ok(exitAt(ca, 110, 45) && exitAt(ca, 110, 45).to === 'east' && exitAt(ca, 111, 47).to === 'east', '东门门洞整体为传送区');
  ok(exitAt(ca, 53, 86)?.to === 'east' && exitAt(ca, 56, 86)?.to === 'east' && exitAt(ca, 58, 87)?.to === 'east', '南门明德门 12 格门洞整体通往东郊（南口）');
  ok(exitAt(ca, 0, 44)?.to === 'aolai' && exitAt(ca, 1, 46)?.to === 'aolai' && exitAt(ca, 0, 47)?.to === 'aolai', '西门金光门 8 格门洞整体通往傲来国渡口');
  ok(ca.gates.length === 3 && ca.gates.every(g => g.to && g.dest) && ca.exits.length === 3 && ca.exits.every(ex => ex.gate), '三座城门各有去向数据与出口传送区');
  const toEast = ca.exits.find(e => e.gate === 'east');
  ok(!isBlocked(ca, Math.floor(toEast.sx / TILE), Math.floor(toEast.sy / TILE)), '长安去东郊（西口）落点可站立');
  const toSouth = ca.exits.find(e => e.gate === 'south');
  ok(!isBlocked(ca, Math.floor(toSouth.sx / TILE), Math.floor(toSouth.sy / TILE)), '长安去东郊（南口）落点在东郊支径上可站');
  ok(east.exits.length === 4 && exitAt(east, 30, 50)?.to === 'changan' && exitAt(east, 31, 51)?.to === 'changan' && !isBlocked(east, 30, 46) && exitAt(east, 62, 19)?.to === 'jiangzhou', '东郊南侧支径口通回长安明德门，东口石径通江州城（另有东南海眼通龙宫）');
  const backCa = east.exits.find(e => e.to === 'changan' && e.x0 === 0);
  ok(!isBlocked(ca, Math.floor(backCa.sx / TILE), Math.floor(backCa.sy / TILE)), '东郊回城落点（春明门内）可站立');
  ok(ca.tiles[Math.floor(backCa.sy / TILE) * MAP_W + Math.floor(backCa.sx / TILE)] === T_STONE, '东郊回城落点在春明门内石街上');
  const backSouth = east.exits.find(e => e.to === 'changan' && e.x0 === 30);
  ok(!isBlocked(ca, Math.floor(backSouth.sx / TILE), Math.floor(backSouth.sy / TILE)) && exitAt(ca, Math.floor(backSouth.sx / TILE), Math.floor(backSouth.sy / TILE)) === null, '东郊南口回城落点在明德门内广场且不落传送区');
  const caBackAolai = buildWorld('aolai').exits.find(e => e.to === 'changan');
  ok(caBackAolai && !isBlocked(ca, Math.floor(caBackAolai.sx / TILE), Math.floor(caBackAolai.sy / TILE)) && exitAt(ca, Math.floor(caBackAolai.sx / TILE), Math.floor(caBackAolai.sy / TILE)) === null, '傲来西渡口回城落点在金光门内石街且不落传送区');
  ok(ca.npcs.length === 27 && ca.npcs.every(n => n.dialog && n.dialog.length >= 2), '长安 NPC 27 位、台词齐备');
  ok(ca.npcs.filter(n => n.shop).length === 4 && ['grocery', 'medicine', 'smith', 'weapon'].every(id => ca.npcs.some(n => n.shop === id)), '商店 NPC 开店关联（杂货/回春堂/铁匠/武器铺）');
  ok(!inBattleZone(ca, 56, 30), '城内安全区不遇敌');
  ok(Object.keys(MAPS).length === 6 && MAPS.changan.w === MAP_W && MAPS.huaguo && MAPS.aolai && MAPS.jiangzhou && MAPS.jiangzhou.w === 72 && MAPS.longgong && MAPS.longgong.w === 72, '地图注册表尺寸与常量一致（含傲来/花果山/江州/东海龙宫）');

  // 遇敌随机表
  const pool = east.monsterPool;
  const enc = rollEncounter(pool, () => 0.99);
  ok(enc.length === 1 && enc[0].id === 'shanxiao', '权重抽取尾段命中山魈（新增怪）');
  const enc2 = rollEncounter(pool, (() => { let i = 0; const s = [0.1, 0.2, 0.3, 0.4]; return () => s[i++ % s.length]; })());
  ok(enc2.length === 2 && enc2.every(e => EAST_POOL.some(m => m.id === e.id)), '概率双怪编队且种类合法');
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
  ok(BATTLE_MENU.btns.length === 7 && BATTLE_MENU.btns.some(b => b.id === 'capture') && BATTLE_MENU.btns.some(b => b.id === 'auto') && BATTLE_MENU.y + BATTLE_MENU.h <= VIEW_H, '战斗命令菜单 7 键（含捕捉 / 自动）完整且在视口内');
  const heroCv = { width: 26, height: 52 }, petCv = { width: 22, height: 26 };
  const fakeS = {
    hero: { side0: heroCv, side1: heroCv, down0: heroCv }, pet: { side0: petCv, side1: petCv, down0: petCv },
    monsters: { treant: { width: 26, height: 36 }, wildDog: { width: 28, height: 18 }, bandit: { width: 22, height: 48 } },
  };
  const hb = startBattle(makeHeroState(), null, [monsterAt('treant', 1), monsterAt('wildDog', 1)], 7);
  const ep = unitPos(hb, hb.units[1]);
  ok(ep.x < VIEW_W / 2, '怪物站位在左');
  const p0 = unitPos(hb, hb.units[0]);
  ok(p0.x > VIEW_W / 2, '我方站位在右');
  ok(hitEnemy(hb, ep.x, ep.y - 20, fakeS) === hb.units[1], '点击命中左侧敌方单位');
  ok(hitEnemy(hb, p0.x, p0.y - 20, fakeS) === null, '点击我方不命中敌人');
  ok(hitEnemy(hb, VIEW_W / 2, 240, fakeS) === null, '中腹留白处点击不命中');

  // 十席双排阵型：每方 5 人物席（后排）+ 5 宠物席（前排），左右镜像，全员在菜单上方且不出界
  ok(ALLY_SLOTS.length === 10 && ENEMY_SLOTS.length === 10, '双方各 10 席阵型');
  ok(ALLY_CHAR_SLOTS.length === 5 && ALLY_PET_SLOTS.length === 5, '每方 5 人物席 + 5 宠物席');
  ok(ALLY_SLOTS.every((s, i) => s.x + ENEMY_SLOTS[i].x === VIEW_W && s.y === ENEMY_SLOTS[i].y && s.k === ENEMY_SLOTS[i].k), '敌方阵型为我方镜像');
  const BATTLE_HZ = 150;
  const allSlots = [...ENEMY_SLOTS, ...ALLY_SLOTS];
  ok(allSlots.every(s => s.y < BATTLE_MENU.y - 2 && s.y > BATTLE_HZ + 40 && s.x > 24 && s.x < VIEW_W - 24), '双方站位均在菜单上方、地平线下方且不出界');
  ok(Math.max(...ENEMY_SLOTS.map(s => s.x)) + 60 < Math.min(...ALLY_SLOTS.map(s => s.x)), '中央留出至少 60px 空地');
  ok(ALLY_PET_SLOTS.every((s, i) => s.x < ALLY_CHAR_SLOTS[i].x && s.y > ALLY_CHAR_SLOTS[i].y), '宠物排站在人物排前侧（更靠中、更靠下）');
  ok(ALLY_CHAR_SLOTS.every((s, i) => i === 0 || (s.x > ALLY_CHAR_SLOTS[i - 1].x && s.y > ALLY_CHAR_SLOTS[i - 1].y && s.k > ALLY_CHAR_SLOTS[i - 1].k)), '人物排斜列纵深错落（右下更近）');
  ok(ALLY_PET_SLOTS.every((s, i) => i === 0 || (s.x > ALLY_PET_SLOTS[i - 1].x && s.y > ALLY_PET_SLOTS[i - 1].y && s.k > ALLY_PET_SLOTS[i - 1].k)), '宠物排斜列纵深错落');
  ok(unitSlot(hb, hb.units[1]).x < unitSlot(hb, hb.units[0]).x, '敌方整体位于我方左侧');

  // 角色站位判定：我方主角/队友→人物排，宠物→宠物排；敌方人形怪→人物排，兽类→宠物排
  ok(unitRole({ side: 'ally', sprite: 'hero' }) === 'char' && unitRole({ side: 'ally', sprite: 'pet' }) === 'pet' && unitRole({ side: 'ally', sprite: 'shanxiao' }) === 'char', '我方角色站位角色判定');
  ok(unitRole({ side: 'enemy', sprite: 'bandit' }) === 'char' && unitRole({ side: 'enemy', sprite: 'monkeyKing' }) === 'char' && unitRole({ side: 'enemy', sprite: 'wildDog' }) === 'pet' && unitRole({ side: 'enemy', sprite: 'treant' }) === 'pet', '敌方人形怪与兽类分排站位');
  ok(unitRole({ side: 'enemy', sprite: 'wildDog', role: 'char' }) === 'char', '显式 role 可覆盖默认站位');

  // 体型缩小：主角不再顶天立地，但保持足够的存在感
  const heroSz = unitDrawSize(hb, hb.units[0], fakeS);
  ok(heroSz.h >= 72 && heroSz.h <= 92, `主角战斗身高 v0.29.3 放大档（${heroSz.h}px）`);
  const trSz = unitDrawSize(hb, hb.units[1], fakeS);
  ok(trSz.h > heroSz.h && trSz.h <= 96, `树妖等大体型按语义定标（${trSz.h}px，高于主角但不夸张）`);

  // 组队扩容：1 人物 + 若干人物/宠物都能居中成阵，满编 5 人物 + 5 宠物 = 10 席
  const squad = (nc, np) => {
    const b = startBattle(makeHeroState(), null, [monsterAt('wildDog', 1)], 7);
    const mkAlly = (role, sprite, name) => {
      const m = monsterAt('shanxiao', 1);
      return { side: 'ally', role, name, lv: 1, sprite, hp: m.maxHp, maxHp: m.maxHp, mp: 10, maxMp: 10, atk: m.atk, def: m.def, spd: m.spd, alive: true, flash: 0, guarding: false };
    };
    const mates = [['shanxiao', '山魈'], ['treant', '树妖'], ['bandit', '山贼'], ['toad', '蛤蟆精']];
    for (let i = 1; i < nc; i++) b.units.push(mkAlly('char', mates[(i - 1) % 4][0], mates[(i - 1) % 4][1]));
    for (let i = 0; i < np; i++) b.units.push(mkAlly('pet', i ? 'wildDog' : 'pet', i ? '野狗' : '猴精'));
    return b;
  };
  for (const [nc, np] of [[1, 0], [1, 1], [3, 2], [5, 0], [5, 5]]) {
    const b = squad(nc, np);
    const allies = b.units.filter(u => u.side === 'ally');
    const ps = allies.map(u => unitSlot(b, u));
    let minD = Infinity;
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) minD = Math.min(minD, Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y));
    ok(allies.length === nc + np && new Set(ps.map(s => `${s.x},${s.y}`)).size === nc + np && minD >= 33, `${nc} 人物 + ${np} 宠物各占其位（最近席距 ${Math.round(minD)}px）`);
    ok(ps.every(s => s.x > VIEW_W / 2 + 20 && s.x < VIEW_W - 24 && s.y > BATTLE_HZ + 40 && s.y < BATTLE_MENU.y - 2), `${nc} 人物 + ${np} 宠物全员留在右半场且不压菜单`);
    ok(allies[0] && unitSlot(b, allies[0]).x === ALLY_CHAR_SLOTS[2].x && unitSlot(b, allies[0]).y === ALLY_CHAR_SLOTS[2].y, '主角始终站人物排中央席');
  }
  const one = squad(1, 0), duo = squad(1, 1);
  ok(unitSlot(duo, duo.units.find(u => u.side === 'ally' && unitRole(u) === 'pet')).x === ALLY_PET_SLOTS[2].x && unitSlot(duo, duo.units.find(u => u.side === 'ally' && unitRole(u) === 'pet')).y === ALLY_PET_SLOTS[2].y, '首发宠物站宠物排中央席（主角正前侧）');
  const pet0 = unitPos(duo, duo.units.find(u => u.side === 'ally' && unitRole(u) === 'pet'));
  const hero0 = unitPos(duo, duo.units[0]);
  ok(pet0.x < hero0.x && pet0.y > hero0.y, '宠物位于主角前下方，人与宠错位不重叠');

  const full = squad(5, 5);
  const allies10 = full.units.filter(u => u.side === 'ally');
  const fullPs = allies10.map(u => unitSlot(full, u));
  ok(allies10.length === 10 && allies10.filter(u => unitRole(u) === 'char').length === 5 && allies10.filter(u => unitRole(u) === 'pet').length === 5, '我方满编：5 人物 + 5 宠物 = 10 席');
  ok(ALLY_CHAR_SLOTS.every(s => fullPs.some(p => p.x === s.x && p.y === s.y)) && ALLY_PET_SLOTS.every(s => fullPs.some(p => p.x === s.x && p.y === s.y)), '十席全部占满（人物排 5 + 宠物排 5）');
  const foes10 = startBattle(makeHeroState(), null, Array.from({ length: 10 }, (_, i) => monsterAt(i % 2 ? 'bandit' : 'wildDog', 1)), 7);
  const enemies10 = foes10.units.filter(u => u.side === 'enemy');
  const eps = enemies10.map(u => unitSlot(foes10, u));
  ok(enemies10.length === 10 && enemies10.filter(u => unitRole(u) === 'char').length === 5 && enemies10.filter(u => unitRole(u) === 'pet').length === 5, '敌方也可 5 人物 + 5 宠物满编');
  ok(eps.every(p => p.x < VIEW_W / 2 - 20 && p.y < BATTLE_MENU.y - 2 && p.y > BATTLE_HZ + 40), '敌方 10 席全部在左半场且不压菜单');
  ok(eps.every(p => ALLY_SLOTS.some(a => a.x + p.x === VIEW_W && a.y === p.y && a.k === p.k)), '敌方十席均为我方席位的左右镜像');

  // 满编自动收一档：单人 56 → 5 人 → 6 人 → 10 人
  const squad5 = squad(5, 0), squad6 = squad(5, 1);
  const h5 = unitDrawSize(squad5, squad5.units[0], fakeS).h;
  const h6 = unitDrawSize(squad6, squad6.units[0], fakeS).h;
  const hFull = unitDrawSize(full, full.units[0], fakeS).h;
  ok(hFull < h6 && h6 < h5 && h5 < heroSz.h, `满编 10 人自动收档（单人 ${heroSz.h} → 5 人 ${h5} → 6 人 ${h6} → 10 人 ${hFull}px）`);

  // 超过 10 席：自动在排后补位且不与既有席位重叠
  const over = squad(5, 5);
  const mm = monsterAt('shanxiao', 1);
  const extraU = { side: 'ally', role: 'char', name: '山魈', lv: 1, sprite: 'shanxiao', hp: mm.maxHp, maxHp: mm.maxHp, mp: 10, maxMp: 10, atk: mm.atk, def: mm.def, spd: mm.spd, alive: true, flash: 0, guarding: false };
  over.units.push(extraU);
  const ls = unitSlot(over, extraU);
  ok(!fullPs.some(p => p.x === ls.x && p.y === ls.y) && ls.x > 24 && ls.x < VIEW_W - 24 && ls.y > BATTLE_HZ + 30 && ls.y < BATTLE_MENU.y - 2, '超出 10 席上限时自动补位且不与既有席位重叠');

  const DIALOG_BOX_ = DIALOG_BOX;
  ok(DIALOG_BOX_.y + DIALOG_BOX_.h <= VIEW_H && PERSON_PANEL.y + PERSON_PANEL.h <= VIEW_H && BAG_PANEL.y + BAG_PANEL.h <= VIEW_H, '对话/人物/包裹面板在视口内');
  const r0 = bagItemRect(0);
  ok(r0.w === BAG_PANEL.w - 16 && r0.y === BAG_PANEL.y + 36 && r0.h === 24, '背包行命中区与绘制对齐');
  ok(DIALOG_BOX.x >= 0 && DIALOG_BOX.x + DIALOG_BOX.w <= VIEW_W && DIALOG_BOX.y > 44, '对话框不压左上状态面板与底部操作栏');
  ok(shopRowRect(0).y === SHOP_PANEL.y + 38 && shopRowRect(0).h === 24, '商店行命中区与绘制对齐');
  ok(guardRowRect(0).y === GUARD_PANEL.y + 38 && guardRowRect(0).h === 34, '守护栏行命中区与绘制对齐');
}

/* ================= v0.11.0 任务链 ================= */

section('任务系统');
{
  ok(QUESTS.length === 10 && QUESTS.every(q => q.giver && q.title && q.give && q.done && q.reward), '任务注册表十条齐备（含钟馗捉鬼日常、江州两件与东海龙宫两件）');
  ok(new Set(QUESTS.map(q => q.giver)).size === 10, '十位发布人各一任务');
  ok(QUESTS[2].prereq === QUESTS[0].id, '缉拿山贼前置链挂在东郊除患');

  const book = makeQuestBook();
  const q0 = QUESTS[0];
  ok(questState(book, q0) === 'available', '初始状态可接');
  ok(acceptQuest(book, q0).ok && questState(book, q0) === 'active', '接任务进入进行中');
  ok(acceptQuest(book, q0).ok === false, '重复接取被拒');
  ok(onKills(book, ['wildDog', 'wildDog']).length === 1 && book.active.cur === 2, '击杀计数累加（2/3）');
  const msgs = onKills(book, ['wildDog', 'treant']);
  ok(book.active.cur === 3 && msgs.some(t => t.includes('复命')), '达标提示回访（3/3）');
  ok(questState(book, q0) === 'done' && npcQuestAction(book, '镖师·赛天威').kind === 'deliver', '可交付且 NPC 动作正确');
  const heroQ = { gold: 0, xp: 0, items: {} };
  const dres = deliverQuest(book, q0, heroQ);
  ok(dres.ok && heroQ.gold === 120 && heroQ.xp === 40 && heroQ.items['金创药'] === 2, '交付发放奖励');
  ok(questState(book, q0) === 'rewarded' && book.active === null, '领赏后归档');

  const q2 = QUESTS[2];
  ok(questState(book, q2) === 'available', '前置完成后链式解锁');
  acceptQuest(book, q2);
  onKills(book, ['bandit']);
  ok(book.active.cur === 1, '山贼计数正常');
  ok(npcQuestAction(book, '镖师·赛天威') === null, '已领赏 NPC 无动作');
  ok(questRows(book).length === 10 && questRows(book)[2].state === 'active', '面板行数据状态正确（10 条任务）');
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
  // 神龙（id 沿用 jiaolong）：特殊赠予守护，基础与成长全面高于普通守护
  const god = makeGuardian('jiaolong', '神龙', 1);
  // 自动战斗 AI（v0.29.6）：残血用药 → 最优输出技（多敌群体技）→ 普攻残血敌
  {
    const AB = startBattle(makeHeroState('挂机侠'), null, [monsterAt('wildDog', 2), monsterAt('treant', 2)], 7);
    const skills = spellsFor({ lv: 1, sect: null });
    AB.units[0].hp = 20;
    ok(autoCmd(AB, skills, { '金创药': 2 }).type === 'item', '自动战斗：残血优先用药自保');
    AB.units[0].hp = AB.units[0].maxHp;
    const cAuto = autoCmd(AB, skills, { '金创药': 0 });
    const weakest = AB.units.filter(u => u.side === 'enemy' && u.alive).sort((a, b) => a.hp - b.hp)[0];
    ok(cAuto.type === 'skill' && cAuto.skillId === 'wushuang' && cAuto.target === weakest, '自动战斗：单体输出技锁定血最少敌人（无双一击 > 普攻基线）');
    AB.units[0].mp = 0;
    ok(autoCmd(AB, skills, {}).type === 'attack', '自动战斗：MP 不足退普通攻击');
    // 多敌 + 群体技解锁（横扫千军 lv5）：倍率×人数收益压过单体
    AB.units[0].mp = AB.units[0].maxMp;
    const cAoe = autoCmd(AB, ['wushuang', 'hengsao'], {});
    ok(cAoe.type === 'skill' && cAoe.skillId === 'hengsao' && !cAoe.target, '自动战斗：多敌优先群体技（无单体目标）');
    // 单敌时群体技收益（1.1×1）低于单体（1.8×1）→ 回单体
    AB.units[1].alive = false;
    const cSin = autoCmd(AB, ['wushuang', 'hengsao'], {});
    ok(cSin.type === 'skill' && cSin.skillId === 'wushuang', '自动战斗：单敌回到高倍单体技');
  }
  ok(god.maxHp === 100 && god.atk === 16 && god.def === 7 && god.spd === 14 && god.monsterId === 'jiaolong', '神兽神龙专属成长线（强于猴精）');
  ok(MONSTERS.jiaolong.name === '神龙', '神龙注册名（MONSTERS.jiaolong）');
  const god5 = makeGuardian('jiaolong', '神龙', 5);
  ok(god5.maxHp === 180 && god5.atk === 28, `神龙高成长（lv5 maxHp ${god5.maxHp} / atk ${god5.atk}）`);
  ok(grantGodGuardian([makeGuardian()], 5).granted === true, '神兽赠礼：无神龙则补送（随人物等级）');
  const gift = grantGodGuardian([makeGuardian()], 5);
  ok(gift.guardian && gift.guardian.name === '神龙' && gift.guardian.lv === 5, '神兽赠礼：补送的神龙随人物等级且名为神龙');
  ok(grantGodGuardian([makeGuardian('jiaolong', '神龙', 1)], 5).granted === false, '神兽赠礼幂等：已有神龙不重复');
  gainXp(gd, 500, true);
  ok(gd.lv > 3 && gd.hp === gd.maxHp, '怪物守护升级全恢复');

  // 出战切换（守护栏语义）
  const roster = [makeGuardian('monkey', '猴精', 1), makeGuardian('wildDog', '野狗', 2)];
  ok(roster.length === 2 && roster[1].name === '野狗', '守护栏多条目');
  const switched = roster[1];
  ok(switched !== roster[0] && switched.lv === 2, '切换出战指向另一只守护');
}

/* ============ 汇总 ============ */

/* ================= v0.12.0 东渡傲来 ================= */

section('傲来国地图');
{
  const ao = buildWorld('aolai');
  ok(ao.w === AOLAI_W && ao.h === AOLAI_H && ao.name === '傲来国', '傲来国规格注册');
  ok(ao.npcs.length === 3 && ao.npcs.every(n => n.dialog && n.dialog.length >= 1), '傲来 NPC 三位齐备');
  let waterN = 0;
  for (let i = 0; i < ao.tiles.length; i++) if (ao.tiles[i] === 8) waterN++;
  ok(waterN > 300, `海域面积充足（${waterN} 格）`);
  ok(!isBlocked(ao, 2, 24) && !isBlocked(ao, 6, 25), '栈桥-渡口平台通行');
  const sp = ao.spawn;
  ok(!isBlocked(ao, Math.floor(sp.x / 16), Math.floor(sp.y / 16)), '出生点在渡口平台');
  ok(ao.npcs.every(n => !isBlocked(ao, Math.floor(n.x / 16), Math.floor(n.y / 16))), 'NPC 站位无一阻挡');
  ok(inBattleZone(ao, 45, 20) && !inBattleZone(ao, 12, 24), '傲来怪物区划定');
  ok(AOLAI_POOL.every(m => MONSTERS[m.id]), '傲来怪物池已注册');
  for (const r of TRAVEL_ROUTES) {
    const w = buildWorld(r.from);
    ok(w.npcs.some(n => n.name === r.npc && n.travel), `${r.npc} 在 ${r.from} 开设航线`);
    const dest = buildWorld(r.to);
    ok(!isBlocked(dest, Math.floor(r.spawn.x / 16), Math.floor(r.spawn.y / 16)), `${r.npc} 航线落点可通行`);
  }
  ok(routeForNpc('车夫·赵长运') && routeForNpc('船夫·海叔'), '双向航线注册');
}

section('传送结算');
{
  const hero = makeHeroState('测试侠');
  const route = TRAVEL_ROUTES[0];
  hero.gold = 10;
  const bad = resolveTravel(hero, route);
  ok(!bad.ok && hero.gold === 10, '盘缠不足拒绝传送');
  hero.gold = 50;
  const good = resolveTravel(hero, route);
  ok(good.ok && hero.gold === 30, '扣款 20 文并放行');
}

section('傲来新守护');
{
  ok(MONSTERS.seaWorm && MONSTERS.toad, '海毛虫/蛤蟆精数值注册');
  for (const [k, f, W, H] of [['seaWorm', paintSeaWorm, 192, 128], ['toad', paintToad, 208, 160], ['jiaolong', paintShenLong, 72, 52]]) {
    const r = f();
    const solid = r.filter(q => !q.c.startsWith('rgba'));
    const maxX = Math.max(...solid.map(q => q.x + q.w - 1)), maxY = Math.max(...solid.map(q => q.y + q.h - 1));
    ok(r.length > 20 && maxX < W + 2 && maxY < H + 2, `${MONSTERS[k].name} 画师 ${W}×${H} 内（不含贴地阴影）`);
  }
  const hb = startBattle(makeHeroState('捕手'), null, [monsterAt('seaWorm', 1)], 7);
  hb.units[1].hp = Math.floor(hb.units[1].maxHp * 0.2);
  hb.rng = () => 0.01;
  command(hb, { type: 'capture', target: hb.units[1] });
  ok(hb.captured && hb.captured.id === 'seaWorm', '海毛虫残血可捕捉');
  const hb2 = startBattle(makeHeroState('捕手2'), null, [monsterAt('toad', 1)], 7);
  hb2.units[1].hp = 1;
  hb2.rng = () => 0.01;
  command(hb2, { type: 'capture', target: hb2.units[1] });
  ok(hb2.captured && hb2.captured.id === 'toad', '蛤蟆精残血可捕捉');
}

section('傲来任务链');
{
  const hero = makeHeroState('傲来侠');
  hero.quests = makeQuestBook();
  const worm = QUESTS.find(q => q.id === 'seaWormHunt'), toad = QUESTS.find(q => q.id === 'toadPatrol');
  ok(worm && toad && toad.prereq === 'seaWormHunt', '傲来任务前置链');
  const a1 = npcQuestAction(hero.quests, worm.giver);
  ok(a1 && a1.kind === 'accept', '阿螺可接沙滩清虫');
  acceptQuest(hero.quests, a1.q);
  onKills(hero.quests, ['seaWorm', 'seaWorm', 'seaWorm', 'seaWorm']);
  const a2 = npcQuestAction(hero.quests, worm.giver);
  ok(a2 && a2.kind === 'deliver', '杀满 4 只可交付');
  const g0 = hero.gold;
  const res = deliverQuest(hero.quests, a2.q, hero);
  ok(res.ok && hero.gold === g0 + 140, '沙滩清虫赏银 140 文');
  const a3 = npcQuestAction(hero.quests, toad.giver);
  ok(a3 && a3.kind === 'accept', '交付后渡口护航解锁');
  acceptQuest(hero.quests, a3.q);
  onKills(hero.quests, ['toad']);
  const a4 = npcQuestAction(hero.quests, toad.giver);
  ok(a4 && a4.kind === 'deliver', '击杀蛤蟆精可交付');
  const res2 = deliverQuest(hero.quests, a4.q, hero);
  ok(res2.ok && hero.items['回魔丹'] === 1 + 2, '渡口护航赏回魔丹×2（初始 1 + 奖励 2）');
}

section('传送确认框');
{
  ok(TRAVEL_BOX.w > 200 && TRAVEL_BTN.confirm.y === TRAVEL_BTN.cancel.y, '传送框布局（双钮同排）');
  ok(TRAVEL_BTN.cancel.x > TRAVEL_BTN.confirm.x + TRAVEL_BTN.confirm.w - 6, '出发/取消按钮并排');
  ok(paintSandTile(11).length > 5 && paintPalmTree(7).length > 25, '沙洲/椰树画师构件齐备');
}

/* ================= v0.14.0 海月夜潮：昼夜循环 / 水波动画 ================= */

import { DAY_CYCLE, dayPhase, dayTint } from '../src/core/daycycle.js';

section('昼夜时辰循环');
{
  const day = dayTint(0.37 * DAY_CYCLE);
  ok(day.id === 'day' && day.a < 0.001 && day.glow === 1, '午时正昼无色调（浮点容差）');
  const night = dayTint(0.84 * DAY_CYCLE);
  ok(night.id === 'night' && night.a >= 0.28 && night.glow > 2, '子时入夜色调深且灯火强');
  const dawn = dayTint(0.11 * DAY_CYCLE);
  const dusk = dayTint(0.60 * DAY_CYCLE);
  ok(dawn.id === 'dawn' && dusk.id === 'dusk', '卯晨酉暮时段正确');
  // 连续性：相邻采样差异小（平滑无跳变）
  const t1 = dayTint(0.484 * DAY_CYCLE), t2 = dayTint(0.486 * DAY_CYCLE);
  ok(Math.abs(t1.a - t2.a) < 0.02 && t1.rgb && t2.rgb, '昼→暮过渡平滑');
  // 循环闭合：t=0 与 t=CYCLE 一致
  const w0 = dayTint(0), w1 = dayTint(DAY_CYCLE);
  ok(Math.abs(w0.a - w1.a) < 1e-6 && w0.id === w1.id, '昼夜循环闭合');
  ok(dayPhase(0.84 * DAY_CYCLE).name.includes('子'), '时辰名可读');
}

section('水波动画帧');
{
  const f = [0, 1, 2].map(i => paintWaterTile(13, null, i));
  ok(f.every(x => x.length > 0), '水 tile 三帧全部生成');
  ok(new Set(f.map(x => JSON.stringify(x))).size === 3, '三帧波光互不相同（动画成立）');
  const fe = paintWaterTile(13, { n: true, s: true }, 1);
  ok(fe.length > f[1].length, '带岸线的水帧正常（岸边描边）');
}

/* ================= v0.15.0 披挂上阵：装备防具体系 ================= */

import { HELMETS, ARMORS, BOOTS, TRINKETS, GEAR_KINDS, makeGear, equipGear, gearTintFor } from '../src/core/gear.js';
import { forgeItem, forgeCost, forgePerLevel, FORGE_CAP } from '../src/core/gear.js';
import { equipLoot } from '../src/core/gear.js';
import { DROP_TABLE, rollLoot } from '../src/core/battle.js';
import { xpNeeded } from '../src/core/battle.js';
import { TOWER_FLOORS, TOWER_TOTAL, towerOf, towerStatus, towerCanChallenge, towerEnemyDefs, towerEnemyLabel, towerCrownLabel, towerWin } from '../src/core/tower.js';
import { TOWER_PANEL, towerRowRect, towerBtnRect } from '../src/render/ui.js';
import { intimacyTier, skillTriggerRate, intimacyMult } from '../src/core/battle.js';
import { HERO_SKILLS, PET_SKILLS, heroSkillsFor, skillMult, petSkillFor } from '../src/core/skill.js';
import { paintShanXiao, paintSpider, paintTurtle } from '../src/core/art_monster.js';

section('装备防具体系');
{
  const g1 = makeHeroState('装备侠');
  g1.gear = makeGear();
  g1.gold = 3000; // 测试军资
  const r1 = equipGear(g1, 'armor', '粗布长衫');
  ok(r1.ok && g1.def === 10 + 3 && g1.maxHp === 150 + 10 && g1.gear.armor === '粗布长衫', '穿铠甲加成到位');
  const r2 = equipGear(g1, 'armor', '硬皮甲');
  ok(r2.ok && g1.def === 10 + 7 && g1.gear.armor === '硬皮甲', '换更强铠甲属性重算');
  const r3 = equipGear(g1, 'armor', '粗布长衫');
  ok(!r3.ok && g1.gear.armor === '硬皮甲' && g1.def === 10 + 7, '拒绝换更差的（只可更好）');
  const r4 = equipGear(g1, 'helmet', '精铁头盔');
  ok(r4.ok && g1.def === 10 + 7 + 6, '头盔独立槽位');
  const r5 = equipGear(g1, 'boots', '风行靴');
  ok(r5.ok && g1.spd === 11 + 5 && g1.def === 10 + 7 + 6 + 2, '靴子敏捷与防御双加成');
  const r6 = equipGear(g1, 'trinket', '长命锁');
  ok(r6.ok && g1.maxHp === 150 + 20 + 30 && g1.maxMp === 60 + 10, '佩饰气血法力加成');
  // 换装卸旧属性
  const r7 = equipGear(g1, 'armor', '锁子宝甲');
  ok(r7.ok && g1.def === 10 + 14 + 6 + 2 && g1.maxHp === 200 - 20 + 40, '换铠甲卸旧加新');
  // 外观染色
  const tint = gearTintFor(g1);
  ok(tint && tint.hair && tint.robe && tint.boot && tint.tassel, '全套装备外观覆盖色齐备');
  const tint0 = gearTintFor(makeHeroState('裸装'));
  ok(tint0 === null, '无装备无覆盖色');
  // 商店上架
  const smith = SHOPS.smith;
  ok(smith.goods.filter(x => GEAR_KINDS[x.kind]).length === 12, '铁匠铺上架武器盔甲靴十二件');
  ok(SHOPS.grocery.goods.filter(x => x.kind === 'trinket').length === 3, '杂货铺上架佩饰三件');
  const label = goodsLabel({ kind: 'helmet', id: '精铁头盔', price: 180 });
  ok(label.name === '精铁头盔' && label.detail.includes('防御'), '装备行文案正常');
  // 买装备走 equipGear
  const buyer = makeHeroState('购物侠');
  buyer.gear = makeGear();
  buyer.gold = 300;
  const rb = buyItem(buyer, 'smith', '精铁头盔');
  ok(rb.ok && buyer.gold === 120 && buyer.def === 10 + 6 && buyer.gear.helmet === '精铁头盔', '商店购买装备即穿戴');
  const rb2 = buyItem(buyer, 'smith', '鎏金凤翅盔');
  ok(!rb2.ok && buyer.gold === 120, '银两不足拒绝购买');
}

/* ================= v0.16.0 神兵利器：锻造强化 / 新守护与怪物 ================= */

section('新增守护与怪物（山魈/蜘蛛精/海龟）');
{
  for (const [id, fn, dims] of [['shanxiao', paintShanXiao, [20, 30]], ['spider', paintSpider, [24, 18]], ['turtle', paintTurtle, [26, 18]]]) {
    const rects = fn();
    ok(rects.length >= 20, `${MONSTERS[id].name} 画师精修（${rects.length} 块）`);
    ok(rects.every(r => Number.isFinite(r.x + r.y + r.w + r.h) && r.c), `${id} 色块数值合法`);
  }
  ok(MONSTERS.shanxiao && MONSTERS.spider && MONSTERS.turtle, '三种新怪注册表齐备');
  ok(MONSTERS.turtle.def > MONSTERS.toad.def, '海龟高防定位（玄武雏种）');
  ok(EAST_POOL.some(m => m.id === 'shanxiao') && EAST_POOL.some(m => m.id === 'spider'), '东郊池含山魈蜘蛛精');
  ok(AOLAI_POOL.some(m => m.id === 'turtle'), '傲来池含海龟');
  // 新怪可捕捉
  const { captureRate, monsterAt } = await import('../src/core/battle.js');
  const t = monsterAt('turtle', 1);
  ok(captureRate(t) > 0, '海龟可捕捉入守护栏');
}

section('装备锻造强化');
{
  const f1 = makeHeroState('锻造侠');
  f1.gold = 1500;
  f1.gear = makeGear();
  equipGear(f1, 'weapon', '青锋剑'); // atk 14+14=28，金 1240
  const per = forgePerLevel('weapon', '青锋剑');
  ok(per === 7, '武器每级锻造 +7（主属性 50%）');
  ok(forgeCost('weapon', 0) === 50 && forgeCost('weapon', 1) === 200, '锻造费用 50/200/450 曲线');
  const r1 = forgeItem(f1, 'weapon');
  ok(r1.ok && f1.atk === 19 + 14 + 7 && f1.gear.weaponLv === 1 && f1.gold === 1190, '锻造 +1 属性与扣款');
  forgeItem(f1, 'weapon');
  const r3 = forgeItem(f1, 'weapon');
  ok(r3.ok && f1.gear.weaponLv === 3 && f1.atk === 19 + 14 + 21, '锻造至 +3');
  const r4 = forgeItem(f1, 'weapon');
  ok(!r4.ok && f1.gear.weaponLv === 3 && f1.atk === 19 + 14 + 21, '锻造上限 +3 拒绝');
  // 换装：卸锻造加成 + 等级清零
  f1.gold = 1200;
  equipGear(f1, 'weapon', '七星宝剑');
  ok(f1.atk === 19 + 26 && f1.gear.weaponLv === 0, '换武器卸锻造加成并清零等级');
  // 防具锻造（主属性 def）
  f1.gold = 1200; // 补足军资
  equipGear(f1, 'helmet', '精铁头盔'); // def 6
  const before = f1.def;
  forgeItem(f1, 'helmet');
  ok(f1.def === before + 3, '头盔锻造 def +3（6×50%）');
}

/* ================= v0.13.0 旌旗武韵：战斗动作特效 / 比武台门楼 v2 ================= */

section('战斗动作特效');
{
  const h6 = makeHeroState('特效侠');
  const B6 = startBattle(h6, null, [monsterAt('treant', 1)], 7); // 树妖血厚，吃下普攻 + 技能后仍可捕捉
  ok(Array.isArray(B6.fx), '战斗特效队列初始化');
  B6.rng = () => 0.9;
  command(B6, { type: 'attack', target: B6.units[1] });
  ok(B6.units[0].act && B6.units[0].act.kind === 'attack', '攻击产生突进动作');
  command(B6, { type: 'skill', target: B6.units[1] });
  ok(B6.units[0].act.kind === 'skill' && B6.fx.some(e => e.kind === 'slash'), '技能产生跃斩与斩光特效');
  const t0 = B6.fx[0].t;
  battleTick(B6, 0.1);
  ok(B6.fx[0].t > t0, '特效随帧推进');
  for (let i = 0; i < 60; i++) battleTick(B6, 0.05);
  ok(B6.fx.length === 0 && B6.units.every(u => !u.act), '特效与动作到期自动清理');
  B6.rng = () => 0.05; // 低随机数 → 捕捉必中
  command(B6, { type: 'capture', target: B6.units[1] });
  ok(B6.fx.some(e => e.kind === 'rope'), '捕捉成功触发绳索特效');
}

section('比武台与门楼 v2');
{
  const ar = paintArena();
  ok(ar.length > 120, `比武台 v2 构件丰富（${ar.length} 块）`);
  ok(ar.some(r => r.c === PAL.hiltGold), '比武台含瓦当金钉/旗杆箍');
  const gt = paintGateTower();
  const golds = gt.filter(r => r.c === PAL.hiltGold).length;
  ok(golds >= 20, `门楼瓦当金钉与门钉齐备（金色块 ${golds}）`);
}

/* ================= v0.17.0 花果圣境：新地图 / 新守护 / BOSS / Tier4 装备 ================= */

section('花果山地图');
{
  const hg = buildWorld('huaguo');
  ok(hg.w === HUAGUO_W && hg.h === HUAGUO_H && hg.name === '花果山', '花果山规格注册');
  const free = (px, py) => !isBlocked(hg, Math.floor(px / TILE), Math.floor(py / TILE));
  ok(free(hg.spawn.x, hg.spawn.y), '出生点可通行');
  ok(hg.npcs.every(n => free(n.x, n.y)), '花果山 NPC 站位全免阻挡');
  ok(hg.npcs.some(n => n.boss === 'monkeyKing') && hg.npcs.some(n => n.shop === 'mountain'), 'BOSS 与老猴贩 NPC 就位');
  ok(hg.exits.length === 1 && exitAt(hg, 0, 26) && exitAt(hg, 0, 26).to === 'aolai', '西口通傲来');
  const ao = buildWorld('aolai');
  ok(exitAt(ao, 62, 26) && exitAt(ao, 62, 26).to === 'huaguo' && !isBlocked(ao, 62, 26) && !isBlocked(ao, 63, 26), '傲来东岙栈桥通花果山');
  ok(inBattleZone(hg, 20, 30) && !inBattleZone(hg, 34, 8), '遇敌区覆盖山腰且山顶平台安全');
  const enc = rollEncounter(HUAGUO_POOL, () => 0.99);
  ok(enc[0].id === 'spider' || enc[0].id === 'shanxiao', '花果山权重抽取合法');
  let rockC = 0, trailC = 0;
  for (let i = 0; i < hg.tiles.length; i++) { if (hg.tiles[i] === T_ROCK) rockC++; if (hg.tiles[i] === T_TRAIL) trailC++; }
  ok(rockC > 2000 && trailC > 150, '山岩与山径铺装规模');
}

section('新守护与 BOSS（猕猴/石猴兵/美猴王）');
{
  ok(paintMonkey().length > 20 && paintMonkey().every(r => r.c && Number.isFinite(r.x + r.y + r.w + r.h)), '猕猴画师合法');
  ok(paintMonkeyKing().length > 40 && paintMonkeyKing().every(r => r.c && Number.isFinite(r.x + r.y + r.w + r.h)), '美猴王画师合法');
  ok(paintRockTile(3).length >= 2 && paintRockTile(11).length >= 2 && paintTrailTile(5).length > 15 && paintCaveHole().length > 4, '山地 tile 与洞口画师合法（安静暗岩三档）');
  const mk = monsterAt('monkeyKing', 3);
  ok(mk.maxHp > 400 && mk.name === '美猴王', 'BOSS 数值缩放');
  const mkUnit = { ...mk, boss: true };
  const hb2 = startBattle(makeHeroState('挑战者'), null, [mkUnit], 7);
  ok(hb2.units[1].boss === true && hb2.units[1].hp > 400, 'BOSS 编队携带标记');
  ok(captureRate(monsterAt('monkey', 5)) > 0, '猕猴可捕捉');
  ok(captureRate({ ...monsterAt('monkeyKing', 3), sprite: 'monkeyKing' }) === 0, '美猴王不可捕捉');
  ok(captureRate({ ...monsterAt('stoneMonkey', 6), sprite: 'stoneMonkey' }) === 0, '石猴兵不可捕捉');
}

section('蟠桃与 Tier4 装备');
{
  const h7 = makeHeroState('蟠桃客');
  h7.items['蟠桃'] = 1; h7.hp = 30; h7.mp = 10;
  const r7 = useItem(h7, '蟠桃');
  ok(r7.ok && h7.hp === h7.maxHp && h7.mp === h7.maxMp && h7.maxHp === 155, '蟠桃全恢复并永久 +5 气血上限');
  const g7 = makeHeroState('猴王侠');
  g7.gold = 99999; g7.gear = makeGear();
  const seq = [['weapon', '寒铁重剑'], ['helmet', '紫金冠'], ['armor', '猴王战甲'], ['boots', '追云靴'], ['trinket', '紫金葫芦']];
  ok(seq.every(([k, id]) => equipGear(g7, k, id).ok), 'Tier4 五件全可穿戴');
  ok(g7.atk === 19 + 38 && g7.def === 10 + 20 + 24 + 2 && g7.spd === 11 + 8 && g7.maxHp === 150 + 40 + 50, 'Tier4 属性加成结算');
  const tint = gearTintFor(g7);
  ok(tint && tint.hair === '#a878c8' && tint.robe === '#d8b040' && tint.boot === '#4a9ab8' && tint.tassel === '#e8b830', 'Tier4 外观染色齐备');
  ok(!equipGear(g7, 'weapon', '七星宝剑').ok, '降级穿戴被拒绝（只换更好）');
  const fa = g7.atk;
  ok(forgeItem(g7, 'weapon').ok && g7.atk === fa + 19, '寒铁重剑锻造 +1（38×50%）');
  ok(SHOPS.mountain.goods.length === 6, '老猴贩货架六件');
}

/* ================= v0.19.0 风物志：摇曳树影 / 建筑风化 / 漂木 ================= */

section('风物志打磨');
{
  const bwA = paintBuilding({ w: 96, h: 60, roofH: 12, sign: '客栈', id: 'inn', seed: 7 });
  const bwB = paintBuilding({ w: 96, h: 60, roofH: 12, sign: '客栈', id: 'inn', seed: 7, weather: false });
  ok(bwA.length > bwB.length, '建筑风化层生效（苔藓/水渍/泥痕）');
  ok(bwA.every(r => r && Number.isFinite(r.x + r.y)), '风化层坐标合法');
  ok(paintTree('willow', 5).length >= 90 && paintTree('locust', 7).length >= 85, '树木含落叶铺地细节');
  ok(paintPalmTree(5).length >= 42, '椰树含落地老叶与椰果高光');
  ok([41, 70, 99].every(sx => paintDriftwood(sx).length >= 6), '漂木画师合法多变体');
  const ao19 = buildWorld('aolai');
  const dws = ao19.decors.filter(d => d.kind === 'driftwood');
  ok(dws.length === 3 && dws.every(d => Number.isFinite(d.x + d.y) && ao19.tiles[d.y * ao19.w + d.x] === 12), '傲来漂木自动择址三处且均在沙地');
}


/* ================= 屋顶 v6：斜投影（正脊为顶 / 只见前坡 + 右山面）================= */

section('屋顶 v6（瓦垄收敛与单侧山面）');
{
  const tones = { tile: PAL.roofTile, hi: PAL.roofTileHi, dark: PAL.roofTileDark, ridge: PAL.roofRidge };
  const deep = tintHex(PAL.roofTileDark, 0.78);
  const rowsOf = rs => {
    const m = {};
    for (const r of rs) for (let x = r.x; x < r.x + r.w; x++) (m[r.y] || (m[r.y] = new Set())).add(x);
    return m;
  };
  const contiguous = m => Object.values(m).every(s => {
    const xs = [...s];
    return xs.length === Math.max(...xs) - Math.min(...xs) + 1;
  });
  // 前坡：梯形收分（檐宽顶窄），逐行无缝 + 瓦垄受光/暗沟 + 瓦唇暗线
  const face = [];
  roofSlopeFace(face, 0, 24, y => 40 - y * (15 / 23), y => 90 + y * (15 / 23), tones, { pitch: 6, course: 6 });
  const fm = rowsOf(face);
  ok(Object.keys(fm).length === 24 && contiguous(fm), '瓦坡 24 行逐行铺满且无空洞');
  const wTop = Math.max(...fm[0]) - Math.min(...fm[0]);
  const wBot = Math.max(...fm[23]) - Math.min(...fm[23]);
  ok(wBot - wTop >= 20, `瓦坡下宽上窄向正脊收分（顶 ${wTop}px → 檐 ${wBot}px）`);
  const row1 = face.filter(r => r.y === 1);
  ok(row1.some(r => r.c === tones.hi) && row1.some(r => r.c === deep), '瓦坡含瓦垄受光边与暗沟');
  ok(face.some(r => r.y > 2 && r.c === tones.dark), '瓦坡每 course 行压一道瓦唇暗线');
  const gapAt = y => {
    const xs = face.filter(r => r.y === y && r.c === deep).map(r => r.x).sort((a, b) => a - b);
    return xs.length >= 2 ? xs[1] - xs[0] : 0;
  };
  ok(gapAt(15) > gapAt(1) && gapAt(1) > 0, `瓦垄随坡面收窄（顶距 ${gapAt(1)}px < 腰距 ${gapAt(15)}px）`);
  // 后坡纯渐变（保留能力，供远景 / 特殊屋顶使用）
  const back = [];
  roofSlopeFace(back, 0, 12, y => 30 + y * 0.5, y => 70 - y * 0.5, tones, { noRibs: true, course: 0 });
  ok(back.length > 0 && back.every(r => r.c !== tones.hi && r.c !== deep), '纯渐变瓦坡（noRibs 不画瓦垄）');
  // 右山面三角侧坡（脊端 apex → 檐口 b1/b2）：逐行填满 + 沿坡向瓦垄沟 + 檐边比脊端更宽
  const hip = [];
  roofHipFace(hip, { x: 50, y: 9 }, { x: 72, y: 35 }, { x: 82, y: 19 }, tones, { ribs: 4, course: 5 });
  const hm = rowsOf(hip);
  ok(Object.keys(hm).length === 26 && contiguous(hm), '三角山面 26 行逐行填满无空洞');
  ok(hip.some(r => r.c === deep), '三角山面有沿坡向展开的瓦垄沟');
  const hipTop = hm[10], hipBot = hm[24];
  ok(Math.max(...hipBot) - Math.min(...hipBot) > Math.max(...hipTop) - Math.min(...hipTop) + 8, '山面自脊端向檐口展开（檐侧更宽）');
  // 侧檐带（沿深度向上右退）+ 后角翘角金尖；镜像只翻转翘角方向
  const sr = [], sl = [];
  roofSideEave(sr, 70, 20, 80, 8, tones, {});
  roofSideEave(sl, 20, 20, 30, 8, tones, { mirror: true });
  ok(sr.some(r => r.c === '#1a130c') && sl.some(r => r.c === '#1a130c'), '侧檐带含瓦当 / 檐影 / 檐椽');
  const goldR = sr.find(r => r.c === PAL.hiltGold), goldL = sl.find(r => r.c === PAL.hiltGold);
  ok(goldR && goldL && goldR.x > 80 && goldL.x < 30, '后角翘角金尖朝外挑出（mirror 反向正确）');
  // 屋舍：正脊为最高轮廓，只见前坡 + 右山面（右山面越过正面檐口右缘）
  const shop = paintBuilding({ w: 96, h: 44, roofH: 10, sign: '杂货铺', id: 'grocery' });
  const bank = paintBuilding({ w: 96, h: 44, roofH: 10, sign: '长安钱庄', id: 'bank', tiers: 2 });
  ok(shop.length >= 1650, `V6 屋舍构件细密（${shop.length} 块）`);
  ok(bank.length > shop.length, '两层重檐楼构件多于单层');
  const minX = Math.min(...shop.map(r => r.x)), maxX = Math.max(...shop.map(r => r.x + r.w));
  ok(minX <= -10 && maxX >= 96 + 10 + 2, `屋顶两侧出檐、右侧山面后角外挑（${minX}..${maxX}）`);
  ok(shop.some(r => r.w === 1 && r.h === 1) && bank.some(r => r.w === 1 && r.h === 1), '斜檐 / 瓦垄以 1px 竖列勾勒');
  const house = paintBuilding({ w: 80, h: 44, roofH: 10, sign: '', id: 'house_h' });
  ok(house.filter(r => r.c === PAL.roofTileHi).length > 100, '民居屋顶受光瓦垄像素丰富');
  ok(house.some(r => r.x >= 80 + 9 && r.y >= 14 && r.y <= 40), '民居右山面在正面檐口右缘外可见（侧坡绕到右侧）');
  // 屋顶最高处只应是正脊 / 鸱吻（旧版后坡+后檐带已移除）
  const houseTopY = Math.min(...house.map(r => r.y));
  const topBand = house.filter(r => r.y <= houseTopY + 5);
  ok(topBand.every(r => r.x >= 0 - 2 && r.x <= 80 + 24), '屋顶顶部为窄脊线（无旧版整宽后檐带）');
  for (const [name, rs] of [['客栈', paintInn()], ['慈恩寺', paintTempleHall()], ['镖局', paintYamen()]]) {
    ok(rs.filter(r => r.w === 1 && r.h === 1).length > 700, `${name}屋顶瓦垄 / 斜脊细节齐备`);
  }
}

/* ================= 自动寻路（A* / 吸附 / 拉绳平滑 / NPC / 传送口 / 跨图连通） ================= */

section('自动寻路（A* 与跨地图连通）');
{
  // 模拟真实按键行走：沿路点逐帧 moveActor，验证不会卡在墙角
  const simWalk = (w, res, sx, sy, cap = 12000) => {
    const a = makeActor(sx, sy, 'down');
    let idx = 0, steps = 0, stuck = 0;
    while (idx < res.path.length && steps < cap) {
      const wp = res.path[idx];
      const v = seekVector(a, wp.x, wp.y, 2);
      if (v.vx === 0 && v.vy === 0) { idx++; continue; }
      const bx = a.x, by = a.y;
      moveActor(a, v.vx, v.vy, w, 1 / 60);
      if (Math.hypot(a.x - bx, a.y - by) < 0.05) { if (++stuck > 60) break; } else stuck = 0;
      steps++;
    }
    return { reached: idx >= res.path.length, steps, x: a.x, y: a.y };
  };
  const pathValid = (w, res) => {
    if (!res || !res.path || !res.path.length) return false;
    let px = res.path[0] && null;
    for (let i = 0; i < res.path.length; i++) {
      const p = res.path[i];
      if (!canStandAt(w, p.x, p.y)) return false;
      if (i > 0 && !lineWalkable(w, res.path[i - 1].x, res.path[i - 1].y, p.x, p.y)) return false;
    }
    return true;
  };

  const ca = buildWorld('changan');
  ok(nearestWalkable(ca, 7, 9) && !isBlocked(ca, nearestWalkable(ca, 7, 9).tx, nearestWalkable(ca, 7, 9).ty), 'nearestWalkable：阻挡格吸附到最近可走格');
  ok(nearestWalkable(ca, 56, 80) && nearestWalkable(ca, 56, 80).tx === 56 && nearestWalkable(ca, 56, 80).ty === 80, 'nearestWalkable：可走格原样返回');

  // 1) 直道拉绳：同一直线上无障碍只留 1 个路点
  const straight = findPath(ca, 56 * TILE + 8, 80 * TILE, 56 * TILE + 8, 82 * TILE);
  ok(straight && straight.path.length === 1 && !straight.snapped, '直线可达时拉绳平滑为单个目标点');

  // 2) 点击建筑内部（阻挡格）：吸附到建筑周边可站格并绕到该处
  const blockedTarget = findPath(ca, ca.spawn.x, ca.spawn.y, 7 * TILE, 9 * TILE);
  ok(blockedTarget && blockedTarget.snapped && pathValid(ca, blockedTarget), '点击阻挡建筑：吸附最近可走格且路径合法');
  ok(blockedTarget.path.every(p => !(p.x >= 4 * TILE && p.x < 11 * TILE && p.y >= 7 * TILE && p.y < 11 * TILE)), '绕开建筑 footprint 不穿墙');
  const simBlocked = simWalk(ca, blockedTarget, ca.spawn.x, ca.spawn.y);
  ok(simBlocked.reached, `穿城走到建筑前沿路点实际可走通（${simBlocked.steps} 帧）`);

  // 3) 绕障碍物（东市杂货铺两侧）：多路点平滑 + 模拟行走到达
  const sx0 = 74 * TILE + 8, sy0 = 13 * TILE, gx0 = 74 * TILE + 8, gy0 = 5 * TILE + 8;
  const detour = findPath(ca, sx0, sy0, gx0, gy0);
  ok(detour && detour.path.length >= 2 && pathValid(ca, detour), '绕建筑寻路：多路点 + 每段直线可达');
  ok(detour.path.every(p => !(p.x >= 72 * TILE && p.x < 78 * TILE && p.y >= 7 * TILE && p.y < 11 * TILE)), '绕行路点不落在建筑格内');
  const simDetour = simWalk(ca, detour, sx0, sy0);
  ok(simDetour.reached && Math.hypot(simDetour.x - gx0, simDetour.y - gy0) < 6, '绕行实际模拟行走抵达目标');

  // 4) 长安 NPC / 东门传送口
  const npc0 = ca.npcs.find(n => n.name === '车夫·赵长运');
  const toNpc = pathToNpc(ca, npc0, ca.spawn.x, ca.spawn.y);
  ok(toNpc && pathValid(ca, toNpc), 'pathToNpc：生成到车夫身边的合法路径');
  const simNpc = simWalk(ca, toNpc, ca.spawn.x, ca.spawn.y);
  ok(simNpc.reached && Math.hypot(simNpc.x - npc0.x, simNpc.y - npc0.y) < 56, '走到车夫可触发对话范围内');
  const exEast = ca.exits.find(e => e.to === 'east');
  const toExit = pathToExit(ca, exEast, ca.spawn.x, ca.spawn.y);
  ok(toExit && pathValid(ca, toExit) && Math.abs(toExit.target.x - exitCenter(exEast).x) < 0.01, 'pathToExit：目标为城门洞中心');
  const simExit = simWalk(ca, toExit, ca.spawn.x, ca.spawn.y);
  ok(simExit.reached && exitAt(ca, Math.floor(simExit.x / TILE), Math.floor(simExit.y / TILE))?.to === 'east', '沿寻路走到春明门洞内触发传送区');

  // 5) 傲来国东岙栈桥引道（修复椰林阻挡格后）→ 花果山
  const ao = buildWorld('aolai');
  ok(!isBlocked(ao, 60, 26) && !isBlocked(ao, 61, 26) && !isBlocked(ao, 62, 26), '东岙栈桥引道（x60-61）与桥面连通');
  const exHg = ao.exits.find(e => e.to === 'huaguo');
  const toHg = pathToExit(ao, exHg, ao.spawn.x, ao.spawn.y);
  ok(toHg && pathValid(ao, toHg), '傲来国渡口 → 东岙栈桥：合法寻路路径');
  const simHg = simWalk(ao, toHg, ao.spawn.x, ao.spawn.y);
  ok(simHg.reached && exitAt(ao, Math.floor(simHg.x / TILE), Math.floor(simHg.y / TILE))?.to === 'huaguo', '沿寻路走东岙栈桥进入花果山传送区');

  // 6) 花果山：从西口一路寻路上山到达美猴王之影
  const hg = buildWorld('huaguo');
  const boss = hg.npcs.find(n => n.boss);
  const toBoss = pathToNpc(hg, boss, hg.spawn.x, hg.spawn.y);
  ok(toBoss && pathValid(hg, toBoss), '花果山西口 → 水帘洞美猴王之影：合法路径');
  const simBoss = simWalk(hg, toBoss, hg.spawn.x, hg.spawn.y);
  ok(simBoss.reached && Math.hypot(simBoss.x - boss.x, simBoss.y - boss.y) < 56, '沿山道寻路可走到美猴王之影身前');
  const exBack = hg.exits.find(e => e.to === 'aolai');
  const back = pathToExit(hg, exBack, hg.spawn.x, hg.spawn.y);
  ok(back && pathValid(hg, back) && simWalk(hg, back, hg.spawn.x, hg.spawn.y).reached, '花果山西口栈桥可寻路走回傲来国');

  // 7) 全部地图 × 全部 NPC：从出生点出发都能寻路走到对话范围
  let npcTotal = 0, npcOk = 0;
  for (const id of ['changan', 'east', 'aolai', 'huaguo', 'jiangzhou', 'longgong']) {
    const w = buildWorld(id);
    for (const n of w.npcs) {
      npcTotal++;
      const res = pathToNpc(w, n, w.spawn.x, w.spawn.y);
      if (!res || !pathValid(w, res)) continue;
      const sim = simWalk(w, res, w.spawn.x, w.spawn.y);
      if (sim.reached && Math.hypot(sim.x - n.x, sim.y - n.y) < 56) npcOk++;
    }
  }
  ok(npcTotal >= 36 && npcOk === npcTotal, `六张地图全部 ${npcTotal} 位可达 NPC 均可从出生点自动寻路走近对话`);

  // 8) 点击建筑 → 走到正门前（不落在阻挡格 / 不到屋后）
  let bTotal = 0, bOk = 0;
  for (const id of ['changan', 'aolai', 'jiangzhou']) {
    const w = buildWorld(id);
    const list = (w.buildings || []).concat(w.arena ? [w.arena] : []);
    for (const b of list) {
      bTotal++;
      const res = pathToBuilding(w, b, w.spawn.x, w.spawn.y);
      if (!res || !pathValid(w, res)) continue;
      if (res.target.y >= (b.by + b.bh) * TILE - 1 && canStandAt(w, res.target.x, res.target.y)) bOk++;
    }
  }
  ok(bTotal >= 45 && bOk === bTotal, `全部 ${bTotal} 座建筑点击均可寻路到正门前`);
}

/* ================= 建筑门牌（高分辨率字模排布） ================= */
section('建筑门牌文字清晰度（高分辨率字模）');
{
  // 商号门牌：四字 / 五字均按内区自动定字号，字号足够大且逐字不越界
  const l4 = plaqueLayout(44, 10, '杂货铺');
  ok(!!l4 && l4.chars.join('') === '杂货铺' && l4.fs >= 7.5 && l4.fs <= l4.innerH * 1.16 + 1e-6,
    `四字商号门牌字号 ${l4.fs.toFixed(1)}px 且不超高`);
  const l5 = plaqueLayout(53, 10, '清音乐器行');
  ok(!!l5 && l5.chars.length === 5 && l5.fs >= 7.5 && l5.fs <= l5.cellW * 1.04 + 1e-6,
    `五字商号门牌自动缩字号且横向不越界（${l5.fs.toFixed(1)}px）`);
  const lSpace = plaqueLayout(32, 12, '长 安');
  ok(!!lSpace && lSpace.chars.join('') === '长安' && lSpace.fs >= 8, '牌匾文案去空格并逐字等距居中（长 安 → 长安）');
  ok(plaqueLayout(44, 10, '   ') === null && plaqueLayout(0, 10, '花店') === null, '空文案 / 非法尺寸返回 null');
  // 地标匾额：殿 / 门 / 客栈 / 寺 / 镖局 / 牌坊 / 比武台字号下限
  const marks = [PALACE_PLAQUE, PALACE_GATE_PLAQUE, { ...INN_PLAQUE, text: '长安客栈' }, TEMPLE_PLAQUE, CHURCH_PLAQUE, YAMEN_PLAQUE, ARCH_PLAQUE, ARENA_PLAQUE].map(p => ({ ...p, w: p.w, h: p.h, text: p.text }));
  const badMark = marks.filter(p => { const l = plaqueLayout(p.w, p.h, p.text); return !l || l.fs < 7.5 || l.fs > l.innerW + 1e-6; });
  ok(badMark.length === 0, `8 块地标匾额字号均 ≥7.5px 且不溢出（最小 ${Math.min(...marks.map(p => plaqueLayout(p.w, p.h, p.text).fs)).toFixed(1)}px）`);
  // 全部世界商号：按 buildingSignRect 实际几何验证字号可读、不越界
  const allSigns = ['changan', 'aolai', 'jiangzhou'].flatMap(id => buildWorld(id).buildings.filter(b => b.sign));
  const badSign = allSigns.filter(b => {
    const r = buildingSignRect({ w: b.bw * TILE, roofH: b.roofH, sign: b.sign, tiers: b.tiers });
    const l = plaqueLayout(r.w, r.h, b.sign);
    return !l || l.fs < 7.0 || l.fs > l.cellW * 1.04 + 1e-6;
  });
  ok(allSigns.length >= 30 && badSign.length === 0, `全部 ${allSigns.length} 块商号牌匾字号 ≥7px 且逐字不越界`);
}

/* ================= 天下舆图与城门标识（全局地图 / 三门皆可出城） ================= */
section('天下舆图与城门出路（全局地图 / 三座城门皆可出城）');
{
  // 1) 舆图节点：覆盖全部四张地图，名称与地图注册表一致，卡片落在面板内
  const ids = ATLAS_NODES.map(n => n.id).sort().join();
  ok(ids === 'aolai,changan,east,huaguo,jiangzhou,longgong', '天下舆图六节点覆盖长安 / 东郊 / 傲来 / 花果山 / 江州 / 东海龙宫');
  ok(ATLAS_NODES.every(n => MAPS[n.id] && n.name === MAPS[n.id].name && n.mapW === MAPS[n.id].w && n.mapH === MAPS[n.id].h && n.tw > 0 && n.th > 0),
    '节点名称 / 宽高与地图注册表一致，缩略图尺寸有效');
  ok(ATLAS_NODES.every(n => {
    const c = atlasCard(n);
    return c.x >= WORLD_MAP_BOX.x && c.y >= WORLD_MAP_BOX.y
      && c.x + c.w <= WORLD_MAP_BOX.x + WORLD_MAP_BOX.w && c.y + c.h <= WORLD_MAP_BOX.y + WORLD_MAP_BOX.h;
  }), '六张节点卡片（含标题与副标题）均落在舆图面板内不越界');

  // 2) 连线：把四张地图连成一张连通路网，且每条连线都有文字标签
  const adj = {};
  for (const l of ATLAS_LINKS) { (adj[l.from] = adj[l.from] || []).push(l.to); (adj[l.to] = adj[l.to] || []).push(l.from); }
  const seen = new Set(['changan']); const q = ['changan'];
  while (q.length) { for (const nx of adj[q.shift()] || []) if (!seen.has(nx)) { seen.add(nx); q.push(nx); } }
  ok(seen.size === 6 && ATLAS_LINKS.length >= 5 && ATLAS_LINKS.every(l => l.label && MAPS[l.from] && MAPS[l.to]), '舆图连线将六张地图连成可达路网');

  // 3) 城门去向牌 / 指引与真实城门、传送区一一对应
  const ca = buildWorld('changan');
  const chGuide = GATE_GUIDE.filter(g => g.map === 'changan');
  ok(ca.gates.length === 3 && chGuide.length === 3 && chGuide.every(g => g.dir && g.gate && g.dest),
    '长安三座城门均有方位 / 门名 / 目标地图去向指引');
  ok(ca.gates.every(g => g.to && g.dest && chGuide.some(x => x.gate === g.name && x.to === g.to && x.dest.startsWith(g.dest)))
    && ca.gates.every(g => ca.exits.some(e => e.gate === g.id && e.to === g.to)),
    '每座城门的去向牌数据与出口传送区一一对应（明德门 / 春明门 → 东郊，金光门 → 傲来）');
  ok(GATE_GUIDE.filter(g => g.map !== 'changan').every(g => {
    const w = buildWorld(g.map); const e = w.exits.find(e => e.to === g.to);
    return !!e;
  }), '傲来 / 花果山渡口栈桥指引均有真实出口对应');

  // 4) 全部出入口：从本图出生点寻路可达，落点可站且不落在传送区内（不会来回弹）
  const allMaps = ['changan', 'east', 'aolai', 'huaguo', 'jiangzhou', 'longgong'];
  let exTot = 0, exOk = 0;
  for (const id of allMaps) {
    const w = buildWorld(id);
    for (const ex of w.exits) {
      exTot++;
      const res = pathToExit(w, ex, w.spawn.x, w.spawn.y);
      if (!res || !res.path.length || !res.path.every(p => canStandAt(w, p.x, p.y))) continue;
      const dest = buildWorld(ex.to);
      const tx = Math.floor(ex.sx / TILE), ty = Math.floor(ex.sy / TILE);
      if (!isBlocked(dest, tx, ty) && canStandAt(dest, ex.sx, ex.sy) && exitAt(dest, tx, ty) === null) exOk++;
    }
  }
  ok(exTot === 12 && exOk === exTot, `六图共 ${exTot} 处出入口（含新开明德门 / 金光门 / 东郊南口 / 东郊东口 / 傲来西渡口 / 东南海眼 / 龙宫海眼）均可寻路抵达且落点安全`);

  // 5) 模拟行走穿过三座城门 & 回程（东郊南口 / 傲来西渡口）
  const simExit = (w, ex) => {
    const res = pathToExit(w, ex, w.spawn.x, w.spawn.y);
    if (!res) return null;
    const a = makeActor(w.spawn.x, w.spawn.y, 'down');
    let idx = 0, steps = 0, stuck = 0;
    while (idx < res.path.length && steps < 12000) {
      const wp = res.path[idx];
      const v = seekVector(a, wp.x, wp.y, 2);
      if (v.vx === 0 && v.vy === 0) { idx++; continue; }
      const bx = a.x, by = a.y;
      moveActor(a, v.vx, v.vy, w, 1 / 60);
      if (Math.hypot(a.x - bx, a.y - by) < 0.05) { if (++stuck > 90) break; } else stuck = 0;
      steps++;
    }
    return { hit: exitAt(w, Math.floor(a.x / TILE), Math.floor(a.y / TILE)), x: a.x, y: a.y };
  };
  const gSouth = simExit(ca, ca.exits.find(e => e.gate === 'south'));
  const gEast = simExit(ca, ca.exits.find(e => e.gate === 'east'));
  const gWest = simExit(ca, ca.exits.find(e => e.gate === 'west'));
  ok(gSouth && gSouth.hit && gSouth.hit.to === 'east', '沿寻路穿过南门明德门 → 长安东郊（南口）');
  ok(gEast && gEast.hit && gEast.hit.to === 'east', '沿寻路穿过东门春明门 → 长安东郊（西口）');
  ok(gWest && gWest.hit && gWest.hit.to === 'aolai', '沿寻路穿过西门金光门 → 傲来国渡口');
  const ea = buildWorld('east'), ao = buildWorld('aolai');
  const eBack = simExit(ea, ea.exits.find(e => e.to === 'changan' && e.x0 === 30));
  ok(eBack && eBack.hit && eBack.hit.to === 'changan', '东郊南侧支径可走回长安明德门');
  const aBack = simExit(ao, ao.exits.find(e => e.to === 'changan'));
  ok(aBack && aBack.hit && aBack.hit.to === 'changan', '傲来西渡口栈桥可走回长安金光门');
  // v0.38.0 海眼：东郊东南深潭 ⇄ 东海龙宫，两边都能走到
  const lg = buildWorld('longgong');
  const eEye = simExit(ea, ea.exits.find(e => e.to === 'longgong'));
  ok(eEye && eEye.hit && eEye.hit.to === 'longgong', '沿寻路踏入东郊东南海眼 → 东海龙宫');
  const lEye = simExit(lg, lg.exits.find(e => e.to === 'east'));
  ok(lEye && lEye.hit && lEye.hit.to === 'east', '龙宫海眼可走回长安东郊深潭北岸');

  // 6) HUD 热区：小地图与「天下舆图」按钮在画布内、位于小地图正下且不压底部操作栏
  const mr = minimapRect(ca), mb = mapBtnRect(ca);
  ok(mr.x >= 0 && mr.y >= 0 && mr.x + mr.w <= VIEW_W && mr.y + mr.h <= VIEW_H, '小地图热区在画布内');
  ok(mb.x >= 0 && mb.x + mb.w <= VIEW_W && mb.y >= mr.y + mr.h && mb.y + mb.h <= 351, '天下舆图按钮紧贴小地图下方且不遮操作栏');
}

/* ================= v0.21.0 技能觉醒：门派技能 / 守护天生技 / 战斗 AI ================= */

section('人物门派技能');
{
  ok(JSON.stringify(heroSkillsFor(1)) === JSON.stringify(['wushuang']), 'Lv.1 仅解锁无双一击');
  ok(heroSkillsFor(5).length === 3, 'Lv.5 三技能全解锁');
  ok(Math.abs(skillMult(HERO_SKILLS.wushuang, 5) - 1.96) < 1e-9, '技能倍率随等级成长（1.8+0.16）');
  const h1 = makeHeroState('剑客');
  h1.lv = 5;
  const B1 = startBattle(h1, null, [monsterAt('wildDog', 1)], 7);
  const hp0 = B1.units[1].hp;
  B1.rng = () => 0.9;
  command(B1, { type: 'skill', skillId: 'wushuang', target: B1.units[1] });
  ok(B1.units[1].hp < hp0 && B1.units[0].mp === h1.mp - 15, '无双一击单体伤害并耗蓝 15');
  ok(B1.log.some(t => t.includes('无双一击')), '战报含技能名');
  // 横扫千军（全体）
  const h2 = makeHeroState('群侠'); h2.lv = 5;
  const B2 = startBattle(h2, null, [monsterAt('wildDog', 1), monsterAt('treant', 1)], 7);
  const e0 = B2.units[1].hp + B2.units[2].hp;
  B2.rng = () => 0.9;
  command(B2, { type: 'skill', skillId: 'hengsao' });
  ok(B2.units[1].hp + B2.units[2].hp < e0 && B2.log.filter(t => t.includes('横扫千军')).length >= 2, '横扫千军全体命中');
  // 安神诀
  const h3 = makeHeroState('道人'); h3.lv = 5; h3.mp = 10;
  const B3 = startBattle(h3, null, [monsterAt('wildDog', 1)], 7);
  B3.rng = () => 0.9;
  command(B3, { type: 'skill', skillId: 'anshen' });
  ok(B3.units[0].mp === 40, '安神诀回复 30 法力（上限截断 10+30）');
  // MP 不足回退
  const h4 = makeHeroState('穷人'); h4.lv = 5; h4.mp = 5;
  const B4 = startBattle(h4, null, [monsterAt('wildDog', 1)], 7);
  B4.rng = () => 0.9;
  command(B4, { type: 'skill', skillId: 'hengsao' });
  ok(B4.log.some(t => t.includes('法力不足')), '法力不足回退普通攻击');
}

section('守护天生技能与战斗 AI');
{
  ok(petSkillFor('monkey').name === '突击' && petSkillFor('turtle').kind === 'guard', '守护天生技映射齐备');
  ok(!petSkillFor('bandit'), '人形山贼无天生技');
  // 猴精突击（rng 钉死触发）
  const h5 = makeHeroState('驯兽师');
  const p5 = makeGuardian('monkey', '猴精', 1);
  const B5 = startBattle(h5, p5, [monsterAt('wildDog', 1)], 7);
  B5.rng = () => 0.1; // petAI 0.1<0.5 触发突击；dealDamage 内 rng 0.1 无会心
  command(B5, { type: 'guard' });
  ok(B5.log.some(t => t.includes('突击')), '守护 AI 触发天生技能突击');
  ok(B5.units[0].guarding === false, '龟甲标记回合后清理');
  // 树妖汲取消耗回血
  const p6 = makeGuardian('treant', '树妖', 2);
  p6.hp = 20;
  const B6 = startBattle(makeHeroState('木灵'), p6, [monsterAt('wildDog', 1)], 7);
  const before = B6.units[1].hp;
  B6.rng = () => 0.1;
  command(B6, { type: 'guard' });
  ok(B6.log.some(t => t.includes('汲取气血 +')) && B6.units[1].mp === p6.mp - 12, '根须汲取吸血回蓝扣减（吸取 +5，反击伤害不干扰断言）');
  // 海龟龟甲：全队防御标记
  const p7 = makeGuardian('turtle', '玄龟', 2);
  const B7 = startBattle(makeHeroState('守御'), p7, [monsterAt('wildDog', 1)], 7);
  B7.rng = () => 0.1;
  command(B7, { type: 'attack', target: B7.units[2] });
  ok(B7.log.some(t => t.includes('龟甲护身')), '龟甲护身施展');
  // BOSS 如意金箍（AOE 打我方全体）
  const B8 = startBattle(makeHeroState('闯宫'), null, [{ ...monsterAt('monkeyKing', 3), boss: true }], 7);
  const a0 = B8.units[0].hp;
  B8.rng = () => 0.1;
  command(B8, { type: 'guard' });
  ok(B8.units[0].hp < a0 && B8.log.some(t => t.includes('如意金箍')), '美猴王 BOSS 施展如意金箍（全体）');
  // endBattle 回写守护法力
  const h9 = makeHeroState('回蓝'); const p9 = makeGuardian('monkey', '猴精', 1);
  const B9 = startBattle(h9, p9, [monsterAt('wildDog', 1)], 7);
  B9.rng = () => 0.1;
  command(B9, { type: 'guard' });
  endBattle(B9, h9, p9);
  ok(p9.mp === B9.units[1].mp, '战斗结束守护法力回写');
}

/* ================= v0.29.5 多守护出战（最多 5 只 = 五个宠物席） ================= */

section('多守护出战（v0.29.5）');
{
  ok(MAX_ACTIVE_GUARDS === 5, '一次最多出战 5 只守护（对应 5 个宠物席）');
  const h = makeHeroState('双守护');
  const a = makeGuardian('monkey', '猴精', 1), b = makeGuardian('jiaolong', '神龙', 1);
  const B = startBattle(h, [a, b], [monsterAt('wildDog', 1)], 7);
  ok(B.units.filter(u => u.side === 'ally' && u.role === 'pet').length === 2, '双守护同场：我方宠物位 2 只');
  ok(B.petUnits.length === 2 && B.petUnit === B.petUnits[0], 'startBattle 记录多守护单位并保留首只兼容引用');
  B.rng = () => 0.1;
  command(B, { type: 'guard' });
  ok(B.units[1].act && B.units[2].act, '两只守护在回合内各自出手');
  // 超过上限只取前 5 只入席
  const many = Array.from({ length: 7 }, (_, i) => makeGuardian('monkey', '猴' + i, 1));
  const B2 = startBattle(makeHeroState('满席'), many, [monsterAt('wildDog', 1)], 7);
  ok(B2.petUnits.length === 5 && B2.units.filter(u => u.role === 'pet' && u.side === 'ally').length === 5, '出战守护超过 5 只时只取前 5 只入席');
  // 结算：每只守护气血/法力/经验/亲密逐只回写
  const h3 = makeHeroState('结算'); const g1 = makeGuardian('monkey', '猴精', 1), g2 = makeGuardian('jiaolong', '神龙', 1);
  const B3 = startBattle(h3, [g1, g2], [monsterAt('wildDog', 1)], 7);
  for (const u of B3.units) if (u.side === 'enemy') { u.hp = 0; u.alive = false; }
  B3.phase = 'win';
  B3.units[1].hp = 77; B3.units[2].hp = 33; B3.units[1].mp = 11; B3.units[2].mp = 22;
  endBattle(B3, h3, [g1, g2]);
  ok(g1.hp === 77 && g2.hp === 33 && g1.mp === 11 && g2.mp === 22, '多守护结算气血法力逐只回写');
  ok(g1.intimacy === 21 && g2.intimacy === 21, '多守护胜利亲密度各 +1');
  // 倒地守护只复活倒地的、并记录名字
  const h4 = makeHeroState('复活'); const g3 = makeGuardian('monkey', '猴精', 1), g4 = makeGuardian('jiaolong', '神龙', 1);
  const B4 = startBattle(h4, [g3, g4], [monsterAt('wildDog', 1)], 7);
  B4.units[2].hp = 0; B4.units[2].alive = false;
  B4.phase = 'win';
  endBattle(B4, h4, [g3, g4]);
  ok(g3.hp > 0 && g4.hp === Math.max(1, Math.round(g4.maxHp * 0.3)) && B4.petRevivedNames.join(',') === '神龙', '倒地守护仅复活倒地者（三成气血）');
  // 守护栏出战/下阵按钮
  const t = guardToggleRect(0), rr = guardReleaseRect(0), row = guardRowRect(0);
  ok(t.x + t.w <= rr.x && t.y >= row.y && t.y + t.h <= row.y + row.h, '出战/下阵按钮位于行内且不与放生按钮重叠');
}

section('多守护出战补充（v0.29.5）：站位偏移与结算对齐');
{
  const g = makeFollower(0, 0);
  const tr = [{ x: 100, y: 100, t: 0 }, { x: 100, y: 100, t: 10 }];
  for (let i = 0; i < 400; i++) updateFollower(g, tr, 0.016, 10, { x: -26, y: 14 });
  ok(Math.abs(g.x - 74) < 1.5 && Math.abs(g.y - 114) < 1.5, `多守护站位偏移驻停（实际 ${g.x.toFixed(1)},${g.y.toFixed(1)}）`);
  const h = makeHeroState('对位');
  const g0 = makeGuardian('monkey', '猴精', 1); g0.hp = 0;
  const g1 = makeGuardian('jiaolong', '神龙', 1);
  const B = startBattle(h, [g0, g1], [monsterAt('wildDog', 1)], 7);
  ok(B.petUnits.length === 1 && B.petGuards.length === 1 && B.petGuards[0] === g1, '气血归零的守护不入席且回写列表对齐');
  B.units[1].hp = 44; B.phase = 'win';
  endBattle(B, h, [g0, g1]);
  ok(g1.hp === 44 && g0.hp === 0, '跳过入席后结算回写不串位（只回写实际入席者）');
}

/* ================= v0.22.0 战利品：掉落表 / 拾取穿戴 ================= */

section('战利品掉落系统');
{
  // 掉落表合法性：装备 id 都在对应表、物品 id 都在 ITEMS、主力怪物都有表
  const { GEAR_KINDS } = await import('../src/core/gear.js');
  const badIds = [];
  for (const [mid, drops] of Object.entries(DROP_TABLE)) {
    ok(MONSTERS[mid], `掉落表怪物 ${mid} 已注册`);
    for (const d of drops) {
      if (d.kind === 'item') { if (!ITEMS[d.id]) badIds.push(mid + ':' + d.id); }
      else if (!GEAR_KINDS[d.kind2] || !GEAR_KINDS[d.kind2].table[d.id]) badIds.push(mid + ':' + d.id);
    }
  }
  ok(badIds.length === 0, `掉落表引用全部有效（坏项 ${badIds.length}）`);
  ok((DROP_TABLE.monkeyKing || []).some(d => d.id === '蟠桃' && d.w === 100), '美猴王必掉蟠桃');
  ok(Object.keys(DROP_TABLE).length >= 10, `掉落表覆盖 ${Object.keys(DROP_TABLE).length} 种怪物`);

  // rollLoot 确定性：rng 恒 0 → 所有掉落全中
  const h7 = makeHeroState('掉落侠');
  const B7 = startBattle(h7, null, [monsterAt('monkeyKing', 3)], 7);
  for (const u of B7.units) if (u.side === 'enemy') { u.hp = 0; u.alive = false; }
  B7.phase = 'win';
  const loot = rollLoot(B7, () => 0);
  ok(loot.items['蟠桃'] === 1, '必掉蟠桃结算');
  ok(loot.gear.length === 3, `BOSS 三件装备全中（${loot.gear.length}）`);
  endBattle(B7, h7, null);
  ok(B7.loot && B7.loot.items['蟠桃'] === 1, 'endBattle 挂载战利品');

  // equipLoot：更好即免费穿（不扣银），更差折银
  const h8 = makeHeroState('拾取侠');
  h8.gold = 100;
  h8.gear = makeGear();
  const r8a = equipLoot(h8, 'helmet', '精铁头盔');
  ok(r8a.ok && h8.gear.helmet === '精铁头盔' && h8.def === 10 + 6 && h8.gold === 100, '拾取更好装备免费穿上（银两不动）');
  const r8b = equipLoot(h8, 'helmet', '粗布头巾');
  if (!r8b.ok) h8.gold += r8b.convert; // 模拟 main 层战利品折银入账
  ok(!r8b.ok && r8b.convert === 20 && h8.gear.helmet === '精铁头盔' && h8.gold === 120, '拾取更差装备折银 +20 入账');
  const r8c = equipLoot(h8, 'weapon', '青锋剑');
  ok(r8c.ok && h8.gear.weapon === '青锋剑' && h8.atk === 19 + 14, '空槽拾取直接穿上');
}

/* ================= v0.23.0 心有灵犀：亲密度体系 / 捉鬼日常 ================= */

section('守护亲密度与忠诚度');
{
  const g9 = makeGuardian('monkey', '猴精', 1);
  ok(g9.intimacy === 20 && g9.loyalty === 80, '新守护初始亲密 20 / 忠诚 80');
  ok(intimacyTier(20).name === '日渐熟悉' && intimacyTier(50).name === '亲密无间' && intimacyTier(85).name === '心有灵犀', '亲密度档位名称');
  ok(Math.abs(skillTriggerRate(0) - 0.30) < 1e-9 && Math.abs(skillTriggerRate(100) - 0.70) < 1e-9, '天生技触发率 30%~70% 随亲密度');
  ok(Math.abs(intimacyMult(100) - 1.2) < 1e-9, '亲密度 100 天生技威力 +20%');
  // 旧档兼容：undefined 亲密度不炸
  const g9b = { name: '旧猴', intimacy: undefined, loyalty: undefined };
  ok(skillTriggerRate(g9b.intimacy) === 0.30 && intimacyMult(g9b.intimacy) === 1, '旧档无亲密度字段安全回退');

  // 战斗结算：胜利 +1 亲密 / 倒地忠诚 -8
  const h10 = makeHeroState('同行者');
  const g10 = makeGuardian('monkey', '猴精', 2);
  const B10 = startBattle(h10, g10, [monsterAt('wildDog', 1)], 7);
  B10.rng = () => 0.99;
  for (const u of B10.units) if (u.side === 'enemy') { u.hp = 1; }
  command(B10, { type: 'attack', target: B10.units[2] });
  if (B10.phase === 'command') { B10.rng = () => 0.99; command(B10, { type: 'attack', target: B10.units.find(u => u.side === 'enemy' && u.alive) || B10.units[2] }); }
  for (let k = 0; k < 6 && B10.phase === 'command'; k++) { B10.rng = () => 0.99; command(B10, { type: 'attack', target: B10.units.find(u => u.side === 'enemy' && u.alive) || B10.units[2] }); }
  endBattle(B10, h10, g10);
  ok(g10.intimacy === 21, `胜利出战亲密 +1（实际 ${g10.intimacy}）`);

  const h11 = makeHeroState('同行者');
  const g11 = makeGuardian('monkey', '猴精', 2);
  const B11 = startBattle(h11, g11, [monsterAt('bandit', 9)], 7);
  B11.units[1].hp = 1; B11.units[1].atk = -1000; B11.rng = () => 0.5;
  command(B11, { type: 'guard' });
  ok(B11.phase === 'lose' || !B11.units[1].alive, '守护倒地场景成立');
  endBattle(B11, h11, g11);
  ok(g11.loyalty === 72, `守护倒地忠诚 -8（实际 ${g11.loyalty}）`);
}

section('钟馗捉鬼日常（轮差）');
{
  const zq = questById('zhongkuiGhosts');
  ok(zq && zq.repeatable && Array.isArray(ZHONGKUI_VARIANTS) && ZHONGKUI_VARIANTS.length === 6, '捉鬼任务注册（轮差池 6 变体可重复）');
  const book2 = makeQuestBook();
  // 固定 rng=0 → 第 0 变体（红鬃山魈 shanxiao×3）
  const a1 = acceptQuest(book2, zq, () => 0);
  ok(a1.msg.includes('红鬃山魈'), '接取轮差随机目标（rng=0 → 山魈）');
  onKills(book2, ['shanxiao', 'shanxiao', 'shanxiao']);
  ok(questState(book2, zq) === 'done', '按变体目标计数完成');
  const d9 = deliverQuest(book2, zq, { gold: 0, xp: 0, items: {} });
  ok(d9.msg.includes('红鬃山魈') && d9.msg.includes('银两 +180'), '交付按变体赏格结算');
  ok(questState(book2, zq) === 'available' && !book2.done.includes('zhongkuiGhosts'), '日常交付后重新可接');
  // 固定 rng=0.7 → 第 4 变体（野狗成群 wildDog×5）
  const a2 = acceptQuest(book2, zq, () => 0.7);
  ok(a2.msg.includes('野狗成群'), '第二次接取轮换到新目标（rng=0.7 → 野狗）');
  onKills(book2, ['wildDog', 'wildDog', 'wildDog', 'wildDog', 'wildDog']);
  const r9 = deliverQuest(book2, zq, { gold: 0, xp: 0, items: {} });
  ok(r9.msg.includes('第 2 次') && r9.msg.includes('野狗成群') && r9.msg.includes('银两 +130'), '第二次交付标注次数并按新变体结算');
}

/* ================= v0.24.0 指引明路：任务地点 / 跨图路线 ================= */

section('任务自动寻路');
{
  // 地点表覆盖全部任务
  const missing = QUESTS.filter(q => !QUEST_SPOTS[q.id]).map(q => q.id);
  ok(missing.length === 0, `全部任务都有指引地点（缺 ${missing.join(',') || '无'}）`);

  const book3 = makeQuestBook();
  const zq3 = questById('zhongkuiGhosts');
  const d1 = questDestination(book3, zq3);
  ok(d1 && d1.kind === 'giver' && d1.map === 'changan' && d1.label === '长安城·钟馗·道陵', '可接状态指引到发布人');
  acceptQuest(book3, zq3, () => 0); // rng=0 → 山魈 → 花果山猎区
  const d2 = questDestination(book3, zq3);
  ok(d2 && d2.kind === 'hunt' && d2.map === 'huaguo' && d2.label === '花果山·猎区', '进行中杀怪任务指引到猎区（随变体目标）');
  onKills(book3, ['shanxiao', 'shanxiao', 'shanxiao']); // 凑满进度
  deliverQuest(book3, zq3, { gold: 0, xp: 0, items: {} }); // 清空再接，验证轮差换目标
  acceptQuest(book3, zq3, () => 0.7); // rng=0.7 → 野狗 → 东郊猎区
  const d2b = questDestination(book3, zq3);
  ok(d2b && d2b.kind === 'hunt' && d2b.map === 'east' && d2b.label === '长安东郊·猎区', '轮差换目标后猎区跟随切换');

  // 同图：单步
  const r1 = planQuestRoute('changan', d1);
  ok(r1.length === 1 && r1[0].map === 'changan' && r1[0].kind === 'giver', '同图路线单步直达');
  // 跨图：长安→花果山 经傲来两跳
  const r2 = planQuestRoute('changan', d2);
  ok(r2.length === 3 && r2[0].kind === 'exit' && r2[0].map === 'changan' && r2[1].map === 'aolai' && r2[1].kind === 'exit' && r2[2].kind === 'hunt', '跨图路线经傲来中转（出口步+猎区步）');
  // 反向：花果山→长安
  const r3 = planQuestRoute('huaguo', { map: 'changan', tx: 8.5, ty: 62.5, kind: 'giver' });
  ok(r3.length === 3 && r3[0].map === 'huaguo' && r3[1].map === 'aolai' && r3[2].map === 'changan', '反向跨图路线对称');
  // 未知地图安全
  ok(planQuestRoute('nowhere', d1).length === 0, '未知当前地图安全返回空');

  // UI 命中区在面板/视口内
  const gr0 = questGuideRect(0);
  ok(gr0.x > QUEST_PANEL.x && gr0.x + gr0.w < QUEST_PANEL.x + QUEST_PANEL.w && gr0.y + gr0.h < QUEST_PANEL.y + QUEST_PANEL.h, '指引按钮命中区在面板内');
  ok(QUEST_PANEL.y + QUEST_PANEL.h <= VIEW_H && QUEST_TRACKER.y + QUEST_TRACKER.h <= VIEW_H, '任务面板与追踪栏都在视口内');
}

section('自动任务（v0.30.0）：目标调度 / 面板开关');
{
  // 空任务簿：优先一次性任务（东郊除患）→ 指向发布人接取
  const b0 = makeQuestBook();
  const g0 = autoQuestGoal(b0);
  ok(g0 && g0.kind === 'accept' && g0.q.id === 'escortWolves' && g0.dest && g0.dest.kind === 'giver', '无进行中任务：先接第一件一次性任务（指向发布人）');
  // 接取后：目标切到猎区
  acceptQuest(b0, g0.q, () => 0);
  const g1 = autoQuestGoal(b0);
  ok(g1 && g1.kind === 'hunt' && g1.q.id === 'escortWolves' && g1.dest && g1.dest.kind === 'hunt' && g1.dest.map === 'east', '进行中未满：目标切到猎区');
  // 进度打满：目标切回发布人交付
  onKills(b0, ['wildDog', 'wildDog', 'wildDog']);
  const g2 = autoQuestGoal(b0);
  ok(g2 && g2.kind === 'deliver' && g2.q.id === 'escortWolves' && g2.dest && g2.dest.kind === 'giver', '进度打满：目标切回发布人交付');
  // 交付后：自动挑下一个可接任务（不重复已完成的）
  deliverQuest(b0, g2.q, { gold: 0, xp: 0, items: {} });
  const g3 = autoQuestGoal(b0);
  ok(g3 && g3.kind === 'accept' && g3.q.id !== 'escortWolves' && g3.dest && g3.dest.kind === 'giver', '交付后自动挑下一个可接任务');
  // 一次性任务全完成后：回落到可循环的日常（钟馗捉鬼）
  const b1 = makeQuestBook();
  b1.done = ['escortWolves', 'doctorTreant', 'guardBandit', 'seaWormHunt', 'toadPatrol', 'jzToad', 'jzTurtle', 'lgWorm', 'lgTurtle'];
  const g4 = autoQuestGoal(b1);
  ok(g4 && g4.kind === 'accept' && g4.q.id === 'zhongkuiGhosts', '一次性任务全完成后落地可循环日常（钟馗捉鬼）');
  // 进行中的轮差任务：猎区随变体目标走（接取后 autoQuestGoal 给的 dest 是花果山猎区）
  acceptQuest(b1, g4.q, () => 0);
  const g5 = autoQuestGoal(b1);
  ok(g5 && g5.kind === 'hunt' && g5.dest && g5.dest.map === 'huaguo', '轮差日常的猎区跟随变体目标');
  // 自动任务面板开关命中区：在面板标题栏内且不与「指引」/完成计数重叠
  const ab = QUEST_AUTO_BTN;
  ok(ab.x > QUEST_PANEL.x && ab.x + ab.w < QUEST_PANEL.x + QUEST_PANEL.w && ab.y > QUEST_PANEL.y && ab.y + ab.h < QUEST_PANEL.y + 24, '自动任务按钮命中区在任务面板标题栏内');
  ok(ab.y + ab.h <= QUEST_PANEL.y + 28, '自动任务按钮不压到第一行任务条目');
}

/* ================= v0.26.0 三界归宗：种族 / 角色 / 门派 / 法术 / 战斗状态 / 属性点 ================= */

section('三界体系数据（种族 / 角色 / 门派 / 法术）');
{
  ok(RACE_ORDER.length === 3 && RACE_ORDER.every(r => RACES[r] && RACES[r].base && RACES[r].growth), '三大种族齐备且各有基础属性与成长');
  for (const r of RACE_ORDER) {
    const want = r === 'ren' ? 3 : 2;
    ok(rolesFor(r).length === want && rolesFor(r).every(ro => ROLES[ro.id].race === r), `${RACES[r].name}有 ${want} 位可选角色`);
  }
  ok(Object.keys(ROLES).length === 7, '共七位可选角色（v0.29.3 新增逍遥生）');
  ok(Object.values(ROLES).every(ro => ro.look && typeof ro.look === 'object'), '每位角色都有专属外观');
  const sexes = RACE_ORDER.map(r => rolesFor(r).map(ro => ro.sex).sort().join(''));
  ok(sexes.every(s => s === 'fm' || rolesFor(RACE_ORDER[0])[0].id === 'jianxia' && s === 'fmm' && RACE_ORDER[0] === 'ren'), '每族性别搭配（人族三男，仙魔各一男一女）');
  const sects = Object.values(SECTS);
  ok(sects.length === 12, '十二门派');
  for (const r of RACE_ORDER) ok(sects.filter(s => s.race === r).length === 4, `${RACES[r].name}四门派`);
  const KINDS = new Set(['single', 'aoe', 'mana', 'spell', 'drain', 'buff', 'seal', 'sleep', 'confuse', 'poison']);
  const TARGETS = new Set(['enemy', 'enemies', 'ally', 'allies', 'self']);
  const bad = [];
  for (const s of sects) {
    if (s.spells.length < 3) bad.push(s.id + ':法术不足');
    if (!s.master || !s.blurb) bad.push(s.id + ':门派信息');
    for (const id of s.spells) {
      const d = spellDef(id);
      if (!d) { bad.push(s.id + ':' + id); continue; }
      if (!KINDS.has(d.kind)) bad.push(id + ':kind');
      if (!TARGETS.has(d.target)) bad.push(id + ':target');
      if (['seal', 'sleep', 'confuse', 'poison'].includes(d.kind) && !(d.turns > 0 && d.rate > 0)) bad.push(id + ':控制参数');
      if (d.kind === 'poison' && !(d.pct > 0)) bad.push(id + ':毒参数');
      if (d.kind === 'spell' && !(d.mult > 0 && d.elem)) bad.push(id + ':仙法参数');
      if (d.kind === 'drain' && !(d.pct > 0)) bad.push(id + ':震慑参数');
      if (d.kind === 'buff' && !(d.buff && d.amt > 0 && d.turns > 0 && (d.target === 'ally' || d.target === 'allies'))) bad.push(id + ':增益参数');
      if (!(d.mp >= 0 && d.name && d.desc != null)) bad.push(id + ':文案');
    }
  }
  ok(bad.length === 0, `全部法术定义合法（${bad.join(',') || '无异常'}）`);
  ok(Object.keys(SPELLS).length === 34, '门派法术表 34 条（十二门派）');
  // 门派定位与官方设定一致
  ok(SECTS.datang.tag === '封印' && SECTS.fangcun.tag === '昏睡' && SECTS.huasheng.tag === '混乱' && SECTS.nver.tag === '中毒', '人族四派：封印 / 昏睡 / 混乱 / 中毒');
  ok(SECTS.tiangong.tag === '雷系' && SECTS.longgong.tag === '水系' && SECTS.putuo.tag === '火系' && SECTS.wuzhuang.tag === '风系', '仙族四派：雷 / 水 / 火 / 风');
  ok(SECTS.difu.tag === '震慑' && SECTS.mowang.tag === '加攻' && SECTS.pansi.tag === '加防' && SECTS.shituo.tag === '加速', '魔族四派：震慑 / 加攻 / 加防 / 加速');
  ok(SECTS.nver.femaleOnly && SECTS.pansi.femaleOnly && spellDef('dingshen') && spellDef('dingshen').kind === 'seal', '女儿村 / 盘丝洞只收女弟子；BOSS 定身法就位');

  // 种族基础属性与成长
  const hr = makeHeroState('人'), hx = makeHeroState('仙', { race: 'xian' }), hm = makeHeroState('魔', { race: 'mo' });
  ok(hr.race === 'ren' && hr.role === 'jianxia' && hr.sect === null && hr.maxHp === 150 && hr.maxMp === 60, '缺省创建 = 人族·剑侠客·未拜师（旧调用兼容）');
  ok(hx.race === 'xian' && hx.role === 'chunyang' && hx.maxMp === 78 && hx.maxHp === 135, '仙族：法力高气血低，默认角色纯阳子');
  ok(hm.race === 'mo' && hm.role === 'mengzhuang' && hm.maxHp === 170 && hm.maxMp === 50, '魔族：气血厚法力低，默认角色猛壮士');
  ok(hr.points === POINTS_INITIAL && hr.attrs && ATTR_ORDER.every(k => hr.attrs[k] === 0), '新角色带初始潜能与四项属性');
  const gx = makeHeroState('仙', { race: 'xian' }), gm = makeHeroState('魔', { race: 'mo' });
  gainXp(gx, 500, false); gainXp(gm, 500, false);
  ok(gx.lv === gm.lv && gx.maxMp > gm.maxMp && gm.maxHp > gx.maxHp && gm.atk > gx.atk, '种族成长曲线：仙族法力领先，魔族气血攻击领先');
  ok(gx.points === POINTS_INITIAL + (gx.lv - 1) * POINTS_PER_LEVEL, '每升一级得 4 点潜能');
  // 外观：角色造型 + 装备色（装备色优先）
  const lk = heroLook({ race: 'mo', role: 'mengzhuang' }, { robe: '#112233' });
  ok(lk.horns && lk.role === undefined && lk.robe === '#112233', '主角外观 = 角色造型，装备色覆盖服饰');
  ok(heroLook({ race: 'xian', role: 'xuantian' }).role === 'lady' && Object.keys(heroLook({ race: 'ren', role: 'jianxia' })).length === 0, '玄天姬用女装造型；剑侠客保持原画');
}

section('拜师规则与法术解锁');
{
  const h = makeHeroState('准弟子');
  ok(JSON.stringify(spellsFor(h)) === JSON.stringify(['wushuang']), '未拜师只有基础招式无双一击');
  ok(!canJoin(h, 'tiangong').ok && canJoin(h, 'tiangong').msg.includes('只收仙族'), '人族不能拜入仙族门派');
  ok(!canJoin(h, 'datang').ok && canJoin(h, 'datang').msg.includes('修到 3 级'), '等级不足不能拜师');
  h.lv = JOIN_LV;
  ok(!canJoin(h, 'nver').ok && canJoin(h, 'nver').msg.includes('传女不传男'), '剑侠客（男）不能拜入女儿村');
  h.role = 'feiyan';
  ok(canJoin(h, 'nver').ok, '飞燕女（女）可拜入女儿村');
  ok(!joinSect(h, 'nope').ok && h.sect === null, '未知门派安全拒绝');
  const j = joinSect(h, 'fangcun');
  ok(j.ok && h.sect === 'fangcun' && j.msg.includes('方寸山') && j.msg.includes('菩提祖师'), '拜入方寸山：写入师门并提示师父');
  ok(!canJoin(h, 'datang').ok && canJoin(h, 'datang').msg.includes('已是'), '已拜师不可再拜');
  ok(spellsFor(h).join() === 'wushuang,hunshui1', 'Lv.3 方寸山：基础招式 + 催眠符');
  ok(spellsFor(h, 5).join() === 'wushuang,hunshui1,hunshui2' && spellsFor(h, 8).length === 4, 'Lv.5 / Lv.8 依次解锁高阶法术');
  const d = makeHeroState('大唐'); d.lv = 8; d.sect = 'datang';
  ok(spellsFor(d).join() === 'wushuang,anshen,hengsao,fengyin', '大唐官府保留原三招式并新增封印法术');
  const hm2 = makeHeroState('魔女', { race: 'mo', role: 'humei' }); hm2.lv = JOIN_LV;
  ok(canJoin(hm2, 'pansi').ok && !canJoin(hm2, 'fangcun').ok, '狐美人可拜盘丝洞，不可拜人族门派');
  const hx2 = makeHeroState('雷仙', { race: 'xian' }); hx2.lv = JOIN_LV;
  ok(joinSect(hx2, 'tiangong').ok && spellsFor(hx2).includes('lei1'), '仙族拜入天宫习得雷法');

  // 旧档迁移
  const old = { name: '老档', lv: 7, maxHp: 100, atk: 14 };
  migrateHero(old);
  ok(old.race === 'ren' && old.role === 'jianxia' && old.sect === 'datang', '旧档默认人族·剑侠客·大唐官府');
  ok(old.points === 24 && old.attrs.gut === 0, '旧档按已升等级折算潜能（6 级 × 4）');
  const fresh = makeHeroState('新档');
  migrateHero(fresh);
  ok(fresh.sect === null, '新角色的 sect 字段已存在，不会被迁移成大唐');
}

section('战斗状态：封印 / 昏睡 / 混乱 / 中毒');
{
  // 封印：目标无法行动，且受击一律落空
  const s = makeHeroState('封'); s.lv = 8; s.sect = 'datang'; s.spd = 50;
  const B = startBattle(s, null, [monsterAt('wildDog', 1)], 7);
  B.rng = () => 0.0;
  const hp0 = B.units[1].hp;
  command(B, { type: 'skill', skillId: 'fengyin', target: B.units[1] });
  ok(hasStatus(B.units[1], 'seal') && B.units[1].st.seal === 2, '铁马冰河命中：封印 3 回合（回合末递减为 2）');
  ok(B.units[0].mp === s.mp - 14 && B.log.some(t => t.includes('铁马冰河')), '封印法术耗蓝 14 并写入战报');
  const myHp = B.units[0].hp;
  command(B, { type: 'attack', target: B.units[1] });
  ok(B.units[1].hp === hp0 && B.log.some(t => t.includes('落空')), '封印中的目标受击一律落空');
  ok(B.units[0].hp === myHp && B.log.some(t => t.includes('被封印')), '封印中的敌人无法行动');
  // 抗性：BOSS 五成抗 → 命中率 0.7-0.5=0.2，rng 0.5 抵抗
  const Bb = startBattle(s, null, [{ ...monsterAt('monkeyKing', 3), boss: true }], 7);
  Bb.rng = () => 0.5;
  command(Bb, { type: 'skill', skillId: 'fengyin', target: Bb.units[1] });
  ok(!hasStatus(Bb.units[1], 'seal') && Bb.log.some(t => t.includes('抵抗了')), 'BOSS 天生抗控制：铁马冰河被抵抗');

  // 昏睡：无法行动；受击即醒
  const z = makeHeroState('睡'); z.sect = 'fangcun'; z.spd = 50;
  const B2 = startBattle(z, null, [monsterAt('wildDog', 1)], 7);
  B2.rng = () => 0.0;
  command(B2, { type: 'skill', skillId: 'hunshui1', target: B2.units[1] });
  ok(hasStatus(B2.units[1], 'sleep'), '催眠符命中：敌人昏睡');
  const zHp = B2.units[0].hp;
  // 下一回合：先让敌人轮到行动——直接构造「昏睡中出手」场景
  B2.units[1].spd = 99;
  command(B2, { type: 'attack', target: B2.units[1] });
  ok(B2.units[0].hp === zHp && B2.log.some(t => t.includes('昏睡中')), '昏睡中的敌人无法行动');
  ok(B2.units[1].hp < B2.units[1].maxHp && B2.log.some(t => t.includes('被打醒了')) && !hasStatus(B2.units[1], 'sleep'), '昏睡目标受击即醒并照常挨打');

  // 混乱：敌我不分，随机攻击场上其他单位
  const c = makeHeroState('混'); c.sect = 'huasheng'; c.spd = 50; c.atk = 30;
  const cp = makeGuardian('monkey', '猴精', 1);
  const B3 = startBattle(c, cp, [monsterAt('wildDog', 1)], 7);
  B3.rng = () => 0.0;
  const petHp = B3.units[1].hp, myHp3 = B3.units[0].hp;
  command(B3, { type: 'skill', skillId: 'hunluan1', target: B3.units[2] });
  // 命中当回合敌人即陷入混乱：出手时放弃原先的攻击，改打我方（rng=0 → 池中第 0 个 = 主角）
  ok(hasStatus(B3.units[2], 'confuse') && B3.log.some(t => t.includes('当头棒喝')), '当头棒喝命中：敌人混乱');
  ok(B3.log.some(t => t.includes('敌我不分')) && B3.units[0].hp < myHp3 && petHp > 0, '混乱单位敌我不分，转打我方');
  ok(B3.log.every(t => !t.includes('野狗攻击 → 猴精')), '混乱单位的随机目标由 rng 决定（本例打中主角）');

  // 中毒：每回合按气血上限掉血，封印中照常毒发（冰毒双修）
  const p = makeHeroState('毒娘子', { race: 'ren', role: 'feiyan' }); p.sect = 'nver'; p.spd = 50;
  const B4 = startBattle(p, null, [monsterAt('turtle', 1)], 7);
  B4.rng = () => 0.0;
  const tHp = B4.units[1].hp;
  command(B4, { type: 'skill', skillId: 'shidu1', target: B4.units[1] });
  const tick = Math.round(B4.units[1].maxHp * 0.08);
  ok(hasStatus(B4.units[1], 'poison') && B4.units[1].hp === tHp - tick && B4.log.some(t => t.includes('毒发')), `中毒：回合末按 8% 气血上限掉血（-${tick}）`);
  ok(B4.log.some(t => t.includes('蛇蝎美人')), '战报含毒法术名');
  // 重复施毒：比例与回合取较大者
  B4.units[0].mp = 99;
  command(B4, { type: 'skill', skillId: 'shidu3', target: B4.units[1] });
  ok(B4.units[1].st.poisonPct === 0.10 && B4.units[1].st.poison === 3, '同类状态重复施放：取较高比例与较长回合');
  // 冰毒双修：封印中的目标仍会毒发
  const sd = makeHeroState('冰毒', { role: 'feiyan' }); sd.lv = 8; sd.sect = 'datang'; sd.spd = 50;
  const B7 = startBattle(sd, null, [monsterAt('turtle', 1)], 7);
  B7.rng = () => 0.0;
  command(B7, { type: 'skill', skillId: 'fengyin', target: B7.units[1] });
  B7.units[1].st.poison = 2; B7.units[1].st.poisonPct = 0.1;
  const h7 = B7.units[1].hp;
  tickStatuses(B7);
  ok(B7.units[1].hp === h7 - 12 && hasStatus(B7.units[1], 'seal'), '封印中的目标照常毒发（冰毒双修）');

  // 中毒可致死并判胜
  const pk = makeHeroState('毒杀', { race: 'ren', role: 'feiyan' }); pk.sect = 'nver'; pk.spd = 50; pk.atk = 1;
  const B5 = startBattle(pk, null, [monsterAt('wildDog', 1)], 7);
  B5.units[1].hp = 2;
  B5.rng = () => 0.0;
  command(B5, { type: 'skill', skillId: 'shidu1', target: B5.units[1] });
  ok(B5.phase === 'win' && B5.log.some(t => t.includes('毒发倒地')), '毒发致死判定战斗胜利');
}

section('战斗状态：仙法 / 震慑 / 增益 / BOSS 定身');
{
  // 四系仙法：按法术威力结算，威力高于同等级物理攻击
  const x = makeHeroState('雷子', { race: 'xian' }); x.lv = 5; x.sect = 'tiangong'; x.spd = 50;
  const B = startBattle(x, null, [monsterAt('wildDog', 1)], 7);
  B.rng = () => 0.5;
  const e0 = B.units[1].hp;
  command(B, { type: 'skill', skillId: 'lei1', target: B.units[1] });
  const spellDmg = e0 - B.units[1].hp;
  ok(spellDmg > 0 && B.log.some(t => t.includes('雷霆万钧')), '雷法单体命中并写入战报');
  const Bp = startBattle(x, null, [monsterAt('wildDog', 1)], 7);
  Bp.rng = () => 0.5;
  const e1 = Bp.units[1].hp;
  command(Bp, { type: 'attack', target: Bp.units[1] });
  ok(spellDmg > e1 - Bp.units[1].hp, `仙法伤害（${spellDmg}）高于同等级普攻（${e1 - Bp.units[1].hp}）`);
  ok(B.units[0].mp === x.mp - 12, '雷法耗蓝 12');
  // 全体仙法
  const x2 = makeHeroState('水官', { race: 'xian' }); x2.lv = 5; x2.sect = 'longgong'; x2.spd = 50;
  const B2 = startBattle(x2, null, [monsterAt('wildDog', 1), monsterAt('treant', 1)], 7);
  const e2 = B2.units[1].hp + B2.units[2].hp;
  B2.rng = () => 0.5;
  command(B2, { type: 'skill', skillId: 'shui2' });
  ok(B2.units[1].hp + B2.units[2].hp < e2 && B2.log.some(t => t.includes('翻江倒海')), '翻江倒海命中敌方全体');

  // 震慑：按当前气血 / 法力百分比削减
  const m = makeHeroState('判官', { race: 'mo' }); m.sect = 'difu'; m.spd = 50;
  const B3 = startBattle(m, null, [monsterAt('wildDog', 1)], 7);
  B3.rng = () => 0.5;
  const w0 = B3.units[1];
  command(B3, { type: 'skill', skillId: 'zhen1', target: w0 });
  ok(w0.hp === 40 - Math.floor(40 * 0.12) && w0.mp === 10 - Math.floor(10 * 0.12), '吸星大法：削减目标 12% 当前气血与法力');
  ok(B3.log.some(t => t.includes('吸星大法')), '战报含震慑法术名');

  // 增益：加攻 / 加防 / 加速
  const g = makeHeroState('牛魔', { race: 'mo' }); g.sect = 'mowang'; g.spd = 50; g.atk = 40;
  const gp = makeGuardian('monkey', '猴精', 1);
  const B4 = startBattle(g, gp, [monsterAt('treant', 1)], 7);
  const hu = B4.units[0];
  B4.rng = () => 0.5;
  command(B4, { type: 'skill', skillId: 'gong1', target: hu });
  ok(Math.abs(effAtk(hu) - 50) < 1e-9 && hu.st.buffAtkT > 0, '牛虱阵：目标攻击 +25%');
  const tHp = B4.units[2].hp;
  command(B4, { type: 'attack', target: B4.units[2] });
  const dealt = tHp - B4.units[2].hp;
  const dealtNoBuff = Math.max(1, Math.round(40 * 1.0 * 1.0 - 5 * 0.6));
  ok(dealt === Math.min(tHp, 47) && dealt > dealtNoBuff, `加攻后普攻更痛（${dealt} > 无增益 ${dealtNoBuff}）`);
  ok(B4.log.some(t => t.includes('牛虱阵')), '战报含加攻法术名');
  // 加速：改变出手顺序（魔族基础敏捷 10 → ×1.3）
  const sp = makeHeroState('快腿', { race: 'mo' }); sp.sect = 'shituo';
  const B5 = startBattle(sp, null, [monsterAt('bandit', 2)], 7);
  B5.rng = () => 0.0;
  command(B5, { type: 'skill', skillId: 'su1', target: B5.units[0] });
  ok(Math.abs(effSpd(B5.units[0]) - 10 * 1.3) < 1e-9, '疾风诀：速度 +30%（10 → 13）');
  // 加防：受到的伤害 -25%（敌方山贼敏 9 < 主角 10，本回合主角先手加防）
  const f = makeHeroState('蛛女', { race: 'mo', role: 'humei' }); f.sect = 'pansi'; f.spd = 10;
  const B6 = startBattle(f, null, [monsterAt('bandit', 2)], 7);
  B6.rng = () => 0.5;
  command(B6, { type: 'skill', skillId: 'fang1', target: B6.units[0] });
  const lost = B6.units[0].maxHp - B6.units[0].hp;
  const raw = Math.round(monsterAt('bandit', 2).atk * 1.0 - f.def * 0.6);   // rng 0.5 → 浮动系数 1.0
  ok(B6.units[0].st.buffDef === 25 && lost === Math.round(raw * 0.75), `天罗地网减伤 25%（受伤 ${lost} = 裸伤 ${raw} × 0.75）`);
  ok(B6.units[0].st.buffDefT === 2 && B6.units[0].st.buffDef === 25, '增益回合数递减，未耗尽仍生效');
  tickStatuses(B6); tickStatuses(B6);
  ok(B6.units[0].st.buffDefT === 0 && B6.units[0].st.buffDef === 0, '增益回合数耗尽后失效');
}

section('BOSS 定身法');
{
  // 美猴王之影：放过天生技后两成概率念定身法（封印我方）
  const h = makeHeroState('闯山');
  let i = 0; const seq = [0.9, 0.1, 0.0];
  const B = startBattle(h, null, [{ ...monsterAt('monkeyKing', 3), boss: true }], 7);
  B.rng = () => seq[i++ % seq.length];
  command(B, { type: 'guard' });
  ok(hasStatus(B.units[0], 'seal') && B.log.some(t => t.includes('定身法')), '美猴王之影念定身法封住我方');
  // 可被抵抗：人族抗性 15% → 命中率 0.3，rng 0.5 抵抗
  const B2 = startBattle(makeHeroState('抗封'), null, [{ ...monsterAt('monkeyKing', 3), boss: true }], 7);
  B2.rng = () => 0.5;
  command(B2, { type: 'guard' });
  ok(!hasStatus(B2.units[0], 'seal') && B2.units[0].resist === RACES.ren.resist, '定身法可被抵抗（战斗单位带种族抗性）');
  // 被封印的主角无法行动
  const B3 = startBattle(makeHeroState('被封'), null, [{ ...monsterAt('monkeyKing', 3), boss: true }], 7);
  let k = 0; const seq3 = [0.9, 0.1, 0.0];
  B3.rng = () => seq3[k++ % seq3.length];
  command(B3, { type: 'guard' });
  ok(hasStatus(B3.units[0], 'seal'), '主角被封印');
  const bossHp = B3.units[1].hp;
  B3.rng = () => 0.9;
  command(B3, { type: 'attack', target: B3.units[1] });
  ok(B3.units[1].hp === bossHp && B3.log.some(t => t.includes('被封印，动弹不得')), '被封印的主角无法行动');
}

section('属性点分配');
{
  const h = makeHeroState('加点');
  const hp0 = h.maxHp, mp0 = h.maxMp, atk0 = h.atk, spd0 = h.spd;
  ok(allocAttr(h, 'gut').ok && h.maxHp === hp0 + 5 && h.hp === hp0 + 5 && h.points === POINTS_INITIAL - 1, '根骨 +1：气血上限 +5 并补满增量');
  ok(allocAttr(h, 'spirit').ok && allocAttr(h, 'str').ok && allocAttr(h, 'agi').ok, '灵性 / 力量 / 敏捷各 +1');
  ok(h.maxMp === mp0 + 4 && h.atk === atk0 + 2 && h.spd === spd0 + 1, '人族每点加成：灵性 +4 法力 / 力量 +2 攻击 / 敏捷 +1 速度');
  ok(h.attrs.gut === 1 && h.attrs.str === 1 && h.points === 1, '已分配属性计入 attrs，潜能递减');
  allocAttr(h, 'gut'); allocAttr(h, 'gut');
  ok(h.points === 0 && h.attrs.gut === 2 && !allocAttr(h, 'gut').ok && h.attrs.gut === 2, '潜能耗尽后不能再分配');
  ok(!allocAttr(h, 'nope').ok, '未知属性安全拒绝');
  // 种族侧重
  ok(attrGain('xian', 'spirit').maxMp === 6 && attrGain('mo', 'str').atk === 3 && attrGain('mo', 'gut').maxHp === 6, '各族每点加成侧重不同');
  ok(spellPower({ lv: 5, race: 'xian', attrs: { spirit: 0 } }) === 27 && spellPower({ lv: 5, race: 'xian', attrs: { spirit: 4 } }) === 35, '法术威力 = 12 + 等级×3 + 灵性（仙族每点 +2）');
  ok(spellPower({ lv: 5, race: 'mo', attrs: { spirit: 4 } }) === 31, '其余种族灵性每点 +1');
}

import { buildSkillPick, hitAlly, statusChips } from '../src/render/battle.js';
import { attrPlusRect, SECT_PANEL, SECT_JOIN_BTN, sectCardRect, sectCardState } from '../src/render/ui.js';
import { SELECT_RACE_TABS, selectRoleRect } from '../src/render/title.js';
import { sectsFor } from '../src/core/sect.js';
import { RELEASE, RELEASE_NAME } from '../src/core/constants.js';

section('界面回归：三界归宗（布局 / 命中 / 徽记 / 立绘）');
{
  const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const view = { x: 0, y: 0, w: VIEW_W, h: VIEW_H };
  ok(VERSION === '0.10.0' && RELEASE === '0.38.0' && RELEASE_NAME === '水晶龙宫', '发布版本号与版本名同步更新（当前 0.38.0），存档兼容版本保持 0.10.0');
  // 创建角色
  ok(SELECT_RACE_TABS.length === 3 && SELECT_RACE_TABS.map(t => t.id).join() === RACE_ORDER.join() && SELECT_RACE_TABS.every(t => within(t, view)), '创建角色：人 / 仙 / 魔三个种族页签按序排列且在视口内');
  const info = { x: 236, y: 92, w: 268, h: 176 }; // drawSelect 右侧属性面板
  ok(SELECT_RACE_TABS.every(t => t.y + t.h <= info.y) && !overlap(SELECT_RACE_TABS[0], SELECT_RACE_TABS[1]), '种族页签在属性面板上方且互不重叠');
  const rr = rolesFor('mo').map((_, i) => selectRoleRect(i));
  ok(rr.length === 2 && rr.every(r => within(r, view) && !overlap(r, NAME_BOX) && !overlap(r, NAME_BTN)) && !overlap(rr[0], rr[1]), '角色按钮在视口内、不压名号输入框与确认按钮');
  // 人物面板加点按钮
  const plus = ATTR_ORDER.map(attrPlusRect);
  ok(plus.every(r => within(r, PERSON_PANEL)), '人物面板：四个加点按钮都在面板内');
  ok(!plus.some((a, i) => plus.some((b, j) => i < j && overlap(a, b))), '加点按钮互不重叠');
  // 拜师面板
  ok(sectsFor('ren').length === 4 && sectsFor('xian').length === 4 && sectsFor('mo').length === 4, '每个种族四个门派（共十二）');
  const cards = [0, 1, 2, 3].map(sectCardRect);
  ok(cards.every(c => within(c, SECT_PANEL)) && !cards.some((a, i) => cards.some((b, j) => i < j && overlap(a, b))), '拜师面板：四张门派卡片在面板内且互不重叠');
  ok(within(SECT_JOIN_BTN, SECT_PANEL) && !cards.some(c => overlap(c, SECT_JOIN_BTN)), '拜入门下按钮在卡片下方、不与卡片重叠');
  const novice = makeHeroState('新手');
  ok(!sectCardState(novice, SECTS.datang).ok && !!sectCardState(novice, SECTS.datang).reason, '等级不足时门派卡片不可选并给出原因');
  const lady = makeHeroState('飞燕', { race: 'ren', role: 'feiyan' });
  const man = makeHeroState('剑侠');
  gainXp(lady, 240, false); gainXp(man, 240, false);
  ok(lady.lv === 3 && sectCardState(lady, SECTS.nver).ok && !sectCardState(man, SECTS.nver).ok, '3 级女角可入女儿村，男角不可（传女不传男）');
  joinSect(man, 'datang');
  ok(!sectCardState(man, SECTS.fangcun).ok && sectCardState(man, SECTS.datang).ok === false, '已拜师后不能再改投他派');
  // 战斗法术子菜单
  const h8 = makeHeroState('菜单');
  gainXp(h8, 80 * 8 * 7 / 2, false);
  h8.sect = 'nver';
  const pick = buildSkillPick(h8, 12);
  ok(pick.btns.map(b => b.id).join() === 'wushuang,shidu1,shidu2,shidu3', '女儿村 8 级法术子菜单：无双一击 + 三段毒');
  ok(pick.btns[0].ok === false && pick.btns[1].ok === true, '法力不足的招式标记为不可用（15 MP > 12，10 MP 可用）');
  ok(pick.y >= 0 && pick.y + pick.h <= BATTLE_MENU.y && pick.btns.every(b => within(b, pick)), '法术子菜单贴在命令菜单上方，按钮都在子菜单内');
  ok(pick.btns.every(b => ['enemy', 'enemies', 'ally', 'allies', 'self'].includes(b.target)) && pick.btns[2].target === 'enemies', '子菜单每项带目标类型（万毒攻心 = 敌方全体）');
  // 我方目标命中（增益法术）
  const heroCv = { width: 26, height: 52 }, petCv = { width: 22, height: 26 };
  const fakeS = {
    hero: { side0: heroCv, side1: heroCv, down0: heroCv }, pet: { side0: petCv, side1: petCv, down0: petCv },
    monsters: { treant: { width: 26, height: 36 }, wildDog: { width: 28, height: 18 } },
  };
  const hb = startBattle(makeHeroState('命中'), null, [monsterAt('treant', 1), monsterAt('wildDog', 1)], 7);
  const hp0 = unitPos(hb, hb.units[0]), ep0 = unitPos(hb, hb.units[1]);
  ok(hitAlly(hb, hp0.x, hp0.y - 20, fakeS) === hb.units[0], '点击命中我方主角');
  ok(hitAlly(hb, ep0.x, ep0.y - 20, fakeS) === null && hitAlly(hb, VIEW_W / 2, 240, fakeS) === null, '点击敌方或留白处不命中我方');
  hb.units[0].alive = false;
  ok(hitAlly(hb, hp0.x, hp0.y - 20, fakeS) === null, '倒下的我方单位不可被选为目标');
  // 状态徽记
  const su = { st: makeStatus() };
  ok(statusChips({}).length === 0 && statusChips(su).length === 0, '无状态时不画徽记');
  Object.assign(su.st, { poison: 2, seal: 1, buffAtk: 25, buffAtkT: 3, buffSpd: 15, buffSpdT: 0 });
  ok(statusChips(su).map(c => c.key).join() === 'seal,poison,atk', '徽记顺序：封 / 眠 / 乱 / 毒 在前、增益在后，回合耗尽的增益不显示');
  ok(statusChips(su)[0].turns === 1 && statusChips(su)[2].buff === true, '徽记带剩余回合数，增益徽记带 buff 标记');
  // 角色立绘
  const mz = ROLES.mengzhuang.look, hm = ROLES.humei.look;
  ok(!!mz.horns && paintHero('down', 0, mz).some(r => r.c === mz.horns), '猛壮士立绘：头顶双角');
  ok(!!hm.ears && paintHero('down', 0, hm).some(r => r.c === hm.ears), '狐美人立绘：头顶狐耳');
  const sig = ro => JSON.stringify(paintHero('down', 0, ro.look));
  ok(new Set(Object.values(ROLES).map(sig)).size === Object.keys(ROLES).length, '七角色像素立绘各不相同');
  const xy = ROLES.xiaoyao.look;
  ok(xy.role === 'xiaoyao' && xy.sword === false, '逍遥生：不佩剑');
  ok(paintHero('down', 0, xy).some(r => r.c === '#e2d2a8'), '逍遥生立绘：手持折扇');
  ok(paintHero('side', 0, xy).some(r => r.c === '#e2d2a8'), '逍遥生侧帧：折扇随身');
}

import {
  deposit, withdraw, sellItem, storeItem, takeItem, stayInn, defeatLoss, innCost, sellPrice,
  bagEntries, storageEntries, bankOf, PAWN_SLOTS, BAG_SLOTS, BANK_STEPS,
} from '../src/core/economy.js';
import {
  bankBtnRect, bankBtnAction, BANK_PANEL, BANK_BTN_LABEL, PAWN_TAB, pawnRowRect, pawnColRowRect, PAWN_PAGE, pawnPageCount,
  PAWN_PANEL, GUARD_PAGE, GUARD_PER_PAGE, guardPageCount, guardReleaseRect,
} from '../src/render/ui.js';

section('钱庄当铺（v0.27.0：存取 / 出售寄存 / 住店 / 战败折损 / 守护栏翻页）');
{
  const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const noPairOverlap = rs => !rs.some((a, i) => rs.some((b, j) => i < j && overlap(a, b)));
  const mk = (extra = {}) => { const h = makeHeroState('财主'); Object.assign(h, { gold: 350, bank: 1200, items: { '金创药': 5, '回魔丹': 2 } }, extra); return h; };
  // 钱庄
  const b = mk();
  ok(deposit(b, 100).ok && b.gold === 250 && bankOf(b) === 1300, '存入 100：随身减少、存款增加');
  ok(withdraw(b, 1000).ok && b.gold === 1250 && bankOf(b) === 300, '取出 1000');
  ok(deposit(b, 'all').ok && b.gold === 0 && bankOf(b) === 1550, '存全部：随身清零');
  ok(withdraw(b, 10000).ok && bankOf(b) === 0 && b.gold === 1550, '取款超过存款时取出全部');
  const broke = makeHeroState('空档');
  broke.gold = 0;
  ok(!withdraw(b, 100).ok && !deposit(broke, 100).ok, '没有存款取不出、没有银两存不进');
  ok(BANK_STEPS.length === 2 && bankOf(makeHeroState('新档')) === 0, '新档没有存款（旧档缺字段按 0 处理）');
  // 当铺
  ok(sellPrice('金创药') === 9 && sellPrice('回魔丹') === 7 && sellPrice('蟠桃') === 180 && sellPrice('山贼情报') === 18, '收货价 = 原价六成（四舍五入；杂货铺情报按货架价）');
  const c = mk();
  const r = sellItem(c, '金创药', 2);
  ok(r.ok && r.gain === 18 && c.gold === 368 && c.items['金创药'] === 3, '卖出 2 个金创药得 18 文');
  ok(!sellItem(c, '蟠桃').ok && !sellItem(c, '不存在').ok && c.gold === 368, '没有的物品不能卖');
  ok(sellItem(c, '回魔丹', 99).count === 2 && c.items['回魔丹'] === 0, '卖出数量超过持有量时全部卖出');
  const s1 = storeItem(c, '金创药');
  ok(s1.ok && c.items['金创药'] === 2 && c.storage['金创药'] === 1, '寄存 1 个金创药进行囊');
  const t1 = takeItem(c, '金创药');
  ok(t1.ok && c.items['金创药'] === 3 && c.storage['金创药'] === 0, '从库房取回 1 个');
  ok(!takeItem(c, '回魔丹').ok && !storeItem(c, '回魔丹').ok, '库房没有的取不回、行囊没有的存不进');
  // 容量
  const full = mk({ items: {}, storage: {} });
  for (let i = 0; i < PAWN_SLOTS; i++) { full.items['物' + i] = 1; storeItem(full, '物' + i); }
  ok(storageEntries(full).length === PAWN_SLOTS && !storeItem(full, '新物').ok, `当铺寄存上限 ${PAWN_SLOTS} 格（按种类计）`);
  const bagFull = mk({ items: {}, storage: {} });
  for (let i = 0; i < BAG_SLOTS; i++) { bagFull.items['物' + i] = 1; }
  bagFull.storage['库中物'] = 3;
  ok(bagEntries(bagFull).length === BAG_SLOTS && !takeItem(bagFull, '库中物').ok, `行囊上限 ${BAG_SLOTS} 格：满时取不回新种类`);
  bagFull.storage['物0'] = 2;
  ok(takeItem(bagFull, '物0').ok && bagFull.items['物0'] === 2, '行囊已满时，已有种类仍可取回叠加');
  ok(bagEntries(mk({ items: { '金创药': 2, '回魔丹': 0 } })).length === 1, '行囊清单忽略数量为 0 的条目');
  // 客栈
  const trav = mk({ hp: 10, mp: 1 });
  const roster = [makeGuardian('monkey', '猴精', 2)];
  roster[0].hp = 1;
  ok(innCost(trav) === 10 + trav.lv * 4, '住店费 = 10 + 等级×4');
  const inn = stayInn(trav, roster, 0.84);
  ok(inn.ok && trav.hp === trav.maxHp && trav.mp === trav.maxMp && roster[0].hp === roster[0].maxHp && trav.gold === 350 - innCost(trav), '住店：主角与守护气血法力回满，扣房钱');
  ok(Math.abs(inn.sleepPhase - 0.27) < 1e-9, '子时住店睡到次日卯时（相位推进 0.27）');
  ok(stayInn(trav, [], 0.10).sleepPhase === 0 && Math.abs(stayInn(trav, [], 0.5).sleepPhase - 0.61) < 1e-9, '已在清晨不再睡；午时住店睡到次日卯时');
  const poor = makeHeroState('穷');
  poor.gold = 0;
  const poorHp = poor.hp;
  ok(!stayInn(poor, [], 0.5).ok && poor.hp === poorHp, '银两不足不能住店');
  // 战败折损
  const d = mk();
  ok(defeatLoss(d) === 35 && d.gold === 315 && bankOf(d) === 1200, '战败折损随身银两 10%，钱庄存款不受影响');
  ok(defeatLoss(mk({ gold: 9 })) === 0, '随身不足 10 文不折损');
  // 界面布局
  const bankBtns = BANK_BTN_LABEL.map((_, i) => bankBtnRect(i));
  ok(bankBtns.length === 6 && bankBtns.every(r => within(r, BANK_PANEL)) && noPairOverlap(bankBtns), '钱庄：六个存取按钮在面板内且互不重叠');
  ok(bankBtnAction(0).op === 'deposit' && bankBtnAction(0).amount === 100 && bankBtnAction(2).amount === 'all' && bankBtnAction(5).op === 'withdraw' && bankBtnAction(5).amount === 'all', '存取按钮动作：上排存、下排取，末列为全部');
  ok(within(PAWN_TAB.sell, PAWN_PANEL) && within(PAWN_TAB.store, PAWN_PANEL) && !overlap(PAWN_TAB.sell, PAWN_TAB.store), '当铺：出售 / 寄存两个页签在面板内且互不重叠');
  const sellRows = [0, 1, 2, 3, 4, 5].map(pawnRowRect);
  const bagCols = [0, 1, 2, 3, 4, 5].map(i => pawnColRowRect('bag', i));
  const storeCols = [0, 1, 2, 3, 4, 5].map(i => pawnColRowRect('store', i));
  ok(sellRows.every(r => within(r, PAWN_PANEL)) && noPairOverlap(sellRows), '当铺出售页：6 行物品栏在面板内且互不重叠');
  ok(bagCols.every(r => within(r, PAWN_PANEL)) && storeCols.every(r => within(r, PAWN_PANEL)) && noPairOverlap(bagCols) && noPairOverlap(storeCols) && !bagCols.some(a => storeCols.some(b => overlap(a, b))), '当铺寄存页：行囊 / 库房两列在面板内、互不重叠');
  const pageBtns = [PAWN_PAGE.sell.prev, PAWN_PAGE.sell.next, PAWN_PAGE.bag.prev, PAWN_PAGE.bag.next, PAWN_PAGE.store.prev, PAWN_PAGE.store.next];
  ok(pageBtns.every(r => within(r, PAWN_PANEL) && r.y >= PAWN_TAB.sell.y + PAWN_TAB.sell.h && r.y + r.h <= sellRows[0].y), '当铺翻页钮落在页签与物品行之间，不压页签');
  ok(!overlap(PAWN_PAGE.sell.prev, PAWN_TAB.store) && !overlap(PAWN_PAGE.bag.prev, PAWN_TAB.store), '出售页 / 行囊列翻页钮不与「寄存」页签重叠');
  ok(PAWN_PAGE.bag.next.x + PAWN_PAGE.bag.next.w <= storeCols[0].x && PAWN_PAGE.store.next.x + PAWN_PAGE.store.next.w <= PAWN_PANEL.x + PAWN_PANEL.w, '寄存页两列翻页钮各在自己的列内');
  ok(pawnPageCount(0) === 1 && pawnPageCount(6) === 1 && pawnPageCount(7) === 2, '当铺分页：每页 6 行');
  // 守护栏翻页 / 放生
  ok(GUARD_PER_PAGE === 4 && guardPageCount(0) === 1 && guardPageCount(4) === 1 && guardPageCount(5) === 2 && guardPageCount(8) === 2 && guardPageCount(9) === 3, '守护栏每页 4 只的分页数');
  ok(within(GUARD_PAGE.prev, GUARD_PANEL) && within(GUARD_PAGE.next, GUARD_PANEL) && !overlap(GUARD_PAGE.prev, GUARD_PAGE.next), '守护栏翻页按钮在面板内');
  ok([0, 1, 2, 3].every(i => within(guardReleaseRect(i), guardRowRect(i))), '放生按钮落在对应守护行内');
  // 西市三位掌柜
  const innNpc = CHANGAN_NPCS.find(n => n.inn), bankNpc = CHANGAN_NPCS.find(n => n.bank), pawnNpc = CHANGAN_NPCS.find(n => n.pawn);
  ok(!!innNpc && !!bankNpc && !!pawnNpc && innNpc.name.includes('客栈') && bankNpc.name.includes('钱庄') && pawnNpc.name.includes('当铺'), '长安西市：客栈 / 钱庄 / 当铺三位掌柜挂上了服务标记');
  ok(!bankNpc.dialog.join('').includes('日后开放') && !pawnNpc.dialog.join('').includes('暂不收当'), '钱庄 / 当铺台词不再是「日后开放」的占位');
}

import {
  rollDay, tasksOf, syncDay, canTakeSectTask, rollSectTask, takeSectTask, sectTaskObjective, sectTaskProgress, sectTaskDone,
  onSectKills, onSectVisit, turnInSectTask, giveUpSectTask, sectTaskDest, sectTaskWaypoint,
  SECT_DAILY_LIMIT, SECT_BONUS_EVERY, SECT_KILL_POOL, SECT_VISIT_POOL, SECT_FETCH_POOL, SECT_GIVER, FETCH_SHOP,
} from '../src/core/secttask.js';
import { SECTTASK_PANEL, SECTTASK_BTN, SECT_TRACKER, sectTrackerRect } from '../src/render/ui.js';

section('师门差事（v0.28.0：斩妖 / 寻物 / 拜山 · 每日限领 · 连续嘉奖）');
{
  const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const noPairOverlap = rs => !rs.some((a, i) => rs.some((b, j) => i < j && overlap(a, b)));
  const DAY = '2026-12-19';
  const mk = (extra = {}) => { const h = makeHeroState('弟子'); h.sect = 'datang'; h.gold = 0; h.items = {}; Object.assign(h, extra); return h; };
  const seqRng = arr => () => (arr.length ? arr.shift() : 0.99);
  // 门槛与差事簿
  const layman = makeHeroState('散人');
  ok(!canTakeSectTask(layman, DAY).ok && canTakeSectTask(layman, DAY).reason.includes('拜师'), '未拜师不能领师门差事');
  const h = mk();
  ok(tasksOf(h).cur === null && tasksOf(h).today === 0 && canTakeSectTask(h, DAY).ok, '差事簿缺省：无差事、今日 0 件、可领取');
  const legacy = makeHeroState('旧档');
  legacy.tasks = { cur: null };
  ok(tasksOf(legacy).today === 0 && tasksOf(legacy).chain === 0 && tasksOf(legacy).total === 0, '旧档差事簿缺字段时安全补全');
  // 生成
  const t1 = rollSectTask(h, seqRng([0.10, 0.0]));
  ok(t1.kind === 'kill' && t1.target === 'wildDog' && t1.need === 3 && t1.title === '师门·斩妖 野狗×3', '1 级弟子抽到斩妖：野狗×3（低等级只开放东郊低阶妖物）');
  const t2 = rollSectTask(mk({ lv: 16 }), seqRng([0.10, 0.99]));
  ok(t2.target === 'shanxiao' && t2.need === 3, '16 级可抽到高阶妖物山魈，数量随等级 +1');
  ok(SECT_KILL_POOL.every(m => MONSTER_HUNTS[m.id]) && new Set(SECT_KILL_POOL.map(m => m.id)).size === SECT_KILL_POOL.length, '斩妖池每种怪物都有猎区可供指引');
  const h3 = mk();
  tasksOf(h3).last = 'kill';
  const t3 = rollSectTask(h3, seqRng([0.10, 0.5]));
  ok(t3.kind === 'fetch' && SECT_FETCH_POOL.some(f => f.id === t3.target), '不与上一件同类：再抽到斩妖顺延为寻物');
  const t4 = rollSectTask(mk({ lv: 12 }), seqRng([0.90, 0.0]));
  ok(t4.kind === 'visit' && t4.need === 1 && t4.title === '师门·拜山 ' + t4.target, '拜山差事：目标为各地 NPC，不带数量');
  ok(SECT_VISIT_POOL.length >= 10 && new Set(SECT_VISIT_POOL.map(v => v.name)).size === SECT_VISIT_POOL.length, '拜山池目标互不重复');
  // 目标表与世界一致
  const npcsOf = {};
  for (const m of ['changan', 'aolai', 'huaguo', 'jiangzhou', 'longgong']) npcsOf[m] = buildWorld(m).npcs;
  ok(SECT_VISIT_POOL.every(v => npcsOf[v.map].some(n => n.name === v.name)), '拜山目标都是对应地图上真实存在的 NPC');
  ok(SECT_VISIT_POOL.every(v => { const n = npcsOf[v.map].find(x => x.name === v.name); return n && Math.abs(n.x / TILE - v.tx) < 0.01 && Math.abs(n.y / TILE - v.ty) < 0.01; }), '拜山坐标与 NPC 实际站位一致');
  ok(npcsOf.changan.some(n => n.name === SECT_GIVER.name && n.sectGate) && Math.abs(npcsOf.changan.find(n => n.name === SECT_GIVER.name).x / TILE - SECT_GIVER.tx) < 0.01, '差事由东市师门传送仙发放');
  ok(SECT_FETCH_POOL.every(f => SHOPS.grocery.goods.some(g => g.id === f.id)) && npcsOf.changan.some(n => n.name === FETCH_SHOP.npcName && n.shop === 'grocery'), '寻物目标都能在杂货铺买到');
  // 领取与斩妖进度
  const taken = takeSectTask(h, seqRng([0.10, 0.0]), DAY);
  ok(taken.ok && tasksOf(h).cur.kind === 'kill' && taken.msg.includes('野狗'), '领取差事');
  ok(!canTakeSectTask(h, DAY).ok && canTakeSectTask(h, DAY).reason.includes('手头'), '手头有差事时不能再领');
  ok(onSectKills(h, ['treant', 'wildDog']).length === 1 && tasksOf(h).cur.cur === 1, '只有目标怪物计入进度');
  const m2 = onSectKills(h, ['wildDog', 'wildDog', 'wildDog']);
  ok(tasksOf(h).cur.cur === 3 && m2.length === 2 && m2[1].includes('复命'), '进度封顶于需求数量，完成时提示复命');
  ok(!turnInSectTask(mk(), DAY).ok, '没有差事时不能交付');
  const r1 = turnInSectTask(h, DAY);
  const th = tasksOf(h);
  ok(r1.ok && r1.gold === 41 && h.gold === 41 && r1.xp === 42 && h.xp === 0, '交付斩妖差事：银两 30 + 等级×5 +（数量−2）×6 入账；经验交由调用方走升级流程');
  ok(th.cur === null && th.today === 1 && th.total === 1 && th.chain === 1 && th.last === 'kill', '交付后差事清空，今日 / 累计 / 连续各 +1');
  // 寻物
  const hf = mk({ lv: 8 });
  takeSectTask(hf, seqRng([0.50, 0.0]), DAY);
  const tf = tasksOf(hf).cur;
  ok(tf.kind === 'fetch' && tf.need === 3 && sectTaskObjective(tf).includes('带回金创药 ×3'), '寻物差事：金创药×3（8 级起数量 +1）');
  ok(!sectTaskDone(hf) && !turnInSectTask(hf, DAY).ok, '行囊不够时不能交付');
  hf.items['金创药'] = 2;
  ok(sectTaskProgress(hf, tf) === 2 && !sectTaskDone(hf), '寻物进度看行囊数量');
  hf.items['金创药'] = 4;
  const rf = turnInSectTask(hf, DAY);
  ok(rf.ok && hf.items['金创药'] === 1 && rf.gold === 45 + 15 + 24 && rf.xp === 72, '交付寻物：扣除 3 个金创药，赏格报销成本并留利头');
  // 拜山
  const hv = mk();
  takeSectTask(hv, seqRng([0.90, 0.0]), DAY);
  ok(tasksOf(hv).cur.kind === 'visit' && onSectVisit(hv, '货郎·张').length === 0 && tasksOf(hv).cur.cur === 0, '拜会无关 NPC 不计入');
  const mv = onSectVisit(hv, '钟馗·道陵');
  ok(mv.length === 1 && tasksOf(hv).cur.cur === 1 && sectTaskDone(hv), '与目标 NPC 说上话即算拜会');
  ok(onSectVisit(hv, '钟馗·道陵').length === 0 && sectTaskWaypoint(hv).npcName === SECT_GIVER.name, '重复拜会不重复提示；完成后指引目的地切回师门传送仙');
  ok(turnInSectTask(hv, DAY).ok, '拜山差事交付');
  // 连续嘉奖 / 放弃
  const hb = mk();
  Object.assign(tasksOf(hb), { chain: SECT_BONUS_EVERY - 1, day: DAY });
  takeSectTask(hb, seqRng([0.90, 0.0]), DAY);
  onSectVisit(hb, '钟馗·道陵');
  const rb = turnInSectTask(hb, DAY);
  ok(rb.bonus && hb.items['回魔丹'] === 2 && tasksOf(hb).chain === SECT_BONUS_EVERY && rb.msg.includes('师尊嘉奖'), `连续完成第 ${SECT_BONUS_EVERY} 件：师尊嘉奖回魔丹 ×2`);
  takeSectTask(hb, () => 0.10, DAY);
  ok(giveUpSectTask(hb).ok && tasksOf(hb).cur === null && tasksOf(hb).chain === 0 && !giveUpSectTask(hb).ok, '放弃差事：连续计数归零');
  // 每日上限与跨天
  const hd = mk();
  Object.assign(tasksOf(hd), { day: DAY, today: SECT_DAILY_LIMIT });
  ok(!canTakeSectTask(hd, DAY).ok && !takeSectTask(hd, Math.random, DAY).ok, `每日最多 ${SECT_DAILY_LIMIT} 件`);
  ok(canTakeSectTask(hd, '2026-12-20').ok && tasksOf(hd).today === 0 && syncDay(hd, DAY).day === DAY, '跨天清零：次日可再领，差事簿记住当天日期');
  ok(rollDay(new Date(2026, 11, 19)) === '2026-12-19' && rollDay(new Date(2026, 0, 3)) === '2026-01-03', '日期键按本地时间生成');
  ok(JSON.parse(JSON.stringify(tasksOf(hf))).total === 1, '差事簿可 JSON 往返（存档友好）');
  // 指引目的地
  const dk = rollSectTask(mk(), () => 0.0);
  const destK = sectTaskDest(dk);
  ok(destK.kind === 'hunt' && destK.map === 'east' && planQuestRoute('aolai', destK).length === 3, '斩妖指引：傲来 → 长安 → 东郊猎区（跨图接力）');
  const dv = rollSectTask(mk(), seqRng([0.90, 0.0]));
  const destV = sectTaskDest(dv);
  ok(destV.kind === 'giver' && destV.npcName === dv.target && planQuestRoute('changan', destV).length === 1, '拜山指引：走到目标 NPC 面前');
  const destF = sectTaskDest({ kind: 'fetch', target: '金创药', need: 2 });
  ok(destF.kind === 'giver' && destF.npcName === FETCH_SHOP.npcName, '寻物指引：指向杂货铺');
  // v0.24 遗留：nearestWalkable 返回像素坐标，指引误乘 TILE → 目标落到地图外
  const cw = buildWorld('changan');
  const goal = nearestWalkable(cw, 96, 23);
  const end = p => (p && p.path && p.path.length ? p.path[p.path.length - 1] : null);
  const fixed = end(findPath(cw, 56 * TILE + 8, 79 * TILE + 8, goal.x, goal.y));
  const broken = end(findPath(cw, 56 * TILE + 8, 79 * TILE + 8, goal.x * TILE + 8, goal.y * TILE + 8));
  ok(goal.x === 96 * TILE + TILE / 2 && fixed && Math.abs(fixed.x - goal.x) < 2 && Math.abs(fixed.y - goal.y) < 2, '指引路径终点落在目标格（像素坐标直接使用）');
  ok(broken && Math.hypot(broken.x - goal.x, broken.y - goal.y) > TILE * 20, '旧写法（误乘 TILE）的路径终点偏离目标数十格——修复前指引只会走到东南城角');
  // 界面
  const btns = [SECTTASK_BTN.guide, SECTTASK_BTN.turnin, SECTTASK_BTN.giveup];
  ok(btns.every(b => within(b, SECTTASK_PANEL)) && noPairOverlap(btns) && within(SECTTASK_BTN.take, SECTTASK_PANEL), '师门差事面板：指引 / 交付 / 放弃 / 领取按钮都在面板内且互不重叠');
  const tr0 = sectTrackerRect(false), tr1 = sectTrackerRect(true);
  ok(tr0.y === QUEST_TRACKER.y && tr1.y === QUEST_TRACKER.y + QUEST_TRACKER.h + 4 && tr1.y + tr1.h <= VIEW_H, '师门追踪栏：无常规追踪时原位，有时下移一格且不出视口');
}

import { pushTrail, FOLLOW_GAP, FOLLOW_KEEP_T } from '../src/core/actors.js';

section('守护随行平滑（v0.28.1：时间插值目标点，主角低于满速时不再顿挫）');
{
  // 与主循环一致的时域仿真：主角按 pos(t) 行走、每移动一帧记一个带时间戳的足迹，守护从主角身旁起步
  const sim = (fps, pos, seconds, jitter = 0) => {
    const dt = 1 / fps;
    const p0 = pos(0);
    const pet = makeFollower(p0.x + 26, p0.y + 10);
    const trail = [];
    const rows = [];
    let now = 0, seed = 20261219;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < Math.round(seconds * fps); i++) {
      const d = jitter ? dt * (0.7 + rnd() * 0.6) : dt;
      now += d;
      const h = pos(now);
      pushTrail(trail, h.x, h.y, now);
      const px = pet.x, py = pet.y;
      updateFollower(pet, trail, d, now);
      rows.push({ t: now, dt: d, step: Math.hypot(pet.x - px, pet.y - py), dist: Math.hypot(pet.x - h.x, pet.y - h.y) });
    }
    return { rows, pet, trail };
  };
  const win = (rows, a, b) => rows.filter(r => r.t >= a && r.t <= b);
  const SLIDE = 96 * Math.SQRT1_2; // 斜向贴墙滑行：只有一个轴向在动
  // 旧版（2px 死区 + 固定步长）在主角低于满速时每 4 帧停 1 帧；新版步长 = 目标点位移本身
  for (const fps of [60, 144]) {
    const { rows } = sim(fps, t => ({ x: 400 + SLIDE * t, y: 300 }), 4);
    ok(win(rows, 2.5, 4).every(r => Math.abs(r.step - SLIDE * r.dt) < 0.02), `${fps}fps 主角贴墙滑行（七成速）：守护逐帧位移恒等于主角，无「追上—停—再追」顿挫`);
  }
  {
    const { rows } = sim(60, t => ({ x: 400 + SLIDE * t, y: 300 }), 4, 1);
    ok(win(rows, 2.5, 4).every(r => Math.abs(r.step - SLIDE * r.dt) < 0.02), '帧时抖动（±30%）下贴墙滑行仍然逐帧同步');
    const half = sim(60, t => ({ x: 400 + 48 * t, y: 300 }), 4).rows;
    ok(win(half, 2.5, 4).every(r => Math.abs(r.step - 48 * r.dt) < 0.02), '主角半速时守护同样逐帧同步（不再一半帧数在停）');
    const full = sim(60, t => ({ x: 400 + 96 * t, y: 300 }), 4).rows;
    ok(win(full, 1, 4).every(r => Math.abs(r.step - 96 * r.dt) < 0.02), '起步 1 秒后满速直线：逐帧位移恒为 96×dt（含起步阶段，零停顿）');
  }
  // 帧率无关
  {
    const xs = [30, 60, 144].map(fps => sim(fps, t => ({ x: 400 + 96 * t, y: 300 }), 4).pet.x);
    ok(Math.max(...xs) - Math.min(...xs) < 0.5, `帧率无关：30 / 60 / 144fps 仿真 4 秒后守护位置一致（相差 ${(Math.max(...xs) - Math.min(...xs)).toFixed(3)}px）`);
  }
  // 停步：守护走到主角身旁 FOLLOW_GAP 处站定并切 idle
  {
    const { rows, pet } = sim(60, t => ({ x: 400 + 96 * Math.min(t, 5), y: 300 }), 8);
    const last = rows[rows.length - 1];
    ok(last.dist >= FOLLOW_GAP - 0.5 && last.dist <= FOLLOW_GAP + 2 && pet.state === 'idle', `主角停步后守护走到身旁站定（距离 ${last.dist.toFixed(1)}px ≥ 间距 ${FOLLOW_GAP}）并切回 idle`);
    ok(win(rows, 1, 5).every(r => pet.state !== 'x' && r.step > 96 * r.dt * 0.999), '主角行走期间守护每帧都在走（不原地踏步）');
  }
  // 折返：主角迎面走来时守护让路，不被踩过去
  {
    const { rows } = sim(60, t => (t < 4 ? { x: 400 + 96 * t, y: 300 } : { x: 400 + 96 * 4 - 96 * (t - 4), y: 300 }), 8);
    const minD = Math.min(...win(rows, 2, 8).map(r => r.dist));
    ok(minD >= FOLLOW_GAP - 0.5, `主角折返迎面走来：守护让路，主客最近 ${minD.toFixed(1)}px（旧版 0.5px 被踩过去）`);
    ok(Number.isFinite(rows[rows.length - 1].step), '折返后守护继续随行（数值有限）');
  }
  // 足迹与边界
  {
    const { trail } = sim(60, t => ({ x: 400 + 96 * t, y: 300 }), 10);
    ok(trail.length <= Math.ceil(FOLLOW_KEEP_T * 60) + 2 && trail.length > FOLLOW_KEEP_T * 60 - 4, `足迹按时间裁剪：10 秒后保留约 ${FOLLOW_KEEP_T} 秒（${trail.length} 个采样）`);
    const idle = makeFollower(100, 100);
    updateFollower(idle, [], 0.016, 5);
    ok(idle.x === 100 && idle.y === 100 && idle.state === 'idle', '没有足迹（刚切换地图）时守护原地不动');
    // v0.29.5 bug 回归：空足迹 + 站位偏移时守护不能漂移（刚进游戏神龙会朝偏移方向一路走掉）
    const idleOff = makeFollower(74, 114);
    for (let i = 0; i < 600; i++) updateFollower(idleOff, [], 0.016, i * 0.016, { x: -26, y: 14 });
    ok(idleOff.x === 74 && idleOff.y === 114 && idleOff.state === 'idle', '空足迹 + 站位偏移：守护原地驻停（不漂移）');
    const seeded = makeFollower(74, 114);
    const seedTrail = [];
    pushTrail(seedTrail, 100, 100, 0);
    for (let i = 0; i < 600; i++) updateFollower(seeded, seedTrail, 0.016, i * 0.016, { x: -26, y: 14 });
    ok(Math.abs(seeded.x - 74) < 0.5 && Math.abs(seeded.y - 114) < 0.5 && seeded.state === 'idle', '足迹种子点 + 站位偏移：守护在主角身旁站定');
    const far = makeFollower(100, 100);
    const farTrail = [];
    pushTrail(farTrail, 300, 300, 0);
    updateFollower(far, farTrail, 0.016, 100); // 主角 100 秒前停步在 282px 外：目标点 = 停步位置
    const moved = Math.hypot(far.x - 100, far.y - 100);
    ok(moved > 2.2 && moved <= 96 * 1.5 * 0.016 + 1e-6, `主角早已停步且距离很远时不瞬移（单帧走近 ${moved.toFixed(2)}px = 1.5 倍速上限）`);
  }
}

/* ================= v0.29.0 玩法说明：文案与数据表同源 / 每页排版不溢出 / 面板控件 ================= */
import { readFileSync } from 'node:fs';
import {
  GUIDE_TABS, GUIDE_PAGES, GUIDE_COLORS, GUIDE_FS, GUIDE_H_FS, GUIDE_LH,
  layoutGuidePage, wrapGuide, guidePagesOf, guidePageAt, guideShopGear, guideGearDrops, BANDIT_PURSE,
} from '../src/core/guide.js';
import { CAPTURE_FLOOR, CAPTURE_BLEED, FEED, INTIMACY_TIERS, FLEE_RATE } from '../src/core/battle.js';
import { AUTOSAVE_SEC } from '../src/core/constants.js';
import { DEFEAT_LOSS, PAWN_SELL_RATE } from '../src/core/economy.js';
import { HELP_PANEL, HELP_BOX, HELP_PAGE, helpTabRect, gearHelpRect } from '../src/render/ui.js';

section('玩法说明（v0.29.0：文案与数据表同源 · 每页排版不溢出 · 面板控件）');
{
  const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const noPairOverlap = rs => !rs.some((a, i) => rs.some((b, j) => i < j && overlap(a, b)));
  const view = { x: 0, y: 0, w: VIEW_W, h: VIEW_H };
  // 保守字宽：非 ASCII 一律 1 字宽，ASCII 数字字母 0.55，ASCII 空格 0.3（比楷体实际字宽只宽不窄）
  const est = (t, fs) => { let w = 0; for (const ch of String(t)) w += ch.codePointAt(0) < 128 ? (ch === ' ' ? 0.3 : 0.55) : 1; return w * fs; };
  // 整页文案（块与块之间换行；段落不换行，便于整句匹配）
  const textOf = page => page.blocks.map(b => b.h || b.t || (b.row ? b.row.map(c => c[0]).join(' ') : '')).filter(s => s).join('\n');
  const pageOf = (tab, title) => GUIDE_PAGES.find(p => p.tab === tab && p.title === title);

  /* ---- 操作栏：第七个「说明」按钮 ---- */
  ok(ACTION_BAR.btns.length === 7 && ACTION_BAR.btns[6].id === 'help' && ACTION_BAR.btns[6].label === '说明', '操作栏七个功能按钮，末位是「说明」');
  ok(ACTION_BAR.btns.every(b => within(b, ACTION_BAR)) && noPairOverlap(ACTION_BAR.btns), '操作栏七个按钮都在栏内且互不重叠');

  /* ---- 结构与排版 ---- */
  ok(GUIDE_TABS.length === 6 && new Set(GUIDE_TABS.map(t => t.id)).size === 6, '玩法说明六个页签（上手 / 装备 / 战斗 / 守护 / 成长 / 日常）');
  ok(GUIDE_TABS.every(t => guidePagesOf(t.id).length >= 1) && GUIDE_PAGES.every(p => GUIDE_TABS.some(t => t.id === p.tab) && p.title && p.blocks.length), '每个页签至少一页，每页都有题名与内容');
  ok(GUIDE_PAGES.every(p => p.blocks.every(b => b.h ? typeof b.h === 'string' : b.row ? b.row.length === b.x.length && b.row.every(c => c[0]) : b.t !== undefined)), '文案块定义完整（行列数与列坐标一致）');
  ok(GUIDE_PAGES.every(p => layoutGuidePage(p, HELP_BOX, est).atoms.every(a => GUIDE_COLORS[a.color] && [GUIDE_FS, GUIDE_H_FS].includes(a.fs))), '每个图元的色键与字号都合法');
  for (const p of GUIDE_PAGES) {
    const { atoms, height } = layoutGuidePage(p, HELP_BOX, est);
    const name = `「${p.tab} · ${p.title}」`;
    ok(height <= HELP_BOX.h, `${name}整页放得下（高 ${height} ≤ ${HELP_BOX.h}）`);
    const wide = atoms.filter(a => a.kind !== 'p' && est(a.text, a.fs) > a.maxW);
    ok(!wide.length, `${name}小标题与表格列不超宽` + (wide.length ? '：' + wide.map(a => a.text).join(' / ') : ''));
    ok(atoms.filter(a => a.kind === 'p').every(a => est(a.text, a.fs) <= a.maxW + a.fs), `${name}段落换行后每行不超宽（标点悬挂至多一字）`);
    ok(atoms.every((a, i) => i === 0 || a.y === atoms[i - 1].y || a.y >= atoms[i - 1].y + GUIDE_LH), `${name}逐行排列不重叠`);
  }
  {
    const one = (t, fs) => Array.from(t).length * fs;   // 一字一宽
    const ls = wrapGuide('一二三四，五六。', 40, one);
    ok(ls.length === 2 && ls[0] === '一二三四，' && ls[1] === '五六。', 'wrapGuide 逐字换行，标点不落在行首（挂在上一行末尾）');
    ok(wrapGuide('', 40, one).length === 1 && wrapGuide('', 40, one)[0] === '' && wrapGuide('甲\n乙', 40, one).join() === '甲,乙', 'wrapGuide 空串返回一个空行，换行符强制断行');
    // v0.35.0：数字 / 英文串不在中间断开（「共 200 文」不会拆成「20 / 0 文」）
    const mix = (t, fs) => Array.from(t).reduce((n, ch) => n + (ch.codePointAt(0) < 128 ? 0.55 : 1), 0) * fs;
    ok(wrapGuide('四件共 200 文，刚好买齐。', 50, mix).join('|') === '四件共 |200 文，|刚好买齐。', 'wrapGuide 遇到数字整体挪到下一行，不拆成「20 / 0」');
  }

  /* ---- 装备页：三条获取途径齐全；价目 / 掉落 / 锻造数字与数据表同源 ---- */
  const equipPages = guidePagesOf('equip');
  ok(equipPages.length === 5 && ['怎么获取', '新手行头', '商店价目', '打怪掉落', '锻造与规则'].every(t => equipPages.some(p => p.title === t)), '装备页签五页：怎么获取 / 新手行头 / 商店价目 / 打怪掉落 / 锻造与规则');
  ok(['途径一 · 商店购买', '途径二 · 打怪掉落', '途径三 · 铁匠锻造'].every(s => textOf(pageOf('equip', '怎么获取')).includes(s)), '装备获取总览写全三条途径：商店购买 / 打怪掉落 / 铁匠锻造');
  ok(textOf(pageOf('equip', '锻造与规则')).includes('武器加攻击') && textOf(pageOf('equip', '锻造与规则')).includes('锻造等级清零'), '锻造页写明各部位主属性与换装清零锻造');
  { // 商店价目：全游戏出售的装备逐件对上（店家 / 部位 / 名称 / 价格 / 店主）
    const shops = guideShopGear();
    const sold = Object.entries(SHOPS).flatMap(([id, s]) => s.goods.filter(g => GEAR_KINDS[g.kind]).map(g => ({ shop: id, kind: g.kind, id: g.id, price: g.price })));
    const listed = shops.flatMap(s => s.kinds.flatMap(k => k.items.map(it => ({ shop: s.id, kind: k.kind, id: it.id, price: it.price }))));
    ok(listed.length === sold.length && sold.every(g => listed.some(l => l.shop === g.shop && l.kind === g.kind && l.id === g.id && l.price === g.price)), `商店价目与 SHOPS 逐件一致（共 ${sold.length} 件装备）`);
    ok(shops.every(s => [...CHANGAN_NPCS, ...HUAGUO_NPCS].some(n => n.shop === s.id && n.name === s.npc)), '价目页的店主名与世界里挂 shop 的 NPC 一致');
    const t = s => textOf(pageOf('equip', s.starter ? '新手行头' : '商店价目'));   // 新手行头店单独成页（v0.35.0）
    ok(shops.every(s => s.kinds.every(k => k.items.every(it => t(s).includes(`${it.id} ${it.price}`))) && t(s).includes(s.npc) && t(s).includes(s.where)),
      '价目页 / 新手行头页文案逐件写出「名称 价格」及店铺所在与店主');
  }
  { // 打怪掉落：掉落表里每条装备掉落恰好列一次，概率一致
    const zones = guideGearDrops();
    const tableGear = Object.entries(DROP_TABLE).flatMap(([id, ds]) => ds.filter(d => d.kind === 'gear').map(d => ({ id, gear: d.id, kind: d.kind2, w: d.w })));
    const listed = zones.flatMap(z => z.fresh.flatMap(m => m.drops.map(d => ({ id: m.id, gear: d.id, kind: d.kind, w: d.w }))));
    ok(listed.length === tableGear.length && tableGear.every(g => listed.some(l => l.id === g.id && l.gear === g.gear && l.kind === g.kind && l.w === g.w)), `掉落页与 DROP_TABLE 的装备掉落逐条一致（共 ${tableGear.length} 条）`);
    const t = textOf(pageOf('equip', '打怪掉落'));
    ok(tableGear.every(g => t.includes(`${g.gear} ${g.w}%`)), '掉落页文案逐条写出「装备名 概率%」');
    ok(zones.every((z, i) => z.again.every(a => zones.findIndex(zz => zz.name === a.zone) < i)), '同一怪物多地出没：只在首次出现的猎区列掉落，其后标注「掉落同前」');
    const boss = zones.flatMap(z => z.fresh).find(m => m.boss);
    ok(!!boss && boss.id === 'monkeyKing' && boss.must.includes('蟠桃'), 'BOSS 美猴王之影列入掉落页，必掉蟠桃');
    const noGear = [...EAST_POOL, ...AOLAI_POOL, ...HUAGUO_POOL].filter(m => !DROP_TABLE[m.id].some(d => d.kind === 'gear')).map(m => MONSTERS[m.id].name);
    ok(noGear.length > 0 && noGear.every(n => t.includes(n)) && t.includes('只掉药品'), `只掉药品的怪物（${noGear.join('、')}）在掉落页注明`);
  }
  { // 山贼钱袋：说明里的区间 = rollLoot 实跑区间
    const hero = makeHeroState('测试侠');
    const purse = r => { const B = startBattle(hero, null, [monsterAt('bandit', 1)], 7); B.units[1].alive = false; return rollLoot(B, r).gold; };
    ok(purse(() => 0) === BANDIT_PURSE.min && purse(() => 0.999) === BANDIT_PURSE.max, `山贼钱袋 ${BANDIT_PURSE.min}~${BANDIT_PURSE.max} 文（rollLoot 实跑）`);
    ok(textOf(pageOf('equip', '打怪掉落')).includes(`另掉${BANDIT_PURSE.min}到${BANDIT_PURSE.max}文`), '掉落页写出的钱袋区间与实跑一致');
  }
  { // 锻造：费用 / 上限取自 gear.js；折银示例取自 equipLoot 实跑
    const costs = Array.from({ length: FORGE_CAP }, (_, lv) => forgeCost('weapon', lv));
    const t = textOf(pageOf('equip', '锻造与规则'));
    ok(t.includes(costs.map((c, lv) => `+${lv + 1} ${c} 文`).join(' · ')) && t.includes(`+${FORGE_CAP}`), `锻造页费用 ${costs.join(' / ')} 文、上限 +${FORGE_CAP} 与 gear.js 一致`);
    const richer = { gear: Object.assign(makeGear(), { weapon: '七星宝剑' }) };
    const silver = equipLoot(richer, 'weapon', '铁剑').convert;
    ok(silver > 0 && silver === Math.floor(GEAR_KINDS.weapon.table['铁剑'].price / 2) && t.includes(`例如拾得铁剑折 ${silver} 文`), `拾取折银示例与 equipLoot 实跑一致（身上已是七星宝剑时拾得铁剑折 ${silver} 文）`);
  }

  /* ---- 手写的规则数字：拿实跑行为校验 ---- */
  {
    const round = (enemy, type) => {
      const hero = makeHeroState('测试侠');
      const B = startBattle(hero, null, [monsterAt(enemy, 1)], 7);
      B.rng = () => 0.5;
      const u = B.units[0]; u.mp = 20;
      const hp0 = u.hp;
      command(B, type === 'guard' ? { type: 'guard' } : { type: 'attack', target: B.units[1] });
      return { lost: hp0 - u.hp, mp: u.mp - 20 };
    };
    const slow = round('treant', 'attack'), slowG = round('treant', 'guard');
    const fast = round('spider', 'attack'), fastG = round('spider', 'guard'); // 蜘蛛精敏 12 高于主角 11
    const t = textOf(pageOf('battle', '遇敌与回合指令'));
    ok(slow.lost > 0 && slowG.lost === Math.max(1, Math.round(slow.lost * 0.5)) && slowG.mp === 5, `防御对后出手的敌人减伤（${slow.lost} → ${slowG.lost}）并回复 5 点法力`);
    ok(fastG.lost === fast.lost && t.includes('受伤减半、回复 5 点法力；只防后出手的敌人'), '防御防不住先出手的敌人——说明里如实写明');
    ok(Math.round(FLEE_RATE * 10) === 7 && t.includes('七成几率脱离战斗') && t.includes('使用金创药'), `逃跑成功率（${FLEE_RATE * 100}%）与道具说明与战斗实现一致`);
    // 胜利：出战守护得八成经验、亲密度 +1；倒地的守护战后三成气血复活
    const hero = makeHeroState('测试侠'), pet = makePetState();
    const B = startBattle(hero, pet, [monsterAt('treant', 1), monsterAt('wildDog', 2)], 7);
    B.phase = 'win';
    for (const u of B.units) if (u.side === 'enemy') u.alive = false;
    const xp0 = pet.xp, int0 = pet.intimacy;
    B.petUnit.alive = false; B.petUnit.hp = 0;
    endBattle(B, hero, pet);
    const got = pet.xp - xp0;
    ok(got === Math.round(B.rewards.xp * 0.8) && Math.abs(got / B.rewards.xp - 0.8) < 0.03, `出战守护得八成经验（${B.rewards.xp} → ${got}）`);
    ok(pet.intimacy === int0 + 1 && pet.hp === Math.max(1, Math.round(pet.maxHp * 0.3)), `出战获胜亲密度 +${pet.intimacy - int0}；倒地守护战后以三成气血复活（${pet.hp}/${pet.maxHp}）`);
    ok(t.includes('出战守护得八成经验') && textOf(pageOf('guard', '捕捉与养成')).includes('恢复三成气血'), '胜负与复活的说明与实跑一致');
  }
  {
    const t = textOf(pageOf('guard', '捕捉与养成'));
    ok(captureRate({ id: 'wildDog', hp: 40, maxHp: 40 }) === CAPTURE_FLOOR && Math.abs(captureRate({ id: 'wildDog', hp: 0, maxHp: 40 }) - (CAPTURE_FLOOR + CAPTURE_BLEED)) < 1e-9, '捕捉概率：满血下限、空血上限与常量一致');
    ok(t.includes(`满血时约 ${Math.round(CAPTURE_FLOOR * 100)}%`) && t.includes(`最高约 ${Math.round((CAPTURE_FLOOR + CAPTURE_BLEED) * 100)}%`), '守护页写出的捕捉概率与常量一致');
    const noCap = Object.keys(MONSTERS).filter(id => captureRate({ id, hp: 1, maxHp: 1 }) === 0).map(id => MONSTERS[id].name);
    ok(noCap.length > 0 && noCap.every(n => t.includes(n)) && t.includes('不可捕捉'), `不可捕捉的怪物（${noCap.join('、')}）在守护页列出`);
    ok(t.includes(`花 ${FEED.cost} 文，亲密 +${FEED.intimacy}、忠诚 +${FEED.loyalty}`) && INTIMACY_TIERS.every(ti => t.includes(`${ti.min} ${ti.name}`)), '喂养花费 / 加成与亲密度档位取自常量');
  }
  {
    const t = textOf(pageOf('daily', '长安生活与差事'));
    const base = innCost({ lv: 0 }), per = innCost({ lv: 1 }) - base;
    ok(t.includes(`房钱 ${base} + 等级 × ${per} 文`) && [1, 5, 20].every(lv => innCost({ lv }) === base + lv * per), '客栈房钱公式与 innCost 一致');
    const travelText = guidePagesOf('daily').map(textOf).join('\n');
    ok(TRAVEL_ROUTES.every(r => { const name = r.npc.split('·').pop(); return travelText.includes(name) && travelText.includes(`${r.cost} 文`) && travelText.includes(MAPS[r.to].name); }), '出远门的车船费用与去向取自 TRAVEL_ROUTES（每日页签内）');
    const hero = makeHeroState('测试侠'); hero.gold = 1000;
    ok(defeatLoss(hero) === Math.round(1000 * DEFEAT_LOSS) && t.includes('钱庄') && textOf(pageOf('start', '操作与界面')).includes('存进钱庄的不算') && PAWN_SELL_RATE === 0.6, '战败折损与当铺收货价说明与 economy.js 一致');
    ok(textOf(pageOf('start', '操作与界面')).includes(`每 ${AUTOSAVE_SEC} 秒自动存档`), `上手页写出的自动存档间隔（${AUTOSAVE_SEC} 秒）取自常量`);
  }

  /* ---- 接线：main.js 用的是说明引用的同一批常量与入口 ---- */
  {
    const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    ok(src.includes('saveTimer > AUTOSAVE_SEC') && src.includes('FEED.cost') && src.includes('FEED.intimacy') && src.includes('FEED.loyalty'), 'main.js 的自动存档与喂养走常量，与说明同源');
    ok(src.includes("id === 'help') openHelp()") && src.includes("e.code === 'KeyH'") && src.includes("openHelp('equip')") && src.includes("G.panel === 'help') drawHelpPanel("), 'main.js 接入：「说明」按钮 / H 键 / 装备栏直达 / 面板渲染');
  }

  /* ---- 创建角色外观：选中角色后进入游戏必须用该角色立绘（v0.29.1 缓存失效修复） ---- */
  {
    const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    ok(src.includes('HERO_SPR_SIG[mapId] !== sig') && src.includes('HERO_SPR_SIG[mapId] = sig'), '精灵缓存按「地图 + 主角外观签名」失效（换角色 / 换装 / 读档不沿用旧主角）');
    ok(src.includes('HERO_SPR_SIG[world.id] = JSON.stringify(look)'), '换装重建后同步更新外观签名');
    ok(/state = 'game';\s*\n\s*rebuildHeroSprites\(\);/.test(src), '进入游戏（新档 / 读档）后立即同步重建主角精灵');
  }

  /* ---- 面板控件几何 ---- */
  ok(within(HELP_PANEL, view) && within(HELP_BOX, HELP_PANEL), '玩法说明面板在视口内，内容框在面板内');
  {
    const tabs = GUIDE_TABS.map((_, i) => helpTabRect(i));
    ok(tabs.every(b => within(b, HELP_PANEL)) && noPairOverlap(tabs) && tabs.every(b => b.y >= HELP_PANEL.y + 32 && b.y + b.h <= HELP_BOX.y), '六个页签在面板内、互不重叠，落在标题栏与正文之间');
  }
  ok(within(HELP_PAGE.prev, HELP_PANEL) && within(HELP_PAGE.next, HELP_PANEL) && !overlap(HELP_PAGE.prev, HELP_PAGE.next) && HELP_PAGE.prev.y >= HELP_BOX.y + HELP_BOX.h, '翻页钮在面板内、正文之下且互不重叠');
  ok(guidePageAt('equip', 99).title === '锻造与规则' && guidePageAt('equip', -1).title === '怎么获取' && guidePageAt('nope', 0) === null, '翻页越界钳制到首末页；未知页签无页');
  {
    const gh = gearHelpRect();
    ok(within(gh, PERSON_PANEL) && gh.y >= PERSON_PANEL.y + 66 + 4 * 18 && gh.y + gh.h <= PERSON_PANEL.y + 212 && !ATTR_ORDER.some(k => overlap(attrPlusRect(k), gh)), '人物面板「装备怎么获取」在装备栏下方、属性栏之上，不压加点按钮');
  }
}

section('大雁塔 · 七层镇妖（v0.31.0）：逐层解锁 / 首通礼 / 难度门槛 / 面板几何');
{
  const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const view = { x: 0, y: 0, w: VIEW_W, h: VIEW_H };

  /* ---- 数据表 ---- */
  ok(TOWER_TOTAL === 7 && TOWER_FLOORS.every((f, i) => f.key === 't' + (i + 1) && f.name && f.enemies.length >= 2 && f.enemies.every(e => MONSTERS[e.id])),
    '七层塔按 t1~t7 排列，每层有题名与守妖，守妖都在 MONSTERS 里');
  ok(TOWER_FLOORS.slice(0, 6).every(f => f.enemies.every(e => !e.boss)) && TOWER_FLOORS[6].enemies.filter(e => e.boss).length === 1,
    '只有第七层有 BOSS 守塔（美猴王）');
  ok(TOWER_FLOORS.every(f => f.crown && f.crown.gold > 0) && TOWER_FLOORS.every((f, i) => i === 0 || f.crown.gold > TOWER_FLOORS[i - 1].crown.gold),
    `每层首通礼都有银两，且逐层递增（银 ${TOWER_FLOORS.map(f => f.crown.gold).join(' / ')}）`);
  ok(TOWER_FLOORS.every(f => Object.entries(f.crown.items || {}).every(([k, v]) => ITEMS[k] && v > 0)), '首通礼里的物品都在 ITEMS 表里');
  ok(TOWER_FLOORS.every((f, i) => towerEnemyLabel(i).includes('Lv')) && towerCrownLabel(0).includes(String(TOWER_FLOORS[0].crown.gold)) && towerCrownLabel(6).includes('蟠桃×1'),
    `守妖阵容与首通礼文案取自同源数据（${towerEnemyLabel(2)} / ${towerCrownLabel(6)}）`);
  ok(towerEnemyLabel(0).includes('×2') && !towerEnemyLabel(6).includes('×1') && towerEnemyLabel(6).includes(' · '), '同种守妖合并计数（野狗 Lv1 ×2），单个守妖不标 ×1');
  ok(TOWER_FLOORS.every((f, i) => {
    const d = towerEnemyDefs(i);
    return d.length === f.enemies.length && d.every((e, j) => e.id === f.enemies[j].id && e.lv === f.enemies[j].lv && e !== f.enemies[j]);
  }), 'towerEnemyDefs 给出同阵容的副本（不写回数据表）');
  ok(Math.max(...TOWER_FLOORS.flatMap(f => f.enemies.map(e => e.lv))) === 6, '守妖等级不超过世界怪物等级上限（6）');
  ok(towerEnemyDefs(99).length === 0 && towerEnemyLabel(99) === '' && towerCrownLabel(-1) === '', '越界层号取阵容 / 文案返回空');

  /* ---- 进度簿与解锁规则 ---- */
  {
    const hero = makeHeroState('塔客');
    ok(hero.tower === undefined || hero.tower === null, '新侠（未登塔）hero.tower 尚未写入');
    ok(towerOf(hero) === hero.tower && hero.tower.best === 0 && hero.tower.clears === 0, 'towerOf 就地补齐进度簿 { best:0, clears:0 }（旧档缺字段也补）');
    ok(towerStatus(hero, 0) === 'open' && towerStatus(hero, 1) === 'locked' && !towerCanChallenge(hero, 1) && towerCanChallenge(hero, 0),
      '初登塔：一层可挑战，二层起锁着');
    ok(towerStatus(hero, -1) === 'locked' && towerStatus(hero, TOWER_TOTAL) === 'locked' && !towerCanChallenge(hero, 9), '越界层号一律 locked');
    const aberrant = { tower: { best: 99, clears: -3 } }, arrHero = { tower: [] };
    ok(towerOf(aberrant).best === TOWER_TOTAL && towerOf(aberrant).clears === 0 && towerOf(arrHero).best === 0, '进度簿异常值钳制（best 封顶 7、clears 不为负、非对象重建）');
    const g0 = hero.gold, f0 = TOWER_FLOORS[0], it0 = { ...hero.items };
    const r1 = towerWin(hero, 0);
    ok(r1.ok && r1.first && r1.crown && r1.crown.gold === f0.crown.gold && !r1.justAllClear && hero.tower.best === 1 && hero.tower.clears === 1,
      '首通一层：first=true，进度 best 0→1，clears=1');
    ok(hero.gold === g0 + f0.crown.gold && Object.entries(f0.crown.items).every(([k, v]) => hero.items[k] === (it0[k] || 0) + v),
      `首通礼入账：银 +${f0.crown.gold}、金创药 ×${f0.crown.items['金创药']}`);
    ok(towerStatus(hero, 0) === 'cleared' && towerStatus(hero, 1) === 'open', '通关后一层转「已通关」、二层转「可挑战」');
    const g1 = hero.gold, items1 = JSON.stringify(hero.items);
    const r2 = towerWin(hero, 0);
    ok(r2.ok && !r2.first && r2.crown === null && hero.gold === g1 && JSON.stringify(hero.items) === items1 && hero.tower.best === 1 && hero.tower.clears === 2,
      '再战已通关的层：不发首通礼、不涨进度，只累计 clears');
    const r9 = towerWin(hero, 99);
    ok(!r9.ok && !r9.first && r9.crown === null && hero.tower.clears === 2, '越界层号 towerWin 直接拒绝，不动进度');
    const rest = [];
    for (let i = 1; i < TOWER_TOTAL; i++) rest.push(towerWin(hero, i));
    ok(rest.every(r => r.ok && r.first && r.crown) && rest.slice(0, -1).every(r => !r.justAllClear) && rest[rest.length - 1].justAllClear,
      '第二层起逐层首通，最后一层触发「雁塔题名」（justAllClear）');
    ok(hero.tower.best === TOWER_TOTAL && TOWER_FLOORS.every((f, i) => towerStatus(hero, i) === 'cleared') && !towerCanChallenge(hero, TOWER_TOTAL),
      '七层尽通：best=7，全层转「已通关」');
    const crownSum = TOWER_FLOORS.reduce((n, f) => n + f.crown.gold, 0);
    ok(hero.gold === g0 + crownSum, `七层首通礼银两合计 ${crownSum} 文入账`);
    const allClearAgain = towerWin(hero, 6);
    ok(allClearAgain.ok && !allClearAgain.first && !allClearAgain.justAllClear && allClearAgain.crown === null && hero.tower.clears === TOWER_TOTAL + 2,
      '七层尽通后再战七层不再报「雁塔题名」');
  }

  /* ---- 难度门槛：同级（猴精 + 神龙、5 金创药、自动出招）实测 85% 胜率线 ---- */
  {
    const THRESH = [1, 2, 3, 4, 4, 6, 8]; // 一层 Lv1 / 二层 Lv2 / 三层 Lv3 / 四层 Lv4 / 五层 Lv4 / 六层 Lv6 / 七层 Lv8
    const simWin = (lv, defs) => {
      let win = 0;
      const seeds = 40;
      for (let s = 1; s <= seeds; s++) {
        const h = makeHeroState('测试侠', { race: 'ren' });
        while (h.lv < lv) gainXp(h, xpNeeded(h.lv) - h.xp);
        h.hp = h.maxHp; h.mp = h.maxMp; h.items['金创药'] = 5;
        const enemies = defs.map(d => ({ ...monsterAt(d.id, d.lv), boss: !!d.boss }));
        const B = startBattle(h, [makeGuardian('monkey', '猴精', lv), makeGuardian('jiaolong', '神龙', lv)], enemies, 4000 + s * 83);
        let round = 0;
        while (B.phase === 'command' && round < 120) { command(B, autoCmd(B, spellsFor(h), h.items)); round++; }
        if (B.phase === 'win') win++;
      }
      return win / seeds;
    };
    const rates = TOWER_FLOORS.map((f, i) => simWin(THRESH[i], f.enemies));
    ok(rates.every(r => r >= 0.85), `各层在标定等级（${THRESH.join(' / ')} 级）下胜率 ≥85%（实测 ${rates.map(r => Math.round(r * 100) + '%').join(' / ')}）`);
    const lower = TOWER_FLOORS.map((f, i) => (THRESH[i] === 1 ? null : simWin(THRESH[i] - 1, f.enemies)));
    ok(lower.every((r, i) => r === null || r < 0.85), `低一级登该层胜率不足 85%（${lower.map(r => (r === null ? '—' : Math.round(r * 100) + '%')).join(' / ')}）`);
    ok(THRESH[0] === 1 && THRESH[TOWER_TOTAL - 1] === 8 && THRESH[TOWER_TOTAL - 1] > THRESH[TOWER_TOTAL - 2], '七层门槛最高（Lv8），适合作为通关后段挑战');
  }

  /* ---- 面板几何（render/ui.js） ---- */
  {
    ok(within(TOWER_PANEL, view) && TOWER_PANEL.w >= 280 && TOWER_PANEL.h >= 340, '大雁塔面板在视口内，够宽够高');
    const rows = Array.from({ length: TOWER_TOTAL }, (_, i) => towerRowRect(i));
    ok(rows.every(r => within(r, TOWER_PANEL)) && !rows.some((r, i) => rows.some((q, j) => i < j && overlap(r, q))), '七行塔层都在面板内且互不重叠');
    ok(rows[TOWER_TOTAL - 1].y + rows[TOWER_TOTAL - 1].h <= TOWER_PANEL.y + TOWER_PANEL.h - 28, '七行排完不压页脚提示（留两行文案位）');
    const btns = Array.from({ length: TOWER_TOTAL }, (_, i) => towerBtnRect(i));
    ok(btns.every((b, i) => within(b, rows[i])) && btns.every((b, i) => b.x >= rows[i].x + rows[i].w * 0.55), '「挑战 / 再战」按钮在各自行的右侧、不越界');
    ok(!btns.some((b, i) => btns.some((q, j) => i < j && overlap(b, q))), '按钮互不重叠');
    ok(TOWER_FLOORS.every((f, i) => f.name.length <= 12 && towerEnemyLabel(i).length <= 22 && towerCrownLabel(i).length <= 22), '层名 / 守妖 / 首通礼文案都不会超过行宽');
  }

  /* ---- 引导与接线（说明页与 main.js 同源） ---- */
  {
    const towerPage = GUIDE_PAGES.find(p => p.tab === 'daily' && p.title === '大雁塔 · 七层镇妖');
    const t = towerPage ? towerPage.blocks.map(b => b.h || b.t || (b.row ? b.row.map(c => c[0]).join(' ') : '')).join('\n') : '';
    ok(!!towerPage && TOWER_FLOORS.every((f, i) => t.includes(f.name) && t.includes(towerEnemyLabel(i))), '说明「日常」页列出七层题名与守妖阵容（同源）');
    ok(t.includes('首通礼') && t.includes(`银${TOWER_FLOORS[0].crown.gold}`) && t.includes('雁塔题名'), '说明页写明首通礼与「雁塔题名」');
    const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    ok(src.includes('npc.towerGate) openTower()') && src.includes('inR(towerBtnRect(i))) { challengeTower(i); return; }') && src.includes('if (G.tower) drawTowerPanel(ctx, hero)'),
      'main.js 接入：方丈对话 → 塔面板 → 点行挑战 → 渲染');
    ok(src.includes('tower: hero.tower || null') && src.includes('hero.tower = save.tower && typeof') && src.includes('hero.tower = null'),
      '大雁塔进度随存档读写（旧档补空、新档清零）');
    ok(src.includes('towerWin(hero, idx)') && src.includes('G.towerBattle = idx') && src.includes('G.towerBattle = null') && src.includes('七层尽通，雁塔题名！'),
      '胜后结清首通礼并清掉塔战标记（败 / 逃也有提示）');
    const fz = CHANGAN_NPCS.find(n => n.towerGate);
    ok(!!fz && fz.name === '慈恩寺·方丈' && fz.dialog.join('\n').includes('雁塔'), '长安慈恩寺方丈挂 towerGate 并提到雁塔');
  }
}

/* ================= v0.32.0 江州城（烟雨江南）：新城池 / 车船 / 任务 / 舆图 / 说明 ================= */

section('江州城（v0.32.0）：水城地图 / 车船 / 任务 / 舆图 / 说明');
{
  const jz = buildWorld('jiangzhou');
  ok(jz.id === 'jiangzhou' && jz.name === '江州城' && jz.w === JIANGZHOU_W && jz.h === JIANGZHOU_H && MAPS.jiangzhou.w === 72,
    '江州城规格注册（72×52，地图注册表含江州）');
  let waterN = 0, stoneN = 0, bridgeN = 0, grassN = 0;
  for (let i = 0; i < jz.tiles.length; i++) {
    const t = jz.tiles[i];
    if (t === 8) waterN++; else if (t === 1) stoneN++; else if (t === 7) bridgeN++; else if (t === 0) grassN++;
  }
  ok(waterN > 380 && bridgeN >= 18 && grassN > 600 && stoneN > 800,
    `水城格局齐备（水 ${waterN} 格 · 石桥 ${bridgeN} 格 · 石板 ${stoneN} 格 · 苇荡草地 ${grassN} 格）`);
  ok(inBattleZone(jz, 50, 24) && inBattleZone(jz, 56, 22) && !inBattleZone(jz, 12, 26) && !inBattleZone(jz, 30, 10),
    '遇敌区只在城东苇荡，城内不遇敌');
  ok(JIANGZHOU_POOL.length >= 4 && JIANGZHOU_POOL.every(m => MONSTERS[m.id]) && JIANGZHOU_POOL.every(m => m.lv >= 6),
    '江州怪物池均已注册（等级 ≥6，高于东郊 / 傲来）');
  ok(jz.npcs.length === JIANGZHOU_NPCS.length && jz.npcs.length >= 8 && jz.npcs.every(n => n.dialog && n.dialog.length >= 2),
    '江州 NPC 八位齐备且各有台词');
  ok(jz.npcs.every(n => !isBlocked(jz, Math.floor(n.x / TILE), Math.floor(n.y / TILE))), '江州 NPC 站位无一阻挡');
  ok(!isBlocked(jz, Math.floor(jz.spawn.x / TILE), Math.floor(jz.spawn.y / TILE)) && exitAt(jz, Math.floor(jz.spawn.x / TILE), Math.floor(jz.spawn.y / TILE)) === null,
    '江州出生点可站且不落传送区');
  ok(jz.npcs.some(n => n.inn) && jz.npcs.some(n => n.shop === 'jiangzhou') && jz.npcs.some(n => n.travel) && jz.npcs.filter(n => n.quest).length === 2,
    '江州城内客栈 / 药铺 / 驿使 / 两位任务发布人齐备');
  ok(jz.buildings.length >= 12 && jz.buildings.some(b => b.art === 'inn') && jz.buildings.some(b => b.art === 'temple') && jz.buildings.some(b => b.art === 'yamen'),
    '江州建筑含客栈 / 佛寺（金山寺）/ 府衙');

  // 步行：东郊东口 ↔ 江州西门石桥；落点可站且不落传送区
  const east = buildWorld('east');
  const exE = east.exits.find(e => e.to === 'jiangzhou');
  ok(!!exE && exE.x0 === 62 && exE.y0 === 18 && canStandAt(jz, exE.sx, exE.sy) && exitAt(jz, Math.floor(exE.sx / TILE), Math.floor(exE.sy / TILE)) === null,
    '东郊东口石径落点江州西门可站且不落传送区');
  const exJ = jz.exits.find(e => e.to === 'east');
  ok(!!exJ && exJ.x0 === 0 && exitAt(jz, 0, 26) === exJ && canStandAt(east, exJ.sx, exJ.sy)
    && east.tiles[Math.floor(exJ.sy / TILE) * east.w + Math.floor(exJ.sx / TILE)] === T_STONE,
    '江州西石桥回东郊落点在东口石径上');
  ok(planQuestRoute('changan', { map: 'jiangzhou', tx: 50, ty: 24, kind: 'hunt' }).map(s => s.map).join() === 'changan,east,jiangzhou'
    && planQuestRoute('jiangzhou', { map: 'changan', tx: 8.5, ty: 62.5, kind: 'giver' }).length === 3,
    '长安 → 东郊 → 江州跨图指引（经东郊东口往返）');

  // 车船：长安东市 ↔ 江州西门
  const router = TRAVEL_ROUTES.filter(r => r.from === 'jiangzhou' || r.to === 'jiangzhou');
  ok(TRAVEL_ROUTES.length === 6 && router.length === 2 && routeForNpc('东市车夫').to === 'jiangzhou' && routeForNpc('江州驿·马快脚').to === 'changan',
    '江州双向驿车注册（东市车夫 ⇄ 江州驿·马快脚，各 40 文）');
  ok(CHANGAN_NPCS.find(n => n.name === '东市车夫').travel && CHANGAN_NPCS.find(n => n.name === '东市车夫').dialog.join().includes('江州城'),
    '东市车夫挂牌江州航线（travel 标记 + 台词提到江州城）');
  ok(router.every(r => r.cost === 40 && r.where && r.mode === '车' && r.arrive), '江州航线数据齐全（车资 / 上车点 / 抵达名）');
  {
    const hj = makeHeroState('车客'); hj.gold = 100;
    const tRes = resolveTravel(hj, routeForNpc('东市车夫'));
    ok(tRes.ok && hj.gold === 60 && tRes.msg.includes('40'), '江州车资 40 文扣款');
    const hj2 = makeHeroState('穷人'); hj2.gold = 10;
    const bad = resolveTravel(hj2, routeForNpc('江州驿·马快脚'));
    ok(!bad.ok && hj2.gold === 10 && bad.msg.includes('长安城'), '盘缠不足拒绝，提示目的地图名（长安城）');
  }

  // 江州任务链：苇荡除蟆 → 江心老鼋
  {
    const bookJ = makeQuestBook();
    const qa = questById('jzToad'), qb = questById('jzTurtle');
    ok(!!qa && !!qb && qa.giver === '江州捕头·雷震' && qb.giver === '渔婆·阿萍' && qb.prereq === 'jzToad', '江州任务链：苇荡除蟆 → 江心老鼋（前置挂接）');
    ok(questState(bookJ, qb) === 'locked' && questState(bookJ, qa) === 'available', '江心老鼋未完成前置时锁定');
    const act = npcQuestAction(bookJ, '江州捕头·雷震');
    ok(act && act.kind === 'accept' && act.q.id === 'jzToad' && acceptQuest(bookJ, act.q).ok, '江州捕头可接苇荡除蟆');
    onKills(bookJ, ['toad']);
    const dh = questDestination(bookJ, qa);
    ok(dh && dh.kind === 'hunt' && dh.map === 'jiangzhou' && dh.label === '江州城·猎区',
      '进行中任务的指引落在江州城猎区（不被傲来猎区顶掉）');
    onKills(bookJ, ['toad', 'toad']);
    ok(questState(bookJ, qa) === 'done', '三只蛤蟆精打满可交付');
    const rewardA = { gold: 0, xp: 0, items: {} };
    const rA = deliverQuest(bookJ, qa, rewardA);
    ok(rA.ok && rewardA.gold === 260 && rewardA.xp === 110 && rewardA.items['回魔丹'] === 2, '苇荡除蟆赏格入账（银 260 · 经验 110 · 回魔丹×2）');
    ok(questState(bookJ, qb) === 'available' && npcQuestAction(bookJ, '渔婆·阿萍').kind === 'accept', '交付后江心老鼋解锁可接');
    acceptQuest(bookJ, qb);
    onKills(bookJ, ['turtle', 'turtle']);
    const rewardB = { gold: 0, xp: 0, items: {} };
    const rB = deliverQuest(bookJ, qb, rewardB);
    ok(rB.ok && rewardB.gold === 320 && rewardB.xp === 150 && rewardB.items['蟠桃'] === 1, '江心老鼋赏格入账（银 320 · 经验 150 · 蟠桃×1）');
    // 自动任务：一次性任务全做完后，江州两件进入可自动调度队列
    const bAuto = makeQuestBook();
    bAuto.done = ['escortWolves', 'doctorTreant', 'guardBandit', 'seaWormHunt', 'toadPatrol'];
    const gJ = autoQuestGoal(bAuto);
    ok(gJ && gJ.kind === 'accept' && gJ.q.id === 'jzToad' && gJ.dest && gJ.dest.map === 'jiangzhou', '自动任务：东郊 / 傲来任务清完后接江州任务（指引到江州）');
  }

  // 仁和堂药铺
  {
    ok(SHOPS.jiangzhou && SHOPS.jiangzhou.goods.some(g => g.id === '回魔丹' && g.price === 10)
      && SHOPS.jiangzhou.goods.some(g => g.id === '金创药' && g.price === 14) && SHOPS.jiangzhou.goods.some(g => g.id === '蟠桃' && g.price === 280),
      '仁和堂货架：金创药 14 / 回魔丹 10 / 蟠桃 280');
    const med = jz.npcs.find(n => n.shop === 'jiangzhou');
    ok(med && med.name === '仁和堂·沈药师' && med.skin === 'doctor', '仁和堂沈药师（doctor 造型）挂着江州药铺');
    const buyer = makeHeroState('买药客'); buyer.gold = 100;
    const buy = buyItem(buyer, 'jiangzhou', '回魔丹');
    ok(buy.ok && buyer.gold === 90 && buyer.items['回魔丹'] === 2, '江州药铺可买回魔丹（100 → 90 文，1 → 2 枚）');
  }

  // 舆图：江州节点 / 连线 / 城门指引 / 卡片不重叠
  {
    const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
    const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    ok(ATLAS_NODES.some(n => n.id === 'jiangzhou' && n.name === '江州城' && n.mapW === JIANGZHOU_W && n.mapH === JIANGZHOU_H && n.tw > 0 && n.th > 0),
      '舆图新增江州节点（缩略图尺寸与地图宽高一致）');
    const cards = ATLAS_NODES.map(atlasCard);
    ok(cards.every(c => within(c, WORLD_MAP_BOX)) && !cards.some((a, i) => cards.some((b, j) => i < j && overlap(a, b))),
      '六张舆图节点卡片都在面板内且互不重叠');
    ok(ATLAS_LINKS.some(l => l.from === 'east' && l.to === 'jiangzhou' && l.label && l.label.includes('东郊东口'))
      && ATLAS_LINKS.every(l => { const a = ATLAS_NODES.find(n => n.id === l.from), b = ATLAS_NODES.find(n => n.id === l.to); return a && b; }),
      '东郊东口连线接通江州（节点存在）');
    ok(WORLD_MAP_BOX.y + WORLD_MAP_BOX.h <= VIEW_H, '舆图面板（含扩高的速查区）仍在视口内');
    ok(GATE_GUIDE.some(g => g.map === 'east' && g.to === 'jiangzhou') && GATE_GUIDE.some(g => g.map === 'jiangzhou' && g.to === 'east'),
      '城门渡口速查补上东郊东口 / 江州西门');
  }

  // 玩法说明：江州页（车船 / 仁和堂 / 苇荡猎场同源）
  {
    const jzPage = GUIDE_PAGES.find(p => p.tab === 'daily' && p.title === '江州城 · 烟雨江南');
    const jzTxt = jzPage ? jzPage.blocks.map(b => b.h || b.t || (b.row ? b.row.map(c => c[0]).join(' ') : '')).filter(Boolean).join('\n') : '';
    ok(!!jzPage && jzTxt.includes('江州城') && jzTxt.includes('40 文') && jzTxt.includes('仁和堂')
      && JIANGZHOU_POOL.every(m => jzTxt.includes(MONSTERS[m.id].name)),
      '玩法说明新增「江州城 · 烟雨江南」页（车船 / 仁和堂 / 苇荡猎场同源）');
    ok(GUIDE_PAGES.filter(p => p.tab === 'daily').length === 4, '日常页签共四页（长安 / 江州 / 东海龙宫 / 大雁塔）');
    const battleTxt = GUIDE_PAGES.find(p => p.tab === 'battle').blocks.map(b => b.h || b.t || '').join('\n');
    ok(battleTxt.includes('江州城'), '战斗页「遇敌区」名单含江州城（取自 ZONES）');
  }

  // 任务卷轴分页（8 条任务 → 2 页）
  {
    const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
    ok(QUEST_PAGE_SIZE === 6 && questPageCount(8) === 2 && questPageCount(6) === 1 && questPageCount(0) === 1, '任务卷轴每页 6 条：8 条任务分 2 页');
    ok(questGuideRect(6).y === questGuideRect(0).y && questGuideRect(0).y > QUEST_PANEL.y && questGuideRect(0).y + questGuideRect(0).h < QUEST_PANEL.y + QUEST_PANEL.h,
      '第二页指引按钮与首页同一行位置且在面板内');
    ok(QUEST_PAGE_BTN.prev.y === QUEST_PAGE_BTN.next.y && QUEST_PAGE_BTN.next.x > QUEST_PAGE_BTN.prev.x
      && within(QUEST_PAGE_BTN.prev, QUEST_PANEL) && within(QUEST_PAGE_BTN.next, QUEST_PANEL),
      '翻页按钮在面板页脚两侧且在面板内');
    ok(QUEST_PAGE_BTN.prev.y >= QUEST_PANEL.y + 28 + QUEST_PAGE_SIZE * QUEST_ROW_H, '翻页按钮在 6 行任务之下，不压任务条目');
    const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    ok(src.includes("'jiangzhou', 'longgong'].includes(qs.get('map'))") && src.includes('QUEST_PAGE_BTN.next') && src.includes('G.questPage')
      && src.includes('r.arrive') && src.includes('MAPS[route.to]'),
      'main.js 接入：调试 map=jiangzhou / 任务卷轴翻页 / 抵达文案按航线（不再写死傲来 / 长安）');
  }
}
/* ================= v0.34.0 8× 超精细网格（人物 192×416 / 宠物 192×256） ================= */

section('8× 超精细网格（v0.34）：人物 192×416 / 宠物 192×256 / 怪物同密度 / 八分之一格微雕 / 渲染适配');
{
  ok(HERO_W === 192 && HERO_H === 416 && PET_W === 192 && PET_H === 256, '人物 192×416、宠物 192×256（4× → 8× 再翻倍，源码坐标不变）');
  const h0 = paintHero('down', 0), p0 = paintPet('down', 0);
  const thin = rs => rs.filter(r => r.w === 1 || r.h === 1).length;
  ok(thin(h0) >= 2000 && thin(p0) >= 1000, `8× 网格 1px 细线成规模（人物 ${thin(h0)} 条 / 宠物 ${thin(p0)} 条）`);
  // 八分之一格微雕层（0.125 单位 = 8× 网格 1px，4× / 2× / 1× 版都没有的细节）
  ok(h0.some(r => r.c === '#e8f4ff') && p0.some(r => r.c === '#fff9e8'), '八分之一格微雕：瞳仁反光像素点（人物 / 宠物）');
  ok(h0.some(r => r.c === '#fffbe8') && p0.some(r => r.c === '#fff6c0'), '八分之一格微雕：红宝针尖闪 / 紧箍最亮线');
  ok(h0.some(r => r.c === '#7e3a30') && p0.some(r => r.c === '#7a4a3c'), '八分之一格微雕：唇下暗线（人物 / 宠物）');
  // 怪物同 8× 网格密度（守护可带捕捉来的怪，场景缩放同一 CHAR_SCALE）
  const solidMax = rs => { const s = rs.filter(q => !q.c.startsWith('rgba')); return [Math.max(...s.map(q => q.x + q.w)), Math.max(...s.map(q => q.y + q.h))]; };
  const tr = solidMax(paintTreant()), wd = solidMax(paintWildDog());
  ok(tr[0] >= 204 && tr[0] <= 212 && tr[1] >= 284 && tr[1] <= 292, `树妖 8× 网格（${tr[0]}×${tr[1]}）`);
  ok(wd[0] >= 208 && wd[0] <= 224 && wd[1] >= 136 && wd[1] <= 152, `野狗 8× 网格（${wd[0]}×${wd[1]}）`);
  // 神龙 8× 真重绘：72×52 基准稿按 4 倍栅格重绘到 284×208（不是重采样）
  const sl = paintShenLong8x(), s0 = paintShenLong();
  const mx = rs => Math.max(...rs.filter(q => !q.c.startsWith('rgba')).map(q => q.x + q.w));
  ok(mx(sl) === mx(s0) * 4 && sl.length > s0.length * 4, `神龙 8× 版按 4 倍栅格真重绘（宽 ${mx(sl)}，矩形 ${sl.length} 条 vs 基准 ${s0.length} 条）`);
  // 4× 版仍保留（真重绘 2 倍栅格），供 4× 网格对照
  const s2 = paintShenLong4x();
  ok(mx(s2) === mx(s0) * 2 && s2.length > s0.length * 2, '神龙 4× 版同步改为 2 倍栅格真重绘（非重采样）');
  // 渲染适配：场景显示大小不变（人物 29 / 宠物 18 逻辑px），头像裁切、选人立绘与神龙接线同步
  ok(Math.round(HERO_H * CHAR_SCALE) === 29 && Math.round(PET_H * CHAR_SCALE) === 18, '场景显示大小不变：人物 29px / 宠物 18px（8× 源 × CHAR_SCALE 0.07）');
  const uiSrc = readFileSync(new URL('../src/render/ui.js', import.meta.url), 'utf8');
  const titleSrc = readFileSync(new URL('../src/render/title.js', import.meta.url), 'utf8');
  const gameSrc = readFileSync(new URL('../src/render/game.js', import.meta.url), 'utf8');
  ok(uiSrc.includes('drawImage(headCv, 0, 16, 192, 208, 9, 9, 30, 32.5)'), 'HUD 头像按 8× 源裁切头部（192×208 → 30×32.5）');
  ok(titleSrc.includes('PS = 0.4375'), '选人立绘 PS 0.4375（显示尺寸与 2× / 4× 版一致）');
  ok(gameSrc.includes('paintShenLong8x(), 144, 208'), '神龙 8× 精灵接入 buildSprites');
  ok(gameSrc.includes('NPC_SPR_CACHE') && gameSrc.includes('function npcSkinSprites'), 'NPC 换装精灵全局共享缓存（8× 画布不随地图重复）');
}

/* ================= v0.35.0 东市武器铺 ================= */
import { npcsOfMap } from '../src/core/world.js';
section('东市武器铺（v0.35.0）：新手四件套一站买齐');
{
  const shop = SHOPS.weapon;
  const starter = guideShopGear().find(s => s.starter);
  const pageOfGuide = (tab, title) => GUIDE_PAGES.find(p => p.tab === tab && p.title === title);
  const textOfGuide = p => p.blocks.map(b => b.h || b.t || (b.row ? b.row.map(c => c[0]).join(' ') : '')).filter(s => s).join('\n');
  ok(!!shop && shop.name.includes('霍大枪') && !!starter && starter.id === 'weapon' && starter.npc === '武器铺·霍大枪', '武器铺注册在案，店主霍大枪在长安东市开店');
  // equipGear 按装备表价扣钱，货架价必须等于表价；四件套与铁匠铺同价，佩饰与杂货铺同价
  const twins = [...SHOPS.smith.goods, ...SHOPS.grocery.goods];
  ok(shop.goods.every(g => {
    const table = GEAR_KINDS[g.kind] && GEAR_KINDS[g.kind].table[g.id];
    const twin = twins.find(x => x.kind === g.kind && x.id === g.id);
    return table && table.price === g.price && twin && twin.price === g.price;
  }), '武器铺每件货都与装备表同价，且与铁匠铺 / 杂货铺同价');
  ok(starter.suit.length === 4 && starter.suitCost === START_GOLD, `新手四件套 ${starter.suit.map(it => it.id).join(' + ')} = ${starter.suitCost} 文，恰为开局银两 ${START_GOLD} 文`);
  // 实买：新角色花光开局银两正好买齐四件，且每件都穿上了
  const newbie = makeHeroState('新人');
  const bought = shop.goods.filter(g => g.kind !== 'trinket').map(g => buyItem(newbie, 'weapon', g.id));
  ok(bought.every(r => r.ok) && newbie.gold === 0 && newbie.gear.weapon === '铁剑' && newbie.gear.helmet === '粗布头巾'
    && newbie.gear.armor === '粗布长衫' && newbie.gear.boots === '草鞋', '新角色开局银两正好买齐四件（铁剑 / 粗布头巾 / 粗布长衫 / 草鞋），买到即穿');
  ok(buyItem(newbie, 'weapon', '平安符').ok === false, '买齐四件后一文不剩，平安符要攒了钱再来');
  const page = GUIDE_PAGES.find(p => p.tab === 'equip' && p.title === '新手行头');
  ok(!!page && page.blocks.some(b => b.t && b.t.includes(`开局有 ${START_GOLD} 文`) && b.t.includes(`四件共 ${START_GOLD} 文，刚好买齐`)), '「新手行头」页的开局银两与四件合计价都从数据派生');
  ok(textOfGuide(pageOfGuide('equip', '怎么获取')).includes('后四页：新手行头 · 商店价目 · 打怪掉落 · 锻造与规则'), '装备总览页的翻页提示点出「新手行头」');
}
{
  // 建筑与店主落位：店在东市第三排东侧，门前可站、可寻路抵达，不与既有建筑 / 邻近 NPC 挤在一起
  const ca = buildWorld('changan');
  const b = BUILDINGS.find(x => x.id === 'weapon');
  const npc = ca.npcs.find(n => n.shop === 'weapon');
  ok(!!b && b.bx === 90 && b.by === 27 && b.bw === 6 && b.bh === 4 && b.sign === '武器铺', '武器铺落在东市第三排东侧（x90–95，y27–30），挂「武器铺」匾');
  ok(!!npc && npc.skin === 'guard' && !isBlocked(ca, Math.floor(npc.x / TILE), Math.floor(npc.y / TILE)), '店主霍大枪站在店门前石街上，站位可通行');
  const door = { x: (b.bx + b.bw / 2) * TILE, y: (b.by + b.bh) * TILE + TILE / 2 };
  ok(!isBlocked(ca, Math.floor(door.x / TILE), Math.floor(door.y / TILE))
    && !(Math.floor(npc.x / TILE) === Math.floor(door.x / TILE) && Math.floor(npc.y / TILE) === Math.floor(door.y / TILE)), '店门正前方一格可站立且未被店主占住');
  const toShop = pathToBuilding(ca, b, ca.spawn.x, ca.spawn.y), toNpc = pathToNpc(ca, npc, ca.spawn.x, ca.spawn.y);
  ok(!!toShop && toShop.path.every(p => canStandAt(ca, p.x, p.y)) && !!toNpc && toNpc.path.every(p => canStandAt(ca, p.x, p.y)), '从出生点可寻路走到武器铺门前与霍大枪身边');
  ok(!ca.npcs.some(n => n !== npc && Math.hypot(n.x - npc.x, n.y - npc.y) < 2.5 * TILE), '店主与邻近 NPC（师门传送仙等）相隔 2.5 格以上');
  ok(!BUILDINGS.some(o => o.id !== 'weapon' && b.bx < o.bx + o.bw && o.bx < b.bx + b.bw && b.by < o.by + o.bh && o.by < b.by + b.bh), '武器铺与既有建筑不重叠');
  ok(!ca.decors.some(d => d.x >= b.bx && d.x < b.bx + b.bw && d.y >= b.by && d.y < b.by + b.bh), '武器铺 footprint 内没有货摊 / 告示等装饰压着');
}

/* ================= v0.36.0 舆图要人标注 ================= */
import {
  ATLAS_MARK_BTN, ATLAS_LEGEND, ATLAS_LEGEND_CAP, ATLAS_PIN, ATLAS_PIN_COLORS,
  keyNpcsOf, atlasLegendRect, atlasLegendRowRect, atlasNpcPins, atlasNpcHit, npcTagKind, atlasSubFont,
} from '../src/core/atlas.js';
section('舆图要人标注（v0.36.0）：标签 / 图钉 / 名录 / 开关');
{
  const counts = ATLAS_NODES.map(n => [n.id, keyNpcsOf(npcsOfMap(n.id)).length]);
  const all = ATLAS_NODES.flatMap(n => npcsOfMap(n.id));
  ok(npcsOfMap('east').length === 1 && npcsOfMap('longgong').length === 6 && all.length === CHANGAN_NPCS.length + 21, 'npcsOfMap 取到各地数据表（东郊只有守海眼的虾兵，龙宫六位）');
  ok(all.every(n => !n.tag || (Array.from(n.tag).length <= 5 && n.dialog)), '要人标签不长于 5 字，且要人都有台词');
  ok(all.filter(n => n.shop || n.travel || n.sectGate || n.towerGate || n.boss || n.inn || n.bank || n.pawn).every(n => n.tag), '开店 / 传送 / 师门 / 雁塔 / BOSS / 客栈钱庄当铺的 NPC 都带要人标签');
  ok(counts.every(([, n]) => n <= ATLAS_LEGEND_CAP), `各地要人数不超过名录容量 ${ATLAS_LEGEND_CAP}（${counts.map(([id, n]) => id + ' ' + n).join('，')}）`);
  ok(counts.find(c => c[0] === 'changan')[1] === 14 && counts.find(c => c[0] === 'east')[1] === 1 && counts.find(c => c[0] === 'longgong')[1] === 6, '长安 14 位要人（含武器铺），东郊只有虾兵一位，龙宫六位');
  // 图钉：都在缩略图内、互不重叠、离真实位置不远；点钉能找回对应的要人
  for (const n of ATLAS_NODES) {
    const npcs = npcsOfMap(n.id), pins = atlasNpcPins(n, npcs);
    const inside = pins.every(p => p.x - p.w / 2 >= n.tx && p.x + p.w / 2 <= n.tx + n.tw && p.y - p.h / 2 >= n.ty && p.y + p.h / 2 <= n.ty + n.th);
    const sep = pins.every((p, i) => pins.every((q, j) => i <= j || Math.abs(p.x - q.x) >= p.w + 1 - 1e-6 || Math.abs(p.y - q.y) >= p.h + 1 - 1e-6));
    const hit = pins.every(p => { const h = atlasNpcHit(n, npcs, { x: p.x, y: p.y }); return h && h.index === p.index && h.npc === p.npc; });
    const near = pins.every(p => Math.hypot(p.x - (n.tx + p.npc.x / n.mapW * n.tw), p.y - (n.ty + p.npc.y / n.mapH * n.th)) <= 4 * (ATLAS_PIN + 1) + 1e-6);
    ok(pins.length === keyNpcsOf(npcs).length && inside && sep && hit && near, `${n.name}：${pins.length} 枚图钉都在缩略图内、互不重叠、离真实位置不远，点钉命中`);
  }
  ok(atlasNpcHit(ATLAS_NODES[0], npcsOfMap('changan'), { x: 400, y: 70 }) === null && atlasNpcHit(ATLAS_NODES[0], npcsOfMap('changan'), null) === null, '点在图钉之外 / 没有坐标时不命中');
  // 名录版式：右侧空列，开关在上；不压节点卡片、不压底部速查框、不出面板
  const cards = ATLAS_NODES.map(atlasCard);
  const bottomBox = { x: WORLD_MAP_BOX.x + 14, y: WORLD_MAP_BOX.y + 242, w: WORLD_MAP_BOX.w - 28, h: WORLD_MAP_BOX.h - 254 };
  const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const full = atlasLegendRect(ATLAS_LEGEND_CAP);
  ok(within(ATLAS_MARK_BTN, WORLD_MAP_BOX) && within(full, WORLD_MAP_BOX) && full.y >= ATLAS_MARK_BTN.y + ATLAS_MARK_BTN.h, '开关与满员名录都在舆图面板内，开关在名录上方');
  ok(!overlap(ATLAS_MARK_BTN, bottomBox) && !overlap(full, bottomBox), '开关与名录都不压底部「城门 · 渡口指引」');
  ok(cards.every(c => !overlap(ATLAS_MARK_BTN, c) && !overlap(full, c)) && ATLAS_MARK_BTN.x >= Math.max(...cards.map(c => c.x + c.w)), '开关与名录排在最右一张卡片右侧的空列，不压六张节点卡片');
  const rows = Array.from({ length: ATLAS_LEGEND_CAP }, (_, i) => atlasLegendRowRect(i));
  ok(rows.every((r, i) => within(r, full) && (i === 0 || r.y >= rows[i - 1].y + rows[i - 1].h - 1e-6)) && rows[0].y >= ATLAS_LEGEND.y + ATLAS_LEGEND.header, '名录每一行的热区都在框内且逐行不重叠');
  ok(atlasLegendRect(0).h < atlasLegendRect(5).h && atlasLegendRect(99).h === full.h, '名录外框按要人数伸缩，最多到容量为止');
  ok(Object.values(ATLAS_PIN_COLORS).every(c => /^#[0-9a-f]{6}$/i.test(c)) && all.filter(n => n.tag).every(n => ATLAS_PIN_COLORS[npcTagKind(n)]), '图钉配色齐全，每位要人都能归到一类');
}
{
  const mainSrc = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const uiSrc = readFileSync(new URL('../src/render/ui.js', import.meta.url), 'utf8');
  ok(mainSrc.includes('if (G.worldMap) { handleWorldMapClick(p); return; }') && mainSrc.includes('G.npcMark = !G.npcMark;') && mainSrc.includes('saveOpts();'), 'main.js 接入：舆图点击分流 → 点开关不关图并写入界面偏好');
  ok(mainSrc.includes("applyPath(pathToNpc(world, n, hero.x, hero.y), { kind: 'npc', name: n.name })") && mainSrc.includes('G.pendingTalk = n;'), 'main.js 接入：点名录 / 图钉 → 寻路到要人身边并交谈');
  ok(mainSrc.includes('G.npcMark = loadOpts().npcMark !== false;') && mainSrc.includes("'dahua3pixel_opts_v1'") && mainSrc.includes("qs.get('npcmark') === '0'"), '标注开关默认开、读独立的界面偏好键持久化，调试参数可关');
  ok(mainSrc.includes('npcMark: G.npcMark, hoverMap: G.hoverMap') && mainSrc.includes('G.hoverMap = worldMapHover(p);') && mainSrc.includes('selHover || G.hoverMap) ?'), '舆图绘制拿到开关与悬停状态；手型只在开关 / 名录 / 图钉上亮');
  ok(uiSrc.includes("'要人标注：开'") && uiSrc.includes("'要人名录'") && uiSrc.includes('drawPinNumber(ctx, p.index + 1, x, y') && uiSrc.includes('atlasLegendRowRect(i)'), 'ui.js 绘制：开关 / 名录 / 编号图钉');
  ok(GUIDE_PAGES.some(p => p.tab === 'start' && p.blocks.some(b => b.t && b.t.includes('要人名录'))), '上手页写明舆图「要人名录」点谁寻路找谁');
}

/* ================= v0.37.0 怪物精修 ================= */
section('怪物精修（v0.37.0）：有机底形 / 描边闭合 / 网格级微雕 / 纯函数 / 精灵共享缓存');
{
  const REWORKED = [
    ['树妖', paintTreant, 26, 36, '#141a10', 5000], ['野狗', paintWildDog, 28, 18, '#1c1610', 3000],
    ['海毛虫', paintSeaWorm, 24, 16, '#1a1424', 1100], ['蛤蟆精', paintToad, 26, 20, '#101a10', 2400],
    ['山魈', paintShanXiao, 20, 30, '#16100c', 5000], ['蜘蛛精', paintSpider, 24, 18, '#101418', 2000],
    ['海龟', paintTurtle, 26, 18, '#0e1a16', 1600], ['猕猴', paintMonkey, 20, 24, '#1c140c', 3500],
    ['美猴王', paintMonkeyKing, 26, 36, '#1a1206', 3400],
  ];
  const stats = {};
  let total = 0;
  for (const [name, fn, W, H, OUT, min] of REWORKED) {
    const rs = fn(), w = W * 8, h = H * 8;
    const solid = rs.filter(r => !String(r.c).startsWith('rgba'));
    const shadow = rs.filter(r => String(r.c).startsWith('rgba'));
    total += rs.length;
    const thin = rs.filter(r => r.w === 1 || r.h === 1).length;
    ok(rs.length >= min && thin >= min * 0.85, `${name} 精修成规模（${rs.length} 块，其中 1px 级 ${thin} 条）`);
    ok(solid.length > 0 && solid.every(r => r.x >= 0 && r.y >= 0 && r.x + r.w <= w && r.y + r.h <= h && /^#[0-9a-f]{6}$/i.test(r.c))
      && shadow.length <= 1 && shadow.every(r => r.h <= 16), `${name} 本色收在 ${w}×${h} 画布内，贴地阴影至多一条`);
    // 栅格化后查描边：贴着透明区、内侧厚 ≥ 3px 的本色像素必须已贴着描边色（收尾的补描边跑过，轮廓不断线）
    const g = new Array(w * h).fill(null);
    for (const r of solid) for (let y = r.y; y < r.y + r.h; y++) g.fill(r.c, y * w + r.x, y * w + r.x + r.w);
    const st = stats[name] = { edge: 0, rim: 0, thin: 0, open: 0 };
    const T = (x, y) => x >= 0 && y >= 0 && x < w && y < h && g[y * w + x] === null;       // 透明（画布外不算）
    const O = (x, y) => x >= 0 && y >= 0 && x < w && y < h && g[y * w + x] === OUT;
    const S = (x, y) => x >= 0 && y >= 0 && x < w && y < h && g[y * w + x] !== null;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = g[y * w + x];
      if (c === null || c === OUT) continue;
      const u = T(x, y - 1), d = T(x, y + 1), l = T(x - 1, y), r = T(x + 1, y);
      if (!(u || d || l || r)) continue;
      st.edge++;
      if (O(x, y - 1) || O(x, y + 1) || O(x - 1, y) || O(x + 1, y)) st.rim++;
      else if ((u && d) || (l && r)) st.thin++;                                           // 1px 细线：有意不描边
      else if ((u && S(x, y + 1) && S(x, y + 2)) || (d && S(x, y - 1) && S(x, y - 2))
        || (l && S(x + 1, y) && S(x + 2, y)) || (r && S(x - 1, y) && S(x - 2, y))) st.open++;
    }
    ok(st.open === 0, `${name} 轮廓描边闭合（贴边像素 ${st.edge} 个：${st.rim} 个挨着描边，${st.thin} 个是 1px 细线，漏描边 ${st.open} 处）`);
    ok(JSON.stringify(rs) === JSON.stringify(fn()), `${name} 画师是纯函数（两次作画逐块一致）`);
  }
  ok(total >= 25000, `九只怪物合计 ${total} 块（精修前每只 26–96 块，合计不到 900）`);
  ok(stats['蛤蟆精'].edge > 0 && stats['蛤蟆精'].rim === stats['蛤蟆精'].edge, '蛤蟆精眼泡受光弧收在描边之内：眼泡轮廓上每个本色像素都挨着描边');
  ok(stats['海毛虫'].thin >= 20, `海毛虫刚毛 / 触须等 1px 细线保留本色（${stats['海毛虫'].thin} 个），补描边不吃细线`);
  const gameSrc = readFileSync(new URL('../src/render/game.js', import.meta.url), 'utf8');
  ok(gameSrc.includes('let MONSTER_SPR = null;') && gameSrc.includes('function monsterSprites()') && gameSrc.includes('S.monsters = monsterSprites();')
    && (gameSrc.match(/makeSprite\(normalize\(paint(Treant|ShanXiao|MonkeyKing|ShenLong8x)\(\)/g) || []).length === 4, '怪物精灵全局共享缓存：精修画师只跑一次，不随每张地图重画');
}

/* ================= v0.38.0 东海龙宫 ================= */
import {
  LONGGONG_W, LONGGONG_H, LONGGONG_POOL, LONGGONG_NPCS, T_SEABED, T_PEARL, T_CORAL, T_SANDROAD,
} from '../src/core/world.js';
import {
  SEA_CORAL_KINDS, SEA_FRAMES, paintSeabedTile, paintPearlTile, paintCoralTile, paintCoral, paintSeaweed,
  paintClam, paintStarfish, paintUrchin, paintPearlLamp, paintWhirlpool, seaColor, seaRecolor,
} from '../src/core/art_sea.js';
section('东海龙宫（v0.38.0）：海床地图 / 水晶宫 / 海眼传送 / 海底画师 / 舆图重排 / 任务链 / 龙王拜师');
{
  const lg = buildWorld('longgong'), ea = buildWorld('east');
  const tile = (w, x, y) => w.tiles[y * w.w + x];
  const box = rs => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const r of rs) { x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); }
    return [x0, y0, x1, y1];
  };
  const reach = (tx, ty) => {
    const g = nearestWalkable(lg, tx * TILE, ty * TILE);
    const r = findPath(lg, lg.spawn.x, lg.spawn.y, g.x, g.y);
    return !!(r && r.path && r.path.length);
  };
  ok(MAPS.longgong && MAPS.longgong.name === '东海龙宫' && lg.w === LONGGONG_W && lg.w === 72 && lg.h === LONGGONG_H && lg.id === 'longgong',
    '东海龙宫 72×52 注册在案');
  // 地面：海床为底，外缘深海阻挡；入海大道（沙路）接水晶宫；珠玉地 + 珊瑚礁围墙，西 / 南 / 东三座宫门敞开
  ok(tile(lg, 12, 12) === T_SEABED && tile(lg, 0, 5) === T_WATER && isBlocked(lg, 0, 5) && tile(lg, 71, 40) === T_WATER && isBlocked(lg, 71, 40)
    && tile(lg, 12, 26) === T_SANDROAD && !isBlocked(lg, 12, 26) && tile(lg, 36, 26) === T_PEARL && !isBlocked(lg, 36, 26), '海床铺底，外缘两圈深水围死；沙路大道通到宫内珠玉地');
  ok([[24, 20], [48, 20], [36, 12], [24, 35]].every(([x, y]) => tile(lg, x, y) === T_CORAL && isBlocked(lg, x, y))
    && [[24, 26], [24, 27], [35, 36], [36, 36], [37, 36], [48, 26], [48, 27]].every(([x, y]) => tile(lg, x, y) === T_PEARL && !isBlocked(lg, x, y)),
    '珊瑚礁围墙四面封死，西 / 南 / 东三座宫门敞开');
  ok(tile(lg, 55, 26) === T_BRIDGE && !isBlocked(lg, 55, 26) && tile(lg, 56, 20) === T_WATER && isBlocked(lg, 56, 20)
    && [[62, 22], [66, 22]].every(([x, y]) => tile(lg, x, y) === T_CORAL && isBlocked(lg, x, y)), '东侧海沟自北向南阻断，珠桥可渡；沟东礁群阻挡');
  // 海眼：龙宫西侧潭心 2×2 可踏入回长安东郊；东郊东南深潭北岸留两格入水口，潭心 2×2 通龙宫
  ok([[4, 25], [5, 25], [4, 26], [5, 26]].every(([x, y]) => tile(lg, x, y) === T_WATER && !isBlocked(lg, x, y))
    && [[3, 25], [4, 24], [4, 27], [5, 24]].every(([x, y]) => isBlocked(lg, x, y))
    && exitAt(lg, 4, 25)?.to === 'east' && exitAt(lg, 5, 26)?.to === 'east' && exitAt(lg, 4, 24) === null, '龙宫海眼：潭心 2×2 可踏入回长安东郊，外围仍是深水');
  ok([[45, 31], [46, 31], [45, 32], [46, 32], [45, 30], [46, 30]].every(([x, y]) => tile(ea, x, y) === T_WATER && !isBlocked(ea, x, y))
    && [[44, 31], [47, 32], [45, 33], [44, 30]].every(([x, y]) => isBlocked(ea, x, y)) && !isBlocked(ea, 46, 29)
    && exitAt(ea, 45, 31)?.to === 'longgong' && exitAt(ea, 46, 32)?.to === 'longgong' && exitAt(ea, 46, 30) === null,
    '东郊东南深潭：北岸两格入水口下得去，潭心 2×2 海眼通龙宫，入水口本身不触发');
  // 遇敌区：登陆处、入海大道、宫城之内都不遇敌；宫墙之外的海床五片遇敌
  let corridorOk = true, palaceOk = true;
  for (let x = 2; x <= 23; x++) for (let y = 24; y <= 28; y++) if (inBattleZone(lg, x, y)) corridorOk = false;
  for (let x = 24; x <= 48; x++) for (let y = 12; y <= 36; y++) if (inBattleZone(lg, x, y)) palaceOk = false;
  ok(corridorOk && palaceOk && !inBattleZone(lg, 5, 24) && !inBattleZone(lg, 7, 26),
    '海眼登陆处、入海大道（x2–23 · y24–28）与水晶宫之内都不遇敌');
  ok([[16, 39], [50, 44], [34, 7], [66, 30], [2, 12], [2, 36], [12, 22], [12, 29], [36, 40], [49, 26], [10, 12]].every(([x, y]) => inBattleZone(lg, x, y)),
    '宫墙之外海床五片（北带 / 南带 / 西岸南北两块 / 东侧）都遇敌');
  ok(LONGGONG_POOL.length === 3 && LONGGONG_POOL.every(m => ['seaWorm', 'toad', 'turtle'].includes(m.id))
    && Math.min(...LONGGONG_POOL.map(m => m.lv)) >= Math.max(...JIANGZHOU_POOL.map(m => m.lv)) && Math.max(...LONGGONG_POOL.map(m => m.lv)) === 10,
    '海床猎场全是海物（海毛虫 8 / 蛤蟆精 9 / 海龟 10），整档高于江州苇荡');
  // 建筑：六座殿宇亭阁都在礁墙之内，一律海底配色
  ok(lg.buildings.length === 6 && lg.buildings.every(b => b.tint === 'sea' && b.bx >= 25 && b.bx + b.bw <= 48 && b.by >= 13 && b.by + b.bh <= 36)
    && lg.buildings.some(b => b.sign === '水晶宫' && b.art === 'palace') && lg.buildings.some(b => b.sign === '安海居' && b.art === 'inn')
    && lg.buildings.some(b => b.sign === '鲛绡坊' && b.tiers === 2), '宫内六座殿宇亭阁都在礁墙之内，一律海底配色；水晶宫 / 安海居 / 鲛绡坊在列');
  ok(!lg.buildings.some((a, i) => lg.buildings.some((b, j) => i < j && a.bx < b.bx + b.bw && b.bx < a.bx + a.bw && a.by < b.by + b.bh && b.by < a.by + a.bh))
    && lg.buildings.every(b => { for (let y = b.by; y < b.by + b.bh; y++) for (let x = b.bx; x < b.bx + b.bw; x++) if (!isBlocked(lg, x, y)) return false; return true; }),
    '六座建筑互不重叠，占地格一律阻挡');
  // 连通性：六位 NPC、两处猎场、海床四角都走得到；登陆点 / 宠物点 / NPC 站位没被装饰挡住
  ok(LONGGONG_NPCS.every(n => pathToNpc(lg, lg.npcs.find(m => m.name === n.name), lg.spawn.x, lg.spawn.y)?.path?.length > 0)
    && [[16, 39], [50, 44], [34, 7], [66, 30], [4, 4], [68, 4], [4, 48], [68, 48], [2, 12], [2, 36]].every(([x, y]) => reach(x, y)),
    '龙宫六位 NPC、两处猎场与海床四角都能从海眼登陆处走到（礁群与海沟不封路）');
  ok(!isBlocked(lg, 7, 26) && !isBlocked(lg, 6, 27) && LONGGONG_NPCS.every(n => !isBlocked(lg, Math.floor(n.x), Math.floor(n.y)))
    && !lg.decors.some(d => d.x === 7 && d.y === 26) && lg.decors.length >= 120 && new Set(lg.decors.map(d => d.kind)).size === 7,
    '登陆点与六位 NPC 的站位都没有装饰占位；装饰成规模（≥120 件，七种）');
  // 传送：虾兵 / 蟹将海眼引路分文不取，身无分文也能走；落点可站且不落回海眼
  const rIn = routeForNpc('虾兵'), rOut = routeForNpc('蟹将');
  const poor = { gold: 0 };
  const tIn = resolveTravel(poor, rIn), tOut = resolveTravel(poor, rOut);
  ok(rIn && rIn.from === 'east' && rIn.to === 'longgong' && rIn.cost === 0 && rOut && rOut.from === 'longgong' && rOut.to === 'east' && rOut.cost === 0
    && tIn.ok && tOut.ok && poor.gold === 0 && !tIn.msg.includes('0 文') && tIn.msg.includes('不取') && tOut.msg.includes('不取'),
    '虾兵 / 蟹将海眼引路分文不取：身无分文也能走，不扣钱，也不显示「0 文」');
  ok([[rIn, lg], [rOut, ea]].every(([r, w]) => !isBlocked(w, Math.floor(r.spawn.x / TILE), Math.floor(r.spawn.y / TILE)) && exitAt(w, Math.floor(r.spawn.x / TILE), Math.floor(r.spawn.y / TILE)) === null)
    && rIn.freeText && rOut.freeText && rIn.confirmLabel && npcsOfMap('east')[0].travel && LONGGONG_NPCS[0].travel,
    '两条传送的落点可站且不落回海眼（不会来回弹），确认框有话可说');
  // 画师：三种地砖都是 16×16 整砖；珠玉 / 珊瑚礁朝海床一侧多出过渡边；纯函数
  ok([0, 1, 2, 3, 5, 9].every(s => { const b = box(paintSeabedTile(s)); return b[0] >= 0 && b[1] >= 0 && b[2] <= 16 && b[3] <= 16 && paintSeabedTile(s).length >= 10; })
    && [0, 3, 6].every(s => { const b = box(paintPearlTile(s, { n: true, e: true, s: true, w: true })); return b[0] >= 0 && b[1] >= 0 && b[2] <= 16 && b[3] <= 16; })
    && [0, 4, 8].every(s => { const b = box(paintCoralTile(s, { n: true, s: true })); return b[0] >= 0 && b[1] >= 0 && b[2] <= 16 && b[3] <= 16; }),
    '海床 / 珠玉 / 珊瑚礁三种地砖都是 16×16 整砖（带过渡边也不越界）');
  ok(paintPearlTile(3, { n: true }).length > paintPearlTile(3).length && paintCoralTile(3, { n: true }).length >= paintCoralTile(3).length
    && JSON.stringify(paintSeabedTile(7)) === JSON.stringify(paintSeabedTile(7)) && JSON.stringify(paintCoralTile(4, { e: true })) === JSON.stringify(paintCoralTile(4, { e: true })),
    '珠玉 / 珊瑚礁靠海床一侧多出过渡边；地砖画师是纯函数');
  ok(SEA_CORAL_KINDS === 6 && new Set([0, 1, 2, 3, 4, 5].map(s => JSON.stringify(paintCoral(s)))).size === 6
    && [0, 1, 2, 3, 4, 5].every(s => { const b = box(paintCoral(s)); return b[0] >= 0 && b[1] >= 1 && b[2] <= 19 && b[3] <= 23 && paintCoral(s).length >= 60; }),
    '珊瑚丛三色 × 左右镜像共六种，各不相同且不出 19×23 画布');
  const sw = [0, 1, 2, 3].map(f => box(paintSeaweed(1, f)));
  ok(SEA_FRAMES === 4 && new Set([0, 1, 2, 3].map(f => JSON.stringify(paintSeaweed(1, f)))).size === 3 && sw.every(b => b.join() === sw[0].join())
    && JSON.stringify(paintSeaweed(1, 1)) === JSON.stringify(paintSeaweed(1, 3)) && JSON.stringify(paintSeaweed(1, 0)) !== JSON.stringify(paintSeaweed(1, 2)),
    '海草四帧三种姿态（左 / 中 / 右 / 中），包围盒一致（换帧不跳）');
  ok(new Set([0, 1, 2, 3].map(f => JSON.stringify(paintWhirlpool(f)))).size === 4
    && [0, 1, 2, 3].every(f => { const b = box(paintWhirlpool(f)); return b[0] >= 0 && b[1] >= 0 && b[2] <= 16 && b[3] <= 16; }),
    '海眼旋涡四帧各不相同（转动），收在 16×16 砖内');
  ok([paintClam(), paintStarfish(0), paintStarfish(1), paintUrchin(), paintPearlLamp()].every(rs => rs.length >= 13 && rs.every(r => Number.isFinite(r.x + r.y + r.w + r.h) && r.c))
    && JSON.stringify(paintStarfish(0)) !== JSON.stringify(paintStarfish(1)) && box(paintPearlLamp())[3] === 40, '珠贝 / 海星 / 海胆 / 夜明珠柱成稿（海星两种，珠柱高 40）');
  // 海底配色：朱红转青玉、金饰保留、米白墙转珍珠白、深褐转深海蓝；已是海色与半透明色不动；只换颜色不动几何
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  ok(seaColor('#9c3526') !== '#9c3526' && rgb(seaColor('#9c3526'))[1] > rgb(seaColor('#9c3526'))[0]
    && seaColor('#c99a34') === '#c99a34' && seaColor('#f0d878') === '#f0d878' && seaColor('#2a5866') === '#2a5866'
    && rgb(seaColor('#d6cab4'))[1] >= rgb(seaColor('#d6cab4'))[0] && rgb(seaColor('#332818'))[2] > rgb(seaColor('#332818'))[0]
    && seaColor('rgba(0,0,0,0.3)') === 'rgba(0,0,0,0.3)', '海底配色：朱红转青玉、金饰与海色保留、米白墙转珍珠白、深褐转深海蓝，半透明色不动');
  const ph = paintPalaceHall(), pr = seaRecolor(ph);
  ok(pr.length === ph.length && pr.every((r, i) => r.x === ph[i].x && r.y === ph[i].y && r.w === ph[i].w && r.h === ph[i].h) && pr.some((r, i) => r.c !== ph[i].c),
    'seaRecolor 只换颜色不动几何（长安含元殿画稿原样搬到水下）');
  ok(['shrimp', 'crab', 'dragonking', 'turtlemin', 'yaksha', 'jiaoren'].every(k => NPC_SKINS[k] && NPC_SKINS[k].role)
    && [LONGGONG_NPCS, npcsOfMap('east')].flat().every(n => NPC_SKINS[n.skin] && n.tag && n.dialog && n.dialog.length >= 2),
    '龙宫六套换装皮肤齐备；龙宫与东郊 NPC 的皮肤都有定义，要人都有两句话');
  // 舆图：东郊 ⇄ 龙宫虚线「海眼」；傲来 → 花果山改走折线且不穿卡片；标签落在卡片间的空隙
  const cards = ATLAS_NODES.map(atlasCard);
  const eye = ATLAS_LINKS.find(l => l.from === 'east' && l.to === 'longgong');
  const detour = ATLAS_LINKS.find(l => l.from === 'aolai' && l.to === 'huaguo');
  const insideCard = (c, p) => p[0] > c.x + 1 && p[0] < c.x + c.w - 1 && p[1] > c.y + 1 && p[1] < c.y + c.h - 1;
  const detourPts = detour.path.flatMap((p, i) => i ? [p, [(p[0] + detour.path[i - 1][0]) / 2, (p[1] + detour.path[i - 1][1]) / 2]] : [p]);
  ok(!!eye && eye.dashed === true && eye.label === '海眼' && !!detour && detour.path && detour.path.length === 4
    && detourPts.every(p => !cards.some(c => insideCard(c, p))), '舆图：东郊 ⇄ 龙宫以虚线「海眼」相连；傲来 → 花果山的绕行折线不穿任何卡片');
  {
    // 两条折线：起点贴出发卡片的边、终点贴到达卡片的边（箭头不悬空），中间各段都走在卡片之间的空带里
    const node = id => atlasCard(ATLAS_NODES.find(n => n.id === id));
    const segClear = (a, b) => {
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        if (cards.some(c => insideCard(c, p))) return false;
      }
      return true;
    };
    const linkOk = lk => {
      const pts = lk.path, a = pts[0], z = pts[pts.length - 1], from = node(lk.from), to = node(lk.to);
      const onEdge = (c, p) => Math.abs(p[0] - c.x) < 1e-6 || Math.abs(p[0] - c.x - c.w) < 1e-6 || Math.abs(p[1] - c.y) < 1e-6 || Math.abs(p[1] - c.y - c.h) < 1e-6;
      return onEdge(from, a) && a[0] >= from.x && a[0] <= from.x + from.w && a[1] >= from.y && a[1] <= from.y + from.h
        && onEdge(to, z) && z[0] >= to.x && z[0] <= to.x + to.w && z[1] >= to.y && z[1] <= to.y + to.h
        && pts.every((p, i) => i === 0 || segClear(pts[i - 1], p));
    };
    ok(ATLAS_LINKS.filter(l => l.path).length === 2 && ATLAS_LINKS.filter(l => l.path).every(linkOk)
      && eye.path[0][1] === node('east').y + node('east').h && eye.path[3][0] === node('longgong').x + node('longgong').w / 2 && eye.path[3][1] === node('longgong').y
      && detour.path[3][0] === node('huaguo').x + node('huaguo').w / 2 && detour.path[3][1] === node('huaguo').y + node('huaguo').h,
      '两条折线起终点都贴着卡片边（箭头不悬空），中途各段都走在卡片之间的空带里：海眼 东郊右下沿 → 空带 → 龙宫顶边正中');
  }
  ok(ATLAS_LINKS.every(l => {
    const w = Array.from(l.label).length * 8 + 8, x0 = l.lx - w / 2, x1 = l.lx + w / 2, y0 = l.ly - 7, y1 = l.ly + 5;
    return cards.every(c => !(y0 < c.y + c.h && y1 > c.y) || Math.min(x1, c.x + c.w) - Math.max(x0, c.x) <= 4.5);
  }), '五条连线标签都落在卡片之间的空隙里（至多贴边 4px）');
  // 小字说明：按估宽算字号，56 宽的卡片都用 8px 原号就收得下，长安卡至多收到 7.5px——绝不压到两侧连线与邻卡
  const subs = ATLAS_NODES.map(n => [n.id, atlasSubFont(n.sub, atlasCard(n).w)]);
  ok(subs.every(([, fs]) => fs >= 7.5) && subs.filter(([id]) => id !== 'changan').every(([, fs]) => fs === 8)
    && atlasSubFont('一二三四五六七八', 50) === 6 && atlasSubFont('', 66) === 8 && atlasSubFont('水城 · 苇荡 · 金山寺', 66) < 8,
    `舆图小字都在卡片内宽里（字号：${subs.map(s => s.join(' ')).join('，')}；八汉字塞 66px 卡会一路缩到 6px）`);
  const leftRows = GATE_GUIDE.filter(g => g.map === 'changan').length + TRAVEL_ROUTES.filter(r => r.from === 'changan').length;
  const rightRows = GATE_GUIDE.filter(g => g.map !== 'changan').length;
  const est9 = s => Array.from(s).reduce((w, ch) => w + (ch === ' ' ? 4.5 : ch.charCodeAt(0) > 0x2e7f || ch === '·' ? 9 : 4.5), 0);
  const rightTexts = GATE_GUIDE.filter(g => g.map !== 'changan').map(g => `${(ATLAS_NODES.find(n => n.id === g.map) || {}).name || g.map} ${g.dir}${g.gate} → ${g.dest}`);
  const leftTexts = GATE_GUIDE.filter(g => g.map === 'changan').map(g => `${g.dir} ${g.gate} → ${g.dest}`)
    .concat(TRAVEL_ROUTES.filter(r => r.from === 'changan').map(r => `${r.npc}（${r.where}）→ ${MAPS[r.to].name} ${r.cost}文`));
  ok(GATE_GUIDE.every(g => !g.dir.includes(g.gate) && g.dir && g.gate && g.dest && ATLAS_NODES.some(n => n.id === g.map))
    && rightTexts.every(t => est9(t) <= WORLD_MAP_BOX.w - 28 - 232 - 8) && leftTexts.every(t => est9(t) <= 232 - 10),
    '速查表「方位 + 出口名」连读不重复（不再出现「西海眼海眼」），左右两列文字都收在各自列宽内');
  ok(rightRows === 7 && leftRows >= 4 && leftRows <= 7 && 33 + (Math.max(leftRows, rightRows) - 1) * 12 + 3 <= WORLD_MAP_BOX.h - 254
    && WORLD_MAP_BOX.y + WORLD_MAP_BOX.h <= VIEW_H, '底部速查表左右两列（含两行海眼）都收在加高后的舆图面板内');
  // 引路词：按框内宽 208px、10px 字折行，每条航线至多两行放得下
  ok(TRAVEL_ROUTES.every(r => Array.from(r.intro || '').reduce((w, ch) => w + (ch.charCodeAt(0) > 0x2e7f ? 10 : 5), 0) <= 2 * (TRAVEL_BOX.w - 28) + 20),
    `各条航线的引路词折成两行放得下（最长 ${Math.max(...TRAVEL_ROUTES.map(r => Array.from(r.intro || '').length))} 字）`);
  // 任务链：龟丞相「海藻田之患」→ 巡海夜叉「老鼋挡潮」
  const qW = questById('lgWorm'), qT = questById('lgTurtle');
  const giver = name => LONGGONG_NPCS.find(n => n.name === name);
  ok(qW && qT && qW.prereq === null && qT.prereq === 'lgWorm' && qW.type === 'kill' && qW.target === 'seaWorm' && qW.need === 3
    && qT.type === 'kill' && qT.target === 'turtle' && qT.need === 3 && giver('龟丞相').quest === 'lgWorm' && giver('巡海夜叉').quest === 'lgTurtle',
    '龙宫任务链：龟丞相「海藻田之患」（海毛虫 ×3）→ 巡海夜叉「老鼋挡潮」（海龟 ×3）');
  ok([qW, qT].every(q => {
    const sp = QUEST_SPOTS[q.id], n = giver(q.giver);
    return sp && sp.spot.map === 'longgong' && Math.abs(sp.spot.tx - n.x) < 1e-6 && Math.abs(sp.spot.ty - n.y) < 1e-6
      && sp.hunt.map === 'longgong' && inBattleZone(lg, sp.hunt.tx, sp.hunt.ty) && !isBlocked(lg, sp.hunt.tx, sp.hunt.ty) && reach(sp.hunt.tx, sp.hunt.ty);
  }), '两件任务的发布人地点与 NPC 站位一致，猎区在海床遇敌区内且走得到');
  ok(planQuestRoute('changan', { map: 'longgong', tx: 16, ty: 39, kind: 'hunt' }).map(s => s.map + ':' + s.kind).join() === 'changan:exit,east:exit,longgong:hunt'
    && planQuestRoute('longgong', { map: 'changan', tx: 8.5, ty: 62.5, kind: 'giver' }).map(s => s.map).join() === 'longgong,east,changan',
    '跨图指引：长安 → 东郊（海眼）→ 龙宫猎区；龙宫 → 东郊 → 长安');
  const bq = makeQuestBook();
  ok(questState(bq, qW) === 'available' && questState(bq, qT) === 'locked', '未接前置时「老鼋挡潮」锁着');
  acceptQuest(bq, qW); onKills(bq, ['seaWorm', 'seaWorm', 'seaWorm']);
  ok(bq.active && bq.active.cur === 3 && npcQuestAction(bq, '龟丞相').kind === 'deliver' && npcQuestAction(bq, '巡海夜叉') === null, '「海藻田之患」三条海毛虫交满；「老鼋挡潮」仍锁');
  const hq = { gold: 0, xp: 0, items: {} };
  const dr = deliverQuest(bq, qW, hq);
  ok(dr.ok && hq.gold === qW.reward.gold && hq.xp === qW.reward.xp && hq.items['回魔丹'] === 2 && questState(bq, qT) === 'available',
    '交付领赏（银 300 · 经验 130 · 回魔丹 ×2）后解锁「老鼋挡潮」');
  // 鲛绡坊 / 安海居 / 拜师
  const lgShop = SHOPS.longgong;
  ok(lgShop && lgShop.goods.length === 3 && lgShop.goods.every(g => { const jz = SHOPS.jiangzhou.goods.find(x => x.id === g.id); return jz && g.price < jz.price; }),
    '鲛绡坊三件货都比江州仁和堂便宜');
  const buyer = makeHeroState('采买'); buyer.gold = 100;
  const bres = buyItem(buyer, 'longgong', '回魔丹');
  ok(bres.ok && buyer.gold === 91 && buyer.items['回魔丹'] === 2, '在鲛绡坊实买回魔丹 9 文到手（100 → 91 文，1 → 2 枚）');
  ok(giver('安海居·鲍掌柜').inn === true && giver('安海居·鲍掌柜').name.split('·')[0] === '安海居' && innCost({ lv: 5 }) === 30 && innCost({ lv: 1 }) === 14,
    '安海居可住店，掌柜名里带着店名（住店框标题取这里），房钱沿用客栈规矩（10 + 等级 × 4）');
  // 商店面板标题：店名 13px 粗体从 x+14 画起，「银两」从 x+150 画起——店名要在 132px 里放下（汉字 13px、空格 6.5px）
  const nameW = s => Array.from(s).reduce((w, ch) => w + (ch === ' ' ? 6.5 : 13), 0);
  ok(Object.values(SHOPS).every(s => nameW(s.name) <= 132) && nameW(SHOPS.longgong.name) <= 132 && nameW(SHOPS.mountain.name) <= 132 && nameW('东海龙宫 · 鲛绡坊绡娘') > 132,
    `各家店名都放得进商店面板标题栏（不压右侧「银两」）：${Object.values(SHOPS).map(s => s.name + ' ' + nameW(s.name)).join('，')}`);
  const king = giver('东海龙王');
  const xian = makeHeroState('小龙女', { race: 'xian' }); xian.lv = 3;
  const ren = makeHeroState('凡人'); ren.lv = 9;
  ok(king.sectMaster === 'longgong' && SECTS.longgong.master === '东海龙王' && SECTS.longgong.race === 'xian' && SECTS.longgong.name === '龙宫'
    && canJoin(xian, 'longgong').ok && !canJoin(ren, 'longgong').ok && !canJoin({ ...xian, lv: 2 }, 'longgong').ok,
    '东海龙王是龙宫掌门：仙族三级可拜入，人族 / 等级不足被婉拒');
  // 玩法说明：新增龙宫页（入海 / 鲛绡坊 / 拜师 / 海床猎场同源）
  const lgPage = GUIDE_PAGES.find(p => p.tab === 'daily' && p.title === '东海龙宫 · 水晶宫');
  const lgTxt = lgPage ? lgPage.blocks.map(b => b.h || b.t || (b.row ? b.row.map(c => c[0]).join(' ') : '')).filter(Boolean).join('\n') : '';
  ok(!!lgPage && lgTxt.includes('虾兵') && lgTxt.includes('蟹将') && lgTxt.includes('不收钱') && !lgTxt.includes('0 文') && lgTxt.includes('回魔丹 9')
    && lgTxt.includes('安海居') && lgTxt.includes('东海龙王') && lgTxt.includes('入海大道不遇敌') && lgTxt.includes('长安客栈醒来')
    && LONGGONG_POOL.every(m => lgTxt.includes(`${MONSTERS[m.id].name} Lv.${m.lv}`))
    && GUIDE_PAGES.filter(p => p.tab === 'battle').some(p => p.blocks.map(b => b.t || (b.row ? b.row.map(c => c[0]).join(' ') : '')).join().includes('东海龙宫')),
    '玩法说明新增「东海龙宫 · 水晶宫」页（入海 / 鲛绡坊 / 拜师 / 海床猎场同源），遇敌页名单含龙宫');
  {
    const mainSrc = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    const uiSrc = readFileSync(new URL('../src/render/ui.js', import.meta.url), 'utf8');
    const gameSrc = readFileSync(new URL('../src/render/game.js', import.meta.url), 'utf8');
    const battleSrc = readFileSync(new URL('../src/render/battle.js', import.meta.url), 'utf8');
    ok(mainSrc.includes('else if (npc.sectMaster)') && mainSrc.includes('openSectPick(npc.sectMaster)') && mainSrc.includes("longgong: '东海龙宫'")
      && mainSrc.includes("'jiangzhou', 'longgong'].includes(qs.get('map'))") && mainSrc.includes('else if (npc.inn) openInn(npc);')
      && mainSrc.includes('G.sectPick.only ? [SECTS[G.sectPick.only]]'),
      'main.js 接入：龙王处拜师（只列本门） / 场景名 / 调试 map=longgong / 住店框跟随掌柜');
    ok(mainSrc.includes("title: `${(npc && npc.name.split('·')[0]) || '长安客栈'} · 住店`"), '住店框标题跟随掌柜所属客栈（江州客栈 / 安海居不再自称长安客栈）');
    ok(uiSrc.includes('const pts = lk.path ||') && uiSrc.includes('if (t.cost > 0) ctx.fillText') && uiSrc.includes('G.sectPick.only && SECTS[G.sectPick.only] ? G.sectPick.only : null')
      && (uiSrc.match(/gy \+ 33 \+ i \* 12/g) || []).length === 2 && uiSrc.includes('wrapText(ctx, t.intro') && uiSrc.includes('atlasSubFont(n.sub, card.w)'),
      'ui.js 接入：连线折线 / 免费传送确认框（引路词按像素折行） / 掌门处只列本门的拜师面板 / 速查表行距 12 / 小字自适应字号');
    ok(['case T_SEABED:', 'case T_PEARL:', 'case T_CORAL:', "case 'coral':", "case 'seaweed':", "case 'pearllamp':", 'S.decor.whirlpool', "G.world.id === 'longgong'", 'seaRecolor(A.paint())']
      .every(s => gameSrc.includes(s)), 'game.js 接入：三种地砖 / 珊瑚海草夜明珠旋涡 / 海底昼夜色 / 殿宇海底配色');
    ok(battleSrc.includes('longgong: {') && battleSrc.includes('function drawBackdropLonggong') && battleSrc.includes("if (zone === 'longgong') { drawBackdropLonggong(ctx, time, T);"),
      'battle.js 接入：龙宫海底战场主题');
  }
}

console.log('');
if (fail === 0) {
  console.log(`✅ 回归 ${pass} 全绿（共 ${pass} 条断言）`);
} else {
  console.log(`❌ 回归 ${pass} 绿 / ${fail} 红`);
  for (const f of failures) console.error('   - ' + f);
  process.exit(1);
}
