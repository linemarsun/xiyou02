// 装配入口：状态机 title → select → game ⇄ battle、输入、存档、聊天、地图切换、对话、面板、主循环

import { VIEW_W, VIEW_H, TILE, VERSION, WORLD_ZOOM } from './core/constants.js';
import { buildWorld, isBlocked, exitAt, inBattleZone, rollEncounter } from './core/world.js';
import { makeActor, makeFollower, moveActor, seekVector, updateFollower, PET_FRAME_T } from './core/actors.js';
import {
  makeHeroState, makePetState, makeGuardian, monsterAt, startBattle, command, battleTick, endBattle,
  SKILL, ITEMS, useItem, gainXp,
} from './core/battle.js';
import { SHOPS, goodsLabel, buyItem } from './core/shop.js';
import { makeQuestBook, onKills, npcQuestAction, deliverQuest, acceptQuest, questById, questDestination, planQuestRoute, questRows } from './core/quest.js';
import { routeForNpc, resolveTravel } from './core/world.js';
import { findPath, pathToNpc, pathToExit, pathToBuilding , nearestWalkable } from './core/pathfind.js';
import { DAY_CYCLE } from './core/daycycle.js';
import { drawQuestPanel, drawTravelConfirm, TRAVEL_BTN, SHOP_PAGE, forgeBtnRect, FORGE_SLOTS, shopPageCount, drawQuestTracker, QUEST_PANEL, questGuideRect, QUEST_TRACKER } from './render/ui.js';
import { drawSkillPanel } from './render/ui.js';
import { gearTintFor, makeGear, equipLoot } from './core/gear.js';
import { forgeItem } from './core/gear.js';
import { buildSprites, drawWorld } from './render/game.js';
import { drawHUD, buildMinimap, ACTION_BAR, drawDialog, drawPersonPanel, drawBagPanel, bagItemRect, drawShopPanel, drawGuardiansPanel, shopRowRect, guardRowRect, drawWorldMap } from './render/ui.js';
import { mapBtnRect, minimapRect } from './core/atlas.js';
import { drawBattle, BATTLE_MENU, hitEnemy, SKILL_PICK, buildSkillPick } from './render/battle.js';
import { HERO_SKILLS, heroSkillsFor } from './core/skill.js';
import { drawTitle, drawSelect, paintTitleBackdrop, TITLE_BUTTONS, TITLE_BUTTONS_WITH_SAVE, NAME_BOX } from './render/title.js';
import { makeSprite, normalize } from './render/sprites.js';

const SAVE_KEY = 'dahua3pixel_save_v2';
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
const MINIMAP_CACHE = {};
let world = null;
let sprites = null;
let minimapCv = null;
let npcs = [];

const backdropCv = makeSprite(normalize(paintTitleBackdrop(), 0, 0));

// 长期状态（跨地图/跨战斗）：守护栏 roster，出战守护 pet 直接引用 roster 元素
const hero = Object.assign(makeActor(0, 0, 'up'), makeHeroState('剑侠客'));
let roster = [makeGuardian('monkey', '猴精', 1)];
let activeGuard = 0;
let pet = attachActorFields(roster[0], 0, 0);

function attachActorFields(g, x, y) {
  if (g.x === undefined) {
    g.x = x; g.y = y; g.dir = 'down'; g.state = 'idle'; g.animT = 0;
  }
  if (g.restT === undefined) g.restT = 0;
  if (g.frameT === undefined) g.frameT = PET_FRAME_T;   // 旧存档 / 新守护补步频字段（放慢行走帧）
  return g;
}
// 切换出战守护
function switchGuardian(i) {
  if (!roster[i] || roster[i] === pet) return { ok: false, msg: '' };
  pet = attachActorFields(roster[i], hero.x + 26, hero.y + 10);
  activeGuard = i;
  G.pet = pet;
  trail.length = 0;
  return { ok: true, msg: `${pet.name}（Lv.${pet.lv}）出战！` };
}

const G = {
  get world() { return world; },
  sprites, hero, pet, npcs, chat,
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
  panel: null,          // null | 'person' | 'bag' | 'shop' | 'guardians'
  dialog: null,         // {npc, idx}
  pendingTalk: null,    // 走近后要对话的 NPC
  shopData: null,       // {id, name, goods}
  shopRows: null,       // 商店行渲染数据
  battle: null,         // 战斗状态
  targeting: null,      // 'attack' | 'skill' | 'capture'
  skillPicking: false,  // 战斗中技能选择子菜单
  skillId: null,        // 待施展的人物技能 id
  travelConfirm: null,  // {npc, route, title, intro, cost, gold}
  worldMap: false,      // 天下舆图浮层（全局地图）
  fade: 0,              // 转场黑幕 alpha
};
const MAP_NAMES = { changan: '长安城', east: '长安东郊', aolai: '傲来国', huaguo: '花果山' };

