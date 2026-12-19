// 技能体系 —— 人物门派技能（大唐官府）与守护天生技能（大话西游3 风格）
// 纯数据 + 纯函数，Node 可直测。战斗表现（飘字/斩光/特效）由 battle.js 驱动。

// —— 人物技能：基础招式无双一击人人都会；安神诀 / 横扫千军为大唐官府招式（门派体系见 sect.js）——
// target 语义相对施法者：enemy 单体敌人 / enemies 敌方全体 / self 自身；倍率随等级解锁、随等级成长
export const HERO_SKILLS = {
  wushuang: { name: '无双一击', mp: 15, mult: 1.8, kind: 'single', target: 'enemy', unlockLv: 1,
    desc: '凝劲于锋，对单体造成 1.8 倍伤害' },
  anshen:   { name: '安神诀',   mp: 0,  mult: 0,   kind: 'mana',  target: 'self', unlockLv: 3, heal: 30,
    desc: '凝神静气，恢复自身 30 点法力' },
  hengsao:  { name: '横扫千军', mp: 25, mult: 1.1, kind: 'aoe',   target: 'enemies', unlockLv: 5,
    desc: '剑气纵横，对敌方全体造成 1.1 倍伤害' },
};

// 倍率成长：mult + (lv - unlockLv) × 0.04（仅伤害类；安神诀回复量固定）
export function skillMult(def, lv) {
  return def.mult > 0 ? def.mult + Math.max(0, lv - (def.unlockLv || 1)) * 0.04 : 0;
}
export function heroSkillsFor(lv) {
  return Object.keys(HERO_SKILLS).filter(id => lv >= HERO_SKILLS[id].unlockLv);
}

// —— 守护天生技能（按守护/怪物 sprite id 映射；山贼人形无天生技）——
export const PET_SKILLS = {
  monkey:     { name: '突击',     mp: 10, mult: 1.5,  kind: 'single', desc: '蓄势猛扑，对单体造成 1.5 倍伤害' },
  wildDog:    { name: '撕咬',     mp: 8,  mult: 1.4,  kind: 'single', desc: '死咬不放，对单体造成 1.4 倍伤害' },
  treant:     { name: '根须汲取', mp: 12, mult: 1.2,  kind: 'drain',  drain: 0.4, desc: '根须汲取，造成 1.2 倍伤害并回复 40% 伤害气血' },
  seaWorm:    { name: '毒刺',     mp: 10, mult: 1.35, kind: 'single', desc: '淬毒尖刺，对单体造成 1.35 倍伤害' },
  toad:       { name: '吞噬',     mp: 12, mult: 1.4,  kind: 'drain',  drain: 0.3, desc: '吞入腹中，造成 1.4 倍伤害并回复 30% 伤害气血' },
  spider:     { name: '天罗地网', mp: 16, mult: 0.9,  kind: 'aoe',    desc: '丝网笼罩，对敌方全体造成 0.9 倍伤害' },
  turtle:     { name: '龟甲护身', mp: 14, mult: 0,    kind: 'guard',  desc: '缩入甲壳，本回合我方全体受到的伤害减半' },
  shanxiao:   { name: '狂啸',     mp: 12, mult: 1.6,  kind: 'single', desc: '震耳狂啸，对单体造成 1.6 倍伤害' },
  monkeyKing: { name: '如意金箍', mp: 20, mult: 1.3,  kind: 'aoe',    desc: '金箍棒横扫，对敌方全体造成 1.3 倍伤害' },
};
export function petSkillFor(spriteId) { return PET_SKILLS[spriteId] || null; }
