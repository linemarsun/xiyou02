// 师门差事 —— 已拜师弟子的日常差遣（纯逻辑，Node 可直测）
// 大话式师门任务：斩妖（去猎区杀怪）/ 寻物（备齐物品带回）/ 拜山（拜会后复命）。
// 每日限领、连续完成有嘉奖；差事目标按等级开放，随机轮换且不与上一件同类。

import { sectOf } from './sect.js';
import { MONSTERS } from './battle.js';
import { MONSTER_HUNTS } from './quest.js';
import { basePrice } from './economy.js';

export const SECT_DAILY_LIMIT = 10;     // 每日可领件数
export const SECT_BONUS_EVERY = 5;       // 每连续完成 5 件，师尊额外嘉奖
export const SECT_BONUS_ITEM = { '回魔丹': 2 };
// 发差事的 NPC（师门传送仙）
export const SECT_GIVER = { name: '师门传送仙', map: 'changan', tx: 92.5, ty: 35.5, where: '长安·东市' };

const MAP_NAMES = { changan: '长安城', east: '长安东郊', aolai: '傲来国', huaguo: '花果山', jiangzhou: '江州城', longgong: '东海龙宫' };

export const SECT_TASK_KIND = {
  kill:  { name: '斩妖', hint: '去猎区斩杀' },
  fetch: { name: '寻物', hint: '备齐物品带回' },
  visit: { name: '拜山', hint: '拜会后回复命' },
};
const KIND_WEIGHTS = [['kill', 0.45], ['fetch', 0.25], ['visit', 0.30]];   // 累计权重

// 斩妖池：按等级开放（猎区沿用 quest.js MONSTER_HUNTS）；base = 基础数量
export const SECT_KILL_POOL = [
  { id: 'wildDog', lvMin: 1, base: 3 }, { id: 'treant', lvMin: 1, base: 3 }, { id: 'bandit', lvMin: 4, base: 2 },
  { id: 'seaWorm', lvMin: 5, base: 3 }, { id: 'toad', lvMin: 8, base: 2 }, { id: 'monkey', lvMin: 10, base: 3 },
  { id: 'spider', lvMin: 12, base: 3 }, { id: 'stoneMonkey', lvMin: 14, base: 2 }, { id: 'shanxiao', lvMin: 16, base: 2 },
];
// 寻物池：杂货铺有售的物品
export const SECT_FETCH_POOL = [{ id: '金创药', base: 2 }, { id: '回魔丹', base: 2 }, { id: '山贼情报', base: 1 }];
export const FETCH_SHOP = { npcName: '货郎·张', map: 'changan', tx: 74.5, ty: 14.2, label: '长安·东市杂货铺' };
// 拜山池：各地 NPC（name 与世界 NPC 名精确对应）
export const SECT_VISIT_POOL = [
  { name: '钟馗·道陵', map: 'changan', tx: 64.5, ty: 22.5, where: '长安·皇城东侧' },
  { name: '回春堂·华重生', map: 'changan', tx: 90.5, ty: 14.2, where: '长安·东市回春堂' },
  { name: '张铁匠·老邱', map: 'changan', tx: 74.5, ty: 22.6, where: '长安·东市铁匠铺' },
  { name: '擂台主·司马亮', map: 'changan', tx: 96.5, ty: 23.6, where: '长安·东市擂台' },
  { name: '长安钱庄·孟长安', map: 'changan', tx: 24.5, ty: 14.2, where: '长安·西市钱庄' },
  { name: '长安当铺·九算子', map: 'changan', tx: 32.5, ty: 14.2, where: '长安·西市当铺' },
  { name: '长安客栈·波罗星', map: 'changan', tx: 7.5, ty: 14.2, where: '长安·西市客栈' },
  { name: '慈恩寺·方丈', map: 'changan', tx: 84.5, ty: 64.5, where: '长安·慈恩寺' },
  { name: '曲江茶肆掌柜', map: 'changan', tx: 63.5, ty: 56.5, where: '长安·曲江茶肆' },
  { name: '镖师·赛天威', map: 'changan', tx: 8.5, ty: 62.5, where: '长安·长信镖局' },
  { name: '鱼贩·阿螺', map: 'aolai', tx: 20.5, ty: 27.5, where: '傲来·鱼摊' },
  { name: '渔翁·老欧', map: 'aolai', tx: 25.5, ty: 18.5, where: '傲来·渔家' },
  { name: '老猴贩·猢狲伯', map: 'huaguo', tx: 14.5, ty: 24.5, where: '花果山·猴贩摊' },
  { name: '猴群斥候·小溜', map: 'huaguo', tx: 30.5, ty: 22.5, where: '花果山·猴群' },
  { name: '江州捕头·雷震', map: 'jiangzhou', tx: 30.5, ty: 9.5, where: '江州·府衙' },
  { name: '东海龙王', map: 'longgong', tx: 36.5, ty: 21.5, where: '东海龙宫·水晶宫' },
];

