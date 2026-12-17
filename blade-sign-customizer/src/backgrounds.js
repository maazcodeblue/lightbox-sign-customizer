const url = (id, suffix = '') => `${import.meta.env.BASE_URL}scenes/${id}${suffix}.webp`;

export const backgrounds = [
  { id: 'limestone-storefront', name: 'Limestone shop' },
  { id: 'brick-storefront', name: 'Red brick' },
  { id: 'concrete-storefront', name: 'Modern concrete' },
  { id: 'market-arcade', name: 'Market arcade' },
].map(background => ({ ...background, source: url(background.id), thumbnail: url(background.id, '-thumb') }));

// Keep a decoded copy of each built-in image so switching scenes doesn't re-decode it.
const cache = new Map();

export function decodedBackground(src) {
  return cache.get(src)?.image;
}

export function loadBackground(src, priority = 'auto') {
  const cached = cache.get(src);
  if (cached) return cached;
  const image = new Image();
  image.fetchPriority = priority;
  const entry = { image: null, ready: null };
  image.src = src;
  entry.ready = image.decode().then(() => {
    entry.image = image;
    return image;
  }).catch(error => {
    cache.delete(src);
    throw error;
  });
  cache.set(src, entry);
  return entry;
}
