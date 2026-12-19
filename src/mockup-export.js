import { activeCutout } from './logo-shape.js';

function readTheme(preview) {
  const styles = getComputedStyle(preview);
  return {
    paper: styles.getPropertyValue('--paper').trim(),
    ink: styles.getPropertyValue('--ink').trim(),
    muted: styles.getPropertyValue('--muted').trim(),
    bodyFont: styles.getPropertyValue('--body-font').trim(),
  };
}

function relativeBox(element, stage) {
  const rect = element.getBoundingClientRect();
  return { x: rect.left - stage.left, y: rect.top - stage.top, width: rect.width, height: rect.height };
}

function measureLettering(element, stage, scale) {
  const node = [...element.childNodes].find(child => child.nodeType === Node.TEXT_NODE);
  if (!node?.textContent.trim()) return [];

  const style = getComputedStyle(element);
  const font = [style.fontStyle, style.fontWeight, parseFloat(style.fontSize) * scale + 'px', style.fontFamily].join(' ');
  const spacing = (parseFloat(style.letterSpacing) || 0) * scale;
  const range = document.createRange();
  const lines = [];

  for (let index = 0; index < node.length; index++) {
    range.setStart(node, index);
    range.setEnd(node, index + 1);
    const rect = range.getBoundingClientRect();
    const last = lines.at(-1);

    if (last && Math.abs(last.top - rect.top) < 1) {
      last.text += node.data[index];
      last.right = Math.max(last.right, rect.right);
    } else {
      lines.push({ text: node.data[index], left: rect.left, right: rect.right, top: rect.top, height: rect.height });
    }
  }

  return lines.map(({ text, left, right, top, height }) => ({
    text: text.trim(), x: (left + right) / 2 - stage.left, y: top + height / 2 - stage.top, font, spacing,
  }));
}

function capturePreview(preview) {
  const bounds = preview.getBoundingClientRect();
  const face = preview.querySelector('.face');
  const faceBox = relativeBox(face, bounds);
  const artwork = preview.querySelector('.uploaded-art');
  const photo = preview.querySelector('.scene-photo');
  const sun = preview.querySelector('.sample-sun');
  const lettering = [...preview.querySelectorAll('.art-label, .art-title, .art-caption')];
  const zoom = faceBox.width / face.offsetWidth;

  return {
    width: bounds.width, height: bounds.height, face: faceBox,
    frame: relativeBox(preview.querySelector('.lightbox'), bounds),
    photo: photo && { box: relativeBox(photo, bounds), source: photo.src },
    artwork: artwork && { box: relativeBox(artwork, bounds), source: artwork.src, traced: artwork.classList.contains('traced') },
    sun: sun && relativeBox(sun, bounds),
    darkFace: face.classList.contains('dark-face'),
    rules: [...preview.querySelectorAll('.art-label span')].map(element => relativeBox(element, bounds)),
    lettering: lettering.flatMap(element => measureLettering(element, bounds, zoom)),
  };
}

async function loadImage(source) {
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
}

