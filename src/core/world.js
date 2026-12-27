// 多地图世界生成 —— 长安城（v0.7.0 大话西游3 格局复刻）+ 长安东郊
// 长安：宫城·含元殿 / 朱雀门 / 朱雀大街 / 东西市 / 慈恩寺·大雁塔 / 曲江池·湖心亭 / 西南坊市园圃 / 明德门广场
// 纯数据，Node 可直测。

import { TILE, PAL } from './constants.js';
import { seeded } from './pixel.js';

export const T_GRASS = 0, T_STONE = 1, T_WALL = 2, T_CROWN = 3, T_BASE = 4, T_GATE = 5, T_PLAZA = 6;
export const T_BRIDGE = 7, T_WATER = 8, T_IMPERIAL = 9, T_REDWALL = 10, T_MARKET = 11;

// —— 长安城规格 ——
export const MAP_W = 112, MAP_H = 88;
export const CHANGAN_W = MAP_W, CHANGAN_H = MAP_H;

/* ===================== 建筑（footprint 为 tile 单位；art 指定专属画师） ===================== */

export const BUILDINGS = [
  // —— 皇城 ——
  { id: 'palace',   name: '含元殿',   sign: '含元殿',   bx: 49, by: 5,  bw: 14, bh: 6, roofH: 16, art: 'palace' },
  { id: 'honglu',   name: '大鸿胪寺', sign: '大鸿胪寺', bx: 43, by: 13, bw: 5,  bh: 4, roofH: 12 },
  { id: 'dashi',    name: '大食使宅', sign: '大食使宅', bx: 64, by: 13, bw: 5,  bh: 4, roofH: 12 },

  // —— 东市（东北坊）——
  { id: 'grocery',  name: '杂货铺',   sign: '杂货铺',   bx: 72,  by: 7,  bw: 6, bh: 4, roofH: 10 },
  { id: 'cloth',    name: '锦绣布庄', sign: '锦绣布庄', bx: 80,  by: 7,  bw: 6, bh: 4, roofH: 12, tiers: 2 },
  { id: 'medicine', name: '回春堂',   sign: '回春堂',   bx: 88,  by: 7,  bw: 6, bh: 4, roofH: 12 },
  { id: 'jewelry',  name: '饰品店',   sign: '饰品店',   bx: 96,  by: 7,  bw: 5, bh: 4, roofH: 10 },
  { id: 'toy',      name: '玩具铺',   sign: '玩具铺',   bx: 103, by: 7,  bw: 5, bh: 4, roofH: 10 },
  { id: 'smith',    name: '铁匠铺',   sign: '铁匠铺',   bx: 72,  by: 16, bw: 5, bh: 4, roofH: 10 },
  { id: 'book',     name: '墨香书店', sign: '墨香书店', bx: 79,  by: 16, bw: 5, bh: 4, roofH: 10 },
  { id: 'music',    name: '清音乐器行', sign: '清音乐器行', bx: 86, by: 16, bw: 6, bh: 4, roofH: 12 },
  { id: 'moon',     name: '月老祠',   sign: '月老祠',   bx: 101, by: 16, bw: 6, bh: 4, roofH: 12, tiers: 2 },
  { id: 'pottery',  name: '陶器店',   sign: '陶器店',   bx: 72,  by: 27, bw: 6, bh: 4, roofH: 10 },
  { id: 'flower',   name: '花店',     sign: '花店',     bx: 80,  by: 27, bw: 6, bh: 4, roofH: 10 },
  { id: 'weapon',   name: '武器铺',   sign: '武器铺',   bx: 90,  by: 27, bw: 6, bh: 4, roofH: 10 }, // v0.35.0 新手行头一站式

  // —— 西市（西北坊）——
  { id: 'inn',      name: '长安客栈', sign: '长安客栈', bx: 4,  by: 7,  bw: 7, bh: 4, roofH: 12, art: 'inn' },
  { id: 'wine',     name: '胡姬酒肆', sign: '胡姬酒肆', bx: 13, by: 7,  bw: 7, bh: 4, roofH: 12, art: 'inn' },
  { id: 'bank',     name: '长安钱庄', sign: '长安钱庄', bx: 22, by: 7,  bw: 6, bh: 4, roofH: 12, tiers: 2 },
  { id: 'pawn',     name: '长安当铺', sign: '长安当铺', bx: 30, by: 7,  bw: 6, bh: 4, roofH: 10 },
  { id: 'furniture', name: '家具店',  sign: '家具店',   bx: 4,  by: 16, bw: 5, bh: 4, roofH: 10 },
  { id: 'spice',    name: '香料店',   sign: '香料店',   bx: 11, by: 16, bw: 6, bh: 4, roofH: 10 },
  { id: 'jewel2',   name: '珠宝店',   sign: '珠宝店',   bx: 19, by: 16, bw: 5, bh: 4, roofH: 12 },
  { id: 'first',    name: '第一楼',   sign: '第一楼',   bx: 26, by: 16, bw: 6, bh: 4, roofH: 12, tiers: 2 },
  { id: 'church',   name: '大秦寺',   sign: '大秦寺',   bx: 34, by: 15, bw: 7, bh: 5, roofH: 14, art: 'church' },
  { id: 'house_a',  name: '民居',     sign: '',         bx: 4,  by: 27, bw: 6, bh: 4, roofH: 10 },
  { id: 'house_b',  name: '民居',     sign: '',         bx: 12, by: 27, bw: 6, bh: 4, roofH: 10 },

  // —— 西南：坊市与园圃 ——
  { id: 'escort',   name: '长信镖局', sign: '长信镖局', bx: 5,  by: 54, bw: 8, bh: 5, roofH: 12, art: 'yamen' },
  { id: 'qiqiao',   name: '七巧坊',   sign: '七巧坊',   bx: 18, by: 54, bw: 6, bh: 5, roofH: 12, tiers: 2 },
  { id: 'mudan',    name: '牡丹坊',   sign: '牡丹坊',   bx: 30, by: 54, bw: 6, bh: 4, roofH: 12 },
  { id: 'shrine',   name: '土地庙',   sign: '土地庙',   bx: 42, by: 55, bw: 5, bh: 4, roofH: 10 },
  { id: 'house_c',  name: '民居',     sign: '',         bx: 5,  by: 65, bw: 6, bh: 4, roofH: 10 },
  { id: 'house_d',  name: '民居',     sign: '',         bx: 18, by: 65, bw: 6, bh: 4, roofH: 10 },
  { id: 'house_e',  name: '民居',     sign: '',         bx: 30, by: 65, bw: 6, bh: 4, roofH: 10 },
  { id: 'house_f',  name: '民居',     sign: '',         bx: 42, by: 65, bw: 5, bh: 4, roofH: 10 },
  { id: 'house_g',  name: '民居',     sign: '',         bx: 30, by: 75, bw: 6, bh: 4, roofH: 10 },
  { id: 'house_h',  name: '民居',     sign: '',         bx: 38, by: 75, bw: 6, bh: 4, roofH: 12 },
  { id: 'peony_pav', name: '牡丹亭',  sign: '',         bx: 19, by: 78, bw: 3, bh: 3, roofH: 10, art: 'pavilion' },

  // —— 东南：曲江 ——
  { id: 'qujiang_tea', name: '曲江茶肆', sign: '曲江茶肆', bx: 61, by: 51, bw: 6, bh: 4, roofH: 12, art: 'innTea' },
  { id: 'pagoda',   name: '大雁塔',   sign: '',         bx: 72, by: 54, bw: 5, bh: 4, roofH: 10, art: 'pagoda' },
  { id: 'temple',   name: '慈恩寺',   sign: '慈恩寺',   bx: 80, by: 54, bw: 8, bh: 4, roofH: 14, art: 'temple' },
  { id: 'pavilion', name: '湖心亭',   sign: '',         bx: 99, by: 70, bw: 3, bh: 3, roofH: 10, art: 'pavilion' },
];

// 清风茶楼（两层茶楼，临渠而建；单独列出以免与市集店铺混排）
BUILDINGS.push({ id: 'teahouse', name: '清风茶楼', sign: '清风茶楼', bx: 61, by: 30, bw: 6, bh: 4, roofH: 12, art: 'innTea' });

// 比武台（东市擂台，单独画师）
export const ARENA = { bx: 93, by: 15, bw: 7, bh: 6, name: '比武台', art: 'arena' };

// 城门楼 / 皇城正门 / 牌坊（均为前置建筑层，不参与 y 排序，角色可从门洞下穿行）
export const GATES = [
  { id: 'south', name: '明德门', kind: 'city', side: '南', to: 'east',   dest: '长安东郊', x: 56 * TILE, y: 88 * TILE },
  { id: 'east',  name: '春明门', kind: 'city', side: '东', to: 'east',   dest: '长安东郊', x: 108 * TILE, y: 48 * TILE },
  { id: 'west',  name: '金光门', kind: 'city', side: '西', to: 'aolai',  dest: '傲来国',   x: 4 * TILE, y: 48 * TILE },
];
export const PALACE_GATE = { id: 'zhuque', name: '朱雀门', kind: 'palace', x: 56 * TILE, y: 21 * TILE };
export const ARCHWAYS = [
  { id: 'zhuque_arch', x: 56 * TILE, y: 40 * TILE, label: '朱雀大街' },
];

