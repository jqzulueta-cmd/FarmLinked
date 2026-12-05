import { confirmAsk } from '@/lib/ask';
import { PhotoView } from '@/components/photo-view';
import { CancelRequest, ReportProblem } from '@/components/dispute';
import PageHeader from '@/components/page-header';
import PayoutAccount, { type PayoutInfo } from '@/components/payout-account';
import PickupPoints from '@/components/pickup-points';
import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link, router } from '@inertiajs/react';
import { useState, type ComponentProps } from 'react';

const breadcrumbs = [{ title: 'Cancellations & Refunds', href: '/cancellations-refunds' }];

type Dispute = { id: number; order_id: number; order: string; seller: string | null; reason: string; status: 'open' | 'escalated' | 'refunded' | 'rejected'; seller_response: string | null; resolution_note: string | null; when: string; photo: string | null };
type Cancelled = { id: number; order: string; total: number; when: string; refunded: boolean };

type Open = {
    id: number;
    order: string;
    total: number;
    paid: boolean;
    can_cancel: boolean;
    fulfillment: string;
    address: string | null;
    phone: string | null;
    pickup_points: ComponentProps<typeof PickupPoints>['points'];
    sellers: {
        id: number;
        name: string;
        can_report: boolean;
        can_request_cancel: boolean;
        cancel_state: 'pending' | 'declined' | null;
        status: string;
        received: boolean;
        refunded: boolean;
        courier: { name: string; phone: string | null; delivered: boolean } | null;
        delivery_photo: string | null;
        items: { id: number; name: string; quantity: number; unit: string; subtotal: number }[];
    }[];
};

const statusText = (s: Open['sellers'][number], pickup: boolean) =>
    s.refunded ? 'Refunded' : s.received ? 'Received' : s.status === 'shipped' ? (pickup ? 'Ready for pickup' : 'Shipped') : s.status === 'confirmed' ? 'Accepted' : 'Waiting for seller';

