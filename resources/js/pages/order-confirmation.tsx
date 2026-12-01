import PickupPoints, { type PickupPoint } from '@/components/pickup-points';
import { DisputeBox, ReportProblem, type DisputeInfo } from '@/components/dispute';
import PrintReceipt from '@/components/print-receipt';
import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Check, MessageCircle, Printer, Store, Truck } from 'lucide-react';
import { useEffect } from 'react';
import type { FormEvent } from 'react';

type Order = {
    id: number;
    number: string;
    total: number;
    total_kg: number;
    fulfillment: string;
    address: string;
    pickup_points: PickupPoint[];
    phone: string;
    status: string;
    payment_method: string;
    payment_status: string;
    payment_reference: string | null;
    placed: string;
    items: {
        id: number;
        seller_id: number;
        seller: string;
        seller_status: string;
        seller_received: boolean;
        courier: { name: string; phone: string | null; delivered: boolean; note: string | null } | null;
        seller_refunded: boolean;
        can_report: boolean;
        dispute: DisputeInfo | null;
        product_id: number | null;
        reviewed: boolean;
        name: string;
        unit: string;
        quantity: number;
        kg: number;
        unit_price: number;
        subtotal: number;
    }[];
    buyer: string;
    can_cancel: boolean;
    reasons: Record<string, string>;
};

const fmt = (n: number) => Math.round(n * 100) / 100;

const channels = [
    { value: 'gcash', title: 'GCash' },
    { value: 'card', title: 'Credit / debit card' },
    { value: 'bank', title: 'Bank transfer' },
];

function PaymentBox({ order }: { order: Order }) {
    const form = useForm({ channel: 'gcash' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/orders/${order.id}/pay`, { preserveScroll: true });
    };

    if (order.payment_method === 'cod') {
        return (
            <div className="space-y-1 rounded-2xl border p-4 text-sm">
                <h2 className="font-semibold">Payment: cash</h2>
                <p className="text-muted-foreground">
                    {order.fulfillment === 'pickup'
                        ? 'Please prepare the exact amount. You pay the farmer when you pick up.'
                        : 'Please prepare the exact amount. You pay when the order arrives.'}
                </p>
            </div>
        );
    }

    if (order.payment_status === 'paid') {
        return (
            <div className="space-y-1 rounded-2xl border border-green-300 bg-green-50 p-4 text-sm text-green-800">
                <h2 className="font-semibold">Payment successful</h2>
                <p>
                    Reference {order.payment_reference}. The seller has been paid and can start preparing your order.
                </p>
            </div>
        );
    }

    return (
        <form onSubmit={submit} className="space-y-3 rounded-2xl border p-4 text-sm">
            <div>
                <h2 className="font-semibold">Pay ₱{order.total.toLocaleString()} now</h2>
                <p className="text-xs text-muted-foreground">Demo mode: no real money is charged. Your payment is confirmed instantly.</p>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
                {channels.map((c) => {
                    const on = form.data.channel === c.value;
                    return (
                        <label
                            key={c.value}
                            className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 ${
                                on ? 'border-[#0D3B2E] bg-[#D4F34A]/40 dark:bg-[#D4F34A]/10' : 'hover:bg-neutral-50 dark:hover:bg-neutral-800'
                            }`}
                        >
                            <input type="radio" name="channel" value={c.value} checked={on} onChange={() => form.setData('channel', c.value)} />
                            <span className="font-semibold">{c.title}</span>
                        </label>
                    );
                })}
            </div>

            <button type="submit" disabled={form.processing} className="w-full rounded-full bg-[#0D3B2E] py-3 text-sm font-bold text-white disabled:opacity-60">
                {form.processing ? 'Processing payment...' : `Pay ₱${order.total.toLocaleString()}`}
            </button>
        </form>
    );
}

