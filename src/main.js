// 装配入口：状态机 title → select → game ⇄ battle、输入、存档、聊天、地图切换、对话、面板、主循环

import { VIEW_W, VIEW_H, TILE, VERSION, WORLD_ZOOM, AUTOSAVE_SEC } from './core/constants.js';
import { buildWorld, isBlocked, exitAt, inBattleZone, rollEncounter } from './core/world.js';
import { makeActor, makeFollower, moveActor, seekVector, updateFollower, pushTrail, PET_FRAME_T } from './core/actors.js';
import {
  makeHeroState, makePetState, makeGuardian, grantGodGuardian, monsterAt, startBattle, command, battleTick, endBattle, autoCmd,
  SKILL, ITEMS, MONSTERS, useItem, gainXp, FEED, MAX_ACTIVE_GUARDS,
} from './core/battle.js';
import { SHOPS, goodsLabel, buyItem } from './core/shop.js';
import { makeQuestBook, onKills, npcQuestAction, deliverQuest, acceptQuest, questById, questDestination, planQuestRoute, questRows, autoQuestGoal } from './core/quest.js';
import { routeForNpc, resolveTravel, MAPS, npcsOfMap } from './core/world.js';
import { findPath, pathToNpc, pathToExit, pathToBuilding , nearestWalkable } from './core/pathfind.js';
import { DAY_CYCLE } from './core/daycycle.js';
import { drawQuestPanel, drawTravelConfirm, TRAVEL_BTN, SHOP_PAGE, forgeBtnRect, FORGE_SLOTS, shopPageCount, drawQuestTracker, QUEST_PANEL, questGuideRect, QUEST_TRACKER, QUEST_AUTO_BTN, QUEST_PAGE_SIZE, questPageCount, QUEST_PAGE_BTN } from './render/ui.js';
import { drawSkillPanel } from './render/ui.js';
import { gearTintFor, makeGear, equipLoot } from './core/gear.js';
import { forgeItem } from './core/gear.js';
import { buildSprites, drawWorld } from './render/game.js';
import { drawHUD, buildMinimap, ACTION_BAR, drawDialog, drawPersonPanel, drawBagPanel, bagItemRect, drawShopPanel, drawGuardiansPanel, shopRowRect, guardRowRect, drawWorldMap } from './render/ui.js';
import { drawSectPanel, SECT_JOIN_BTN, sectCardRect, sectCardState, attrPlusRect } from './render/ui.js';
import {
  drawBankPanel, bankBtnRect, bankBtnAction, drawPawnPanel, PAWN_TAB, pawnRowRect, pawnColRowRect, PAWN_PAGE, pawnPageCount,
  GUARD_PAGE, GUARD_PER_PAGE, guardPageCount, guardReleaseRect, guardToggleRect,
} from './render/ui.js';
import { deposit, withdraw, sellItem, storeItem, takeItem, stayInn, defeatLoss, innCost, bagEntries, storageEntries } from './core/economy.js';
import { drawSectTaskPanel, SECTTASK_BTN, drawSectTracker, sectTrackerRect } from './render/ui.js';
import { drawTowerPanel, towerBtnRect } from './render/ui.js';
import { TOWER_FLOORS, TOWER_TOTAL, towerOf, towerStatus, towerEnemyDefs, towerEnemyLabel, towerCrownLabel, towerWin } from './core/tower.js';
import { drawHelpPanel, HELP_PAGE, helpTabRect, gearHelpRect } from './render/ui.js';
import { GUIDE_TABS, guidePagesOf } from './core/guide.js';
import {
  tasksOf, syncDay, canTakeSectTask, takeSectTask, onSectKills, onSectVisit, turnInSectTask, giveUpSectTask,
  sectTaskWaypoint, SECT_GIVER, SECT_TASK_KIND, sectTaskReward,
} from './core/secttask.js';
import {
  mapBtnRect, minimapRect, ATLAS_NODES, ATLAS_MARK_BTN, ATLAS_LEGEND_CAP,
  keyNpcsOf, atlasLegendRowRect, atlasNpcHit,
} from './core/atlas.js';
import { drawBattle, BATTLE_MENU, hitEnemy, hitAlly, SKILL_PICK, buildSkillPick } from './render/battle.js';
import { drawTitle, drawSelect, paintTitleBackdrop, TITLE_BUTTONS, TITLE_BUTTONS_WITH_SAVE, NAME_BOX, SELECT_RACE_TABS, selectRoleRect } from './render/title.js';
import { makeSprite, normalize } from './render/sprites.js';
import { buildHeroFrames } from './render/game.js';
import {
  RACE_ORDER, ROLES, rolesFor, sectsFor, SECTS, raceOf, roleOf, sectOf, spellDef, spellsFor, heroLook, migrateHero, joinSect, canJoin, allocAttr, JOIN_LV, ATTR_ORDER,
} from './core/sect.js';

const SAVE_KEY = 'dahua3pixel_save_v2';
// 界面偏好（v0.35.0 舆图要人标注开关等）：与存档分键存放，删档 / 读档都不影响
const OPTS_KEY = 'dahua3pixel_opts_v1';
function loadOpts() { try { return JSON.parse(localStorage.getItem(OPTS_KEY) || '{}') || {}; } catch (_) { return {}; } }
function saveOpts() { try { localStorage.setItem(OPTS_KEY, JSON.stringify({ npcMark: G.npcMark })); } catch (_) {} }
const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
// 高分辨率后备缓冲：逻辑坐标恒为 512×384，后备像素按物理像素整数倍放大（至少 2×）。
// 像素精灵用最近邻放大保持颗粒感，文字/线条按高分直接绘制后 1:1 映射到屏幕，不再发糊。
let HI = 2;
function setBacking(hi) {
  if (HI === hi && canvas.width === VIEW_W * hi && canvas.height === VIEW_H * hi) return;
  HI = hi;
  canvas.width = VIEW_W * hi;
  canvas.height = VIEW_H * hi;
  ctx.imageSmoothingEnabled = false;
}
setBacking(HI);

const nameLayer = document.getElementById('name-layer');
const nameBox = document.getElementById('name-box');
const nameInput = document.getElementById('name-input');
const nameConfirm = document.getElementById('name-confirm');

/* ---------- 聊天 ---------- */
const chat = [];
function pushMsg(text, color) {
  chat.push({ text, color: color || '#d8ccb0' });
  if (chat.length > 40) chat.shift();
}

/* ---------- 世界与实体（多地图） ---------- */
const SPR_CACHE = {};
const HERO_SPR_SIG = {}; // 各地图精灵缓存对应的主角外观签名（换角色 / 换装后自动失效重建）
const MINIMAP_CACHE = {};
let world = null;
let sprites = null;
let minimapCv = null;
let npcs = [];

const backdropCv = makeSprite(normalize(paintTitleBackdrop(), 0, 0));

// 长期状态（跨地图/跨战斗）：守护栏 roster；activeGuards 为出战守护数组（v0.29.5 多守护出战，最多 MAX_ACTIVE_GUARDS 只）
// pet 始终指向 activeGuards[0]（兼容既有单守护引用），G.pets 指向完整出战列表
const hero = Object.assign(makeActor(0, 0, 'up'), makeHeroState('剑侠客'));
let roster = [makeGuardian('monkey', '猴精', 1), makeGuardian('jiaolong', '神龙', 1)];
let activeGuards = [roster[0]];
let pet = attachActorFields(roster[0], 0, 0);
// 角色创建页当前选择（v0.26.0：种族 → 角色）与立绘预览
let sel = { race: 'ren', role: 'jianxia' };
let selHover = null;
let previewFrames = null;

function attachActorFields(g, x, y) {
  if (g.x === undefined) {
    g.x = x; g.y = y; g.dir = 'down'; g.state = 'idle'; g.animT = 0;
  }
  if (g.restT === undefined) g.restT = 0;
  if (g.frameT === undefined) g.frameT = PET_FRAME_T;   // 旧存档 / 新守护补步频字段（放慢行走帧）
  return g;
}
// 同步出战守护列表（过滤失效引用、封顶 5 只、至少留 1 只）与单守护兼容引用
function syncActiveGuards() {
  activeGuards = activeGuards.filter((g, i) => roster.includes(g) && activeGuards.indexOf(g) === i).slice(0, MAX_ACTIVE_GUARDS);
  if (!activeGuards.length && roster.length) activeGuards = [roster[0]];
  pet = activeGuards[0];
  G.pet = pet;
  G.pets = activeGuards;
}
// 出战守护相对主角的站位偏移（最多 5 席：左右前后错开，随行与驻足都不重叠）
const GUARD_OFFSETS = [
  { x: 26, y: 10 }, { x: -26, y: 14 }, { x: 42, y: 24 }, { x: -40, y: 28 }, { x: 8, y: 34 },
];
function guardOffset(i) { return GUARD_OFFSETS[Math.min(i, GUARD_OFFSETS.length - 1)]; }
// 把出战守护按站位偏移排到主角身旁，并把主角当前点播为足迹起点
// （刚进游戏 / 切图后足迹若为空，随行目标就无从算起——v0.29.5 曾因此让守护朝偏移方向一路走掉）
function placeGuardsNearHero(hx, hy) {
  activeGuards.forEach((g, i) => {
    const o = guardOffset(i);
    attachActorFields(g, hx + o.x, hy + o.y);
    g.x = hx + o.x; g.y = hy + o.y;
    g.dir = 'down'; g.state = 'idle'; g.animT = 0; g.restT = 0;
  });
  trail.length = 0;
  pushTrail(trail, hx, hy, G.time);
}
function isGuardActive(g) { return activeGuards.includes(g); }
// 出战 / 下阵切换（v0.29.5：可多只同时出战，上限 5 只对应五个宠物席；至少保留 1 只）
function toggleGuardian(i) {
  const g = roster[i];
  if (!g) return { ok: false, msg: '' };
  const at = activeGuards.indexOf(g);
  if (at >= 0) {
    if (activeGuards.length <= 1) return { ok: false, msg: '至少保留一只守护出战。' };
    activeGuards.splice(at, 1);
    syncActiveGuards();
    return { ok: true, msg: `${g.name}（Lv.${g.lv}）已下阵。` };
  }
  if (activeGuards.length >= MAX_ACTIVE_GUARDS) return { ok: false, msg: `最多同时出战 ${MAX_ACTIVE_GUARDS} 只守护（对应五个宠物席），请先让一只下阵。` };
  const o = guardOffset(activeGuards.length);
  attachActorFields(g, hero.x + o.x, hero.y + o.y);
  g.x = hero.x + o.x; g.y = hero.y + o.y;
  g.dir = 'down'; g.state = 'idle'; g.animT = 0; g.restT = 0;
  activeGuards.push(g);
  syncActiveGuards();
  return { ok: true, msg: `${g.name}（Lv.${g.lv}）出战！` };
}

const G = {
  get world() { return world; },
  sprites, hero, pet, pets: activeGuards, npcs, chat,
  cam: { x: 0, y: 0 },
  keys: new Set(),
  mouse: { x: 0, y: 0, inside: false },
  path: null,           // 自动寻路路点 [{x,y}...]
  pathGoal: null,       // 寻路目的地 {x,y,kind:'ground'|'npc'|'exit'}
  pathStuck: 0,         // 寻路卡住累计时间（秒）
  pathRetry: 0,         // 卡住重算次数
  heroName: '剑侠客',
  time: 0,
  hoverBtn: null,
  panel: null,          // null | 'person' | 'bag' | 'shop' | 'help' …
  helpTab: 'start',     // 玩法说明当前页签（记住上次看的那一页，v0.29.0）
  helpPage: 0,          // 玩法说明当前页（多页页签用）
  questPage: 0,         // 任务卷轴当前页（v0.32.0：每页 6 条，超 6 条可翻页）
  dialog: null,         // {npc, idx}
  pendingTalk: null,    // 走近后要对话的 NPC
  shopData: null,       // {id, name, goods}
  shopRows: null,       // 商店行渲染数据
  battle: null,         // 战斗状态
  targeting: null,      // 'attack' | 'capture' | 'enemy'（敌方法术选目标）| 'ally'（我方增益法术选目标）
  autoBattle: false,    // 自动战斗开关（v0.29.6）：command 阶段由 autoCmd 代下指令，跨战斗保持
  autoTimer: 0,         // 自动战斗回合间节流计时（秒），留出观战间隔
  autoTask: false,      // 自动任务开关（v0.30.0）：自动接取 → 猎区刷怪 → 回访交付 的循环
  autoResultT: 0,       // 自动任务：战斗结算画面自动「继续」的节流计时
  skillPicking: false,  // 战斗中技能选择子菜单
  spellId: null,        // 待施展的招式 / 法术 id
  sectPick: null,       // 拜师面板（师门传送仙）：{sel: 门派 id | null}
  travelConfirm: null,  // {npc, route, title, intro, cost, gold}
  innConfirm: null,     // 客栈住店确认（v0.27.0）：{title, intro, cost, gold, ...}，沿用传送确认框
  guardPage: 0,         // 守护栏翻页（v0.27.0）
  guardRelease: null,   // 待确认放生的守护下标（再点一次确认；null = 无）
  pawnTab: 'sell',      // 当铺页签：'sell' 出售 | 'store' 寄存（v0.27.0）
  pawnPageBag: 0, pawnPageStore: 0, // 当铺行囊 / 库房分页
  sectTask: false,     // 师门差事面板（模态，v0.28.0）
  tower: false,        // 大雁塔 · 七层镇妖面板（模态，v0.31.0）
  towerBattle: null,   // 大雁塔当前挑战层（胜后结算首通礼；非塔战为 null）
  worldMap: false,      // 天下舆图浮层（全局地图）
  npcMark: true,        // 舆图要人标注（v0.35.0）：默认开，读界面偏好覆盖
  hoverMap: null,       // 舆图上悬停的要人（{ btn, npc } | null）
  fade: 0,              // 转场黑幕 alpha
};
G.npcMark = loadOpts().npcMark !== false;
const MAP_NAMES = { changan: '长安城', east: '长安东郊', aolai: '傲来国', huaguo: '花果山', jiangzhou: '江州城', longgong: '东海龙宫' };