// NPC 数据（skin 复用剑侠客骨架换装；dialog 为逐句台词；shop 关联商店）
export const CHANGAN_NPCS = [
  { name: '钟馗·道陵', tag: '捉鬼', skin: 'zhongkui', x: 64.5, y: 22.5, dir: 'left', quest: 'zhongkuiGhosts', x: 64.5, y: 22.5, dir: 'left', quest: 'zhongkuiGhosts',
    dialog: ['吾乃钟馗，专管天下妖祟。长安城外，魑魅魍魉蠢蠢欲动。',
             '少侠若有胆魄，替我下山捉妖，镇邪谢仪绝不含糊。今日轮值何方妖祟，接了任务便知。'] },
  { name: '车夫·赵长运', tag: '车夫·傲来', skin: 'vendor', x: 10.5, y: 50.5, dir: 'down', travel: true,
    dialog: ['这位少侠，去傲来国可要坐俺的牛车？二十文一位，童叟无欺！',
             '出了金光门一路向东，海边换海船，风平浪静半日就到。'] },
  { name: '守门兵·甲', tag: '缉盗', skin: 'guard', x: 52.2, y: 84.6, dir: 'right', quest: 'guardBandit',
    dialog: ['长安重地，不得喧哗。守好这明德门，才有太平日子。',
             '进了南门便是朱雀大街，一路向北可直抵皇城朱雀门。'] },
  { name: '守门兵·乙', skin: 'guard', x: 59.8, y: 84.6, dir: 'left',
    dialog: ['站住——哦，是自己人，失礼了。',
             '东门春明门外便是长安东郊，近来树妖野狗成群，少侠出城多备些金创药。'] },
  { name: '货郎·张', tag: '杂货铺', skin: 'vendor', x: 74.5, y: 14.2, dir: 'down', shop: 'grocery',
    dialog: ['客官上眼瞧瞧，针头线脑、金创药，通通有咧！',
             '出门在外，穷家富路，药可不能省。'] },
  { name: '回春堂·华重生', tag: '回春堂', skin: 'doctor', x: 90.5, y: 14.2, dir: 'down', shop: 'medicine', quest: 'doctorTreant',
    dialog: ['本堂药材地道，金创药比别家便宜两文。',
             '伤病无小事，少了药可寸步难行哖。'] },
  { name: '张铁匠·老邱', tag: '铁匠铺', skin: 'smith', x: 74.5, y: 22.6, dir: 'down', shop: 'smith',
    dialog: ['好剑配侠客。我这儿的剑，削铁如泥！',
             '银两攒够了来换青锋剑，东郊的妖物惹不起硬刚。'] },
  { name: '武器铺·霍大枪', skin: 'guard', tag: '武器铺', x: 90.5, y: 33.4, dir: 'down', shop: 'weapon',
    dialog: ['刀枪剑戟，一应俱全！刚出道的少侠，四件行头在这儿一站备齐。',
             '铁剑、粗布头巾、粗布长衫、草鞋，穿上就能出城练手；价钱与铁匠铺一般无二。',
             '手头紧就先买剑和鞋，剩下的打几只野狗攒够钱再来。'] },
  { name: '师门传送仙', tag: '师门', skin: 'taoist', x: 92.5, y: 35.5, dir: 'down', sectGate: true,
    dialog: ['吾乃师门传送仙，奉三界掌门之命，在此接引新入门的弟子。',
             '人、仙、魔三族各有四派，择一门拜入便习得本门法术。修到三级，便可来此择师。',
             '已拜师的弟子，可来此领师门差事：斩妖、寻物、拜山，每日十件，连续完成另有嘉奖。'] },
  { name: '东市车夫', tag: '驿车·江州', skin: 'boatman', x: 101.5, y: 35.5, dir: 'down', travel: true,
    dialog: ['东市车夫在此！去江州城走驿道，四十文一程，半日就到。',
             '往东出春明门是东郊大路；去傲来国，到西市找赵长运的牛车。'] },
  { name: '智黎华', skin: 'scholar', x: 65.5, y: 36.5, dir: 'down',
    dialog: ['客官吃茶么？清风茶楼临渠而建，一壶雀舌可消半日闲。',
             '帮派引荐的事找我便是——不过眼下帮派尚未开张。'] },
  { name: '月老祠·姻缘使者', skin: 'matchmaker', x: 103.5, y: 22.6, dir: 'down',
    dialog: ['千里姻缘一线牵，红绳系足莫迟疑。',
             '少侠年纪尚轻，先闯荡江湖，缘分自会寻上门来。'] },
  { name: '擂台主·司马亮', skin: 'escort', x: 96.5, y: 23.6, dir: 'down',
    dialog: ['这东市擂台，三日后有比武大会，敢来一试么？',
             '拳脚无眼，上台前先去铁匠铺换口好剑。'] },
  { name: '长安客栈·波罗星', tag: '客栈', skin: 'merchant', x: 7.5, y: 14.2, dir: 'down', inn: true,
    dialog: ['客官打尖还是住店？长安客栈上房备得齐齐整整。',
             '若在东郊失手，掌柜的自会差人把你抬回来。'] },
  { name: '胡姬·胡嫣', skin: 'dancer', x: 16.5, y: 14.2, dir: 'down',
    dialog: ['葡萄美酒夜光杯——胡姬酒肆，今朝有酒今朝醉。',
             '西域来的商队刚走，留了几坛好酒，客官可要尝尝？'] },
  { name: '长安钱庄·孟长安', tag: '钱庄', skin: 'merchant', x: 24.5, y: 14.2, dir: 'down', bank: true,
    dialog: ['钱庄汇通天下，存银取银童叟无欺。',
             '战败至多折损随身银两，存进钱庄的文钱稳当得很，少侠放心。'] },
  { name: '长安当铺·九算子', tag: '当铺', skin: 'pawnbroker', x: 32.5, y: 14.2, dir: 'down', pawn: true,
    dialog: ['当铺九算子，识货如神，童叟无欺。',
             '行囊里的闲物本铺按六成价收，也可寄存在库房，不收保管费。'] },
  { name: '西市车夫', skin: 'boatman', x: 30.5, y: 35.5, dir: 'down',
    dialog: ['西市车夫听候差遣！将军府、长信坊、七巧坊都可去得。',
             '西市里香料珠宝最是齐全，少侠不妨四处逛逛。'] },
  { name: '镖师·赛天威', tag: '镖局', skin: 'escort', x: 8.5, y: 62.5, dir: 'down', quest: 'escortWolves',
    dialog: ['长信镖局，镖行天下！这长安城里没人不给三分薄面。',
             '走镖靠的是眼力，东郊一带最近不太平，遇上山贼万不可留手。'] },
  { name: '庙祝', skin: 'shrinekeeper', x: 44.5, y: 62.5, dir: 'down',
    dialog: ['土地庙虽小，保佑这一方百姓丰衣足食。',
             '少侠且添一炷香，出门在外，平安最要紧。'] },
  { name: '慈恩寺·方丈', tag: '雁塔', skin: 'monk', x: 84.5, y: 64.5, dir: 'down', towerGate: true,
    dialog: ['阿弥陀佛。大雁塔七层浮屠，藏尽西行求来的经卷。',
             '近来塔中镇着的妖物蠢蠢欲动，贫僧年迈，只得托请少侠登塔降妖。',
             '七层塔关，层层有守塔妖；通了此层方开上一层，首通另有寺中谢礼。',
             '施主风尘仆仆，不如先在寺中庭院歇歇脚，听一听风铃清音。'] },
  { name: '芙蓉妹妹', skin: 'lady', x: 90.5, y: 69.5, dir: 'left',
    dialog: ['曲江池畔芙蓉开得正好，走过小桥便是湖心亭。',
             '池中有画舫，只是船家今日只载有缘人，暂不出航呢。'] },
  { name: '船夫·柳', skin: 'boatman', x: 89.5, y: 74.5, dir: 'right',
    dialog: ['前头木桥直通湖心亭，桥上风大，慢些走。',
             '这池水连着城外的渠，春汛时满池都是落花。'] },
  { name: '曲江茶肆掌柜', skin: 'merchant', x: 63.5, y: 56.5, dir: 'down',
    dialog: ['曲江茶肆新到雨前龙井，一壶只要三文。',
             '坐在这儿看池景，比神仙还自在。'] },
  { name: '御林军统领', skin: 'general', x: 60.5, y: 22.5, dir: 'left',
    dialog: ['皇城重地，闲人免进——不过少侠是江湖上有名的剑侠客，请便。',
             '朱雀门内便是含元殿，天子临朝之处，切莫失仪。'] },
  { name: '花公公', skin: 'eunuch', x: 56.5, y: 18.2, dir: 'down',
    dialog: ['哎哟，少侠可算来了，咱家在这含元殿前候了半日。',
             '殿上正理着朝政，少侠且在丹陛之下瞻仰一番便是。'] },
  { name: '大食使·婆罗赫', skin: 'foreign', x: 65.5, y: 18.2, dir: 'down',
    dialog: ['远道而来，自大食国至此，长安气象果然名不虚传。',
             '大秦寺、大鸿胪寺皆在西市东侧，少侠若有闲暇可去一观。'] },
];

// —— 长安东郊规格 ——
export const EAST_W = 64, EAST_H = 52;
// 野外遭遇战怪物池（权重随机）
export const EAST_POOL = [
  { id: 'wildDog', w: 5, lv: 1 },
  { id: 'treant',  w: 4, lv: 1 },
  { id: 'bandit',  w: 2, lv: 2 },
  { id: 'spider',  w: 3, lv: 2 },
  { id: 'shanxiao', w: 2, lv: 3 },
];

// v0.38.0 东郊唯一的要人：守着东南海眼的虾兵（大话官网交通表：长安城东「虾兵」→ 龙宫）
export const EAST_NPCS = [
  { name: '虾兵', tag: '龙宫', skin: 'shrimp', x: 50.5, y: 32.5, dir: 'left', travel: true,
    dialog: ['嘿！俺是东海龙宫的虾兵，奉命看守这处海眼——潭底漩涡直下三百丈，便是水晶宫门前。',
             '踏进潭心便算入海；怕水性不济？俺吹声海螺引你去，分文不取。'] },
];

// 地图注册表
export const MAPS = {
  changan: { id: 'changan', name: '长安城', w: MAP_W, h: MAP_H },
  east:    { id: 'east',    name: '长安东郊', w: EAST_W, h: EAST_H },
};

// 通用骨架：生成 tiles/blocked
function makeGrid(W, H) {
  const tiles = new Uint8Array(W * H);
  const blocked = new Uint8Array(W * H);
  const setTile = (x, y, t, solid = false) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    tiles[y * W + x] = t;
    blocked[y * W + x] = solid ? 1 : 0;
  };
  const blockAt = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    blocked[y * W + x] = 1;
  };
  return { tiles, blocked, setTile, blockAt };
}

