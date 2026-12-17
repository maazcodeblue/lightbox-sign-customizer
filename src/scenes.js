// Built-in preview backgrounds. The storefront is the main scene; customers can add their own photo as the last option.
// Photos live in /public/scenes. position = where the sign first lands (% of the photo), zoom = starting zoom.

export const scenes = [
  { id: 'storefront', name: 'Storefront', ratio: 1344 / 756, position: { x: 50, y: 30 }, zoom: 30 },
];

// Returns the scene in the same shape the preview already uses for a customer photo.
export function getScene(id) {
  const base = scenes.find(scene => scene.id === id);
  if (!base) return null;
  return { id, name: base.name, source: '/scenes/' + id + '.jpg', ratio: base.ratio, position: base.position, zoom: base.zoom, preset: true };
}
