// 三界体系 —— 种族 / 角色 / 十二门派 / 门派法术 / 属性点（大话西游3 式；纯数据 + 纯函数，Node 可直测）
// 门派按种族划分（官方设定）：人族主控制（封印 / 昏睡 / 混乱 / 中毒），仙族主四系攻击法术（雷 / 水 / 火 / 风），
// 魔族主辅助与削弱（震慑 / 加攻 / 加防 / 加速）。法术结算在 battle.js，本文件只放数据与查询函数。

import { HERO_SKILLS } from './skill.js';

// 拜师等级（原作十级；本作升级较慢，下调到 3 级，做完新手任务即可达成）
export const JOIN_LV = 3;

/* ================= 种族 ================= */
// base = 1 级基础属性；growth = 每级成长；resist = 对控制类法术（封 / 睡 / 混 / 毒）的抗性
export const RACES = {
  ren: {
    id: 'ren', name: '人族', short: '人',
    blurb: '万物之灵，攻守均衡；抗人法 +15%',
    tagline: '万物之灵，攻守均衡',
    base: { maxHp: 150, maxMp: 60, atk: 19, def: 10, spd: 11 },
    growth: { maxHp: 20, maxMp: 10, atk: 3, def: 2, spd: 1 },
    resist: 0.15,
  },
  xian: {
    id: 'xian', name: '仙族', short: '仙',
    blurb: '法力深厚，仙法威力随等级与灵性成长',
    tagline: '法力深厚，擅四系仙法',
    base: { maxHp: 135, maxMp: 78, atk: 17, def: 9, spd: 12 },
    growth: { maxHp: 16, maxMp: 15, atk: 2, def: 2, spd: 1 },
    resist: 0.05,
  },
  mo: {
    id: 'mo', name: '魔族', short: '魔',
    blurb: '体魄强横，气血与攻击成长最高',
    tagline: '体魄强横，气血雄厚',
    base: { maxHp: 170, maxMp: 50, atk: 22, def: 10, spd: 10 },
    growth: { maxHp: 26, maxMp: 7, atk: 4, def: 2, spd: 1 },
    resist: 0.05,
  },
};
export const RACE_ORDER = ['ren', 'xian', 'mo'];

