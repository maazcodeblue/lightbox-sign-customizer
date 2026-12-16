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

function basePriceForArea(shape, area) {
  const bands = presetWidths.map(width => {
    const { height } = presetDimensions(shape, width);
    return { area: width * height, cents: basePriceCents[shape][width] };
  });
  const next = bands.findIndex(band => band.area >= area);
  const upperIndex = next === -1 ? bands.length - 1 : Math.max(1, next);
  const [lower, upper] = [bands[upperIndex - 1], bands[upperIndex]];
  const cents = lower.cents + (area - lower.area) * (upper.cents - lower.cents) / (upper.area - lower.area);
  return Math.round(cents / 100) * 100;
}

// Replace this provider with the pricing API while keeping the amount in cents.
export async function getLightboxPrice({ shape, width, height, finish }) {
  const frame = finishPriceCents[finish];
  if (!Object.hasOwn(basePriceCents, shape) || !Number.isInteger(frame) || !validDimensions(width, height)) {
    throw new Error('Price unavailable for this configuration');
  }

  const amountInCents = basePriceForArea(shape, width * height) + frame;
  if (!Number.isSafeInteger(amountInCents)) throw new Error('Price unavailable for this size');

  return { amountInCents, currency: 'USD' };
}
