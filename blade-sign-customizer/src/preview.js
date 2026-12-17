import { dimensionLabel, fonts, sizeLabel } from './catalog.js';

const sceneWidth = 1536;
const sceneHeight = 1024;

function outline(shape, x, y, w, h) {
  const p = new Path2D();
  const point = (a, b) => [x + a * w, y + b * h];
  if (shape === 'round' || shape === 'oval') {
    p.ellipse(...point(0.5, 0.5), w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shape === 'arch') {
    p.moveTo(...point(0, 1));
    p.lineTo(...point(0, 0.45));
    p.bezierCurveTo(...point(0, -0.15), ...point(1, -0.15), ...point(1, 0.45));
    p.lineTo(...point(1, 1));
  } else if (shape === 'shield') {
    p.moveTo(...point(0, 0.12));
    p.quadraticCurveTo(...point(0.5, -0.12), ...point(1, 0.12));
    p.lineTo(...point(0.97, 0.64));
    p.quadraticCurveTo(...point(0.87, 0.87), ...point(0.5, 1));
    p.quadraticCurveTo(...point(0.13, 0.87), ...point(0.03, 0.64));
  } else if (shape === 'diamond' || shape === 'hexagon' || shape === 'pennant') {
    const vertices = {
      diamond: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]],
      hexagon: [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]],
      pennant: [[0, 0], [1, 0.1], [0.66, 0.51], [1, 0.9], [0, 1]],
    }[shape];
    p.moveTo(...point(...vertices[0]));
    vertices.slice(1).forEach(vertex => p.lineTo(...point(...vertex)));
  } else if (shape === 'custom') {
    p.moveTo(...point(0, 0.19));
    p.quadraticCurveTo(...point(0.17, 0.16), ...point(0.21, 0));
    p.lineTo(...point(0.78, 0));
    p.quadraticCurveTo(...point(0.84, 0.16), ...point(1, 0.19));
    p.lineTo(...point(1, 0.81));
    p.quadraticCurveTo(...point(0.84, 0.84), ...point(0.78, 1));
    p.lineTo(...point(0.21, 1));
    p.quadraticCurveTo(...point(0.17, 0.84), ...point(0, 0.81));
  } else {
    p.roundRect(x, y, w, h, Math.min(w, h) * 0.035);
  }
  p.closePath();
  return p;
}

function stroke(ctx, points, color, width) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  points.slice(1).forEach(point => ctx.lineTo(...point));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function hardware(ctx, design, x, y, w, h) {
  const { mount, frameColor } = design;
  const wall = 1250;
  const right = x + w * 0.95;
  const mid = y + h * 0.48;
  const overhead = y - 59;
  const suspended = design.type === 'hanging' || mount === 'Decorative arm' || mount === 'Ceiling hung';
  const plate = mount === 'Pole mount' ? 27 : 38;
  if (mount === 'Ceiling hung') {
    stroke(ctx, [[x + w * 0.25, 55], [x + w * 0.75, 55]], frameColor, 22);
    for (const anchor of [0.34, 0.66]) {
      stroke(ctx, [[x + w * anchor, 55], [x + w * anchor, y + h * 0.12]], frameColor, 8);
    }
    return;
  }

  ctx.fillStyle = '#171e1a';
  ctx.fillRect(wall - plate / 2 + 5, suspended ? overhead - 22 : mid - 70, plate, mount === 'Pole mount' ? 740 : 141);
  ctx.fillStyle = frameColor;
  ctx.fillRect(wall - plate / 2, suspended ? overhead - 27 : mid - 73, plate, mount === 'Pole mount' ? 740 : 138);
  const arm = (points, width = 15) => {
    stroke(ctx, points.map(([a, b]) => [a + 4, b + 5]), '#192019', width + 1);
    stroke(ctx, points, frameColor, width);
    stroke(ctx, points.map(([a, b]) => [a, b - width * 0.28]), '#ffffff27', 2);
  };

  if (suspended) {
    arm([[x + w * 0.19, overhead + 45], [wall, overhead]]);
    for (const anchor of [0.3, 0.68]) {
      const peg = x + w * anchor;
      arm([[peg, overhead + 45 * (wall - peg) / (wall - x - w * 0.19)], [peg, y + h * 0.14]], 7);
    }
    if (mount === 'Decorative arm') {
      ctx.beginPath();
      ctx.moveTo(wall, overhead + 79);
      ctx.bezierCurveTo(wall - 92, overhead + 79, wall - 143, overhead + 13, wall - 69, overhead + 11);
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = 8;
      ctx.stroke();
    }
  } else if (mount === 'Double arm') {
    arm([[right - 20, y + h * 0.24], [wall, mid - 48]]);
    arm([[right - 20, y + h * 0.72], [wall, mid + 48]]);
  } else {
    arm([[right - 22, mid + 22], [wall, mid]], mount === 'Direct wall' ? 44 : 19);
    if (mount === 'Custom') arm([[right - 44, mid + 95], [wall, mid]]);
  }
}