/* ================= 角色（每族两位；look 为 paintHero 换装覆盖） ================= */
export const ROLES = {
  jianxia: {
    id: 'jianxia', race: 'ren', name: '剑侠客', sex: 'm', weapon: '长剑',
    blurb: '白衣束发，一剑走天下',
    look: {},
  },
  xiaoyao: {
    id: 'xiaoyao', race: 'ren', name: '逍遥生', sex: 'm', weapon: '折扇',
    blurb: '青衫广袖，诗酒风流',
    look: {
      role: 'xiaoyao', sword: false,
      // 月白竹青的文人色系：月白长袍 + 竹青领缘/袖缘，与剑侠客（白衣剑客）、飞燕女（青翠女裠）区分
      robeHi: '#f8f8ec', robe: '#e6ecd8', robeDark: '#c2ccae', robeDeep: '#94a084',
      beltBlue: '#3e6a5e', beltBlueHi: '#5e8e7e', beltBlueDark: '#284840',
      bandRed: '#3e6a5e', bandRedHi: '#5e8e7e', bandRedDark: '#284840',
      hair: '#2a2420', hairHi: '#46403a',
      boot: '#3a3428', bootHi: '#565040',
      tassel: '#c9a227',
    },
  },
  feiyan: {
    id: 'feiyan', race: 'ren', name: '飞燕女', sex: 'f', weapon: '双刺',
    blurb: '身轻如燕，快意恩仇',
    look: {
      role: 'lady', shawl: '#e6f2ea', shoe: '#3a5a8a',
      robeHi: '#84c8aa', robe: '#5aa88a', robeDark: '#3e8268', robeDeep: '#2c5e4a',
      beltBlue: '#c9a227', beltBlueHi: '#e8c96a', beltBlueDark: '#8a6a1e',
      bandRed: '#c9a227', bandRedHi: '#e8c96a', bandRedDark: '#8a6a1e', tassel: '#e8c96a',
      hair: '#1e1a24', hairHi: '#3e3a4e', skin: '#f6d0b0',
    },
  },
  chunyang: {
    id: 'chunyang', race: 'xian', name: '纯阳子', sex: 'm', weapon: '拂尘',
    blurb: '吕祖门下，清风道骨',
    look: {
      role: 'taoist', crown: '#3a2a5a',
      robeHi: '#fbfaff', robe: '#e8e4f4', robeDark: '#c2bad8', robeDeep: '#9088b4',
      beltBlue: '#6a4a9c', beltBlueHi: '#9070c4', beltBlueDark: '#44306a',
      bandRed: '#6a4a9c', bandRedHi: '#9070c4', bandRedDark: '#44306a',
      hair: '#24202e', hairHi: '#46405a', tassel: '#8ad0e0',
    },
  },
  xuantian: {
    id: 'xuantian', race: 'xian', name: '玄天姬', sex: 'f', weapon: '法杖',
    blurb: '月宫仙子，御风雷水火',
    look: {
      role: 'lady', shawl: '#e8e0f8', shoe: '#5a6a9a',
      robeHi: '#f4f8ff', robe: '#d8e4f6', robeDark: '#aebfd8', robeDeep: '#8296b4',
      beltBlue: '#6a4a9c', beltBlueHi: '#9070c4', beltBlueDark: '#44306a',
      bandRed: '#8ad0e0', bandRedHi: '#b8ecf4', bandRedDark: '#4a8aa0', tassel: '#8ad0e0',
      hair: '#1c1a2e', hairHi: '#3c3a58', skin: '#f8dcbc',
    },
  },
  mengzhuang: {
    id: 'mengzhuang', race: 'mo', name: '猛壮士', sex: 'm', weapon: '长枪',
    blurb: '魔族悍将，力拔山河',
    look: {
      horns: '#e6dcc4',
      skin: '#c9a27e', skinHi: '#e2bf9a', skinDark: '#ab8662',
      hair: '#171216', hairHi: '#2e2430',
      robeHi: '#a6644a', robe: '#8a4a34', robeDark: '#6a3624',
      beltBlue: '#3a2a3e', beltBlueHi: '#5e4470', beltBlueDark: '#241828',
      bandRed: '#8a2a20', bandRedHi: '#b04434', bandRedDark: '#5e1812', tassel: '#c9a227',
      boot: '#2a2026', bootHi: '#463a4a',
    },
  },
  humei: {
    id: 'humei', race: 'mo', name: '狐美人', sex: 'f', weapon: '双环',
    blurb: '青丘狐女，魅惑众生',
    look: {
      role: 'lady', ears: '#e29a5a', shawl: '#f6e0c8', shoe: '#7a2a2a',
      robeHi: '#e8727e', robe: '#c84a58', robeDark: '#9e3444', robeDeep: '#7a2434',
      beltBlue: '#c9a227', beltBlueHi: '#e8c96a', beltBlueDark: '#8a6a1e',
      bandRed: '#e8c96a', bandRedHi: '#f8e2a0', bandRedDark: '#a8862a', tassel: '#e8c96a',
      hair: '#7a4322', hairHi: '#a86a3a', skin: '#f8d4b4',
    },
  },
};
export function rolesFor(race) {
  return Object.values(ROLES).filter(r => r.race === race);
}

