# -*- coding: utf-8 -*-
# v0.3.1 焕新 · 补丁 C：battle.js + ui.js + title.js 视觉精修
import io, re

def replace_fn(src, name, new_body, exported=False):
    kw = 'export function ' if exported else 'function '
    pat = re.compile(re.escape(kw) + name + r'\([^)]*\) \{.*?\n\}', re.S)
    m = pat.search(src)
    assert m, 'fn not found: ' + name
    return src[:m.start()] + new_body + src[m.end():]

# ---------- battle.js ----------
p = 'src/render/battle.js'
s = io.open(p, encoding='utf-8').read()

# 1) 天空：真渐变 + 晚霞染带
old = """  const skyBands = [['#2a3448', 0, 34], ['#3a4a62', 34, 78], ['#5a6a80', 78, 120], ['#8a9aa8', 120, 160]];
  for (const [c, y0, y1] of skyBands) { ctx.fillStyle = c; ctx.fillRect(0, y0, VIEW_W, y1 - y0); }"""
new = """  const sky = ctx.createLinearGradient(0, 0, 0, 160);
  sky.addColorStop(0, '#1f2a44');
  sky.addColorStop(0.55, '#3a4a66');
  sky.addColorStop(1, '#7a8ba0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 160);
  ctx.fillStyle = 'rgba(215,150,90,0.16)';
  ctx.fillRect(0, 118, VIEW_W, 42);"""
assert old in s, 'battle sky'
s = s.replace(old, new)

# 2) 地面：渐变草地
old = """  ctx.fillStyle = '#4e6e34';
  ctx.fillRect(0, 160, VIEW_W, VIEW_H - 160);
  ctx.fillStyle = '#44622c';
  ctx.fillRect(0, groundY - 40, VIEW_W, 40);"""
new = """  const ground = ctx.createLinearGradient(0, 160, 0, VIEW_H);
  ground.addColorStop(0, '#5a7a3e');
  ground.addColorStop(0.5, '#4a6634');
  ground.addColorStop(1, '#38502a');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 160, VIEW_W, VIEW_H - 160);"""
assert old in s, 'battle ground'
s = s.replace(old, new)

# 3) 阵营地台（站位阴影前）
old = """  // 站位阴影
  for (const u of B.units) {"""
new = """  // 阵营地台（我方亮 / 敌方暗）
  ctx.fillStyle = 'rgba(240,255,220,0.07)';
  ctx.beginPath(); ctx.ellipse(140, 292, 122, 48, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(90,30,10,0.10)';
  ctx.beginPath(); ctx.ellipse(380, 230, 112, 44, 0, 0, Math.PI * 2); ctx.fill();
  // 站位阴影
  for (const u of B.units) {"""
assert old in s, 'battle platforms'
s = s.replace(old, new)

# 4) 主角行动箭头（指挥阶段指向主角）
old = """    const dx = Math.round(p.x - w / 2), dy = Math.round(p.y - h + bob);
    ctx.drawImage(cv, dx, dy, w, h);"""
new = """    const dx = Math.round(p.x - w / 2), dy = Math.round(p.y - h + bob);
    ctx.drawImage(cv, dx, dy, w, h);
    // 行动指示箭头（指挥阶段 = 主角回合）
    if (B.phase === 'command' && u.side === 'ally' && u === B.units[0]) {
      const ay = dy - 10 + Math.round(Math.sin(time * 5) * 2);
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(p.x - 5, ay - 7); ctx.lineTo(p.x + 5, ay - 7); ctx.lineTo(p.x, ay);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,80,10,0.7)';
      ctx.stroke();
    }"""
assert old in s, 'battle arrow'
s = s.replace(old, new)

# 5) 命令菜单按钮立体化
old = """      const hover = mouse.inside && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
      ctx.fillStyle = hover ? 'rgba(201,162,39,0.35)' : 'rgba(60,44,20,0.8)';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = PAL.uiBorder;
      ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);"""
new = """      const hover = mouse.inside && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
      ctx.fillStyle = hover ? 'rgba(74,56,24,0.95)' : 'rgba(44,33,21,0.92)';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = 'rgba(255,236,170,0.16)';
      ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(b.x + 1, b.y + b.h - 2, b.w - 2, 1);
      ctx.strokeStyle = hover ? '#ffe9a0' : PAL.uiBorder;
      ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);"""
assert old in s, 'battle menu btn'
s = s.replace(old, new)

# 6) 全屏暗角（函数末尾）
old = """    ctx.font = '10px "KaiTi", "SimSun", serif';"""
# 在 win/lose overlay 的最后字号后追加暗角 —— 更稳妥：直接在函数 return 前找不到 return；
# 用「第 X 回合」所在段落之后的内容定位不可靠，改为在 drawBattle 函数体末尾插入。
m = re.search(r'export function drawBattle\(ctx, G\) \{', s)
assert m
# 找函数结束（列 0 的 "}"）
tail = s[m.start():]
end = tail.index('\n}\n')
body_end = m.start() + end
inject = """
  // 全屏暗角
  if (S.vignette) ctx.drawImage(S.vignette, 0, 0);
"""
s = s[:body_end] + inject + s[body_end:]

io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('battle.js ok')

# ---------- ui.js ----------
p = 'src/render/ui.js'
s = io.open(p, encoding='utf-8').read()

