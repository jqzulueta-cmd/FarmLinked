import type { PickupPoint } from '@/components/pickup-points';
import PageHeader from '@/components/page-header';
import ProgressSteps from '@/components/progress-steps';
import AppLayout from '@/layouts/app-layout';
import { orderStatus } from '@/lib/order-status';
import { unitLabel } from '@/lib/units';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { CircleAlert, MapPin, MessageCircle, Package, ReceiptText } from 'lucide-react';
import { useState } from 'react';
import ShowOlder from '@/components/show-older';

const breadcrumbs = [{ title: 'Orders & Receipts', href: '/orders' }];

type Order = {
    id: number;
    number: string;
    placed: string;
    total: number;
    total_kg: number;
    fulfillment: string;
    pickup_points: PickupPoint[];
    status: string;
    delivered: boolean;
    refund: string | null;
    payment_method: string;
    payment_status: string;
    to_confirm: boolean;
    can_help: boolean;
    harvest: string | null;
    items: {
        id: number;
        seller_id: number;
        seller: string;
        name: string;
        unit: string;
        quantity: number;
        subtotal: number;
        photo: string | null;
        refunded: boolean;
        product_id: number | null;
        reviewed: boolean;
        can_review: boolean;
    }[];
};

type Summary = { total: number; orders: number; farmers: number };

const fmt = (n: number) => Math.round(n * 100) / 100;

// every order sits in exactly one of these (besides "All")
const bucket = (o: Order) =>
    o.status === 'cancelled' || o.refund === 'Refunded' ? 'cancelled' : o.delivered ? 'delivered' : o.harvest && o.status !== 'shipped' ? 'preorder' : 'progress';

const TABS = [
    { key: 'all', label: 'All', empty: 'No orders yet.' },
    { key: 'progress', label: 'In progress', empty: 'No orders in progress.' },
    { key: 'preorder', label: 'Pre-orders', empty: 'No pre-orders waiting for harvest.' },
    { key: 'delivered', label: 'Delivered', empty: 'No delivered orders yet.' },
    { key: 'cancelled', label: 'Cancelled', empty: 'No cancelled orders.' },
];

const paymentText = (o: Order) => {
    if (o.payment_status === 'refunded') return 'Refunded';
    if (o.status === 'cancelled' || o.payment_status === 'cancelled') return 'Not charged';
    if (o.payment_method === 'cod') return o.fulfillment === 'pickup' ? 'Pay at pickup' : 'Cash on delivery';
    if (o.payment_status === 'paid') return 'Paid online';
    return 'Not paid yet';
};

const statusOf = (o: Order) =>
    orderStatus({
        cancelled: bucket(o) === 'cancelled',
        delivered: o.delivered,
        unpaid: o.payment_method === 'online' && o.payment_status === 'awaiting_payment',
        status: o.status,
        pickup: o.fulfillment === 'pickup',
        preorder: !!o.harvest,
    });

function OrderCard({ order: o }: { order: Order }) {
    const [busy, setBusy] = useState(false);
    const status = statusOf(o);
    const group = bucket(o);
    const done = group === 'delivered' || group === 'cancelled';
    const receipt = `/orders/${o.id}/confirmation`;
    const sellers = [...new Map(o.items.map((i) => [i.seller_id, i.seller])).entries()];
    const main = 'rounded-full bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#0D3B2E] hover:brightness-95 disabled:opacity-60';
    const small = 'inline-flex items-center gap-1.5 py-2 text-sm font-semibold hover:underline';
    // one main button, picked by what the buyer needs to do next
    const next =
        o.status !== 'cancelled' && o.payment_method === 'online' && o.payment_status === 'awaiting_payment' ? 'Pay now' : done ? null : o.to_confirm ? 'Confirm receipt' : 'Track order';

    return (
        <article aria-label={`Order ${o.number}`} className="fl-panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-[#F3FCF4] px-4 py-3 sm:px-5 dark:bg-white/5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h2 className="font-bold">{o.number}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${status.tone}`}>{status.text}</span>
                    {o.refund === 'Partly refunded' && <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">Partly refunded</span>}
                    <span className="text-xs text-muted-foreground">{o.placed}</span>
                </div>
                <p className="text-lg font-bold">₱{o.total.toLocaleString()}</p>
            </div>

            {!done && (
                <ProgressSteps
                    steps={['Placed', 'Confirmed', o.fulfillment === 'pickup' ? 'Ready for pickup' : 'Shipped', o.fulfillment === 'pickup' ? 'Picked up' : 'Delivered']}
                    at={o.status === 'shipped' ? 2 : o.status === 'confirmed' ? 1 : 0}
                />
            )}

            <ul className="divide-y px-4 sm:px-5">
                {o.items.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 py-3">
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E6EFE1] dark:bg-neutral-800">
                            {i.photo ? <img src={i.photo} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Package className="h-5 w-5 text-muted-foreground" aria-hidden="true" />}
                        </span>
                        <div className="min-w-0 flex-1 text-sm">
                            <p className="font-bold">{i.name}</p>
                            <p className="text-muted-foreground">
                                {i.quantity} {unitLabel(i.unit)} · {i.seller}
                                {i.refunded && <span className="font-semibold text-red-700"> · Refunded</span>}
                            </p>
                            {i.can_review && i.product_id && !i.refunded && (
                                <p>
                                    {i.reviewed ? (
                                        <span className="font-semibold text-green-700">Reviewed</span>
                                    ) : (
                                        <Link href={`/products/${i.product_id}#reviews-h`} className="font-semibold underline">
                                            Write a review
                                        </Link>
                                    )}
                                </p>
                            )}
                        </div>
                        <p className="shrink-0 text-sm font-bold">₱{i.subtotal.toLocaleString()}</p>
                    </li>
                ))}
            </ul>

            <div className="space-y-1 border-t px-4 py-3 text-sm text-muted-foreground sm:px-5">
                <p>
                    {o.fulfillment === 'pickup' ? 'Pickup' : 'Delivery'} · {fmt(o.total_kg)} kg · {paymentText(o)}
                    {!done && o.harvest && ` · Harvest on ${o.harvest}`}
                </p>
                {!done &&
                    o.pickup_points.map((p) => (
                        <p key={p.seller} className="flex items-start gap-1.5">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            {p.seller}: {p.address ?? 'meet-up not set yet'}
                            {p.note ? ` (${p.note})` : ''}
                        </p>
                    ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t px-4 py-3 sm:px-5">
                {next ? (
                    <Link href={receipt} className={main}>
                        {next}
                    </Link>
                ) : (
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => router.post(`/orders/${o.id}/buy-again`, {}, { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) })}
                        className={main}
                    >
                        {busy ? 'Adding…' : 'Buy again'}
                    </button>
                )}
                <span className="flex flex-wrap items-center gap-x-5 sm:ml-auto">
                    {sellers.map(([id, name]) => (
                        <Link key={id} href={`/messages?with=${id}`} className={small}>
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            {sellers.length > 1 ? `Contact ${name}` : 'Contact farmer'}
                        </Link>
                    ))}
                    {o.can_help && (
                        <Link href={`${receipt}?help=1`} className={small}>
                            <CircleAlert className="h-4 w-4" aria-hidden="true" />
                            Cancel or report
                        </Link>
                    )}
                    <Link href={receipt} className={small}>
                        <ReceiptText className="h-4 w-4" aria-hidden="true" />
                        Receipt
                    </Link>
                </span>
            </div>
        </article>
    );
}

