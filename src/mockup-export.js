const palette = { paper: '#f7f5ef', ink: '#25231f', muted: '#6c655a', accent: '#ad462c' };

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
    artwork: artwork && { box: relativeBox(artwork, bounds), source: artwork.src },
    sun: sun && relativeBox(sun, bounds),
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

function paintSign(context, mockup, design, finish, light, artwork, night) {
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
  context.fillStyle = night ? acrylicColor(light.face, brightness / 100) : '#ded2ba';
  context.fillRect(face.x, face.y, face.width, face.height);
  if (artwork) {
    imageInBox(context, artwork, mockup.artwork.box, design.artworkFit);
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
  const { brick, photo, artwork } = assets;
  const { design, finish, light, night } = options;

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

  paintSign(context, mockup, design, finish, light, artwork, night);
  context.restore();

  context.fillStyle = '#181310e8';
  context.beginPath();
  context.roundRect(x + 18, y + 18, 86, 34, 7);
  context.fill();
  context.fillStyle = '#fff3df';
  context.font = '700 15px "DM Sans", Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(night ? 'NIGHT' : 'DAY', x + 61, y + 35);
}

export async function createMockupPng(preview, { design, finish, light, night, comparison, sizeLabel, shapeLabel }) {
  const mockup = capturePreview(preview);
  const [brick, photo, artwork] = await Promise.all([
    loadImage(import.meta.env.BASE_URL + 'brick-wall.jpg'),
    mockup.photo && loadImage(mockup.photo.source),
    mockup.artwork && loadImage(mockup.artwork.source),
  ]);

  const canvas = document.createElement('canvas');
  const modes = comparison ? [false, true] : [night];
  const padding = 42;
  const gap = 24;
  const width = comparison ? 1000 : 1400;
  const height = Math.round(width * mockup.height / mockup.width);
  const top = 116;
  const bottom = top + height;
  canvas.width = modes.length * width + (modes.length - 1) * gap + padding * 2;
  canvas.height = bottom + 126;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.fillStyle = palette.paper;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.textBaseline = 'middle';
  context.fillStyle = palette.ink;
  context.font = '43px "Instrument Serif", Georgia, serif';
  context.fillText('Lightbox mockup', padding, 60);
  context.textAlign = 'right';
  context.fillStyle = palette.accent;
  context.font = '37px "Instrument Serif", Georgia, serif';
  context.fillText('form&glow.', canvas.width - padding, 60);

  for (const [index, isNight] of modes.entries()) {
    paintPanel(context, { x: padding + index * (width + gap), y: top, width, height }, mockup, { brick, photo, artwork }, {
      design, finish, light, night: isNight,
    });
  }

  context.textAlign = 'left';
  const specs = [
    ['SHAPE & SIZE', shapeLabel + ' / ' + sizeLabel],
    ['FRAME FINISH', finish.name],
    ['LED LIGHTING', light.kelvin + 'K ' + light.name + ' / ' + design.brightness + '% brightness'],
  ];
  const columnWidth = (canvas.width - padding * 2) / specs.length;
  for (const [index, [label, value]] of specs.entries()) {
    const x = padding + index * columnWidth;
    context.fillStyle = palette.muted;
    context.font = '700 14px "DM Sans", Arial, sans-serif';
    context.fillText(label, x, bottom + 31);
    context.fillStyle = palette.ink;
    context.font = '500 23px "DM Sans", Arial, sans-serif';
    context.fillText(value, x, bottom + 57);
  }
  context.fillStyle = palette.muted;
  context.font = '15px "DM Sans", Arial, sans-serif';
  context.fillText('Digital mockup / Appearance and scale may vary in production.', padding, bottom + 99);

  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png',
  ));
}