function imageInBox(context, image, box, fit) {
  const scale = Math[fit === 'cover' ? 'max' : 'min'](box.width / image.naturalWidth, box.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.save();
  context.beginPath();
  context.rect(box.x, box.y, box.width, box.height);
  context.clip();
  context.drawImage(image, box.x + (box.width - width) / 2, box.y + (box.height - height) / 2, width, height);
  context.restore();
}

function signPath(context, box, shape, depth = 0) {
  const { x, y, width, height } = box;
  context.beginPath();
  if (shape === 'round') {
    context.ellipse(x + width / 2 + depth * .6, y + height / 2 + depth, width / 2, height / 2, 0, 0, 2 * Math.PI);
  } else {
    context.roundRect(x + depth * .6, y + depth, width, height, Math.min(width, height) * (shape === 'rectangle' ? .035 : .08));
  }
}

function acrylicColor(lightColor, brightness) {
  const base = [188, 162, 130];
  const lit = lightColor.slice(1).match(/../g).map(channel => Number.parseInt(channel, 16));
  return 'rgb(' + base.map((channel, index) => Math.round(channel + (lit[index] - channel) * brightness)).join(',') + ')';
}

function paintSun(context, box) {
  if (!box) return;
  context.save();
  context.translate(box.x, box.y);
  context.scale(box.width / 24, box.height / 24);
  context.strokeStyle = context.fillStyle;
  context.lineWidth = 1.25;
  context.lineCap = 'round';
  context.beginPath();
  context.arc(12, 12, 4, 0, 2 * Math.PI);
  for (let ray = 0; ray < 8; ray++) {
    const angle = ray * Math.PI / 4;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    context.moveTo(12 + x * 8, 12 + y * 8);
    context.lineTo(12 + x * 10, 12 + y * 10);
  }
  context.stroke();
  context.restore();
}

// Draws the traced-outline body: frame ring, then the lit face, each cut by its mask.
function paintCutoutBody(context, mockup, design, finish, light, artwork, night, masks) {
  const { frame } = mockup;
  const w = masks.frame.naturalWidth;
  const h = masks.frame.naturalHeight;
  const layer = () => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return [canvas, canvas.getContext('2d')];
  };

  const [frameCanvas, frameContext] = layer();
  frameContext.fillStyle = finish.color;
  frameContext.fillRect(0, 0, w, h);
  const metal = frameContext.createLinearGradient(0, 0, w, h);
  metal.addColorStop(0, '#ffffff60');
  metal.addColorStop(.34, '#ffffff00');
  metal.addColorStop(1, '#0008');
  frameContext.fillStyle = metal;
  frameContext.fillRect(0, 0, w, h);
  frameContext.globalCompositeOperation = 'destination-in';
  frameContext.drawImage(masks.frame, 0, 0);

  const k = context.getTransform().a;
  const depth = Math.min(frame.width, frame.height) * .03;
  context.save();
  context.shadowColor = '#000b';
  context.shadowBlur = 16 * k;
  context.shadowOffsetX = 8 * k;
  context.shadowOffsetY = 13 * k;
  context.filter = 'brightness(.45)';
  context.drawImage(frameCanvas, frame.x + depth * .6, frame.y + depth, frame.width, frame.height);
  context.restore();
  context.drawImage(frameCanvas, frame.x, frame.y, frame.width, frame.height);

  const [faceCanvas, faceContext] = layer();
  faceContext.fillStyle = mockup.darkFace ? '#0c0c0f' : night ? acrylicColor(light.face, design.brightness / 100) : '#ded2ba';
  faceContext.fillRect(0, 0, w, h);
  if (artwork) faceContext.drawImage(artwork, 0, 0, w, h);
  const sheen = faceContext.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * .68);
  sheen.addColorStop(0, '#ffffef24');
  sheen.addColorStop(.6, '#ffffef00');
  sheen.addColorStop(1, '#7e401035');
  faceContext.fillStyle = sheen;
  faceContext.fillRect(0, 0, w, h);
  faceContext.globalCompositeOperation = 'destination-in';
  faceContext.drawImage(masks.face, 0, 0);

  context.save();
  if (night) {
    context.shadowColor = 'rgba(' + light.glow + ',' + design.brightness / 100 * .55 + ')';
    context.shadowBlur = 36 * k;
  }
  context.drawImage(faceCanvas, frame.x, frame.y, frame.width, frame.height);
  context.restore();
}

function paintSign(context, mockup, design, finish, light, artwork, night, masks) {
  const { frame, face } = mockup;
  const { shape, brightness } = design;
  const depth = Math.min(frame.width, frame.height) * .046;
  const centerX = face.x + face.width / 2;
  const centerY = face.y + face.height / 2;

  if (night) {
    const power = brightness / 100;
    const glow = context.createRadialGradient(centerX, centerY, Math.min(face.width, face.height) * .22, centerX, centerY, Math.max(face.width, face.height) * .98);
    glow.addColorStop(0, 'rgba(' + light.glow + ',' + power * .53 + ')');
    glow.addColorStop(.55, 'rgba(' + light.glow + ',' + power * .19 + ')');
    glow.addColorStop(1, 'rgba(' + light.glow + ',0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, mockup.width, mockup.height);
  }

  if (masks) {
    paintCutoutBody(context, mockup, design, finish, light, artwork, night, masks);
    return;
  }

  signPath(context, frame, shape, depth);
  context.fillStyle = finish.color;
  context.fill();
  context.fillStyle = '#0007';
  context.fill();

  signPath(context, frame, shape);
  context.fillStyle = finish.color;
  context.fill();
  const metal = context.createLinearGradient(frame.x, frame.y, frame.x + frame.width, frame.y + frame.height);
  metal.addColorStop(0, '#ffffff60');
  metal.addColorStop(.34, '#ffffff00');
  metal.addColorStop(1, '#0008');
  context.fillStyle = metal;
  context.fill();

  context.save();
  signPath(context, face, shape);
  context.clip();
  context.fillStyle = mockup.darkFace ? '#0c0c0f' : night ? acrylicColor(light.face, brightness / 100) : '#ded2ba';
  context.fillRect(face.x, face.y, face.width, face.height);
  if (artwork) {
    imageInBox(context, artwork, mockup.artwork.box, mockup.artwork.traced ? 'contain' : design.artworkFit);
  } else {
    context.fillStyle = design.ink;
    context.save();
    context.globalAlpha = .65;
    for (const { x, y, width, height } of mockup.rules) context.fillRect(x, y, width, height);
    context.restore();
    paintSun(context, mockup.sun);

    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (const { x, y, text, font, spacing } of mockup.lettering) {
      context.font = font;
      context.letterSpacing = spacing + 'px';
      context.fillText(text, x, y);
    }
  }

  const sheen = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.max(face.width, face.height) * .68);
  sheen.addColorStop(0, '#ffffef24');
  sheen.addColorStop(.6, '#ffffef00');
  sheen.addColorStop(1, '#7e401035');
  context.fillStyle = sheen;
  context.fillRect(face.x, face.y, face.width, face.height);
  context.restore();
}