/* ================= 法术 ================= */
// kind：single / aoe / mana = 原有物理招式（HERO_SKILLS）；
//       spell = 四系仙法（按法术威力结算）；drain = 震慑（按比例扣气血法力）；
//       buff = 加攻 / 加防 / 加速（ally 单体或 allies 全体）；
//       seal / sleep / confuse / poison = 人法控制（命中后持续 turns 回合）
// target：enemy 单体敌人 / enemies 敌方全体 / ally 单体我方 / allies 我方全体
export const SPELLS = {
  // —— 大唐官府：封印（前三个招式沿用 HERO_SKILLS：无双一击 / 安神诀 / 横扫千军）——
  fengyin:  { name: '铁马冰河', mp: 14, kind: 'seal',    target: 'enemy',    turns: 3, rate: 0.7,  unlockLv: 8,
    desc: '封印目标 3 回合：无法行动，受击一律落空' },
  // —— 方寸山：昏睡 ——
  hunshui1: { name: '催眠符',   mp: 10, kind: 'sleep',   target: 'enemy',    turns: 3, rate: 0.7,  unlockLv: 1,
    desc: '使目标昏睡 3 回合，受击即醒' },
  hunshui2: { name: '黄粱一梦', mp: 24, kind: 'sleep',   target: 'enemies',  turns: 2, rate: 0.6,  unlockLv: 5,
    desc: '敌方全体昏睡 2 回合' },
  hunshui3: { name: '南柯一梦', mp: 16, kind: 'sleep',   target: 'enemy',    turns: 4, rate: 0.85, unlockLv: 8,
    desc: '使目标昏睡 4 回合，受击即醒' },
  // —— 化生寺：混乱 ——
  hunluan1: { name: '当头棒喝', mp: 10, kind: 'confuse', target: 'enemy',    turns: 3, rate: 0.7,  unlockLv: 1,
    desc: '使目标混乱 3 回合：敌我不分，随机攻击' },
  hunluan2: { name: '狮子吼',   mp: 24, kind: 'confuse', target: 'enemies',  turns: 2, rate: 0.6,  unlockLv: 5,
    desc: '敌方全体混乱 2 回合' },
  hunluan3: { name: '醍醐灌顶', mp: 16, kind: 'confuse', target: 'enemy',    turns: 4, rate: 0.85, unlockLv: 8,
    desc: '使目标混乱 4 回合' },
  // —— 女儿村：中毒（每回合按目标气血上限百分比掉血，不可解除） ——
  shidu1:   { name: '蛇蝎美人', mp: 10, kind: 'poison',  target: 'enemy',    turns: 3, rate: 0.8,  pct: 0.08, unlockLv: 1,
    desc: '中毒 3 回合，每回合损失 8% 气血上限' },
  shidu2:   { name: '万毒攻心', mp: 24, kind: 'poison',  target: 'enemies',  turns: 3, rate: 0.7,  pct: 0.06, unlockLv: 5,
    desc: '敌方全体中毒 3 回合，每回合损失 6% 气血上限' },
  shidu3:   { name: '情花之毒', mp: 16, kind: 'poison',  target: 'enemy',    turns: 4, rate: 0.9,  pct: 0.10, unlockLv: 8,
    desc: '中毒 4 回合，每回合损失 10% 气血上限' },
  // —— 仙法：四系攻击（威力 = 法术威力 × 倍率，无视护甲加成外的减免） ——
  lei1: { name: '雷霆万钧', mp: 12, kind: 'spell', target: 'enemy',   mult: 1.5,  elem: 'lei',  unlockLv: 1, desc: '雷法单体，1.5 倍法术威力' },
  lei2: { name: '九天雷动', mp: 26, kind: 'spell', target: 'enemies', mult: 0.9,  elem: 'lei',  unlockLv: 5, desc: '雷法敌方全体，0.9 倍法术威力' },
  lei3: { name: '万雷轰顶', mp: 22, kind: 'spell', target: 'enemy',   mult: 2.2,  elem: 'lei',  unlockLv: 8, desc: '雷法单体，2.2 倍法术威力' },
  shui1: { name: '蛟龙出海', mp: 12, kind: 'spell', target: 'enemy',   mult: 1.5,  elem: 'shui', unlockLv: 1, desc: '水法单体，1.5 倍法术威力' },
  shui2: { name: '翻江倒海', mp: 26, kind: 'spell', target: 'enemies', mult: 0.9,  elem: 'shui', unlockLv: 5, desc: '水法敌方全体，0.9 倍法术威力' },
  shui3: { name: '九龙决',   mp: 22, kind: 'spell', target: 'enemy',   mult: 2.2,  elem: 'shui', unlockLv: 8, desc: '水法单体，2.2 倍法术威力' },
  huo1: { name: '地狱烈火', mp: 12, kind: 'spell', target: 'enemy',   mult: 1.5,  elem: 'huo',  unlockLv: 1, desc: '火法单体，1.5 倍法术威力' },
  huo2: { name: '三昧真火', mp: 26, kind: 'spell', target: 'enemies', mult: 0.9,  elem: 'huo',  unlockLv: 5, desc: '火法敌方全体，0.9 倍法术威力' },
  huo3: { name: '业火焚城', mp: 22, kind: 'spell', target: 'enemy',   mult: 2.2,  elem: 'huo',  unlockLv: 8, desc: '火法单体，2.2 倍法术威力' },
  feng1: { name: '袖里乾坤', mp: 12, kind: 'spell', target: 'enemy',   mult: 1.5,  elem: 'feng', unlockLv: 1, desc: '风法单体，1.5 倍法术威力' },
  feng2: { name: '狂风骤雨', mp: 26, kind: 'spell', target: 'enemies', mult: 0.9,  elem: 'feng', unlockLv: 5, desc: '风法敌方全体，0.9 倍法术威力' },
  feng3: { name: '风卷残云', mp: 22, kind: 'spell', target: 'enemy',   mult: 2.2,  elem: 'feng', unlockLv: 8, desc: '风法单体，2.2 倍法术威力' },
  // —— 幽冥地府：震慑（按目标当前气血 / 法力的百分比削减，对厚血 BOSS 尤其有效） ——
  zhen1: { name: '吸星大法', mp: 10, kind: 'drain', target: 'enemy',   pct: 0.12, unlockLv: 1, desc: '震慑单体：削减其 12% 当前气血与法力' },
  zhen2: { name: '阎王追命', mp: 24, kind: 'drain', target: 'enemies', pct: 0.08, unlockLv: 5, desc: '震慑敌方全体：各削减 8% 当前气血与法力' },
  zhen3: { name: '生死簿',   mp: 16, kind: 'drain', target: 'enemy',   pct: 0.20, unlockLv: 8, desc: '震慑单体：削减其 20% 当前气血与法力' },
  // —— 魔王寨：加攻 ——
  gong1: { name: '牛虱阵',   mp: 10, kind: 'buff', target: 'ally',   buff: 'atk', amt: 25, turns: 3, unlockLv: 1, desc: '我方单体攻击 +25%，持续 3 回合' },
  gong2: { name: '魔神附身', mp: 24, kind: 'buff', target: 'allies', buff: 'atk', amt: 15, turns: 3, unlockLv: 5, desc: '我方全体攻击 +15%，持续 3 回合' },
  gong3: { name: '牛魔附体', mp: 16, kind: 'buff', target: 'ally',   buff: 'atk', amt: 45, turns: 3, unlockLv: 8, desc: '我方单体攻击 +45%，持续 3 回合' },
  // —— 盘丝洞：加防（减伤） ——
  fang1: { name: '天罗地网', mp: 10, kind: 'buff', target: 'ally',   buff: 'def', amt: 25, turns: 3, unlockLv: 1, desc: '我方单体受到伤害 -25%，持续 3 回合' },
  fang2: { name: '盘丝阵',   mp: 24, kind: 'buff', target: 'allies', buff: 'def', amt: 15, turns: 3, unlockLv: 5, desc: '我方全体受到伤害 -15%，持续 3 回合' },
  fang3: { name: '蛛丝茧缚', mp: 16, kind: 'buff', target: 'ally',   buff: 'def', amt: 45, turns: 3, unlockLv: 8, desc: '我方单体受到伤害 -45%，持续 3 回合' },
  // —— 狮驼岭：加速 ——
  su1: { name: '疾风诀',   mp: 10, kind: 'buff', target: 'ally',   buff: 'spd', amt: 30, turns: 3, unlockLv: 1, desc: '我方单体速度 +30%，持续 3 回合' },
  su2: { name: '鹰击长空', mp: 24, kind: 'buff', target: 'allies', buff: 'spd', amt: 18, turns: 3, unlockLv: 5, desc: '我方全体速度 +18%，持续 3 回合' },
  su3: { name: '白驹过隙', mp: 16, kind: 'buff', target: 'ally',   buff: 'spd', amt: 60, turns: 3, unlockLv: 8, desc: '我方单体速度 +60%，持续 3 回合' },
};
// BOSS 美猴王的定身法（敌方专用；target 相对施法者：enemy = 施法者的对手）
export const BOSS_SPELLS = {
  dingshen: { name: '定身法', mp: 8, kind: 'seal', target: 'enemy', turns: 2, rate: 0.45, desc: '定身 2 回合：无法行动，受击一律落空' },
};
// 哪些 BOSS 会念控制法术（sprite → 法术 id）
export const BOSS_SPELL_FOR = { monkeyKing: 'dingshen' };

