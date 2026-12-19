import { presetDimensions, presetWidths, validDimensions } from './dimensions.js';

const basePriceCents = {
  round: { 18: 16900, 24: 21900, 30: 28900, 36: 36900 },
  rectangle: { 18: 15900, 24: 20900, 30: 27900, 36: 34900 },
  square: { 18: 17900, 24: 22900, 30: 29900, 36: 37900 },
};

const finishPriceCents = {
  black: 0,
  silver: 2500,
  bronze: 4000,
};

// Standard is a single-sided cabinet. Double sided adds a second lit face (+45% of the cabinet).
// Custom shaped is cut to the logo outline: priced on the covered area plus a routing/setup charge.
const doubleSidedMultiplier = 1.45;
const customSetupCents = 7500;
const customRateMultiplier = 1.2;
const minimumBaseCents = 9900;

function basePriceForArea(shape, area) {
  const bands = presetWidths.map(width => {
    const { height } = presetDimensions(shape, width);
    return { area: width * height, cents: basePriceCents[shape][width] };
  });
  const next = bands.findIndex(band => band.area >= area);
  const upperIndex = next === -1 ? bands.length - 1 : Math.max(1, next);
  const [lower, upper] = [bands[upperIndex - 1], bands[upperIndex]];
  const cents = lower.cents + (area - lower.area) * (upper.cents - lower.cents) / (upper.area - lower.area);
  return Math.max(minimumBaseCents, Math.round(cents / 100) * 100);
}

// Replace this provider with the pricing API while keeping the amount in cents.
export async function getLightboxPrice({ type = 'standard', shape, width, height, finish, fill = 1 }) {
  const frame = finishPriceCents[finish];
  if (!['standard', 'custom', 'double'].includes(type) || !Object.hasOwn(basePriceCents, shape)
    || !Number.isInteger(frame) || !validDimensions(width, height) || !(fill > 0 && fill <= 1)) {
    throw new Error('Price unavailable for this configuration');
  }

  let base;
  if (type === 'custom') {
    // Custom bodies are priced like a rectangle covering only the lit area.
    base = Math.round(basePriceForArea('rectangle', width * height * Math.max(.4, fill)) * customRateMultiplier / 100) * 100 + customSetupCents;
  } else {
    base = basePriceForArea(shape, width * height);
    if (type === 'double') base = Math.round(base * doubleSidedMultiplier / 100) * 100;
  }

  const amountInCents = base + frame;
  if (!Number.isSafeInteger(amountInCents)) throw new Error('Price unavailable for this size');

  return { amountInCents, currency: 'USD' };
}
