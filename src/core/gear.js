// 装备防具体系 —— 头盔 / 铠甲 / 靴子 / 佩饰（武器见 shop.js，此处统一为 gear 体系）
// 规则：每槽一件；只可换上"更好"的（主属性严格更优）；购买即装备并永久加成（与武器一致）。
// 外观：GEAR_TINT 提供像素换装覆盖色（buildSprites 应用到剑侠客骨架，穿戴直接改变人物外观）。

// —— 头盔（主属性 def；覆盖发色/额带 → 真的"戴上"了）——
export const HELMETS = {
  '粗布头巾':  { price: 40,  def: 2,  desc: '粗布缠头，防御 +2',
    tint: { hair: '#8a7a5c', hairHi: '#a89878', bandRed: '#6e6048', bandRedDark: '#524838' } },
  '精铁头盔':  { price: 180, def: 6,  desc: '铁盔护顶，防御 +6',
    tint: { hair: '#7e8792', hairHi: '#a6b0ba', bandRed: '#5e6872', bandRedDark: '#424a54' } },
  '鎏金凤翅盔': { price: 520, def: 12, desc: '凤翅鎏金，防御 +12',
    tint: { hair: '#c9a227', hairHi: '#f0d878', bandRed: '#8a6a18', bandRedDark: '#6a4e10' } },
  '紫金冠': { price: 900, def: 20, desc: '美猴王同款紫金冠，防御 +20',
    tint: { hair: '#a878c8', hairHi: '#d0a8e8', bandRed: '#7e5aa0', bandRedDark: '#5e4078' } },
};

// —— 铠甲（主属性 def，附带 hp；覆盖袍色 → 白衣变甲胄色调）——
export const ARMORS = {
  '粗布长衫': { price: 50,  def: 3,  hp: 10, desc: '布衫护体，防御 +3 气血 +10',
    tint: { robe: '#d8cbb0', robeDark: '#b8a888', robeHi: '#e8ddc4' } },
  '硬皮甲':   { price: 200, def: 7,  hp: 20, desc: '皮甲轻便，防御 +7 气血 +20',
    tint: { robe: '#9a7448', robeDark: '#7a5834', robeHi: '#b89058' } },
  '锁子宝甲': { price: 640, def: 14, hp: 40, desc: '寒光锁甲，防御 +14 气血 +40',
    tint: { robe: '#7e8a98', robeDark: '#5e6a78', robeHi: '#a4b0bc' } },
  '猴王战甲': { price: 1100, def: 24, hp: 40, desc: '美猴王金甲仿制，防御 +24 气血 +40',
    tint: { robe: '#d8b040', robeDark: '#a88428', robeHi: '#f0d060' } },
};

// —— 靴子（主属性 spd；覆盖靴色）——
export const BOOTS = {
  '草鞋':   { price: 30,  spd: 1, desc: '草编便鞋，敏捷 +1',
    tint: { boot: '#8a744c', bootHi: '#a89062' } },
  '鹿皮靴': { price: 120, spd: 3, def: 1, desc: '鹿皮短靴，敏捷 +3 防御 +1',
    tint: { boot: '#6e4e2e', bootHi: '#8e6a40' } },
  '风行靴': { price: 380, spd: 5, def: 2, desc: '踏风而行，敏捷 +5 防御 +2',
    tint: { boot: '#2e4a6e', bootHi: '#4e6e94' } },
  '追云靴': { price: 850, spd: 8, def: 2, desc: '追云逐月，敏捷 +8 防御 +2',
    tint: { boot: '#4a9ab8', bootHi: '#78c8e0' } },
};

// —— 佩饰（布庄出售；hp/mp/spd 增益；腰间垂穗变色）——
export const TRINKETS = {
  '平安符': { price: 60,  hp: 15,          desc: '平安护身，气血 +15',
    tint: { tassel: '#c04a38', bandRed: '#a8342c' } },
  '长命锁': { price: 220, hp: 30, mp: 10,  desc: '长命百岁，气血 +30 法力 +10',
    tint: { tassel: '#c9a227', tasselDark: '#8a6a18' } },
  '云纹玉佩': { price: 420, mp: 20, spd: 2, desc: '温润养气，法力 +20 敏捷 +2',
    tint: { tassel: '#5aa88a', tasselDark: '#3a7860' } },
  '紫金葫芦': { price: 1000, hp: 50, mp: 20, desc: '装尽天地灵气，气血 +50 法力 +20',
    tint: { tassel: '#e8b830' } },
};

