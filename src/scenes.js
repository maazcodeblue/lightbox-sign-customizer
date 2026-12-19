// Built-in preview backgrounds. The storefront is the main scene; customers can add their own photo as the last option.
// Photos live in /public/scenes. position = where the sign first lands (% of the photo), zoom = starting zoom.

export const scenes = [
  { id: 'storefront', name: 'Storefront', ratio: 1344 / 756, position: { x: 50, y: 30 }, zoom: 30 },
  // Hangs from the iron bracket: chain lengths (% of sign height) follow the slope of the rod.
  { id: 'hanging', name: 'Hanging sign', ratio: 1344 / 756, position: { x: 38, y: 32.6 }, zoom: 33, hang: { left: 15, right: 26 } },
  // A pole-mounted pylon sign against the evening sky, the way the studio mocks up lightboxes for roadside businesses.
  { id: 'pole-sign', name: 'Pole sign', ratio: 1344 / 756, position: { x: 50, y: 36 }, zoom: 100 },
];

// Returns the scene in the same shape the preview already uses for a customer photo.
export function getScene(id) {
  const base = scenes.find(scene => scene.id === id);
  if (!base) return null;
  return { id, name: base.name, source: '/scenes/' + id + '.jpg', ratio: base.ratio, position: base.position, zoom: base.zoom, hang: base.hang, preset: true };
}
