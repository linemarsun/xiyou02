// rects → 离屏精灵缓存（浏览器端）

// 规范化：平移到 (0,0) 起点，记录锚点在精灵内的位置
export function normalize(rects, ax, ay) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const r of rects) {
    minX = Math.min(minX, r.x); minY = Math.min(minY, r.y);
    maxX = Math.max(maxX, r.x + r.w); maxY = Math.max(maxY, r.y + r.h);
  }
  const dx = -minX, dy = -minY;
  return {
    w: maxX - minX, h: maxY - minY,
    ax: ax + dx, ay: ay + dy,
    rects: rects.map(r => ({ ...r, x: r.x + dx, y: r.y + dy })),
  };
}

export function makeSprite(norm) {
  const cv = document.createElement('canvas');
  cv.width = norm.w; cv.height = norm.h;
  const ctx = cv.getContext('2d');
  for (const r of norm.rects) {
    ctx.fillStyle = r.c;
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  return cv;
}

// tile 精灵（16×16）
export function makeTileSprite(painter) {
  const cv = document.createElement('canvas');
  cv.width = 16; cv.height = 16;
  const ctx = cv.getContext('2d');
  for (const r of painter) {
    ctx.fillStyle = r.c;
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  return cv;
}

// 镜像精灵（right 方向）
export function mirrorSprite(cv) {
  const out = document.createElement('canvas');
  out.width = cv.width; out.height = cv.height;
  const ctx = out.getContext('2d');
  ctx.translate(cv.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(cv, 0, 0);
  return out;
}
