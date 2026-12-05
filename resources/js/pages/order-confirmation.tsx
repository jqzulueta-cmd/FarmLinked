import { confirmAsk } from '@/lib/ask';
import PickupPoints, { type PickupPoint } from '@/components/pickup-points';
import { PhotoView } from '@/components/photo-view';
import { CancelRequest, DisputeBox, ReportProblem, type DisputeInfo } from '@/components/dispute';
import PrintReceipt from '@/components/print-receipt';
import AppLayout from '@/layouts/app-layout';
import { orderStatus } from '@/lib/order-status';
import { unitLabel } from '@/lib/units';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Check, MessageCircle, Printer, ShoppingCart, Store, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

type Order = {
    id: number;
    number: string;
    total: number;
    delivery_fee: number;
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
        courier: { name: string; phone: string | null; delivered: boolean; note: string | null; payout_id: number; rating: number | null } | null;
        delivery_photo: string | null;
        seller_refunded: boolean;
        can_report: boolean;
        can_request_cancel: boolean;
        cancel_state: 'pending' | 'declined' | null;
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

/** 1-5 stars for the courier, once the buyer confirmed receipt; read-only after that. */
function RateCourier({ payoutId, name, rating }: { payoutId: number; name: string; rating: number | null }) {
    const [busy, setBusy] = useState(false);
    const rate = (n: number) => router.post(`/payouts/${payoutId}/courier-rating`, { rating: n }, { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) });

    return (
        <div className="flex flex-wrap items-center gap-2 px-1 text-xs print:hidden" role="group" aria-label={`Rate courier ${name}`}>
            <span className="text-muted-foreground">{rating ? `You rated ${name}` : `How was the delivery by ${name}?`}</span>
            {[1, 2, 3, 4, 5].map((n) => (
                <button
                    key={n}
                    type="button"
                    disabled={busy || rating !== null}
                    onClick={() => rate(n)}
                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    className={`text-lg leading-none transition disabled:cursor-default ${(rating ?? 0) >= n ? 'text-amber-500' : 'text-neutral-300 hover:text-amber-400 dark:text-neutral-600'}`}
                >
                    ★
                </button>
            ))}
        </div>
    );
}

const channels = [
    { value: 'gcash', title: 'GCash' },
    { value: 'maya', title: 'Maya' },
    { value: 'card', title: 'Credit / debit card' },
    { value: 'bank', title: 'Bank transfer' },
];

function PaymentBox({ order }: { order: Order }) {
    const form = useForm({ channel: 'gcash' });
    // the sandbox failed or was cancelled; kept in state so the live refresh does not wipe the message
    const [payError] = useState((usePage().props.errors as Record<string, string>)?.payment);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/orders/${order.id}/pay`, { preserveScroll: true });
    };

    if (order.payment_status === 'refunded') {
        return (
            <div className="space-y-1 fl-panel border-green-300 bg-green-50 p-4 text-sm text-green-800">
                <h2 className="font-semibold">Refunded</h2>
                <p>Your payment of ₱{order.total.toLocaleString()} was refunded. Nothing to pay.</p>
            </div>
        );
    }
    // cancelled or fully refunded cash orders: nothing left to pay
    if (order.status === 'cancelled' || order.payment_status === 'cancelled') return null;

    if (order.payment_method === 'cod') {
        return (
            <div className="space-y-1 fl-panel p-4 text-sm">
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
            <div className="space-y-1 fl-panel border-green-300 bg-green-50 p-4 text-sm text-green-800">
                <h2 className="font-semibold">Payment successful</h2>
                <p>
                    Reference {order.payment_reference}. The seller has been paid and can start preparing your order.
                </p>
            </div>
        );
    }

    return (
        <form onSubmit={submit} className="space-y-3 fl-panel p-4 text-sm">
            <div>
                <h2 className="font-semibold">Pay ₱{order.total.toLocaleString()} now</h2>
                <p className="text-xs text-muted-foreground">You go to the FarmLinked Pay sandbox to confirm. No real money is charged.</p>
                {payError && <p role="alert" className="mt-1 text-xs font-semibold text-red-600">{payError}</p>}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
                {channels.map((c) => {
                    const on = form.data.channel === c.value;
                    return (
                        <label
                            key={c.value}
                            className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 ${
                                on ? 'border-[#0D3B2E] bg-[#22C55E]/40 dark:bg-[#22C55E]/10' : 'hover:bg-neutral-50 dark:hover:bg-neutral-800'
                            }`}
                        >
                            <input type="radio" name="channel" value={c.value} checked={on} onChange={() => form.setData('channel', c.value)} />
                            <span className="font-semibold">{c.title}</span>
                        </label>
                    );
                })}
            </div>

            <button type="submit" disabled={form.processing} className="w-full rounded-full bg-[#0D3B2E] py-3 text-sm font-bold text-white disabled:opacity-60">
                {form.processing ? 'Opening FarmLinked Pay...' : `Pay ₱${order.total.toLocaleString()}`}
            </button>
        </form>
    );
}