function paintPanel(context, panel, mockup, assets, options) {
  const { x, y, width, height } = panel;
  const { brick, photo, artwork, masks } = assets;
  const { design, finish, light, night, bodyFont } = options;

  context.save();
  context.beginPath();
  context.roundRect(x, y, width, height, 18);
  context.clip();
  context.translate(x, y);
  context.scale(width / mockup.width, height / mockup.height);
  context.fillStyle = '#231e19';
  context.fillRect(0, 0, mockup.width, mockup.height);
  context.filter = night || photo ? 'none' : 'brightness(1.65) saturate(.7)';
  imageInBox(context, brick, { x: 0, y: 0, width: mockup.width, height: mockup.height }, 'cover');
  context.filter = 'none';

  if (photo) {
    context.fillStyle = '#120d09b0';
    context.fillRect(0, 0, mockup.width, mockup.height);
    imageInBox(context, photo, mockup.photo.box, 'contain');
    if (night) {
      const { x, y, width, height } = mockup.photo.box;
      context.fillStyle = '#0908068a';
      context.fillRect(x, y, width, height);
    }
  } else {
    const spread = Math.hypot(mockup.width, mockup.height) / 2;
    const shade = context.createRadialGradient(mockup.width / 2, mockup.height / 2, spread * .2, mockup.width / 2, mockup.height / 2, spread);
    shade.addColorStop(0, '#100c0a00');
    shade.addColorStop(1, night ? '#100c0ace' : '#100c0a82');
    context.fillStyle = shade;
    context.fillRect(0, 0, mockup.width, mockup.height);
  }

  paintSign(context, mockup, design, finish, light, artwork, night, masks);
  context.restore();

  context.fillStyle = '#181310e8';
  context.beginPath();
  context.roundRect(x + 18, y + 18, 86, 34, 7);
  context.fill();
  context.fillStyle = '#fff3df';
  context.font = '700 15px ' + bodyFont;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(night ? 'NIGHT' : 'DAY', x + 61, y + 35);
}

export async function createMockupPng(preview, { design, finish, light, night, comparison, sizeLabel, shapeLabel }) {
  await document.fonts.ready;
  const theme = readTheme(preview);
  const mockup = capturePreview(preview);
  const cutout = activeCutout(design);
  const [brick, photo, artwork, face, frame] = await Promise.all([
    loadImage(import.meta.env.BASE_URL + 'brick-wall.jpg'),
    mockup.photo && loadImage(mockup.photo.source),
    mockup.artwork && loadImage(mockup.artwork.source),
    cutout && loadImage(cutout.face),
    cutout && loadImage(cutout.frame),
  ]);
  const masks = cutout && { face, frame };

  const canvas = document.createElement('canvas');
  const modes = comparison ? [false, true] : [night];
  const padding = 42;
  const gap = 24;
  const width = comparison ? 1000 : 1400;
  const height = Math.round(width * mockup.height / mockup.width);
  const top = padding;
  const bottom = top + height;
  canvas.width = modes.length * width + (modes.length - 1) * gap + padding * 2;
  canvas.height = bottom + 126;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.fillStyle = theme.paper;
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (const [index, isNight] of modes.entries()) {
    paintPanel(context, { x: padding + index * (width + gap), y: top, width, height }, mockup, { brick, photo, artwork, masks }, {
      design, finish, light, night: isNight, bodyFont: theme.bodyFont,
    });
  }

  context.textAlign = 'left';
  const specs = [
    ['SHAPE & SIZE', shapeLabel + ' / ' + sizeLabel],
    ['LED LIGHTING', light.kelvin + 'K ' + light.name + ' / ' + design.brightness + '% brightness'],
  ];
  const columnWidth = (canvas.width - padding * 2) / specs.length;
  for (const [index, [label, value]] of specs.entries()) {
    const x = padding + index * columnWidth;
    context.fillStyle = theme.muted;
    context.font = '700 14px ' + theme.bodyFont;
    context.fillText(label, x, bottom + 31);
    context.fillStyle = theme.ink;
    context.font = '500 23px ' + theme.bodyFont;
    context.fillText(value, x, bottom + 57);
  }
  context.fillStyle = theme.muted;
  context.font = '15px ' + theme.bodyFont;
  context.fillText('Digital mockup / Appearance and scale may vary in production.', padding, bottom + 99);

  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png',
  ));
}