/* ---------- 差事簿（挂 hero.tasks，存档友好） ---------- */
export function rollDay(now = new Date()) {
  const p = n => (n < 10 ? '0' : '') + n;
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
export function tasksOf(hero) {
  if (!hero.tasks || typeof hero.tasks !== 'object' || Array.isArray(hero.tasks)) {
    hero.tasks = { day: null, today: 0, chain: 0, total: 0, last: null, cur: null };
  }
  const t = hero.tasks;
  if (typeof t.today !== 'number') t.today = 0;
  if (typeof t.chain !== 'number') t.chain = 0;
  if (typeof t.total !== 'number') t.total = 0;
  return t;
}
// 跨天：每日件数清零
export function syncDay(hero, dayKey = rollDay()) {
  const t = tasksOf(hero);
  if (t.day !== dayKey) { t.day = dayKey; t.today = 0; }
  return t;
}

/* ---------- 生成 ---------- */
// 赏格：随等级与连续件数上涨；寻物报销成本并留出利头
export function sectTaskReward(hero, task, chain = 0) {
  const lv = hero.lv || 1;
  if (task.kind === 'fetch') {
    const cost = basePrice(task.target) * task.need;
    return { gold: cost + 15 + lv * 3, xp: 24 + lv * 6 + chain * 5 };
  }
  const gold = (task.kind === 'kill' ? 30 : 36) + lv * 5 + chain * 6 + (task.kind === 'kill' ? (task.need - 2) * 6 : 0);
  const xp = 24 + lv * 6 + chain * 5 + (task.kind === 'kill' ? task.need * 4 : 6);
  return { gold, xp };
}
// 随机一件差事（不改动差事簿；rng ∈ [0,1)）
export function rollSectTask(hero, rng = Math.random) {
  const t = tasksOf(hero);
  const lv = hero.lv || 1;
  // 类别：按权重；与上一件同类则顺延到下一类（保持轮换感）
  const r = rng();
  let ki = 0, acc = 0;
  for (let i = 0; i < KIND_WEIGHTS.length; i++) { acc += KIND_WEIGHTS[i][1]; if (r < acc) { ki = i; break; } }
  if (KIND_WEIGHTS[ki][0] === t.last) ki = (ki + 1) % KIND_WEIGHTS.length;
  const kind = KIND_WEIGHTS[ki][0];
  const pick = arr => arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))];
  let task;
  if (kind === 'kill') {
    const pool = SECT_KILL_POOL.filter(m => m.lvMin <= lv);
    const m = pick(pool);
    const need = m.base + (lv >= 10 ? 1 : 0) + (lv >= 20 ? 1 : 0);
    task = { kind, target: m.id, name: (MONSTERS[m.id] || {}).name || m.id, need, cur: 0 };
  } else if (kind === 'fetch') {
    const f = pick(SECT_FETCH_POOL);
    task = { kind, target: f.id, name: f.id, need: f.base + Math.floor(lv / 8), cur: 0 };
  } else {
    const v = pick(SECT_VISIT_POOL);
    task = { kind, target: v.name, name: v.name, need: 1, cur: 0 };
  }
  task.title = kind === 'visit' ? `师门·${SECT_TASK_KIND.visit.name} ${task.name}` : `师门·${SECT_TASK_KIND[kind].name} ${task.name}×${task.need}`;
  task.reward = sectTaskReward(hero, task, t.chain);
  return task;
}