export default function OrderConfirmation({ order }: { order: Order }) {
    const breadcrumbs = [{ title: 'Order confirmation', href: '#' }];
    const isPickup = order.fulfillment === 'pickup';
    // one block per seller, in the order they first appear
    const sellers = order.items.reduce<{ id: number; name: string; status: string; received: boolean; refunded: boolean; canReport: boolean; dispute: DisputeInfo | null; courier: Order['items'][number]['courier']; items: Order['items'] }[]>((acc, i) => {
        const group = acc.find((s) => s.id === i.seller_id);
        if (group) group.items.push(i);
        else acc.push({ id: i.seller_id, name: i.seller, status: i.seller_status, received: i.seller_received, refunded: i.seller_refunded, canReport: i.can_report, dispute: i.dispute, courier: i.courier, items: [i] });
        return acc;
    }, []);
    const statusText = (s: string) => (s === 'shipped' ? (isPickup ? 'Ready for pickup' : 'Shipped') : s === 'confirmed' ? 'Accepted' : 'Waiting for seller');
    const canConfirm = sellers.some((s) => s.status === 'shipped' && !s.received && !s.refunded);

    // real-time-ish: pick up seller accept/ship and payout changes every 15 s
    useEffect(() => {
        const t = setInterval(() => router.reload({ only: ['order'] }), 15000);
        return () => clearInterval(t);
    }, []);

    const confirmReceived = () => {
        if (confirm('Confirm you received your order?')) {
            router.post(`/orders/${order.id}/received`, {}, { preserveScroll: true });
        }
    };
    const online = order.payment_method === 'online';
    const steps = (s: { status: string; received: boolean }) => [
        { label: online ? 'Paid' : 'Order placed', done: true },
        { label: 'Accepted', done: s.status !== 'pending' },
        { label: isPickup ? 'Ready for pickup' : 'Shipped', done: s.status === 'shipped' },
        { label: 'Received', done: s.received },
    ];
    const chip: Record<string, string> = {
        pending: 'bg-amber-100 text-amber-800',
        confirmed: 'bg-sky-100 text-sky-800',
        shipped: 'bg-green-100 text-green-800',
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Order confirmed" />
            <PrintReceipt order={order} />
            <div className="mx-auto w-full max-w-2xl space-y-4 p-4 print:hidden">
                <div className="rounded-2xl bg-[#0D3B2E] p-6 text-white">
                    <h1 className="text-xl font-bold">Order placed!</h1>
                    <p className="text-sm text-white/80">
                        Order {order.number} · {order.placed}
                    </p>
                </div>

                <PaymentBox order={order} />

                <div className="space-y-4 rounded-2xl border p-4">
                    <h2 className="font-semibold">Items</h2>
                    {sellers.map((s) => (
                        <div key={s.id} className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#D4F34A]/30 px-3 py-2 text-sm dark:bg-[#D4F34A]/10">
                                <span className="flex items-center gap-2 font-semibold">
                                    <Store className="h-4 w-4" aria-hidden="true" /> Sold by {s.name}
                                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${s.refunded ? 'bg-red-100 text-red-800' : chip[s.status]}`}>{s.refunded ? 'Refunded' : s.received ? 'Received' : statusText(s.status)}</span>
                                </span>
                                <Link href={`/messages?with=${s.id}`} className="inline-flex items-center gap-1 text-xs font-bold text-[#0D3B2E] underline print:hidden dark:text-[#D4F34A]">
                                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> Message seller
                                </Link>
                            </div>
                            {s.courier && !s.refunded && (
                                <p className="flex flex-wrap items-center gap-1.5 px-1 text-xs">
                                    <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                                    {s.courier.delivered ? 'Delivered by courier' : 'On the way with courier'} <b>{s.courier.name}</b>
                                    {s.courier.phone && !s.courier.delivered && (
                                        <a href={'tel:' + s.courier.phone} className="underline print:hidden">{s.courier.phone}</a>
                                    )}
                                    {s.courier.note && <span className="w-full text-muted-foreground">Courier note: {s.courier.note}</span>}
                                </p>
                            )}
                            <ol className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs print:hidden">
                                {steps(s).map((st) => (
                                    <li key={st.label} className={`inline-flex items-center gap-1 ${st.done ? 'font-semibold text-green-700 dark:text-green-400' : 'text-muted-foreground'}`}>
                                        <span className={`flex h-4 w-4 items-center justify-center rounded-full ${st.done ? 'bg-green-600 text-white' : 'border'}`}>
                                            {st.done && <Check className="h-3 w-3" aria-hidden="true" />}
                                        </span>
                                        {st.label}
                                    </li>
                                ))}
                            </ol>
                            <ul className="space-y-1 text-sm">
                                {s.items.map((i) => (
                                    <li key={i.id} className="flex justify-between gap-2">
                                        <span>
                                            {i.name} · {i.quantity} {unitLabel(i.unit)} ({fmt(i.kg)} kg)
                                            {s.received && i.product_id && (
                                                <>
                                                    {' · '}
                                                    {i.reviewed ? (
                                                        <span className="text-green-700">Rated</span>
                                                    ) : (
                                                        <Link href={`/products/${i.product_id}#reviews-h`} className="font-semibold text-[#0D3B2E] underline print:hidden dark:text-[#D4F34A]">
                                                            Rate this seller
                                                        </Link>
                                                    )}
                                                </>
                                            )}
                                        </span>
                                        <span className="font-semibold">₱{i.subtotal.toLocaleString()}</span>
                                    </li>
                                ))}
                            </ul>
                            <p className="flex justify-between border-t border-dashed pt-1.5 text-xs text-muted-foreground">
                                <span>{s.name} subtotal</span>
                                <span className="font-semibold text-foreground">₱{s.items.reduce((sum, i) => sum + i.subtotal, 0).toLocaleString()}</span>
                            </p>
                            {s.dispute && <DisputeBox d={s.dispute} />}
                            {s.canReport && <ReportProblem orderId={order.id} sellerId={s.id} reasons={order.reasons} />}
                        </div>
                    ))}
                    <div className="flex justify-between border-t pt-3">
                        <span className="text-sm text-muted-foreground">Total ({fmt(order.total_kg)} kg)</span>
                        <span className="text-xl font-bold">₱{order.total.toLocaleString()}</span>
                    </div>
                </div>

                {isPickup && (
                    <div className="space-y-3 rounded-2xl border p-4">
                        <h2 className="font-semibold">Where to pick up</h2>
                        <PickupPoints points={order.pickup_points} />
                    </div>
                )}

                <div className="space-y-1 rounded-2xl border p-4 text-sm">
                    <p>
                        <span className="text-muted-foreground">Method:</span> {isPickup ? 'Pickup at the seller’s meet-up point' : 'Delivery'}
                    </p>
                    {!isPickup && (
                        <p>
                            <span className="text-muted-foreground">Deliver to:</span> {order.address}
                        </p>
                    )}
                    <p>
                        <span className="text-muted-foreground">Phone:</span> {order.phone}
                    </p>
                    <p>
                        <span className="text-muted-foreground">Order status:</span> {order.status}
                    </p>
                </div>

                {canConfirm && (
                    <div className="space-y-2 rounded-2xl border-2 border-[#0D3B2E] bg-[#D4F34A]/30 p-4 print:hidden dark:border-[#D4F34A]">
                        <p className="text-sm font-semibold">Your order is ready</p>
                        <p className="text-xs text-muted-foreground">
                            Tap below once you have it. This completes the order, releases your held payment to the seller, and lets you rate them.
                        </p>
                        <button type="button" onClick={confirmReceived} className="h-11 w-full rounded-full bg-[#0D3B2E] text-sm font-bold text-[#D4F34A] hover:bg-[#0a2f25]">
                            I received my order
                        </button>
                    </div>
                )}

                {order.can_cancel && (
                    <button
                        type="button"
                        onClick={() => confirm('Cancel this order? ' + (online ? 'You will be refunded in full.' : '')) && router.post(`/orders/${order.id}/cancel`, {}, { preserveScroll: true })}
                        className="h-11 w-full rounded-full border-2 border-red-300 text-sm font-bold text-red-700 print:hidden"
                    >
                        Cancel order {online ? '(full refund)' : ''}
                    </button>
                )}

                <div className="flex flex-wrap gap-2 print:hidden">
                    <Link href="/orders" className="flex-1 rounded-full bg-[#D4F34A] py-3 text-center text-sm font-bold text-[#0D3B2E]">
                        View orders
                    </Link>
                    <button type="button" onClick={() => window.print()} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border py-3 text-sm font-semibold">
                        <Printer className="h-4 w-4" aria-hidden="true" />
                        Print / save receipt
                    </button>
                    <Link href="/dashboard" className="flex-1 rounded-full border py-3 text-center text-sm font-semibold">
                        Keep shopping
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}