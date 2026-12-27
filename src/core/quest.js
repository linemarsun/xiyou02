// 任务系统 —— 大话式任务链：接任务 → 打怪计数 → 回访交付领赏（纯逻辑，Node 可直测）
// 状态机：locked（前置未完成）→ available（可接）→ active（进行中）→ done（可交付）→ rewarded（已领赏）

// 任务注册表（giver 必须与 NPC name 精确对应）
export const QUESTS = [
  {
    id: 'escortWolves',
    giver: '镖师·赛天威',
    title: '东郊除患',
    give: '城外东郊野狗成患，商队都不敢走了。少侠若能除去三只野狗，镖局必有重谢！',
    running: '野狗见了你都绕道了吧？还差些火候，再去会会它们。',
    done: '好身手！这三只野狗算是除干净了。这是镖局的谢仪，请少侠收下！',
    type: 'kill', target: 'wildDog', need: 3,
    reward: { gold: 120, xp: 40, items: { '金创药': 2 } },
    prereq: null,
  },
  {
    id: 'doctorTreant',
    giver: '回春堂·华重生',
    title: '药引难求',
    give: '小老儿配药缺一味"活木心"，只有东郊的树妖体内才有。劳烦少侠取来两枚，药钱翻倍奉还！',
    running: '活木心要趁树妖元气未散时取，还差着呢，拜托了。',
    done: '成色上佳的活木心！小老儿这就入药。诊金药钱一并奉上，另备了回魔丹两枚。',
    type: 'kill', target: 'treant', need: 2,
    reward: { gold: 150, xp: 60, items: { '回魔丹': 2 } },
    prereq: null,
  },
  {
    id: 'guardBandit',
    giver: '守门兵·甲',
    title: '缉拿山贼',
    give: '近来有山贼在东郊劫道，行人都怕。少侠替官府拿下两个山贼，赏格一文不少！',
    running: '山贼狡猾，少侠小心行事。拿下一个便算一功。',
    done: '好样的！官府的赏格这就兑现，往后城门口见你，都算自己人！',
    type: 'kill', target: 'bandit', need: 2,
    reward: { gold: 200, xp: 80 },
    prereq: 'escortWolves',
  },
  {
    id: 'zhongkuiGhosts',
    giver: '钟馗·道陵',
    title: '钟馗捉鬼',
    give: '长安虽太平，山野间妖祟未绝。今日轮值的妖祟是——',
    running: '妖祟未除，仍在林间作乱，请少侠再走一遭。',
    done: '干得好！此等妖祟，正该形神俱灭。这是镇邪的谢仪，请收下。',
    type: 'kill', target: 'shanxiao', need: 3, repeatable: true,
    reward: { gold: 180, xp: 70, items: { '回魔丹': 2 } },
    variants: 'zhongkui', // 捉鬼轮差：每次接取随机轮换目标（见 ZHONGKUI_VARIANTS）
    prereq: null,
  },
  {
    id: 'seaWormHunt',
    giver: '鱼贩·阿螺',
    title: '沙滩清虫',
    give: '沙滩上的海毛虫都爬到鱼摊边上来了！少侠帮俺清掉四只，鲜鱼管够！',
    running: '海毛虫还在滩上蹦跶呢，再去会会它们。',
    done: '哇，四只全清了！这筐鲜鱼你拿着，回头见！',
    type: 'kill', target: 'seaWorm', need: 4,
    reward: { gold: 140, xp: 50, items: { '金创药': 2 } },
    prereq: null,
  },
  {
    id: 'toadPatrol',
    giver: '船夫·海叔',
    title: '渡口护航',
    give: '花果山脚那只蛤蟆精占了渡道，俺的船都过不去。少侠把它收拾了，俺请你坐头排！',
    running: '蛤蟆精还在渡道上蹲着呢，少侠小心它的毒疣。',
    done: '好样的！渡道太平了，今晚俺就开船！这是俺的谢仪！',
    type: 'kill', target: 'toad', need: 1,
    reward: { gold: 160, xp: 60, items: { '回魔丹': 2 } },
    prereq: 'seaWormHunt',
  },
  {
    id: 'jzToad',
    giver: '江州捕头·雷震',
    title: '苇荡除蟆',
    give: '城东苇荡的蛤蟆精聚众成精，扰得渔船不敢出港。少侠替府衙除去三只，赏格一文不少！',
    running: '蛤蟆精还在苇荡里鼓噪呢，少侠再去会会它们。',
    done: '好！三只蛤蟆精伏诛，苇荡总算清静了。这是府衙的赏格，请少侠收下！',
    type: 'kill', target: 'toad', need: 3,
    reward: { gold: 260, xp: 110, items: { '回魔丹': 2 } },
    prereq: null,
  },
  {
    id: 'jzTurtle',
    giver: '渔婆·阿萍',
    title: '江心老鼋',
    give: '苇荡里那些老鼋成了精，翻船伤人。少侠替老身收拾两只，婆婆把压箱底的谢仪都给你！',
    running: '老鼋还潜在苇荡里呢，少侠小心它的硬壳。',
    done: '阿弥陀佛……两只老鼋都除了！这枚蟠桃是婆婆留着救命的，如今该谢少侠。',
    type: 'kill', target: 'turtle', need: 2,
    reward: { gold: 320, xp: 150, items: { '蟠桃': 1 } },
    prereq: 'jzToad',
  },
  // —— v0.38.0 东海龙宫任务链：龟丞相 → 巡海夜叉 ——
  {
    id: 'lgWorm',
    giver: '龟丞相',
    title: '海藻田之患',
    give: '老臣奉旨看管龙宫的海藻田，近来海毛虫成群啃食，藻田眼见要荒，大王日日催问。少侠替老臣清掉三条，龙宫自有谢仪！',
    running: '海毛虫还在藻田里啃呢，少侠再去海床上走走。',
    done: '好！三条海毛虫一除，藻田保住了。这是大王赏的谢仪，请少侠收下。',
    type: 'kill', target: 'seaWorm', need: 3,
    reward: { gold: 300, xp: 130, items: { '回魔丹': 2 } },
    prereq: null,
  },
  {
    id: 'lgTurtle',
    giver: '巡海夜叉',
    title: '老鼋挡潮',
    give: '夜叉巡海，潮口却叫几只成精的老鼋堵了，潮汐不通，整座龙宫都憋闷！少侠替我收拾三只老鼋，夜叉记你一功！',
    running: '老鼋壳硬，少侠当心。潮口还堵着呢。',
    done: '痛快！三只老鼋伏法，潮汐又通了。这枚蟠桃是夜叉的谢仪，休要推辞！',
    type: 'kill', target: 'turtle', need: 3,
    reward: { gold: 380, xp: 170, items: { '蟠桃': 1 } },
    prereq: 'lgWorm',
  },
];