// ============ 长安城 ============
function buildChangAn() {
  const W = MAP_W, H = MAP_H;
  const { tiles, blocked, setTile, blockAt } = makeGrid(W, H);
  const idx = (x, y) => y * W + x;
  const decors = [];
  const fill = (x0, y0, x1, y1, t, solid = false) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setTile(x, y, t, solid);
  };
  const tileAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? -1 : tiles[y * W + x];

  // 1) 草地底
  tiles.fill(T_GRASS);

  // 2) 城墙环（厚 2：外圈垛口、内圈基座）
  for (let x = 0; x < W; x++) {
    setTile(x, 0, T_CROWN, true); setTile(x, 1, T_BASE, true);
    setTile(x, H - 2, T_BASE, true); setTile(x, H - 1, T_CROWN, true);
  }
  for (let y = 2; y < H - 2; y++) {
    setTile(0, y, T_CROWN, true); setTile(1, y, T_BASE, true);
    setTile(W - 2, y, T_BASE, true); setTile(W - 1, y, T_CROWN, true);
  }
  // 三门洞：南门明德门 x53-58；东门春明门 y44-47；西门金光门 y44-47
  for (let x = 53; x <= 58; x++) { setTile(x, H - 2, T_GATE); setTile(x, H - 1, T_GATE); }
  for (let y = 44; y <= 47; y++) {
    setTile(W - 2, y, T_GATE); setTile(W - 1, y, T_GATE);
    setTile(0, y, T_GATE); setTile(1, y, T_GATE);
  }

  // 3) 主干道：朱雀大街（x52-59，y22-85）+ 东西大街（y42-47，x2-109）
  fill(52, 22, 59, 85, T_STONE);
  fill(2, 42, 109, 47, T_STONE);

  // 4) 皇城（x42-69，y2-20）：御道铺地 + 朱红宫墙 + 南向朱雀门
  fill(43, 3, 68, 19, T_IMPERIAL);
  for (let x = 42; x <= 69; x++) { setTile(x, 2, T_REDWALL, true); setTile(x, 20, T_REDWALL, true); }
  for (let y = 2; y <= 20; y++) { setTile(42, y, T_REDWALL, true); setTile(69, y, T_REDWALL, true); }
  for (let x = 52; x <= 59; x++) setTile(x, 20, T_IMPERIAL, false); // 朱雀门门洞
  // 皇城前广场 / 东侧御街广场
  fill(42, 21, 69, 21, T_PLAZA);
  fill(60, 22, 69, 41, T_STONE);
  // 皇城西园（宫墙西侧绿地，y22-25 为广场）
  fill(42, 22, 51, 25, T_PLAZA);

  // 5) 清明渠：x70-71 自北向南，过东西大街处为石桥，南端于慈恩寺北隐入暗渠
  fill(70, 3, 71, 41, T_WATER, true);
  fill(70, 42, 71, 47, T_BRIDGE);
  fill(70, 48, 71, 51, T_WATER, true);
  fill(70, 2, 71, 2, T_STONE);
  fill(72, 2, 72, 41, T_STONE); // 渠东岸石径

  // 6) 东市地面：夯土市集 + 石板街巷
  fill(72, 7, 109, 41, T_MARKET);
  fill(72, 12, 109, 15, T_STONE);
  fill(72, 21, 109, 24, T_STONE);
  fill(72, 33, 109, 36, T_STONE);
  fill(72, 38, 109, 41, T_STONE);
  fill(78, 7, 79, 41, T_STONE);
  fill(86, 3, 87, 11, T_STONE);
  fill(94, 3, 95, 11, T_STONE);
  fill(101, 7, 102, 41, T_STONE);
  fill(77, 16, 78, 32, T_STONE);
  fill(84, 16, 85, 20, T_STONE);
  fill(100, 25, 101, 32, T_STONE);
  fill(108, 7, 109, 41, T_STONE);

  // 7) 西市地面：夯土市集 + 石板街巷
  fill(2, 7, 41, 41, T_MARKET);
  fill(2, 12, 41, 15, T_STONE);
  fill(2, 21, 41, 24, T_STONE);
  fill(2, 33, 41, 36, T_STONE);
  fill(2, 38, 41, 41, T_STONE);
  fill(11, 7, 12, 41, T_STONE);
  fill(20, 7, 21, 11, T_STONE);
  fill(28, 7, 29, 11, T_STONE);
  fill(9, 16, 10, 24, T_STONE);
  fill(17, 16, 18, 24, T_STONE);
  fill(24, 16, 25, 24, T_STONE);
  fill(32, 16, 33, 24, T_STONE);
  fill(2, 25, 4, 41, T_STONE);

  // 8) 南门内广场
  fill(45, 71, 66, 85, T_PLAZA);

  // 9) 西南坊市：石板街巷
  fill(3, 48, 51, 51, T_STONE);
  fill(3, 60, 51, 63, T_STONE);
  fill(3, 70, 51, 73, T_STONE);
  fill(15, 48, 16, 85, T_STONE);
  fill(27, 48, 28, 85, T_STONE);
  fill(39, 48, 40, 74, T_STONE);
  fill(48, 48, 49, 70, T_STONE);

  // 10) 东南：曲江园石径 / 慈恩寺广场 / 曲江池 / 湖心亭 / 画桥
  fill(60, 48, 61, 57, T_STONE);          // 曲江园入口小径
  fill(60, 56, 67, 57, T_STONE);          // 曲江园横径（通慈恩寺）
  fill(68, 52, 89, 68, T_PLAZA);          // 慈恩寺庭院
  fill(76, 48, 79, 51, T_STONE);          // 入寺御阶
  // 曲江池（椭圆水域，城内范围）
  const LCX = 100.5, LCY = 71.5, LRX = 8.2, LRY = 13.2;
  const inLake = (x, y) => {
    const dx = (x + 0.5 - LCX) / LRX, dy = (y + 0.5 - LCY) / LRY;
    return dx * dx + dy * dy <= 1;
  };
  const waterTiles = [];
  for (let y = 56; y <= 85; y++) {
    for (let x = 90; x <= 109; x++) {
      if (inLake(x, y)) { setTile(x, y, T_WATER, true); waterTiles.push([x, y]); }
    }
  }
  // 湖心岛（可与亭子相邻绕行）
  for (let y = 67; y <= 76; y++) {
    for (let x = 97; x <= 104; x++) {
      const dx = (x + 0.5 - 100.5) / 3.0, dy = (y + 0.5 - 71.8) / 3.6;
      if (dx * dx + dy * dy <= 1) setTile(x, y, T_PLAZA, false);
    }
  }
  // 池岸石砌（草地邻水处铺石）
  for (let y = 55; y <= 86; y++) {
    for (let x = 89; x <= 110; x++) {
      if (tileAt(x, y) !== T_GRASS) continue;
      let nearWater = false;
      for (let dy = -1; dy <= 1 && !nearWater; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (tileAt(x + dx, y + dy) === T_WATER) { nearWater = true; break; }
      }
      if (nearWater && tileAt(x, y) === T_GRASS) setTile(x, y, T_PLAZA, false);
    }
  }
  // 画桥（x92-98, y71-72）与环池石径
  fill(67, 71, 91, 72, T_STONE);
  fill(92, 71, 98, 72, T_BRIDGE);
  fill(77, 69, 78, 70, T_STONE);

  // 11) 建筑 / 比武台 footprint 阻挡（不改变其下地面铺装）
  for (const b of BUILDINGS) {
    for (let y = b.by; y < b.by + b.bh; y++) for (let x = b.bx; x < b.bx + b.bw; x++) blockAt(x, y);
  }
  for (let y = ARENA.by; y < ARENA.by + ARENA.bh; y++) for (let x = ARENA.bx; x < ARENA.bx + ARENA.bw; x++) blockAt(x, y);

  // 12) 装饰（阻挡型只置 blocked，不覆盖地面材质；花草/荷花/画舫/芦苇不阻挡）
  const D = [
    // —— 皇城庭院与门前 ——
    ['tree', 44, 4, { tree: 'pine' }], ['tree', 67, 4, { tree: 'pine' }],
    ['tree', 48, 12, { tree: 'pine' }], ['tree', 63, 12, { tree: 'pine' }],
    ['censer', 50, 18], ['stonelamp', 61, 18],
    ['lion', 50, 22], ['lion', 61, 22],
    // —— 西市 ——
    ['tree', 6, 4, { tree: 'locust' }], ['tree', 14, 4, { tree: 'willow' }], ['tree', 22, 4, { tree: 'locust' }],
    ['tree', 30, 4, { tree: 'willow' }], ['tree', 38, 4, { tree: 'locust' }],
    ['banner', 3, 11], ['banner', 12, 11],
    ['barrel', 3, 13], ['barrel', 3, 14], ['crate', 2, 14], ['crate', 2, 15],
    ['well', 38, 12],
    ['stall', 22, 28, { seed: 5 }], ['stall', 35, 28, { seed: 9 }], ['stall', 27, 39, { seed: 3 }],
    ['cart', 31, 34], ['crate', 20, 26], ['barrel', 21, 26], ['notice', 24, 26],
    ['lantern', 12, 12], ['lantern', 29, 12], ['lantern', 12, 21], ['lantern', 21, 21],
    ['lantern', 33, 21], ['lantern', 20, 33], ['lantern', 34, 33], ['lantern', 40, 37],
    ['tree', 40, 27, { tree: 'willow' }],
    // —— 东市 ——
    ['tree', 74, 4, { tree: 'locust' }], ['tree', 82, 4, { tree: 'willow' }], ['tree', 90, 4, { tree: 'locust' }],
    ['tree', 98, 4, { tree: 'willow' }], ['tree', 106, 4, { tree: 'locust' }],
    ['tree', 108, 8, { tree: 'willow' }],
    ['stall', 88, 28, { seed: 11 }], ['stall', 105, 28, { seed: 13 }], ['stall', 95, 39, { seed: 15 }],
    ['crate', 72, 11], ['crate', 72, 12], ['barrel', 72, 13], ['crate', 108, 23],
    ['notice', 87, 26],
    ['lantern', 78, 12], ['lantern', 86, 12], ['lantern', 94, 12], ['lantern', 102, 12],
    ['anvil', 77, 22], ['barrel', 72, 23],
    ['lantern', 79, 22], ['lantern', 86, 22], ['lantern', 102, 22],
    ['lantern', 78, 33], ['lantern', 102, 33], ['lantern', 87, 40], ['lantern', 98, 40],
    // —— 皇城东侧广场 · 清风茶楼 ——
    ['tree', 61, 24, { tree: 'willow' }], ['tree', 68, 25, { tree: 'locust' }],
    ['tree', 68, 37, { tree: 'willow' }], ['tree', 62, 40, { tree: 'peach' }],
    ['lantern', 60, 24], ['lantern', 60, 34], ['lantern', 60, 40], ['lantern', 68, 40],
    ['stonelamp', 61, 23],
    // —— 皇城西园 ——
    ['tree', 44, 29, { tree: 'willow' }], ['tree', 49, 34, { tree: 'locust' }], ['tree', 45, 39, { tree: 'willow' }],
    ['rockery', 48, 27], ['rockery', 43, 35], ['bamboo', 43, 30], ['bamboo', 48, 38],
    ['peony', 46, 32], ['stonelamp', 43, 25], ['stonelamp', 48, 24],
    // —— 朱雀大街两侧 ——
    ['lantern', 51, 26], ['lantern', 51, 33], ['lantern', 51, 39], ['lantern', 51, 54], ['lantern', 51, 61], ['lantern', 51, 68],
    ['tree', 51, 28, { tree: 'locust' }], ['tree', 50, 58, { tree: 'willow' }], ['tree', 50, 65, { tree: 'locust' }],
    ['lantern', 60, 27], ['lantern', 60, 35],
    // —— 西南：长信镖局 / 坊市 / 牡丹园 ——
    ['lion', 4, 61], ['lion', 13, 61],
    ['lantern', 4, 63], ['lantern', 14, 63], ['lantern', 29, 63], ['lantern', 38, 63], ['lantern', 47, 63],
    ['lantern', 4, 73], ['lantern', 14, 73], ['lantern', 29, 73], ['lantern', 47, 73],
    ['well', 49, 57],
    ['tree', 30, 58, { tree: 'willow' }], ['tree', 37, 58, { tree: 'locust' }], ['tree', 3, 57, { tree: 'willow' }],
    ['tree', 49, 52, { tree: 'locust' }], ['tree', 29, 52, { tree: 'locust' }],
    ['tree', 5, 77, { tree: 'peach' }], ['tree', 24, 82, { tree: 'willow' }], ['tree', 10, 84, { tree: 'peach' }], ['tree', 7, 76, { tree: 'peach' }],
    ['peony', 6, 79], ['peony', 10, 78], ['peony', 12, 82], ['peony', 5, 83], ['peony', 24, 79],
    ['stonelamp', 17, 77], ['stonelamp', 23, 78], ['stonelamp', 13, 84],
    ['rockery', 25, 77],
    ['tree', 29, 80, { tree: 'locust' }], ['tree', 45, 79, { tree: 'willow' }], ['tree', 36, 83, { tree: 'peach' }],
    // —— 东南：曲江园 ——
    ['tree', 64, 49, { tree: 'peach' }], ['tree', 66, 60, { tree: 'willow' }], ['tree', 62, 62, { tree: 'peach' }],
    ['tree', 60, 66, { tree: 'willow' }], ['tree', 66, 68, { tree: 'peach' }],
    ['tree', 68, 50, { tree: 'peach' }], ['tree', 72, 50, { tree: 'peach' }],
    ['rockery', 66, 62], ['rockery', 60, 59], ['bamboo', 65, 50], ['bamboo', 60, 68],
    ['stonelamp', 62, 58], ['stonelamp', 65, 64], ['peony', 63, 66], ['peony', 64, 68],
    // —— 慈恩寺庭院 ——
    ['tree', 70, 55, { tree: 'pine' }], ['tree', 88, 55, { tree: 'pine' }],
    ['tree', 69, 68, { tree: 'pine' }], ['tree', 88, 68, { tree: 'pine' }],
    ['censer', 84, 60], ['lion', 71, 60], ['lion', 78, 60],
    ['lantern', 69, 61], ['lantern', 88, 62], ['lantern', 69, 67],
    // —— 曲江池 ——
    ['tree', 91, 58, { tree: 'willow' }], ['tree', 91, 66, { tree: 'willow' }], ['tree', 91, 80, { tree: 'willow' }],
    ['tree', 105, 56, { tree: 'peach' }], ['tree', 108, 65, { tree: 'willow' }], ['tree', 97, 85, { tree: 'willow' }],
    ['reed', 92, 64], ['reed', 92, 77], ['reed', 107, 72], ['reed', 96, 84], ['reed', 104, 56],
    ['lotus', 94, 76], ['lotus', 106, 67], ['lotus', 99, 82], ['lotus', 98, 60], ['lotus', 103, 78],
    ['boat', 95, 62], ['boat', 104, 79, { flip: true }],
    // —— 南门广场 ——
    ['tree', 46, 72, { tree: 'willow' }], ['tree', 65, 72, { tree: 'locust' }],
    ['tree', 46, 84, { tree: 'willow' }], ['tree', 65, 84, { tree: 'locust' }],
    ['stall', 48, 74, { seed: 21 }], ['stall', 63, 74, { seed: 23 }], ['stall', 48, 81, { seed: 25 }],
    ['lantern', 50, 72], ['lantern', 61, 72], ['lantern', 50, 84], ['lantern', 61, 84],
    ['notice', 60, 77], ['crate', 49, 82], ['barrel', 62, 82],
    // —— 野花 / 湖石（不阻挡）——
    ['flower', 64, 59], ['flower', 67, 63], ['flower', 64, 67], ['flower', 43, 32], ['flower', 47, 35], ['flower', 49, 39],
    ['flower', 8, 80], ['flower', 22, 77], ['flower', 11, 84], ['flower', 28, 76], ['flower', 90, 63], ['flower', 90, 78],
    ['flower', 73, 52], ['flower', 88, 52],
    ['rock', 63, 60], ['rock', 66, 66], ['rock', 44, 33], ['rock', 50, 28], ['rock', 89, 70], ['rock', 74, 84],
  ];
  const NON_BLOCKING = new Set(['flower', 'rock', 'lotus', 'reed', 'boat']);
  for (const [kind, x, y, extra] of D) {
    decors.push({ kind, x, y, ...(extra || {}) });
    if (!NON_BLOCKING.has(kind)) blockAt(x, y);
  }

  // NPC（tile 坐标 → 像素）
  const npcs = CHANGAN_NPCS.map(n => ({ ...n, x: n.x * TILE, y: n.y * TILE }));

  return {
    id: 'changan', name: '长安城',
    groundDecors: [{ kind: 'compass', x: 56 * TILE, y: 76.5 * TILE }],
    w: W, h: H, tiles, blocked,
    buildings: BUILDINGS, arena: ARENA, decors,
    gates: GATES, palaceGate: PALACE_GATE, archways: ARCHWAYS,
    spawn: { x: 56 * TILE, y: 79.5 * TILE, dir: 'up' },
    petSpawn: { x: 58 * TILE, y: 80.5 * TILE },
    npcs,
    exits: [
      // 东门春明门 → 长安东郊（西口）
      { gate: 'east', x0: 108, y0: 44, x1: 111, y1: 47, to: 'east', sx: 3.5 * TILE, sy: 26.5 * TILE, sdir: 'right' },
      // 南门明德门 → 长安东郊（南口）
      { gate: 'south', x0: 53, y0: 86, x1: 58, y1: 87, to: 'east', sx: 30.5 * TILE, sy: 46.5 * TILE, sdir: 'up' },
      // 西门金光门 → 傲来国渡口
      { gate: 'west', x0: 0, y0: 44, x1: 1, y1: 47, to: 'aolai', sx: 6.5 * TILE, sy: 24.5 * TILE, sdir: 'right' },
    ],
    battleZones: null, monsterPool: null,
  };
}

