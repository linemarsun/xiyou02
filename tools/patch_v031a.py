# -*- coding: utf-8 -*-
# v0.3.1 焕新 · 补丁 A：调色板 + pixel.js 地形/道具/建筑画师
import io, re

# ---------- constants.js 调色板追加 ----------
p = 'src/core/constants.js'
s = io.open(p, encoding='utf-8').read()
old = """  awningStripe: '#e8e0cf',"""
new = """  awningStripe: '#e8e0cf',
  // v0.3.1 焕新增补
  plasterHi: '#e6dcc4',
  timberDark: '#332818',
  timberHi: '#5a4630',
  latticeGold: '#a8813a',
  lanternGlow: '#e8a04a',
  bannerCloth: '#e8e0cf',
  bannerRed: '#b23a2e',"""
assert old in s
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('palette ok')

# ---------- pixel.js ----------
p = 'src/core/pixel.js'
s = io.open(p, encoding='utf-8').read()

def replace_fn(src, name, new_body):
    pat = re.compile(r'export function ' + name + r'\([^)]*\) \{.*?\n\}', re.S)
    m = pat.search(src)
    assert m, 'fn not found: ' + name
    return src[:m.start()] + new_body + src[m.end():]

# 1) 草地
grass = (
    "export function paintGrassTile(seed) {\n"
    "  const out = [R(0, 0, 16, 16, PAL.grass)];\n"
    "  const rnd = seeded(seed);\n"
    "  // 大块深浅色斑（草地斑驳感）\n"
    "  const blotches = 2 + Math.floor(rnd() * 2);\n"
    "  for (let i = 0; i < blotches; i++) {\n"
    "    const bx = Math.floor(rnd() * 12) - 2, by = Math.floor(rnd() * 12) - 2;\n"
    "    const bw = 5 + Math.floor(rnd() * 6), bh = 4 + Math.floor(rnd() * 5);\n"
    "    out.push(R(bx, by, bw, bh, PAL.grassDark));\n"
    "    if (rnd() > 0.5) out.push(R(bx + 1, by + 1, Math.max(1, bw - 3), Math.max(1, bh - 3), PAL.grassHi));\n"
    "  }\n"
    "  noise(out, 0, 0, 16, 16, [PAL.grassDark, PAL.grassHi, PAL.grassDark], 20, seed + 13);\n"
    "  // 草叶簇（三笔小草）\n"
    "  for (let i = 0; i < 3; i++) {\n"
    "    const px = 1 + Math.floor(rnd() * 13), py = 1 + Math.floor(rnd() * 11);\n"
    "    out.push(R(px, py, 1, 2, '#3e6e2a'), R(px + 1, py + 1, 1, 1, '#7aa855'), R(px - 1, py + 1, 1, 1, '#4e7e34'));\n"
    "  }\n"
    "  // 稀有小花\n"
    "  if (rnd() > 0.8) {\n"
    "    const fx = 2 + Math.floor(rnd() * 11), fy = 3 + Math.floor(rnd() * 10);\n"
    "    out.push(R(fx, fy, 1, 1, rnd() > 0.5 ? '#e8e0d0' : '#d8b04a'));\n"
    "  }\n"
    "  return out;\n"
    "}"
)
s = replace_fn(s, 'paintGrassTile', grass)

# 2) 石板路
stone = (
    "export function paintStoneTile(seed) {\n"
    "  const rnd = seeded(seed + 3);\n"
    "  const out = [R(0, 0, 16, 16, PAL.stoneRoad)];\n"
    "  // 两行石板，第二行错缝\n"
    "  const rows = [[0, 8, 0], [8, 8, 4]];\n"
    "  for (const [ry, rh, off] of rows) {\n"
    "    for (let sx = -off; sx < 16; sx += 7) {\n"
    "      const x0 = Math.max(0, sx);\n"
    "      const w2 = Math.min(6, 16 - x0);\n"
    "      if (w2 <= 0) continue;\n"
    "      const shade = rnd();\n"
    "      if (shade > 0.72) out.push(R(x0, ry, w2, rh, PAL.stoneRoadHi));\n"
    "      else if (shade < 0.22) out.push(R(x0, ry, w2, rh, PAL.stoneRoadDark));\n"
    "      out.push(R(x0, ry, w2, 1, PAL.stoneRoadHi)); // 石板上沿高光\n"
    "    }\n"
    "    out.push(R(0, ry + rh - 1, 16, 1, PAL.stoneRoadEdge)); // 行缝\n"
    "  }\n"
    "  noise(out, 0, 0, 16, 16, [PAL.stoneRoadDark, PAL.stoneRoadHi], 8, seed + 3);\n"
    "  return out;\n"
    "}"
)
s = replace_fn(s, 'paintStoneTile', stone)

