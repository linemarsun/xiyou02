// 钱庄 / 当铺 / 客栈 —— 长安西市三件套（纯逻辑，Node 可直测）
// 大话式经济循环：战败折损随身银两 → 钱庄存银避险；当铺出售 / 寄存行囊；客栈住店回满状态并睡到卯时。

import { ITEMS } from './battle.js';
import { SHOPS } from './shop.js';

export const BANK_STEPS = [100, 1000];          // 钱庄快捷存取档位（另有「全部」）
export const PAWN_SELL_RATE = 0.6;              // 当铺收货价：原价六成
export const PAWN_SLOTS = 12;                   // 当铺寄存上限（按物品种类计）
export const BAG_SLOTS = 12;                    // 行囊上限（按物品种类计；仅在取回时校验）
export const DEFEAT_LOSS = 0.10;                // 战败折损随身银两 10%（钱庄存款不受影响）
export const DAWN_PHASE = 0.11;                 // daycycle 卯时锚点（住店一觉睡到此时）

// 住店费：随等级上涨（等级越高气血越多，回满越值钱）
export function innCost(hero) { return 10 + hero.lv * 4; }

export function bankOf(hero) { return hero.bank || 0; }
export function storageOf(hero) {
  if (!hero.storage || typeof hero.storage !== 'object') hero.storage = {};
  return hero.storage;
}
function countOf(bag, item) { return (bag && bag[item]) > 0 ? bag[item] : 0; }
function kinds(bag) { return Object.keys(bag || {}).filter(k => bag[k] > 0).length; }
function normCount(count) { const n = Math.floor(Number(count)); return Number.isFinite(n) && n > 0 ? n : 1; }

/* ---------- 钱庄 ---------- */
export function deposit(hero, amount) {
  if (hero.gold <= 0) return { ok: false, msg: '随身没有银两可存' };
  const n = amount === 'all' ? hero.gold : Math.min(normCount(amount), hero.gold);
  hero.gold -= n;
  hero.bank = bankOf(hero) + n;
  return { ok: true, msg: `存入 ${n} 文，钱庄共存 ${hero.bank} 文`, amount: n };
}
export function withdraw(hero, amount) {
  const bank = bankOf(hero);
  if (bank <= 0) return { ok: false, msg: '钱庄里没有你的存款' };
  const n = amount === 'all' ? bank : Math.min(normCount(amount), bank);
  hero.bank = bank - n;
  hero.gold += n;
  return { ok: true, msg: `取出 ${n} 文，钱庄余 ${hero.bank} 文`, amount: n };
}

/* ---------- 当铺 ---------- */
// 物品原价：ITEMS 表 → 杂货铺售价 → 兜底 10 文
export function basePrice(item) {
  if (ITEMS[item] && ITEMS[item].price) return ITEMS[item].price;
  const g = SHOPS.grocery.goods.find(x => x.id === item);
  return g ? g.price : 10;
}
export function sellPrice(item) { return Math.max(1, Math.round(basePrice(item) * PAWN_SELL_RATE)); }
export function bagEntries(hero) {
  return Object.keys(hero.items || {}).filter(k => hero.items[k] > 0).map(name => ({ name, count: hero.items[name], price: sellPrice(name) }));
}
export function storageEntries(hero) {
  const s = storageOf(hero);
  return Object.keys(s).filter(k => s[k] > 0).map(name => ({ name, count: s[name], price: sellPrice(name) }));
}
// 出售：卖出 count 个（默认 1），按六成价换钱
export function sellItem(hero, item, count = 1) {
  const have = countOf(hero.items, item);
  if (!have) return { ok: false, msg: '行囊里没有这件物品' };
  const n = Math.min(normCount(count), have);
  const gain = sellPrice(item) * n;
  hero.items[item] = have - n;
  hero.gold += gain;
  return { ok: true, msg: `卖出${item} ×${n}，得 ${gain} 文`, gain, count: n };
}
// 寄存：行囊 → 当铺库房
export function storeItem(hero, item, count = 1) {
  const have = countOf(hero.items, item);
  if (!have) return { ok: false, msg: '行囊里没有这件物品' };
  const store = storageOf(hero);
  if (!countOf(store, item) && kinds(store) >= PAWN_SLOTS) return { ok: false, msg: `当铺寄存已满（${PAWN_SLOTS} 格）` };
  const n = Math.min(normCount(count), have);
  hero.items[item] = have - n;
  store[item] = countOf(store, item) + n;
  return { ok: true, msg: `寄存${item} ×${n}（现存 ${kinds(store)}/${PAWN_SLOTS} 格）`, count: n };
}
// 取回：当铺库房 → 行囊
export function takeItem(hero, item, count = 1) {
  const store = storageOf(hero);
  const have = countOf(store, item);
  if (!have) return { ok: false, msg: '当铺里没有寄存这件物品' };
  if (!countOf(hero.items, item) && kinds(hero.items) >= BAG_SLOTS) return { ok: false, msg: `行囊已满（${BAG_SLOTS} 格），先出售或寄存些物品` };
  const n = Math.min(normCount(count), have);
  store[item] = have - n;
  hero.items[item] = countOf(hero.items, item) + n;
  return { ok: true, msg: `取回${item} ×${n}`, count: n };
}

/* ---------- 客栈 ---------- */
// 住店：主角与全部守护气血 / 法力回满；返回需睡过的昼夜相位长度（已是清晨则不睡）
export function stayInn(hero, roster = [], phaseNow = 0) {
  const cost = innCost(hero);
  if (hero.gold < cost) return { ok: false, msg: `住店需 ${cost} 文，银两不足` };
  hero.gold -= cost;
  hero.hp = hero.maxHp; hero.mp = hero.maxMp;
  for (const g of roster) { if (!g) continue; g.hp = g.maxHp; g.mp = g.maxMp; }
  const p = ((phaseNow % 1) + 1) % 1;
  const d = DAWN_PHASE - p;                                   // > 0：今日卯时未到
  const sleep = d > 0.02 ? d : d < -0.02 ? d + 1 : 0;         // 刚过卯时 → 睡到次日清晨；恰在清晨 → 不睡
  return { ok: true, msg: `付了 ${cost} 文要了间上房。一觉醒来神清气爽，气血法力已回满。`, cost, sleepPhase: sleep };
}

/* ---------- 战败折损 ---------- */
export function defeatLoss(hero) {
  const loss = Math.floor((hero.gold || 0) * DEFEAT_LOSS);
  hero.gold = Math.max(0, (hero.gold || 0) - loss);
  return loss;
}
