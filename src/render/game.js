// 世界场景渲染：tile 底图 + 实体 y 排序（建筑/树/门楼/人/守护正确互相遮挡）

import { VIEW_W, VIEW_H, TILE, PAL } from '../core/constants.js';
import { T_GRASS, T_STONE, T_WALL, T_CROWN, T_BASE, T_GATE, T_PLAZA, GATE_S, GATE_N } from '../core/world.js';
import { paintGrassTile, paintStoneTile, paintWallTile, paintBuilding, buildingSignRect, paintTree, paintLantern, paintWell, paintStall, paintArena, paintGateTower, merge, R } from '../core/pixel.js';
import { normalize, makeSprite, makeTileSprite, mirrorSprite } from './sprites.js';
import { paintHero } from '../core/art_hero.js';
import { paintPet } from '../core/art_pet.js';
import { paintTreant, paintWildDog, paintBandit } from '../core/art_monster.js';
import { paintFlower, paintRock } from '../core/pixel.js';
import { HERO_W, HERO_H } from '../core/art_hero.js';
import { PET_W, PET_H } from '../core/art_pet.js';
import { phaseFor, dirOf, mirrored } from '../core/actors.js';

// NPC 换装表（复用剑侠客骨架）
export const NPC_SKINS = {
  hero: {},
  guard: { robe: '#8a9aa8', robeDark: '#74848f', beltBlue: '#6e2b1e', beltBlueHi: '#8a4430', bandRed: '#8a9aa8', bandRedDark: '#6a7680', tassel: '#b23a2e' },
  vendor: { robe: '#c8b070', robeDark: '#a89058', beltBlue: '#8a5a30', beltBlueHi: '#a87444' },
  escort: { robe: '#5a6a7a', robeDark: '#48566a', beltBlue: '#3a4a5a', beltBlueHi: '#52687c' },
  smith: { robe: '#6a5a48', robeDark: '#524434', robeHi: '#8a7458', beltBlue: '#2a2018', beltBlueHi: '#4a3a28', hair: '#1a140e', headband: '#3a2c1a', boot: '#2e261a', swordSheath: '#241c12' },
};