# 3) 新道具画师（广场石板 / 罗盘 / 酒桶 / 货箱 / 酒旗）
props = """// 广场大石板（16×16 整板 + 十字缝 + 铆点）
export function paintPlazaTile(seed) {
  const out = [R(0, 0, 16, 16, '#8e8478')];
  out.push(R(0, 0, 16, 1, '#a89e90'), R(0, 0, 1, 16, '#a89e90'));
  out.push(R(0, 15, 16, 1, '#6e665a'), R(15, 0, 1, 16, '#6e665a'));
  out.push(R(3, 3, 1, 1, '#7e766a'), R(12, 3, 1, 1, '#7e766a'), R(3, 12, 1, 1, '#7e766a'), R(12, 12, 1, 1, '#7e766a'));
  noise(out, 0, 0, 16, 16, ['#968c7e', '#847a6e'], 10, seed + 5);
  return out;
}

// 广场罗盘地饰（48×48 平铺层）
export function paintCompass() {
  const out = [];
  for (const [r, c] of [[22, '#6e665a'], [21, '#a89e90'], [13, '#6e665a']]) {
    for (let a = 0; a < 360; a += 3) {
      const rad = a * Math.PI / 180;
      out.push(R(24 + Math.round(Math.cos(rad) * r), 24 + Math.round(Math.sin(rad) * r), 1, 1, c));
    }
  }
  for (let a = 0; a < 360; a += 45) {
    const rad = a * Math.PI / 180;
    for (let rr = 6; rr <= 19; rr += 1.5) {
      out.push(R(24 + Math.round(Math.cos(rad) * rr), 24 + Math.round(Math.sin(rad) * rr), 1, 1, '#7e766a'));
    }
  }
  out.push(R(22, 22, 5, 5, '#c9a227'), R(23, 23, 3, 3, '#e8c96a'));
  return out;
}

// 酒桶（10×12）
export function paintBarrel() {
  return [
    R(1, 1, 8, 10, '#8a6a42'),
    R(1, 1, 1, 10, '#a5824e'), R(8, 1, 1, 10, '#6a5030'),
    R(2, 1, 6, 1, '#a5824e'), R(3, 2, 4, 1, '#5a4228'),
    R(2, 3, 6, 1, '#4a3a28'), R(2, 8, 6, 1, '#4a3a28'),
    R(0, 11, 10, 1, 'rgba(0,0,0,0.3)'),
  ];
}

// 货箱（12×10）
export function paintCrate() {
  return [
    R(0, 1, 12, 9, '#a08050'),
    R(0, 1, 12, 1, '#c0a068'), R(0, 9, 12, 1, '#7a6038'),
    R(0, 1, 1, 9, '#c0a068'), R(11, 1, 1, 9, '#7a6038'),
    R(1, 2, 10, 1, '#7a6038'), R(1, 8, 10, 1, '#7a6038'),
    R(2, 4, 8, 1, '#8a6e44'), R(2, 6, 8, 1, '#8a6e44'),
    R(1, 3, 1, 5, '#b09058'), R(10, 3, 1, 5, '#8a6e44'),
    R(0, 10, 12, 1, 'rgba(0,0,0,0.3)'),
  ];
}

// 酒旗幡（14×40，杆 + 旗布）
export function paintBanner() {
  return [
    R(1, 0, 2, 40, '#4a3826'), R(1, 0, 1, 40, '#6a5238'),
    R(3, 2, 9, 2, '#4a3826'),
    R(4, 4, 8, 16, PAL.bannerCloth),
    R(4, 4, 8, 1, PAL.bannerRed), R(4, 19, 8, 1, PAL.bannerRed),
    R(4, 4, 1, 16, PAL.bannerRed), R(11, 4, 1, 16, PAL.bannerRed),
    R(6, 8, 4, 6, PAL.bannerRed), R(7, 9, 2, 4, PAL.bannerCloth),
    R(6, 20, 8, 2, 'rgba(0,0,0,0.18)'),
  ];
}

"""
anchor = '// 中式坡顶建筑：参数化生成。footprint 单位像素；门朝南。'
assert anchor in s, 'anchor missing'
s = s.replace(anchor, props + anchor)