// ============ 长安东郊 ============
function buildEastSuburb() {
  const W = EAST_W, H = EAST_H;
  const { tiles, blocked, setTile } = makeGrid(W, H);
  const decors = [];

  // 1) 草地底
  tiles.fill(T_GRASS);

  // 2) 边界密林（2 圈树墙，全部阻挡；外圈每格一棵树）
  for (let x = 0; x < W; x++) {
    for (const y of [0, 1, H - 2, H - 1]) {
      setTile(x, y, T_GRASS, true);
      decors.push({ kind: 'tree', x, y, tree: (x + y) % 2 ? 'willow' : 'locust' });
    }
  }
  for (let y = 2; y < H - 2; y++) {
    for (const x of [0, 1, W - 2, W - 1]) {
      setTile(x, y, T_GRASS, true);
      decors.push({ kind: 'tree', x, y, tree: (x + y) % 2 ? 'locust' : 'willow' });
    }
  }

  // 3) 西侧入口（通长安）：x0-1, y24-28 石板（树墙已铺，此处改铺石板并清除该处树 decor）
  for (let y = 24; y <= 28; y++) { setTile(0, y, T_GATE); setTile(1, y, T_GATE); }
  for (let i = decors.length - 1; i >= 0; i--) {
    const d = decors[i];
    if (d.x <= 1 && d.y >= 24 && d.y <= 28) decors.splice(i, 1);
  }

  // 4) 东西向石径（蜿蜒）
  const way = [[2, 26], [8, 27], [16, 26], [24, 24], [32, 23], [40, 21], [48, 20], [54, 19], [61, 19]];
  for (let i = 0; i < way.length - 1; i++) {
    const [ax, ay] = way[i], [bx, by] = way[i + 1];
    const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(ax + (bx - ax) * s / steps), y = Math.round(ay + (by - ay) * s / steps);
      setTile(x, y, T_STONE); setTile(x, y + 1, T_STONE);
    }
  }

  // 4.5) 南侧支径（通长安明德门）：x30-31 自石径向南穿过密林开口
  for (let y = 23; y <= 51; y++) {
    for (const x of [30, 31]) {
      setTile(x, y, y >= 49 ? T_GATE : T_STONE);
    }
  }
  for (let i = decors.length - 1; i >= 0; i--) {
    const d = decors[i];
    if (d.x >= 29 && d.x <= 32 && d.y >= 22) decors.splice(i, 1);
  }

  // 4.6) 东侧石径口（通江州城）：x62-63, y18-21 开门（树墙改铺石板并清 decor）
  for (let y = 18; y <= 21; y++) { setTile(62, y, T_GATE); setTile(63, y, T_GATE); }
  for (let i = decors.length - 1; i >= 0; i--) {
    const d = decors[i];
    if (d.x >= 60 && d.y >= 18 && d.y <= 21) decors.splice(i, 1);
  }

  // 5) 花草簇 / 石块 / 零散树（固定种子，避让石径）
  const rng = seeded(20260101);
  const onPath = (x, y) => tiles[y * W + x] === T_STONE;
  let placed = 0;
  while (placed < 34) {
    const x = 3 + Math.floor(rng() * (W - 7)), y = 3 + Math.floor(rng() * (H - 7));
    if (blocked[y * W + x] || onPath(x, y)) continue;
    decors.push({ kind: 'flower', x, y, seed: 1000 + x * 57 + y * 131 });
    placed++;
  }
  placed = 0;
  while (placed < 8) {
    const x = 3 + Math.floor(rng() * (W - 7)), y = 3 + Math.floor(rng() * (H - 7));
    if (blocked[y * W + x] || onPath(x, y)) continue;
    decors.push({ kind: 'rock', x, y, seed: 2000 + x * 61 + y * 97 });
    placed++;
  }
  placed = 0;
  while (placed < 18) {
    const x = 3 + Math.floor(rng() * (W - 7)), y = 3 + Math.floor(rng() * (H - 7));
    if (blocked[y * W + x] || onPath(x, y)) continue;
    decors.push({ kind: 'tree', x, y, tree: rng() < 0.5 ? 'willow' : 'locust' });
    setTile(x, y, T_GRASS, true);
    placed++;
  }

  // 6) v0.38.0 海眼（通东海龙宫）：东南洼地一泓深潭，潭心漩涡直下海底，踏入即入海；虾兵在潭东守着
  for (let y = 28; y <= 35; y++) for (let x = 42; x <= 50; x++) setTile(x, y, T_GRASS);
  for (let i = decors.length - 1; i >= 0; i--) {
    const d = decors[i];
    if (d.x >= 42 && d.x <= 50 && d.y >= 28 && d.y <= 35) decors.splice(i, 1);
  }
  for (let y = 30; y <= 34; y++) for (let x = 43; x <= 49; x++) {
    if (((x - 46) / 3.5) ** 2 + ((y - 32) / 2.5) ** 2 <= 1) setTile(x, y, T_WATER, true);
  }
  for (const [x, y] of [[45, 31], [46, 31], [45, 32], [46, 32]]) setTile(x, y, T_WATER);   // 潭心海眼：可踏入
  for (const [x, y] of [[45, 30], [46, 30]]) setTile(x, y, T_WATER);                        // 北岸留两格宽的入水口，人才走得进海眼
  decors.push({ kind: 'whirlpool', x: 45, y: 31 }, { kind: 'whirlpool', x: 46, y: 31 },
              { kind: 'whirlpool', x: 45, y: 32 }, { kind: 'whirlpool', x: 46, y: 32 });

  return {
    id: 'east', name: '长安东郊',
    w: W, h: H, tiles, blocked,
    buildings: [], arena: null, decors,
    gates: [], palaceGate: null, archways: [],
    spawn: { x: 3.5 * TILE, y: 26.5 * TILE, dir: 'right' },
    petSpawn: { x: 5 * TILE, y: 27.5 * TILE },
    npcs: EAST_NPCS.map(n => ({ ...n, x: n.x * TILE, y: n.y * TILE })),
    exits: [
      // 西侧入口 → 回长安（春明门内）
      { x0: 0, y0: 24, x1: 1, y1: 28, to: 'changan', sx: 106.5 * TILE, sy: 45.5 * TILE, sdir: 'left' },
      // 南侧支径口 → 回长安（明德门内广场）
      { x0: 30, y0: 49, x1: 31, y1: 51, to: 'changan', sx: 56.5 * TILE, sy: 84.5 * TILE, sdir: 'up' },
      // 东口石径 → 江州城（石桥入城）
      { x0: 62, y0: 18, x1: 63, y1: 21, to: 'jiangzhou', sx: 6.5 * TILE, sy: 26.5 * TILE, sdir: 'right' },
      // 东南海眼（潭心 2×2）→ 东海龙宫（蟹将身旁的海眼）
      { x0: 45, y0: 31, x1: 46, y1: 32, to: 'longgong', sx: 7.5 * TILE, sy: 26.5 * TILE, sdir: 'right' },
    ],
    // 遇敌区（整片野外）与怪物池
    battleZones: [{ x0: 8, y0: 4, x1: W - 9, y1: H - 6 }],
    monsterPool: EAST_POOL,
  };
}



/* ================= v0.17.0 花果山（东胜神洲·傲来国界） ================= */

function buildHuaguo() {
  const W = HUAGUO_W, H = HUAGUO_H;
  const { tiles, blocked, setTile } = makeGrid(W, H);
  const decors = [];

  // 1) 山岩底
  tiles.fill(T_ROCK);

  // 2) 边界山岩墙（2 圈，全阻挡）
  for (let x = 0; x < W; x++) {
    for (const y of [0, 1, H - 2, H - 1]) setTile(x, y, T_ROCK, true);
  }
  for (let y = 2; y < H - 2; y++) {
    for (const x of [0, 1, W - 2, W - 1]) setTile(x, y, T_ROCK, true);
  }

  // 3) 山径（黄土径，可通行）：西口 → 东行 → 北折上山 → 山顶平台
  const trail = (x0, y0, x1, y1) => {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) setTile(x, y, T_TRAIL);
    }
  };
  trail(2, 24, 14, 25);      // 西口东行
  trail(14, 20, 16, 25);     // 折北
  trail(14, 20, 26, 21);     // 山腰横径
  trail(26, 10, 27, 21);     // 主山道北上
  trail(24, 8, 40, 9);       // 山顶平台横径
  trail(24, 6, 40, 12);      // 山顶平台（水帘洞前）
  trail(34, 13, 35, 16);     // 平台南下探路小径

  // 4) 山腰草甸斑块（松林下的草地，可通行遇敌）
  const meadow = [[6, 28, 16, 36], [20, 30, 34, 40], [38, 24, 54, 34], [10, 40, 26, 48], [30, 42, 50, 50]];
  const mseed = seeded(777);
  for (const [x0, y0, x1, y1] of meadow) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        // 边界两格概率退化为山岩——草甸边缘锯齿化，去生硬直线
        const dEdge = Math.min(x - x0, x1 - x, y - y0, y1 - y);
        const p = dEdge === 0 ? 0.48 : dEdge === 1 ? 0.24 : 0.06;
        if (mseed() < p) continue;
        setTile(x, y, T_GRASS);
      }
    }
  }
  // 草甸间散布裸岩（阻挡）
  const rocks = [[18, 28], [19, 33], [25, 36], [36, 38], [44, 26], [48, 30], [8, 44], [14, 46], [33, 46], [46, 44], [40, 18], [46, 16], [30, 28]];
  for (const [x, y] of rocks) { setTile(x, y, T_ROCK, true); decors.push({ kind: 'boulder', x, y }); }

  // 5) 水帘洞（山顶北缘：洞口黑洞 + 两侧石壁，全阻挡，仅洞前平台可站）
  for (let x = 30; x <= 39; x++) setTile(x, 5, T_ROCK, true);
  for (let x = 31; x <= 38; x++) { setTile(x, 6, T_ROCK, true); decors.push({ kind: 'cave', x, y: 6 }); }
  setTile(33, 7, T_ROCK, true); setTile(36, 7, T_ROCK, true);

  // 6) 蟠桃林（平台两侧 + 山腰，阻挡）
  const peach = [[22, 7], [25, 6], [28, 7], [42, 6], [44, 8], [41, 11], [20, 12], [18, 15], [47, 12], [49, 20], [12, 21], [22, 18]];
  for (const [x, y] of peach) { setTile(x, y, T_ROCK, true); decors.push({ kind: 'tree', x, y, tree: 'peach' }); }

  // 7) 松林（草甸内点缀，阻挡）
  const pines = [[8, 30], [11, 34], [15, 31], [23, 33], [27, 38], [31, 44], [40, 28], [45, 32], [50, 26], [52, 33], [18, 43], [24, 47], [36, 30], [42, 46], [55, 30], [55, 40]];
  for (const [x, y] of pines) { setTile(x, y, T_GRASS, true); decors.push({ kind: 'tree', x, y, tree: 'pine' }); }

  // 8) 山泉（山腰小水潭，阻挡）
  for (let x = 44; x <= 46; x++) for (let y = 40; y <= 41; y++) setTile(x, y, T_WATER, true);

  // 9) 西侧入口（通傲来国东岙）：x0-1, y24-28 山径
  for (let y = 24; y <= 28; y++) setTile(0, y, T_TRAIL), setTile(1, y, T_TRAIL);

  // 10) NPC
  const npcs = HUAGUO_NPCS.map(n => ({ ...n, x: n.x * TILE, y: n.y * TILE }));

  // 装饰位兜底阻挡（桃树/松树/岩已设；cave 已阻挡）
  return {
    id: 'huaguo', name: '花果山',
    w: W, h: H, tiles, blocked,
    buildings: [], arena: null, decors,
    groundDecors: [], gates: [],
    exits: [
      // 西口 → 傲来国东岙栈桥
      { x0: 0, y0: 24, x1: 1, y1: 28, to: 'aolai', sx: 60.5 * TILE, sy: 26.5 * TILE, sdir: 'left' },
    ],
    npcs,
    spawn: { x: 3.5 * TILE, y: 26.5 * TILE, dir: 'right' },
    petSpawn: { x: 5 * TILE, y: 27.5 * TILE },
    battleZones: [{ x0: 4, y0: 16, x1: 57, y1: 50 }],
    monsterPool: HUAGUO_POOL,
  };
}

