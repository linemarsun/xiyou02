// 回合制战斗状态机 —— 大话西游式回合制（敏序行动 / 攻击·技能·道具·防御·逃跑 / 经验金币奖励 / 升级）
// 纯逻辑，Node 可直测。渲染表现（飘字/闪白）由 battle.floats 与 unit.flash 驱动。

import { seeded } from './pixel.js';
import { PET_SKILLS, petSkillFor, skillMult } from './skill.js';
import { makeGear } from './gear.js';
import { RACES, rolesFor, raceOf, spellDef, spellPower, BOSS_SPELLS, BOSS_SPELL_FOR, POINTS_INITIAL, POINTS_PER_LEVEL, makeAttrs } from './sect.js';

// —— 数值配置 ——
export const HERO_BASE = { lv: 1, xp: 0, maxHp: 150, maxMp: 60, atk: 19, def: 10, spd: 11 };
export const START_GOLD = 200; // 新档初始银两（够置办一套新手装或几瓶药）
export const PET_BASE = { lv: 1, xp: 0, maxHp: 70, maxMp: 20, atk: 12, def: 4, spd: 12 };
export const SKILL = { id: 'swordQuad', name: '剑荡四方', mp: 12, mult: 1.6, unlockLv: 1, kind: 'single', desc: '剑气纵横，1.6 倍伤害' };
export const FLEE_RATE = 0.7;
export const CRIT_RATE = 0.08, CRIT_MULT = 1.5;
// 捕捉：基础概率 + 残血加成；山贼（人形）不可捕捉
export const CAPTURE_FLOOR = 0.22, CAPTURE_BLEED = 0.55;
const CAPTURABLE = { treant: true, wildDog: true, bandit: false, seaWorm: true, toad: true, shanxiao: true, spider: true, turtle: true, monkey: true, stoneMonkey: false, monkeyKing: false };
export function captureRate(target) {
  const sprite = target.sprite || target.id; // 战斗单位 / monsterAt 产物均可用
  if (!CAPTURABLE[sprite]) return 0;
  const hp = target.hp === undefined ? target.maxHp : target.hp;
  return CAPTURE_FLOOR + (1 - hp / target.maxHp) * CAPTURE_BLEED;
}

// 怪物模板（lv 缩放：每级 hp+18% atk+15%）
export const MONSTERS = {
  treant:  { name: '树妖', baseHp: 55, atk: 13, def: 5, spd: 7,  xp: 20, gold: 8 },
  wildDog: { name: '野狗', baseHp: 40, atk: 15, def: 3, spd: 11, xp: 16, gold: 5 },
  bandit:  { name: '山贼', baseHp: 85, atk: 18, def: 7, spd: 9,  xp: 40, gold: 22 },
  seaWorm: { name: '海毛虫', baseHp: 48, atk: 16, def: 4, spd: 10, xp: 22, gold: 10 },
  toad:    { name: '蛤蟆精', baseHp: 75, atk: 19, def: 7, spd: 8,  xp: 36, gold: 18 },
  shanxiao: { name: '山魈', baseHp: 95, atk: 21, def: 8, spd: 10, xp: 55, gold: 30 },
  spider:  { name: '蜘蛛精', baseHp: 62, atk: 17, def: 6, spd: 12, xp: 42, gold: 20 },
  turtle:  { name: '海龟', baseHp: 120, atk: 14, def: 13, spd: 5, xp: 48, gold: 26 },
  monkey:  { name: '猕猴', baseHp: 70, atk: 22, def: 7, spd: 14, xp: 60, gold: 34 },
  stoneMonkey: { name: '石猴兵', baseHp: 130, atk: 26, def: 11, spd: 11, xp: 95, gold: 55 },
  monkeyKing: { name: '美猴王', baseHp: 340, atk: 32, def: 13, spd: 14, xp: 260, gold: 180 },
  // 神龙（id 沿用 jiaolong 兼容旧档）：神兽守护（不出现在野外 / 不可捕捉，特殊赠予）；数值仅作图鉴与成长参照
  jiaolong: { name: '神龙', baseHp: 150, atk: 24, def: 12, spd: 14, xp: 130, gold: 78 },
};

// 物品表
export const ITEMS = {
  '金创药': { desc: '疗伤圣药，恢复 120 点气血', heal: 120, price: 15 },
  '回魔丹': { desc: '凝神静气，恢复 30 点法力', mana: 30, price: 12 },
  '蟠桃': { desc: '王母仙桃，气血法力全恢复并永久提升气血上限 +5', fullHeal: true, boost: { maxHp: 5 }, price: 300 },
};

export function xpNeeded(lv) { return lv * 80; }

export function monsterAt(id, lv) {
  const t = MONSTERS[id];
  const k = Math.pow(1.18, lv - 1), ka = Math.pow(1.15, lv - 1);
  return {
    id, name: t.name, lv,
    maxHp: Math.round(t.baseHp * k), atk: Math.round(t.atk * ka), def: t.def, spd: t.spd,
    xp: Math.round(t.xp * ka), gold: Math.round(t.gold * ka),
  };
}

// —— 我方状态工厂（hero/pet 长期状态，战斗内外共用）——
// opts.race / opts.role：种族与角色（v0.26.0 三界归宗）；缺省为人族·剑侠客（旧调用方式与旧档兼容）
export function makeHeroState(name, opts = {}) {
  const race = RACES[opts.race] || RACES.ren;
  const role = opts.role || rolesFor(race.id)[0].id;
  return {
    name: name || '剑侠客', lv: HERO_BASE.lv, xp: HERO_BASE.xp, ...race.base,
    hp: race.base.maxHp, mp: race.base.maxMp, gold: START_GOLD,
    items: { '金创药': 3, '回魔丹': 1 }, weapon: null, roster: null, gear: makeGear(),
    race: race.id, role, sect: null,           // 未拜师；旧档由 migrateHero 补成大唐官府
    attrs: makeAttrs(), points: POINTS_INITIAL, // 潜能：新角色 5 点
  };
}

