// 世界场景渲染：tile 底图 + 实体 y 排序（建筑/树/门楼/人/守护正确互相遮挡）

import { VIEW_W, VIEW_H, TILE, PAL } from '../core/constants.js';
import { T_GRASS, T_STONE, T_WALL, T_CROWN, T_BASE, T_GATE, T_PLAZA, GATE_S, GATE_N } from '../core/world.js';
import { paintGrassTile, paintStoneTile, paintPlazaTile, paintWallTile, paintBuilding, buildingSignRect, paintTree, paintLantern, paintWell, paintStall, paintArena, paintGateTower, paintCompass, paintBarrel, paintCrate, paintBanner, merge, R } from '../core/pixel.js';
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
  guard: { robeHi: '#a8b6c2', robe: '#8a9aa8', robeDark: '#74848f', beltBlue: '#6e2b1e', beltBlueHi: '#8a4430', bandRed: '#8a9aa8', bandRedDark: '#6a7680', tassel: '#b23a2e' },
  vendor: { robeHi: '#e2e6da', robe: '#c8b070', robeDark: '#a89058', beltBlue: '#8a5a30', beltBlueHi: '#a87444' },
  escort: { robeHi: '#78889a', robe: '#5a6a7a', robeDark: '#48566a', beltBlue: '#3a4a5a', beltBlueHi: '#52687c' },
  smith: { robeHi: '#8a7860', robe: '#6a5a48', robeDark: '#524434', robeHi: '#8a7458', beltBlue: '#2a2018', beltBlueHi: '#4a3a28', hair: '#1a140e', headband: '#3a2c1a', boot: '#2e261a', swordSheath: '#241c12' },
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
  S.tiles.plaza = makeTileSprite(paintPlazaTile(999));
  S.tiles.crownA = makeTileSprite(paintWallTile(5, 'crownA'));
  S.tiles.crownB = makeTileSprite(paintWallTile(6, 'crownB'));
  S.tiles.base = makeTileSprite(paintWallTile(7, 'base'));
  S.tiles.gate = makeTileSprite(paintStoneTile(123));
  // 草缘过渡缓存（键 = 邻边四位掩码 N1 E2 S4 W8）
  S.tiles.stoneE = {};
  S.tiles.plazaE = {};
  // 建筑（有匾额的在生成后补金字，文字由 canvas fillText 绘制）
  for (const b of world.buildings) {
    const wallH = b.bh * TILE - 20;
    const cfg = { w: b.bw * TILE, h: wallH, roofH: b.roofH, sign: b.sign, banner: b.id === 'inn' };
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
  S.decor.banner = makeSprite(normalize(paintBanner(), 3, 40));
  S.decor.barrel = makeSprite(normalize(paintBarrel(), 5, 11));
  S.decor.crate = makeSprite(normalize(paintCrate(), 6, 9));
  S.ground = { compass: makeSprite(normalize(paintCompass(), 24, 24)) };
  // 暗角（预渲染一次，整屏叠加）
  {
    const vg = document.createElement('canvas');
    vg.width = VIEW_W; vg.height = VIEW_H;
    const vc = vg.getContext('2d');
    const g = vc.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(16,11,5,0.36)');
    vc.fillStyle = g;
    vc.fillRect(0, 0, VIEW_W, VIEW_H);
    S.vignette = vg;
  }
  S.decor.flower = [0, 1, 2, 3].map(i => makeSprite(normalize(paintFlower(31 + i * 89), 4, 4)));
  S.decor.rock = [0, 1].map(i => makeSprite(normalize(paintRock(71 + i * 53), 6, 9)));
  // 战斗怪物精灵（战斗内 idle 单帧）
  S.monsters.treant = makeSprite(normalize(paintTreant(), 13, 36));
  S.monsters.wildDog = makeSprite(normalize(paintWildDog(), 14, 18));
  S.monsters.bandit = makeSprite(normalize(paintBandit(), 11, 48));
  return S;
}

