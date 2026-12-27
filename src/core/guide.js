// 玩法说明（v0.29.0）—— 面板文案与纯排版（Node 可直测）
// 原则：凡有数据表的数字（商店价目 / 怪物掉落 / 锻造费用 / 各类上限）一律从表里派生，不手抄；
//       日后改数值，说明自动跟着变。只有操作方式、规则这类叙述性文字手写。

import {
  MONSTERS, DROP_TABLE, captureRate, CAPTURE_FLOOR, CAPTURE_BLEED, FLEE_RATE, xpNeeded, FEED, INTIMACY_TIERS, START_GOLD,
} from './battle.js';
import { SHOPS } from './shop.js';
import { GEAR_KINDS, FORGE_CAP, forgeCost, equipLoot, makeGear } from './gear.js';
import {
  CHANGAN_NPCS, HUAGUO_NPCS, EAST_POOL, AOLAI_POOL, HUAGUO_POOL, MAPS, TRAVEL_ROUTES,
  JIANGZHOU_POOL, JIANGZHOU_NPCS, LONGGONG_POOL, LONGGONG_NPCS,
} from './world.js';
import { PAWN_SELL_RATE, PAWN_SLOTS, DEFEAT_LOSS, innCost } from './economy.js';
import { JOIN_LV, POINTS_INITIAL, POINTS_PER_LEVEL, SECTS, RACES, RACE_ORDER } from './sect.js';
import { SECT_DAILY_LIMIT, SECT_BONUS_EVERY, SECT_TASK_KIND } from './secttask.js';
import { QUESTS } from './quest.js';
import { AUTOSAVE_SEC } from './constants.js';
import { TOWER_FLOORS, TOWER_TOTAL, towerEnemyLabel } from './tower.js';

/* ---------- 版式常量（渲染与回归共用） ---------- */
export const GUIDE_FS = 10, GUIDE_LH = 14;       // 正文字号 / 行高
export const GUIDE_H_FS = 11, GUIDE_H_LH = 17;   // 小标题字号 / 行高
export const GUIDE_GAP = 3;                      // 小标题前留白
export const GUIDE_CELL_GAP = 6;                 // 行式单元格之间的最小间隔
export const GUIDE_COLORS = {
  h: '#f4df9a', t: '#ece2c8', dim: '#a8956a', gold: '#f0c060', good: '#9ae08a', warn: '#ff9a7a', blue: '#9ad0ff',
};

// 不宜出现在行首的标点（换行时允许它挂在上一行末尾）
const NO_LINE_START = '，。、；：）」』】！？…·';
const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const cheng = rate => CN[Math.round(rate * 10)] + '成';

