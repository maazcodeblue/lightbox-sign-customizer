// Built-in preview backgrounds. The storefront is the main scene; customers can add their own photo as the last option.
// Photos live in /public/scenes. position = where the sign first lands (% of the photo), zoom = starting zoom.

export const scenes = [
  { id: 'storefront', name: 'Storefront', ratio: 1344 / 756, position: { x: 50, y: 30 }, zoom: 30 },
  // Hangs from the iron bracket: chain lengths (% of sign height) follow the slope of the rod.
  { id: 'hanging', name: 'Hanging sign', ratio: 1344 / 756, position: { x: 38, y: 32.6 }, zoom: 33, hang: { left: 15, right: 26 } },
  // Real roadside photos (CC BY 2.0, credited in the picker). The customer's sign is placed over each photo's own sign.
  { id: 'roadside-dusk', name: 'Roadside dusk', ratio: 1023 / 685, position: { x: 30, y: 28 }, zoom: 70,
    credit: { author: 'Erin', title: 'Untitled', url: 'https://www.flickr.com/photos/erinnkling/4945270339/', license: 'CC BY 2.0' } },
  { id: 'twilight-pole', name: 'Twilight pole sign', ratio: 768 / 576, position: { x: 48, y: 48.5 }, zoom: 100,
    credit: { author: 'Michael Lawton', title: 'Gas Station Sign Sunset', url: 'https://www.flickr.com/photos/mikethemountain/4866676118/', license: 'CC BY 2.0' } },
  { id: 'street-pole', name: 'Street pole sign', ratio: 1024 / 768, position: { x: 53, y: 28 }, zoom: 60,
    credit: { author: 'jwsnell', title: 'new store pole sign 4', url: 'https://www.flickr.com/photos/jwsnell/31553445554/', license: 'CC BY 2.0' } },
];

// Returns the scene in the same shape the preview already uses for a customer photo.
export function getScene(id) {
  const base = scenes.find(scene => scene.id === id);
  if (!base) return null;
  return { id, name: base.name, source: '/scenes/' + id + '.jpg', ratio: base.ratio, position: base.position, zoom: base.zoom, hang: base.hang, credit: base.credit, preset: true };
}
