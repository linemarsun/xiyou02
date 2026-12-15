// 装配入口：状态机 title → select → game、输入、存档、聊天、主循环

import { VIEW_W, VIEW_H, TILE, VERSION } from './core/constants.js';
import { buildWorld } from './core/world.js';
import { makeActor, makeFollower, moveActor, seekVector, updateFollower } from './core/actors.js';
import { buildSprites, drawWorld } from './render/game.js';
import { drawHUD, buildMinimap, ACTION_BAR } from './render/ui.js';
import { drawTitle, drawSelect, paintTitleBackdrop, TITLE_BUTTONS, TITLE_BUTTONS_WITH_SAVE, NAME_BOX } from './render/title.js';
import { makeSprite, normalize } from './render/sprites.js';

const SAVE_KEY = 'dahua3pixel_save_v1';
const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
canvas.width = VIEW_W; canvas.height = VIEW_H;

const nameLayer = document.getElementById('name-layer');
const nameBox = document.getElementById('name-box');
const nameInput = document.getElementById('name-input');
const nameConfirm = document.getElementById('name-confirm');

/* ---------- 存档 ---------- */
function saveGame(G) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      name: G.heroName, x: G.hero.x, y: G.hero.y, dir: G.hero.dir,
      petX: G.pet.x, petY: G.pet.y, v: VERSION, ts: Date.now(),
    }));
  } catch (e) { /* 忽略隐私模式 */ }
}
function loadSave() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; }
}

/* ---------- 聊天 ---------- */
const chat = [];
function pushMsg(text, color) {
  chat.push({ text, color: color || '#d8ccb0' });
  if (chat.length > 40) chat.shift();
}

/* ---------- 世界与实体 ---------- */
const world = buildWorld();
const sprites = buildSprites(world);
const minimapCv = buildMinimap(world);
const backdropCv = makeSprite(normalize(paintTitleBackdrop(), 0, 0));

const hero = makeActor(world.spawn.x, world.spawn.y, world.spawn.dir);
const pet = makeFollower(world.petSpawn.x, world.petSpawn.y);
const npcs = world.npcs.map((n, i) => ({
  ...makeActor(n.x, n.y, n.dir),
  name: n.name,
  skin: ['guard', 'guard', 'vendor', 'escort'][i] || 'hero',
}));

const G = {
  world, sprites, minimapCv, hero, pet, npcs, chat,
  cam: { x: 0, y: 0 },
  keys: new Set(),
  mouse: { x: 0, y: 0, inside: false },
  moveTo: null,
  heroName: '剑侠客',
  time: 0,
  hoverBtn: null,
};

// 主角/守护名牌由 drawWorld 内绘制（game.js 读取 G.hero.name）
hero.name = '剑侠客';
pet.name = '猴精';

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
  if (name) { G.heroName = name; hero.name = name; }
  if (fromSave && save) {
    hero.x = save.x; hero.y = save.y; hero.dir = save.dir || 'down';
    if (typeof save.petX === 'number') { pet.x = save.petX; pet.y = save.petY; }
    G.heroName = save.name || '剑侠客';
    hero.name = G.heroName;
  }
  leaveSelect();
  state = 'game';
  centerCam();
  pushMsg('【系统】欢迎来到长安城，「' + G.heroName + '」！', '#f4df9a');
  pushMsg('【系统】守护·猴精 已随行，它会一直跟着你。', '#8ae08a');
  pushMsg('【系统】WASD / 方向键移动，或鼠标点击地面行走。', '#d8ccb0');
  pushMsg('【系统】本期开放：剑侠客 · 猴精 · 长安城。战斗与门派在后续版本到来。', '#9a8a60');
}

function confirmCreate() {
  let name = (nameInput.value || '').trim().slice(0, 6);
  if (!name) name = '剑侠客';
  save = null;
  startGame(name, false);
  saveGame(G);
}

/* ---------- 调试注入（截图/回归用，不落盘不写存档） ---------- */
const qs = new URLSearchParams(location.search);
if (qs.get('debug') === '1') {
  const st = qs.get('state') || 'title';
  if (st === 'select') {
    toSelect();
    nameInput.value = qs.get('name') || '';
  } else if (st === 'game') {
    hero.x = parseFloat(qs.get('x') || String(hero.x));
    hero.y = parseFloat(qs.get('y') || String(hero.y));
    hero.dir = qs.get('dir') || 'up';
    pet.x = hero.x + 26; pet.y = hero.y + 10;
    startGame(qs.get('name') || '剑侠客', false);
    chat.length = 0;
    pushMsg('【系统】调试注入模式（不落盘）。', '#9a8a60');
  }
}
const FROZEN = qs.get('paused') === '1';

nameConfirm.addEventListener('click', confirmCreate);
nameInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); confirmCreate(); }
});

/* ---------- 视口与相机 ---------- */
function fitScale() {
  const s = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  const i = Math.floor(s);
  return i >= 1 ? i : Math.max(0.5, s);
}
function resize() {
  const sc = fitScale();
  canvas.style.width = (VIEW_W * sc) + 'px';
  canvas.style.height = (VIEW_H * sc) + 'px';
  syncNameLayer();
}
window.addEventListener('resize', resize);
resize();