export default function OrderConfirmation({ order, justPlaced }: { order: Order; justPlaced?: boolean }) {
    const breadcrumbs = [{ title: 'Order details', href: '#' }];
    const isPickup = order.fulfillment === 'pickup';
    // one block per seller, in the order they first appear
    const sellers = order.items.reduce<{ id: number; name: string; status: string; received: boolean; refunded: boolean; canReport: boolean; dispute: DisputeInfo | null; courier: Order['items'][number]['courier']; items: Order['items'] }[]>((acc, i) => {
        const group = acc.find((s) => s.id === i.seller_id);
        if (group) group.items.push(i);
        else acc.push({ id: i.seller_id, name: i.seller, status: i.seller_status, received: i.seller_received, refunded: i.seller_refunded, canReport: i.can_report, dispute: i.dispute, courier: i.courier, items: [i] });
        return acc;
    }, []);
    const statusText = (s: string) => (s === 'shipped' ? (isPickup ? 'Ready for pickup' : 'Shipped') : s === 'confirmed' ? 'Accepted' : 'Waiting for seller');
    // refunded parts do not hold the order back from counting as delivered
    const live = sellers.filter((s) => !s.refunded);
    const status = orderStatus({
        cancelled: order.status === 'cancelled' || live.length === 0,
        delivered: live.length > 0 && live.every((s) => s.received || s.courier?.delivered),
        unpaid: order.payment_method === 'online' && order.payment_status === 'awaiting_payment',
        status: order.status,
        pickup: isPickup,
        preorder: false,
    });
    // "Cancel or report" on the Orders list opens this page at the options
    useEffect(() => {
        if (new URLSearchParams(window.location.search).has('help')) document.getElementById('help')?.scrollIntoView({ block: 'start' });
    }, []);
    const canConfirm = sellers.some((s) => s.status === 'shipped' && !s.received && !s.refunded);


    const confirmReceived = async () => {
        if (await confirmAsk({ title: 'Did you receive your order?', message: 'This completes the order and releases the payment to the seller.', action: 'Yes, I received it' })) {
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
        confirmed: 'bg-green-100 text-green-800',
        shipped: 'bg-sky-100 text-sky-800',
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Order ${order.number}`} />
            <PrintReceipt order={order} />
            <div className="mx-auto w-full max-w-2xl space-y-4 print:hidden">
                <div className="flex items-start gap-4 rounded-2xl bg-[#0D3B2E] p-6 text-white dark:border dark:border-[#263A30] dark:bg-[#12231B]">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#22C55E] text-[#0D3B2E]">
                        <ShoppingCart className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                        <h1 className="text-xl font-bold">{justPlaced ? 'Order placed!' : `Order ${order.number}`}</h1>
                        <p className="text-sm text-white/80 dark:text-[#9CA3AF]">
                            {justPlaced && `Order ${order.number} · `}
                            {order.placed}
                        </p>
                        <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${status.tone}`}>{status.text}</span>
                    </div>
                </div>

                <PaymentBox order={order} />

                <div id="help" className="scroll-mt-32 space-y-4 fl-panel p-4">
                    <h2 className="font-semibold">Items</h2>
                    {(order.can_cancel || sellers.some((s) => s.canReport || s.items[0].can_request_cancel)) && (
                        <p className="text-xs text-muted-foreground print:hidden">
                            Something wrong? {order.can_cancel ? 'The Cancel order button is below.' : 'Cancel or report options are under each seller.'}
                        </p>
                    )}
                    {sellers.map((s) => (
                        <div key={s.id} className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#22C55E]/30 px-3 py-2 text-sm dark:bg-[#22C55E]/10">
                                <span className="flex items-center gap-2 font-semibold">
                                    <Store className="h-4 w-4" aria-hidden="true" /> Sold by {s.name}
                                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${s.refunded ? 'bg-red-100 text-red-800' : s.received ? chip.confirmed : chip[s.status]}`}>{s.refunded ? 'Refunded' : s.received ? 'Received' : statusText(s.status)}</span>
                                </span>
                                <Link href={`/messages?with=${s.id}`} className="inline-flex items-center gap-1 rounded-full border border-[#0D3B2E]/30 px-3 py-1 text-xs font-bold text-[#0D3B2E] transition hover:bg-[#E7F0E9] print:hidden dark:border-[#22C55E]/50 dark:text-[#22C55E] dark:hover:bg-[#22C55E]/10">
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
                            {s.courier && s.received && !s.refunded && <RateCourier payoutId={s.courier.payout_id} name={s.courier.name} rating={s.courier.rating} />}
                            <PhotoView src={s.items[0].delivery_photo} label="View proof of delivery" />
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
                                                        <Link href={`/products/${i.product_id}#reviews-h`} className="font-semibold text-[#0D3B2E] underline print:hidden dark:text-[#22C55E]">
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
                            <CancelRequest orderId={order.id} sellerId={s.id} canRequest={s.items[0].can_request_cancel} state={s.items[0].cancel_state} />
                            {s.canReport && <ReportProblem orderId={order.id} sellerId={s.id} reasons={order.reasons} />}
                        </div>
                    ))}
                    {order.delivery_fee > 0 && (
                        <p className="flex justify-between px-1 text-sm">
                            <span className="text-muted-foreground">Delivery fee</span>
                            <span className="font-semibold">₱{order.delivery_fee.toLocaleString()}</span>
                        </p>
                    )}
                    <div className="flex items-center justify-between rounded-xl bg-[#E7F4E9] px-4 py-3 dark:bg-[#22C55E]/10">
                        <span className="text-sm font-semibold">Total ({fmt(order.total_kg)} kg)</span>
                        <span className="text-2xl font-bold text-[#0F5B3A] dark:text-[#4ADE80]">₱{order.total.toLocaleString()}</span>
                    </div>
                </div>

                {isPickup && (
                    <div className="space-y-3 fl-panel p-4">
                        <h2 className="font-semibold">Where to pick up</h2>
                        <PickupPoints points={order.pickup_points} />
                    </div>
                )}

                <div className="space-y-1 fl-panel p-4 text-sm">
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
                        <span className="text-muted-foreground">Order status:</span> {status.text}
                    </p>
                </div>

                {canConfirm && (
                    <div className="space-y-2 rounded-2xl border-2 border-[#0D3B2E] bg-[#22C55E]/30 p-4 print:hidden dark:border-[#22C55E]">
                        <p className="text-sm font-semibold">Your order is ready</p>
                        <p className="text-xs text-muted-foreground">
                            Tap below once you have it. This completes the order, releases your held payment to the seller, and lets you rate them.
                        </p>
                        <button type="button" onClick={confirmReceived} className="h-11 w-full rounded-full bg-[#0D3B2E] text-sm font-bold text-[#22C55E] hover:bg-[#0a2f25]">
                            I received my order
                        </button>
                    </div>
                )}

                {order.can_cancel && (
                    <button
                        type="button"
                        onClick={async () => (await confirmAsk({ title: 'Cancel this order?', message: online ? 'You will be refunded in full.' : undefined, action: 'Cancel order', danger: true })) && router.post(`/orders/${order.id}/cancel`, {}, { preserveScroll: true })}
                        className="h-11 w-full rounded-full border-2 border-red-300 text-sm font-bold text-red-700 print:hidden"
                    >
                        Cancel order {online ? '(full refund)' : ''}
                    </button>
                )}

                <div className="flex flex-wrap gap-2 print:hidden">
                    <Link href="/orders" className="flex-1 rounded-full bg-[#22C55E] py-3 text-center text-sm font-bold text-[#0D3B2E]">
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