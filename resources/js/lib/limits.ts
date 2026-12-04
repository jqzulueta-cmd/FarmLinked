// Stop number boxes from taking endless digits. The server checks the same limits.

/** Is this typed value allowed: not above max and no more than `decimals` digits after the point? */
export const fits = (v: string, max: number, decimals = 2) => v === '' || (Number(v) <= max && (v.split('.')[1]?.length ?? 0) <= decimals);

/** Philippine mobile number: digits only, at most 11. */
export const phoneDigits = (v: string) => v.replace(/\D/g, '').slice(0, 11);

/** "000160" becomes "160" and "00.5" becomes "0.5"; "0" and "0.5" stay as they are. */
export const noLeadingZeros = (v: string) => v.replace(/^0+(?=\d)/, '');

/**
 * Number boxes keep zeros typed in front ("000160"). Clean every number box on the whole site in one place:
 * this runs in the capture phase, before React's onChange reads the value, so each form gets the clean number.
 */
export function cleanNumberInputs() {
    // number boxes still take e, E, + and - (1e5, -3); prices, stock and counts are never negative or exponents
    document.addEventListener(
        'keydown',
        (e) => {
            const el = e.target;
            if (!(el instanceof HTMLInputElement) || el.type !== 'number') return;
            if ('eE+-'.includes(e.key) || (e.key === '.' && el.step === '1')) e.preventDefault();
        },
        true,
    );
    document.addEventListener(
        'input',
        (e) => {
            const el = e.target;
            if (!(el instanceof HTMLInputElement) || el.type !== 'number') return;
            const clean = noLeadingZeros(el.value.replace('-', '')); // a pasted "-5" becomes "5"
            if (clean !== el.value) el.value = clean;
        },
        true,
    );
}