// 精灵引用后置（构建地图时填充）
Object.defineProperty(G, 'sprites', { get() { return sprites; } });
Object.defineProperty(G, 'battle', { get() { return battle; }, set(v) { battle = v; } });
let battle = null;

// 主角足迹（守护跟随用；switchMap/调试注入都会用到，需提前声明）
const trail = [];

/* ---------- 地图切换 ---------- */
function switchMap(mapId, sx, sy, sdir) {
  world = buildWorld(mapId);
  if (!SPR_CACHE[mapId]) { SPR_CACHE[mapId] = buildSprites(world, gearTintFor(hero)); MINIMAP_CACHE[mapId] = buildMinimap(world); }
  sprites = SPR_CACHE[mapId];
  minimapCv = MINIMAP_CACHE[mapId];
  G.minimapCv = minimapCv;
  npcs = world.npcs.map(n => ({
    ...makeActor(n.x, n.y, n.dir),
    name: n.name, skin: n.skin, dialog: n.dialog, shop: n.shop,
  }));
  G.npcs = npcs;
  hero.x = sx !== undefined ? sx : world.spawn.x;
  hero.y = sy !== undefined ? sy : world.spawn.y;
  hero.dir = sdir || world.spawn.dir || 'down';
  pet.x = hero.x + 26; pet.y = hero.y + 10;
  trail.length = 0;
  clearPath();
  G.dialog = null;
  G.panel = null;
  G.worldMap = false;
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

/* ---------- 任务自动寻路（v0.24.0 指引明路） ---------- */
let autoQuest = null; // {questId, steps, idx}
Object.defineProperty(G, 'autoQuest', { get() { return autoQuest; } });

function startQuestAuto(questId) {
  const q = questById(questId);
  if (!q || !hero.quests) return;
  if (autoQuest && autoQuest.questId === questId) { cancelQuestAuto('已停止指引。'); return; }
  const dest = questDestination(hero.quests, q);
  if (!dest) { pushMsg('【指引】此任务暂无可指引的目标。', '#9a8a60'); return; }
  const steps = planQuestRoute(world.id, dest);
  if (!steps.length) { pushMsg('【指引】未能规划出路线。', '#9a8a60'); return; }
  autoQuest = { questId, steps, idx: 0 };
  pushMsg('【指引】自动寻路启程：' + dest.label + '。', '#8ae08a');
  pathToQuestStep();
}
function cancelQuestAuto(msg) {
  autoQuest = null;
  clearPath();
  if (msg) pushMsg('【指引】' + msg, '#d8ccb0');
}
function pathToQuestStep() {
  const st = autoQuest && autoQuest.steps[autoQuest.idx];
  if (!st) { cancelQuestAuto(); return; }
  const goal = nearestWalkable(world, Math.floor(st.tx), Math.floor(st.ty));
  const res = findPath(world, hero.x, hero.y, goal.x * TILE + 8, goal.y * TILE + 8);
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
      const npc = npcs.find(n => n.name === q.giver && Math.hypot(n.x - hero.x, n.y - hero.y) < 64);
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
  SPR_CACHE[world.id] = buildSprites(world, gearTintFor(hero));
  sprites = SPR_CACHE[world.id]; // G.sprites 是 getter，自动跟随
}

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      name: hero.name, map: world.id, x: hero.x, y: hero.y, dir: hero.dir,
      roster: roster.map(g => ({ ...g })), activeGuard,
      lv: hero.lv, xp: hero.xp, hp: hero.hp, mp: hero.mp,
      gold: hero.gold, items: hero.items, weapon: hero.weapon, gear: hero.gear || null, quests: hero.quests,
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

  hero.gear = save.gear || makeGear();
  if (!hero.weapon && hero.gear.weapon) hero.weapon = hero.gear.weapon;
  hero.weapon = save.weapon || null;
  roster = Array.isArray(save.roster) && save.roster.length
    ? save.roster.map(g => attachActorFields(Object.assign(makeGuardian(g.id, g.name, g.lv), g), save.x, save.y))
    : [makeGuardian('monkey', '猴精', 1)];
  activeGuard = Math.min(save.activeGuard || 0, roster.length - 1);
  pet = roster[activeGuard];
  G.pet = pet;
  // 旧版本存档（长安城格局已改）直接落回出生点；落点被阻挡时同样兜底
  const stale = save.v !== VERSION;
  switchMap(save.map || 'changan', stale ? undefined : save.x, stale ? undefined : save.y, save.dir);
  if (isBlocked(world, Math.floor(hero.x / TILE), Math.floor(hero.y / TILE))) {
    hero.x = world.spawn.x; hero.y = world.spawn.y; hero.dir = world.spawn.dir;
    pet.x = hero.x + 26; pet.y = hero.y + 10;
    centerCam(true);
  }
}