// HTML 输入层跟随 canvas 缩放定位（对齐 canvas 内画出的输入框底座）
function syncNameLayer() {
  const r = canvas.getBoundingClientRect();
  const sc = r.width / VIEW_W;
  nameLayer.style.left = r.left + 'px';
  nameLayer.style.top = r.top + 'px';
  nameLayer.style.width = r.width + 'px';
  nameLayer.style.height = r.height + 'px';
  nameBox.style.left = Math.round(NAME_BOX.x * sc) + 'px';
  nameBox.style.top = Math.round(NAME_BOX.y * sc) + 'px';
  nameBox.style.width = Math.round(NAME_BOX.w * sc) + 'px';
}

function centerCam() {
  G.cam.x = clamp(hero.x - VIEW_W / 2, 0, world.w * TILE - VIEW_W);
  G.cam.y = clamp(hero.y - VIEW_H / 2, 0, world.h * TILE - VIEW_H);
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

/* ---------- 输入 ---------- */
const MOVE_KEYS = {
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
};
window.addEventListener('keydown', e => {
  if (MOVE_KEYS[e.code]) { G.keys.add(MOVE_KEYS[e.code]); e.preventDefault(); }
});
window.addEventListener('keyup', e => {
  if (MOVE_KEYS[e.code]) G.keys.delete(MOVE_KEYS[e.code]);
});
// 切窗口时清键，防卡走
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
  else if (state === 'select') G.hoverBtn = null;
  else if (state === 'game') {
    G.hoverBtn = hitBtn(ACTION_BAR.btns, p.x, p.y);
    canvas.style.cursor = G.hoverBtn ? 'pointer' : 'default';
  }
});
canvas.addEventListener('mouseleave', () => { G.mouse.inside = false; G.hoverBtn = null; });

canvas.addEventListener('mousedown', e => {
  const p = toInner(e);
  if (state === 'title') {
    const id = hitBtn(save ? TITLE_BUTTONS_WITH_SAVE : TITLE_BUTTONS, p.x, p.y);
    if (id === 'enter') { toSelect(); }
    else if (id === 'continue') startGame(null, true);
    else if (id === 'new') { try { localStorage.removeItem(SAVE_KEY); } catch (_) {} save = null; toSelect(); }
  } else if (state === 'select') {
    // 输入框与按钮为 HTML 层（pointer-events 由 name-box 承接），canvas 点击不处理
  } else if (state === 'game') {
    const id = hitBtn(ACTION_BAR.btns, p.x, p.y);
    if (id) {
      const tips = {
        person: '【系统】人物面板将在后续版本开放（属性/加点/称号）。',
        skill: '【系统】门派技能将在后续版本开放（大唐官府·横扫千军）。',
        pet: '【系统】守护面板将在后续版本开放（看更多守护与培养）。',
        bag: '【系统】包裹将在后续版本开放。',
        quest: '【系统】任务系统将在后续版本开放。',
        system: '【系统】存档已保存。', // 系统按钮顺手当存档按钮
      };
      if (id === 'system') saveGame(G);
      pushMsg(tips[id] || '…', '#9a8a60');
      return;
    }
    // 点击地面 → 行走目标
    const wx = p.x + G.cam.x, wy = p.y + G.cam.y;
    if (wx >= 0 && wy >= 0 && wx < world.w * TILE && wy < world.h * TILE) {
      G.moveTo = { x: wx, y: wy, t: 0.9 };
    }
  }
});

/* ---------- 主循环 ---------- */
const trail = [];
let last = performance.now();
let saveTimer = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;

  if (state === 'title') {
    drawTitle(ctx, backdropCv, !!save, G.hoverBtn);
  } else if (state === 'select') {
    syncNameLayer();
    drawSelect(ctx, sprites.hero['down0'], nameInput.value);
  } else if (state === 'game') {
    // 输入向量（键盘优先，其次点击目标）
    let vx = 0, vy = 0;
    if (G.keys.has('left')) vx -= 1;
    if (G.keys.has('right')) vx += 1;
    if (G.keys.has('up')) vy -= 1;
    if (G.keys.has('down')) vy += 1;
    if (vx === 0 && vy === 0 && G.moveTo) {
      const sv = seekVector(hero, G.moveTo.x, G.moveTo.y, 3);
      vx = sv.vx; vy = sv.vy;
      if (vx === 0 && vy === 0) G.moveTo = null;
    }
    const moved = moveActor(hero, vx, vy, world, dt);
    if (moved && Math.floor(hero.animT * 30) % 2 === 0) trail.push({ x: hero.x, y: hero.y });
    if (trail.length > 160) trail.splice(0, trail.length - 160);
    updateFollower(pet, trail, dt);
    // NPC 呼吸动画
    for (const n of npcs) n.animT += dt;
    // 目标标记衰减
    if (G.moveTo) { G.moveTo.t -= dt; if (G.moveTo.t <= 0) G.moveTo = null; }
    // 相机平滑跟随
    const tcx = clamp(hero.x - VIEW_W / 2, 0, world.w * TILE - VIEW_W);
    const tcy = clamp(hero.y - VIEW_H / 2, 0, world.h * TILE - VIEW_H);
    G.cam.x += (tcx - G.cam.x) * Math.min(1, dt * 6);
    G.cam.y += (tcy - G.cam.y) * Math.min(1, dt * 6);

    drawWorld(ctx, G);
    drawHUD(ctx, { ...G, heroName: G.heroName });

    // 定时存档
    saveTimer += dt;
    if (saveTimer > 8) { saveTimer = 0; saveGame(G); }
  }
  if (FROZEN) return; // 调试冻结：首帧后停循环，便于无头截图
  requestAnimationFrame(frame);
}
window.addEventListener('beforeunload', () => { if (state === 'game') saveGame(G); });
requestAnimationFrame(frame);