// 未拜师时的基础招式（人人都会）
export const BASE_SPELLS = ['wushuang'];

/* ================= 门派 ================= */
export const SECTS = {
  datang:   { id: 'datang',   race: 'ren',  name: '大唐官府', master: '程咬金',   tag: '封印',
    blurb: '沙场劲旅，先把敌人封住再各个击破；招式刚猛，可横扫千军',
    spells: ['wushuang', 'anshen', 'hengsao', 'fengyin'] },
  fangcun:  { id: 'fangcun',  race: 'ren',  name: '方寸山',   master: '菩提祖师', tag: '昏睡',
    blurb: '菩提祖师门下，好生之德，一曲催眠符令敌昏睡不醒',
    spells: ['hunshui1', 'hunshui2', 'hunshui3'] },
  huasheng: { id: 'huasheng', race: 'ren',  name: '化生寺',   master: '空度禅师', tag: '混乱',
    blurb: '禅佛多年，当头棒喝便能令敌人敌我不分、自乱阵脚',
    spells: ['hunluan1', 'hunluan2', 'hunluan3'] },
  nver:     { id: 'nver',     race: 'ren',  name: '女儿村',   master: '孙婆婆',   tag: '中毒', femaleOnly: true,
    blurb: '苗疆施毒异术，传女不传男；中毒者每回合按气血上限掉血，不可解除',
    spells: ['shidu1', 'shidu2', 'shidu3'] },
  tiangong: { id: 'tiangong', race: 'xian', name: '天宫',     master: '杨戬',     tag: '雷系',
    blurb: '掌人间雷电视象，借雷部神将之力施雷法',
    spells: ['lei1', 'lei2', 'lei3'] },
  longgong: { id: 'longgong', race: 'xian', name: '龙宫',     master: '东海龙王', tag: '水系',
    blurb: '久居水底，水系法术信手拈来',
    spells: ['shui1', 'shui2', 'shui3'] },
  putuo:    { id: 'putuo',    race: 'xian', name: '普陀山',   master: '观音大士', tag: '火系',
    blurb: '南海紫竹林，火系法术别有心得',
    spells: ['huo1', 'huo2', 'huo3'] },
  wuzhuang: { id: 'wuzhuang', race: 'xian', name: '五庄观',   master: '镇元大仙', tag: '风系',
    blurb: '地仙之祖门下，风系法术凌厉',
    spells: ['feng1', 'feng2', 'feng3'] },
  difu:     { id: 'difu',     race: 'mo',   name: '幽冥地府', master: '地藏王',   tag: '震慑',
    blurb: '削弱对手便是最好的进攻：震慑法术按比例削减气血与法力',
    spells: ['zhen1', 'zhen2', 'zhen3'] },
  mowang:   { id: 'mowang',   race: 'mo',   name: '魔王寨',   master: '牛魔王',   tag: '加攻',
    blurb: '崇尚武力，法术以增强自己与队友的力量为主',
    spells: ['gong1', 'gong2', 'gong3'] },
  pansi:    { id: 'pansi',    race: 'mo',   name: '盘丝洞',   master: '盘丝大仙', tag: '加防', femaleOnly: true,
    blurb: '蛛丝结网抵挡来袭，使我方所受伤害下降',
    spells: ['fang1', 'fang2', 'fang3'] },
  shituo:   { id: 'shituo',   race: 'mo',   name: '狮驼岭',   master: '大大王',   tag: '加速',
    blurb: '快攻为先，法术可提升自己与队友的速度',
    spells: ['su1', 'su2', 'su3'] },
};
export function sectsFor(race) {
  return Object.values(SECTS).filter(s => s.race === race);
}