// 全量精灵缓存（游戏启动时构建一次）
export function buildSprites(world) {
  const S = { hero: {}, pet: {}, npc: {}, tiles: {}, buildings: {}, decor: {}, monsters: {} };
  // 角色（left=side 原始，right=镜像）
  for (const dir of ['down', 'up', 'side']) {
    for (let ph = 0; ph < 6; ph++) {
      const norm = normalize(paintHero(dir, ph), HERO_W / 2, HERO_H);
      const cv = makeSprite(norm);
      S.hero[dir + ph] = cv;
    }
  }
  S.hero.sideR = {};
  for (let ph = 0; ph < 6; ph++) S.hero['right' + ph] = mirrorSprite(S.hero['side' + ph]);
  // 守护
  for (const dir of ['down', 'up', 'side']) {
    for (let ph = 0; ph < 6; ph++) {
      S.pet[dir + ph] = makeSprite(normalize(paintPet(dir, ph), PET_W / 2, PET_H));
    }
  }
  for (let ph = 0; ph < 6; ph++) S.pet['right' + ph] = mirrorSprite(S.pet['side' + ph]);
  // NPC 各换装（只 idle 与 walk down/up/side）
  for (const [skin, ov] of Object.entries(NPC_SKINS)) {
    if (skin === 'hero') continue;
    S.npc[skin] = {};
    for (const dir of ['down', 'up', 'side']) {
      for (let ph = 0; ph < 6; ph++) {
        const cv = makeSprite(normalize(paintHero(dir, ph, ov), HERO_W / 2, HERO_H));
        S.npc[skin][dir + ph] = cv;
        if (dir === 'side') S.npc[skin]['right' + ph] = mirrorSprite(cv);
      }
    }
  }
  // tiles
  S.tiles.grass = [0, 1, 2, 3].map(i => makeTileSprite(paintGrassTile(11 + i * 97)));
  S.tiles.stone = [0, 1, 2, 3].map(i => makeTileSprite(paintStoneTile(31 + i * 53)));
  S.tiles.plaza = makeTileSprite(paintStoneTile(999));
  S.tiles.crownA = makeTileSprite(paintWallTile(5, 'crownA'));
  S.tiles.crownB = makeTileSprite(paintWallTile(6, 'crownB'));
  S.tiles.base = makeTileSprite(paintWallTile(7, 'base'));
  S.tiles.gate = makeTileSprite(paintStoneTile(123));
  // 建筑（有匾额的在生成后补金字，文字由 canvas fillText 绘制）
  for (const b of world.buildings) {
    const wallH = b.bh * TILE - 20;
    const cfg = { w: b.bw * TILE, h: wallH, roofH: b.roofH, sign: b.sign };
    const norm = normalize(paintBuilding(cfg), b.bw * TILE / 2, b.bh * TILE);
    const cv = makeSprite(norm);
    if (b.sign) {
      const sr = buildingSignRect(cfg);
      const sx = sr.x + norm.ax - b.bw * TILE / 2; // sprite 内坐标
      const sy = sr.y;
      const c2 = cv.getContext('2d');
      c2.font = '9px "KaiTi", "SimSun", serif';
      c2.textAlign = 'center';
      c2.fillStyle = '#3a2c12';
      c2.fillText(b.sign, sx + sr.w / 2, sy + 8);
      c2.textAlign = 'left';
    }
    S.buildings[b.id] = cv;
  }
  // 比武台（精灵 64×52 放在 5×4 footprint 中央）+ 招牌金字
  S.buildings.arena = makeSprite(normalize(paintArena(), 32, 52));
  {
    const c2 = S.buildings.arena.getContext('2d');
    c2.font = '8px "KaiTi", "SimSun", serif';
    c2.textAlign = 'center';
    c2.fillStyle = '#3a2c12';
    c2.fillText('比武台', 41, 26); // 招牌在画师坐标 (22,18,20,8)，normalize minX=-2
    c2.textAlign = 'left';
  }
  // 门楼 + 「长安」金字（画师坐标匾额 (48,18,32,12)）
  {
    const normG = normalize(paintGateTower(), 64, 112);
    const cvG = makeSprite(normG);
    const c2 = cvG.getContext('2d');
    c2.font = '11px "KaiTi", "SimSun", serif';
    c2.textAlign = 'center';
    c2.fillStyle = '#3a2c12';
    const gx = 48 + (normG.ax - 64) + 16;
    c2.fillText('长 安', gx, 18 + 10);
    c2.textAlign = 'left';
    S.decor.gateTower = cvG;
  }
  // 树/装饰
  S.decor.tree = {
    willow: makeSprite(normalize(paintTree('willow', 7), 17, 44)),
    locust: makeSprite(normalize(paintTree('locust', 9), 17, 44)),
  };
  S.decor.lantern = makeSprite(normalize(paintLantern(), 4, 46));
  S.decor.well = makeSprite(normalize(paintWell(), 11, 20));
  S.decor.stall = makeSprite(normalize(paintStall(13), 15, 26));
  S.decor.flower = [0, 1, 2, 3].map(i => makeSprite(normalize(paintFlower(31 + i * 89), 4, 4)));
  S.decor.rock = [0, 1].map(i => makeSprite(normalize(paintRock(71 + i * 53), 6, 9)));
  // 战斗怪物精灵（战斗内 idle 单帧）
  S.monsters.treant = makeSprite(normalize(paintTreant(), 13, 36));
  S.monsters.wildDog = makeSprite(normalize(paintWildDog(), 14, 18));
  S.monsters.bandit = makeSprite(normalize(paintBandit(), 11, 48));
  return S;
}

function pickTile(S, world, tx, ty) {
  const t = world.tiles[ty * world.w + tx];
  switch (t) {
    case T_GRASS: return S.tiles.grass[(tx * 7 + ty * 13) % 4];
    case T_STONE: return S.tiles.stone[(tx * 5 + ty * 3) % 4];
    case T_PLAZA: return S.tiles.plaza;
    case T_CROWN: return (tx + ty) % 2 === 0 ? S.tiles.crownA : S.tiles.crownB;
    case T_BASE: return S.tiles.base;
    case T_GATE: return S.tiles.gate;
    default: return S.tiles.grass[0];
  }
}