const T_GRASS_ID = 0;
function edgeMask(world, tx, ty) {
  const isGrass = (x, y) => x >= 0 && y >= 0 && x < world.w && y < world.h && world.tiles[y * world.w + x] === T_GRASS_ID;
  return (isGrass(tx, ty - 1) ? 1 : 0) | (isGrass(tx + 1, ty) ? 2 : 0) | (isGrass(tx, ty + 1) ? 4 : 0) | (isGrass(tx - 1, ty) ? 8 : 0);
}
function pickTile(S, world, tx, ty) {
  const t = world.tiles[ty * world.w + tx];
  switch (t) {
    case T_GRASS: return S.tiles.grass[(tx * 7 + ty * 13) % 4];
    case T_STONE: {
      const m = edgeMask(world, tx, ty);
      if (!m) return S.tiles.stone[(tx * 5 + ty * 3) % 4];
      if (!S.tiles.stoneE[m]) S.tiles.stoneE[m] = makeTileSprite(paintStoneTile(31 + ((tx * 5 + ty * 3) % 4) * 53, { n: !!(m & 1), e: !!(m & 2), s: !!(m & 4), w: !!(m & 8) }));
      return S.tiles.stoneE[m];
    }
    case T_PLAZA: {
      const m = edgeMask(world, tx, ty);
      if (!m) return S.tiles.plaza;
      if (!S.tiles.plazaE[m]) S.tiles.plazaE[m] = makeTileSprite(paintPlazaTile(999, { n: !!(m & 1), e: !!(m & 2), s: !!(m & 4), w: !!(m & 8) }));
      return S.tiles.plazaE[m];
    }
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
  // 1.5) 地饰平铺层（广场罗盘等）
  for (const gd of world.groundDecors || []) {
    const cv = S.ground && S.ground[gd.kind];
    if (cv) ctx.drawImage(cv, Math.round(gd.x - cv.width / 2 - cam.x), Math.round(gd.y - cv.height / 2 - cam.y));
  }

  const ents = [];
  for (const b of world.buildings) {
    ents.push({
      y: (b.by + b.bh) * TILE,
      draw: () => {
        drawShadow(ctx, (b.bx + b.bw / 2) * TILE - cam.x, (b.by + b.bh) * TILE - cam.y, b.bw * TILE * 0.46, 0.24);
        drawAnchored(ctx, S.buildings[b.id], (b.bx + b.bw / 2) * TILE, (b.by + b.bh) * TILE, cam);
      },
    });
  }
  if (world.arena) {
    const a = world.arena;
    ents.push({ y: (a.by + a.bh) * TILE, draw: () => { drawShadow(ctx, (a.bx + a.bw / 2) * TILE - cam.x, (a.by + a.bh) * TILE - cam.y, a.bw * TILE * 0.45, 0.22); drawAnchored(ctx, S.buildings.arena, (a.bx + a.bw / 2) * TILE, (a.by + a.bh) * TILE, cam); } });
  }
  // 门楼（南/北门横跨御街，底边贴地图南缘/北缘）
  for (const gt of world.gates || []) {
    ents.push({ y: (gt.cy + 1) * TILE, draw: () => { drawShadow(ctx, gt.cx * TILE + 8 - cam.x, (gt.cy + 1) * TILE - cam.y, 56, 0.3); drawAnchored(ctx, S.decor.gateTower, gt.cx * TILE + 8, (gt.cy + 1) * TILE, cam); } });
  }
  for (const d of world.decors) {
    const px = (d.x * TILE + 8), py = ((d.y + 1) * TILE);
    if (d.kind === 'tree') ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 13, 0.26); drawAnchored(ctx, S.decor.tree[d.tree], px, py, cam); } });
    else if (d.kind === 'lantern') ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 6, 0.3); drawGlow(ctx, px - cam.x, py - 38 - cam.y, 18, 'rgba(255,196,96,0.26)'); drawAnchored(ctx, S.decor.lantern, px, py, cam); } });
    else if (d.kind === 'well') ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 11, 0.26); drawAnchored(ctx, S.decor.well, px, py, cam); } });
    else if (d.kind === 'banner') ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.banner, px, py, cam) });
    else if (d.kind === 'barrel') ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.barrel, px, py, cam) });
    else if (d.kind === 'crate') ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.crate, px, py, cam) });
    else if (d.kind === 'stall') ents.push({ y: py, draw: () => { drawShadow(ctx, px - cam.x, py - cam.y, 15, 0.24); drawAnchored(ctx, S.decor.stall, px, py, cam); } });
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
    ents.push({ y: n.y, draw: () => { drawShadow(ctx, n.x - cam.x, n.y - cam.y, 8); drawAnchored(ctx, cv, n.x, n.y, cam); drawNameTag(ctx, n.x - cam.x, n.y - cam.y - 52, n.name, '#e0c060'); } });
  }
  // 守护（怪物守护用单帧精灵，猴精用多帧；名牌随守护名与精灵高度）
  {
    const isMonster = !!pet.monsterId;
    const ph = phaseFor(pet);
    const cv = isMonster ? S.monsters[pet.monsterId] : S.pet[(mirrored(pet) ? 'right' : dirOf(pet)) + ph];
    ents.push({
      y: pet.y,
      draw: () => {
        drawShadow(ctx, pet.x - cam.x, pet.y - cam.y, isMonster ? Math.round(cv.width * 0.35) : 7);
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
        drawShadow(ctx, hero.x - cam.x, hero.y - cam.y, 8);
        drawAnchored(ctx, cv, hero.x, hero.y, cam);
        if (hero.name) drawNameTag(ctx, hero.x - cam.x, hero.y - cam.y - 52, hero.name, '#f4df9a');
      },
    });
  }
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.draw();
  drawVignette(ctx);

  // 2.5) 灯笼暖光（叠加发光，随时间呼吸）
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const d of world.decors) {
    if (d.kind !== 'lantern') continue;
    const lx = d.x * TILE + 8 - cam.x, ly = (d.y + 1) * TILE - 40 - cam.y;
    if (lx < -30 || lx > VIEW_W + 30 || ly < -30 || ly > VIEW_H + 30) continue;
    const pulse = 0.72 + 0.28 * Math.sin((G.time || 0) * 2.6 + d.x * 1.7);
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26);
    g.addColorStop(0, 'rgba(255,190,90,' + (0.32 * pulse).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 26, ly - 26, 52, 52);
  }
  ctx.restore();
  // 2.6) 全屏暗角
  if (S.vignette) ctx.drawImage(S.vignette, 0, 0);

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

