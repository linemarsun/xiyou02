# -*- coding: utf-8 -*-
# v0.3.1 焕新 · 补丁 B：world.js 布点 + game.js 渲染层升级
import io

# ---------- world.js ----------
p = 'src/core/world.js'
s = io.open(p, encoding='utf-8').read()

old = """  // 东门内侧灯笼（出城指引，避开东西大街石路 y28-33）
  decors.push({ kind: 'lantern', x: 72, y: 26 });
  decors.push({ kind: 'lantern', x: 72, y: 34 });"""
new = """  // 东门内侧灯笼（出城指引，避开东西大街石路 y28-33）
  decors.push({ kind: 'lantern', x: 72, y: 26 });
  decors.push({ kind: 'lantern', x: 72, y: 34 });
  // 街市点缀：客栈酒旗、酒桶、货箱（v0.3.1）
  decors.push({ kind: 'banner', x: 15, y: 12 });
  decors.push({ kind: 'barrel', x: 5, y: 12 });
  decors.push({ kind: 'barrel', x: 6, y: 12 });
  decors.push({ kind: 'crate', x: 4, y: 13 });
  decors.push({ kind: 'crate', x: 33, y: 50 });
  decors.push({ kind: 'crate', x: 44, y: 51 });"""
assert old in s, 'world decors anchor'
s = s.replace(old, new)

# 南门广场罗盘地饰：加入 changan 返回对象
old2 = """  return {
    id: 'changan', name: '长安城',"""
new2 = """  return {
    id: 'changan', name: '长安城',
    groundDecors: [{ kind: 'compass', x: 40 * TILE + 8, y: 53 * TILE }],"""
assert old2 in s, 'world return anchor'
s = s.replace(old2, new2)

io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('world.js ok')

# ---------- game.js ----------
p = 'src/render/game.js'
s = io.open(p, encoding='utf-8').read()

# 1) imports
old = "import { paintGrassTile, paintStoneTile, paintWallTile, paintBuilding, buildingSignRect, paintTree, paintLantern, paintWell, paintStall, paintArena, paintGateTower, merge, R } from '../core/pixel.js';"
new = "import { paintGrassTile, paintStoneTile, paintPlazaTile, paintWallTile, paintBuilding, buildingSignRect, paintTree, paintLantern, paintWell, paintStall, paintArena, paintGateTower, paintCompass, paintBarrel, paintCrate, paintBanner, merge, R } from '../core/pixel.js';"
assert old in s, 'game imports'
s = s.replace(old, new)

# 2) tile 精灵：广场大石板
old = "  S.tiles.plaza = makeTileSprite(paintStoneTile(999));"
new = "  S.tiles.plaza = makeTileSprite(paintPlazaTile(999));"
assert old in s
s = s.replace(old, new)

# 3) 建筑精灵：客栈带酒旗
old = "    const cfg = { w: b.bw * TILE, h: wallH, roofH: b.roofH, sign: b.sign };"
new = "    const cfg = { w: b.bw * TILE, h: wallH, roofH: b.roofH, sign: b.sign, banner: b.id === 'inn' };"
assert old in s
s = s.replace(old, new)

# 4) 新装饰精灵 + 地饰 + 暗角（插在 stall 精灵行之后）
old = "  S.decor.stall = makeSprite(normalize(paintStall(13), 15, 26));"
new = """  S.decor.stall = makeSprite(normalize(paintStall(13), 15, 26));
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
  }"""
assert old in s
s = s.replace(old, new)

# 5) 地饰平铺层（tiles 之后、实体之前）
old = "  const ents = [];"
new = """  // 1.5) 地饰平铺层（广场罗盘等）
  for (const gd of world.groundDecors || []) {
    const cv = S.ground && S.ground[gd.kind];
    if (cv) ctx.drawImage(cv, Math.round(gd.x - cv.width / 2 - cam.x), Math.round(gd.y - cv.height / 2 - cam.y));
  }

  const ents = [];"""
assert old in s
s = s.replace(old, new)

