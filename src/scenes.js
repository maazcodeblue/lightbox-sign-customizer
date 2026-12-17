// Built-in preview backgrounds: real places where lightboxes are commonly installed.
// Photos live in /public/scenes (1600x1000, Unsplash License - free for commercial use).
// position = where the sign first lands (% of the photo), zoom = starting zoom.

export const scenes = [
  { id: 'storefront', name: 'Storefront', credit: 'Unsplash', position: { x: 31, y: 34 }, zoom: 28 },
  { id: 'window', name: 'Shop window', credit: 'Unsplash', position: { x: 66, y: 8 }, zoom: 28 },
  { id: 'street', name: 'City street', credit: 'Unsplash', position: { x: 26, y: 34 }, zoom: 26 },
  { id: 'road', name: 'Roadside', credit: 'Unsplash', position: { x: 58.2, y: 70.5 }, zoom: 24 },
  { id: 'wood', name: 'Wood slats', credit: 'Unsplash', position: { x: 50, y: 48 }, zoom: 75 },
  { id: 'concrete', name: 'Concrete', credit: 'Unsplash', position: { x: 50, y: 48 }, zoom: 75 },
  { id: 'reception', name: 'Reception', credit: 'Unsplash', position: { x: 70, y: 28 }, zoom: 45 },
  { id: 'marble', name: 'Marble lobby', credit: 'Unsplash', position: { x: 22, y: 38 }, zoom: 50 },
  { id: 'living', name: 'Living room', credit: 'Unsplash', position: { x: 63.5, y: 31 }, zoom: 52 },
];

// Returns the scene in the same shape the preview already uses for a customer photo.
export function getScene(id) {
  const base = scenes.find(scene => scene.id === id);
  if (!base) return null;
  return { id, name: base.name, source: '/scenes/' + id + '.jpg', ratio: 1600 / 1000, position: base.position, zoom: base.zoom, preset: true };
}
