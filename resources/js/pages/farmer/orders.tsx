import { ask, confirmAsk } from '@/lib/ask';
import { PhotoView } from '@/components/photo-view';
import { DisputeBox, SellerResponse, type DisputeInfo } from '@/components/dispute';
import PageHeader from '@/components/page-header';
import ProgressSteps from '@/components/progress-steps';
import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link, router } from '@inertiajs/react';
import { Check, ClipboardList, MapPin, Package, Truck, X } from 'lucide-react';
import { useState } from 'react';
import ShowOlder from '@/components/show-older';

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
    courier: { id: number; name: string; phone: string | null; note: string | null } | null;
    delivery_photo: string | null;
    delivered: boolean;
    address: string | null;
    phone: string | null;
    distance_km: number | null;
    pin: { lat: number; lng: number } | null;
    gross: number;
    commission: number;
    net: number;
    items: { id: number; name: string; unit: string; quantity: number; subtotal: number; photo: string | null }[];
    harvest_wait: string | null;
    cancel_request: string | null;
};

const tabs = ['all', 'pending', 'confirmed', 'shipped', 'reported'] as const;
const label = (s: string) => (s === 'confirmed' ? 'processing' : s); // "confirmed" in the database = accepted and being prepared
const peso = (n: number) => `₱${n.toLocaleString()}`;

type Courier = { id: number; name: string; phone: string | null };