// 守护成长曲线（每级：气血+15 法力+5 攻+2 防+1 敏+1）——全部守护通用
export const GUARDIAN_GROWTH = { maxHp: 15, maxMp: 5, atk: 2, def: 1, spd: 1 };

// —— 亲密度体系（v0.23.0）——
export const INTIMACY_TIERS = [
  { min: 80, name: '心有灵犀' },
  { min: 50, name: '亲密无间' },
  { min: 20, name: '日渐熟悉' },
  { min: 0,  name: '初识磨合' },
];
export function intimacyTier(v) { return INTIMACY_TIERS.find(t => v >= t.min) || INTIMACY_TIERS[3]; }
// 天生技触发率：30% 起步，随亲密度线性至 70%
export function skillTriggerRate(intimacy) { return Math.min(0.7, 0.30 + (intimacy || 0) * 0.004); }
// 技能威力加成：+0.2%/点
export function intimacyMult(intimacy) { return 1 + (intimacy || 0) * 0.002; }
// 喂养（守护栏点击出战中的守护）：花费 / 亲密 / 忠诚（玩法说明引用，v0.29.0）
export const FEED = { cost: 10, intimacy: 3, loyalty: 2 };

// 任意守护工厂：monkey = 猴精（初始守护）；怪物守护 id 同 MONSTERS
export function makeGuardian(id = 'monkey', name = '猴精', lv = 1) {
  // 神兽成长线：神龙基础与成长全面高于普通守护；不可捕捉，特殊赠送
  const god = id === 'jiaolong';
  const base = god ? { maxHp: 100, maxMp: 45, atk: 16, def: 7, spd: 14 } : PET_BASE;
  const grow = god ? { maxHp: 20, maxMp: 7, atk: 3, def: 2, spd: 2 } : GUARDIAN_GROWTH;
  const g = {
    id, name,
    monsterId: id === 'monkey' ? null : id, // null → 用猴精多帧精灵渲染
    lv: 1, xp: 0,
    intimacy: 20, loyalty: 80, // 亲密度（0-100）/ 忠诚度（0-100）：大话守护养成核心

    maxHp: base.maxHp, maxMp: base.maxMp, atk: base.atk, def: base.def, spd: base.spd,
  };
  for (let i = 1; i < lv; i++) {
    g.lv += 1;
    g.maxHp += grow.maxHp; g.maxMp += grow.maxMp;
    g.atk += grow.atk; g.def += grow.def; g.spd += grow.spd;
  }
  g.hp = g.maxHp;
  g.mp = g.maxMp;
  return g;
}

// 神兽赠礼：守护栏无神龙则补送一只随人物等级的神龙；幂等，新档与旧存档迁移共用
export function grantGodGuardian(roster, heroLv = 1) {
  if (roster.some(g => g.id === 'jiaolong')) return { roster, granted: false };
  const next = roster.slice();
  const god = makeGuardian('jiaolong', '神龙', Math.max(1, heroLv));  // makeGuardian 内部已按等级成长
  god.hp = god.maxHp; god.mp = god.maxMp;
  next.push(god);
  return { roster: next, granted: true, guardian: god };
}
export function makePetState() { return makeGuardian('monkey', '猴精', 1); }

/* ================= v0.26.0 三界归宗：战斗状态 ================= */
// 控制类（数值 = 剩余回合数，0 = 无）：seal 封印 / sleep 昏睡 / confuse 混乱 / poison 中毒（poisonPct = 每回合按气血上限掉血比例）
// 增益类：buffAtk 加攻% / buffDef 减伤% / buffSpd 加速%，对应 *T 为剩余回合
// 状态仅存在于战斗中，回合结束时由 tickStatuses 结算中毒并统一递减
export const STATUS_INFO = {
  seal:    { name: '封印', color: '#9ad8ff' },
  sleep:   { name: '昏睡', color: '#c8c0ff' },
  confuse: { name: '混乱', color: '#ffb070' },
  poison:  { name: '中毒', color: '#d08ae8' },
};
export const BUFF_INFO = {
  atk: { name: '加攻', label: '攻击提升', color: '#ff9a6a' },
  def: { name: '加防', label: '减伤', color: '#8ac8ff' },
  spd: { name: '加速', label: '速度提升', color: '#9ae08a' },
};
export const STATUS_KEYS = ['seal', 'sleep', 'confuse', 'poison'];

export function makeStatus() {
  return { seal: 0, sleep: 0, confuse: 0, poison: 0, poisonPct: 0,
           buffAtk: 0, buffAtkT: 0, buffDef: 0, buffDefT: 0, buffSpd: 0, buffSpdT: 0 };
}
export function statusOf(u) {
  if (!u.st) u.st = makeStatus();
  return u.st;
}
// 增益重复施放：取较高加成，回合数刷新（buff = 'atk' | 'def' | 'spd'，对应字段 buffAtk / buffDef / buffSpd）
export function addBuff(u, buff, amt, turns) {
  const st = statusOf(u);
  const a = 'buff' + buff.charAt(0).toUpperCase() + buff.slice(1), t = a + 'T';
  st[a] = Math.max(st[a] || 0, amt);
  st[t] = Math.max(st[t] || 0, turns);
}
export function effAtk(u) { return u.atk * (1 + (u.st && u.st.buffAtk || 0) / 100); }
export function effSpd(u) { return u.spd * (1 + (u.st && u.st.buffSpd || 0) / 100); }
// 控制抗性：BOSS 天生 5 成抗性；人族 15%（RACES.resist）
export function resistOf(u) { return u.boss ? 0.5 : (u.resist || 0); }
export function hasStatus(u, key) { return !!(u.st && u.st[key] > 0); }

