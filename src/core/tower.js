// 大雁塔 · 七层镇妖（v0.31.0）—— 慈恩寺方丈镇守塔门的长安塔试炼（纯逻辑，Node 可直测）
//
// 规则：逐层登塔，通关第 i 层才解锁第 i+1 层；每层通关后仍可反复「再战」（只拿常规战利品）。
// 头一次通关每层有「首通礼」（银两 + 寺中谢礼），七层全通即「雁塔题名」。
// 难度基准（同级猴精 + 神龙、5 金创药、自动出招，40 个随机种子实测 85% 胜率线）：
//   一层 Lv1 / 二层 Lv2 / 三层 Lv3 / 四层 Lv4 / 五层 Lv4 / 六层 Lv6 / 七层 Lv8 —— 见 tests 的塔层难度段。
// 存档：进度挂在 hero.tower = { best: 已通关层数(0~7), clears: 累计通关次数 }，旧档缺字段由 towerOf 补全。

import { MONSTERS } from './battle.js';

export const TOWER_FLOORS = [
  {
    key: 't1', name: '一层 · 野犬当关',
    enemies: [{ id: 'wildDog', lv: 1 }, { id: 'wildDog', lv: 1 }],
    crown: { gold: 60, items: { '金创药': 2 } },
  },
  {
    key: 't2', name: '二层 · 山贼盘踞',
    enemies: [{ id: 'bandit', lv: 6 }, { id: 'bandit', lv: 6 }],
    crown: { gold: 120, items: { '金创药': 3 } },
  },
  {
    key: 't3', name: '三层 · 山魈拦路',
    enemies: [{ id: 'shanxiao', lv: 5 }, { id: 'shanxiao', lv: 5 }, { id: 'spider', lv: 5 }],
    crown: { gold: 180, items: { '回魔丹': 2 } },
  },
  {
    key: 't4', name: '四层 · 蛛妖结网',
    enemies: [{ id: 'monkey', lv: 6 }, { id: 'monkey', lv: 6 }, { id: 'spider', lv: 6 }],
    crown: { gold: 260, items: { '金创药': 3 } },
  },
  {
    key: 't5', name: '五层 · 群妖乱舞',
    enemies: [{ id: 'shanxiao', lv: 6 }, { id: 'shanxiao', lv: 6 }, { id: 'monkey', lv: 6 }],
    crown: { gold: 360, items: { '回魔丹': 3 } },
  },
  {
    key: 't6', name: '六层 · 石猴精锐',
    enemies: [{ id: 'stoneMonkey', lv: 6 }, { id: 'stoneMonkey', lv: 6 }, { id: 'monkey', lv: 6 }],
    crown: { gold: 480, items: { '蟠桃': 1 } },
  },
  {
    key: 't7', name: '七层 · 心猿照影',
    enemies: [{ id: 'monkeyKing', lv: 6, boss: true }, { id: 'stoneMonkey', lv: 5 }],
    crown: { gold: 800, items: { '蟠桃': 1, '金创药': 3 } },
  },
];

export const TOWER_TOTAL = TOWER_FLOORS.length;

/* ---------- 进度簿（挂 hero.tower，存档友好） ---------- */
export function towerOf(hero) {
  if (!hero.tower || typeof hero.tower !== 'object' || Array.isArray(hero.tower)) {
    hero.tower = { best: 0, clears: 0 };
  }
  const t = hero.tower;
  if (!Number.isFinite(t.best) || t.best < 0) t.best = 0;
  if (t.best > TOWER_TOTAL) t.best = TOWER_TOTAL;
  if (!Number.isFinite(t.clears) || t.clears < 0) t.clears = 0;
  return t;
}

// 层状态：cleared 已通关（可再战）/ open 当前可挑战 / locked 尚未解锁
export function towerStatus(hero, idx) {
  if (idx < 0 || idx >= TOWER_TOTAL) return 'locked';
  const best = towerOf(hero).best;
  if (idx < best) return 'cleared';
  if (idx === best) return 'open';
  return 'locked';
}

export function towerCanChallenge(hero, idx) {
  return towerStatus(hero, idx) !== 'locked';
}

// 层阵容 → 进入战斗用的敌人定义（含 boss 标记；main 的 enterBattle 会再套 monsterAt 展开）
export function towerEnemyDefs(idx) {
  const f = TOWER_FLOORS[idx];
  return f ? f.enemies.map(e => ({ ...e })) : [];
}

// 「野狗 Lv1 ×2 · 蜘蛛精 Lv5」式阵容文案
export function towerEnemyLabel(idx) {
  const f = TOWER_FLOORS[idx];
  if (!f) return '';
  const tally = new Map();
  for (const e of f.enemies) {
    const nm = MONSTERS[e.id] ? MONSTERS[e.id].name : e.id;
    const key = `${nm} Lv${e.lv}`;
    tally.set(key, (tally.get(key) || 0) + 1);
  }
  return Array.from(tally, ([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(' · ');
}

// 首通礼文案：「银 60 · 金创药×2」
export function towerCrownLabel(idx) {
  const f = TOWER_FLOORS[idx];
  if (!f || !f.crown) return '';
  const parts = [];
  if (f.crown.gold) parts.push('银 ' + f.crown.gold);
  for (const [k, v] of Object.entries(f.crown.items || {})) parts.push(`${k}×${v}`);
  return parts.join(' · ');
}

// 通关一层（胜后由 main 调）：推进进度 / 首通发礼
// 返回 { ok, first, crown, justAllClear }：
// - first=true 表示这层正是当时最前线的关卡（第一次打通），照 crown 发银两与物品
// - 已通关的层再战：first=false，crown=null，只累计 clears
export function towerWin(hero, idx) {
  const f = TOWER_FLOORS[idx];
  if (!f) return { ok: false, first: false, crown: null, justAllClear: false };
  const t = towerOf(hero);
  t.clears += 1;
  let first = false;
  if (idx === t.best) { t.best = Math.min(TOWER_TOTAL, t.best + 1); first = true; }
  let crown = null;
  if (first && f.crown) {
    crown = { gold: f.crown.gold || 0, items: { ...(f.crown.items || {}) } };
    if (crown.gold) hero.gold = (hero.gold || 0) + crown.gold;
    if (Object.keys(crown.items).length) {
      hero.items = hero.items || {};
      for (const [k, v] of Object.entries(crown.items)) hero.items[k] = (hero.items[k] || 0) + v;
    }
  }
  const justAllClear = first && t.best >= TOWER_TOTAL;
  return { ok: true, first, crown, justAllClear };
}