// 精灵引用后置（构建地图时填充）
Object.defineProperty(G, 'sprites', { get() { return sprites; } });
Object.defineProperty(G, 'battle', { get() { return battle; }, set(v) { battle = v; } });
let battle = null;

// 主角足迹（守护跟随用；switchMap/调试注入都会用到，需提前声明）
const trail = [];

/* ---------- 地图切换 ---------- */
// 主角精灵外观：角色造型 + 装备穿戴覆盖色
function heroLookNow() { return heroLook(hero, gearTintFor(hero)); }

function switchMap(mapId, sx, sy, sdir) {
  world = buildWorld(mapId);
  // 精灵缓存按「地图 + 主角外观」匹配：创建页选了别的角色 / 穿戴变化 / 读档换了造型都会重建，不会沿用旧主角
  const look = heroLookNow();
  const sig = JSON.stringify(look);
  if (!SPR_CACHE[mapId] || HERO_SPR_SIG[mapId] !== sig) {
    SPR_CACHE[mapId] = buildSprites(world, look);
    HERO_SPR_SIG[mapId] = sig;
    MINIMAP_CACHE[mapId] = buildMinimap(world);
  }
  sprites = SPR_CACHE[mapId];
  minimapCv = MINIMAP_CACHE[mapId];
  G.minimapCv = minimapCv;
  // 保留 NPC 的全部标记（shop / travel / boss / sectGate …）：旧版只拷贝 name/skin/dialog/shop，
  // 导致车夫船夫的付费传送与美猴王之影 BOSS 在对话翻完后触发不了
  npcs = world.npcs.map(n => ({ ...n, ...makeActor(n.x, n.y, n.dir) }));
  G.npcs = npcs;
  hero.x = sx !== undefined ? sx : world.spawn.x;
  hero.y = sy !== undefined ? sy : world.spawn.y;
  hero.dir = sdir || world.spawn.dir || 'down';
  placeGuardsNearHero(hero.x, hero.y);   // 多守护一起摆到主角身旁 + 足迹起点重置
  clearPath();
  G.dialog = null;
  G.panel = null;
  G.worldMap = false;
  G.hoverMap = null;
  centerCam(true);
}

/* ---------- 自动寻路 ---------- */
function clearPath() {
  G.path = null;
  G.pathGoal = null;
  G.pendingTalk = null;
  G.pathStuck = 0;
  G.pathRetry = 0;
}
function applyPath(res, meta) {
  if (!res || !res.path || !res.path.length) { clearPath(); return false; }
  G.path = res.path;
  G.pathGoal = { x: res.target.x, y: res.target.y, ...meta };
  G.pathStuck = 0;
  G.pathRetry = 0;
  return true;
}

// 天下舆图上的悬停（v0.35.0）：开关 / 名录行 / 当前地图的图钉 → { btn, npc }；悬在空白处为 null
function worldMapHover(p) {
  const inR = r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  if (inR(ATLAS_MARK_BTN)) return { btn: true, npc: null };
  if (!G.npcMark) return null;
  const row = keyNpcsOf(npcsOfMap(world.id)).slice(0, ATLAS_LEGEND_CAP).findIndex((_, i) => inR(atlasLegendRowRect(i)));
  const pin = atlasNpcHit(ATLAS_NODES.find(n => n.id === world.id), npcsOfMap(world.id), p);
  return row >= 0 ? { btn: false, npc: row } : (pin ? { btn: false, npc: pin.index } : null);
}

// 天下舆图（模态）点击：开关不关图；点名录 / 图钉 → 关图并寻路去找这位要人；点其它处关图
function handleWorldMapClick(p) {
  const hv = worldMapHover(p);
  if (hv && hv.btn) {
    G.npcMark = !G.npcMark;
    saveOpts();
    G.hoverMap = null;
    return;
  }
  G.worldMap = false;
  G.hoverMap = null;
  if (!hv) return;
  const key = keyNpcsOf(npcsOfMap(world.id))[hv.npc];
  const n = key && npcs.find(x => x.name === key.name);
  if (!n) return;
  const d = Math.hypot(n.x - hero.x, n.y - hero.y);
  if (d < 52) { openDialog(n); return; }
  if (applyPath(pathToNpc(world, n, hero.x, hero.y), { kind: 'npc', name: n.name })) {
    G.pendingTalk = n;
    pushMsg('【寻路】前往' + n.name + '……', '#d8ccb0');
  } else {
    clearPath();
    pushMsg('【寻路】走不到' + n.name + '身边。', '#9a8a60');
  }
}

/* ---------- 任务自动寻路（v0.24.0 指引明路） ---------- */
let autoQuest = null; // {questId, steps, idx}
Object.defineProperty(G, 'autoQuest', { get() { return autoQuest; } });

function startQuestAuto(questId, alt = null) {
  // alt（v0.28.0）：非任务簿目标 { key, dest, npcName } —— 师门差事的指引
  let dest, key = questId, npcName = null;
  if (alt) {
    dest = alt.dest; key = alt.key; npcName = alt.npcName || null;
  } else {
    const q = questById(questId);
    if (!q || !hero.quests) return;
    dest = questDestination(hero.quests, q);
    npcName = q.giver;
  }
  if (autoQuest && autoQuest.questId === key) { cancelQuestAuto('已停止指引。'); return; }
  if (!dest) { pushMsg('【指引】此任务暂无可指引的目标。', '#9a8a60'); return; }
  const steps = planQuestRoute(world.id, dest);
  if (!steps.length) { pushMsg('【指引】未能规划出路线。', '#9a8a60'); return; }
  autoQuest = { questId: key, steps, idx: 0, npcName };
  pushMsg('【指引】自动寻路启程：' + dest.label + '。', '#8ae08a');
  pathToQuestStep();
}
// 师门差事指引：未完成 → 去目的地；已完成 → 回师门传送仙复命
function startSectAuto() {
  const task = tasksOf(hero).cur;
  if (!task) return;
  const dest = sectTaskWaypoint(hero, task);
  if (!dest) { pushMsg('【指引】这件差事暂无可指引的目标。', '#9a8a60'); return; }
  startQuestAuto(null, { key: 'sect', dest, npcName: dest.npcName || null });
}
// 是否显示常规任务追踪栏（师门指引占用 autoQuest 时不算）
function hasQuestTracker() {
  return !!(hero.quests && (hero.quests.active || (autoQuest && autoQuest.questId !== 'sect')));
}
function cancelQuestAuto(msg) {
  autoQuest = null;
  clearPath();
  if (msg) pushMsg('【指引】' + msg, '#d8ccb0');
}
function pathToQuestStep() {
  const st = autoQuest && autoQuest.steps[autoQuest.idx];
  if (!st) { cancelQuestAuto(); return; }
  // nearestWalkable 返回的 x/y 已是像素坐标（格中心）：v0.24 起这里误乘了一次 TILE，
  // 目标点被放大 16 倍落到地图外、钳制到右下角——指引不论去哪都只会走到东南城角（v0.28.0 修复）
  const goal = nearestWalkable(world, Math.floor(st.tx), Math.floor(st.ty));
  const res = findPath(world, hero.x, hero.y, goal.x, goal.y);
  if (!applyPath(res, { kind: 'quest' })) G.path = null;
}
function updateQuestAuto(dt) {
  if (!autoQuest) return;
  const st = autoQuest.steps[autoQuest.idx];
  if (!st) { cancelQuestAuto(); return; }
  if (world.id !== st.map) {
    const ni = autoQuest.steps.findIndex((s2, i2) => i2 >= autoQuest.idx && s2.map === world.id);
    if (ni < 0) { cancelQuestAuto('指引目标在别处，已停止。'); return; }
    autoQuest.idx = ni;
    pathToQuestStep();
    return;
  }
  const tc = { x: st.tx * TILE + 8, y: st.ty * TILE + 8 };
  const d = Math.hypot(hero.x - tc.x, hero.y - tc.y);
  if (st.kind === 'exit') return;
  if (d < 34 && !G.path) {
    const q = questById(autoQuest.questId);
    if (st.kind === 'giver') {
      const who = autoQuest.npcName || (q && q.giver);
      const npc = who ? npcs.find(n => n.name === who && Math.hypot(n.x - hero.x, n.y - hero.y) < 64) : null;
      if (npc) { autoQuest = null; openDialog(npc); return; }
      cancelQuestAuto('指引目标就在附近，请自行寻找。');
    } else {
      pushMsg('【指引】已抵达猎区，留心妖物出没。', '#8ae08a');
      cancelQuestAuto();
    }
    return;
  }
  if (!G.path) pathToQuestStep();
}

/* ---------- 自动任务（v0.30.0） ---------- */
// 一键循环：接取 → 猎区刷怪（自动战斗）→ 回访交付 → 下一个任务。
// 目标调度用 autoQuestGoal（纯函数）；赶路复用任务指引 startQuestAuto（跨图寻路 + 到人自动开口）；
// 到猎区后小范围随机游走触发遇敌；战斗结算画面自动「点继续」。
let autoTaskKey = '';    // 当前目标 key（kind:questId）：切换目标时重置游走 / 冷却
let autoTaskT = 0;       // 对话自动翻页计时
let autoTaskRoamT = 0;   // 猎区游走：到达一站后的间隔计时
let autoTaskWait = 0;    // 寻路规划失败冷却（防每帧刷屏）

function toggleAutoTask(force, silent = false) {
  const on = force != null ? force : !G.autoTask;
  if (on === G.autoTask) return;
  G.autoTask = on;
  autoTaskKey = ''; autoTaskT = 0; autoTaskRoamT = 0; autoTaskWait = 0;
  if (on) {
    if (G.panel === 'quest') G.panel = null;
    if (!G.autoBattle) { G.autoBattle = true; pushMsg('【自动任务】已联动开启自动战斗。', '#a8e8b8'); }
    pushMsg('【自动任务】开启：自动接取任务 → 寻路猎怪 → 回访交付（再按 T 或点任务面板「自动任务」停止）。', '#8ae08a');
  } else {
    if (autoQuest) cancelQuestAuto();
    if (G.pathGoal && G.pathGoal.kind === 'quest') clearPath();
    G.autoTimer = 0; G.autoResultT = 0;
    if (!silent) pushMsg(G.autoBattle ? '【自动任务】已停止（自动战斗仍开着，按 A 或战斗菜单「自动」可关）。' : '【自动任务】已停止。', '#c8b282');
  }
}

// 猎区游走：在猎区中心附近挑一个能走到的落点走过去（走动期间 tryEncounter 掷骰遇敌）
function autoTaskRoam(dest) {
  const rnd = Math.random;
  for (let i = 0; i < 10; i++) {
    const tx = Math.floor(dest.tx + (rnd() * 2 - 1) * 5.5);
    const ty = Math.floor(dest.ty + (rnd() * 2 - 1) * 4);
    if (tx < 1 || ty < 1 || tx >= world.w - 1 || ty >= world.h - 1) continue;
    if (isBlocked(world, tx, ty)) continue;
    const g = nearestWalkable(world, tx, ty);
    // 单站走得太短（<5 格）攒不够遇敌骰的 0.7 秒间隔：换一处
    if (Math.hypot(g.x - hero.x, g.y - hero.y) <= TILE * 5) continue;
    const res = findPath(world, hero.x, hero.y, g.x, g.y);
    if (res && res.path && res.path.length) { applyPath(res, { kind: 'quest' }); return; }
  }
  // 兜底：朝猎区中心走
  const c = nearestWalkable(world, Math.floor(dest.tx), Math.floor(dest.ty));
  applyPath(findPath(world, hero.x, hero.y, c.x, c.y), { kind: 'quest' });
}