function drawShadow(ctx, px, py, halfW, alpha = 0.32) {
  if (halfW <= 0) return;
  ctx.fillStyle = `rgba(14,10,5,${(alpha * 0.55).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(px, py - 1.5, halfW * 1.25, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(14,10,5,${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(px, py - 1.5, halfW, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

// 灯笼暖光晕（径向渐变叠加，夜晚氛围）
function drawGlow(ctx, px, py, r, rgba) {
  const g = ctx.createRadialGradient(px, py, 1, px, py, r);
  g.addColorStop(0, rgba);
  g.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(px - r, py - r, r * 2, r * 2);
}

// 暗角（预渲染一张，全局叠加；端游 CRT 氛围）
let VIG = null;
function drawVignette(ctx) {
  if (!VIG) {
    VIG = document.createElement('canvas');
    VIG.width = VIEW_W; VIG.height = VIEW_H;
    const vc = VIG.getContext('2d');
    const g = vc.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.84);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(8,6,4,0.32)');
    vc.fillStyle = g;
    vc.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.drawImage(VIG, 0, 0);
}

function drawNameTag(ctx, x, y, text, color) {
  ctx.font = '9px "KaiTi", "SimSun", serif';
  ctx.textAlign = 'center';
  const w = Math.max(30, ctx.measureText(text).width + 8);
  ctx.fillStyle = 'rgba(12,9,5,0.72)';
  ctx.fillRect(x - w / 2, y - 9, w, 12);
  ctx.strokeStyle = 'rgba(201,162,39,0.55)';
  ctx.strokeRect(x - w / 2 + 0.5, y - 8.5, w - 1, 11);
  ctx.fillStyle = 'rgba(0,0,0,0.8)';
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}
