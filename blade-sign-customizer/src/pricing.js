// Sample pricing in USD cents. Replace with the pricing API while keeping the amount in cents.
const typeCents = { panel: 0, cabinet: 18000, hanging: 4000, dimensional: 22000, push: 26000, neon: 30000, fabric: -3000, custom: 40000 };
const materialCents = { Aluminum: 0, Acrylic: 3000, Steel: 4000, Wood: 5000, Composite: 2000, Glass: 12000, Fabric: -2000, PVC: -1500, Bronze: 20000, Other: 5000 };
const lightCents = { Unlit: 0, 'Face-lit': 14000, 'Halo-lit': 16000, 'Edge-lit': 12000, 'Push-through': 18000, 'Exposed LED': 15000, 'External spotlight': 6000 };
const mountCents = { 'Direct wall': 0, 'Straight arm': 4500, 'Decorative arm': 9500, 'Ceiling hung': 6000, 'Pole mount': 8000, 'Double arm': 12000, Custom: 15000 };

export function getBladePrice({ type, material, light, mount, width, height, depth }) {
  const area = width * height;
  const cents = 9000 + area * 22 + depth * 600 + (typeCents[type] ?? 0) + (materialCents[material] ?? 0) + (lightCents[light] ?? 0) + (mountCents[mount] ?? 0);
  return Math.max(0, Math.round(cents / 100) * 100);
}

export function formatPrice(cents) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}