/* ---------- 状态机 ---------- */
let state = 'title';
let save = loadSave();

function toSelect() {
  state = 'select';
  nameLayer.classList.add('show');
  nameInput.value = '';
  setTimeout(() => nameInput.focus(), 50);
}
function leaveSelect() { nameLayer.classList.remove('show'); }

function startGame(name, fromSave) {
  if (fromSave && save) {
    applySave(save);
  } else {
    if (name) { hero.name = name; G.heroName = name; }
    // 新档重置状态
    Object.assign(hero, makeHeroState(hero.name));
    hero.quests = makeQuestBook();
    roster = [makeGuardian('monkey', '猴精', 1)];
    activeGuard = 0;
    pet = attachActorFields(roster[0], world ? world.petSpawn.x : 0, world ? world.petSpawn.y : 0);
    G.pet = pet;
    switchMap('changan');
    hero.x = world.spawn.x; hero.y = world.spawn.y; hero.dir = world.spawn.dir;
    pet.x = world.petSpawn.x; pet.y = world.petSpawn.y;
  }
  leaveSelect();
  state = 'game';
  centerCam(true);
  pushMsg('【系统】欢迎来到「' + (world.name || '长安城') + '」，' + hero.name + '（Lv.' + hero.lv + '）！', '#f4df9a');
  if (!fromSave) {
    pushMsg('【系统】守护·猴精 已随行。出城历练，战斗中可捕捉妖物扩充守护栏！', '#8ae08a');
    pushMsg('【系统】WASD/方向键移动，或点击地面 / NPC / 城门自动寻路；按 M 或点小地图看天下舆图。', '#d8ccb0');
    pushMsg('【系统】长安三座城门皆可出城：东门春明门、南门明德门通长安东郊；西门金光门通傲来国渡口（东岙栈桥再往花果山）。', '#d8ccb0');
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
    battle = startBattle(hero, pet, enemies, (Date.now() % 100000) | 0);
    if (forcedRng) battle.rng = forcedRng;
    G.targeting = null;
    state = 'battle';
    pushMsg('【战斗】遭遇 ' + enemies.map(e => `${e.name} Lv.${e.lv}`).join('、') + '！', '#ff9a8a');
  };
  if (direct) begin(); else fadeTo(begin);
}

function finishBattle() {
  const ups = endBattle(battle, hero, pet);
  if (battle.phase === 'win') {
    pushMsg('【战斗】胜利！经验 +' + battle.rewards.xp + '，银两 +' + battle.rewards.gold + ' 文。', '#f4df9a');
    for (const u of ups) pushMsg('【升级】' + u, '#ffd700');
    // 任务击杀计数
    if (hero.quests && battle.kills && battle.kills.length) {
      for (const m of onKills(hero.quests, battle.kills)) pushMsg(m, '#ffb44a');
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
  } else if (battle.phase === 'fled') {
    pushMsg('【战斗】成功脱离战斗。', '#d8ccb0');
  } else if (battle.phase === 'lose') {
    // 复活回城：气血减半
    hero.hp = Math.max(1, Math.floor(hero.maxHp / 2));
    hero.mp = Math.floor(hero.maxMp / 2);
    pushMsg('【系统】你在长安客栈醒来，掌柜的差人把你抬了回来……', '#9a8a60');
    switchMap('changan');
    hero.x = 8.5 * TILE; hero.y = 13 * TILE; hero.dir = 'up';
    pet.x = hero.x + 26; pet.y = hero.y + 10;
    centerCam(true);
  }
  // 捕获的守护入库
  if (battle.captured) {
    const c = battle.captured;
    roster.push(attachActorFields(makeGuardian(c.id, c.name, c.lv), hero.x + 30, hero.y + 12));
    pushMsg('【守护】' + c.name + '（Lv.' + c.lv + '）加入守护栏！', '#8ae08a');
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
    }
  }
}