// 自动任务驱动（game 状态每帧调用；面板 / 转场 / 对话按各自节奏让路或自动推进）
function autoTaskTick(dt) {
  if (!G.autoTask || state !== 'game' || !hero.quests) return;
  if (fadePhase) return;
  // 对话：自动翻台词（0.85 秒一页），翻完由 advanceDialog 触发接取 / 交付
  if (G.dialog) {
    if (G.travelConfirm || G.innConfirm || G.sectPick || G.sectTask || G.tower) return;
    autoTaskT += dt;
    if (autoTaskT >= 0.85) { autoTaskT = 0; advanceDialog(); }
    return;
  }
  autoTaskT = 0;
  if (G.panel || G.worldMap || G.travelConfirm || G.innConfirm || G.sectPick || G.sectTask || G.tower) return;
  const goal = autoQuestGoal(hero.quests);
  if (!goal || !goal.dest) {
    toggleAutoTask(false, true);
    pushMsg(goal ? '【自动任务】下一个任务暂无可指引的目标，自动停止。' : '【自动任务】已无可自动完成的任务，自动停止。', '#c8b282');
    return;
  }
  const key = goal.kind + ':' + goal.q.id;
  if (key !== autoTaskKey) {
    autoTaskKey = key; autoTaskRoamT = 0; autoTaskWait = 0;
    if (autoQuest) cancelQuestAuto();   // 目标切换：停掉上一段指引
  }
  if (autoTaskWait > 0) { autoTaskWait -= dt; return; }
  // 接取 / 交付：去发布人处（复用任务指引：跨图寻路 + 到人自动 openDialog）
  if (goal.kind === 'accept' || goal.kind === 'deliver') {
    if (!autoQuest) {
      startQuestAuto(goal.q.id);
      if (!autoQuest) autoTaskWait = 2;   // 规划失败（无路线等）：隔两秒再试，免得刷屏
    }
    return;
  }
  // hunt：去猎区
  if (goal.dest.map !== world.id) {
    if (!autoQuest) { startQuestAuto(goal.q.id); if (!autoQuest) autoTaskWait = 2; }
    return;
  }
  if (autoQuest) return;                  // 指引还在赶路（到猎区会自动结束）
  if (G.path && G.path.length) return;     // 正在游走
  autoTaskRoamT += dt;
  if (autoTaskRoamT < 0.25) return;
  autoTaskRoamT = 0;
  autoTaskRoam(goal.dest);
}

function centerCam(snap = false) {
  const vw = VIEW_W / WORLD_ZOOM, vh = VIEW_H / WORLD_ZOOM;
  const tcx = clamp(hero.x - vw / 2, 0, world.w * TILE - vw);
  const tcy = clamp(hero.y - vh / 2, 0, world.h * TILE - vh);
  if (snap) { G.cam.x = tcx; G.cam.y = tcy; }
  else { G.cam.x += (tcx - G.cam.x) * 1; G.cam.y += (tcy - G.cam.y) * 1; }
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

/* ---------- 存档 ---------- */
function rebuildHeroSprites() {
  const look = heroLookNow();
  SPR_CACHE[world.id] = buildSprites(world, look);
  HERO_SPR_SIG[world.id] = JSON.stringify(look);
  sprites = SPR_CACHE[world.id]; // G.sprites 是 getter，自动跟随
}

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      name: hero.name, map: world.id, x: hero.x, y: hero.y, dir: hero.dir,
      roster: roster.map(g => ({ ...g })),
      activeGuards: activeGuards.map(g => roster.indexOf(g)).filter(i => i >= 0),
      activeGuard: activeGuards[0] ? roster.indexOf(activeGuards[0]) : 0,
      lv: hero.lv, xp: hero.xp, hp: hero.hp, mp: hero.mp,
      gold: hero.gold, items: hero.items, weapon: hero.weapon, gear: hero.gear || null, quests: hero.quests,
      race: hero.race, role: hero.role, sect: hero.sect, attrs: hero.attrs, points: hero.points, // v0.26.0 三界归宗
      bank: hero.bank || 0, storage: hero.storage || {}, // v0.27.0 钱庄存款 / 当铺寄存
      tasks: hero.tasks || null, // v0.28.0 师门差事簿
      tower: hero.tower || null, // v0.31.0 大雁塔进度 { best, clears }
      v: VERSION, ts: Date.now(),
    }));
  } catch (e) { /* 忽略隐私模式 */ }
}
function loadSave() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; }
}
function applySave(save) {
  if (!save) return;
  hero.quests = save.quests || makeQuestBook();
  hero.name = save.name || '剑侠客';
  G.heroName = hero.name;
  hero.lv = save.lv || 1; hero.xp = save.xp || 0;
  hero.hp = save.hp != null ? save.hp : hero.maxHp;
  hero.mp = save.mp != null ? save.mp : hero.maxMp;
  hero.gold = save.gold != null ? save.gold : hero.gold;
  hero.items = save.items || hero.items;
  hero.bank = save.bank > 0 ? save.bank : 0;            // v0.27.0 钱庄存款（旧档无此字段 = 0）
  hero.storage = save.storage && typeof save.storage === 'object' ? save.storage : {}; // 当铺寄存
  hero.tasks = save.tasks && typeof save.tasks === 'object' ? save.tasks : null; // 师门差事簿（旧档无）
  hero.tower = save.tower && typeof save.tower === 'object' ? save.tower : null; // 大雁塔进度（旧档无，towerOf 按 0 层补）
  // 种族 / 角色 / 门派 / 潜能（v0.26.0；旧档由 migrateHero 补默认：人族·剑侠客·大唐官府）
  hero.race = save.race; hero.role = save.role; hero.sect = save.sect;
  hero.attrs = save.attrs; hero.points = save.points;
  migrateHero(hero);

  hero.gear = save.gear || makeGear();
  if (!hero.weapon && hero.gear.weapon) hero.weapon = hero.gear.weapon;
  hero.weapon = save.weapon || null;
  roster = Array.isArray(save.roster) && save.roster.length
    ? save.roster.map(g => attachActorFields(Object.assign(makeGuardian(g.id, g.name, g.lv), g), save.x, save.y))
    : [makeGuardian('monkey', '猴精', 1)];
  // 旧档守护名同步（v0.29.4 改名）：蛟龙 → 神龙
  for (const g of roster) if (g.id === 'jiaolong' && g.name === '蛟龙') g.name = '神龙';
  // 神兽赠礼迁移：旧存档守护栏无神龙则补送一只随人物等级的神龙，幂等
  const godGift = grantGodGuardian(roster, hero.lv);
  if (godGift.granted) {
    roster = godGift.roster.map(g => attachActorFields(g, save.x, save.y));
    pushMsg('【守护】东海祥云入梦——神兽「神龙」认主而来，已入守护栏！', '#7ae0d8');
    saveGame();
  }
  // 出战守护（v0.29.5 多守护）：新档读 activeGuards 索引列表；旧档只有 activeGuard 单只，按单只迁移
  let idxs = Array.isArray(save.activeGuards) ? save.activeGuards : [save.activeGuard || 0];
  idxs = idxs.filter((i, k) => Number.isInteger(i) && i >= 0 && i < roster.length && idxs.indexOf(i) === k).slice(0, MAX_ACTIVE_GUARDS);
  if (!idxs.length) idxs = [Math.min(save.activeGuard || 0, roster.length - 1)];
  activeGuards = idxs.map(i => roster[i]);
  syncActiveGuards();
  // 旧版本存档（长安城格局已改）直接落回出生点；落点被阻挡时同样兜底
  const stale = save.v !== VERSION;
  switchMap(save.map || 'changan', stale ? undefined : save.x, stale ? undefined : save.y, save.dir);
  if (isBlocked(world, Math.floor(hero.x / TILE), Math.floor(hero.y / TILE))) {
    hero.x = world.spawn.x; hero.y = world.spawn.y; hero.dir = world.spawn.dir;
    centerCam(true);
  }
  placeGuardsNearHero(hero.x, hero.y);
}

/* ---------- 状态机 ---------- */
let state = 'title';
let save = loadSave();

function toSelect() {
  state = 'select';
  sel = { race: 'ren', role: rolesFor('ren')[0].id };
  selHover = null;
  refreshPreview();
  nameLayer.classList.add('show');
  nameInput.value = '';
  setTimeout(() => nameInput.focus(), 50);
}
// 选人页立绘预览：只重建主角帧（不重铺整张地图精灵）
function refreshPreview() {
  const role = ROLES[sel.role] || rolesFor(sel.race)[0];
  previewFrames = buildHeroFrames(role.look);
}
function leaveSelect() { nameLayer.classList.remove('show'); }

function startGame(name, fromSave) {
  if (fromSave && save) {
    applySave(save);
  } else {
    if (name) { hero.name = name; G.heroName = name; }
    // 新档重置状态（按创建页选择的种族 / 角色）
    Object.assign(hero, makeHeroState(hero.name, { race: sel.race, role: sel.role }));
    hero.bank = 0; hero.storage = {}; hero.tasks = null; hero.tower = null; // 新档清空钱庄存款 / 当铺寄存 / 师门差事簿 / 大雁塔进度（v0.27-0.31；hero 为长寿命对象需显式重置）
    hero.quests = makeQuestBook();
    roster = [makeGuardian('monkey', '猴精', 1), makeGuardian('jiaolong', '神龙', 1)];
    activeGuards = [roster[0], roster[1]];   // 新档：猴精 + 神兽神龙同时出战（v0.29.5 可多只出战）
    attachActorFields(roster[0], 0, 0);
    attachActorFields(roster[1], 0, 0);
    syncActiveGuards();
    switchMap('changan');
    hero.x = world.spawn.x; hero.y = world.spawn.y; hero.dir = world.spawn.dir;
    placeGuardsNearHero(hero.x, hero.y);
  }
  leaveSelect();
  state = 'game';
  rebuildHeroSprites(); // 按所选种族 / 角色 / 装备同步主角精灵（旧缓存 / 读档同样生效）
  centerCam(true);
  pushMsg('【系统】欢迎来到「' + (world.name || '长安城') + '」，' + hero.name + '（Lv.' + hero.lv + '）！', '#f4df9a');
  if (!fromSave) {
    pushMsg('【系统】守护·猴精 与 神兽·神龙 已随行（同时最多出战 5 只守护）。出城历练，战斗中可捕捉妖物扩充守护栏！', '#8ae08a');
    pushMsg('【系统】WASD/方向键移动，或点击地面 / NPC / 城门自动寻路；按 M 或点小地图看天下舆图；按 H 或点「说明」看玩法说明。', '#d8ccb0');
    pushMsg('【系统】长安三座城门皆可出城：东门春明门、南门明德门通长安东郊；西门金光门通傲来国渡口（东岙栈桥再往花果山）。', '#d8ccb0');
    const sj = sectOf(hero);
    if (!sj) pushMsg(`【系统】${raceOf(hero).name}·${roleOf(hero).name} 尚未拜师：修到 ${JOIN_LV} 级后到东市找师门传送仙拜师，习得门派法术。`, '#f4df9a');
  }
}

function confirmCreate() {
  let name = (nameInput.value || '').trim().slice(0, 6);
  if (!name) name = '剑侠客';
  save = null;
  startGame(name, false);
  saveGame();
}

/* ---------- 战斗流程 ---------- */
function enterBattle(enemyDefs, forcedRng, direct = false) {
  clearPath();
  const enemies = enemyDefs.map(d => ({ ...monsterAt(d.id, d.lv), boss: !!d.boss }));
  const begin = () => {
    battle = startBattle(hero, activeGuards, enemies, (Date.now() % 100000) | 0);
    if (forcedRng) battle.rng = forcedRng;
    G.targeting = null;
    G.autoTimer = 0;
    G.autoResultT = 0;
    state = 'battle';
    pushMsg('【战斗】遭遇 ' + enemies.map(e => `${e.name} Lv.${e.lv}`).join('、') + '！', '#ff9a8a');
  };
  if (direct) begin(); else fadeTo(begin);
}