// 回合结束结算：中毒掉血（可致死；封印中的目标也照常毒发——"冰毒"双修）→ 全部状态回合数递减
export function tickStatuses(B) {
  for (const u of B.units) {
    if (!u.alive || !u.st) continue;
    const st = u.st;
    if (st.poison > 0) {
      const dmg = Math.max(1, Math.round(u.maxHp * (st.poisonPct || 0.05)));
      u.hp -= dmg;
      u.flash = 0.28;
      rollFloat(B, u, '毒 ' + dmg, STATUS_INFO.poison.color);
      pushLog(B, `${u.name} 毒发，气血 -${dmg}`);
      if (u.hp <= 0) { u.hp = 0; u.alive = false; pushLog(B, `${u.name} 毒发倒地！`); }
    }
    for (const k of STATUS_KEYS) if (st[k] > 0) st[k] -= 1;
    if (st.poison === 0) st.poisonPct = 0;
    for (const b of ['Atk', 'Def', 'Spd']) {
      if (st['buff' + b + 'T'] > 0) { st['buff' + b + 'T'] -= 1; if (st['buff' + b + 'T'] === 0) st['buff' + b] = 0; }
    }
  }
}

// —— 战斗站位角色：每方 10 席 = 5 人物席（后排）+ 5 宠物席（前排），参考大话/梦幻双排阵型 ——
// 敌方按物种区分：人形怪（山贼/山魈/石猴兵/美猴王）走人物排，其余兽类走宠物排；也可用 unit.role 显式覆盖
export const ENEMY_CHARACTERS = { bandit: true, shanxiao: true, stoneMonkey: true, monkeyKing: true };
export function defaultRole(side, sprite) {
  if (side === 'ally') return sprite === 'pet' ? 'pet' : 'char';
  return ENEMY_CHARACTERS[sprite] ? 'char' : 'pet';
}

// 升级：xp 累计，need = lv*80；升级全恢复并提升属性（人物按种族成长曲线，并得 4 点潜能）
export function gainXp(state, xp, isPet = false) {
  state.xp += xp;
  const ups = [];
  while (state.xp >= xpNeeded(state.lv)) {
    state.xp -= xpNeeded(state.lv);
    state.lv += 1;
    if (isPet) {
      state.maxHp += 15; state.maxMp += 5; state.atk += 2; state.def += 1; state.spd += 1;
    } else {
      const g = raceOf(state).growth;
      state.maxHp += g.maxHp; state.maxMp += g.maxMp; state.atk += g.atk; state.def += g.def; state.spd += g.spd;
      state.points = (state.points || 0) + POINTS_PER_LEVEL;
    }
    state.hp = state.maxHp;
    state.mp = state.maxMp;
    ups.push(state.lv);
  }
  return ups;
}

// 使用物品（战斗内外通用）
export function useItem(state, item, units = null) {
  const def = ITEMS[item];
  if (!def || !state.items[item]) return { ok: false, msg: '没有' + item };
  state.items[item] -= 1;
  if (def.heal) {
    const before = state.hp;
    state.hp = Math.min(state.maxHp, state.hp + def.heal);
    return { ok: true, msg: `${state.name} 服用${item}，气血 +${state.hp - before}` };
  }
  if (def.mana) {
    const before = state.mp;
    state.mp = Math.min(state.maxMp, state.mp + def.mana);
    return { ok: true, msg: `${state.name} 服用${item}，法力 +${state.mp - before}` };
  }
  if (def.fullHeal) {
    state.hp = state.maxHp; state.mp = state.maxMp;
  }
  if (def.boost) {
    if (def.boost.maxHp) { state.maxHp += def.boost.maxHp; state.hp += def.boost.maxHp; }
    if (def.boost.maxMp) { state.maxMp += def.boost.maxMp; state.mp += def.boost.maxMp; }
  }
  return { ok: true, msg: `${state.name} 服用${item}` + (def.boost ? '，气血上限永久 +5！' : '') };
}

// —— 战斗状态 ——
// hero/pet 传入长期状态（读取属性），战斗结束由 endBattle 回写
export const MAX_ACTIVE_GUARDS = 5; // 一次最多出战守护数（对应我方宠物 5 席）

export function startBattle(hero, pets, enemies, seed = 20260101) {
  const B = {
    round: 1,
    phase: 'command', // command | targeting | win | lose | fled
    units: [],
    fx: [],
    pending: null, // 主角命令 {type, target}
    rng: seeded(seed),
    log: [],
    floats: [],
    rewards: { xp: 0, gold: 0 },
    hint: '',
  };
  const mkUnit = (u, side, name, lv, st, sprite, role) => {
    const unit = { side, name, lv, sprite, role: role || defaultRole(side, sprite), ...st, alive: true, flash: 0, guarding: false };
    unit.maxHp = st.maxHp; unit.maxMp = st.maxMp || 1;
    unit.st = makeStatus();                 // 战斗状态（封 / 睡 / 混 / 毒 / 加攻加防加速）
    B.units.push(unit);
    return unit;
  };
  const heroU = mkUnit(null, 'ally', hero.name, hero.lv, { hp: hero.hp, maxHp: hero.maxHp, mp: hero.mp, maxMp: hero.maxMp, atk: hero.atk, def: hero.def, spd: hero.spd }, 'hero', 'char');
  heroU.sp = spellPower(hero);              // 法术威力（仙法伤害基数）
  heroU.resist = raceOf(hero).resist;       // 种族控制抗性
  // 守护单位单独记录（v0.29.5 多守护出战：最多 5 只，对应我方 5 个宠物席）：
  // 没带守护（或守护全部倒地）时 units 里没有守护单位，敌人不会顶替；pets 兼容单只传参
  const petList = (Array.isArray(pets) ? pets : pets ? [pets] : []).filter(Boolean)
    .filter(g => g.hp > 0).slice(0, MAX_ACTIVE_GUARDS);
  const petUnits = petList.map(g => mkUnit(null, 'ally', g.name, g.lv,
    { hp: g.hp, maxHp: g.maxHp, mp: g.mp, maxMp: g.maxMp, atk: g.atk, def: g.def, spd: g.spd, intimacy: g.intimacy || 0 },
    g.monsterId || 'pet', 'pet'));
  B.petUnits = petUnits;                  // 与 B.petGuards 一一对应（回写气血 / 升阶）
  B.petGuards = petList;                  // 实际入席的出战守护（过滤掉气血归零者，保证结算回写不错位）
  B.petUnit = petUnits[0] || null;        // 兼容旧接口：首只出战守护
  for (const e of enemies) {
    mkUnit(null, 'enemy', e.name, e.lv, { hp: e.maxHp, maxHp: e.maxHp, mp: e.boss ? 30 : 10, maxMp: e.boss ? 30 : 10, atk: e.atk, def: e.def, spd: e.spd, boss: !!e.boss }, e.id);
    B.rewards.xp += e.xp; B.rewards.gold += e.gold;
  }
  pushLog(B, `遭遇 ${enemies.map(e => e.name).join('、')}！`);
  return B;
}

