// Keep legacy names at the UI boundary, not in global subcategory normalization.
export const canonicalHowToCategory = (value: string): string => {
  const key = value.toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return ['how-to', 'how-to-style', 'how-to-and-style'].includes(key) ? 'how-to-style' : value;
};