// 法术定义查询（门派法术表 + 基础招式 + BOSS 法术 + 原有物理招式）
export function spellDef(id) {
  return SPELLS[id] || BOSS_SPELLS[id] || HERO_SKILLS[id] || null;
}

// 当前角色可用的法术 / 招式 id 列表（基础招式 + 本门法术，按等级解锁；未拜师只有基础招式）
export function spellsFor(hero, lv) {
  const level = lv != null ? lv : (hero ? hero.lv : 1);
  const sect = hero && hero.sect ? SECTS[hero.sect] : null;
  const ids = Array.from(new Set(sect ? BASE_SPELLS.concat(sect.spells) : BASE_SPELLS));
  return ids.filter(id => {
    const d = spellDef(id);
    return d && level >= (d.unlockLv || 1);
  });
}

export function raceOf(hero) {
  return RACES[(hero && hero.race) || 'ren'] || RACES.ren;
}
export function roleOf(hero) {
  return ROLES[(hero && hero.role) || 'jianxia'] || ROLES.jianxia;
}
export function sectOf(hero) {
  return hero && hero.sect ? (SECTS[hero.sect] || null) : null;
}
export function isFemale(hero) {
  return roleOf(hero).sex === 'f';
}

// 拜师判定：种族 / 性别 / 等级 / 已拜师
export function canJoin(hero, sectId) {
  const s = SECTS[sectId];
  if (!s) return { ok: false, msg: '没有这个门派。' };
  if (sectOf(hero)) return { ok: false, msg: `你已是${sectOf(hero).name}弟子，一日为师终身为父。` };
  if (s.race !== raceOf(hero).id) return { ok: false, msg: `${s.name}只收${RACES[s.race].name}弟子。` };
  if (s.femaleOnly && !isFemale(hero)) return { ok: false, msg: `${s.name}传女不传男。` };
  if (hero.lv < JOIN_LV) return { ok: false, msg: `修到 ${JOIN_LV} 级方可拜师（当前 Lv.${hero.lv}）。` };
  return { ok: true, msg: '' };
}