function pushLog(B, text) {
  B.log.push(text);
  if (B.log.length > 6) B.log.shift();
}

function rollFloat(B, unit, text, color) {
  B.floats.push({ unit: B.units.indexOf(unit), text, color, t: 0 });
}

// 伤害结算（opts.pow 指定基数 = 按法术威力结算（仙法），缺省按攻击力×加攻；
// 封印中的目标任何攻击一律落空；昏睡中的目标受击即醒——本回合若尚未行动则照常行动）
function dealDamage(B, from, to, mult = 1, tag = '', opts = {}) {
  if (!to.alive) return 0;
  const ts = statusOf(to);
  if (ts.seal > 0) {
    rollFloat(B, to, '落空', '#bfe6ff');
    pushLog(B, `${from.name}${tag ? '施展' + tag : '攻击'} → ${to.name}，落空（封印中）`);
    return 0;
  }
  const base = opts.pow != null ? opts.pow : effAtk(from);
  let dmg = Math.max(1, Math.round((base * mult * (0.85 + B.rng() * 0.3) - to.def * 0.6) * (1 - (ts.buffDef || 0) / 100)));
  let crit = false;
  if (B.rng() < CRIT_RATE) { dmg = Math.round(dmg * CRIT_MULT); crit = true; }
  if (to.guarding) dmg = Math.max(1, Math.round(dmg * 0.5));
  to.hp -= dmg;
  to.flash = 0.28;
  rollFloat(B, to, (tag ? tag + ' ' : '') + dmg + (crit ? '！' : ''), crit ? '#ff9a3c' : '#ffdca8');
  const act = `${from.name}${tag ? '施展' + tag : '攻击'} → ${to.name}，伤害 ${dmg}${crit ? '（会心）' : ''}`;
  if (ts.sleep > 0 && !to.guarding) { ts.sleep = 0; pushLog(B, `${to.name} 被打醒了！`); }
  if (to.hp <= 0) { to.hp = 0; to.alive = false; pushLog(B, act + '，击倒！'); }
  else pushLog(B, act);
  return dmg;
}

// 某侧血最少单位（守护单体技能 / 敌方 AI 共用）
function weakestOf(B, side) {
  const arr = B.units.filter(u => u.side === side && u.alive);
  if (!arr.length) return null;
  return arr.reduce((a, b) => (a.hp <= b.hp ? a : b));
}

// 守护 AI：半数概率放天生技能（单体打血最少，AOE 全体），否则普通攻击
function petAI(B, pet) {
  const sk = petSkillFor(pet.sprite) || (pet.sprite === 'pet' ? petSkillFor('monkey') : null);
  if (sk && pet.mp >= sk.mp && B.rng() < skillTriggerRate(pet.intimacy)) return { type: 'petskill', skill: sk };
  return { type: 'attack' };
}

// 敌方 AI：BOSS 半数概率放天生技能，两成概率念控制法术（美猴王·定身法），普通怪平攻
function enemyAI(B, enemy) {
  const sk = enemy.boss ? petSkillFor(enemy.sprite) : null;
  if (sk && enemy.mp >= sk.mp && B.rng() < 0.5) return { type: 'petskill', skill: sk };
  const bd = enemy.boss ? BOSS_SPELLS[BOSS_SPELL_FOR[enemy.sprite]] : null;
  if (bd && enemy.mp >= bd.mp && B.rng() < 0.22) return { type: 'skill', skillId: BOSS_SPELL_FOR[enemy.sprite] };
  return { type: 'attack' };
}

// 敌方 AI：60% 打血最少的我方，否则随机
function enemyPickTarget(B, enemy) {
  const allies = B.units.filter(u => u.side === 'ally' && u.alive);
  if (!allies.length) return null;
  if (B.rng() < 0.6) return allies.reduce((a, b) => (a.hp <= b.hp ? a : b));
  return allies[Math.floor(B.rng() * allies.length)];
}

// 玩家为主角下命令（target 为敌方 unit 或 null；cmd.type: attack|skill|item|guard|flee）
export function command(B, cmd) {
  if (B.phase !== 'command') return;
  B.pending = cmd;
  resolveRound(B);
}