// —— 武器（主属性 atk；迁移自 shop.js 统一入 gear 体系）——
export const WEAPONS = {
  '铁剑':  { price: 80,  atk: 6,  desc: '百炼铁剑，攻击 +6' },
  '青锋剑': { price: 260, atk: 14, desc: '寒光凛冽，攻击 +14' },
  '七星宝剑': { price: 700, atk: 26, desc: '剑气如虹，攻击 +26' },
  '寒铁重剑': { price: 1200, atk: 38, desc: '花果山寒铁所铸，攻击 +38',
    tint: { blade: '#b8c8d8', bladeDark: '#8a9ab0', sheath: '#3e4a58', sheathDark: '#2a3442', hiltGold: '#9ab0c4' } },
};

// 槽位注册表（kind → { table, slot }）
export const GEAR_KINDS = {
  weapon: { table: WEAPONS, slot: 'weapon', label: '武器' },
  helmet: { table: HELMETS, slot: 'helmet', label: '头盔' },
  armor:  { table: ARMORS,  slot: 'armor',  label: '铠甲' },
  boots:  { table: BOOTS,   slot: 'boots',  label: '靴子' },
  trinket: { table: TRINKETS, slot: 'trinket', label: '佩饰' },
};

// 主属性键（"更好"判定依据）
const PRIMARY = { weapon: 'atk', helmet: 'def', armor: 'def', boots: 'spd', trinket: 'hp' };

// 空装备栏
export function makeGear() {
  return { weapon: null, helmet: null, armor: null, boots: null, trinket: null,
           weaponLv: 0, helmetLv: 0, armorLv: 0, bootsLv: 0, trinketLv: 0 };
}

// —— 锻造强化 —— 每级主属性 +50%（向上取整），上限 +3；费用 50×(lv+1)²
export const FORGE_CAP = 3;
export function forgePerLevel(kind, id) {
  const reg = GEAR_KINDS[kind];
  const def = reg && reg.table[id];
  if (!def) return 0;
  return Math.max(1, Math.ceil((def[PRIMARY[kind]] || 0) * 0.5));
}
export function forgeCost(slot, lv) {
  return 50 * (lv + 1) * (lv + 1);
}

// 锻造：hero 为长期状态（gear/gearLv 与属性都在其上）
// 拾取装备（免费）：主属性（含现有锻造加成）优于 current 才穿，否则折半换银
export function equipLoot(hero, kind, id) {
  const reg = GEAR_KINDS[kind];
  if (!reg) return { ok: false, convert: 0 };
  const def = reg.table[id];
  if (!def) return { ok: false, convert: 0 };
  if (!hero.gear) hero.gear = makeGear();
  const cur = hero.gear[reg.slot];
  const pv = def[PRIMARY[kind]] || 0;
  const convert = Math.max(1, Math.floor(def.price / 2));
  if (cur) {
    const curDef = reg.table[cur];
    const cv = (curDef[PRIMARY[kind]] || 0) + forgePerLevel(kind, cur) * (hero.gear[reg.slot + 'Lv'] || 0);
    if (cv >= pv) return { ok: false, convert, msg: `${id} 折银 +${convert} 文` };
    // 卸旧（含锻造加成），锻造清零
    const oldLv = hero.gear[reg.slot + 'Lv'] || 0;
    if (oldLv > 0) applyBonus(hero, kind, -forgePerLevel(kind, cur) * oldLv);
    hero.gear[reg.slot + 'Lv'] = 0;
    for (const k of ['atk', 'def', 'spd']) {
      if (curDef[k]) hero[k] -= curDef[k];
    }
    for (const k of ['hp', 'mp']) {
      if (curDef[k]) { hero['max' + (k === 'hp' ? 'Hp' : 'Mp')] -= curDef[k]; hero[k === 'hp' ? 'hp' : 'mp'] = Math.min(hero[k === 'hp' ? 'hp' : 'mp'], hero['max' + (k === 'hp' ? 'Hp' : 'Mp')]); }
    }
  }
  hero.gear[reg.slot] = id;
  for (const k of ['atk', 'def', 'spd']) {
    if (def[k]) hero[k] += def[k];
  }
  for (const k of ['hp', 'mp']) {
    if (def[k]) { hero['max' + (k === 'hp' ? 'Hp' : 'Mp')] += def[k]; hero[k === 'hp' ? 'hp' : 'mp'] += def[k]; }
  }
  return { ok: true, convert: 0, msg: `拾取并穿上${id}！` };
}

