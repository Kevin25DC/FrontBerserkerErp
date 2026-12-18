/**
 * Calendario de cuotas cuando se fija la fecha de la PRIMERA cuota.
 * Es la MISMA regla de la API (api/app/services/schedule.py → quota_dates_from_first);
 * aquí solo sirve para mostrar las fechas antes de guardar.
 */

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const parse = (s: string) => s.split('-').map(Number) as [number, number, number];

function addMonths(first: string, n: number) {
  const [y, m, d] = parse(first);
  const total = m - 1 + n;
  const yy = y + Math.floor(total / 12);
  const mm = ((total % 12) + 12) % 12;
  return iso(yy, mm, Math.min(d, lastDay(yy, mm)));
}

function addDays(s: string, n: number) {
  const [y, m, d] = parse(s);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return iso(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
}

const daysBetween = (a: string, b: string) => {
  const [y1, m1, d1] = parse(a);
  const [y2, m2, d2] = parse(b);
  return (Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000;
};

export function quotaDatesFromFirst(first: string, count: number, frequency: string): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(first) || count <= 0) return [];
  const freq = frequency.toLowerCase();
  if (freq.startsWith('seman')) return Array.from({ length: count }, (_, i) => addDays(first, 7 * i));
  if (!freq.startsWith('quinc')) return Array.from({ length: count }, (_, i) => addMonths(first, i));

  const [y, m, d] = parse(first);
  const endOfMonth = d === lastDay(y, m - 1);
  let low = d <= 15 ? d : d - 15;
  if (endOfMonth || low >= 15) low = 15;
  const out = [first];
  let yy = y;
  let mm = m - 1;
  while (out.length < count) {
    const eom = lastDay(yy, mm);
    const cuts = [iso(yy, mm, Math.min(low, eom)), low === 15 ? iso(yy, mm, eom) : iso(yy, mm, Math.min(low + 15, eom))];
    for (const c of cuts) {
      const prev = out[out.length - 1];
      if (c > prev && daysBetween(prev, c) >= 7 && out.length < count) out.push(c);
    }
    mm += 1;
    if (mm === 12) { mm = 0; yy += 1; }
  }
  return out;
}