// ============================== 自动战斗 AI（v0.29.6） ==============================
// 生成主角的自动指令（纯函数，不改战斗状态；命令经 command() 下发后才结算）：
// 1. 残血自保（< 40% 且背包有金创药）→ 2. 最优输出技（倍率 × 命中人数估收益，多敌优先群体技）
// → 3. 普攻血最少的敌人（补刀收头）。控制 / 增益 / 回蓝类法术不自动施展，留给玩家手动决策。
// skills 传 spellsFor(hero) 的 id 列表；items 传主角背包对象（引用，供用药结算回写数量）。
export function autoCmd(B, skills, items) {
  const hero = B.units[0];
  const foes = B.units.filter(u => u.side === 'enemy' && u.alive);
  if (!hero || !hero.alive || !foes.length) return { type: 'guard' };
  const weakest = foes.slice().sort((a, b) => a.hp - b.hp)[0];
  if (hero.hp < hero.maxHp * 0.4 && items && (items['金创药'] || 0) > 0) {
    return { type: 'item', item: '金创药', inv: items };
  }
  const list = (skills || []).map(id => { const d = spellDef(id); return d ? { id, ...d } : null; })
    .filter(d => d && d.mult > 0 && d.mp <= hero.mp && ['single', 'aoe', 'spell', 'drain'].includes(d.kind));
  let best = null, bestScore = 1;   // 普攻基线倍率 = 1，只有更划算才出手放技能
  for (const d of list) {
    const hits = (d.target === 'enemies' || d.kind === 'aoe') ? foes.length : 1;
    const score = d.mult * hits;
    if (score > bestScore) { best = d; bestScore = score; }
  }
  if (best) {
    if (best.target === 'enemies' || best.kind === 'aoe') return { type: 'skill', skillId: best.id };
    return { type: 'skill', skillId: best.id, target: weakest };
  }
  return { type: 'attack', target: weakest };
}

// 守护 / BOSS 天生技能结算（single 单体 | drain 吸血 | aoe 全体 | guard 全队防御）
function doPetSkill(B, unit, sk, pickTarget) {
  if (unit.mp < sk.mp) return;
  unit.mp -= sk.mp;
  const mult = sk.mult * intimacyMult(unit.intimacy); // 亲密度提升天生技威力
  if (sk.kind === 'aoe') {
    unit.act = { kind: 'skill', t: 0, dur: 0.44 };
    B.fx.push({ kind: 'aoe', side: unit.side, t: 0, dur: 0.5 });
    for (const e of B.units.filter(u => u.side !== unit.side && u.alive)) {
      dealDamage(B, unit, e, mult, sk.name);
    }
    pushLog(B, `${unit.name} 施展${sk.name}，横扫全场！`);
    return;
  }
  if (sk.kind === 'guard') {
    unit.act = { kind: 'skill', t: 0, dur: 0.44 };
    B.fx.push({ kind: 'shield', side: unit.side, t: 0, dur: 0.55 });
    for (const a of B.units.filter(u => u.side === unit.side && u.alive)) a.guarding = true;
    for (const a of B.units.filter(u => u.side === unit.side && u.alive)) rollFloat(B, a, '御敌', '#8ac8ff');
    pushLog(B, `${unit.name} 施展${sk.name}，我方全体进入防御！`);
    return;
  }
  const tgt = pickTarget(unit);
  if (!tgt) return;
  unit.act = { kind: 'skill', to: B.units.indexOf(tgt), t: 0, dur: 0.44 };
  B.fx.push({ kind: 'slash', from: B.units.indexOf(unit), to: B.units.indexOf(tgt), t: 0, dur: 0.4 });
  const dealt = dealDamage(B, unit, tgt, mult, sk.name) || 0;
  if (sk.drain) {
    const healed = Math.min(unit.maxHp - unit.hp, Math.max(1, Math.round(dealt * sk.drain)));
    if (healed > 0) { unit.hp += healed; rollFloat(B, unit, '+' + healed, '#8ae08a'); }
    pushLog(B, `${unit.name} 汲取气血 +${healed}`);
  }
}

