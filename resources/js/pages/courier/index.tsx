import AppLayout from '@/layouts/app-layout';
import { Head, router, useForm } from '@inertiajs/react';
import { MapPin, Navigation, Phone, Store } from 'lucide-react';
import { useEffect } from 'react';

type Delivery = {
    id: number;
    number: string;
    buyer: string;
    phone: string | null;
    address: string;
    maps: string;
    farm: { name: string; phone: string | null; address: string | null; note: string | null };
    items: string[];
    collect: number;
    shipped: string | null;
    delivered: string | null;
};

const peso = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
// h-11 and flex-1: thumb-sized buttons that share the row on phones
const btn = 'inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold sm:flex-none';

function Card({ d }: { d: Delivery }) {
    const done = useForm({ note: '' });
    const fail = useForm({ reason: '' });

    return (
        <section className="space-y-3 rounded-3xl border bg-white p-5 dark:bg-card">
            <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-[#0D3B2E] dark:text-[#D4F34A]">{d.number}</span>
                <span className="text-xs text-muted-foreground">Handed over {d.shipped}</span>
            </div>

            <div className="rounded-2xl bg-[#F1F6EA] p-3 text-sm dark:bg-muted/40">
                <p className="flex items-center gap-1.5 font-semibold">
                    <Store className="h-4 w-4" aria-hidden="true" /> Pick up from {d.farm.name}
                </p>
                <p className="text-muted-foreground">{d.farm.address ?? 'The farm has not set a pickup point. Call them.'}</p>
                {d.farm.note && <p className="text-muted-foreground">{d.farm.note}</p>}
            </div>

            <div className="text-sm">
                <p className="flex items-center gap-1.5 font-semibold">
                    <MapPin className="h-4 w-4" aria-hidden="true" /> Deliver to {d.buyer}
                </p>
                <p className="text-muted-foreground">{d.address}</p>
            </div>

            <div className="flex flex-wrap gap-2">
                {d.phone && (
                    <a className={btn} href={`tel:${d.phone}`}>
                        <Phone className="h-4 w-4" aria-hidden="true" /> Call buyer
                    </a>
                )}
                {d.farm.phone && (
                    <a className={btn} href={`tel:${d.farm.phone}`}>
                        <Phone className="h-4 w-4" aria-hidden="true" /> Call farm
                    </a>
                )}
                <a className={btn} href={d.maps} target="_blank" rel="noopener noreferrer">
                    <Navigation className="h-4 w-4" aria-hidden="true" /> Open in Maps
                </a>
            </div>

            <p className="text-sm text-muted-foreground">{d.items.join(', ')}</p>
            <p className={d.collect > 0 ? 'rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900' : 'text-sm text-muted-foreground'}>
                {d.collect > 0 ? `Collect ${peso(d.collect)} in cash and give it to the farm` : 'Paid online. Nothing to collect.'}
            </p>

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    if (confirm(`Mark ${d.number} as delivered?${d.collect > 0 ? ' Did you collect the cash?' : ''}`))
                        done.post(`/courier/${d.id}/delivered`, { preserveScroll: true });
                }}
                className="space-y-2"
            >
                <label className="block text-sm font-semibold" htmlFor={`note-${d.id}`}>
                    Delivery note <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                    id={`note-${d.id}`}
                    value={done.data.note}
                    onChange={(e) => done.setData('note', e.target.value)}
                    maxLength={255}
                    placeholder="e.g. Received by the buyer"
                    className="h-11 w-full rounded-xl border bg-white px-3 text-base sm:text-sm dark:bg-neutral-800"
                />
                <button type="submit" disabled={done.processing} className="h-11 w-full rounded-full bg-[#0D3B2E] text-sm font-bold text-[#D4F34A] disabled:opacity-50">
                    Mark as delivered
                </button>
            </form>

            <details className="text-sm">
                <summary className="cursor-pointer py-2 font-semibold text-red-700">Could not deliver?</summary>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (confirm(`Report ${d.number} as failed? The buyer is refunded for this part.`)) fail.post(`/courier/${d.id}/failed`, { preserveScroll: true });
                    }}
                    className="mt-2 space-y-2"
                >
                    <label className="block" htmlFor={`why-${d.id}`}>
                        What happened?
                    </label>
                    <input
                        id={`why-${d.id}`}
                        required
                        value={fail.data.reason}
                        onChange={(e) => fail.setData('reason', e.target.value)}
                        maxLength={200}
                        placeholder="e.g. Nobody at the address, phone off"
                        className="h-11 w-full rounded-xl border bg-white px-3 text-base sm:text-sm dark:bg-neutral-800"
                    />
                    {fail.errors.reason && <p className="text-red-600">{fail.errors.reason}</p>}
                    <button type="submit" disabled={fail.processing} className="h-11 w-full rounded-full border-2 border-red-700 font-bold text-red-700 disabled:opacity-50">
                        Delivery failed
                    </button>
                </form>
            </details>
        </section>
    );
}

export default function CourierDeliveries({ toDeliver, delivered }: { toDeliver: Delivery[]; delivered: Delivery[] }) {
    // new hand-overs from farms show up without a refresh
    useEffect(() => {
        const t = setInterval(() => router.reload({ only: ['toDeliver', 'delivered'] }), 15000);
        return () => clearInterval(t);
    }, []);

    return (
        <AppLayout>
            <Head title="My deliveries" />
            <div className="flex flex-col gap-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-[#0D3B2E] md:text-4xl dark:text-white">My deliveries</h1>
                    <p className="mt-1 text-muted-foreground">
                        You have {toDeliver.length} {toDeliver.length === 1 ? 'order' : 'orders'} to deliver.
                    </p>
                </div>

                {toDeliver.length === 0 ? (
                    <div className="rounded-3xl border bg-white p-10 text-center dark:bg-card">
                        <p className="text-lg font-bold text-[#0D3B2E] dark:text-white">Nothing to deliver right now</p>
                        <p className="text-sm text-muted-foreground">New deliveries appear here when a farm hands an order to you.</p>
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {toDeliver.map((d) => (
                            <Card key={d.id} d={d} />
                        ))}
                    </div>
                )}

                {delivered.length > 0 && (
                    <section>
                        <h2 className="mb-2 text-lg font-bold text-[#0D3B2E] dark:text-white">Recently delivered</h2>
                        <ul className="divide-y rounded-2xl border bg-white text-sm dark:bg-card">
                            {delivered.map((d) => (
                                <li key={d.id} className="flex flex-wrap justify-between gap-2 p-3">
                                    <span>
                                        <b className="font-mono">{d.number}</b> · {d.buyer}
                                    </span>
                                    <span className="text-muted-foreground">{d.delivered}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
