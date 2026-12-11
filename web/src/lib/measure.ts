const MEASURE = /^([\d.]+)\s*(cm|mm|kg|g|in)$/i;

export function formatSize(value: string): string {
  const match = MEASURE.exec(value.trim());

  return match ? `${match[1]} ${match[2]}` : value;
}