// —— 存档友好的任务簿（挂 hero.quests）——
export function makeQuestBook() {
  return { active: null, done: [], repeats: {} }; // active: {id, cur} | null；done: 已领赏 id；repeats: 日常完成次数
}

export function questById(id) {
  return QUESTS.find(q => q.id === id) || null;
}

// 状态：locked / available / active / done / rewarded
export function questState(book, q) {
  if (book.done.includes(q.id)) return q.repeatable ? 'available' : 'rewarded'; // 日常任务可反复接
  if (book.active && book.active.id === q.id) {
    return book.active.cur >= q.need ? 'done' : 'active';
  }
  if (q.prereq && !book.done.includes(q.prereq)) return 'locked';
  return 'available';
}

export function canAccept(book, q) { return questState(book, q) === 'available'; }
export function canDeliver(book, q) { return questState(book, q) === 'done'; }

// 接任务
export function acceptQuest(book, q, rng = Math.random) {
  if (!canAccept(book, q)) return { ok: false, msg: '此任务暂不可接。' };
  const active = { id: q.id, cur: 0 };
  // 轮差任务：接取时随机轮换目标（variant 携带 title/target/need/reward）
  if (q.variants === 'zhongkui' && Array.isArray(ZHONGKUI_VARIANTS)) {
    const v = ZHONGKUI_VARIANTS[Math.floor(rng() * ZHONGKUI_VARIANTS.length) % ZHONGKUI_VARIANTS.length];
    active.variant = v;
  }
  book.active = active;
  const shown = active.variant ? active.variant.title : q.title;
  const ask = active.variant ? `${active.variant.title}（${active.variant.target}×${active.variant.need}）` : q.give;
  return { ok: true, msg: `【任务】接下「${shown}」：${ask}` };
}