// 人物法术 / 招式结算（v0.26.0 三界归宗）。target 语义相对施法者：
// enemy / enemies = 施法者的对手（单体取 act.target，已倒下则改打首个存活敌人）；ally / allies = 施法者一方
// kind：single / aoe / mana = 物理招式（按攻击力）；spell = 四系仙法（按法术威力）；drain = 震慑；
//       buff = 加攻 / 加防 / 加速；seal / sleep / confuse / poison = 控制法术。返回是否成功施展
export function castSpell(B, unit, act) {
  const foes = () => B.units.filter(u => u.side !== unit.side && u.alive);
  const mates = () => B.units.filter(u => u.side === unit.side && u.alive);
  const def = act.skillId ? spellDef(act.skillId) : SKILL;
  if (!def) { pushLog(B, '未知法术'); return false; }
  if (unit.mp < def.mp) { pushLog(B, `${unit.name} 法力不足，改为普通攻击`); const tgt = foes()[0]; if (tgt) dealDamage(B, unit, tgt); return false; }
  unit.mp -= def.mp;
  const idx = t => B.units.indexOf(t);
  const pickFoe = () => (act.target && act.target.alive && act.target.side !== unit.side ? act.target : foes()[0]);
  const pickMate = () => (act.target && act.target.alive && act.target.side === unit.side ? act.target : (unit.alive ? unit : mates()[0]));

  if (def.kind === 'mana') {
    const healed = Math.min(unit.maxMp - unit.mp, def.heal);
    unit.mp += healed;
    unit.act = { kind: 'skill', t: 0, dur: 0.44 };
    rollFloat(B, unit, '+' + healed + ' MP', '#8ab8ff');
    pushLog(B, `${unit.name} 施展${def.name}，法力恢复 ${healed} 点`);
    return true;
  }
  if (def.kind === 'single' || def.kind === 'aoe') {
    const mult = skillMult(def, unit.lv);
    if (def.kind === 'aoe') {
      unit.act = { kind: 'skill', t: 0, dur: 0.44 };
      B.fx.push({ kind: 'aoe', side: unit.side, t: 0, dur: 0.5 });
      for (const e of foes()) dealDamage(B, unit, e, mult, def.name);
      pushLog(B, `${unit.name} 施展${def.name}，剑气纵横！`);
      return true;
    }
    const tgt = pickFoe();
    if (tgt) {
      unit.act = { kind: 'skill', to: idx(tgt), t: 0, dur: 0.44 };
      B.fx.push({ kind: 'slash', from: idx(unit), to: idx(tgt), t: 0, dur: 0.4 });
      dealDamage(B, unit, tgt, mult, def.name);
    }
    return true;
  }
  if (def.kind === 'spell') {
    // 四系仙法：按法术威力结算，不再吃攻击力
    const pow = unit.sp || effAtk(unit);
    if (def.target === 'enemies') {
      const list = foes();
      unit.act = { kind: 'skill', t: 0, dur: 0.44 };
      B.fx.push({ kind: 'elem', elem: def.elem, targets: list.map(idx), t: 0, dur: 0.6 });
      for (const e of list) dealDamage(B, unit, e, def.mult, def.name, { pow });
      pushLog(B, `${unit.name} 施展${def.name}，${ELEM_NAME[def.elem] || ''}法纵横！`);
      return true;
    }
    const tgt = pickFoe();
    if (tgt) {
      unit.act = { kind: 'skill', to: idx(tgt), t: 0, dur: 0.44 };
      B.fx.push({ kind: 'elem', elem: def.elem, from: idx(unit), to: idx(tgt), t: 0, dur: 0.55 });
      dealDamage(B, unit, tgt, def.mult, def.name, { pow });
    }
    return true;
  }
  if (def.kind === 'seal' || def.kind === 'sleep' || def.kind === 'confuse' || def.kind === 'poison') {
    const list = def.target === 'enemies' ? foes() : [pickFoe()].filter(Boolean);
    unit.act = { kind: 'skill', t: 0, dur: 0.44 };
    for (const t of list) applyControl(B, unit, def, t);
    if (!list.length) pushLog(B, `${unit.name} 施展${def.name}，却无目标`);
    return true;
  }
  if (def.kind === 'drain') {
    // 震慑：按目标当前气血 / 法力的百分比削减（无视防御；封印中无效）
    const list = def.target === 'enemies' ? foes() : [pickFoe()].filter(Boolean);
    unit.act = { kind: 'skill', t: 0, dur: 0.44 };
    for (const t of list) {
      B.fx.push({ kind: 'drain', from: idx(unit), to: idx(t), t: 0, dur: 0.6 });
      if (hasStatus(t, 'seal')) { pushLog(B, `${t.name} 封印中，震慑无效`); continue; }
      const hp = Math.min(t.hp, Math.max(1, Math.floor(t.hp * def.pct)));
      const mp = Math.floor((t.mp || 0) * def.pct);
      t.hp -= hp; t.mp = Math.max(0, (t.mp || 0) - mp); t.flash = 0.28;
      rollFloat(B, t, '-' + hp, '#e0a0ff');
      pushLog(B, `${unit.name} 施展${def.name}，${t.name} 气血 -${hp}、法力 -${mp}`);
      if (t.hp <= 0) { t.hp = 0; t.alive = false; pushLog(B, `${t.name} 被震慑得魂飞魄散！`); }
    }
    return true;
  }
  if (def.kind === 'buff') {
    const list = def.target === 'allies' ? mates() : [pickMate()].filter(Boolean);
    const info = BUFF_INFO[def.buff] || BUFF_INFO.atk;
    unit.act = { kind: 'skill', t: 0, dur: 0.44 };
    for (const t of list) {
      addBuff(t, def.buff, def.amt, def.turns);
      B.fx.push({ kind: 'buff', buff: def.buff, to: idx(t), t: 0, dur: 0.55 });
      rollFloat(B, t, info.name, info.color);
      pushLog(B, `${unit.name} 施展${def.name}，${t.name} ${info.label} ${def.amt}% ${def.turns} 回合`);
    }
    return true;
  }
  pushLog(B, '未知法术');
  return false;
}
const ELEM_NAME = { lei: '雷', shui: '水', huo: '火', feng: '风' };

// 控制法术命中：概率 = 法术命中 − 目标抗性（下限 20%）；同类状态重复施放持续回合取较大者
function applyControl(B, unit, def, tgt) {
  const info = STATUS_INFO[def.kind];
  B.fx.push({ kind: def.kind, from: B.units.indexOf(unit), to: B.units.indexOf(tgt), t: 0, dur: 0.6 });
  const rate = Math.max(0.2, Math.min(0.95, def.rate - resistOf(tgt)));
  if (B.rng() >= rate) {
    rollFloat(B, tgt, '抵抗', '#c8c0a8');
    pushLog(B, `${unit.name} 施展${def.name}，${tgt.name} 抵抗了`);
    return false;
  }
  const ts = statusOf(tgt);
  ts[def.kind] = Math.max(ts[def.kind] || 0, def.turns);
  if (def.kind === 'poison') ts.poisonPct = Math.max(ts.poisonPct || 0, def.pct || 0);
  rollFloat(B, tgt, info.name, info.color);
  pushLog(B, `${unit.name} 施展${def.name}，${tgt.name} ${info.name} ${def.turns} 回合`);
  return true;
}

