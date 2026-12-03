/** Same rule as app/Support/Delivery.php: the farther the buyer, the more kilos a delivery needs. The server checks again. */
export type Drop = { from: string; kg: number; minKg: number; stepKm: number; lat: number | null; lng: number | null };

/** Straight-line (haversine) distance in km. */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const rad = (d: number) => (d * Math.PI) / 180;
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export const needKg = (minKg: number, stepKm: number, km: number) => Math.round(minKg * Math.max(1, Math.ceil(km / Math.max(1, stepKm))) * 100) / 100;

/** Delivery fee for one seller's part, whole pesos. Same formula as Delivery::fee() in app/Support/Delivery.php; the server charges its own result. */
export const deliveryFee = (km: number, rates: { fee_base: number; fee_per_km: number }) => Math.round(rates.fee_base + rates.fee_per_km * km);