// 打开商店面板
// 打开传送确认框
function openTravelConfirm(npc) {
  const route = routeForNpc(npc.name);
  if (!route) return;
  const dest = route.to === 'aolai' ? '傲来国' : '长安城';
  G.travelConfirm = { npc, route, title: `前往${dest}`, intro: route.intro, cost: route.cost, gold: hero.gold };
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
    pushMsg('【系统】抵达' + (r.to === 'aolai' ? '傲来国渡口' : '长安城西市') + '，' + hero.name + '（Lv.' + hero.lv + '）。', '#f4df9a');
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
  if (e.code === 'KeyM' && state === 'game') {
    G.worldMap = !G.worldMap;
    if (G.worldMap) clearPath();
    return;
  }
  if (e.code === 'Escape') {
    if (G.worldMap) { G.worldMap = false; return; }
    if (state === 'battle') { G.targeting = null; G.skillPicking = false; return; }
    if (G.travelConfirm) { G.travelConfirm = null; return; }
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
  else if (state === 'battle') G.hoverBtn = (!G.targeting && battle && battle.phase === 'command') ? hitBtn(BATTLE_MENU.btns, p.x, p.y) : null;
  else if (state === 'game') {
    if (G.worldMap) G.hoverBtn = null;
    else {
      const mb = mapBtnRect(world), mr = minimapRect(world);
      const inR = r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
      G.hoverBtn = (inR(mb) || inR(mr)) ? 'worldmap' : hitBtn(ACTION_BAR.btns, p.x, p.y);
    }
  }
  const cursorHover = state === 'battle' && G.targeting && hitEnemy(battle, p.x, p.y, sprites);
  canvas.style.cursor = (G.hoverBtn || cursorHover || (state === 'game' && G.worldMap)) ? 'pointer' : 'default';
});
canvas.addEventListener('mouseleave', () => { G.mouse.inside = false; G.hoverBtn = null; });