const tone: Record<string, string> = { open: 'bg-amber-100 text-amber-800', escalated: 'bg-sky-100 text-sky-800', refunded: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-800' };
const label: Record<string, string> = { open: 'Waiting for the seller', escalated: 'With FarmLinked admin', refunded: 'Refunded', rejected: 'Closed, no refund' };

export default function CancellationsRefunds({ open, reasons, disputes, cancelled, payout }: { open: Open[]; reasons: Record<string, string>; disputes: Dispute[]; cancelled: Cancelled[]; payout: PayoutInfo }) {
    const [viewing, setViewing] = useState<number[]>([]);
    const toggle = (id: number) => setViewing((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));

    const cancel = async (o: Open) => {
        if (await confirmAsk({ title: `Cancel order ${o.order}?`, message: o.paid ? 'You will be refunded in full.' : undefined, action: 'Cancel order', danger: true })) {
            router.post(`/orders/${o.id}/cancel`, {}, { preserveScroll: true });
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Cancellations & Refunds" />
            <div className="flex flex-col gap-5">
                <PageHeader title="Cancellations & Refunds" subtitle="Cancel before the seller accepts. After that, request cancellation or report a problem." />
                <PayoutAccount payout={payout} title="Refund account" purpose="Where FarmLinked sends your money back if an online payment is refunded." />

                <section className="space-y-3">
                    <h2 className="font-semibold">Orders you can still cancel or report ({open.length})</h2>
                    {open.length === 0 ? (
                        <p className="fl-panel p-6 text-center text-sm text-muted-foreground dark:bg-neutral-900">No orders to cancel or report right now.</p>
                    ) : (
                        open.map((o) => (
                            <div key={o.id} className="space-y-3 fl-panel p-4 text-sm dark:bg-neutral-900">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="font-semibold">
                                        {o.order} · ₱{o.total.toLocaleString()}
                                    </p>
                                    <button type="button" onClick={() => toggle(o.id)} aria-expanded={viewing.includes(o.id)} className="text-xs font-semibold text-[#0D3B2E] underline dark:text-[#22C55E]">
                                        {viewing.includes(o.id) ? 'Hide details' : 'View order'}
                                    </button>
                                </div>
                                {o.sellers.map((s) => (
                                    <div key={s.id} className="space-y-2 border-t border-dashed pt-2">
                                        {viewing.includes(o.id) ? (
                                            <>
                                                <p className="flex flex-wrap items-center gap-2 font-semibold">
                                                    {s.name}
                                                    <span className="rounded-full bg-[#22C55E]/40 px-2.5 py-0.5 text-xs font-bold">{statusText(s, o.fulfillment === 'pickup')}</span>
                                                </p>
                                                <ul className="space-y-1">
                                                    {s.items.map((i) => (
                                                        <li key={i.id} className="flex justify-between gap-2">
                                                            <span>
                                                                {i.name} · {i.quantity} {unitLabel(i.unit)}
                                                            </span>
                                                            <span className="font-semibold">₱{i.subtotal.toLocaleString()}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                                <PhotoView src={s.delivery_photo} label="View proof of delivery" />
                                                {s.courier && !s.refunded && (
                                                    <p className="text-muted-foreground">
                                                        Courier: {s.courier.name}
                                                        {s.courier.phone && ` · ${s.courier.phone}`} · {s.courier.delivered ? 'Delivered' : 'On the way'}
                                                    </p>
                                                )}
                                            </>
                                        ) : (
                                            <p className="text-muted-foreground">
                                                <span className="font-semibold text-foreground">{s.name}</span>: {s.items.map((i) => `${i.name} (${i.quantity} ${unitLabel(i.unit)})`).join(', ')}
                                            </p>
                                        )}
                                        <CancelRequest orderId={o.id} sellerId={s.id} canRequest={s.can_request_cancel} state={s.cancel_state} />
                                        {s.can_report && <ReportProblem orderId={o.id} sellerId={s.id} reasons={reasons} />}
                                    </div>
                                ))}
                                {viewing.includes(o.id) && (
                                    <div className="space-y-2 border-t border-dashed pt-2">
                                        <p className="flex justify-between font-semibold">
                                            <span>Total</span>
                                            <span>₱{o.total.toLocaleString()}</span>
                                        </p>
                                        <p className="text-muted-foreground">
                                            {o.fulfillment === 'pickup' ? 'Pickup' : `Delivery to ${o.address}`}
                                            {o.phone && ` · Phone: ${o.phone}`}
                                        </p>
                                        {o.fulfillment === 'pickup' && <PickupPoints points={o.pickup_points} map={false} />}
                                        <Link href={`/orders/${o.id}/confirmation`} className="inline-block text-xs font-semibold text-[#0D3B2E] underline dark:text-[#22C55E]">
                                            Open receipt
                                        </Link>
                                    </div>
                                )}
                                {o.can_cancel && (
                                    <button type="button" onClick={() => cancel(o)} className="rounded-full border-2 border-red-300 px-4 py-1.5 text-xs font-bold text-red-700">
                                        Cancel order
                                    </button>
                                )}
                            </div>
                        ))
                    )}
                </section>

                <section className="space-y-3">
                    <h2 className="font-semibold">Reports ({disputes.length})</h2>
                    {disputes.length === 0 ? (
                        <p className="fl-panel p-8 text-center text-sm text-muted-foreground dark:bg-neutral-900">
                            No reports yet.
                        </p>
                    ) : (
                        disputes.map((d) => (
                            <div key={d.id} className="space-y-1 fl-panel p-4 text-sm dark:bg-neutral-900">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="font-semibold">
                                        #{d.id} · {d.order} · {d.seller ?? 'Seller'}
                                    </p>
                                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${tone[d.status]}`}>{label[d.status]}</span>
                                </div>
                                <p className="text-muted-foreground">{d.reason}</p>
                                <PhotoView src={d.photo} label="View your photo" />
                                {d.seller_response && <p className="text-muted-foreground">Seller said: “{d.seller_response}”</p>}
                                {d.resolution_note && <p className="text-muted-foreground">Decision: “{d.resolution_note}”</p>}
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>{d.when}</span>
                                    <Link href={`/orders/${d.order_id}/confirmation`} className="font-semibold text-[#0D3B2E] underline dark:text-[#22C55E]">
                                        View order
                                    </Link>
                                </div>
                            </div>
                        ))
                    )}
                </section>

                <section className="space-y-3">
                    <h2 className="font-semibold">Cancelled orders ({cancelled.length})</h2>
                    {cancelled.length === 0 ? (
                        <p className="fl-panel p-6 text-center text-sm text-muted-foreground dark:bg-neutral-900">No cancelled orders.</p>
                    ) : (
                        cancelled.map((o) => (
                            <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 fl-panel p-4 text-sm dark:bg-neutral-900">
                                <span>
                                    <span className="font-semibold">{o.order}</span> · ₱{o.total.toLocaleString()} · {o.when}
                                </span>
                                <span className="flex items-center gap-3">
                                    <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-green-800">{o.refunded ? 'Refunded in full' : 'Cancelled (no payment taken)'}</span>
                                    <Link href={`/orders/${o.id}/confirmation`} className="text-xs font-semibold text-[#0D3B2E] underline dark:text-[#22C55E]">
                                        View
                                    </Link>
                                </span>
                            </div>
                        ))
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
