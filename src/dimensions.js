export const presetWidths = [18, 24, 30, 36];

export function presetDimensions(shape, width) {
  return { width, height: shape === 'rectangle' ? Math.round(width * .65) : width };
}

export function validDimension(value) {
  return Number.isFinite(value) && value > 0;
}

export function validDimensions(width, height) {
  return validDimension(width) && validDimension(height)
    && validDimension(width * height) && validDimension(width / height);
}

export function readCustomDimensions(shape, draft) {
  const width = Number(draft.width);
  const height = shape === 'rectangle' ? Number(draft.height) : width;
  return validDimensions(width, height) ? { width, height } : null;
}

// Custom-shaped signs are sized by their longest side; the other side follows the logo's proportions.
export function customShapeDimensions(longest, ratio) {
  const round = value => Math.round(value * 10) / 10;
  return ratio >= 1 ? { width: longest, height: round(longest / ratio) } : { width: round(longest * ratio), height: longest };
}

export function readCustomLongest(draft, ratio) {
  const longest = Number(draft.width);
  return validDimension(longest) && ratio > 0 ? customShapeDimensions(longest, ratio) : null;
}