// 拜师：写入 hero.sect（一经拜入不可更改）
export function joinSect(hero, sectId) {
  const c = canJoin(hero, sectId);
  if (!c.ok) return c;
  hero.sect = sectId;
  const s = SECTS[sectId];
  return { ok: true, msg: `拜入${s.name}门下，师承${s.master}！习得本门「${s.tag}」法术。`, sect: s };
}

/* ================= 属性点（根骨 / 灵性 / 力量 / 敏捷） ================= */
export const POINTS_PER_LEVEL = 4;   // 每升一级获得 4 点潜能
export const POINTS_INITIAL = 5;     // 新角色 5 点初始潜能
export const ATTRS = {
  gut:    { key: 'gut',    name: '根骨', what: '气血上限' },
  spirit: { key: 'spirit', name: '灵性', what: '法力上限 · 法术威力' },
  str:    { key: 'str',    name: '力量', what: '攻击' },
  agi:    { key: 'agi',    name: '敏捷', what: '速度' },
};
export const ATTR_ORDER = ['gut', 'spirit', 'str', 'agi'];
// 每点加成（各族侧重：仙族灵性 / 魔族力量与根骨更划算）
export const ATTR_GAIN = {
  ren:  { gut: { maxHp: 5 }, spirit: { maxMp: 4 },  str: { atk: 2 }, agi: { spd: 1 } },
  xian: { gut: { maxHp: 4 }, spirit: { maxMp: 6 },  str: { atk: 1 }, agi: { spd: 1 } },
  mo:   { gut: { maxHp: 6 }, spirit: { maxMp: 3 },  str: { atk: 3 }, agi: { spd: 1 } },
};
export function attrGain(race, key) {
  return (ATTR_GAIN[race] || ATTR_GAIN.ren)[key] || null;
}
export function makeAttrs() {
  return { gut: 0, spirit: 0, str: 0, agi: 0 };
}

