// Turns an uploaded logo into a custom-shaped lightbox: finds the logo's silhouette
// (from transparency, or by removing a plain background), grows it into a lit face
// plus a frame ring, and returns three same-size images (art, face mask, frame mask).

const maxWorkingSide = 640;

function colorDistance(data, a, b) {
  return Math.hypot(data[a] - data[b], data[a + 1] - data[b + 1], data[a + 2] - data[b + 2]);
}

// Foreground = true where the logo is. `mode` says how it was detected.
export function detectForeground(data, width, height) {
  const total = width * height;
  let transparent = 0;
  for (let i = 0; i < total; i++) if (data[i * 4 + 3] < 16) transparent++;

  if (transparent / total > 0.01) {
    const fg = new Uint8Array(total);
    for (let i = 0; i < total; i++) fg[i] = data[i * 4 + 3] >= 40 ? 1 : 0;
    return { fg, mode: 'transparent' };
  }

  // Opaque image: treat the border colour as the background if the border is uniform.
  const border = [];
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) border.push(y * width, y * width + width - 1);
  const channel = offset => border.map(p => data[p * 4 + offset]).sort((a, b) => a - b)[border.length >> 1];
  const key = new Uint8ClampedArray([channel(0), channel(1), channel(2), 255]);
  const tolerance = 46;
  const near = p => Math.hypot(data[p * 4] - key[0], data[p * 4 + 1] - key[1], data[p * 4 + 2] - key[2]) <= tolerance;

  if (border.filter(near).length / border.length < 0.7) return { fg: new Uint8Array(total).fill(1), mode: 'rectangle' };

  const background = new Uint8Array(total);
  const stack = [];
  for (const p of border) if (near(p) && !background[p]) { background[p] = 1; stack.push(p); }
  while (stack.length) {
    const p = stack.pop();
    const x = p % width;
    for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
      if (q < 0 || q >= total || background[q] || !near(q)) continue;
      background[q] = 1;
      stack.push(q);
    }
  }

  const fg = new Uint8Array(total);
  let count = 0;
  for (let i = 0; i < total; i++) if (!background[i]) { fg[i] = 1; count++; }
  // Nothing left, or the "background" swallowed almost everything: not a usable logo outline.
  if (count < total * 0.002) return { fg: new Uint8Array(total).fill(1), mode: 'rectangle' };
  return { fg, mode: 'background' };
}

// Distance (in pixels, chamfer 3-4 approximation) from every pixel to the nearest foreground pixel.
export function distanceField(fg, width, height) {
  const far = 1e9;
  const dist = new Float32Array(width * height);
  for (let i = 0; i < dist.length; i++) dist[i] = fg[i] ? 0 : far;
  const diagonal = 1.4142;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      let d = dist[i];
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) {
        d = Math.min(d, dist[i - width] + 1);
        if (x > 0) d = Math.min(d, dist[i - width - 1] + diagonal);
        if (x < width - 1) d = Math.min(d, dist[i - width + 1] + diagonal);
      }
      dist[i] = d;
    }
  }
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const i = y * width + x;
      let d = dist[i];
      if (x < width - 1) d = Math.min(d, dist[i + 1] + 1);
      if (y < height - 1) {
        d = Math.min(d, dist[i + width] + 1);
        if (x < width - 1) d = Math.min(d, dist[i + width + 1] + diagonal);
        if (x > 0) d = Math.min(d, dist[i + width - 1] + diagonal);
      }
      dist[i] = d;
    }
  }
  return dist;
}

function components(mask, width, height) {
  const label = new Int32Array(mask.length);
  const sizes = [0];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || label[start]) continue;
    const id = sizes.length;
    let size = 0;
    const stack = [start];
    label[start] = id;
    while (stack.length) {
      const p = stack.pop();
      size++;
      const x = p % width;
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
        if (q < 0 || q >= mask.length || !mask[q] || label[q]) continue;
        label[q] = id;
        stack.push(q);
      }
    }
    sizes.push(size);
  }
  return { label, sizes };
}