/** 主场景绘制。G: {world, hero, pet, npcs, sprites, cam, moveTo, now} */
export function drawWorld(ctx, G) {
  const { world, hero, pet, npcs, sprites: S, cam } = G;
  // 1) 地面 tiles（视口范围）
  const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(world.w - 1, Math.ceil((cam.x + VIEW_W) / TILE)), y1 = Math.min(world.h - 1, Math.ceil((cam.y + VIEW_H) / TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      ctx.drawImage(pickTile(S, world, tx, ty), tx * TILE - cam.x, ty * TILE - cam.y);
    }
  }

  // 2) 收集实体 → 按 y 排序
  const ents = [];
  for (const b of world.buildings) {
    ents.push({ y: (b.by + b.bh) * TILE, draw: () => drawAnchored(ctx, S.buildings[b.id], (b.bx + b.bw / 2) * TILE, (b.by + b.bh) * TILE, cam) });
  }
  if (world.arena) {
    const a = world.arena;
    ents.push({ y: (a.by + a.bh) * TILE, draw: () => drawAnchored(ctx, S.buildings.arena, (a.bx + a.bw / 2) * TILE, (a.by + a.bh) * TILE, cam) });
  }
  // 门楼（南/北门横跨御街，底边贴地图南缘/北缘）
  for (const gt of world.gates || []) {
    ents.push({ y: (gt.cy + 1) * TILE, draw: () => drawAnchored(ctx, S.decor.gateTower, gt.cx * TILE + 8, (gt.cy + 1) * TILE, cam) });
  }
  for (const d of world.decors) {
    const px = (d.x * TILE + 8), py = ((d.y + 1) * TILE);
    if (d.kind === 'tree') ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.tree[d.tree], px, py, cam) });
    else if (d.kind === 'lantern') ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.lantern, px, py, cam) });
    else if (d.kind === 'well') ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.well, px, py, cam) });
    else if (d.kind === 'stall') ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.stall, px, py, cam) });
    else if (d.kind === 'flower') ents.push({ y: py - 4, draw: () => {
      const cv = S.decor.flower[d.seed % 4];
      ctx.drawImage(cv, d.x * TILE + 4 - cam.x, d.y * TILE + 6 - cam.y);
    } });
    else if (d.kind === 'rock') ents.push({ y: py - 3, draw: () => {
      const cv = S.decor.rock[d.seed % 2];
      ctx.drawImage(cv, d.x * TILE + 2 - cam.x, d.y * TILE + 5 - cam.y);
    } });
  }
  for (const n of npcs) {
    const ph = phaseFor(n);
    const key = (n.skin || 'hero') + dirOf(n) + ph;
    const cv = n.skin ? (S.npc[n.skin] && S.npc[n.skin][dirOf(n) + ph]) : S.hero[key];
    ents.push({ y: n.y, draw: () => { drawAnchored(ctx, cv, n.x, n.y, cam); drawNameTag(ctx, n.x - cam.x, n.y - cam.y - 52, n.name, '#e0c060'); } });
  }
  // 守护（怪物守护用单帧精灵，猴精用多帧；名牌随守护名与精灵高度）
  {
    const isMonster = !!pet.monsterId;
    const ph = phaseFor(pet);
    const cv = isMonster ? S.monsters[pet.monsterId] : S.pet[(mirrored(pet) ? 'right' : dirOf(pet)) + ph];
    ents.push({
      y: pet.y,
      draw: () => {
        drawAnchored(ctx, cv, pet.x, pet.y, cam);
        drawNameTag(ctx, pet.x - cam.x, pet.y - cam.y - cv.height - 4, pet.name || '守护', '#8ae08a');
      },
    });
  }
  // 主角（带金色名牌）
  {
    const ph = phaseFor(hero);
    const cv = S.hero[(mirrored(hero) ? 'right' : dirOf(hero)) + ph];
    ents.push({
      y: hero.y,
      draw: () => {
        drawAnchored(ctx, cv, hero.x, hero.y, cam);
        if (hero.name) drawNameTag(ctx, hero.x - cam.x, hero.y - cam.y - 52, hero.name, '#f4df9a');
      },
    });
  }
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.draw();

  // 3) 点击移动目标标记
  if (G.moveTo && G.moveTo.t > 0) {
    const mx = G.moveTo.x - cam.x, my = G.moveTo.y - cam.y;
    const r = 3 + Math.floor((G.moveTo.t * 4) % 3);
    ctx.strokeStyle = 'rgba(240,220,150,0.9)';
    ctx.beginPath();
    ctx.arc(mx, my, r + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(240,220,150,0.5)';
    ctx.fillRect(mx - 1, my - 1, 2, 2);
  }
}

function drawAnchored(ctx, cv, ax, ay, cam) {
  if (!cv) return;
  // 精灵自带 ax/ay 锚点（normalize 产物），这里按几何中点近似：绘制以 (ax,ay) 为底部中心
  ctx.drawImage(cv, Math.round(ax - cv.width / 2 - cam.x), Math.round(ay - cv.height - cam.y));
}

function drawNameTag(ctx, x, y, text, color) {
  ctx.font = '9px "KaiTi", "SimSun", serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 6;
  ctx.fillStyle = 'rgba(10,8,6,0.55)';
  ctx.fillRect(x - w / 2, y - 9, w, 12);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 1);
  ctx.textAlign = 'left';
}