// 当前生效的任务参数（轮差任务读 variant，普通任务读 q 本身）
export function activeSpec(book) {
  if (!book.active) return null;
  const q = questById(book.active.id);
  if (!q) return null;
  const v = book.active.variant;
  return {
    q,
    title: v ? v.title : q.title,
    target: v ? v.target : q.target,
    need: v ? v.need : q.need,
    reward: v ? v.reward : q.reward,
  };
}

// 击杀计数（kills: 怪物 sprite id 数组）
export function onKills(book, kills) {
  if (!book.active) return [];
  const spec = activeSpec(book);
  if (!spec || spec.q.type !== 'kill') return [];
  const n = kills.filter(s => s === spec.target).length;
  if (!n) return [];
  const before = book.active.cur;
  book.active.cur = Math.min(spec.need, before + n);
  const msgs = [`【任务】「${spec.title}」进度 ${book.active.cur}/${spec.need}`];
  if (book.active.cur >= spec.need) msgs.push(`【任务】「${spec.title}」已完成，回去找${spec.q.giver}复命吧！`);
  return msgs;
}

// 交付领赏（返回奖励清单供消息与测试断言）
export function deliverQuest(book, q, hero) {
  if (!canDeliver(book, q)) return { ok: false, msg: '任务尚未完成。' };
  const spec = activeSpec(book) || { title: q.title, reward: q.reward };
  const r = spec.reward || {};
  const lines = [];
  if (r.gold) { hero.gold += r.gold; lines.push(`银两 +${r.gold}`); }
  if (r.xp) { hero.xp += r.xp; lines.push(`经验 +${r.xp}`); }
  if (r.items) for (const [k, v] of Object.entries(r.items)) { hero.items[k] = (hero.items[k] || 0) + v; lines.push(`${k} ×${v}`); }
  book.done.push(q.id);
  if (q.repeatable && q.id in book.repeats) book.repeats[q.id] += 1;
  else if (q.repeatable) { book.repeats[q.id] = 1; book.done = book.done.filter(x => x !== q.id); }
  book.active = null;
  const rep = q.repeatable && book.repeats[q.id] > 1 ? `（第 ${book.repeats[q.id]} 次）` : '';
  return { ok: true, msg: `【任务】「${spec.title}」完成！${rep}${lines.join('，')}` };
}

// 某 NPC 可交互的任务动作（对话结束时调用）：优先交付，其次接取
export function npcQuestAction(book, npcName) {
  for (const q of QUESTS) {
    if (q.giver !== npcName) continue;
    if (canDeliver(book, q)) return { kind: 'deliver', q };
    if (canAccept(book, q)) return { kind: 'accept', q };
  }
  return null;
}

// 任务面板行数据（状态徽记由渲染层配色）
export function questRows(book) {
  return QUESTS.map(q => {
    const isAct = book.active && book.active.id === q.id;
    const spec = isAct ? activeSpec(book) : null;
    const need = spec ? spec.need : q.need;
    return {
      q,
      title: spec ? spec.title : q.title,
      target: spec ? spec.target : q.target,
      need,
      state: questState(book, q),
      cur: isAct ? book.active.cur : (book.done.includes(q.id) ? need : 0),
    };
  });
}


/* ================= v0.24.0 指引明路：任务地点 / 跨图自动寻路 ================= */