// Flood the outside; anything not reached is inside the silhouette, so holes (the eye of an "O") are filled.
function fillHoles(mask, width, height) {
  const outside = new Uint8Array(mask.length);
  const stack = [];
  const seed = p => { if (!mask[p] && !outside[p]) { outside[p] = 1; stack.push(p); } };
  for (let x = 0; x < width; x++) { seed(x); seed((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { seed(y * width); seed(y * width + width - 1); }
  while (stack.length) {
    const p = stack.pop();
    const x = p % width;
    for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
      if (q >= 0 && q < mask.length) seed(q);
    }
  }
  return mask.map((value, i) => (value || !outside[i] ? 1 : 0));
}

// Separable box blur (two passes ~ soft gaussian). Returns floats 0..1.
function blur(values, width, height, radius) {
  let source = Float32Array.from(values);
  if (radius < 1) return source;
  const target = new Float32Array(source.length);
  const span = 2 * radius + 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < height; y++) {
      let sum = 0;
      for (let x = -radius; x <= radius; x++) sum += source[y * width + Math.min(width - 1, Math.max(0, x))];
      for (let x = 0; x < width; x++) {
        target[y * width + x] = sum / span;
        sum += source[y * width + Math.min(width - 1, x + radius + 1)] - source[y * width + Math.max(0, x - radius)];
      }
    }
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let y = -radius; y <= radius; y++) sum += target[Math.min(height - 1, Math.max(0, y)) * width + x];
      for (let y = 0; y < height; y++) {
        source[y * width + x] = sum / span;
        sum += target[Math.min(height - 1, y + radius + 1) * width + x] - target[Math.max(0, y - radius) * width + x];
      }
    }
  }
  return source;
}

// Rounded, anti-aliased alpha (0..255) for a binary mask.
function softAlpha(mask, width, height, radius) {
  const smooth = blur(mask, width, height, radius);
  return Uint8ClampedArray.from(smooth, value => Math.round(255 * Math.min(1, Math.max(0, (value - 0.5) * 4 + 0.5))));
}

// Pure core: RGBA pixels in, silhouette layers out (all `width x height`, already padded).
export function buildCutout(data, width, height) {
  const { fg, mode } = detectForeground(data, width, height);

  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!fg[y * width + x]) continue;
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  }
  if (maxX < 0) throw new Error('No logo found in this image');

  const logoW = maxX - minX + 1;
  const logoH = maxY - minY + 1;
  const longest = Math.max(logoW, logoH);
  const faceMargin = Math.max(4, Math.round(longest * 0.035));
  const frameWidth = Math.max(3, Math.round(longest * 0.022));
  const bridgeLimit = Math.round(longest * 0.12);
  const pad = bridgeLimit + frameWidth + 6;

  const outW = logoW + pad * 2;
  const outH = logoH + pad * 2;
  const placed = new Uint8Array(outW * outH);
  const source = new Int32Array(outW * outH).fill(-1);
  for (let y = 0; y < logoH; y++) {
    for (let x = 0; x < logoW; x++) {
      const from = (minY + y) * width + minX + x;
      const to = (y + pad) * outW + x + pad;
      source[to] = from;
      placed[to] = fg[from];
    }
  }

  let mask;
  let radius = faceMargin;
  if (mode === 'rectangle') {
    // No outline to follow: a padded rectangle with softened corners.
    mask = new Uint8Array(outW * outH);
    const inset = pad - faceMargin;
    for (let y = inset; y < outH - inset; y++) for (let x = inset; x < outW - inset; x++) mask[y * outW + x] = 1;
  } else {
    const dist = distanceField(placed, outW, outH);
    // Grow until the pieces of the logo (icon + wordmark, letters) join into one lightbox body,
    // ignoring specks that are tiny next to the main shape.
    for (;;) {
      mask = fillHoles(Uint8Array.from(dist, d => (d <= radius ? 1 : 0)), outW, outH);
      const { sizes } = components(mask, outW, outH);
      const largest = Math.max(...sizes);
      const bodies = sizes.filter(size => size > largest * 0.02).length;
      if (bodies <= 1 || radius >= bridgeLimit) break;
      radius = Math.min(bridgeLimit, radius + Math.max(1, Math.round(longest * 0.015)));
    }
    // Keep only the main body.
    const { label, sizes } = components(mask, outW, outH);
    const main = sizes.indexOf(Math.max(...sizes));
    mask = mask.map((_, i) => (label[i] === main ? 1 : 0));

    const frameMask = fillHoles(Uint8Array.from(dist, d => (d <= radius + frameWidth ? 1 : 0)), outW, outH);
    return finish(data, source, mask, frameMask, outW, outH, mode, faceMargin, fg);
  }

  const rectFrame = new Uint8Array(outW * outH);
  const inset = pad - faceMargin - frameWidth;
  for (let y = inset; y < outH - inset; y++) for (let x = inset; x < outW - inset; x++) rectFrame[y * outW + x] = 1;
  return finish(data, source, mask, rectFrame, outW, outH, mode, faceMargin, fg);
}

