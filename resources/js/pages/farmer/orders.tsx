import { DisputeBox, SellerResponse, type DisputeInfo } from '@/components/dispute';
import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link, router } from '@inertiajs/react';
import { Check, ClipboardList, MapPin, Truck, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const breadcrumbs = [{ title: 'Incoming Orders', href: '/farmer/orders' }];

type Row = {
    id: number;
    number: string;
    placed: string;
    buyer: string | null;
    fulfillment: string;
    payment_method: string;
    status: 'pending' | 'confirmed' | 'shipped';
    payout_status: string;
    dispute: DisputeInfo | null;
    received: boolean;
    courier: { name: string; phone: string | null; note: string | null } | null;
    delivered: boolean;
    address: string | null;
    phone: string | null;
    distance_km: number | null;
    pin: { lat: number; lng: number } | null;
    gross: number;
    commission: number;
    net: number;
    items: { id: number; name: string; unit: string; quantity: number; subtotal: number }[];
};

const tabs = ['all', 'pending', 'confirmed', 'shipped'] as const;
const steps = ['pending', 'confirmed', 'shipped', 'delivered'];
const label = (s: string) => (s === 'confirmed' ? 'processing' : s); // "confirmed" in the database = accepted and being prepared
const peso = (n: number) => `₱${n.toLocaleString()}`;

function Steps({ value, last, delivered }: { value: string; last: string; delivered: boolean }) {
    const at = delivered ? 3 : steps.indexOf(value);
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            {steps.map((s, i) => (
                <span
                    key={s}
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        i <= at ? 'bg-[#0D3B2E] text-[#D4F34A]' : 'bg-muted text-muted-foreground'
                    }`}
                >
                    {s === 'shipped' ? last : label(s)}
                </span>
            ))}
        </div>
    );
}

type Courier = { id: number; name: string; phone: string | null };

export default function FarmerOrders({ orders, pickup: mine, couriers }: { orders: Row[]; pickup: { address: string | null; note: string | null }; couriers: Courier[] }) {
    const [courierFor, setCourierFor] = useState<Record<number, string>>({});
    // pick up new orders and payment changes every 15 s
    useEffect(() => {
        const t = setInterval(() => router.reload({ only: ['orders'] }), 15000);
        return () => clearInterval(t);
    }, []);
    const [tab, setTab] = useState<(typeof tabs)[number]>('all');

    const shown = tab === 'all' ? orders : orders.filter((o) => o.status === tab);
    const count = (t: string) => (t === 'all' ? orders.length : orders.filter((o) => o.status === t).length);

    const advance = (o: Row) => router.patch(`/farmer/orders/${o.id}/status`, { courier_id: courierFor[o.id] || null }, { preserveScroll: true });
    const reject = (o: Row) => {
        const reason = prompt('Why are you rejecting this order? The buyer will see this and gets a full refund.');
        if (reason?.trim()) router.patch(`/farmer/orders/${o.id}/reject`, { reason }, { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Incoming Orders" />
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-[#0D3B2E] md:text-4xl dark:text-white">Incoming Orders</h1>
                    <p className="mt-1 text-muted-foreground">Accept or reject new orders, prepare them, then mark them shipped. You are paid when the buyer confirms receipt.</p>
                </div>

                <div className="flex flex-wrap gap-2">
                    {tabs.map((t) => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => setTab(t)}
                            className={`rounded-full border px-5 py-2.5 text-sm font-semibold capitalize transition ${
                                tab === t ? 'border-[#0D3B2E] bg-[#0D3B2E] text-white' : 'bg-white text-[#0D3B2E] hover:border-[#0D3B2E]/40 dark:bg-card dark:text-white'
                            }`}
                        >
                            {label(t)} ({count(t)})
                        </button>
                    ))}
                </div>

                {shown.length === 0 && (
                    <div className="rounded-3xl border bg-white px-6 py-16 text-center dark:bg-card">
                        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#D4F34A] text-[#0D3B2E]">
                            <ClipboardList className="h-7 w-7" />
                        </span>
                        <h2 className="mt-4 text-lg font-bold text-[#0D3B2E] dark:text-white">{tab === 'all' ? 'No orders yet' : `No ${label(tab)} orders`}</h2>
                        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">Orders for your products will show up here.</p>
                        <Link href="/farmer/products" className="mt-5 inline-block rounded-full bg-[#0D3B2E] px-6 py-3 text-sm font-bold text-[#D4F34A]">
                            View my products
                        </Link>
                    </div>
                )}

                {shown.map((o) => {
                    const pickup = o.fulfillment === 'pickup';
                    const last = pickup ? 'ready for pickup' : 'shipped';
                    return (
                        <div key={o.id} className="space-y-4 rounded-3xl border bg-white p-5 dark:bg-card">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <p className="text-lg font-bold text-[#0D3B2E] dark:text-white">{o.number}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {o.buyer ?? 'Buyer'} · {o.placed} · {pickup ? 'Pickup' : 'Delivery'}
                                    </p>
                                </div>
                                <Steps value={o.status} last={last} delivered={o.received} />
                            </div>

                            <ul className="divide-y rounded-2xl bg-[#F1F6EA] px-4 text-sm dark:bg-muted/40">
                                {o.items.map((i) => (
                                    <li key={i.id} className="flex justify-between py-2.5">
                                        <span>
                                            {i.name} · {i.quantity} {unitLabel(i.unit)}
                                        </span>
                                        <span className="font-semibold">{peso(i.subtotal)}</span>
                                    </li>
                                ))}
                            </ul>

                            <div className="grid grid-cols-3 gap-3 text-sm">
                                <div>
                                    <p className="text-xs text-muted-foreground">Sale</p>
                                    <p className="font-bold">{peso(o.gross)}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">FarmLinked commission</p>
                                    <p className="font-bold">{peso(o.commission)}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">You receive</p>
                                    <p className="font-bold text-[#0D3B2E] dark:text-[#D4F34A]">{peso(o.net)}</p>
                                </div>
                            </div>

                            <p className="text-xs text-muted-foreground">
                                {o.payment_method === 'online'
                                    ? o.payout_status === 'released'
                                        ? `${peso(o.net)} was released to you (FarmLinked kept ${peso(o.commission)} commission).`
                                        : `Paid. FarmLinked holds ${peso(o.net)} for you and releases it when the buyer confirms receipt.`
                                    : `Buyer pays you in cash. You owe FarmLinked the ${peso(o.commission)} commission.`}
                            </p>

                            {pickup && (
                                <div className="flex gap-3 rounded-2xl border border-[#0D3B2E]/30 bg-[#D4F34A]/20 p-3 text-sm">
                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0D3B2E] dark:text-[#D4F34A]" aria-hidden="true" />
                                    {mine.address ? (
                                        <span>
                                            <span className="block font-semibold">Buyer picks up at your meet-up point</span>
                                            <span className="block text-muted-foreground">{mine.address}</span>
                                            {mine.note && <span className="block text-muted-foreground">{mine.note}</span>}
                                        </span>
                                    ) : (
                                        <span>
                                            You have not set a pickup location yet.{' '}
                                            <Link href="/farmer" className="font-semibold text-[#0D3B2E] underline dark:text-[#D4F34A]">
                                                Set it on your dashboard
                                            </Link>
                                        </span>
                                    )}
                                </div>
                            )}

                            {!pickup && o.distance_km !== null && (
                                <p className="text-xs text-muted-foreground">
                                    Buyer pinned their location {o.distance_km} km from your farm (straight line).{' '}
                                    {o.pin && (
                                        <a
                                            href={`https://www.openstreetmap.org/?mlat=${o.pin.lat}&mlon=${o.pin.lng}#map=17/${o.pin.lat}/${o.pin.lng}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="font-semibold underline"
                                        >
                                            View pin
                                        </a>
                                    )}
                                </p>
                            )}
                            {o.address && !pickup ? (
                                <p className="rounded-2xl border p-3 text-sm">
                                    {o.address}
                                    {o.phone ? ` · ${o.phone}` : ''}
                                </p>
                            ) : o.phone && pickup ? (
                                <p className="rounded-2xl border p-3 text-sm">Buyer phone: {o.phone}</p>
                            ) : (
                                <p className="text-xs text-muted-foreground">Buyer's address and phone are shown after you accept.</p>
                            )}

                            {o.dispute && (
                                <DisputeBox d={o.dispute}>{o.dispute.status === 'open' && <SellerResponse id={o.dispute.id} />}</DisputeBox>
                            )}
                            {o.payout_status === 'refunded' && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">This order was refunded to the buyer. No payment is due to you.</p>}

                            {o.payout_status !== 'refunded' && o.status === 'pending' && (
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => advance(o)}
                                        className="inline-flex items-center gap-2 rounded-full bg-[#0D3B2E] px-6 py-3 text-sm font-bold text-[#D4F34A] transition hover:bg-[#0a2f25]"
                                    >
                                        <Check className="h-4 w-4" /> Accept order
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => reject(o)}
                                        className="inline-flex items-center gap-2 rounded-full border-2 border-red-700 px-6 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-50"
                                    >
                                        <X className="h-4 w-4" /> Reject and refund
                                    </button>
                                </div>
                            )}
                            {o.courier && (
                                <p className="flex flex-wrap items-center gap-2 rounded-2xl border p-3 text-sm">
                                    <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    {o.delivered ? 'Delivered by courier ' : 'With courier '}
                                    <b>{o.courier.name}</b>
                                    {o.courier.phone && <a href={`tel:${o.courier.phone}`} className="underline">{o.courier.phone}</a>}
                                    {o.courier.note && <span className="w-full text-muted-foreground">Courier note: {o.courier.note}</span>}
                                </p>
                            )}
                            {/* still on the way: swap the courier (e.g. they were suspended) or take it back */}
                            {o.payout_status !== 'refunded' && o.status === 'shipped' && !pickup && !o.delivered && !o.received && (
                                <div className="flex flex-wrap items-center gap-2 text-sm">
                                    <label htmlFor={`swap-${o.id}`}>Change who delivers it:</label>
                                    <select
                                        id={`swap-${o.id}`}
                                        value={courierFor[o.id] ?? ''}
                                        onChange={(e) => setCourierFor({ ...courierFor, [o.id]: e.target.value })}
                                        className="h-10 rounded-full border bg-white px-3 dark:bg-neutral-800"
                                    >
                                        <option value="">I will deliver it myself</option>
                                        {couriers.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                Courier: {c.name}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        onClick={() => router.patch(`/farmer/orders/${o.id}/courier`, { courier_id: courierFor[o.id] || null }, { preserveScroll: true })}
                                        className="h-10 rounded-full border-2 border-[#0D3B2E] px-4 font-semibold text-[#0D3B2E] dark:border-[#D4F34A] dark:text-[#D4F34A]"
                                    >
                                        Save
                                    </button>
                                </div>
                            )}
                            {o.payout_status !== 'refunded' && o.status === 'confirmed' && !pickup && (
                                <label className="flex flex-wrap items-center gap-2 text-sm">
                                    Who delivers it?
                                    <select
                                        value={courierFor[o.id] ?? ''}
                                        onChange={(e) => setCourierFor({ ...courierFor, [o.id]: e.target.value })}
                                        className="h-10 rounded-full border bg-white px-3 dark:bg-neutral-800"
                                    >
                                        <option value="">I will deliver it myself</option>
                                        {couriers.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                Courier: {c.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            {o.payout_status !== 'refunded' && o.status === 'confirmed' && (
                                <button
                                    type="button"
                                    onClick={() => advance(o)}
                                    className="inline-flex items-center gap-2 rounded-full bg-[#D4F34A] px-6 py-3 text-sm font-bold text-[#0D3B2E] transition hover:brightness-95"
                                >
                                    <Truck className="h-4 w-4" /> {pickup ? 'Mark ready for pickup' : courierFor[o.id] ? 'Hand to courier' : 'Mark as shipped'}
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>
        </AppLayout>
    );
}