/* ---------- 领取 / 进度 / 交付 ---------- */
export function canTakeSectTask(hero, dayKey = rollDay()) {
  const sj = sectOf(hero);
  if (!sj) return { ok: false, reason: '尚未拜师，先择一门派拜入' };
  const t = syncDay(hero, dayKey);
  if (t.cur) return { ok: false, reason: '手头已有一件差事，先办完再来' };
  if (t.today >= SECT_DAILY_LIMIT) return { ok: false, reason: `今日差事已办满 ${SECT_DAILY_LIMIT} 件，明日再来` };
  return { ok: true, reason: '' };
}
export function takeSectTask(hero, rng = Math.random, dayKey = rollDay()) {
  const c = canTakeSectTask(hero, dayKey);
  if (!c.ok) return { ok: false, msg: c.reason };
  const t = syncDay(hero, dayKey);
  t.cur = rollSectTask(hero, rng);
  return { ok: true, msg: `领下差事「${t.cur.title}」：${sectTaskObjective(t.cur)}`, task: t.cur };
}
export function sectTaskObjective(task) {
  if (!task) return '';
  if (task.kind === 'kill') return `去猎区斩杀${task.name} ×${task.need}`;
  if (task.kind === 'fetch') return `带回${task.target} ×${task.need}（杂货铺有售）`;
  const v = SECT_VISIT_POOL.find(x => x.name === task.target);
  return `拜会${task.target}，然后回复命`;
}
// 当前进度（寻物看行囊数量）
export function sectTaskProgress(hero, task = tasksOf(hero).cur) {
  if (!task) return 0;
  if (task.kind === 'fetch') return Math.min(task.need, (hero.items || {})[task.target] || 0);
  return Math.min(task.need, task.cur || 0);
}
export function sectTaskDone(hero, task = tasksOf(hero).cur) {
  return !!task && sectTaskProgress(hero, task) >= task.need;
}
// 击杀计数（kills: 怪物 sprite id 数组）
export function onSectKills(hero, kills) {
  const t = tasksOf(hero), task = t.cur;
  if (!task || task.kind !== 'kill') return [];
  const n = (kills || []).filter(s => s === task.target).length;
  if (!n) return [];
  task.cur = Math.min(task.need, (task.cur || 0) + n);
  const msgs = [`【师门】「${task.title}」进度 ${task.cur}/${task.need}`];
  if (task.cur >= task.need) msgs.push(`【师门】差事已完成，回${SECT_GIVER.name}处复命领赏。`);
  return msgs;
}
// 拜山：与目标 NPC 说上话即算拜会
export function onSectVisit(hero, npcName) {
  const t = tasksOf(hero), task = t.cur;
  if (!task || task.kind !== 'visit' || task.target !== npcName || task.cur >= task.need) return [];
  task.cur = task.need;
  const v = SECT_VISIT_POOL.find(x => x.name === npcName);
  return [`【师门】已拜会${npcName}（${v ? v.where : ''}），回${SECT_GIVER.name}处复命领赏。`];
}
// 交付领赏：银两 / 物品直接入账；经验由调用方走 gainXp（处理升级）
export function turnInSectTask(hero, dayKey = rollDay()) {
  const t = syncDay(hero, dayKey), task = t.cur;
  if (!task) return { ok: false, msg: '手头没有差事。' };
  if (!sectTaskDone(hero, task)) return { ok: false, msg: `差事未完成：${sectTaskObjective(task)}` };
  if (task.kind === 'fetch') hero.items[task.target] = (hero.items[task.target] || 0) - task.need;
  const r = task.reward || sectTaskReward(hero, task, t.chain);
  hero.gold += r.gold;
  const lines = [`银两 +${r.gold}`];
  // 连续嘉奖
  const bonus = (t.chain + 1) % SECT_BONUS_EVERY === 0;
  if (bonus) {
    for (const [k, v] of Object.entries(SECT_BONUS_ITEM)) { hero.items[k] = (hero.items[k] || 0) + v; lines.push(`${k} ×${v}`); }
  }
  t.chain += 1; t.today += 1; t.total += 1;
  t.last = task.kind;
  t.cur = null;
  return {
    ok: true, xp: r.xp, gold: r.gold, bonus, title: task.title,
    msg: `【师门】「${task.title}」完成！${lines.join('，')}，经验 +${r.xp}` +
      (bonus ? `；师尊嘉奖（连续 ${t.chain} 件）` : '') + `（今日 ${t.today}/${SECT_DAILY_LIMIT}）`,
  };
}
// 放弃差事：连续计数清零
export function giveUpSectTask(hero) {
  const t = tasksOf(hero);
  if (!t.cur) return { ok: false, msg: '手头没有差事。' };
  const title = t.cur.title;
  t.cur = null; t.chain = 0;
  return { ok: true, msg: `【师门】放弃了「${title}」，连续计数归零。` };
}

/* ---------- 指引目的地（供追踪栏 / 自动寻路） ---------- */
export function sectTaskDest(task) {
  if (!task) return null;
  if (task.kind === 'kill') {
    const h = MONSTER_HUNTS[task.target];
    if (!h) return null;
    return { map: h.map, tx: h.tx, ty: h.ty, kind: 'hunt', label: `${MAP_NAMES[h.map] || h.map}·${task.name}出没处` };
  }
  if (task.kind === 'fetch') return { ...FETCH_SHOP, kind: 'giver' };
  const v = SECT_VISIT_POOL.find(x => x.name === task.target);
  if (!v) return null;
  return { map: v.map, tx: v.tx, ty: v.ty, kind: 'giver', npcName: v.name, label: v.where };
}
// 当前该去哪：未完成 → 目的地；已完成 → 回传功仙复命
export function sectTaskWaypoint(hero, task = tasksOf(hero).cur) {
  if (!task) return null;
  if (sectTaskDone(hero, task)) return { ...SECT_GIVER, kind: 'giver', npcName: SECT_GIVER.name, label: SECT_GIVER.where + '·' + SECT_GIVER.name };
  return sectTaskDest(task);
}
