// Opens Google Maps directions from the person's current location (origin is left out on purpose).
export const directionsUrl = (address: string) =>
    `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${encodeURIComponent(address)}`;
