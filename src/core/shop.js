// 商店系统 —— 杂货铺 / 回春堂 / 铁匠铺（纯逻辑，Node 可直测）
// 大话式消费循环：战斗产出银两 → 药品补给 / 武器升级。

import { ITEMS } from './battle.js';
import { equipGear, makeGear, GEAR_KINDS } from './gear.js';

// 武器表（买了自动装备，攻击力永久加成；只可佩戴更好的）
export const WEAPONS = {
  '铁剑':  { price: 80,  atk: 6,  desc: '百炼铁剑，攻击 +6' },
  '青锋剑': { price: 260, atk: 14, desc: '寒光凛冽，攻击 +14' },
  '七星宝剑': { price: 700, atk: 26, desc: '剑气如虹，攻击 +26' },
};

// 商店注册表
export const SHOPS = {
  // v0.35.0 武器铺：新手行头一站式 —— 铁剑 / 粗布头巾 / 粗布长衫 / 草鞋即「新手四件套」，
  // 四件合计恰为新档初始的 START_GOLD（200 文）；与铁匠铺 / 杂货铺同价，只是不必跑三家
  weapon: {
    name: '武器铺 · 霍大枪',
    goods: [
      { kind: 'weapon', id: '铁剑', price: 80 },
      { kind: 'helmet', id: '粗布头巾', price: 40 },
      { kind: 'armor', id: '粗布长衫', price: 50 },
      { kind: 'boots', id: '草鞋', price: 30 },
      { kind: 'trinket', id: '平安符', price: 60 },
    ],
  },
  grocery: {
    name: '杂货铺 · 货郎张',
    goods: [
      { kind: 'item', id: '金创药', price: 15 },
      { kind: 'item', id: '回魔丹', price: 12 },
      { kind: 'item', id: '山贼情报', price: 30, flavor: '听闻东郊山贼最爱现身御道北段' },
      { kind: 'trinket', id: '平安符', price: 60 },
      { kind: 'trinket', id: '长命锁', price: 220 },
      { kind: 'trinket', id: '云纹玉佩', price: 420 },
    ],
  },
  medicine: {
    name: '回春堂 · 掌柜',
    goods: [
      { kind: 'item', id: '金创药', price: 13 },
      { kind: 'item', id: '回魔丹', price: 11 },
    ],
  },
  jiangzhou: {
    name: '江州 · 仁和堂沈药师',
    goods: [
      { kind: 'item', id: '金创药', price: 14 },
      { kind: 'item', id: '回魔丹', price: 10 },
      { kind: 'item', id: '蟠桃', price: 280 },
    ],
  },
  // v0.38.0 东海龙宫：鲛人开的丹坊，药用海底寒珠养着，比江州再便宜一档（店名要在商店面板标题的 136px 里放下）
  longgong: {
    name: '龙宫 · 鲛绡坊绡娘',
    goods: [
      { kind: 'item', id: '金创药', price: 12 },
      { kind: 'item', id: '回魔丹', price: 9 },
      { kind: 'item', id: '蟠桃', price: 250 },
    ],
  },
  mountain: {
    name: '花果山 · 老猴贩',
    goods: [
      { kind: 'weapon', id: '寒铁重剑', price: 1200 },
      { kind: 'helmet', id: '紫金冠', price: 900 },
      { kind: 'armor', id: '猴王战甲', price: 1100 },
      { kind: 'boots', id: '追云靴', price: 850 },
      { kind: 'trinket', id: '紫金葫芦', price: 1000 },
      { kind: 'item', id: '蟠桃', price: 300 },
    ],
  },
  smith: {
    name: '铁匠铺 · 张铁匠',
    goods: [
      { kind: 'weapon', id: '铁剑', price: 80 },
      { kind: 'weapon', id: '青锋剑', price: 260 },
      { kind: 'weapon', id: '七星宝剑', price: 700 },
      { kind: 'helmet', id: '粗布头巾', price: 40 },
      { kind: 'helmet', id: '精铁头盔', price: 180 },
      { kind: 'helmet', id: '鎏金凤翅盔', price: 520 },
      { kind: 'armor', id: '粗布长衫', price: 50 },
      { kind: 'armor', id: '硬皮甲', price: 200 },
      { kind: 'armor', id: '锁子宝甲', price: 640 },
      { kind: 'boots', id: '草鞋', price: 30 },
      { kind: 'boots', id: '鹿皮靴', price: 120 },
      { kind: 'boots', id: '风行靴', price: 380 },
    ],
  },
};

// 购买物品
export function buyItem(hero, shopId, goodsId) {
  const shop = SHOPS[shopId];
  if (!shop) return { ok: false, msg: '没有这家店铺' };
  const g = shop.goods.find(x => x.id === goodsId);
  if (!g) return { ok: false, msg: '店里没有这件货' };
  if (hero.gold < g.price) return { ok: false, msg: `银两不足（还差 ${g.price - hero.gold} 文）` };
  if (g.kind === 'item') {
    hero.gold -= g.price;
    hero.items[goodsId] = (hero.items[goodsId] || 0) + 1;
    return { ok: true, msg: `买下${goodsId} ×1，花费 ${g.price} 文` };
  }
  if (GEAR_KINDS[g.kind]) {
    const res = equipGear(hero, g.kind, goodsId);
    if (!res.ok) return res;
    return { ok: true, msg: `${res.msg}（花费 ${g.price} 文）` };
  }
  return { ok: false, msg: '未知货物' };
}

// 商品显示文案
export function goodsLabel(g) {
  if (g.kind === 'item') {
    const def = ITEMS[g.id];
    return { name: g.id, detail: def ? def.desc : (g.flavor || ''), price: g.price };
  }
  if (GEAR_KINDS[g.kind]) {
    const d = GEAR_KINDS[g.kind].table[g.id];
    return { name: g.id, detail: d ? d.desc : '', price: g.price };
  }
  const w = WEAPONS[g.id];
  return { name: g.id, detail: w ? w.desc : '', price: g.price };
}
