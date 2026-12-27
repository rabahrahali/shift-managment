/**
 * Background of a grid cell that may span several days (a leave band).
 * Each day keeps its own column colour, so a selected or holiday column stays whole across the band.
 */
export function spanFill(days: string[], colBg: (d: string) => string, date: string, span: number) {
  if (span === 1) return { bgcolor: colBg(date) };
  const from = days.indexOf(date);
  const cols = days.slice(from, from + span).map(colBg);
  if (cols.every((c) => c === 'transparent')) return { bgcolor: 'transparent' };
  const stops = cols.map((c, i) => `${c} ${(i / span) * 100}% ${((i + 1) / span) * 100}%`);
  return { background: `linear-gradient(to right, ${stops.join(', ')})` };
}
