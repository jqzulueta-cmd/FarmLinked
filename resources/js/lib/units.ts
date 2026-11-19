export const unitLabel = (u: string) => (u === 'liter' ? 'L' : u);

const TIERS = [
  { maxKm: 10, minKg: 5 },
  { maxKm: 30, minKg: 10 },
  { maxKm: 50, minKg: 20 },
  { maxKm: 100, minKg: 30 },
  { maxKm: 150, minKg: 40 },
  { maxKm: 200, minKg: 50 },
  { maxKm: 250, minKg: 75 },
  { maxKm: 300, minKg: 100 },
  { maxKm: 400, minKg: 125 },
  { maxKm: 500, minKg: 150 },
  { maxKm: 600, minKg: 175 },
  { maxKm: Infinity, minKg: 200 },
];

export const requiredKg = (km: number) =>
  TIERS.find((t) => km <= t.maxKm)!.minKg;