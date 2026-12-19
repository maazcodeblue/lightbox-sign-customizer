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

// Custom-shaped signs take their width from the customer; the height follows the logo's proportions.
export function customShapeDimensions(width, ratio) {
  return { width, height: Math.round(width / ratio * 10) / 10 };
}

export function readCustomWidth(draft, ratio) {
  const width = Number(draft.width);
  const dimensions = validDimension(width) && ratio > 0 ? customShapeDimensions(width, ratio) : null;
  return dimensions && validDimensions(dimensions.width, dimensions.height) ? dimensions : null;
}