export function buildWorld(mapId = 'changan') {
  if (mapId === 'east') return buildEastSuburb();
  if (mapId === 'aolai') return buildAolai();
  if (mapId === 'huaguo') return buildHuaguo();
  if (mapId === 'jiangzhou') return buildJiangzhou();
  if (mapId === 'longgong') return buildLonggong();
  return buildChangAn();
}

export function isBlocked(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h) return true;
  return world.blocked[ty * world.w + tx] === 1;
}

// 命中传送门：返回目标 {to, sx, sy} 或 null
export function exitAt(world, tx, ty) {
  for (const e of world.exits || []) {
    if (tx >= e.x0 && tx <= e.x1 && ty >= e.y0 && ty <= e.y1) return e;
  }
  return null;
}

// 命中遇敌区
export function inBattleZone(world, tx, ty) {
  for (const z of world.battleZones || []) {
    if (tx >= z.x0 && tx <= z.x1 && ty >= z.y0 && ty <= z.y1) return z;
  }
  return null;
}

// 怪物池权重抽取（rng() 返回 [0,1)）
export function rollEncounter(pool, rng) {
  const total = pool.reduce((s, m) => s + m.w, 0);
  const pick = () => {
    let v = rng() * total;
    for (const m of pool) { v -= m.w; if (v < 0) return m; }
    return pool[0];
  };
  const count = rng() < 0.35 ? 2 : 1;
  const out = [];
  for (let i = 0; i < count; i++) {
    const m = pick();
    out.push({ id: m.id, lv: m.lv + (rng() < 0.3 ? 1 : 0) });
  }
  return out;
}

/** 世界缩略图（小地图用）：1 tile = 1px */
export function worldMinimapColors(world) {
  const out = new Array(world.w * world.h);
  const bs = (world.buildings || []).concat(world.arena ? [world.arena] : []);
  for (let y = 0; y < world.h; y++) {
    for (let x = 0; x < world.w; x++) {
      const t = world.tiles[y * world.w + x];
      const b = bs.find(b => x >= b.bx && x < b.bx + b.bw && y >= b.by && y < b.by + b.bh);
      if (b) { out[y * world.w + x] = PAL.mapBuilding; continue; }
      let c;
      switch (t) {
        case T_STONE: case T_GATE: c = PAL.mapRoad; break;
        case T_PLAZA: c = PAL.mapPlaza; break;
        case T_IMPERIAL: c = PAL.mapImperial; break;
        case T_MARKET: c = PAL.mapMarket; break;
        case T_BRIDGE: c = PAL.mapBridge; break;
        case T_WATER: c = PAL.mapWater; break;
        case T_REDWALL: c = PAL.mapRedWall; break;
        case T_SAND: c = PAL.mapSand; break;
        case T_SANDROAD: c = PAL.mapRoad; break;
        case T_ROCK: c = '#6e6252'; break;
        case T_TRAIL: c = '#a08a62'; break;
        case T_SEABED: c = '#3f6f72'; break;
        case T_PEARL: c = '#9cc4c0'; break;
        case T_CORAL: c = '#7c3a4c'; break;
        case T_WALL: case T_CROWN: case T_BASE: c = PAL.mapWall; break;
        case T_GRASS: default: c = PAL.mapBg;
      }
      out[y * world.w + x] = c;
    }
  }
  for (const d of world.decors) {
    if (d.kind === 'tree') out[d.y * world.w + d.x] = '#3a5a28';
    else if (d.kind === 'rock') out[d.y * world.w + d.x] = '#7a7a72';
    else if (d.kind === 'coral') out[d.y * world.w + d.x] = '#c8606c';
    else if (d.kind === 'seaweed') out[d.y * world.w + d.x] = '#2e7a5c';
  }
  return out;
}

/* ================= v0.12.0 傲来国（海滨渔村） ================= */

export const AOLAI_W = 64, AOLAI_H = 52;
export const T_SAND = 12, T_SANDROAD = 13;
export const HUAGUO_W = 64, HUAGUO_H = 56;
export const T_ROCK = 14, T_TRAIL = 15;
// v0.38.0 东海龙宫：海床沙地（可行走）/ 水晶宫珠玉地 / 珊瑚礁壁（阻挡）
export const T_SEABED = 16, T_PEARL = 17, T_CORAL = 18;
MAPS.aolai  = { id: 'aolai',  name: '傲来国', w: AOLAI_W,  h: AOLAI_H  };
MAPS.huaguo = { id: 'huaguo', name: '花果山', w: HUAGUO_W, h: HUAGUO_H };

export const HUAGUO_POOL = [
  { id: 'monkey', w: 5, lv: 5 },
  { id: 'stoneMonkey', w: 3, lv: 6 },
  { id: 'shanxiao', w: 2, lv: 5 },
  { id: 'spider', w: 2, lv: 6 },
];

// 花果山 NPC（猢狲伯开店；美猴王之影 BOSS 挑战）
export const HUAGUO_NPCS = [
  { name: '老猴贩·猢狲伯', tag: '猴贩', skin: 'vendor', x: 14.5, y: 24.5, dir: 'down', shop: 'mountain',
    dialog: ['哎呦客人！花果山的宝贝可多咧——猴王同款的紫金行头，识货的才配！',
             '寒铁重剑、猴王战甲……都是美猴王当年用剩的，便宜卖你！'] },
  { name: '猴群斥候·小溜', skin: 'escort', x: 30.5, y: 22.5, dir: 'down',
    dialog: ['吱吱！山顶水帘洞有位大王的影子，可凶了！',
             '没一身好行头千万别上去——俺们猴族的架，可不是好打的！'] },
  { name: '美猴王之影', tag: '猴王', skin: 'guard', x: 34.5, y: 8.5, dir: 'down', boss: 'monkeyKing',
    dialog: ['（一道金光人影盘坐洞前）吾乃花果山美猴王之影……',
             '（睁眼）小小凡人，也敢窥我水帘洞？接俺老孙一棒！'] },
]

export const AOLAI_POOL = [
  { id: 'seaWorm', w: 5, lv: 2 },
  { id: 'toad',    w: 4, lv: 3 },
  { id: 'turtle',  w: 3, lv: 4 },
];

// 传送航线（车夫/船夫付费传送；spawn 为到达点）
export const TRAVEL_ROUTES = [
  { id: 'toAolai',   from: 'changan', npc: '车夫·赵长运', to: 'aolai',   cost: 20,
    where: '西市', mode: '车', arrive: '傲来国渡口', short: '车夫',
    intro: '牛车吱呀碾过官道，海风扑面——换乘海船，直达傲来国渡口。',
    spawn: { x: 12.5 * TILE, y: 24.5 * TILE, dir: 'right' } },
  { id: 'toChangan', from: 'aolai',   npc: '船夫·海叔',   to: 'changan', cost: 20,
    where: '渡口', mode: '船', arrive: '长安城西市', short: '船夫',
    intro: '海船破浪西行，靠岸后换牛车，回到长安西门车马行。',
    spawn: { x: 10.5 * TILE, y: 52.5 * TILE, dir: 'down' } },
  { id: 'toJiangzhou', from: 'changan', npc: '东市车夫',   to: 'jiangzhou', cost: 40,
    where: '东市', mode: '车', arrive: '江州城西门', short: '车夫',
    intro: '马车沿官道南行，渡石桥、过驿亭，烟雨中的江州城渐入眼帘。',
    spawn: { x: 6.5 * TILE, y: 26.5 * TILE, dir: 'right' } },
  { id: 'toChanganEast', from: 'jiangzhou', npc: '江州驿·马快脚', to: 'changan', cost: 40,
    where: '西门', mode: '车', arrive: '长安城东市', short: '江州驿',
    intro: '快马加鞭北上，半日便回长安东市车马行。',
    spawn: { x: 101.5 * TILE, y: 37.5 * TILE, dir: 'down' } },
  // v0.38.0 海眼传送（虾兵 / 蟹将引路，分文不取；海眼本身也可直接踏入）
  { id: 'toLonggong', from: 'east', npc: '虾兵', to: 'longgong', cost: 0,
    where: '东南海眼', mode: '传送', arrive: '东海龙宫·海眼', short: '虾兵', confirmLabel: '入 海', freeText: '虾兵吹螺引路，分文不取',
    intro: '虾兵吹响海螺，一道水光把你裹住——脚下一沉，已立在水晶宫门前的海床上。',
    spawn: { x: 7.5 * TILE, y: 26.5 * TILE, dir: 'right' } },
  { id: 'toEastFromLonggong', from: 'longgong', npc: '蟹将', to: 'east', cost: 0,
    where: '海眼', mode: '传送', arrive: '长安东郊·东南海眼', short: '蟹将', freeText: '蟹将引路，分文不取',
    intro: '蟹将双钳一合，水光冲天——眨眼间你已站在长安城东那泓深潭的北岸。',
    spawn: { x: 46.5 * TILE, y: 28.5 * TILE, dir: 'down' } },
];

export function routeForNpc(name) {
  return TRAVEL_ROUTES.find(r => r.npc === name) || null;
}

// 传送结算（纯逻辑可测）：银两不足拒绝，足够则扣款
export function resolveTravel(hero, route) {
  if (!route) return { ok: false, msg: '没有这条航线。' };
  if (hero.gold < route.cost) return { ok: false, msg: `盘缠不够，坐${route.mode || '车'}去${(MAPS[route.to] && MAPS[route.to].name) || route.to}要 ${route.cost} 文。` };
  if (route.cost > 0) {
    hero.gold -= route.cost;
    return { ok: true, msg: `付了 ${route.cost} 文船资。` };
  }
  return { ok: true, msg: route.freeMsg || `${route.npc}引路，分文不取。` };   // 海眼传送：不收钱
}

const AO_LAI_NPCS = [
  { name: '船夫·海叔', tag: '船夫·长安', skin: 'escort', x: 6.2, y: 24.8, dir: 'right', quest: 'toadPatrol', travel: true,
    dialog: ['俺在这渡口撑了三十年船，海里的门道都懂。',
             '花果山脚的蛤蟆精越来越凶，船客都不敢走了。少侠若能收拾它，俺请你坐头排！'] },
  { name: '鱼贩·阿螺', tag: '鱼贩', skin: 'vendor', x: 20.5, y: 27.5, dir: 'down', quest: 'seaWormHunt',
    dialog: '鲜鱼嘞——傲来刚上岸的海货！',
    dialog2: null },
  { name: '渔翁·老欧', skin: 'smith', x: 25.5, y: 18.5, dir: 'down',
    dialog: ['日出撒网，日落收帆，渔家的日子就这么过。',
             '沙滩上那些海毛虫看着肉乎乎，咬人可疼了，少侠走路留神。'] },
];

