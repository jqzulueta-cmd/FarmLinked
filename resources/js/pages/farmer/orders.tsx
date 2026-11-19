import { DisputeBox, SellerResponse, type DisputeInfo } from '@/components/dispute';
import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link, router } from '@inertiajs/react';
import { Check, ClipboardList, MapPin, Truck } from 'lucide-react';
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
    address: string | null;
    phone: string | null;
    gross: number;
    commission: number;
    net: number;
    items: { id: number; name: string; unit: string; quantity: number; subtotal: number }[];
};

const tabs = ['all', 'pending', 'confirmed', 'shipped'] as const;
const steps = ['pending', 'confirmed', 'shipped'];
const peso = (n: number) => `₱${n.toLocaleString()}`;

function Steps({ value, last }: { value: string; last: string }) {
    const at = steps.indexOf(value);
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            {steps.map((s, i) => (
                <span
                    key={s}
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        i <= at ? 'bg-[#0D3B2E] text-[#D4F34A]' : 'bg-muted text-muted-foreground'
                    }`}
                >
                    {s === 'shipped' ? last : s}
                </span>
            ))}
        </div>
    );
}

export default function FarmerOrders({ orders, pickup: mine }: { orders: Row[]; pickup: { address: string | null; note: string | null } }) {
    // pick up new orders and payment changes every 15 s
    useEffect(() => {
        const t = setInterval(() => router.reload({ only: ['orders'] }), 15000);
        return () => clearInterval(t);
    }, []);
    const [tab, setTab] = useState<(typeof tabs)[number]>('all');

    const shown = tab === 'all' ? orders : orders.filter((o) => o.status === tab);
    const count = (t: string) => (t === 'all' ? orders.length : orders.filter((o) => o.status === t).length);

    const advance = (o: Row) => router.patch(`/farmer/orders/${o.id}/status`, {}, { preserveScroll: true });

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Incoming Orders" />
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-[#0D3B2E] md:text-4xl dark:text-white">Incoming Orders</h1>
                    <p className="mt-1 text-muted-foreground">Accept orders, then mark them shipped. FarmLinked sees every step.</p>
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
                            {t} ({count(t)})
                        </button>
                    ))}
                </div>

                {shown.length === 0 && (
                    <div className="rounded-3xl border bg-white px-6 py-16 text-center dark:bg-card">
                        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#D4F34A] text-[#0D3B2E]">
                            <ClipboardList className="h-7 w-7" />
                        </span>
                        <h2 className="mt-4 text-lg font-bold text-[#0D3B2E] dark:text-white">{tab === 'all' ? 'No orders yet' : `No ${tab} orders`}</h2>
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
                                <Steps value={o.status} last={last} />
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
                                    ? o.received
                                        ? `Received by the buyer. ${peso(o.net)} was paid to you (FarmLinked kept ${peso(o.commission)} commission).`
                                        : `Paid: ${peso(o.net)} was sent to you (FarmLinked kept ${peso(o.commission)} commission). Start preparing the order.`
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
                                <button
                                    type="button"
                                    onClick={() => advance(o)}
                                    className="inline-flex items-center gap-2 rounded-full bg-[#0D3B2E] px-6 py-3 text-sm font-bold text-[#D4F34A] transition hover:bg-[#0a2f25]"
                                >
                                    <Check className="h-4 w-4" /> Accept order
                                </button>
                            )}
                            {o.payout_status !== 'refunded' && o.status === 'confirmed' && (
                                <button
                                    type="button"
                                    onClick={() => advance(o)}
                                    className="inline-flex items-center gap-2 rounded-full bg-[#D4F34A] px-6 py-3 text-sm font-bold text-[#0D3B2E] transition hover:brightness-95"
                                >
                                    <Truck className="h-4 w-4" /> {pickup ? 'Mark ready for pickup' : 'Mark as shipped'}
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>
        </AppLayout>
    );
}