// Designer-style dimension drawing, learned from the studio's finished lightbox mockups:
// flat mid-grey board, the logo face drawn to proportion, and arrowed width/height lines labelled in inches.
function arrowLine(context, x1, y1, x2, y2, head) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  for (const [x, y, sign] of [[x1, y1, 1], [x2, y2, -1]]) {
    for (const turn of [-.4, .4]) {
      context.moveTo(x, y);
      context.lineTo(x + Math.cos(angle + turn) * head * sign, y + Math.sin(angle + turn) * head * sign);
    }
  }
  context.stroke();
}

function paintDimensioned(context, art, box, size, design, round, cutout, unit, dark) {
  const { x, y, width, height } = box;
  const label = Math.round(size.width * 10) / 10 + ' in';
  const heightLabel = Math.round(size.height * 10) / 10 + ' in';
  const font = Math.max(14, unit * 1.1);
  const gap = unit * 2.2;

  context.save();
  context.shadowColor = '#0004';
  context.shadowBlur = unit;
  context.shadowOffsetY = unit * .3;
  context.beginPath();
  if (round) context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, 2 * Math.PI);
  else context.roundRect(x, y, width, height, Math.min(width, height) * (design.shape === 'rectangle' ? .035 : .08));
  if (!cutout) {
    context.fillStyle = dark ? '#0c0c0f' : '#fff';
    context.fill();
    context.shadowColor = 'transparent';
    context.clip();
  }
  if (art) {
    if (cutout) context.drawImage(art, x, y, width, height);
    else imageInBox(context, art, { x, y, width, height }, round || design.artworkFit === 'cover' ? 'cover' : 'contain');
  }
  context.restore();

  context.save();
  context.strokeStyle = '#111';
  context.fillStyle = '#111';
  context.lineWidth = Math.max(1, unit * .09);
  context.font = '500 ' + font + 'px Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'bottom';
  arrowLine(context, x, y - gap, x + width, y - gap, unit * .8);
  context.fillText(label, x + width / 2, y - gap - unit * .3);
  context.textBaseline = 'middle';
  context.translate(x - gap - unit * .3, y + height / 2);
  context.save();
  context.rotate(-Math.PI / 2);
  context.fillText(heightLabel, 0, 0);
  context.restore();
  context.translate(unit * .3, -height / 2);
  arrowLine(context, 0, 0, 0, height, unit * .8);
  context.restore();
}

export async function createDimensionPng(preview, { design, multiple }) {
  const mockup = capturePreview(preview);
  const cutout = activeCutout(design);
  const art = mockup.artwork && await loadImage(mockup.artwork.source);
  const round = design.shape === 'round' && !cutout;
  const scales = multiple ? [.5, .75, 1] : [1];
  const aspect = design.width / design.height;

  const boardWidth = multiple ? 1800 : 1400;
  const boardHeight = multiple ? 900 : 1000;
  const unit = boardWidth / 80;
  const maxHeight = boardHeight * (multiple ? .5 : .62);
  const maxWidth = (boardWidth - unit * 12 * scales.length) / (multiple ? scales.reduce((sum, s) => sum + s, 0) : 1) * (multiple ? 1 : .72);
  const fullHeight = Math.min(maxHeight, maxWidth / aspect);
  const fullWidth = fullHeight * aspect;

  const canvas = document.createElement('canvas');
  canvas.width = boardWidth;
  canvas.height = boardHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.fillStyle = '#b1b1b5';
  context.fillRect(0, 0, boardWidth, boardHeight);

  const total = scales.reduce((sum, s) => sum + fullWidth * s, 0) + unit * 8 * (scales.length - 1);
  let cursor = (boardWidth - total) / 2;
  for (const scale of scales) {
    const width = fullWidth * scale;
    const height = fullHeight * scale;
    const box = { x: cursor, y: (boardHeight - height) / 2 + unit * 2, width, height };
    paintDimensioned(context, art, box, { width: design.width * scale, height: design.height * scale }, design, round, cutout, unit * (multiple ? .8 + scale * .3 : 1.3), mockup.darkFace);
    cursor += width + unit * 8;
  }

  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png',
  ));
}