function buildAolai() {
  const W = AOLAI_W, H = AOLAI_H;
  const { tiles, blocked, setTile } = makeGrid(W, H);
  const decors = [];

  // 1) 沙洲底
  tiles.fill(T_SAND);

  // 2) 四周海域（2 圈，阻挡）
  for (let x = 0; x < W; x++) {
    for (const y of [0, 1, H - 2, H - 1]) setTile(x, y, T_WATER, true);
  }
  for (let y = 2; y < H - 2; y++) {
    for (const x of [0, 1, W - 2, W - 1]) setTile(x, y, T_WATER, true);
  }
  // 海浪装饰（沙滩近水侧留白，水内浪花由 tile 渲染处理）

  // 3) 西侧渡口：水圈开口 + 栈桥 + 平台
  for (let y = 23; y <= 26; y++) {
    for (let x = 0; x <= 3; x++) setTile(x, y, T_BRIDGE);   // 栈桥（入海段）
  }
  for (let y = 22; y <= 27; y++) {
    for (let x = 4; x <= 8; x++) setTile(x, y, T_SANDROAD);    // 渡口平台（石板）
  }
  // 栈桥接渔村小径
  for (let y = 24; y <= 25; y++) {
    for (let x = 9; x <= 17; x++) setTile(x, y, T_SANDROAD);
  }

  // 4) 渔村路网：主竖路 + 横路（石板）
  for (let y = 10; y <= 42; y++) { setTile(18, y, T_SANDROAD); setTile(19, y, T_SANDROAD); }
  for (let x = 9; x <= 34; x++) { setTile(x, 21, T_SANDROAD); setTile(x, 22, T_SANDROAD); }
  for (let x = 9; x <= 33; x++) { setTile(x, 33, T_SANDROAD); }
  for (let y = 12; y <= 20; y++) { setTile(26, y, T_SANDROAD); setTile(27, y, T_SANDROAD); }

  // 5) 渔村建筑
  const BUILDINGS_AO = [
    { id: 'ao_inn',   name: '归航客栈', sign: '归航客栈', bx: 10, by: 13, bw: 7, bh: 5, roofH: 12 },
    { id: 'ao_fish',  name: '顺记鱼行', sign: '顺记鱼行', bx: 10, by: 26, bw: 6, bh: 4, roofH: 10 },
    { id: 'ao_dock',  name: '船坞工坊', sign: '船坞工坊', bx: 10, by: 35, bw: 7, bh: 4, roofH: 10 },
    { id: 'ao_house', name: '渔家小屋', sign: '',         bx: 28, by: 13, bw: 5, bh: 4, roofH: 10 },
  ];
  for (const b of BUILDINGS_AO) {
    for (let y = b.by; y < b.by + b.bh; y++) {
      for (let x = b.bx; x < b.bx + b.bw; x++) setTile(x, y, T_SAND, true);
    }
  }

  // 6) 渔村装饰：井/鱼摊/货摊/椰树点缀
  decors.push({ kind: 'well', x: 15, y: 20 });
  decors.push({ kind: 'stall', x: 21, y: 27 });
  decors.push({ kind: 'stall', x: 16, y: 35 });
  decors.push({ kind: 'lantern', x: 8, y: 20 });
  decors.push({ kind: 'lantern', x: 8, y: 29 });
  // 渡口椰树
  for (const [px, py] of [[10, 12], [12, 40], [24, 43], [33, 12]]) {
    decors.push({ kind: 'palm', x: px, y: py });
    setTile(px, py, T_SAND, true);
  }

  // 7) 东部椰林（怪物区）：密植椰树 + 行走空隙
  for (let y = 6; y <= 44; y++) {
    for (let x = 36; x <= 58; x++) {
      if ((x * 7 + y * 13) % 5 === 0 || (x + y * 3) % 7 === 0) {
        decors.push({ kind: 'palm', x, y });
        setTile(x, y, T_SAND, true);
      }
    }
  }
  // 椰林边圈加密（区块感）
  for (let x = 60; x <= 61; x++) {
    for (let y = 4; y <= 47; y++) { decors.push({ kind: 'palm', x, y }); setTile(x, y, T_SAND, true); }
  }
  for (let y = 4; y <= 5; y++) {
    for (let x = 34; x <= 61; x++) { decors.push({ kind: 'palm', x, y }); setTile(x, y, T_SAND, true); }
  }

  // 8) 出生点（渡口平台）
  const spawn = { x: 12.5 * TILE, y: 24.5 * TILE, dir: 'right' };
  const petSpawn = { x: 14.5 * TILE, y: 25.5 * TILE };

  // 东岙栈桥（通花果山）：边界水 y24-28 改铺木桥并清除该处椰树
  for (let y = 24; y <= 28; y++) { setTile(62, y, T_BRIDGE); setTile(63, y, T_BRIDGE); }
  // 栈桥西侧引道：清开椰林边圈（x60-61 原为加密椰树阻挡格），从村东沙地一路接上桥头
  for (let y = 23; y <= 29; y++) { setTile(60, y, T_SANDROAD); setTile(61, y, T_SANDROAD); }
  for (let i = decors.length - 1; i >= 0; i--) {
    const d = decors[i];
    if (d.x >= 60 && d.y >= 23 && d.y <= 29) decors.splice(i, 1);
  }

  // 装饰位覆盖防踩（椰树/井/摊所在 tile 已在铺时设阻挡；再统一兜底）
  for (const d of decors) {
    if (d.kind === 'flower' || d.kind === 'rock') continue;
    if (tiles[d.y * W + d.x] === T_SAND) setTile(d.x, d.y, T_SAND, true);
  }

  // 漂木×3：靠岸沙地自动择址（确定性扫描，避让已有装饰与路面）
  {
    const tid = (tx, ty) => tiles[ty * W + tx];
    const taken = new Set(decors.map(d => d.x + ',' + d.y));
    const cands = [];
    for (let y = 3; y < H - 3; y++) for (let x = 2; x < W - 3; x++) {
      if (tid(x, y) === T_SAND && !blocked[y * W + x] && !taken.has(x + ',' + y)) {
        const nearWater = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dy]) => tid(x + dx, y + dy) === T_WATER);
        if (nearWater) cands.push([x, y]);
      }
    }
    [0.12, 0.45, 0.8].forEach((f, i) => {
      const c = cands[Math.floor(cands.length * f)];
      if (c) decors.push({ kind: 'driftwood', x: c[0], y: c[1], v: i });
    });
  }

  return {
    id: 'aolai', name: '傲来国',
    w: W, h: H, tiles, blocked,
    buildings: BUILDINGS_AO, arena: null, decors,
    groundDecors: [], gates: [],
    exits: [
      // 东岙栈桥 → 花果山（西侧山脚入口）
      { x0: 62, y0: 24, x1: 63, y1: 28, to: 'huaguo', sx: 3.5 * TILE, sy: 26.5 * TILE, sdir: 'right' },
      // 西渡口栈桥 → 长安金光门内
      { x0: 0, y0: 23, x1: 1, y1: 26, to: 'changan', sx: 3.5 * TILE, sy: 45.5 * TILE, sdir: 'right' },
    ],
    npcs: AO_LAI_NPCS.map(n => ({ ...n, x: n.x * TILE, y: n.y * TILE })),
    spawn, petSpawn,
    battleZones: [{ x0: 34, x1: 59, y0: 6, y1: 45 }],
    monsterPool: AOLAI_POOL,
  };
}

/* ================= v0.32.0 江州城（烟雨江南 · 水城苇荡） ================= */

export const JIANGZHOU_W = 72, JIANGZHOU_H = 52;
MAPS.jiangzhou = { id: 'jiangzhou', name: '江州城', w: JIANGZHOU_W, h: JIANGZHOU_H };

// 城东苇荡的怪物池（比花果山再高一档，西行路上的新猎场）
export const JIANGZHOU_POOL = [
  { id: 'toad',     w: 4, lv: 6 },
  { id: 'turtle',   w: 4, lv: 7 },
  { id: 'spider',   w: 3, lv: 7 },
  { id: 'shanxiao', w: 2, lv: 8 },
];

// 江州城 NPC：客栈 / 药铺 / 驿使 / 捕头 / 渔婆 / 说书 / 绣娘 / 船家
export const JIANGZHOU_NPCS = [
  { name: '江州客栈·柳掌柜', tag: '客栈', skin: 'merchant', x: 8.5, y: 10.5, dir: 'down', inn: true,
    dialog: ['客官打尖还是住店？江州客栈临水而建，夜里有橹声伴你入眠。',
             '上楼歇一夜，气血法力都回满；被妖物打败了，伙计也会把你抬回来。'] },
  { name: '仁和堂·沈药师', tag: '仁和堂', skin: 'doctor', x: 7.5, y: 17.5, dir: 'down', shop: 'jiangzhou',
    dialog: ['仁和堂的药材，江州城里数第一。金创药、回魔丹都比别处便宜一文。',
             '苇荡里蛤蟆精、老鼋横行，伤着了可不划算，出门多带两瓶。'] },
  { name: '江州驿·马快脚', tag: '驿车·长安', skin: 'escort', x: 8.5, y: 26.5, dir: 'right', travel: true,
    dialog: ['江州驿的快马，一日千里！回长安东市，四十文一程。',
             '城西石桥出去是往东郊的大路；城东石桥那头，便是苇荡。'] },
  { name: '江州捕头·雷震', tag: '捕头', skin: 'guard', x: 30.5, y: 9.5, dir: 'down', quest: 'jzToad',
    dialog: ['江州城近来水患不止，城东苇荡的蛤蟆精聚众成精，扰得渔船不敢出港。',
             '少侠若能除去三只蛤蟆精，府衙的赏格绝不含糊！'] },
  { name: '渔婆·阿萍', tag: '渔婆', skin: 'lady', x: 24.5, y: 30.5, dir: 'left', quest: 'jzTurtle',
    dialog: ['老身打了一辈子鱼，苇荡里那些老鼋如今已成精作怪，翻船伤人。',
             '少侠若肯替老身收拾两只老鼋，婆婆把压箱底的谢仪都给你。'] },
  { name: '说书先生·陆半仙', skin: 'scholar', x: 26.5, y: 27.5, dir: 'down',
    dialog: ['说书说书，江州烟雨最销魂！少侠可要听一段『江水滔滔』？',
             '听闻洪州城的驿路也在修了，日后江州往南又是一番光景。'] },
  { name: '绣娘·苏三娘', skin: 'lady', x: 15.5, y: 25.5, dir: 'down',
    dialog: ['江州锦绣甲天下，一针一线都是水乡的纹样。',
             '公子瞧这方丝帕，绣的可就是城东那座石桥呢。'] },
  { name: '渡头船家·老周', skin: 'boatman', x: 44.5, y: 26.5, dir: 'left',
    dialog: ['苇荡水深，船往南去可到洪州。眼下没船，少侠且等等。',
             '芦苇里蛤蟆精多得是，走夜路可得留神脚下。'] },
];

// 各地 NPC 数据表（tile 坐标；舆图要人标注按地图取表，东郊野外只有守海眼的虾兵）
export function npcsOfMap(mapId) {
  if (mapId === 'changan') return CHANGAN_NPCS;
  if (mapId === 'east') return EAST_NPCS;
  if (mapId === 'aolai') return AO_LAI_NPCS;
  if (mapId === 'huaguo') return HUAGUO_NPCS;
  if (mapId === 'jiangzhou') return JIANGZHOU_NPCS;
  if (mapId === 'longgong') return LONGGONG_NPCS;
  return [];
}