function fitImage(ctx, image, x, y, w, h, mode = 'contain') {
  const scale = (mode === 'cover' ? Math.max : Math.min)(w / image.width, h / image.height);
  const sw = image.width * scale;
  const sh = image.height * scale;
  ctx.drawImage(image, x + (w - sw) / 2, y + (h - sh) / 2, sw, sh);
}

function foliage(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  stroke(ctx, [[-13, 36], [0, 8], [9, -29]], color, 2.5);
  ctx.fillStyle = color;
  for (const [a, b, angle, length] of [[15, -22, 0.7, 13], [-2, -12, -0.9, 15], [13, 1, 0.98, 14], [-10, 12, -1, 15], [4, 20, 0.98, 13], [10, -33, 0.2, 10]]) {
    ctx.beginPath();
    ctx.ellipse(a, b, 4.3, length, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawArtwork(ctx, design, face, artwork, w, h, night, glowColor) {
  if (artwork) {
    const inset = face.fit === 'cover' ? 0 : Math.min(w, h) * 0.08;
    fitImage(ctx, artwork, inset, inset, w - 2 * inset, h - 2 * inset, face.fit);
    return;
  }
  const size = Math.min(w, h);
  const ink = night && design.light === 'Exposed LED' ? glowColor : face.ink;
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (face.title === 'Juniper' && face.subtitle === 'COFFEE & GOODS') foliage(ctx, w / 2, h * 0.34, size * 0.20, ink);
  if (night && ['Exposed LED', 'Push-through'].includes(design.light)) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 24;
    ctx.fillStyle = glowColor;
  }

  const text = (value, line, font, maxWidth) => {
    ctx.font = font;
    if (design.type === 'dimensional' && !night) {
      ctx.shadowColor = '#110d0a99';
      ctx.shadowOffsetY = 4;
      ctx.shadowBlur = 1;
    }
    ctx.fillText(value, w / 2, line * h, maxWidth * w);
  };

  text(face.title, 0.53, fonts[face.font].replace('SIZE', size * 0.235), 0.74);
  ctx.letterSpacing = Math.min(7, size * 0.013) + 'px';
  text(face.subtitle, 0.68, `700 ${size * 0.035}px "DM Sans", Arial, sans-serif`, 0.65);
  ctx.letterSpacing = '0px';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

function signFace(design, images, view, night, glow, w, h) {
  const blank = view === 'Back' && design.reverse === 'Blank back';
  const reverse = view === 'Back' && design.reverse === 'Separate artwork';
  const face = reverse ? design.back : design.front;
  const cut = design.shape === 'custom' ? images.cut : null;
  const layer = document.createElement('canvas');
  layer.width = Math.ceil(w);
  layer.height = Math.ceil(h);
  const ctx = layer.getContext('2d');
  const path = outline(cut ? 'rectangle' : design.shape, 0, 0, w, h);
  const radius = Math.min(w, h);
  ctx.save();
  ctx.clip(path);
  const tone = ctx.createLinearGradient(0, 0, w * 0.8, h);
  tone.addColorStop(0, '#ffffff30');
  tone.addColorStop(0.49, '#ffffff00');
  tone.addColorStop(1, '#1c180f34');
  ctx.fillStyle = design.faceColor;
  ctx.fillRect(0, 0, w, h);
  if (night && design.light === 'Face-lit') {
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  if (design.material === 'Wood' || design.material === 'Fabric') {
    const fabric = design.material === 'Fabric';
    for (let i = 0; i < h; i += fabric ? 5 : 8) {
      ctx.fillStyle = i % 3 ? '#22150615' : '#ffffff20';
      ctx.fillRect(0, i + Math.sin(i) * 3, w, fabric ? 1 : 2);
    }
  }
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, w, h);
  if (!blank) drawArtwork(ctx, design, face, reverse ? images.back : images.front, w, h, night, glow);
  if (!cut) {
    ctx.strokeStyle = design.type === 'fabric' ? '#fff5' : design.frameColor;
    ctx.lineWidth = radius * (design.type === 'cabinet' ? 0.085 : 0.065);
    ctx.stroke(path);
    if (['round', 'oval', 'rectangle', 'square'].includes(design.shape)) {
      const edge = radius * 0.047;
      ctx.lineWidth = Math.max(1, radius * 0.004);
      ctx.strokeStyle = '#ffffff88';
      ctx.stroke(outline(design.shape, edge, edge, w - edge * 2, h - edge * 2));
    }
  }
  ctx.restore();
  if (cut) {
    ctx.globalCompositeOperation = 'destination-in';
    const mask = document.createElement('canvas');
    mask.width = layer.width;
    mask.height = layer.height;
    mask.getContext('2d').drawImage(cut, 0, 0, w, h);
    ctx.drawImage(mask, 0, 0);
  }
  return layer;
}

function dimension(ctx, x1, x2, y, label, night) {
  const ink = night ? '#e6d9c6' : '#695f53';
  stroke(ctx, [[x1, y], [x2, y]], ink, 2);
  for (const x of [x1, x2]) stroke(ctx, [[x, y - 11], [x, y + 11]], ink, 2);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '600 28px "DM Sans", Arial, sans-serif';
  ctx.fillText(label, (x1 + x2) / 2, y + 21);
}

export function renderPreview(canvas, design, images, view, night) {
  const ctx = canvas.getContext('2d');
  const W = sceneWidth;
  const H = sceneHeight;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const storefront = view === 'Storefront';
  ctx.fillStyle = storefront ? '#465245' : night ? '#262b26' : '#ede7dc';
  ctx.fillRect(0, 0, W, H);
  if (storefront && images.scene) fitImage(ctx, images.scene, 0, 0, W, H, 'cover');
  if (storefront && night) {
    ctx.fillStyle = '#081022b5';
    ctx.fillRect(0, 0, W, H);
  }
  if (!storefront) {
    for (let x = 22; x < W; x += 36) {
      for (let y = 22; y < H; y += 36) {
        ctx.fillStyle = night ? '#fff2' : '#8a766936';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  const glow = { Warm: '#ffdb91', Neutral: '#fff3df', Cool: '#a9deff' }[design.temperature];
  const max = Math.max(design.width, design.height);
  const base = storefront ? Math.max(345, Math.min(650, 450 + (max - 24) * 3)) : 620;
  const w = Math.max(base * 0.10, base * design.width / max) * (storefront ? 0.92 : 1);
  const h = Math.max(base * 0.10, base * design.height / max);
  const x = (storefront ? 925 : W / 2) - w / 2;
  const y = (storefront ? 459 : 468) - h / 2;

  if (view === 'Profile') {
    const depth = Math.min(470, Math.max(18, h * design.depth / design.height));
    ctx.fillStyle = design.frameColor;
    ctx.fillRect(805, y, depth, h);
    ctx.fillStyle = design.faceColor;
    ctx.fillRect(805, y, 9, h);
    stroke(ctx, [[595, y - 36], [595, y + h + 36]], '#8b7d6b', 15);
    stroke(ctx, [[595, y + h / 2], [805, y + h / 2]], design.frameColor, 18);
    dimension(ctx, 805, 805 + depth, y + h + 58, `${dimensionLabel(design.depth, design.units)} ${design.units} deep`, night);
    return;
  }

  if (storefront) hardware(ctx, design, x, y, w, h);
  const face = signFace(design, images, view, night, glow, w, h);
  if (night && design.light === 'External spotlight') {
    const light = ctx.createRadialGradient(x + w / 2, y + h * 0.36, 6, x + w / 2, y + h * 0.36, Math.max(w, h) * 0.8);
    light.addColorStop(0, glow + 'b0');
    light.addColorStop(1, glow + '00');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);
  }
  if (storefront) {
    const depth = Math.max(6, Math.min(74, design.depth / max * 450));
    ctx.save();
    ctx.filter = 'brightness(0.29) saturate(0.55)';
    ctx.drawImage(face, x + depth, y + depth * 0.16);
    ctx.filter = 'none';
    ctx.restore();
  }
  ctx.save();
  if (night && ['Halo-lit', 'Face-lit', 'Edge-lit'].includes(design.light)) {
    ctx.shadowBlur = design.light === 'Halo-lit' ? 93 : 56;
    ctx.shadowColor = glow;
    ctx.drawImage(face, x, y);
  } else if (storefront) {
    ctx.shadowBlur = 27;
    ctx.shadowColor = '#100b0780';
    ctx.shadowOffsetX = 12;
    ctx.shadowOffsetY = 18;
  }
  ctx.drawImage(face, x, y);
  ctx.restore();

  if (night && design.light === 'Unlit') {
    ctx.fillStyle = '#080d1572';
    ctx.fillRect(0, 0, W, H);
  }
  if (!storefront) dimension(ctx, x, x + w, y + h + 58, sizeLabel(design), night);
}