// 任务地点表：spot = 发布人所在图/格；hunt = 杀怪猎区中心（tile 坐标，含小数）
export const QUEST_SPOTS = {
  escortWolves:   { spot: { map: 'changan', tx: 8.5,  ty: 62.5 },  hunt: { map: 'east',   tx: 31,   ty: 25 } },
  herbGather:     { spot: { map: 'changan', tx: 90.5, ty: 14.2 },  hunt: { map: 'east',   tx: 31,   ty: 25 } },
  doctorTreant:   { spot: { map: 'changan', tx: 90.5, ty: 14.2 },  hunt: { map: 'east',   tx: 31,   ty: 25 } },
  guardBandit:    { spot: { map: 'changan', tx: 52.2, ty: 84.6 },  hunt: { map: 'east',   tx: 31,   ty: 25 } },
  zhongkuiGhosts: { spot: { map: 'changan', tx: 64.5, ty: 22.5 },  hunt: { map: 'huaguo', tx: 30,   ty: 33 } },
  seaWormHunt:    { spot: { map: 'aolai',   tx: 20.5, ty: 27.5 },  hunt: { map: 'aolai',  tx: 46,   ty: 25 } },
  toadPatrol:     { spot: { map: 'aolai',   tx: 6.2,  ty: 24.8 },  hunt: { map: 'aolai',  tx: 46,   ty: 25 } },
  jzToad:         { spot: { map: 'jiangzhou', tx: 30.5, ty: 9.5 }, hunt: { map: 'jiangzhou', tx: 50, ty: 24 } },
  jzTurtle:       { spot: { map: 'jiangzhou', tx: 24.5, ty: 30.5 }, hunt: { map: 'jiangzhou', tx: 56, ty: 22 } },
  // v0.38.0 东海龙宫：猎场在宫墙之外的海床（西南 / 东南）
  lgWorm:         { spot: { map: 'longgong', tx: 30.5, ty: 21.5 }, hunt: { map: 'longgong', tx: 16, ty: 39 } },
  lgTurtle:       { spot: { map: 'longgong', tx: 36.5, ty: 30.5 }, hunt: { map: 'longgong', tx: 50, ty: 44 } },
};

const ROUTE_MAP_NAMES = { changan: '长安城', east: '长安东郊', aolai: '傲来国', huaguo: '花果山', jiangzhou: '江州城', longgong: '东海龙宫' };

// 跨图边表（全部为免费步行出口；中心 tile 为寻路落点）
const ROUTE_EDGES = [
  { a: 'changan', b: 'east',   aExit: { tx: 109.5, ty: 45.5 }, bExit: { tx: 0.5, ty: 26 } },
  { a: 'changan', b: 'aolai',  aExit: { tx: 0.5,   ty: 45.5 }, bExit: { tx: 0.5, ty: 24.5 } },
  { a: 'aolai',   b: 'huaguo', aExit: { tx: 62.5,  ty: 26 },   bExit: { tx: 0.5, ty: 26 } },
  { a: 'east',    b: 'jiangzhou', aExit: { tx: 62.5, ty: 19.5 }, bExit: { tx: 0.5, ty: 26 } },
  // 东郊东南海眼 ⇄ 龙宫西侧海眼（踏入即传送，等同免费步行出口）
  { a: 'east',    b: 'longgong', aExit: { tx: 45.5, ty: 31.5 }, bExit: { tx: 4.5, ty: 25.5 } },
];

// 任务当前应去的目的地：可接/可交付 → 发布人；进行中杀怪任务 → 猎区
export function questDestination(book, q) {
  const sp = QUEST_SPOTS[q.id];
  if (!sp) return null;
  const st = questState(book, q);
  if (st === 'active' && q.type === 'kill') {
    // 轮差任务：猎区随当次目标怪物走（MONSTER_HUNTS），回退 QUEST_SPOTS 静态猎区
    const spec = activeSpec(book);
    const hunt = (q.variants === 'zhongkui' && MONSTER_HUNTS[spec.target]) || sp.hunt;
    if (hunt) return { ...hunt, kind: 'hunt', label: ROUTE_MAP_NAMES[hunt.map] + '·猎区' };
  }
  if (st === 'locked' || st === 'rewarded') return null;
  return { ...sp.spot, kind: 'giver', label: ROUTE_MAP_NAMES[sp.spot.map] + '·' + q.giver };
}