// 分配 1 点潜能（属性即时生效；maxHp/maxMp 同步补满增量）
export function allocAttr(hero, key) {
  if (!ATTRS[key]) return { ok: false, msg: '没有这项属性。' };
  if (!hero.attrs) hero.attrs = makeAttrs();
  if (!(hero.points > 0)) return { ok: false, msg: '没有可分配的潜能。' };
  const g = attrGain(raceOf(hero).id, key);
  if (!g) return { ok: false, msg: '没有这项属性。' };
  hero.points -= 1;
  hero.attrs[key] += 1;
  for (const [k, v] of Object.entries(g)) {
    if (k === 'maxHp' || k === 'maxMp') {
      hero[k] += v;
      hero[k === 'maxHp' ? 'hp' : 'mp'] = Math.min(hero[k], (hero[k === 'maxHp' ? 'hp' : 'mp'] || 0) + v);
    } else if (hero[k] !== undefined) hero[k] += v;
  }
  return { ok: true, msg: `${ATTRS[key].name} +1（${ATTRS[key].what}提升）`, gain: g };
}

// 法术威力：仙法伤害的基数（随等级与灵性成长；仙族的灵性每点 +2，其余种族 +1）
export function spellPower(hero) {
  const spirit = hero && hero.attrs ? hero.attrs.spirit || 0 : 0;
  const per = raceOf(hero).id === 'xian' ? 2 : 1;
  return 12 + ((hero && hero.lv) || 1) * 3 + spirit * per;
}

// 旧档补字段：v0.26 之前的存档默认人族·剑侠客·大唐官府；潜能按已升等级折算
export function migrateHero(hero) {
  if (!hero) return hero;
  if (!hero.race) hero.race = 'ren';
  if (!hero.role) hero.role = ROLES.jianxia.race === hero.race ? 'jianxia' : rolesFor(hero.race)[0].id;
  if (hero.sect === undefined) hero.sect = 'datang';
  if (!hero.attrs) hero.attrs = makeAttrs();
  if (hero.points === undefined || hero.points === null) hero.points = Math.max(0, ((hero.lv || 1) - 1) * POINTS_PER_LEVEL);
  return hero;
}

// 主角外观：角色造型 + 装备穿戴覆盖色（装备色优先，覆盖角色服饰；tint 来自 gearTintFor）
export function heroLook(hero, tint = null) {
  const look = Object.assign({}, roleOf(hero).look);
  return tint ? Object.assign(look, tint) : look;
}
