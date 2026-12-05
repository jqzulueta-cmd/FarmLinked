import { directionsUrl } from '@/lib/directions';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Pin = { label: string; address: string };

const icon = L.divIcon({ className: '', html: '<div style="width:18px;height:18px;border-radius:50%;background:#0D3B2E;border:3px solid #22C55E;box-shadow:0 0 0 2px #0D3B2E"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
const farmIcon = L.divIcon({ className: '', html: '<div style="width:18px;height:18px;border-radius:4px;background:#22C55E;border:3px solid #0D3B2E"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });

// Photon (komoot, OpenStreetMap data) is free but fair-use: only called on user actions, never per GPS tick.
// Not Nominatim: its public server blocks Philippine traffic (HTTP 629, no CORS), so every lookup failed.
const geocode = async (q: string): Promise<[number, number] | null> => {
    const r = await fetch(`https://photon.komoot.io/api/?limit=1&bbox=116.9,4.5,126.6,21.2&q=${encodeURIComponent(q)}`); // bbox: Philippines
    const c = (await r.json()).features?.[0]?.geometry?.coordinates;
    return c ? [c[1], c[0]] : null;
};
const addressText = (p: Record<string, string | undefined>) =>
    [...new Set([[p.housenumber, p.street ?? p.name].filter(Boolean).join(' '), p.locality, p.district, p.city, p.state, p.postcode, p.country].filter(Boolean))].join(', ');
const reverse = async (lat: number, lng: number): Promise<string | null> => {
    const r = await fetch(`https://photon.komoot.io/reverse?radius=5&lat=${lat}&lon=${lng}`); // radius km: the tiny default finds nothing on farms
    const p = (await r.json()).features?.[0]?.properties;
    return p ? addressText(p) || null : null;
};

/** Live map. `onAddress` fills the delivery address; `pins` are farms (pickup). Position follows the device in real time. */
export default function LocationMap({ onAddress, onPin, onLookupFail, pins = [], initial }: { onAddress?: (a: string) => void; onPin?: (lat: number, lng: number) => void; onLookupFail?: () => void; pins?: Pin[]; initial?: { lat: number; lng: number } | null }) {
    const el = useRef<HTMLDivElement>(null);
    const map = useRef<L.Map | null>(null);
    const me = useRef<L.Marker | null>(null);
    const watch = useRef<number | null>(null);
    const lookup = useRef(0); // only the latest pin may fill the address
    const [status, setStatus] = useState('');
    const [live, setLive] = useState(false);

    const place = (lat: number, lng: number, fit = false) => {
        if (!map.current) return;
        if (!me.current) {
            me.current = L.marker([lat, lng], { icon, draggable: !!onAddress, title: 'You' }).addTo(map.current);
            me.current.on('dragend', () => {
                const p = me.current!.getLatLng();
                fill(p.lat, p.lng);
            });
        } else me.current.setLatLng([lat, lng]);
        if (fit) map.current.setView([lat, lng], 16);
    };

    const fill = async (lat: number, lng: number) => {
        onPin?.(lat, lng);
        if (!onAddress) return;
        const mine = ++lookup.current;
        try {
            const a = await reverse(lat, lng);
            if (mine !== lookup.current) return;
            if (a) return onAddress(a);
            setStatus('Pinned. Could not read the address, please type it.');
        } catch {
            if (mine !== lookup.current) return;
            setStatus('Pinned. Could not look up the address, please type it.');
        }
        onLookupFail?.();
    };

    useEffect(() => {
        if (!el.current) return;
        const m = L.map(el.current).setView([12.8797, 121.774], 5); // Philippines
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m);
        map.current = m;

        // a saved pin: show it, but keep the saved address text as it is
        if (initial) place(initial.lat, initial.lng, true);

        // tap the map to move the pin and refill the address
        if (onAddress) {
            m.on('click', (e: L.LeafletMouseEvent) => {
                place(e.latlng.lat, e.latlng.lng);
                fill(e.latlng.lat, e.latlng.lng);
            });
        }

        // farm pins (pickup)
        const bounds: L.LatLngTuple[] = [];
        pins.forEach(async (p) => {
            try {
                const c = await geocode(p.address);
                if (!c || !map.current) return;
                // DOM nodes (not an HTML string) so seller-entered text can never inject markup
                const box = document.createElement('div');
                const name = document.createElement('b');
                name.textContent = p.label;
                const addr = document.createElement('div');
                addr.textContent = p.address;
                const go = document.createElement('a');
                go.href = directionsUrl(p.address);
                go.target = '_blank';
                go.rel = 'noopener noreferrer';
                go.textContent = 'Get directions';
                box.append(name, addr, go);
                L.marker(c, { icon: farmIcon, title: p.label }).addTo(map.current).bindPopup(box);
                bounds.push(c);
                map.current.fitBounds(bounds, { maxZoom: 15, padding: [30, 30] });
            } catch {
                /* map still works without the farm pin */
            }
        });

        return () => {
            if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
            m.remove();
            map.current = null;
            me.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const locate = () => {
        if (!navigator.geolocation) return setStatus('Your browser does not support location.');
        if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
        setStatus('Finding you…');
        let first = true;
        watch.current = navigator.geolocation.watchPosition(
            (pos) => {
                const { latitude: lat, longitude: lng } = pos.coords;
                place(lat, lng, first);
                setLive(true);
                if (first) {
                    first = false;
                    setStatus('Live location on. Drag the pin or tap the map to adjust.');
                    fill(lat, lng);
                }
            },
            (err) => {
                setLive(false);
                setStatus(err.code === 1 ? 'Location permission denied. Allow it in your browser, or tap the map to pin.' : 'Could not get your location.');
            },
            { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
        );
    };

    return (
        <div className="space-y-2">
            <div ref={el} className="z-0 h-64 w-full overflow-hidden rounded-xl border" />
            {/* only where the viewer sets a location; the pickup map just shows the seller */}
            {(onAddress || onPin) && (
                <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={locate} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0D3B2E] px-4 text-sm font-semibold text-white hover:bg-[#0a2f25]">
                        <LocateFixed className="h-4 w-4" aria-hidden="true" />
                        {live ? 'Refresh my location' : 'Use my current location'}
                    </button>
                    {status && <p className="text-xs text-muted-foreground" role="status">{status}</p>}
                </div>
            )}
        </div>
    );
}