function buildJiangzhou() {
  const W = JIANGZHOU_W, H = JIANGZHOU_H;
  const { tiles, blocked, setTile, blockAt } = makeGrid(W, H);
  const decors = [];
  const fill = (x0, y0, x1, y1, t, solid = false) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setTile(x, y, t, solid);
  };

  // 1) 草地底（城外苇荡）→ 城内石板（x2-39）→ 城东水道（x40-42）
  tiles.fill(T_GRASS);
  fill(2, 2, 39, 49, T_STONE);
  fill(40, 2, 42, 49, T_WATER, true);

  // 2) 外围江水（2 圈，阻挡）
  fill(0, 0, W - 1, 1, T_WATER, true);
  fill(0, H - 2, W - 1, H - 1, T_WATER, true);
  fill(0, 1, 1, H - 2, T_WATER, true);
  fill(W - 2, 1, W - 1, H - 2, T_WATER, true);

  // 3) 西侧石桥（通长安东郊）：外圈开口铺桥；城东水道上的两座石桥 + 东岸桥头石径
  fill(0, 24, 1, 27, T_BRIDGE);
  fill(40, 22, 42, 23, T_BRIDGE);
  fill(40, 36, 42, 37, T_BRIDGE);
  fill(43, 21, 45, 24, T_STONE);
  fill(43, 35, 45, 38, T_STONE);
  // 西岸柳岸（草地，桥头处仍铺石）：x37-39 全线
  fill(37, 2, 39, 49, T_GRASS);
  fill(37, 22, 39, 23, T_STONE);
  fill(37, 36, 39, 37, T_STONE);

  // 4) 中央广场与市集（城内）
  fill(20, 19, 33, 29, T_PLAZA);
  fill(6, 32, 18, 41, T_MARKET);

  // 5) 城外苇荡的水塘（一大一小两片椭圆水面）
  const pond = (cx, cy, rx, ry) => {
    for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) setTile(x, y, T_WATER, true);
    }
  };
  pond(58, 30, 7, 5);
  pond(55, 10, 5, 3);

  // 6) 城内建筑（footprint 阻挡）
  const BUILDINGS_JZ = [
    { id: 'jz_inn',      name: '江州客栈', sign: '江州客栈', bx: 5,  by: 5,  bw: 7, bh: 4, roofH: 12, art: 'inn' },
    { id: 'jz_temple',   name: '金山寺',   sign: '金山寺',   bx: 15, by: 4,  bw: 8, bh: 4, roofH: 14, art: 'temple' },
    { id: 'jz_yamen',    name: '江州府衙', sign: '江州府衙', bx: 27, by: 4,  bw: 8, bh: 5, roofH: 12, art: 'yamen' },
    { id: 'jz_med',      name: '仁和堂',   sign: '仁和堂',   bx: 5,  by: 13, bw: 6, bh: 4, roofH: 12 },
    { id: 'jz_silk',     name: '锦绣绸庄', sign: '锦绣绸庄', bx: 13, by: 13, bw: 6, bh: 4, roofH: 12, tiers: 2 },
    { id: 'jz_house_a',  name: '民居',     sign: '',         bx: 3,  by: 21, bw: 5, bh: 4, roofH: 10 },
    { id: 'jz_tea',      name: '望江楼',   sign: '望江楼',   bx: 23, by: 22, bw: 6, bh: 4, roofH: 12, tiers: 2 },
    { id: 'jz_house_b',  name: '民居',     sign: '',         bx: 4,  by: 43, bw: 6, bh: 4, roofH: 10 },
    { id: 'jz_house_c',  name: '民居',     sign: '',         bx: 13, by: 43, bw: 6, bh: 4, roofH: 10 },
    { id: 'jz_house_d',  name: '民居',     sign: '',         bx: 23, by: 36, bw: 6, bh: 4, roofH: 10 },
    { id: 'jz_house_e',  name: '民居',     sign: '',         bx: 30, by: 36, bw: 5, bh: 4, roofH: 10 },
    { id: 'jz_pavilion', name: '望江亭',   sign: '',         bx: 33, by: 43, bw: 3, bh: 3, roofH: 10, art: 'pavilion' },
    { id: 'jz_store',    name: '江州货栈', sign: '江州货栈', bx: 23, by: 43, bw: 6, bh: 4, roofH: 12 },
  ];
  for (const b of BUILDINGS_JZ) {
    for (let y = b.by; y < b.by + b.bh; y++) for (let x = b.bx; x < b.bx + b.bw; x++) setTile(x, y, T_STONE, true);
  }

  // 7) 城内装饰：柳岸垂柳 / 广场灯 / 市集摊 / 店铺前什物
  const D = [
    // 柳岸（x37-39 草地，避让两座石桥与桥头）
    ['tree', 38, 5, { tree: 'willow' }], ['tree', 38, 10, { tree: 'willow' }], ['tree', 38, 15, { tree: 'willow' }],
    ['tree', 38, 27, { tree: 'willow' }], ['tree', 38, 31, { tree: 'willow' }], ['tree', 38, 41, { tree: 'willow' }],
    ['tree', 38, 45, { tree: 'willow' }], ['tree', 36, 14, { tree: 'willow' }], ['tree', 36, 33, { tree: 'willow' }],
    ['reed', 37, 17], ['reed', 39, 20], ['reed', 37, 30], ['reed', 39, 40],
    // 广场：灯柱 / 石灯 / 花 / 告示
    ['lantern', 21, 20], ['lantern', 32, 20], ['lantern', 21, 28], ['lantern', 32, 28],
    ['stonelamp', 24, 21], ['stonelamp', 29, 21], ['stonelamp', 24, 26], ['stonelamp', 29, 26],
    ['notice', 22, 25], ['well', 31, 24],
    ['flower', 21, 22], ['flower', 22, 24], ['flower', 31, 21], ['flower', 32, 26],
    // 客栈与寺前
    ['banner', 4, 9], ['barrel', 12, 9], ['crate', 4, 10], ['lantern', 6, 9], ['lantern', 11, 9],
    ['censer', 18, 8], ['tree', 14, 5, { tree: 'pine' }], ['tree', 23, 4, { tree: 'pine' }],
    ['stonelamp', 16, 8], ['stonelamp', 22, 8],
    // 府衙
    ['lion', 26, 9], ['lion', 35, 9], ['lantern', 28, 9], ['lantern', 33, 9], ['banner', 35, 5],
    // 仁和堂 / 绸庄
    ['lantern', 5, 17], ['lantern', 10, 17], ['lantern', 13, 17], ['lantern', 18, 17],
    ['barrel', 11, 13], ['crate', 19, 15], ['stall', 12, 19, { seed: 31 }],
    // 市集（x6-18, y32-41）
    ['stall', 8, 34, { seed: 33 }], ['stall', 12, 36, { seed: 35 }], ['stall', 15, 34, { seed: 37 }],
    ['stall', 9, 39, { seed: 39 }], ['stall', 15, 40, { seed: 41 }],
    ['cart', 7, 37], ['crate', 17, 33], ['barrel', 17, 34], ['barrel', 6, 40], ['crate', 11, 32], ['notice', 16, 38],
    ['lantern', 6, 32], ['lantern', 18, 32], ['lantern', 6, 41], ['lantern', 18, 41],
    // 南侧民居 / 望江亭 / 货栈
    ['lantern', 4, 42], ['lantern', 10, 46], ['lantern', 13, 42], ['lantern', 19, 46],
    ['tree', 20, 44, { tree: 'peach' }], ['tree', 29, 40, { tree: 'locust' }], ['tree', 11, 47, { tree: 'willow' }],
    ['well', 21, 40], ['stall', 30, 47, { seed: 43 }], ['cart', 35, 41],
    ['barrel', 22, 46], ['crate', 30, 43],
    ['flower', 2, 47], ['flower', 21, 33], ['flower', 35, 22], ['flower', 3, 15],
    // 东岸桥头与苇荡
    ['lantern', 43, 21], ['lantern', 45, 24], ['lantern', 43, 35], ['lantern', 45, 38],
    ['tree', 45, 17, { tree: 'willow' }], ['tree', 46, 28, { tree: 'willow' }], ['tree', 47, 41, { tree: 'willow' }],
    ['reed', 51, 26], ['reed', 52, 34], ['reed', 64, 29], ['reed', 57, 6], ['reed', 60, 8], ['reed', 50, 11],
    ['lotus', 55, 29], ['lotus', 59, 31], ['lotus', 61, 32], ['lotus', 54, 10], ['lotus', 57, 11],
    ['boat', 57, 33], ['rock', 49, 37], ['rock', 66, 14], ['driftwood', 46, 34],
  ];
  const NON_BLOCKING = new Set(['flower', 'rock', 'lotus', 'reed', 'boat', 'driftwood']);
  for (const [kind, x, y, extra] of D) {
    decors.push({ kind, x, y, ...(extra || {}) });
    if (!NON_BLOCKING.has(kind)) blockAt(x, y);
  }

  // 8) 苇荡里的垂柳（确定性散布，避让水面 / 桥头 / 已有装饰）
  {
    const rng = seeded(20261223);
    const taken = new Set(decors.map(d => d.x + ',' + d.y));
    let placed = 0, guard = 0;
    while (placed < 14 && guard < 600) {
      guard++;
      const x = 46 + Math.floor(rng() * 22), y = 3 + Math.floor(rng() * 44);
      if (tiles[y * W + x] !== T_GRASS || blocked[y * W + x] || taken.has(x + ',' + y)) continue;
      if (Math.abs(x - 44.5) < 2 && Math.abs(y - 26.5) < 2) continue; // 船家身旁留空
      decors.push({ kind: 'tree', x, y, tree: rng() < 0.5 ? 'willow' : 'locust' });
      blockAt(x, y);
      taken.add(x + ',' + y);
      placed++;
    }
  }

  return {
    id: 'jiangzhou', name: '江州城',
    w: W, h: H, tiles, blocked,
    buildings: BUILDINGS_JZ, arena: null, decors,
    gates: [], palaceGate: null, archways: [],
    groundDecors: [],
    exits: [
      // 西侧石桥 → 长安东郊（东口）
      { x0: 0, y0: 24, x1: 1, y1: 27, to: 'east', sx: 60.5 * TILE, sy: 19.5 * TILE, sdir: 'left' },
    ],
    npcs: JIANGZHOU_NPCS.map(n => ({ ...n, x: n.x * TILE, y: n.y * TILE })),
    spawn: { x: 6.5 * TILE, y: 26.5 * TILE, dir: 'right' },
    petSpawn: { x: 7.5 * TILE, y: 27.5 * TILE },
    battleZones: [{ x0: 43, y0: 3, x1: 68, y1: 48 }],
    monsterPool: JIANGZHOU_POOL,
  };
}

/* ================= v0.38.0 东海龙宫（海底 · 水晶宫） ================= */
// 入口按大话官网交通表：长安城东「虾兵」→ 龙宫；龙宫「蟹将」→ 长安城东。龙宫掌门东海龙王（仙族·水系）在此收徒

export const LONGGONG_W = 72, LONGGONG_H = 52;
MAPS.longgong = { id: 'longgong', name: '东海龙宫', w: LONGGONG_W, h: LONGGONG_H };

// 龙宫外海床的怪物池（比江州苇荡再高一档：八九级海物）
export const LONGGONG_POOL = [
  { id: 'seaWorm', w: 5, lv: 8 },
  { id: 'toad',    w: 4, lv: 9 },
  { id: 'turtle',  w: 4, lv: 10 },
];