export function forgeItem(hero, slot) {
  if (!hero.gear || !hero.gear[slot]) return { ok: false, msg: '这个部位还没有穿戴装备' };
  const kind = Object.keys(GEAR_KINDS).find(k => GEAR_KINDS[k].slot === slot);
  const id = hero.gear[slot];
  const lv = hero.gear[slot + 'Lv'] || 0;
  if (lv >= FORGE_CAP) return { ok: false, msg: `${id} 已锻造至 +${FORGE_CAP}，无法再强化` };
  const cost = forgeCost(slot, lv);
  if (hero.gold < cost) return { ok: false, msg: `锻造需 ${cost} 文，银两不足` };
  hero.gold -= cost;
  const add = forgePerLevel(kind, id);
  hero.gear[slot + 'Lv'] = lv + 1;
  applyBonus(hero, kind, add); // 主属性增量（trinket 主属性 hp → maxHp）
  return { ok: true, msg: `锻造成功！${id} 强化至 +${lv + 1}（${PRIMARY[kind].toUpperCase()} +${add}），花费 ${cost} 文` };
}

// 主属性增量结算（复用穿戴的属性通道）
function applyBonus(hero, kind, amount) {
  const key = PRIMARY[kind];
  if (key === 'hp') { hero.maxHp += amount; hero.hp += amount; }
  else if (key === 'mp') { hero.maxMp += amount; hero.mp += amount; }
  else if (hero[key] !== undefined) hero[key] += amount;
}

// 穿戴判定与结算（hero 传长期状态；kind 为 GEAR_KINDS 键）
export function equipGear(hero, kind, id) {
  const reg = GEAR_KINDS[kind];
  if (!reg) return { ok: false, msg: '未知的装备部位' };
  const def = reg.table[id];
  if (!def) return { ok: false, msg: '没有这件装备' };
  if (!hero.gear) hero.gear = makeGear();
  const cur = hero.gear[reg.slot];
  if (hero.gold < def.price) return { ok: false, msg: `银两不足（还差 ${def.price - hero.gold} 文）` };
  if (cur) {
    const curDef = reg.table[cur];
    const pv = def[PRIMARY[kind]] || 0, cv = curDef[PRIMARY[kind]] || 0;
    if (cv >= pv) return { ok: false, msg: `你已穿着更好的${reg.label}（${cur}）` };
    // 换装：先卸旧属性（含锻造加成），锻造等级清零
    const oldLv = hero.gear[reg.slot + 'Lv'] || 0;
    if (oldLv > 0) applyBonus(hero, kind, -forgePerLevel(kind, cur) * oldLv);
    hero.gear[reg.slot + 'Lv'] = 0;
    for (const k of ['atk', 'def', 'spd']) {
      if (curDef[k]) hero[k] -= curDef[k];
    }
    for (const k of ['hp', 'mp']) {
      if (curDef[k]) { hero['max' + (k === 'hp' ? 'Hp' : 'Mp')] -= curDef[k]; hero[k === 'hp' ? 'hp' : 'mp'] = Math.min(hero[k === 'hp' ? 'hp' : 'mp'], hero['max' + (k === 'hp' ? 'Hp' : 'Mp')]); }
    }
  }
  hero.gold -= def.price;
  hero.gear[reg.slot] = id;
  for (const k of ['atk', 'def', 'spd']) {
    if (def[k]) hero[k] += def[k];
  }
  for (const k of ['hp', 'mp']) {
    if (def[k]) { hero['max' + (k === 'hp' ? 'Hp' : 'Mp')] += def[k]; hero[k === 'hp' ? 'hp' : 'mp'] += def[k]; }
  }
  if (reg.slot === 'weapon') hero.weapon = id; // 旧字段兼容
  return { ok: true, msg: `穿上${id}！${def.desc}` };
}

// 全部穿戴的外观覆盖色合集（传给 buildSprites 重绘主角）
export function gearTintFor(hero) {
  if (!hero || !hero.gear) return null;
  const out = {};
  for (const kind of Object.keys(GEAR_KINDS)) {
    const id = hero.gear[GEAR_KINDS[kind].slot];
    if (id && GEAR_KINDS[kind].table[id]) Object.assign(out, GEAR_KINDS[kind].table[id].tint);
  }
  return Object.keys(out).length ? out : null;
}