export default function Orders({ orders, older, summary }: { orders: Order[]; older: number | null; summary: Summary }) {
    const [tab, setTab] = useState('all');
    const { errors } = usePage().props as { errors?: Record<string, string> };
    const list = orders.filter((o) => tab === 'all' || bucket(o) === tab);
    const stats = [
        { label: 'Total ordered', value: `₱${summary.total.toLocaleString()}` },
        { label: 'Orders', value: summary.orders },
        { label: 'Farmers bought from', value: summary.farmers },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Orders & Receipts" />
            <div className="flex flex-col gap-5">
                <PageHeader title="Orders & Receipts" subtitle="Track your orders, view receipts and buy again." />

                {errors?.buy_again && (
                    <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
                        {errors.buy_again}
                    </p>
                )}

                {orders.length === 0 ? (
                    <div className="fl-panel p-10 text-center">
                        <p className="text-sm text-muted-foreground">You have no orders yet.</p>
                        <Link href="/dashboard" className="mt-4 inline-block rounded-full bg-[#22C55E] px-6 py-2.5 text-sm font-bold text-[#0D3B2E]">
                            Browse products
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="flex gap-2 overflow-x-auto pb-1">
                            {TABS.map((t) => (
                                <button key={t.key} type="button" aria-pressed={tab === t.key} onClick={() => setTab(t.key)} className="fl-chip shrink-0">
                                    {t.label} ({t.key === 'all' ? orders.length : orders.filter((o) => bucket(o) === t.key).length})
                                </button>
                            ))}
                        </div>

                        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
                            <div className="flex flex-col gap-5">
                                {list.length === 0 && <p className="fl-panel p-8 text-center text-sm text-muted-foreground">{TABS.find((t) => t.key === tab)?.empty}</p>}
                                {list.map((o) => (
                                    <OrderCard key={o.id} order={o} />
                                ))}
                                <ShowOlder older={older} />
                            </div>

                            <aside aria-label="Order help and summary" className="flex flex-col gap-5 lg:self-start">
                                <section className="fl-panel p-4">
                                    <h2 className="font-bold">Your summary</h2>
                                    <dl className="mt-2 divide-y">
                                        {stats.map((s) => (
                                            <div key={s.label} className="flex items-center justify-between gap-3 py-2 text-sm">
                                                <dt className="text-muted-foreground">{s.label}</dt>
                                                <dd className="font-bold">{s.value}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                    <p className="text-xs text-muted-foreground">Cancelled and refunded items are not counted.</p>
                                </section>
                                <section className="fl-panel space-y-2 p-4">
                                    <h2 className="font-bold">Need help?</h2>
                                    <p className="text-sm text-muted-foreground">Use “Cancel or report” on the order that has the problem.</p>
                                    <Link href="/cancellations-refunds" className="block rounded-full border-2 border-[#0D3B2E] px-4 py-2 text-center text-sm font-bold dark:border-[#22C55E]">
                                        See my reports
                                    </Link>
                                </section>
                            </aside>
                        </div>
                    </>
                )}
            </div>
        </AppLayout>
    );
}