// 整回合结算：敏序行动（我方指令 + 敌方 AI）
export function resolveRound(B) {
  const hero = B.units[0];   // 守护单位（无守护时为空数组，敌人不会顶替出手）
  const petList = B.petUnits || (B.petUnit ? [B.petUnit] : []);
  const aliveEnemies = () => B.units.filter(u => u.side === 'enemy' && u.alive);
  const aliveAllies = () => B.units.filter(u => u.side === 'ally' && u.alive);

  // 组装行动序列 [{unit, act}]
  const acts = [];
  if (hero.alive) acts.push({ unit: hero, act: B.pending || { type: 'attack' } });
  for (const p of petList) if (p.alive) acts.push({ unit: p, act: petAI(B, p) });
  for (const e of aliveEnemies()) acts.push({ unit: e, act: enemyAI(B, e) });
  acts.sort((a, b) => effSpd(b.unit) - effSpd(a.unit));   // 加速状态影响出手顺序

  let fled = false;
  for (const { unit, act } of acts) {
    if (!unit.alive) continue;
    // —— 战斗状态判定（v0.26.0）——
    const ts = statusOf(unit);
    if (ts.seal > 0) { pushLog(B, `${unit.name} 被封印，动弹不得`); continue; }
    if (ts.sleep > 0) { pushLog(B, `${unit.name} 昏睡中，无法行动`); continue; }
    let A = act;
    if (ts.confuse > 0) {
      // 混乱：敌我不分，随机攻击场上其他单位（没有其他目标时照旧出手）
      const pool = B.units.filter(u => u.alive && u !== unit);
      const tgt = pool.length ? pool[Math.floor(B.rng() * pool.length) % pool.length] : null;
      if (tgt) {
        pushLog(B, `${unit.name} 神志混乱，敌我不分！`);
        unit.act = { kind: 'attack', to: B.units.indexOf(tgt), t: 0, dur: 0.38 };
        dealDamage(B, unit, tgt);
        continue;
      }
    }
    if (unit.side === 'enemy') {
      if (A.type === 'petskill') { doPetSkill(B, unit, A.skill, enemyPickTarget.bind(null, B)); continue; }
      if (A.type === 'skill') { castSpell(B, unit, A); continue; }
      const tgt = enemyPickTarget(B, unit);
      if (tgt) dealDamage(B, unit, tgt);
      continue;
    }
    switch (A.type) {
      case 'petskill': {
        doPetSkill(B, unit, A.skill, (u) => (u.side === 'enemy' ? weakestOf(B, 'ally') : weakestOf(B, 'enemy')));
        break;
      }
      case 'attack': {
        const tgt = A.target && A.target.alive ? A.target : aliveEnemies()[0];
        if (tgt) { unit.act = { kind: 'attack', to: B.units.indexOf(tgt), t: 0, dur: 0.38 }; dealDamage(B, unit, tgt); }
        break;
      }
      case 'skill': {
        castSpell(B, unit, A);
        break;
      }
      case 'item': {
        // 战斗中使用物品：作用于主角
        const def = ITEMS[A.item];
        if (def) {
          const r = useItem({ ...unit, items: A.inv, hp: unit.hp, maxHp: unit.maxHp, mp: unit.mp, maxMp: unit.maxMp, name: unit.name }, A.item);
          // 回写（items 是外部引用）
          if (r.ok && def.heal) { const healed = Math.min(unit.maxHp - unit.hp, def.heal); unit.hp += healed; rollFloat(B, unit, '+' + healed, '#8ae08a'); }
          if (r.ok && def.mana) { const healed = Math.min(unit.maxMp - unit.mp, def.mana); unit.mp += healed; rollFloat(B, unit, '+' + healed + ' MP', '#8ab8ff'); }
          pushLog(B, r.msg || `${unit.name} 使用了${A.item}`);
        }
        break;
      }
      case 'guard': {
        unit.guarding = true;
        unit.mp = Math.min(unit.maxMp, unit.mp + 5);
        pushLog(B, `${unit.name} 摆出防御架势`);
        break;
      }
      case 'capture': {
        const tgt = A.target;
        if (!tgt || !tgt.alive) { pushLog(B, '目标已倒下，无从捕捉'); break; }
        const rate = captureRate(tgt);
        if (B.rng() < rate) {
          tgt.hp = Math.max(1, Math.round(tgt.maxHp * 0.5));
          tgt.alive = false;
          B.fx.push({ kind: 'rope', from: B.units.indexOf(unit), to: B.units.indexOf(tgt), t: 0, dur: 0.55 });
          B.captured = { id: tgt.sprite, lv: tgt.lv, name: tgt.name };
          rollFloat(B, tgt, '收服！', '#8ae08a');
          pushLog(B, `${tgt.name} 被收服，加入守护栏！`);
        } else {
          rollFloat(B, tgt, '挣脱了！', '#ff9a8a');
          pushLog(B, `${tgt.name} 挣脱了绳索……`);
        }
        break;
      }
      case 'flee': {
        if (B.rng() < FLEE_RATE) {
          pushLog(B, '逃跑成功！');
          B.phase = 'fled';
          fled = true;
        } else {
          pushLog(B, '逃跑失败！');
        }
        break;
      }
      default: break;
    }
    if (fled) break;
    if (!aliveEnemies().length) break;
  }

  // 清理防御标记
  for (const u of B.units) u.guarding = false;
  B.pending = null;
  if (fled) return;
  // 中毒结算 + 状态回合递减（v0.26.0）
  tickStatuses(B);

  // 胜负判定
  if (!aliveEnemies().length) { B.phase = 'win'; pushLog(B, `战斗胜利！经验 +${B.rewards.xp}，银两 +${B.rewards.gold}`); }
  else if (!aliveAllies().length) { B.phase = 'lose'; pushLog(B, '我方溃败……'); }
  else B.round += 1;
}