// 跨图路线规划（BFS 最少跳数）：返回 steps [{map, tx, ty, kind}]，中间步为出口 tile
export function planQuestRoute(curMap, dest) {
  if (!dest) return [];
  if (curMap === dest.map) return [{ map: dest.map, tx: dest.tx, ty: dest.ty, kind: dest.kind }];
  // BFS
  const prev = { [curMap]: null };
  const queue = [curMap];
  while (queue.length) {
    const m = queue.shift();
    if (m === dest.map) break;
    for (const e of ROUTE_EDGES) {
      const other = e.a === m ? e.b : (e.b === m ? e.a : null);
      if (other && !(other in prev)) { prev[other] = { from: m, edge: e }; queue.push(other); }
    }
  }
  if (!(dest.map in prev)) return [];
  // 回溯边序列（从 dest 回到 cur）
  const hops = [];
  let m = dest.map;
  while (prev[m]) {
    hops.unshift({ at: m, edge: prev[m].edge });
    m = prev[m].from;
  }
  // 展开成 steps：每跳走本图出口 → 落点在下一图（下一跳出口或终点）
  const steps = [];
  let cur = curMap;
  for (const hop of hops) {
    const e = hop.edge;
    const exit = e.a === cur ? e.aExit : e.bExit;
    steps.push({ map: cur, tx: exit.tx, ty: exit.ty, kind: 'exit' });
    cur = e.a === cur ? e.b : e.a;
  }
  steps.push({ map: dest.map, tx: dest.tx, ty: dest.ty, kind: dest.kind });
  return steps;
}

/* ================= v0.25.0 捉鬼轮差：随机目标轮换 ================= */

// 钟馗捉鬼变体池：每次接取随机轮换目标/数量/赏格（title 会替换任务名显示）
export const ZHONGKUI_VARIANTS = [
  { title: '捉鬼·红鬃山魈', target: 'shanxiao',     need: 3, reward: { gold: 180, xp: 70, items: { '回魔丹': 2 } } },
  { title: '捉鬼·毒蛛作祟', target: 'spider',       need: 4, reward: { gold: 200, xp: 75, items: { '回魔丹': 2 } } },
  { title: '捉鬼·顽猴闹山', target: 'monkey',       need: 4, reward: { gold: 160, xp: 65, items: { '金创药': 3 } } },
  { title: '捉鬼·石猴成精', target: 'stoneMonkey',  need: 3, reward: { gold: 220, xp: 85, items: { '回魔丹': 2 } } },
  { title: '捉鬼·野狗成群', target: 'wildDog',      need: 5, reward: { gold: 130, xp: 55, items: { '金创药': 3 } } },
  { title: '捉鬼·老树成魅', target: 'treant',       need: 4, reward: { gold: 150, xp: 60, items: { '回魔丹': 1, '金创药': 2 } } },
];

// 猎区表：每种怪物的主要出没地图与猎区中心（tile 坐标）
export const MONSTER_HUNTS = {
  wildDog:     { map: 'east',   tx: 31, ty: 25 },
  treant:      { map: 'east',   tx: 31, ty: 25 },
  bandit:      { map: 'east',   tx: 40, ty: 22 },
  seaWorm:     { map: 'aolai',  tx: 46, ty: 25 },
  toad:        { map: 'aolai',  tx: 46, ty: 25 },
  monkey:      { map: 'huaguo', tx: 30, ty: 33 },
  stoneMonkey: { map: 'huaguo', tx: 30, ty: 33 },
  shanxiao:    { map: 'huaguo', tx: 30, ty: 33 },
  spider:      { map: 'huaguo', tx: 30, ty: 33 },
};

/* ================= v0.30.0 自动任务：目标调度 ================= */

// 自动任务的下一步（纯函数，供 main.js 的自动任务驱动与回归测试共用）
// 返回 { kind: 'accept' | 'hunt' | 'deliver', q, dest } | null：
// - 有进行中的任务：没打够 → hunt（去猎区）；打够了 → deliver（回发布人处交付）
// - 没有进行中任务：在可接任务里优先挑一次性任务（按注册顺序），全做完后再挑可循环的日常（钟馗捉鬼）
// - dest 复用 questDestination（发布人 / 猎区），无目标可指引时 dest 可能为 null
export function autoQuestGoal(book) {
  if (!book) return null;
  if (book.active) {
    const q = questById(book.active.id);
    if (!q) return null;
    const spec = activeSpec(book);
    const kind = book.active.cur >= spec.need ? 'deliver' : 'hunt';
    return { kind, q, dest: questDestination(book, q) };
  }
  const avail = QUESTS.filter(q => canAccept(book, q));
  const q = avail.find(x => !x.repeatable) || avail[0] || null;
  if (!q) return null;
  return { kind: 'accept', q, dest: questDestination(book, q) };
}