function finish(data, source, faceMask, frameMask, outW, outH, mode, faceMargin, fg) {
  const rounding = Math.max(1, Math.round(faceMargin * 0.5));
  const face = softAlpha(faceMask, outW, outH, rounding);
  const frame = softAlpha(frameMask, outW, outH, rounding);

  // Logo pixels on the lit face; detected background becomes transparent so the logo looks printed on it.
  const art = new Uint8ClampedArray(outW * outH * 4);
  const original = mode === "background" ? fg : null;
  for (let i = 0; i < source.length; i++) {
    const from = source[i];
    if (from < 0) continue;
    art.set(data.subarray(from * 4, from * 4 + 4), i * 4);
    if (original && !original[from]) art[i * 4 + 3] = 0;
  }

  let faceArea = 0, frameArea = 0;
  for (let i = 0; i < face.length; i++) { faceArea += face[i]; frameArea += frame[i]; }

  // Crop to the frame's bounding box so the sign's aspect ratio is exact.
  let minX = outW, minY = outH, maxX = -1, maxY = -1;
  for (let y = 0; y < outH; y++) for (let x = 0; x < outW; x++) {
    if (frame[y * outW + x] < 64) continue;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const box = { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
  const crop = (src, channels) => {
    const out = new Uint8ClampedArray(box.width * box.height * channels);
    for (let y = 0; y < box.height; y++) {
      const from = ((y + box.y) * outW + box.x) * channels;
      out.set(src.subarray(from, from + box.width * channels), y * box.width * channels);
    }
    return out;
  };

  // Tight crop of just the logo (background removed) for standard and double-sided faces.
  let lx0 = outW, ly0 = outH, lx1 = -1, ly1 = -1;
  for (let y = 0; y < outH; y++) for (let x = 0; x < outW; x++) {
    if (art[(y * outW + x) * 4 + 3] < 12) continue;
    lx0 = Math.min(lx0, x); lx1 = Math.max(lx1, x); ly0 = Math.min(ly0, y); ly1 = Math.max(ly1, y);
  }
  const logoBox = { x: lx0, y: ly0, width: lx1 - lx0 + 1, height: ly1 - ly0 + 1 };
  const logo = new Uint8ClampedArray(logoBox.width * logoBox.height * 4);
  for (let y = 0; y < logoBox.height; y++) {
    const from = ((y + logoBox.y) * outW + logoBox.x) * 4;
    logo.set(art.subarray(from, from + logoBox.width * 4), y * logoBox.width * 4);
  }

  return {
    mode, width: box.width, height: box.height,
    logo, logoWidth: logoBox.width, logoHeight: logoBox.height,
    art: crop(art, 4), face: crop(face, 1), frame: crop(frame, 1),
    // Share of the bounding box covered by the lightbox, used for pricing.
    fill: Math.min(1, frameArea / 255 / (box.width * box.height)),
    faceArea: faceArea / 255,
  };
}

// ---- Browser wrapper -------------------------------------------------------

function canvasFor(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function maskToDataUrl(alpha, width, height) {
  const canvas = canvasFor(width, height);
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  for (let i = 0; i < alpha.length; i++) {
    image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = 255;
    image.data[i * 4 + 3] = alpha[i];
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

export async function traceLogo(source) {
  const image = new Image();
  image.src = source;
  await image.decode();

  const scale = Math.min(1, maxWorkingSide / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = canvasFor(width, height);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);

  const result = buildCutout(data, width, height);
  const artCanvas = canvasFor(result.width, result.height);
  artCanvas.getContext('2d').putImageData(new ImageData(result.art, result.width, result.height), 0, 0);

  const logoCanvas = canvasFor(result.logoWidth, result.logoHeight);
  logoCanvas.getContext('2d').putImageData(new ImageData(result.logo, result.logoWidth, result.logoHeight), 0, 0);

  return {
    source,
    mode: result.mode,
    logo: logoCanvas.toDataURL('image/png'),
    ratio: result.width / result.height,
    fill: Number(result.fill.toFixed(3)),
    art: artCanvas.toDataURL('image/png'),
    face: maskToDataUrl(result.face, result.width, result.height),
    frame: maskToDataUrl(result.frame, result.width, result.height),
  };
}

// A traced logo (background removed) for the artwork, whatever the lightbox type. Photos with no clear outline are left as-is.
export function tracedLogo(design, source = design.artwork, cutout = design.cutout) {
  return source && cutout?.source === source && cutout.mode !== 'rectangle' ? cutout.logo : null;
}

// The traced cutout only applies while it still matches the artwork on the design.
export function activeCutout(design) {
  return design.type === 'custom' && design.artwork && design.cutout?.source === design.artwork ? design.cutout : null;
}
