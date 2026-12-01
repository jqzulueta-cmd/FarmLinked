// Stop number boxes from taking endless digits. The server checks the same limits.

/** Is this typed value allowed: not above max and no more than `decimals` digits after the point? */
export const fits = (v: string, max: number, decimals = 2) => v === '' || (Number(v) <= max && (v.split('.')[1]?.length ?? 0) <= decimals);

/** Philippine mobile number: digits only, at most 11. */
export const phoneDigits = (v: string) => v.replace(/\D/g, '').slice(0, 11);