function finishBattle() {
  const ups = endBattle(battle, hero, activeGuards);
  if (battle.phase === 'win') {
    pushMsg('【战斗】胜利！经验 +' + battle.rewards.xp + '，银两 +' + battle.rewards.gold + ' 文。', '#f4df9a');
    for (const u of ups) {
      const lvUp = u.startsWith(hero.name + ' 升到');
      pushMsg('【升级】' + u + (lvUp ? '（潜能 +4，可在人物面板分配）' : ''), '#ffd700');
    }
    // 任务击杀计数
    if (hero.quests && battle.kills && battle.kills.length) {
      for (const m of onKills(hero.quests, battle.kills)) pushMsg(m, '#ffb44a');
    }
    // 师门差事击杀计数（v0.28.0）
    if (battle.kills && battle.kills.length) {
      for (const m of onSectKills(hero, battle.kills)) pushMsg(m, '#e0b8f0');
    }
    // 战利品（v0.22.0）：额外银两 + 药品入包 + 装备自动判优劣（更好即穿 / 否则折银）
    if (battle.loot) {
      const L = battle.loot;
      if (L.gold) { hero.gold += L.gold; pushMsg('【战利品】额外银两 +' + L.gold + ' 文。', '#d8ccb0'); }
      for (const [name, n] of Object.entries(L.items)) {
        hero.items[name] = (hero.items[name] || 0) + n;
        pushMsg('【战利品】' + name + ' ×' + n, '#8ae08a');
      }
      let looted = false;
      for (const g of L.gear) {
        const r = equipLoot(hero, g.kind, g.id);
        if (r.ok) { pushMsg('【战利品】' + r.msg, '#ffd700'); looted = true; }
        else { hero.gold += r.convert; pushMsg('【战利品】拾得' + g.id + '，' + r.msg, '#d8ccb0'); }
      }
      if (looted) rebuildHeroSprites(); // 穿戴外观即时生效
    }
    // 大雁塔首通礼（v0.31.0）：首次打通当前最前线的一层，发寺中谢礼
    if (G.towerBattle != null) {
      const idx = G.towerBattle, f = TOWER_FLOORS[idx];
      const res = towerWin(hero, idx);
      if (res.ok && res.first) {
        pushMsg('【大雁塔】首通' + f.name + '！寺中谢礼：' + towerCrownLabel(idx) + '。', '#ffd700');
        if (res.justAllClear) pushMsg('【大雁塔】七层尽通，雁塔题名！慈恩寺方丈合十称谢。', '#ffd700');
      } else if (res.ok) {
        pushMsg('【大雁塔】再战' + f.name + '得胜（只算常规战利品）。', '#d8ccb0');
      }
    }
  } else if (battle.phase === 'fled') {
    pushMsg('【战斗】成功脱离战斗。', '#d8ccb0');
  } else if (battle.phase === 'lose') {
    // 复活回城：气血减半；随身银两折损一成（钱庄存款不受影响，v0.27.0）
    hero.hp = Math.max(1, Math.floor(hero.maxHp / 2));
    hero.mp = Math.floor(hero.maxMp / 2);
    const lost = defeatLoss(hero);
    pushMsg('【系统】你在长安客栈醒来，掌柜的差人把你抬了回来……' + (lost > 0 ? `（遗失随身银两 ${lost} 文，钱庄存款无虞）` : ''), '#9a8a60');
    switchMap('changan');
    hero.x = 8.5 * TILE; hero.y = 13 * TILE; hero.dir = 'up';
    placeGuardsNearHero(hero.x, hero.y);
    centerCam(true);
  }
  // 大雁塔：非胜离塔的提示（胜已在上方结清）；随后清掉塔战标记
  if (G.towerBattle != null && battle.phase !== 'win') {
    pushMsg('【大雁塔】' + (battle.phase === 'lose' ? '不敌守塔妖，被送回长安客栈——养好伤再登此层。' : '已脱离塔中，守塔妖仍在原层。'), '#9a8a60');
  }
  G.towerBattle = null;
  // 捕获的守护入库
  if (battle.captured) {
    const c = battle.captured;
    roster.push(attachActorFields(makeGuardian(c.id, c.name, c.lv), hero.x + 30, hero.y + 12));
    pushMsg('【守护】' + c.name + '（Lv.' + c.lv + '）加入守护栏！可在守护栏点「出战」令其同行（最多 ' + MAX_ACTIVE_GUARDS + ' 只）。', '#8ae08a');
  }
  // 倒地的守护战后喘过气来（v0.26.0 修复：此前无守护参战时敌人血量会被回写进守护）
  if (battle.petRevived) {
    const names = battle.petRevivedNames && battle.petRevivedNames.length ? battle.petRevivedNames.join('、') : (pet ? pet.name : '守护');
    pushMsg('【守护】' + names + ' 喘过气来，恢复了三成气血。', '#8ae08a');
  }
  fadeTo(() => {
    battle = null;
    G.targeting = null;
    saveGame();
    state = 'game';
    centerCam(true);
  });
}

// 遇敌检测（在野外遇敌区内移动时掷骰）
const encRng = Math.random;
let encTimer = 0;
function tryEncounter(dt) {
  const tx = Math.floor(hero.x / TILE), ty = Math.floor(hero.y / TILE);
  if (!inBattleZone(world, tx, ty)) return;
  encTimer += dt;
  if (encTimer < 0.7) return;
  encTimer = 0;
  if (encRng() < 0.11) {
    enterBattle(rollEncounter(world.monsterPool, encRng));
  }
}

/* ---------- 对话 ---------- */
function openDialog(npc) {
  G.dialog = { npc, idx: 0 };
  clearPath();
  // 师门拜山：与目标 NPC 说上话即算拜会（v0.28.0）
  for (const m of onSectVisit(hero, npc.name)) pushMsg(m, '#e0b8f0');
}
function advanceDialog() {
  if (!G.dialog) return;
  G.dialog.idx += 1;
  if (G.dialog.idx >= G.dialog.npc.dialog.length) {
    const npc = G.dialog.npc;
    G.dialog = null;
    // 任务交互：优先交付，其次接取
    if (hero.quests) {
      const act = npcQuestAction(hero.quests, npc.name);
      if (act && act.kind === 'deliver') {
        const res = deliverQuest(hero.quests, act.q, hero);
        if (res.ok) pushMsg(res.msg, '#ffb44a');
        saveGame();
        return;
      }
      if (act && act.kind === 'accept') {
        const res = acceptQuest(hero.quests, act.q);
        if (res.ok) pushMsg(res.msg, '#8ae08a');
        saveGame();
        return;
      }
    }
    if (npc.shop) openShop(npc); // 带商店的 NPC 翻完台词直接进店
    else if (npc.travel) openTravelConfirm(npc); // 车夫/船夫 → 传送确认
    else if (npc.boss) {
      // BOSS 挑战：对话翻完即开战
      pushMsg('【挑战】' + npc.name + ' 睁开了双眼——大战一触即发！', '#ff9a5a');
      enterBattle([{ id: npc.boss, lv: 3, boss: true }]);
    } else if (npc.sectGate) { if (sectOf(hero)) openSectTasks(); else openSectPick(); } // 师门传送仙 → 未拜师开拜师面板（v0.26.0），已拜师开师门差事（v0.28.0）
    else if (npc.sectMaster) {
      // 门派掌门（v0.38.0 东海龙王）：未拜师 → 只列本门的拜师面板；本门弟子 → 领师门差事；别门弟子 → 点到为止
      const sj = sectOf(hero);
      if (sj && sj.id === npc.sectMaster) openSectTasks();
      else if (sj) pushMsg('【拜师】你已是' + sj.name + '弟子，一日为师终身为父。', '#9a8a60');
      else openSectPick(npc.sectMaster);
    }
    else if (npc.bank) { G.panel = 'bank'; pushMsg('【钱庄】孟长安：存银取银，童叟无欺。', '#d8ccb0'); }        // v0.27.0 长安西市三件套
    else if (npc.pawn) { G.panel = 'pawn'; G.pawnTab = 'sell'; G.pawnPageBag = 0; G.pawnPageStore = 0; pushMsg('【当铺】九算子：卖出六成价，寄存不收保管费。', '#d8ccb0'); }
    else if (npc.inn) openInn(npc);
    else if (npc.towerGate) openTower(); // 慈恩寺方丈 → 大雁塔七层镇妖（v0.31.0）
  }
}

// 拜师面板（师门传送仙）；only（v0.38.0）：门派掌门处只列本门，且够格就预选
function openSectPick(only = null) {
  const sj = sectOf(hero);
  if (sj) { pushMsg('【拜师】你已是' + sj.name + '弟子，师承' + sj.master + '。', '#d8ccb0'); return; }
  G.sectPick = { sel: only && canJoin(hero, only).ok ? only : null, only };
  if (hero.lv < JOIN_LV) pushMsg('【拜师】修到 ' + JOIN_LV + ' 级方可拜师（当前 Lv.' + hero.lv + '）。', '#9a8a60');
}

// 打开商店面板
// 打开传送确认框
function openTravelConfirm(npc) {
  const route = routeForNpc(npc.name);
  if (!route) return;
  const dest = (MAPS[route.to] && MAPS[route.to].name) || route.to;
  G.travelConfirm = { npc, route, title: `前往${dest}`, intro: route.intro, cost: route.cost, gold: hero.gold,
    confirmLabel: route.confirmLabel, freeText: route.freeText };
  G.dialog = null;
}

function confirmTravel() {
  const t = G.travelConfirm;
  if (!t) return;
  const res = resolveTravel(hero, t.route);
  if (!res.ok) {
    pushMsg('【车船】' + res.msg, '#9a8a60');
    G.travelConfirm = null;
    return;
  }
  pushMsg('【车船】' + res.msg, '#d8ccb0');
  const r = t.route;
  G.travelConfirm = null;
  fadeTo(() => {
    switchMap(r.to, r.spawn.x, r.spawn.y, r.spawn.dir);
    centerCam(true);
    saveGame();
    pushMsg('【系统】抵达' + (r.arrive || (MAPS[r.to] && MAPS[r.to].name) || r.to) + '，' + hero.name + '（Lv.' + hero.lv + '）。', '#f4df9a');
  });
}

function openShop(npc) {
  G.shopPage = 0;
  const shop = SHOPS[npc.shop];
  if (!shop) return;
  G.shopData = { id: npc.shop, ...shop };
  G.shopRows = shop.goods.map(goodsLabel);
  G.panel = 'shop';
  pushMsg('【商店】欢迎光临' + shop.name, '#d8ccb0');
}

// 客栈住店确认（v0.27.0）：房钱随等级上涨；住一晚气血法力全回满，并睡到卯时
// v0.38.0：标题跟随掌柜所属客栈（长安客栈 / 江州客栈 / 安海居），不再写死长安
function openInn(npc = null) {
  const cost = innCost(hero);
  G.innConfirm = {
    title: `${(npc && npc.name.split('·')[0]) || '长安客栈'} · 住店`,
    intro: `上房一间 ${cost} 文。热水净面、一觉到卯时，气血法力回满（含守护）。`,
    cost, gold: hero.gold, costLabel: '房钱', confirmLabel: '住 店', cancelLabel: '不住',
  };
}
// 玩法说明面板（v0.29.0）：tab 省略时打开上次看的页签
function openHelp(tab) {
  if (tab && tab !== G.helpTab) G.helpPage = 0;
  if (tab) G.helpTab = tab;
  G.panel = 'help';
}
// 玩法说明的可点控件命中：{ kind: 'tab', i } | { kind: 'prev' | 'next' } | null
function helpHit(p) {
  if (G.panel !== 'help') return null;
  const inR = r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  for (let i = 0; i < GUIDE_TABS.length; i++) if (inR(helpTabRect(i))) return { kind: 'tab', i };
  if (guidePagesOf(G.helpTab).length > 1) {
    if (inR(HELP_PAGE.prev)) return { kind: 'prev' };
    if (inR(HELP_PAGE.next)) return { kind: 'next' };
  }
  return null;
}
/* ---------- 大雁塔 · 七层镇妖（v0.31.0）：慈恩寺方丈处登塔 ---------- */
function openTower() {
  G.dialog = null;
  G.tower = true;
  pushMsg('【大雁塔】已通关 ' + towerOf(hero).best + '/' + TOWER_TOTAL + ' 层——点某层的「挑战」登塔。', '#d8ccb0');
}
function challengeTower(idx) {
  const f = TOWER_FLOORS[idx];
  if (!f) return;
  if (towerStatus(hero, idx) === 'locked') { pushMsg('【大雁塔】先通关上一层，此层塔门方开。', '#9a8a60'); return; }
  G.tower = false;
  G.towerBattle = idx;
  pushMsg('【大雁塔】' + f.name + ' 守塔妖现身——' + towerEnemyLabel(idx) + '！', '#ffb44a');
  enterBattle(towerEnemyDefs(idx), undefined, false);
}

// 师门差事面板（v0.28.0）：已拜师弟子在师门传送仙处领差事
function openSectTasks() {
  syncDay(hero);
  G.sectTask = true;
}

function confirmInn() {
  const res = stayInn(hero, roster, G.time / DAY_CYCLE);
  if (!res.ok) { pushMsg('【客栈】' + res.msg, '#9a8a60'); G.innConfirm = null; return; }
  G.innConfirm = null;
  pushMsg('【客栈】' + res.msg, '#8ae08a');
  G.time += res.sleepPhase * DAY_CYCLE; // 睡到卯时（已是清晨则不推进）
  saveGame();
}


nameConfirm.addEventListener('click', confirmCreate);
nameInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); confirmCreate(); }
});

/* ---------- 视口与相机 ---------- */
// 布局：按物理像素算整数倍率 HI，CSS 尺寸 × dpr = 后备缓冲像素（1:1，无重采样）
function layout() {
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const raw = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  const target = raw * dpr;                      // 每个逻辑像素占用的物理像素
  // 后备缓冲取最接近的整数倍（2..6），文字/线条按高分绘制；CSS 尺寸铺满窗口
  const hi = Math.max(2, Math.min(6, Math.round(target)));
  setBacking(hi);
  canvas.style.width = (VIEW_W * raw) + 'px';
  canvas.style.height = (VIEW_H * raw) + 'px';
  // 后备缓冲大于显示尺寸时交给浏览器平滑缩小（避免最近邻丢线）；其余保持像素锐利
  canvas.style.imageRendering = (hi > target + 0.05) ? 'auto' : 'pixelated';
  syncNameLayer();
}
window.addEventListener('resize', layout);
layout();

// HTML 输入层跟随 canvas 缩放定位（内部按逻辑像素排版，整体 scale 与画布对齐）
function syncNameLayer() {
  const r = canvas.getBoundingClientRect();
  const sc = r.width / VIEW_W;
  nameLayer.style.left = r.left + 'px';
  nameLayer.style.top = r.top + 'px';
  nameLayer.style.width = r.width + 'px';
  nameLayer.style.height = r.height + 'px';
  nameBox.style.left = Math.round(NAME_BOX.x * sc) + 'px';
  nameBox.style.top = Math.round(NAME_BOX.y * sc) + 'px';
  nameBox.style.width = NAME_BOX.w + 'px';
  nameBox.style.transform = `scale(${sc})`;
  nameBox.style.transformOrigin = 'top left';
}

