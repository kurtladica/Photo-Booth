/* K-BOOTH LDR template art engine — 15 Korean-style two-person designs. */
(() => {
  'use strict';

  const SERIF = '"Gowun Batang", Georgia, serif';
  const SANS = '"Jost", "Segoe UI", sans-serif';
  const SCRIPT = 'italic ' + SERIF;

  const CATEGORIES = ['All', 'Romantic', 'Vintage', 'Cute', 'Minimalist', 'Luxe', 'Seasonal', 'Special', 'Retro', 'Travel'];

  /* ---------------- drawing helpers ---------------- */
  function rr(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function fillRR(ctx, x, y, w, h, r, color) {
    ctx.save();
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function arch(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + rad);
    ctx.arc(x + rad, y + rad, rad, Math.PI, 0);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  }

  function heartPath(ctx, cx, cy, size) {
    const s = size / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.75);
    ctx.bezierCurveTo(cx - s * 1.35, cy - s * 0.25, cx - s * 0.55, cy - s * 1.15, cx, cy - s * 0.35);
    ctx.bezierCurveTo(cx + s * 0.55, cy - s * 1.15, cx + s * 1.35, cy - s * 0.25, cx, cy + s * 0.75);
    ctx.closePath();
  }

  function heart(ctx, cx, cy, size, color, alpha = 1, rotation = 0) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    heartPath(ctx, 0, 0, size);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function star(ctx, cx, cy, r, color, points = 5, alpha = 1, rotation = -Math.PI / 2) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i += 1) {
      const rad = i % 2 === 0 ? r : r * 0.44;
      const a = rotation + (i * Math.PI) / points;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function sparkle(ctx, cx, cy, s, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - s);
    ctx.quadraticCurveTo(cx + s * 0.18, cy - s * 0.18, cx + s, cy);
    ctx.quadraticCurveTo(cx + s * 0.18, cy + s * 0.18, cx, cy + s);
    ctx.quadraticCurveTo(cx - s * 0.18, cy + s * 0.18, cx - s, cy);
    ctx.quadraticCurveTo(cx - s * 0.18, cy - s * 0.18, cx, cy - s);
    ctx.fill();
    ctx.restore();
  }

  function cloud(ctx, cx, cy, w, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    const h = w * 0.32;
    ctx.beginPath();
    ctx.arc(cx - w * 0.28, cy, h * 0.72, 0, Math.PI * 2);
    ctx.arc(cx - w * 0.05, cy - h * 0.38, h * 0.9, 0, Math.PI * 2);
    ctx.arc(cx + w * 0.24, cy - h * 0.12, h * 0.78, 0, Math.PI * 2);
    ctx.arc(cx + w * 0.4, cy + h * 0.16, h * 0.55, 0, Math.PI * 2);
    ctx.rect(cx - w * 0.48, cy + h * 0.05, w * 0.88, h * 0.62);
    ctx.fill();
    ctx.restore();
  }

  function snowflake(ctx, cx, cy, r, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, r * 0.09);
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55);
      ctx.lineTo(cx + Math.cos(a + 0.65) * r * 0.8, cy + Math.sin(a + 0.65) * r * 0.8);
      ctx.moveTo(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55);
      ctx.lineTo(cx + Math.cos(a - 0.65) * r * 0.8, cy + Math.sin(a - 0.65) * r * 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function bauble(ctx, cx, cy, r, color, fill) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.1, r * 0.09);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r - r * 0.5);
    ctx.lineTo(cx, cy - r);
    ctx.stroke();
    ctx.strokeRect(cx - r * 0.24, cy - r - r * 0.22, r * 0.48, r * 0.24);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.stroke();
    ctx.globalAlpha *= 0.55;
    ctx.beginPath();
    ctx.arc(cx - r * 0.3, cy - r * 0.28, r * 0.36, Math.PI * 0.85, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  }

  function holly(ctx, cx, cy, size, leafColor, berryColor) {
    ctx.save();
    ctx.translate(cx, cy);
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.scale(side, 1);
      ctx.fillStyle = leafColor;
      ctx.beginPath();
      ctx.moveTo(size * 0.06, 0);
      ctx.quadraticCurveTo(size * 0.55, -size * 0.52, size, -size * 0.06);
      ctx.quadraticCurveTo(size * 0.55, size * 0.36, size * 0.06, 0);
      ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle = berryColor;
    [[-size * 0.14, size * 0.14], [size * 0.14, size * 0.16], [0, size * 0.32]].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(bx, by, size * 0.12, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function tape(ctx, cx, cy, w, h, angle, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.82;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#ffffff';
    for (let i = -w / 2 + 6; i < w / 2; i += 12) ctx.fillRect(i, -h / 2, 3, h);
    ctx.restore();
  }

  function spaced(ctx, value, cx, y, size, tracking, font, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `${size}px ${font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const chars = Array.from(String(value).toUpperCase());
    let total = 0;
    chars.forEach((ch) => { total += ctx.measureText(ch).width + tracking; });
    total -= tracking;
    let x = cx - total / 2;
    chars.forEach((ch) => {
      ctx.fillText(ch, x, y);
      x += ctx.measureText(ch).width + tracking;
    });
    ctx.restore();
    return total;
  }

  function fitText(ctx, value, cx, y, size, font, color, maxWidth, align = 'center') {
    ctx.save();
    let current = size;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    for (;;) {
      ctx.font = `${current}px ${font}`;
      if (ctx.measureText(value).width <= maxWidth || current <= 10) break;
      current -= 1;
    }
    ctx.fillText(value, cx, y);
    ctx.restore();
  }

  function label(ctx, value, x, y, size, color, tracking = 2, weight = 500) {
    spaced(ctx, value, x, y, size, tracking, `"Jost", sans-serif`, color);
  }

  let grainTile = null;
  function grain(ctx, w, h, alpha = 0.08) {
    if (!grainTile) {
      grainTile = document.createElement('canvas');
      grainTile.width = 180;
      grainTile.height = 180;
      const g = grainTile.getContext('2d');
      const data = g.createImageData(180, 180);
      for (let i = 0; i < data.data.length; i += 4) {
        const v = Math.random() * 255;
        data.data[i] = v;
        data.data[i + 1] = v;
        data.data[i + 2] = v;
        data.data[i + 3] = Math.random() * 120;
      }
      g.putImageData(data, 0, 0);
    }
    const pattern = ctx.createPattern(grainTile, 'repeat');
    if (!pattern) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function dashed(ctx, x1, y1, x2, y2, color, width = 2, dash = [6, 7]) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function pixelHeart(ctx, cx, cy, size, color) {
    const cells = [
      [0, 1, 1, 0, 0, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 0],
      [0, 0, 1, 1, 1, 1, 0, 0],
      [0, 0, 0, 1, 1, 0, 0, 0],
    ];
    const cell = size / 8;
    ctx.save();
    ctx.fillStyle = color;
    cells.forEach((row, ry) => row.forEach((on, rx) => {
      if (on) ctx.fillRect(cx - size / 2 + rx * cell, cy - (size * 0.38) + ry * cell, cell + 0.4, cell + 0.4);
    }));
    ctx.restore();
  }

  function plane(ctx, cx, cy, size, color, angle = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.7, -size * 0.55);
    ctx.lineTo(-size * 0.3, 0);
    ctx.lineTo(-size * 0.7, size * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function pin(ctx, x, y, color, s = 12) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - s * 0.55, y + s * 0.6);
    ctx.lineTo(x, y + s * 1.8);
    ctx.lineTo(x + s * 0.55, y + s * 0.6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, s * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // A dotted flight path that bows up above the two points.
  function routeLine(ctx, x1, y1, x2, y2, color, opts = {}) {
    const bow = opts.bow === undefined ? Math.max(24, Math.abs(x2 - x1) * 0.22) : opts.bow;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = opts.width || 1.8;
    ctx.setLineDash(opts.dash || [6, 8]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - bow, x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  // Ticket barcode: a fixed pattern of bars, so every print looks the same.
  function barcode(ctx, x, y, w, h, color) {
    ctx.save();
    ctx.fillStyle = color;
    let seed = 17;
    let cursor = 0;
    while (cursor < w - 3) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const bar = 1 + (seed % 3);
      const gap = 1 + ((seed >> 5) % 3);
      const draw = Math.min(bar, w - cursor);
      if (draw > 0) ctx.fillRect(x + cursor, y, draw, h);
      cursor += bar + gap;
    }
    ctx.restore();
  }

  // Round postage stamp with a scalloped, perforated edge.
  function stampRing(ctx, cx, cy, r, color, opts = {}) {
    const teeth = opts.teeth || 28;
    const bump = opts.bump || r * 0.07;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= teeth * 2; i += 1) {
      const a = (i * Math.PI * 2) / (teeth * 2);
      const rad = i % 2 === 0 ? r + bump : r;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = opts.fill || 'rgba(255,255,255,0.1)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = opts.width || 1.6;
    ctx.stroke();
    if (opts.inner !== false) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(4, r - bump * 1.8), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function ribbonBow(ctx, cx, cy, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.ellipse(cx + side * size * 0.72, cy, size * 0.72, size * 0.44, side * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx, cy + size * 0.1);
      ctx.lineTo(cx + side * size * 1.05, cy + size * 1.15);
      ctx.lineTo(cx + side * size * 0.28, cy + size * 0.9);
      ctx.closePath();
      ctx.fill();
    });
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function leaf(ctx, cx, cy, size, angle, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.28, size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function ears(ctx, x, y, w, type) {
    // Drawn above a photo frame whose top-left is (x, y).
    const cx = x + w / 2;
    if (type === 'bunny') {
      ctx.save();
      [[-1, -0.14], [1, 0.14]].forEach(([side, offset], i) => {
        ctx.save();
        ctx.translate(cx + offset * w * 2, y - 2);
        ctx.rotate(side * (i === 0 ? 0.16 : 0.12));
        ctx.fillStyle = '#fffdfb';
        ctx.strokeStyle = 'rgba(120,90,100,0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -w * 0.045, w * 0.055, w * 0.115, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f7c6d2';
        ctx.beginPath();
        ctx.ellipse(0, -w * 0.05, w * 0.025, w * 0.07, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = '#b98a69';
      ctx.strokeStyle = 'rgba(90,60,50,0.22)';
      ctx.lineWidth = 2;
      [-1, 1].forEach((side) => {
        const ex = cx + side * w * 0.3;
        const ey = y + 2;
        ctx.beginPath();
        ctx.arc(ex, ey, w * 0.095, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e8c3aa';
        ctx.beginPath();
        ctx.arc(ex, ey, w * 0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b98a69';
      });
      ctx.restore();
    }
  }

  function flower(ctx, cx, cy, r, petal, center) {
    ctx.save();
    ctx.fillStyle = petal;
    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.5, r * 0.34, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = center;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function seeded(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  // Warm metal gradient for frames, rules and seals.
  function gold(ctx, x, y, w, h, vertical = false) {
    const g = vertical
      ? ctx.createLinearGradient(x, y, x, y + h)
      : ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, '#8a6a2f');
    g.addColorStop(0.22, '#d8b768');
    g.addColorStop(0.48, '#f8ecbe');
    g.addColorStop(0.72, '#c9a45a');
    g.addColorStop(1, '#8a6a2f');
    return g;
  }

  function diamond(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function divider(ctx, cx, y, w, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, y);
    ctx.lineTo(cx - 12, y);
    ctx.moveTo(cx + 12, y);
    ctx.lineTo(cx + w / 2, y);
    ctx.stroke();
    diamond(ctx, cx, y, 4.5, color);
    diamond(ctx, cx - w / 2, y, 2, color);
    diamond(ctx, cx + w / 2, y, 2, color);
    ctx.restore();
  }

  function decoCorner(ctx, x, y, size, color, flipX = 1, flipY = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flipX, flipY);
    ctx.strokeStyle = color;
    for (let i = 0; i < 3; i += 1) {
      const s = size - i * (size * 0.24);
      ctx.lineWidth = i === 0 ? 1.6 : 0.9;
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.lineTo(0, 0);
      ctx.lineTo(s, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function marbleBg(ctx, w, h, base = '#f8f5ef', vein = '#9b948a', seed = 7) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    const rand = seeded(seed);
    ctx.save();
    ctx.strokeStyle = vein;
    for (let i = 0; i < 18; i += 1) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 70 + rand() * 240;
      const a = rand() * Math.PI * 2;
      ctx.globalAlpha = 0.05 + rand() * 0.13;
      ctx.lineWidth = 0.5 + rand() * 1.7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + Math.cos(a) * len * 0.45, y + Math.sin(a) * len * 0.45,
        x + Math.cos(a + 0.9) * len * 0.75, y + Math.sin(a + 0.9) * len * 0.75,
        x + Math.cos(a + 0.25) * len, y + Math.sin(a + 0.25) * len,
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function bubbles(ctx, list, color) {
    list.forEach(([x, y, r, a]) => {
      ctx.save();
      ctx.globalAlpha = a === undefined ? 0.55 : a;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha *= 0.16;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    });
  }

  function pine(ctx, x, y, size, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, size);
    ctx.stroke();
    for (let i = 0; i < 5; i += 1) {
      const t = 0.25 + i * 0.16;
      const len = size * (0.34 - i * 0.045);
      ctx.beginPath();
      ctx.moveTo(0, size * t);
      ctx.lineTo(-len, size * (t + 0.12));
      ctx.moveTo(0, size * t);
      ctx.lineTo(len, size * (t + 0.12));
      ctx.stroke();
    }
    ctx.restore();
  }

  function sprig(ctx, x, y, size, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * 0.18, -size * 0.5, 0, -size);
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const t = 0.2 + i * 0.19;
      const w = size * 0.11;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.ellipse(-w, -size * t, w, size * 0.05, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.ellipse(w, -size * (t + 0.06), w, size * 0.05, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------------- photo slots ---------------- */
  function drawPlaceholder(ctx, x, y, w, h, who) {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    if (who === 'A') {
      grad.addColorStop(0, '#fbe3e8');
      grad.addColorStop(1, '#e9d9f2');
    } else {
      grad.addColorStop(0, '#dce9f7');
      grad.addColorStop(1, '#e7def4');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    heart(ctx, x + w / 2, y + h / 2, Math.min(w, h) * 0.25, 'rgba(255,255,255,0.85)');
    ctx.fillStyle = 'rgba(90,60,75,0.5)';
    ctx.font = `500 ${Math.max(10, w * 0.045)}px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('PARTNER ' + who, x + w / 2, y + h / 2 + Math.min(w, h) * 0.2);
  }

  function photo(ctx, data, who, index, opts) {
    const entry = (data.photos[who] || [])[index];
    const source = entry && entry.img ? entry.img : data.samples[who];
    const adjust = entry && data.adjust && data.adjust[entry.id] ? data.adjust[entry.id] : null;
    const zoom = adjust && adjust.zoom ? adjust.zoom : 1;
    const ox = adjust && adjust.x ? adjust.x : 0;
    const oy = adjust && adjust.y ? adjust.y : 0;
    const x = opts.x;
    const y = opts.y;
    const w = opts.w;
    const h = opts.h;
    const radius = opts.radius || 0;
    const rotation = opts.rotate || 0;
    const mat = opts.mat || 0;
    const matColor = opts.matColor || '#fffdf9';

    ctx.save();
    if (rotation) {
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.translate(-(x + w / 2), -(y + h / 2));
    }
    if (opts.shadow !== false) {
      ctx.save();
      ctx.shadowColor = 'rgba(50,30,38,0.24)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 9;
      fillRR(ctx, x - mat, y - mat, w + mat * 2, h + mat * 2, radius + mat, mat === 0 ? '#000' : matColor);
      ctx.restore();
    }
    if (mat > 0) fillRR(ctx, x - mat, y - mat, w + mat * 2, h + mat * 2, radius + mat, matColor);

    ctx.save();
    if (opts.shape === 'arch') {
      arch(ctx, x, y, w, h, Math.min(w / 2, h));
      ctx.clip();
    } else if (opts.shape === 'oval') {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.clip();
    } else if (radius) {
      rr(ctx, x, y, w, h, radius);
      ctx.clip();
    } else {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
    }
    if (!source) {
      drawPlaceholder(ctx, x, y, w, h, who);
    } else {
      const iw = source.naturalWidth || source.width;
      const ih = source.naturalHeight || source.height;
      const scale = Math.max(w / iw, h / ih) * zoom;
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = x + (w - dw) / 2 + ox * w;
      const dy = y + (h - dh) / 2 + oy * h;
      if (opts.filter && typeof ctx.filter === 'string') ctx.filter = opts.filter;
      ctx.drawImage(source, dx, dy, dw, dh);
      ctx.filter = 'none';
      if (opts.overlay) {
        ctx.fillStyle = opts.overlay;
        ctx.fillRect(x, y, w, h);
      }
      if (opts.grain) grain(ctx, w, h, opts.grain);
    }
    ctx.restore();

    if (opts.border) {
      ctx.save();
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = opts.borderWidth || 1.5;
      if (opts.shape === 'arch') {
        arch(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, Math.min(w / 2 - 0.75, h));
      } else if (opts.shape === 'oval') {
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 0.75, h / 2 - 0.75, 0, 0, Math.PI * 2);
      } else {
        rr(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, radius);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function photoLabels(ctx, data, positions, color, size = 11) {
    positions.forEach(({ who, x, y, w }) => {
      label(ctx, nm(data, who), x + w / 2, y, size, color, 2.4, 500);
    });
  }

  function nm(data, who) {
    return ((data.names && data.names[who]) || '').trim() || (who === 'A' ? 'Partner A' : 'Partner B');
  }

  function locationLine(data) {
    const a = (data.locations && data.locations.A) || '';
    const b = (data.locations && data.locations.B) || '';
    if (!a && !b) return '';
    return a && b ? `${a}  ♡  ${b}` : (a || b);
  }

  function captionOf(data) {
    return (data.caption || '').trim();
  }

  /* ---------------- samples ---------------- */
  const samples = {};

  function makeSample(who) {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 900;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 720, 900);
    if (who === 'A') {
      grad.addColorStop(0, '#f7d9df');
      grad.addColorStop(0.55, '#fbe8dd');
      grad.addColorStop(1, '#e9d7ee');
    } else {
      grad.addColorStop(0, '#d9e7f5');
      grad.addColorStop(0.55, '#e3e0f3');
      grad.addColorStop(1, '#f5dde8');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 720, 900);
    g.fillStyle = 'rgba(255,255,255,0.3)';
    g.beginPath();
    g.arc(150, 180, 160, 0, Math.PI * 2);
    g.arc(590, 250, 110, 0, Math.PI * 2);
    g.fill();
    // hair
    g.fillStyle = who === 'A' ? '#4d363d' : '#3c4657';
    g.beginPath();
    g.ellipse(360, 380, 178, 195, 0, Math.PI, 0);
    g.fill();
    g.fillRect(182, 370, 40, 230);
    g.fillRect(498, 370, 40, 230);
    // face
    g.fillStyle = who === 'A' ? '#f2c6b6' : '#efc9b6';
    g.beginPath();
    g.ellipse(360, 450, 150, 175, 0, 0, Math.PI * 2);
    g.fill();
    // shoulders
    g.fillStyle = who === 'A' ? '#e6a7b4' : '#9fb5d6';
    g.beginPath();
    g.ellipse(360, 880, 250, 190, 0, 0, Math.PI * 2);
    g.fill();
    // eyes and smile
    g.fillStyle = '#3b3036';
    g.beginPath();
    g.arc(310, 435, 12, 0, Math.PI * 2);
    g.arc(410, 435, 12, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = who === 'A' ? '#c17487' : '#7f8ea8';
    g.lineWidth = 8;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(360, 480, 44, 0.25, Math.PI - 0.25);
    g.stroke();
    g.fillStyle = who === 'A' ? 'rgba(228,150,165,0.3)' : 'rgba(160,140,200,0.28)';
    g.beginPath();
    g.arc(258, 500, 27, 0, Math.PI * 2);
    g.arc(462, 500, 27, 0, Math.PI * 2);
    g.fill();
    // film frame
    g.strokeStyle = 'rgba(255,255,255,0.4)';
    g.lineWidth = 2;
    g.strokeRect(18, 18, 684, 864);
    return c;
  }

  function ensureSamples() {
    if (samples.A && samples.B) return;
    samples.A = makeSample('A');
    samples.B = makeSample('B');
  }

  /* ---------------- templates ---------------- */
  const TEMPLATES = [
    {
      id: 'pink-romance',
      name: 'Pink Romance',
      category: 'Romantic',
      desc: 'Powder pink, floating hearts and a soft studio glow.',
      designW: 600,
      designH: 760,
      shots: { A: 1, B: 1 },
      customBg: true,
      palette: ['#fdeef1', '#fbe7ea', '#f7dde6', '#fff6f2', '#f3e6f2'],
      draw(ctx, d) {
        const bg = d.bg || '#fdeef1';
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 600, 760);
        const glow = ctx.createRadialGradient(300, 360, 40, 300, 360, 460);
        glow.addColorStop(0, 'rgba(255,255,255,0.55)');
        glow.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 600, 760);
        heartPath(ctx, 300, 390, 620);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();

        label(ctx, 'Pink Romance', 300, 62, 16, '#c9778c', 5.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 300, 116, 38, SERIF, '#533740', 500);
        heart(ctx, 300, 146, 12, '#e6a0b1', 0.9);

        photo(ctx, d, 'A', 0, { x: 68, y: 178, w: 210, h: 263, mat: 8, radius: 3, rotate: -2.4, border: 'rgba(255,255,255,0.65)' });
        photo(ctx, d, 'B', 0, { x: 322, y: 178, w: 210, h: 263, mat: 8, radius: 3, rotate: 2.4, border: 'rgba(255,255,255,0.65)' });

        photoLabels(ctx, d, [
          { who: 'A', x: 68, y: 478, w: 210 },
          { who: 'B', x: 322, y: 478, w: 210 },
        ], '#8b6671', 10);

        heart(ctx, 300, 514, 10, '#e7a6b4');
        heart(ctx, 274, 514, 6, '#e7a6b4', 0.65);
        heart(ctx, 326, 514, 6, '#e7a6b4', 0.65);

        if (captionOf(d)) {
          fitText(ctx, captionOf(d), 300, 562, 19, SCRIPT, '#6b4a56', 470);
        }
        label(ctx, d.dateText, 300, 596, 10, '#a4848d', 2.6);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 300, 626, 9, '#b3949c', 1.8, 400);
        label(ctx, 'K · BOOTH  LDR', 300, 706, 7.5, '#c1a3ab', 3, 400);

        if (d.decor) {
          heart(ctx, 32, 180, 16, '#e9b3c4', 0.9, -0.3);
          heart(ctx, 568, 270, 12, '#e9b3c4', 0.7, 0.3);
          sparkle(ctx, 92, 640, 12, '#e4b6d6', 0.8);
          sparkle(ctx, 512, 640, 9, '#e4b6d6', 0.8);
          star(ctx, 45, 600, 7, '#e3c0cf', 5, 0.7);
          star(ctx, 552, 560, 5, '#e3c0cf', 5, 0.6);
        }
      },
    },
    {
      id: 'vintage-film',
      name: 'Vintage Film',
      category: 'Vintage',
      desc: 'Warm sepia frames, sprocket holes and a 35 mm date stamp.',
      designW: 640,
      designH: 940,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#efe4d2';
        ctx.fillRect(0, 0, 640, 940);
        const v = ctx.createRadialGradient(320, 440, 160, 320, 440, 620);
        v.addColorStop(0, 'rgba(255,250,238,0.5)');
        v.addColorStop(1, 'rgba(120,90,55,0.22)');
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, 640, 940);
        grain(ctx, 640, 940, 0.12);

        label(ctx, 'K-BOOTH FILM CO.', 60, 52, 11, '#7b5c3b', 3.2, 500);
        fitText(ctx, 'the film issue', 320, 108, 46, SCRIPT, '#4a3524', 430);
        label(ctx, `${nm(d, 'A')}  &  ${nm(d, 'B')}`, 320, 136, 10, '#8f7257', 2.4, 400);

        // date stamp
        ctx.save();
        ctx.translate(548, 68);
        ctx.rotate(-0.1);
        ctx.strokeStyle = '#b4493e';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-52, -20, 104, 34);
        ctx.fillStyle = '#b4493e';
        ctx.font = `500 15px ${SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(d.dateText, 0, 3);
        ctx.restore();

        // film strip
        ctx.fillStyle = '#302621';
        ctx.fillRect(180, 170, 320, 690);
        ctx.fillStyle = '#52433a';
        for (let y = 190; y < 840; y += 44) {
          fillRR(ctx, 190, y, 18, 24, 3, '#efe4d2');
          fillRR(ctx, 472, y, 18, 24, 3, '#efe4d2');
        }
        // frame numbers
        ctx.fillStyle = '#c3a481';
        ctx.font = `500 9px ${SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText('K-04', 208, 868);
        ctx.textAlign = 'right';
        ctx.fillText('400 ISO', 442, 868);

        photo(ctx, d, 'A', 0, {
          x: 220, y: 192, w: 240, h: 300, radius: 2, filter: 'sepia(0.55) contrast(0.94) grayscale(0.12)',
          overlay: 'rgba(120,80,40,0.12)', grain: 0.07, border: 'rgba(239,228,210,0.5)',
        });
        photo(ctx, d, 'B', 0, {
          x: 220, y: 516, w: 240, h: 300, radius: 2, filter: 'sepia(0.55) contrast(0.94) grayscale(0.12)',
          overlay: 'rgba(120,80,40,0.12)', grain: 0.07, border: 'rgba(239,228,210,0.5)',
        });

        ctx.fillStyle = 'rgba(239,228,210,0.9)';
        ctx.font = `500 10px ${SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText('A', 208, 212);
        ctx.fillText('B', 208, 536);

        if (captionOf(d)) fitText(ctx, captionOf(d), 320, 900, 20, SCRIPT, '#5e4633', 470);
        label(ctx, locationLine(d) || 'long distance, same love', 320, 924, 8, '#8f7257', 2.2, 400);
        grain(ctx, 640, 940, 0.05);
      },
    },
    {
      id: 'lavender-dreams',
      name: 'Lavender Dreams',
      category: 'Romantic',
      desc: 'A moonlit lavender haze with mirrored, dreamy portraits.',
      designW: 600,
      designH: 840,
      shots: { A: 1, B: 1 },
      customBg: true,
      palette: ['#ece4f7', '#e7dcf5', '#f2e9fb', '#ded4f0', '#f7eef8'],
      draw(ctx, d) {
        const bg = d.bg || '#ece4f7';
        const grad = ctx.createLinearGradient(0, 0, 600, 840);
        grad.addColorStop(0, bg);
        grad.addColorStop(0.55, '#f4ecfa');
        grad.addColorStop(1, '#e7dced');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 600, 840);

        // moon
        const moonGrad = ctx.createRadialGradient(502, 118, 8, 502, 118, 64);
        moonGrad.addColorStop(0, 'rgba(255,252,240,0.98)');
        moonGrad.addColorStop(1, 'rgba(255,252,240,0.15)');
        ctx.fillStyle = moonGrad;
        ctx.beginPath();
        ctx.arc(502, 118, 66, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fffdf6';
        ctx.beginPath();
        ctx.arc(490, 108, 36, 0, Math.PI * 2);
        ctx.fill();

        if (d.decor) {
          [[64, 120, 3], [150, 80, 2], [560, 220, 2.4], [90, 560, 2], [520, 470, 2.6], [420, 70, 2], [240, 620, 2.2]].forEach(([x, y, r]) => sparkle(ctx, x, y, r * 5, '#b39ccb', 0.85));
        }
        star(ctx, 200, 130, 9, '#c6b2dd', 5, 0.7);

        label(ctx, 'Lavender Dreams', 300, 60, 15, '#8d6fa6', 5, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 300, 101, 32, SERIF, '#59415f', 480);

        // constellation
        dashed(ctx, 180, 140, 220, 200, 'rgba(150,120,175,0.4)', 1);
        dashed(ctx, 390, 300, 450, 360, 'rgba(150,120,175,0.4)', 1);

        photo(ctx, d, 'A', 0, { x: 48, y: 166, w: 236, h: 295, mat: 8, matColor: '#fbf7ff', radius: 90, rotate: -4, border: 'rgba(175,150,200,0.35)' });
        photo(ctx, d, 'B', 0, { x: 316, y: 340, w: 236, h: 295, mat: 8, matColor: '#fbf7ff', radius: 8, rotate: 4, border: 'rgba(175,150,200,0.35)' });

        label(ctx, nm(d, 'A'), 166, 492, 10, '#7b6289', 3);
        label(ctx, nm(d, 'B'), 434, 666, 10, '#7b6289', 3);

        heart(ctx, 300, 522, 15, '#cdb9e0', 0.9, 0.2);
        sparkle(ctx, 282, 500, 7, '#c6b2dd', 0.9);

        if (captionOf(d)) fitText(ctx, captionOf(d), 300, 728, 19, SCRIPT, '#6b5377', 450);
        label(ctx, d.dateText, 300, 762, 9, '#9a83a8', 2.4);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 300, 787, 8, '#a992b6', 1.8, 400);
        label(ctx, 'dream of me', 300, 818, 7, '#b8a5c4', 3, 400);
      },
    },
    {
      id: 'love-scrapbook',
      name: 'Love Scrapbook',
      category: 'Cute',
      desc: 'Taped Polaroids, doodles and a handwritten little note.',
      designW: 600,
      designH: 840,
      shots: { A: 1, B: 1 },
      customBg: true,
      decor: false,
      palette: ['#f7efe2', '#fdf7ed', '#f3eadb', '#fffaf3', '#f7e9e4'],
      draw(ctx, d) {
        const bg = d.bg || '#f7efe2';
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 600, 840);
        ctx.fillStyle = 'rgba(160,130,100,0.15)';
        for (let y = 40; y < 840; y += 30) for (let x = 30; x < 600; x += 30) {
          ctx.beginPath();
          ctx.arc(x, y, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }

        label(ctx, 'our scrapbook', 60, 66, 22, '#7d5e46', 0.5, 500);
        label(ctx, 'US, LATELY', 64, 88, 9, '#b1947a', 3, 400);
        heart(ctx, 512, 72, 22, '#e2a6b1', 0.9, 0.2);

        // polaroid A
        ctx.save();
        ctx.translate(190, 260);
        ctx.rotate((-6 * Math.PI) / 180);
        ctx.save();
        ctx.shadowColor = 'rgba(70,45,35,0.25)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 10;
        fillRR(ctx, -128, -160, 256, 330, 3, '#fffdf8');
        ctx.restore();
        photo(ctx, d, 'A', 0, { x: -110, y: -142, w: 220, h: 264, radius: 0, shadow: false });
        ctx.fillStyle = '#8f6c54';
        ctx.font = `italic 20px ${SERIF}`;
        ctx.textAlign = 'center';
        ctx.fillText(nm(d, 'A'), 0, 146);
        ctx.fillStyle = '#bda58e';
        ctx.font = `400 9px ${SANS}`;
        ctx.fillText('my favourite person', 0, 161);
        ctx.restore();
        tape(ctx, 130, 118, 88, 24, -8, '#f0cbd4');
        tape(ctx, 238, 130, 80, 22, 7, '#d9e5d2');

        // polaroid B
        ctx.save();
        ctx.translate(408, 470);
        ctx.rotate((5 * Math.PI) / 180);
        ctx.save();
        ctx.shadowColor = 'rgba(70,45,35,0.25)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 10;
        fillRR(ctx, -128, -160, 256, 330, 3, '#fffdf8');
        ctx.restore();
        photo(ctx, d, 'B', 0, { x: -110, y: -142, w: 220, h: 264, radius: 0, shadow: false });
        ctx.fillStyle = '#8f6c54';
        ctx.font = `italic 20px ${SERIF}`;
        ctx.textAlign = 'center';
        ctx.fillText(nm(d, 'B'), 0, 146);
        ctx.fillStyle = '#bda58e';
        ctx.font = `400 9px ${SANS}`;
        ctx.fillText('my far-away home', 0, 161);
        ctx.restore();
        tape(ctx, 344, 328, 88, 24, -9, '#e9ddb9');
        tape(ctx, 458, 344, 82, 22, 8, '#f0cbd4');

        // doodles
        heart(ctx, 82, 420, 20, '#d98ea0', 0.8, -0.25);
        heart(ctx, 112, 450, 10, '#d98ea0', 0.55, 0.2);
        dashed(ctx, 84, 470, 148, 520, 'rgba(160,120,110,0.5)', 1.4, [4, 5]);
        star(ctx, 516, 270, 14, '#dcb96f', 5, 0.8);
        flower(ctx, 520, 590, 14, '#e5bcc8', '#f2d7a8');
        label(ctx, 'miss you', 78, 560, 24, '#c98d98', 0.8, 400);
        ctx.save();
        ctx.strokeStyle = '#c98d98';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(60, 576);
        ctx.quadraticCurveTo(110, 588, 158, 574);
        ctx.stroke();
        ctx.restore();

        // footer
        if (captionOf(d)) fitText(ctx, `“${captionOf(d)}”`, 300, 690, 20, SCRIPT, '#6f5040', 500);
        label(ctx, `${nm(d, 'A')}  +  ${nm(d, 'B')}`, 300, 724, 10, '#8d6b54', 2.4);
        label(ctx, d.dateText, 300, 748, 9, '#ad947f', 2);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 300, 773, 8, '#b49d89', 1.8, 400);
        grain(ctx, 600, 840, 0.045);
      },
    },
    {
      id: 'same-sky',
      name: 'Same Sky',
      category: 'Minimalist',
      desc: 'Two arched windows under one soft blue sky.',
      designW: 900,
      designH: 620,
      shots: { A: 1, B: 1 },
      customBg: true,
      palette: ['#dceefc', '#e7f2fb', '#d8e8f6', '#eef5fc', '#e4edfa'],
      draw(ctx, d) {
        const sky = ctx.createLinearGradient(0, 0, 0, 620);
        sky.addColorStop(0, d.bg || '#dceefc');
        sky.addColorStop(0.65, '#f2f0f8');
        sky.addColorStop(1, '#fbf1f1');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 900, 620);

        cloud(ctx, 120, 150, 190, '#ffffff', 0.6);
        cloud(ctx, 750, 110, 170, '#ffffff', 0.5);
        cloud(ctx, 300, 500, 140, '#ffffff', 0.35);
        cloud(ctx, 660, 480, 120, '#ffffff', 0.3);
        if (d.decor) {
          sparkle(ctx, 440, 100, 10, '#ffffff', 0.9);
          star(ctx, 180, 80, 7, '#fffdf4', 5, 0.8);
          star(ctx, 800, 340, 6, '#fffdf4', 5, 0.7);
          heart(ctx, 450, 420, 12, '#d8a7b7', 0.6);
        }

        label(ctx, 'Same Sky', 450, 54, 14, '#6f8ba3', 6, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 450, 92, 32, SERIF, '#455261', 640);

        const photoW = 246;
        const photoH = 308;
        const photoY = 146;
        // arches
        ctx.save();
        arch(ctx, 110, photoY, photoW, photoH, photoW / 2);
        ctx.fillStyle = '#f9f4f1';
        ctx.fill();
        ctx.restore();
        ctx.save();
        arch(ctx, 544, photoY, photoW, photoH, photoW / 2);
        ctx.fillStyle = '#f9f4f1';
        ctx.fill();
        ctx.restore();

        // photo() clips rounded; use rounded rectangles within arches for reliability
        photo(ctx, d, 'A', 0, { x: 122, y: photoY + 12, w: photoW - 24, h: photoH - 24, radius: (photoW - 24) / 2, mat: 6, matColor: '#fbf7f4', shadow: false, border: 'rgba(120,150,170,0.25)' });
        photo(ctx, d, 'B', 0, { x: 556, y: photoY + 12, w: photoW - 24, h: photoH - 24, radius: (photoW - 24) / 2, mat: 6, matColor: '#fbf7f4', shadow: false, border: 'rgba(120,150,170,0.25)' });

        // connecting flight
        dashed(ctx, 346, 330, 540, 250, 'rgba(110,140,165,0.5)', 1.6, [5, 7]);
        plane(ctx, 452, 288, 12, '#8aa6ba', -0.55);
        heart(ctx, 450, 388, 13, '#d2a1b1', 0.7);

        const locA = (d.locations && d.locations.A) || 'Here';
        const locB = (d.locations && d.locations.B) || 'There';
        label(ctx, locA, 233, 500, 9, '#7f93a3', 3);
        label(ctx, locB, 667, 500, 9, '#7f93a3', 3);
        label(ctx, 'same sky', 450, 500, 9, '#b099a3', 2.6, 400);

        if (captionOf(d)) fitText(ctx, captionOf(d), 450, 546, 18, SCRIPT, '#64727e', 600);
        label(ctx, d.dateText, 450, 580, 8.5, '#98a7b2', 2.2);
        label(ctx, 'K · BOOTH', 36, 590, 7, '#a9b8c1', 2.4, 500);
      },
    },
    {
      id: 'midnight-love',
      name: 'Midnight Love',
      category: 'Special',
      desc: 'Deep midnight, red accents and an elegant serif mood.',
      designW: 600,
      designH: 820,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 600, 820);
        bg.addColorStop(0, '#1d1620');
        bg.addColorStop(0.55, '#241a24');
        bg.addColorStop(1, '#120f16');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 600, 820);
        const glow = ctx.createRadialGradient(300, 330, 30, 300, 330, 390);
        glow.addColorStop(0, 'rgba(150,55,75,0.22)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 600, 820);

        // frame
        ctx.strokeStyle = 'rgba(216,170,130,0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(26, 26, 548, 768);
        ctx.strokeStyle = 'rgba(216,170,130,0.2)';
        ctx.strokeRect(32, 32, 536, 756);

        // moon
        ctx.fillStyle = '#f3ddc0';
        ctx.beginPath();
        ctx.arc(508, 94, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1d1620';
        ctx.beginPath();
        ctx.arc(521, 82, 27, 0, Math.PI * 2);
        ctx.fill();
        [[90, 92, 2], [180, 130, 1.6], [420, 70, 1.6], [565, 200, 2], [70, 300, 1.4], [540, 560, 1.6], [90, 620, 1.5]].forEach(([x, y, r]) => {
          star(ctx, x, y, r * 3.4, '#f4e6d3', 5, 0.55);
        });

        label(ctx, 'Midnight Love', 300, 74, 15, '#e7c4a3', 5.4, 500);
        heart(ctx, 300, 98, 10, '#c94d63', 0.95);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 300, 145, 33, SERIF, '#f7e9e2', 460);

        photo(ctx, d, 'A', 0, { x: 78, y: 190, w: 208, h: 260, radius: 2, border: '#c94d63', borderWidth: 1.6, overlay: 'rgba(30,16,24,0.12)', filter: 'contrast(1.04) brightness(0.92)' });
        photo(ctx, d, 'B', 0, { x: 314, y: 190, w: 208, h: 260, radius: 2, border: '#c94d63', borderWidth: 1.6, overlay: 'rgba(30,16,24,0.12)', filter: 'contrast(1.04) brightness(0.92)' });

        label(ctx, nm(d, 'A'), 182, 476, 9.5, '#d8ad9c', 3.2, 400);
        label(ctx, nm(d, 'B'), 418, 476, 9.5, '#d8ad9c', 3.2, 400);

        heart(ctx, 300, 512, 11, '#c94d63', 0.9);
        if (captionOf(d)) fitText(ctx, captionOf(d), 300, 566, 21, SCRIPT, '#e7c4a3', 440);
        label(ctx, d.dateText, 300, 602, 9, '#b39288', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 300, 630, 8, '#a68b82', 1.8, 400);
        label(ctx, 'you are my favourite hour', 300, 742, 7.5, '#9f7f77', 2.6, 400);
        star(ctx, 300, 710, 7, '#c94d63', 5, 0.7);
        grain(ctx, 600, 820, 0.05);
      },
    },
    {
      id: 'soft-beige',
      name: 'Soft Beige',
      category: 'Minimalist',
      desc: 'Quiet cream space, hairline frames and a dried flower.',
      designW: 600,
      designH: 780,
      shots: { A: 1, B: 1 },
      customBg: true,
      decor: false,
      palette: ['#f6efe4', '#fbf6ed', '#efe6d8', '#f9f1e7', '#f2e9de'],
      draw(ctx, d) {
        ctx.fillStyle = d.bg || '#f6efe4';
        ctx.fillRect(0, 0, 600, 780);
        ctx.strokeStyle = 'rgba(160,140,115,0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(28, 28, 544, 724);

        label(ctx, 'K · BOOTH', 300, 62, 8, '#a28a72', 4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 300, 106, 31, SERIF, '#5d4b3e', 430);

        photo(ctx, d, 'A', 0, { x: 78, y: 148, w: 210, h: 263, mat: 5, matColor: '#fdf9f2', radius: 0, shadow: false, border: 'rgba(170,145,115,0.35)' });
        photo(ctx, d, 'B', 0, { x: 312, y: 148, w: 210, h: 263, mat: 5, matColor: '#fdf9f2', radius: 0, shadow: false, border: 'rgba(170,145,115,0.35)' });

        label(ctx, nm(d, 'A'), 183, 440, 9, '#8d7864', 3, 400);
        label(ctx, nm(d, 'B'), 417, 440, 9, '#8d7864', 3, 400);

        ctx.strokeStyle = 'rgba(160,140,115,0.4)';
        ctx.beginPath();
        ctx.moveTo(180, 465);
        ctx.lineTo(420, 465);
        ctx.stroke();
        heart(ctx, 300, 465, 8, '#b99d84', 0.7);

        if (captionOf(d)) fitText(ctx, captionOf(d), 300, 510, 19, SCRIPT, '#6c5848', 440);
        label(ctx, d.dateText, 300, 544, 8.5, '#a08b75', 2.4);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 300, 572, 8, '#af9b86', 1.6, 400);

        // dried flower
        ctx.save();
        ctx.strokeStyle = '#b29a80';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(300, 706);
        ctx.quadraticCurveTo(292, 660, 300, 620);
        ctx.stroke();
        leaf(ctx, 292, 676, 17, -0.7, '#c8b49a');
        leaf(ctx, 308, 654, 15, 0.8, '#c8b49a');
        leaf(ctx, 296, 634, 12, -0.9, '#d5c4ad');
        ctx.restore();
        label(ctx, 'softly, slowly, always', 300, 736, 7, '#b5a28e', 2.6, 400);
      },
    },
    {
      id: 'mint-couple',
      name: 'Mint Couple',
      category: 'Cute',
      desc: 'A mint picnic with bunny ears, bear ears and tiny flowers.',
      designW: 620,
      designH: 720,
      shots: { A: 1, B: 1 },
      customBg: true,
      palette: ['#e8f5ee', '#dff2e9', '#eefaf4', '#e3f4ec', '#f3fbf7'],
      draw(ctx, d) {
        ctx.fillStyle = d.bg || '#e8f5ee';
        ctx.fillRect(0, 0, 620, 720);
        ctx.fillStyle = 'rgba(120,175,150,0.22)';
        for (let y = 34; y < 720; y += 26) for (let x = 34; x < 620; x += 26) {
          ctx.beginPath();
          ctx.arc(x, y, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }

        fitText(ctx, 'mint couple', 310, 68, 40, SCRIPT, '#4f7d69', 440);
        label(ctx, `${nm(d, 'A')}  ✿  ${nm(d, 'B')}`, 310, 100, 9, '#7ca08f', 2.4, 500);

        // bunny + bear ears
        ears(ctx, 76, 160, 226, 'bunny');
        ears(ctx, 328, 160, 226, 'bear');

        photo(ctx, d, 'A', 0, { x: 76, y: 160, w: 226, h: 283, mat: 7, matColor: '#fbfffc', radius: 22, border: 'rgba(120,175,150,0.35)', shadow: true });
        photo(ctx, d, 'B', 0, { x: 328, y: 160, w: 226, h: 283, mat: 7, matColor: '#fbfffc', radius: 22, border: 'rgba(120,175,150,0.35)', shadow: true });

        fillRR(ctx, 138, 466, 102, 26, 13, '#ffffff');
        fillRR(ctx, 390, 466, 102, 26, 13, '#ffffff');
        label(ctx, nm(d, 'A'), 189, 483, 8.5, '#5f8473', 2, 500);
        label(ctx, nm(d, 'B'), 441, 483, 8.5, '#5f8473', 2, 500);

        // characters
        ctx.save();
        ctx.fillStyle = '#fdfaf4';
        ctx.beginPath();
        ctx.arc(258, 522, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6e5a52';
        ctx.beginPath();
        ctx.arc(412, 522, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f3cfc0';
        ctx.beginPath();
        ctx.arc(412, 526, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 566, 18, SCRIPT, '#5c7f70', 430);
        label(ctx, d.dateText, 310, 600, 8.5, '#83a294', 2.4);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 625, 8, '#93ad9f', 1.7, 400);
        flower(ctx, 48, 620, 12, '#f0b8c3', '#f4d98f');
        flower(ctx, 574, 590, 10, '#f0b8c3', '#f4d98f');
        if (d.decor) {
          heart(ctx, 54, 150, 12, '#e8a9b7', 0.8, -0.2);
          sparkle(ctx, 566, 150, 10, '#a8cbbb', 0.8);
        }
        label(ctx, 'bunny & bear', 310, 676, 7, '#9ab6a9', 3, 400);
      },
    },
    {
      id: 'christmas-together',
      name: 'Christmas Together',
      category: 'Seasonal',
      desc: 'A tall four-cut with snowflakes, holly and alternating frames.',
      designW: 520,
      designH: 1980,
      shots: { A: 2, B: 2 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#fbf4e7';
        ctx.fillRect(0, 0, 520, 1980);
        // top and bottom stripes
        ctx.fillStyle = '#8e2f36';
        ctx.fillRect(0, 0, 520, 10);
        ctx.fillStyle = '#2f5a45';
        ctx.fillRect(0, 1970, 520, 10);
        // header
        snowflake(ctx, 54, 78, 19, '#b8cfc2', 0.9);
        snowflake(ctx, 466, 78, 19, '#b8cfc2', 0.9);
        snowflake(ctx, 88, 122, 10, '#e0b7bd', 0.8);
        snowflake(ctx, 432, 122, 10, '#e0b7bd', 0.8);
        fitText(ctx, 'christmas together', 260, 84, 37, SCRIPT, '#8e2f36', 380);
        label(ctx, `${nm(d, 'A')}  ♡  ${nm(d, 'B')}`, 260, 116, 9.5, '#57715f', 2.6, 500);
        label(ctx, d.dateText, 260, 138, 8.5, '#a3836d', 2.4);

        const slots = [
          { who: 'A', index: 0, accent: '#a63c45' },
          { who: 'B', index: 0, accent: '#2f5a45' },
          { who: 'A', index: 1, accent: '#a63c45' },
          { who: 'B', index: 1, accent: '#2f5a45' },
        ];
        slots.forEach((slot, i) => {
          const x = 65;
          const y = 172 + i * 410;
          fillRR(ctx, x - 10, y - 10, 410, 410, 5, slot.accent);
          photo(ctx, d, slot.who, slot.index, {
            x, y, w: 390, h: 390, radius: 2, mat: 0, shadow: false,
            filter: 'saturate(1.02) contrast(1.02)',
          });
          // snow corner
          snowflake(ctx, x + 24, y + 24, 11, 'rgba(255,255,255,0.9)', 0.85);
          label(ctx, slot.who === 'A' ? nm(d, 'A') : nm(d, 'B'), x + 390 - 12, y + 390 - 14, 8, 'rgba(255,255,255,0.92)', 1.8, 500);
          // little holly
          if (i === 1 || i === 2) {
            const hx = x + 390;
            ctx.save();
            ctx.translate(hx, y + 18);
            ctx.fillStyle = '#2f5a45';
            ctx.beginPath();
            ctx.ellipse(-9, 0, 13, 6, -0.5, 0, Math.PI * 2);
            ctx.ellipse(9, 0, 13, 6, 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#b94f4f';
            [[-4, 6], [5, 7], [0, 12]].forEach(([bx, by]) => {
              ctx.beginPath();
              ctx.arc(bx, by, 4, 0, Math.PI * 2);
              ctx.fill();
            });
            ctx.restore();
          }
        });

        // footer
        heart(ctx, 260, 1848, 12, '#b54a55', 0.9);
        if (captionOf(d)) fitText(ctx, captionOf(d), 260, 1878, 18, SCRIPT, '#6d4a3b', 420);
        label(ctx, locationLine(d) || 'merry & bright', 260, 1906, 8.5, '#8c6c58', 2, 400);
        label(ctx, 'K · BOOTH  /  CHRISTMAS', 260, 1932, 6.8, '#b09684', 2.6, 400);
        grain(ctx, 520, 1980, 0.035);
      },
    },
    {
      id: 'anniversary',
      name: 'Anniversary',
      category: 'Special',
      desc: 'Gold rules, elegant arches and your own anniversary date.',
      designW: 700,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#fbf5ea';
        ctx.fillRect(0, 0, 700, 860);
        const v = ctx.createRadialGradient(350, 420, 180, 350, 420, 520);
        v.addColorStop(0, 'rgba(255,255,255,0.6)');
        v.addColorStop(1, 'rgba(190,160,110,0.12)');
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, 700, 860);

        // gold double border
        ctx.save();
        const gold = ctx.createLinearGradient(0, 40, 700, 820);
        gold.addColorStop(0, '#d6b77c');
        gold.addColorStop(0.35, '#f0dfae');
        gold.addColorStop(0.65, '#b89355');
        gold.addColorStop(1, '#e3ca90');
        ctx.strokeStyle = gold;
        ctx.lineWidth = 2;
        ctx.strokeRect(28, 28, 644, 804);
        ctx.lineWidth = 1;
        ctx.strokeRect(36, 36, 628, 788);
        ctx.restore();

        label(ctx, 'HAPPY ANNIVERSARY', 350, 86, 12, '#a88b52', 5, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 350, 130, 38, SERIF, '#5b4730', 520);

        // ornament
        ctx.save();
        ctx.strokeStyle = 'rgba(180,150,95,0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(220, 160);
        ctx.lineTo(480, 160);
        ctx.stroke();
        ctx.restore();
        heart(ctx, 350, 160, 10, '#c3a466', 0.9);

        // arch mats
        ctx.save();
        ctx.fillStyle = '#fffdf7';
        arch(ctx, 82, 196, 246, 312, 123);
        ctx.fill();
        arch(ctx, 372, 196, 246, 312, 123);
        ctx.fill();
        ctx.strokeStyle = 'rgba(190,160,110,0.5)';
        ctx.lineWidth = 1.2;
        arch(ctx, 82, 196, 246, 312, 123);
        ctx.stroke();
        arch(ctx, 372, 196, 246, 312, 123);
        ctx.stroke();
        ctx.restore();

        photo(ctx, d, 'A', 0, { x: 94, y: 208, w: 222, h: 288, radius: 111, shadow: false, border: 'rgba(190,160,110,0.4)' });
        photo(ctx, d, 'B', 0, { x: 384, y: 208, w: 222, h: 288, radius: 111, shadow: false, border: 'rgba(190,160,110,0.4)' });

        label(ctx, nm(d, 'A'), 205, 535, 9, '#94794f', 2.8, 400);
        label(ctx, nm(d, 'B'), 495, 535, 9, '#94794f', 2.8, 400);
        heart(ctx, 350, 535, 9, '#c3a466', 0.8);

        // big date
        fitText(ctx, d.dateText, 350, 598, 46, SERIF, '#8a6a3c', 480);
        label(ctx, 'TOGETHER SINCE', 350, 626, 8, '#b39a72', 3.4, 500);

        if (captionOf(d)) fitText(ctx, captionOf(d), 350, 676, 19, SCRIPT, '#6b563c', 500);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 350, 708, 8.5, '#a58c64', 2, 400);

        ctx.save();
        ctx.strokeStyle = 'rgba(190,160,110,0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(250, 746);
        ctx.lineTo(450, 746);
        ctx.stroke();
        ctx.restore();
        heart(ctx, 350, 746, 6, '#c3a466', 0.8);
        label(ctx, 'K · BOOTH  ·  ANNIVERSARY EDITION', 350, 806, 6.8, '#b39a72', 2.4, 400);
        grain(ctx, 700, 860, 0.035);
      },
    },
    {
      id: 'cute-characters',
      name: 'Cute Characters',
      category: 'Cute',
      desc: 'Bunny and bear ears on a four-frame pastel grid.',
      designW: 600,
      designH: 840,
      shots: { A: 2, B: 2 },
      customBg: true,
      palette: ['#f4e9f7', '#fdeff2', '#eef5fb', '#f8edf5', '#f3f0fb'],
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 600, 840);
        bg.addColorStop(0, d.bg || '#f4e9f7');
        bg.addColorStop(1, '#fdeff2');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 600, 840);
        ctx.fillStyle = 'rgba(160,130,180,0.16)';
        for (let y = 30; y < 840; y += 26) for (let x = 30; x < 600; x += 26) {
          ctx.beginPath();
          ctx.arc(x, y, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }

        fitText(ctx, 'bunny & bear', 300, 62, 36, SCRIPT, '#7b5c86', 420);
        label(ctx, `${nm(d, 'A')}  ♡  ${nm(d, 'B')}`, 300, 94, 9, '#9a7ba3', 2.4, 500);

        const slots = [
          { who: 'A', index: 0, x: 54, y: 136, char: 'bunny' },
          { who: 'B', index: 0, x: 316, y: 136, char: 'bear' },
          { who: 'A', index: 1, x: 54, y: 452, char: 'bunny' },
          { who: 'B', index: 1, x: 316, y: 452, char: 'bear' },
        ];
        slots.forEach((slot, i) => {
          if (i === 0 || i === 1) ears(ctx, slot.x, slot.y, 230, slot.char);
          if (i === 2 || i === 3) {
            // small ears tucked inside the lower frames
            ctx.save();
            ctx.globalAlpha = 0.9;
            if (slot.char === 'bunny') {
              ctx.fillStyle = '#fffdf8';
              ctx.beginPath();
              ctx.ellipse(slot.x + 34, slot.y + 16, 6, 13, -0.2, 0, Math.PI * 2);
              ctx.ellipse(slot.x + 48, slot.y + 16, 6, 13, 0.2, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.fillStyle = '#b98a69';
              ctx.beginPath();
              ctx.arc(slot.x + 34, slot.y + 18, 8, 0, Math.PI * 2);
              ctx.arc(slot.x + 50, slot.y + 18, 8, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
          photo(ctx, d, slot.who, slot.index, { x: slot.x, y: slot.y, w: 230, h: 288, mat: 6, matColor: '#fffdfe', radius: 16, border: 'rgba(165,135,185,0.3)' });
          // tiny character badge
          if (slot.char === 'bunny') {
            ctx.fillStyle = '#fffdf8';
            ctx.beginPath();
            ctx.arc(slot.x + 20, slot.y + 288 - 2, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f2b9c8';
            ctx.beginPath();
            ctx.arc(slot.x + 16, slot.y + 288 - 6, 3, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#b98a69';
            ctx.beginPath();
            ctx.arc(slot.x + 210, slot.y + 288 - 2, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f0cfb7';
            ctx.beginPath();
            ctx.arc(slot.x + 210, slot.y + 288 + 1, 7, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        // name tags
        fillRR(ctx, 84, 412, 170, 22, 11, 'rgba(255,255,255,0.9)');
        fillRR(ctx, 346, 412, 170, 22, 11, 'rgba(255,255,255,0.9)');
        label(ctx, nm(d, 'A'), 169, 427, 8, '#8a6c94', 1.8, 500);
        label(ctx, nm(d, 'B'), 431, 427, 8, '#8a6c94', 1.8, 500);
        fillRR(ctx, 84, 728, 170, 22, 11, 'rgba(255,255,255,0.9)');
        fillRR(ctx, 346, 728, 170, 22, 11, 'rgba(255,255,255,0.9)');
        label(ctx, nm(d, 'A'), 169, 743, 8, '#8a6c94', 1.8, 500);
        label(ctx, nm(d, 'B'), 431, 743, 8, '#8a6c94', 1.8, 500);

        if (captionOf(d)) fitText(ctx, captionOf(d), 300, 784, 18, SCRIPT, '#7b5c86', 430);
        label(ctx, d.dateText, 300, 810, 8, '#a78bae', 2.2);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 300, 830, 7.5, '#b09ab6', 1.6, 400);
        if (d.decor) {
          heart(ctx, 44, 110, 12, '#e2a7b6', 0.8, -0.2);
          sparkle(ctx, 560, 112, 10, '#bca6d8', 0.85);
          star(ctx, 552, 400, 9, '#d8c1e5', 5, 0.7);
        }
      },
    },
    {
      id: 'retro-90s',
      name: '90s Retro',
      category: 'Vintage',
      desc: 'Checkerboard, bold type and a nostalgic long-distance collage.',
      designW: 880,
      designH: 620,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#f4e7cf';
        ctx.fillRect(0, 0, 880, 620);
        // blobs
        ctx.fillStyle = 'rgba(196,155,201,0.5)';
        ctx.beginPath();
        ctx.arc(80, 500, 150, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(236,164,110,0.55)';
        ctx.beginPath();
        ctx.arc(820, 120, 130, 0, Math.PI * 2);
        ctx.fill();
        // checker
        [[0, 0], [0, 576]].forEach(([x0, y0]) => {
          for (let x = 0; x < 880; x += 22) for (let y = 0; y < 44; y += 22) {
            if (((x + y) / 22) % 2 === 0) {
              ctx.fillStyle = '#2c2a2e';
              ctx.fillRect(x0 + x, y0 + y, 22, 22);
            }
          }
        });

        ctx.save();
        ctx.fillStyle = 'rgba(60,40,50,0.22)';
        ctx.font = `italic 700 62px ${SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText('LONG DISTANCE', 446, 108);
        ctx.fillStyle = '#3a2c38';
        ctx.fillText('LONG DISTANCE', 442, 104);
        ctx.restore();
        label(ctx, 'PARTNERS IN CRIME  ·  EST. ' + (d.dateText || '').slice(0, 4), 440, 140, 9, '#7c5c4c', 3.2, 500);

        photo(ctx, d, 'A', 0, { x: 148, y: 186, w: 222, h: 280, radius: 2, mat: 8, matColor: '#fdf6e8', rotate: -3, border: '#2c2a2e', borderWidth: 2.4 });
        photo(ctx, d, 'B', 0, { x: 510, y: 186, w: 222, h: 280, radius: 2, mat: 8, matColor: '#fdf6e8', rotate: 3, border: '#2c2a2e', borderWidth: 2.4 });

        label(ctx, nm(d, 'A'), 259, 494, 12, '#3a2c38', 2.4, 700);
        label(ctx, nm(d, 'B'), 621, 494, 12, '#3a2c38', 2.4, 700);
        heart(ctx, 440, 486, 18, '#d8657a', 0.9, 0.1);

        // date badge
        ctx.save();
        ctx.translate(782, 300);
        ctx.rotate(0.12);
        fillRR(ctx, -62, -26, 124, 52, 4, '#d8657a');
        ctx.fillStyle = '#fff8ec';
        ctx.font = `700 12px ${SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText((d.dateText || '').replace(/\./g, ' · '), 0, 4);
        ctx.restore();

        label(ctx, locationLine(d) || 'SEOUL × TORONTO', 440, 536, 10, '#5b4436', 2.6, 600);
        if (captionOf(d)) fitText(ctx, captionOf(d), 440, 562, 16, SCRIPT, '#6d4f40', 520);
        label(ctx, 'K-BOOTH 1996', 440, 594, 7, '#8f7563', 2.6, 500);
        grain(ctx, 880, 620, 0.05);
      },
    },
    {
      id: 'golden-hour',
      name: 'Golden Hour',
      category: 'Seasonal',
      desc: 'A sunset arch, warm light and peach-orange haze.',
      designW: 640,
      designH: 760,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        const sky = ctx.createLinearGradient(0, 0, 0, 760);
        sky.addColorStop(0, '#f7d9b6');
        sky.addColorStop(0.45, '#f3b79f');
        sky.addColorStop(0.75, '#e8a3ac');
        sky.addColorStop(1, '#d98e9e');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 640, 760);
        // sun
        const sun = ctx.createRadialGradient(320, 200, 20, 320, 200, 180);
        sun.addColorStop(0, 'rgba(255,246,214,0.95)');
        sun.addColorStop(0.5, 'rgba(255,220,166,0.4)');
        sun.addColorStop(1, 'rgba(255,210,150,0)');
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.arc(320, 200, 180, 0, Math.PI * 2);
        ctx.fill();

        // palms
        leaf(ctx, 34, 700, 90, -0.5, 'rgba(96,66,60,0.5)');
        leaf(ctx, 54, 720, 70, -0.1, 'rgba(96,66,60,0.45)');
        leaf(ctx, 606, 700, 90, 0.5, 'rgba(96,66,60,0.5)');
        leaf(ctx, 586, 726, 70, 0.1, 'rgba(96,66,60,0.45)');

        label(ctx, 'Golden Hour', 320, 55, 15, '#8a5145', 5, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 320, 94, 32, SERIF, '#663d36', 500);

        // arch photo frames
        [[74, 1], [346, 0]].forEach(([x, i]) => {
          ctx.save();
          ctx.fillStyle = 'rgba(255,246,232,0.55)';
          arch(ctx, x, 150, 220, 316, 110);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,250,240,0.9)';
          ctx.lineWidth = 7;
          arch(ctx, x, 150, 220, 316, 110);
          ctx.stroke();
          ctx.restore();
        });
        photo(ctx, d, 'A', 0, { x: 84, y: 160, w: 200, h: 296, radius: 100, mat: 0, shadow: false, overlay: 'rgba(255,170,120,0.08)' });
        photo(ctx, d, 'B', 0, { x: 356, y: 160, w: 200, h: 296, radius: 100, mat: 0, shadow: false, overlay: 'rgba(255,170,120,0.08)' });

        label(ctx, nm(d, 'A'), 184, 500, 9, '#79473f', 3, 500);
        label(ctx, nm(d, 'B'), 456, 500, 9, '#79473f', 3, 500);
        heart(ctx, 320, 498, 10, '#fdf1dd', 0.9);

        if (captionOf(d)) fitText(ctx, captionOf(d), 320, 552, 19, SCRIPT, '#5e3a34', 460);
        label(ctx, d.dateText, 320, 586, 8.5, '#80544c', 2.4);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 320, 612, 8, '#8f6057', 1.7, 400);
        label(ctx, 'K · BOOTH  /  GOLDEN HOUR', 320, 706, 7, 'rgba(110,70,62,0.65)', 2.4, 500);
        if (d.decor) {
          sparkle(ctx, 110, 110, 11, 'rgba(255,246,220,0.9)');
          sparkle(ctx, 545, 132, 8, 'rgba(255,246,220,0.8)');
          heart(ctx, 320, 330, 15, 'rgba(255,235,215,0.5)', 0.7);
        }
      },
    },
    {
      id: 'miles-apart',
      name: 'Miles Apart',
      category: 'Special',
      desc: 'Two cities, one dotted flight path and a shared heart.',
      designW: 620,
      designH: 820,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        const sky = ctx.createLinearGradient(0, 0, 0, 820);
        sky.addColorStop(0, '#fbf3e9');
        sky.addColorStop(0.5, '#eef1f5');
        sky.addColorStop(1, '#dce8f3');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 620, 820);

        label(ctx, 'Miles Apart', 310, 58, 15, '#7c8a9b', 6, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 100, 33, SERIF, '#485562', 470);

        const locA = (d.locations && d.locations.A) || 'City A';
        const locB = (d.locations && d.locations.B) || 'City B';
        label(ctx, locA, 170, 142, 9, '#7c8a9b', 3, 500);
        label(ctx, locB, 450, 142, 9, '#7c8a9b', 3, 500);
        pin(ctx, 120, 176, '#d98ea0', 10);
        pin(ctx, 500, 176, '#8fa9c2', 10);
        dashed(ctx, 144, 176, 476, 176, 'rgba(130,150,170,0.6)', 1.6, [4, 6]);
        plane(ctx, 310, 176, 12, '#7c8a9b', 0);

        photo(ctx, d, 'A', 0, { x: 56, y: 210, w: 246, h: 308, mat: 7, matColor: '#fffdf8', radius: 14, rotate: -2.6, border: 'rgba(140,160,180,0.3)' });
        photo(ctx, d, 'B', 0, { x: 318, y: 210, w: 246, h: 308, mat: 7, matColor: '#fffdf8', radius: 14, rotate: 2.6, border: 'rgba(140,160,180,0.3)' });

        label(ctx, nm(d, 'A'), 179, 542, 9, '#6b7c8c', 2.8, 400);
        label(ctx, nm(d, 'B'), 441, 542, 9, '#6b7c8c', 2.8, 400);
        heart(ctx, 310, 540, 11, '#d98ea0', 0.8);

        // distance curve
        ctx.save();
        ctx.strokeStyle = 'rgba(140,160,175,0.55)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.moveTo(210, 486);
        ctx.bezierCurveTo(270, 560, 350, 470, 410, 486);
        ctx.stroke();
        ctx.restore();
        heart(ctx, 310, 512, 7, '#d98ea0', 0.65);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 600, 20, SCRIPT, '#526170', 500);
        label(ctx, d.dateText, 310, 634, 9, '#8494a3', 2.4);
        label(ctx, 'same heart · different timezone', 310, 666, 8, '#93a3b2', 2, 400);
        label(ctx, 'K · BOOTH  /  LDR', 310, 760, 7, '#a3b1be', 2.8, 400);
        if (d.decor) {
          cloud(ctx, 80, 90, 130, '#ffffff', 0.5);
          cloud(ctx, 545, 80, 110, '#ffffff', 0.4);
          star(ctx, 560, 610, 7, '#b2c2d0', 5, 0.7);
          heart(ctx, 62, 650, 12, '#e2b3c0', 0.6);
        }
      },
    },
    {
      id: 'player-two',
      name: 'Player 1 + Player 2',
      category: 'Special',
      desc: 'A pixel arcade versus screen for player one and player two.',
      designW: 880,
      designH: 620,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#141827';
        ctx.fillRect(0, 0, 880, 620);
        // grid
        ctx.strokeStyle = 'rgba(120,150,200,0.12)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= 880; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 620);
          ctx.stroke();
        }
        for (let y = 0; y <= 620; y += 40) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(880, y);
          ctx.stroke();
        }
        // glow corners
        const g1 = ctx.createRadialGradient(140, 550, 10, 140, 550, 220);
        g1.addColorStop(0, 'rgba(255,120,160,0.25)');
        g1.addColorStop(1, 'rgba(255,120,160,0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, 880, 620);
        const g2 = ctx.createRadialGradient(740, 120, 10, 740, 120, 220);
        g2.addColorStop(0, 'rgba(90,210,240,0.22)');
        g2.addColorStop(1, 'rgba(90,210,240,0)');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, 880, 620);

        label(ctx, 'LOVE MODE', 440, 48, 18, '#e8edf6', 6, 500);
        label(ctx, 'PRESS START TO LOVE', 440, 72, 8, '#7d8aa6', 3, 500);
        pixelHeart(ctx, 300, 48, 14, '#ff8fac');
        pixelHeart(ctx, 580, 48, 14, '#ff8fac');

        // panels
        ctx.strokeStyle = 'rgba(150,170,205,0.28)';
        ctx.lineWidth = 1;
        ctx.strokeRect(62, 96, 346, 430);
        ctx.strokeRect(472, 96, 346, 430);

        fillRR(ctx, 62, 96, 346, 30, 0, '#ff8fac');
        fillRR(ctx, 472, 96, 346, 30, 0, '#6fd4ef');
        label(ctx, 'PLAYER 1', 90, 116, 9, '#2b1f2a', 2.4, 600);
        label(ctx, nm(d, 'A').toUpperCase(), 380, 116, 9, '#2b1f2a', 2.4, 600);
        label(ctx, 'PLAYER 2', 500, 116, 9, '#12222b', 2.4, 600);
        label(ctx, nm(d, 'B').toUpperCase(), 790, 116, 9, '#12222b', 2.4, 600);

        photo(ctx, d, 'A', 0, { x: 120, y: 158, w: 230, h: 288, radius: 2, mat: 6, matColor: '#232b40', border: '#ff8fac', borderWidth: 3, shadow: false });
        photo(ctx, d, 'B', 0, { x: 530, y: 158, w: 230, h: 288, radius: 2, mat: 6, matColor: '#232b40', border: '#6fd4ef', borderWidth: 3, shadow: false });

        label(ctx, nm(d, 'A'), 235, 478, 12, '#ffb3c7', 2.6, 600);
        label(ctx, nm(d, 'B'), 645, 478, 12, '#a7e6f6', 2.6, 600);

        // center hearts
        pixelHeart(ctx, 440, 300, 20, '#ffd166');
        pixelHeart(ctx, 440, 336, 12, '#ff8fac');
        label(ctx, 'VS', 440, 388, 10, '#7d8aa6', 3, 500);
        label(ctx, '+', 440, 258, 14, '#7d8aa6', 1, 500);

        if (captionOf(d)) fitText(ctx, captionOf(d), 440, 512, 17, SCRIPT, '#dbe4f2', 520);
        label(ctx, locationLine(d) || 'ONLINE · ALWAYS', 440, 548, 8.5, '#8b98b4', 2.6, 500);
        label(ctx, d.dateText, 440, 572, 8, '#6e7b98', 2.4);
        label(ctx, 'K · BOOTH ARCADE', 440, 598, 7, '#5a6684', 3, 500);
        // scanlines
        ctx.fillStyle = 'rgba(8,10,18,0.16)';
        for (let y = 0; y < 620; y += 4) ctx.fillRect(0, y, 880, 1);
      },
    },
    {
      id: 'daily-us',
      name: 'The Daily Us',
      category: 'Vintage',
      desc: 'A front page for two: masthead, headline and a sepia print each.',
      designW: 640,
      designH: 900,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        ctx.fillStyle = '#f1e8d7';
        ctx.fillRect(0, 0, 640, 900);
        grain(ctx, 640, 900, 0.06);
        label(ctx, 'VOL. I  ·  NO. 1  ·  PRICE: ONE HEART', 320, 46, 7, '#6d5c46', 2.4, 500);
        fitText(ctx, 'THE DAILY US', 320, 98, 48, SERIF, '#2e2820', 540);
        ctx.strokeStyle = '#3a3227';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(44, 124); ctx.lineTo(596, 124); ctx.stroke();
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(44, 131); ctx.lineTo(596, 131); ctx.stroke();
        label(ctx, d.dateText, 320, 152, 8, '#6d5c46', 3, 400);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 320, 198, 30, SERIF, '#2e2820', 520);

        photo(ctx, d, 'A', 0, { x: 62, y: 234, w: 240, h: 300, mat: 4, matColor: '#f8f1e3', radius: 0, shadow: false, filter: 'sepia(0.3) contrast(1.03)', border: 'rgba(70,58,42,0.5)' });
        photo(ctx, d, 'B', 0, { x: 338, y: 234, w: 240, h: 300, mat: 4, matColor: '#f8f1e3', radius: 0, shadow: false, filter: 'sepia(0.3) contrast(1.03)', border: 'rgba(70,58,42,0.5)' });

        label(ctx, nm(d, 'A'), 182, 568, 9, '#4a3d2c', 3, 500);
        label(ctx, nm(d, 'B'), 458, 568, 9, '#4a3d2c', 3, 500);
        const locA = (d.locations && d.locations.A) || 'SOMEWHERE';
        const locB = (d.locations && d.locations.B) || 'ELSEWHERE';
        label(ctx, `${locA} — ${locB}`, 320, 592, 7.5, '#7a6752', 2, 400);

        ctx.strokeStyle = 'rgba(58,50,39,0.6)';
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(44, 612); ctx.lineTo(596, 612); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(320, 630); ctx.lineTo(320, 704); ctx.stroke();

        if (captionOf(d)) fitText(ctx, captionOf(d), 182, 660, 17, SERIF, '#332b21', 236);
        label(ctx, 'LATEST NEWS', 458, 648, 7, '#7a6752', 3, 500);
        label(ctx, 'TWO HEARTS, ONE PAGE', 458, 676, 7.5, '#4a3d2c', 2, 400);
        label(ctx, 'REPORTED FROM BOTH SIDES', 458, 698, 7, '#7a6752', 1.8, 400);

        ctx.strokeStyle = 'rgba(58,50,39,0.6)';
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(44, 716); ctx.lineTo(596, 716); ctx.stroke();
        label(ctx, 'K · BOOTH PRESS  ·  PRINTED WITH LOVE', 320, 866, 7, '#7a6752', 2.4, 400);
      },
    },
    {
      id: 'velvet-candlelight',
      name: 'Velvet Candlelight',
      category: 'Romantic',
      desc: 'Burgundy velvet, a warm candle glow and thin gold lines.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        ctx.fillStyle = '#3a1019';
        ctx.fillRect(0, 0, 620, 860);
        const glow = ctx.createRadialGradient(310, 300, 30, 310, 300, 430);
        glow.addColorStop(0, 'rgba(255,186,120,0.22)');
        glow.addColorStop(1, 'rgba(255,186,120,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 620, 860);
        ctx.strokeStyle = 'rgba(201,160,106,0.72)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(26, 26, 568, 808);
        ctx.strokeStyle = 'rgba(201,160,106,0.32)';
        ctx.strokeRect(34, 34, 552, 792);

        label(ctx, 'BY CANDLELIGHT', 310, 84, 9, '#c9a06a', 5, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 136, 36, SERIF, '#f3e3cb', 470);
        heart(ctx, 310, 170, 11, '#c9a06a', 0.9);

        photo(ctx, d, 'A', 0, { x: 58, y: 204, w: 236, h: 304, mat: 8, matColor: '#4a1a24', radius: 4, border: 'rgba(201,160,106,0.7)', borderWidth: 2, rotate: -1.6 });
        photo(ctx, d, 'B', 0, { x: 326, y: 204, w: 236, h: 304, mat: 8, matColor: '#4a1a24', radius: 4, border: 'rgba(201,160,106,0.7)', borderWidth: 2, rotate: 1.6 });

        label(ctx, nm(d, 'A'), 176, 556, 9.5, '#e2c9a6', 3, 400);
        label(ctx, nm(d, 'B'), 444, 556, 9.5, '#e2c9a6', 3, 400);
        star(ctx, 310, 552, 8, '#c9a06a', 4, 0.85, 0);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 606, 21, SCRIPT, '#f0dcc0', 460);
        label(ctx, d.dateText, 310, 640, 9, '#b08f68', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 668, 8, '#9e7f5e', 1.8, 400);

        ctx.save();
        ctx.fillStyle = '#f2e2c4';
        ctx.fillRect(298, 712, 24, 72);
        ctx.fillStyle = '#e6cf9f';
        ctx.beginPath(); ctx.ellipse(310, 712, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
        const flame = ctx.createRadialGradient(310, 696, 2, 310, 696, 16);
        flame.addColorStop(0, 'rgba(255,242,200,1)');
        flame.addColorStop(1, 'rgba(255,180,90,0)');
        ctx.fillStyle = flame;
        ctx.beginPath(); ctx.arc(310, 696, 16, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        label(ctx, 'K · BOOTH  /  CANDLELIGHT', 310, 812, 7, 'rgba(201,160,106,0.55)', 2.4, 400);
        if (d.decor) {
          sparkle(ctx, 92, 120, 9, 'rgba(240,210,160,0.7)');
          sparkle(ctx, 528, 142, 7, 'rgba(240,210,160,0.6)');
        }
      },
    },
    {
      id: 'blue-porcelain',
      name: 'Blue Porcelain',
      category: 'Vintage',
      desc: 'Delft blue tiles, cream porcelain and fine gold rims.',
      designW: 620,
      designH: 830,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        const blue = '#2b4a86';
        ctx.fillStyle = '#f6f2e7';
        ctx.fillRect(0, 0, 620, 830);
        ctx.strokeStyle = 'rgba(43,74,134,0.45)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(24, 24, 572, 782);
        ctx.setLineDash([2, 7]);
        ctx.strokeRect(33, 33, 554, 764);
        ctx.setLineDash([]);
        [[64, 64], [556, 64], [64, 766], [556, 766]].forEach(([x, y]) => {
          flower(ctx, x, y, 13, 'rgba(43,74,134,0.45)', 'rgba(43,74,134,0.7)');
        });

        label(ctx, 'FINE PORCELAIN', 310, 92, 8, '#5b6f9c', 4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 140, 34, SERIF, '#1f3a6b', 480);

        [46, 324].forEach((x) => {
          ctx.save();
          ctx.fillStyle = '#eaf0fa';
          ctx.fillRect(x, 180, 250, 320);
          ctx.strokeStyle = blue;
          ctx.lineWidth = 2;
          ctx.strokeRect(x, 180, 250, 320);
          ctx.strokeStyle = 'rgba(43,74,134,0.35)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 9, 189, 232, 302);
          ctx.restore();
        });
        photo(ctx, d, 'A', 0, { x: 55, y: 189, w: 232, h: 302, radius: 0, shadow: false, overlay: 'rgba(60,100,170,0.06)' });
        photo(ctx, d, 'B', 0, { x: 333, y: 189, w: 232, h: 302, radius: 0, shadow: false, overlay: 'rgba(60,100,170,0.06)' });

        label(ctx, nm(d, 'A'), 171, 534, 9, '#28457d', 2.8, 500);
        label(ctx, nm(d, 'B'), 449, 534, 9, '#28457d', 2.8, 500);
        heart(ctx, 310, 528, 10, '#2b4a86', 0.6);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 588, 20, SCRIPT, '#223c6b', 470);
        label(ctx, d.dateText, 310, 622, 8.5, '#5b6f9c', 2.6);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 650, 8, '#6b7ea8', 1.7, 400);
        label(ctx, 'K · BOOTH  /  PORCELAIN', 310, 724, 7, '#7f8fb5', 2.4, 400);
        if (d.decor) {
          flower(ctx, 86, 250, 10, 'rgba(43,74,134,0.35)', 'rgba(43,74,134,0.5)');
          flower(ctx, 534, 690, 10, 'rgba(43,74,134,0.35)', 'rgba(43,74,134,0.5)');
        }
      },
    },
    {
      id: 'cherub-romance',
      name: 'Cherub Romance',
      category: 'Romantic',
      desc: 'Ivory arches, ribbon bows and two little cupids.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        ctx.fillStyle = '#fbf2e6';
        ctx.fillRect(0, 0, 620, 860);
        ctx.strokeStyle = 'rgba(198,168,120,0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(26, 26, 568, 808);

        const cupid = (cx, cy, s, color) => {
          ctx.save();
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.arc(cx, cy, s * 0.3, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.6, s * 0.26, s * 0.36, 0, 0, Math.PI * 2); ctx.fill();
          [-1, 1].forEach((side) => {
            ctx.beginPath();
            ctx.ellipse(cx + side * s * 0.5, cy + s * 0.42, s * 0.34, s * 0.15, side * 0.5, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        };

        ribbonBow(ctx, 310, 66, 26, 'rgba(214,150,160,0.85)');
        label(ctx, 'CUPID WROTE THIS', 310, 122, 8.5, '#a48361', 4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 172, 34, SERIF, '#6b4a3a', 470);

        [[58, -1.5], [330, 1.5]].forEach(([x, tilt], i) => {
          ctx.save();
          ctx.translate(x + 116, 202 + 170);
          ctx.rotate((tilt * Math.PI) / 180);
          ctx.translate(-(x + 116), -(202 + 170));
          ctx.fillStyle = 'rgba(255,252,246,0.9)';
          arch(ctx, x, 202, 232, 340, 116);
          ctx.fill();
          ctx.strokeStyle = 'rgba(198,168,120,0.85)';
          ctx.lineWidth = 5;
          arch(ctx, x, 202, 232, 340, 116);
          ctx.stroke();
          ctx.restore();
          photo(ctx, d, i === 0 ? 'A' : 'B', 0, { x: x + 15, y: 217, w: 202, h: 310, radius: 96, mat: 0, shadow: false });
        });

        label(ctx, nm(d, 'A'), 174, 594, 9.5, '#8a6749', 3, 400);
        label(ctx, nm(d, 'B'), 446, 594, 9.5, '#8a6749', 3, 400);
        heart(ctx, 310, 588, 11, '#d69aa2', 0.85);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 640, 21, SCRIPT, '#7a5642', 460);
        label(ctx, d.dateText, 310, 674, 9, '#a48361', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 700, 8, '#b29473', 1.8, 400);
        label(ctx, 'K · BOOTH  /  CHERUB', 310, 800, 7, '#b89c7c', 2.4, 400);
        if (d.decor) {
          cupid(96, 520, 22, 'rgba(214,170,120,0.5)');
          cupid(526, 552, 18, 'rgba(214,170,120,0.45)');
          sparkle(ctx, 540, 210, 8, 'rgba(198,168,120,0.6)');
        }
      },
    },
    {
      id: 'silver-disco',
      name: 'Silver Disco',
      category: 'Retro',
      desc: 'A mirror ball, silver type and a dark dance floor.',
      designW: 620,
      designH: 820,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        ctx.fillStyle = '#15131c';
        ctx.fillRect(0, 0, 620, 820);
        const floor = ctx.createLinearGradient(0, 520, 0, 820);
        floor.addColorStop(0, 'rgba(90,100,140,0)');
        floor.addColorStop(1, 'rgba(90,100,140,0.22)');
        ctx.fillStyle = floor;
        ctx.fillRect(0, 520, 620, 300);

        ctx.save();
        ctx.beginPath();
        ctx.arc(310, 118, 50, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = '#c9d1e2';
        ctx.fillRect(258, 66, 104, 104);
        ctx.strokeStyle = 'rgba(38,42,58,0.55)';
        ctx.lineWidth = 1.2;
        for (let x = 258; x <= 362; x += 13) {
          ctx.beginPath(); ctx.moveTo(x, 66); ctx.lineTo(x, 170); ctx.stroke();
        }
        for (let y = 66; y <= 170; y += 13) {
          ctx.beginPath(); ctx.moveTo(258, y); ctx.lineTo(362, y); ctx.stroke();
        }
        ctx.restore();
        ctx.strokeStyle = 'rgba(210,220,240,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(310, 20); ctx.lineTo(310, 68); ctx.stroke();

        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 216, 34, SANS, '#e6ecf8', 470);
        label(ctx, 'DISCO  ·  AFTER HOURS', 310, 248, 8.5, '#8e9ab6', 4, 500);

        photo(ctx, d, 'A', 0, { x: 54, y: 280, w: 240, h: 300, mat: 6, matColor: '#22212c', radius: 3, border: 'rgba(200,212,236,0.75)', borderWidth: 1.5, rotate: -1.4 });
        photo(ctx, d, 'B', 0, { x: 326, y: 280, w: 240, h: 300, mat: 6, matColor: '#22212c', radius: 3, border: 'rgba(200,212,236,0.75)', borderWidth: 1.5, rotate: 1.4 });

        label(ctx, nm(d, 'A'), 174, 632, 10, '#cfd8ea', 3, 500);
        label(ctx, nm(d, 'B'), 446, 632, 10, '#cfd8ea', 3, 500);
        star(ctx, 310, 628, 9, '#dfe6f4', 4, 0.9, 0);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 680, 20, SCRIPT, '#c6d0e6', 460);
        label(ctx, d.dateText, 310, 712, 9, '#8e9ab6', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 738, 8, '#7b87a4', 1.8, 400);
        label(ctx, 'K · BOOTH  /  SILVER', 310, 782, 7, '#6d7893', 2.6, 400);
        if (d.decor) {
          sparkle(ctx, 84, 210, 10, 'rgba(220,230,250,0.8)');
          sparkle(ctx, 540, 250, 7, 'rgba(220,230,250,0.65)');
          star(ctx, 96, 690, 6, 'rgba(200,212,236,0.7)', 5, 0.8);
          star(ctx, 528, 664, 5, 'rgba(200,212,236,0.6)', 5, 0.7);
        }
      },
    },
    {
      id: 'purikura',
      name: 'Purikura',
      category: 'Cute',
      desc: 'A Japanese sticker booth: doodle eyes, bubbles and sparkles.',
      designW: 620,
      designH: 830,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 620, 830);
        bg.addColorStop(0, '#ffe4ef');
        bg.addColorStop(0.45, '#fff3cd');
        bg.addColorStop(1, '#e6e1ff');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 830);

        const bubble = (cx, cy, text, w) => {
          ctx.save();
          ctx.fillStyle = '#fffdfb';
          fillRR(ctx, cx - w / 2, cy - 20, w, 40, 20, '#fffdfb');
          ctx.beginPath();
          ctx.moveTo(cx - 12, cy + 19);
          ctx.lineTo(cx + 2, cy + 36);
          ctx.lineTo(cx + 14, cy + 19);
          ctx.closePath();
          ctx.fill();
          fitText(ctx, text, cx, cy, 15, SANS, '#b5537a', w - 24);
          ctx.restore();
        };
        bubble(176, 120, nm(d, 'A'), 190);
        bubble(444, 120, nm(d, 'B'), 190);
        fitText(ctx, 'PURIKURA', 310, 66, 40, SERIF, '#d9538a', 460);

        photo(ctx, d, 'A', 0, { x: 62, y: 186, w: 226, h: 300, mat: 9, matColor: '#fffdfb', radius: 24, border: 'rgba(217,83,138,0.5)', borderWidth: 3, rotate: -2 });
        photo(ctx, d, 'B', 0, { x: 332, y: 186, w: 226, h: 300, mat: 9, matColor: '#fffdfb', radius: 24, border: 'rgba(217,83,138,0.5)', borderWidth: 3, rotate: 2 });

        // doodle eyes
        [[120, 232], [510, 232], [120, 286], [510, 286]].forEach(([x, y], i) => {
          ctx.save();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#3b2b38';
          ctx.beginPath(); ctx.arc(x + (i % 2 ? 3 : -3), y + 2, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(x + (i % 2 ? 5 : -1), y - 2, 2.6, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });

        heart(ctx, 310, 534, 16, '#f08cb0', 0.9);
        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 590, 21, SCRIPT, '#b5537a', 470);
        label(ctx, d.dateText, 310, 626, 9, '#c4708f', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 654, 8, '#c98aa4', 1.8, 400);
        label(ctx, 'K · BOOTH  /  PURIKURA', 310, 760, 7, '#cf8ea8', 2.6, 400);
        if (d.decor) {
          sparkle(ctx, 60, 170, 14, '#ffb2cf', 0.9);
          sparkle(ctx, 560, 200, 11, '#ffcf7a', 0.9);
          sparkle(ctx, 92, 560, 10, '#b9a8ff', 0.8);
          star(ctx, 548, 600, 8, '#ffb2cf', 5, 0.85);
        }
      },
    },
    {
      id: 'pastel-dreams',
      name: 'Pastel Dreams',
      category: 'Cute',
      desc: 'Lilac haze, soft bows and a dust of stars.',
      designW: 620,
      designH: 820,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 0, 820);
        bg.addColorStop(0, '#f1e6ff');
        bg.addColorStop(0.5, '#ffeaf4');
        bg.addColorStop(1, '#e7f0ff');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 820);

        const haze = ctx.createRadialGradient(310, 300, 40, 310, 300, 340);
        haze.addColorStop(0, 'rgba(255,255,255,0.6)');
        haze.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = haze;
        ctx.fillRect(0, 0, 620, 820);

        ribbonBow(ctx, 310, 62, 22, 'rgba(196,166,222,0.8)');
        fitText(ctx, 'pastel dreams', 310, 130, 42, SCRIPT, '#8d6fa8', 470);
        label(ctx, `${nm(d, 'A')}  ✧  ${nm(d, 'B')}`, 310, 166, 9, '#a58cb8', 2.8, 500);

        photo(ctx, d, 'A', 0, { x: 60, y: 204, w: 232, h: 306, mat: 8, matColor: '#fffdfb', radius: 18, border: 'rgba(196,166,222,0.55)', rotate: -1.8 });
        photo(ctx, d, 'B', 0, { x: 328, y: 204, w: 232, h: 306, mat: 8, matColor: '#fffdfb', radius: 18, border: 'rgba(196,166,222,0.55)', rotate: 1.8 });

        heart(ctx, 310, 550, 12, '#cf9fd0', 0.8);
        label(ctx, nm(d, 'A'), 176, 556, 9, '#8d76a4', 3, 400);
        label(ctx, nm(d, 'B'), 444, 556, 9, '#8d76a4', 3, 400);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 610, 21, SCRIPT, '#8a6ba3', 470);
        label(ctx, d.dateText, 310, 644, 9, '#a58cb8', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 670, 8, '#b3a0c4', 1.8, 400);
        label(ctx, 'K · BOOTH  /  DREAMS', 310, 768, 7, '#b9a8ca', 2.6, 400);
        if (d.decor) {
          star(ctx, 76, 262, 9, '#c9a9e4', 5, 0.85);
          star(ctx, 548, 236, 7, '#e0b6d0', 5, 0.8);
          sparkle(ctx, 92, 640, 9, '#cfb6e6', 0.85);
          sparkle(ctx, 528, 600, 7, '#e3bcd4', 0.8);
          star(ctx, 310, 700, 6, '#c9a9e4', 5, 0.7);
        }
      },
    },
    {
      id: 'chrome-y2k',
      name: 'Chrome Y2K',
      category: 'Retro',
      desc: 'Liquid silver, blue highlights and chunky Y2K type.',
      designW: 620,
      designH: 850,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 620, 850);
        bg.addColorStop(0, '#eef2f9');
        bg.addColorStop(0.28, '#aab5ca');
        bg.addColorStop(0.48, '#f4f7fc');
        bg.addColorStop(0.7, '#9dabc4');
        bg.addColorStop(1, '#dbe3f1');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 850);

        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(120, 120, 150, 90, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(500, 700, 170, 110, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        fitText(ctx, 'CHROME', 310, 82, 34, SANS, '#39445c', 480);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 130, 30, SANS, '#2b333f', 470);
        label(ctx, 'ONLINE  ·  2000', 310, 162, 8.5, '#4d5a72', 4, 500);

        photo(ctx, d, 'A', 0, { x: 56, y: 196, w: 240, h: 306, mat: 7, matColor: '#cfd8e8', radius: 6, border: '#3d4859', borderWidth: 2, rotate: -1.2 });
        photo(ctx, d, 'B', 0, { x: 324, y: 196, w: 240, h: 306, mat: 7, matColor: '#cfd8e8', radius: 6, border: '#3d4859', borderWidth: 2, rotate: 1.2 });

        label(ctx, nm(d, 'A'), 176, 540, 9.5, '#39445c', 3, 500);
        label(ctx, nm(d, 'B'), 444, 540, 9.5, '#39445c', 3, 500);
        star(ctx, 310, 536, 8, '#5b6880', 4, 0.9, 0);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 592, 20, SCRIPT, '#354052', 470);
        label(ctx, d.dateText, 310, 626, 9, '#4d5a72', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 652, 8, '#5d6b85', 1.8, 400);
        label(ctx, 'K · BOOTH  /  Y2K', 310, 780, 7, '#5d6b85', 2.8, 500);
        if (d.decor) {
          sparkle(ctx, 70, 210, 9, 'rgba(255,255,255,0.9)');
          sparkle(ctx, 552, 190, 7, 'rgba(255,255,255,0.85)');
        }
      },
    },
    {
      id: 'old-money',
      name: 'Old Money',
      category: 'Minimalist',
      desc: 'Cream paper, forest green and a quiet gold rule.',
      designW: 600,
      designH: 790,
      shots: { A: 1, B: 1 },
      customBg: true,
      decor: false,
      palette: ['#f4f0e4', '#f8f5ec', '#eee9da', '#f2eee2', '#f6f2e7'],
      draw(ctx, d) {
        ctx.fillStyle = d.bg || '#f4f0e4';
        ctx.fillRect(0, 0, 600, 790);
        ctx.strokeStyle = 'rgba(186,155,94,0.65)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(30, 30, 540, 730);
        ctx.strokeStyle = 'rgba(186,155,94,0.35)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(37, 37, 526, 716);

        label(ctx, 'THE TWO OF US', 300, 78, 8, '#6a7a62', 5, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 300, 126, 32, SERIF, '#2e3d2f', 440);
        ctx.strokeStyle = 'rgba(186,155,94,0.55)';
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(210, 156); ctx.lineTo(390, 156); ctx.stroke();

        photo(ctx, d, 'A', 0, { x: 70, y: 186, w: 214, h: 282, mat: 5, matColor: '#faf7ef', radius: 0, shadow: false, border: 'rgba(60,74,58,0.45)' });
        photo(ctx, d, 'B', 0, { x: 316, y: 186, w: 214, h: 282, mat: 5, matColor: '#faf7ef', radius: 0, shadow: false, border: 'rgba(60,74,58,0.45)' });

        label(ctx, nm(d, 'A'), 177, 500, 9, '#3f5141', 3, 400);
        label(ctx, nm(d, 'B'), 423, 500, 9, '#3f5141', 3, 400);

        if (captionOf(d)) fitText(ctx, captionOf(d), 300, 552, 20, SERIF, '#334233', 440);
        label(ctx, d.dateText, 300, 588, 8.5, '#6a7a62', 2.6);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 300, 614, 8, '#7c8a74', 1.7, 400);

        ctx.strokeStyle = 'rgba(60,74,58,0.7)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(300, 688, 30, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(186,155,94,0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(300, 688, 24, 0, Math.PI * 2); ctx.stroke();
        heart(ctx, 300, 688, 18, '#3f5141', 0.85);
        label(ctx, 'EST.  OUR TIME', 300, 742, 7, '#7c8a74', 3, 400);
      },
    },
    {
      id: 'boho-garden',
      name: 'Luxe Boho Garden',
      category: 'Romantic',
      desc: 'Terracotta arches, dried grass and a soft evening palette.',
      designW: 620,
      designH: 840,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 0, 840);
        bg.addColorStop(0, '#f7ece0');
        bg.addColorStop(0.55, '#f3e2d2');
        bg.addColorStop(1, '#e9d9c6');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 840);

        label(ctx, 'SLOW EVENINGS', 310, 76, 8.5, '#a97b5c', 4.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 124, 33, SERIF, '#5c4433', 470);

        [[62, 1], [336, 0]].forEach(([x]) => {
          ctx.save();
          ctx.fillStyle = 'rgba(201,138,106,0.4)';
          arch(ctx, x, 174, 222, 330, 111);
          ctx.fill();
          ctx.strokeStyle = 'rgba(160,104,78,0.6)';
          ctx.lineWidth = 3;
          arch(ctx, x, 174, 222, 330, 111);
          ctx.stroke();
          ctx.restore();
        });
        photo(ctx, d, 'A', 0, { x: 74, y: 186, w: 198, h: 306, radius: 98, mat: 0, shadow: false, overlay: 'rgba(190,130,95,0.1)' });
        photo(ctx, d, 'B', 0, { x: 348, y: 186, w: 198, h: 306, radius: 98, mat: 0, shadow: false, overlay: 'rgba(190,130,95,0.1)' });

        label(ctx, nm(d, 'A'), 173, 540, 9.5, '#7d5a44', 3, 400);
        label(ctx, nm(d, 'B'), 447, 540, 9.5, '#7d5a44', 3, 400);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 594, 21, SCRIPT, '#6a4b38', 470);
        label(ctx, d.dateText, 310, 628, 9, '#a97b5c', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 654, 8, '#b48b6d', 1.8, 400);

        // dried grass
        ctx.save();
        ctx.strokeStyle = '#b28a6b';
        ctx.lineWidth = 1.2;
        [-1, 1].forEach((side) => {
          ctx.beginPath();
          ctx.moveTo(310 + side * 120, 748);
          ctx.quadraticCurveTo(310 + side * 150, 700, 310 + side * 128, 660);
          ctx.stroke();
          leaf(ctx, 310 + side * 146, 716, 18, side * 0.7, '#c0a184');
          leaf(ctx, 310 + side * 132, 690, 15, side * 1.0, '#cdb094');
        });
        ctx.restore();
        label(ctx, 'K · BOOTH  /  BOHO', 310, 792, 7, '#b48b6d', 2.4, 400);
        if (d.decor) {
          leaf(ctx, 44, 470, 34, -0.5, 'rgba(150,140,100,0.5)');
          leaf(ctx, 46, 500, 26, -0.2, 'rgba(170,158,116,0.5)');
          leaf(ctx, 576, 500, 34, 0.5, 'rgba(150,140,100,0.5)');
          leaf(ctx, 574, 470, 26, 0.2, 'rgba(170,158,116,0.5)');
        }
      },
    },
    {
      id: 'two-time-zones',
      name: 'Two Time Zones',
      category: 'Travel',
      desc: 'Two clocks on the wall: your hour and my hour.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: true,
      palette: ['#f7f1e6', '#fbf6ee', '#f0e9dc', '#f5efe4', '#f9f3ea'],
      draw(ctx, d) {
        ctx.fillStyle = d.bg || '#f7f1e6';
        ctx.fillRect(0, 0, 620, 860);
        label(ctx, 'TWO TIME ZONES', 310, 70, 12, '#8b7f6a', 5, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 116, 33, SERIF, '#4d453a', 470);

        const clock = (cx, cy, hour, minute, color) => {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx, cy, 54, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#fffdf8';
          ctx.beginPath(); ctx.arc(cx, cy, 51, 0, Math.PI * 2); ctx.fill();
          ctx.lineWidth = 1;
          for (let i = 0; i < 12; i += 1) {
            const a = (i * Math.PI) / 6;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42);
            ctx.lineTo(cx + Math.cos(a) * 47, cy + Math.sin(a) * 47);
            ctx.stroke();
          }
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          const hA = ((hour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
          const mA = (minute / 60) * Math.PI * 2 - Math.PI / 2;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(hA) * 24, cy + Math.sin(hA) * 24); ctx.stroke();
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(mA) * 36, cy + Math.sin(mA) * 36); ctx.stroke();
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        };
        clock(170, 218, 9, 10, '#8b7f6a');
        clock(450, 218, 6, 10, '#8b7f6a');
        routeLine(ctx, 230, 210, 390, 210, 'rgba(140,128,108,0.6)', { bow: 22 });
        plane(ctx, 310, 186, 12, '#8b7f6a', 0);

        const locA = (d.locations && d.locations.A) || 'HERE';
        const locB = (d.locations && d.locations.B) || 'THERE';
        label(ctx, locA, 170, 300, 8.5, '#7d705c', 3, 500);
        label(ctx, locB, 450, 300, 8.5, '#7d705c', 3, 500);

        photo(ctx, d, 'A', 0, { x: 60, y: 336, w: 232, h: 302, mat: 7, matColor: '#fffdf8', radius: 10, border: 'rgba(150,136,112,0.35)', rotate: -1.4 });
        photo(ctx, d, 'B', 0, { x: 328, y: 336, w: 232, h: 302, mat: 7, matColor: '#fffdf8', radius: 10, border: 'rgba(150,136,112,0.35)', rotate: 1.4 });

        label(ctx, nm(d, 'A'), 176, 684, 9.5, '#6b5f4d', 3, 500);
        label(ctx, nm(d, 'B'), 444, 684, 9.5, '#6b5f4d', 3, 500);
        heart(ctx, 310, 680, 10, '#c08f7a', 0.8);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 730, 20, SCRIPT, '#5e5342', 470);
        label(ctx, d.dateText, 310, 762, 9, '#9a8d76', 2.8);
        label(ctx, 'K · BOOTH  /  TIME ZONES', 310, 812, 7, '#a89a83', 2.4, 400);
        if (d.decor) {
          sparkle(ctx, 60, 160, 8, 'rgba(180,165,135,0.7)');
          sparkle(ctx, 562, 178, 6, 'rgba(180,165,135,0.6)');
        }
      },
    },
    {
      id: 'airmail',
      name: 'Airmail Letter',
      category: 'Travel',
      desc: 'A red and blue airmail border, an envelope flap and a wax seal.',
      designW: 620,
      designH: 840,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        ctx.fillStyle = '#fdfbf4';
        ctx.fillRect(0, 0, 620, 840);

        const stripe = (color, offset) => {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 5;
          ctx.setLineDash([14, 14]);
          ctx.lineDashOffset = offset;
          ctx.strokeRect(26, 26, 568, 788);
          ctx.restore();
        };
        stripe('#c8452f', 0);
        stripe('#2b4a86', 14);

        ctx.strokeStyle = 'rgba(70,80,110,0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(40, 40); ctx.lineTo(310, 300); ctx.lineTo(580, 40);
        ctx.stroke();

        stampRing(ctx, 512, 132, 42, 'rgba(200,69,47,0.55)', { fill: '#ffffff' });
        label(ctx, 'AIR', 512, 128, 9, '#c8452f', 2.4, 500);
        label(ctx, 'MAIL', 512, 144, 9, '#2b4a86', 2.4, 500);

        fitText(ctx, 'DEAR YOU', 240, 106, 34, SERIF, '#2b4a86', 300);
        label(ctx, locationLine(d) || 'BY AIR · FIRST CLASS', 240, 140, 7.5, '#8a8f9c', 2, 400);

        photo(ctx, d, 'A', 0, { x: 60, y: 176, w: 218, h: 288, mat: 6, matColor: '#ffffff', radius: 2, border: 'rgba(90,100,130,0.3)', rotate: -2.4 });
        photo(ctx, d, 'B', 0, { x: 342, y: 184, w: 218, h: 288, mat: 6, matColor: '#ffffff', radius: 2, border: 'rgba(90,100,130,0.3)', rotate: 2.4 });

        label(ctx, nm(d, 'A'), 169, 492, 9, '#5a6172', 2.8, 500);
        label(ctx, nm(d, 'B'), 451, 500, 9, '#5a6172', 2.8, 500);

        ctx.save();
        ctx.fillStyle = '#a8323c';
        ctx.beginPath(); ctx.arc(310, 560, 34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath(); ctx.arc(310, 556, 26, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        heart(ctx, 310, 560, 22, 'rgba(253,244,236,0.9)');

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 632, 21, SCRIPT, '#3f4657', 470);
        label(ctx, d.dateText, 310, 666, 9, '#8a8f9c', 2.8);
        label(ctx, 'K · BOOTH  /  AIRMAIL', 310, 790, 7, '#9aa0ad', 2.4, 400);
      },
    },
    {
      id: 'boarding-pass',
      name: 'Boarding Pass',
      category: 'Travel',
      desc: 'Two tickets to the same person, with barcodes and a tear line.',
      designW: 880,
      designH: 620,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        ctx.fillStyle = '#f1f3f6';
        ctx.fillRect(0, 0, 880, 620);
        label(ctx, 'TWO TICKETS · ONE HEART', 440, 46, 9, '#75808f', 4, 500);

        const locA = (d.locations && d.locations.A) || 'HOME';
        const locB = (d.locations && d.locations.B) || 'AWAY';

        const stub = (x, who, color, from, to, tilt) => {
          ctx.save();
          ctx.translate(x + 195, 330);
          ctx.rotate((tilt * Math.PI) / 180);
          ctx.translate(-(x + 195), -330);
          ctx.fillStyle = '#ffffff';
          fillRR(ctx, x, 90, 390, 470, 14, '#ffffff');
          ctx.save();
          rr(ctx, x, 90, 390, 470, 14);
          ctx.clip();
          ctx.fillStyle = color;
          ctx.fillRect(x, 90, 390, 54);
          ctx.restore();
          label(ctx, 'BOARDING PASS', x + 26, 124, 8, 'rgba(255,255,255,0.92)', 2.8, 500);
          label(ctx, 'K · BOOTH AIR', x + 358, 124, 7, 'rgba(255,255,255,0.7)', 2.4, 400);

          photo(ctx, d, who, 0, { x: x + 26, y: 170, w: 140, h: 176, mat: 5, matColor: '#f7f8fa', radius: 6, shadow: false });
          fitText(ctx, nm(d, who), x + 262, 190, 22, SANS, '#2f3947', 180);
          label(ctx, 'PASSENGER', x + 262, 214, 7, '#8a93a1', 2.6, 500);
          label(ctx, 'FROM', x + 200, 262, 7, '#8a93a1', 2.6, 500);
          fitText(ctx, from, x + 200, 284, 15, SANS, '#39424f', 170);
          label(ctx, 'TO', x + 200, 314, 7, '#8a93a1', 2.6, 500);
          fitText(ctx, to, x + 200, 336, 15, SANS, '#39424f', 170);

          dashed(ctx, x + 330, 178, x + 330, 372, 'rgba(120,132,148,0.5)', 1.4, [5, 6]);
          label(ctx, 'SEAT', x + 60, 386, 7, '#8a93a1', 2.6, 500);
          label(ctx, 'US · 2', x + 60, 406, 11, '#39424f', 2, 500);
          label(ctx, 'GATE', x + 200, 386, 7, '#8a93a1', 2.6, 500);
          label(ctx, 'LOVE', x + 200, 406, 11, '#39424f', 2, 500);

          barcode(ctx, x + 30, 442, 330, 34, 'rgba(64,74,88,0.8)');
          label(ctx, d.dateText, x + 60, 506, 8, '#8a93a1', 2.6, 400);
          label(ctx, 'ECONOMY · HEART', x + 250, 506, 8, '#8a93a1', 2.4, 400);
          ctx.restore();
        };

        stub(34, 'A', '#c88094', locA, locB, -1.2);
        stub(456, 'B', '#5b7fa6', locB, locA, 1.2);

        if (captionOf(d)) fitText(ctx, captionOf(d), 440, 594, 18, SCRIPT, '#5d6879', 620);
      },
    },
    {
      id: 'mix-tape',
      name: 'Mix Tape',
      category: 'Retro',
      desc: 'A cassette with side A and side B, and two photos on the label.',
      designW: 640,
      designH: 840,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        ctx.fillStyle = '#f1e3ca';
        ctx.fillRect(0, 0, 640, 840);
        label(ctx, 'PLAY IT BACK', 320, 58, 8.5, '#a3805a', 4.6, 500);
        fitText(ctx, 'MIX TAPE', 320, 104, 44, SERIF, '#4f3a29', 460);

        // cassette body
        fillRR(ctx, 70, 148, 500, 382, 16, '#2f2a2c');
        fillRR(ctx, 84, 162, 472, 354, 10, '#3a3437');
        fillRR(ctx, 104, 190, 432, 196, 6, '#f4e8d1');

        photo(ctx, d, 'A', 0, { x: 120, y: 204, w: 190, h: 168, mat: 4, matColor: '#fffdf6', radius: 3, shadow: false, border: 'rgba(120,95,70,0.35)', rotate: -1.6 });
        photo(ctx, d, 'B', 0, { x: 330, y: 204, w: 190, h: 168, mat: 4, matColor: '#fffdf6', radius: 3, shadow: false, border: 'rgba(120,95,70,0.35)', rotate: 1.6 });

        // reels
        [[200, 452], [440, 452]].forEach(([cx, cy]) => {
          ctx.save();
          ctx.fillStyle = '#241f21';
          ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#cbbca4';
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.stroke();
          for (let i = 0; i < 6; i += 1) {
            const a = (i * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
            ctx.lineTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36);
            ctx.stroke();
          }
          ctx.fillStyle = '#cbbca4';
          ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
        fillRR(ctx, 280, 434, 80, 36, 4, '#241f21');

        label(ctx, 'SIDE A', 150, 512, 7, 'rgba(240,230,210,0.65)', 3, 500);
        label(ctx, 'SIDE B', 490, 512, 7, 'rgba(240,230,210,0.65)', 3, 500);

        label(ctx, nm(d, 'A'), 215, 566, 9.5, '#4f3a29', 3, 500);
        label(ctx, nm(d, 'B'), 425, 566, 9.5, '#4f3a29', 3, 500);
        heart(ctx, 320, 562, 9, '#b3785f', 0.85);

        if (captionOf(d)) fitText(ctx, captionOf(d), 320, 636, 21, SCRIPT, '#58412e', 470);
        label(ctx, d.dateText, 320, 672, 9, '#a3805a', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 320, 700, 8, '#b0906b', 1.8, 400);
        label(ctx, 'K · BOOTH  /  SIDE A + B', 320, 780, 7, '#b0906b', 2.4, 400);
        if (d.decor) {
          ctx.strokeStyle = 'rgba(160,120,85,0.35)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(56, 300); ctx.bezierCurveTo(30, 320, 70, 340, 44, 362); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(584, 300); ctx.bezierCurveTo(610, 320, 570, 340, 596, 362); ctx.stroke();
        }
      },
    },
    {
      id: 'map-route',
      name: 'Map Route',
      category: 'Travel',
      desc: 'Two pins, a dotted flight path and the space between them.',
      designW: 620,
      designH: 840,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        ctx.fillStyle = '#eef3ec';
        ctx.fillRect(0, 0, 620, 840);

        // map grid
        ctx.strokeStyle = 'rgba(150,175,158,0.35)';
        ctx.lineWidth = 1;
        for (let x = 20; x < 620; x += 38) { ctx.beginPath(); ctx.moveTo(x, 96); ctx.lineTo(x, 372); ctx.stroke(); }
        for (let y = 96; y < 372; y += 38) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(620, y); ctx.stroke(); }
        // river
        ctx.strokeStyle = 'rgba(140,190,210,0.55)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(-10, 330);
        ctx.bezierCurveTo(150, 300, 260, 372, 400, 300);
        ctx.bezierCurveTo(500, 250, 560, 260, 640, 210);
        ctx.stroke();

        label(ctx, 'SOMEWHERE BETWEEN US', 310, 54, 10, '#6d8a76', 4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 96, 32, SERIF, '#3f5548', 470);

        const locA = (d.locations && d.locations.A) || 'CITY A';
        const locB = (d.locations && d.locations.B) || 'CITY B';
        label(ctx, locA, 310, 400, 8.5, '#7b8f81', 2.6, 500);
        label(ctx, locB, 310, 418, 8.5, '#7b8f81', 2.6, 500);

        pin(ctx, 122, 220, '#c98b93', 11);
        pin(ctx, 498, 268, '#7f9fb4', 11);
        routeLine(ctx, 140, 232, 480, 280, 'rgba(110,135,120,0.7)', { bow: 74, width: 2, dash: [5, 7] });
        plane(ctx, 310, 176, 13, '#6d8a76', -0.15);

        photo(ctx, d, 'A', 0, { x: 58, y: 434, w: 226, h: 292, mat: 7, matColor: '#fbfdfa', radius: 10, border: 'rgba(120,150,130,0.4)', rotate: -1.8 });
        photo(ctx, d, 'B', 0, { x: 336, y: 434, w: 226, h: 292, mat: 7, matColor: '#fbfdfa', radius: 10, border: 'rgba(120,150,130,0.4)', rotate: 1.8 });

        label(ctx, nm(d, 'A'), 171, 764, 9.5, '#4c6656', 3, 500);
        label(ctx, nm(d, 'B'), 449, 764, 9.5, '#4c6656', 3, 500);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 588, 20, SCRIPT, '#445c4d', 250);
        label(ctx, d.dateText, 310, 806, 8.5, '#7b8f81', 2.6);
        label(ctx, 'K · BOOTH  /  ROUTE', 310, 832, 6.5, '#8da294', 2.2, 400);
      },
    },
    {
      id: 'passport-stamps',
      name: 'Passport Stamps',
      category: 'Travel',
      desc: 'Two passport pages, entry stamps and a shared visa.',
      designW: 640,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        ctx.fillStyle = '#efe9da';
        ctx.fillRect(0, 0, 640, 860);
        grain(ctx, 640, 860, 0.05);
        label(ctx, 'PASSPORT OF US', 320, 70, 11, '#8a7a5e', 4.6, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 320, 116, 31, SERIF, '#4a4030', 470);

        const page = (x, who, tilt, color) => {
          ctx.save();
          ctx.translate(x + 130, 200 + 190);
          ctx.rotate((tilt * Math.PI) / 180);
          ctx.translate(-(x + 130), -(200 + 190));
          ctx.fillStyle = '#fbf7ec';
          fillRR(ctx, x, 200, 260, 380, 6, '#fbf7ec');
          ctx.strokeStyle = 'rgba(120,105,80,0.35)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 10, 210, 240, 360);
          photo(ctx, d, who, 0, { x: x + 20, y: 226, w: 220, h: 250, radius: 2, shadow: false, overlay: 'rgba(210,190,150,0.08)' });
          label(ctx, nm(d, who), x + 130, 502, 9, '#5b4f3b', 3, 500);
          label(ctx, who === 'A' ? 'ARRIVED' : 'DEPARTED', x + 130, 522, 7, '#8e7f64', 2.4, 400);
          stampRing(ctx, x + 40, 470, 46, color, { fill: 'rgba(255,255,255,0.08)', teeth: 24 });
          label(ctx, d.dateText, x + 40, 468, 11, color, 1.6, 500);
          label(ctx, who === 'A' ? 'IN' : 'OUT', x + 40, 486, 7, color, 2.2, 500);
          ctx.restore();
        };
        page(40, 'A', -2.2, 'rgba(150,70,70,0.8)');
        page(340, 'B', 2.2, 'rgba(55,85,130,0.8)');

        const locA = (d.locations && d.locations.A) || 'HERE';
        const locB = (d.locations && d.locations.B) || 'THERE';
        label(ctx, `${locA} → ${locB}`, 320, 664, 8, '#8a7a5e', 2, 400);

        if (captionOf(d)) fitText(ctx, captionOf(d), 320, 710, 20, SCRIPT, '#4a4030', 470);
        label(ctx, d.dateText, 320, 742, 8.5, '#8a7a5e', 2.6);
        label(ctx, 'K · BOOTH  /  PASSPORT', 320, 812, 7, '#9e8f74', 2.4, 400);
      },
    },
    {
      id: 'movie-poster',
      name: 'Movie Poster',
      category: 'Special',
      desc: 'A one-sheet poster for a film about two people in one frame.',
      designW: 620,
      designH: 920,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 0, 920);
        bg.addColorStop(0, '#191720');
        bg.addColorStop(0.55, '#241d29');
        bg.addColorStop(1, '#12111a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 920);

        label(ctx, 'K · BOOTH PICTURES PRESENTS', 310, 48, 7, '#8d81a0', 3.2, 500);
        fitText(ctx, 'TWO OF US', 310, 108, 52, SERIF, '#f2e9dc', 540);
        fitText(ctx, 'a film about two people and one frame', 310, 146, 14, SCRIPT, '#b3a6bd', 470);

        photo(ctx, d, 'A', 0, { x: 62, y: 186, w: 232, h: 320, mat: 0, radius: 2, shadow: false, overlay: 'rgba(30,25,40,0.18)', border: 'rgba(200,185,215,0.25)' });
        photo(ctx, d, 'B', 0, { x: 326, y: 186, w: 232, h: 320, mat: 0, radius: 2, shadow: false, overlay: 'rgba(30,25,40,0.18)', border: 'rgba(200,185,215,0.25)' });

        label(ctx, `${nm(d, 'A')}  ·  ${nm(d, 'B')}`, 310, 540, 11, '#eadfcd', 3.4, 400);

        ctx.strokeStyle = 'rgba(200,185,215,0.18)';
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(70, 574); ctx.lineTo(550, 574); ctx.stroke();

        label(ctx, 'DIRECTED BY DISTANCE', 310, 604, 7, '#8d81a0', 2.8, 500);
        label(ctx, 'MUSIC BY LATE NIGHT CALLS', 310, 626, 7, '#8d81a0', 2.8, 500);
        label(ctx, `STARRING ${nm(d, 'A').toUpperCase()} AND ${nm(d, 'B').toUpperCase()}`, 310, 648, 7, '#8d81a0', 2.2, 500);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 700, 19, SCRIPT, '#c9bcd3', 470);

        label(ctx, 'NOW SHOWING', 310, 758, 8.5, '#d9cfc2', 4, 500);
        label(ctx, locationLine(d) || 'ONLINE · ALWAYS', 310, 784, 8, '#8d81a0', 2.2, 400);
        label(ctx, d.dateText, 310, 810, 8, '#7c718f', 2.6, 400);
        label(ctx, 'K · BOOTH  /  PICTURES', 310, 880, 6.5, '#6c6280', 2.6, 400);
      },
    },
    {
      id: 'yearbook',
      name: 'Yearbook',
      category: 'Retro',
      desc: 'Senior portraits, a class banner and one silly superlative each.',
      designW: 640,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        ctx.fillStyle = '#eef0e8';
        ctx.fillRect(0, 0, 640, 860);
        ctx.fillStyle = '#24463f';
        ctx.fillRect(0, 0, 640, 104);
        label(ctx, 'K · BOOTH HIGH', 320, 44, 8, 'rgba(240,246,240,0.7)', 4, 500);
        fitText(ctx, 'CLASS OF 2026', 320, 78, 30, SERIF, '#f4f7f0', 500);

        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 320, 150, 30, SERIF, '#2c3f38', 470);

        photo(ctx, d, 'A', 0, { x: 66, y: 186, w: 216, h: 270, mat: 6, matColor: '#fbfcf8', radius: 2, border: 'rgba(70,95,85,0.4)' });
        photo(ctx, d, 'B', 0, { x: 358, y: 186, w: 216, h: 270, mat: 6, matColor: '#fbfcf8', radius: 2, border: 'rgba(70,95,85,0.4)' });

        label(ctx, nm(d, 'A'), 174, 486, 9.5, '#2c3f38', 3, 500);
        label(ctx, nm(d, 'B'), 466, 486, 9.5, '#2c3f38', 3, 500);
        label(ctx, 'MOST LIKELY TO CALL FIRST', 174, 508, 6.8, '#6f857c', 1.8, 400);
        label(ctx, 'MOST LIKELY TO FALL ASLEEP', 466, 508, 6.8, '#6f857c', 1.8, 400);

        ctx.strokeStyle = 'rgba(70,95,85,0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(50, 542); ctx.lineTo(590, 542); ctx.stroke();

        if (captionOf(d)) fitText(ctx, captionOf(d), 320, 586, 20, SCRIPT, '#31453d', 480);
        label(ctx, d.dateText, 320, 622, 8.5, '#6f857c', 2.6);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 320, 648, 8, '#7d9289', 1.8, 400);

        // signature notes
        ctx.strokeStyle = 'rgba(70,95,85,0.3)';
        ctx.lineWidth = 0.8;
        [88, 240].forEach((x) => {
          ctx.beginPath(); ctx.moveTo(x, 762); ctx.lineTo(x + 200, 762); ctx.stroke();
          label(ctx, 'SIGNED', x + 100, 752, 6.5, '#82968d', 2.2, 400);
        });
        label(ctx, 'K · BOOTH  /  YEARBOOK', 320, 820, 7, '#82968d', 2.4, 400);
      },
    },
    {
      id: 'care-package',
      name: 'Care Package',
      category: 'Special',
      desc: 'A cardboard box packed with two photos and packing tape.',
      designW: 620,
      designH: 800,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        ctx.fillStyle = '#c9a77d';
        ctx.fillRect(0, 0, 620, 800);
        // cardboard fibres
        ctx.strokeStyle = 'rgba(160,125,85,0.28)';
        ctx.lineWidth = 1;
        for (let y = 20; y < 800; y += 26) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(160, y - 6, 420, y + 7, 620, y - 2);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(245,236,220,0.55)';
        ctx.fillRect(38, 128, 544, 592);
        ctx.strokeStyle = 'rgba(120,90,60,0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(38, 128, 544, 592);
        tape(ctx, 310, 128, 220, 42, 0, 'rgba(240,232,214,0.9)');
        tape(ctx, 310, 720, 220, 42, 0, 'rgba(240,232,214,0.9)');

        label(ctx, 'FRAGILE  ·  HANDLE WITH LOVE', 310, 84, 9, 'rgba(90,64,42,0.8)', 3.6, 600);
        fitText(ctx, 'CARE PACKAGE', 310, 172, 30, SERIF, '#5c3f28', 460);
        label(ctx, `TO: ${nm(d, 'A')}  /  FROM: ${nm(d, 'B')}`, 310, 200, 7.5, '#8a6544', 2.2, 400);

        photo(ctx, d, 'A', 0, { x: 76, y: 226, w: 208, h: 262, mat: 6, matColor: '#fdf8ee', radius: 3, border: 'rgba(120,90,60,0.4)', rotate: -2.6 });
        photo(ctx, d, 'B', 0, { x: 336, y: 226, w: 208, h: 262, mat: 6, matColor: '#fdf8ee', radius: 3, border: 'rgba(120,90,60,0.4)', rotate: 2.6 });

        label(ctx, nm(d, 'A'), 180, 530, 9, '#5c3f28', 2.8, 500);
        label(ctx, nm(d, 'B'), 440, 530, 9, '#5c3f28', 2.8, 500);

        label(ctx, 'CONTENTS:', 310, 574, 7.5, '#8a6544', 2.8, 500);
        label(ctx, '1 × YOU  ·  1 × ME  ·  0 × DISTANCE', 310, 596, 7.5, '#5c3f28', 2, 400);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 640, 20, SCRIPT, '#4f3622', 470);
        label(ctx, d.dateText, 310, 676, 8.5, '#8a6544', 2.6);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 700, 7.5, '#9a7551', 1.8, 400);
        label(ctx, 'K · BOOTH  /  POSTED', 310, 764, 7, 'rgba(90,64,42,0.65)', 2.4, 400);
      },
    },
    {
      id: 'weather-report',
      name: 'Weather Report',
      category: 'Special',
      desc: 'Cloudy here, sunny there, and a forecast for the next call.',
      designW: 640,
      designH: 820,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        const left = ctx.createLinearGradient(0, 0, 0, 820);
        left.addColorStop(0, '#cfe7f5');
        left.addColorStop(1, '#b6d8ec');
        ctx.fillStyle = left;
        ctx.fillRect(0, 0, 320, 820);
        const right = ctx.createLinearGradient(0, 0, 0, 820);
        right.addColorStop(0, '#f7e3c6');
        right.addColorStop(1, '#f0d3ae');
        ctx.fillStyle = right;
        ctx.fillRect(320, 0, 320, 820);
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(320, 0); ctx.lineTo(320, 820); ctx.stroke();

        label(ctx, 'WEATHER REPORT', 320, 60, 10, '#5f7183', 4.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 320, 104, 30, SERIF, '#3d4d5c', 500);

        // sun
        ctx.save();
        ctx.strokeStyle = 'rgba(214,150,70,0.8)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i += 1) {
          const a = (i * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(112 + Math.cos(a) * 34, 168 + Math.sin(a) * 34);
          ctx.lineTo(112 + Math.cos(a) * 46, 168 + Math.sin(a) * 46);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(245,196,110,0.95)';
        ctx.beginPath(); ctx.arc(112, 168, 27, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        cloud(ctx, 508, 168, 130, 'rgba(255,255,255,0.85)');
        ctx.strokeStyle = 'rgba(110,140,165,0.7)';
        ctx.lineWidth = 1.6;
        [-16, 0, 16].forEach((dx) => {
          ctx.beginPath();
          ctx.moveTo(508 + dx, 190);
          ctx.lineTo(504 + dx, 204);
          ctx.stroke();
        });

        const locA = (d.locations && d.locations.A) || 'HERE';
        const locB = (d.locations && d.locations.B) || 'THERE';
        label(ctx, locA, 160, 238, 8.5, '#4f6474', 2.6, 500);
        label(ctx, locB, 480, 238, 8.5, '#7a5c3c', 2.6, 500);

        photo(ctx, d, 'A', 0, { x: 52, y: 272, w: 232, h: 300, mat: 7, matColor: '#fdfcf8', radius: 12, border: 'rgba(120,155,180,0.45)', rotate: -1.4 });
        photo(ctx, d, 'B', 0, { x: 356, y: 272, w: 232, h: 300, mat: 7, matColor: '#fdfcf8', radius: 12, border: 'rgba(180,150,110,0.45)', rotate: 1.4 });

        label(ctx, nm(d, 'A'), 168, 616, 9, '#41586a', 2.8, 500);
        label(ctx, nm(d, 'B'), 472, 616, 9, '#6b4f33', 2.8, 500);
        fillRR(ctx, 108, 630, 120, 26, 13, 'rgba(255,255,255,0.65)');
        fillRR(ctx, 412, 630, 120, 26, 13, 'rgba(255,255,255,0.65)');
        label(ctx, '18° · CLOUDY', 168, 647, 7, '#41586a', 1.8, 500);
        label(ctx, '27° · SUNNY', 472, 647, 7, '#6b4f33', 1.8, 500);

        if (captionOf(d)) fitText(ctx, captionOf(d), 320, 700, 20, SCRIPT, '#3f4f5d', 520);
        label(ctx, 'FORECAST: OUR NEXT CALL', 320, 730, 7.5, '#5f7183', 4, 500);
        label(ctx, d.dateText, 320, 758, 8, '#6f8090', 2.6);
        label(ctx, 'K · BOOTH  /  WEATHER', 320, 796, 7, '#7a8b9a', 2.6, 400);
      },
    },
    {
      id: 'champagne-atelier',
      name: 'Champagne Atelier',
      category: 'Luxe',
      desc: 'Cream paper, gold foil rules and rising champagne bubbles.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 0, 860);
        bg.addColorStop(0, '#fdf9f0');
        bg.addColorStop(0.6, '#f7eeda');
        bg.addColorStop(1, '#f1e4c8');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 860);

        ctx.strokeStyle = gold(ctx, 24, 24, 572, 812, true);
        ctx.lineWidth = 1.8;
        ctx.strokeRect(24, 24, 572, 812);
        ctx.strokeStyle = 'rgba(176,140,74,0.5)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(33, 33, 554, 794);
        decoCorner(ctx, 46, 46, 26, 'rgba(176,140,74,0.8)');
        decoCorner(ctx, 574, 46, 26, 'rgba(176,140,74,0.8)', -1, 1);
        decoCorner(ctx, 46, 814, 26, 'rgba(176,140,74,0.8)', 1, -1);
        decoCorner(ctx, 574, 814, 26, 'rgba(176,140,74,0.8)', -1, -1);

        bubbles(ctx, [[74, 646, 5, 0.6], [90, 592, 3, 0.5], [552, 700, 6, 0.55], [536, 642, 4, 0.5], [524, 238, 5, 0.4], [98, 322, 4, 0.45], [556, 300, 3, 0.4]], '#c8a55e');

        label(ctx, 'CHAMPAGNE ATELIER', 310, 92, 9, '#a5854d', 5.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 148, 36, SERIF, '#453729', 500);
        divider(ctx, 310, 176, 190, 'rgba(176,140,74,0.75)');

        photo(ctx, d, 'A', 0, { x: 58, y: 214, w: 234, h: 306, mat: 8, matColor: '#fffdf7', radius: 2, border: 'rgba(176,140,74,0.55)' });
        photo(ctx, d, 'B', 0, { x: 328, y: 214, w: 234, h: 306, mat: 8, matColor: '#fffdf7', radius: 2, border: 'rgba(176,140,74,0.55)' });

        label(ctx, nm(d, 'A'), 175, 572, 10, '#5a4832', 3, 500);
        label(ctx, nm(d, 'B'), 445, 572, 10, '#5a4832', 3, 500);
        heart(ctx, 310, 568, 9, '#c8a55e', 0.85);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 624, 21, SCRIPT, '#5e4a33', 470);
        label(ctx, d.dateText, 310, 660, 9, '#a5854d', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 686, 8, '#b0925f', 1.8, 400);

        ctx.save();
        ctx.beginPath();
        ctx.arc(310, 748, 28, 0, Math.PI * 2);
        ctx.fillStyle = gold(ctx, 282, 720, 56, 56, true);
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,90,40,0.5)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
        heart(ctx, 310, 746, 20, 'rgba(255,250,236,0.92)');
        label(ctx, 'K · BOOTH  /  ATELIER', 310, 812, 7, '#a5854d', 2.6, 400);
      },
    },
    {
      id: 'noir-cinema',
      name: 'Noir Cinema',
      category: 'Luxe',
      desc: 'Black and silver, a soft spotlight and classic film grain.',
      designW: 620,
      designH: 880,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 0, 880);
        bg.addColorStop(0, '#191716');
        bg.addColorStop(0.55, '#121010');
        bg.addColorStop(1, '#0b0a09');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 880);

        const spot = ctx.createRadialGradient(310, 330, 40, 310, 360, 430);
        spot.addColorStop(0, 'rgba(255,246,228,0.16)');
        spot.addColorStop(1, 'rgba(255,246,228,0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, 620, 880);
        grain(ctx, 620, 880, 0.07);

        ctx.strokeStyle = 'rgba(206,198,182,0.55)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(30, 30, 560, 820);

        label(ctx, 'NOIR EDITION', 310, 86, 9, '#b9b1a4', 6, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 138, 34, SERIF, '#efe9dd', 470);
        divider(ctx, 310, 166, 170, 'rgba(206,198,182,0.6)');

        photo(ctx, d, 'A', 0, { x: 64, y: 202, w: 230, h: 300, mat: 0, border: 'rgba(214,206,190,0.6)', borderWidth: 1.2, filter: 'grayscale(1) contrast(1.06)', shadow: false, rotate: -1.2 });
        photo(ctx, d, 'B', 0, { x: 326, y: 202, w: 230, h: 300, mat: 0, border: 'rgba(214,206,190,0.6)', borderWidth: 1.2, filter: 'grayscale(1) contrast(1.06)', shadow: false, rotate: 1.2 });

        label(ctx, nm(d, 'A'), 179, 542, 10, '#ded6c8', 3.2, 400);
        label(ctx, nm(d, 'B'), 441, 542, 10, '#ded6c8', 3.2, 400);
        diamond(ctx, 310, 538, 3.5, 'rgba(206,198,182,0.7)');

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 596, 21, SCRIPT, '#cfc6b6', 470);
        label(ctx, d.dateText, 310, 632, 8.5, '#a99f90', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 658, 7.5, '#9a9184', 1.8, 400);

        ctx.save();
        ctx.fillStyle = 'rgba(206,198,182,0.22)';
        for (let x = 54; x < 570; x += 26) {
          ctx.fillRect(x, 44, 12, 9);
          ctx.fillRect(x, 827, 12, 9);
        }
        ctx.restore();
        label(ctx, 'K · BOOTH  /  NOIR', 310, 774, 7, '#8e867a', 2.8, 400);
      },
    },
    {
      id: 'rose-atelier',
      name: 'Rose Atelier',
      category: 'Luxe',
      desc: 'Burgundy silk, gold arches and a small gilded crest.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 620, 860);
        bg.addColorStop(0, '#3d1521');
        bg.addColorStop(0.5, '#6b2838');
        bg.addColorStop(1, '#401722');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 860);

        const glow = ctx.createRadialGradient(310, 400, 30, 310, 400, 430);
        glow.addColorStop(0, 'rgba(255,214,196,0.18)');
        glow.addColorStop(1, 'rgba(255,214,196,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 620, 860);

        ctx.strokeStyle = 'rgba(212,176,116,0.75)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(28, 28, 564, 804);
        ctx.strokeStyle = 'rgba(212,176,116,0.35)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(36, 36, 548, 788);

        ctx.save();
        ctx.strokeStyle = 'rgba(226,192,132,0.85)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(310, 108, 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(310, 108, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        heart(ctx, 310, 108, 22, 'rgba(226,192,132,0.9)');

        label(ctx, 'ROSE ATELIER', 310, 168, 9, '#e0c08c', 5.6, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 214, 32, SERIF, '#f7e6d2', 470);

        photo(ctx, d, 'A', 0, { x: 74, y: 248, w: 208, h: 300, shape: 'arch', mat: 0, shadow: false, border: 'rgba(226,192,132,0.95)', borderWidth: 2 });
        photo(ctx, d, 'B', 0, { x: 338, y: 248, w: 208, h: 300, shape: 'arch', mat: 0, shadow: false, border: 'rgba(226,192,132,0.95)', borderWidth: 2 });

        label(ctx, nm(d, 'A'), 178, 580, 10, '#f0dcc6', 3, 400);
        label(ctx, nm(d, 'B'), 442, 580, 10, '#f0dcc6', 3, 400);
        divider(ctx, 310, 604, 180, 'rgba(212,176,116,0.6)');

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 652, 21, SCRIPT, '#f1d9c6', 460);
        label(ctx, d.dateText, 310, 690, 8.5, '#d8b98a', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 716, 7.5, '#cbaa7e', 1.8, 400);
        label(ctx, 'K · BOOTH  /  ROSE', 310, 802, 7, '#c9a878', 2.8, 400);
      },
    },
    {
      id: 'marble-gold',
      name: 'Marble & Gold',
      category: 'Luxe',
      desc: 'White marble, fine gold arches and a gallery calm.',
      designW: 620,
      designH: 880,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        marbleBg(ctx, 620, 880, '#f8f5ef', '#9d968b', 11);

        ctx.strokeStyle = 'rgba(168,134,72,0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(30, 30, 560, 820);

        label(ctx, 'CARRARA · TWO PORTRAITS', 310, 84, 8, '#9c855e', 4.6, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 132, 34, SERIF, '#2f2a24', 470);
        divider(ctx, 310, 160, 170, 'rgba(168,134,72,0.7)');

        const archFrame = (x, y, w, h) => {
          ctx.save();
          ctx.strokeStyle = gold(ctx, x, y, w, h, true);
          ctx.lineWidth = 2;
          arch(ctx, x - 9, y - 9, w + 18, h + 9, Math.min(w / 2 + 9, h));
          ctx.stroke();
          ctx.strokeStyle = 'rgba(168,134,72,0.55)';
          ctx.lineWidth = 0.8;
          arch(ctx, x - 16, y - 16, w + 32, h + 16, Math.min(w / 2 + 16, h));
          ctx.stroke();
          ctx.restore();
        };
        archFrame(66, 212, 224, 306);
        archFrame(330, 212, 224, 306);
        photo(ctx, d, 'A', 0, { x: 66, y: 212, w: 224, h: 306, shape: 'arch', mat: 0, shadow: false, border: 'rgba(140,110,60,0.65)', borderWidth: 1 });
        photo(ctx, d, 'B', 0, { x: 330, y: 212, w: 224, h: 306, shape: 'arch', mat: 0, shadow: false, border: 'rgba(140,110,60,0.65)', borderWidth: 1 });

        label(ctx, nm(d, 'A'), 178, 566, 10, '#4a4034', 3, 500);
        label(ctx, nm(d, 'B'), 442, 566, 10, '#4a4034', 3, 500);
        diamond(ctx, 310, 562, 4, 'rgba(168,134,72,0.9)');

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 618, 21, SCRIPT, '#4a3f33', 470);
        label(ctx, d.dateText, 310, 654, 9, '#8c7a5e', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 680, 8, '#9c8a6e', 1.8, 400);

        ctx.strokeStyle = 'rgba(168,134,72,0.7)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(200, 736);
        ctx.lineTo(420, 736);
        ctx.stroke();
        label(ctx, 'K · BOOTH  /  MARBLE', 310, 812, 7, '#9c8a6e', 2.8, 400);
      },
    },
    {
      id: 'emerald-suite',
      name: 'Emerald Suite',
      category: 'Luxe',
      desc: 'Deep green walls, a cream mat and a thin gold line.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 0, 860);
        bg.addColorStop(0, '#0d3a30');
        bg.addColorStop(0.55, '#155442');
        bg.addColorStop(1, '#0b2f27');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 860);

        ctx.strokeStyle = 'rgba(208,176,118,0.7)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(26, 26, 568, 808);
        ctx.strokeStyle = 'rgba(208,176,118,0.3)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(35, 35, 550, 790);
        decoCorner(ctx, 46, 46, 28, 'rgba(208,176,118,0.7)');
        decoCorner(ctx, 574, 46, 28, 'rgba(208,176,118,0.7)', -1, 1);
        decoCorner(ctx, 46, 814, 28, 'rgba(208,176,118,0.7)', 1, -1);
        decoCorner(ctx, 574, 814, 28, 'rgba(208,176,118,0.7)', -1, -1);

        label(ctx, 'THE EMERALD SUITE', 310, 86, 9, '#d0b076', 5.2, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 132, 33, SERIF, '#f3ecd9', 470);
        divider(ctx, 310, 158, 170, 'rgba(208,176,118,0.65)');

        photo(ctx, d, 'A', 0, { x: 60, y: 192, w: 232, h: 300, mat: 8, matColor: '#f8f3e5', radius: 1, border: 'rgba(208,176,118,0.55)' });
        photo(ctx, d, 'B', 0, { x: 328, y: 192, w: 232, h: 300, mat: 8, matColor: '#f8f3e5', radius: 1, border: 'rgba(208,176,118,0.55)' });

        label(ctx, nm(d, 'A'), 176, 538, 10, '#efe6d0', 3, 400);
        label(ctx, nm(d, 'B'), 444, 538, 10, '#efe6d0', 3, 400);
        heart(ctx, 310, 534, 9, '#d0b076', 0.8);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 592, 21, SCRIPT, '#f0e6cd', 460);
        label(ctx, d.dateText, 310, 628, 8.5, '#c6a978', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 654, 7.5, '#b89c6d', 1.8, 400);
        label(ctx, 'K · BOOTH  /  SUITE', 310, 802, 7, '#c6a978', 2.8, 400);
      },
    },
    {
      id: 'pearl-editorial',
      name: 'Pearl Editorial',
      category: 'Luxe',
      desc: 'A magazine cover mood: pearl paper, tall type and one fine rule.',
      designW: 620,
      designH: 900,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#f3f0e9';
        ctx.fillRect(0, 0, 620, 900);

        label(ctx, 'ISSUE 01', 58, 56, 7, '#8b857a', 3.4, 500);
        label(ctx, 'A PORTRAIT IN TWO PARTS', 562, 56, 7, '#8b857a', 3.4, 400);
        ctx.strokeStyle = 'rgba(60,56,50,0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(44, 70);
        ctx.lineTo(576, 70);
        ctx.stroke();

        fitText(ctx, 'THE TWO OF US', 310, 130, 44, SERIF, '#24211d', 520);
        label(ctx, 'SEOUL  ·  TORONTO  ·  EVERYWHERE', 310, 162, 7.5, '#8b857a', 3, 400);

        photo(ctx, d, 'A', 0, { x: 48, y: 204, w: 254, h: 340, mat: 0, shadow: false });
        photo(ctx, d, 'B', 0, { x: 330, y: 246, w: 240, h: 320, mat: 0, shadow: false });

        label(ctx, '01 — ' + nm(d, 'A'), 48, 566, 8, '#5d574f', 2.6, 500);
        label(ctx, '02 — ' + nm(d, 'B'), 330, 590, 8, '#5d574f', 2.6, 500);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 664, 26, SCRIPT, '#35312b', 500);
        label(ctx, d.dateText, 310, 704, 8.5, '#8b857a', 3);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 728, 7.5, '#9a9488', 1.8, 400);

        barcode(ctx, 48, 806, 150, 26, 'rgba(45,42,38,0.65)');
        label(ctx, 'K · BOOTH', 562, 824, 7, '#8b857a', 2.8, 500);
        ctx.strokeStyle = 'rgba(60,56,50,0.25)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(44, 780);
        ctx.lineTo(576, 780);
        ctx.stroke();
      },
    },
    {
      id: 'gilded-arch',
      name: 'Gilded Arch',
      category: 'Luxe',
      desc: 'Black walls, gold rays and two tall arches.',
      designW: 600,
      designH: 840,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#14100c';
        ctx.fillRect(0, 0, 600, 840);

        ctx.save();
        ctx.strokeStyle = 'rgba(214,178,110,0.22)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 19; i += 1) {
          const a = Math.PI + (i * Math.PI) / 18;
          ctx.beginPath();
          ctx.moveTo(300, 250);
          ctx.lineTo(300 + Math.cos(a) * 430, 250 + Math.sin(a) * 430);
          ctx.stroke();
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(214,178,110,0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(28, 28, 544, 784);

        label(ctx, 'GILDED', 300, 82, 13, '#d6b26e', 8, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 300, 128, 32, SERIF, '#f4ead6', 470);
        divider(ctx, 300, 154, 160, 'rgba(214,178,110,0.6)');

        [[60, 186], [326, 186]].forEach(([x]) => {
          ctx.save();
          ctx.strokeStyle = gold(ctx, x, 186, 214, 310, true);
          ctx.lineWidth = 1.8;
          arch(ctx, x, 186, 214, 310, 107);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(214,178,110,0.45)';
          ctx.lineWidth = 0.9;
          arch(ctx, x - 8, 178, 230, 318, 115);
          ctx.stroke();
          ctx.restore();
        });
        photo(ctx, d, 'A', 0, { x: 66, y: 192, w: 202, h: 298, shape: 'arch', mat: 0, shadow: false });
        photo(ctx, d, 'B', 0, { x: 332, y: 192, w: 202, h: 298, shape: 'arch', mat: 0, shadow: false });

        label(ctx, nm(d, 'A'), 167, 536, 9.5, '#e6d7b9', 3, 400);
        label(ctx, nm(d, 'B'), 433, 536, 9.5, '#e6d7b9', 3, 400);
        star(ctx, 300, 532, 7, '#d6b26e', 5, 0.85);

        if (captionOf(d)) fitText(ctx, captionOf(d), 300, 596, 22, SCRIPT, '#ecd9b3', 450);
        label(ctx, d.dateText, 300, 634, 8.5, '#c2a26a', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 300, 660, 7.5, '#b3945f', 1.8, 400);

        ctx.strokeStyle = 'rgba(214,178,110,0.5)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(220, 760);
        ctx.lineTo(380, 760);
        ctx.stroke();
        label(ctx, 'K · BOOTH  /  GILDED', 300, 790, 7, '#b3945f', 2.8, 400);
      },
    },
    {
      id: 'midnight-velvet',
      name: 'Midnight Velvet',
      category: 'Luxe',
      desc: 'Velvet navy, a gold constellation and a quiet crescent moon.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 620, 860);
        bg.addColorStop(0, '#111a30');
        bg.addColorStop(0.55, '#1d2a45');
        bg.addColorStop(1, '#0e1525');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 860);

        const rand = seeded(23);
        const nodes = [];
        for (let i = 0; i < 26; i += 1) nodes.push([40 + rand() * 540, 44 + rand() * 150]);
        ctx.save();
        ctx.strokeStyle = 'rgba(214,192,146,0.28)';
        ctx.lineWidth = 0.7;
        ctx.fillStyle = 'rgba(238,222,186,0.75)';
        nodes.forEach(([x, y], i) => {
          const next = nodes[(i + 3) % nodes.length];
          if (i % 2 === 0) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(next[0], next[1]);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(x, y, 0.8 + rand() * 1.1, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();

        ctx.save();
        ctx.fillStyle = 'rgba(244,232,204,0.9)';
        ctx.beginPath();
        ctx.arc(512, 116, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#16203a';
        ctx.beginPath();
        ctx.arc(526, 104, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = 'rgba(214,192,146,0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(28, 28, 564, 804);

        label(ctx, 'MIDNIGHT VELVET', 310, 92, 9, '#cdb887', 5.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 140, 34, SERIF, '#f2e7d2', 470);
        divider(ctx, 310, 168, 170, 'rgba(214,192,146,0.55)');

        photo(ctx, d, 'A', 0, { x: 62, y: 204, w: 228, h: 300, mat: 7, matColor: '#101827', radius: 2, border: 'rgba(214,192,146,0.75)' });
        photo(ctx, d, 'B', 0, { x: 330, y: 204, w: 228, h: 300, mat: 7, matColor: '#101827', radius: 2, border: 'rgba(214,192,146,0.75)' });

        label(ctx, nm(d, 'A'), 169, 556, 10, '#e8dcc4', 3, 400);
        label(ctx, nm(d, 'B'), 451, 556, 10, '#e8dcc4', 3, 400);
        sparkle(ctx, 310, 552, 7, '#d6c092', 0.9);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 610, 21, SCRIPT, '#e8dcc4', 470);
        label(ctx, d.dateText, 310, 646, 8.5, '#c2b18f', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 672, 7.5, '#b0a184', 1.8, 400);
        label(ctx, 'K · BOOTH  /  MIDNIGHT', 310, 804, 7, '#b0a184', 2.8, 400);
      },
    },
    {
      id: 'silk-ribbon',
      name: 'Silk Ribbon',
      category: 'Luxe',
      desc: 'Blush satin, a wide ribbon bow and two tilted prints.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 620, 860);
        bg.addColorStop(0, '#fbece7');
        bg.addColorStop(0.5, '#f6dcd7');
        bg.addColorStop(1, '#efd0cd');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 860);

        ctx.save();
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, 200);
        ctx.lineTo(620, 60);
        ctx.lineTo(620, 190);
        ctx.lineTo(0, 360);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.18;
        ctx.beginPath();
        ctx.moveTo(0, 560);
        ctx.lineTo(620, 400);
        ctx.lineTo(620, 470);
        ctx.lineTo(0, 650);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = 'rgba(160,110,110,0.28)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(28, 28, 564, 804);

        ribbonBow(ctx, 310, 104, 54, '#d8a2a4');
        ribbonBow(ctx, 310, 100, 38, '#e8b9b8');
        heart(ctx, 310, 100, 10, 'rgba(255,248,244,0.9)');

        label(ctx, 'SILK & PROMISES', 310, 196, 9, '#9c6b6b', 5.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 240, 33, SERIF, '#4d3234', 470);

        photo(ctx, d, 'A', 0, { x: 62, y: 286, w: 236, h: 300, mat: 9, matColor: '#fffdfb', radius: 1, border: 'rgba(160,110,110,0.3)', rotate: -2.2 });
        photo(ctx, d, 'B', 0, { x: 322, y: 298, w: 236, h: 300, mat: 9, matColor: '#fffdfb', radius: 1, border: 'rgba(160,110,110,0.3)', rotate: 2.2 });

        label(ctx, nm(d, 'A'), 180, 640, 10, '#5c3c3e', 3, 400);
        label(ctx, nm(d, 'B'), 440, 652, 10, '#5c3c3e', 3, 400);
        heart(ctx, 310, 644, 9, '#c58f90', 0.85);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 700, 21, SCRIPT, '#5c3c3e', 470);
        label(ctx, d.dateText, 310, 738, 8.5, '#a37778', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 764, 7.5, '#b18a8b', 1.8, 400);
        label(ctx, 'K · BOOTH  /  SILK', 310, 812, 7, '#a37778', 2.8, 400);
      },
    },
    {
      id: 'atelier-no9',
      name: 'Atelier N° 9',
      category: 'Luxe',
      desc: 'A fashion studio card: big numeral, hairline grid, small caps.',
      designW: 600,
      designH: 820,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#f5f2ea';
        ctx.fillRect(0, 0, 600, 820);

        ctx.save();
        ctx.fillStyle = '#23201b';
        ctx.font = `86px ${SERIF}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('N° 9', 48, 138);
        ctx.restore();
        label(ctx, 'ATELIER', 554, 82, 8, '#6f695e', 4, 500);
        label(ctx, 'TWO PORTRAITS · ONE FRAME', 554, 106, 7, '#8b8578', 2.6, 400);
        label(ctx, 'EST. 2026', 554, 130, 7, '#8b8578', 2.6, 400);

        ctx.strokeStyle = 'rgba(50,46,40,0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(48, 172);
        ctx.lineTo(552, 172);
        ctx.stroke();

        photo(ctx, d, 'A', 0, { x: 48, y: 206, w: 236, h: 330, mat: 0, shadow: false });
        photo(ctx, d, 'B', 0, { x: 316, y: 206, w: 236, h: 330, mat: 0, shadow: false });
        ctx.strokeStyle = 'rgba(50,46,40,0.18)';
        ctx.lineWidth = 0.7;
        ctx.strokeRect(48, 206, 236, 330);
        ctx.strokeRect(316, 206, 236, 330);

        label(ctx, nm(d, 'A'), 166, 566, 8.5, '#3f3a33', 2.8, 500);
        label(ctx, nm(d, 'B'), 434, 566, 8.5, '#3f3a33', 2.8, 500);

        if (captionOf(d)) fitText(ctx, captionOf(d), 300, 626, 23, SCRIPT, '#38332c', 460);
        label(ctx, d.dateText, 300, 662, 8.5, '#7d7669', 3);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 300, 686, 7.5, '#8b8578', 1.8, 400);

        ctx.strokeStyle = 'rgba(50,46,40,0.3)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(48, 742);
        ctx.lineTo(552, 742);
        ctx.stroke();
        label(ctx, 'K · BOOTH  /  ATELIER N° 9', 300, 778, 7, '#8b8578', 2.6, 400);
      },
    },
    {
      id: 'heirloom-locket',
      name: 'Heirloom Locket',
      category: 'Vintage',
      desc: 'Two gold lockets on a chain, kept like a family treasure.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#efe6d6';
        ctx.fillRect(0, 0, 620, 860);
        grain(ctx, 620, 860, 0.06);
        const vig = ctx.createRadialGradient(310, 400, 120, 310, 430, 520);
        vig.addColorStop(0, 'rgba(120,96,64,0)');
        vig.addColorStop(1, 'rgba(120,96,64,0.24)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, 620, 860);

        ctx.strokeStyle = 'rgba(150,120,74,0.45)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(30, 30, 560, 800);

        // chain
        ctx.save();
        ctx.strokeStyle = 'rgba(160,128,74,0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(60, 150);
        ctx.quadraticCurveTo(176, 196, 176, 236);
        ctx.moveTo(560, 150);
        ctx.quadraticCurveTo(444, 196, 444, 236);
        ctx.stroke();
        ctx.restore();

        label(ctx, 'HEIRLOOM', 310, 90, 10, '#8d7042', 6.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 138, 32, SERIF, '#4b3a26', 470);
        divider(ctx, 310, 166, 180, 'rgba(150,120,74,0.6)');

        const locket = (cx, who) => {
          ctx.save();
          ctx.strokeStyle = 'rgba(150,120,74,0.8)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx, 236, 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = gold(ctx, cx - 120, 240, 240, 300, true);
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.ellipse(cx, 410, 122, 152, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(120,92,48,0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, 410, 112, 142, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          photo(ctx, d, who, 0, { x: cx - 102, y: 300, w: 204, h: 220, shape: 'oval', mat: 0, shadow: false, filter: 'sepia(0.18) contrast(1.02)' });
        };
        locket(176, 'A');
        locket(444, 'B');

        label(ctx, nm(d, 'A'), 176, 588, 9, '#5c4730', 2.8, 400);
        label(ctx, nm(d, 'B'), 444, 588, 9, '#5c4730', 2.8, 400);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 644, 21, SCRIPT, '#54402a', 460);
        label(ctx, d.dateText, 310, 682, 8.5, '#8d7042', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 708, 7.5, '#a1865d', 1.8, 400);
        label(ctx, 'K · BOOTH  /  HEIRLOOM', 310, 798, 7, '#8d7042', 2.6, 400);
      },
    },
    {
      id: 'polaroid-luxe',
      name: 'Polaroid Luxe',
      category: 'Vintage',
      desc: 'Two instant prints with gold clips on a linen board.',
      designW: 620,
      designH: 880,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#e7ddcd';
        ctx.fillRect(0, 0, 620, 880);
        ctx.save();
        ctx.strokeStyle = 'rgba(150,128,98,0.16)';
        ctx.lineWidth = 0.8;
        for (let x = 0; x < 620; x += 7) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 880);
          ctx.stroke();
        }
        for (let y = 0; y < 880; y += 7) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(620, y);
          ctx.stroke();
        }
        ctx.restore();

        label(ctx, 'INSTANT MEMORIES', 310, 70, 9, '#8a7458', 5.4, 500);

        const card = (cx, cy, angle, who, top) => {
          const w = 252;
          const h = 320;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((angle * Math.PI) / 180);
          ctx.shadowColor = 'rgba(60,44,30,0.3)';
          ctx.shadowBlur = 22;
          ctx.shadowOffsetY = 12;
          fillRR(ctx, -w / 2, -h / 2, w, h, 3, '#fffdf8');
          ctx.restore();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((angle * Math.PI) / 180);
          photo(ctx, d, who, 0, { x: -w / 2 + 16, y: -h / 2 + 16, w: w - 32, h: 232, mat: 0, shadow: false });
          label(ctx, nm(d, who), 0, h / 2 - 52, 7.5, '#7b6851', 2.2, 400);
          label(ctx, d.dateText, 0, h / 2 - 32, 6.5, '#a3907a', 2, 400);
          ctx.restore();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((angle * Math.PI) / 180);
          fillRR(ctx, -19, -h / 2 - 9, 38, 16, 4, gold(ctx, -19, -h / 2 - 9, 38, 16));
          ctx.strokeStyle = 'rgba(110,84,44,0.5)';
          ctx.lineWidth = 0.7;
          rr(ctx, -19, -h / 2 - 9, 38, 16, 4);
          ctx.stroke();
          ctx.restore();
          if (top) heart(ctx, cx, cy - h / 2 + 8, 8, 'rgba(160,120,70,0.4)', 0, 0);
        };
        card(188, 314, -4, 'A', true);
        card(434, 348, 3.6, 'B', false);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 596, 24, SCRIPT, '#5c4a35', 500);
        label(ctx, d.dateText, 310, 636, 8.5, '#8a7458', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 662, 7.5, '#9c8668', 1.8, 400);

        ctx.save();
        ctx.strokeStyle = 'rgba(140,118,86,0.6)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(310, 736, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(310, 736, 27, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        label(ctx, 'K · BOOTH', 310, 740, 7, '#8a7458', 2.2, 500);
        label(ctx, 'INSTANT · LUXE', 310, 816, 7, '#9c8668', 2.8, 400);
      },
    },
    {
      id: 'cote-dazur',
      name: "Côte d'Azur",
      category: 'Travel',
      desc: 'Riviera blue, a cabana stripe and late summer light.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#fbf7ee';
        ctx.fillRect(0, 0, 620, 860);

        ctx.save();
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = '#2f5f8f';
        for (let x = -40; x < 660; x += 46) ctx.fillRect(x, 0, 23, 128);
        ctx.restore();
        ctx.fillStyle = 'rgba(240,201,135,0.85)';
        ctx.beginPath();
        ctx.arc(520, 104, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(240,201,135,0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(520, 104, 52, 0, Math.PI * 2);
        ctx.stroke();

        label(ctx, "CÔTE D'AZUR", 310, 180, 13, '#2f5f8f', 7, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 224, 32, SERIF, '#25445f', 470);

        photo(ctx, d, 'A', 0, { x: 58, y: 266, w: 232, h: 300, mat: 8, matColor: '#ffffff', radius: 2, border: 'rgba(47,95,143,0.4)' });
        photo(ctx, d, 'B', 0, { x: 330, y: 266, w: 232, h: 300, mat: 8, matColor: '#ffffff', radius: 2, border: 'rgba(47,95,143,0.4)' });

        label(ctx, nm(d, 'A'), 174, 600, 9.5, '#2b4d6b', 3, 400);
        label(ctx, nm(d, 'B'), 446, 600, 9.5, '#2b4d6b', 3, 400);
        diamond(ctx, 310, 596, 3.5, 'rgba(47,95,143,0.7)');

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 650, 21, SCRIPT, '#2b4c68', 460);
        label(ctx, d.dateText, 310, 688, 8.5, '#5d7f9c', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 714, 7.5, '#7290a8', 1.8, 400);

        ctx.save();
        ctx.strokeStyle = 'rgba(47,95,143,0.45)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 3; i += 1) {
          ctx.beginPath();
          for (let x = 48; x <= 572; x += 4) {
            const y = 772 + i * 12 + Math.sin((x + i * 20) / 34) * 3;
            if (x === 48) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
        label(ctx, 'K · BOOTH  /  RIVIERA', 310, 820, 7, '#7290a8', 2.8, 400);
      },
    },
    {
      id: 'kyoto-silk',
      name: 'Kyoto Silk',
      category: 'Travel',
      desc: 'Washi paper, indigo ink and a gold repair line.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#f4efe3';
        ctx.fillRect(0, 0, 620, 860);
        grain(ctx, 620, 860, 0.05);

        ctx.strokeStyle = 'rgba(36,58,82,0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(30, 30, 560, 800);

        // gold kintsugi line
        ctx.save();
        ctx.strokeStyle = gold(ctx, 0, 300, 620, 260);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(28, 300);
        ctx.lineTo(120, 348);
        ctx.lineTo(168, 330);
        ctx.lineTo(250, 402);
        ctx.lineTo(330, 372);
        ctx.lineTo(404, 456);
        ctx.lineTo(520, 430);
        ctx.lineTo(592, 500);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(250, 402);
        ctx.lineTo(238, 470);
        ctx.moveTo(404, 456);
        ctx.lineTo(430, 516);
        ctx.stroke();
        ctx.restore();

        label(ctx, 'KYOTO · SILK', 310, 86, 10, '#243a52', 6, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 134, 32, SERIF, '#22364b', 470);
        label(ctx, '静  ·  TWO HEARTS', 310, 162, 8, '#6b7d8d', 3, 400);

        photo(ctx, d, 'A', 0, { x: 66, y: 198, w: 220, h: 292, mat: 6, matColor: '#fbf8f0', radius: 1, border: 'rgba(36,58,82,0.5)' });
        photo(ctx, d, 'B', 0, { x: 334, y: 198, w: 220, h: 292, mat: 6, matColor: '#fbf8f0', radius: 1, border: 'rgba(36,58,82,0.5)' });

        label(ctx, nm(d, 'A'), 176, 526, 9.5, '#2c3f53', 3, 400);
        label(ctx, nm(d, 'B'), 444, 526, 9.5, '#2c3f53', 3, 400);
        heart(ctx, 310, 522, 9, '#a8885a', 0.75);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 582, 21, SCRIPT, '#2f4256', 460);
        label(ctx, d.dateText, 310, 620, 8.5, '#7c8794', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 646, 7.5, '#85929e', 1.8, 400);

        // petals
        ctx.save();
        ctx.fillStyle = 'rgba(214,160,160,0.55)';
        [[56, 560, 0.4], [86, 610, -0.6], [560, 560, 0.8], [536, 636, 0.3], [588, 700, -0.4]].forEach(([x, y, a]) => {
          ctx.beginPath();
          ctx.ellipse(x, y, 7, 4, a, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
        label(ctx, 'K · BOOTH  /  KYOTO', 310, 790, 7, '#7c8794', 2.8, 400);
      },
    },
    {
      id: 'tuscan-villa',
      name: 'Tuscan Villa',
      category: 'Travel',
      desc: 'Warm stone, cypress trees and one long golden evening.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const sky = ctx.createLinearGradient(0, 0, 0, 860);
        sky.addColorStop(0, '#f9e7c8');
        sky.addColorStop(0.45, '#f2cda4');
        sky.addColorStop(0.78, '#e3aa7e');
        sky.addColorStop(1, '#cf8f66');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 620, 860);

        ctx.save();
        ctx.fillStyle = 'rgba(255,240,206,0.8)';
        ctx.beginPath();
        ctx.arc(310, 132, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // cypress
        const cypress = (x, h) => {
          ctx.save();
          ctx.fillStyle = 'rgba(78,86,60,0.75)';
          ctx.beginPath();
          ctx.moveTo(x, 860 - h);
          ctx.quadraticCurveTo(x + 22, 860 - h * 0.45, x + 14, 860);
          ctx.lineTo(x - 14, 860);
          ctx.quadraticCurveTo(x - 22, 860 - h * 0.45, x, 860 - h);
          ctx.fill();
          ctx.restore();
        };
        cypress(44, 250);
        cypress(96, 190);
        cypress(560, 270);
        cypress(590, 200);

        label(ctx, 'TUSCANY, TWO', 310, 92, 10, '#7a4a33', 5.6, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 140, 33, SERIF, '#4a2f22', 470);
        divider(ctx, 310, 168, 180, 'rgba(122,74,51,0.55)');

        photo(ctx, d, 'A', 0, { x: 66, y: 204, w: 220, h: 300, shape: 'arch', mat: 0, shadow: false, border: 'rgba(255,248,236,0.95)', borderWidth: 3, overlay: 'rgba(200,120,70,0.08)' });
        photo(ctx, d, 'B', 0, { x: 334, y: 204, w: 220, h: 300, shape: 'arch', mat: 0, shadow: false, border: 'rgba(255,248,236,0.95)', borderWidth: 3, overlay: 'rgba(200,120,70,0.08)' });

        label(ctx, nm(d, 'A'), 176, 546, 10, '#4f3223', 3, 400);
        label(ctx, nm(d, 'B'), 444, 546, 10, '#4f3223', 3, 400);
        heart(ctx, 310, 542, 9, '#8d5335', 0.8);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 598, 21, SCRIPT, '#4a3022', 460);
        label(ctx, d.dateText, 310, 636, 8.5, '#7d4e34', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 662, 7.5, '#8d6046', 1.8, 400);

        sprig(ctx, 70, 760, 70, -0.25, 'rgba(96,104,70,0.7)');
        sprig(ctx, 550, 760, 70, 0.25, 'rgba(96,104,70,0.7)');
        label(ctx, 'K · BOOTH  /  TUSCANY', 310, 806, 7, '#7d4e34', 2.8, 400);
      },
    },
    {
      id: 'first-class',
      name: 'First Class',
      category: 'Travel',
      desc: 'A gold boarding card for two, with a barcode and a window seat.',
      designW: 880,
      designH: 640,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#f6f1e4';
        ctx.fillRect(0, 0, 880, 640);

        ctx.strokeStyle = gold(ctx, 20, 20, 840, 600);
        ctx.lineWidth = 1.6;
        ctx.strokeRect(20, 20, 840, 600);
        ctx.strokeStyle = 'rgba(160,130,76,0.4)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(28, 28, 824, 584);

        label(ctx, 'FIRST CLASS', 440, 62, 11, '#8d6f3c', 7, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 440, 106, 34, SERIF, '#3b3325', 640);

        photo(ctx, d, 'A', 0, { x: 62, y: 146, w: 244, h: 324, mat: 7, matColor: '#fffdf6', radius: 1, border: 'rgba(160,130,76,0.5)' });
        photo(ctx, d, 'B', 0, { x: 574, y: 146, w: 244, h: 324, mat: 7, matColor: '#fffdf6', radius: 1, border: 'rgba(160,130,76,0.5)' });

        ctx.save();
        ctx.strokeStyle = 'rgba(160,130,76,0.5)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(440, 146);
        ctx.lineTo(440, 540);
        ctx.stroke();
        ctx.restore();

        label(ctx, 'BOARDING', 440, 190, 7, '#9a835c', 4, 500);
        fitText(ctx, 'TWO  →  ONE', 440, 232, 24, SERIF, '#4a4030', 220);
        plane(ctx, 440, 272, 13, '#a8874f', -Math.PI / 2);
        routeLine(ctx, 440, 300, 440, 372, 'rgba(168,135,79,0.6)', { dash: [4, 6], bow: 0 });
        label(ctx, 'SEAT 1A', 440, 404, 7, '#8d7448', 3, 500);
        label(ctx, 'SEAT 1B', 440, 426, 7, '#8d7448', 3, 500);
        heart(ctx, 440, 464, 14, '#b08f56', 0.85);

        label(ctx, nm(d, 'A'), 184, 508, 9.5, '#4a4030', 2.8, 400);
        label(ctx, nm(d, 'B'), 696, 508, 9.5, '#4a4030', 2.8, 400);

        if (captionOf(d)) fitText(ctx, captionOf(d), 440, 556, 19, SCRIPT, '#4a4030', 380);

        barcode(ctx, 62, 560, 190, 24, 'rgba(60,54,42,0.6)');
        label(ctx, d.dateText, 818, 566, 8, '#8d7448', 2.6);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 818, 588, 7, '#9c8762', 1.6, 400);
        label(ctx, 'K · BOOTH  /  FIRST CLASS', 440, 600, 6.5, '#9c8762', 2.6, 400);
      },
    },
    {
      id: 'alpine-chalet',
      name: 'Alpine Chalet',
      category: 'Seasonal',
      desc: 'Cream knit, pine branches and a wood frame in the snow.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#f6f1e7';
        ctx.fillRect(0, 0, 620, 860);

        // knit stitch texture
        ctx.save();
        ctx.strokeStyle = 'rgba(150,132,108,0.16)';
        ctx.lineWidth = 1;
        for (let y = 18; y < 860; y += 16) {
          for (let x = 12; x < 620; x += 18) {
            ctx.beginPath();
            ctx.moveTo(x - 5, y + 5);
            ctx.lineTo(x, y - 3);
            ctx.lineTo(x + 5, y + 5);
            ctx.stroke();
          }
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(120,104,82,0.35)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(30, 30, 560, 800);

        pine(ctx, 62, 128, 130, 0.5, 'rgba(70,94,78,0.75)');
        pine(ctx, 556, 128, 130, -0.5, 'rgba(70,94,78,0.75)');
        pine(ctx, 62, 760, 110, -0.4, 'rgba(70,94,78,0.6)');
        pine(ctx, 556, 760, 110, 0.4, 'rgba(70,94,78,0.6)');

        const rand = seeded(41);
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (let i = 0; i < 40; i += 1) {
          ctx.beginPath();
          ctx.arc(40 + rand() * 540, 40 + rand() * 780, 1 + rand() * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        label(ctx, 'WINTER, WITH YOU', 310, 96, 9, '#5c6b60', 5, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 142, 32, SERIF, '#33413a', 470);

        photo(ctx, d, 'A', 0, { x: 64, y: 216, w: 228, h: 300, mat: 9, matColor: '#b08a63', radius: 2, border: 'rgba(88,62,42,0.55)' });
        photo(ctx, d, 'B', 0, { x: 328, y: 216, w: 228, h: 300, mat: 9, matColor: '#b08a63', radius: 2, border: 'rgba(88,62,42,0.55)' });

        label(ctx, nm(d, 'A'), 178, 566, 10, '#41514a', 3, 400);
        label(ctx, nm(d, 'B'), 442, 566, 10, '#41514a', 3, 400);
        snowflake(ctx, 310, 562, 8, '#8ba3a0', 0.8);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 622, 21, SCRIPT, '#3c4b43', 460);
        label(ctx, d.dateText, 310, 660, 8.5, '#73837a', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 686, 7.5, '#84938a', 1.8, 400);
        label(ctx, 'K · BOOTH  /  CHALET', 310, 802, 7, '#73837a', 2.8, 400);
      },
    },
    {
      id: 'botanical-atelier',
      name: 'Botanical Atelier',
      category: 'Seasonal',
      desc: 'Pressed leaves, cream paper and a slow garden mood.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#f8f4ea';
        ctx.fillRect(0, 0, 620, 860);
        grain(ctx, 620, 860, 0.04);

        ctx.strokeStyle = 'rgba(150,140,104,0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(30, 30, 560, 800);

        label(ctx, 'BOTANICAL ATELIER', 310, 88, 9, '#6d7a63', 5.2, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 136, 33, SERIF, '#3f4a3a', 470);
        divider(ctx, 310, 164, 170, 'rgba(109,122,99,0.6)');

        photo(ctx, d, 'A', 0, { x: 66, y: 200, w: 224, h: 300, shape: 'arch', mat: 0, shadow: false, border: 'rgba(109,122,99,0.7)', borderWidth: 1.5 });
        photo(ctx, d, 'B', 0, { x: 330, y: 200, w: 224, h: 300, shape: 'arch', mat: 0, shadow: false, border: 'rgba(109,122,99,0.7)', borderWidth: 1.5 });

        flower(ctx, 176, 552, 11, 'rgba(180,164,120,0.55)', 'rgba(150,130,86,0.7)');
        flower(ctx, 444, 552, 11, 'rgba(180,164,120,0.55)', 'rgba(150,130,86,0.7)');
        label(ctx, nm(d, 'A'), 176, 582, 9, '#4d5a45', 2.8, 400);
        label(ctx, nm(d, 'B'), 444, 582, 9, '#4d5a45', 2.8, 400);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 636, 21, SCRIPT, '#43503c', 460);
        label(ctx, d.dateText, 310, 674, 8.5, '#7d8a72', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 700, 7.5, '#8d9a82', 1.8, 400);

        sprig(ctx, 62, 786, 78, -0.12, 'rgba(120,134,108,0.65)');
        sprig(ctx, 556, 786, 78, 0.12, 'rgba(120,134,108,0.65)');
        leaf(ctx, 106, 732, 26, -0.9, 'rgba(150,158,120,0.55)');
        leaf(ctx, 516, 736, 26, 0.9, 'rgba(150,158,120,0.55)');
        label(ctx, 'K · BOOTH  /  BOTANICAL', 310, 802, 7, '#7d8a72', 2.6, 400);
      },
    },
    {
      id: 'moonlit-terrace',
      name: 'Moonlit Terrace',
      category: 'Romantic',
      desc: 'A warm room, string lights and the same moon for both of you.',
      designW: 620,
      designH: 880,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 0, 880);
        bg.addColorStop(0, '#1b2543');
        bg.addColorStop(0.6, '#141c33');
        bg.addColorStop(1, '#0d1324');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 880);

        const rand = seeded(67);
        ctx.save();
        ctx.fillStyle = 'rgba(238,228,206,0.65)';
        for (let i = 0; i < 70; i += 1) {
          ctx.beginPath();
          ctx.arc(20 + rand() * 580, 20 + rand() * 300, 0.6 + rand() * 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(214,192,146,0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(24, 24, 572, 832);

        // string lights
        ctx.save();
        ctx.strokeStyle = 'rgba(80,72,60,0.9)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(24, 62);
        ctx.quadraticCurveTo(310, 108, 596, 62);
        ctx.stroke();
        for (let i = 0; i <= 12; i += 1) {
          const t = i / 12;
          const x = 24 + t * 572;
          const y = 62 + Math.sin(Math.PI * t) * 44;
          const glow = ctx.createRadialGradient(x, y + 8, 1, x, y + 8, 14);
          glow.addColorStop(0, 'rgba(255,226,160,0.85)');
          glow.addColorStop(1, 'rgba(255,226,160,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(x, y + 8, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f6dfa8';
          ctx.beginPath();
          ctx.arc(x, y + 8, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        label(ctx, 'UNDER THE SAME MOON', 310, 154, 8.5, '#cdb887', 4.6, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 200, 32, SERIF, '#f2e7d2', 470);

        photo(ctx, d, 'A', 0, { x: 60, y: 240, w: 230, h: 296, mat: 7, matColor: '#f3e7cd', radius: 2, border: 'rgba(214,192,146,0.6)' });
        photo(ctx, d, 'B', 0, { x: 330, y: 240, w: 230, h: 296, mat: 7, matColor: '#f3e7cd', radius: 2, border: 'rgba(214,192,146,0.6)' });

        label(ctx, nm(d, 'A'), 171, 580, 10, '#e8dcc4', 3, 400);
        label(ctx, nm(d, 'B'), 449, 580, 10, '#e8dcc4', 3, 400);
        heart(ctx, 310, 576, 9, '#d6c092', 0.85);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 630, 21, SCRIPT, '#e8dcc4', 460);
        label(ctx, d.dateText, 310, 666, 8.5, '#c2b18f', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 692, 7.5, '#b0a184', 1.8, 400);

        // railing and moon
        ctx.save();
        ctx.strokeStyle = 'rgba(22,28,44,0.95)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(24, 770);
        ctx.lineTo(596, 770);
        ctx.moveTo(24, 812);
        ctx.lineTo(596, 812);
        ctx.stroke();
        ctx.lineWidth = 2.4;
        for (let x = 48; x < 596; x += 46) {
          ctx.beginPath();
          ctx.moveTo(x, 770);
          ctx.lineTo(x, 812);
          ctx.stroke();
        }
        ctx.restore();
        ctx.save();
        ctx.fillStyle = 'rgba(244,232,204,0.92)';
        ctx.beginPath();
        ctx.arc(310, 722, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#151d33';
        ctx.beginPath();
        ctx.arc(322, 712, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        label(ctx, 'K · BOOTH  /  MOONLIT', 310, 840, 6.5, '#8e867a', 2.6, 400);
      },
    },
    {
      id: 'lavender-linen',
      name: 'Lavender Linen',
      category: 'Romantic',
      desc: 'French linen stripes and a handful of fresh lavender.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#f3eee5';
        ctx.fillRect(0, 0, 620, 860);
        ctx.save();
        ctx.strokeStyle = 'rgba(140,126,110,0.13)';
        ctx.lineWidth = 1;
        for (let x = 0; x < 620; x += 9) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 860);
          ctx.stroke();
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(150,132,112,0.35)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(30, 30, 560, 800);

        const lavender = (x, y, size, angle) => {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(angle);
          ctx.strokeStyle = 'rgba(120,108,132,0.8)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(size * 0.2, -size * 0.6, 0, -size);
          ctx.stroke();
          ctx.fillStyle = 'rgba(150,132,176,0.8)';
          for (let i = 0; i < 7; i += 1) {
            const t = i / 7;
            const yy = -size * (0.35 + t * 0.62);
            const w = size * 0.055 * (1 - t * 0.4);
            ctx.beginPath();
            ctx.ellipse(-w * 1.6, yy, w, w * 1.7, -0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(w * 1.6, yy, w, w * 1.7, 0.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        };
        lavender(66, 700, 150, -0.12);
        lavender(96, 736, 110, 0.1);
        lavender(556, 700, 150, 0.12);
        lavender(526, 740, 110, -0.1);

        label(ctx, 'LAVENDER & LINEN', 310, 92, 9, '#6b5f72', 5.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 140, 32, SERIF, '#4a4253', 470);

        photo(ctx, d, 'A', 0, { x: 62, y: 190, w: 232, h: 300, mat: 9, matColor: '#fffdf8', radius: 2, border: 'rgba(130,116,150,0.35)' });
        photo(ctx, d, 'B', 0, { x: 326, y: 190, w: 232, h: 300, mat: 9, matColor: '#fffdf8', radius: 2, border: 'rgba(130,116,150,0.35)' });

        label(ctx, nm(d, 'A'), 178, 546, 10, '#544c60', 3, 400);
        label(ctx, nm(d, 'B'), 442, 546, 10, '#544c60', 3, 400);
        flower(ctx, 310, 542, 9, 'rgba(160,142,184,0.65)', 'rgba(130,112,152,0.8)');

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 598, 21, SCRIPT, '#514859', 460);
        label(ctx, d.dateText, 310, 636, 8.5, '#7f7389', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 662, 7.5, '#8d8197', 1.8, 400);
        label(ctx, 'K · BOOTH  /  LAVENDER', 310, 802, 7, '#8d8197', 2.8, 400);
      },
    },
    {
      id: 'champagne-toast',
      name: 'Champagne Toast',
      category: 'Special',
      desc: 'Two glasses, a crowd of gold bubbles and one good reason.',
      designW: 620,
      designH: 880,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 0, 880);
        bg.addColorStop(0, '#fdf7ea');
        bg.addColorStop(0.55, '#f9ecd4');
        bg.addColorStop(1, '#f2ddba');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 880);

        ctx.strokeStyle = gold(ctx, 24, 24, 572, 832, true);
        ctx.lineWidth = 1.4;
        ctx.strokeRect(24, 24, 572, 832);

        const flute = (x, y, angle) => {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(angle);
          ctx.strokeStyle = 'rgba(190,160,104,0.8)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-16, 26, -12, 46);
          ctx.lineTo(-3, 62);
          ctx.lineTo(-3, 96);
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(16, 26, 12, 46);
          ctx.lineTo(3, 62);
          ctx.lineTo(3, 96);
          ctx.moveTo(-14, 98);
          ctx.lineTo(14, 98);
          ctx.stroke();
          ctx.fillStyle = 'rgba(245,226,178,0.55)';
          ctx.beginPath();
          ctx.moveTo(-11, 44);
          ctx.lineTo(11, 44);
          ctx.lineTo(4, 60);
          ctx.lineTo(-4, 60);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };
        flute(268, 76, -0.24);
        flute(352, 76, 0.24);
        sparkle(ctx, 310, 58, 7, 'rgba(200,165,94,0.9)');

        bubbles(ctx, [[238, 240, 4, 0.5], [390, 220, 3, 0.45], [204, 330, 5, 0.4], [420, 320, 4, 0.45], [310, 196, 3, 0.4], [452, 410, 3, 0.35], [172, 430, 2.5, 0.3]], '#c8a55e');

        label(ctx, 'A TOAST TO US', 310, 218, 9, '#a5854d', 5.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 264, 33, SERIF, '#4a3927', 470);

        photo(ctx, d, 'A', 0, { x: 58, y: 296, w: 236, h: 288, mat: 8, matColor: '#fffdf7', radius: 2, border: 'rgba(176,140,74,0.5)' });
        photo(ctx, d, 'B', 0, { x: 326, y: 296, w: 236, h: 288, mat: 8, matColor: '#fffdf7', radius: 2, border: 'rgba(176,140,74,0.5)' });

        label(ctx, nm(d, 'A'), 176, 632, 10, '#55422c', 3, 400);
        label(ctx, nm(d, 'B'), 444, 632, 10, '#55422c', 3, 400);
        heart(ctx, 310, 628, 9, '#c8a55e', 0.85);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 684, 21, SCRIPT, '#5b4730', 460);
        label(ctx, d.dateText, 310, 722, 8.5, '#a5854d', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 748, 7.5, '#b0925f', 1.8, 400);
        label(ctx, 'K · BOOTH  /  TOAST', 310, 830, 7, '#a5854d', 2.8, 400);
      },
    },
    {
      id: 'deco-theatre',
      name: 'Deco Theatre',
      category: 'Retro',
      desc: 'A gold fan, a dark stage and one marquee night.',
      designW: 620,
      designH: 880,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        ctx.fillStyle = '#10171a';
        ctx.fillRect(0, 0, 620, 880);

        // art deco fan
        ctx.save();
        for (let i = 0; i < 15; i += 1) {
          const a = Math.PI + (i * Math.PI) / 14;
          const spread = Math.PI / 30;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(202,168,104,0.2)' : 'rgba(202,168,104,0.1)';
          ctx.beginPath();
          ctx.moveTo(310, 300);
          ctx.lineTo(310 + Math.cos(a - spread) * 340, 300 + Math.sin(a - spread) * 340);
          ctx.lineTo(310 + Math.cos(a + spread) * 340, 300 + Math.sin(a + spread) * 340);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(202,168,104,0.55)';
        ctx.lineWidth = 1;
        [180, 260, 340].forEach((r) => {
          ctx.beginPath();
          ctx.arc(310, 300, r, Math.PI, Math.PI * 2);
          ctx.stroke();
        });
        ctx.restore();

        ctx.strokeStyle = 'rgba(202,168,104,0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(26, 26, 568, 828);
        decoCorner(ctx, 40, 40, 22, 'rgba(202,168,104,0.7)');
        decoCorner(ctx, 580, 40, 22, 'rgba(202,168,104,0.7)', -1, 1);

        label(ctx, 'TONIGHT', 310, 96, 16, '#d8b878', 9, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 142, 31, SERIF, '#f4e8cf', 470);
        divider(ctx, 310, 168, 150, 'rgba(202,168,104,0.6)');

        photo(ctx, d, 'A', 0, { x: 62, y: 196, w: 228, h: 300, mat: 0, border: 'rgba(202,168,104,0.75)', borderWidth: 1.4, shadow: false });
        photo(ctx, d, 'B', 0, { x: 330, y: 196, w: 228, h: 300, mat: 0, border: 'rgba(202,168,104,0.75)', borderWidth: 1.4, shadow: false });

        label(ctx, nm(d, 'A'), 176, 536, 10, '#e8d6b2', 3.2, 400);
        label(ctx, nm(d, 'B'), 444, 536, 10, '#e8d6b2', 3.2, 400);
        diamond(ctx, 310, 532, 4, 'rgba(202,168,104,0.9)');

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 592, 22, SCRIPT, '#ecd9b3', 460);
        label(ctx, d.dateText, 310, 630, 8.5, '#c2a26a', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 656, 7.5, '#b3945f', 1.8, 400);

        ctx.strokeStyle = 'rgba(202,168,104,0.45)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i += 1) {
          ctx.beginPath();
          ctx.moveTo(200 - i * 10, 742 + i * 10);
          ctx.lineTo(420 + i * 10, 742 + i * 10);
          ctx.stroke();
        }
        label(ctx, 'K · BOOTH  /  DECO', 310, 820, 7, '#b3945f', 2.8, 400);
      },
    },
    {
      id: 'vinyl-lounge',
      name: 'Vinyl Lounge',
      category: 'Retro',
      desc: 'Two album covers on a warm record shelf, side A and side B.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 620, 860);
        bg.addColorStop(0, '#2b1c15');
        bg.addColorStop(0.55, '#3c281d');
        bg.addColorStop(1, '#241811');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 860);

        // record
        ctx.save();
        ctx.fillStyle = '#100d0b';
        ctx.beginPath();
        ctx.arc(310, 470, 260, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(200,168,120,0.18)';
        ctx.lineWidth = 0.8;
        for (let r = 90; r < 258; r += 8) {
          ctx.beginPath();
          ctx.arc(310, 470, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(178,124,74,0.85)';
        ctx.beginPath();
        ctx.arc(310, 470, 54, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2b1c15';
        ctx.beginPath();
        ctx.arc(310, 470, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = 'rgba(210,178,128,0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(28, 28, 564, 804);

        label(ctx, 'SIDE A  ·  SIDE B', 310, 84, 9, '#d2b280', 5.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 130, 33, SERIF, '#f3e5cd', 470);

        photo(ctx, d, 'A', 0, { x: 58, y: 196, w: 232, h: 288, mat: 8, matColor: '#f4ead6', radius: 1, border: 'rgba(120,80,52,0.6)', rotate: -1.6 });
        photo(ctx, d, 'B', 0, { x: 330, y: 196, w: 232, h: 288, mat: 8, matColor: '#f4ead6', radius: 1, border: 'rgba(120,80,52,0.6)', rotate: 1.6 });

        label(ctx, nm(d, 'A'), 173, 532, 9.5, '#f0e2c9', 3, 400);
        label(ctx, nm(d, 'B'), 447, 532, 9.5, '#f0e2c9', 3, 400);
        label(ctx, 'A', 106, 570, 8, '#c8a878', 2, 500);
        label(ctx, 'B', 514, 570, 8, '#c8a878', 2, 500);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 626, 22, SCRIPT, '#f0e2c9', 470);
        label(ctx, d.dateText, 310, 664, 8.5, '#c8a878', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 690, 7.5, '#b89a72', 1.8, 400);
        label(ctx, 'K · BOOTH  /  VINYL', 310, 804, 7, '#b89a72', 2.8, 400);
      },
    },
    {
      id: 'noel-noir',
      name: 'Noel Noir',
      category: 'Seasonal',
      desc: 'Evergreen velvet, fine gold lines and a calm Christmas night.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 0, 860);
        bg.addColorStop(0, '#0c2e26');
        bg.addColorStop(0.55, '#16503f');
        bg.addColorStop(1, '#082019');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 860);

        const glow = ctx.createRadialGradient(310, 360, 60, 310, 380, 440);
        glow.addColorStop(0, 'rgba(214,178,110,0.16)');
        glow.addColorStop(1, 'rgba(214,178,110,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 620, 860);

        const rand = seeded(53);
        for (let i = 0; i < 26; i += 1) {
          ctx.fillStyle = `rgba(244,232,204,${0.18 + rand() * 0.3})`;
          ctx.beginPath();
          ctx.arc(40 + rand() * 540, 40 + rand() * 780, 0.8 + rand() * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.strokeStyle = 'rgba(208,176,118,0.75)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(26, 26, 568, 808);
        ctx.strokeStyle = 'rgba(208,176,118,0.3)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(35, 35, 550, 790);
        decoCorner(ctx, 46, 46, 28, 'rgba(208,176,118,0.75)');
        decoCorner(ctx, 574, 46, 28, 'rgba(208,176,118,0.75)', -1, 1);
        decoCorner(ctx, 46, 814, 28, 'rgba(208,176,118,0.75)', 1, -1);
        decoCorner(ctx, 574, 814, 28, 'rgba(208,176,118,0.75)', -1, -1);

        snowflake(ctx, 92, 86, 12, '#d0b076', 0.85);
        snowflake(ctx, 528, 86, 12, '#d0b076', 0.85);
        label(ctx, 'NOEL NOIR', 310, 90, 9, '#d0b076', 5.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 136, 33, SERIF, '#f3ecd9', 450);
        divider(ctx, 310, 162, 170, 'rgba(208,176,118,0.65)');

        photo(ctx, d, 'A', 0, { x: 60, y: 196, w: 232, h: 300, mat: 8, matColor: '#f8f3e5', radius: 1, border: 'rgba(208,176,118,0.55)' });
        photo(ctx, d, 'B', 0, { x: 328, y: 196, w: 232, h: 300, mat: 8, matColor: '#f8f3e5', radius: 1, border: 'rgba(208,176,118,0.55)' });

        label(ctx, nm(d, 'A'), 176, 542, 10, '#efe6d0', 3, 400);
        label(ctx, nm(d, 'B'), 444, 542, 10, '#efe6d0', 3, 400);
        snowflake(ctx, 310, 538, 9, '#d0b076', 0.9);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 596, 21, SCRIPT, '#f0e6cd', 460);
        label(ctx, d.dateText, 310, 632, 8.5, '#c6a978', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 658, 7.5, '#b89c6d', 1.8, 400);

        ctx.strokeStyle = 'rgba(208,176,118,0.45)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(150, 730);
        ctx.quadraticCurveTo(310, 758, 470, 730);
        ctx.stroke();
        bauble(ctx, 210, 752, 13, 'rgba(208,176,118,0.85)', 'rgba(208,176,118,0.1)');
        bauble(ctx, 310, 760, 16, 'rgba(208,176,118,0.9)', 'rgba(208,176,118,0.12)');
        bauble(ctx, 410, 752, 13, 'rgba(208,176,118,0.85)', 'rgba(208,176,118,0.1)');
        label(ctx, 'K · BOOTH  /  NOEL', 310, 808, 7, '#c6a978', 2.8, 400);
      },
    },
    {
      id: 'crimson-velvet',
      name: 'Crimson Velvet',
      category: 'Seasonal',
      desc: 'Burgundy velvet, a gold ribbon bow and a warm holiday glow.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 620, 860);
        bg.addColorStop(0, '#3d0a13');
        bg.addColorStop(0.5, '#6f1522');
        bg.addColorStop(1, '#2f070e');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 860);

        const sheen = ctx.createRadialGradient(310, 330, 40, 310, 380, 460);
        sheen.addColorStop(0, 'rgba(255,214,160,0.2)');
        sheen.addColorStop(1, 'rgba(255,214,160,0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(0, 0, 620, 860);

        ctx.strokeStyle = gold(ctx, 26, 26, 568, 808, true);
        ctx.lineWidth = 1.4;
        ctx.strokeRect(26, 26, 568, 808);
        ctx.strokeStyle = 'rgba(222,184,122,0.35)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(36, 36, 548, 788);
        decoCorner(ctx, 48, 48, 26, 'rgba(222,184,122,0.8)');
        decoCorner(ctx, 572, 48, 26, 'rgba(222,184,122,0.8)', -1, 1);
        decoCorner(ctx, 48, 812, 26, 'rgba(222,184,122,0.8)', 1, -1);
        decoCorner(ctx, 572, 812, 26, 'rgba(222,184,122,0.8)', -1, -1);

        ribbonBow(ctx, 310, 72, 24, '#b8863f');
        ribbonBow(ctx, 310, 68, 16, '#e3bd78');
        heart(ctx, 310, 68, 5, 'rgba(255,246,226,0.9)');

        label(ctx, 'CRIMSON & GOLD', 310, 122, 9, '#e2c283', 5.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 166, 32, SERIF, '#fbefdb', 450);
        divider(ctx, 310, 192, 160, 'rgba(222,184,122,0.65)');

        photo(ctx, d, 'A', 0, { x: 64, y: 226, w: 228, h: 288, mat: 8, matColor: '#fbf4e3', radius: 1, border: 'rgba(222,184,122,0.6)' });
        photo(ctx, d, 'B', 0, { x: 328, y: 226, w: 228, h: 288, mat: 8, matColor: '#fbf4e3', radius: 1, border: 'rgba(222,184,122,0.6)' });

        label(ctx, nm(d, 'A'), 178, 554, 10, '#f7ead2', 3, 400);
        label(ctx, nm(d, 'B'), 442, 554, 10, '#f7ead2', 3, 400);
        star(ctx, 310, 550, 7, '#e2c283', 5, 0.9);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 608, 21, SCRIPT, '#fbefdb', 460);
        label(ctx, d.dateText, 310, 644, 8.5, '#d4b276', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 670, 7.5, '#c4a267', 1.8, 400);

        holly(ctx, 310, 742, 24, 'rgba(222,184,122,0.75)', '#e2c283');
        sparkle(ctx, 258, 742, 6, 'rgba(222,184,122,0.8)');
        sparkle(ctx, 362, 742, 6, 'rgba(222,184,122,0.8)');
        label(ctx, 'K · BOOTH  /  CRIMSON', 310, 808, 7, '#d4b276', 2.8, 400);
      },
    },
    {
      id: 'first-snow',
      name: 'First Snow',
      category: 'Seasonal',
      desc: 'Ivory paper, gold arches and the first soft snowfall.',
      designW: 620,
      designH: 860,
      shots: { A: 1, B: 1 },
      customBg: false,
      decor: false,
      draw(ctx, d) {
        const bg = ctx.createLinearGradient(0, 0, 0, 860);
        bg.addColorStop(0, '#f6f9fc');
        bg.addColorStop(0.5, '#e9f0f6');
        bg.addColorStop(1, '#fbfaf5');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 620, 860);

        const rand = seeded(67);
        for (let i = 0; i < 34; i += 1) {
          const x = 40 + rand() * 540;
          const y = 40 + rand() * 780;
          if (i % 3 === 0) snowflake(ctx, x, y, 4 + rand() * 7, 'rgba(150,176,200,0.5)', 0.55);
          else {
            ctx.fillStyle = `rgba(255,255,255,${0.5 + rand() * 0.4})`;
            ctx.beginPath();
            ctx.arc(x, y, 1.4 + rand() * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.strokeStyle = 'rgba(168,150,110,0.65)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(28, 28, 564, 804);
        ctx.strokeStyle = 'rgba(168,150,110,0.28)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(36, 36, 548, 788);

        snowflake(ctx, 96, 92, 13, '#b3a17d', 0.85);
        snowflake(ctx, 524, 92, 13, '#b3a17d', 0.85);
        label(ctx, 'FIRST SNOW', 310, 94, 9, '#7d8ea0', 5.4, 500);
        fitText(ctx, `${nm(d, 'A')} & ${nm(d, 'B')}`, 310, 140, 33, SERIF, '#2b3a4a', 450);
        divider(ctx, 310, 166, 170, 'rgba(168,150,110,0.7)');

        const archFrame = (x, y, w, h) => {
          ctx.save();
          ctx.strokeStyle = gold(ctx, x, y, w, h, true);
          ctx.lineWidth = 2;
          arch(ctx, x - 9, y - 9, w + 18, h + 9, Math.min(w / 2 + 9, h));
          ctx.stroke();
          ctx.strokeStyle = 'rgba(168,150,110,0.5)';
          ctx.lineWidth = 0.8;
          arch(ctx, x - 16, y - 16, w + 32, h + 16, Math.min(w / 2 + 16, h));
          ctx.stroke();
          ctx.restore();
        };
        archFrame(66, 206, 224, 300);
        archFrame(330, 206, 224, 300);
        photo(ctx, d, 'A', 0, { x: 66, y: 206, w: 224, h: 300, shape: 'arch', mat: 0, shadow: false, border: 'rgba(140,150,160,0.55)', borderWidth: 1 });
        photo(ctx, d, 'B', 0, { x: 330, y: 206, w: 224, h: 300, shape: 'arch', mat: 0, shadow: false, border: 'rgba(140,150,160,0.55)', borderWidth: 1 });

        label(ctx, nm(d, 'A'), 178, 558, 10, '#34475b', 3, 500);
        label(ctx, nm(d, 'B'), 442, 558, 10, '#34475b', 3, 500);
        snowflake(ctx, 310, 554, 9, '#b3a17d', 0.9);

        if (captionOf(d)) fitText(ctx, captionOf(d), 310, 612, 21, SCRIPT, '#334455', 460);
        label(ctx, d.dateText, 310, 650, 8.5, '#8493a3', 2.8);
        const loc = locationLine(d);
        if (loc) label(ctx, loc, 310, 676, 7.5, '#93a2b1', 1.8, 400);

        ctx.strokeStyle = 'rgba(168,150,110,0.55)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(210, 738);
        ctx.lineTo(410, 738);
        ctx.stroke();
        snowflake(ctx, 232, 738, 7, '#b3a17d', 0.8);
        snowflake(ctx, 388, 738, 7, '#b3a17d', 0.8);
        label(ctx, 'K · BOOTH  /  FIRST SNOW', 310, 804, 7, '#8b9aa9', 2.8, 400);
      },
    },
  ];

  /* ---------------- public render ---------------- */
  function byId(id) {
    return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
  }

  function normalize(data) {
    ensureSamples();
    return {
      names: { A: (data.names && data.names.A) || 'Partner A', B: (data.names && data.names.B) || 'Partner B' },
      dateText: data.dateText || '2024.02.14',
      caption: data.caption || '',
      locations: { A: (data.locations && data.locations.A) || '', B: (data.locations && data.locations.B) || '' },
      bg: data.bg || null,
      decor: data.decor !== false,
      photos: { A: (data.photos && data.photos.A) || [], B: (data.photos && data.photos.B) || [] },
      adjust: data.adjust || {},
      samples: samples,
    };
  }

  function render(templateId, width, data) {
    const tpl = byId(templateId);
    const d = normalize(data || {});
    const scale = width / tpl.designW;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(tpl.designW * scale));
    canvas.height = Math.max(1, Math.round(tpl.designH * scale));
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.textBaseline = 'alphabetic';
    tpl.draw(ctx, d, tpl);
    return canvas;
  }

  window.KBOOTH_LDR = {
    TEMPLATES,
    CATEGORIES,
    byId,
    render,
    samples: () => {
      ensureSamples();
      return samples;
    },
  };
})();
