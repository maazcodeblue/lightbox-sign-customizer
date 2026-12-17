export const materials = ['Aluminum', 'Acrylic', 'Steel', 'Wood', 'Composite', 'Glass', 'Fabric', 'PVC', 'Bronze', 'Other'];
export const lighting = ['Unlit', 'Face-lit', 'Halo-lit', 'Edge-lit', 'Push-through', 'Exposed LED', 'External spotlight'];
export const mounts = ['Direct wall', 'Straight arm', 'Decorative arm', 'Ceiling hung', 'Pole mount', 'Double arm', 'Custom'];

export const types = [
  { id: 'panel', name: 'Flat panel', detail: 'Slim, solid face', material: 'Aluminum', light: 'Unlit', mount: 'Straight arm', depth: 0.25 },
  { id: 'cabinet', name: 'Lightbox', detail: 'Illuminated cabinet', material: 'Acrylic', light: 'Face-lit', mount: 'Direct wall', depth: 4 },
  { id: 'hanging', name: 'Hanging', detail: 'Suspended sign face', material: 'Wood', light: 'Unlit', mount: 'Decorative arm', depth: 1.25 },
  { id: 'dimensional', name: 'Dimensional', detail: 'Raised letters or logo', material: 'Aluminum', light: 'Halo-lit', mount: 'Double arm', depth: 2 },
  { id: 'push', name: 'Push-through', detail: 'Backlit routed letters', material: 'Aluminum', light: 'Push-through', mount: 'Direct wall', depth: 3 },
  { id: 'neon', name: 'Neon / LED', detail: 'Exposed light tubing', material: 'Acrylic', light: 'Exposed LED', mount: 'Straight arm', depth: 1 },
  { id: 'fabric', name: 'Fabric flag', detail: 'Soft projecting banner', material: 'Fabric', light: 'Unlit', mount: 'Double arm', depth: 0.125 },
  { id: 'custom', name: 'Custom build', detail: 'Specialty construction', material: 'Other', light: 'Unlit', mount: 'Custom', depth: 1 },
];

export const shapes = [
  { id: 'round', name: 'Round', locked: true },
  { id: 'square', name: 'Square', locked: true },
  { id: 'rectangle', name: 'Rectangle' },
  { id: 'oval', name: 'Oval' },
  { id: 'arch', name: 'Arch' },
  { id: 'shield', name: 'Shield' },
  { id: 'diamond', name: 'Diamond', locked: true },
  { id: 'hexagon', name: 'Hexagon' },
  { id: 'pennant', name: 'Pennant' },
  { id: 'custom', name: 'Custom cut' },
];

export const fonts = {
  Serif: 'italic 400 SIZEpx "Instrument Serif", Georgia, serif',
  Sans: '700 SIZEpx "DM Sans", Arial, sans-serif',
  Slab: 'bold SIZEpx Georgia, serif',
  Mono: 'bold SIZEpx "Courier New", monospace',
};

export const sampleFace = { title: 'Juniper', subtitle: 'COFFEE & GOODS', ink: '#234236', font: 'Serif', artwork: '', fit: 'contain' };
export const initialDesign = {
  type: 'panel', material: 'Aluminum', light: 'Unlit', mount: 'Straight arm', depth: 0.25,
  shape: 'round', width: 24, height: 24, units: 'in',
  faceColor: '#f4e7cc', frameColor: '#26352b', temperature: 'Warm', customCut: '',
  front: sampleFace, back: { ...sampleFace, title: '', subtitle: '' }, reverse: 'Match front', notes: '',
  background: 'limestone-storefront',
};

const storageKey = 'blade-sign-studio-v1';
export function loadDesign() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return saved ? { ...initialDesign, ...saved } : initialDesign;
  } catch {
    return initialDesign;
  }
}

export function saveDesign(design) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(design));
    return true;
  } catch {
    return false;
  }
}

export function dimensionLabel(inches, units) {
  return Number((inches * (units === 'mm' ? 25.4 : 1)).toFixed(3));
}

export function sizeLabel(design) {
  const { units, width, height } = design;
  return `${dimensionLabel(width, units)} × ${dimensionLabel(height, units)} ${units}`;
}