/* ---------- 输入 ---------- */
const MOVE_KEYS = {
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
};
window.addEventListener('keydown', e => {
  // 自动战斗快捷开关（v0.29.6）：战斗中按 A 切换
  if (e.code === 'KeyA' && state === 'battle' && battle && battle.phase === 'command') {
    G.autoBattle = !G.autoBattle;
    G.autoTimer = 0;
    return;
  }
  // 自动任务快捷开关（v0.30.0）：游戏中按 T 切换（模态面板 / 对话 / 确认框打开时不抢）
  if (e.code === 'KeyT' && state === 'game' && !G.worldMap && !G.dialog && !G.travelConfirm && !G.innConfirm && !G.sectPick && !G.sectTask && !G.tower && (!G.panel || G.panel === 'quest')) {
    toggleAutoTask();
    return;
  }
  if (e.code === 'KeyM' && state === 'game') {
    G.worldMap = !G.worldMap;
    G.hoverMap = null;
    if (G.worldMap) clearPath();
    return;
  }
  // 玩法说明（v0.29.0）：H 键开关；对话 / 确认框 / 拜师 / 差事等模态打开时不抢
  if (e.code === 'KeyH' && state === 'game' && !G.worldMap && !G.dialog && !G.travelConfirm && !G.innConfirm && !G.sectPick && !G.sectTask && !G.tower) {
    if (G.panel === 'help') G.panel = null; else openHelp();
    return;
  }
  if (e.code === 'Escape') {
    if (G.worldMap) { G.worldMap = false; return; }
    if (state === 'battle') { G.targeting = null; G.skillPicking = false; return; }
    if (G.sectPick) { G.sectPick = null; return; } // 拜师面板
    if (G.sectTask) { G.sectTask = false; return; } // 师门差事面板
    if (G.tower) { G.tower = false; return; } // 大雁塔面板
    if (G.travelConfirm) { G.travelConfirm = null; return; }
    if (G.innConfirm) { G.innConfirm = null; return; }
    if (G.autoQuest) { cancelQuestAuto('指引已取消。'); return; }
    if (G.dialog) { G.dialog = null; return; }
    if (G.panel) { G.panel = null; return; }
    if (G.path) { clearPath(); return; }
  }
  if (e.code === 'KeyE') {
    if (G.dialog) { advanceDialog(); return; }
    if (state !== 'game') return;
    // 走近最近 NPC 交谈
    let best = null, bd = 56;
    for (const n of npcs) {
      const d = Math.hypot(n.x - hero.x, n.y - hero.y);
      if (d < bd) { bd = d; best = n; }
    }
    if (best) openDialog(best);
    return;
  }
  if (MOVE_KEYS[e.code]) {
    if (G.path) clearPath(); // 手动操作打断自动寻路
    G.keys.add(MOVE_KEYS[e.code]);
    e.preventDefault();
  }
});
window.addEventListener('keyup', e => {
  if (MOVE_KEYS[e.code]) G.keys.delete(MOVE_KEYS[e.code]);
});
window.addEventListener('blur', () => G.keys.clear());

function toInner(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) / rect.width * VIEW_W,
    y: (e.clientY - rect.top) / rect.height * VIEW_H,
  };
}
function hitBtn(btns, mx, my) {
  for (const b of btns) {
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) return b.id;
  }
  return null;
}

canvas.addEventListener('mousemove', e => {
  const p = toInner(e);
  G.mouse.x = p.x; G.mouse.y = p.y; G.mouse.inside = true;
  if (state === 'title') G.hoverBtn = hitBtn(save ? TITLE_BUTTONS_WITH_SAVE : TITLE_BUTTONS, p.x, p.y);
  else if (state === 'select') {
    // 创建页：种族页签 / 角色按钮悬停
    selHover = hitBtn(SELECT_RACE_TABS, p.x, p.y) ? 'race:' + hitBtn(SELECT_RACE_TABS, p.x, p.y) : null;
    if (!selHover) {
      const roles = rolesFor(sel.race);
      roles.forEach((ro, i) => { const r = selectRoleRect(i); if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) selHover = 'role:' + ro.id; });
    }
  }
  else if (state === 'battle') G.hoverBtn = (!G.targeting && battle && battle.phase === 'command') ? hitBtn(BATTLE_MENU.btns, p.x, p.y) : null;
  else if (state === 'game') {
    if (G.worldMap) { G.hoverBtn = null; G.hoverMap = worldMapHover(p); }   // 舆图上：开关 / 名录 / 图钉可点（v0.35.0）
    else {
      G.hoverMap = null;
      const mb = mapBtnRect(world), mr = minimapRect(world);
      const inR = r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
      G.hoverBtn = (inR(mb) || inR(mr)) ? 'worldmap' : hitBtn(ACTION_BAR.btns, p.x, p.y);
      if (!G.hoverBtn && helpHit(p)) G.hoverBtn = 'help'; // 玩法说明的页签 / 翻页钮
    }
  }
  // 选目标：敌方法术 / 攻击 / 捕捉 → 命中敌人；我方增益法术 → 命中我方
  const cursorHover = state === 'battle' && G.targeting && battle &&
    (G.targeting === 'ally' ? hitAlly(battle, p.x, p.y, sprites) : hitEnemy(battle, p.x, p.y, sprites));
  canvas.style.cursor = (G.hoverBtn || cursorHover || selHover || G.hoverMap) ? 'pointer' : 'default';
});
canvas.addEventListener('mouseleave', () => { G.mouse.inside = false; G.hoverBtn = null; G.hoverMap = null; selHover = null; });