// 帧推进：飘字上浮计时与受击闪白衰减（渲染表现）
export function battleTick(B, dt) {
  for (const u of B.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - dt);
  for (const f of B.floats) f.t += dt;
  B.floats = B.floats.filter(f => f.t < 1.1);
  // 动作与特效推进
  for (const u of B.units) if (u.act) { u.act.t += dt; if (u.act.t >= u.act.dur) u.act = null; }
  for (const e of B.fx) e.t += dt;
  B.fx = B.fx.filter(e => e.t < e.dur);
}

// 战斗结束回写长期状态（胜利时结算经验金币）
// —— 战利品掉落表（v0.22.0）：怪物 id → [{kind, id, w 权重=概率%}]；gear 走 equipLoot 自动判优劣 ——
export const DROP_TABLE = {
  wildDog:  [{ kind: 'item', id: '金创药', w: 22 }],
  treant:   [{ kind: 'item', id: '金创药', w: 18 }, { kind: 'gear', kind2: 'armor', id: '粗布长衫', w: 6 }],
  bandit:   [{ kind: 'item', id: '金创药', w: 16 }, { kind: 'gear', kind2: 'helmet', id: '粗布头巾', w: 8 }, { kind: 'gear', kind2: 'weapon', id: '铁剑', w: 5 }],
  seaWorm:  [{ kind: 'item', id: '回魔丹', w: 20 }],
  toad:     [{ kind: 'item', id: '金创药', w: 16 }, { kind: 'gear', kind2: 'boots', id: '草鞋', w: 5 }],
  shanxiao: [{ kind: 'item', id: '金创药', w: 14 }, { kind: 'gear', kind2: 'armor', id: '硬皮甲', w: 6 }, { kind: 'gear', kind2: 'boots', id: '鹿皮靴', w: 4 }],
  spider:   [{ kind: 'item', id: '回魔丹', w: 16 }, { kind: 'gear', kind2: 'trinket', id: '平安符', w: 6 }],
  turtle:   [{ kind: 'item', id: '金创药', w: 14 }, { kind: 'gear', kind2: 'trinket', id: '长命锁', w: 5 }],
  monkey:   [{ kind: 'item', id: '回魔丹', w: 14 }, { kind: 'gear', kind2: 'weapon', id: '铁剑', w: 6 }, { kind: 'gear', kind2: 'armor', id: '硬皮甲', w: 5 }],
  stoneMonkey: [{ kind: 'item', id: '金创药', w: 14 }, { kind: 'gear', kind2: 'helmet', id: '粗布头巾', w: 6 }],
  monkeyKing: [{ kind: 'item', id: '蟠桃', w: 100 }, { kind: 'gear', kind2: 'weapon', id: '青锋剑', w: 30 }, { kind: 'gear', kind2: 'helmet', id: '精铁头盔', w: 25 }, { kind: 'gear', kind2: 'armor', id: '硬皮甲', w: 25 }],
};

// 结算一次掉落（rng 返回 [0,1)，概率=权重%）
export function rollLoot(B, rng) {
  const loot = { gold: 0, items: {}, gear: [] };
  for (const u of B.units) {
    if (u.side !== 'enemy' || u.alive) continue;
    const table = DROP_TABLE[u.sprite] || [];
    for (const d of table) {
      if (rng() * 100 >= d.w) continue;
      if (d.kind === 'item') loot.items[d.id] = (loot.items[d.id] || 0) + 1;
      else loot.gear.push({ kind: d.kind2, id: d.id });
    }
    // 山贼额外钱袋
    if (u.sprite === 'bandit') loot.gold += 15 + Math.floor(rng() * 20);
  }
  return loot;
}

export function endBattle(B, hero, pets) {
  // v0.29.5 多守护出战：pets 可为数组或单只；只回写真正参战的守护（无守护时敌人血量不会被回写）
  const heroU = B.units[0];
  const list = B.petGuards || (Array.isArray(pets) ? pets : pets ? [pets] : []);
  const petUnits = B.petUnits || (B.petUnit ? [B.petUnit] : []);
  hero.hp = heroU.hp; hero.mp = heroU.mp;
  for (let i = 0; i < list.length; i++) {
    const g = list[i], u = petUnits[i];
    if (g && u) { g.hp = u.hp; g.mp = u.mp; }
  }
  let ups = [];
  if (B.phase === 'win') {
    hero.gold += B.rewards.gold;
    ups = ups.concat(gainXp(hero, B.rewards.xp, false).map(lv => `${hero.name} 升到 ${lv} 级！`));
    for (let i = 0; i < list.length; i++) {
      const g = list[i], u = petUnits[i];
      if (g && u) ups = ups.concat(gainXp(g, Math.round(B.rewards.xp * 0.8), true).map(lv => `${g.name} 升到 ${lv} 级！`));
    }
    // 任务计数：被击倒敌人的精灵 id 列表（main 层交给任务簿）
    B.kills = B.units.filter(u => u.side === 'enemy' && !u.alive).map(u => u.sprite);
    // 战利品掉落（v0.22.0）：按怪物查掉落表，装备/药品/额外银两
    B.loot = rollLoot(B, B.rng);
  }
  // 守护养成（v0.23.0）：出战胜利亲密度 +1；倒地忠诚 -8（下限 0）；倒地战后喘过气来（三成气血）
  const revived = [];
  for (let i = 0; i < list.length; i++) {
    const g = list[i], u = petUnits[i];
    if (!g || !u) continue;
    if (B.phase === 'win') g.intimacy = Math.min(100, (g.intimacy || 0) + 1);
    if (!u.alive) g.loyalty = Math.max(0, (g.loyalty || 0) - 8);
    if (g.hp <= 0 && g.maxHp > 0) {
      g.hp = Math.max(1, Math.round(g.maxHp * 0.3));
      g.mp = Math.max(g.mp || 0, Math.round(g.maxMp * 0.3));
      revived.push(g.name);
    }
  }
  B.petRevived = revived.length > 0;
  B.petRevivedNames = revived;
  return ups;
}
