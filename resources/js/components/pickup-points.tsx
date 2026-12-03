import LocationMap from '@/components/location-map';
import { directionsUrl } from '@/lib/directions';
import { MapPin, Navigation } from 'lucide-react';

export type PickupPoint = { seller: string; address: string | null; note: string | null };

/** Map + one card per seller showing where and when to meet for pickup. */
export default function PickupPoints({ points, map = true }: { points: PickupPoint[]; map?: boolean }) {
    return (
        <div className="space-y-3">
            {map && <LocationMap pins={points.filter((p) => p.address).map((p) => ({ label: p.seller, address: p.address! }))} />}
            <ul className="space-y-2">
                {points.map((p) => (
                    <li key={p.seller} className="flex gap-3 rounded-xl border p-3 text-sm">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0D3B2E] dark:text-[#22C55E]" aria-hidden="true" />
                        <span>
                            <span className="block font-semibold">{p.seller}</span>
                            {p.address ? (
                                <>
                                    <span className="block text-muted-foreground">Meet-up: {p.address}</span>
                                    {p.note && <span className="block text-muted-foreground">{p.note}</span>}
                                    <a
                                        href={directionsUrl(p.address)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-xs font-bold hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                    >
                                        <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                                        Get directions
                                    </a>
                                </>
                            ) : (
                                <span className="block text-muted-foreground">This seller has not set a pickup point yet. Message them to agree on one.</span>
                            )}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