canvas.addEventListener('mousedown', e => {
  const p = toInner(e);
  const inR = r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  if (state === 'title') {
    const id = hitBtn(save ? TITLE_BUTTONS_WITH_SAVE : TITLE_BUTTONS, p.x, p.y);
    if (id === 'enter') { toSelect(); }
    else if (id === 'continue') startGame(null, true);
    else if (id === 'new') { try { localStorage.removeItem(SAVE_KEY); } catch (_) {} save = null; toSelect(); }
    return;
  }
  // 创建角色页：切换种族 / 角色
  if (state === 'select') {
    const tab = hitBtn(SELECT_RACE_TABS, p.x, p.y);
    if (tab && tab !== sel.race) {
      sel.race = tab;
      sel.role = rolesFor(tab)[0].id;
      refreshPreview();
      return;
    }
    const roles = rolesFor(sel.race);
    for (let i = 0; i < roles.length; i++) {
      if (inR(selectRoleRect(i)) && sel.role !== roles[i].id) { sel.role = roles[i].id; refreshPreview(); return; }
    }
    return;
  }
  if (state === 'battle') { handleBattleClick(p); return; }
  if (state !== 'game') return;

  // 师门差事面板（模态，v0.28.0）
  if (G.sectTask) {
    const t = tasksOf(hero);
    const say = (res, col) => pushMsg('【师门】' + res.msg, res.ok ? col : '#9a8a60');
    if (t.cur) {
      if (inR(SECTTASK_BTN.guide)) { G.sectTask = false; startSectAuto(); return; }
      if (inR(SECTTASK_BTN.turnin)) {
        const res = turnInSectTask(hero);
        if (res.ok) {
          pushMsg(res.msg, '#ffb44a');
          for (const u of gainXp(hero, res.xp, true)) pushMsg('【升级】' + u + (u.startsWith(hero.name + ' 升到') ? '（潜能 +4，可在人物面板分配）' : ''), '#ffd700');
          saveGame();
        } else say(res);
        return;
      }
      if (inR(SECTTASK_BTN.giveup)) { say(giveUpSectTask(hero)); saveGame(); return; }
    } else if (inR(SECTTASK_BTN.take)) {
      say(takeSectTask(hero, Math.random), '#e0b8f0');
      saveGame();
      return;
    }
    G.sectTask = false; // 点空白关闭
    return;
  }
  // 大雁塔面板（模态，v0.31.0）：点某层「挑战」登塔；点空白关闭
  if (G.tower) {
    for (let i = 0; i < TOWER_TOTAL; i++) {
      if (inR(towerBtnRect(i))) { challengeTower(i); return; }
    }
    G.tower = false;
    return;
  }
  // 拜师面板（模态）
  if (G.sectPick) {
    if (inR(SECT_JOIN_BTN)) {
      const sid = G.sectPick.sel;
      if (sid) {
        const res = joinSect(hero, sid);
        pushMsg('【拜师】' + res.msg, res.ok ? '#ffb44a' : '#9a8a60');
        if (res.ok) { G.sectPick = null; saveGame(); }
      }
      return;
    }
    const sects = G.sectPick.only ? [SECTS[G.sectPick.only]] : sectsFor(raceOf(hero).id);
    for (let i = 0; i < sects.length; i++) {
      if (inR(sectCardRect(i))) {
        const st = sectCardState(hero, sects[i]);
        if (st.ok) G.sectPick.sel = sects[i].id;
        else pushMsg('【拜师】' + st.reason, '#9a8a60');
        return;
      }
    }
    G.sectPick = null; // 点空白关闭
    return;
  }

  // 传送确认框（模态）
  if (G.travelConfirm) {
    const hit = (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
    if (hit(TRAVEL_BTN.confirm)) { confirmTravel(); return; }
    if (hit(TRAVEL_BTN.cancel)) { G.travelConfirm = null; return; }
    return; // 点其它区域不透传
  }
  // 客栈住店确认框（模态，v0.27.0）
  if (G.innConfirm) {
    const hit = (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
    if (hit(TRAVEL_BTN.confirm)) { confirmInn(); return; }
    if (hit(TRAVEL_BTN.cancel)) { G.innConfirm = null; return; }
    return;
  }
  // 天下舆图浮层（模态，v0.35.0）：点开关不关图；点名录 / 图钉 → 关图寻路；点其它处关图
  if (G.worldMap) { handleWorldMapClick(p); return; }
  // 小地图 / 天下舆图按钮 → 打开全局地图
  {
    const mb = mapBtnRect(world), mr = minimapRect(world);
    const inR = r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    if (inR(mb) || inR(mr)) { G.worldMap = true; clearPath(); return; }
  }
  // 对话优先
  if (G.dialog) { advanceDialog(); return; }
  // 面板内点击
  if (G.panel) {
    // 玩法说明（v0.29.0）：页签切换 / 翻页，点空白关闭
    if (G.panel === 'help') {
      const hit = helpHit(p);
      if (hit) {
        if (hit.kind === 'tab') {
          if (GUIDE_TABS[hit.i].id !== G.helpTab) { G.helpTab = GUIDE_TABS[hit.i].id; G.helpPage = 0; }
        } else {
          const last = guidePagesOf(G.helpTab).length - 1;
          G.helpPage = Math.max(0, Math.min(G.helpPage + (hit.kind === 'next' ? 1 : -1), last));
        }
        return;
      }
      G.panel = null;
      return;
    }
    if (G.panel === 'quest') {
      if (inR(QUEST_AUTO_BTN)) { toggleAutoTask(); return; }
      const rows = (hero.quests ? questRows(hero.quests) : []);
      const pages = questPageCount(rows.length);
      const cur = Math.max(0, Math.min(G.questPage || 0, pages - 1));
      if (pages > 1) { // 任务多于 6 条：页脚翻页（v0.32.0）
        if (inR(QUEST_PAGE_BTN.prev)) { G.questPage = Math.max(0, cur - 1); return; }
        if (inR(QUEST_PAGE_BTN.next)) { G.questPage = Math.min(pages - 1, cur + 1); return; }
      }
      for (let li = 0; li < QUEST_PAGE_SIZE; li++) {
        const i = cur * QUEST_PAGE_SIZE + li;
        if (i >= rows.length) break;
        const gr = questGuideRect(i);
        if (p.x >= gr.x && p.x <= gr.x + gr.w && p.y >= gr.y && p.y <= gr.y + gr.h) {
          startQuestAuto(rows[i].q.id);
          return;
        }
      }
      G.panel = null;
      return;
    }
    // 属性「+」分配潜能（v0.26.0）
    if (G.panel === 'person') {
      for (const key of ATTR_ORDER) {
        if (inR(attrPlusRect(key))) {
          const res = allocAttr(hero, key);
          pushMsg('【潜能】' + res.msg, res.ok ? '#ffd070' : '#9a8a60');
          saveGame();
          return;
        }
      }
      if (inR(gearHelpRect())) { openHelp('equip'); return; } // 「装备怎么获取」直达玩法说明
      G.panel = null; return;
    }
    if (G.panel === 'bag') {
      const items = Object.entries(hero.items || {}).filter(([, n]) => n > 0);
      for (let i = 0; i < items.length; i++) {
        const r = bagItemRect(i);
        if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
          const [name] = items[i];
          const res = useItem(hero, name);
          if (res.ok) pushMsg('【物品】' + res.msg, '#8ae08a');
          else pushMsg('【物品】使用失败。', '#9a8a60');
          saveGame();
          return;
        }
      }
      G.panel = null;
      return;
    }
    if (G.panel === 'shop') {
      const inR = (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
      // 分页
      const pages = shopPageCount(G.shopRows || []);
      if (pages > 1) {
        if (inR(SHOP_PAGE.prev)) { G.shopPage = Math.max(0, (G.shopPage || 0) - 1); return; }
        if (inR(SHOP_PAGE.next)) { G.shopPage = Math.min(pages - 1, (G.shopPage || 0) + 1); return; }
      }
      // 锻造（铁匠铺）
      if (G.shopData && G.shopData.id === 'smith') {
        for (let i = 0; i < FORGE_SLOTS.length; i++) {
          if (inR(forgeBtnRect(i))) {
            const res = forgeItem(hero, FORGE_SLOTS[i]);
            if (res.ok) pushMsg('【锻造】' + res.msg, '#ffb44a');
            else pushMsg('【锻造】' + res.msg, '#9a8a60');
            saveGame();
            return;
          }
        }
      }
      // 商品行（当前页）
      const rows = G.shopRows || [];
      const page = Math.min(G.shopPage || 0, shopPageCount(rows) - 1);
      const goods = G.shopData ? G.shopData.goods.slice(page * 6, page * 6 + 6) : [];
      for (let i = 0; i < goods.length; i++) {
        const r = shopRowRect(i);
        if (inR(r)) {
          const res = buyItem(hero, G.shopData.id, goods[i].id);
          if (res.ok) {
            pushMsg('【购买】' + res.msg, '#8ae08a');
            rebuildHeroSprites(); // 穿戴外观即时生效
            saveGame();
          } else pushMsg('【商店】' + res.msg, '#9a8a60');
          return;
        }
      }
      G.panel = null;
      return;
    }
    // 钱庄（v0.27.0）：存 / 取
    if (G.panel === 'bank') {
      for (let i = 0; i < 6; i++) {
        if (inR(bankBtnRect(i))) {
          const act = bankBtnAction(i);
          const res = act.op === 'deposit' ? deposit(hero, act.amount) : withdraw(hero, act.amount);
          pushMsg('【钱庄】' + res.msg, res.ok ? '#8ae08a' : '#9a8a60');
          if (res.ok) saveGame();
          return;
        }
      }
      G.panel = null;
      return;
    }
    // 当铺（v0.27.0）：出售 / 寄存两页签
    if (G.panel === 'pawn') {
      if (inR(PAWN_TAB.sell) || inR(PAWN_TAB.store)) {
        G.pawnTab = inR(PAWN_TAB.sell) ? 'sell' : 'store';
        return;
      }
      const bag = bagEntries(hero), store = storageEntries(hero);
      if (G.pawnTab !== 'store') {
        // 出售页：行囊分页 + 点击卖出
        const pages = pawnPageCount(bag.length);
        if (pages > 1) {
          if (inR(PAWN_PAGE.sell.prev)) { G.pawnPageBag = Math.max(0, (G.pawnPageBag || 0) - 1); return; }
          if (inR(PAWN_PAGE.sell.next)) { G.pawnPageBag = Math.min(pages - 1, (G.pawnPageBag || 0) + 1); return; }
        }
        const page = Math.min(G.pawnPageBag || 0, pages - 1);
        const rows = bag.slice(page * 6, page * 6 + 6);
        for (let i = 0; i < rows.length; i++) {
          if (inR(pawnRowRect(i))) {
            const res = sellItem(hero, rows[i].name);
            pushMsg('【当铺】' + res.msg, res.ok ? '#8ae08a' : '#9a8a60');
            if (res.ok) saveGame();
            return;
          }
        }
      } else {
        // 寄存页：左列行囊 → 寄存；右列库房 → 取回；两列各自分页
        const bagPages = pawnPageCount(bag.length), storePages = pawnPageCount(store.length);
        if (bagPages > 1) {
          if (inR(PAWN_PAGE.bag.prev)) { G.pawnPageBag = Math.max(0, (G.pawnPageBag || 0) - 1); return; }
          if (inR(PAWN_PAGE.bag.next)) { G.pawnPageBag = Math.min(bagPages - 1, (G.pawnPageBag || 0) + 1); return; }
        }
        if (storePages > 1) {
          if (inR(PAWN_PAGE.store.prev)) { G.pawnPageStore = Math.max(0, (G.pawnPageStore || 0) - 1); return; }
          if (inR(PAWN_PAGE.store.next)) { G.pawnPageStore = Math.min(storePages - 1, (G.pawnPageStore || 0) + 1); return; }
        }
        const bagPage = Math.min(G.pawnPageBag || 0, bagPages - 1), storePage = Math.min(G.pawnPageStore || 0, storePages - 1);
        const bagRows = bag.slice(bagPage * 6, bagPage * 6 + 6), storeRows = store.slice(storePage * 6, storePage * 6 + 6);
        for (let i = 0; i < bagRows.length; i++) {
          if (inR(pawnColRowRect('bag', i))) {
            const res = storeItem(hero, bagRows[i].name);
            pushMsg('【当铺】' + res.msg, res.ok ? '#8ae08a' : '#9a8a60');
            if (res.ok) saveGame();
            return;
          }
        }
        for (let i = 0; i < storeRows.length; i++) {
          if (inR(pawnColRowRect('store', i))) {
            const res = takeItem(hero, storeRows[i].name);
            pushMsg('【当铺】' + res.msg, res.ok ? '#8ae08a' : '#9a8a60');
            if (res.ok) saveGame();
            return;
          }
        }
      }
      G.panel = null;
      return;
    }
    if (G.panel === 'guardians') {
      // 翻页（v0.27.0）
      const pages = guardPageCount(roster.length);
      if (pages > 1) {
        if (inR(GUARD_PAGE.prev)) { G.guardPage = Math.max(0, (G.guardPage || 0) - 1); G.guardRelease = null; return; }
        if (inR(GUARD_PAGE.next)) { G.guardPage = Math.min(pages - 1, (G.guardPage || 0) + 1); G.guardRelease = null; return; }
      }
      const page = Math.min(G.guardPage || 0, pages - 1);
      for (let i = 0; i < GUARD_PER_PAGE && page * GUARD_PER_PAGE + i < roster.length; i++) {
        const gi = page * GUARD_PER_PAGE + i;
        const r = guardRowRect(i);
        if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
          // 放生（非出战守护；连点两次确认，v0.27.0）
          if (!isGuardActive(roster[gi]) && inR(guardReleaseRect(i))) {
            if (G.guardRelease !== gi) { G.guardRelease = gi; pushMsg(`【守护】再点一次「确认放生」，${roster[gi].name} 便回归山林（不可撤销）。`, '#ffb44a'); return; }
            const name = roster[gi].name;
            roster.splice(gi, 1);
            syncActiveGuards();
            G.guardRelease = null;
            G.guardPage = Math.min(page, guardPageCount(roster.length) - 1);
            pushMsg(`【守护】${name} 回归山林，从此江湖不见。`, '#9a8a60');
            saveGame();
            return;
          }
          G.guardRelease = null;
          // 出战 / 下阵按钮（v0.29.5 多守护出战：每行独立切换，最多 5 只）
          if (inR(guardToggleRect(i))) {
            const res = toggleGuardian(gi);
            if (res.msg) pushMsg('【守护】' + res.msg, res.ok ? '#8ae08a' : '#ffb44a');
            saveGame();
            return;
          }
          // 点击行主体 = 喂养（10 文 +3 亲密 +2 忠诚）
          if (hero.gold < FEED.cost) { pushMsg(`【守护】喂养需 ${FEED.cost} 文，银两不足。`, '#9a8a60'); return; }
          hero.gold -= FEED.cost;
          const g = roster[gi];
          g.intimacy = Math.min(100, (g.intimacy || 0) + FEED.intimacy);
          g.loyalty = Math.min(100, (g.loyalty == null ? 80 : g.loyalty) + FEED.loyalty);
          pushMsg(`【守护】给${g.name}喂了些鲜果，亲密 +${FEED.intimacy}、忠诚 +${FEED.loyalty}。`, '#8ae08a');
          saveGame();
          return;
        }
      }
      G.guardRelease = null;
      G.panel = null;
      return;
    }
    G.panel = null;
    return;
  }
  // 操作栏
  const id = hitBtn(ACTION_BAR.btns, p.x, p.y);
  if (id) {
    const tips = {

      system: '【系统】存档已保存。',
    };
    if (id === 'person') G.panel = G.panel === 'person' ? null : 'person';
    else if (id === 'skill') G.panel = G.panel === 'skills' ? null : 'skills';
    else if (id === 'bag') G.panel = G.panel === 'bag' ? null : 'bag';
    else if (id === 'quest') { G.panel = G.panel === 'quest' ? null : 'quest'; G.questPage = 0; }
    else if (id === 'pet') G.panel = G.panel === 'guardians' ? null : 'guardians';
    else if (id === 'system') saveGame();
    else if (id === 'help') openHelp(); // 玩法说明（v0.29.0；已开着时点不到——面板盖在操作栏上，点面板空白即关）
    if (tips[id]) pushMsg(tips[id], '#9a8a60');
    return;
  }
  // 世界坐标（与 drawWorld 的镜头缩放一致）
  const wx = p.x / WORLD_ZOOM + G.cam.x, wy = p.y / WORLD_ZOOM + G.cam.y;
  // 师门追踪栏点击（v0.28.0）：开始/取消差事指引
  if (hero.tasks && hero.tasks.cur) {
    const sr = sectTrackerRect(hasQuestTracker());
    if (p.x >= sr.x && p.x <= sr.x + sr.w && p.y >= sr.y && p.y <= sr.y + sr.h) { startSectAuto(); return; }
  }
  // 任务追踪栏点击（v0.24.0）：开始/取消指引
  if (hero.quests && p.x >= QUEST_TRACKER.x && p.x <= QUEST_TRACKER.x + QUEST_TRACKER.w && p.y >= QUEST_TRACKER.y && p.y <= QUEST_TRACKER.y + QUEST_TRACKER.h) {
    if (hero.quests.active) startQuestAuto(hero.quests.active.id);
    else pushMsg('【指引】先接一个任务再来追踪吧。', '#d8ccb0');
    return;
  }
  // 点击 NPC → 自动寻路走到身边并交谈
  for (const n of npcs) {
    if (Math.abs(wx - n.x) < 18 && wy > n.y - 56 && wy < n.y + 8) {
      const d = Math.hypot(n.x - hero.x, n.y - hero.y);
      if (d < 52) { openDialog(n); return; }
      const res = pathToNpc(world, n, hero.x, hero.y);
      if (applyPath(res, { kind: 'npc', name: n.name })) {
        G.pendingTalk = n;
      } else {
        clearPath();
        pushMsg('【寻路】走不到' + n.name + '身边。', '#9a8a60');
      }
      return;
    }
  }
  // 点击城门楼（含去向牌）→ 经该城门出城：自动寻路到对应门洞
  for (const g of world.gates || []) {
    if (!g.to) continue;
    if (wx >= g.x - 74 && wx <= g.x + 74 && wy >= g.y - 152 && wy <= g.y + 6) {
      const ex = (world.exits || []).find(e => e.gate === g.id);
      if (ex) {
        const res = pathToExit(world, ex, hero.x, hero.y);
        if (applyPath(res, { kind: 'exit', to: g.to })) pushMsg(`【寻路】经${g.name}前往${g.dest}……`, '#d8ccb0');
        else { clearPath(); pushMsg('【寻路】那边走不过去。', '#9a8a60'); }
        return;
      }
    }
  }
  // 点击城门洞 / 栈桥传送口 → 自动寻路到出口中心，踏入即切换地图
  const ex = exitAt(world, Math.floor(wx / TILE), Math.floor(wy / TILE));
  if (ex) {
    const res = pathToExit(world, ex, hero.x, hero.y);
    if (applyPath(res, { kind: 'exit', to: ex.to })) {
      const name = MAP_NAMES[ex.to] || '下一处';
      pushMsg('【寻路】前往' + name + '……', '#d8ccb0');
    } else {
      clearPath();
      pushMsg('【寻路】那边走不过去。', '#9a8a60');
    }
    return;
  }
  // 点击建筑（含屋檐/匾额）→ 自动寻路到正门前
  {
    const blds = (world.buildings || []).concat(world.arena ? [world.arena] : []);
    let best = null, bestAy = -Infinity;
    for (const b of blds) {
      const cv = sprites.buildings[b.id];
      if (!cv) continue;
      const ax = (b.bx + b.bw / 2) * TILE, ay = (b.by + b.bh) * TILE;
      if (wx >= ax - cv.width / 2 && wx <= ax + cv.width / 2 && wy >= ay - cv.height && wy <= ay + 6 && ay > bestAy) {
        best = b; bestAy = ay;
      }
    }
    if (best) {
      const res = pathToBuilding(world, best, hero.x, hero.y);
      if (!applyPath(res, { kind: 'ground', building: best.name || '' })) {
        clearPath();
        pushMsg('【寻路】走不到' + (best.name || '那里') + '门前。', '#9a8a60');
      }
      return;
    }
  }
  // 点击地面 → A* 自动寻路（点中建筑/障碍时自动吸附到最近可走格）
  if (wx >= 0 && wy >= 0 && wx < world.w * TILE && wy < world.h * TILE) {
    if (autoQuest) cancelQuestAuto();
    const res = findPath(world, hero.x, hero.y, wx, wy);
    if (!applyPath(res, { kind: 'ground' })) {
      clearPath();
      pushMsg('【寻路】那边走不过去。', '#9a8a60');
    }
  }
});

function handleBattleClick(p) {
  if (!battle) return;
  if (battle.phase === 'command') {
    if (G.skillPicking) {
      const b2 = SKILL_PICK.btns.find(bb => p.x >= bb.x && p.x <= bb.x + bb.w && p.y >= bb.y && p.y <= bb.y + bb.h);
      if (b2) {
        if (!b2.ok) { pushMsg('【法术】法力不足，无法施展' + b2.name + '！', '#9a8a60'); return; }
        const def = spellDef(b2.id);
        G.skillPicking = false;
        // 单体敌人 / 我方单位需选目标；全体与自身直接施展
        if (def.target === 'enemy') { G.targeting = 'enemy'; G.spellId = b2.id; }
        else if (def.target === 'ally') { G.targeting = 'ally'; G.spellId = b2.id; }
        else command(battle, { type: 'skill', skillId: b2.id });
      } else {
        G.skillPicking = false; // 点击空白取消
      }
      return;
    }
    if (G.targeting) {
      const unit = G.targeting === 'ally' ? hitAlly(battle, p.x, p.y, sprites) : hitEnemy(battle, p.x, p.y, sprites);
      if (unit) {
        const spell = G.targeting === 'enemy' || G.targeting === 'ally';
        command(battle, spell ? { type: 'skill', skillId: G.spellId, target: unit } : { type: G.targeting, target: unit });
        G.targeting = null;
      } else if (hitBtn(BATTLE_MENU.btns, p.x, p.y)) {
        G.targeting = null; // 点菜单取消选目标
      }
      return;
    }
    const id = hitBtn(BATTLE_MENU.btns, p.x, p.y);
    if (!id) return;
    if (id === 'skill') { buildSkillPick(hero, battle.units[0] ? battle.units[0].mp : 0); G.skillPicking = true; return; }
    if (id === 'attack' || id === 'capture') { G.targeting = id; return; }
    if (id === 'item') {
      if (!hero.items['金创药']) { pushMsg('【战斗】金创药用完了！', '#9a8a60'); return; }
      command(battle, { type: 'item', item: '金创药', inv: hero.items });
      return;
    }
    if (id === 'auto') {
      G.autoBattle = !G.autoBattle;
      G.autoTimer = 0;
      pushMsg(G.autoBattle ? '【战斗】自动战斗开启，角色将自动出手（再点一次或按 A 键停止）。' : '【战斗】自动战斗已关闭。', G.autoBattle ? '#a8e8b8' : '#c8b282');
      return;
    }
    command(battle, { type: id });
    return;
  }
  // 结果等待点击
  if (battle.phase === 'win' || battle.phase === 'lose' || battle.phase === 'fled') {
    finishBattle();
  }
}

/* ---------- 主循环 ---------- */
let last = performance.now();
let saveTimer = 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); // 钳非负：防虚拟时间/休眠回拨产生负 dt
  last = now;
  G.time += dt;
  // 每帧重置变换：逻辑坐标 512×384 → 后备缓冲物理像素
  ctx.setTransform(HI, 0, 0, HI, 0, 0);
  ctx.imageSmoothingEnabled = false;

  if (state === 'title') {
    drawTitle(ctx, backdropCv, !!save, G.hoverBtn);
  } else if (state === 'select') {
    syncNameLayer();
    drawSelect(ctx, previewFrames ? previewFrames['down0'] : (sprites ? sprites.hero['down0'] : null), nameInput.value, sel, selHover);
  } else if (state === 'game') {
    updateGame(dt);
    autoTaskTick(dt);   // 自动任务驱动（v0.30.0）
    drawWorld(ctx, G);
    drawHUD(ctx, { ...G, heroName: G.heroName });
    if (hero.quests) drawQuestTracker(ctx, hero.quests, hasQuestTracker() && G.autoQuest ? G.autoQuest : null);
    if (hero.tasks && hero.tasks.cur && !G.sectTask) drawSectTracker(ctx, hero, hero.tasks, sectTaskWaypoint(hero), !!(G.autoQuest && G.autoQuest.questId === 'sect'), hasQuestTracker());
    // 面板与对话框画在 HUD 之上
    if (G.panel === 'person') drawPersonPanel(ctx, hero);
    else if (G.panel === 'skills') drawSkillPanel(ctx, hero);
    else if (G.panel === 'bag') drawBagPanel(ctx, hero);
    else if (G.panel === 'shop') drawShopPanel(ctx, G);
    else if (G.panel === 'quest') drawQuestPanel(ctx, hero.quests || makeQuestBook(), G.autoTask, G.questPage || 0);
      else if (G.panel === 'guardians') drawGuardiansPanel(ctx, roster, activeGuards, G);
      else if (G.panel === 'bank') drawBankPanel(ctx, hero);          // v0.27.0 钱庄 / 当铺
      else if (G.panel === 'pawn') drawPawnPanel(ctx, hero, G);
      else if (G.panel === 'help') drawHelpPanel(ctx, { helpTab: G.helpTab, helpPage: G.helpPage, mouse: G.mouse }); // v0.29.0 玩法说明
    if (G.dialog) {
      const npc = G.dialog.npc;
      const last = G.dialog.idx >= npc.dialog.length - 1;
      drawDialog(ctx, npc.name, npc.dialog[G.dialog.idx], G.dialog.idx, npc.dialog.length, !!(last && npc.shop));
    }
    if (G.travelConfirm) drawTravelConfirm(ctx, G);
    if (G.innConfirm) drawTravelConfirm(ctx, { travelConfirm: G.innConfirm }); // 客栈住店（v0.27.0，同款确认框）
    if (G.sectPick) drawSectPanel(ctx, hero, G);
    if (G.sectTask) drawSectTaskPanel(ctx, hero, canTakeSectTask(hero));
    if (G.tower) drawTowerPanel(ctx, hero); // 大雁塔 · 七层镇妖（v0.31.0）
    if (G.worldMap) drawWorldMap(ctx, { world, hero, time: G.time, npcMark: G.npcMark, hoverMap: G.hoverMap });
    // 定时存档
    saveTimer += dt;
    if (saveTimer > AUTOSAVE_SEC) { saveTimer = 0; saveGame(); }
  } else if (state === 'battle' && battle) {
    battleTick(battle, dt);
    // 自动战斗（v0.29.6）：command 阶段由 AI 代下指令，回合间留 0.65s 观战间隔；
    // 手动选目标 / 选技能时暂停，回合结算后继续；战斗结束（win/lose/fled）自然停摆
    if (battle.phase === 'command' && G.autoBattle && !G.targeting && !G.skillPicking) {
      G.autoTimer += dt;
      if (G.autoTimer >= 0.65) {
        G.autoTimer = 0;
        command(battle, autoCmd(battle, spellsFor(hero), hero.items));
      }
    } else G.autoTimer = 0;
    // 自动任务（v0.30.0）：战斗结算画面自动「点继续」（留 1.1 秒看战果，防连点重入）
    if (G.autoTask && !fadePhase && battle && !battle.autoDismissed && (battle.phase === 'win' || battle.phase === 'lose' || battle.phase === 'fled')) {
      G.autoResultT += dt;
      if (G.autoResultT >= 1.1) { battle.autoDismissed = true; G.autoResultT = 0; finishBattle(); }
    } else if (battle && battle.phase === 'command') G.autoResultT = 0;
    // 注意：skillPicking 必须传入——此前漏传导致战斗技能子菜单一直画不出来（只能盲点）
    drawBattle(ctx, { battle, sprites, mouse: G.mouse, time: G.time, targeting: G.targeting, skillPicking: G.skillPicking, spellId: G.spellId, hero, heroName: hero.name, items: hero.items, zone: world.id, auto: G.autoBattle });
  }
  // 转场黑幕（地图切换 / 进出战斗）
  if (fadePhase === 'out') {
    G.fade = Math.min(1, G.fade + dt * 2.6);
    if (G.fade >= 1) { const cb = fadeCb; fadeCb = null; fadePhase = 'in'; if (cb) cb(); }
  } else if (fadePhase === 'in') {
    G.fade = Math.max(0, G.fade - dt * 2.6);
    if (G.fade <= 0) fadePhase = null;
  }
  if (G.fade > 0) {
    ctx.fillStyle = `rgba(6,4,2,${G.fade.toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (FROZEN) return; // 调试冻结：首帧后停循环
  requestAnimationFrame(frame);
}

function updateGame(dt) {
  if (G.worldMap) return; // 天下舆图打开时冻结走位与相机
  // 输入向量（键盘优先；自动寻路次之）
  let vx = 0, vy = 0;
  if (G.keys.has('left')) vx -= 1;
  if (G.keys.has('right')) vx += 1;
  if (G.keys.has('up')) vy -= 1;
  if (G.keys.has('down')) vy += 1;
  if (vx !== 0 || vy !== 0) {
    if (G.path) clearPath(); // 方向键接管移动，打断自动寻路
  } else if (G.path && G.path.length) {
    // 沿 A* 路点逐段行走；贴近当前路点即切换下一段
    const wp = G.path[0];
    const sv = seekVector(hero, wp.x, wp.y, 2);
    vx = sv.vx; vy = sv.vy;
    if (vx === 0 && vy === 0) {
      G.path.shift();
      G.pathRetry = 0;
      G.pathStuck = 0;
      if (!G.path.length) {
        const n = G.pendingTalk;
        clearPath();
        // 到达 NPC 身边：进入交谈
        if (n && Math.hypot(n.x - hero.x, n.y - hero.y) < 56) {
          openDialog(n);
          updateWorldTick(dt);
          return;
        }
      }
    }
  }
  const bx = hero.x, by = hero.y;
  const moved = moveActor(hero, vx, vy, world, dt);
  // 足迹每帧采样并带时间戳，守护按「0.85 秒前的位置」插值随行（v0.28.1：替代按动画奇偶的成对采样）
  if (moved) pushTrail(trail, hero.x, hero.y, G.time);

  // 寻路防卡死：有路径却几乎原地不动时重算一次路径；连续仍受阻则停下
  if (G.path && G.path.length) {
    if (Math.hypot(hero.x - bx, hero.y - by) < 0.15) {
      G.pathStuck += dt;
      if (G.pathStuck > 0.5) {
        G.pathStuck = 0;
        const goal = G.pathGoal;
        const res = goal ? findPath(world, hero.x, hero.y, goal.x, goal.y) : null;
        if (res && res.path && res.path.length && G.pathRetry < 2) {
          G.path = res.path;
          G.pathRetry += 1;
        } else {
          clearPath();
        }
      }
    } else {
      G.pathStuck = 0;
    }
  }
  updateWorldTick(dt);
  if (moved) tryEncounter(dt);
}

function updateWorldTick(dt) {
  // 多守护出战（v0.29.5）：按出战顺序叠加站位偏移 + 轻微跟随时延，随行/驻足都错开不重叠
  activeGuards.forEach((g, i) => updateFollower(g, trail, dt, G.time - i * 0.12, guardOffset(i)));
  for (const n of npcs) n.animT += dt;
  // 转场中冻结世界（防重复触发/镜头漂移）
  if (fadePhase) return;
  // 传送门
  const ex = exitAt(world, Math.floor(hero.x / TILE), Math.floor(hero.y / TILE));
  if (ex) {
    const gate = (world.gates || []).find(g => g.id === ex.gate);
    const nm = MAP_NAMES[ex.to] || '下一处';
    pushMsg('【系统】' + (gate ? `穿过${gate.name}，` : '') + '前往' + nm + '……', '#d8ccb0');
    fadeTo(() => { switchMap(ex.to, ex.sx, ex.sy, ex.sdir); centerCam(true); });
    return;
  }
  // 任务自动寻路推进（v0.24.0）
  updateQuestAuto(dt);
  // 相机平滑跟随
  const vw = VIEW_W / WORLD_ZOOM, vh = VIEW_H / WORLD_ZOOM;
  const tcx = clamp(hero.x - vw / 2, 0, world.w * TILE - vw);
  const tcy = clamp(hero.y - vh / 2, 0, world.h * TILE - vh);
  G.cam.x += (tcx - G.cam.x) * Math.min(1, dt * 6);
  G.cam.y += (tcy - G.cam.y) * Math.min(1, dt * 6);
}

window.addEventListener('beforeunload', () => { if (state === 'game') saveGame(); });

/* ---------- 启动 ---------- */
switchMap('changan'); // 先建好长安（title 背景独立，选人立绘用 sprites）

/* ---------- 运行参数与转场黑幕（需在调试注入/启动之前就绪） ---------- */
const qs = new URLSearchParams(location.search);
const FROZEN = qs.get('paused') === '1';
let fadePhase = null, fadeCb = null;
function fadeTo(cb) {
  if (FROZEN) { cb(); return; }        // 调试冻结：直接执行不转场
  if (fadePhase) return;               // 转场中不叠加
  fadePhase = 'out';
  fadeCb = cb;
}

/* ---------- 调试注入（截图/回归用，不落盘不写存档；必须在启动 switchMap 之后执行） ---------- */
if (qs.get('debug') === '1') {
  const st = qs.get('state') || 'title';
  // 调试探针：供自动化读取主角 / 守护位置与足迹（验证随行平滑等运动学问题，不落盘）
  window.__dbg = { get hero() { return hero; }, get pet() { return pet; }, get pets() { return activeGuards; }, get roster() { return roster; }, get trail() { return trail; } };
  if (st === 'select') {
    toSelect();
    nameInput.value = qs.get('name') || '';
  } else if (st === 'game') {
    startGame(qs.get('name') || '剑侠客', false);
    chat.length = 0;
    pushMsg('【系统】调试注入模式（不落盘）。', '#9a8a60');
    // 三界归宗调试注入：race / role / sect（sect=1 打开拜师面板）/ lv / points
    {
      const race = RACE_ORDER.includes(qs.get('race')) ? qs.get('race') : sel.race;
      const roleId = qs.get('role');
      Object.assign(hero, makeHeroState(hero.name, { race, role: ROLES[roleId] && ROLES[roleId].race === race ? roleId : undefined }));
      const lv = parseInt(qs.get('lv') || '0', 10) || 0;
      if (lv > 1) gainXp(hero, 80 * lv * (lv - 1) / 2, false); // 直升到 lv 级
      if (qs.get('points')) hero.points = parseInt(qs.get('points'), 10) || 0;
      if (SECTS[qs.get('sect')]) hero.sect = qs.get('sect');
      if (qs.get('attr')) for (const k of (qs.get('attr') || '').split(',')) { if (ATTR_ORDER.includes(k)) allocAttr(hero, k); }
      rebuildHeroSprites();
    }
    if (['east', 'aolai', 'huaguo', 'jiangzhou', 'longgong'].includes(qs.get('map'))) switchMap(qs.get('map'));
    hero.x = parseFloat(qs.get('x') || String(hero.x));
    hero.y = parseFloat(qs.get('y') || String(hero.y));
    hero.dir = qs.get('dir') || hero.dir;
    centerCam(true);
    const npcIdx = parseInt(qs.get('npc') || '2', 10);
    const shopNpc = () => npcs.find(n => n.shop === (qs.get('shopid') || 'grocery')) || npcs[2];
    if (qs.get('talk') === '1' && npcs.length) openDialog(npcs[npcIdx] || npcs[2]);
    if (qs.get('tphase')) G.time = parseFloat(qs.get('tphase')) * DAY_CYCLE; // 截图用：0.37 昼 / 0.84 夜
    if (qs.get('gear') === '1') {
      hero.gear = { weapon: '青锋剑', helmet: '精铁头盔', armor: '硬皮甲', boots: '鹿皮靴', trinket: '平安符' };
      hero.weapon = '青锋剑';
      hero.atk += 14; hero.def += 7 + 1 + 2; hero.spd += 3;
      hero.maxHp += 20 + 15; hero.hp = hero.maxHp;
      rebuildHeroSprites();
    }
    if (qs.get('guard') === '1') roster.push(attachActorFields(makeGuardian('treant', '树妖', 2), hero.x + 30, hero.y + 12));
    if (qs.get('shop') !== null && npcs.length) {
      const idx = qs.get('shop') === '1' ? 2 : (parseInt(qs.get('shop'), 10) || 2);
      openShop(npcs[Math.max(0, Math.min(npcs.length - 1, idx))]);
    }
    if (qs.get('panel') === 'person') G.panel = 'person';
    if (qs.get('panel') === 'bag') G.panel = 'bag';
    if (qs.get('panel') === 'quest') G.panel = 'quest';
    if (qs.get('track') === '1' && hero.quests) acceptQuest(hero.quests, questById(qs.get('trackq') || 'zhongkuiGhosts'));
    if (qs.get('panel') === 'skills') G.panel = 'skills';
    if (qs.get('travel') === '1') openTravelConfirm(npcs.find(n => n.travel) || npcs[0]);
    if (qs.get('worldmap') === '1') G.worldMap = true;
    if (qs.get('npcmark') === '0') G.npcMark = false; // 截图用：关掉舆图要人标注
    if (qs.get('panel') === 'guardians') G.panel = 'guardians';
    if (qs.get('panel') === 'shop' && npcs.length) openShop(shopNpc());
    if (qs.get('sect') === '1') openSectPick(); // 拜师面板
    // v0.27.0 调试注入：gold / bank / hp / items=名:数,名:数 / guards=N / panel=bank|pawn / inn=1
    if (qs.get('gold')) hero.gold = parseInt(qs.get('gold'), 10) || 0;
    if (qs.get('bank')) hero.bank = parseInt(qs.get('bank'), 10) || 0;
    if (qs.get('hp')) hero.hp = Math.max(1, Math.min(hero.maxHp, parseInt(qs.get('hp'), 10) || hero.hp));
    if (qs.get('mp')) hero.mp = Math.max(0, Math.min(hero.maxMp, parseInt(qs.get('mp'), 10) || 0));
    for (const pair of (qs.get('items') || '').split(',')) {
      const [nm, n] = pair.split(':');
      if (nm) hero.items[nm] = parseInt(n || '1', 10) || 1;
    }
    {
      const extra = Math.min(6, parseInt(qs.get('guards') || '0', 10) || 0);
      const pool = [['treant', '树妖'], ['wildDog', '野狗'], ['toad', '蛤蟆精'], ['turtle', '海龟'], ['spider', '蜘蛛精'], ['bandit', '山贼']];
      for (let i = 0; i < extra; i++) roster.push(attachActorFields(makeGuardian(pool[i][0], pool[i][1], 2), hero.x + 30, hero.y + 12));
    }
    if (qs.get('panel') === 'bank') G.panel = 'bank';
    if (qs.get('panel') === 'pawn') G.panel = 'pawn';
    if (qs.get('inn') === '1') openInn(npcs.find(n => n.inn) || null); // 按当前地图的客栈掌柜开（长安客栈 / 江州客栈 / 安海居）
    // v0.29.0 调试注入：panel=help 打开玩法说明；helptab=start|equip|battle|guard|grow|daily 与 helppage=N 指定页签与页
    if (qs.get('panel') === 'help') {
      openHelp(GUIDE_TABS.some(t => t.id === qs.get('helptab')) ? qs.get('helptab') : undefined);
      G.helpPage = parseInt(qs.get('helppage') || '0', 10) || 0;
    }
    // v0.28.0 调试注入：st=1 打开师门差事面板；stkind=kill|fetch|visit&sttarget=…&stneed=N&stcur=N 预置一件差事；sttoday / stchain
    if (qs.get('sttoday')) tasksOf(hero).today = parseInt(qs.get('sttoday'), 10) || 0;
    if (qs.get('stchain')) tasksOf(hero).chain = parseInt(qs.get('stchain'), 10) || 0;
    if (qs.get('stkind') && SECT_TASK_KIND[qs.get('stkind')]) {
      const kind = qs.get('stkind'), target = qs.get('sttarget') || 'wildDog';
      const need = parseInt(qs.get('stneed') || '1', 10) || 1;
      const name = kind === 'kill' ? monsterAt(target, 1).name : target;
      const task = { kind, target, name, need, cur: parseInt(qs.get('stcur') || '0', 10) || 0 };
      task.title = '师门·' + SECT_TASK_KIND[kind].name + ' ' + name + (kind === 'visit' ? '' : '×' + need);
      task.reward = sectTaskReward(hero, task, tasksOf(hero).chain);
      tasksOf(hero).cur = task;
    }
    if (qs.get('st') === '1') { syncDay(hero); G.sectTask = true; }
    // v0.31.0 调试注入：tw=N 预置大雁塔已通关层数；panel=tower 打开大雁塔面板；auto=1 预开自动战斗（塔战验证用）
    if (qs.get('tw')) towerOf(hero).best = Math.max(0, Math.min(TOWER_TOTAL, parseInt(qs.get('tw'), 10) || 0));
    if (qs.get('panel') === 'tower') openTower();
    if (qs.get('auto') === '1') G.autoBattle = true;
  } else if (st === 'battle') {
    startGame('云飞扬', false);
    chat.length = 0;
    // 三界归宗调试注入：race / role / sect / lv（战斗中验证门派法术）
    {
      const race = RACE_ORDER.includes(qs.get('race')) ? qs.get('race') : sel.race;
      const roleId = qs.get('role');
      Object.assign(hero, makeHeroState(hero.name, { race, role: ROLES[roleId] && ROLES[roleId].race === race ? roleId : undefined }));
      const lv = parseInt(qs.get('lv') || '0', 10) || 0;
      if (lv > 1) gainXp(hero, 80 * lv * (lv - 1) / 2, false);
      if (SECTS[qs.get('sect')]) hero.sect = qs.get('sect');
      if (qs.get('mp')) hero.mp = parseInt(qs.get('mp'), 10) || hero.mp;
    }
    switchMap(qs.get('zone') || 'east');
    // 调试 pets=N / petid=：预置的额外宠物与真实出战守护合计不超过 5 席，有预置时只保留首只出战守护
    if (qs.get('pets') || qs.get('petid')) { activeGuards = activeGuards.slice(0, 1); syncActiveGuards(); }
    enterBattle([
      { id: qs.get('e1') || 'treant', lv: parseInt(qs.get('lv1') || '1', 10) || 1, boss: qs.get('boss') === '1' },
      { id: qs.get('e2') || 'wildDog', lv: 1 },
    ], (() => { let i = 0; const seq = [0.2, 0.9, 0.5, 0.3, 0.8, 0.4]; return () => seq[i++ % seq.length]; })(), true);
    // 调试：team=N / pets=N 预置额外我方人物、宠物（最多各 4，凑满 5 人物 + 5 宠物）；foes=N 预置额外敌人（最多 8）
    if (battle) {
      const mkUnit = (side, id, lv, name, role) => {
        const m = monsterAt(id, lv);
        return { side, role, name: name || m.name, lv, sprite: id, hp: m.maxHp, maxHp: m.maxHp, mp: 10, maxMp: 10, atk: m.atk, def: m.def, spd: m.spd, alive: true, flash: 0, guarding: false };
      };
      const team = Math.min(4, parseInt(qs.get('team') || '0', 10) || 0);
      const mates = [['shanxiao', '山魈'], ['treant', '树妖'], ['bandit', '山贼'], ['toad', '蛤蟆精']];
      for (let i = 0; i < team; i++) battle.units.push(mkUnit('ally', mates[i][0], 2, mates[i][1], 'char'));
      const pets = Math.min(4, parseInt(qs.get('pets') || '0', 10) || 0);
      const petList = [['monkey', '猴精'], ['wildDog', '野狗'], ['toad', '蛤蟆精'], ['turtle', '海龟']];
      const petId = qs.get('petid');
      if (petId && MONSTERS[petId]) petList.unshift([petId, MONSTERS[petId].name]); // 调试：指定首个宠物精灵（如 pets=1&petid=jiaolong）
      for (let i = 0; i < pets; i++) battle.units.push(mkUnit('ally', petList[i][0], 1, petList[i][1], 'pet'));
      const foes = Math.min(8, parseInt(qs.get('foes') || '0', 10) || 0);
      // 人形怪 → 人物排 / 兽类 → 宠物排（与 core defaultRole 一致）
      const wild = ['seaWorm', 'shanxiao', 'toad', 'bandit', 'monkeyKing', 'spider', 'stoneMonkey', 'bandit'];
      const charIds = { bandit: 1, shanxiao: 1, stoneMonkey: 1, monkeyKing: 1 };
      for (let i = 0; i < foes; i++) {
        const id = wild[i % wild.length];
        battle.units.push(mkUnit('enemy', id, 1, null, charIds[id] ? 'char' : 'pet'));
      }
    }
    // 一键胜利（验证战利品链路）：autowin=1 直接触发结算
    if (qs.get('autowin') === '1' && battle) {
      for (const u of battle.units) if (u.side === 'enemy') { u.hp = 0; u.alive = false; }
      battle.phase = 'win';
      finishBattle();
    }
    // 动作特效预置（截图验证用）：attack=突进 / slash=斩光 / rope=捕捉绳索
    const fx = qs.get('fx');
    if (fx && battle) {
      const ei = battle.units.findIndex(u => u.side === 'enemy');
      const tgt = ei >= 0 ? battle.units[ei] : null;
      if (fx === 'attack' && tgt) battle.units[0].act = { kind: 'attack', to: ei, t: 0.19, dur: 0.38 };
      else if (fx === 'slash' && tgt) { battle.units[0].act = { kind: 'skill', to: ei, t: 0.2, dur: 0.44 }; battle.fx.push({ kind: 'slash', from: 0, to: ei, t: 0.2, dur: 0.4 }); }
      else if (fx === 'aoe') { battle.units[0].act = { kind: 'skill', t: 0.2, dur: 0.44 }; battle.fx.push({ kind: 'aoe', side: 'enemy', t: 0.12, dur: 0.5 }); }
      else if (fx === 'shield') { battle.units[0].act = { kind: 'skill', t: 0.2, dur: 0.44 }; battle.fx.push({ kind: 'shield', side: 'ally', t: 0.15, dur: 0.55 }); }
      else if (fx === 'rope' && tgt) battle.fx.push({ kind: 'rope', from: 0, to: ei, t: 0.27, dur: 0.55 });
    }
    if (qs.get('phase') && battle) battle.phase = qs.get('phase');
  }
}

requestAnimationFrame(frame);
