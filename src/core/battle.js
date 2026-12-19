// 回合制战斗状态机 —— 大话西游式回合制（敏序行动 / 攻击·技能·道具·防御·逃跑 / 经验金币奖励 / 升级）
// 纯逻辑，Node 可直测。渲染表现（飘字/闪白）由 battle.floats 与 unit.flash 驱动。

import { seeded } from './pixel.js';
import { HERO_SKILLS, PET_SKILLS, petSkillFor, skillMult } from './skill.js';
import { makeGear } from './gear.js';

// —— 数值配置 ——
export const HERO_BASE = { lv: 1, xp: 0, maxHp: 100, maxMp: 50, atk: 14, def: 6, spd: 10 };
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
export function makeHeroState(name) {
  return { name: name || '剑侠客', ...HERO_BASE, hp: HERO_BASE.maxHp, mp: HERO_BASE.maxMp, gold: 50, items: { '金创药': 3, '回魔丹': 1 }, weapon: null, roster: null, gear: makeGear() };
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

// 任意守护工厂：monkey = 猴精（初始守护）；怪物守护 id 同 MONSTERS
export function makeGuardian(id = 'monkey', name = '猴精', lv = 1) {
  const g = {
    id, name,
    monsterId: id === 'monkey' ? null : id, // null → 用猴精多帧精灵渲染
    lv: 1, xp: 0,
    intimacy: 20, loyalty: 80, // 亲密度（0-100）/ 忠诚度（0-100）：大话守护养成核心

    maxHp: PET_BASE.maxHp, maxMp: PET_BASE.maxMp, atk: PET_BASE.atk, def: PET_BASE.def, spd: PET_BASE.spd,
  };
  for (let i = 1; i < lv; i++) {
    g.lv += 1;
    g.maxHp += GUARDIAN_GROWTH.maxHp; g.maxMp += GUARDIAN_GROWTH.maxMp;
    g.atk += GUARDIAN_GROWTH.atk; g.def += GUARDIAN_GROWTH.def; g.spd += GUARDIAN_GROWTH.spd;
  }
  g.hp = g.maxHp;
  g.mp = g.maxMp;
  return g;
}
export function makePetState() { return makeGuardian('monkey', '猴精', 1); }

// —— 战斗站位角色：每方 10 席 = 5 人物席（后排）+ 5 宠物席（前排），参考大话/梦幻双排阵型 ——
// 敌方按物种区分：人形怪（山贼/山魈/石猴兵/美猴王）走人物排，其余兽类走宠物排；也可用 unit.role 显式覆盖
export const ENEMY_CHARACTERS = { bandit: true, shanxiao: true, stoneMonkey: true, monkeyKing: true };
export function defaultRole(side, sprite) {
  if (side === 'ally') return sprite === 'pet' ? 'pet' : 'char';
  return ENEMY_CHARACTERS[sprite] ? 'char' : 'pet';
}

// 升级：xp 累计，need = lv*80；升级全恢复并提升属性
export function gainXp(state, xp, isPet = false) {
  state.xp += xp;
  const ups = [];
  while (state.xp >= xpNeeded(state.lv)) {
    state.xp -= xpNeeded(state.lv);
    state.lv += 1;
    state.maxHp += isPet ? 15 : 20;
    state.maxMp += isPet ? 5 : 10;
    state.atk += isPet ? 2 : 3;
    state.def += isPet ? 1 : 2;
    state.spd += 1;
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
export function startBattle(hero, pet, enemies, seed = 20260101) {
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
    B.units.push(unit);
    return unit;
  };
  mkUnit(null, 'ally', hero.name, hero.lv, { hp: hero.hp, maxHp: hero.maxHp, mp: hero.mp, maxMp: hero.maxMp, atk: hero.atk, def: hero.def, spd: hero.spd }, 'hero', 'char');
  if (pet && pet.hp > 0) mkUnit(null, 'ally', pet.name, pet.lv, { hp: pet.hp, maxHp: pet.maxHp, mp: pet.mp, maxMp: pet.maxMp, atk: pet.atk, def: pet.def, spd: pet.spd }, pet.monsterId || 'pet', 'pet');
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

// 伤害结算
function dealDamage(B, from, to, mult = 1, tag = '') {
  if (!to.alive) return;
  let dmg = Math.max(1, Math.round((from.atk * mult * (0.85 + B.rng() * 0.3) - to.def * 0.6)));
  let crit = false;
  if (B.rng() < CRIT_RATE) { dmg = Math.round(dmg * CRIT_MULT); crit = true; }
  if (to.guarding) dmg = Math.max(1, Math.round(dmg * 0.5));
  to.hp -= dmg;
  to.flash = 0.28;
  rollFloat(B, to, (tag ? tag + ' ' : '') + dmg + (crit ? '！' : ''), crit ? '#ff9a3c' : '#ffdca8');
  const act = `${from.name}${tag ? '施展' + tag : '攻击'} → ${to.name}，伤害 ${dmg}${crit ? '（会心）' : ''}`;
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

// 敌方 AI：BOSS 半数概率放天生技能，普通怪平攻
function enemyAI(B, enemy) {
  const sk = enemy.boss ? petSkillFor(enemy.sprite) : null;
  if (sk && enemy.mp >= sk.mp && B.rng() < 0.5) return { type: 'petskill', skill: sk };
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

// 整回合结算：敏序行动（我方指令 + 敌方 AI）
export function resolveRound(B) {
  const hero = B.units[0], pet = B.units[1] || null;
  const aliveEnemies = () => B.units.filter(u => u.side === 'enemy' && u.alive);
  const aliveAllies = () => B.units.filter(u => u.side === 'ally' && u.alive);

  // 组装行动序列 [{unit, act}]
  const acts = [];
  if (hero.alive) acts.push({ unit: hero, act: B.pending || { type: 'attack' } });
  if (pet && pet.alive) acts.push({ unit: pet, act: petAI(B, pet) });
  for (const e of aliveEnemies()) acts.push({ unit: e, act: enemyAI(B, e) });
  acts.sort((a, b) => b.unit.spd - a.unit.spd);

  let fled = false;
  for (const { unit, act } of acts) {
    if (!unit.alive) continue;
    if (unit.side === 'enemy') {
      if (act.type === 'petskill') { doPetSkill(B, unit, act.skill, enemyPickTarget.bind(null, B)); continue; }
      const tgt = enemyPickTarget(B, unit);
      if (tgt) dealDamage(B, unit, tgt);
      continue;
    }
    switch (act.type) {
      case 'petskill': {
        doPetSkill(B, unit, act.skill, (u) => (u.side === 'enemy' ? weakestOf(B, 'ally') : weakestOf(B, 'enemy')));
        break;
      }
      case 'attack': {
        const tgt = act.target && act.target.alive ? act.target : aliveEnemies()[0];
        if (tgt) { unit.act = { kind: 'attack', to: B.units.indexOf(tgt), t: 0, dur: 0.38 }; dealDamage(B, unit, tgt); }
        break;
      }
      case 'skill': {
        const def = act.skillId ? HERO_SKILLS[act.skillId] : SKILL;
        if (!def) { pushLog(B, '未知技能'); break; }
        if (unit.mp < def.mp) { pushLog(B, `${unit.name} 法力不足，改为普通攻击`); const tgt = aliveEnemies()[0]; if (tgt) dealDamage(B, unit, tgt); break; }
        unit.mp -= def.mp;
        const mult = def.kind === 'mana' ? 0 : skillMult(def, unit.lv);
        if (def.kind === 'mana') {
          const healed = Math.min(unit.maxMp - unit.mp, def.heal);
          unit.mp += healed;
          unit.act = { kind: 'skill', t: 0, dur: 0.44 };
          rollFloat(B, unit, '+' + healed + ' MP', '#8ab8ff');
          pushLog(B, `${unit.name} 施展${def.name}，法力恢复 ${healed} 点`);
          break;
        }
        if (def.kind === 'aoe') {
          unit.act = { kind: 'skill', t: 0, dur: 0.44 };
          B.fx.push({ kind: 'aoe', side: unit.side, t: 0, dur: 0.5 });
          for (const e of B.units.filter(u => u.side !== unit.side && u.alive)) dealDamage(B, unit, e, mult, def.name);
          pushLog(B, `${unit.name} 施展${def.name}，剑气纵横！`);
          break;
        }
        const tgt = act.target && act.target.alive ? act.target : aliveEnemies()[0];
        if (tgt) {
          unit.act = { kind: 'skill', to: B.units.indexOf(tgt), t: 0, dur: 0.44 };
          B.fx.push({ kind: 'slash', from: B.units.indexOf(unit), to: B.units.indexOf(tgt), t: 0, dur: 0.4 });
          dealDamage(B, unit, tgt, mult, def.name);
        }
        break;
      }
      case 'item': {
        // 战斗中使用物品：作用于主角
        const def = ITEMS[act.item];
        if (def) {
          const r = useItem({ ...unit, items: act.inv, hp: unit.hp, maxHp: unit.maxHp, mp: unit.mp, maxMp: unit.maxMp, name: unit.name }, act.item);
          // 回写（items 是外部引用）
          if (r.ok && def.heal) { const healed = Math.min(unit.maxHp - unit.hp, def.heal); unit.hp += healed; rollFloat(B, unit, '+' + healed, '#8ae08a'); }
          if (r.ok && def.mana) { const healed = Math.min(unit.maxMp - unit.mp, def.mana); unit.mp += healed; rollFloat(B, unit, '+' + healed + ' MP', '#8ab8ff'); }
          pushLog(B, r.msg || `${unit.name} 使用了${act.item}`);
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
        const tgt = act.target;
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

export function endBattle(B, hero, pet) {
  const heroU = B.units[0], petU = B.units[1] || null;
  hero.hp = heroU.hp; hero.mp = heroU.mp;
  if (pet && petU) { pet.hp = petU.hp; pet.mp = petU.mp; }
  let ups = [];
  if (B.phase === 'win') {
    hero.gold += B.rewards.gold;
    ups = ups.concat(gainXp(hero, B.rewards.xp, false).map(lv => `${hero.name} 升到 ${lv} 级！`));
    if (petU && pet) ups = ups.concat(gainXp(pet, Math.round(B.rewards.xp * 0.8), true).map(lv => `${pet.name} 升到 ${lv} 级！`));
    // 任务计数：被击倒敌人的精灵 id 列表（main 层交给任务簿）
    B.kills = B.units.filter(u => u.side === 'enemy' && !u.alive).map(u => u.sprite);
    // 战利品掉落（v0.22.0）：按怪物查掉落表，装备/药品/额外银两
    B.loot = rollLoot(B, B.rng);
  }
  // 守护养成（v0.23.0）：出战胜利亲密度 +1；倒地忠诚 -8（下限 0）
  if (pet && petU) {
    if (B.phase === 'win') pet.intimacy = Math.min(100, (pet.intimacy || 0) + 1);
    if (!petU.alive) pet.loyalty = Math.max(0, (pet.loyalty || 0) - 8);
  }
  return ups;
}