# 6) 装饰渲染分支：酒旗/酒桶/货箱
old = """    else if (d.kind === 'stall') ents.push"""
new = """    else if (d.kind === 'banner') ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.banner, px, py, cam) });
    else if (d.kind === 'barrel') ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.barrel, px, py, cam) });
    else if (d.kind === 'crate') ents.push({ y: py, draw: () => drawAnchored(ctx, S.decor.crate, px, py, cam) });
    else if (d.kind === 'stall') ents.push"""
assert old in s
s = s.replace(old, new)

# 7) 实体投影：主角
old = """      draw: () => {
        drawAnchored(ctx, cv, hero.x, hero.y, cam);
        if (hero.name) drawNameTag(ctx, hero.x - cam.x, hero.y - cam.y - 52, hero.name, '#f4df9a');
      },"""
new = """      draw: () => {
        drawShadow(ctx, hero.x - cam.x, hero.y - cam.y, 8);
        drawAnchored(ctx, cv, hero.x, hero.y, cam);
        if (hero.name) drawNameTag(ctx, hero.x - cam.x, hero.y - cam.y - 52, hero.name, '#f4df9a');
      },"""
assert old in s, 'hero ent'
s = s.replace(old, new)

# 8) 实体投影：守护
old = """      draw: () => {
        drawAnchored(ctx, cv, pet.x, pet.y, cam);
        drawNameTag(ctx, pet.x - cam.x, pet.y - cam.y - cv.height - 4, pet.name || '守护', '#8ae08a');
      },"""
new = """      draw: () => {
        drawShadow(ctx, pet.x - cam.x, pet.y - cam.y, isMonster ? Math.round(cv.width * 0.35) : 7);
        drawAnchored(ctx, cv, pet.x, pet.y, cam);
        drawNameTag(ctx, pet.x - cam.x, pet.y - cam.y - cv.height - 4, pet.name || '守护', '#8ae08a');
      },"""
assert old in s, 'pet ent'
s = s.replace(old, new)

# 9) 实体投影：NPC
old = "    ents.push({ y: n.y, draw: () => { drawAnchored(ctx, cv, n.x, n.y, cam); drawNameTag(ctx, n.x - cam.x, n.y - cam.y - 52, n.name, '#e0c060'); } });"
new = "    ents.push({ y: n.y, draw: () => { drawShadow(ctx, n.x - cam.x, n.y - cam.y, 8); drawAnchored(ctx, cv, n.x, n.y, cam); drawNameTag(ctx, n.x - cam.x, n.y - cam.y - 52, n.name, '#e0c060'); } });"
assert old in s, 'npc ent'
s = s.replace(old, new)

# 10) drawNameTag 升级：气泡 + 金边（并修复 textAlign 泄漏）
old = """function drawNameTag(ctx, x, y, text, color) {
  ctx.font = '9px "KaiTi", "SimSun", serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 6;
  ctx.fillStyle = 'rgba(10,8,6,0.55)';
  ctx.fillRect(x - w / 2, y - 9, w, 12);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 1);"""
new = """function drawNameTag(ctx, x, y, text, color) {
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
  ctx.textAlign = 'left';"""
assert old in s, 'nameTag'
s = s.replace(old, new)
# 删除旧函数尾部残留的 textAlign 还原（若有）
s = s.replace("""  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
  ctx.textAlign = 'left';
}""", """  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}""")

# 11) 灯笼暖光 + 暗角叠加（实体绘制之后、移动标记之前）
old = """  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.draw();"""
new = """  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.draw();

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
  if (S.vignette) ctx.drawImage(S.vignette, 0, 0);"""
assert old in s, 'drawWorld tail'
s = s.replace(old, new)

# 12) drawShadow 辅助函数（挂在 drawAnchored 后面）
old = "function drawNameTag(ctx, x, y, text, color) {"
new = """function drawShadow(ctx, px, py, halfW) {
  ctx.fillStyle = 'rgba(14,10,5,0.32)';
  ctx.beginPath();
  ctx.ellipse(px, py - 1.5, halfW, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawNameTag(ctx, x, y, text, color) {"""
assert old in s
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('game.js ok')