// 逐字换行（measure(text, fs) 返回宽度）；数字 / 英文串不在中间断开，整串挪到下一行
export function wrapGuide(text, maxWidth, measure, fs = GUIDE_FS) {
  const lines = [];
  let cur = '';
  for (const ch of String(text || '')) {
    if (ch === '\n') { lines.push(cur); cur = ''; continue; }
    if (cur && measure(cur + ch, fs) > maxWidth && !NO_LINE_START.includes(ch)) {
      const token = /[0-9A-Za-z]+$/.exec(cur);
      if (token && /[0-9A-Za-z]/.test(ch) && cur.length > token[0].length) {
        lines.push(cur.slice(0, cur.length - token[0].length));
        cur = cur.slice(cur.length - token[0].length) + ch;
      } else { lines.push(cur); cur = ch; }
    }
    else cur += ch;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

/* ---------- 排版：一页文案 → 逐行图元 ----------
 * 块（blocks）四种：{ h: 小标题 } / { t: 段落, c: 色键, ind: 缩进 } / { row: [[文案, 色键], …], x: 各列横坐标 } / { gap: 留白 }
 * 图元（atoms）：{ kind: 'h'|'p'|'cell', x, y, fs, color, text, maxW }，坐标相对内容框左上角
 */
export function layoutGuidePage(page, box, measure) {
  const atoms = [];
  let y = 0, first = true;
  for (const b of page.blocks) {
    if (b.gap) { y += b.gap; continue; }
    if (b.h) {
      if (!first) y += GUIDE_GAP;
      atoms.push({ kind: 'h', x: 0, y, fs: GUIDE_H_FS, color: 'h', text: b.h, maxW: box.w });
      y += GUIDE_H_LH;
    } else if (b.row) {
      b.row.forEach(([text, color], i) => {
        const x = b.x[i], next = b.x[i + 1];
        atoms.push({ kind: 'cell', x, y, fs: GUIDE_FS, color: color || 't', text, maxW: (next === undefined ? box.w : next) - x - GUIDE_CELL_GAP });
      });
      y += GUIDE_LH;
    } else if (b.t !== undefined) {
      const ind = b.ind || 0;
      for (const ln of wrapGuide(b.t, box.w - ind, measure)) {
        atoms.push({ kind: 'p', x: ind, y, fs: GUIDE_FS, color: b.c || 't', text: ln, maxW: box.w - ind });
        y += GUIDE_LH;
      }
    }
    first = false;
  }
  return { atoms, height: y };
}

/* ---------- 派生数据 ---------- */
const GEAR_ORDER = ['weapon', 'helmet', 'armor', 'boots', 'trinket'];
// 出售装备的店铺（按总览顺序）；店主名从世界里挂 shop 的 NPC 取，回归有校验
// starter：新手行头店（v0.35.0 武器铺）—— 各部位最低一档一站买齐，单独成页；其余店铺进「商店价目」页
const GEAR_SHOPS = [
  { id: 'weapon', short: '武器铺', where: '长安东市', starter: true },
  { id: 'smith', short: '铁匠铺', where: '长安东市' },
  { id: 'grocery', short: '杂货铺', where: '长安东市' },
  { id: 'mountain', short: '老猴贩', where: '花果山' },
];
// 遇敌区（按等级由低到高）；花果山另有挂在 NPC 上的 BOSS
const ZONES = [
  { name: '长安东郊', pool: EAST_POOL, npcs: [] },
  { name: '傲来国', pool: AOLAI_POOL, npcs: [] },
  { name: '花果山', pool: HUAGUO_POOL, npcs: HUAGUO_NPCS },
  { name: '江州城', pool: JIANGZHOU_POOL, npcs: JIANGZHOU_NPCS },
  { name: '东海龙宫', pool: LONGGONG_POOL, npcs: LONGGONG_NPCS },
];
// 山贼钱袋（rollLoot 内写死 15 + floor(rng×20)，回归用 rollLoot 实跑校验）
export const BANDIT_PURSE = { min: 15, max: 34 };

const shopNpc = id => CHANGAN_NPCS.find(n => n.shop === id) || HUAGUO_NPCS.find(n => n.shop === id) || JIANGZHOU_NPCS.find(n => n.shop === id) || LONGGONG_NPCS.find(n => n.shop === id) || null;
const gearDropsOf = id => (DROP_TABLE[id] || []).filter(d => d.kind === 'gear');
const mustItemsOf = id => (DROP_TABLE[id] || []).filter(d => d.kind === 'item' && d.w >= 100).map(d => d.id);
const priceText = its => its.map(it => `${it.id} ${it.price}`).join(' · ');
// 粗略字宽（非 ASCII 记 1 字，ASCII 记 0.55 字）：只用来决定列表要不要省掉斜杠两侧空格
const cjkLen = s => Array.from(s).reduce((n, ch) => n + (ch.codePointAt(0) < 128 ? 0.55 : 1), 0);
const kindsText = (npc, labels) => (cjkLen(npc) + cjkLen(labels.join(' / ')) <= 20 ? labels.join(' / ') : labels.join('/'));

// 各店出售的装备（按部位归并）；starter 店另算「新手四件套」（武器 / 头盔 / 铠甲 / 靴子各一件）的合计价，与开局银两对照
export function guideShopGear() {
  return GEAR_SHOPS.map(s => {
    const byKind = {};
    for (const g of SHOPS[s.id].goods) {
      if (GEAR_KINDS[g.kind]) (byKind[g.kind] = byKind[g.kind] || []).push({ id: g.id, price: g.price });
    }
    const npc = shopNpc(s.id);
    const suit = ['weapon', 'helmet', 'armor', 'boots'].map(k => (byKind[k] || [])[0]).filter(Boolean);
    return {
      ...s, npc: npc ? npc.name : '',
      kinds: GEAR_ORDER.filter(k => byKind[k]).map(k => ({ kind: k, label: GEAR_KINDS[k].label, items: byKind[k] })),
      suit, suitCost: suit.reduce((n, it) => n + it.price, 0),
    };
  });
}

// 各遇敌区会掉装备的怪物（同一怪物在多地出没时只在首次出现的猎区列掉落，其余猎区标注「掉落同前」）
export function guideGearDrops() {
  const seen = new Map();
  return ZONES.map(z => {
    const fresh = [], again = [];
    for (const m of z.pool) {
      const drops = gearDropsOf(m.id);
      if (!drops.length) continue;
      if (seen.has(m.id)) { again.push({ id: m.id, name: MONSTERS[m.id].name, zone: seen.get(m.id) }); continue; }
      seen.set(m.id, z.name);
      fresh.push({ id: m.id, name: MONSTERS[m.id].name, drops: drops.map(d => ({ id: d.id, kind: d.kind2, w: d.w })) });
    }
    for (const n of z.npcs) {
      if (!n.boss || !gearDropsOf(n.boss).length) continue;
      fresh.push({ id: n.boss, name: n.name, boss: true, drops: gearDropsOf(n.boss).map(d => ({ id: d.id, kind: d.kind2, w: d.w })), must: mustItemsOf(n.boss) });
    }
    const none = z.pool.filter(m => !gearDropsOf(m.id).length && !seen.has(m.id)).map(m => MONSTERS[m.id].name);
    return { name: z.name, fresh, again, none };
  }).filter(z => z.fresh.length || z.again.length);
}

/* ---------- 各页签文案 ---------- */
const OVERVIEW_X = [0, 48];   // 获取总览：所在 / 店主列
const SHOP_X = [0, 40];       // 价目：部位列
const DROP_X = [0, 68];       // 掉落：怪物列
const CMD_X = [0, 40];        // 通用两列：名目 / 说明

function equipPages() {
  const shops = guideShopGear();
  const starter = shops.find(s => s.starter) || null;   // 新手行头店（武器铺）；没有就不出这一页
  const priced = shops.filter(s => !s.starter);          // 进「商店价目」页的店铺
  const drops = guideGearDrops();
  const costs = Array.from({ length: FORGE_CAP }, (_, lv) => forgeCost('weapon', lv));
  // 折银示例：身上已是七星宝剑的主角拾得铁剑 → 走 equipLoot 的折银分支取真实数额
  const richer = { gear: Object.assign(makeGear(), { weapon: '七星宝剑' }) };
  const silver = equipLoot(richer, 'weapon', '铁剑').convert;
  // 总览行：新手店只报「新手四件套」，免得五个部位全列出来撑破列宽
  const overviewRow = s => (s.starter
    ? { row: [[s.where, 'blue'], [`${s.npc}：新手四件套${s.kinds.some(k => k.kind === 'trinket') ? ' · 佩饰' : ''}`]], x: OVERVIEW_X }
    : { row: [[s.where, 'blue'], [`${s.npc}：${kindsText(s.npc, s.kinds.map(k => k.label))}`]], x: OVERVIEW_X });
  const suitNames = starter ? starter.suit.map(it => it.id).join('、') : '';
  const suitVerdict = !starter ? '' : starter.suitCost === START_GOLD ? '刚好买齐'
    : starter.suitCost < START_GOLD ? '买齐还有余' : '一次买不齐';
  return [
    {
      tab: 'equip', title: '怎么获取',
      blocks: [
        { h: '装备五个部位' },
        { t: '武器 / 头盔 / 铠甲 / 靴子 / 佩饰，每个部位只穿一件。买到或拾到的装备会自动穿上，人物外观随之改变。' },
        { h: '途径一 · 商店购买' },
        ...shops.map(overviewRow),
        { t: '走到店主身边交谈即可进店。不清楚店在哪？点击店铺或 NPC，会自动走到门前。', c: 'dim' },
        { h: '途径二 · 打怪掉落' },
        { t: '战斗胜利后怪物有几率掉落装备。拾取时自动与身上同部位比较：更好就免费换上，不如就折半换成银两。' },
        { h: '途径三 · 铁匠锻造' },
        { t: `在铁匠铺花银两，把身上的装备强化到最多 +${FORGE_CAP}。` },
        { t: `后${starter ? '四' : '三'}页：${[starter && '新手行头', '商店价目', '打怪掉落', '锻造与规则'].filter(Boolean).join(' · ')}`, c: 'dim' },
      ],
    },
    ...(starter ? [{
      tab: 'equip', title: '新手行头',
      blocks: [
        { t: '新角色身上一件装备也没有，第一站去武器铺。', c: 'dim' },
        { h: `${starter.short} · ${starter.where}（${starter.npc}）` },
        ...starter.kinds.map(k => ({ row: [[k.label], [priceText(k.items), 'gold']], x: SHOP_X })),
        { h: '怎么买' },
        { t: `开局有 ${START_GOLD} 文。${suitNames}四件共 ${starter.suitCost} 文，${suitVerdict}；佩饰另计。` },
        { t: '这四件与铁匠铺同价，在武器铺一站买齐，省得跑几家。买到即穿，人物外观随之改变。' },
        { t: '出城打几场攒了银两，再去铁匠铺换更好的装备。', c: 'dim' },
      ],
    }] : []),
    {
      tab: 'equip', title: '商店价目',
      blocks: [
        { t: '单位：文。买到即穿，而且只能买比身上更好的。', c: 'dim' },
        ...priced.flatMap(s => [
          { h: `${s.short} · ${s.where}（${s.npc}）` },
          ...s.kinds.map(k => ({ row: [[k.label], [priceText(k.items), 'gold']], x: SHOP_X })),
        ]),
      ],
    },
    {
      tab: 'equip', title: '打怪掉落',
      blocks: [
        { t: '战斗胜利后按概率掉落，每只怪单独判定。', c: 'dim' },
        ...drops.filter(z => z.fresh.length).flatMap(z => [
          { h: z.name },
          ...z.fresh.flatMap(m => [
            { row: [[m.name], [m.drops.map(d => `${d.id} ${d.w}%`).join(' · ') + (m.id === 'bandit' ? ` · 另掉${BANDIT_PURSE.min}到${BANDIT_PURSE.max}文` : '')]], x: DROP_X },
            ...(m.boss && m.must.length ? [{ row: [['必掉', 'dim'], [m.must.join('、')]], x: DROP_X }] : []),
          ]),
          ...(z.again.length ? [{ row: [['另有', 'dim'], [`${z.again.map(a => a.name).join('、')}：掉落同${z.again[0].zone}`]], x: DROP_X }] : []),
        ]),
        // 没有新掉落的猎区（江州城、东海龙宫这类）并作一行，免得掉落页溢出
        ...(() => {
          const zs = drops.filter(z => !z.fresh.length && z.again.length);
          if (!zs.length) return [];
          const one = zs.length === 1;
          return [{ t: one
            ? `${zs[0].name}：${zs[0].again.map(a => a.name).join('、')} 掉落同${zs[0].again[0].zone}。`
            : `${zs.map(z => z.name).join('、')}出没的怪物掉落装备同前（见上）。`, c: 'dim' }];
        })(),
        { t: `${drops.flatMap(z => z.none).join('、')}只掉药品，不掉装备。`, c: 'dim' },
      ],
    },
    {
      tab: 'equip', title: '锻造与规则',
      blocks: [
        { h: '铁匠锻造' },
        { t: '铁匠铺商店面板底部有五个部位的锻造按钮，花银两即可强化身上的装备。' },
        { row: [['每级', 'dim'], ['主属性 +50%（向上取整，至少 +1）']], x: CMD_X },
        { row: [['上限', 'dim'], [`+${FORGE_CAP}`]], x: CMD_X },
        { row: [['费用', 'dim'], [costs.map((c, lv) => `+${lv + 1} ${c} 文`).join(' · '), 'gold']], x: CMD_X },
        { t: '各部位费用相同；还没穿戴的部位不能锻造。', c: 'dim' },
        { t: '换上新装备时旧装备卸下，锻造等级清零，需要重新锻造。', c: 'warn' },
        { h: '拾取与穿戴' },
        { t: `拾取的装备与身上同部位比较主属性（含锻造加成）：更好就免费换上；不如就折半换成银两，例如拾得铁剑折 ${silver} 文。` },
        { t: '商店里不如身上好的买不了。', ind: 10 },
        { t: '主属性：武器加攻击，头盔 / 铠甲加防御，靴子加敏捷，佩饰加气血；其余属性见商品说明。', ind: 10 },
      ],
    },
  ];
}

function buildPages() {
  const pages = equipPages();

  // —— 上手 ——
  pages.push({
    tab: 'start', title: '操作与界面',
    blocks: [
      { h: '行走' },
      { t: 'W A S D 或方向键移动；点击地面自动寻路，再点别处即改道。' },
      { t: '点击 NPC 会自动走过去交谈；已经走近时按 E 也能交谈。' },
      { t: '点击城门楼或城门洞自动出城；按 M 或点小地图打开天下舆图，右侧「要人名录」点谁就寻路去找谁。' },
      { h: '界面与存档' },
      { t: '底部操作栏：人物 · 技能 · 守护 · 包裹 · 任务 · 系统 · 说明。' },
      { t: `点「系统」立即存档；此外每 ${AUTOSAVE_SEC} 秒自动存档一次，关闭页面也会存档。` },
      { t: 'Esc 或点击空白：关闭面板与对话，或取消自动指引。' },
      { h: '银两' },
      { t: `打怪赢得银两与经验。战败会在长安客栈醒来，折损随身银两的${cheng(DEFEAT_LOSS)}（存进钱庄的不算）。` },
      { t: '想看装备怎么获取，请切到「装备」页签。', c: 'dim' },
    ],
  });

  // —— 战斗 ——
  const bosses = ZONES.flatMap(z => z.npcs.filter(n => n.boss && gearDropsOf(n.boss).length).map(n => ({ zone: z.name, name: n.name })));
  pages.push({
    tab: 'battle', title: '遇敌与回合指令',
    blocks: [
      { h: '遇敌' },
      { t: `在野外的遇敌区走动会随机遭遇妖怪：${ZONES.map(z => z.name).join(' · ')}。` },
      ...(bosses.length ? [{ t: `与${bosses[0].zone}的「${bosses[0].name}」交谈，会直接挑战 BOSS。` }] : []),
      { h: '回合指令' },
      { row: [['攻击'], ['普通攻击，再点选目标']], x: CMD_X },
      { row: [['技能'], ['招式与门派法术，消耗法力（本门法术需拜师）']], x: CMD_X },
      { row: [['道具'], ['使用金创药']], x: CMD_X },
      { row: [['防御'], ['受伤减半、回复 5 点法力；只防后出手的敌人']], x: CMD_X },
      { row: [['捕捉'], ['把妖怪收为守护（见「守护」页签）']], x: CMD_X },
      { row: [['逃跑'], [`${CN[Math.round(FLEE_RATE * 10)]}成几率脱离战斗`]], x: CMD_X },
      { t: '异常状态：封印不能行动，昏睡受击即醒，混乱敌我不分乱打，中毒每回合掉气血。', c: 'dim' },
      { h: '胜负' },
      { t: '胜利：获得经验与银两，怪物可能掉落药品、装备；出战守护得八成经验。' },
      { t: `战败：在长安客栈醒来，气血法力减半，折损随身银两的${cheng(DEFEAT_LOSS)}。` },
    ],
  });

  // —— 守护 ——
  const uncapturable = Object.keys(MONSTERS).filter(id => captureRate({ id, hp: 1, maxHp: 1 }) === 0).map(id => MONSTERS[id].name);
  const tiers = [...INTIMACY_TIERS].reverse().map(t => `${t.min} ${t.name}`).join('/');
  pages.push({
    tab: 'guard', title: '捕捉与养成',
    blocks: [
      { h: '获得' },
      { t: '开局随行的猴精与神兽神龙就是最初的守护。此外只能在战斗中获得：' },
      { t: `选「捕捉」再点妖怪，成功即收入守护栏。满血时约 ${Math.round(CAPTURE_FLOOR * 100)}%，妖怪越残血越容易捉，最高约 ${Math.round((CAPTURE_FLOOR + CAPTURE_BLEED) * 100)}%。` },
      { t: `${uncapturable.join('、')}不可捕捉。` },
      { h: '出战与养成（底部「守护」面板）' },
      { row: [['出战'], ['每只可单独切换；最多 5 只同时出战，至少留一只']], x: CMD_X },
      { row: [['喂养'], [`点守护行（非按钮）：花 ${FEED.cost} 文，亲密 +${FEED.intimacy}、忠诚 +${FEED.loyalty}`]], x: CMD_X },
      { row: [['放生'], ['非出战守护可放生，连点两次确认，不可撤销']], x: CMD_X },
      { h: '亲密度' },
      { t: '出战获胜亲密度各 +1；多只守护同时出战都会得经验并各自出手。亲密度越高，天生技触发越频繁、威力越强。' },
      { t: `档位：${tiers}` },
      { t: '倒地的守护战后会缓过来（恢复三成气血），不会就此离场。' },
    ],
  });

  // —— 成长 ——
  const perRace = RACE_ORDER.map(r => Object.values(SECTS).filter(s => s.race === r).length);
  const sectCount = perRace.every(n => n === perRace[0]) ? `各有${CN[perRace[0]]}个门派` : RACE_ORDER.map((r, i) => `${r}族${CN[perRace[i]]}个`).join('、');
  const femaleOnly = Object.values(SECTS).filter(s => s.femaleOnly).map(s => s.name);
  pages.push({
    tab: 'grow', title: '升级 · 拜师',
    blocks: [
      { h: '升级与潜能' },
      { row: [['经验'], [`攒满「等级 × ${xpNeeded(1)}」经验升 1 级`]], x: CMD_X },
      { row: [['潜能'], [`新角色 ${POINTS_INITIAL} 点，此后每升 1 级得 ${POINTS_PER_LEVEL} 点`]], x: CMD_X },
      { t: '在「人物」面板点「+」，把潜能分配到根骨 / 灵性 / 力量 / 敏捷；各族每点加成不同。' },
      { h: '拜师 · 学门派法术' },
      { t: `修到 ${JOIN_LV} 级后，到长安东市找「师门传送仙」拜师。人、仙、魔三族${sectCount}，一经拜入不可更改。` },
      ...(femaleOnly.length ? [{ t: `其中${femaleOnly.join('、')}传女不传男。` }] : []),
      { h: '战斗力从哪来' },
      { t: '攻击 / 防御 / 敏捷 / 气血 / 法力：来自种族成长、潜能加点与装备，装备见「装备」页签。' },
      { h: '三族天赋' },
      ...RACE_ORDER.map(r => ({ t: `${RACES[r].name}：${RACES[r].blurb}`, ind: 10 })),
    ],
  });

  // —— 日常：长安生活与差事（v0.32.0：出远门 / 江州并入下一页，本页瘦身留白） ——
  const innBase = innCost({ lv: 0 }), innPer = innCost({ lv: 1 }) - innBase;
  const grocery = SHOPS.grocery.goods.filter(g => g.kind === 'item');
  const medicine = SHOPS.medicine.goods.filter(g => g.kind === 'item');
  const allCheaper = medicine.every(g => grocery.some(o => o.id === g.id && o.price > g.price));
  pages.push({
    tab: 'daily', title: '长安生活与差事',
    blocks: [
      { h: '长安西市' },
      { row: [['钱庄'], ['存取银两；存款不受战败折损']], x: CMD_X },
      { row: [['当铺'], [`出售物品（原价${cheng(PAWN_SELL_RATE)}）/ 寄存 ${PAWN_SLOTS} 格，不收保管费`]], x: CMD_X },
      { row: [['客栈'], [`回满气血法力并睡到卯时，房钱 ${innBase} + 等级 × ${innPer} 文`]], x: CMD_X },
      { h: '买药（长安东市）' },
      { row: [['杂货铺'], [priceText(grocery), 'gold']], x: CMD_X },
      { row: [['回春堂'], [priceText(medicine) + (allCheaper ? '（更便宜）' : ''), 'gold']], x: CMD_X },
      { h: '师门差事与任务' },
      { t: `已拜师的弟子在师门传送仙处领差事（${Object.values(SECT_TASK_KIND).map(k => k.name).join(' / ')}），每日 ${SECT_DAILY_LIMIT} 件，连续完成每 ${SECT_BONUS_EVERY} 件另有嘉奖。` },
      { t: `任务找 NPC 交谈接取（如${QUESTS[0].giver}）；点任务追踪栏自动寻路指引。` },
      { t: '车船与江州城、东海龙宫、大雁塔，见后三页。', c: 'dim' },
    ],
  });

  // —— 日常 · 江州城（v0.32.0）：车船出远门 / 步行路网 / 江州去处与苇荡猎场（同源取自 TRAVEL_ROUTES / JIANGZHOU_POOL） ——
  const jzShop = SHOPS.jiangzhou.goods.filter(g => g.kind === 'item');
  pages.push({
    tab: 'daily', title: '江州城 · 烟雨江南',
    blocks: [
      { h: '出远门（车船）' },
      ...TRAVEL_ROUTES.filter(r => r.cost > 0).map(r => {
        const seg = r.npc.includes('·') ? r.npc.split('·') : [r.npc, ''];
        const label = seg[1] ? `${seg[1]}（${r.where}）` : `${seg[0]}（${r.where}）`;
        return { row: [[r.short || seg[0]], [`${label}：${r.cost} 文坐${r.mode}去${MAPS[r.to].name}`]], x: CMD_X };
      }),
      { t: '也可步行：长安东门春明门 / 南门明德门通东郊，西门金光门通傲来；东郊东口石径通江州城，傲来东岙栈桥通花果山。' },
      { h: '江州城内' },
      { row: [['仁和堂'], [priceText(jzShop), 'gold']], x: CMD_X },
      { row: [['客栈'], ['江州客栈：回满气血法力并睡到卯时']], x: CMD_X },
      { row: [['江州驿'], [`${TRAVEL_ROUTES.find(r => r.from === 'jiangzhou').cost} 文坐车回长安东市`]], x: CMD_X },
      { h: '苇荡猎场（城东石桥外）' },
      { t: `苇荡出没：${JIANGZHOU_POOL.map(m => `${MONSTERS[m.id].name} Lv.${m.lv}`).join(' · ')}，等级高于花果山。` },
      { t: '江州府衙与渔婆各有一件差事，接取指引与长安一般便利。', c: 'dim' },
    ],
  });

  // —— 日常 · 东海龙宫（v0.38.0）：入海方式 / 水晶宫去处 / 海床猎场（同源取自 TRAVEL_ROUTES / SHOPS / LONGGONG_POOL / SECTS） ——
  const lgShop = SHOPS.longgong.goods.filter(g => g.kind === 'item');
  const lgIn = TRAVEL_ROUTES.find(r => r.to === 'longgong'), lgOut = TRAVEL_ROUTES.find(r => r.from === 'longgong');
  pages.push({
    tab: 'daily', title: '东海龙宫 · 水晶宫',
    blocks: [
      { h: '入海' },
      { t: `长安东郊东南有一泓深潭，潭心海眼下通龙宫，踏入即到；${lgIn.npc}在潭边吹螺引路，${lgOut.npc}在龙宫海眼旁送你回${MAPS[lgOut.to].name}，都不收钱。` },
      { h: '水晶宫' },
      { row: [['鲛绡坊'], [priceText(lgShop) + '（比江州便宜）', 'gold']], x: CMD_X },
      { row: [['客栈'], ['安海居：回满气血法力并睡到卯时']], x: CMD_X },
      { t: `东海龙王是${SECTS.longgong.name}掌门：仙族弟子修到 ${JOIN_LV} 级可在此拜师（${SECTS.longgong.tag}法术）；已是本门弟子，差事也在这里领。` },
      { h: '海床猎场（宫墙之外）' },
      { t: `海床出没：${LONGGONG_POOL.map(m => `${MONSTERS[m.id].name} Lv.${m.lv}`).join(' · ')}，等级高于江州苇荡；海眼登陆处与入海大道不遇敌。` },
      { t: '龟丞相与巡海夜叉各有一件差事；战败仍在长安客栈醒来。', c: 'dim' },
    ],
  });

  // —— 日常 · 大雁塔（v0.31.0）：七层守妖与首通礼（同源取自 TOWER_FLOORS）——
  pages.push({
    tab: 'daily', title: '大雁塔 · 七层镇妖',
    blocks: [
      { h: '登塔' },
      { t: `慈恩寺方丈处可登大雁塔：${TOWER_TOTAL} 层浮屠层层有守塔妖，通一层方开下一层；七层尽通即「雁塔题名」。` },
      { t: '每层首通有「首通礼」（银两 + 寺中谢礼，只发一次）；已通关的层可再战，只算常规经验、银两与掉落。' },
      { h: '各层守妖' },
      ...TOWER_FLOORS.map((f, i) => ({ row: [[f.name, 'h'], [towerEnemyLabel(i)]], x: [0, 100] })),
      { h: '首通礼（每层一次）' },
      { t: TOWER_FLOORS.map(f => `${f.name.split(' · ')[0]} 银${f.crown.gold} ` + Object.entries(f.crown.items || {}).map(([k, v]) => `${k}×${v}`).join(' ')).join('；') + '。' },
    ],
  });

  return pages;
}

export const GUIDE_TABS = [
  { id: 'start', label: '上手' },
  { id: 'equip', label: '装备' },
  { id: 'battle', label: '战斗' },
  { id: 'guard', label: '守护' },
  { id: 'grow', label: '成长' },
  { id: 'daily', label: '日常' },
];

export const GUIDE_PAGES = buildPages();

// 某页签下的各页；页数不足时回退到第一页
export function guidePagesOf(tab) {
  return GUIDE_PAGES.filter(p => p.tab === tab);
}
export function guidePageAt(tab, index) {
  const pages = guidePagesOf(tab);
  return pages.length ? pages[Math.max(0, Math.min(index || 0, pages.length - 1))] : null;
}