// 龙宫 NPC：蟹将（回长安东郊）/ 东海龙王（掌门，可拜师）/ 龟丞相 / 巡海夜叉 / 鲛人 / 客栈
export const LONGGONG_NPCS = [
  { name: '蟹将', tag: '长安东郊', skin: 'crab', x: 7.5, y: 24.5, dir: 'down', travel: true,
    dialog: ['蟹将是也！这处海眼往上是长安城东南的深潭，一步便到。',
             '要回去？俺送你——不收钱，龙宫的规矩。'] },
  { name: '东海龙王', tag: '龙宫掌门', skin: 'dragonking', x: 36.5, y: 21.5, dir: 'down', sectMaster: 'longgong',
    dialog: ['朕乃东海龙王，执掌四海潮汐。水晶宫珠光千里，尔有胆识，才走得进来。',
             '仙族弟子若愿修习本门「水系」法术，朕亲传之；已是本门弟子，差事也在这里领。'] },
  { name: '龟丞相', tag: '丞相', skin: 'turtlemin', x: 30.5, y: 21.5, dir: 'down', quest: 'lgWorm',
    dialog: ['老臣执掌龙宫文书，兼看海藻田。近来海毛虫成群啃藻，藻田眼见要荒，大王日日催问。',
             '少侠替老臣清掉三条海毛虫，龙宫自有谢仪。'] },
  { name: '巡海夜叉', tag: '夜叉', skin: 'yaksha', x: 36.5, y: 30.5, dir: 'up', quest: 'lgTurtle',
    dialog: ['夜叉巡海，潮口却叫几只成精的老鼋堵了，潮汐不通，整座龙宫都憋闷！',
             '少侠替我收拾三只老鼋，夜叉记你一功！'] },
  { name: '鲛人·绡娘', tag: '鲛绡坊', skin: 'jiaoren', x: 42.5, y: 26.5, dir: 'down', shop: 'longgong',
    dialog: ['鲛绡坊的丹药都用海底寒珠养着，回魔丹比岸上便宜，蟠桃也是龙园里摘的。',
             '出门在外多备几瓶——海床上的海物比岸上的凶得多。'] },
  { name: '安海居·鲍掌柜', tag: '客栈', skin: 'merchant', x: 29.5, y: 32.5, dir: 'down', inn: true,
    dialog: ['安海居临着珊瑚林，夜里有潮声催眠，睡一觉气血法力全回满。',
             '只是战败的人一律被抬回长安客栈——到时候再找东郊的虾兵吹螺送你回来便是。'] },
];

function buildLonggong() {
  const W = LONGGONG_W, H = LONGGONG_H;
  const { tiles, blocked, setTile, blockAt } = makeGrid(W, H);
  const decors = [];
  const fill = (x0, y0, x1, y1, t, solid = false) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setTile(x, y, t, solid);
  };
  const blob = (cx, cy, rx, ry, t, solid = true) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) setTile(x, y, t, solid);
    }
  };

  // 1) 海床底 → 深海外缘（2 圈，阻挡）
  tiles.fill(T_SEABED);
  fill(0, 0, W - 1, 1, T_WATER, true);
  fill(0, H - 2, W - 1, H - 1, T_WATER, true);
  fill(0, 1, 1, H - 2, T_WATER, true);
  fill(W - 2, 1, W - 1, H - 2, T_WATER, true);

  // 2) 西侧海眼（回长安东郊）：3×4 水潭，潭心 2×2 可踏入；入海大道通到水晶宫西门
  fill(3, 24, 5, 27, T_WATER, true);
  for (const [x, y] of [[4, 25], [5, 25], [4, 26], [5, 26]]) { setTile(x, y, T_WATER); decors.push({ kind: 'whirlpool', x, y }); }
  fill(6, 26, 23, 27, T_SANDROAD);

  // 3) 水晶宫：珊瑚礁围墙（x24–48 · y12–36）内铺珠玉地；西 / 南 / 东三座宫门敞开，门外接大道
  fill(24, 12, 48, 36, T_PEARL);
  fill(24, 12, 48, 12, T_CORAL, true); fill(24, 36, 48, 36, T_CORAL, true);
  fill(24, 12, 24, 36, T_CORAL, true); fill(48, 12, 48, 36, T_CORAL, true);
  fill(24, 26, 24, 27, T_PEARL); fill(35, 36, 37, 36, T_PEARL); fill(48, 26, 48, 27, T_PEARL);
  fill(35, 37, 37, 41, T_SANDROAD);
  fill(49, 26, 51, 27, T_SANDROAD);

  // 4) 东侧海沟（深海，阻挡）自北向南蜿蜒一条，两座珠桥横跨
  for (let y = 12; y < 46; y++) {
    const cx = 54 + Math.round(Math.sin(y * 0.35) * 1.6);
    setTile(cx, y, T_WATER, true); setTile(cx + 1, y, T_WATER, true);
  }
  fill(51, 26, 58, 27, T_BRIDGE);
  fill(52, 40, 60, 41, T_BRIDGE);

  // 5) 珊瑚礁群（阻挡）：北岸一长列，西 / 南散礁，海沟以东一大片
  const REEFS = [
    [12, 8, 4, 2.2], [24, 8.5, 5, 2], [40, 7, 4, 2.2], [46, 9.5, 3, 1.5], [62, 7, 5, 2.5],
    [11, 16, 2.5, 3], [17, 33, 3, 2], [12, 41, 4, 2.5], [8, 46, 3, 1.5],
    [27, 44, 4, 2], [44, 45, 4, 2], [26, 40, 3, 1.6],
    [58, 16, 3, 2.5], [64, 22, 4, 3], [60, 33, 3, 3], [66, 40, 3, 2.5], [58, 47, 4, 1.6],
  ];
  for (const [cx, cy, rx, ry] of REEFS) blob(cx, cy, rx, ry, T_CORAL, true);

  // 6) 宫内建筑（海底配色 tint:'sea'——朱红柱墙转青玉、褐木转深海蓝、米白墙转珍珠白，金饰保留）
  const BUILDINGS_LG = [
    { id: 'lg_palace', name: '水晶宫', sign: '水晶宫', bx: 29, by: 13, bw: 14, bh: 6, roofH: 16, art: 'palace', tint: 'sea' },
    { id: 'lg_coral',  name: '珊瑚殿', sign: '珊瑚殿', bx: 26, by: 22, bw: 8,  bh: 4, roofH: 14, art: 'temple',  tint: 'sea' },
    { id: 'lg_silk',   name: '鲛绡坊', sign: '鲛绡坊', bx: 40, by: 22, bw: 6,  bh: 4, roofH: 12, tiers: 2,   tint: 'sea' },
    { id: 'lg_inn',    name: '安海居', sign: '安海居', bx: 26, by: 28, bw: 7,  bh: 4, roofH: 12, art: 'inn',    tint: 'sea' },
    { id: 'lg_pav_n',  name: '听涛亭', sign: '',         bx: 44, by: 13, bw: 3,  bh: 3, roofH: 10, art: 'pavilion', tint: 'sea' },
    { id: 'lg_pav_s',  name: '望海亭', sign: '',         bx: 44, by: 33, bw: 3,  bh: 3, roofH: 10, art: 'pavilion', tint: 'sea' },
  ];
  for (const b of BUILDINGS_LG) {
    for (let y = b.by; y < b.by + b.bh; y++) for (let x = b.bx; x < b.bx + b.bw; x++) setTile(x, y, T_PEARL, true);
  }

  // 7) 装饰：入海大道的夜明珠柱 / 宫中珠贝星鱼与珊瑚 / 海床上的海床花草（礁边珊瑚、海草丛）
  const D = [
    ['pearllamp', 10, 25], ['pearllamp', 10, 28], ['pearllamp', 15, 25], ['pearllamp', 15, 28], ['pearllamp', 21, 25], ['pearllamp', 21, 28],
    ['seaweed', 9, 21, { seed: 3 }], ['seaweed', 19, 21, { seed: 5 }], ['coral', 13, 31], ['clam', 11, 30], ['starfish', 18, 24, { seed: 2 }],
    // 水晶宫中轴两侧
    ['pearllamp', 34, 20], ['pearllamp', 39, 20], ['pearllamp', 34, 24], ['pearllamp', 39, 24],
    ['pearllamp', 34, 28], ['pearllamp', 39, 28], ['pearllamp', 34, 33], ['pearllamp', 39, 33],
    ['coral', 25, 20, { seed: 11 }], ['coral', 46, 20, { seed: 13 }], ['coral', 25, 34, { seed: 17 }], ['coral', 46, 31, { seed: 19 }],
    ['clam', 27, 27], ['clam', 44, 27], ['starfish', 32, 20, { seed: 1 }], ['starfish', 40, 30, { seed: 3 }],
    ['clam', 33, 35], ['clam', 40, 35], ['starfish', 30, 27, { seed: 5 }], ['clam', 43, 21],
    // 南门外 / 东门外
    ['pearllamp', 34, 38], ['pearllamp', 38, 38], ['coral', 32, 39, { seed: 23 }], ['coral', 40, 39, { seed: 29 }],
    ['seaweed', 50, 24, { seed: 7 }], ['seaweed', 50, 29, { seed: 11 }], ['starfish', 50, 30, { seed: 7 }],
  ];
  const NON_BLOCKING = new Set(['starfish', 'clam', 'urchin', 'whirlpool']);
  for (const [kind, x, y, extra] of D) {
    decors.push({ kind, x, y, ...(extra || {}) });
    if (!NON_BLOCKING.has(kind)) blockAt(x, y);
  }

  // 8) 海床散布（确定性）：礁石边上长珊瑚，空旷处丛生海草，零星珠贝 / 海星 / 海胆；避开大道 / 海眼 / 宫城 / 装饰
  {
    const rng = seeded(20261227);
    const taken = new Set(decors.map(d => d.x + ',' + d.y));
    const onPath = (x, y) => { const t = tiles[y * W + x]; return t === T_SANDROAD || t === T_BRIDGE || t === T_WATER; };
    const nearReef = (x, y) => {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < W && yy < H && tiles[yy * W + xx] === T_CORAL) return true;
      }
      return false;
    };
    let corals = 0, weeds = 0, sprinkles = 0, guard = 0;
    while ((corals < 46 || weeds < 40 || sprinkles < 40) && guard < 6000) {
      guard++;
      const x = 2 + Math.floor(rng() * (W - 4)), y = 2 + Math.floor(rng() * (H - 4));
      if (x >= 23 && x <= 49 && y >= 11 && y <= 37) continue;                   // 宫城及墙外一圈留白
      if (blocked[y * W + x] || onPath(x, y) || taken.has(x + ',' + y)) continue;
      if (x >= 2 && x <= 8 && y >= 23 && y <= 29) continue;                     // 海眼与蟹将身旁留空
      const reef = nearReef(x, y);
      if (reef && corals < 46) { decors.push({ kind: 'coral', x, y, seed: 100 + corals }); blockAt(x, y); corals++; }
      else if (!reef && weeds < 40 && rng() < 0.6) { decors.push({ kind: 'seaweed', x, y, seed: 200 + weeds }); blockAt(x, y); weeds++; }
      else if (sprinkles < 40) {
        const kind = ['clam', 'starfish', 'urchin'][sprinkles % 3];
        decors.push({ kind, x, y, seed: 300 + sprinkles });
        if (kind === 'urchin') blockAt(x, y);
        sprinkles++;
      } else continue;
      taken.add(x + ',' + y);
    }
  }

  return {
    id: 'longgong', name: '东海龙宫',
    w: W, h: H, tiles, blocked,
    buildings: BUILDINGS_LG, arena: null, decors,
    gates: [], palaceGate: null, archways: [],
    groundDecors: [],
    exits: [
      // 西侧海眼（潭心 2×2）→ 长安东郊东南深潭北岸
      { x0: 4, y0: 25, x1: 5, y1: 26, to: 'east', sx: 46.5 * TILE, sy: 28.5 * TILE, sdir: 'down' },
    ],
    npcs: LONGGONG_NPCS.map(n => ({ ...n, x: n.x * TILE, y: n.y * TILE })),
    spawn: { x: 7.5 * TILE, y: 26.5 * TILE, dir: 'right' },
    petSpawn: { x: 6.5 * TILE, y: 27.5 * TILE },
    // 遇敌区：宫墙之外的海床五片（北 / 南两横带，西岸北 / 南两块，东侧一片）；
    // 海眼登陆处与入海大道（x2–23 · y24–28）不遇敌——三级仙族弟子入海拜师，路上不会撞上八九级海物
    battleZones: [
      { x0: 10, y0: 2, x1: 70, y1: 11 }, { x0: 10, y0: 37, x1: 70, y1: 49 },
      { x0: 2, y0: 12, x1: 23, y1: 23 }, { x0: 2, y0: 29, x1: 23, y1: 36 },
      { x0: 49, y0: 12, x1: 70, y1: 36 },
    ],
    monsterPool: LONGGONG_POOL,
  };
}