canvas.addEventListener('mousedown', e => {
  const p = toInner(e);
  if (state === 'title') {
    const id = hitBtn(save ? TITLE_BUTTONS_WITH_SAVE : TITLE_BUTTONS, p.x, p.y);
    if (id === 'enter') { toSelect(); }
    else if (id === 'continue') startGame(null, true);
    else if (id === 'new') { try { localStorage.removeItem(SAVE_KEY); } catch (_) {} save = null; toSelect(); }
    return;
  }
  if (state === 'battle') { handleBattleClick(p); return; }
  if (state !== 'game') return;

  // 传送确认框（模态）
  if (G.travelConfirm) {
    const hit = (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
    if (hit(TRAVEL_BTN.confirm)) { confirmTravel(); return; }
    if (hit(TRAVEL_BTN.cancel)) { G.travelConfirm = null; return; }
    return; // 点其它区域不透传
  }
  // 天下舆图浮层（模态）：任意点击关闭
  if (G.worldMap) { G.worldMap = false; return; }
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
    if (G.panel === 'quest') {
      const rows = (hero.quests ? questRows(hero.quests) : []);
      for (let i = 0; i < rows.length; i++) {
        const gr = questGuideRect(i);
        if (p.x >= gr.x && p.x <= gr.x + gr.w && p.y >= gr.y && p.y <= gr.y + gr.h) {
          startQuestAuto(rows[i].q.id);
          return;
        }
      }
      G.panel = null;
      return;
    }
    if (G.panel === 'person') { G.panel = null; return; }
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
    if (G.panel === 'guardians') {
      for (let i = 0; i < roster.length; i++) {
        const r = guardRowRect(i);
        if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
          if (roster[i] === pet) {
            // 点击出战中的守护 = 喂养（10 文 +3 亲密 +2 忠诚）
            if (hero.gold < 10) { pushMsg('【守护】喂养需 10 文，银两不足。', '#9a8a60'); return; }
            hero.gold -= 10;
            const g = roster[i];
            g.intimacy = Math.min(100, (g.intimacy || 0) + 3);
            g.loyalty = Math.min(100, (g.loyalty == null ? 80 : g.loyalty) + 2);
            pushMsg(`【守护】给${g.name}喂了些鲜果，亲密 +3、忠诚 +2。`, '#8ae08a');
          } else {
            const res = switchGuardian(i);
            if (res.ok) pushMsg('【守护】' + res.msg, '#8ae08a');
          }
          saveGame();
          return;
        }
      }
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
    else if (id === 'quest') G.panel = G.panel === 'quest' ? null : 'quest';
    else if (id === 'pet') G.panel = G.panel === 'guardians' ? null : 'guardians';
    else if (id === 'system') saveGame();
    if (tips[id]) pushMsg(tips[id], '#9a8a60');
    return;
  }
  // 世界坐标（与 drawWorld 的镜头缩放一致）
  const wx = p.x / WORLD_ZOOM + G.cam.x, wy = p.y / WORLD_ZOOM + G.cam.y;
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
        if (!b2.ok) { pushMsg('【技能】法力不足，无法施展' + b2.name + '！', '#9a8a60'); return; }
        const def = HERO_SKILLS[b2.id];
        G.skillPicking = false;
        if (def.kind === 'single') { G.targeting = 'skill'; G.skillId = b2.id; }
        else command(battle, { type: 'skill', skillId: b2.id });
      } else {
        G.skillPicking = false; // 点击空白取消
      }
      return;
    }
    if (G.targeting) {
      const enemy = hitEnemy(battle, p.x, p.y, sprites);
      if (enemy) {
        const cmd2 = { type: G.targeting, target: enemy };
        if (G.targeting === 'skill') cmd2.skillId = G.skillId;
        command(battle, cmd2);
        G.targeting = null;
      } else if (hitBtn(BATTLE_MENU.btns, p.x, p.y)) {
        G.targeting = null; // 点菜单取消选目标
      }
      return;
    }
    const id = hitBtn(BATTLE_MENU.btns, p.x, p.y);
    if (!id) return;
    if (id === 'skill') { buildSkillPick(hero.lv, battle.units[0] ? battle.units[0].mp : 0); G.skillPicking = true; return; }
    if (id === 'attack' || id === 'capture') { G.targeting = id; return; }
    if (id === 'item') {
      if (!hero.items['金创药']) { pushMsg('【战斗】金创药用完了！', '#9a8a60'); return; }
      command(battle, { type: 'item', item: '金创药', inv: hero.items });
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
    drawSelect(ctx, sprites ? sprites.hero['down0'] : null, nameInput.value);
  } else if (state === 'game') {
    updateGame(dt);
    drawWorld(ctx, G);
    drawHUD(ctx, { ...G, heroName: G.heroName });
    if (hero.quests) drawQuestTracker(ctx, hero.quests, G.autoQuest);
    // 面板与对话框画在 HUD 之上
    if (G.panel === 'person') drawPersonPanel(ctx, hero);
    else if (G.panel === 'skills') drawSkillPanel(ctx, hero);
    else if (G.panel === 'bag') drawBagPanel(ctx, hero);
    else if (G.panel === 'shop') drawShopPanel(ctx, G);
    else if (G.panel === 'quest') drawQuestPanel(ctx, hero.quests || makeQuestBook());
    else if (G.panel === 'guardians') drawGuardiansPanel(ctx, roster, pet);
    if (G.dialog) {
      const npc = G.dialog.npc;
      const last = G.dialog.idx >= npc.dialog.length - 1;
      drawDialog(ctx, npc.name, npc.dialog[G.dialog.idx], G.dialog.idx, npc.dialog.length, !!(last && npc.shop));
    }
    if (G.travelConfirm) drawTravelConfirm(ctx, G);
    if (G.worldMap) drawWorldMap(ctx, { world, hero, time: G.time });
    // 定时存档
    saveTimer += dt;
    if (saveTimer > 8) { saveTimer = 0; saveGame(); }
  } else if (state === 'battle' && battle) {
    battleTick(battle, dt);
    drawBattle(ctx, { battle, sprites, mouse: G.mouse, time: G.time, targeting: G.targeting, heroName: hero.name, items: hero.items, zone: world.id });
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
  if (moved && Math.floor(hero.animT * 30) % 2 === 0) trail.push({ x: hero.x, y: hero.y });
  if (trail.length > 160) trail.splice(0, trail.length - 160);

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
  updateFollower(pet, trail, dt);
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
  if (st === 'select') {
    toSelect();
    nameInput.value = qs.get('name') || '';
  } else if (st === 'game') {
    startGame(qs.get('name') || '剑侠客', false);
    chat.length = 0;
    pushMsg('【系统】调试注入模式（不落盘）。', '#9a8a60');
    if (['east', 'aolai', 'huaguo'].includes(qs.get('map'))) switchMap(qs.get('map'));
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
    if (qs.get('panel') === 'guardians') G.panel = 'guardians';
    if (qs.get('panel') === 'guardians') G.panel = 'guardians';
    if (qs.get('panel') === 'shop' && npcs.length) openShop(shopNpc());
  } else if (st === 'battle') {
    startGame('云飞扬', false);
    chat.length = 0;
    switchMap(qs.get('zone') || 'east');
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
