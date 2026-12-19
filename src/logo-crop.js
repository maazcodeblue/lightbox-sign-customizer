// Helpers for pulling just the logo out of a photo such as a storefront shot.

async function load(source) {
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
}

// True when the upload looks like a photograph or scene (many colours, busy edges) instead of a logo
// on a plain or transparent background.
export async function looksLikePhoto(source) {
  const image = await load(source);
  const side = 96;
  const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(8, Math.round(image.naturalWidth * scale));
  const height = Math.max(8, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);

  const at = (x, y) => (y * width + x) * 4;
  const corners = [at(0, 0), at(width - 1, 0), at(0, height - 1), at(width - 1, height - 1)];
  if (corners.some(i => data[i + 3] < 200)) return false;

  const bins = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const key = (data[i] >> 4) << 8 | (data[i + 1] >> 4) << 4 | data[i + 2] >> 4;
    bins.set(key, (bins.get(key) || 0) + 1);
  }
  const total = width * height;
  let major = 0;
  for (const count of bins.values()) if (count >= total * .003) major++;

  // Share of border pixels that match the most common border colour.
  const border = [];
  for (let x = 0; x < width; x++) border.push(at(x, 0), at(x, height - 1));
  for (let y = 0; y < height; y++) border.push(at(0, y), at(width - 1, y));
  const counts = new Map();
  for (const i of border) {
    const key = (data[i] >> 5) << 6 | (data[i + 1] >> 5) << 3 | data[i + 2] >> 5;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const uniform = Math.max(...counts.values()) / border.length;

  return major > 60 || (major > 40 && uniform < .6);
}

// Crops the chosen region (fractions of the image) to its own PNG, at the original resolution.
export async function cropImage(source, box) {
  const image = await load(source);
  const sx = Math.round(box.x * image.naturalWidth);
  const sy = Math.round(box.y * image.naturalHeight);
  const sw = Math.max(1, Math.round(box.width * image.naturalWidth));
  const sh = Math.max(1, Math.round(box.height * image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  canvas.getContext('2d').drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh);
  return canvas.toDataURL('image/png');
}