export default function FarmerOrders({ orders, older, pickup: mine, couriers }: { orders: Row[]; older: number | null; pickup: { address: string | null; note: string | null }; couriers: Courier[] }) {
    const [courierFor, setCourierFor] = useState<Record<number, string>>({});
    // the bell opens this page with ?tab=reported
    const [tab, setTab] = useState<(typeof tabs)[number]>(() => (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab') === 'reported' ? 'reported' : 'all'));

    const needsReply = (o: Row) => o.dispute?.status === 'open';
    // reported tab: every order with a report, the ones waiting for a reply first
    const reported = orders.filter((o) => o.dispute).sort((a, b) => Number(needsReply(b)) - Number(needsReply(a)));
    const shown = tab === 'all' ? orders : tab === 'reported' ? reported : orders.filter((o) => o.status === tab);
    // the Reported number counts only reports still waiting for your reply
    const count = (t: string) => (t === 'all' ? orders.length : t === 'reported' ? orders.filter(needsReply).length : orders.filter((o) => o.status === t).length);

    const open = orders.filter((o) => o.payout_status !== 'refunded');
    const todo = [
        { label: 'New orders to accept', tab: 'pending' as const, n: open.filter((o) => o.status === 'pending').length },
        { label: 'Orders to prepare and send', tab: 'confirmed' as const, n: open.filter((o) => o.status === 'confirmed').length },
        { label: 'Problem reports to answer', tab: 'reported' as const, n: orders.filter(needsReply).length },
    ];

    // courier change after shipping: closed until asked for, starts on the current courier
    const [swap, setSwap] = useState<Record<number, string | undefined>>({});
    const openSwap = (o: Row) => setSwap({ ...swap, [o.id]: String(o.courier?.id ?? '') });
    const closeSwap = (id: number) => setSwap((v) => ({ ...v, [id]: undefined }));
    const saveSwap = async (o: Row) => {
        const to = couriers.find((c) => String(c.id) === swap[o.id])?.name ?? 'yourself';
        if (await confirmAsk({ title: `Change who delivers ${o.number}?`, message: `New: ${to}`, action: 'Change' })) {
            router.patch(`/farmer/orders/${o.id}/courier`, { courier_id: swap[o.id] || null }, { preserveScroll: true, onSuccess: () => closeSwap(o.id) });
        }
    };

    const answerCancel = async (o: Row, action: 'approve' | 'decline') => {
        if (await confirmAsk(action === 'approve' ? { title: `Cancel ${o.number}?`, message: 'Anything the buyer paid is refunded.', action: 'Approve cancellation', danger: true } : { title: 'Decline the request?', message: 'The order continues.', action: 'Decline request' })) {
            router.post(`/farmer/orders/${o.id}/cancel-request`, { action }, { preserveScroll: true });
        }
    };

    const advance = (o: Row) => router.patch(`/farmer/orders/${o.id}/status`, { courier_id: courierFor[o.id] || null }, { preserveScroll: true });
    const reject = async (o: Row) => {
        const reason = await ask({ title: `Reject ${o.number}?`, message: 'The buyer gets a full refund.', action: 'Reject and refund', danger: true, input: { label: 'Reason (the buyer will see this)', required: true } });
        if (reason) router.patch(`/farmer/orders/${o.id}/reject`, { reason }, { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Incoming Orders" />
            <div className="flex w-full flex-col gap-5">
                <PageHeader title="Incoming Orders" subtitle="Accept or reject new orders, prepare them, then mark them shipped. You are paid when the buyer confirms receipt." />

                <div className="flex gap-2 overflow-x-auto pb-1">
                    {tabs.map((t) => (
                        <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className="fl-chip shrink-0 capitalize">
                            {label(t)} ({count(t)})
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
                <div className="flex flex-col gap-5">
                {shown.length === 0 && (
                    <div className="fl-panel px-6 py-16 text-center dark:bg-card">
                        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#22C55E] text-[#0D3B2E]">
                            <ClipboardList className="h-7 w-7" />
                        </span>
                        <h2 className="mt-4 text-lg font-bold text-[#0D3B2E] dark:text-white">{tab === 'all' ? 'No orders yet' : `No ${label(tab)} orders`}</h2>
                        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">Orders for your products will show up here.</p>
                        <Link href="/farmer/products" className="mt-5 inline-block rounded-full bg-[#0D3B2E] px-6 py-3 text-sm font-bold text-[#22C55E]">
                            View my products
                        </Link>
                    </div>
                )}

                {shown.map((o) => {
                    const pickup = o.fulfillment === 'pickup';
                    return (
                        <article key={o.id} aria-label={`Order ${o.number}`} className="fl-panel overflow-hidden">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-[#F3FCF4] px-4 py-3 sm:px-5 dark:bg-white/5">
                                <div className="min-w-0">
                                    <h2 className="font-bold">{o.number}</h2>
                                    <p className="text-xs text-muted-foreground">
                                        {o.buyer ?? 'Buyer'} · {o.placed} · {pickup ? 'Pickup' : 'Delivery'}
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    {(needsReply(o) || o.cancel_request) && <span className="rounded-full bg-amber-300 px-3 py-1 text-xs font-bold text-amber-950 dark:text-amber-950">Needs your reply</span>}
                                    <p className="text-lg font-bold">{peso(o.gross)}</p>
                                </div>
                            </div>
                            {o.payout_status !== 'refunded' && (
                                <ProgressSteps
                                    steps={['Pending', 'Processing', pickup ? 'Ready for pickup' : 'Shipped', pickup ? 'Picked up' : 'Delivered']}
                                    at={o.received || o.delivered ? 3 : o.status === 'shipped' ? 2 : o.status === 'confirmed' ? 1 : 0}
                                />
                            )}
                            <div className="space-y-4 p-4 sm:p-5">

                            <ul className="divide-y text-sm">
                                {o.items.map((i) => (
                                    <li key={i.id} className="flex items-center gap-3 py-2.5 first:pt-0">
                                        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E6EFE1] dark:bg-neutral-800">
                                            {i.photo ? <img src={i.photo} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Package className="h-5 w-5 text-muted-foreground" aria-hidden="true" />}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block font-bold">{i.name}</span>
                                            <span className="block text-muted-foreground">
                                                {i.quantity} {unitLabel(i.unit)}
                                            </span>
                                        </span>
                                        <span className="shrink-0 font-bold">{peso(i.subtotal)}</span>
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
                                    <p className="font-bold text-[#0D3B2E] dark:text-[#22C55E]">{peso(o.net)}</p>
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
                                <div className="flex gap-3 fl-panel border-[#0D3B2E]/30 bg-[#22C55E]/20 p-3 text-sm">
                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0D3B2E] dark:text-[#22C55E]" aria-hidden="true" />
                                    {mine.address ? (
                                        <span>
                                            <span className="block font-semibold">Buyer picks up at your meet-up point</span>
                                            <span className="block text-muted-foreground">{mine.address}</span>
                                            {mine.note && <span className="block text-muted-foreground">{mine.note}</span>}
                                        </span>
                                    ) : (
                                        <span>
                                            You have not set a pickup location yet.{' '}
                                            <Link href="/farmer" className="font-semibold text-[#0D3B2E] underline dark:text-[#22C55E]">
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
                                <p className="fl-panel p-3 text-sm">
                                    {o.address}
                                    {o.phone ? ` · ${o.phone}` : ''}
                                </p>
                            ) : o.phone && pickup ? (
                                <p className="fl-panel p-3 text-sm">Buyer phone: {o.phone}</p>
                            ) : (
                                <p className="text-xs text-muted-foreground">Buyer's address and phone are shown after you accept.</p>
                            )}

                            {o.dispute && (
                                <DisputeBox d={o.dispute}>{o.dispute.status === 'open' && <SellerResponse id={o.dispute.id} replyBy={o.dispute.reply_by} />}</DisputeBox>
                            )}
                            {o.payout_status === 'refunded' && (
                                <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">
                                    {o.payment_method === 'online' ? 'This order was refunded to the buyer.' : 'This order was cancelled.'} No payment is due to you.
                                </p>
                            )}
                            {o.cancel_request && (
                                <div className="space-y-2 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                                    <p className="font-bold">The buyer asks to cancel</p>
                                    <p>“{o.cancel_request}”</p>
                                    <p className="text-xs">Answer this before marking the order {o.fulfillment === 'pickup' ? 'ready for pickup' : 'shipped'}.</p>
                                    <div className="flex flex-wrap gap-2">
                                        <button type="button" onClick={() => answerCancel(o, 'approve')} className="h-10 rounded-full bg-[#0D3B2E] px-5 text-xs font-bold text-[#22C55E]">
                                            Approve cancellation
                                        </button>
                                        <button type="button" onClick={() => answerCancel(o, 'decline')} className="h-10 rounded-full border bg-white px-5 text-xs font-semibold">
                                            Decline
                                        </button>
                                    </div>
                                </div>
                            )}

                            {o.payout_status !== 'refunded' && o.status === 'pending' && (
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => advance(o)}
                                        className="inline-flex items-center gap-2 rounded-full bg-[#0D3B2E] px-6 py-3 text-sm font-bold text-[#22C55E] transition hover:bg-[#0a2f25]"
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
                                <p className="flex flex-wrap items-center gap-2 fl-panel p-3 text-sm">
                                    <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    {o.delivered ? 'Delivered by courier ' : 'With courier '}
                                    <b>{o.courier.name}</b>
                                    {o.courier.phone && <a href={`tel:${o.courier.phone}`} className="underline">{o.courier.phone}</a>}
                                    {o.courier.note && <span className="w-full text-muted-foreground">Courier note: {o.courier.note}</span>}
                                </p>
                            )}
                            <PhotoView src={o.delivery_photo} label="View proof of delivery" />
                            {/* still on the way: swap the courier (e.g. they were suspended) or take it back */}
                            {o.payout_status !== 'refunded' && o.status === 'shipped' && !pickup && !o.delivered && !o.received && (
                                swap[o.id] === undefined ? (
                                    <button type="button" onClick={() => openSwap(o)} className="self-start text-sm font-semibold text-[#0D3B2E] underline dark:text-[#22C55E]">
                                        Change courier
                                    </button>
                                ) : (
                                    <div className="flex flex-wrap items-center gap-2 text-sm">
                                        <label htmlFor={`swap-${o.id}`}>Change who delivers it:</label>
                                        <select
                                            id={`swap-${o.id}`}
                                            value={swap[o.id]}
                                            onChange={(e) => setSwap({ ...swap, [o.id]: e.target.value })}
                                            className="h-10 rounded-full border bg-white px-3 dark:bg-neutral-800"
                                        >
                                            <option value="">I will deliver it myself</option>
                                            {/* the current courier stays listed even if they are no longer available */}
                                            {o.courier && !couriers.some((c) => c.id === o.courier?.id) && <option value={o.courier.id}>Courier: {o.courier.name} (unavailable)</option>}
                                            {couriers.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    Courier: {c.name}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            disabled={swap[o.id] === String(o.courier?.id ?? '')}
                                            onClick={() => saveSwap(o)}
                                            className="h-10 rounded-full border-2 border-[#0D3B2E] px-4 font-semibold text-[#0D3B2E] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#22C55E] dark:text-[#22C55E]"
                                        >
                                            Save
                                        </button>
                                        <button type="button" onClick={() => closeSwap(o.id)} className="h-10 px-2 underline">
                                            Cancel
                                        </button>
                                    </div>
                                )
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
                            {o.payout_status !== 'refunded' && o.status !== 'shipped' && o.harvest_wait && (
                                <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">Pre-order: harvest is planned for {o.harvest_wait}. You can mark it {pickup ? 'ready for pickup' : 'shipped'} early if it is ready.</p>
                            )}
                            {o.payout_status !== 'refunded' && o.status === 'confirmed' && (
                                <button
                                    type="button"
                                    onClick={() => advance(o)}
                                    disabled={!!o.cancel_request}
                                    className="inline-flex items-center gap-2 rounded-full bg-[#22C55E] px-6 py-3 text-sm font-bold text-[#0D3B2E] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Truck className="h-4 w-4" /> {pickup ? 'Mark ready for pickup' : courierFor[o.id] ? 'Hand to courier' : 'Mark as shipped'}
                                </button>
                            )}
                            </div>
                        </article>
                    );
                })}
                <ShowOlder older={older} />
                </div>

                <aside aria-label="To do" className="fl-panel p-4 max-lg:order-first">
                    <h2 className="font-bold">To do</h2>
                    <ul className="mt-2 divide-y">
                        {todo.map((t) => (
                            <li key={t.label}>
                                <button type="button" onClick={() => setTab(t.tab)} className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-sm hover:underline">
                                    <span>{t.label}</span>
                                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${t.n ? 'bg-[#22C55E] text-[#0D3B2E]' : 'bg-muted text-muted-foreground'}`}>{t.n}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </aside>
                </div>
            </div>
        </AppLayout>
    );
}