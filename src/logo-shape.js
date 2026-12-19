// Turns an uploaded logo into a custom-shaped lightbox: finds the logo's silhouette
// (from transparency, or by removing a plain background), grows it into a lit face
// plus a frame ring, and returns three same-size images (art, face mask, frame mask).

// The outline is traced at this size; the artwork itself is rendered from the original image at up to maxArtSide.
const maxWorkingSide = 1100;
const maxArtSide = 2600;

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

  if (border.filter(near).length / border.length < 0.7) {
    // Busy background (a photo, a gradient, a glow): pick out the ink instead of a background colour.
    return detectInk(data, width, height) || { fg: new Uint8Array(total).fill(1), mode: 'rectangle' };
  }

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
  return { fg, mode: 'background', key };
}

function luminance(data, total) {
  const lum = new Float32Array(total);
  for (let i = 0; i < total; i++) lum[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  return lum;
}

// Three-way brightness split (ink / background / highlight) so the ink threshold adapts to the image.
function brightnessSplit(lum) {
  const histogram = new Float64Array(256);
  for (const value of lum) histogram[Math.min(255, Math.round(value))]++;
  const quantile = share => {
    let sum = 0;
    for (let bin = 0; bin < 256; bin++) { sum += histogram[bin]; if (sum >= lum.length * share) return bin; }
    return 255;
  };
  let centers = [quantile(0.05), quantile(0.5), quantile(0.95)];
  for (let round = 0; round < 16; round++) {
    const sums = [0, 0, 0];
    const counts = [0, 0, 0];
    for (let bin = 0; bin < 256; bin++) {
      let best = 0;
      for (let c = 1; c < 3; c++) if (Math.abs(bin - centers[c]) < Math.abs(bin - centers[best])) best = c;
      sums[best] += bin * histogram[bin];
      counts[best] += histogram[bin];
    }
    centers = centers.map((center, c) => (counts[c] ? sums[c] / counts[c] : center));
  }
  return { dark: (centers[0] + centers[1]) / 2, light: (centers[1] + centers[2]) / 2 };
}

// Whole pieces of ink that float inside the picture (not cropped by its edge): the logo, not the room around it.
function inkPieces(mask, width, height) {
  const { label, sizes } = components(mask, width, height);
  const touchesEdge = new Uint8Array(sizes.length);
  for (let x = 0; x < width; x++) { touchesEdge[label[x]] = 1; touchesEdge[label[(height - 1) * width + x]] = 1; }
  for (let y = 0; y < height; y++) { touchesEdge[label[y * width]] = 1; touchesEdge[label[y * width + width - 1]] = 1; }
  let largest = 0;
  for (let id = 1; id < sizes.length; id++) if (!touchesEdge[id]) largest = Math.max(largest, sizes[id]);
  if (!largest) return null;
  const keep = id => id > 0 && !touchesEdge[id] && sizes[id] >= largest * 0.02;
  const fg = new Uint8Array(mask.length);
  let area = 0;
  for (let i = 0; i < fg.length; i++) if (keep(label[i])) { fg[i] = 1; area++; }
  return area >= mask.length * 0.003 && area <= mask.length * 0.6 ? fg : null;
}

function detectInk(data, width, height) {
  const total = width * height;
  const lum = luminance(data, total);
  const split = brightnessSplit(lum);

  // Try dark ink and light ink; the logo is whichever covers more of the picture.
  const candidates = [];
  for (const dark of [true, false]) {
    const threshold = dark ? split.dark : split.light;
    const fg = inkPieces(Uint8Array.from(lum, value => ((dark ? value < threshold : value > threshold) ? 1 : 0)), width, height);
    if (fg) candidates.push({ dark, threshold, fg, area: fg.reduce((sum, v) => sum + v, 0) });
  }
  if (!candidates.length) return null;
  candidates.sort((x, y) => y.area - x.area);
  const { dark, threshold, fg } = candidates[0];

  const reach = distanceField(fg, width, height);

  // Light lettering usually sits on a dark panel with a dark outline of its own: keep that rim, with the original pixels.
  let solid = false;
  if (!dark) {
    let sum = 0;
    let count = 0;
    for (let i = 0; i < total; i++) if (reach[i] > 2 && reach[i] <= 8) { sum += lum[i]; count++; }
    solid = count > 0 && sum / count < 110;
  }
  const margin = solid ? Math.max(6, Math.round(Math.max(width, height) * .012)) : 3;
  const region = Uint8Array.from(reach, d => (d <= margin ? 1 : 0));
  return { fg, mode: 'ink', ink: { dark, threshold, region, solid } };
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
  const { fg, mode, key, ink } = detectForeground(data, width, height);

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
  for (let y = 0; y < logoH; y++) {
    for (let x = 0; x < logoW; x++) {
      const from = (minY + y) * width + minX + x;
      const to = (y + pad) * outW + x + pad;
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
    return finish(mask, frameMask, outW, outH, mode, faceMargin, { key, ink, pad, logo: { x: minX, y: minY, width: logoW, height: logoH } });
  }

  const rectFrame = new Uint8Array(outW * outH);
  const inset = pad - faceMargin - frameWidth;
  for (let y = inset; y < outH - inset; y++) for (let x = inset; x < outW - inset; x++) rectFrame[y * outW + x] = 1;
  return finish(mask, rectFrame, outW, outH, mode, faceMargin, { key, ink, pad, logo: { x: minX, y: minY, width: logoW, height: logoH } });
}

function finish(faceMask, frameMask, outW, outH, mode, faceMargin, extra) {
  const rounding = Math.max(1, Math.round(faceMargin * 0.4));
  const face = softAlpha(faceMask, outW, outH, rounding);
  const frame = softAlpha(frameMask, outW, outH, rounding);

  let faceArea = 0, frameArea = 0;
  for (let i = 0; i < face.length; i++) { faceArea += face[i]; frameArea += frame[i]; }

  // Crop to the frame's bounding box so the sign's aspect ratio is exact.
  let minX = outW, minY = outH, maxX = -1, maxY = -1;
  for (let y = 0; y < outH; y++) for (let x = 0; x < outW; x++) {
    if (frame[y * outW + x] < 64) continue;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const box = { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
  const crop = src => {
    const out = new Uint8ClampedArray(box.width * box.height);
    for (let y = 0; y < box.height; y++) {
      const from = (y + box.y) * outW + box.x;
      out.set(src.subarray(from, from + box.width), y * box.width);
    }
    return out;
  };

  return {
    mode, width: box.width, height: box.height,
    face: crop(face), frame: crop(frame),
    // Where the logo sits inside the cropped box, and where it comes from in the traced image (both in working pixels).
    logoRect: { x: extra.pad - box.x, y: extra.pad - box.y, width: extra.logo.width, height: extra.logo.height },
    logoSource: extra.logo,
    key: extra.key || null,
    ink: extra.ink || null,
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

// Makes the plain background colour transparent with a soft edge, at full resolution, so lettering stays crisp.
function keyOutBackground(context, width, height, key) {
  const image = context.getImageData(0, 0, width, height);
  const { data } = image;
  const low = 24;
  const high = 70;
  for (let i = 0; i < data.length; i += 4) {
    const distance = Math.hypot(data[i] - key[0], data[i + 1] - key[1], data[i + 2] - key[2]);
    if (distance >= high) continue;
    data[i + 3] = distance <= low ? 0 : Math.round(data[i + 3] * (distance - low) / (high - low));
  }
  context.putImageData(image, 0, 0);
}

// Keeps only the ink: pixels near the logo that are dark (or light) enough become opaque, everything else
// (wall, glow, hand) becomes transparent so the light shows through the lightbox face.
function keepInk(context, canvas, ink, { image, place, from, artScale }) {
  const region = canvasFor(image.width, image.height);
  const regionContext = region.getContext('2d');
  const regionData = regionContext.createImageData(image.width, image.height);
  for (let i = 0; i < ink.region.length; i++) regionData.data[i * 4 + 3] = ink.region[i] ? 255 : 0;
  regionContext.putImageData(regionData, 0, 0);

  const image2 = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image2;
  const low = ink.threshold * 0.75;
  const high = ink.threshold * 1.25;
  for (let i = 0; i < data.length && !ink.solid; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const amount = ink.dark ? (high - lum) / (high - low) : (lum - low) / (high - low);
    data[i + 3] = Math.round(data[i + 3] * Math.min(1, Math.max(0, amount)));
  }
  context.putImageData(image2, 0, 0);

  const mask = canvasFor(canvas.width, canvas.height);
  mask.getContext('2d').drawImage(
    region, from.x, from.y, from.width, from.height,
    place.x * artScale, place.y * artScale, place.width * artScale, place.height * artScale,
  );
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(mask, 0, 0);
  context.globalCompositeOperation = 'source-over';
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

  // Render the artwork from the original image, as sharp as the upload allows.
  const sourcePerWork = image.naturalWidth / width;
  const artScale = Math.max(1, Math.min(sourcePerWork, maxArtSide / Math.max(result.width, result.height)));
  const artCanvas = canvasFor(Math.round(result.width * artScale), Math.round(result.height * artScale));
  const artContext = artCanvas.getContext('2d', { willReadFrequently: true });
  artContext.imageSmoothingQuality = 'high';
  const { logoRect: place, logoSource: from } = result;
  artContext.drawImage(
    image, from.x * sourcePerWork, from.y * sourcePerWork, from.width * sourcePerWork, from.height * sourcePerWork,
    place.x * artScale, place.y * artScale, place.width * artScale, place.height * artScale,
  );
  if (result.mode === 'background' && result.key) keyOutBackground(artContext, artCanvas.width, artCanvas.height, result.key);
  if (result.mode === 'ink') keepInk(artContext, artCanvas, result.ink, { image: { width, height }, place, from, artScale });

  const logoCanvas = canvasFor(Math.round(place.width * artScale), Math.round(place.height * artScale));
  logoCanvas.getContext('2d').drawImage(
    artCanvas, place.x * artScale, place.y * artScale, place.width * artScale, place.height * artScale,
    0, 0, logoCanvas.width, logoCanvas.height,
  );

  return {
    source,
    mode: result.mode,
    ratio: result.width / result.height,
    fill: Number(result.fill.toFixed(3)),
    art: artCanvas.toDataURL('image/png'),
    logo: logoCanvas.toDataURL('image/png'),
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