# 4) 建筑画师重造
building = """export function paintBuilding(cfg) {
  const { w, h, roofH = 12, sign = '', signBg = PAL.signGold, banner = false } = cfg;
  const x0 = 0;
  const out = [];

  // 正脊 + 两端鸱吻（上翘）
  out.push(R(x0 - 2, 0, w + 4, 3, PAL.roofRidge));
  out.push(R(x0 - 2, 0, w + 4, 1, PAL.roofTileHi));
  out.push(R(x0 - 4, -3, 2, 5, PAL.roofRidge), R(x0 + w + 2, -3, 2, 5, PAL.roofRidge));
  out.push(R(x0 - 4, -3, 1, 2, PAL.roofTileHi), R(x0 + w + 3, -3, 1, 2, PAL.roofTileHi));
  // 双坡瓦行 + 檐口
  out.push(...roofRows(x0 - 4, 3, w + 8, Math.max(1, Math.floor((roofH - 2) / 3)), PAL));
  out.push(R(x0 - 4, roofH - 1, w + 8, 1, PAL.roofTileDark));
  out.push(R(x0 - 5, roofH, w + 10, 2, PAL.roofTileDark));
  out.push(R(x0 - 5, roofH + 1, w + 10, 1, PAL.roofRidge));
  // 檐下阴影带 + 深木横枋
  out.push(R(x0 - 2, roofH + 3, w + 4, 1, '#221a10'));
  out.push(R(x0 - 2, roofH + 4, w + 4, 3, PAL.timberDark));
  out.push(R(x0 - 2, roofH + 4, w + 4, 1, PAL.timberHi));

  // 墙体（暖白灰 + 裙墙沉降）
  const wallY = roofH + 7;
  const wallH = h;
  out.push(R(x0, wallY, w, wallH, PAL.wallPlaster));
  noise(out, x0, wallY, w, wallH, [PAL.wallPlasterDark], Math.floor(w * wallH / 48), 1234);
  out.push(R(x0, wallY, w, 1, PAL.wallPlasterDark));
  out.push(R(x0, wallY + wallH - 3, w, 3, PAL.wallPlasterDark));
  out.push(R(x0, wallY + wallH - 3, w, 1, '#b8ac92'));
  // 木构角柱
  for (const cx of [x0, x0 + w - 3]) {
    out.push(R(cx, wallY, 3, wallH, PAL.timberDark));
    out.push(R(cx, wallY, 1, wallH, PAL.timberHi));
    out.push(R(cx + 2, wallY, 1, wallH, '#221a10'));
  }
  // 门框中柱 + 门洞
  const doorW = 12;
  const doorX = x0 + Math.floor((w - doorW) / 2);
  out.push(R(doorX - 3, wallY, 3, wallH, PAL.timberDark));
  out.push(R(doorX + doorW, wallY, 3, wallH, PAL.timberDark));
  out.push(R(doorX - 3, wallY, 1, wallH, PAL.timberHi));
  out.push(R(doorX + doorW, wallY, 1, wallH, '#221a10'));
  const doorTop = wallY + 6;
  const doorBottom = wallY + wallH;
  out.push(R(doorX, doorTop, doorW, doorBottom - doorTop, PAL.woodBrownDark));
  out.push(R(doorX + 1, doorTop + 1, doorW - 2, doorBottom - doorTop - 1, '#3a2c1a'));
  out.push(R(doorX + 1, doorTop + 1, doorW - 2, 1, PAL.woodBrown));
  out.push(R(doorX + Math.floor(doorW / 2), doorTop + 1, 1, doorBottom - doorTop - 2, PAL.woodBrownDark));
  // 门钉（两排金钉）
  for (const dy of [doorTop + 3, doorTop + 8]) {
    for (const dxx of [doorX + 2, doorX + 5, doorX + 9]) out.push(R(dxx, dy, 1, 1, PAL.hiltGold));
  }
  // 门槛石
  out.push(R(doorX - 1, doorBottom - 1, doorW + 2, 1, PAL.wallBrickDark));
  // 门两侧墙灯笼（暖光）
  out.push(R(doorX - 3, wallY + 3, 3, 5, '#221a10'));
  out.push(R(doorX - 3, wallY + 4, 3, 3, PAL.lanternGlow));
  out.push(R(doorX + doorW, wallY + 3, 3, 5, '#221a10'));
  out.push(R(doorX + doorW, wallY + 4, 3, 3, PAL.lanternGlow));
  // 格窗（金漆窗棂 + 窗台）
  const winY = wallY + 5;
  for (const wx of [x0 + 6, x0 + w - 13]) {
    if (wx + 7 < doorX - 3 || wx > doorX + doorW + 3) {
      out.push(R(wx, winY, 7, 7, PAL.timberDark));
      out.push(R(wx + 1, winY + 1, 5, 5, PAL.windowDark));
      out.push(R(wx + 3, winY + 1, 1, 5, PAL.latticeGold), R(wx + 1, winY + 3, 5, 1, PAL.latticeGold));
      out.push(R(wx, winY + 7, 7, 1, '#b8ac92'));
    }
  }
  // 匾额
  if (sign) {
    const sw = Math.max(16, sign.length * 10 + 6);
    const sx = x0 + Math.floor((w - sw) / 2);
    const sy = wallY + 3;
    out.push(R(sx, sy, sw, 9, signBg));
    out.push(R(sx, sy, sw, 1, '#f0d878'));
    out.push(R(sx, sy + 8, sw, 1, PAL.signInk));
    out.push(R(sx - 1, sy, 1, 9, PAL.signInk), R(sx + sw, sy, 1, 9, PAL.signInk));
    out.push(R(sx + 1, sy + 1, 1, 7, 'rgba(255,255,255,0.25)'));
  }
  // 酒旗幡（伸出左墙）
  if (banner) {
    out.push(R(x0 - 9, wallY - 2, 2, wallH + 2, PAL.timberDark));
    out.push(R(x0 - 9, wallY - 2, 1, wallH + 2, PAL.timberHi));
    out.push(R(x0 - 9, wallY - 2, 9, 2, PAL.timberDark));
    out.push(R(x0 - 7, wallY, 7, 15, PAL.bannerCloth));
    out.push(R(x0 - 7, wallY, 7, 1, PAL.bannerRed), R(x0 - 7, wallY + 14, 7, 1, PAL.bannerRed));
    out.push(R(x0 - 7, wallY, 1, 15, PAL.bannerRed), R(x0 - 1, wallY, 1, 15, PAL.bannerRed));
    out.push(R(x0 - 5, wallY + 4, 3, 6, PAL.bannerRed));
    out.push(R(x0 - 4, wallY + 5, 1, 4, PAL.bannerCloth));
  }
  // 贴地阴影
  out.push(R(x0 - 3, wallY + wallH, w + 6, 2, 'rgba(0,0,0,0.3)'));
  return out;
}"""
s = replace_fn(s, 'paintBuilding', building)

# 5) 匾额金字定位同步（wallY 下移 1px）
old_sign = 'return { x: Math.floor((cfg.w - sw) / 2), y: cfg.roofH + 9, w: sw, h: 9 };'
new_sign = 'return { x: Math.floor((cfg.w - sw) / 2), y: cfg.roofH + 10, w: sw, h: 9 };'
assert old_sign in s
s = s.replace(old_sign, new_sign)

io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('pixel.js ok')