# 1) panel：渐变底 + 双边框 + 四角金钉
old = """function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(16,12,8,${alpha})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PAL.uiBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(201,162,39,0.35)';
  ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
}"""
new = """function panel(ctx, x, y, w, h, alpha = 0.86) {
  const a = Math.max(0, Math.min(1, alpha));
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, `rgba(36,28,18,${Math.min(1, a + 0.06)})`);
  g.addColorStop(1, `rgba(13,10,6,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(201,162,39,0.7)';
  ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
  ctx.fillStyle = '#e8c96a';
  for (const [sx, sy] of [[3, 3], [w - 6, 3], [3, h - 6], [w - 6, h - 6]]) {
    ctx.fillRect(x + sx, y + sy, 3, 3);
  }
}"""
assert old in s, 'panel'
s = s.replace(old, new)

# 2) bar：光泽 + 双色描边
old = """function bar(ctx, x, y, w, h, color, bg, ratio, label) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, ratio))), h);
  ctx.strokeStyle = '#000';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);"""
new = """function bar(ctx, x, y, w, h, color, bg, ratio, label) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  const fw = Math.round((w - 2) * Math.max(0, Math.min(1, ratio)));
  ctx.fillRect(x + 1, y + 1, fw, h - 2);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x + 1, y + 1, fw, 1);
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(201,162,39,0.4)';
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);"""
assert old in s, 'bar'
s = s.replace(old, new)

# 3) 操作栏按钮立体化
old = """    const hov = hoverBtn === b.id;
    ctx.fillStyle = hov ? '#3a2c14' : '#241a10';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = hov ? PAL.uiBorderHi : PAL.uiBorder;
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);"""
new = """    const hov = hoverBtn === b.id;
    ctx.fillStyle = hov ? '#4a3a1e' : '#2c2115';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = 'rgba(255,230,160,0.16)';
    ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(b.x + 1, b.y + b.h - 2, b.w - 2, 1);
    ctx.strokeStyle = hov ? '#ffe9a0' : 'rgba(201,162,39,0.5)';
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);"""
assert old in s, 'action bar btn'
s = s.replace(old, new)

# 4) 聊天框旧行渐隐
old = """  chat.slice(-4).forEach((m, i) => {
    ctx.fillStyle = m.color || '#d8ccb0';
    ctx.fillText(m.text, cx + 6, cy + 14 + i * 14);
  });"""
new = """  chat.slice(-4).forEach((m, i) => {
    ctx.globalAlpha = 0.55 + 0.15 * i;
    ctx.fillStyle = m.color || '#d8ccb0';
    ctx.fillText(m.text, cx + 6, cy + 14 + i * 14);
  });
  ctx.globalAlpha = 1;"""
assert old in s, 'chat fade'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('ui.js ok')

# ---------- title.js ----------
p = 'src/render/title.js'
s = io.open(p, encoding='utf-8').read()

# 1) 标题页：内框 + 印章
old = """export function drawTitle(ctx, backdropCv, hasSave, hoverId) {
  ctx.drawImage(backdropCv, 0, 0);"""
new = """export function drawTitle(ctx, backdropCv, hasSave, hoverId) {
  ctx.drawImage(backdropCv, 0, 0);
  // 装饰内框（双线）
  ctx.strokeStyle = 'rgba(201,162,39,0.5)';
  ctx.strokeRect(14.5, 14.5, VIEW_W - 29, VIEW_H - 29);
  ctx.strokeStyle = 'rgba(120,90,30,0.35)';
  ctx.strokeRect(18.5, 18.5, VIEW_W - 37, VIEW_H - 37);
  // 朱红印章
  ctx.fillStyle = '#8a2a20';
  ctx.fillRect(VIEW_W / 2 + 128, 90, 15, 15);
  ctx.fillStyle = '#b23a2e';
  ctx.fillRect(VIEW_W / 2 + 129, 91, 13, 13);
  ctx.fillStyle = '#f0e0c0';
  ctx.fillRect(VIEW_W / 2 + 132, 94, 2, 7);
  ctx.fillRect(VIEW_W / 2 + 136, 94, 2, 7);
  ctx.fillRect(VIEW_W / 2 + 132, 100, 6, 1);"""
assert old in s, 'title frame'
s = s.replace(old, new)

# 2) 版本行更新
old = "  ctx.fillText('v0.1.0「长安初见」· 一个角色 · 一个守护 · 一座城', 8, VIEW_H - 8);"
new = "  ctx.fillText('v0.3.1「焕新」· 长安城 · 东郊历练 · 集市与驯守', 8, VIEW_H - 8);"
assert old in s, 'version line'
s = s.replace(old, new)

# 3) goldButton 立体化
old = """function goldButton(ctx, b, hover) {
  ctx.fillStyle = hover ? 'rgba(74,56,24,0.95)' : 'rgba(42,32,16,0.92)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = hover ? '#ffe9a0' : PAL.uiBorderHi;"""
new = """function goldButton(ctx, b, hover) {
  ctx.fillStyle = hover ? 'rgba(74,56,24,0.95)' : 'rgba(42,32,16,0.92)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = 'rgba(255,240,180,0.16)';
  ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(b.x + 1, b.y + b.h - 2, b.w - 2, 1);
  ctx.strokeStyle = hover ? '#ffe9a0' : PAL.uiBorderHi;"""
assert old in s, 'goldButton'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('title.js ok')
